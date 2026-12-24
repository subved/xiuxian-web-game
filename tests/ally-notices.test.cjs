'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs'),B=G.Bonds;
function party(){
  const s=role(74);
  s.clock+=3600000;
  for(const i of [0,2,5,6,7]){
    assert.ok(B.meet(s,i));
    Object.assign(s.bonds.people[i],{lv:62,points:240,chapter:3});
    if(i!==7)assert.ok(B.join(s,i));
  }
  const b=s.bonds;b.medals=35;s.pills[2]=2;
  b.people[0].need=b.people[7].need=1;
  b.people[2].need=2;b.people[5].lv=61;b.people[6].lv=80;
  return s;
}
function openTeam(s=party()){
  const u=ui({[key]:JSON.stringify(s)});
  u.click('#nav-party');u.click('page',3);
  return {...u,q:sel=>u.document.querySelector(sel)};
}
test('组队只提醒出战队友待援，勋章足够的队友单独标出，瓶颈和疗伤走不同反馈',()=>{
  const {q,click,state}=openTeam();
  const badge=i=>q('.ySlot[data-id="'+i+'"] .yAllyBadge')?.textContent;
  assert.equal(q('.yTeam .allyCount').textContent,'2');
  assert.ok(q('#nav-zones .dot').hidden);
  assert.match(q('#nav-party').getAttribute('aria-label'),/2 位队友待相助/);
  assert.deepEqual([0,2,5,6].map(badge),['瓶颈','负伤','可突破',undefined]);
  assert.match(q('.yTeamDetail .yAllyHelp').textContent,/突破瓶颈.*清心丹.*大乘一重/);
  click('allyAid',100);
  assert.equal(q('.allyCount').textContent,'1');
  assert.equal(badge(0),undefined);
  assert.match(q('#toast.yAllyRise.yAllyMajor').textContent,/沈清霜.*大境突破.*好感 \+30.*合体九重.*大乘一重/s);
  assert.equal(state().bonds.people[0].lv,63);assert.equal(state().pills[2],1);
  click('focusMember',2);
  assert.match(q('.yAllyHelp').textContent,/历练负伤.*只疗伤/);
  click('allyAid',202);
  assert.equal(state().bonds.people[2].lv,62);assert.equal(state().bonds.medals,35);
  assert.equal(state().pills[2],0);assert.equal(badge(2),'可突破');
  assert.equal(q('#toast.yAllyRise'),null);assert.match(q('#toast').textContent,/伤势已愈/);
  assert.equal(q('.yTeam .allyCount'),null);assert.equal(q('#nav-party.allyPending'),null);
  assert.equal(state().bonds.people[7].need,1);assert.deepEqual(G.restore(JSON.stringify(state())),state());
});
test('培养弹窗突破后显示姓名和新旧境界，两种花费独立，疗伤、技能、满级不播放突破',()=>{
  for(const usePill of [true,false]){
    const s=party();s.bonds.medals=100;s.bonds.shards=100;
    const {q,click,state}=openTeam(s);click('upgrade',0);
    assert.match(q('#popup .yAllyHelp').textContent,/清心丹/);
    assert.match(q('#popup [data-a=y-spend][data-id="100"]').textContent,/或用 35 勋章/);
    click(usePill?'allyAid':'spend',100);
    assert.equal(state().bonds.people[0].lv,63);
    assert.equal(state().bonds.medals,usePill?100:65);assert.equal(state().pills[2],usePill?1:2);
    assert.match(q('#popup #insideNote.yAllyMajor').textContent,/合体九重.*大乘一重/s);
    assert.equal(q('#popup .yAllyHelp'),null);
    click('spend',100);
    assert.equal(state().bonds.people[0].lv,64);
    assert.equal(q('#popup #insideNote.yAllyMajor'),null);
    assert.match(q('#popup #insideNote.yAllyRise').textContent,/大乘一重.*大乘二重/s);
    click('spend',0);assert.equal(q('#insideNote.yAllyRise'),null);
    click('#popup .cross');click('focusMember',6);click('upgrade',6);
    assert.ok(q('#popup [data-a=y-spend][data-id="106"]').disabled);
    assert.equal(q('#popup .yAllyHelp'),null);
  }
});
test('没有清心丹时相助按钮禁用，仙缘页面的成功突破同样播放演出',()=>{
  const s=party();s.pills[2]=0;
  const t=openTeam(s);
  assert.ok(t.q('.yAllyHelp button').disabled);assert.match(t.q('.yAllyHelp').textContent,/清心丹不足/);
  t.click('upgrade',0);assert.ok(t.q('#popup .yAllyHelp button').disabled);
  assert.equal(t.state().bonds.people[0].lv,62);
  const p=openTeam();p.click('upgrade',0);p.click('profile',0);p.click('aid',0);
  assert.equal(p.state().pills[2],1);assert.equal(p.state().bonds.people[0].lv,63);
  assert.match(p.q('#toast.yAllyMajor').textContent,/合体九重.*大乘一重/s);
});
function hourly(lv){
  const s=party(),b=s.bonds;
  Object.assign(b.people[0],{lv,need:0,train:900+310*G.realm(lv)-1});
  b.elapsed=B.timeSlice-2000;
  return s;
}
test('打开培养后跨小时出现瓶颈，旧按钮不扣勋章，更新提示后才允许选择',()=>{
  const {q,click,state,step}=openTeam(hourly(62));click('upgrade',0);
  assert.equal(q('#popup .yAllyHelp'),null);
  step(2500);click('spend',100);
  assert.equal(state().bonds.medals,35);assert.equal(state().bonds.people[0].lv,62);
  assert.match(q('#popup').textContent,/突破瓶颈/);
  click('allyAid',100);assert.equal(state().bonds.people[0].lv,63);assert.equal(state().pills[2],1);
});
test('前台自然升重只提示一次，重新读档不回放，离线瓶颈保留提醒',()=>{
  const u=openTeam(hourly(61));u.step(3500);
  assert.match(u.q('#toast.yAllyRise').textContent,/合体八重.*合体九重/s);
  const saved=u.state();assert.equal(saved.bonds.people[0].lv,62);
  const r=openTeam(saved);assert.equal(r.q('.yAllyRise'),null);
  const offline=ui({[key]:JSON.stringify(hourly(62))},undefined,7000);
  assert.ok(offline.document.querySelector('#nav-party.allyPending'));
  assert.equal(offline.document.querySelector('.yAllyRise'),null);
  assert.equal(offline.state().bonds.people[0].need,1);
});
