import {ensemble} from './ensemble';
import {Container,Sprite,Texture,WebGLRenderer} from 'pixi.js';
import type {Cast,Frame,Factory,Point} from './model';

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
// Snap the outer edges, not the center. Odd pixel widths need a half-pixel
// center to avoid a second linear filter even on perfectly still frames.
function place(o:Sprite,x:number,y:number,px:number,dpr:number,alpha:number){
  const half=px/2;
  position(o,(Math.round(x*dpr-half)+half)/dpr,(Math.round(y*dpr-half)+half)/dpr,px/dpr,alpha);
}
// Small monochrome textures are tinted per cast. Keep additive highlights off
// the faces and reserve the brightest layer for the instant of contact.
function schoolMark(g:CanvasRenderingContext2D,school:number){
  g.translate(64,64);
  g.fillStyle='#fff';g.strokeStyle='#fff';g.lineJoin='round';g.lineWidth=2.5;
  g.shadowBlur=7;g.shadowColor='#ffffffbf';
  if(school===0){
    g.beginPath();g.moveTo(-48,-44);g.bezierCurveTo(62,-28,62,28,-48,44);
    g.bezierCurveTo(29,28,29,-28,-48,-44);g.fill();
    g.beginPath();g.moveTo(-26,-54);g.bezierCurveTo(77,-28,50,21,12,34);g.stroke();
  }else if(school===1){
    for(let n=0;n<5;n++){
      g.rotate(PI*.4);
      g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-24,-32,0,-54);
      g.quadraticCurveTo(24,-32,0,0);g.stroke();
      g.beginPath();g.moveTo(0,-9);g.quadraticCurveTo(-12,-24,0,-43);
      g.quadraticCurveTo(12,-24,0,-9);g.fill();
    }
  }else if(school===2){
    g.rotate(.78);g.strokeRect(-34,-34,68,68);g.strokeRect(-27,-27,54,54);
    g.rotate(-.78);g.beginPath();g.moveTo(-53,29);g.lineTo(-15,-8);g.lineTo(-4,0);g.lineTo(30,-45);
    g.lineTo(13,-8);g.lineTo(27,-6);g.lineTo(-29,41);g.lineTo(-9,12);g.fill();
  }else if(school===3){
    for(let n=0;n<6;n++){
      g.rotate(PI/3);g.beginPath();g.moveTo(0,0);g.lineTo(-6,-34);g.lineTo(0,-56);g.lineTo(6,-34);g.fill();
      g.beginPath();g.moveTo(-13,-37);g.lineTo(0,-23);g.lineTo(13,-37);g.stroke();
    }
  }else{
    for(let n=0;n<3;n++){
      g.rotate(2*PI/3);g.beginPath();g.moveTo(0,-12);
      g.bezierCurveTo(22,-42,-17,-50,-36,-44);g.bezierCurveTo(36,-82,63,-2,23,16);
      g.quadraticCurveTo(43,-15,17,-30);g.quadraticCurveTo(23,-12,0,-12);g.fill();
    }
    g.beginPath();g.arc(0,0,9,0,PI*2);g.fill();
  }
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
  const marks=Array.from({length:5},(_,i)=>texture(bitmap(128,128,g=>schoolMark(g,i))));
  const star=texture(bitmap(96,96,g=>{
    g.translate(48,48);g.fillStyle='#fff';g.beginPath();
    for(let i=0;i<8;i++){const l=i%2?6:46;g.lineTo(l*cos(i*PI/4),l*sin(i*PI/4))}
    g.fill();
  }));
  const shade=texture(bitmap(96,96,g=>{
    const grad=g.createRadialGradient(48,48,5,48,48,48);
    grad.addColorStop(0,'#031220cf');grad.addColorStop(1,'#03122000');
    g.fillStyle=grad;g.fillRect(0,0,96,96);
  }));
  const companionShadow=add(shade),companion=add();
  let companionImage:HTMLCanvasElement|undefined;
  const ground=add(shade),base=add(shade),ring=add(seal),warning=add(seal);
  const halo=add(orb),echoes=[add(),add()],hero=add(),enemy=add(),edge=add(star);
  const sparks=Array.from({length:32},()=>add(sliver));
  const light=add(orb),spell=add(orb),trail=add(sliver),recoil=add(orb),glint=add(star);
  for(const o of [halo,edge,light,spell,trail,recoil,glint,...sparks])o.blendMode='add';
  let room='',monsterKey='',poseKey='';
  let lastHost:HTMLElement|undefined,actor:Point,foe:Point;
  let cast:Cast|undefined;
  const poses=new Map<number,Texture>(),monsterPoses=new Map<number,Texture>();
  function clearMonster(){
    enemy.texture=Texture.EMPTY;
    for(const tex of monsterPoses.values())if(tex!==Texture.EMPTY)tex.destroy(true);
    monsterPoses.clear();monsterKey='';
  }
  function free(o:Sprite){
    const t=o.texture;o.texture=Texture.EMPTY;
    if(t!==Texture.EMPTY)t.destroy(true);
  }
  function clearPoses(){
    for(const s of [hero,...echoes])s.texture=Texture.EMPTY;
    for(const t of poses.values())t.destroy(true);
    poses.clear();poseKey='';
  }
  const group=ensemble(renderer);
  let inParty=false;
  function release(){
    group.release();inParty=false;
    free(companion);companionImage=undefined;
    clearPoses();free(scene);clearMonster();room='';
    cast=lastHost=undefined;
  }
  function drawEnemy(f:Frame,index:number,px:number){
    const {mob,arena}=f;
    const {portraits,dots}=f.settings;
    const deck=art.monsterDeck(mob);
    if(portraits||(!dots&&!art.revision('duel'+deck)))index=0;
    const loaded=art.revision(dots?art.dotEnemy(mob).name:portraits?art.faceSheet(mob):'legends'+deck);
    // One cache per opponent and display size. Changing pose or receiving
    // the action sheet must not evict the already sharp idle texture.
    const key=[mob,px,portraits,dots,loaded].join('/');
    if(monsterKey!==key){clearMonster();monsterKey=key}
    // Keep at most three enemy textures, including multiple counters in one fight.
    let next=loaded?monsterPoses.get(index):Texture.EMPTY;
    if(!next){
      const side=dots?art.dotEnemy(mob).side:Math.min(portraits?336:art.monsterCellSize(mob,index),px);
      let ready=false;
      const drawn=bitmap(side,side,g=>{ready=art.paintMonster(g,side,mob,index,portraits,dots)});
      if(dots)drawn.source.scaleMode='nearest';
      if(!ready)drawn.destroy(true);
      next=ready?drawn:Texture.EMPTY;
      monsterPoses.set(index,next);
    }
    if(next!==enemy.texture)enemy.texture=next;
    enemy.visible=next!==Texture.EMPTY;
    if(enemy.visible!==arena.hasAttribute('data-portrait')){
      if(enemy.visible)arena.setAttribute('data-portrait','');
      else arena.removeAttribute('data-portrait');
    }
  }
  function paint(f:Frame){
    if(destroyed||renderer.gl.isContextLost())throw new Error('WebGL context lost');
    if(inParty!==!!f.party){release();inParty=!!f.party}
    if(f.party){group.draw(f);return}
    const {arena,w,h,zone:z,female,now,settings:o}=f;
    const dpr=f.density??art.battleDpr(w,h,o,globalThis.devicePixelRatio||1);
    const key=[w,h,z,dpr,art.revision('realmscapes')].join('/');
    if(lastHost!==arena||key!==room){
      actor=art.anchor(arena,'.unit:not(.enemy) .rim',w,h,.26);
      foe=art.anchor(arena,'.unit.enemy .rim',w,h,.74);
      if(lastHost!==arena){cast=undefined;lastHost=arena}
      if(key!==room){
        renderer.resize(w,h,dpr);
        const next=bitmap(canvas.width,canvas.height,g=>{g.scale(canvas.width/w,canvas.height/h);art.landscape(g,w,h,z)});
        free(scene);scene.texture=next;scene.position.set(w/2,h/2);scene.width=w;scene.height=h;room=key;
      }
    }
    const still=o.eco||f.reduced,t=still?0:f.time,col=glow[z]||0xd1eafe;
    const count=still?0:Math.ceil(29*o.particles);
    for(let i=0;i<mist.length;i++){
      const s=mist[i]!;s.visible=!still;
      if(s.visible)position(s,w*((i*.327+t*.025)%1),h*(.46+.092*i),w*.54,.10,0,.08);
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
    const a=actor,b=foe,r=a.r;
    const {cue,p,frame,dx,dy,dash,gather,fall,vanished,block,knock,flash,ex,ey,enemyFrame,brace,air:elevation,reflected}=art.action(f,a,b,cast);
    const u=a.x+dx,v=a.y+dy;
    const {portraits,dots}=o,heroSize=r*(portraits?2:2.64);
    const boss=arena.classList.contains('boss');
    const elite=dots&&arena.classList.contains('elite');
    const dotsPx=dots?art.dotSpans(a,b,boss,w,dpr,f.mob,elite):null;
    const heroPx=dotsPx?.hero??Math.round(heroSize*dpr),side=dots?art.dotSizes.hero:Math.min(portraits?416:336,heroPx);
    const identity=[female,side,portraits,dots,art.revision(art.heroSheet(female,portraits,dots))].join('/');
    if(identity!==poseKey){clearPoses();poseKey=identity}
    function cel(index:number){
      if(portraits)index=0;
      let value=poses.get(index);
      if(!value){
        value=bitmap(side,side,g=>art.paintHero(g,side,female,index,portraits,dots));
        if(dots)value.source.scaleMode='nearest';
        poses.set(index,value);
      }
      return value;
    }
    const school=Math.min(4,Math.max(0,cue?.school??0));
    const color=cue?.critical?0xffcc65:ink[school]||0x93eeff;
    const charge=arena.classList.contains('danger');
    const size=b.r*(portraits?2:boss?2.32:2.04),enemyPx=dotsPx?.foe??Math.round(size*dpr);
    const center=(portraits?ey:ey+b.r*1.1-(dots?enemyPx/dpr*.45:size*.48))-vanished*b.r*.52;
    const friend=art.follower(f,a);
    if(friend?.image!==companionImage){
      free(companion);companionImage=friend?.image;
      if(friend){
        companion.texture=Texture.from(friend.image,true);
        if(friend.dots)companion.texture.source.scaleMode='nearest';
      }
    }
    companion.visible=!!friend;companionShadow.visible=!!friend?.foot;
    if(friend){
      if(friend.foot)position(companionShadow,friend.x,friend.foot,r*1.7,1,0,.17);
      place(companion,friend.x,friend.y,friend.px,dpr,1);
    }
    position(ground,u,a.y+r*1.12,r*2.48,1,0,.17);
    position(base,ex,b.y+b.r*1.10,b.r*(2.42-elevation*.55),(1-elevation*.69)*(1-vanished),0,.17);
    ring.tint=female?0xffd2e6:0xb8fff2;
    position(ring,u,a.y+r*1.08,r*(2.3+.08*sin(t*2)),.86,0,.4);
    const sigil=elite&&!charge&&brace<=.03&&!vanished;
    warning.visible=!!sigil||charge||(!still&&brace>.03);
    if(warning.visible){
      warning.tint=sigil?0xffd477:0xff8056;
      position(warning,ex,b.y+b.r*1.04,b.r*(sigil?2.05:2.24+.19*sin(t*7)+brace*.25),sigil ? .65 : charge ? .93 : brace*.77,0,.48);
    }
    halo.tint=color;
    position(halo,u,v,r*3.25,.1+.22*gather);
    for(let i=0;i<echoes.length;i++){
      const ghost=echoes[i]!;
      ghost.visible=!still&&o.quality>0&&dash>.05&&(!i||(!cue?.fast&&o.quality===2));
      if(!ghost.visible)continue;
      const previous=frame>=16?frame:frame<8?Math.max(3,frame-1-i):7-i;
      ghost.texture=cel(previous);ghost.tint=color;
      position(ghost,a.x+dx*(.51-.34*i),v+2*i+(dots?(heroSize-heroPx/dpr)*.425:0),heroPx/dpr,(.3-.16*i)*dash);
    }
    hero.texture=cel(frame);hero.tint=block>.63&&!cue?.guard?0xffc4ad:0xffffff;
    place(hero,u,v+(dots?(heroSize-heroPx/dpr)*.425:0),heroPx,dpr,cue?.loss?1-.8*fall:1);
    drawEnemy(f,enemyFrame,enemyPx);
    if(enemy.visible){
      place(enemy,ex,center,enemyPx,dpr,1-vanished);
      enemy.tint=reflected?0xbaffff:knock>.52?0xffddbc:charge||brace>.6?0xffd2ae:0xffffff;
    }
    edge.visible=!dots&&!portraits&&!cue&&!still&&!!art.revision(art.heroSheet(female));
    if(edge.visible){
      const tip=art.bladeTip(female);
      position(edge,u+r*tip.x,v+r*tip.y,r*(.22+.12*sin(t*4)),.76,t*.68);
    }
    const flight=clamp((p-.12)/.15),travel=sin(flight*PI);
    spell.visible=trail.visible=!!cue&&p>.12&&p<.29;
    if(trail.visible){
      const x=a.x+r*.46+(b.x-a.x-r*.46)*flight;
      const y=a.y+(b.y-a.y)*flight-r*(cue?.skill ? .38 : .12)*travel;
      spell.texture=marks[cue?.skill?school:0]!;
      spell.tint=trail.tint=color;
      position(trail,x-r*.68,y,r*1.9,travel,-.21*cos(flight*PI));
      position(spell,x,y,r*(cue?.skill?1.38:.82),.97*travel,school===0?-.34:flight*1.5);
    }
    light.tint=reflected?0x86eaff:brace>0?0xffbb58:color;
    position(light,ex,center,b.r*2.8,flash*(cue?.critical ? .72 : .45)+brace*.24+(reflected ? .43*knock : 0));
    glint.tint=color;position(glint,ex,center,b.r*(cue?.critical?2.9:1.9),flash,-.55,.48);
    recoil.tint=cue?.guard?0x8df3ff:0xff9f77;
    position(recoil,u,v,r*2.4,.36*block);
    const rad=clamp((p-.255)/.6);
    const burst=cue&&rad>0&&rad<1?Math.ceil((cue.skill||cue.critical?32:11)*o.particles*(cue.fast ? .55 : 1)):0;
    for(let i=0;i<sparks.length;i++){
      const s=sparks[i]!;s.visible=i<burst;
      if(!s.visible)continue;
      const angle=i*2.39996+.2*rad,len=b.r*(.1+(1-(1-rad)**3)*(.8+(i%6)*.21));
      s.texture=school===1?petal:i%5===0?star:sliver;s.tint=i%3?color:0xfff0b9;
      const width=s.texture===sliver ? .5+.1*(i%4) : .19;
      position(s,b.x+cos(angle)*len,b.y+sin(angle)*len+20*rad*rad,b.r*width,(1-rad)**1.3,angle);
    }
    if(p>=1)cast=undefined;
    renderer.render(stage);
  }
  return {canvas,version:'WebGL '+renderer.context.webGLVersion,draw:paint,cast:e=>{cast=e},
    bytes(){
      // Count unique live scene textures, leaving backend overhead out of the estimate.
      const set=new Set([...shared,...poses.values(),...monsterPoses.values(),scene.texture,companion.texture]);
      set.delete(Texture.EMPTY);
      let total=group.bytes();for(const t of set)total+=4*t.width*t.height;
      return total;
    },
    release,destroy(){
      if(destroyed)return;
      destroyed=true;canvas.removeEventListener('webglcontextlost',lost);
      release();group.destroy();stage.destroy({children:true});for(const t of shared)t.destroy(true);
      renderer.destroy();canvas.remove();
    }};
};
