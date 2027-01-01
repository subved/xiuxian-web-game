/* Local instrument samples and one-shot effects. A cache belongs to one
 * AudioContext. No network fetches, gameplay RNG or recorded audio. */
(function(root){
'use strict';
const rate=32000,tau=Math.PI*2;
const tune=m=>440*2**((m-69)/12);
const roots={qin:57,zheng:66,ruan:55,yang:69,bass:40,xiao:70,silk:59};
const plucks={
  // length, fundamental decay, dispersion, upper partials, pick position
  qin:[3.3,1.45,.00007,[1,.48,.29,.12,.11,.056,.035,.02],.24],
  zheng:[3.45,1.21,.00012,[1,.69,.51,.21,.24,.12,.13,.08,.06,.058,.04,.03],.16],
  yang:[2.95,1.63,.00027,[1,.47,.28,.27,.18,.09,.097,.075,.031,.058],.18],
  ruan:[1.68,3.25,.00015,[1,.64,.25,.14,.044,.053,.014],.32],
  bass:[2.78,1.86,.00004,[1,.92,.48,.27,.15,.11,.07],.26]
};
// Single impacts, not sequences of notes. Each partial has its own decay.
// The first three resonances carry the body on a small phone speaker.
const bells={
  gold:[.69,1565,.147,.87],level:[1.12,1318,.232,.91],
  gem:[1.45,1790,.273,.78],seal:[1.62,1086,.318,.94],
  coin:[.37,1740,.074,.65],win:[.82,1330,.163,.76]
};
const quarryChimes=['oreJade','oreSun','oreSky','oreShower','oreCatch'];
const chimes=[...Object.keys(bells),...quarryChimes];
function noiseFor(name){
  let seed=4293;
  for(const c of name)seed=(Math.imul(seed,31)+c.charCodeAt(0))>>>0;
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1);
}
const samples=seconds=>new Float32Array(Math.ceil(seconds*rate));
// A damped resonator computed by recurrence. Only one pair of trig calls per mode.
function mode(out,hz,amp,decay,offset=0,phase=0){
  if(hz>rate*.45)return;
  const w=tau*hz/rate,r=Math.exp(-1/(decay*rate)),a=2*r*Math.cos(w),b=r*r;
  let prev=amp*Math.sin(phase-w)/r,y=amp*Math.sin(phase);
  const start=Math.round(offset*rate),end=Math.min(out.length,start+Math.ceil(decay*rate*8));
  for(let i=start;i<end;i++){out[i]+=y;const next=a*y-b*prev;prev=y;y=next}
}
function shape(out,attack,release,peak){
  const a=Math.max(1,rate*attack),b=Math.max(1,rate*release);
  let max=1e-6;
  for(let i=0;i<out.length;i++){
    const x=Math.min(1,i/a,(out.length-i-1)/b);
    out[i]*=x*(2-x);max=Math.max(max,Math.abs(out[i]));
  }
  for(let i=0;i<out.length;i++)out[i]*=peak/max;
  return out;
}
// Band-limited air / contact sound, with a shaped attack and release.
function air(out,rand,low,high,volume,attack,decay,delay=0){
  const l=1-Math.exp(-tau*low/rate),h=1-Math.exp(-tau*high/rate);
  const fall=Math.exp(-1/(rate*decay)),rise=1/(rate*attack);
  let a=0,b=0,v=volume,p=0;
  for(let i=Math.round(delay*rate);i<out.length&&v>volume*.0005;i++){
    const n=rand();a+=l*(n-a);b+=h*(n-b);
    out[i]+=(b-a)*Math.min(p,1)*v;p+=rise;v*=fall;
  }
}
function pluck(key,rand){
  const [len,sustain,stretch,levels,pick]=plucks[key],out=samples(len),hz=tune(roots[key]);
  const pairs=key==='yang'||key==='zheng';
  for(let i=0;i<levels.length;i++){
    const k=i+1,f=hz*k*Math.sqrt(1+stretch*(k*k-1));
    const a=levels[i]*(.34+.66*Math.abs(Math.sin(Math.PI*pick*k)));
    const d=sustain/(1+i*.61+i*i*.078);
    mode(out,f,a,d,0,i*.29);
    if(pairs)mode(out,f*1.0022,a*.42,d*.93,.0017,i*.29);
  }
  // Bridge and hollow-body resonances die away before the string does.
  mode(out,key==='bass'?98:214,.18,.044,.002);
  mode(out,key==='bass'?206:527,.112,.023);
  air(out,rand,930,5400,key==='yang'?.23:.11,.001,.012);
  // Let a plucked string settle under finger pressure. The late vibrato
  // starts after the attack, so repeated attacks stay sharply articulated.
  if(key==='zheng'||key==='qin'){
    const raw=out.slice(),depth=key==='zheng'?.00079:.00048;
    for(let i=0;i<out.length;i++){
      const t=i/rate,delay=.0014+depth*Math.exp(-31*t)+.00019*Math.sin(29*t)*Math.min(1,t*3);
      const pos=i-rate*delay;
      if(pos<0){out[i]=0;continue}
      const j=Math.floor(pos);
      out[i]=raw[j]+(raw[j+1]-raw[j])*(pos-j);
    }
    air(out,rand,2200,8700,.125,.0008,.014,.002);
  }
  return shape(out,key==='bass'?.011:.0036,.16,.82);
}
function flute(rand){
  const out=samples(3.9),w=tau*tune(roots.xiao)/rate;
  let phase=0;
  for(let i=0;i<out.length;i++){
    const t=i/rate,v=Math.min(1,Math.max(0,t-.14)*2.3),airStart=Math.exp(-24*t);
    phase+=w*(1-.014*airStart+.0029*v*Math.sin(t*31)+.0008*Math.sin(t*7));
    const body=Math.sin(phase)+(.19+.09*Math.sin(t*5))*Math.sin(2*phase+.51)+.105*Math.sin(3*phase)+.027*Math.sin(5*phase);
    out[i]=body*Math.min(1,t*16)*(.88+.052*Math.sin(t*31)*v+.06*Math.sin(t*8));
  }
  air(out,rand,600,4400,.42,.016,.068);
  air(out,rand,1500,6000,.055,.039,5);
  return shape(out,.023,.24,.79);
}
function strings(rand){
  const out=samples(4.4),hz=tune(roots.silk);
  for(const detune of [-8,-3,0,4,9]){
    const f=hz*2**(detune/1200);
    for(const [i,level] of [1,.46,.27,.16,.09,.056,.023].entries())
      mode(out,f*(i+1),level,6.8,0,rand()*Math.PI);
  }
  air(out,rand,190,2900,.105,.15,4);
  return shape(out,.31,.6,.68);
}
function bell(key,rand){
  const [len,hz,d,peak]=bells[key],out=samples(len);
  // A light mallet contact, two slightly split modes and a fast glassy edge.
  mode(out,hz,1,d);mode(out,hz+3.4,.21,d*.93,0,.18);
  mode(out,hz*2.006,.34,d*.52,0,.65);
  mode(out,hz*2.712,.135,d*.32,.0007);
  mode(out,hz*3.982,.114,d*.22,0,.2);
  if(key==='gem'||key==='level')mode(out,hz*3.014,.14,d*.46,.009,.4);
  mode(out,hz*5.35,.047,d*.084);
  mode(out,hz*.501,key==='gold'||key==='coin'?.052:.145,d*.56,.0016);
  mode(out,430,.135,.014);
  air(out,rand,1700,9700,.23,.00045,.0055);
  return shape(out,.0016,.085,peak);
}
function impact(out,start,end,d,amount,offset=0){
  let phase=0,level=amount;
  const fade=Math.exp(-1/(rate*d));
  for(let i=Math.round(offset*rate);i<out.length;i++){
    const t=i/rate-offset;
    phase+=tau*(end+(start-end)*Math.exp(-t/(d*.25)))/rate;
    out[i]+=level*(Math.sin(phase)+.29*Math.sin(2.028*phase));level*=fade;
  }
}
function percussion(key,rand){
  if(key==='drum'){
    const out=samples(.94);
    impact(out,149,72,.177,.83);mode(out,121,.43,.13);mode(out,219,.21,.052);
    air(out,rand,155,810,.84,.002,.045);air(out,rand,1000,3800,.19,.001,.014);
    return shape(out,.003,.12,.91);
  }
  const wood=key==='wood',out=samples(wood?.19:.29);
  if(wood){
    mode(out,735,.67,.025);mode(out,1132,.44,.019);mode(out,1713,.19,.012);
    air(out,rand,340,2850,.65,.002,.014);
  }else air(out,rand,2900,7900,.9,.033,.048);
  return shape(out,.0015,.03,wood?.8:.52);
}
// UI contacts are single, dry impacts. The short noise burst marks contact,
// the irregular, heavily damped modes give it body on a phone speaker.
// Milliseconds, pressure impulse, surface resonances and their decay.
const buttons={
  tap:    [36, 1050, 1670, 3710, .0060],
  page:   [46,  830, 1320, 2930, .0074],
  close:  [40,  640, 1010, 2350, .0061],
  select: [50, 1170, 1870, 4010, .0083]
};
const buttonKeys=Object.keys(buttons);
function contact(key,rand){
  const [ms,body,mid,edge,decay]=buttons[key],out=samples(ms/1000);
  air(out,rand,1400,8000,.89,.00024,.00155);
  impact(out,body,body*.57,.0029,.42);
  mode(out,mid,.39,decay,.00022);
  mode(out,edge,.16,decay*.55,.00035);
  mode(out,mid*.43,.22,decay*.8,.00053);
  return shape(out,.00032,.008,.77);
}
// length, low / high air cutoffs, attack, decay, contact pitch, resting pitch,
// contact level. Sweeps, shocks and surfaces have different transient shapes.
const textures={
  ink:[.31,470,3300,.025,.055,0,0,0],
  strike:[.25,360,3800,.002,.031,287,94,.46],heavy:[.59,145,1620,.006,.07,205,49,.73],
  blade:[.49,1360,7400,.038,.081,0,0,0],leaf:[.53,550,4100,.058,.093,0,0,0],
  ice:[.6,2530,7400,.014,.083,0,0,0],fire:[.78,153,1850,.041,.15,160,51,.27],
  bolt:[.94,94,4500,.005,.17,146,41,.49],ward:[.53,910,4200,.011,.064,0,0,0],
  recover:[.56,810,4230,.11,.141,0,0,0],roar:[1.17,100,610,.18,.23,133,60,.115],
  hurt:[.25,220,1500,.006,.043,150,67,.41],vanish:[.34,360,2100,.031,.065,0,0,0],
  charge:[.62,300,2430,.24,.24,0,0,0],wind:[1.05,220,1380,.14,.241,0,0,0],
  forge:[.58,590,4400,.002,.039,530,190,.22],bubbles:[.58,215,1670,.01,.102,0,0,0],
  crack:[.22,880,5800,.001,.031,349,135,.2],pet:[.36,1600,4400,.012,.052,970,1460,.32],
  rain:[.22,2300,6400,.001,.027,0,0,0],bird:[.55,2600,5700,.01,.028,2070,3190,.42],
  dew:[.37,880,3780,.006,.033,631,1192,.44],miss:[.18,450,2050,.005,.031,345,126,.4],
  loss:[.97,105,850,.023,.208,168,60,.35]
};
function texture(key,rand){
  if(key==='forgeWin'){
    // A single clean hammer strike. Close, inharmonic steel resonances
    // leave a bright shimmer after the short contact noise has died out.
    const out=samples(.96);
    impact(out,540,176,.033,.51);
    air(out,rand,1060,8600,.76,.0006,.009);
    mode(out,627,.24,.067,.001);
    mode(out,1186,.44,.19,.001);
    mode(out,1192,.15,.135,.001);
    mode(out,1989,.27,.148,.001);
    mode(out,3067,.16,.093,.0007);
    mode(out,5089,.09,.034,.0005);
    air(out,rand,2840,7300,.14,.03,.094,.014);
    return shape(out,.001,.093,.84);
  }
  if(key==='forgeFail'){
    // A blunt impact, rapidly damped metal and a cooling hiss.
    const out=samples(.57);
    air(out,rand,650,6200,.78,.001,.014);
    impact(out,316,82,.072,.64);
    mode(out,462,.32,.056,.001);
    mode(out,1077,.22,.038,.001);
    mode(out,2511,.13,.022,.002);
    air(out,rand,930,5270,.44,.032,.094,.041);
    air(out,rand,275,1530,.31,.018,.086,.065);
    return shape(out,.001,.06,.78);
  }
  if(buttonKeys.includes(key))return contact(key,rand);
  if(!textures[key])return contact('tap',rand);
  const [len,lo,hi,rise,d,f0,f1,body]=textures[key];
  const out=samples(len);
  air(out,rand,lo,hi,.94,rise,d);
  if(body)impact(out,f0,f1,d*1.36,body);
  if(key==='blade'||key==='ice'||key==='ward'||key==='forge'){
    const metal=key==='blade'?[1960,3221,4104]:key==='ice'?[2830,4355,6774]:key==='ward'?[790,1287,1912]:[1180,1996,3217];
    metal.forEach((hz,i)=>mode(out,hz,.24/(1+i),.096-i*.023,rise*.63));
  }
  if(key==='bolt'||key==='fire'||key==='leaf'||key==='crack'){
    for(let j=0;j<8;j++)air(out,rand,lo,hi*1.35,.53,.002,.016,(j+1+rand()*.5)*len*.066);
  }
  if(key==='bubbles')for(let i=0;i<5;i++)impact(out,372+rand()*60,700+rand()*160,.028,.21,.082*i);
  if(key==='recover'||key==='dew')mode(out,1210,.062,.126,.021);
  if(key==='roar')mode(out,126,.07,.2,.15);
  if(key==='ink')air(out,rand,780,4900,.35,.012,.029,.058);
  return shape(out,Math.min(.004,rise),.042,key==='strike'?.61:.71);
}
// One-shot foley, rendered on first use. The shell, core and falling shards
// use separate excitations so the smaller hits remain clear on a phone.
function quarry(key,rand){
  if(key==='oreDraw'){
    const a=samples(.48);
    air(a,rand,180,2650,.88,.24,.15);
    air(a,rand,790,5600,.52,.135,.066,.14);
    impact(a,88,350,.105,.16,.11);
    return shape(a,.08,.14,.59);
  }
  if(key==='oreBreak'||key==='oreKnock'){
    const split=key==='oreBreak',a=samples(split?.54:.32);
    impact(a,split?415:670,split?85:165,.067,.83);
    mode(a,311,.3,.041);mode(a,733,.25,.037,.0005);
    air(a,rand,420,7400,.94,.0007,.022);
    if(split){
      impact(a,240,59,.092,.48,.037);
      for(let j=0;j<9;j++){
        const dt=.014+j*j*.0036,hz=820+(1+rand())*1410;
        air(a,rand,960,9100,.62/(1+j*.26),.0006,.012,dt);
        mode(a,hz,.13/(1+j*.2),.026,dt);
      }
    }
    return shape(a,.001,.04,split?.91:.72);
  }
  if(key==='oreShower'||key==='oreCatch'){
    const rain=key==='oreShower',a=samples(rain?.47:.25);
    for(let i=0;i<(rain?9:3);i++){
      const dt=rain?i*.039+Math.abs(rand())*.015:i*.021;
      const f=rain?1350+rand()*510:1240+i*319;
      mode(a,f,.52,.037,dt);mode(a,2.31*f,.17,.019,dt);
      mode(a,.491*f,.19,.043,dt);
      air(a,rand,1600,7200,.4,.0005,.006,dt);
    }
    if(!rain)impact(a,390,180,.04,.44);
    return shape(a,.001,.042,rain?.59:.76);
  }
  // Inharmonic resonances of jade, gilded metal or a large suspended bell.
  const [hz,decay,len]={
    oreGlass:[1270,.103,.49],oreJade:[865,.204,.91],
    oreSun:[649,.29,1.16],oreSky:[402,.46,1.87]
  }[key];
  const a=samples(len);
  for(const [r,g,tail] of [[1,.65,1],[1.006,.19,.91],[1.713,.46,.71],
    [2.419,.33,.57],[3.827,.23,.4],[5.24,.11,.3],[.504,.19,.74]]){
    mode(a,hz*r,g,decay*tail,.002,rand()*.2);
  }
  impact(a,455,121,.059,.45);
  air(a,rand,1800,8500,.51,.001,.009);
  air(a,rand,550,4100,.18,decay*.42,decay*.56,.036);
  return shape(a,.003,.12,.81);
}
function material(key){
  const rand=noiseFor(key);
  if(quarryChimes.includes(key)||['oreGlass','oreKnock','oreBreak','oreDraw'].includes(key))return quarry(key,rand);
  if(plucks[key])return pluck(key,rand);
  if(key==='xiao')return flute(rand);
  if(key==='silk')return strings(rand);
  if(bells[key])return bell(key,rand);
  if(['wood','drum','silkBrush'].includes(key))return percussion(key,rand);
  if(key==='breeze'){
    const out=samples(3.5);
    for(let i=0;i<out.length;i++)out[i]=rand();
    return out;
  }
  return texture(key,rand);
}
// A short independent decay for each ear, including a few early reflections.
// Use the device sample rate for ConvolverNode and pre-normalize its energy.
function hall(sampleRate,side){
  const out=new Float32Array(Math.ceil(sampleRate*1.48)),rand=noiseFor('room'+side);
  let low=0,power=0;
  for(let i=Math.floor(sampleRate*.026);i<out.length;i++){
    low+=.34*(rand()-low);out[i]=low*Math.exp(-4.8*i/sampleRate);power+=out[i]*out[i];
  }
  const scale=.78/Math.sqrt(power);
  for(let i=0;i<out.length;i++)out[i]*=scale;
  for(const [i,ms] of [17,37,59,76].entries())out[Math.floor((ms+side*5)*sampleRate*.001)]+=.36/(i+1);
  return out;
}
// Reuse this script as a short-lived sample builder in browsers. The
// script URL already includes the right version and the Pixi relative path.
const workerURL=typeof document!=='undefined'?document.currentScript?.src:'';
root.YunTimbres={material,rate,roots,tune,hall,chimes,buttonKeys,workerURL};
if(typeof importScripts==='function'&&typeof document==='undefined'){
  root.onmessage=({data:{sampleRate}})=>{
    const bank={};
    for(const key of [...Object.keys(roots),'wood','drum','silkBrush','breeze'])bank[key]=material(key);
    const room=sampleRate?[hall(sampleRate,0),hall(sampleRate,1)]:[];
    root.postMessage({bank,room},[...Object.values(bank),...room].map(a=>a.buffer));
  };
}
})(typeof window!=='undefined'?window:typeof module!=='undefined'?module.exports:self);
