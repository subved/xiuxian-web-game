/* Layered ink landscapes and character motion. There are no game ticks here. */
(function(root){
'use strict';
const tau=2*Math.PI,{cos,sin,PI}=Math;
const palettes=[
 ['#184848','#d5e7be','#a9faca'],['#123454','#abdffe','#82ddff'],
 ['#692631','#ff9f42','#ff733f'],['#141435','#7f7cbe','#a2ecdf'],
 ['#375a77','#ffe3a1','#ffe19d'],['#222957','#a9afe6','#ddd4ff'],
 ['#152f30','#a5bb73','#a3ed86'],['#071b46','#716bb6','#9be2ff'],
 ['#594373','#ffbabb','#ffd0df'],['#130e2d','#765da6','#d8b8ff']
];
function halo(g,x,y,r,col,power=.65){
  g.save();g.globalAlpha*=power;
  const grad=g.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'#fff9da');grad.addColorStop(.19,col);grad.addColorStop(1,col+'00');
  g.fillStyle=grad;g.fillRect(x-r,y-r,2*r,2*r);g.restore();
}
function stroke(g,color,w=1){g.strokeStyle=color;g.lineWidth=w;g.stroke()}
function line(g,x,y,X,Y,col,w=1){
  g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);stroke(g,col,w);
}
function circle(g,x,y,r,col,w=1,fill=false){
  g.beginPath();g.arc(x,y,r,0,tau);
  if(fill){g.fillStyle=col;g.fill()}else stroke(g,col,w);
}
function leaf(g,x,y,r,a,col){
  g.save();g.translate(x,y);g.rotate(a);g.beginPath();g.moveTo(-r,0);
  g.quadraticCurveTo(0,-r*.6,r,0);g.quadraticCurveTo(0,r*.48,-r,0);g.fillStyle=col;g.fill();g.restore();
}
function cloud(g,x,y,w,h,col,alpha){
  g.save();g.translate(x,y);g.scale(1,h/w);halo(g,0,0,w,col,alpha);g.restore();
}
function seal(g,x,y,r,t,col,flat=.39,level=1){
  g.save();g.translate(x,y);g.scale(1,flat);g.rotate(t*.24);
  circle(g,0,0,r,col+'aa',1.6);circle(g,0,0,r*.95,'#ffedb9ae',.86);circle(g,0,0,r*.75,col+'8d',1.2);
  for(let i=0;i<48;i++){
    const a=tau*i/48,u=cos(a),v=sin(a);
    line(g,r*u*.95,r*v*.95,r*u*(i%3?.923:.876),r*v*(i%3?.923:.876),col+'d9',1.4);
    if(!(i%6)){
      line(g,r*u*.75,r*v*.75,cos(a+tau*.375)*r*.75,sin(a+tau*.375)*r*.75,col+'75',1.4);
      halo(g,r*u,r*v,r*.102,col,.79);
    }
  }
  if(level>1){
    g.rotate(-t*.47);
    for(let i=0;i<8;i++){
      g.rotate(tau/8);
      for(let j=0;j<3;j++){
        const y=r*(.79+j*.04),k=(i>>j)&1?.002:.015;
        for(const f of [-1,1])line(g,r*f*k,y,r*f*.064,y,'#ffe4ad',1.9);
      }
    }
  }
  g.restore();
}
function bolt(g,x,y,height,w,col,phase){
  g.beginPath();g.moveTo(x,y);
  for(let i=1;i<=11;i++){
    const dx=w*sin(phase+i*28)*(.6+sin(i*.6)*.4),a=x+dx,b=y+i*height/11;
    g.lineTo(a,b);
    if(i===4||i===7){g.lineTo(a+w*.9,b+height*.06);g.lineTo(a+w*.7,b+height*.13);g.moveTo(a,b)}
  }
  stroke(g,col+'55',6);stroke(g,'#f5f5ff',1.4);
}
function temple(g,x,y,s,col){
  g.save();g.translate(x,y);g.scale(s,s);g.fillStyle=col;g.fillRect(-6,-38,12,38);
  for(let i=0;i<4;i++){
    const w=18-2*i,b=-8-i*10;
    g.beginPath();g.moveTo(-w,b-1);g.quadraticCurveTo(-w*.5,b+2,0,b-9);
    g.quadraticCurveTo(w*.5,b+2,w,b-1);g.quadraticCurveTo(0,b+7,-w,b-1);g.fill();
    line(g,-3,b+5,3,b+5,'#ffe6a9',1.7);
  }
  line(g,0,-53,0,0,col);g.restore();
}
// Native and GPU use the same original cels and one combat clock. The atlas
// is decoded on entering a battle, never on the title or offline report.
const artBase=typeof document!=='undefined'&&document.documentElement?.dataset.edition==='pixi'?'../art/':'art/';
const books=new Map(),attacks=new WeakMap();
let edition=0,currentSheet='',lastVisit=-1;
function install(name,image){
  books.set(name,image);edition++;
}
function requestSheet(name){
  if(books.has(name)||!root.Image)return;
  const img=new root.Image();
  books.set(name,null);
  img.onload=()=>{if(books.has(name))install(name,img)};
  img.onerror=()=>{setTimeout(()=>{if(!books.get(name)){books.delete(name);currentSheet=''}},30000)};
  img.src=artBase+name+'.webp';
}
function prepare(mob){
  requestSheet('immortals');requestSheet('realmscapes');
  if(mob>=0&&mob<112){
    const key='legends'+(mob>>4);
    if(key===currentSheet)return;
    currentSheet=key;
    const next=books.get(key);
    if(next){books.delete(key);books.set(key,next)}
    else requestSheet(key);
    // Keep the three most recently used monster sheets decoded.
    const decks=[...books.keys()].filter(n=>n.startsWith('legends'));
    for(const id of decks.slice(0,-3))books.delete(id);
  }
}
function revision(name){return name?Number(!!books.get(name)):edition}
function away(now){
  if(lastVisit<0||now-lastVisit<60000)return;
  books.clear();currentSheet='';lastVisit=-1;edition++;
}
function background(g,w,h,z){
  const img=books.get('realmscapes');
  if(!img)return false;
  const cw=img.naturalWidth/2,ch=img.naturalHeight/5;
  // Align the illustrated platform with the feet while allowing wide screens
  // to crop some of the sky. The last few pixels of each cell are gutters.
  const dw=Math.max(w,h*1.78),dh=Math.max(h*.87,w*.41);
  const y=Math.min(0,h*.68-dh*.76);
  g.fillStyle='#0b1820';g.fillRect(0,0,w,h);
  g.drawImage(img,cw*(z%2)+3,Math.floor(z/2)*ch+4,cw-6,ch-8,(w-dw)/2,y,dw,dh+1);
  const fade=g.createLinearGradient(0,0,0,h);
  fade.addColorStop(0,'#04122139');fade.addColorStop(.3,'#00162404');
  fade.addColorStop(.63,'#00132233');fade.addColorStop(.81,'#071720d4');fade.addColorStop(.87,'#091922');
  g.fillStyle=fade;g.fillRect(0,0,w,h);
  return true;
}
// Idle, gather, extend, stagger. Each cel has a fixed scale and boot baseline.
// The two sword tips occupy a narrow notch in the neighbouring hair silhouette.
const poses=[
 [[13,1,411,414],[454,39,396,371],[899,46,480,368],[1356,23,392,392]],
 [[10,446,420,426],[454,477,397,382],[890,497,490,373],[1359,459,397,408]]
];
function paintHero(g,size,female,index){
  const img=books.get('immortals');
  if(!img){
    adept(g,size*.5,size*.5,size*.76,0,female,false,index===2?1:0);
    return;
  }
  const [x,y,w,h]=poses[+female][index],k=size/(female?494:483);
  g.save();
  g.translate((size-w*k)*.5,size*.932-h*k);g.scale(k,k);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  if(index===2||index===3){
    const left=index===2,edge=1352-x;
    const top=(female?673:226)-y,bot=top+23;
    g.beginPath();g.moveTo(left?0:w,0);g.lineTo(edge,0);
    g.lineTo(edge,top);g.lineTo(1380-x,top);g.lineTo(1380-x,bot);
    g.lineTo(edge,bot);g.lineTo(edge,h);g.lineTo(left?0:w,h);g.closePath();g.clip();
  }
  g.drawImage(img,x,y,w,h,0,0,w,h);g.restore();
}
function paintMonster(g,size,mob){
  const img=books.get('legends'+(mob>>4)),box=monsterCells[mob];
  if(!img||!box)return false;
  const [x,y,w,h]=box,k=size*.96/Math.max(w,h);
  g.save();g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(img,x,y,w,h,(size-w*k)/2,size*.98-h*k,w*k,h*k);g.restore();
  return true;
}
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>x*x*(3-2*x);
function beat(t,critical,fast){
  if(!critical||fast||t<=.28)return t;
  return t<.35?.28:.28+(t-.35)*.72/.65;
}
function strike(host,cue){attacks.set(host,cue)}
function action(f,a,b,cue){
  cue=cue||attacks.get(f.arena);
  const still=f.reduced||f.settings.eco,t=still?0:f.time;
  let p=!cue||f.reduced?1:clamp((f.now-cue.at)/cue.duration);
  if(p===1)cue=undefined;
  else p=beat(p,cue.critical,cue.fast);
  const phase=(start,d)=>clamp((p-start)/d);
  const gather=1-phase(.11,.08),launch=ease(phase(.115,.145)),returning=ease(phase(.39,.2));
  const dash=launch-returning,stagger=cue?.incoming&&!cue?.guard;
  const block=cue?.incoming?sin(PI*phase(.56,.27)):0;
  const flash=(1-phase(.26,.19))*(p>=.26?1:0);
  const knock=sin(PI*phase(.26,.25)),step=cue?.incoming?sin(PI*phase(.46,.3)):0;
  const fall=cue?.defeated||cue?.loss?ease(phase(.58,.42)):0;
  const frame=stagger&&p>=.57&&p<.8?3:p<.16?1:p<.48?2:0;
  const distance=Math.max(0,b.x-a.x-b.r*.8-a.r*1.1);
  const r=a.r,run=Math.min(distance,r*(cue?.skill?1.18:1.72));
  const dx=still?0:run*dash-r*(.095*gather+.21*block);
  const dy=still?0:sin(t*2.65)*1.65-r*(.10*sin(PI*phase(.11,.31))+.075*block);
  const push=still?0:(cue?.critical ? .36 : .20)*knock-.38*step;
  const ex=b.x+push*b.r,ey=b.y+(still?0:sin(2.1*t)*1.4-b.r*(.09*knock+.1*step));
  return {cue,p,frame,dx,dy,dash,gather,fall,block,step,knock,flash,ex,ey};
}
function anchor(host,selector,w,h,side){
  const rect=host.getBoundingClientRect();
  const a=host.querySelector(selector)?.getBoundingClientRect();
  if(!a?.width||!rect.width||!rect.height)return {x:w*side,y:h*.407,r:h*.274};
  return {x:(a.left+a.width/2-rect.left)*w/rect.width,
          y:(a.top+a.height/2-rect.top)*h/rect.height,r:a.width*.5*w/rect.width};
}
function nativeBattle(g,f,a,b,clock){
  const {cue,frame,dx,dy,dash,fall,flash,ex,ey}=action(f,a,b);
  const t=f.reduced||f.settings.eco?0:clock;
  const {arena,mob,female}=f;
  const r=a.r,boss=arena.classList.contains('boss')||arena.classList.contains('previewArena');
  const size=r*2.64,h=b.r*(boss?2.32:2.04);
  const right=ey+b.r*1.1-.48*h;
  const charge=arena.classList.contains('danger');
  g.save();
  const shadow=(x,y,s)=>{
    g.save();g.translate(x,y);g.scale(1,.17);
    const grad=g.createRadialGradient(0,0,s*.12,0,0,s);
    grad.addColorStop(0,'#07131cba');grad.addColorStop(1,'#06172400');
    g.fillStyle=grad;g.fillRect(-s,-s,2*s,2*s);g.restore();
  };
  const x=a.x+dx,y=a.y+dy;
  shadow(x,a.y+r*1.12,r*1.24);shadow(ex,b.y+b.r*1.1,b.r*1.19);
  seal(g,x,a.y+r*1.08,r*(.98+.035*sin(t*2)),t,female?'#ffcdde':'#a8ffdf',.155);
  if(charge)seal(g,ex,b.y+b.r*1.04,b.r,t,'#ff8258',.22);
  if(cue&&dash&&f.settings.quality&&!f.settings.eco){
    g.save();g.globalAlpha=.25*dash;g.translate(a.x+dx*.41-size*.5,y-size*.5);
    paintHero(g,size,female,2);g.restore();
  }
  g.save();g.translate(ex-h*.5,right-h*.5-(cue?.defeated?fall*b.r*.52:0));
  g.globalAlpha=cue?.defeated?1-fall:1;
  const painted=paintMonster(g,h,mob);
  if(painted!==arena.hasAttribute('data-portrait'))arena.toggleAttribute('data-portrait',painted);
  g.restore();
  g.save();g.translate(x-size*.5,y-size*.5);
  if(cue?.loss)g.globalAlpha=1-fall*.8;
  paintHero(g,size,female,frame);g.restore();
  if(flash)halo(g,ex,right,b.r*1.4,cue?.critical?'#ffcc64':'#a9eeff',flash*.73);
  if(!cue&&t)halo(g,x+r*.986,y-r*.53,r*(.115+.065*sin(t*4)),'#ffe685',.92);
  g.restore();
}

