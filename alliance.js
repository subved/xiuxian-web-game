/* Formation, duels and bosses are scenes on the same clock, renderer and atlas cache as dungeons. */
(function(root){
'use strict';
const pi=Math.PI,{sin,cos}=Math,unit=x=>Math.max(0,Math.min(1,x));
const wave=(p,a,b)=>sin(pi*unit((p-a)/(b-a)));
const inks=['#b1f0ff','#ffd48e','#7ff5c6','#87cfff','#e1beff','#c1ff71','#ffba79','#ff737e','#ffe895','#f39088','#ff9450'];
const sceneNames=['首领','游历','大比','切磋','七宿悬赏'];
const isBurst=step=>step?.kind==='burst'||step?.kind==='heavy';
const isEnemy=step=>step?.kind==='boss'||isBurst(step);
function actionMs(step){
  if(isBurst(step))return step.kind==='heavy'?950:1250;
  if(isEnemy(step))return step.chargeMove?820:590;
  if(step.kind==='status'||step.kind==='frozen')return 340;
  return step.combo||step.arts||step.defeated?625:485;
}
// Presentation only. Timing and the transient focus budget can also be
// evaluated against an offline replay without mounting a renderer.
const spectate=root.YunSpectate={
  create:()=>({active:true,armed:false,warning:-10,focus:-10,phase:-10,turn:0}),
  duration(step,kind,p){
    const {before,view,actors,turn,slot}=step;
    p.turn=turn;
    const boss=isEnemy(step),me=actors[slot];
    const tense=step.chargeMove||step.legendName||p.armed||kind===4&&turn%3===0;
    const phase=step.rebirth||view.phase!==before.phase||
      kind===0&&before.legend&&[2,3,4,6].includes(before.legend.kind)&&before.legend.phase!==view.legend?.phase;
    // Only the most important moments get a full close-up. Repeat offenses
    // and ordinary skill rotations are still shown one participant at a time.
    if(isBurst(step)){p.focus=turn;return step.kind==='heavy'?1200:1650}
    if(step.defeated)return 1500;
    if(phase&&turn-p.phase>=4){
      p.phase=p.focus=turn;
      return 1800;
    }
    const save=actors.some((a,i)=>a.revive||a.heal>0&&before.team[i].hp*4<before.team[i].max&&view.team[i].hp>before.team[i].hp);
    // Some hunt windows discard the remaining obstacle at round end.
    // Only a real hit that emptied the pool deserves the break shot.
    const broken=before.shield>0&&step.shieldLoss===before.shield||
      before.minions>0&&step.minionLoss===before.minions;
    if(turn>p.focus){
      const wait=turn-p.focus;
      const length=save&&wait>=2?1000:broken&&wait>=2?800:
        boss&&tense&&wait>=3?1200:wait>=2&&actors.some(a=>a.fall)?850:0;
      if(length){p.focus=turn;return length}
    }
    // Preserve the reading time for casts and warnings. Ordinary shots
    // may accelerate only as far as the shared party playback speed.
    const minimum=boss?(tense?500:290):step.combo||step.arts||me?.cast?330:200;
    return Math.max(minimum,actionMs(step)/root.YunMotion.partySpeed(true));
  },
  gap(armed,p){
    p.armed=!!armed;
    if(!armed)return 130/root.YunMotion.partySpeed(true);
    if(p.turn-p.warning<5)return 240;
    p.warning=p.turn;
    return 960;
  }
};
const spirit=[5,3,10,7,1,4,0,1,5];
function surface(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'));return c;
}
// Rasterize small reusable paint strokes once, then animate their sprites.
function brush(kind,k){
  const hue=inks[k];
  const resolution=kind==='halo'?2:1;
  return surface(136*resolution,136*resolution,g=>{
    if(resolution>1)g.scale(resolution,resolution);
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
    if(kind==='halo'){
      // Fine rings behind the boss leave the interior open for the sprite.
      g.shadowBlur=1;g.lineWidth=.7;circle(63);circle(48);g.lineWidth=1.4;circle(59);
      for(let j=0;j<32;j++){
        g.rotate(pi/16);g.fillRect(-.6,52,1.2,j%4?3:8);
        if(j%4===0){
          g.beginPath();g.moveTo(-7,46);g.lineTo(0,36);g.lineTo(7,46);g.lineTo(0,58);g.closePath();g.stroke();
        }
      }
    }else if(kind==='burst'){
      // Four linked arcs contract as the boss prepares to escape.
      g.shadowBlur=3;
      for(let j=0;j<4;j++){
        g.rotate(pi/2);
        g.lineWidth=3;circle(59,.11,pi/2-.22);
        g.lineWidth=1;circle(53,.24,pi/2-.48);
        g.beginPath();g.moveTo(63,0);g.lineTo(55,-5);
        g.lineTo(42,0);g.lineTo(55,5);g.closePath();g.fill();
      }
    }else if(kind==='aim'){
      g.lineWidth=4;circle(55);g.lineWidth=2;circle(41);
      for(let j=0;j<8;j++){g.rotate(pi/4);g.fillRect(-2,43,4,21)}
      g.strokeStyle='#fffbdd';circle(49);
    }else if(kind==='mark'){
      g.beginPath();g.moveTo(-51,-28);g.lineTo(0,45);g.lineTo(51,-28);g.lineTo(0,-7);g.closePath();g.fill();
      g.lineWidth=5;g.strokeStyle='#ffeed5';g.stroke();
    }else if(kind==='trace'){
      g.shadowBlur=0;g.fillRect(-68,-2,136,4);
    }else if(kind==='plume'){
      g.beginPath();g.moveTo(-10,51);g.bezierCurveTo(-52,0,3,-7,13,-63);
      g.bezierCurveTo(44,-14,34,19,-10,51);g.fill();
      g.lineWidth=4;g.strokeStyle='#fff5c4';g.beginPath();g.moveTo(-13,62);
      g.quadraticCurveTo(14,6,13,-34);g.stroke();
      g.strokeStyle='#ffc757';g.lineWidth=2;
      for(let j=0;j<4;j++){
        g.beginPath();g.moveTo(9-j*4,-10+j*13);g.lineTo(28-j*4,-24+j*13);g.stroke();
      }
    }else if(kind==='root'){
      for(const j of [-1,1]){
        g.lineWidth=5;g.beginPath();g.moveTo(13*j,58);
        g.bezierCurveTo(105*j,12,-85*j,-22,46*j,-56);g.stroke();
        g.beginPath();g.moveTo(32*j,33);g.quadraticCurveTo(30*j,8,50*j,0);
        g.quadraticCurveTo(56*j,18,32*j,33);g.fill();
      }
    }else if(kind==='crystal'||kind==='peak'){
      // Jagged ice or a falling mountain, with a bright leading face.
      for(let j=-2;j<=2;j++){
        const x=j*20,y=-61+Math.abs(j)*15;
        g.beginPath();g.moveTo(x-13,45);g.lineTo(x*1.4,y);g.lineTo(x+14,35);
        g.fillStyle=hue+'88';g.fill();g.stroke();
        g.fillStyle='#eaffff77';g.beginPath();g.moveTo(x-13,45);g.lineTo(x*1.4,y);g.lineTo(x,25);g.fill();
      }
      if(kind==='peak'){g.lineWidth=8;g.beginPath();g.moveTo(-56,44);g.lineTo(56,44);g.stroke()}
    }else if(kind==='eclipse'){
      g.fillStyle='#150d30';g.beginPath();g.arc(0,0,50,0,2*pi);g.fill();
      g.lineWidth=5;circle(50);g.lineWidth=2;circle(59,.2,1.7*pi);
      g.strokeStyle='#ffe8d3';g.lineWidth=7;circle(45,.6,pi*.83);
    }else if(kind==='thunder'){
      g.lineJoin='round';
      for(const width of [9,4,1.5]){
        g.lineWidth=width;g.strokeStyle=width===9?hue+'88':width===4?hue:'#fff';
        g.beginPath();g.moveTo(0,-68);g.lineTo(-23,-37);g.lineTo(11,-41);g.lineTo(-11,-9);
        g.lineTo(25,-20);g.lineTo(-16,32);g.lineTo(7,27);g.lineTo(0,68);g.stroke();
      }
    }else if(kind==='seal'){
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
const counterForms=['vine','ice','wing','slice','seal','spark','bolt','impact','slice'];
const effects=['slice','impact','lotus','ice','seal','vine','wing','slice','seal','slice','bolt'];
// Each threshold has a distinct silhouette. Only the transient turn cue can
// launch a projectile. Reopening the battle shows the charge, never a replay.
const bossSigns=[['vine','dart'],['ice','impact'],['wing','spark'],['slice','seal'],
  ['seal','impact'],['spark','ice'],['bolt','wing'],[],['slice','dart']];
const bossHue=[2,0,10,4,1,7,3,1,5];
const breakSigns=['root','crystal','plume','eclipse','peak','seal','thunder',null,'slice'];
// Foot anchors as fractions of the visible stage. A landscape party must
// leave the upper left clear for the tell, portrait keeps a gap at 58%.
const upright=[
  [[.39,.94,177],[.67,.91,144]],
  [[.46,.95,173],[.19,.85,137],[.73,.87,144]],
  [[.44,.957,169],[.234,.817,128],[.13,.96,129],[.743,.89,149]],
  [[.408,.952,165],[.235,.816,128],[.115,.961,126],[.638,.813,129],[.811,.951,142]]
];
const wide=[
  [[.304,.85,175],[.121,.7,137]],
  [[.319,.835,167],[.12,.62,137],[.132,.924,143]],
  [[.339,.847,150],[.092,.62,112],[.128,.944,119],[.224,.636,113]],
  [[.357,.855,147],[.087,.626,107],[.104,.938,107],[.221,.604,108],[.244,.941,111]]
];
// Stable roster order. Each technique has a brush, palette and path.
const signatures=[
  ['ice',0,0],['slice',8,1],['lotus',2,2],['vine',5,3],['impact',9,1],
  ['seal',1,0],['ice',3,2],['seal',3,3],['wing',10,2],['bolt',1,1],
  ['wing',4,3],['dart',7,2],['seal',8,1],['lotus',4,3],['vine',9,2],
  ['slice',7,0],['wing',2,1],['spark',4,2],['bolt',0,3],['vine',2,0],['seal',2,3]
];
// Shape, hue and path for the five schools, in G.schools order.
const heritage=[['slice',0,0],['lotus',2,2],['bolt',1,1],['ice',3,2],['wing',10,3]];
const bonds=['slice','lotus','ice','wing','seal','wing'];
root.YunAlliance=function(node,m,sex,bench=false,readActor,onAction,watch){
  const art=root.YunScenery,driver=root.YunBattle,motion=root.YunMotion;
  if(!art||!driver?.scenes||!motion)return;
  const B=root.Yun.Bonds,sky=document.createElement('canvas');
  sky.className='partySky';sky.setAttribute('aria-hidden','true');
  const words=document.createElement('div');words.className='yStrikes';words.setAttribute('aria-hidden','true');
  node.replaceChildren(sky,words);
  const castOffset=m.team.length+2;
  const badges=Array.from({length:castOffset+m.team.length},(_,i)=>{
    const text=document.createElement('span');
    text.hidden=true;
    if(i>=castOffset)text.className='yCastName';
    words.append(text);return text;
  });
  function technique(a){
    if(!a?.cast||a.id<0)return;
    return a.skill===2?heritage[root.Yun.spells[a.spell].school]:signatures[a.id];
  }
  const encounter=B.raidFor(m),spar=m.kind===3,hunt=encounter?.family==='star',duo=encounter?.family==='duo';
  const zone=duo?m.target:spar?0:[0,7,2,3,6,5,9,4,0][m.target];
  const raid=!bench&&B.raidStage(m);
  const places=m.team.length===1?[[161,292,244]]:m.team.length<=3?
    [[235,282,194],[87,181,137],[100,326,154]]:[[289,256,165],[73,166,129],[193,160,127],[70,321,144],[192,331,143]];
  // The shared three- and five-slot layouts have one unused anchor when
  // only two or four players join. Portrait and wide layouts are exact.
  places.length=m.team.length;
  const order=m.team.map((_,i)=>i).sort((a,b)=>places[a][1]-places[b][1]);
  let height=360,tall=false,stageRatio=1,planned,planTurn=-1,arranged=false;
  function arrange(f){
    const h=720*f.h/f.w;
    if(arranged&&h===height)return;
    arranged=true;height=h;stageRatio=360/h;tall=f.w<1.15*f.h;
    const slots=(tall?upright:wide)[Math.max(0,m.team.length-2)];
    for(const [j,p] of places.entries()){
      const [x,y,size]=m.team.length===1?(tall?[.5,.92,198]:[.252,.82,198]):slots[j];
      p[0]=720*x;p[1]=height*y;p[2]=Math.min(size,height*(tall?.201:.417));
    }
    order.sort((a,b)=>places[a][1]-places[b][1]);
  }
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
  let enemy,dots,styleKey,sprites=[];
  // A five-person formation can touch more sheets than the global LRU
  // when switching styles. Keep only this room's two sets until it closes.
  const styles=new Map();
  function bind(pixel){
    styleKey=Number(pixel)+2*Number(tall);
    const held=styles.get(styleKey);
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
    if(duo){
      // The raid stage draws the actual local monster, including its two
      // action poses, instead of using a world boss with the same number.
      const tile=art.dotEnemy(m.mob),deck=art.monsterDeck(m.mob),pos=m.mob%4;
      art.warm(sex==='female',false,zone,m.mob,pixel);
      let idle,action;
      const normal=i=>(i&&(action??=sheet('duel'+deck,8,false,pos*2))(i-1))||
        (idle??=sheet('legends'+deck,4,false,pos))(0);
      enemy=pixel&&tile?sheet(tile.name,tile.cols,false,tile.start,normal):normal;
    }else if(hunt)enemy=sheet('bonds/star'+m.target,3);
    else if(!spar&&m.target===8){
      // Reuse the game's three wolf poses in both visual styles.
      const idle=sheet('legends8',4,false,3),action=sheet('duel8',8,false,6);
      const wolf=i=>i?(action(i-1)||idle(0)):idle(0);
      enemy=pixel?sheet('dot/l35',3,false,0,wolf):wolf;
    }else enemy=spar?ally(m.target,true):pixel?sheet('dot/b'+m.target,3,false,0,i=>(oldBoss??=boss())(i%3)):boss();
    for(const [i,u] of m.team.entries()){
      sprites[i]=u.id!==-1?ally(u.id,tall&&places[i][0]>360):pixel?sheet(art.heroSheet(sex==='female',false,true),4,false,0,
        k=>(oldLead??=lead())(k<16?k:k<20?0:k<28?7:14)):lead();
    }
    styles.set(styleKey,{sprites,enemy});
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
    // Legacy display lists use a 720 × 360 viewport. Keep our geometry
    // isotropic through layout, then convert Y once for both painters.
    part.image=image;part.x=x+camX;part.y=(y+camY)*stageRatio;part.w=w;part.h=h*stageRatio;
    part.alpha=unit(alpha);part.angle=angle;part.pixel=!!image.pixelCel;
    items.push(part);
  }
  function glyph(shape,k,x,y,size,alpha=1,angle=0,ratio=1){
    if(alpha>.005)put(stamp(shape,k),x,y,size,size*ratio,alpha,angle);
  }
  function caption(index,text,x,y,color,alpha){
    const e=badges[index];
    if(raid&&index>1&&index<castOffset)x=Math.min(651,Math.max(69,x));
    if(e.textContent!==text)e.textContent=text;
    e.style.cssText=`left:${x/7.2}%;top:${y*stageRatio/3.6}%;color:${color};opacity:${unit(alpha)}`;
    labels|=1<<index;
  }
  // Names belong to formation slots. Projectiles and rushing sprites converge
  // on the boss, so using their moving coordinates would stack all five names.
  function castName(j,a,cue,p,still,cy){
    const text=j===0?root.Yun.spells[cue.art??m.art]?.name:a.name||B.roster[a.id].skill;
    if(!text)return;
    const [x,y,size]=places[j];
    const left=tall||m.team.length<4?x:Math.max(69,x+(j===0?36:j>=3?14:0));
    const top=Math.max(still&&planned?height*(tall?.706:.344):21,Math.min(y-size*.97,cy-size*.54));
    const color=j===0?'#ffe2a1':a.skill===2?'#abebff':'#acffdc';
    caption(castOffset+j,text,left,top,color,still?1:unit((.59-p)*10));
  }
  function number(n){return n>=10000?+(n/10000).toFixed(1)+'万':n}
  function scatter(x,y,count,progress,k,radius){
    if(progress<=0||progress>=1)return;
    for(let i=0;i<count;i++){
      const angle=i*2.39996+.29*progress,r=(.3+i%5*.15)*radius*(1-(1-progress)**3);
      glyph(dots?'shard':i%4?'dart':'spark',k,x+cos(angle)*r,y+sin(angle)*r*.72+22*progress*progress,dots?9+14*(1-progress):14+26*(1-progress),1-progress,dots?0:angle);
    }
  }
  function beam(shape,k,x,y,tx,ty,thickness,opacity){
    const dx=tx-x,dy=ty-y;
    put(stamp(shape,k),(x+tx)/2,(y+ty)/2,Math.hypot(dx,dy),thickness,opacity,Math.atan2(dy,dx));
  }
  // Counters move with the boss, not the camera overlay. Use the same
  // cached glyphs and action snapshot on both the Canvas and Pixi paths.
  function tokens(v,x,y,side,t,fade){
    const {kind,stack,phase,aux}=v;
    let count=3,active=stack,form,k;
    switch(kind){
      case 0:if(!stack)return;form='root';k=5;break;
      case 1:if(!phase)return;form='ice';k=3;count=6;active=6-stack;break;
      case 2:if(phase!==1)return;form='plume';k=10;break;
      case 3:if(!stack)return;form='eclipse';k=4;count=2;break;
      case 4:if(!stack)return;form='peak';k=8;break;
      case 5:if(!stack)return;form='shard';k=1;break;
      case 6:if(!aux)return;form='seal';k=3;count=2;break;
      case 12:form='thunder';k=8;break;
      case 16:if(phase!==1)return;form='crystal';k=3;count=2;break;
      default:return;
    }
    const size=side*(count===6?.116:.17);
    for(let j=0;j<count;j++){
      const a=(j-(count-1)/2)*(count===6?.285:.46);
      const on=kind===6?!(stack&(1<<j)):j<active;
      const hue=kind===6&&j===1?10:k;
      const px=x+sin(a)*side*.475,py=y+cos(a)*side*.41+sin(j*2+t*2)*1.5;
      glyph('shadow',0,px,py,size*1.68,.86*fade);
      glyph('halo',hue,px,py,size*(on?1:.81),fade*(on?.92:.4),a);
      if(on){
        glyph('glow',hue,px,py,size*1.45,.75*fade);
        glyph(form,hue,px,py,size*.8,fade,kind===2?-a:0);
      }
    }
  }
  // Regular attacks follow each actual hit slot, including a blocked hit.
  // Give the return arc enough frames to read during fast playback.
  function counterStrike(x,y,size,ex,ey,p,hue,small){
    const q=unit((p-.425)/.23),flight=sin(q*pi),r=wave(p,.57,.965);
    if(!flight&&!r)return;
    const form=duo?['vine','ice','wing','seal','slice','spark','ice','impact','wing','bolt'][zone]:counterForms[m.target],angle=Math.atan2(y-ey,x-ex);
    const u=ex+(x-ex)*q,v=ey+(y-ey)*q;
    if(flight>.005){
      beam('trace',hue,ex,ey,u,v,small?44:65,flight*.65);
      glyph('dart',hue,u,v,size*.95,flight,angle);
    }
    if(r>0){
      glyph('glow',hue,x,y,size*1.21,r*.50);
      glyph(form,hue,x,y,size*(.79+.48*r),r,angle-.65);
      if(m.target===8)glyph('slice',hue,x+size*.12,y,size*1.08,r,-.86);
    }
  }
  // Only the resolved cue can launch the attack. In particular a charge
  // restored from a save may show targets but never an impact.
  function finishStrike(x,y,size,ex,ey,p,hue,light,small){
    const q=unit((p-.453)/.2),fly=sin(q*pi),r=wave(p,.555,.96);
    if(fly<.001&&r<.001)return;
    const u=ex+(x-ex)*q,v=ey+(y-ey)*q;
    const span=size*(light?.88:1.15);
    switch(m.target){
      case 8: // Twin shadows converge, then the claw crosses the target.
        for(const d of [-1,1]){
          glyph('slice',hue,u+d*span*fly*.53,v-fly*55,span,fly*.95,d*.7);
          glyph('slice',hue,x+d*span*.1,y,span*(1+r*.4),r,d*.92);
        }
        break;
      case 0:
        glyph('vine',hue,u,v+fly*42,span*.88,fly,q*pi);
        glyph('root',hue,x,y+span*.31*(1-r),span,r,.16*sin(p*18));
        break;
      case 1:
        glyph('ice',hue,u,v-59*fly,span,fly,q*pi);
        for(const d of [-1,1])glyph('crystal',hue,x+d*span*(.44-.29*q),y+span*.09,span*.92,r,-d*.38,1.18);
        break;
      case 2:
        glyph('wing',hue,u,v-75*fly,span*1.22,fly,.38);
        for(let i=-1;i<=1;i++)glyph('dart',hue,x+i*span*.23,y-height*.64*(1-q),span*.98,r,1.87);
        break;
      case 3:
        if(!small)beam('trace',hue,ex,ey,x,y,85,r*.6);
        glyph('seal',hue,u,v-70*fly,span*1.3,fly,q*2);
        glyph('halo',hue,x,y,span*(1.64-.76*r),r,p*4);
        break;
      case 4:
        glyph('peak',hue,x,y-(1-q*q)*height*.71,span*1.37,Math.max(fly,r));
        glyph('impact',hue,x,y+size*.39,span*(1.55+q*.35),r,0,.27);
        break;
      case 5:
        glyph('eclipse',hue,u,v-34*fly,span*.97,fly,q*pi);
        glyph('eclipse',hue,x,y,span*(1.25-r*.36),r*.81,p*6);
        break;
      case 6:
        // One vertical channel per living, locked slot.
        if(r>0)put(stamp('thunder',hue),x,y*.5,span*.89,y,r);
        glyph('bolt',hue,u,v,span*.7,fly);
        break;
    }
    glyph('glow',hue,x,y,span*1.2,r*.46);
    if(!small)glyph('impact',hue,x,y+size*.34,span*(1+r*.56),r*.83,0,.34);
  }
  // World spells and elemental links share one overlay for native and Pixi.
  // Start it only on a real cast, never on a forecast or a restored report.
  let layer,pen,spellPaint,allyPaint,featured;
  function effectsPass(f,cue,p,owner,ally,target,small,particles){
    const painter=root.YunElements,arts=cue?.arts,linked=!!painter?.visible(arts);
    const spell=owner&&raid&&cue.actors[0].cast&&root.YunFX?.worldSpell&&root.Yun.spells[cue.art];
    if(p>=1||!(owner&&linked)&&(!(spell||ally)||p>=.73)){
      if(layer&&!layer.hidden)layer.hidden=true;
      return;
    }
    if(!layer){
      layer=document.createElement('canvas');layer.className='yElements';
      pen=layer.getContext('2d');words.prepend(layer);
    }
    if(!pen)return;
    const w=Math.min(1152,Math.round(f.w*Math.min(2,f.density||1,1536/f.h))),h=Math.round(w*height/720);
    if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h}
    layer.hidden=false;pen.setTransform(w/720,0,0,h/height,0,0);pen.clearRect(0,0,720,height);
    // Sequential casts share a single, cleared overlay on both renderers.
    if(ally){
      allyPaint??=root.YunFX.worldSpell(pen,root.Yun.spells[cue.actors[featured].spell],true,particles*.45,dots);
      const r=target.r*.58;
      allyPaint(p,ally,{x:target.x+(ally.x<target.x?-r:r),y:target.y+r*.42,r},true);
    }
    if(spell){
      spellPaint??=root.YunFX.worldSpell(pen,spell,small,particles,dots);
      spellPaint(p,owner,target,linked);
    }
    if(owner&&linked)painter.paint(pen,arts,p,owner,target,small,particles);
  }
  let event,sequence,pausedAt=null,suspendedAt=null,suspendedMs=0,disposed=false;
  const now=()=>performance.now();
  const entrance=now();
  // A turn is atomic for saves but has separate, non-overlapping visual
  // actions. Use the room clock so suspending a tab also freezes the HUD.
  function show(data,fast,t){
    spellPaint=allyPaint=null;
    if(layer)layer.hidden=true;
    for(const badge of badges)badge.hidden=true;
    featured=data.actors[data.focus]?.skill===2?data.focus:data.actors.findIndex(a=>a.skill===2);
    const boss=isEnemy(data);
    if(raid&&!duo)fast=false;
    let duration;
    if(raid&&watch?.active&&data.kind){
      duration=spectate.duration(data,m.kind,watch);
      // Lighter particles on short shots, full effects on the focal one.
      fast=duration<=350;
    }else if(data.kind)duration=actionMs(data)/motion.partySpeed(fast);
    else duration=motion.partyDuration(fast);
    event={...data,fast,at:t,duration,critical:data.combo,focusShot:!!(watch?.active&&duration>=800)};
    if(data.kind){
      // Counters and damage over time are credited to an actor but never
      // launch their own attack. A shielded basic hit still has an animation.
      event.poses=data.actors.map((a,j)=>({...a,damage:data.kind==='ally'&&j===data.slot?1:0}));
      event.full=!!(data.defeated||data.arts||data.actors.some(a=>a.fall||a.taken));
      event.contact=boss ? .46 : event.full ? .28 : .35;
      event.last=sequence.timeline.last;
      event.finished=event.last&&sequence.finished;
      event.state=data.before;
      onAction?.(event,data.before);
    }
    room.dirty=true;room.sleeping=false;
  }
  function advance(t=now()){
    if(!sequence||disposed||pausedAt!==null||suspendedAt!==null)return;
    const elapsed=t-event.at;
    if(event.state===event.before&&elapsed>=event.contact*event.duration){
      event.state=event.view;
      if(event.kind==='boss'){sequence.lock=null;sequence.done=true}
      onAction?.(event,event.view);
      room.dirty=true;
    }
    if(elapsed<event.duration)return;
    const next=sequence.timeline.seek();
    if(next)show(next,room.fast,t);
    else{
      sequence=event=undefined;
      planTurn=-1;room.dirty=true;room.sleeping=false;
      onAction?.();
    }
  }
  const room={
    sky,bench,scene:bench?'试阵':duo?encounter.title:sceneNames[m.kind],dirty:true,paused:false,fast:false,sleeping:false,
    // Static renderers can sleep between the wind-up, impact and next cast.
    get nextFrameAt(){
      return sequence?event.at+event.duration*(event.state===event.before?event.contact:1):Infinity;
    },
    dispatch(data,fast){
      if(disposed)return;
      pausedAt=null;room.fast=fast;
      sequence=raid&&data.steps?.length?{timeline:B.raidTimeline(data.steps),finished:data.finished,
        lock:planTurn===data.turn-1?planned:undefined}:undefined;
      // The UI pulse can return from a dialog before the renderer does.
      show(sequence?sequence.timeline.current:data,fast,suspendedAt??now());
    },
    suspend(on){
      if(on){if(suspendedAt===null)suspendedAt=now();return}
      if(suspendedAt!==null){
        const delta=now()-suspendedAt;
        if(event)event.at+=delta;
        suspendedMs+=delta;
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
          g.setTransform(sx*c,(raid?sx:sy)*s,-(raid?sy:sx)*s,sy*c,sx*a.x,sy*a.y);
        }else g.setTransform(sx,0,0,sy,sx*a.x,sy*a.y);
        g.globalAlpha=a.alpha;g.drawImage(a.image,-a.w/2,-a.h/2,a.w,a.h);
      }
      g.restore();
    },
    destroy(){
      disposed=true;brushes.clear();styles.clear();enemy=null;pool.length=items.length=sprites.length=0;
      spellPaint=allyPaint=pen=layer=event=sequence=bg=null;words.remove();sky.remove();
    }
  };
  const idle=m.team.map(u=>({id:u.id,role:u.role,hp:u.hp,damage:0}));
  function compose(f){
    advance(f.now);
    const view=event?.state||m;
    const o=f.settings,still=o.eco||f.reduced;
    if(raid){
      arrange(f);
      if(!duo&&!sequence&&planTurn!==m.turn){planned=B.preview(m);planTurn=m.turn}
    }
    dots=!!o.dots;
    if(styleKey!==Number(dots)+2*Number(tall))bind(dots);
    const cue=event,bossStep=isEnemy(cue),attackStep=cue?.kind==='ally';
    const breakCast=cue?.kind==='heavy'&&cue.before?.legend?.omens?.version===135;
    const pending=sequence&&cue.state===cue.before,holdPose=still&&pending;
    const progress=still||!cue?1:motion.progress(pausedAt??f.now,cue);
    // The shared solo track winds up in the first half and replies in the
    // second. A solo enemy step uses only the latter part, never a phantom hit.
    const p=progress>=1||!sequence?progress:bossStep ? .32+progress*.68 :
      cue.full?progress:progress*.8;
    const live=p<1,fast=!!cue?.fast,combo=live&&cue.combo;
    const reply=live&&cue.reply>=0,from=reply?places[cue.reply]:null;
    const move=live&&(raid?cue.chargeMove:cue.technique);
    const strike=move?.kind==='strike',casting=move&&!move.blocked&&!move.empty;
    const tell=raid&&!sequence&&p>.78&&!m.status&&planned;
    const lock=raid&&sequence&&sequence.lock;
    const mark=raid&&hunt&&(!sequence||!sequence.done)&&view.hunt?.mark;
    const scent=raid&&view.legend?.kind===8&&view.legend.stack;
    const locks=isBurst(cue)?{targets:cue.actors.flatMap((a,i)=>a.hit?[i]:[])}:move||lock||tell||(Number.isInteger(mark)?{targets:[mark]}:scent?{targets:[scent-1]}:null);
    const aim=move?unit(1-(p-.54)/.27):locks?1:0;
    const small=fast||!o.quality||still;
    const entry=raid&&!m.turn&&!still?unit(((pausedAt??f.now)-entrance-suspendedMs)/645):1;
    const land=wave(entry,.51,1);
    const t=still?0:f.time,fx=(o.particles??1)*(fast?.55:1);
    const outgoing=!sequence||attackStep||combo||cue.kind==='status'&&(!duo||cue.damage||cue.shieldLoss);
    const impact=outgoing?wave(p,.229,.478):0,counter=reply?wave(p,.495,.852):0,recoil=reply?wave(p,.595,.885):0;
    const star=technique(cue?.actors[cue.focus]);
    const hue=combo?8:star?star[1]:m.team[cue?.focus||0].role;
    const shake=o.shake&&!still&&!fast?land*3+impact*(combo?4:1.45)+recoil*(strike&&casting?6:m.turn%3?1:3):0;
    camX=shake*sin(p*101);camY=shake*.51*cos(p*87);
    labels=0;items.length=0;missing=false;
    const field=Math.max(height,360);
    put(background(),360,height/2,field*2+10,field+7);
    const fall=!holdPose&&cue?.defeated?(bossStep?unit((p-.66)/.33):unit((p-(dots ? .46 : .38))/.45)):Number(!view.hp);
    const visible=1-fall;
    const zoom=raid&&!tall&&strike&&casting&&height<510?wave(p,.385,.846)*.46:
      !still&&cue?.focusShot&&live?wave(progress,0,.96)*.08:0;
    const side=raid?(tall?Math.min(480,height*.66):Math.min(444,height*.92))*(1+zoom):spar?214:267;
    const ex=raid?(tall?374-23*counter:491-60*counter)+impact*13:544-107*counter+18*impact;
    const base=height*(tall?.278:.476);
    const ey=(raid?base+side*.46-(1-entry)**3*side*.31+land*6+counter*(tall?43:15)-impact*11:288)
      +(still?0:cos(t*2)*2)+25*fall;
    const bx=ex,by=ey-side*.46,sx=raid?bx:490,sy=raid?by:165;
    const skin=duo?[2,3,10,4,1,0,3,4,10,1][zone]:hunt?[5,2,8,6,3,1,4][m.target]:raid?bossHue[m.target]:spar?B.roster[m.target].role:spirit[m.target];
    const attack=reply&&p>=.514&&p<.81;
    const pose=attack?(spar?(p<.588?2:3):1):impact>.1||fall>0?(spar?5:2):0;
    // Follow the resolved phase, including revivals and multi-threshold hits.
    // An expedition can share a boss sheet without inheriting its raid phase.
    const phase=dots&&encounter?.family==='raid'&&(m.target===2||m.target===6)?view.phase||0:0;
    put(floor,ex,raid?base+side*.45:ey,side,side*.16,visible);
    if(raid){
      const flare=visible;
      glyph('glow',skin,bx,by,side*1.3,.56*flare);
      glyph('halo',skin,bx,by,side*1.08,(.52+.25*aim)*flare,t*.21);
      if(!small)glyph('halo',8,bx,by,side*.94,.34*flare,-t*.12);
      if(isBurst(cue)&&live&&!still){
        const beat=unit(progress),alpha=wave(beat,0,1);
        const accent=breakCast?skin:7;
        glyph('burst',accent,bx,by,side*(.8+.65*beat),alpha,beat*1.2);
        glyph('glow',skin,bx,by,side,.74*alpha);
        if(!small)scatter(bx,by,Math.ceil(fx*14),beat,accent,side*.62);
      }
      if(land)glyph('impact',8,bx,base+side*.45,side*1.38,land,0,.21);
      if(locks&&aim>0){
        const x=bx-side*.21,y=by+side*.07;
        glyph('seal',skin,x,y,side*(.18+.047*cos(t*4)),aim*.92,-t*.48);
        if(!small)for(const j of locks.targets){
          const [tx,ty,r]=places[j];
          beam('trace',skin,x,y,tx,ty-r*.31,46,aim*.54);
        }
      }
    }
    if(hunt&&!sequence&&m.hunt.exposed)glyph('seal',8,bx,by,side*1.16,.75,-t*.6);
    if(view.shield||view.minions)glyph('seal',8,ex,ey-side*.39,side,.46,t*.4);
    if(reply)glyph('seal',skin,ex,ey,side*.86,wave(p,.375,.66)*.79,0,.24);
    put(enemy(pose+phase*3),ex,by,side,side,(1-.84*fall)*(.22+.78*unit(entry*1.85)),dots?0:-fall*.24);
    if(breakCast&&live){
      const wind=unit(progress/cue.contact);
      glyph(breakSigns[m.target],skin,bx,by,side*(.34+.32*wind),.9*sin(pi*wind));
    }
    if(raid&&view.legend)tokens(view.legend,bx,by,side,t,visible);
    if(!raid&&m.moves&&!m.status&&B.chargedMove(m)&&!B.surgeAt(m)){
      glyph('seal',8,ex,ey-107,216,.54,t*.57);
      glyph(bossSigns[m.target][m.moves.used],skin,ex,ey-106,114,.63+.17*cos(t*5));
    }
    if(move&&!move.empty){
      const pulse=wave(p,.31,.88);
      glyph('seal',move.blocked?8:skin,ex,raid?by:ey-110,150+130*p,pulse*.88,-p*2.4);
      if(move.blocked)glyph('slice',8,ex,raid?by:ey-113,240,pulse,-.34);
      else if(!strike)glyph(bossSigns[m.target][move.index],skin,ex,raid?by:ey-119,212,pulse);
      if(move.resisted){
        glyph('halo',8,ex,by,side*(.42+p),wave(p,.19,.64),p*.82);
        scatter(ex,by,Math.ceil(11*fx),unit((p-.295)/.28),8,side*.44);
      }
    }
    if(cue?.rebirth&&live&&(!view.legend||view.legend.stack)){
      glyph('wing',10,ex,ey-145,245,wave(p,.31,.98));
      glyph('glow',8,ex,ey-80,207,wave(p,.42,.91));
    }
    if(!still&&view.hp&&(!m.status||sequence)){
      for(let i=0;i<Math.ceil((raid?21:13)*fx);i++){
        const a=73+i*137;
        glyph('spark',skin,(a+t*(4+i))%720,15+(a*13+(i%3+1)*t*3)%(raid?height-40:280),6+i%4,.36+.2*sin(t+i),t+i);
      }
    }
    let owner,ally;
    for(const j of order){
      const u=view.team[j],a=cue?.poses?.[j]||cue?.actors[j]||idle[j],[x,y,size]=places[j];
      const lead=live&&(sequence?attackStep&&cue.slot===j:cue.focus===j||combo),k=u.id===8?10:u.role;
      // Between actions and before a static impact, pose from the visible
      // health snapshot. The saved raid may already be a full turn ahead.
      if(!cue||holdPose)idle[j].hp=u.hp;
      const state=motion.track(p,holdPose?idle[j]:a,u.id===-1,lead,fast,o.fps);
      const {charge,run,fall:down,rise,recoil:flinch}=state;
      if(dots){
        const fallen=!u.hp&&!a.fall;
        if(u.id===-1){
          // A party rescue is at turn start, unlike a mid-turn solo rescue.
          if(fallen)state.frame=31;
          else if(a.revive&&p<.32&&!still)state.frame=31-Math.floor(p/.08);
          else if(!a.damage&&!a.cast&&(!combo||sequence)&&p<.55)state.frame=0;
          else state.frame=motion.dotFrame(state.frame,p,t,a.cast||combo&&!sequence,down>0,false,still,fast,o.fps);
        }else if(fallen||down>0)state.frame=5;
        else if(live&&fast&&o.fps<=15&&(a.damage||a.cast)&&p>=.20&&p<.45)state.frame=3;
      }
      const reach=raid?(sx-x)*(combo?.35:.51):Math.min(combo?96:140,398-x);
      const rush=run*(dots&&a.cast?.48:1);
      const cx=x+rush*reach-flinch*13-charge*7;
      const cy=y-size*.45+(still?0:sin(t*2+j)*1.55)-run*14-rise*14+down*17
        +(raid?rush*(sy-y+size*.45)*(combo?.29:.41):0);
      if(j===0&&live&&(cue.arts||raid&&a.cast))owner={x:cx+camX,y:cy+camY,r:size*.46};
      if(j===featured&&live&&(!small||sequence&&o.quality>0)&&root.YunFX?.worldSpell)ally={x:cx+camX,y:cy+camY,r:size*.46};
      const dim=!still&&live&&cue.focusShot&&!lead&&!a.hit&&!a.heal&&!a.revive&&!a.shield;
      const alpha=(1-down*.82)*(u.frozen?.57:1)*(dim?1-.42*wave(progress,0,1):1);
      const foot=raid?cy+size*.45:y;
      put(floor,cx,foot,size*.94,size*.165,1-down);
      if(raid&&locks&&aim&&locks.targets.includes(j)){
        glyph('aim',9,cx,foot-4,size*1.1,aim,0,.33);
        glyph('mark',1,cx,cy-size*.52,size*.22,aim);
      }
      glyph('seal',combo?8:k,cx,foot-3,size*.93,charge*.84+rise*.81,0,.23);
      if(lead&&run>.32&&o.quality>=1&&!fast){
        put(sprites[j](state.frame),cx-run*26,cy+3,size,size,alpha*.22*run);
      }
      put(sprites[j](state.frame),cx,cy,size,size,alpha,dots?0:-down*.46-flinch*.075);
      if(u.frozen)glyph('ice',3,cx,cy,size*.79,.65);
      if(breakCast&&reply&&a.hit){
        // Reuse each boss's finisher in place of the basic counter. Flight
        // ends at .653 on that track, exactly when the hit snapshot changes.
        if(small)glyph(breakSigns[m.target],skin,cx,cy,size,Math.max(0,1-Math.abs(progress-cue.contact)*3));
        else finishStrike(cx,cy,size,bx,by,.653+(progress-cue.contact)*.68,skin,false,small);
      }else if(raid&&reply&&a.hit&&(!casting||!move.targets.includes(j))){
        counterStrike(cx,cy,size,bx,by,p,skin,small);
      }
      if(strike&&casting&&move.targets.includes(j)){
        finishStrike(cx,cy,size,bx,by,p,skin,move.resisted||!move.index,small);
      }else if(move&&!strike&&!move.blocked&&a.hit&&(raid?move.targets.includes(j):move.all||j===cue.reply)){
        const q=unit((p-.43)/.23),r=wave(p,.53,.98);
        const sign=bossSigns[m.target][move.index];
        const launch=raid?by:170;
        glyph(sign,skin,ex+(cx-ex)*q,launch+(cy-launch)*q-67*sin(pi*q),90,sin(pi*q),q*.6);
        glyph(sign,skin,cx,cy,size*(.85+r*.44),r,-.34);
        if(!fast&&o.quality)glyph('impact',skin,cx,y-8,size*1.4,r,p*2,.36);
      }
      if(u.guard>0||a.shield&&live)glyph('seal',8,cx,cy,size*.93,.33+.31*flinch,.19*t);
      if(a.heal||a.revive){
        const pulse=wave(p,.045,.675);
        glyph(a.revive?'wing':'lotus',2,cx,cy+size*.32-20*p,size*.56,pulse*.81);
        glyph('glow',2,cx,cy+size*.36,size*.84,pulse*.34);
      }
      if(live&&(sequence?lead:a.cast||lead||a.damage)){
        const signature=technique(a);
        const path=signature?signature[2]:0;
        const q=unit((p-.127)/.172),v=sin(pi*q),x1=cx+27+(sx-cx-27)*q;
        const bend=path===3?sin(2*pi*q)*38:path===2?-93*v:path===1?21*v:-32*v;
        const y1=cy+(sy-cy)*q+bend;
        const hue=signature?signature[1]:combo?8:k;
        const angle=Math.atan2(sy-cy,sx-cx)-.23*cos(q*pi);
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
      if(a.cast&&(p<.59||still))castName(j,a,cue,p,still,cy);
      if(live&&!pending){
        if(a.revive&&p<.58)caption(j+2,'复苏',x,y-size*.2,'#acffd6',1);
        else if(a.heal>0&&p<.53)caption(j+2,'+'+number(a.heal),x,y-size*(.16+p*.54),'#acffd6',wave(p,0,.53));
        else if((a.taken||a.hit)&&p>.57)caption(j+2,a.taken?'−'+number(a.taken):'格挡',cx,cy-15-60*(p-.57),'#ffcfbf',wave(p,.57,1));
      }
    }
    if(live){
      const label=combo?B.comboName(m,readActor?.()):'';
      const returning=reply&&p>.49;
      const tag=cue.arts&&root.YunElements?.label(cue.arts);
      const prefix=move?.blocked?(raid?'打断 · ':'破招 · '):move?.resisted?'抗封减半 · ':move?.empty?'落空 · ':'';
      const name=move&&p>.49?prefix+move.name:
        bossStep&&cue.legendName&&p>.49?cue.legendName:
        cue.kind==='status'?cue.legendName||'持续伤害':cue.kind==='frozen'?'冰封 · 无法行动':
        returning?(duo?cue.legendName||'普攻':spar?B.roster[m.target].skill:hunt?B.huntMove({...m,...cue.before},cue.turn??m.turn):m.turn%3===0?B.bosses[m.target][2]:''):
        tag&&label?label+' · '+tag:tag||label;
      if(name&&!(raid&&!tall&&tell))caption(0,name,360,raid?height*.085:30,move&&p>.49?(move.blocked?'#baffdd':'#ffcf9b'):combo?'#ffe8a3':'#fff2cd',
        returning||(move||cue.legendName)&&p>.49?wave(p,.49,.985):wave(p,0,.52));
      if(!pending&&bossStep&&p>.56&&(cue.stopped||cue.damage)){
        const rebound=hunt&&m.target===2&&cue.stopped&&cue.damage;
        const result=rebound?'万雷反噬 −'+number(cue.damage):cue.stopped?'封招':'反震 −'+number(cue.damage);
        caption(1,result,bx,base-30,'#ffe097',wave(p,.56,1));
      }
      if(!pending&&outgoing&&p>.211&&p<.75){
        const shield=cue.shieldLoss;
        const label=cue.stopped?'封招':cue.rebirth?(view.legend&&!view.legend.stack?'涅槃失败':'涅槃'):
          shield>0?(shield===cue.before.shield?'破盾':'削盾')+' −'+number(shield):cue.damage?'−'+number(cue.damage):
          cue.minionLoss?(hunt?'地影':'树卫')+' −'+number(cue.minionLoss):'';
        if(label)caption(1,label,raid?bx:550,(raid?base:95)-p*58,combo?'#ffe097':'#fff6d9',wave(p,.211,.75));
      }
      glyph('glow',hue,raid?bx:ex-55,raid?by:ey-115,combo?249:157,.77*impact);
      glyph(star&&!combo?star[0]:effects[hue],hue,raid?bx:ex-19,raid?by:ey-118,combo?185:129,impact,.42-p*1.5);
      if(combo){
        const kind=m.pair===-2?5:B.linkKinds[m.pair]??0;
        const accent=[0,2,3,4,1,9][kind];
        glyph('seal',8,raid?bx:524,raid?by:173,186+60*p,wave(p,.14,.68)*.67,p*2);
        glyph(bonds[kind],accent,raid?bx:505,raid?by:149,212,impact,kind===0?pi:-.4+p);
        glyph('wing',accent,raid?bx:358,raid?by-65:102,110,wave(p,.05,.37)*.65);
      }
      if(outgoing)scatter(raid?bx:ex-47,raid?by:ey-117,Math.ceil((combo?22:12)*fx),unit((p-.241)/.4),hue,129);
      if(!raid&&reply&&(!move||move.blocked||move.empty)){
        const q=unit((p-.485)/.178),v=sin(q*pi),tx=from[0],ty=from[1]-from[2]*.44;
        const origin=raid?by:180;
        glyph('dart',skin,ex+(tx-ex)*q,origin+(ty-origin)*q,120,v,Math.atan2(ty-origin,tx-ex));
        const form=spar?signatures[m.target][0]:counterForms[m.target];
        glyph(form,skin,tx,ty,120+38*recoil,recoil*.93,p*.42);
        if(m.turn%3===0)glyph('bolt',skin,tx,ty-51,175,recoil*.72);
      }
    }
    // No movement in battery saver or reduced-motion mode. Retain the result
    // until the following round, without obscuring a queued attack warning.
    if(still&&raid&&cue&&(!m.status||sequence)&&(sequence||!planned)){
      const label=breakCast?cue.legendName:cue.chargeMove?.name||(cue.combo?B.comboName(m,readActor?.()):'');
      if(label)caption(0,label,360,height*.085,'#fff2cd',1);
      if(cue.damage&&!pending)caption(1,'−'+number(cue.damage),bx,by+side*.35,'#fff6d9',1);
    }
    if(layer||owner||ally)effectsPass(f,cue,p,owner,ally,{x:ex+camX,y:ey-side*.46+camY,r:side*.38},fast||o.quality===0,fx);
    for(let j=0;j<badges.length;j++)badges[j].hidden=!(labels&(1<<j));
    f.party=items;f.scene=room.scene;
    room.dirty=false;
    room.sleeping=!sequence&&!missing&&bgReady&&(pausedAt!==null||!live&&(room.paused||!!m.status||still));
  }
  const release=driver.scenes.mount(room);
  // Use this clock for the opening countdown and warnings between rounds.
  if(raid)release.clock=()=>(suspendedAt??now())-suspendedMs;
  // The low-frequency UI pulse also advances still/eco scenes.
  release.advance=advance;
  if(duo)release.ready=()=>!!enemy&&!missing&&bgReady;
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
