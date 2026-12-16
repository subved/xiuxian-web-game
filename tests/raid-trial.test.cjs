'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,key,ui,role}=require('./game-ui.cjs'),B=G.Bonds;
const reload=s=>G.restore(JSON.stringify(s));
function party(){
  const s=role(80);s.xp=0;
  for(const id of [0,2,5,7]){
    B.meet(s,id);Object.assign(s.bonds.people[id],{chapter:3,points:200});B.join(s,id);
  }
  return s;
}
test('七位首领共享一次，普通、试炼、绝境仅改变气血与指定机制，免费试阵可续战且无收益',()=>{
  for(let i=0;i<7;i++)for(const d of [0,1,2]){
    const s=party(),ref=structuredClone(s);
    assert.ok(B.begin(G,ref,0,i));
    assert.ok(B.begin(G,s,0,i,d));
    const b=s.bonds,m=b.raid;
    assert.equal(m.max,ref.bonds.raid.max*[1,3,4][d]);assert.equal(m.power,ref.bonds.raid.power);
    while(B.turn(G,s))reload(s);
    assert.ok(m.status);b.raid=null;
    assert.ok(!B.begin(G,s,0,0));const before=structuredClone(s);
    assert.ok(B.begin(G,s,0,i,d,true));const t=reload(s);
    while(B.turn(G,t))reload(t);
    t.bonds.raid=null;assert.deepEqual(t,before);
  }
});
test('试炼第五轮手动合击可抵挡天威，气势与战报可读档，不能篡改倍率',()=>{
  const s=party();B.begin(G,s,0,6,2);
  const m=s.bonds.raid;m.auto=false;
  for(const u of m.team){u.atk=20;u.hp=u.max=10000000;u.def=20}
  while(m.turn<4)B.turn(G,s);
  const t=reload(s);
  assert.ok(B.surgeAt(m));assert.ok(B.turn(G,s,true));B.turn(G,t);
  assert.ok(m.tally.blocked>0&&m.tally.damage>0);
  assert.equal(m.tally.blocked,m.team.reduce((v,u,i)=>v+u.hp-t.bonds.raid.team[i].hp,0));
  assert.deepEqual(reload(s),s);
  m.difficulty=1;assert.throws(()=>reload(s));
});
test('界面试阵不消耗首领次数，试炼实战确认才落档',()=>{
  const p=ui({[key]:JSON.stringify(party())});
  p.click('#nav-bonds');p.click('page',4);p.click('difficulty',1);p.click('rehearse',6);p.click('sim',6);
  assert.ok(p.state().bonds.raid.drill);assert.equal(p.state().bonds.worldDay,-1);
  p.click('quit');p.click('surrender');p.click('finish');p.click('prep',6);p.click('begin',6);
  const b=p.state().bonds;assert.equal(b.raid.difficulty,1);assert.equal(b.worldDay,b.day);
});
