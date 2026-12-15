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
  for(let i=0;i<28;i++){
    const cols=i<20?6:3,img=await sheet('bonds/'+(i<20?'a'+i:'b'+(i-20)));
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
  assert.equal(unique.size,144);
  await sheet('realmscapes');await sheet('sword-jade');
  const s=G.fresh(0);G.chooseRole(s,'male','行舟');s.lv=72;
  for(const i of [0,2,5,8]){B.meet(s,i);Object.assign(s.bonds.people[i],{points:400,chapter:5});B.join(s,i)}
  assert.ok(B.begin(G,s,0,6));
  const m=s.bonds.raid;
  require(path.join(base,'pixi/engine.js'));
  document.documentElement={dataset:{}};
  let next,nodeCanvas,ready,discarded=false;
  const uploaded=new Promise(resolve=>ready=resolve);
  const root={YunBattle:{active:()=>'pixi',party:()=>Promise.resolve()},
    async YunPartyPainter(items){
      const p=await window.YunPartyPainter(items);
      return {...p,destroy(){discarded=true;p.destroy()}};
    }};
  // Pass a native canvas Image to drawImage, preserving web-style load events.
  const {Image}=require('@napi-rs/canvas');
  root.Image=class {
    constructor(){
      const img=new Image(),set=Object.getOwnPropertyDescriptor(Image.prototype,'src').set;
      Object.defineProperty(img,'src',{set(url){
        const file=url.split('?')[0];
        assert.ok(images.has(file.slice(4,-5)),url);
        set.call(img,readFileSync(path.join(base,file)));
      }});
      return img;
    }
  };
  const scope=vm.createContext({window:root,Image:root.Image,document,performance:{now:()=>0},requestAnimationFrame:fn=>{next=fn;return 1},cancelAnimationFrame(){}});
  vm.runInContext(readFileSync(path.join(base,'alliance.js'),'utf8'),scope);
  const node={replaceChildren(c){if(nodeCanvas)ready();else nodeCanvas=c},set textContent(x){throw Error(x)}};
  const destroy=root.YunAlliance(node,m,'male',()=>({fps:30}));
  const timer=setTimeout(()=>{throw Error('missing party scene')},10000);
  await uploaded;clearTimeout(timer);
  const pixels=Buffer.alloc(W*H*4),canvasData=nodeCanvas.getContext('2d').getImageData(0,0,W,H).data;
  function digest(){
    gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
    assert.equal(gl.getError(),gl.NO_ERROR);
    return createHash('sha256').update(pixels).digest('hex');
  }
  const idle=digest();let diff=0;
  for(let j=0;j<H;j++)for(let k=0;k<W*4;k++)diff+=Math.abs(canvasData[(H-1-j)*W*4+k]-pixels[j*W*4+k]);
  assert.ok(diff/pixels.length<5);
  if(process.argv.includes('--capture'))require('node:fs').writeFileSync(path.join(base,'../docs/bonds-v17.webp'),nodeCanvas.toBuffer('image/webp',92));
  B.turn(G,s);next(1100);next(1320);
  assert.notEqual(digest(),idle);destroy();assert.ok(discarded);
  console.log('20 NPCs, 8 adversaries, 144 distinct poses, 5-person party Canvas / WebGL OK');
}
main().catch(e=>{console.error(e);process.exitCode=1});
