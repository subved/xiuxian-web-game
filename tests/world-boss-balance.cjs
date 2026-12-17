'use strict';
// node tests/world-boss-balance.cjs . 1000 150
// The optional first argument selects a checkout for a paired before/after run.
// Only free practice is used. Matches never write back to player saves.
const assert=require('node:assert/strict');
const {harness,orders}=require('./arts-balance.cjs');
const {G,hero}=harness(process.argv[2]||'.'),{X,Bonds:B}=G;
const pool=orders().filter(a=>a.length===3);
const doses=[[],[1,4],[1,7],[6,4],[6,7],[5,4],[5,7]];
const roll=i=>pool[(i*3281+833)%pool.length];
function prepare(s,dose){
  s.buffs.fill(0);s.paths.effects.fill(0);delete s.paths.pausedPills;
  s.pills[1]=1;s.paths.medicine.fill(1);
  for(const id of dose)assert.equal(id===1?G.consume(s,1):X.drink(s,(id-3)*3),'');
}
function measure(s,id,arts,box){
  s.active=arts;
  assert.ok(B.begin(G,s,0,id,0,true));
  const m=s.bonds.raid;
  while(B.turn(G,s)){}
  assert.ok(m.status);
  box.n++;
  box.turns+=m.turn;
  if(m.turn>15){box.late++;if(m.status===1)box.lateWins++}
  if(m.status===1)box.win++;
  else if(m.team.some(u=>u.hp))box.timeout++;
  else box.wipe++;
  if(!m.team[0].hp)box.down++;
  box.health+=m.team[0].hp/m.team[0].max;
  box.output+=Math.min(1,m.teamDamage/m.max);
  if(m.moves)box.special+=m.moves.used;
  s.bonds.raid=null;
}
function group(){
  const rows={};
  const cell=(name,col)=>((rows[name]??=[])[col]??={n:0,win:0,wipe:0,timeout:0,down:0,health:0,output:0,special:0,turns:0,late:0,lateWins:0});
  return {cell,rows};
}
function compare(n,k){
  const {rows,cell}=group();
  for(const size of [2,5]){
    for(let i=0;i<Math.max(n,k);i++){
      const base=hero(size===2?7:4,i),s=structuredClone(base);
      s.created=s.clock=1200000+i*98317;s.bonds.day=B.today(s.clock);
      const order=roll(i);
      for(const [j,dose] of doses.entries()){
        prepare(s,dose);
        if(i<n)measure(s,6,order,cell(size+'人',j));
        if(i>=k)continue;
        for(const [name,,ids] of G.artSets)measure(s,6,ids,cell(size+'人·'+name,j));
        // Use the same gear, sect and three skills for all five styles.
        const style=s.paths.style;
        for(const [id,[name]] of X.styles.entries()){
          const prev=s.paths.mastery[id];s.paths.mastery[id]=10;s.paths.style=id;
          measure(s,6,order,cell(size+'人·'+name,j));
          s.paths.mastery[id]=prev;
        }
        s.paths.style=style;
      }
    }
  }
  return {doses,rows};
}
module.exports={G,prepare,measure,group,roll,hero,doses};
if(require.main===module)console.log(JSON.stringify(compare(+(process.argv[3]||1000),+(process.argv[4]||150))));
