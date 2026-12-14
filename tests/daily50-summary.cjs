'use strict';
// One JSON result per school and grade. Reject incomplete cohorts rather
// than using a different distribution when a simulation has not finished.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const G=require('../world.js');
const weights=[50,32,15,3];
function summarize(rows){
  const groups=G.grades.map(({name})=>rows.filter(r=>r.grade===name));
  assert.equal(rows.length,G.schools.length*groups.length);
  for(const group of groups){
    assert.deepEqual(group.map(r=>r.school).sort(),G.schools.map(s=>s.name).sort());
    for(const r of group){
      assert.equal(r.early.length,8);
      assert.deepEqual(r.progress.map(p=>p[0]),G.realms.slice(1));
      assert.ok(r.gateAt>0&&r.manualAt>=r.gateAt&&r.maxAt>r.manualAt/G.Road.day);
      assert.equal(r.rank,G.rank(G.MAX));
    }
  }
  const mean=(group,f)=>group.reduce((sum,row)=>sum+f(row),0)/group.length;
  const weighted=f=>groups.reduce((sum,g,i)=>sum+weights[i]*mean(g,f),0)/100;
  const gate=r=>r.gateAt/3600000, cap=r=>r.maxAt;
  return {
    count:rows.length,
    openingMinutes:Array.from({length:8},(_,i)=>weighted(r=>r.early[i][1]/60000)),
    eligibleHours:weighted(gate),
    breakthroughDays:G.realms.slice(1).map((_,i)=>weighted(r=>r.progress[i][1])),
    maxDays:weighted(cap),
    grades:groups.map((group,i)=>({name:G.grades[i].name,weight:weights[i],
      eligibleHours:mean(group,gate),maxDays:mean(group,cap)})),
    rangeHours:[Math.min(...rows.map(gate)),Math.max(...rows.map(gate))],
    rangeDays:[Math.min(...rows.map(cap)),Math.max(...rows.map(cap))]
  };
}
module.exports={summarize};
if(require.main===module){
  const results=process.argv.slice(2).map(p=>JSON.parse(fs.readFileSync(p,'utf8')));
  console.log(JSON.stringify(summarize(results),null,2));
}
