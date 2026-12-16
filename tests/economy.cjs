'use strict';
// Seeded fresh accounts. One minute contains two equipment changes, not two loot rolls.
const assert=require('node:assert/strict');
const G=require('../world.js');
const {rng}=require('./progression.cjs');
const sum=a=>a.reduce((v,x)=>v+x,0);
const checkpoints=[1,10,30,60];
const blank=()=>({samples:0,first:0,full:0,gate:0,stage:0,power:0,forge:0,kills:0,clears:0,gear:0,divine:0,pills:0,stones:0,xp:0,cores:0,sand:0,herbs:0,iron:0,wisdom:0,merit:0});
function sample(n=100,upgrade=false){
  const rows=Object.fromEntries(checkpoints.map(t=>[t,blank()]));
  for(let sect=0;sect<G.schools.length;sect++)for(let i=1;i<=n;i++){
    const s=G.fresh(0,rng(3810+i)),fight=rng(912343+317*i),forgeRoll=rng(4000+i);
    G.chooseRole(s,'female','青山客');
    assert.equal(G.join(s,sect),'');assert.equal(G.learn(s,G.schoolArts[sect][0].id),'');
    assert.equal(G.start(s,0),'');
    for(let t=1;t<=checkpoints.at(-1)*2;t++){
      G.advance(s,t*30000,fight);G.equipAll(s);
      if(upgrade){
        // Spend only available stones, weakest equipped slot first.
        for(let level=0;level<12;level++)for(let j=0;j<4;j++)
          if(s.equip[j]&&s.equip[j].forge===level&&s.stones>=G.forgePrice(s,j))G.forge(s,j,forgeRoll);
      }
      const row=rows[t/2];if(!row)continue;
      const r=s.run.reward,x=s.paths;
      row.samples++;row.first+=Number(s.clears[0]>0);row.full+=Number(s.equip.every(Boolean));
      row.gate+=Number(G.atGate(s)&&s.xp>=G.need(s.lv));
      row.stage+=s.lv+1;row.power+=G.stats(s).power;row.forge+=sum(s.equip.map(g=>g?.forge||0));
      row.kills+=s.kills;row.clears+=s.clears[0];row.gear+=r.gear;row.divine+=r.divine;
      row.pills+=sum(r.pills);row.stones+=r.stones;row.xp+=r.xp;
      row.cores+=x.cores[0];row.sand+=x.sand-4;row.herbs+=x.herbs-12;row.iron+=x.iron-6;
      row.wisdom+=x.wisdom-10;row.merit+=x.merit[sect];
    }
  }
  for(const row of Object.values(rows)){
    for(const k of Object.keys(row))if(k!=='samples')row[k]=+(row[k]/row.samples).toFixed(4);
  }
  return rows;
}
if(require.main===module){
  const rows=sample(Number(process.argv[2]||100),process.argv.includes('forge'));
  if(process.argv.includes('json'))console.log(JSON.stringify(rows));
  else console.table(rows);
}
