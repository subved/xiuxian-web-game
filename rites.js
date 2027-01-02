/* 云岫问仙 · 九境奇观及养成反馈。演出不派发奖励，也不修改角色。 */
(function(root){
'use strict';
const {circle,seal,halo,bolt,adept,spiritImage,line,leaf,temple}=root.YunScenery;
const {sin,cos,PI}=Math,tau=PI*2,clip=v=>Math.max(0,Math.min(v,1));
const names=['筑基 · 灵气筑台','金丹 · 三花聚顶','元婴 · 碎丹成婴','化神 · 元神出窍','炼虚 · 虚空开隙','合体 · 神形归一','大乘 · 万象朝宗','渡劫 · 九霄劫雷','圆满 · 仙门开启'];
const palette=['#78ffdf','#ffcc56','#ffaea7','#b8d2ff','#c8a2ff','#ffeba8','#ffd98b','#b6a5ff','#ffe4a5'];
const benefits=['赤谷炼心 · 灵宠可升至 8 级','幽冥照胆 · 第四门功法开放境界条件','云阙试锋 · 法宝上限四阶','雷池悟法 · 法宝可祭炼至五阶','大荒镇岳 · 灵宠可升至 23 级','星海听潮 · 第五门功法开放境界条件','青丘破妄 · 灵宠可升至 27 级','天门问道 · 心法上限九重','九境圆满 · 问道有成'];
function paint(g,w,h,p,k,female,slot){
  const size=Math.min(w,h*1.15),r=size*.215,x=w*.5,y=h*.52,t=p*4.3;
  const hue=palette[k],open=clip((p-.18)*2.15),impact=Math.exp(-(((p-.58)*10)**2));
  const dark=g.createLinearGradient(0,0,0,h);
  dark.addColorStop(0,k===7?'#241f42':'#081c26');dark.addColorStop(1,'#143945');g.fillStyle=dark;g.fillRect(0,0,w,h);
  halo(g,x,y,size*.56,hue,.16+.23*open);
  for(let j=0;j<4;j++){
    g.beginPath();g.moveTo(0,h);
    for(let q=0;q<=120;q++){
      const a=q/120;
      g.lineTo(a*w,h*(.53+j*.126-.27*cos(a*tau)*.62+.04*sin(q*.38+t*.074+j)+.016*sin(q*2.76)));
    }
    g.lineTo(w,h);g.fillStyle=['#17485969','#122d3ba1','#102737','#0c2128'][j];g.fill();
  }
  if(k===8||k===6)for(const f of [-1,1])temple(g,x+f*r*1.65,h*.66,size/395,'#152a33');
  for(let i=0;i<75;i++){
    const a=t*1.55+tau*i*.618,v=(i*.155+t*.51)%1,d=r*(.05+2.5*(p<.55?1-v:v));
    const xx=x+cos(a)*d,yy=y+sin(a)*d*.87;
    halo(g,xx,yy,1.8+i%5,hue,.75*sin(PI*v));
    if(i%4===0)line(g,xx,yy,xx+cos(a)*9,yy+sin(a)*9,hue+'99');
  }
  g.save();g.globalAlpha=.66*clip(p*8);
  seal(g,x,y,r*(1.07+.25*open),-t,hue,1,3);
  seal(g,x,y+r*.93,r*1.27,t*3,hue,.24,4);g.restore();
  if(k===0){
    for(let j=0;j<3;j++)seal(g,x,y+r*(.48-.29*j*open),r*(1.03-j*.19),t*(j%2?-3:3),hue,.24,1);
    halo(g,x,y,r*.59,hue,.58);
  }
  if(k===1||k===2&&p<.55){
    const radius=r*(.13+.26*open);
    const gold=g.createRadialGradient(x-radius*.39,y-radius*.43,0,x,y,radius);
    gold.addColorStop(0,'#fffcec');gold.addColorStop(.47,'#ffdd78');gold.addColorStop(.9,'#aa531c');gold.addColorStop(1,'#ffe9a0');
    halo(g,x,y,r*.94,hue,.88);circle(g,x,y,radius,gold,0,true);
    for(let j=0;j<3;j++){
      g.save();g.translate(x,y);g.rotate(t*1.29+tau*j/3);g.scale(1,.36);
      circle(g,0,0,r*(.82+.35*(1-open)),hue,1.5);g.restore();
    }
  }
  if(k===2&&p>=.55){
    for(let i=0;i<12;i++){
      const a=i*tau/12,d=r*(.42+1.49*(p-.55));
      leaf(g,x+d*cos(a),y+d*sin(a),r*.09,a+t,'#ffe296');
    }
    halo(g,x,y,r*.78,hue,.21);adept(g,x,y-28*(p-.55),r,t,female,false,slot);
  }
  if(k===3||k===5){
    const d=k===3?open:1-open;
    adept(g,x+r*.26*d,y-r*.55*d,r*(1.53+.64*d),t,female,true,slot);
    adept(g,x,y+r*.2,r*1.36,t,female,false,slot);
    if(k===5)seal(g,x,y,r*(1.82-.91*open),t*5,hue,.89,3);
  }
  if(k===4){
    for(let j=-1;j<=1;j+=2){
      g.save();g.translate(x,y);g.rotate(.36);
      g.beginPath();g.moveTo(0,-r*1.47);g.bezierCurveTo(j*r*open,-r*.49,j*r*.34*open,r*.82,0,r*1.47);g.fillStyle='#0b0628';g.fill();g.strokeStyle=hue;g.lineWidth=3;g.stroke();g.restore();
    }
    for(let j=0;j<13;j++)halo(g,x+r*.21*sin(j*5+t),y+r*cos(j+t),5,hue);
  }
  if(k===6){
    for(let j=0;j<20;j++){
      const a=t*.41+tau*j/20;
      leaf(g,x+cos(a)*r*open*.8,y+sin(a)*r*open*.8,r*.36,a,j%2?'#ffe3a1cc':'#f0a960b0');
    }
    halo(g,x,y,r*.84,hue,.85);adept(g,x,y,r*1.12,t,female,false,slot);
  }
  if(k===7){
    for(let j=0;j<7;j++)halo(g,w*j/6,h*.09,r*.83,'#a596c3',.29);
    if(p>.13&&p<.88)for(let j=-1;j<=1;j++){
      g.save();g.globalAlpha=.56+.39*sin(t*9+j);
      bolt(g,x+r*j*.65,0,y+r*.68,r*.46,hue,j*16+Math.floor(t*6));g.restore();
    }
    adept(g,x,y+r*.27,r*1.39,t,female,false,slot);
  }
  if(k===8){
    g.save();g.translate(x,y);g.scale(r/70,r/70);
    for(const f of [-1,1]){
      g.save();g.scale(f,1);
      g.fillStyle='#124354';g.fillRect(41,-76,12,156);
      for(const x0 of [40,47,53])line(g,x0,-78,x0,81,hue,1.5);
      g.fillStyle='#223743';g.fillRect(open*40,-68,40*(1-open),146);
      line(g,open*40,-68,open*40,78,hue,2);
      for(let j=0;j<2;j++){
        g.beginPath();g.moveTo(0,-85-13*j);g.quadraticCurveTo(54,-62-13*j,78,-82-13*j);g.lineTo(61,-69-13*j);g.lineTo(0,-70-13*j);g.closePath();
        g.fillStyle='#c69755';g.fill();g.strokeStyle=hue;g.stroke();
      }g.restore();
    }
    g.fillStyle='#fff3be';g.globalAlpha=open*.91;g.fillRect(-39*open,-68,78*open,146);
    for(let j=0;j<6;j++)line(g,-61-7*j,80+5*j,61+7*j,80+5*j,hue,3);
    g.restore();halo(g,x,y,r*1.29,hue,open*.83);
  }
  halo(g,x,y,r*1.67,hue,.64*impact);
  if(p>.54){g.save();g.globalAlpha=clip((1-p)*2);circle(g,x,y,r*(p-.54)*4.5,hue,2);g.restore()}
}
// 400 × 390 stage shared by equipment and the free sound-panel previews.
// Time and particle indices are the only inputs to motion. Never use gameplay RNG.
function paintForge(g,ms,after,win,sword=true,eco=false,shake=true){
  const done=after>=0,p=clip(ms/1560),t=Math.max(0,after)/1000,u=ms/1000;
  const strength=done?0:p*p,flash=done?Math.exp(-t*6):0;
  const hue=!done?'#69ebe0':win?'#ffd579':'#ff8960';
  function polygon(points,fill,stroke,width=1){
    g.beginPath();
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.closePath();g.fillStyle=fill;g.fill();
    if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke()}
  }
  function metal(x,y,w,h,stops){
    const grad=g.createLinearGradient(x,y,w,h);
    stops.forEach((color,i)=>grad.addColorStop(i/(stops.length-1),color));return grad;
  }
  function glow(x,y,r,tint,opacity){
    g.save();g.globalAlpha*=clip(opacity);
    const fill=g.createRadialGradient(x,y,0,x,y,r);
    fill.addColorStop(0,tint);fill.addColorStop(1,tint+'00');g.fillStyle=fill;
    g.fillRect(x-r,y-r,2*r,2*r);g.restore();
  }
  function arc(r,color,w=1,a=0,b=tau){
    g.beginPath();g.strokeStyle=color;g.lineWidth=w;g.arc(0,0,r,a,b);g.stroke();
  }
  function stroke(x,y,X,Y,c,w=1){
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  g.save();g.clearRect(0,0,400,390);
  g.translate(200,188);
  glow(0,0,206,done&&!win?'#8e3720':'#006164',.68);
  glow(0,0,148,hue,.12+.25*strength+.5*flash);
  g.save();
  // Broken mountain ridges and a receding pool of light.
  for(let row=0;row<3;row++){
    const ridge=[-200,202];
    for(let x=-200;x<=200;x+=4){
      const y=145+row*23-Math.abs(x)*.35+12*sin(x*.057+row*5)+4*cos(x*.14+row)+3*sin(x*1.38);
      ridge.push(x,y);
    }
    polygon([...ridge,200,202],metal(0,90,0,202,[['#31505a','#213e49','#112a39'][row]+'9a','#081b2900']));
  }
  g.translate(0,151);g.scale(1,.159);
  glow(0,0,181,hue,.39);
  for(let i=0;i<4;i++)arc(72+26*i,i%2?hue+'75':'#ffdd9980',i===2?3:1);
  g.restore();
  g.save();g.rotate(-.18*u);
  const crack=done&&!win?1-Math.exp(-5*t):0;
  for(let k=0;k<12;k++){
    g.save();g.rotate(tau*k/12);
    g.translate(crack*(12+k%5*7),crack*(k%3-1)*19);g.rotate(crack*.07*(k%5-2));
    g.globalAlpha=1-.91*crack;
    arc(158,'#d7b5839f',1,-.251,.251);arc(154,'#ebc28580',.6,-.25,.25);
    arc(136,hue+'91',1,-.216,.216);
    for(let i=-4;i<=4;i++){
      g.save();g.rotate(i*.05236);
      stroke(146-(i===0?9:Math.abs(i)%3===0?4:0),0,151,0,'#edda9b',i===0?2:1);
      g.restore();
    }
    polygon([153,0,161,-4,171,0,161,4],k%3?'#19464a':'#f5d084','#edc58a');
    g.restore();
  }
  g.restore();
  g.save();g.rotate(.55*u+.9*p*p*p);
  g.globalAlpha=.66*(1-crack);
  for(let k=0;k<8;k++){
    g.rotate(PI/4);arc(122,hue,1.8,-.30,.30);
    stroke(120,0,85,85,hue+'99');
    polygon([107,0,119,-6,131,0,119,6],'#102c37','#efd28e');
    polygon([114,0,119,-2,124,0,119,2],hue);
  }
  arc(102,hue+'80',.6);g.restore();
  if(!done){
    g.save();g.rotate(-PI/2);
    arc(164,'#f8d78c',2,0,p*tau);glow(cos(p*tau)*164,sin(p*tau)*164,12,'#ffe69d',1);
    g.restore();
  }
  g.save();g.globalCompositeOperation='lighter';
  for(let j=0;j<(eco?14:54);j++){
    const a=j*2.4+.19*u,b=(u*(.23+.05*(j%5))+j*.618)%1;
    const x=sin(a)*186,y=169-b*336;
    g.globalAlpha=.62*sin(b*PI);
    stroke(x,y,x+1.1,y-1.6-(j%6),j%3?hue:'#ffdc86',j%5===0?2:1);
  }
  g.globalAlpha=1;
  if(!done){
    for(let k=0;k<4;k++){
      g.rotate(PI/2);const a=u*2.35+p*p*4;
      for(let j=0;j<19;j++){
        const angle=a-j*.05,r=117-87*p+j;
        g.globalAlpha=(1-j/19)*(.34+.61*p);
        arc(r,k%2?hue:'#ffe8aa',1.6,angle-.07,angle+.04);
        if(!j)glow(cos(angle)*r,sin(angle)*r,15,hue,.82);
      }
    }
    g.globalAlpha=1;
    glow(0,0,67,hue,strength);
  }else{
    g.globalAlpha=1;
    if(win){
      for(let j=0;j<16;j++){
        g.save();g.rotate(j*PI/8+.23*t);
        g.globalAlpha=(.8*flash+.09)*(.75+.24*sin(j*51));
        polygon([-3,0,-12,180+j%3*40,15,220,3,0],metal(0,0,0,220,['#ffeda7','#ffc84a00']));g.restore();
      }
      g.fillStyle=metal(-65,0,65,0,['#ffaa1500','#ffcc6760','#ffffee','#ffcc6760','#ffaa1500']);
      g.globalAlpha=clip(1-t*1.55);g.fillRect(-65,-188,130,367);g.globalAlpha=1;
    }else{
      for(let i=0;i<9;i++){
        g.save();g.rotate(i*2.4);
        g.globalAlpha=clip(1-t*.99);
        const v=18*(i%3-1);
        polygon([3,32,14+v,68,9+v,78,24+v,105,19+v,116,37+v,157,16+v,116,20+v,105,5+v,78,11+v,68],hue);
        g.restore();
      }
    }
    g.globalAlpha=clip(1-t*1.5);
    arc(40+149*(1-Math.exp(-6*t)),hue,4*flash+1);
    g.globalAlpha=1;
    for(let j=0;j<(eco?18:76);j++){
      const a=j*2.39996,r=(1-Math.exp(-t*3.8))*(75+(j*103)%168);
      const x=cos(a)*r,y=sin(a)*r+(win?-42*t:123*t*t);
      g.globalAlpha=clip(1.2-t*(.8+j%8*.12));
      stroke(x,y,x-16*cos(a)*flash*3,y-16*sin(a)*flash*3+(win?7:-7),j%3?hue:'#fff6b3',1.2+j%3*.65);
    }
  }
  g.restore();
  // The sword builds tension, recoils at the strike and settles. The tassel
  // trails the hilt independently. Other slots use the equipped item's sprite.
  const kick=done?Math.exp(-t*6)*sin(t*20):0;
  const dx=shake?(strength*(sin(108*u)*5+sin(53*u)*2)+kick*(win?1:9)):0;
  const dy=done?(win?-12+10*Math.exp(-t*7)-10*kick:34*clip(t*2.7)+kick*13):7*cos(p*PI)+strength*2*cos(86*u);
  const tilt=(shake?strength*.043*sin(94*u):0)+(done&&!win?-.39*clip(t*3.1)+.12*kick:0);
  g.save();g.translate(dx,dy);g.rotate(tilt);
  const k=done&&win?1.04+kick*.08:1;g.scale(k,k);
  if(sword){
    const gold=metal(-22,0,22,0,['#996336','#ffdb87','#fff4bb','#bc793b','#ffde8a']);
    const blade=metal(0,-134,0,42,done&&win?['#ffffff','#fff7a6','#f2a236','#865027']:['#ffffff','#b7ffff','#51c7c6','#226085']);
    const dark=done&&win?'#ce751b':'#175564';
    g.lineJoin='round';
    g.save();g.translate(0,113);g.rotate(-.48+.17*sin(4*u)-.25*tilt);
    stroke(0,0,0,13,'#eda441',2);
    for(let i=-3;i<=3;i++)stroke(0,10,i*1.35+sin(i+u)*1.6,31+cos(i*1.8)*4,i%2?'#c63828':'#ff7050',1.4);
    stroke(-3,13,3,13,'#ffcf78',3);g.restore();
    g.shadowColor=hue;g.shadowBlur=eco?0:8+strength*18+flash*12;
    polygon([0,-136,10,-102,12,32,16,47,-16,47,-12,32,-10,-102],blade,'#fff9d6',1.7);
    g.shadowBlur=0;
    polygon([0,-132,8,-100,9,34,0,47],dark);
    polygon([0,-132,-8,-100,-9,32,0,45],'#ffffff84');
    polygon([0,-108,4,-86,3,3,0,32,-3,3,-4,-86],blade,'#fffad1',.8);
    for(let i=0;i<3;i++)polygon([0,-33+11*i,-2,-29+11*i,0,-25+11*i,2,-29+11*i],dark);
    polygon([-6,49,6,49,5,103,-5,103],'#103839','#efbd70',1.7);
    for(let i=0;i<7;i++)stroke(-4,60+i*6,4,65+i*6,'#deae60',1.7);
    for(const side of [-1,1]){
      g.save();g.scale(side,1);
      polygon([0,14,12,39,25,36,42,25,35,43,22,50,34,52,28,57,11,53,0,62],gold,'#ffe49c',1.25);
      polygon([7,39,19,44,35,34,27,45,16,47,9,46],dark);
      polygon([0,22,9,40,4,49,0,53],'#955521');
      polygon([0,101,8,98,12,108,0,118],gold,'#ffe1a1');
      g.restore();
    }
    for(const [y,w] of [[45,10],[108,5]]){
      polygon([0,y-w*1.5,w,y,0,y+w*1.5,-w,y],'#033c47','#ffe0a0',2);
      polygon([0,y-w,w*.57,y,0,y+w,-w*.57,y],hue);
      glow(0,y,w*1.8,hue,.45);
    }
    if(!done||win){
      const y=-134+186*((u*1.6)%1);
      polygon([-24,y,0,y-2,24,y,0,y+2],'#ffffec');
      glow(0,y,14,'#fff7c9',.9);
    }
  }
  g.restore();
  if(done){glow(0,0,176,hue,flash);glow(0,0,85,'#fffbe8',flash*.92)}
  g.restore();
  return {dx,dy,tilt,k};
}
function create({read,sound,icon,pet}){
  const stage=document.getElementById('rite');
  const gate=root.YunGateRitual?.create({stage,read,sound});
  const gating=()=>!!gate?.active();
  let run=0,showing=-1,finished=0;
  const seen=new Set();
  function end(){
    if(gating())return;
    run++;if(stage.open)stage.close();stage.innerHTML='';showing=-1;
  }
  stage.addEventListener('cancel',e=>{if(!gating()){e.preventDefault();end()}});
  stage.addEventListener('click',e=>{if(!gating()&&(e.target.closest('button')||e.target===stage))end()});
  function rite(k,summary='',replay=false,fromReport=false,ally=null){
    if(gating()||!names[k])return false;
    const {state,settings:o,reduced}=read();
    const slot=ally?.slot,key=ally?'ally/'+slot+'/'+k:k;
    const skip=!replay&&(o.skip&&seen.has(key)||reduced);
    // Let the ordinary non-modal card handle reduced motion and repeats.
    // A companion must never interrupt a hero ceremony or mark it as seen.
    if(ally&&(stage.open||document.hidden||skip))return false;
    const female=ally?ally.female:state.sex==='female',withSpirit=[2,3,5,6,7].includes(k);
    if(withSpirit)spiritImage(female,slot);
    seen.add(key);
    end();const token=run;showing=k;
    const title=ally?'仙盟 · 大境突破':replay?'九境观想 · 演示':k===8?'渡劫圆满':'破境成功';
    const reward=ally?`<div class="riteAlly">${ally.portrait}<div><strong>${ally.name}</strong>${ally.extra?`<small>${ally.extra}</small>`:''}<b>${summary}</b></div></div>`:
      `<div class="riteReward"><b>${summary||benefits[k]}</b>${summary?'<small>'+benefits[k]+'</small>':''}</div>`;
    stage.innerHTML=`<div class="riteFrame" style="--tint:${palette[k]}"><canvas aria-hidden="true"></canvas>
      <div class="riteTitle"><small>${title}</small><strong>${names[k]}</strong></div>
      ${reward}
      <button>${skip||reduced?'知道了':'跳过演出'}</button></div>`;
    stage.showModal();sound.duck(skip?1.6:4.3);
    if(fromReport)sound.offline('seal');else sound.hit('seal','ding',.77);
    const canvas=stage.querySelector('canvas'),w=canvas.clientWidth,h=canvas.clientHeight;
    const scale=Math.min(root.devicePixelRatio||1,o.dpr||1);
    canvas.width=w*scale;canvas.height=h*scale;
    const g=canvas.getContext('2d'),start=performance.now();
    if(!g){end();return false}
    g.scale(scale,scale);let last=-1000,peak=false;
    // Static replays draw only once. If the sprite was still decoding,
    // paint that same pose when it arrives, never restart the ceremony.
    function finishPose(){
      if(token!==run||!stage.open)return;
      if(spiritImage(female,slot))paint(g,w,h,.88,k,female,slot);
      else setTimeout(finishPose,100);
    }
    function draw(now){
      if(token!==run)return;
      const p=clip((now-start)/4200);
      if(now-last>=1000/(o.eco?15:o.fps)-1){
        paint(g,w,h,skip||reduced?.88:p,k,female,slot);last=now;
      }
      if(!peak&&p>.53){peak=true;sound.hit(k===7?'bolt':'wind','ui',.45)}
      if(skip||reduced||p>=1){setTimeout(()=>{if(token===run)end()},skip||reduced?1900:510);return}
      requestAnimationFrame(draw);
    }
    draw(start);
    if((skip||reduced)&&withSpirit&&!spiritImage(female,slot))setTimeout(finishPose,100);
    return true;
  }

  // Only one non-blocking flourish at a time. The original log and rewards
  // stay authoritative, including when the player disables all motion.
  function notice(kind,label,picture='',extra='',big=false){
    const {settings:o,reduced}=read();
    if(reduced||document.hidden||stage.open||!label)return;
    const host=document.getElementById('popup');
    if(host.open&&!['offline','hatch'].includes(read().modal)&&!big)return;
    const layer=host.open?host:document.getElementById('app');
    let card=document.getElementById('rewardBloom');
    if(!card){card=document.createElement('div');card.id='rewardBloom';card.setAttribute('aria-hidden','true')}
    layer.append(card);const id=++finished;
    card.className='rewardBloom '+kind+(big?' big':'');
    card.innerHTML=`<span class="relicLight"><i></i><i></i><i></i>${picture}</span><strong></strong><small></small>`;
    card.querySelector('strong').textContent=label;card.querySelector('small').textContent=extra;
    const repeat=o.skip&&seen.has(kind),brief=o.eco||repeat;
    const ms=big&&!brief?2100:1060;seen.add(kind);
    if(brief)card.classList.add('brief');
    if(!brief&&kind==='divineDrop'){
      for(let i=0;i<4;i++){
        const mote=document.createElement('b');mote.className='mythMote';
        mote.style.setProperty('--turn',(45+i*90)+'deg');card.querySelector('.relicLight').append(mote);
      }
    }
    card.style.setProperty('--life',ms+'ms');
    if(!brief&&o.quality)for(let j=0;j<Math.ceil((big?20:10)*o.particles);j++){
      const bit=document.createElement('em');card.append(bit);
      bit.style.setProperty('--i',j);bit.style.setProperty('--a',j*137+'deg');
    }
    setTimeout(()=>{if(id===finished)card.remove()},ms);
  }
  // Only the foreground action owns the pending accent. Keep delayed sounds
  // out of the Web Audio scheduler until the screen and preferences are current.
  let accent=0,gesture=0;
  function cancelCue(){
    gesture++;if(accent)clearTimeout(accent);accent=0;
    sound.stopTraining?.();
  }
  function cultivate({cue,second,delay=.16,volume=.68,title,extra,icon:pic,bloom=false,kind='hammer',rare=false}){
    cancelCue();
    const token=gesture;
    const eligible=()=>{
      const {state,paused}=read();
      return token===gesture&&!paused&&!state.quiet&&!stage.open&&!document.hidden;
    };
    const play=(key,vol)=>{
      if(!key||!eligible())return;
      const name=({wind:'fateWind',dew:'waterDrop'})[key]||key;
      const ch=['gold','level','gem','seal'].includes(name)?'ding':'ui';
      if(read().settings[ch]===0)return;
      sound.hit(name,ch,vol,0,undefined,true);
    };
    play(cue,volume);
    if(second&&eligible()){
      const {reduced,settings:o}=read();
      if(!reduced&&!o.eco)accent=setTimeout(()=>{accent=0;play(second,.56)},delay*1000);
    }
    if(bloom&&title)notice(kind,title,icon(pic??9),extra,rare);
  }
  function workshop(data){
    // Crafting/inscribing, a new maximum roll and a deliberate clear are
    // distinct outcomes even when the item icon and the material are shared.
    const pair={
      wash:['waterDrop','gem',.24],reforge:['forgeWin','gem',.23],
      inscribe:['ink',data.rare?'gem':'bladeRing',.29],smith:['forge','gem',.25],
      attune:['waterDrop','bladeRing',.15],clear:['fateWind'],misfire:['forgeFail']
    }[data.kind];
    if(!pair)return cultivate(data);
    const [cue,accent,delay]=pair;
    const second=data.rare||data.kind==='inscribe'||data.kind==='attune'?accent:null;
    const plain=read().reduced||read().settings.eco;
    cultivate({cue:plain&&data.rare?'gem':cue,second,delay});
  }
  let visibleForge=null;
  function cancelForge(){visibleForge?.close()}
  function forgeSequence(data,reveal){
    const {settings:o,reduced,paused}=read();
    if(reduced||paused||document.hidden||stage.open||!root.requestAnimationFrame)return false;
    cancelForge();
    const box=document.createElement('dialog');
    if(!box.showModal)return false;
    const sword=data.slot===0,eco=o.eco||!o.quality;
    box.className='temperShow';
    box.setAttribute('aria-label','装备强化');
    box.innerHTML=`<div class="temperBody"><div class="temperHeader">
      <small>锻 造 炉</small><b></b><span>+${data.attempt-1}　→　+${data.attempt}</span></div>
      <div class="temperStage" aria-hidden="true"><canvas></canvas>${sword?'':'<div class="temperItem">'+data.picture+'</div>'}</div>
      <div class="temperText" role="status" aria-live="polite">
        <div class="temperHeating">正在强化<div><i></i></div></div></div>
      <button type="button">跳过演出</button></div>`;
    box.querySelector('.temperHeader b').textContent=data.oldName||data.name;
    const canvas=box.querySelector('canvas'),face=box.querySelector('.temperItem');
    const ratio=eco?1:Math.min(root.devicePixelRatio||1,2);
    canvas.width=400*ratio;canvas.height=390*ratio;
    const ctx=canvas.getContext('2d');
    if(!ctx)return false;
    ctx.scale(ratio,ratio);
    const message=box.querySelector('.temperText'),button=box.querySelector('button');
    let frame=0,strike=0,timer=0,started=performance.now(),hit=null,last=-100;
    const session={close(){
      if(visibleForge!==session)return;
      visibleForge=null;
      if(hit===null)cancelCue();
      clearTimeout(strike);clearTimeout(timer);root.cancelAnimationFrame?.(frame);
      document.removeEventListener('visibilitychange',hidden);
      if(box.open)box.close();
      box.remove();
    }};
    function hidden(){if(document.hidden)session.close()}
    function result(){
      if(visibleForge!==session||hit!==null)return;
      if(document.hidden||!box.open){session.close();return}
      hit=performance.now();last=-100;clearTimeout(strike);
      box.classList.add(data.success?'temperWon':'temperLost');
      message.textContent='';
      const area=document.createElement('div');message.append(area);
      button.textContent='收起';
      timer=setTimeout(session.close,data.success&&!data.seal&&!data.pity?1850:2450);
      reveal(area);
    }
    function draw(now){
      if(visibleForge!==session)return;
      if(now-last>=(eco?49:15)){
        const pose=paintForge(ctx,Math.max(0,now-started),hit===null?-1:Math.max(0,now-hit),data.success,sword,eco,o.shake);
        if(face)face.style.transform='translate('+pose.dx*.25+'%,'+pose.dy*.2564+'%) rotate('+pose.tilt+'rad) scale('+pose.k+')';
        last=now;
      }
      if(hit===null||now-hit<1550)frame=root.requestAnimationFrame(draw);
    }
    button.addEventListener('click',evt=>{
      evt.stopPropagation();
      if(hit===null)result();else session.close();
    });
    box.addEventListener('cancel',evt=>{evt.preventDefault();session.close()});
    box.addEventListener('close',session.close);
    box.addEventListener('keydown',evt=>{if(evt.repeat)evt.preventDefault();evt.stopPropagation()});
    document.addEventListener('visibilitychange',hidden);
    visibleForge=session;document.body.append(box);
    box.showModal();
    cultivate({cue:'forge',second:'ironKnock',delay:.78,volume:.45});
    strike=setTimeout(result,1560);
    frame=root.requestAnimationFrame(draw);
    return true;
  }
  // Both outcomes live in the same notice. Replacing it on a retry also
  // retires the old picture, level and any sparks still in flight.
  function forgeResult(picture,success,{pity,ready,full,limit,staged}={}){
    const {settings:o,state,paused,reduced}=read();
    if(paused||document.hidden||stage.open)return;
    // Keep the hammer on the operation channel, including the guaranteed hit.
    const second=full?'bladeRing':pity?'ward':limit?'bladeRing':ready?'ironKnock':null;
    cultivate({cue:success?'forgeWin':'forgeFail',volume:success ? .67 : .57,second,
      delay:full ? .48 : pity ? .23 : ready ? .17 : .32});
    if(!state.quiet&&o.ui&&full&&!o.eco&&!reduced)sound.duck?.(.84);
    const note=document.getElementById('insideNote');
    if(staged||!note||reduced)return;
    const badge=document.createElement('span');
    badge.className='forgeEmbers'+(success?' gilded':'')+(o.shake?' recoil':'');
    badge.setAttribute('aria-hidden','true');
    badge.innerHTML=picture;
    // Paired arcs with varied reach, lift and lifetime. No gameplay RNG.
    if((pity||limit||full)&&!o.eco){
      for(const side of [-1,1]){
        const beam=document.createElement('b');
        beam.className=pity?'mergeSeal':'riseSeal';
        beam.style.setProperty('--sign',side);badge.append(beam);
      }
      if(full){
        const pillar=document.createElement('b');pillar.className='forgeColumn';badge.append(pillar);
      }
    }
    const count=o.eco?0:Math.ceil((full?15:pity||limit?11:9)*o.particles);
    for(let i=0;i<count;i++)for(const side of [-1,1]){
      const spark=document.createElement('i'),j=2*i+(side>0?1:0);
      spark.className='cinder';
      spark.style.setProperty('--dx',side*(42+j*19%69)+'px');
      spark.style.setProperty('--dy',((success?-36:-49)+j*13%66)+'px');
      spark.style.setProperty('--flight',((success?628:436)+j*47%296)+'ms');
      spark.style.animationDelay=(j*17%78)+'ms';
      badge.append(spark);
    }
    note.prepend(badge);
  }
  function pulse(target,kind='gold'){
    if(!target||read().reduced)return;
    const lens=document.createElement('i');lens.setAttribute('aria-hidden','true');
    lens.className='fxPulse '+kind;target.append(lens);setTimeout(()=>lens.remove(),870);
  }
  function power(diff){
    if(diff<1||read().reduced||stage.open)return;
    document.querySelectorAll('.powerUp').forEach(node=>node.remove());
    const value=document.getElementById('power');
    value.animate?.([{color:'#b1ffdf',scale:'1.25'},{color:'#fff0bc',scale:'1'}],{duration:590});
    const host=document.getElementById('popup'),tag=document.createElement('span');
    tag.className='powerUp';tag.textContent='战力 +'+diff.toLocaleString('en-US');
    (host.open?host:document.getElementById('app')).append(tag);setTimeout(()=>tag.remove(),1630);
  }
  function offline(e){
    const {state:s,reduced}=read();
    if(e.gain&&s.lv===80&&!reduced)rite(8,'',false,true);
    else sound.offline(e.gain?s.lv===80?'seal':'level':e.divine?'gem':'gold');
    const panel=document.querySelector('#popup .summary');if(!panel||reduced)return;
    panel.classList.add('coinsFly');pulse(panel);
    for(const node of document.querySelectorAll('#popup .facts b')){
      const final=node.textContent,amount=parseInt(final.replace(/,/g,''),10);
      if(!amount)continue;
      const start=performance.now();
      function tick(now){
        if(!node.isConnected)return;
        const t=clip((now-start)/800);
        node.textContent=t===1?final:Math.floor((1-(1-t)**3)*amount).toLocaleString('en-US');
        if(t<1)requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    }
  }
  function journey(k,i,msg,gear){
    if(k==='stoneStop')return sound.stopStone?.();
    if(k==='stoneCue'){
      // The fourth argument is the remaining delay in seconds for this cue.
      const {state,paused,settings,reduced}=read();
      const channel=(root.YunTimbres?.chimes||['coin','gold','gem','seal']).includes(msg)?'ding':'ui';
      if(!paused&&!reduced&&!state.quiet&&!document.hidden&&!stage.open&&settings?.[channel]!==0)
        sound.hit(msg,channel,i,gear||0,undefined,'stone');
      return;
    }
    if(k==='gearFeedback')return workshop(msg);
    const {state:s}=read(),x=s.paths;
    const gift=id=>root.YunRelicArt(id,x.relicBook?.skins[id]);
    if(/损毁|失控/.test(msg)){sound.hit('miss');notice('failure','炉火失控',icon(2),'材料损毁');return}
    if(/不足|尚未|未达|请先|不能|需要|上限|没有|不可/.test(msg)){sound.hit('miss');return}
    if(k==='petWash'||k==='petAgain'){
      if(x.hatch?.id===i&&/孵化成功|洗练成功/.test(msg))sound.petWash?.();
      return;
    }
    if(k==='hatch'&&/孵化成功|降生/.test(msg)){
      const baby=x.hatch||x.pets[i];
      cultivate({cue:'crack',second:baby?.rare?'gem':'pet',delay:.21});
      if(x.hatch){
        // The comparison dialog supersedes the old floating card.
        Promise.resolve().then(()=>{
          if(read().modal!=='pickPet'||document.hidden||read().reduced||x.hatch!==baby)return;
          document.querySelector('#popup .desc + .desc')?.classList.add('newHatch');
        });
      }else notice('hatching',baby?.rare?'变异灵宠降生':'灵卵初开',pet(i),x.companion===i?'已结契 · 已出战':'已结契',true);
    }else if(k==='adopt'&&/^已保留/.test(msg)){
      cultivate({cue:i?'waterDrop':'close'});
      if(i&&!read().reduced)Promise.resolve().then(()=>{
        if(!document.hidden)document.querySelector('.petLine .picked')?.classList.add('adoptedPet');
      });
    }else if(k==='evolve'&&/化形/.test(msg)){
      const cub=x.pets[i]?.wild?'':`<i class="cub oldCub" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></i>`;
      sound.hit('level');notice('evolving','灵宠化形',cub+pet(i),'协战伤害提升 60%',true);
    }else if(k==='feed'&&/经验/.test(msg)){sound.hit('pet');notice('feeding','灵宠经验 +100',pet(i))}
    else if(k==='claimTreasure'&&/^获得/.test(msg)){
      sound.hit('gem');notice('binding','寻得法宝',gift(i),root.Yun.X.treasures[i][0],true);
    }else if(k==='awaken'&&/^器灵苏醒/.test(msg)){
      sound.hit('seal');notice('awakened','器灵苏醒',gift(i),root.Yun.X.treasures[i][2],true);
    }else if(k==='shape'&&/^器灵化形/.test(msg)){
      const [name,chant]=root.Yun.X.skins[i];
      sound.hit('seal');notice('awakened',name,gift(i),chant,true);
    }else if(k==='temper'&&/^祭炼成功/.test(msg)){
      const max=x.artLv===10;
      cultivate({cue:'ironKnock',second:max?'seal':'level',delay:.18});
      notice('tempering',max?'祭炼圆满':'祭炼成功',gift(x.artifact),root.Yun.X.treasures[x.artifact][0]+' · '+(x.artLv-1)+' → '+x.artLv+' 阶',max);
    }else if(k==='brew'&&/^炼成/.test(msg)){
      cultivate({cue:'bubbles',volume:.34,second:'gold',delay:.12});
      notice('kiln','灵丹出炉',icon(2),msg.split('，')[0]);
    }else if(k==='huntForge'&&/^铸成/.test(msg)){
      // The newly added divine item is announced exactly once by announceGod.
      return;
    }else if(/升至 |精进至 |^晋升为/.test(msg))sound.hit('level','ding',.68);
    else if(/^(获得|换得|宗门贡献 |灵石 |心得 |洗髓砂 |灵草 |玄铁 |灵果 )/.test(msg))sound.hit('gold','ding',.7);
    else if(k==='bind'||k==='deploy')sound.hit('dew');
    else sound.hit('tap','ui',.34);
  }
  return {rite,notice,pulse,power,offline,journey,forgeResult,forgeSequence,cancelForge,forging:()=>!!visibleForge,cultivate,cancelCue,end,
    gateSequence:gate?.sequence,gateWarm:gate?.warm,cancelGate:gate?.cancel,gating,active:()=>showing>=0||gating()};
}
root.YunRites={names,benefits,paint,paintForge,create};
})(window);
