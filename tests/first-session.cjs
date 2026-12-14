'use strict';
// Meet the first milestone without any gear changes or consumables.
// One 50-minute 3x session followed by 11h10 of 1x offline combat.
const G=require('../world.js');
const {rng}=require('./progression.cjs');
const assert=require('node:assert/strict');
const n=Number(process.argv[2]||20);
const gate=12*3600000;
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
  assert.equal(s.lv,5);
  const t=G.restore(JSON.stringify(s));
  const offline=G.advance(t,gate-1,random,{offline:true});
  assert.equal(offline.dungeonSpeed,1);
  assert.equal(t.lv,8);
  assert.equal(G.ready(t),false);
  assert.match(G.breakthrough(t,1),/周天/);
  G.advance(t,gate,random,{offline:true});
  assert.ok(G.ready(t));
  assert.ok(G.autoDungeon(t));
  const cost=t.pills[0];
  assert.equal(G.breakthrough(t,1),'');
  assert.equal(t.pills[0],cost-1);
  assert.equal(t.lv,9);
  assert.equal(t.speed,3);
  return {grade:G.grades[t.fate.grade].name,clears:t.clears[0]};
}
for(let school=-1;school<5;school++){
  const data=Array.from({length:n},(_,i)=>opening(school,146444+i));
  console.log(JSON.stringify({school:G.schools[school]?.name||'散修',n,pass:data.length,
    grades:[...new Set(data.map(v=>v.grade))],minClears:Math.min(...data.map(v=>v.clears))}));
}
