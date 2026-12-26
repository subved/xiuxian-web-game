'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
const saved=require('./fixtures/wall-130.json');
const load=s=>G.restore(JSON.stringify(s));
const stock=s=>[s.paths.fruit,s.paths.herbs,s.bonds.medals,s.bonds.shards];
// V20.130, 玉门关 followed by 雁门关 in the same week. Only the per-turn
// narrative strings were omitted. Replay must not rerun the new enemy table.
function pending(){
  const s=role(80);G.join(s,0);G.learn(s,0);s.clears.fill(1,0,3);
  B.meet(s,4);
  Object.assign(s.bonds.people[4],{points:500,chapter:3,lv:80,gear:10,skill:10});
  assert.ok(B.join(s,4));
  s.bonds.wall=structuredClone(saved);
  s.paths.fruit=1000;s.paths.herbs=680;s.bonds.medals=s.bonds.shards=5;
  s.clock=saved.report.started+3200;
  return s;
}
test('V20.130 进行中的雁门关按旧战果续播，重挑战沿用首守、首斩和周奖记录',()=>{
  const old=pending(),before=stock(old),s=load(old),q=B.wallInfo(s);
  assert.deepEqual(s.bonds.wall,saved);
  assert.ok(q.running);assert.equal(q.step,2);
  assert.deepEqual([q.open,q.cleared,q.slain],[2,2,3]);
  assert.deepEqual(q.weekLoot,[400,180,5,5]);
  assert.equal(B.wallStart(G,s,1,[]),false);
  assert.ok(B.wallFinish(s));assert.equal(B.wallFinish(s),false);
  const again=load(s);
  assert.ok(B.wallStart(G,again,1,[]));
  const r=load(again).bonds.wall.report;
  assert.equal(r.gate,1);assert.equal(r.rank,3);
  assert.equal(r.frames.reduce((n,f)=>n+f.attack,0),B.siegeStats(G,3).hp);
  assert.equal(r.first,false);assert.equal(r.bonus,0);
  assert.deepEqual(r.newBlades,[]);assert.deepEqual(r.gain,[0,0,0,0]);
  assert.deepEqual(stock(again),before);
});
test('旧版七关战报仍校验奖励、进度和战斗帧',()=>{
  for(const corrupt of [
    j=>j.slain=1,j=>j.cleared=1,j=>j.report.gain[0]++,j=>j.report.newBlades.push(7),
    j=>j.report.bonus=0,j=>j.report.priorFruit=0,j=>j.report.frames[0].wallHP++
  ]){
    const bad=pending();corrupt(bad.bonds.wall);
    assert.throws(()=>load(bad),/仙缘存档无效/);
  }
});
