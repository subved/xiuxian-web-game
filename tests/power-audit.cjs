'use strict';
// Paired trials using the real dungeon loop and matched equipment and battle seeds.
// node tests/power-audit.cjs 2000
const assert=require('node:assert/strict');
const {G,fight}=require('./progression.cjs');
const {endgame}=require('./endgame.cjs');
const cases={
  '全锋锐':()=>{},
  '全坚壁':s=>s.equip.forEach(g=>g.attune=1),
  '全会心':s=>s.equip.forEach(g=>g.attune=2),
  '全留空':s=>s.equip.forEach(g=>delete g.attune),
  '锋锐·停用金身丹':s=>s.paths.effects[1]=0,
  '锋锐·改戴基础神戒':s=>delete s.equip[3].hunt,
  '锋锐·改穿基础神袍':s=>delete s.equip[1].hunt,
  '锋锐·换觉醒山河图':s=>{s.paths.artifact=4;s.paths.spirits[4]=true}
};
function addAllies(s){
  const B=G.Bonds;
  for(const id of [20,2,0,5]){
    if(!s.bonds?.people[id])B.meet(s,id);
    Object.assign(s.bonds.people[id],{lv:s.lv,chapter:3,points:id===20?815:200});
    assert.ok(B.join(s,id));
  }
}
function dragon(s){
  assert.ok(G.Bonds.begin(G,s,0,6,0,true));
  const m=s.bonds.raid;
  assert.equal(m.team.length,5);
  assert.equal(m.cap,30);
  while(G.Bonds.turn(G,s)){}
  assert.ok(m.status&&m.turn<=m.cap);
  return {win:Number(m.status===1),stalled:0,damage:m.teamDamage,turn:m.turn,alive:Number(m.team[0].hp>0)};
}
function run(n,mode='paired',display=false){
  assert.ok(['paired','fixed','three','dragon','dragon0'].includes(mode));
  const boss=mode==='dragon'||mode==='dragon0';
  const target=display?G.displayRecommended(9,3):G.recommended(9,3);
  assert.ok(Number.isSafeInteger(n)&&n>0);
  const rows=Object.fromEntries(Object.keys(cases).map(k=>[k,{sum:0,wins:0,same:0,higher:0,onlyHere:0,onlyBase:0,above:0,aboveWins:0,damage:0,alive:0,turns:0}]));
  for(let seed=1;seed<=n;seed++){
    const model=endgame(seed);
    // battleLoadout also uses a private RNG seeded from creation time, level
    // and kill count. Vary it across builds, keep it identical within each pair.
    if(mode!=='fixed')model.kills=100000+seed;
    if(mode==='three'||boss)model.active.push(1);
    if(boss)addAllies(model);
    if(mode==='dragon0')model.equip.forEach(g=>g.forge=0);
    let baseline;
    for(const [key,change] of Object.entries(cases)){
      const candidate=structuredClone(model);
      change(candidate);
      const s=G.restore(JSON.stringify(candidate)),power=(display?G.displayStats(s):G.stats(s)).power;
      const {win,stalled,damage,alive,turn}=boss?dragon(s):fight(s,9,3,seed);
      assert.equal(stalled,0);
      baseline??={win,power};
      const r=rows[key];
      r.sum+=power;r.wins+=win;
      if(boss){r.damage+=damage;r.alive+=alive;r.turns+=turn}
      else if(power>=target){r.above++;r.aboveWins+=win}
      r.same+=Number(power===baseline.power);
      r.higher+=Number(power>baseline.power);
      r.onlyHere+=Number(win&&!baseline.win);
      r.onlyBase+=Number(!win&&baseline.win);
    }
  }
  return Object.entries(rows).map(([name,r])=>({name,n,averagePower:Math.round(r.sum/n),wins:r.wins,
    winPct:(100*r.wins/n).toFixed(2),samePower:r.same,higherPower:r.higher,onlyHere:r.onlyHere,onlyBase:r.onlyBase,
    ...(boss?{teamDamage:Math.round(r.damage/n),alive:r.alive,meanTurns:(r.turns/n).toFixed(2)}:{atOrAbove:r.above,wonAbove:r.aboveWins})}));
}
module.exports={run};
if(require.main===module)console.table(run(Number(process.argv[2]||2000),process.argv[3],process.argv[4]==='--display'));
