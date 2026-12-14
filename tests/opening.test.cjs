'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../world.js');
const R=G.Road,hour=3600000,minute=60000;
const reload=s=>G.restore(JSON.stringify(s));
test('开局 50 分钟升至炼气六重，12 小时才能筑基，96 小时金丹，100 天满级',()=>{
  assert.deepEqual(R.at.slice(1,10).map(ms=>ms/minute),[.5,2,5,15,40,90,210,420,720]);
  assert.deepEqual(R.ends,[12*hour,...[4,10,18,29,43,60,80,100].map(d=>d*R.day)]);
  for(const grade of G.grades.keys()){
    const s=G.fresh(0,()=>.5);s.fate.grade=grade;
    G.chooseRole(s,'male');
    for(let i=1;i<=8;i++){
      G.advance(s,R.at[i]-1);assert.equal(s.lv,i-1);
      G.advance(s,R.at[i]);assert.equal(s.lv,i);
    }
    G.advance(s,12*hour);assert.ok(G.ready(s));
    assert.ok(G.breakthrough(s,1)); // still needs 青竹林
    assert.equal(s.pills[0],2);
  }
});
test('五宗四品阶都能在 50 分钟在线和 11 小时 10 分钟离线后手动筑基',()=>{
  for(const school of G.schools.keys())for(const grade of G.grades.keys()){
    const s=G.fresh(0,()=>.5);s.fate.grade=grade;
    G.chooseRole(s,'female');G.join(s,school);G.learn(s,G.schoolArts[school][0].id);
    assert.equal(G.start(s,0),'');
    G.advance(s,50*minute,()=>.5);assert.equal(s.lv,5);assert.ok(s.clears[0]);
    const t=reload(s);
    const report=G.advance(t,12*hour-1,()=>.5,{offline:true});
    assert.equal(report.dungeonSpeed,1);assert.equal(t.lv,8);
    const count=t.pills[0];
    assert.match(G.breakthrough(t,1),/周天/);
    G.advance(t,12*hour,()=>.5,{offline:true});
    assert.equal(t.lv,8);assert.ok(G.ready(t));assert.equal(t.pills[0],count);
    assert.equal(G.breakthrough(t,1),'');assert.equal(t.lv,9);
    assert.equal(t.pills[0],count-1);assert.equal(t.speed,3);assert.ok(G.autoDungeon(t));
    assert.ok(G.breakthrough(t,1));assert.equal(t.pills[0],count-1);
  }
});
test('高额修为不绕过 12 小时门槛，离线不会自动扣除聚灵丹',()=>{
  const s=G.fresh(0,()=>.5);G.chooseRole(s,'male');s.clears[0]=1;
  G.gain(s,1e7);G.advance(s,12*hour-1);
  assert.equal(s.lv,8);assert.match(G.breakthrough(s,1),/周天/);
  G.advance(s,24*hour,()=>.5,{offline:true});
  assert.equal(s.lv,8);assert.equal(s.pills[0],2);
  assert.equal(G.breakthrough(s,1),'');assert.ok(s.lv>=9);
});
test('旧版进度等比例保留，已可筑基的旧档无需重新等待，反复读档不重复补偿',()=>{
  for(const [lv,minutes,stored,newMin,newXp] of [[1,.875,15.5,1.25,27],[8,22,211.5,570,9221.5],[8,25,425,720,18445],[8,720,423,720,18443],[9,29,458,900,18006]]){
    const s=G.fresh(0,()=>.5);G.chooseRole(s,'male');s.lv=lv;s.xp=stored;
    s.road.time=minutes*minute;s.clears[0]=1;delete s.road.pace;
    const t=reload(s);
    assert.equal(t.lv,lv);assert.equal(t.road.time,newMin*minute);
    assert.equal(t.xp,newXp);assert.deepEqual(reload(t),t);
    if(minutes===25)assert.equal(G.breakthrough(t,1),'');
  }
  const fresh=G.fresh(0,()=>.5);delete fresh.road.pace;
  assert.equal(reload(fresh).road.time,0);
  const later=G.fresh(0,()=>.5);later.lv=18;later.road.time=2*R.day;
  const old=structuredClone(later);delete old.road.pace;
  later.road.time=4*R.day;
  assert.deepEqual(reload(old),later);
});
