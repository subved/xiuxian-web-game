'use strict';
// node tests/wild-balance.cjs [sample size] [random|treasure|talent|lower] [retry]
// Deterministic second encounters. Character levels/skills are fixtures, not
// telemetry. The game itself draws potential, teaches moves and resolves all
// battles. Supplying "retry" permits one self-training retry per encounter.
const assert=require('node:assert/strict');
const {G,rng}=require('./progression.cjs');
const W=G.Wild,C=G.WildCombat,hour=3600000;
const sample=Number(process.argv[2]||3000),policy=process.argv[3]||'random',retry=process.argv[4]==='retry';
assert.ok(Number.isSafeInteger(sample)&&sample>0);
assert.ok(['random','treasure','talent','lower'].includes(policy));
function fixture(i){
  // Five profiles in each of the five schools: single, three early,
  // mid-game, advanced, and mixed. Pick a zone already open at this level.
  const row=i%5,school=Math.floor(i/5)%5,pick=rng(i+141224);
  const s=G.fresh(i*317+912343,rng(i+3810));
  G.chooseRole(s,'male','云游子');G.join(s,school);
  s.lv=[4,16,36,75,60][row];
  const ids=G.schoolArts[school].map(x=>x.id);
  s.active=[[0],[0,1,2],[2,3,1],[4,2,1],[]][row].map(k=>ids[k]);
  if(row===4)while(s.active.length<3){
    const id=Math.floor(pick()*G.spells.length);
    if(!s.active.includes(id))s.active.push(id);
  }
  for(const id of s.active)s.known[id]=1;
  const zones=G.zones.filter(z=>s.lv>=z.lv);
  const z=zones[Math.floor(pick()*zones.length)].i;
  for(let j=0;j<=z;j++)s.clears[j]=1;
  W.tick(s,hour/2,0);W.act(s,'take');
  for(let j=0;j<12&&!s.wild.active;j++)W.tick(s,4*hour,z);
  assert.equal(s.wild.active.id,2);
  return s;
}
function route(c,roll){
  if(policy==='lower'){
    const [a,b]=C.routes(c);
    return Number(a.hp*a.atk>b.hp*b.atk);
  }
  return policy==='random'?Math.floor(roll()*2):Number(policy==='talent');
}
const rows=Array.from({length:7},()=>({started:0,won:0,retries:0,turns:0,timeout:0}));
let relics=0;
for(let i=0;i<sample;i++){
  const s=fixture(i),c=s.wild.active,roll=rng(i+314159);
  const resolve=row=>{
    assert.equal(c.phase,'away');
    const foe=C.routes(c)[c.route],before=c.wins;
    W.tick(s,2*hour,c.z);
    assert.ok(W.valid(s));
    const r=c.last;
    assert.equal(r.name,foe.name);
    assert.equal(c.wins,before+Number(r.win));
    assert.ok(r.hp>=0&&r.enemy>=0&&r.enemy<=foe.hp);
    if(r.hp&&r.enemy){assert.equal(r.turns,C.limit);row.timeout++}
    row.turns+=r.turns;
  };
  for(const row of rows){
    row.started++;
    W.act(s,'go',route(c,roll));resolve(row);
    if(retry&&c.phase==='lost'&&!c.trained){
      row.retries++;
      W.act(s,'retry');resolve(row);
    }
    if(c.phase==='lost')break;
    row.won++;
    if(c.wins===3&&W.reward(c).gear.q===5)relics++;
  }
}
const ratio=(a,b)=>b?(100*a/b).toFixed(2)+'%':'—';
console.log('常规奇遇',sample,'次，五宗各五种配置，路线',policy,retry?'允许一次苦修':'首败即停');
console.table(rows.map((r,i)=>({
  场次:i+1,参战:r.started,苦修:r.retries,超时:r.timeout,获胜:r.won,
  本场通过率:ratio(r.won,r.started),累计达成率:ratio(r.won,sample),
  平均回合:r.started?(r.turns/(r.started+r.retries)).toFixed(2):'—'
})));
console.log('三胜时出现基础神装',relics,'件，占三胜次数',ratio(relics,rows[2].won));
