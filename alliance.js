/* Formation, duels and bosses are scenes on the same clock, renderer and atlas cache as dungeons. */
(function(root){
'use strict';
const pi=Math.PI,{sin,cos}=Math,unit=x=>Math.max(0,Math.min(1,x));
const wave=(p,a,b)=>sin(pi*unit((p-a)/(b-a)));
const inks=['#b1f0ff','#ffd48e','#7ff5c6','#87cfff','#e1beff','#c1ff71','#ffba79','#ff737e','#ffe895','#f39088','#ff9450'];
const sceneNames=['首领','游历','大比','切磋'];
const spirit=[5,3,10,7,1,4,0,1,5];
function surface(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));return c;
}
// Rasterize small reusable paint strokes once, then animate their sprites.
function brush(kind,k){
  const hue=inks[k];
  return surface(136,136,g=>{
    g.translate(68,68);g.fillStyle=hue;g.strokeStyle=hue;g.lineWidth=2;
    g.shadowBlur=5;g.shadowColor=hue;
    const circle=(r,start=0,span=pi*2)=>{g.beginPath();g.arc(0,0,r,start,start+span);g.stroke()};
    if(kind==='shard'){
      g.fillStyle=hue;g.fillRect(-20,-50,40,100);g.fillRect(-50,-20,100,40);
      g.fillStyle='#fff9cf';g.fillRect(-16,-16,32,32);
    }else if(kind==='glow'||kind==='shadow'){
      const grad=g.createRadialGradient(0,0,1,0,0,68);
      grad.addColorStop(0,kind==='shadow'?'#010e1bf2':'#fffbe9');
      grad.addColorStop(.37,kind==='shadow'?'#07121cc9':hue+'aa');
      grad.addColorStop(1,kind==='shadow'?'#07121c00':hue+'00');
      g.shadowBlur=0;g.fillStyle=grad;g.fillRect(-68,-68,136,136);return;
    }
    if(kind==='seal'){
      circle(58);g.lineWidth=1;circle(53);circle(34);
      for(let j=0;j<8;j++){
        g.rotate(pi/4);g.strokeRect(-9,40,18,3);g.beginPath();g.moveTo(-14,29);g.lineTo(0,52);g.lineTo(14,29);g.stroke();
        g.fillRect(-1,55,2,8);
      }
      g.strokeStyle='#fff4c3';for(let j=0;j<3;j++){g.rotate(pi/3);g.strokeRect(-21,-21,42,42)}
    }else if(kind==='slice'){
      for(let j=0;j<3;j++){
        g.beginPath();g.moveTo(-58,47);g.quadraticCurveTo(-16,-53,58,-50);
        g.quadraticCurveTo(-2,-34,-58,47);g.fill();g.rotate(.17);g.scale(.86,.88);
        g.fillStyle=j?'#ffffffba':'#fff8dd';
      }
    }else if(kind==='spark'){
      for(let j=0;j<4;j++){
        g.rotate(pi/2);g.beginPath();g.moveTo(-7,0);g.lineTo(0,60);g.lineTo(7,0);g.fill();
      }
      g.fillStyle='#fff';g.beginPath();g.arc(0,0,8,0,2*pi);g.fill();
    }else if(kind==='impact'){
      for(let j=0;j<3;j++){g.lineWidth=5-j;circle(55-9*j,.7*j,pi*1.55)}
      g.strokeStyle='#fffad7';circle(51,1,1.9);
    }else if(kind==='dart'){
      g.beginPath();g.moveTo(-62,0);g.lineTo(27,-7);g.lineTo(60,0);g.lineTo(27,7);g.fill();
      g.strokeStyle='#fff';g.beginPath();g.moveTo(-36,0);g.lineTo(56,0);g.stroke();
    }else if(kind==='lotus'){
      for(let j=0;j<7;j++){
        g.rotate(2*pi/7);g.beginPath();g.moveTo(0,0);g.bezierCurveTo(-29,30,-5,40,0,57);g.bezierCurveTo(5,40,29,30,0,0);g.stroke();
      }
      g.fillStyle='#fff9cc';g.fillRect(-4,-16,8,32);g.fillRect(-16,-4,32,8);
    }else if(kind==='ice'){
      for(let j=0;j<6;j++){
        g.rotate(pi/3);g.beginPath();g.moveTo(0,0);g.lineTo(0,-59);g.moveTo(-17,-38);g.lineTo(0,-25);g.lineTo(17,-38);g.stroke();
      }
    }else if(kind==='vine'){
      for(let j=0;j<5;j++){
        g.rotate(2*pi/5);g.beginPath();g.moveTo(-3,0);g.bezierCurveTo(22,-19,8,-38,0,-56);
        g.bezierCurveTo(-27,-15,-10,-9,-3,0);g.fill();
      }
    }else if(kind==='wing'){
      for(const d of [-1,1]){
        g.save();g.scale(d,1);for(let j=0;j<5;j++){
          g.beginPath();g.moveTo(0,14);g.quadraticCurveTo(6,-13,32,-50);g.quadraticCurveTo(27,-5,0,14);g.fill();
          g.rotate(.23);g.scale(.95,.92);
        }g.restore();
      }
    }else if(kind==='bolt'){
      g.strokeStyle='#fff';g.lineWidth=3;
      for(let j=-1;j<=1;j++){
        g.beginPath();g.moveTo(0,-64);g.lineTo(j*15-4,-31);g.lineTo(j*11+6,-25);
        g.lineTo(j*28-3,0);g.lineTo(j*25+11,7);g.lineTo(j*47-6,62);g.stroke();
      }
    }
  });
}
const effects=['slice','impact','lotus','ice','seal','vine','wing','slice','seal','slice','bolt'];
// Each threshold has a distinct silhouette. Only the transient turn cue can
// launch a projectile. Reopening the battle shows the charge, never a replay.
const bossSigns=[['vine','dart'],['ice','impact'],['wing','spark'],['slice','seal'],
  ['seal','impact'],['spark','ice'],['bolt','wing'],[],['slice','dart']];
