'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role,completeRaid,key,ui}=require('./game-ui.cjs'),B=G.Bonds;
const reload=s=>G.restore(JSON.stringify(s));
function party(size=5){
  const s=role(80);s.xp=0;s.sect=2;s.known[3]=s.known[5]=5;s.active=[3,5];
  s.paths.style=2;s.paths.mastery[2]=10;
  for(const slot of [1,2]){
    s.equip[slot]=G.makeGear(s,9,slot,4,()=>.5);
    s.equip[slot].forge=12;
  }
  for(const id of [0,2,5,8].slice(0,size-1)){
    B.meet(s,id);Object.assign(s.bonds.people[id],{points:255,chapter:3});
    assert.ok(B.join(s,id));
  }
  return s;
}
test('八位首领的实战和试阵都限三十轮，按原固定属性增强，人数只改变阵容',()=>{
  assert.equal(B.worldRounds,30);
  const hp=[220,180,190,205,195,125,195,190];
  for(const [i,id] of B.worldIds.entries())for(const size of [2,3,4,5]){
    const live=party(size),practice=structuredClone(live);
    assert.ok(B.begin(G,live,0,id));assert.ok(B.begin(G,practice,0,id,0,true));
    const m=live.bonds.raid;
    assert.equal(m.cap,30);assert.equal(m.rules,75);
    assert.equal(m.max,Math.round(B.v65WorldHP(id)*hp[i]/100));
    const oldPower=Math.round(B.v65WorldPower(id)*115/100);
    assert.equal(m.power,Math.round(oldPower*1.25));
    assert.equal(B.worldDefense(id),Math.round(oldPower*.9));
    assert.deepEqual({...m,drill:true},practice.bonds.raid);
    completeRaid(live);completeRaid(practice);
    const trial=practice.bonds.raid;
    for(const field of ['turn','team','teamDamage','hp','moves','tally','status'])
      assert.deepEqual(m[field],trial[field],field);
    assert.equal(B.worldRemaining(live),2);assert.equal(B.worldRemaining(practice),3);
    assert.equal(practice.bonds.medals,0);assert.equal(practice.bonds.shards,0);
    assert.deepEqual(reload(live),live);
  }
});
test('第十六轮至第三十轮每轮读档与连续自动结算逐项一致，天威延续，超时只发一次奖励',()=>{
  let s=party();
  // The two-spell party now falls on round 24. Equip 缠藤咒 to reach the
  // timeout without bypassing any of the six break checks.
  s.known[4]=5;s.active.push(4);
  assert.ok(B.begin(G,s,0,6));
  const direct=structuredClone(s),surges=[];
  const m=direct.bonds.raid;
  for(let turn=1;turn<=30;turn++){
    if(B.surgeAt(s.bonds.raid))surges.push(turn);
    assert.ok(B.turn(G,s));assert.ok(B.turn(G,direct));
    if(turn>=15)s=reload(s);
    assert.deepEqual(s.bonds.raid,m);assert.equal(m.turn,turn);
    if(turn<30)assert.equal(m.status,0);
  }
  assert.deepEqual(surges,[5,9,13,17,21,25,29]);
  assert.deepEqual(m.legend.omens.records.map(r=>r.round),[6,11,15,20,24,28]);
  assert.equal(m.status,2);assert.ok(m.team.some(u=>u.hp));assert.ok(m.hp>0);
  assert.equal(s.bonds.medals,B.prize(m));assert.equal(s.bonds.worldUsed,1);
  assert.equal(B.turn(G,s),false);assert.deepEqual(s,direct);
  s.bonds.raid.status=0;assert.throws(()=>reload(s));
});
test('第 30 轮击败狼王和天龙按胜利结算，最快记录和首胜奖励可恢复',()=>{
  for(const id of [8,6]){
    const s=party();assert.ok(B.begin(G,s,0,id));
    const m=s.bonds.raid;
    delete m.legend.omens; // Jump directly to the payout boundary.
    m.turn=29;m.charge=3;m.hp=1;m.teamDamage=m.team[0].dealt=m.max-1;
    const t=reload(s);assert.ok(B.turn(G,t));const b=t.bonds;
    assert.equal(b.raid.status,1);assert.equal(b.raid.turn,30);
    assert.equal(id===8?b.wolfBest:b.honors[id],30);
    assert.equal(b.raid.first,true);assert.equal(b.medals,B.prize(b.raid));
    assert.deepEqual(reload(t),t);assert.equal(B.turn(G,t),false);
    if(id===8)b.wolfBest=31;else b.honors[id]=31;
    assert.throws(()=>reload(t));
  }
});
test('旧版十五轮战斗沿用其开战数值和次数，下一场才换新规则，混用两版数据不能读档',()=>{
  const s=party();assert.ok(B.begin(G,s,0,6));const m=s.bonds.raid;
  delete m.oath;delete m.legend;m.rules=65;m.cap=15;m.max=m.hp=B.v65WorldHP(6);m.power=B.v65WorldPower(6);
  for(let j=0;j<10;j++)assert.ok(B.turn(G,s));
  const t=reload(s);completeRaid(t);assert.equal(t.bonds.raid.turn,15);
  assert.deepEqual(reload(t),t);assert.equal(B.worldRemaining(t),2);
  t.bonds.raid=null;assert.ok(B.begin(G,t,0,6));assert.equal(t.bonds.raid.cap,30);
  assert.equal(B.worldRemaining(t),1);
  for(const [state,field,value] of [[s,'cap',30],[s,'power',B.worldPower(6)],[t,'cap',15],[t,'rules',65],
    [t,'power',m.power],[t,'max',m.max],[t,'turn',31]]){
    const forged=structuredClone(state);forged.bonds.raid[field]=value;assert.throws(()=>reload(forged));
  }
});
test('旧档游历、大比、切磋、通天塔变阵的上限不变。两种首领确认页均预告三十轮',()=>{
  for(const kind of [1,2,3]){
    const s=party();assert.ok(kind===3?B.begin(G,s,kind,0):require('./legacy-party.cjs')(G,s,kind));assert.equal(s.bonds.raid.cap,10);
    assert.equal(B.worldRemaining(s),3);assert.deepEqual(reload(s),s);
  }
  for(const [k,form] of B.formations.entries()){
    const s=party();s.paths.floor=81;assert.ok(B.begin(G,s,0,form.boss,0,true,k));
    assert.equal(s.bonds.raid.cap,form.cap);assert.equal(B.worldRemaining(s),3);assert.deepEqual(reload(s),s);
  }
  const p=ui({[key]:JSON.stringify(party())});p.click('#worldHome');
  for(const op of ['prep','rehearse']){
    p.click(op,6);
    const preview=p.document.getElementById('popup').textContent;
    assert.match(preview,/限 30 轮/);assert.match(preview,/416,116,194.*268,899/);
    p.click('close');
  }
});
