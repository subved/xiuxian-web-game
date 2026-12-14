import {Container,Sprite,Texture,WebGLRenderer} from 'pixi.js';
import type {Cast,Frame,Factory} from './model';

const sheets=['spirits','ancients','wilds','beyond','thicket','celestials','tempest'];
const glow=[0xb9ffd6,0xc0efff,0xffb64d,0xae87ff,0x64f9dd,0xd6c1ff,0x81caff,0xd4fffb,0xffbbda,0xc9d6ff];
const ink=[0x88eaff,0x8ef4ac,0xffcb62,0x7fc7ff,0xff7548];
const clamp=(x:number)=>Math.min(1,Math.max(0,x));
const {sin,cos,PI}=Math;
function bitmap(w:number,h:number,draw:(g:CanvasRenderingContext2D)=>void){
  const c=document.createElement('canvas');
  c.width=Math.ceil(w);c.height=Math.ceil(h);
  const g=c.getContext('2d');
  if(!g)throw new Error('Texture unavailable');
  draw(g);return Texture.from(c,true);
}
function position(o:Sprite,x:number,y:number,size:number,alpha=1,angle=0,ratio=1){
  o.position.set(x,y);o.rotation=angle;o.alpha=alpha;
  o.scale.set(size/o.texture.width,size*ratio/o.texture.width);
}
interface Point{x:number;y:number;r:number}
function anchor(host:HTMLElement,selector:string,w:number,h:number,side:number):Point{
  const rect=host.getBoundingClientRect();
  const a=host.querySelector(selector)?.getBoundingClientRect();
  if(!a?.width||!rect.width||!rect.height)return {x:w*side,y:h*.35,r:h*.21};
  return {x:(a.left+a.width/2-rect.left)*w/rect.width,
    y:(a.top+a.height/2-rect.top)*h/rect.height,r:a.width*.5*w/rect.width};
}

