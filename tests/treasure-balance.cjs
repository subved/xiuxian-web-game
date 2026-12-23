'use strict';
// Reproduce the design comparison on the live engine without any player save.
// Run "node tests/treasure-balance.cjs 2000" from the game root.
const {harness,orders}=require('./arts-balance.cjs');
const {G,hero,fight}=harness(require('node:path').resolve(__dirname,'..'));
const pool=orders().filter(a=>a.length===3);
function compare(n=2000){
  const rows={};
  for(let i=0;i<n;i++){
    const s=hero(3,i),x=s.paths,ids=pool[(i*3281+833)%pool.length];
    s.created=s.clock=1200000+i*98317;
    if(s.bonds)s.bonds.day=G.Bonds.today(s.clock);
    s.active=ids;
    x.style=(Math.floor(i/5)+i)%5;x.mastery[x.style]=10;
    x.artLv=10;x.artOwned.fill(true);x.spirits.fill(true);x.relicBook.passed.fill(true);
    x.deeds[3]=1000;x.furnace.seen.fill(true);x.furnace.learn.fill(3);x.furnace.rounds=20;x.furnace.slots.fill(true);
    G.X.act(s,'bind',4);
    const sum=ids.reduce((a,k)=>a+G.spells[k].cd,0);
    const kind=sum<=13?'短冷却':sum>=19?'长冷却':'中冷却';
    for(let j=0;j<3;j++){
      G.X.act(s,'form',12+j);
      const key=kind+' · '+G.X.forms[4][j][0];
      const [win,turns]=fight(s,3,ids,i);
      const row=rows[key]??={n:0,wins:0,turns:0};
      row.n++;row.wins+=win;row.turns+=win*turns;
    }
  }
  return Object.fromEntries(Object.entries(rows).map(([k,{n,wins,turns}])=>[k,{
    n,wins,winRate:(wins*100/n).toFixed(1)+'%',winTurns:wins?(turns/wins).toFixed(1):null
  }]));
}
module.exports={compare};
if(require.main===module)console.table(compare(Number(process.argv[2]||2000)));
