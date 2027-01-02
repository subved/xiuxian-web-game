/* 云岫问仙 · 主角冲关。只读取已结算的结果，分支在 3.6 秒后揭晓。 */
(function(root){
'use strict';
const impact=3.6;
// Every scene owns its canvases, including the background and the engraved
// ring textures. Nothing stays in the renderer after skipping a ceremony.
function paintGate(result,sex,eco,shakeOn){
  const {win,usePill:withPill,attempt}=result,k=result.to-1;
  const phenomenon=root.YunRites.names[k].split(' · ')[1];
  const fromRank=root.Yun.rank(result.fromLv),toRank=root.Yun.rank(result.toLv);
  const realm=root.Yun.realms[result.to],scaleTex=eco ? .5 : 1;
  function make(w,h){
    const surface=document.createElement('canvas');
    surface.width=w;surface.height=h;
    return surface;
  }
  const W=720,H=1280,T=Math.PI*2,{cos,sin,pow,exp,min,max,floor,PI}=Math;
  const font='"STKaiti","KaiTi","Noto Serif CJK SC","Songti SC","Noto Serif CJK JP",serif';
  const sans='"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';
  const cap=(v,a=0,b=1)=>max(a,min(b,v)),rand=i=>{let n=sin(i*122.763+83.2)*14361.345;return n-floor(n)};
  const ease=(a,b,t)=>{let x=cap((t-a)/(b-a));return x*x*(3-2*x)},pulse=(t,center,w)=>exp(-(((t-center)/w)**2));
  const goals=['青莲三叠  ·  道基初成','金光内敛  ·  丹成一粒','丹壳已破  ·  元婴初生','元神离窍  ·  映照山河','踏破虚空  ·  星河入怀','神形相合  ·  阴阳归一','万象朝宗  ·  道韵天成','雷霆淬体  ·  劫云已散'];
  const palette=['#64f9d3','#ffca56','#ff959e','#8edfff','#ba99ff','#ffe290','#ffbd5a','#b59eff'];
  const champagne='#ffdb89',gold='#ffb744',ice='#9eeaff',white='#fff9da';
  let c;
  function keep(f){c.save();f();c.restore()}
  function alpha(n,f){if(n>.0003)keep(()=>{c.globalAlpha*=cap(n);f()})}
  function plus(f){keep(()=>{c.globalCompositeOperation='lighter';f()})}
  function at(x,y,ang,sx,sy,f){keep(()=>{c.translate(x,y);if(ang)c.rotate(ang);c.scale(sx,sy);f()})}
  function fill(color,x=0,y=0,w=W,h=H){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function line(x,y,X,Y,color,w=1){c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);stroke(color,w)}
  function stroke(color,w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}
  function blob(color){c.fillStyle=color;c.fill()}
  function arc(x,y,r,color,w=1,a=0,b=T){if(r<=0)return;c.beginPath();c.arc(x,y,r,a,b);stroke(color,w)}
  function disk(x,y,r,color){if(r<=0)return;c.beginPath();c.arc(x,y,r,0,T);blob(color)}
  function poly(points,col,w=0){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));w?stroke(col,w):blob(col)}
  function gradient(x,y,X,Y,arr){let g=c.createLinearGradient(x,y,X,Y);arr.forEach((v,i)=>g.addColorStop(v[0],v[1]));return g}
  const glows=new Map();
  function glow(x,y,r,col,intensity=1,h=r){
   if(r<.3||h<.3||intensity<.002)return;
   if(!glows.has(col)){let a=make(200,200),b=a.getContext('2d'),g=b.createRadialGradient(100,100,0,100,100,100);[ [0,'ff'],[.095,'e2'],[.26,'93'],[.52,'3c'],[.8,'0d'],[1,'00'] ].forEach(([z,t])=>g.addColorStop(z,col+t));b.fillStyle=g;b.fillRect(0,0,200,200);glows.set(col,a)}
   let q=c.globalAlpha;c.globalAlpha=q*cap(intensity);c.drawImage(glows.get(col),x-r,y-h,2*r,2*h);c.globalAlpha=q
  }
  function star(x,y,r,col,h=1){glow(x,y,r*2,col,.58);at(x,y,0,r,r*h,()=>poly([[0,-1],[.098,-.12],[1.2,0],[.098,.12],[0,1],[-.098,.12],[-1.2,0],[-.098,-.12]],white))}
  function text(s,x,y,px,col,gap=0,ser=true,weight=600){
   c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.font=weight+' '+px+'px '+(ser?font:sans);
   if(!gap){ if(ser&&/[0-9→]/.test(s))c.font="500 "+px+"px "+sans;c.fillText(s,x,y); }
   else {let words=Array.from(s);let n=words.length;words.forEach((w,i)=>c.fillText(w,x+(i-(n-1)/2)*(px+gap),y))}
  }
  function enameled(x,y,r,col){
   at(x,y,PI/4,1,1,()=>{c.strokeStyle=col;c.lineWidth=1.3;c.strokeRect(-r*.6,-r*.6,1.2*r,1.2*r);fill(col,-r*.29,-r*.29,.58*r,.58*r)})
  }
  function spr(w,h,fn){
   const last=c,a=make(w*scaleTex,h*scaleTex);
   c=a.getContext('2d');c.scale(scaleTex,scaleTex);
   fn();c=last;return a
  }
  const seals=new Map();
  function makeSeal(col,detail){
   const tag=col+detail;
   if(!seals.has(tag))seals.set(tag,spr(840,840,()=>{
   c.translate(420,420);
   const R=380;
   if(detail===2){
   for(const s of [1,.978,.943,.873,.863,.72,.702,.63])arc(0,0,R*s,col,s==.978||s==.72?3:1.35);
   for(let j=0;j<192;j++)at(0,0,T*j/192,1,1,()=>{line(0,-R*.935,0,-R*(j%8 ? .91:.878),col,j%8?1.2:3.6)});
   const chars='乾坎艮震巽离坤兑';
   for(let i=0;i<8;i++){
   at(0,0,T*i/8,1,1,()=>{
    text(chars[i],0,-R*.79,40,col,0,true,600);
    for(let j=0;j<3;j++){
      let y=-R*.68+j*6.6;
      if([7,2,4,1,6,5,0,3][i]&(1<<j))line(-23,y,23,y,col,4);
      else {line(-23,y,-5,y,col,4);line(5,y,23,y,col,4)}
    }
    for(const f of [-1,1])at(0,0,f*.202,1,1,()=>{
      let g=-R*.796;
      poly([[-26,g],[0,g-10],[25,g],[0,g+10],[-26,g]],col,1.5);disk(0,g,4,col)
    });
    at(0,0,T/16,1,1,()=>{
      line(0,-R*.70,0,-R*.866,col,1.5);enameled(0,-R*.79,12,col);enameled(0,-R*.977,11,col)
    })
   })}}
   else {
   for(let j of [1,.988,.954,.822,.805,.778])arc(0,0,R*j,col,j===.822?3:1.3);
   for(let i=0;i<16;i++)at(0,0,T*i/16,1,1,()=>{
     let y=-R*.89;
     poly([[-64,y+3],[-44,y+3],[-35,y-6],[-18,y-6],[0,y-19],[18,y-6],[35,y-6],[44,y+3],[64,y+3]],col,2);
     poly([[-56,y+8],[-42,y+8],[-35,y],[-21,y],[0,y+18],[21,y],[35,y],[42,y+8],[56,y+8]],col,2);
     enameled(0,y,10,col);disk(0,-R*.989,3,col);
     at(0,0,T/32,1,1,()=>{enameled(0,-R*.9,7,col);line(0,-R*.88,0,-R*.78,col,1.4)});
     for(let j=-2;j<=2;j++)at(0,0,.071*j,1,1,()=>line(0,-R*.77,0,-R*(j ? .758:.716),col,j?1.5:2.5))
   });
   }
   }));
   return seals.get(tag)
  }
  function seal(x,y,r,ys,a,col,k,n){
   if(n<.01||r<2)return;
   let art=makeSeal(col,k),d=r*420/380;
   alpha(n,()=>at(x,y,0,1,ys,()=>{c.rotate(a);c.drawImage(art,-d,-d,d*2,d*2)}))
  }
  function deco(x,y,w,col){
   enameled(x,y,7,col);
   for(let f of [-1,1])at(x,y,0,f,1,()=>{
    line(14,0,w,0,gradient(14,0,w,0,[[0,col],[1,col+'00']]),1.3);poly([[18,0],[34,-2],[63,0],[34,2]],col);disk(78,0,2,col)
   })
  }
  const masks=[
  [[0,473],[65,455],[111,460],[151,456],[175,439],[241,437],[242,417],[259,404],[255,397],[262,391],[274,397],[293,384],[297,364],[309,321],[337,295],[343,270],[341,262],[351,252],[346,244],[351,240],[362,239],[368,245],[367,254],[375,260],[378,275],[375,292],[383,305],[404,317],[414,344],[423,363],[421,373],[436,385],[445,399],[463,391],[467,401],[464,406],[475,407],[482,423],[477,442],[519,457],[553,464],[720,485]],
  [[0,472],[64,457],[105,459],[152,448],[191,442],[230,439],[243,420],[259,405],[256,396],[263,391],[274,398],[296,391],[312,350],[328,327],[347,288],[336,281],[330,271],[333,260],[347,244],[359,240],[371,246],[374,256],[383,264],[378,282],[380,310],[400,324],[407,343],[419,387],[445,398],[462,391],[466,402],[461,405],[471,407],[480,417],[480,453],[519,461],[560,471],[720,487]]];
  function clipHero(sex){let p=masks[sex];c.beginPath();c.moveTo(0,1280);for(let [x,y] of p)c.lineTo(x,y+230);c.lineTo(720,1280);c.closePath();c.clip()}
  function world(img,mode){
   if(img)c.drawImage(img,0,0,W,H);
   else{
    // A slow/offline painting must never stall a saved roll. The same outline
    // used for occlusion doubles as a dark silhouette until the picture loads.
    fill(gradient(0,0,0,860,[[0,'#0a1732'],[.58,'#638998'],[1,'#0e283a']]));
    for(let j=0;j<3;j++){
     c.beginPath();c.moveTo(0,H);
     for(let x=0;x<=W;x+=6)c.lineTo(x,426+j*124-73*cos(x*T/W)+36*sin(j*7+x*.022)+rand(x+j)*16);
     c.lineTo(W,H);blob(['#43627d','#314655','#182f3a'][j])
    }
    keep(()=>{clipHero(sex);fill('#091828')});
   }
   if(mode===0){fill('#08163266');fill(gradient(0,60,0,845,[[0,'#110f36bb'],[.6,'#30165840'],[1,'#09133239']]))}
   if(mode===1){fill('#27245129');fill(gradient(0,120,0,815,[[0,'#18142b99'],[.52,'#ffb34918'],[1,'#001a2038']]))}
   if(mode===2){fill('#05183188');fill(gradient(0,0,0,880,[[0,'#0c182a73'],[.5,'#16355452'],[1,'#01142240']]))}
  }
  const bases=new Map();
  let photo;
  function base(mode){
   if(!bases.has(mode))bases.set(mode,spr(W,H,()=>world(photo,mode)));
   return bases.get(mode)
  }
  function flare(x,y,r,col){
   glow(x,y,r,col,.7);glow(x,y,r*1.7,col,.4,r*.064);glow(x,y,r*.39,white,.86,r*.065);star(x,y,r*.26,col,1.6)
  }


  function bolt(x0,y0,x1,y1,seed,col,size=1){
   let p=[[x0,y0]];
   function split(x,y,X,Y,w,d,j){
    if(!d){p.push([X,Y]);return}
    let a=(x+X)/2+w*(rand(j)-.5),b=(y+Y)/2+w*.3*(rand(-j)-.5);
    split(x,y,a,b,w*.58,d-1,j*2+1);split(a,b,X,Y,w*.58,d-1,j*2+2);
   }
   split(x0,y0,x1,y1,150*size,6,seed);
   for(const [w,a] of [[34,.052],[16,.135],[6,.36],[2.8,.95]])alpha(a,()=>poly(p,w<4?'#fffaff':col,w*size));
   for(let j=1;j<=5;j++){
    let index=floor(8+rand(seed+j)*35),[x,y]=p[index];let arm=[[x,y]],h=rand(seed+31*j)>.5?1:-1;
    for(let i=1;i<=12;i++){arm.push([x+(h*i*9+(rand(j*i+seed)-.5)*40)*size,y+(8*i+rand(j*i)*13)*size])}
    alpha(.65,()=>poly(arm,col,1.5*size))
   }
   glow(x1,y1,128*size,col,.48)
  }
  function flow(x,y,r,ry,a,len,tilt,col,w,intensity,direction=1){
   if(intensity<.01)return;
   alpha(intensity,()=>at(x,y,tilt,1,1,()=>{
   let point=q=>[cos(q)*r,sin(q)*ry];
   let prev=point(a-len*direction);
   const n=eco?12:26;for(let i=1;i<=n;i++){
     let q=i/n,cur=point(a-(1-q)*len*direction);alpha(q*q,()=>{
      line(...prev,...cur,col,w*(.3+q));if(q>.44)line(...prev,...cur,white,w*.34*q)});
     prev=cur
   }
   glow(prev[0],prev[1],w*7,col,.78);star(prev[0],prev[1],w*2.5,col)
   }))
  }
  function blossom(x,y,r,flat,col,k=12,ratio=1){
   for(let i=0;i<k;i++)at(x,y,0,1,flat,()=>{
    c.rotate(T*(i/k));
    c.beginPath();c.moveTo(0,-r*.12);c.bezierCurveTo(-r*.225*ratio,-.57*r,-r*.176*ratio,-.62*r,0,-r);
    c.bezierCurveTo(r*.176*ratio,-.62*r,r*.225*ratio,-.57*r,0,-r*.12);
    blob(gradient(0,0,0,-r,[[0,col+'00'],[.55,col+'28'],[.9,col+'65'],[1,white+'da']]));stroke(col,1.4);
    line(0,-r*.3,0,-r*.9,col+'72',1)
   })
  }
  function pill(x,y,r){
   glow(x,y,r*3.8,gold,.82);
   let q=c.createRadialGradient(x-r*.3,y-r*.45,r*.055,x,y,r);[[0,'#ffffec'],[.12,'#fff9b3'],[.37,'#ffc85a'],[.66,'#e67a1e'],[.91,'#903722'],[1,'#f2a73a']].forEach(([p,k])=>q.addColorStop(p,k));disk(x,y,r,q);
   arc(x,y,r,white,1.45);plus(()=>{star(x-r*.42,y-r*.48,r*.4,'#fff1bd');arc(x,y,r*.77,champagne,1.5,.3,1.65)})
  }
  function soul(x,y,r,col,t,f){
   glow(x,y,r*1.3,col,.37);
   at(x,y,0,r/160,r/160,()=>{
    c.beginPath();c.moveTo(-111,94);c.quadraticCurveTo(-92,56,-68,49);c.quadraticCurveTo(-59,-3,-42,-26);c.lineTo(-18,-40);c.quadraticCurveTo(-32,-76,-16,-87);c.quadraticCurveTo(-12,-110,11,-87);c.quadraticCurveTo(29,-75,18,-41);c.lineTo(43,-30);c.quadraticCurveTo(62,21,76,48);c.quadraticCurveTo(105,57,107,94);c.quadraticCurveTo(0,120,-111,94);blob(gradient(0,-100,0,113,[[0,white],[.52,col+'a0'],[1,col+'00']]));stroke(white,1);
    for(let j=0;j<5;j++){c.beginPath();c.moveTo(0,-77+j*3);c.bezierCurveTo(-40,-23,-89,-80+sin(t*4)*14,-147,j*6-12);stroke(col,2)}
    arc(0,-68,42,col,1);star(0,0,20,champagne);
   })
  }
  function motif(k,t,v,x,y,col,win){
   let a=t*1.7;
   alpha(v,()=>plus(()=>{
   switch(k){
   case 0:
   for(let j=0;j<3;j++)at(x,y+69-j*35,j*.03,1,1,()=>{
     blossom(0,0,167-j*34+4*cos(t*4+j),.47,col,10,1.2);seal(0,23,152-j*31,.27,t*(j%2?-1:1),col,1,.9)
   });glow(x,y,150,col,.65);break;
   case 1:for(let j=0;j<3;j++)at(x,y,j*T/3+a*.31,1,1,()=>{
     blossom(0,-102,49,.82,col,7,1.7);glow(0,-102,58,gold,.63);flow(0,0,118,118,-1.18,1.5,0,col,3,.96)
   });glow(x,y,155,gold,.54);break;
   case 2:
   for(let i=0;i<20;i++){let b=i*T/20+t*.4,r=66+20*sin(2*t+i)+43*win;at(x+r*cos(b),y+r*sin(b),b,1,1,()=>poly([[-8,0],[7,-6],[3,12]],champagne))}
   soul(x,y,76,col,t,0);break;
   case 3:soul(x,y-3,161+40*win,col,t,1);seal(x,y,133,1,-t*.24,col,2,.84);break;
   case 4:at(x,y,.36,1,1,()=>{
    for(let i=0;i<8;i++)flow(0,0,157-i*8,37+i,1.1*a+i,2,.48*i,col,2.5,.9);
    for(let j=0;j<22;j++)star(120*sin(j*3.63),94*cos(j*2.2),3+3*rand(j),col)
   });break;
   case 5:for(let j of [-1,1]){let d=86*(1-win);soul(x+d*j,y,130,j<0?col:ice,t,0);flow(x,y,133,133,t*3+(j>0?PI:0),2,0,j>0?col:ice,4,1)}break;
   case 6:blossom(x,y,157,1,champagne,18,.96);for(let i=0;i<10;i++)at(x,y,a*.29+T*i/10,1,1,()=>{
     poly([[0,-152],[6,-84],[0,-69],[-6,-84]],white);line(-11,-80,11,-80,gold,4);line(0,-69,0,-56,col,5)
   });break;
   case 7:{
    for(let i=0;i<3;i++){
      const q=1.64+i*.65,j=pulse(t,q,.139)+pulse(t,q+.21,.06);
      alpha(j,()=>bolt(360+(i-1)*242,0,x+63*(i-1),y+7,33+i*73+floor(t*10),col,.7+i*.1))
    }
    for(let j of [-1,1])flow(x,y,121,87,j*1.75+t*4,2,j*.46,col,2.5,.86);
    break}
   }
   }));
   if(k===1||k===2)alpha(v*(k===2?1-win:1),()=>pill(x,y,k===2?25:46))
  }
  function rays(x,y,time,col,strength){
   alpha(strength,()=>plus(()=>at(x,y,.08*sin(time),1,1,()=>{
    for(let i=0;i<(eco?13:40);i++)at(0,0,T*rand(i+60)+time*.035*(1+i%2),1,1,()=>{
      let w=rand(i+38)*42+3,l=220+rand(i+91)*541;
      poly([[0,0],[w,-l],[-w,-l]],gradient(0,0,0,-l,[[0,col+'38'],[.56,col+'15'],[1,col+'00']]))
    })
   })))
  }
  function gates(x,y,a,t){
   alpha(a,()=>at(x,y,0,.78+.22*a,.78+.22*a,()=>{
    const col='#ffdb8b';
    glow(0,0,265,'#ffb135',.64);glow(0,38,132,white,.71,240);
    for(let j=0;j<16;j++){
     let i=j/15,yy=72+i*i*128,ww=40+i*i*105;
     line(-ww,yy,ww,yy,'#ffeaaf',1+i*2.2)
    }
    for(let j of [-1,1])at(0,0,0,j,1,()=>{
      for(let i=0;i<2;i++){
       let s=i?1:.76,h=i?-50:-86;at(0,h,0,s,s,()=>{
        c.beginPath();c.moveTo(0,-42);c.bezierCurveTo(41,-13,99,-8,153,-27);c.quadraticCurveTo(125,-2,106,-1);c.lineTo(97,11);c.lineTo(0,11);c.closePath();
        blob('#804623');stroke('#ffe7a1',2.4);
        for(let f=0;f<=18;f++){let z=f/18;line(z*102,-40+z*45-13*z*z,z*127,1-z*9,champagne,1.35)}
        line(0,4,98,4,'#ffc970',3);line(0,13,90,13,white,2)
       })
      }
      for(let fx of [65,95]){fill('#b57632',fx-6,-37,12,113);line(fx-6,-39,fx-6,75,white,3);line(fx+6,-39,fx+6,75,col,1.5);fill(col,fx-9,67,18,9)}
      line(115,-7,115,20,col,1);enameled(115,22,7,col);line(115,28,115,50,col,1.6);glow(115,22,22,gold,.55)
    });
    fill('#8a4c27',-19,-67,38,36);text('道',0,-50,25,white);
    plus(()=>{glow(0,40,80,white,.54,151);flare(0,73,53,champagne);for(let i of [-1,1])star(151*i,-77,9+5*sin(t*4),gold)})
   }))
  }
  // Each fragment keeps the curvature, symbols and tangent of its piece of the original seal.
  function shatter(y,t,col){
   let img=makeSeal(col,2);
   const n=eco?16:32;
   for(let i=0;i<n;i++){
    let a=T*i/n-.03,b=a+T/n+.025,k=rand(i*31),d=(242+rand(8+i)*125)*t,dy=t*t*450-153*t;
    let X=360+cos(a+.11)*(208+d),Y=y+sin(a+.11)*(208+d)+dy;
    alpha((1-ease(.25+k*.35,1.24,t))*.91,()=>at(X,Y,t*(k-.5)*5,1,1,()=>{
      c.translate(-208*cos(a+.11),-208*sin(a+.11));c.beginPath();c.moveTo(cos(a)*113,sin(a)*113);c.lineTo(cos(a+.042)*221,sin(a+.042)*221);c.lineTo(cos(b+.03)*233,sin(b+.03)*233);c.lineTo(cos(b-.05)*129,sin(b-.05)*129);c.closePath();c.clip();c.drawImage(img,-242,-242,484,484)
    }))
   }
  }

  function layer(g,t,wide){
   if(!photo){
    photo=root.YunScenery?.sheet?.(sex?'mobile-f':'mobile');
    if(photo)bases.clear();
   }
   c=g;c.save();c.lineCap='round';c.lineJoin='round';
   if(wide){c.save();c.beginPath();c.rect(0,0,W,840);c.clip()}
   const d=t-impact,after=d>=0,success=after&&win,bad=after&&!win;
   const col=palette[k],tone=success?(k>=6||k===1?champagne:col):bad?ice:col;
   const light=ease(.03,.91,d),stage=ease(.24,1.98,t),gather=ease(1.06,3.34,t),pause=ease(3.15,3.54,t)*(1-ease(0,.24,d));
   const energy=stage*(1-.41*pause),day=success?light:0,night=bad?light:0,flash=pulse(d,.095,.13);
   const scale=1.02+.125*ease(0,3.62,t)-.117*ease(.05,1.58,d)+.027*flash;
   let floorY=709,y=493-11*gather;
   const cy=370,orb=withPill?ease(.02,.23,t)*(1-ease(.81,1.16,t)):0;
   function ground(){
    c.drawImage(base(0),0,0,W,H);
    alpha(light,()=>c.drawImage(base(success?1:2),0,0,W,H))
   }
   const shake=shakeOn?flash:0;
   at(360+shake*4*sin(d*90),561+shake*5*cos(d*76),0,scale,scale,()=>{
    c.translate(-360,-561);ground();
    // The storm draws the daylight out of the landscape; release restores the color temperature.
    alpha(1-.76*day,()=>fill(gradient(0,0,0,750,[[0,'#040b20ea'],[.71,'#080d26a8'],[1,'#10234015']])));
    alpha(day,()=>fill(gradient(0,0,0,785,[[0,'#5e34362e'],[.68,'#ffaa3d46'],[1,'#f4950b11']])));
    alpha(pause*.72+night*.28,()=>fill('#01081a'));
    plus(()=>{
     glow(360,y,460,tone,.12+.37*energy-.31*day-.3*night);
     glow(360,320,280,success?tone:col,.15+.17*stage-.23*day);
     for(let j=0;j<(eco?6:18);j++){
      let a=(rand(j*31)*950+54*t*(j%2?1:-1)+1900)%950-120;
      glow(a,170+rand(j+3)*455+20*sin(t*.9+j),114+90*rand(j),tone,.063,18+32*rand(j*4))
     }
    });
    const visible=bad?0:energy;
    let aRadius=214*(.32+.68*ease(.32,1.57,t))*(1-.2*pause)+day*42+24*flash;
    rays(360,y,t,tone,energy*(.46+.42*gather-.51*day)*(bad?0:1));
    if(!bad)plus(()=>{
     let r=aRadius; c.globalAlpha*=1-.42*day;
     seal(360,y,r,1,t*.22+gather*.95,tone,2,visible*.78);
     seal(360,y,r*.626,1,-t*.66,tone,1,visible*.9);
     seal(360,y,r*1.15,1,-t*.25,tone,1,visible*.45);
     for(let i=0;i<8;i++){let a=i*PI/4+t*.22+gather*.95;
       let X=360+cos(a)*r,Y=y+sin(a)*r;alpha(visible,()=>{glow(X,Y,35,tone,.57);star(X,Y,7+sin(4*t+i)*2.6,white)})}
     for(let j=0;j<3;j++)flow(360,y,r*1.077,r*1.077,t*2.48+j*T/3,1.75,0,tone,3.4,visible*.9)
    });
    if(bad&&d<1.25){
     plus(()=>shatter(y,d,col));
     alpha(1-ease(0,.82,d),()=>plus(()=>{
      for(let j=0;j<23;j++){
       let a=j*T/23;line(360+cos(a)*100,y+sin(a)*100,360+cos(a)*410,y+sin(a)*410,'#b9e0ff68',1)
      }
     }))
    }
    if(!after)motif(k,t,ease(.82,1.92,t)*(1-pause*.61),360,cy-16*gather,col,0);
    if(k===7)plus(()=>{
     let j=100+floor(t*17);alpha((1-ease(.14,.47,d))*ease(3.41,3.62,t),()=>{bolt(315,0,360,456,j,'#b8a4ff',1.5);bolt(579,25,370,455,j+26,'#cab7ff',.72)});
     if(!after)for(let z=0;z<2;z++){
      let q=floor(9*t+z*5);alpha((.38+.6*rand(q))*ease(2.26,3.16,t),()=>bolt(z?667:28,110+50*sin(t),360,366,q+111*z,col,.68))
     }
    });
    if(success){
      const bloom=ease(0,.81,d);
      plus(()=>{
       glow(360,477,230,tone,.82-.73*day,539);
       for(let j=0;j<(eco?12:32);j++){
        let x=360+(rand(j+40)-.5)*(130+310*bloom);
        let l=(rand(j+17)*900+t*250)%900;
        let top=780-l;
        alpha((.40-.26*day)*(.5+.48*sin(14*j+t*2)),()=>fill(gradient(0,top,0,top+370,[[0,'#ffdf7e00'],[.74,'#ffda78aa'],[1,'#fffddb00']]),x,top,1+rand(j*7)*6,370))
       }
       alpha(bloom*.40,()=>{blossom(360,555,301,.9,tone,18,.7);glow(360,519,190,tone,.32)})
      });
      if(k===7)gates(360,302+31*(1-bloom),bloom,t);
      else {glow(360,330,233,'#16183c',bloom*.82);motif(k,t,bloom,360,324,col,bloom)}
    }
    if(bad&&d<1.66){
     for(let j=0;j<(eco?29:90);j++){
       let a=T*rand(j+142),r=88+220*rand(j*34),x=360+(r+d*103)*cos(a),yy=y+(r+d*90)*sin(a)+229*d*d;
       alpha((1-ease(.43,1.65,d))*.8,()=>at(x,yy,d*(2+rand(j)*8),1,1,()=>{
         poly([[-6,-7],[4,-12],[2,9]],j%2?'#9bcafa':'#f8dfc5');glow(0,0,16,ice,.4)
       }))
     }
    }
    // Occlude the rear rings with the actual seated player and the cliff edge.
    keep(()=>{clipHero(sex);ground();alpha(pause*.48,()=>fill('#03081a'))});
    plus(()=>{
     glow(361,480,93,tone,energy*.21,105);
     glow(360,686,373,tone,energy*.33,68);
     let rr=300*(.18+.82*stage)*(1+day*.17),s=bad?energy*(1-ease(0,.79,d)):energy;
     c.save();c.beginPath();c.rect(-100,470,920,440);c.moveTo(174,681);c.lineTo(244,633);c.lineTo(337,535);c.lineTo(403,545);c.lineTo(485,684);c.lineTo(467,699);c.lineTo(375,713);c.lineTo(188,705);c.closePath();c.clip("evenodd");
     seal(360,floorY,rr,.264,-t*.34,tone,2,s*.93);
     seal(360,floorY,rr*1.157,.264,t*.43,tone,1,s*.72);
     for(let j=0;j<3;j++)flow(360,floorY,rr*1.032,rr*.282,t*2.17+j*T/3,1.73,0,tone,4,s);
     c.restore();if(!bad)for(let j=0;j<3;j++)flow(360,632+34*sin(t+j),243+18*j,49+j*10,t*3.3+j*T/3,1.89,.23*cos(j*3),tone,3.4,energy*.84);
     if(success)alpha(day,()=>{flow(360,668,332,74,t*1.43,2.86,-.19,champagne,5,1);glow(360,725,255,gold,.45,27)});
     // Small trails spiral through depth. The fragments follow outward ballistic arcs after impact.
     for(let j=0;j<(eco?50:157);j++){
      let h=rand(j*7+81),a=j*2.39996+timePhase(t,j),v=(j*.618+t*(.19+.25*h))%1;
      let r=30+350*(1-v),x=360+cos(a)*r,Y=555+sin(a)*r*.85+44*h;
      let beta=.2+.72*sin(v*PI),u=1+2.9*h;
      if(after){
       let m=rand(j+82),offset=rand(j+91);
       r=14+(113+m*538)*(1-exp(-d*2.1));a=j*2.39996+d*.14;
       x=360+r*cos(a);Y=522+r*sin(a)*.82+(bad?143*d*d:-d*(35+h*62));beta=(1-ease(.6,2.8,d))*.94;
       if(j%2===0){x=rand(11*j)*720+15*cos(t*1.9+j);Y=840-((offset*920+d*(65+73*h))%920);beta=(bad ? .26:.86)*ease(.04,1,d)}
      }
      if(Y<38||Y>920||x<0||x>720)continue;
      if(x>303&&x<417&&Y>463&&Y<666)beta*=.14;
      alpha(beta*(.28+.72*stage),()=>{
       if(j%9===1)star(x,Y,u*2.35,tone,1.37);
       else{glow(x,Y,u*4.7,tone,.58);disk(x,Y,u*.58,white)}
       if(!after&&j%4==1)line(x,Y,x+cos(a-.32)*r*.085,Y+sin(a-.32)*r*.061,tone+'b2',u*.56);
       if(after&&j%2&&d<.6)line(x,Y,x-cos(a)*r*.18,Y-sin(a)*r*.18,tone+'bb',u*.57)
      })
     }
    });
    // The elixir visibly burns up before the paths diverge.
    if(orb>0)alpha(orb,()=>{
      let h=ease(.34,1.08,t),r=25*(1-h*.82),xx=360+45*sin(h*T),yy=339+244*h;
      plus(()=>{for(let j=1;j<=26;j++){
        let v=max(0,h-j*.013);glow(360+45*sin(v*T),339+v*244,28*(1-j/29),gold,.32*(1-j/29))
      }});
      pill(xx,yy,r)
    });
    plus(()=>{
     if(withPill)alpha(pulse(t,1.092,.194),()=>{flare(360,581,110,gold);arc(360,580,16+114*ease(.86,1.45,t),champagne,1.8)});
     alpha(gather*(1-ease(0,.31,d)),()=>{flare(360,449,38+99*pause,col);glow(360,406,14,col,.6,170)});
     if(after){
      const swell=1-pow(1-cap(d/.88),3);
      alpha(1-ease(.27,.84,d),()=>{
       arc(360,517,24+640*swell,white,4*(1-swell)+1);arc(360,517,10+548*swell,tone,2);flare(360,535,277*(1-swell)+29,tone);
      })
     }
     if(success){alpha(day,()=>{flare(360,463,49,champagne);glow(360,385,21,'#ffde89',.65,130)})}
     if(bad){
      let v=ease(.37,1.54,d);
      for(let j=0;j<45;j++){
       let m=cap(v-j*.011),a=m*PI*2.05;
       let xx=360+201*cos(a)*(1-m),yy=445+m*145+145*sin(a)*(1-m);
       glow(xx,yy,14*(1-j/52)+5,gold,cap((1-j/47)*1.15)*ease(.37,.67,d)*(.92-.85*ease(1.6,2.1,d)))
      }
      alpha(ease(.39,.72,d),()=>flare(360+201*cos(v*PI*2.05)*(1-v),445+v*145+145*sin(v*PI*2.05)*(1-v),30+49*pulse(d,1.57,.21),gold));
      alpha(ease(1.45,1.7,d)*(1-ease(1.84,2.28,d)),()=>arc(360,590,68*ease(1.43,2.27,d),champagne,1.5))
     }
    })
   });
   alpha(flash*(success ? .53:.32),()=>fill(success?'#fff6be':'#cbbdfa'));
   fill(gradient(0,0,0,H,[[0,'#040c1df7'],[.088,'#050b2266'],[.16,'#050b2200'],[.56,'#05122500'],[.714,success?'#14161ed8':'#081323d8'],[.86,'#05121ff7'],[1,'#030e19']]));
   let mid=success?champagne:bad?'#c4dcf5':'#e1d9ff';
   let high=success?'#fff0bb':bad?'#deedff':'#fff2d0';
   const pct=result.chance;
   alpha(1-flash*.93,()=>{
    text('云岫问仙',360,65,26,'#f0d49e',10);
    for(let j of [-1,1])at(360,65,0,j,1,()=>{line(94,0,226,0,gradient(94,0,226,0,[[0,'#e2bf7f'],[1,'#e2bf7f00']]),1.5);enameled(94,0,5,champagne)});
    text(success?'第'+'二三四五六七八九'[k]+'境   ·   '+toRank:fromRank+'   ·   冲击'+realm,360,116,26,'#efefe8',0,true,500);
   });
   // In landscape move the lower caption into the right half of the frame.
   if(wide){
    c.restore();c.translate(W,-620);
    fill(gradient(0,620,0,1460,[[0,'#101e31'],[1,'#06101f']]),0,620,W,840);
    fill(gradient(-150,0,0,0,[[0,'#0c182900'],[1,'#0c1829']]),-150,620,150,840);
    glow(360,966,340,mid,.08);
   }
   if(!after){
    const phase=t<1.27?0:t<2.53?1:2;
    const label=phase===0?(withPill?'引丹入脉':'凝神入定'):phase===1?'灵气归元':phenomenon;
    const q=t-[0,1.27,2.53][phase],rem=[1.27,2.53,3.6][phase]-t;
    alpha(ease(-.035,.18,q)*(1-ease(.005,.16,.16-rem)),()=>{
     heroText(label,950+20*(1-ease(0,.36,q)),high,mid,73,9);
     deco(360,1025,220,champagne)
    });
    text((withPill?result.pill+'  × 1':'未使用破境丹')+'     ·     本次成功率 '+pct+'%',360,1094,29,'#f6e8ce',0,false,500);
    text('第'+'一二三四五'[attempt-1]+'次冲关',360,1159,23,'#b1c9da',0,false,400);
    for(let j=0;j<3;j++)enameled(329+31*j,1224,j===phase?9:5,j<=phase?champagne:'#82989f');
   }else{
    let show=ease(.14,.55,d);
    alpha(show,()=>{
     text(success?phenomenon:'灵气逸散',360,852,26,mid,7);
     heroText(success?'破境成功':'破境失败',934+24*(1-ease(.14,.62,d)),high,mid,75,8);
     deco(360,1004,250,success?champagne:'#8facce')
    });
    alpha(ease(.48,.93,d),()=>{
     if(success){text(fromRank+'   →   '+toRank,360,1070,37,'#fff0c2',0,true,650)}
     else text('修为 −'+result.loss.toLocaleString('en-US')+(withPill?'    ·    '+result.pill+'已消耗':''),360,1060,26,'#d7e3ef',0,false,500)
    });
    alpha(ease(.95,1.48,d),()=>{
     if(success){text(goals[k],360,1143,28,'#dcdfd7',0,true,500);if(withPill)text(result.pill+'已消耗',360,1210,21,'#9dacb6',0,false,400)}
     else{
      text('感悟 +'+result.insight+' 个百分点',360,1134,33,champagne,0,true,650);
      const next=result.nextChance;
      text(next==100?'下次必成  ·  无需服丹':'下次直接突破 '+next+'%     ·     服丹突破 '+result.nextBoosted+'%',360,1202,25,'#e3edf4',0,false,500)
     }
    })
   }
   c.restore()
  }
  function timePhase(t,j){return t*(.49+.61*rand(j+4))+ease(1.2,3.62,t)*2.5}
  function heroText(str,y,hi,low,px,gap){
   keep(()=>{glow(360,y,305,low,.116,94);c.shadowColor='#000b20';c.shadowBlur=14;c.shadowOffsetY=3;
   text(str,360,y,px,gradient(0,y-37,0,y+37,[[0,hi],[.44,'#fffceb'],[1,low]]),gap,true,800)})
  }
  return layer;
}

