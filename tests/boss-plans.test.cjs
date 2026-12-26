'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
function make(ids=[0,2,5,7],day=20003){
  const s=role(80);s.clock=B.day*day;s.xp=0;s.clears.fill(1);
  B.bonds(s);
  for(const i of ids){
    if(!s.bonds.people[i])assert.ok(B.meet(s,i));
    Object.assign(s.bonds.people[i],{points:800,chapter:3});assert.ok(B.join(s,i));
    assert.ok(B.plan(s,i,6));
  }
  B.tick(s,0);return s;
}
const loaded=s=>G.restore(JSON.stringify(s));
const team=s=>s.bonds.raid.team.slice(1).map(u=>u.plan);
test('战术偏好保持原值，两类自动布阵分开保存，旧档与空队不会被预览修改',()=>{
  const unbound=role(80);delete unbound.bonds;
  assert.deepEqual(B.bossPlans(unbound,0,8),[]);assert.equal(unbound.bonds,undefined);
  const s=make(),before=structuredClone(s.bonds);
  assert.deepEqual(loaded(s).bonds,before);
  for(const k of [0,4]){
    assert.equal(B.usesBossPlan(s,k),false);
    assert.deepEqual(B.bossPlans(s,k,0),[6,6,6,6]);
  }
  for(const k of [-1,1,2,3,5,'0'])assert.equal(B.setBossPlan(s,k,true),false);
  assert.equal(B.setBossPlan(s,0,1),false);
  assert.deepEqual(s.bonds,before);
  assert.ok(B.setBossPlan(s,0,true));
  assert.equal(B.usesBossPlan(loaded(s),0),true);assert.equal(B.usesBossPlan(s,4),false);
  assert.deepEqual(B.bossPlans(s,0,7),[6,6,6,6]);
  assert.ok(B.setBossPlan(s,4,true));
  const both=loaded(s);
  assert.deepEqual(both.bonds.strategy,before.strategy);
  assert.equal(B.usesBossPlan(both,4),true);
  assert.ok(B.setBossPlan(both,0,false));assert.equal(B.usesBossPlan(both,4),true);
  assert.ok(B.setBossPlan(both,4,false));assert.deepEqual(both.bonds,before);
  for(const v of [0,4,-1,2.5,null,'1',true,{},[]]){
    const bad=structuredClone(s);bad.bonds.autoPlans=v;assert.equal(B.validate(bad),false);
  }
});
test('八位世界首领的免费试阵和实战采用同一战术，保留手动偏好和扣次规则',()=>{
  const all=[0,0,0,0];
  const wanted={8:[0,0,0,3],0:[1,1,1,1],1:all,2:all,3:all,4:[5,0,0,0],5:[0,0,0,3],6:all};
  for(const id of B.worldIds)for(const drill of [true,false]){
    const s=make();assert.ok(B.setBossPlan(s,0,true));const original=structuredClone(s.bonds);
    assert.deepEqual(B.bossPlans(s,0,id),wanted[id]);assert.deepEqual(s.bonds,original);
    assert.ok(B.begin(G,s,0,id,0,drill));assert.deepEqual(team(s),wanted[id]);assert.deepEqual(team(loaded(s)),wanted[id]);
    assert.deepEqual(s.bonds.strategy,original.strategy);assert.equal(B.worldRemaining(s),drill?3:2);
  }
});
test('两周七宿预览、入场和跨日续战使用同一组队战术，调整偏好从下一场生效',()=>{
  const all=[0,0,0,0],wanted=[all,[5,0,0,0],[0,0,0,3],all,[1,0,0,0],[0,0,0,3],all];
  for(let day=20003;day<20017;day++){
    const s=make(undefined,day),id=B.huntId(day);
    assert.ok(B.setBossPlan(s,4,true));assert.deepEqual(B.bossPlans(s,4,id),wanted[id]);
    assert.ok(B.begin(G,s,4,id));assert.deepEqual(team(s),wanted[id]);
    const same=structuredClone(s);assert.ok(B.setBossPlan(s,4,false));assert.ok(B.plan(s,0,3));
    s.clock+=B.day;B.tick(s,0);same.clock+=B.day;B.tick(same,0);
    const copy=loaded(s);assert.deepEqual(team(copy),wanted[id]);
    while(B.turn(G,copy))assert.ok(B.turn(G,same));
    assert.deepEqual(copy.bonds.raid,same.bonds.raid);assert.equal(copy.bonds.raid.when,day);
    copy.bonds.raid=null;
    assert.ok(B.begin(G,copy,4,B.huntId(day+1)));assert.deepEqual(team(copy),[3,6,6,6]);
    assert.equal(B.worldRemaining(copy),3);
  }
});
test('二至五人按身法、定位和人数选人，树皇小队只派一人断根，通天塔不套用',()=>{
  for(const [ids,root,guard,shield] of [
    [[0],[1],[3],[5]],
    [[0,1],[1,0],[3,0],[5,0]],
    [[5,2,7],[1,0,0],[0,0,3],[5,0,0]],
    [[5,2,7,0],[1,1,1,1],[0,0,3,0],[0,0,0,5]]
  ]){
    const s=make(ids);B.setBossPlan(s,0,true);B.setBossPlan(s,4,true);
    assert.deepEqual(B.bossPlans(s,0,0),root);
    assert.deepEqual(B.bossPlans(s,0,8),guard);
    assert.deepEqual(B.bossPlans(s,4,1),shield);
    assert.ok(B.begin(G,s,0,8));assert.deepEqual(team(s),B.bossPlans(s,0,8));
  }
  const s=make();B.setBossPlan(s,0,true);s.paths.floor=81;
  assert.ok(B.begin(G,s,0,B.formations[0].boss,0,true,0));
  assert.deepEqual(team(s),[6,6,6,6]);assert.equal(s.bonds.raid.oath,undefined);
});
test('可以换位与换人，自动布阵即时重算，返回手动时偏好跟随道友',()=>{
  const s=make([0,1,7]);B.setBossPlan(s,0,true);
  assert.deepEqual(B.bossPlans(s,0,4),[5,0,0]);
  B.plan(s,1,4);B.join(s,0);B.join(s,0);
  assert.deepEqual(B.bossPlans(s,0,4),[5,0,0]);
  assert.deepEqual(B.bossPlans(s,0,8),[0,3,0]);
  B.join(s,7);B.meet(s,5);Object.assign(s.bonds.people[5],{points:800,chapter:3});B.join(s,5);
  assert.deepEqual(B.bossPlans(s,0,8),[0,0,3]);
  B.setBossPlan(s,0,false);assert.deepEqual(B.bossPlans(s,0,8),[4,6,0]);
});
test('亢金龙与尾火虎由先手阵修护危，少阵修时退回体修，绝不误报护住点名目标',()=>{
  const s=make([5,0,7]);
  assert.equal(B.bossPlanReason(s,4,2),'');
  assert.ok(B.setBossPlan(s,4,true));
  for(const id of [2,5]){
    assert.deepEqual(B.bossPlans(s,4,id),[0,0,3]);
    assert.match(B.bossPlanReason(s,4,id),/谢听澜.*护卫危者.*先手/);
  }
  assert.match(B.bossPlanReason(s,4,2),/累计输出最高者.*气血比例/);
  assert.match(B.bossPlanReason(s,4,5),/火浪后有效治疗/);
  assert.ok(B.join(s,7));
  assert.deepEqual(B.bossPlans(s,4,2),[3,0]);
  assert.match(B.bossPlanReason(s,4,2),/秦岳.*护卫危者.*后手/);
  assert.ok(B.setBossPlan(s,4,false));
  assert.deepEqual(B.bossPlans(s,4,2),[6,6]);
  assert.equal(B.bossPlanReason(s,4,2),'');
});
test('出手条件缺少先手时提示换人，破盾优先保留输出专属，所有依据均只读',()=>{
  const s=make([2,5]);
  B.setBossPlan(s,0,true);B.setBossPlan(s,4,true);
  const before=structuredClone(s);
  for(const id of [0,3])assert.match(B.bossPlanReason(s,4,id),/缺少先手/);
  for(const [k,ids] of [[0,B.worldIds],[4,B.stars.keys()]]){
    for(const id of ids)assert.ok(B.bossPlanReason(s,k,id));
    for(const id of [-1,7,1.5,'2',NaN])assert.equal(B.bossPlanReason(s,k,id),'');
  }
  assert.equal(B.bossPlanReason(s,2,0),'');
  assert.deepEqual(s,before);
  assert.ok(B.meet(s,6));Object.assign(s.bonds.people[6],{points:800,chapter:3});
  assert.ok(B.join(s,6));
  assert.match(B.bossPlanReason(s,4,0),/洛凝月.*先于/);
  assert.ok(B.meet(s,11));Object.assign(s.bonds.people[11],{points:800,chapter:3});
  assert.ok(B.join(s,11));
  assert.deepEqual(B.bossPlans(s,0,4),[0,0,0,5]);
  assert.match(B.bossPlanReason(s,0,4),/宁无心.*破盾留招/);
});