// This renderer consumes live encounters. Static art is rasterized once per
// room or pose. Pixi composites and animates individual sprites every frame.
export const createBattle:Factory=async (art,onLoss)=>{
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  const renderer=new WebGLRenderer();
  let destroyed=false;
  const lost=(event:Event)=>{event.preventDefault();if(!destroyed)onLoss()};
  canvas.addEventListener('webglcontextlost',lost);
  try{
    await renderer.init({canvas,width:2,height:2,resolution:1,preferWebGLVersion:2,
      antialias:false,backgroundAlpha:1,autoDensity:false});
  }catch(err){
    canvas.removeEventListener('webglcontextlost',lost);
    try{renderer.destroy()}catch{/* Renderer may not have created a view. */}
    throw err;
  }
  const stage=new Container(),shared:Texture[]=[];
  const texture=(t:Texture)=>{shared.push(t);return t};
  const orb=texture(bitmap(80,80,g=>{
    const r=g.createRadialGradient(40,40,0,40,40,40);
    r.addColorStop(0,'#fff');r.addColorStop(.18,'#ffffffca');r.addColorStop(1,'#ffffff00');
    g.fillStyle=r;g.fillRect(0,0,80,80);
  }));
  const sliver=texture(bitmap(72,16,g=>{
    const r=g.createLinearGradient(0,0,72,0);
    r.addColorStop(0,'#ffffff00');r.addColorStop(.82,'#fff');r.addColorStop(1,'#ffffff66');
    g.fillStyle=r;g.beginPath();g.moveTo(0,8);g.lineTo(56,5);g.lineTo(72,8);g.lineTo(56,11);g.fill();
  }));
  const petal=texture(bitmap(30,18,g=>{
    g.beginPath();g.moveTo(1,9);g.quadraticCurveTo(13,-7,29,9);
    g.quadraticCurveTo(18,21,1,9);g.fillStyle='#ffffffcb';g.fill();
    g.fillStyle='#fff';g.fillRect(5,8,17,1);
  }));
  const seal=texture(bitmap(256,112,g=>art.seal(g,128,56,112,.7,'#ffdd8b',.39)));
  const add=(t:Texture=Texture.EMPTY)=>{
    const o=new Sprite(t);o.anchor.set(.5);stage.addChild(o);return o;
  };
  const scene=add(),mist=Array.from({length:4},()=>add(orb));
  const air=Array.from({length:53},()=>add(orb));
  const halo=add(orb),ring=add(seal),hero=add(),enemy=add();
  const sparks=Array.from({length:34},()=>add(sliver));
  const light=add(orb),spell=add(orb),trail=add(sliver),recoil=add(orb);
  for(const o of [light,spell,trail,recoil,...sparks])o.blendMode='add';
  let room='',portrait=-1,source=-1,photo:HTMLImageElement|undefined,poseKey='';
  let lastHost:HTMLElement|undefined,actor:Point,foe:Point;
  let cast:Cast|undefined;
  const poses=new Map<number,Texture>();
  function free(o:Sprite){
    const t=o.texture;o.texture=Texture.EMPTY;
    if(t!==Texture.EMPTY)t.destroy(true);
  }
  function clearPoses(){
    hero.texture=Texture.EMPTY;
    for(const t of poses.values())t.destroy(true);
    poses.clear();poseKey='';
  }
  function release(){
    clearPoses();free(scene);free(enemy);room='';source=portrait=-1;
    photo=undefined;cast=undefined;lastHost=undefined;
  }
  function drawEnemy(f:Frame){
    const {mob,arena}=f;
    if(mob!==portrait){
      enemy.visible=false;
      if(arena.hasAttribute('data-portrait'))arena.removeAttribute('data-portrait');
      const k=Math.floor(mob/16),file=sheets[k];
      if(!file||!Number.isInteger(mob))return;
      if(k!==source){
        source=k;photo=new Image();
        photo.src='../art/'+file+'.webp'+(k===0?'?v=dusk':'');
      }
      if(!photo?.complete||!photo.naturalWidth)return;
      const img=photo,sw=img.naturalWidth/4,sh=img.naturalHeight/4;
      const size=Math.min(300,Math.max(96,Math.ceil(foe.r*4)));
      const next=bitmap(size,size,g=>{
        g.beginPath();g.arc(size/2,size/2,size/2,0,2*PI);g.clip();
        g.drawImage(img,(mob%4)*sw,Math.floor(mob%16/4)*sh,sw,sh,0,0,size,size);
      });
      free(enemy);enemy.texture=next;portrait=mob;
    }
    enemy.visible=true;
    if(!arena.hasAttribute('data-portrait'))arena.setAttribute('data-portrait','');
  }
  function paint(f:Frame){
    if(destroyed||renderer.gl.isContextLost())throw new Error('WebGL context lost');
    const {arena,w,h,zone:z,female,now,settings:o}=f;
    const dpr=Math.min(globalThis.devicePixelRatio||1,o.dpr,2048/w,1536/h);
    const key=[w,h,z,dpr].join('/');
    if(lastHost!==arena||key!==room){
      actor=anchor(arena,'.unit:not(.enemy) .rim',w,h,.26);
      foe=anchor(arena,'.unit.enemy .rim',w,h,.74);
      if(lastHost!==arena){cast=undefined;lastHost=arena}
      if(key!==room){
        renderer.resize(w,h,dpr);
        const next=bitmap(w*dpr,h*dpr,g=>{g.scale(dpr,dpr);art.landscape(g,w,h,z)});
        free(scene);scene.texture=next;scene.position.set(w/2,h/2);scene.width=w;scene.height=h;room=key;
      }
    }
    const still=o.eco||f.reduced,t=still?0:f.time,col=glow[z]||0xd1eafe;
    const count=still?0:Math.ceil(53*o.particles);
    for(let i=0;i<mist.length;i++){
      const s=mist[i]!;s.visible=!still;
      if(s.visible)position(s,w*((i*.327+t*.025)%1),h*(.46+.092*i),w*.75,.2,0,.105);
    }
    for(let i=0;i<air.length;i++){
      const s=air[i]!;s.visible=i<count;
      if(!s.visible)continue;
      const x=w*((i*.615+t*(i%3+1)*.014)%1),y=h*((i*.387+t*(i%5+2)*.04)%1)*.84;
      const leaves=z===0||z===8,streak=z===9||z===2||z===5;
      s.texture=leaves?petal:streak?sliver:orb;s.tint=col;
      position(s,x,z===2?h*.8-y:y,leaves?6+i%4:streak?15+i%9:4+i%8,
        .44+.25*sin(t+i),leaves?t+i:streak?(z===9?1.9:1.28):0);
    }
    const p=cast&&!f.reduced?clamp((now-cast.at)/cast.duration):1;
    const kick=!still&&p<.64?sin(p/.64*PI):0;
    const hit=p>.2&&p<.8?sin((p-.2)/.6*PI):0;
    const recoilPhase=!still&&p>.49?sin((p-.49)/.51*PI):0;
    const fading=cast?.defeated?recoilPhase:0;
    const a=actor,b=foe,r=a.r;
    const dx=cast?.fast?9:16;
    const u=a.x+kick*dx,v=a.y+1.7*sin(t*2.1)-kick*3;
    const frameSize=Math.min(280,Math.max(112,Math.round(r*2.65*dpr)));
    const identity=[female,frameSize].join('/');
    if(identity!==poseKey){clearPoses();poseKey=identity}
    const index=kick>.06?8+Math.round(kick*6):Math.floor(t*4)%8;
    let texture=poses.get(index);
    if(!texture){
      texture=bitmap(frameSize,frameSize,g=>{
        const pose=index>=8?(index-8)/6:0;
        art.adept(g,frameSize*.51,frameSize*.51,frameSize*.79,index<8?index*PI/8:pose*.7,female,false,pose);
      });
      poses.set(index,texture);
    }
    hero.texture=texture;
    halo.tint=col;position(halo,u,v,3.6*r,.35+.12*sin(t*2));
    position(ring,u,v+r*.85,r*(2.12+.08*sin(t*3)),.9);
    position(hero,u,v,r*2.66,cast?.loss?1-.65*recoilPhase:1,cast?.incoming?-.075*recoilPhase:0);
    drawEnemy(f);
    if(enemy.visible){
      const charge=arena.classList.contains('danger');
      const size=b.r*(2+.046*sin(t*2.2));
      position(enemy,b.x+(still?0:hit*6),b.y-fading*9,size,1-fading*.75);
      enemy.tint=charge?0xffd0a4:0xffffff;
    }
    const color=cast?.critical||cast?.drop?0xffca61:ink[cast?.school??0]||0x93eeff;
    const flight=clamp(p*3.2),travel=Math.sin(flight*PI);
    trail.visible=spell.visible=!!cast&&p<.313&&!f.reduced;
    if(trail.visible){
      const fx=u+(b.x-u)*flight,fy=v+(b.y-v)*flight-18*travel;
      spell.tint=trail.tint=color;position(spell,fx,fy,r*.96,travel*.97);
      position(trail,fx-r*.65,fy,r*1.85,travel,-.31*cos(flight*PI));
    }
    light.tint=color;position(light,b.x,b.y,b.r*3,hit*(cast?.critical ? .92 : .52));
    recoil.tint=cast?.guard?0x8df3ff:0xff9f77;
    position(recoil,a.x,a.y,r*2.7,cast?.incoming ? .47*recoilPhase : 0);
    const rad=clamp((p-.18)/.82);
    const burst=cast&&rad>0&&rad<1?Math.ceil((cast.skill||cast.critical?34:15)*o.particles*(cast.fast ? .6 : 1)):0;
    for(let i=0;i<sparks.length;i++){
      const s=sparks[i]!;s.visible=i<burst;
      if(!s.visible)continue;
      const angle=i*2.39996+.42*rad,len=b.r*(.38+rad*(.81+(i%6)*.22));
      s.tint=i%3?color:0xfff0b9;
      position(s,b.x+cos(angle)*len,b.y+sin(angle)*len+8*rad*rad,b.r*(.44+.11*(i%4)),(1-rad)**1.4,angle);
    }
    if(p>=1)cast=undefined;
    renderer.render(stage);
  }
  return {canvas,version:'WebGL '+renderer.context.webGLVersion,draw:paint,cast:e=>{cast=e},
    release,destroy(){
      if(destroyed)return;
      destroyed=true;canvas.removeEventListener('webglcontextlost',lost);
      release();stage.destroy({children:true});for(const t of shared)t.destroy(true);
      renderer.destroy();canvas.remove();
    }};
};