const monsterCells=[
  [23,23,284,277],[348,45,250,250],[634,13,299,288],[946,33,300,229],
  [9,334,293,274],[317,343,303,260],[634,332,300,278],[945,329,304,274],
  [4,642,306,275],[319,642,299,275],[626,634,311,289],[947,632,297,285],
  [10,954,304,281],[326,944,295,297],[628,945,302,299],[943,944,306,300],
  [10,72,294,226],[320,53,300,244],[653,10,265,295],[952,25,294,277],
  [4,334,300,257],[318,343,308,247],[635,317,300,301],[942,328,308,274],
  [8,629,301,299],[314,635,310,283],[633,626,306,300],[945,626,304,302],
  [8,967,305,269],[319,946,302,296],[623,954,309,282],[936,945,315,298],
  [12,42,280,250],[322,26,299,266],[635,45,289,248],[950,14,296,278],
  [12,369,280,215],[322,346,292,243],[628,343,314,249],[959,330,284,262],
  [14,669,293,235],[319,637,298,275],[638,642,287,275],[947,627,303,281],
  [7,944,297,295],[324,975,284,252],[635,948,279,285],[940,943,310,288],
  [6,7,296,300],[327,46,290,250],[640,66,292,227],[950,11,301,290],
  [6,316,304,304],[320,319,302,300],[634,324,301,293],[945,319,306,294],
  [11,645,294,280],[313,653,306,267],[630,631,305,296],[947,629,304,294],
  [11,948,297,294],[324,946,297,288],[626,948,307,284],[946,944,303,294],
  [13,47,294,248],[332,30,284,260],[638,32,293,265],[947,41,297,251],
  [13,321,292,286],[320,333,302,271],[641,338,288,261],[948,341,298,252],
  [9,650,300,256],[315,673,308,227],[635,640,299,264],[947,646,303,260],
  [6,957,299,262],[319,963,301,250],[633,966,302,247],[948,951,303,263],
  [13,7,286,295],[327,8,287,296],[651,9,270,290],[959,32,290,270],
  [26,338,266,270],[317,329,301,289],[640,316,291,306],[949,328,287,289],
  [6,635,302,288],[319,637,298,286],[634,637,296,287],[947,636,304,291],
  [3,947,305,292],[318,947,300,288],[621,959,318,276],[953,972,296,250],
  [9,22,295,271],[336,34,275,260],[632,8,300,289],[957,17,295,274],
  [3,326,302,278],[321,321,295,287],[632,322,304,276],[945,323,309,275],
  [9,636,293,279],[335,635,264,286],[634,637,298,282],[950,627,298,295],
  [5,947,297,288],[313,960,298,264],[627,945,309,287],[948,948,305,281]
];
function landscape(g,w,h,z){
  if(background(g,w,h,z))return;
  const [sky,light,col]=palettes[z];
  const wash=g.createLinearGradient(0,0,0,h);
  wash.addColorStop(0,sky);wash.addColorStop(.49,light);wash.addColorStop(.93,sky);
  g.fillStyle=wash;g.fillRect(0,0,w,h);
  const moonX=w*(z===1||z===8?.57:.44),moonY=h*.255;
  halo(g,moonX,moonY,h*.39,light,.53);
  circle(g,moonX,moonY,h*(z===1||z===7?.147:.088),z===2?'#ffb26c':'#fff7d5cc',0,true);
  if(z===7||z===5||z===9){
    for(let j=0;j<110;j++)circle(g,w*(.5+.5*sin(j*54)),h*(.24+.24*cos(j*14)),j%3*.4+.25,'#efffffca',0,true);
  }
  for(let j=0;j<4;j++){
    g.beginPath();g.moveTo(0,h);
    for(let i=0;i<=220;i++){
      const x=i*w/220,t=i*.11+j*14;
      const y=h*(.34+j*.122+sin(t)*.066+sin(t*.55)*.081+.025*sin(t*7)-.105*Math.cos(x/w*tau));
      g.lineTo(x,y);
    }
    g.lineTo(w,h);g.closePath();g.fillStyle=sky+['53','89','b9','eb'][j];g.fill();
    if(j===1&&(z===8||z===4))for(let k=0;k<4;k++)temple(g,w*(.17+k*.24),h*(.48+.1*cos(k*8)),h/225*(k%2?.8:1.35),sky);
    cloud(g,.55*w,h*(.36+j*.12),w*.52,h*.09,'#f9f8ef',.2);
  }
  if(z===0||z===6||z===8)for(let j=0;j<10;j++){
    const x=w*(j<5?j*.043:1-(j-5)*.043),u=(j%3-1)*18;
    line(g,x,h*.76,x+u,-12,sky+'b5',1.5+(j%4));
    for(let k=0;k<12;k++)leaf(g,x+u*(1-k*.063)+sin(k*j)*15,k*h*.048,7+j*.58,k*2.36,z===8?'#ffc5d8b0':sky+'af');
  }
  if(z===1||z===9)for(let j=0;j<=16;j++){
    const x=w*j/16,r=h*(.04+.14*Math.abs(sin(j*2.5)));
    g.beginPath();g.moveTo(x-17,0);g.lineTo(x+3,r);g.lineTo(x+14,0);g.fillStyle=sky+'cb';g.fill();
    line(g,x+3,r,x+12,0,col+'55');
  }
  if(z===2)for(let j=0;j<6;j++){
    const x=w*(.1+.15*j);g.beginPath();g.moveTo(x,h*.76);g.lineTo(x+9,h*.66);g.lineTo(x-8,h*.61);g.lineTo(x+8,h*.5);stroke(g,'#ffbe59ab',1.6);
  }
  const base=g.createLinearGradient(0,h*.46,0,h);base.addColorStop(0,'#08162100');base.addColorStop(1,'#071921');g.fillStyle=base;g.fillRect(0,0,w,h);
}
function weatherAt(choice,now){
  return choice==='auto'?['clear','mist','clear','rain','clear','snow'][Math.floor(now/900000)%6]:choice;
}
function zoneMotion(g,w,h,z,t,count){
  const col=palettes[z][2];
  for(let j=0;j<4;j++)cloud(g,w*((j*.327+t*.025)%1),h*(.46+.092*j),w*.36,h*.066,col,.18);
  for(let i=0;i<count;i++){
    const x=(i*.615+t*(i%3+1)*.014)%1*w,y=((i*.387+t*(i%5+2)*.04)%1)*h*.84;
    if(z===0||z===8)leaf(g,x,y,3+i%4,t+i,z===8?'#fff3ea':'#a7df8f');
    else if(z===1){circle(g,x,y,1+i%2,'#ebfcffb5',0,true);if(i%7===1)line(g,x,y,x,y-8,'#badeffa9')}
    else if(z===2||z===3||z===6){
      if(z===2)line(g,x,h*.77-y,x+2,h*.82-y,'#ffcd72',1.3);
      else if(i%4===0)halo(g,x,h*.76-y*.52,6+5*sin(i+t*3),col,.7);
    }else if(z===7||z===5){
      if(i%10===0)line(g,x,y,x+54,y-18,'#fffcfdb3',1);
      else circle(g,x,y,1,'#e2faffb5',0,true);
    }else if(z===9)line(g,x,y,x-4,y+18,'#bda5ff66');
    else halo(g,x,y,3+2*sin(i+t*2),col,.63);
  }
  if(z===6||z===7||z===1){
    g.save();g.scale(1,.23);
    for(let i=0;i<6;i++)circle(g,w*((i*.13+.16)%1),h*(2.6+.095*i),8+(t*14+i*5)%29,col+'55');
    g.restore();
  }
  if((z===9||z===5)&&t%3.6<.5){
    g.save();g.globalAlpha=.75*sin(t%3.6*pi2);bolt(g,w*.49,0,h*.58,26,col,Math.floor(t/3.6)*5);g.restore();
  }
}
const pi2=tau;

