'use strict';
// Render the actual party through both painters. The fixture never reads a real save.
const {context:gl,W,H,loadImage}=require('./offscreen.cjs');
const {createCanvas}=require('@napi-rs/canvas');
const {readFileSync}=require('node:fs'),assert=require('node:assert/strict');
const path=require('node:path'),vm=require('node:vm'),{createHash}=require('node:crypto');
const base=path.resolve(__dirname,'../../dist'),G=require(path.join(base,'world.js')),B=G.Bonds;
const images=new Map();
async function sheet(name){
  const url=path.join(base,'art',name+'.webp');
  const data=readFileSync(url);
  const img=await loadImage(data);images.set(name,img);
  return img;
}
async function main(){
  const unique=new Set();
  const count=B.roster.length;
  for(let i=0;i<count+8;i++){
    const cols=i<count?6:3,img=await sheet('bonds/'+(i<count?'a'+i:'b'+(i-count)));
    assert.equal(img.width,cols*img.height);
    for(let pose=0;pose<cols;pose++){
      const c=createCanvas(128,128),g=c.getContext('2d');
      g.drawImage(img,pose*img.height,0,img.height,img.height,0,0,128,128);
      const data=g.getImageData(0,0,128,128).data;
      const mass=data.reduce((n,x,k)=>n+Number(k%4===3&&x>80),0);
      assert.ok(mass>1300&&mass<15300,'invalid sprite '+i+' '+pose+' '+mass);
      unique.add(createHash('sha256').update(data).digest('hex'));
    }
  }
  assert.equal(unique.size,count*6+24);
  await sheet('realmscapes');await sheet('sword-jade');
  for(const file of require('node:fs').readdirSync(path.join(base,'art/dot')))await sheet('dot/'+file.slice(0,-5));
  const s=G.fresh(0,()=>.4);G.chooseRole(s,'male','行舟');s.lv=72;
  s.clears[0]=1;
  for(const i of [0,2,5,B.bambooId]){B.meet(s,i);Object.assign(s.bonds.people[i],{points:400,chapter:5});B.join(s,i)}
  assert.ok(B.begin(G,s,0,6));
  const m=s.bonds.raid;
  const {art}=require('./offscreen.cjs');
  for(const [name,img] of images)art.install(name,img);
  require(path.join(base,'motion.js'));const motion=window.YunMotion;
  require(path.join(base,require(path.join(base,'release.json')).engine));
  let clock=0,active,layer,scene,disposed=0;
  const renderer=await window.YunPixiFactory(art,()=>assert.fail('unexpected loss'));
  const root={Yun:G,YunScenery:art,YunMotion:motion,YunBattle:{scenes:{mount(room){
    active=room;return ()=>{room.destroy();active=null;renderer.release();disposed++};
  }}}};
  const doc={createElement(tag){
    if(tag==='canvas')return document.createElement(tag);
    return {children:[],style:{},setAttribute(){},append(item){this.children.push(item)},remove(){}};
  }};
  const scope=vm.createContext({window:root,document:doc,performance:{now:()=>clock}});
  vm.runInContext(readFileSync(path.join(base,'alliance.js'),'utf8'),scope);
  const node={replaceChildren(c,l){scene=c;layer=l}};
  const destroy=root.YunAlliance(node,m,'male');
  const pixels=Buffer.alloc(W*H*4),ctx=scene.getContext('2d');
  function digest(){
    gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    assert.equal(gl.getError(),gl.NO_ERROR);
    return createHash('sha256').update(pixels).digest('hex');
  }
  let dots=false;
  function draw(ms,compare=false,capture=''){
    clock=ms;
    const frame={now:ms,time:ms/1000,w:W,h:H,density:1,arena:node,settings:{quality:2,particles:1,fps:60,shake:true,dots}};
    active.compose(frame);
    if(dots)assert.ok(frame.party.filter(i=>i.pixel).length>=s.bonds.raid.team.length+1);
    renderer.draw(frame);
    const hash=digest();
    if(compare||capture){
      ctx.clearRect(0,0,W,H);active.native(ctx,frame);
      const data=ctx.getImageData(0,0,W,H).data;
      let diff=0;
      for(let j=0;j<H;j++)for(let k=0;k<W*4;k++)diff+=Math.abs(data[(H-1-j)*W*4+k]-pixels[j*W*4+k]);
      assert.ok(diff/pixels.length<5,'Canvas / WebGL deviation '+diff/pixels.length);
      if(capture&&process.argv.includes('--capture'))
        require('node:fs').writeFileSync(path.join(base,'../docs/'+capture+'.webp'),scene.toBuffer('image/webp',92));
    }
    return hash;
  }
  const idle=draw(0,true);
  dots=true;
  const phase=m.phase;
  const forms=[0,1,2].map(k=>{m.phase=k;return draw(0,true)});
  assert.equal(new Set([idle,...forms]).size,4);
  m.phase=phase;dots=false;
  assert.equal(draw(0,true),idle);
  const turn=fast=>B.turn(G,s,false,event=>active.dispatch(event,fast));
  assert.ok(turn(false));const wind=draw(80),attack=draw(243,true),reply=draw(584,true);
  assert.equal(new Set([idle,wind,attack,reply]).size,4);
  assert.ok(layer.children.some(el=>!el.hidden));
  clock=1200;turn(true);draw(1300,true);
  const counter=draw(1400,true);assert.notEqual(counter,idle);
  clock=1700;turn(true);clock=2200;turn(false);assert.ok(m.combo);
  draw(2460,true,'battle-v18-combo');
  dots=true;
  draw(2460,true);
  draw(2730,true);
  const held=renderer.bytes();assert.ok(held>0&&held<32*1048576);
  destroy();assert.equal(disposed,1);assert.ok(renderer.bytes()<held);
  // Reuse the exact same WebGL context for a duel and the ordinary encounter.
  s.bonds.raid=null;assert.ok(B.begin(G,s,3,B.bambooId));
  const disposeDuel=root.YunAlliance(node,s.bonds.raid,'male');
  turn(true);assert.notEqual(draw(2660),idle);disposeDuel();
  const {parseHTML}=require('linkedom');
  const arena=parseHTML('<main><div class="arena"></div></main>').document.querySelector('.arena');
  arena.getBoundingClientRect=()=>({width:W,height:H});
  renderer.draw({arena,w:W,h:H,density:1,now:3000,time:3,zone:0,female:false,mob:3,settings:{fps:60,quality:2,particles:1}});
  assert.notEqual(digest(),idle);renderer.destroy();
  console.log(unique.size+' poses, formation / duel / dungeon, 1 WebGL context. Texture sample '+(held/1048576).toFixed(2)+' MiB');
}
main().catch(e=>{console.error(e);process.exitCode=1});
