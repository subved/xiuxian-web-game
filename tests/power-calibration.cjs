'use strict';
// Offline tuning only. Pass a V20.86 checkout as the third argument for paired scores.
// node tests/power-calibration.cjs 1000 0 ../v2086 > survey.csv
const {G,rng,loadout,fight}=require('./progression.cjs');
const {endgame}=require('./endgame.cjs');
const assert=require('node:assert/strict');
const path=require('node:path');
function sample(z,t,i){
  const seed=1+i+z*100000+t*1000000,r=rng(seed*157),pick=n=>Math.floor(r()*n);
  if(z===9&&t>=2&&r()<(t===3?.40:.12)){
    const s=endgame(seed);
    s.kills=100000+seed;
    if(r()<.6)s.active.push([1,6,8,12,20][pick(5)]);
    if(r()<.5)s.paths.effects[1]=0;
    if(r()<.5)s.paths.artifact=4;
    s.paths.spirits[s.paths.artifact]=true;
    for(const g of s.equip){
      if(r()<.26)delete g.hunt;
      g.attune=pick(3);g.forge=12-pick(5);
    }
    return s;
  }
  if(!z&&!t&&i%3===0){
    const s=G.fresh(seed*317,r);
    G.chooseRole(s,'female','初晴');s.repeat=false;s.lv=pick(3);
    if(r()<.7){G.join(s,pick(5));G.learn(s,G.schoolArts[s.sect][0].id)}
    if(r()<.5){const j=pick(4);s.equip[j]=G.makeGear(s,0,j,0,r)}
    return s;
  }
  const school=pick(5),mode=['base','previous','all','farmed','cap'][pick(5)];
  const s=loadout(z,school,seed,t,mode),x=s.paths;
  s.lv=Math.min(G.MAX,s.lv+pick(5+5*t));s.kills=100000+seed;
  const cap=G.Road.limit(s.lv);
  const count=G.Plans.capacity(s);
  if(r()<.63){
    const choices=G.spells.filter(sp=>sp.lv<=s.lv);
    s.active=[];
    const target=Math.min(choices.length,count-(r()<.4?1:0));
    while(s.active.length<target){
      const [sp]=choices.splice(pick(choices.length),1);
      x.rank[sp.school]=Math.max(x.rank[sp.school],sp.rank);
      s.active.push(sp.id);s.known[sp.id]=1+pick(5);
    }
  }
  if(t>0&&r()<.34)x.rank[school]=5;
  const mythChance=t*0.12+(z===9?.25:0);
  for(let j=0;j<4;j++){
    if(mode==='base'&&r()<.32){s.equip[j]=null;continue}
    if(r()<mythChance){
      const pool=G.X.bossGear.map((g,k)=>g.slot===j&&g.zone<=z?k:-1).filter(k=>k>=0);
      s.equip[j]=pool.length&&r()<.6?G.huntRelic(s,pool[pick(pool.length)],r):G.makeRelic(s,z,j,r);
    }
    const g=s.equip[j];
    g.forge=Math.min(cap.forge,mode==='base'?g.forge:Math.max(0,cap.forge-pick(4)));
    if(j<z&&r()<.64)g.attune=pick(3);
    if(t&&r()<.6)g.mark=pick(t+1);
  }
  const pet=x.pets[x.companion];if(pet)pet.lv=Math.min(pet.lv,cap.pet);
  x.artLv=Math.min(x.artLv,cap.art);
  if(x.style>=0)x.mastery[x.style]=Math.min(cap.style,x.mastery[x.style]);
  if(r()<.5)s.buffs[1]=s.clock+600000;
  if(r()<.5)x.effects[r()<.5?1:4]=s.clock+600000;
  return s;
}
function survey(n,offset=0,old){
  const lines=['zone,tier,seed,win,output,survival,def,hp,power,old'];
  for(let z=0;z<10;z++)for(let t=0;t<4;t++)for(let i=1+offset;i<=n+offset;i++){
    const s=sample(z,t,i),attrs=G.stats(s),p=G.displayRating(s),v=old?old.stats(s).power:attrs.power;
    const {win,stalled}=fight(s,z,t,i);
    assert.equal(stalled,0);
    lines.push([z,t,i,win,p.output,p.survival,attrs.def,attrs.hp,p.power,v].join(','));
  }
  return lines.join('\n');
}
// Fit per-route thresholds to log score. Compare only pairs from the same
// route and tier, counting half credit for tied scores. No external libraries.
function fit(rows){
  const mean=rows.reduce((n,r)=>n+Math.log(r.power),0)/rows.length;
  let a=0,b=0;
  for(let i=0;i<30;i++){
    let aa=.02,ab=0,bb=.02,u=.02*a,v=.02*b;
    for(const r of rows){
      const x=Math.log(r.power)-mean,q=1/(1+Math.exp(-a-b*x)),w=q*(1-q);
      aa+=w;ab+=w*x;bb+=w*x*x;u+=q-r.win;v+=(q-r.win)*x;
    }
    const det=aa*bb-ab*ab;
    a-=(bb*u-ab*v)/det;b-=(aa*v-ab*u)/det;
  }
  assert.ok(b>0);
  return +Math.exp(mean+(Math.log(.65/.35)-a)/b).toPrecision(3);
}
function rank(rows,key){
  const sorted=rows.slice().sort((a,b)=>a[key]-b[key]);
  let losses=0,hits=0;
  for(let i=0;i<sorted.length;){
    let j=i,wins=0;
    while(j<sorted.length&&sorted[i][key]===sorted[j][key])wins+=sorted[j++].win;
    const lost=j-i-wins;
    hits+=wins*(losses+lost/2);losses+=lost;i=j;
  }
  assert.ok(losses&&losses<rows.length);
  return hits/(losses*(rows.length-losses));
}
function report(files){
  const groups=Array.from({length:40},()=>({train:[],test:[]}));
  for(const file of files){
    const csv=require('node:fs').readFileSync(file,'utf8').trim().split('\n');
    const names=csv.shift().split(',');
    for(const line of csv){
      const values=line.split(',').map(Number),r=Object.fromEntries(names.map((k,i)=>[k,values[i]]));
      groups[4*r.zone+r.tier][r.seed>3000?'test':'train'].push(r);
    }
  }
  let existing=0,current=0,better=0;
  for(const [i,{train,test}] of groups.entries()){
    assert.equal(train.length,1200);assert.equal(test.length,400);
    const threshold=fit(train),z=Math.floor(i/4),t=i%4;
    assert.equal(threshold,G.displayRecommended(z,t));
    const a=rank(test,'old'),b=rank(test,'power');
    existing+=a;current+=b;better+=Number(b>a);
    console.log(G.zones[z].name,G.tiers[t].name,threshold,a.toFixed(4),b.toFixed(4));
  }
  console.log({oldAUC:existing/40,newAUC:current/40,improved:better});
}
module.exports={sample,survey,report};
if(require.main===module){
  const [n,offset,folder]=process.argv.slice(2);
  if(n==='report')report(process.argv.slice(3));
  else console.log(survey(+(n||1000),+(offset||0),folder?require(path.resolve(folder,'world.js')):null));
}
