'use strict';
// Start the next map with unfiltered gear from the previous one. After a defeat
// the player presses Equip All and retries, keeping loot and experience.
const {G,loadout,fight}=require('./progression.cjs');
const assert=require('node:assert/strict');
function retry(z,n=500){
  const out={n:G.schools.length*n,first:0,three:0,five:0,ten:0,noKills:0,attempts:0};
  for(let school=0;school<G.schools.length;school++)for(let i=1;i<=n;i++){
    const s=loadout(z,school,i,0,'previous');
    s.kills=1; // The one-time guaranteed drop was used in the first map.
    for(let t=1;t<=10;t++){
      out.attempts++;
      const r=fight(s,z,0,i+(t-1)*10000);
      assert.equal(r.stalled,0);
      if(r.win){
        if(t===1)out.first++;
        if(t<=3)out.three++;
        if(t<=5)out.five++;
        out.ten++;break;
      }
      G.equipAll(s);
    }
    if(s.kills===1)out.noKills++;
  }
  return out;
}
if(require.main===module){
  const rows=G.zones.slice(1).map(z=>({name:z.name,...retry(z.i,Number(process.argv[2]||500))}));
  if(process.argv[3]==='json')console.log(JSON.stringify(rows));
  else console.table(rows);
}
