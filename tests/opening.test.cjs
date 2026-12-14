'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../world.js');
const R=G.Road;
test('炼气九段与筑基期的两个短周天能在首个 50 分钟内体验',()=>{
  assert.deepEqual(R.at.slice(1,12).map(ms=>ms/1000),[30,75,150,270,420,600,840,1140,1500,1980,2700]);
  assert.deepEqual(R.ends,[1500000,...[2,7,16,28,43,60,79,100].map(d=>d*R.day)]);
  for(const school of G.schools.keys())for(const grade of G.grades.keys()){
    const s=G.fresh(0,()=>.5);s.fate.grade=grade;
    G.chooseRole(s,'female');G.join(s,school);G.learn(s,G.schoolArts[school][0].id);
    assert.equal(G.start(s,0),'');
    G.advance(s,29999,()=>.5);assert.equal(s.lv,0);
    G.advance(s,30000,()=>.5);assert.equal(s.lv,1);
    G.advance(s,1499999,()=>.5);assert.equal(s.lv,8);
    assert.ok(G.breakthrough(s,1));
    G.advance(s,30*60000,()=>.5);
    assert.equal(s.lv,8);assert.ok(G.ready(s));assert.ok(s.clears[0]);
    const count=s.pills[0];
    assert.equal(G.breakthrough(s,1),'');assert.equal(s.pills[0],count-1);
    G.advance(s,50*60000,()=>.5);
    assert.ok(s.lv>=10&&s.lv<=11);assert.ok(G.autoDungeon(s));
  }
});
test('同一角色在 11.16 的累计周天和每重修为门槛均不高于 11.15',()=>{
  const oldMinutes=[10,20,40,80,120,180,240,320,430],oldDays=[1,3,6,8,11,14,17,19,21];
  let total=0;
  for(let lv=0;lv<G.MAX;lv++){
    const r=G.realm(lv),ms=r?oldDays[r]*R.day/(r===8?8:9):oldMinutes[lv]*60000;
    const previous=Math.round(ms/1000*R.baseRate(lv)*(1.8+r*.1));
    total+=ms;
    assert.ok(R.at[lv+1]<=total);
    assert.ok(G.need(lv)<=previous);
    if(lv>=27)assert.equal(G.need(lv),previous);
    if(lv>=53)assert.equal(R.at[lv+1],total);
  }
});
test('旧档带来的进度可补升小境界，保留已攒修为并在九重等手动突破',()=>{
  const s=G.fresh(0,()=>.5);
  G.chooseRole(s,'male');s.lv=2;s.xp=2500;s.road.time=50*60000;
  s.clears[0]=1;
  const t=G.restore(JSON.stringify(s));
  assert.deepEqual(t,s);
  G.advance(t,100,()=>.5);
  assert.equal(t.lv,8);assert.ok(G.ready(t));assert.equal(t.pills[0],2);
  const spent=Array.from({length:6},(_,i)=>G.need(i+2)).reduce((a,b)=>a+b);
  assert.ok(Math.abs(t.xp-(s.xp-spent))<1);
  assert.deepEqual(G.restore(JSON.stringify(t)),t);
  assert.equal(G.breakthrough(t,1),'');assert.equal(t.pills[0],1);
  assert.ok(G.breakthrough(t,1));assert.equal(t.pills[0],1);
});
