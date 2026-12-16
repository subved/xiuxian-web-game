'use strict';
// Keep the same heroes, encounters and RNG seeds for each treasure.
// Endgame uses the separate reference build. The first four rows sample
// all schools, wearing the same gear for a given school and seed.
const {G,loadout,fight}=require('./progression.cjs');
const {endgame}=require('./endgame.cjs');
const assert=require('node:assert/strict');
function compare(n=100){
  const rows=[];
  for(const [z,tier,kind] of [[1,0,'all'],[3,0,'all'],[5,1,'farmed'],[7,1,'farmed'],[9,3,'end']]){
    const row={zone:G.zones[z].name,difficulty:G.tiers[tier].name,n:n*(kind==='end'?1:G.schools.length)};
    const clears=Array(5).fill(0);
    for(let t=0;t<row.n;t++){
      const i=1+t%n,school=Math.floor(t/n);
      const base=kind==='end'?endgame(i):loadout(z,school,i,tier,kind);
      const cap=G.Road.limit(base.lv);
      for(const g of base.equip)g.forge=cap.forge;base.paths.pets[base.paths.companion].lv=cap.pet;
      base.paths.mastery[base.paths.style]=cap.style;
      base.paths.artLv=cap.art;
      for(let id=0;id<5;id++){
        const s=structuredClone(base),x=s.paths;
        x.artifact=id;
        const souls=id===3?Math.min(1000,cap.art*200):0;
        if(x.spirits){x.spirits[id]=cap.art>=5;x.deeds[3]=souls}
        else{x.awake=cap.art>=5;x.souls=souls}
        const result=fight(s,z,tier,i);
        assert.equal(result.stalled,0);
        clears[id]+=result.win;
      }
    }
    for(let j=0;j<5;j++)row[G.X.treasures[j][0]]=+(100*clears[j]/row.n).toFixed(1);
    rows.push(row);
  }
  return rows;
}
module.exports={compare};
if(require.main===module)console.table(compare(Number(process.argv[2])||100));
