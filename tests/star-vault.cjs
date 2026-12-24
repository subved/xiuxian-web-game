'use strict';
// Paired inventory-depth test. Only the number of candidates per slot varies
// within each pair. Each character plays one auto battle per day for 28 days.
const assert=require('node:assert/strict');
const {G,rng}=require('./progression.cjs');
const {build,run}=require('./star-sim.cjs');
const B=G.Bonds,monday=20003;
function choose(base,seed,candidates,tier){
  const s=structuredClone(base),x=s.paths,forge=s.equip[0].forge;
  s.equip.fill(null);s.bag=[];s.vault=[];
  const z=G.zones.findLastIndex(zone=>zone.lv<=s.lv),roll=rng(29117+seed*511);
  for(let i=0;i<candidates;i++)for(let slot=0;slot<4;slot++)G.keep(s,G.makeRelic(s,z,slot,roll));
  assert.equal(s.vault.length,4*candidates);
  assert.equal(G.equipAll(s),4);
  assert.ok(s.equip.every(g=>G.divine(g)&&g.mods.length===5));
  // Enhance only the four winners, with the same RNG stream for both pools.
  const upgrade=rng(7663+seed*71);
  s.stones=2e7;x.iron=1e6;x.runes=1000;
  for(const g of s.equip){
    while(g.forge<forge)assert.match(G.forgeItem(s,g.id,upgrade),/^$|^强化失败/);
    if(tier===2){
      x.depths[z]=2;
      for(let i=0;i<2;i++)assert.match(G.X.gearAction(s,g,'inscribe'),/^已铭刻/);
      if(G.X.canAttune(s,g))assert.match(G.X.gearAction(s,g,'attune',0),/^已淬炼/);
    }
  }
  s.stones=0;x.iron=0;x.runes=0;
  return s;
}
function simulate(count){
  assert.ok(Number.isSafeInteger(count)&&count>0);
  const results={},realms={};
  for(let realm=1;realm<=8;realm++)for(const tier of [1,2])for(const size of [2,5])for(let i=1;i<=count;i++){
    const base=build(realm,size,tier,i);
    for(const candidates of [1,12]){
      const s=choose(base,i,candidates,tier);
      const key=(tier===1?'中段':'高配')+size+'人×'+candidates;
      const balance={n:0,turns:0,fallen:0,wipe:0,half:0,win:0,early:0,weekly:0,medals:0,shards:0,stones:0,ready:0,ready14:0};
      const start={medals:s.bonds.medals,shards:s.bonds.shards,wisdom:s.paths.wisdom,cores:s.paths.cores.slice()};
      for(let day=0;day<28;day++){
        const m=run(s,monday+day,true),q=m.huntPrize;
        balance.wipe+=+m.team.every(u=>!u.hp);
        balance.fallen+=+(!!m.phoenix||m.team.some(u=>u.revived||!u.hp));
        balance.n++;balance.turns+=m.turn;balance.half+=+q.box;
        balance.win+=+(m.status===1);balance.early+=+(m.status===1&&m.turn<3);
        balance.weekly+=+q.weekly;
        for(const k of ['medals','shards','stones'])balance[k]+=q[k]+(q.weekly?B.huntWeekly[k]||0:0);
        if(G.starReady(s)&&!balance.ready){balance.ready++;balance.ready14=+(day===13)}
      }
      assert.equal(s.bonds.medals-start.medals,balance.medals);
      assert.equal(s.bonds.shards-start.shards,balance.shards);
      assert.deepEqual(s.paths.cores,start.cores);
      assert.equal(s.paths.wisdom-start.wisdom,balance.weekly*B.huntWeekly.wisdom);
      assert.equal(s.stones,balance.stones);
      assert.ok(balance.medals<=280&&balance.shards<=224&&balance.stones<=28*8*B.stoneRates[realm-1]);
      for(const [out,id] of [[results,key],[realms,G.rank(9*realm).slice(0,2)+key]]){
        const row=out[id]??={};
        for(const [k,v] of Object.entries(balance))row[k]=(row[k]||0)+v;
      }
    }
  }
  const round=n=>Math.round(n*100)/100;
  for(const group of [results,realms])for(const [id,r] of Object.entries(group)){
    const pct=n=>round(100*n/r.n);
    group[id]={场次:r.n,胜率:pct(r.win),半血率:pct(r.half),第三轮前击杀:pct(r.early),
      平均轮数:round(r.turns/r.n),有阵亡:pct(r.fallen),团灭率:pct(r.wipe),周奖达成率:pct(7*r.weekly),周均勋章:round(7*r.medals/r.n),
      周均残页:round(7*r.shards/r.n),周均灵石:round(7*r.stones/r.n),
      第14天可领戒指:pct(28*r.ready14),第28天可领戒指:pct(28*r.ready)};
  }
  return {count,results,realms};
}
module.exports={choose,simulate};
if(require.main===module){
  const out=simulate(Number(process.argv[2]||48));
  if(process.argv.includes('--json'))console.log(JSON.stringify(out));
  else console.table(out.results);
}