// Articulated figure. Back ribbons, arms, shoulders and moving hem are
// drawn separately so breathing and steps don't stretch a painted portrait.
function adept(g,x,y,size,t,female,glowOnly=false,pose=0){
  g.save();g.translate(x,y);g.scale(size/115,size/115);
  const jade=female?'#ab669e':'#146273',tinge=female?'#ffd5e7':'#a0e6da',dark='#102536',hair='#121827';
  const sway=sin(t*2.7),breath=1.6*sin(t*2.4);
  function form(path,fill,edge='',w=.9){
    const p=new Path2D(path);g.fillStyle=fill;g.fill(p);if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke(p)}
  }
  if(glowOnly)g.globalAlpha*=.62;
  form('M-20 37 L-28 49 Q-34 52 -36 53 L-18 53 L-9 39 L10 45 L17 53 L33 53 L25 48 L20 34Z',dark);
  g.save();g.translate(0,breath);g.rotate(pose*.053);
  for(let i=0;i<4;i++){
    const h=sin(t*3+i)*8,d=23-i*9;
    g.beginPath();g.moveTo(3,-38);g.bezierCurveTo(-28,-36,-35,d+h,-65+i*4,d-14-h);
    g.bezierCurveTo(-32,d+12+h,-25,-26,2,-31);g.fillStyle=i===1?tinge:hair;g.fill();
  }
  form('M-6 -26 Q-28 -17 -28 5 L-12 12 L13 -7 L6 -25Z',jade,tinge);
  form('M-6 -29 L-5 -21 L3 -12 L8 -20 L8 -30Z','#e8b793');
  const skirt=g.createLinearGradient(-27,34,18,30);
  skirt.addColorStop(0,jade);skirt.addColorStop(.47,dark);skirt.addColorStop(1,tinge);
  form('M-10 -1 Q-21 24 -47 '+(28+sway*6)+' Q-32 43 -18 46 L-6 41 L18 48 L30 38 Q12 19 9 -2Z',skirt,'#f4d592',1.2);
  form('M-11 1 Q-10 18 -32 39 L-11 32 L-4 42 L4 2Z',jade);
  form('M-7 -23 L6 -9 L10 -24 L16 -17 L8 2 L-9 0 L-16 -21Z','#f1ece1','#ffdd9a');
  form('M-9 -2 L10 -1 L9 4 L-11 4Z',dark,'#f9df91');
  form('M-8 -24 L-21 -17 Q-26 8 -49 '+(7+sway*7)+' Q-39 22 -11 17 L0 -8Z',skirt,tinge);
  // Gold-edged folds, knotted shoulder clasp and two trailing silk ties.
  form('M-12 4 Q-17 22 -38 33 Q-26 32 -18 26 L-24 37 Q-6 26 -3 5Z',tinge+'79');
  form('M6 4 Q10 24 21 40 L14 35 L17 45 Q3 19 6 4Z','#faf3e7ba');
  for(let j=0;j<4;j++){
    g.beginPath();g.moveTo(-18+j*7,40+sin(j*7)*4);
    g.quadraticCurveTo(-9+j*7,22,-7+j*5,3);stroke(g,'#e0be81ab',.76);
  }
  for(let j=0;j<2;j++){
    g.beginPath();g.moveTo(-8,0);
    g.bezierCurveTo(-38,-6,-42,29+sin(t*2)*9,-65,12+j*6+sway*5);
    g.quadraticCurveTo(-52,35,-8,0);g.fillStyle=j?tinge+'ae':'#ecbd76db';g.fill();
  }
  line(g,-14,-17,-24,1,'#fef3b6',1);circle(g,-12,-17,2.65,'#ffe5ac',.85);
  circle(g,-12,-17,1.55,tinge,0,true);
  for(let j=0;j<6;j++)leaf(g,-12+3.6*cos(j*1.047),-17+3.6*sin(j*1.047),1.6,j*1.047,'#ffdd89');
  g.save();g.translate(8,-18);g.rotate(.08*sway+.62*pose);
  form('M0 -1 Q9 7 25 1 L28 7 L24 34 L-4 11Z',skirt,'#fff4bf');
  form('M24 3 L32 -2 L40 -2 L34 0 L41 2 L34 4 L25 7Z','#ffdeba');
  line(g,20,2,23,25,tinge,1.6);line(g,2,11,22,29,'#ffe8b0',.85);
  line(g,26,-4,31,11,'#ffdf94',2);line(g,30,4,56,-32,'#d3fffd',2);line(g,31,3,55,-29,'#73d6ff',1);
  g.restore();
  form('M-6 -32 Q-8 -48 8 -45 L12 -39 L13 -34 L15 -31 L13 -30 Q12 -24 6 -25Z','#ffdcba');
  form('M11 -40 Q-2 -57 -11 -39 L-17 -16 Q-5 -16 1 -36 L10 -39 L16 -31Z',hair,'#e3b965');
  circle(g,-4,-49,female?6:7,hair,1,true);
  line(g,-13,-46,5,-50,'#ffe693',1.8);line(g,9,-35,12,-35,dark,1.2);
  line(g,7,-37,11,-37.6,hair,.85);line(g,10,-29.4,12.4,-29.3,'#a15448',.7);
  form('M3 -42 Q9 -43 12 -37 Q8 -39 4 -39 Q3 -26 0 -24 Q2 -33 -4 -36Z',hair);
  for(let j=0;j<4;j++){
    g.beginPath();g.moveTo(-3-j,-43);
    g.bezierCurveTo(-17,-25,-28,-11+sin(t*2)*5,-56-j*2,4-j*6);
    stroke(g,j===1?'#dfc18c':'#1a1a2f',j===1?.62:1.25);
  }
  if(female)for(let j=0;j<5;j++)circle(g,-7+cos(j*1.25)*3,-42+sin(j*1.25)*3,2.2,tinge,0,true);
  line(g,0,1,-11,30,'#fcd581',1.15);
  for(let j=0;j<3;j++)circle(g,-11+j*4,28-j*5,1.2,tinge,1,true);
  g.restore();g.restore();
}
function homeFrame(g,w,h,vh,s,t,o,weather,info){
  const portrait=w/h<=.8,scale=Math.max(w/(portrait?941:1672),vh/(portrait?1672:941));
  const center=w*.5,offset=(vh-(portrait?1672:941)*scale)*(portrait?.49:w/h>=1.9?.64:.66);
  const floor=offset+scale*(portrait?890:570),crown=offset+scale*(portrait?638:250);
  const r=Math.min(w*.335,scale*(portrait?282:322)),y=(floor+crown)*.5,realm=Math.floor(s.lv/9);
  const female=s.sex==='female',color=realm>=6?'#ffe298':female?'#ffd5ec':'#8fffe6';
  const pulse=.5+.5*sin(t*2.3),tap=Math.max(0,1-(performance.now()-info.tap)/1000);
  const hour=new Date().getHours(),dusk=hour<6||hour>=19;
  const wash=g.createLinearGradient(0,0,0,vh*.74);
  wash.addColorStop(0,dusk?'#0f1d56a8':hour<9?'#ffd49139':hour>=16?'#f4965a60':'#8edaff27');
  wash.addColorStop(1,dusk?'#10345e29':'#ffe69f00');
  g.fillStyle=wash;g.fillRect(0,0,w,vh*.74);
  if(dusk)for(let i=0;i<43;i++)circle(g,(sin(i*77)+1)*w/2,(cos(i*18)+1)*vh*.14,1+.55*sin(i+t),'#fff2d5a8',0,true);
  // Fog advects across the two distant valleys at different speeds.
  for(let i=0;i<(o.quality?9:4);i++){
    const x=((i*.376+t*(i%2?.014:.026))%1.44-.22)*w;
    const cover=.18+.82*Math.min(1,Math.abs(x-center)/r);
    cloud(g,x,crown+(i%4)*r*.21,w*(.28+i%3*.09),h*.063,'#ecf6fc',cover*(weather==='mist'?.36:.146));
  }
  g.save();g.translate(center,y);
  const size=(floor-crown)/282;g.scale(size,size);
  // Separate strand curves start from the topknot. The ribbon tip lags
  // behind its knot in the breeze.
  for(let i=0;i<6;i++){
    const u=t*2+i*.38;
    g.beginPath();g.moveTo(-8,-96+i*2);g.bezierCurveTo(-22,-4,-120,-104+sin(u)*22,-172-i*7,10+cos(u*.9)*22);
    stroke(g,female?'#4b2947a6':'#141d29b5',i%3*.55+.65);
  }
  g.beginPath();g.moveTo(-45,8);
  g.bezierCurveTo(-169,87+sin(t*2)*13,-228,-42,-318,31+cos(t*2)*15);
  g.bezierCurveTo(-201,-25,-181,108+sin(t*2-.5)*17,-45,8);
  g.fillStyle=female?'#ffd8eb9c':'#ffffeda6';g.fill();
  for(const side of [-1,1]){
    g.beginPath();g.moveTo(24*side,-69-breathWave(t));g.quadraticCurveTo(57*side,-48,69*side,27-breathWave(t));
    stroke(g,color+'68',1.6);
  }
  g.restore();
  const baseX=center,baseY=Math.min(floor,h*.633);
  g.save();g.globalAlpha=.54+.13*pulse+tap*.25;
  seal(g,baseX,baseY,r*(.9+.03*pulse+.12*tap),t,color,.249,realm+1);g.restore();
  halo(g,center,y,r*.31,color,.15+.17*pulse+.45*tap);
  if(realm>=2){
    g.save();g.globalAlpha=.42+.13*pulse;
    seal(g,center,crown+r*.15,r*(.2+realm*.028),-t*.69,color,1,realm);
    if(realm>=3)adept(g,center,crown-r*.26+6*sin(t),r*(realm>5?.84:.46),t,female,true);
    if(realm>=6)for(let j=0;j<10;j++)leaf(g,center+r*.54*cos(tau*j/10),crown+r*.45*sin(tau*j/10),r*.067,t+tau*j/10,'#fff4b0');
    g.restore();
  }
  for(let i=0;i<info.count;i++){
    const p=(i*.763+t*(.13+i%4*.03)+tap*.5)%1,a=i*7.1+t*.63;
    const dx=r*(1-p)*cos(a)*1.39,dy=r*(1-p)*sin(a)*.68;
    halo(g,center+dx,y+dy,r*(.018+.012*sin(i))*(1+tap),color,Math.sin(pi2*.5*p)*.88);
    if(i%4===0)line(g,center+dx,y+dy,center+dx*1.084,y+dy*1.07,color+'69');
  }
  if(tap)circle(g,center,y,r*(1-tap),color+'9b',1+tap*2);
  const rain=weather==='rain',snow=weather==='snow';
  for(let i=0;i<info.count*(rain?2:1);i++){
    const x=(w*(i*.716+t*.02)+sin(i+t)*18+w)%w;
    const yy=((i*.1811+t*(rain?.66:snow?.053:.044)*(1+(i%4)*.18))%1)*h;
    if(rain)line(g,x,yy,x-5,yy+21,'#e4f9ff76',1);
    else if(snow)circle(g,x,yy,1+i%3*.65,'#fffbfed0',0,true);
    else if(!(i%4))leaf(g,x,yy,3+i%5,i+t*1.2,i%8?'#cf6f38c9':'#9a4021bc');
  }
  const pet=document.getElementById('spiritPet'),art=document.getElementById('spiritArt');
  const inset=Math.max(0,(w-1620)*.5);
  if(pet&&!pet.hidden)pet.style.transform='translate(-50%,-50%) translate('+(center-inset+r*(.93+sin(t*.82)*.11))+'px,'+(baseY-r*.25+6*cos(t*2))+'px)';
  if(art&&!art.hidden)art.style.transform='translate(-50%,-50%) translate('+(center-inset-r*(.88+.13*sin(t*.68)))+'px,'+(y-10*sin(t*1.52))+'px) rotate('+sin(t)*7+'deg)';
}
function breathWave(t){return 1.7*sin(t*2.3)}

