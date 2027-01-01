'use strict';
// Paired combat trials. One seed fixes the character, drops, companion and fight
// independently so adding a feature cannot change the initial gear or birth roll.
const G=require('../world.js');
const {strict:assert}=require('node:assert');
function rng(a){
  return ()=>{
    a|=0;a=a+0x6D2B79F5|0;
    let t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
// Each row is [forge per equipped item, pet level, artifact tier, style mastery, souls].
const stages=[
  [2,5,1,1,30],[3,8,2,2,100],[4,12,3,3,250],[5,16,4,4,500],
  [6,20,5,5,1000],[7,23,6,6,1000],[8,25,7,7,1000],[9,28,8,8,1000],
  [10,30,9,9,1000],[11,30,10,10,1000]
];
const followers=stages.map((_,z)=>G.X.pets.filter(p=>p.z<z||p.z===0));
const sets={
  base:0,forge:1,pet:3,artifact:7,all:15,noForge:14,noPet:13,noArtifact:11,
  previous:15,farmed:15,cap:15
};
const minimumForge=[0,0,0,0,0,2,2,3,3,5];
function loadout(z,school,i,tier,profile){
  const mask=sets[profile],farmed=profile==='farmed',max=profile==='cap';
  assert.notEqual(mask,undefined);
  const [forge,level,art,mastery,souls]=max?[12,30,10,10,1000]:stages[z];
  const s=G.fresh(i*317+912343,rng(i+3810)),x=s.paths;
  G.chooseRole(s,'male','流云');G.join(s,school);
  s.lv=G.zones[z].lv;s.xp=0;s.stones=1e6;x.wisdom=1e5;s.repeat=false;
  s.clears=s.clears.map((_,k)=>k<z||k===0||k===z&&tier>0?3:0);
  x.depths[z]=Math.max(0,tier-1);
  const spells=farmed||max?Math.min(5,z+2):0;
  for(let n=0;n<2;n++){
    const id=G.schoolArts[school][n].id;
    if(s.lv<G.spells[id].lv)continue;
    const ranks=spells||(z>=8?5:z>=4&&!n?3:1);
    for(let j=0;j<ranks;j++)assert.equal(G.learn(s,id),'');
  }
  const loot=rng(i+141224),zone=profile==='previous'?Math.max(0,z-1):z;
  if(farmed){
    // Keep the best per slot from twelve rolls each, no legendary drops or rerolls.
    for(let slot=0;slot<4;slot++)for(let j=0;j<12;j++){
      const seq=[(slot+.5)/4];
      const g=G.item(s,zone,false,()=>seq.length?seq.pop():loot());
      if(G.isBetter(s,g,s.equip[slot]))s.equip[slot]=g;
    }
  }else{
    for(let k=0;k<4;){
      const g=G.item(s,zone,false,loot);
      if(s.equip[g.slot])continue;
      s.equip[g.slot]=g;k++;
    }
  }
  for(const g of s.equip){
    g.forge=mask&1?forge:minimumForge[z];
    // Auto-upgrade the mark exactly as a successful enhancement would.
    // Attribute selection is optional and held out of this comparison.
    const mark=G.Temper.markAt(g.forge);
    if(mark>(g.mark||0))g.mark=mark;
  }
  const petSeed=rng(9286+i*71);
  if(mask&2){
    const choices=followers[z],id=choices[Math.floor(petSeed()*choices.length)].id;
    x.eggs[id]=1;G.X.act(s,'hatch',id,petSeed);
    x.pets[id].lv=level;x.cores[G.X.pets[id].z]=3;G.X.act(s,'evolve',id);
    assert.ok(x.pets[id].evo);
  }
  if(mask&4){
    // Synthetic balance fixtures compare identical heroes with each treasure.
    // The separate lifetime simulation earns all five through real quests.
    x.artOwned.fill(true);
    const id=(i-1)%5;G.X.act(s,'bind',id);
    assert.equal(x.artifact,id);
    x.artLv=art;x.spirits[id]=art>=5;x.deeds[3]=id===3?souls:0;
  }
  if(mask&8){
    const id=Math.floor((i-1)/5)%5;G.X.act(s,'style',id);x.mastery[id]=mastery;
  }
  return s;
}
function fight(s,z,tier,i){
  const r=rng(i*317+912343);
  assert.equal(G.start(s,z,tier),'');
  const b=s.run,max=b.hp;
  let cast=false,bossTurns=0,ticks=0;
  while(s.run&&ticks<20000){
    const boss=G.isBoss(b);
    if(boss&&!b.between)bossTurns++;
    const event=G.advance(s,s.clock+350,r);ticks++;
    if(boss&&event?.counter)cast=true;
  }
  const win=Number(s.result?.status==='win');
  return {win,stalled:Number(!!s.run),hp:win*b.hp/max,cast:+(cast&&win),round:bossTurns*win,seconds:win*ticks*.35};
}
function count(){
  return {n:0,win:0,stalled:0,hp:0,cast:0,round:0,seconds:0};
}
function add(a,r){
  a.n++;
  for(const k of ['win','stalled','hp','cast','round','seconds'])a[k]+=r[k];
}
function sample(z,tier,profile,n=1000){
  const out=count(),by={};
  for(let j=0;j<G.schools.length;j++)for(let i=1;i<=n;i++){
    const s=loadout(z,j,i,tier,profile),x=s.paths;
    const data=fight(s,z,tier,i);
    add(out,data);
    for(const key of ['school'+j,'art'+x.artifact,'style'+x.style,'pet'+x.companion]){
      by[key]??=count();add(by[key],data);
    }
  }
  return {...out,by};
}
const groups={
  sequence:['base','forge','pet','artifact','all'],ablation:['noForge','noPet','noArtifact'],
  tiers:['all'],other:['previous','farmed','cap']
};
function run(group,n=1000){
  const results={};
  for(const id of groups[group]){
    for(let z=0;z<G.zones.length;z++){
      for(const tier of group==='tiers'?[1,2,3]:id==='farmed'?[0,1,2,3]:id==='cap'?[0,1]:[0]){
        results[[z,tier,id].join(':')]=sample(z,tier,id,n);
      }
    }
  }
  return results;
}
module.exports={G,rng,loadout,sample,fight,run,stages,minimumForge};
if(require.main===module){
  const group=process.argv[2]||'sequence',n=Number(process.argv[3]||1000);
  const results=run(group,n);
  if(process.argv[4]==='json')console.log(JSON.stringify(results));
  else console.table(Object.entries(results).map(([key,v])=>{
    const [z,tier,id]=key.split(':');
    const ratio=(value,base)=>base?(100*value/base).toFixed(1)+'%':'—';
    return {秘境:G.zones[z].name,难度:G.tiers[tier].name,方案:id,样本:v.n,超时:v.stalled,
      通关率:ratio(v.win,v.n),胜局余血:ratio(v.hp,v.win),胜局首领施法率:ratio(v.cast,v.win),
      胜局首领回合:v.win?(v.round/v.win).toFixed(1):'—'};
  }));
}