// Stable roster order. Each technique has a brush, palette and path.
const signatures=[
  ['ice',0,0],['slice',8,1],['lotus',2,2],['vine',5,3],['impact',9,1],
  ['seal',1,0],['ice',3,2],['seal',3,3],['wing',10,2],['bolt',1,1],
  ['wing',4,3],['dart',7,2],['seal',8,1],['lotus',4,3],['vine',9,2],
  ['slice',7,0],['wing',2,1],['spark',4,2],['bolt',0,3],['vine',2,0],['seal',2,3]
];
const bonds=['slice','lotus','ice','wing','seal','wing'];
root.YunAlliance=function(node,m,sex,bench=false,readActor){
  const art=root.YunScenery,driver=root.YunBattle,motion=root.YunMotion;
  if(!art||!driver?.scenes||!motion)return;
  const B=root.Yun.Bonds,sky=document.createElement('canvas');
  sky.className='partySky';sky.setAttribute('aria-hidden','true');
  const words=document.createElement('div');words.className='yStrikes';words.setAttribute('aria-hidden','true');
  node.replaceChildren(sky,words);
  const badges=Array.from({length:m.team.length+2},()=>{
    const text=document.createElement('span');words.append(text);return text;
  });
  const spar=m.kind===3,zone=spar?0:[0,7,2,3,6,5,9,4,0][m.target];
  const places=m.team.length===1?[[161,292,244]]:m.team.length<=3?
    [[235,282,194],[87,181,137],[100,326,154]]:[[289,256,165],[73,166,129],[193,160,127],[70,321,144],[192,331,143]];
  const order=m.team.map((_,i)=>i).sort((a,b)=>places[a][1]-places[b][1]);
  const brushes=new Map(),pool=[],items=[];
  const stamp=(shape,k=0)=>{
    const key=shape+k;
    if(!brushes.has(key))brushes.set(key,brush(shape,k));
    return brushes.get(key);
  };
  const floor=stamp('shadow'),hero=art.heroSheet(sex==='female');
  function sheet(name,cols,flip=false,offset=0,backup){
    const poses=new Map();let image=art.sheet(name);
    return index=>{
      if(!image){image=art.sheet(name);if(!image)return backup&&art.failed(name)?backup(index):null}
      if(!poses.has(index)){
        const size=image.naturalWidth/cols;
        const cell=index+offset,cel=surface(size,size,g=>{
          if(flip){g.translate(size,0);g.scale(-1,1)}
          g.drawImage(image,cell%cols*size,Math.floor(cell/cols)*size,size,size,0,0,size,size);
        });
        if(backup)cel.pixelCel=true;
        poses.set(index,cel);
      }
      return poses.get(index);
    };
  }
  let enemy,dots,usingDots,sprites=[];
  // A five-person formation can touch more sheets than the global LRU
  // when switching styles. Keep only this room's two sets until it closes.
  const styles=new Map();
  function bind(pixel){
    usingDots=pixel;
    const held=styles.get(pixel);
    if(held){enemy=held.enemy;sprites=held.sprites;return}
    sprites=[];
    const ally=(id,flip=false)=>{
      const legacy=()=>sheet('bonds/a'+id,6,flip);
      if(!pixel)return legacy();
      let fallback;
      const {name,cols,row}=art.dotActor(id+2);
      return sheet(name,cols,flip,row*cols,i=>(fallback??=legacy())(i));
    };
    const boss=()=>sheet('bonds/b'+m.target,3),lead=()=>sheet(hero,4);
    let oldBoss,oldLead;
    if(!spar&&m.target===8){
      // Reuse the game's three wolf poses in both visual styles.
      const idle=sheet('legends8',4,false,3),action=sheet('duel8',8,false,6);
      const wolf=i=>i?(action(i-1)||idle(0)):idle(0);
      enemy=pixel?sheet('dot/l35',3,false,0,wolf):wolf;
    }else enemy=spar?ally(m.target,true):pixel?sheet('dot/b'+m.target,3,false,0,i=>(oldBoss??=boss())(i%3)):boss();
    for(const [i,u] of m.team.entries()){
      sprites[i]=u.id!==-1?ally(u.id):pixel?sheet(art.heroSheet(sex==='female',false,true),4,false,0,
        k=>(oldLead??=lead())(k<16?k:k<20?0:k<28?7:14)):lead();
    }
    styles.set(pixel,{sprites,enemy});
  }
  let bg,bgReady=false;
  function background(){
    if(bgReady)return bg;
    const image=art.backdrop(zone);
    if(bg&&!image)return bg;
    bgReady=!!image;
    bg=surface(image?1152:2,image?576:1,g=>{
      if(!image){g.fillStyle='#253d48';g.fillRect(0,0,2,1);return}
      const atlas=image.naturalHeight>image.naturalWidth;
      const w=image.naturalWidth/(atlas?2:1),h=image.naturalHeight/(atlas?5:1);
      g.drawImage(image,atlas?zone%2*w+4:4,atlas?(zone>>1)*h+3:3,w-8,h-6,0,0,1152,576);
      const fade=g.createLinearGradient(0,0,0,576);
      fade.addColorStop(0,'#071b36a0');fade.addColorStop(.45,'#0f2a3a38');fade.addColorStop(1,'#031a24eb');
      g.fillStyle=fade;g.fillRect(0,0,1152,576);
    });
    return bg;
  }
  let camX=0,camY=0,labels=0,missing=false;
  function put(image,x,y,w,h=w,alpha=1,angle=0){
    if(!image){missing=true;image=stamp('seal',8);alpha*=.5}
    if(alpha<=.005||w<=0||h<=0)return;
    const i=items.length,part=pool[i]||(pool[i]={});
    part.image=image;part.x=x+camX;part.y=y+camY;part.w=w;part.h=h;
    part.alpha=unit(alpha);part.angle=angle;part.pixel=!!image.pixelCel;
    items.push(part);
  }
  function glyph(shape,k,x,y,size,alpha=1,angle=0,ratio=1){
    if(alpha>.005)put(stamp(shape,k),x,y,size,size*ratio,alpha,angle);
  }
  function caption(index,text,x,y,color,alpha){
    const e=badges[index];
    if(e.textContent!==text)e.textContent=text;
    e.style.cssText=`left:${x/7.2}%;top:${y/3.6}%;color:${color};opacity:${unit(alpha)}`;
    labels|=1<<index;
  }
  function number(n){return n>=10000?+(n/10000).toFixed(1)+'万':n}
  function scatter(x,y,count,progress,k,radius){
    if(progress<=0||progress>=1)return;
    for(let i=0;i<count;i++){
      const angle=i*2.39996+.29*progress,r=(.3+i%5*.15)*radius*(1-(1-progress)**3);
      glyph(dots?'shard':i%4?'dart':'spark',k,x+cos(angle)*r,y+sin(angle)*r*.72+22*progress*progress,dots?9+14*(1-progress):14+26*(1-progress),1-progress,dots?0:angle);
    }
  }
  // A transparent pass shared by WebGL and native rooms. Only allocate it
  // on the first elemental cast. compose() also owns pause, speed and teardown.
  let layer,pen;
  function elements(f,arts,p,owner,target,small,particles){
    const painter=root.YunElements;
    if(!owner||!painter?.visible(arts)||p>=1){
      if(layer&&!layer.hidden)layer.hidden=true;
      return;
    }
    if(!layer){
      layer=document.createElement('canvas');layer.className='yElements';
      pen=layer.getContext('2d');words.prepend(layer);
    }
    if(!pen)return;
    const w=Math.min(1152,Math.round(f.w*Math.min(2,f.density||1))),h=Math.round(w/2);
    if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
    layer.hidden=false;pen.setTransform(w/720,0,0,h/360,0,0);pen.clearRect(0,0,720,360);
    painter.paint(pen,arts,p,owner,target,small,particles);
  }
  let event,pausedAt=null,suspendedAt=null,disposed=false;
  const now=()=>performance.now();
  const room={
    sky,bench,scene:bench?'试阵':sceneNames[m.kind],dirty:true,paused:false,fast:false,sleeping:false,
    dispatch(data,fast){
      if(disposed)return;
      const t=now();pausedAt=null;
      event={...data,fast,at:t,duration:motion.duration(fast?3:1,false,true),critical:data.combo};
      room.dirty=true;room.sleeping=false;
    },
    suspend(on){
      if(on){if(suspendedAt===null)suspendedAt=now();return}
      if(suspendedAt!==null){
        const delta=now()-suspendedAt;
        if(event)event.at+=delta;
        if(pausedAt!==null)pausedAt+=delta;
        suspendedAt=null;room.dirty=true;
      }
    },
    compose,
    native(g,f){
      const sx=f.density*f.w/720,sy=f.density*f.h/360;
      g.save();
      for(const a of items){
        if(a.pixel){
          const side=Math.round(a.w*sx);
          g.setTransform(1,0,0,1,Math.round(sx*a.x-side/2),Math.round(sy*a.y-side/2));
          g.globalAlpha=a.alpha;g.imageSmoothingEnabled=false;
          g.drawImage(a.image,0,0,side,side);g.imageSmoothingEnabled=true;
          continue;
        }
        if(a.angle){
          const c=cos(a.angle),s=sin(a.angle);
          g.setTransform(sx*c,sy*s,-sx*s,sy*c,sx*a.x,sy*a.y);
        }else g.setTransform(sx,0,0,sy,sx*a.x,sy*a.y);
        g.globalAlpha=a.alpha;g.drawImage(a.image,-a.w/2,-a.h/2,a.w,a.h);
      }
      g.restore();
    },
    destroy(){
      disposed=true;brushes.clear();styles.clear();enemy=null;pool.length=items.length=sprites.length=0;
      event=bg=null;words.remove();sky.remove();
    }
  };
  const idle=m.team.map(u=>({id:u.id,role:u.role,hp:u.hp,damage:0}));
  function compose(f){
    const o=f.settings,still=o.eco||f.reduced;
    dots=!!o.dots;
    if(usingDots!==dots)bind(dots);
    const cue=event,p=still||!cue?1:motion.progress(pausedAt??f.now,cue);
    const live=p<1,fast=!!cue?.fast,combo=live&&cue.combo;
    const reply=live&&cue.reply>=0,from=reply?places[cue.reply]:null;
    const move=live&&cue.technique;
    const t=still?0:f.time,fx=(o.particles??1)*(fast?.55:1);
    const impact=wave(p,.229,.478),counter=reply?wave(p,.495,.852):0,recoil=reply?wave(p,.595,.885):0;
    const focus=cue?.actors[cue.focus],star=focus?.id>=0&&focus.cast?signatures[focus.id]:null;
    const hue=combo?8:star?star[1]:m.team[cue?.focus||0].role;
    const shake=live&&o.shake&&!fast?impact*(combo?4:1.45)+recoil*(m.turn%3?1:3):0;
    camX=shake*sin(p*101);camY=shake*.51*cos(p*87);
    labels=0;items.length=0;missing=false;
    put(background(),360,180,730,367);
    const fall=cue?.defeated?unit((p-(dots ? .46 : .38))/.45):Number(!m.hp);
    const side=spar?214:267,ex=544-107*counter+18*impact,ey=288+(still?0:cos(t*2)*2)+25*fall;
    const skin=spar?B.roster[m.target].role:spirit[m.target];
    const attack=reply&&p>=.514&&p<.81;
    const pose=attack?(spar?(p<.588?2:3):1):impact>.1||fall>0?(spar?5:2):0;
    // Follow the resolved phase, including revivals and multi-threshold hits.
    // An expedition can share a boss sheet without inheriting its raid phase.
    const phase=dots&&m.kind===0&&m.formation===undefined&&(m.target===2||m.target===6)?m.phase||0:0;
    put(floor,ex,ey,side,side*.16,1-fall);
    if(m.shield||m.minions)glyph('seal',8,ex,ey-side*.39,side,.46,t*.4);
    if(reply)glyph('seal',skin,ex,ey,side*.86,wave(p,.375,.66)*.79,0,.24);
    put(enemy(pose+phase*3),ex,ey-side*.46,side,side,1-.84*fall,dots?0:-fall*.24);
    if(m.moves&&!m.status&&B.chargedMove(m)&&!B.surgeAt(m)){
      glyph('seal',8,ex,ey-107,216,.54,t*.57);
      glyph(bossSigns[m.target][m.moves.used],skin,ex,ey-106,114,.63+.17*cos(t*5));
    }
    if(move){
      const pulse=wave(p,.31,.88);
      glyph('seal',move.blocked?8:skin,ex,ey-110,150+130*p,pulse*.88,-p*2.4);
      if(move.blocked)glyph('slice',8,ex,ey-113,240,pulse,-.34);
      else glyph(bossSigns[m.target][move.index],skin,ex,ey-119,212,pulse);
    }
    if(cue?.rebirth&&live){
      glyph('wing',10,ex,ey-145,245,wave(p,.31,.98));
      glyph('glow',8,ex,ey-80,207,wave(p,.42,.91));
    }
    if(!still&&m.hp&&!m.status){
      for(let i=0;i<Math.ceil(13*fx);i++){
        const a=73+i*137;
        glyph('spark',skin,(a+t*(4+i))%720,15+(a*13+(i%3+1)*t*3)%280,6+i%4,.36+.2*sin(t+i),t+i);
      }
    }
    let owner;
    for(const j of order){
      const u=m.team[j],a=cue?.actors[j]||idle[j],[x,y,size]=places[j];
      const lead=live&&(cue.focus===j||combo),k=u.id===8?10:u.role;
      const state=motion.track(p,a,u.id===-1,lead,fast,o.fps);
      const {charge,run,fall:down,rise,recoil:flinch}=state;
      if(dots){
        const fallen=!u.hp&&!a.fall;
        if(u.id===-1){
          // A party rescue is at turn start, unlike a mid-turn solo rescue.
          if(fallen)state.frame=31;
          else if(a.revive&&p<.32&&!still)state.frame=31-Math.floor(p/.08);
          else if(!a.damage&&!a.cast&&!combo&&p<.55)state.frame=0;
          else state.frame=motion.dotFrame(state.frame,p,t,a.cast||combo,down>0,false,still,fast,o.fps);
        }else if(fallen||down>0)state.frame=5;
        else if(live&&fast&&o.fps<=15&&(a.damage||a.cast)&&p>=.20&&p<.45)state.frame=3;
      }
      const reach=Math.min(combo?96:140,398-x);
      const casting=dots&&a.cast;
      const cx=x+run*reach*(casting ? .48 : 1)-flinch*13-charge*7,cy=y-size*.45+(still?0:sin(t*2+j)*1.55)-run*14-rise*14+down*17;
      if(j===0&&live&&cue.arts)owner={x:cx+camX,y:cy+camY,r:size*.46};
      const alpha=(1-down*.82)*(u.frozen?.57:1);
      put(floor,cx,y,size*.94,size*.165,1-down);
      glyph('seal',combo?8:k,cx,y-3,size*.93,charge*.84+rise*.81,0,.23);
      if(lead&&run>.32&&o.quality>=1&&!fast){
        put(sprites[j](state.frame),cx-run*26,cy+3,size,size,alpha*.22*run);
      }
      put(sprites[j](state.frame),cx,cy,size,size,alpha,dots?0:-down*.46-flinch*.075);
      if(u.frozen)glyph('ice',3,cx,cy,size*.79,.65);
      if(move&&!move.blocked&&a.hit&&(move.all||j===cue.reply)){
        const q=unit((p-.43)/.23),r=wave(p,.53,.98);
        const sign=bossSigns[m.target][move.index];
        glyph(sign,skin,ex+(cx-ex)*q,170+(cy-170)*q-67*sin(pi*q),90,sin(pi*q),q*.6);
        glyph(sign,skin,cx,cy,size*(.85+r*.44),r,-.34);
        if(!fast&&o.quality)glyph('impact',skin,cx,y-8,size*1.4,r,p*2,.36);
      }
      if(u.guard>0||a.shield&&live)glyph('seal',8,cx,cy,size*.93,.33+.31*flinch,.19*t);
      if(a.heal||a.revive){
        const pulse=wave(p,.045,.675);
        glyph(a.revive?'wing':'lotus',2,cx,cy+size*.32-20*p,size*.56,pulse*.81);
        glyph('glow',2,cx,cy+size*.36,size*.84,pulse*.34);
      }
      if(live&&(a.cast||lead||a.damage)){
        const signature=a.cast&&u.id>=0?signatures[u.id]:null;
        const path=signature?signature[2]:0;
        const q=unit((p-.127)/.172),v=sin(pi*q),x1=cx+27+(490-cx-27)*q;
        const bend=path===3?sin(2*pi*q)*38:path===2?-93*v:path===1?21*v:-32*v;
        const y1=cy+(165-cy)*q+bend;
        const hue=combo?8:signature?signature[1]:k;
        const angle=Math.atan2(165-cy,490-cx)-.23*cos(q*pi);
        glyph('dart',hue,x1,y1,(lead?104:62)+v*22,v*.96,angle);
        if(a.cast||combo){
          glyph(signature?signature[0]:effects[hue],hue,x1,y1,(lead?76:49)+path*5,.95*v,angle+q*(path-1)*.72);
          if(o.quality>0&&!fast)glyph('seal',hue,cx,cy,size*.72,.64*charge,t*.5);
        }
      }
      if(flinch>0){
        glyph('spark',a.taken?9:8,cx+16,cy,size*.65,flinch);
        if(!fast||j===cue.reply)scatter(cx+18,cy,Math.ceil(7*fx),unit((p-.61)/.34),9,58);
      }
      if(live){
        if(a.revive&&p<.58)caption(j+2,'复苏',cx,cy-29,'#acffd6',1);
        else if(a.heal>0&&p<.53)caption(j+2,'+'+number(a.heal),cx,cy-18-46*p,'#acffd6',wave(p,0,.53));
        else if((a.taken||a.hit)&&p>.57)caption(j+2,a.taken?'−'+number(a.taken):'格挡',cx,cy-15-60*(p-.57),'#ffcfbf',wave(p,.57,1));
      }
    }
    if(live){
      const special=cue.actors[cue.focus],cast=cue.actors.find(a=>a.cast&&a.id>=0);
      const label=combo?B.comboName(m,readActor?.()):special.cast&&special.id<0?root.Yun.spells[cue.art??m.art]?.name:
        cast?B.roster[cast.id].skill:'';
      const returning=reply&&p>.49;
      const tag=cue.arts&&root.YunElements?.label(cue.arts);
      const ownerName=combo?label:cue.art>=0?root.Yun.spells[cue.art]?.name:'';
      const name=move&&p>.49?(move.blocked?'破招 · ':'')+move.name:
        returning?(spar?B.roster[m.target].skill:m.turn%3===0?B.bosses[m.target][2]:''):
        tag?(ownerName&&ownerName.length<=6?ownerName+' · ':'')+tag:label;
      if(name)caption(0,name,360,30,move&&p>.49?(move.blocked?'#baffdd':'#ffcf9b'):combo?'#ffe8a3':'#fff2cd',
        returning||move&&p>.49?wave(p,.49,.985):wave(p,0,.52));
      if(p>.211&&p<.75)caption(1,cue.stopped?'封招':cue.rebirth?'涅槃':cue.damage?'−'+number(cue.damage):'护盾',550,95-p*58,combo?'#ffe097':'#fff6d9',wave(p,.211,.75));
      glyph('glow',hue,ex-55,ey-115,combo?249:157,.77*impact);
      glyph(star&&!combo?star[0]:effects[hue],hue,ex-19,ey-118,combo?185:129,impact,.42-p*1.5);
      if(combo){
        const kind=m.pair===-2?5:B.linkKinds[m.pair]??0;
        const accent=[0,2,3,4,1,9][kind];
        glyph('seal',8,524,173,186+60*p,wave(p,.14,.68)*.67,p*2);
        glyph(bonds[kind],accent,505,149,212,impact,kind===0?pi:-.4+p);
        glyph('wing',accent,358,102,110,wave(p,.05,.37)*.65);
      }
      scatter(ex-47,ey-117,Math.ceil((combo?22:12)*fx),unit((p-.241)/.4),hue,129);
      if(reply&&(!move||move.blocked)){
        const q=unit((p-.485)/.178),v=sin(q*pi),tx=from[0],ty=from[1]-from[2]*.44;
        glyph('dart',skin,ex+(tx-ex)*q,180+(ty-180)*q,120,v,Math.atan2(ty-180,tx-ex));
        const form=spar?signatures[m.target][0]:['vine','ice','wing','slice','seal','spark','bolt','impact','slice'][m.target];
        glyph(form,skin,tx,ty,120+38*recoil,recoil*.93,p*.42);
        if(m.turn%3===0)glyph('bolt',skin,tx,ty-51,175,recoil*.72);
      }
    }
    if(layer||owner)elements(f,cue?.arts,p,owner,{x:ex+camX,y:ey-side*.46+camY,r:side*.38},fast||o.quality===0,fx);
    for(let j=0;j<badges.length;j++)badges[j].hidden=!(labels&(1<<j));
    f.party=items;f.scene=room.scene;
    room.dirty=false;
    room.sleeping=!missing&&bgReady&&(pausedAt!==null||!live&&(room.paused||!!m.status||still));
  }
  const release=driver.scenes.mount(room);
  release.controls=(pause,fast)=>{
    room.fast=fast;
    if(pause===room.paused)return;
    room.paused=pause;room.dirty=true;
    if(pause)pausedAt=now();
    else if(pausedAt!==null){
      if(event)event.at+=now()-pausedAt;
      pausedAt=null;
    }
  };
  return release;
};
})(window);