function start(read,sample=()=>{}){
  const home=document.getElementById('wind'),vista=document.getElementById('vista');
  const background=document.createElement('canvas'),data={tap:-1e5,count:42};
  let last=-1e5,cacheKey='',clock=0,previousTarget=null,lastArena,actor,foe;
  const target=(canvas,w,h,dpr)=>{
    const dw=Math.max(1,Math.floor(w*dpr)),dh=Math.max(1,Math.floor(h*dpr));
    if(canvas.width!==dw||canvas.height!==dh){canvas.width=dw;canvas.height=dh}
    const g=canvas.getContext('2d');g.setTransform(dpr,0,0,dpr,0,0);return g;
  };
  function loop(now){
    const {state:s,view,settings:o,reduced,paused,modal}=read();
    const frozen=paused||document.hidden;
    const stage=modal==='showcase'?document.querySelector('#popup .skyline'):view==='zones'?document.querySelector('#sheet .skyline'):null;
    const canvas=stage||(view==='home'?home:null);
    if(!stage){
      root.YunBattle?.leave();lastArena=null;away(now);
    }
    if(!canvas&&home.dataset.painted){home.getContext('2d').clearRect(0,0,home.width,home.height);delete home.dataset.painted}
    if(!canvas||frozen){sample(now,0,false);previousTarget=null;setTimeout(()=>requestAnimationFrame(loop),220);return}
    const still=(reduced||o.eco)&&!stage;
    const fps=o.fps;
    const dt=now-last;
    if(canvas===previousTarget&&(dt<1000/fps-1||(reduced||still)&&dt<900)){
      if(reduced||o.eco)setTimeout(()=>requestAnimationFrame(loop),still?180:o.eco?12:200);
      else requestAnimationFrame(loop);
      return;
    }
    if(!reduced)clock+=Math.min(dt,90)/1000;
    previousTarget=canvas;last=now;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(w&&h){
      sample(now,fps,!reduced&&!o.eco&&o.preset===-1&&(!modal||modal==='showcase'));
      const dpr=Math.min(root.devicePixelRatio||1,o.dpr);
      // One frame clock drives either renderer. UI and simulation never depend on it.
      const frame=stage&&{
        sky:stage,arena:stage.parentElement,w,h,now,time:clock,settings:o,reduced,
        female:s.sex==='female',zone:Number(stage.dataset.zone),mob:Number(stage.parentElement.dataset.mob)
      };
      if(frame){lastVisit=now;prepare(frame.mob)}
      if(frame&&root.YunBattle?.frame(frame,s.speed,!!modal)){
        if(reduced||o.eco)setTimeout(()=>requestAnimationFrame(loop),o.eco?46:300);
        else requestAnimationFrame(loop);
        return;
      }
      const g=target(canvas,w,h,dpr);
      g.clearRect(0,0,w,h);
      data.count=Math.ceil(53*o.particles);
      if(stage){
        const z=Number(stage.dataset.zone),code=[w,h,z,dpr,revision('realmscapes')].join();
        if(lastArena!==frame.arena||code!==cacheKey){
          lastArena=frame.arena;
          actor=anchor(lastArena,'.unit:not(.enemy) .rim',w,h,.25);
          foe=anchor(lastArena,'.unit.enemy .rim',w,h,.75);
        }
        if(code!==cacheKey){landscape(target(background,w,h,dpr),w,h,z);cacheKey=code}
        g.drawImage(background,0,0,w,h);
        if(!reduced&&!o.eco)zoneMotion(g,w,h,z,clock,data.count);
        nativeBattle(g,frame,actor,foe,clock);
      }else if(!still){home.dataset.painted='1';homeFrame(g,w,h,vista.clientHeight,s,clock,o,weatherAt(o.weather,Date.now()),data)}
    }
    if(reduced||o.eco)setTimeout(()=>requestAnimationFrame(loop),still?180:o.eco?46:300);
    else requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  return {inhale(){data.tap=performance.now()}};
}
root.YunScenery={start,revision,install,paintHero,paintMonster,beat,strike,action,anchor,landscape,weatherAt,seal,halo,bolt,adept,circle,line,leaf,temple};
})(typeof window==='undefined'?module.exports:window);
