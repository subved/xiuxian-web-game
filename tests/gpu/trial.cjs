'use strict';
// Exercise the actual production WebGL bundle against all live game zones.
const assert=require('node:assert/strict'),path=require('node:path');
const {context:gl,art,W,H,loadImage}=require('./offscreen.cjs');
const {parseHTML}=require('linkedom');
const G=require('../../world.js');
const {createHash}=require('node:crypto');
const {document:doc}=parseHTML('<main><div id="liveArena"><div class="unit"><div class="rim"></div></div><div class="unit enemy"><div class="rim"></div></div></div></main>');
const arena=doc.getElementById('liveArena');
const pixels=new Uint8Array(W*H*4);
function digest(){
  gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
  assert.equal(gl.getError(),gl.NO_ERROR);
  assert.ok(pixels.some((p,i)=>i%4!==3&&p>120),'blank output');
  return createHash('sha256').update(pixels).digest('hex');
}
// The offscreen harness supplies a single WebGL context per process.
async function lab(){
  require('../../pixi/engine.js');
  const {createCanvas}=require('@napi-rs/canvas');
  // Only the development build contains the comparison painter.
  const card=createCanvas(60,48),brush=card.getContext('2d');
  brush.fillStyle='#fafafa';brush.fillRect(0,0,60,48);
  const sample={image:card,x:100,y:90,angle:0,scale:1,alpha:1};
  const comparison=await window.YunLabPainter([sample]);
  comparison.draw([sample]);
  const left=digest();
  comparison.draw([{...sample,x:420}]);
  assert.notEqual(digest(),left);
  comparison.destroy();
  console.log('Shared PixiJS lab renderer OK');
}
async function main(){
  global.devicePixelRatio=2;
  const portraits=['wanderer','spirits','ancients','wilds','beyond','thicket','celestials','tempest',
    'mountain-lords','ancient-lords'];
  for(const name of [...portraits,'sword-jade','sword-peach','realmscapes',...Array.from({length:Math.ceil(G.beasts.length/4)},(_,i)=>['legends'+i,'duel'+i]).flat()]){
    const image=await loadImage(path.join(__dirname,'../../dist/art/'+name+'.webp'));
    art.install(name,image);
  }
  require('../../dist/'+require('../../dist/release.json').engine);
  const engine=await window.YunPixiFactory(art,()=>{throw Error('lost context')});
  const frames=new Set();
  for(const z of G.zones){
    const frame={arena,zone:z.i,mob:z.boss,w:W/2,h:H/2,now:1000,time:1,
      settings:{fps:60,particles:1,eco:false,dpr:2,quality:2,name:'极致'},reduced:false,female:z.i%2===0};
    engine.draw(frame);
    assert.equal(arena.hasAttribute('data-portrait'),true);
    frames.add(digest());
    engine.cast({at:1000,duration:303,school:z.i%5,fast:true,critical:true,skill:true,incoming:true});
    frame.now=1110;engine.draw(frame);frames.add(digest());
    frame.mob=z.mobs[0];frame.now=1410;frame.settings.eco=true;
    engine.draw(frame);frames.add(digest());
    engine.release();
  }
  assert.equal(frames.size,30);
  // With the same light, time and backdrop, every enemy must be a distinct
  // transparent sprite. Validate the entire atlas, including rare encounters.
  const f={arena,zone:0,mob:0,w:W/2,h:H/2,now:2000,time:1,
    settings:{fps:60,particles:1,eco:false,dpr:2,quality:2,name:'极致'},reduced:false,female:true};
  const {createCanvas}=require('@napi-rs/canvas');
  // Keep the opponent, stage and clock fixed. Both cached sprites must
  // change when toggled, and match their original pixels on returning.
  function sides(portraits,dots=false){
    engine.draw({...f,settings:{...f.settings,portraits,dots}});
    assert.ok(arena.hasAttribute('data-portrait'));
    return [W/4,3*W/4].map(x=>{
      const patch=new Uint8Array(96*96*4);
      gl.readPixels(x-48,H/2-48,96,96,gl.RGBA,gl.UNSIGNED_BYTE,patch);
      return createHash('sha256').update(patch).digest('hex');
    });
  }
  const full=sides(false),heads=sides(true);
  assert.notEqual(full[0],heads[0],'hero texture not refreshed');
  assert.notEqual(full[1],heads[1],'enemy texture not refreshed');
  for(const file of require('node:fs').readdirSync(path.join(__dirname,'../../dist/art/dot'))){
    art.install('dot/'+file.slice(0,-5),await loadImage(path.join(__dirname,'../../dist/art/dot',file)));
  }
  const tiny=sides(false,true);
  assert.ok(tiny.every((v,i)=>v!==full[i]&&v!==heads[i]));
  assert.deepEqual(sides(false),full);
  const smooth={...f.settings,quality:0,dpr:1};
  engine.draw({...f,settings:smooth,density:art.battleDpr(f.w,f.h,smooth,global.devicePixelRatio)});
  assert.deepEqual([engine.canvas.width,engine.canvas.height],[540,270]);
  assert.deepEqual(sides(false),full,'changing density left stale sprite textures');
  // At a large physical size, validate the actual GPU upload dimensions.
  // Repeated hit and attack poses should reuse all three textures.
  engine.release();
  const {anchor,paintMonster}=art,uploads=[];
  art.anchor=(...args)=>({...anchor(...args),r:80});
  art.paintMonster=(g,size,mob,pose,...args)=>{
    uploads.push([pose,size]);
    return paintMonster(g,size,mob,pose,...args);
  };
  engine.draw(f);
  for(const at of [2000,3000]){
    engine.cast({at,duration:867,school:0,fast:false,incoming:true,mob:0});
    for(const dt of [283,552,901])engine.draw({...f,now:at+dt});
  }
  assert.deepEqual(uploads.sort(),[[0,320],[1,256],[2,256]]);
  Object.assign(art,{anchor,paintMonster});
  engine.release();
  const faces=new Set();
  for(let i=0;i<G.beasts.length;i++){
    const g=createCanvas(128,128).getContext('2d');
    assert.ok(art.paintMonster(g,128,i,0,true),'missing portrait '+i);
    faces.add(createHash('sha256').update(g.getImageData(0,0,128,128).data).digest('hex'));
  }
  assert.equal(faces.size,G.beasts.length);
  const enemies=new Set(),actions=new Set(),cells=new Set();
  function verifyCel(paint,label){
    const ctx=createCanvas(180,180).getContext('2d');paint(ctx);
    const pixels=ctx.getImageData(0,0,180,180).data;
    const mass=pixels.reduce((n,ch,i)=>n+Number(i%4===3&&ch>80),0);
    assert.ok(mass>4800&&mass<30400,label+' empty or opaque sprite');
    // The packed gutter must separate adjacent silhouettes, including the
    // tip of the fully extended sword and the wings of airborne enemies.
    for(let j=0;j<180;j++){
      for(const n of [j,j+179*180,j*180,j*180+179]){
        assert.ok(pixels[n*4+3]<80,label+' touches the edge of the cell');
      }
    }
    const key=createHash('sha256').update(pixels).digest('hex');
    assert.ok(!cells.has(key),'duplicate cel');cells.add(key);
  }
  for(let i=0;i<G.beasts.length;i++){
    engine.draw({...f,mob:i});
    assert.ok(arena.hasAttribute('data-portrait'),'missing beast '+i);
    enemies.add(digest());
    for(const pose of [0,1,2])verifyCel(ctx=>assert.ok(art.paintMonster(ctx,180,i,pose)),'monster '+i+' pose '+pose);
    // Keep one loaded opponent across repeated attacks, then switch opponents.
    const cue={at:2000,duration:867,school:0,fast:false,incoming:true,mob:i};
    engine.cast(cue);
    for(const dt of [283,552]){
      engine.draw({...f,mob:i,now:2000+dt});enemies.add(digest());
    }
    engine.draw({...f,mob:i,now:3000});
  }
  assert.equal(enemies.size,112*3);
  for(const female of [false,true]){
    engine.cast({at:2000,duration:867,school:0,fast:false,critical:true,skill:true,incoming:true});
    for(let i=0;i<16;i++)verifyCel(ctx=>art.paintHero(ctx,180,female,i),'hero '+female+' pose '+i);
    const idle=createCanvas(336,336).getContext('2d');
    art.paintHero(idle,336,female,0);
    const tip=art.bladeTip(female);
    const patch=idle.getImageData(166+336*tip.x/2.64,166+336*tip.y/2.64,5,5);
    assert.ok(patch.data.some((v,k)=>k%4===3&&v>100),'glint detached from sword');
    for(const time of [2,24,60,95,128,162,199,246,350,404,466,495,530,582,638,725]){
      engine.draw({...f,now:2000+time,female});
      actions.add(digest());
    }
  }
  assert.equal(actions.size,32);assert.equal(cells.size,368);
  console.log(enemies.size,'enemy states,',actions.size,'character frames,',cells.size,'unique cels');
  engine.release();
  const dotStates=new Set(),dot={...f,settings:{...f.settings,dots:true}};
  for(let mob=0;mob<G.beasts.length;mob++){
    // Attach the arena before sending its first cast, just like the full-size pass above.
    engine.draw({...dot,mob,now:1900});
    engine.cast({at:2000,duration:867,school:0,fast:false,incoming:true,mob});
    for(const dt of [0,283,552]){
      engine.draw({...dot,mob,now:2000+dt});
      assert.ok(arena.hasAttribute('data-portrait'));
      dotStates.add(digest());
    }
  }
  assert.equal(dotStates.size,336);
  console.log('Pixel mode',dotStates.size,'enemy states, portrait and original mode restored');
  console.log(engine.version,gl.getParameter(gl.RENDERER),frames.size,'distinct frames');
  engine.destroy();
}
(process.argv.includes('--lab')?lab():main()).catch(e=>{console.error(e);process.exitCode=1});