// The roll has already been committed. The ceremony owns only its dialog,
// animation clock and cue. Returning false leaves the summary to the caller.
function create({stage,read,sound}){
  let active=null;
  const seen=new Set();
  function warm(to){
    const {state,reduced,paused}=read();
    if(to<1||to>8||reduced||paused||document.hidden||root.YunScenery?.canPrefetch?.()===false)return;
    root.YunScenery?.sheet?.(state.sex==='female'?'mobile-f':'mobile');
  }
  function sequence(result,reveal,replay=false){
    if(!result||result.error||active||stage.open||!stage.showModal||document.hidden)return false;
    const {state,reduced,paused,settings:o}=read();
    if(paused)return false;
    const {to,win}=result,key=to+'/'+win;
    function audible(){
      return !state.quiet&&!document.hidden&&o.ding!==0;
    }
    function chime(){
      // A partially supported audio context must never block the summary.
      if(audible())try{sound.hit?.(win?'seal':'miss','ding',.72)}catch{}
    }
    if(reduced||!root.requestAnimationFrame||(!replay&&o.skip&&seen.has(key))){
      chime();return false;
    }
    const eco=o.eco||o.quality===0,duration=win?7600:7000;
    let frame,timer,started,last=-Infinity,wide,canvas,ctx,paint,skip,settled=false;
    const session=active={finish};
    function finish(show=true){
      if(active!==session)return;
      active=null;
      clearTimeout(timer);root.cancelAnimationFrame?.(frame);
      stage.removeEventListener('click',click);
      stage.removeEventListener('cancel',dismiss);
      stage.removeEventListener('close',closed);
      stage.removeEventListener('keydown',keyDown);
      document.removeEventListener('visibilitychange',visibility);
      sound.stopGate?.();
      if(stage.open)stage.close();
      stage.classList.remove('gateRitual');stage.innerHTML='';
      if(show){
        if(!settled)chime();
        reveal();
      }
    }
    function click(e){
      e.stopPropagation();
      if(e.target===skip)finish();
    }
    function dismiss(e){
      e.preventDefault();e.stopPropagation();finish();
    }
    function keyDown(e){
      if(e.repeat&&(e.key==='Enter'||e.key===' '))e.preventDefault();
    }
    function closed(){if(!stage.open)finish()}
    function visibility(){if(document.hidden)finish()}
    function draw(ms){
      const landscape=stage.clientWidth>stage.clientHeight;
      if(landscape!==wide){
        wide=landscape;
        const ratio=eco ? .625 : 1;
        canvas.width=(wide?1440:720)*ratio;canvas.height=(wide?840:1280)*ratio;
        ctx.setTransform(ratio,0,0,ratio,0,0);
      }
      paint(ctx,ms/1000,wide);
      if(ms>=impact*1000&&!settled){
        settled=true;
        // Late or unsupported recordings yield to a short in-game cue.
        if(!sound.gateAudible?.()){sound.stopGate?.();chime()}
        stage.querySelector('.gateNarrator').textContent=win?'破境成功':'破境失败';
      }
    }
    function tick(now){
      if(active!==session)return;
      const elapsed=now-started;
      if(!stage.open||document.hidden||elapsed>=duration||read().reduced)return finish();
      if(now-last>=1000/(eco?15:Math.min(60,o.fps||30))-1){
        last=now;
        try{draw(elapsed)}catch{return finish()}
      }
      frame=root.requestAnimationFrame(tick);
    }
    try{
      stage.classList.add('gateRitual');
      stage.innerHTML='<canvas aria-hidden="true"></canvas><span role="status" class="gateNarrator"></span><button type="button" class="gateSkip">跳过演出</button>';
      skip=stage.querySelector('.gateSkip');
      stage.querySelector('.gateNarrator').textContent='冲击'+root.Yun.realms[to]+'，本次成功率 '+result.chance+'%';
      canvas=stage.querySelector('canvas');ctx=canvas.getContext('2d');
      if(!ctx){finish(false);return false}
      paint=paintGate(result,Number(state.sex==='female'),eco,o.shake!==false&&!eco);
      stage.addEventListener('click',click);
      stage.addEventListener('cancel',dismiss);
      stage.addEventListener('close',closed);
      stage.addEventListener('keydown',keyDown);
      document.addEventListener('visibilitychange',visibility);
      stage.showModal();
      draw(0);
      started=performance.now();
      // Browser throttling or a lost canvas must never trap the player here.
      timer=setTimeout(finish,duration+180);
      frame=root.requestAnimationFrame(tick);
      if(audible())sound.gateAudio?.(result);
      seen.add(key);
      return true;
    }catch{
      finish(false);return false;
    }
  }
  return {warm,sequence,cancel:()=>active?.finish(false),active:()=>!!active};
}
root.YunGateRitual={create,paintGate};
})(window);
