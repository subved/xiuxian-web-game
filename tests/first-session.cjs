'use strict';
// Minimal input after character creation. No taps, equipment, potion, or
// estate management. Check the manual breakthrough every 30 seconds.
const G=require('../world.js');
const {rng}=require('./progression.cjs');
const assert=require('node:assert/strict');
const n=Number(process.argv[2]||100);
function opening(school,seed){
  const random=rng(seed),s=G.fresh(0,random);
  G.chooseRole(s,'female','初夏');
  if(school>=0){
    assert.equal(G.join(s,school),'');
    assert.equal(G.learn(s,G.schoolArts[school][0].id),'');
  }
  assert.equal(G.start(s,0),'');
  let gate=null;
  for(let step=1;step<=100;step++){
    G.advance(s,step*30000,random,{offline:false});
    if(step===1)assert.equal(s.lv,1);
    if(s.lv===8&&G.ready(s)&&!G.breakthrough(s,1))gate=step/2;
  }
  return {gate,rank:G.rank(s.lv),grade:G.grades[s.fate.grade].name};
}
for(let school=-1;school<5;school++){
  const data=Array.from({length:n},(_,i)=>opening(school,146444+i));
  const gates=data.map(s=>s.gate).filter(Boolean).sort((a,b)=>a-b);
  const ranks={};for(const s of data)ranks[s.rank]=(ranks[s.rank]||0)+1;
  console.log(JSON.stringify({school:G.schools[school]?.name||'散修',n,pass:gates.length,min:gates[0],
    median:gates[Math.floor(gates.length/2)],max:gates.at(-1),ranks}));
}
