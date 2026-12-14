'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),G=require('../world.js');
const half=()=>.5,reload=s=>G.restore(JSON.stringify(s));
const legacy=[
  [[32,33,34,1,0,35],[3]],
  [[36,3,37,38,4,39],[3,5]],
  [[40,6,41,42,7,8,43],[3,6]],
  [[44,45,9,3,10,46,47],[3,6]],
  [[48,49,50,52,54,12,51,5],[3,7]],
  [[24,61,25,48,59,51,60,13],[3,7]],
  [[16,17,18,53,45,10,50,11,19],[3,6,8]],
  [[56,20,21,57,17,22,11,58,23],[3,6,8]],
  [[54,52,55,53,61,26,18,60,14,2],[3,6,9]],
  [[28,29,30,63,59,62,60,27,26,58,15,31],[3,6,8,11]]
];
function enter(z,tier=0){
  const s=G.fresh(0,half);G.chooseRole(s,'male','无尘');
  s.lv=G.zones[z].lv;s.road.time=G.Road.at[s.lv];s.clears.fill(2);s.paths.depths.fill(3);
  assert.equal(G.start(s,z,tier),'');return s;
}
test('旧十境所有 82 处战斗及战果按妖兽续接，保留精英特性和冷却，二次读取不再迁移',()=>{
  for(const [z,[old,elite]] of legacy.entries()){
    assert.deepEqual(G.zones[z].originalMobs,old);
    for(const [w,id] of old.entries()){
      const s=enter(z,2),b=s.run;
      delete s.routeVersion;
      b.w=w;b.enemy=8;b.cd[3]=2;b.turn=3;b.round=15;b.reward.stones=17;
      if(elite.includes(w+1))b.mutation=4;
      if(w===old.length-1)b.rage=true;
      const t=reload(s);
      assert.equal(t.routeVersion,2);assert.equal(G.foe(t.run).id,id);
      assert.equal(G.elite(z,t.run.w),elite.includes(w+1));
      assert.equal(t.run.mutation,b.mutation);assert.equal(t.run.rage,b.rage);
      assert.deepEqual(t.run.cd,b.cd);assert.deepEqual(t.run.reward,b.reward);
      assert.deepEqual(reload(t),t);
      G.finish(s,'leave');
      const r=reload(s);
      assert.equal(G.zones[z].mobs[r.result.w],id);assert.deepEqual(reload(r),r);
    }
  }
});
test('旧路线残血按气血比例换算，连战等待不重复掉宝，非法版本和越界节点拒绝读取',()=>{
  const s=enter(0);delete s.routeVersion;s.run.enemy=27;
  assert.equal(reload(s).run.enemy,Math.round(G.monster(0,0).hp*27/53));
  assert.throws(()=>reload({...s,routeVersion:99}));
  s.run.w=6;assert.throws(()=>reload(s));
  s.run.w=5;s.run.enemy=0;s.run.wins=1;s.run.between=1;
  const t=reload(s);assert.equal(G.pendingResult(t.run),'win');
  assert.equal(t.run.w,10);G.beat(t,half);assert.equal(t.run.w,0);
  assert.equal(t.clears[0],2);assert.equal(t.kills,0);assert.equal(t.run.wins,1);
  s.run.hp=0;s.run.enemy=21;
  const lost=reload(s);assert.equal(G.pendingResult(lost.run),'loss');
  G.beat(lost,half);assert.equal(lost.run.w,0);assert.equal(lost.run.hp,G.stats(lost).hp);
});
test('旧版通天塔仍使用原来的守关者，旧战斗可续打',()=>{
  const s=G.fresh(0,half);G.chooseRole(s,'male','云归');s.clears.fill(1);
  for(let n=1;n<=G.X.maxFloor;n++){
    const z=G.X.towerZone(n),pool=legacy[z][0];
    const expected=n%5===0||n===G.X.maxFloor?pool.at(-1):pool[(n-1)%(pool.length-1)];
    assert.equal(G.X.guardian(n).id,expected);
  }
  s.paths.floor=13;assert.equal(G.startTower(s),'');
  const id=G.foe(s.run).id;s.run.w=legacy[s.run.z][0].length-1;delete s.routeVersion;
  const t=reload(s);assert.equal(G.foe(t.run).id,id);assert.ok(G.isBoss(t.run));
});
test('四种新增招式实际结算穿甲、延迟、汲取与雷伤',()=>{
  for(const [z,id,mul,pierce,dot,drain,delay] of [
    [2,78,1.35,.2,0,0,0],[0,68,.95,.25,0,0,1],
    [6,98,.9,0,.02,.08,0],[9,111,1.4,0,.03,0,0]
  ]){
    const s=enter(z),b=s.run;b.w=G.zones[z].mobs.indexOf(id);
    const m=G.foe(b),p=G.stats(s);b.enemy=m.hp;b.cd[0]=3;
    if(G.elite(z,b.w))b.turn=2;
    const r=G.beat(s,half);
    assert.equal(r.counter,G.monsterSkills[id][0]);
    assert.equal(r.incoming,Math.max(1,Math.round(m.atk*mul-p.def*(1-pierce)))+Math.round(p.hp*dot));
    assert.equal(b.cd[0],2+delay);
    assert.equal(b.enemy,Math.min(m.hp,m.hp-r.damage+Math.round(m.hp*drain)));
  }
});
test('十境材料概率分别按精英和首领判定，所有难度均保留首通保底',()=>{
  const rates=[.32,.32,.30,.30,.28,.28,.27,.27,.25,.23];
  for(const z of G.zones){
    assert.equal(z.bossMaterials,rates[z.i]/3);
    const s=enter(z.i),b=s.run;
    for(const w of [z.elites[0]-1,z.mobs.length-1]){
      b.w=w;const rate=G.isBoss(b)?z.bossMaterials:.2/3,id=z.mobs[w];
      assert.equal(G.X.drops(s,b,id,()=>rate),false);
      assert.equal(G.X.drops(s,b,id,()=>rate-1e-6),true);
      assert.equal(G.X.drops(s,b,id,()=>.999,true),true);
    }
  }
});
