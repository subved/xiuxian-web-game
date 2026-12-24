'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../world.js'),B=G.Bonds,half=()=>.5;
const reload=s=>G.restore(JSON.stringify(s));
function party(lv=17){
  const s=G.fresh(Date.UTC(2024,0,1),half);
  G.chooseRole(s,'female','清宁');s.auto=false;s.lv=lv;s.xp=0;
  assert.ok(B.meet(s,0));
  Object.assign(s.bonds.people[0],{points:240,chapter:3});
  assert.ok(B.join(s,0));
  s.bonds.medals=30;s.pills[2]=2;
  return s;
}
function advance(s,hours){
  G.advance(s,s.clock+hours*B.timeSlice,half,{offline:true});
}
function stalled(){
  const s=party(),p=s.bonds.people[0];
  p.train=1210-B.roster[0].apt+7;
  advance(s,1);
  assert.deepEqual([p.lv,p.need,p.train],[17,1,7]);
  return reload(s);
}

test('道友小时修炼与整段离线一致，负伤停修，疗伤后继续修炼而不直接突破',()=>{
  const s=party(16),t=reload(s);
  for(let i=0;i<20;i++)advance(s,1);
  advance(t,20);
  const p=t.bonds.people[0];
  assert.deepEqual(p,s.bonds.people[0]);
  assert.deepEqual([p.lv,p.need],[17,2]);
  const train=p.train;
  advance(t,3);assert.equal(p.train,train);
  assert.ok(B.aid(t,0));assert.equal(B.aid(t,0),false);
  assert.deepEqual([p.lv,p.need,p.train,p.points,t.pills[2],t.bonds.medals],[17,0,train,270,1,30]);
  assert.equal(t.bonds.mail.some(m=>m.kind===8),false);
  advance(t,1);assert.equal(p.train,train+B.roster[0].apt);
  assert.deepEqual(reload(t),t);
});

test('已到突破瓶颈的旧档，清心丹只扣一次、境界只升一重，勋章不变',()=>{
  const s=stalled(),p=s.bonds.people[0];
  advance(s,5);assert.deepEqual([p.lv,p.need,p.train],[17,1,7]);
  s.pills[2]=0;
  const before=structuredClone(s);
  assert.equal(B.aid(s,0),false);assert.deepEqual(s,before);
  s.pills[2]=2;assert.ok(B.aid(s,0));
  assert.deepEqual([p.lv,p.need,p.train,p.points,s.pills[2],s.bonds.medals],[18,0,7,270,1,30]);
  assert.equal(s.bonds.mail.filter(m=>m.kind===8&&m.from===0).length,1);
  const copy=reload(s);assert.equal(B.aid(copy,0),false);assert.deepEqual(copy,s);
});

test('主动突破可解除瓶颈或负伤，按原境界扣勋章，未同时消耗清心丹或发相助奖励',()=>{
  const hurt=party(16);advance(hurt,20);assert.equal(hurt.bonds.people[0].need,2);
  for(const s of [stalled(),reload(hurt)]){
    const b=s.bonds,p=b.people[0],cost=B.levelPrice(p.lv),train=p.train;
    b.medals=cost-1;
    const before=structuredClone(s);
    assert.equal(B.spend(s,1,0),false);assert.deepEqual(s,before);
    b.medals++;assert.ok(B.spend(s,1,0));
    assert.deepEqual([p.lv,p.need,p.train,p.points,s.pills[2],b.medals],[18,0,train,240,2,0]);
    assert.deepEqual(b.mail,before.bonds.mail);
    const copy=reload(s);
    assert.equal(B.aid(copy,0),false);assert.equal(B.spend(copy,1,0),false);
    assert.deepEqual(copy,s);
  }
});

test('渡劫九重不能继续突破，负伤仍可单独疗伤',()=>{
  const s=party(80),p=s.bonds.people[0];s.bonds.medals=100;
  advance(s,20);assert.equal(p.need,2);
  const before=structuredClone(s);
  assert.equal(B.spend(s,1,0),false);assert.deepEqual(s,before);
  assert.ok(B.aid(s,0));
  assert.deepEqual([p.lv,p.need,s.pills[2],s.bonds.medals],[80,0,1,100]);
  assert.deepEqual(reload(s),s);
});
