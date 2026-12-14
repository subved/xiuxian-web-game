'use strict';
const {G,rng,loadout}=require('./progression.cjs');
const {endgame}=require('./endgame.cjs');
const assert=require('node:assert/strict');
const {Road:R}=G;
// These curves isolate cultivation. Grant only the materials and trials
// at the gate, count time until enough XP and practice have both accrued.
function timeline(profile){
  const fast=profile==='overflow',times=[];
  let s=G.fresh(0,()=>.5);
  G.chooseRole(s,'female','云归客');
  if(profile==='trained'||profile==='once'){s.fate.grade=2;s.paths.build[1]=10;s.sect=1}
  if(fast)G.gain(s,1e12);
  const interval=profile==='once'?R.day:R.day/3;
  for(let to=1;to<=9;to++){
    const level=Math.min(to*9-1,80);
    while(s.lv<level||(to<9&&!G.ready(s))){
      assert.ok(s.clock<R.day*1000);
      G.advance(s,s.clock+(fast?Math.min(interval,R.ends[to-1]-s.clock):interval),()=>.5);
    }
    times.push(+(s.clock/R.day).toFixed(3));
    if(to===9)break;
    s.pills.fill(9);s.crafted=3;s.stones=5000;s.known.fill(5);
    s.forge.fill(R.limit(s.lv).forge);s.clears.fill(5);
    if(to>=6)s.trialWon=to;
    assert.equal(G.breakthrough(s,to),'');
    if(fast)s=G.restore(JSON.stringify(s));
  }
  return times;
}
function build(c,sect,i){
  const {z,lv}=R.chapters[c];
  const s=loadout(z,sect,i,0,'farmed'),x=s.paths,cap=R.limit(lv);
  s.lv=lv;s.xp=0;s.road.time=R.at[lv];s.road.marks.fill(15,0,c);s.road.marks[c]=7;
  s.forge.fill(cap.forge);x.pets[x.companion].lv=cap.pet;
  x.artLv=cap.art;x.spirits[x.artifact]=x.artLv>=5;x.mastery[x.style]=cap.style;
  return s;
}
function duel(s,c,i){
  const r=rng(71037+i*319);
  assert.equal(G.startVow(s,c),'');
  for(let k=0;s.run&&k<30;k++)G.advance(s,s.clock+350,r);
  assert.ok(s.result);
  return Number(s.result.status==='win');
}
function trials(n=100){
  const rows=[];
  for(let c=0;c<9;c++){
    const wins=G.schools.map(()=>0);
    let relics=0;
    for(let i=1;i<=n;i++){
      for(let sect=0;sect<G.schools.length;sect++)wins[sect]+=duel(build(c,sect,i),c,i);
      if(c===8){
        const s=endgame(i);s.road.time=R.at[80];s.road.marks.fill(15);s.road.marks[8]=7;
        relics+=duel(s,c,i);
      }
    }
    rows.push({章:R.chapters[c].name,...Object.fromEntries(G.schools.map((v,i)=>[v.name,wins[i]])),终局神装:c===8?relics:'—'});
  }
  return rows;
}
module.exports={timeline,trials,build,duel};
if(require.main===module){
  if(!process.argv.includes('trials'))for(const p of ['overflow','trained','plain','once'])console.log(p,timeline(p));
  console.table(trials(Number(process.argv[2])||100));
}
