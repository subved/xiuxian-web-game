'use strict';
// Meet the first milestone without any gear changes or consumables.
// One 50-minute 3x session followed by 1x offline combat up to the next visit.
const G=require('../world.js');
const {rng}=require('./progression.cjs');
const assert=require('node:assert/strict');
const n=Number(process.argv[2]||20);
const deadline=16*3600000;
function opening(school,seed){
  const random=rng(seed),s=G.fresh(0,random);
  G.chooseRole(s,'female','初夏');
  if(school>=0){
    assert.equal(G.join(s,school),'');
    assert.equal(G.learn(s,G.schoolArts[school][0].id),'');
  }
  assert.equal(G.start(s,0),'');
  const online=G.advance(s,50*60000,random,{offline:false});
  assert.equal(online.dungeonSpeed,3);
  assert.ok(s.lv>=5&&s.lv<=6);
  const t=G.restore(JSON.stringify(s));
  while(!G.ready(t)&&t.clock<deadline){
    const offline=G.advance(t,Math.min(deadline,t.clock+10*60000),random,{offline:true});
    assert.equal(offline.dungeonSpeed,1);
  }
  assert.equal(t.lv,8);
  assert.ok(G.ready(t));
  assert.ok(G.autoDungeon(t));
  const cost=t.pills[0];
  assert.equal(G.breakthrough(t,1,()=>0),'');
  assert.equal(t.pills[0],cost-1);
  assert.equal(t.lv,9);
  assert.equal(t.speed,3);
  return {minutes:t.clock/60000,grade:G.grades[t.fate.grade].name,clears:t.clears[0]};
}
for(let school=-1;school<5;school++){
  const data=Array.from({length:n},(_,i)=>opening(school,146444+i));
  console.log(JSON.stringify({school:G.schools[school]?.name||'散修',n,pass:data.length,
    rangeMinutes:[Math.min(...data.map(v=>v.minutes)),Math.max(...data.map(v=>v.minutes))],grades:[...new Set(data.map(v=>v.grade))],minClears:Math.min(...data.map(v=>v.clears))}));
}
