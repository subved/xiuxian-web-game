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
async function main(){
  global.devicePixelRatio=2;
  const atlas=[];
  for(const name of ['spirits','ancients','wilds','beyond','thicket','celestials','tempest']){
    const image=await loadImage(path.join(__dirname,'../../art/'+name+'.webp'));
    Object.defineProperty(image,'src',{set(url){assert.ok(url.includes('/'+name+'.webp'))}});
    atlas.push(image);
  }
  let current=0;
  global.Image=class {constructor(){return atlas[Math.floor(current/16)]}};
  require('../../dist/pixi/engine.js');
  const engine=await window.YunPixiFactory(art,()=>{throw Error('lost context')});
  const frames=new Set();
  for(const z of G.zones){
    const frame={arena,zone:z.i,mob:z.boss,w:W/2,h:H/2,now:1000,time:1,
      settings:{fps:60,particles:1,eco:false,dpr:2,quality:2,name:'极致'},reduced:false,female:z.i%2===0};
    current=frame.mob;engine.draw(frame);
    assert.equal(arena.hasAttribute('data-portrait'),true);
    frames.add(digest());
    engine.cast({at:1000,duration:303,school:z.i%5,fast:true,critical:true,skill:true,incoming:true});
    frame.now=1110;engine.draw(frame);frames.add(digest());
    frame.mob=current=z.mobs[0];frame.now=1410;frame.settings.eco=true;
    engine.draw(frame);frames.add(digest());
    engine.release();
  }
  assert.equal(frames.size,30);
  console.log(engine.version,gl.getParameter(gl.RENDERER),frames.size,'distinct frames');
  engine.destroy();
}
main().catch(e=>{console.error(e);process.exitCode=1});
