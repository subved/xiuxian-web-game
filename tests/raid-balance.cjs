// Reuse actual saves immediately after each day's offline settlement. No rewards
// or party actions from the three parallel fights enter the growth simulation.
'use strict';
const G=require('../world.js'),{run}=require('./daily50.cjs'),{strict:assert}=require('node:assert');
function assess(s,mode){
  const B=G.Bonds;
  if(s.run)G.finish(s,'leave');
  for(const id of [0,2,5,7]){
    B.meet(s,id);Object.assign(s.bonds.people[id],{chapter:3,points:200});
    assert.ok(B.join(s,id));
  }
  assert.ok(B.begin(G,s,0,Math.min(6,Math.floor((s.lv-18)/9)),mode));
  const m=s.bonds.raid;
  let combos=0;
  while(B.turn(G,s,false))if(m.combo)combos++;
  assert.ok(m.status);return {turn:m.turn,win:m.status===1,combo:combos>0};
}
function sample(school,seed){
  const restore=G.restore,rows=[];
  G.restore=raw=>{
    const s=restore(raw);
    if(s.lv>=18)rows.push([0,1,2].map(i=>assess(structuredClone(s),i)));
    return s;
  };
  try{return {growth:run(school,seed),rows}}finally{G.restore=restore}
}
module.exports={sample};
if(require.main===module)console.log(JSON.stringify(sample(+process.argv[2],+process.argv[3])));
