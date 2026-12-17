'use strict';
// Exercise both published renderers and texture caches with controlled image arrival.
const {context:gl,W,H,loadImage}=require('./offscreen.cjs');
const {createCanvas}=require('@napi-rs/canvas');
const {parseHTML}=require('linkedom');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const base=path.resolve(__dirname,'../../dist'),G=require(path.join(base,'world.js'));
const images=new Map();
const load=async key=>images.set(key,await loadImage(path.join(base,'art',key+'.webp')));
const {document:doc}=parseHTML('<div id="liveArena"><div class="unit"><div class="rim"></div></div><div class="unit enemy"><div class="rim"></div></div></div>');
const arena=doc.getElementById('liveArena');
const sky=Object.assign(createCanvas(W,H),{clientWidth:W/2,clientHeight:H/2,parentElement:arena,dataset:{zone:'0'}});
const app={view:'zones',state:{sex:'female',speed:3},reduced:true,settings:{fps:30,dpr:2,particles:1,quality:2}};
let frame,engine,native=false;
const host={Yun:G,devicePixelRatio:2,YunBattle:{frame(f){if(native)return false;engine.draw(f);return true}}};
const document={createElement:()=>createCanvas(1,1),getElementById:()=>sky,querySelector:()=>sky,documentElement:{dataset:{}}};
const ctx=vm.createContext({window:host,document,Path2D,requestAnimationFrame:f=>frame=f,setTimeout:cb=>cb()});
for(const f of ['motion.js','landscape.js'])vm.runInContext(fs.readFileSync(path.join(base,f),'utf8'),ctx);
const art=host.YunScenery;
let now=0;
function draw(label,visible){
  const surface=createCanvas(W,H),g=surface.getContext('2d');
  if(native){
    frame(now+=1000);g.drawImage(sky,0,0);
  }else{
    frame(now+=1000);
    const raw=new Uint8Array(W*H*4),img=g.createImageData(W,H);
    gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,raw);
    assert.equal(gl.getError(),gl.NO_ERROR);
    for(let i=0;i<H;i++)img.data.set(raw.subarray(i*W*4,(i+1)*W*4),(H-1-i)*W*4);
    g.putImageData(img,0,0);
  }
  assert.equal(arena.hasAttribute('data-portrait'),visible);
  assert.equal(arena.hasAttribute('data-hero-ready'),visible);
  if(process.env.ENTRY_CAPTURE)fs.writeFileSync(path.join(process.env.ENTRY_CAPTURE,(native?'canvas-':'pixi-')+label+'.png'),surface.toBuffer('image/png'));
  return [W/4,3*W/4].map(x=>g.getImageData(x-104,40,208,208).data);
}
function delta(a,b){
  let total=0;for(let i=0;i<a.length;i++)total+=Math.abs(a[i]-b[i]);return total/a.length;
}
async function main(){
  await Promise.all(['realmscapes','sword-jade','sword-peach',...G.zones.map(z=>'entry-'+z.i),
    ...Array.from({length:28},(_,i)=>'legends'+i)].map(load));
  require('../../dist/'+require('../../dist/release.json').engine);
  engine=await window.YunPixiFactory(art,()=>{throw Error('GL context lost')});
  art.install('realmscapes',images.get('realmscapes'));
  art.start(()=>app);
  arena.dataset.mob='32';
  for(native of [true,false]){
    for(const name of ['entry-0','sword-peach','legends8'])art.install(name,null);
    const waiting=draw('waiting',false);
    art.install('entry-0',images.get('entry-0'));const small=draw('entry',true);
    for(const name of ['sword-peach','legends8'])art.install(name,images.get(name));
    const full=draw('full',true);
    for(const side of [0,1]){
      const appears=delta(waiting[side],small[side]),changes=delta(small[side],full[side]);
      assert.ok(appears>2&&changes>.2&&changes<appears,JSON.stringify({native,side,appears,changes}));
    }
    console.log(native?'Canvas':'PixiJS','both sides updated after delayed image delivery');
  }
  // Compare every packed cell with the corresponding original at the same size.
  // Detect stale route ordering as well as blank or badly cropped cells.
  const surface=createCanvas(96,96),g=surface.getContext('2d');
  let count=0,max=0;
  for(const z of G.zones){
    const pack=images.get('entry-'+z.i),foes=art.entryRoster(G,z.i);
    for(let i=0;i<foes.length+2;i++){
      const key=i<2?art.heroSheet(!!i):'legends'+(foes[i-2]>>2);
      art.install(key,images.get(key));
      g.clearRect(0,0,96,96);
      if(i<2)art.paintHero(g,96,!!i,0);else art.paintMonster(g,96,foes[i-2]);
      const actual=g.getImageData(0,0,96,96).data;
      g.clearRect(0,0,96,96);g.drawImage(pack,(i%5)*96,Math.floor(i/5)*96,96,96,0,0,96,96);
      const packed=g.getImageData(0,0,96,96).data;
      const error=delta(actual,packed);
      assert.ok(error<12&&packed.some((v,k)=>k%4===3&&v>200),z.name+' '+i+' '+error);
      max=Math.max(max,error);count++;
    }
  }
  console.log(count,'entry poses compared, max mean pixel error',max.toFixed(2));
  engine.destroy();
}
main().catch(e=>{console.error(e);process.exitCode=1});
