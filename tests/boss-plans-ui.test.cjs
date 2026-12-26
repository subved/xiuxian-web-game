'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui,watchRaid}=require('./game-ui.cjs'),B=G.Bonds;
const slot=s=>({[key]:JSON.stringify(s)});
const get=(p,q)=>p.document.querySelector(q);
const manual=[4,6,1,2];
function hero(){
  const s=role(80);s.clock+=3600000;s.speed=3;G.join(s,0);
  for(const id of [0,2,5,6,1]){
    assert.ok(B.meet(s,id));
    Object.assign(s.bonds.people[id],{points:240,chapter:3});
    if(id!==1){assert.ok(B.join(s,id));assert.ok(B.plan(s,id,manual[s.bonds.party.length-1]))}
  }
  return s;
}
function checkPlan(p,kind,id,auto,root='#sheet'){
  const box=get(p,root+' details.yBossPlan[data-kind="'+kind+'"]');
  assert.ok(box);
  assert.equal(+box.dataset.kind,kind);
  assert.equal(+box.dataset.target,id);
  const selected=box.querySelectorAll('[data-a=y-bossPlan][aria-pressed=true]');
  assert.equal(selected.length,1);
  assert.equal(selected[0].textContent,auto?'按首领布阵':'战术偏好');
  assert.equal(box.querySelector('summary b').textContent,selected[0].textContent);
  const members=[...box.querySelectorAll('.yPlanMembers [data-member]')],s=p.state();
  assert.deepEqual(members.map(el=>+el.dataset.member),s.bonds.party);
  const plans=B.bossPlans(s,kind,id);
  const reason=box.querySelector('.yPlanReason');
  if(auto){assert.ok(reason?.textContent);assert.equal(reason.textContent,B.bossPlanReason(s,kind,id))}
  else assert.equal(reason,null);
  assert.deepEqual(members.map(el=>+el.dataset.plan),plans);
  for(const [i,el] of members.entries()){
    assert.equal(el.textContent,B.roster[s.bonds.party[i]].name+B.strategies[plans[i]]);
  }
  return plans;
}
const pick=(p,id)=>{p.click('worldList');p.click('pickWorld',id)};
const partyPlans=p=>p.state().bonds.raid.team.slice(1).map(u=>u.plan);

test('八位世界首领共用布阵选项，试阵和正式确认可独立切换，点击布阵不自动开战或扣次',()=>{
  const s=hero(),store=slot(s),p=ui(store);
  p.click('#worldHome');pick(p,0);
  assert.deepEqual(checkPlan(p,0,0,false),manual);
  p.click('bossPlan',1);
  assert.deepEqual(checkPlan(p,0,0,true),[1,1,1,1]);
  for(const id of B.worldIds){
    pick(p,id);
    const plans=checkPlan(p,0,id,true);
    if(id===4)assert.equal(plans.filter(k=>k===5).length,1);
    if(id===8)assert.equal(plans.filter(k=>k===3).length,1);
    assert.equal(p.state().bonds.raid,null);
    assert.equal(B.worldRemaining(p.state()),B.worldLimit);
  }
  pick(p,4);p.click('rehearse',4);
  checkPlan(p,0,4,true,'#popup');
  const preview=()=>get(p,'#popup details.yBossPlan');
  assert.ok(!preview().hasAttribute('open'));
  const order=preview().querySelector('.yOrderPreview').textContent;
  preview().setAttribute('open','');
  p.click('bossPlan',0);
  assert.ok(get(p,'#popup').open);
  assert.ok(preview().hasAttribute('open'));
  assert.equal(preview().querySelector('.yOrderPreview').textContent,order);
  assert.deepEqual(checkPlan(p,0,4,false,'#popup'),manual);
  checkPlan(p,0,4,false);
  p.click('bossPlan',1);
  const expected=checkPlan(p,0,4,true,'#popup');
  assert.equal(p.state().bonds.raid,null);
  p.click('sim',4);
  assert.ok(p.state().bonds.raid.drill);
  assert.deepEqual(partyPlans(p),expected);
  watchRaid(p);p.click('finish');
  assert.equal(B.worldRemaining(p.state()),B.worldLimit);
  p.click('prep',4);p.click('bossPlan',0);
  assert.deepEqual(checkPlan(p,0,4,false,'#popup'),manual);
  assert.equal(p.state().bonds.raid,null);
  assert.equal(B.worldRemaining(p.state()),B.worldLimit);
  p.click('begin',4);
  assert.deepEqual(partyPlans(p),manual);
  assert.equal(B.worldRemaining(p.state()),B.worldLimit-1);
  assert.deepEqual(p.state().bonds.strategy,s.bonds.strategy);
});

test('七宿和世界分开记忆，仙盟换人、换位、调战术均实时更新预览，个人偏好不被覆盖',()=>{
  const s=hero(),store=slot(s),p=ui(store),today=B.huntInfo(s).id;
  p.click('#worldHome');p.click('bossPlan',1);
  const world=+get(p,'.yWorld').dataset.boss;
  p.click('#nav-party');p.click('starHunt',8);
  assert.deepEqual(checkPlan(p,4,today,false),manual);
  p.click('bossPlan',41);
  for(const [id] of B.stars.entries()){
    p.click('starView',id);
    const plans=checkPlan(p,4,id,true);
    if(id===1)assert.equal(plans.filter(k=>k===5).length,1);
    if(id===4)assert.equal(plans.filter(k=>k===1).length,1);
    assert.equal(p.state().bonds.raid,null);
  }
  const preview=today===4?1:4;
  p.click('starView',preview);
  p.click('#sheet .yStarScroll [data-a=y-page]');
  checkPlan(p,4,preview,true);
  p.click('focusMember',5);p.click('swapMember',5);p.click('replaceMember',1);
  p.click('up',1);checkPlan(p,4,preview,true);
  p.click('upgrade',1);p.click('strat',13);p.click('#popup .cross');
  assert.equal(p.state().bonds.strategy[1],3);
  checkPlan(p,4,preview,true);
  p.click('bossPlan',40);
  assert.deepEqual(checkPlan(p,4,preview,false),[4,3,6,2]);
  assert.equal(get(p,'.yTeam').querySelectorAll('details.yBossPlan').length,2);
  p.click('bossPlan',0);checkPlan(p,0,world,false);
  p.click('bossPlan',41);checkPlan(p,4,preview,true);
  assert.equal(get(p,'.yTeam').querySelectorAll('details.yBossPlan[open]').length,2);
  p.click('#sheet .yTeamBack');
  checkPlan(p,4,preview,true);
  const q=ui(store);
  q.click('#worldHome');assert.equal(B.usesBossPlan(q.state(),0),false);
  q.click('#nav-party');q.click('starHunt',8);const expected=checkPlan(q,4,today,true);
  q.click('starStart',today);
  assert.deepEqual(partyPlans(q),expected);
  assert.equal(B.worldRemaining(q.state()),B.worldLimit);
});

test('已锁定战术不会随下场布阵改变，续战战况也保留开战时的队员战术',()=>{
  const s=hero(),store=slot(s),p=ui(store);
  p.click('#worldHome');pick(p,4);p.click('bossPlan',1);
  p.click('prep',4);p.click('begin',4);
  const raid=p.state().bonds.raid;
  p.click('page',4);p.click('bossPlan',0);
  assert.match(get(p,'.yBossPlan').textContent,/下场生效/);
  assert.deepEqual(checkPlan(p,0,4,false),manual);
  assert.deepEqual(p.state().bonds.raid,raid);
  const q=ui(store);q.click('#worldHome');q.click('details');
  const book=get(q,'#popup').textContent;
  for(const u of raid.team.slice(1))assert.ok(book.includes(B.roster[u.id].name+' · '+B.strategies[u.plan]));
  assert.deepEqual(q.state().bonds.raid,raid);
});

test('布阵及个人战术写入失败时立即回滚，下一次成功写档也不带入未保存的选择',()=>{
  const s=hero(),store=slot(s);let writable=true;
  const p=ui(store,k=>k!==key||writable);
  p.click('#worldHome');pick(p,4);p.click('bossPlan',1);p.click('prep',4);
  writable=false;p.click('bossPlan',0);
  assert.match(get(p,'#popup').textContent,/存档写入失败/);
  checkPlan(p,0,4,true,'#popup');
  p.click('page',3);checkPlan(p,0,4,true);
  p.click('upgrade',0);p.click('strat',5);p.click('#popup .cross');
  writable=true;p.click('page',4);
  assert.equal(B.usesBossPlan(p.state(),0),true);
  assert.deepEqual(p.state().bonds.strategy,s.bonds.strategy);
  assert.equal(p.state().bonds.raid,null);
  assert.equal(B.worldRemaining(p.state()),B.worldLimit);
});

test('旧版 70 世界首领续战沿用原面板和常速，秘境三倍速不影响其行动间隔',()=>{
  const s=hero();assert.ok(B.begin(G,s,0,6));
  const m=s.bonds.raid;
  delete m.oath;delete m.legend;m.rules=70;m.power=B.v74WorldPower(6);
  const p=ui(slot(s));p.click('#worldHome');
  assert.ok(get(p,'#allianceStage'));
  assert.equal(get(p,'.yBossScreen,[data-a=y-fast],[data-a=y-pace]'),null);
  assert.equal(p.state().speed,3);
  p.step(1700);assert.equal(p.state().bonds.raid.turn,1);
  p.step(500);assert.equal(p.state().bonds.raid.turn,1);
  p.step(750);assert.equal(p.state().bonds.raid.turn,2);
});

test('七宿战况显示正在生效的变招及其提示，旧局仍显示原招式',()=>{
  for(const legacy of [false,true]){
    const s=hero();
    const day=Array.from({length:7},(_,i)=>20003+i).find(d=>B.huntId(d)===0);
    s.clock=day*B.day;B.tick(s,0);assert.ok(B.begin(G,s,4,0));
    const m=s.bonds.raid;
    if(legacy){delete m.legend;delete m.oath}
    else{m.turn=3;m.legend.phase=1;m.hunt.breaks=1;m.hunt.exposed=true}
    const p=ui(slot(s));p.click('#nav-party');p.click('page',3);p.click('#nav-party');p.click('starHunt',8);p.click('details');
    const expected=legacy?B.stars[0].move:B.bossTell(m).name;
    assert.ok(get(p,'#popup').textContent.includes(expected+' · '+B.huntHint(m)));
  }
});

test('魔尊完整奖励表标明自损和满额输出示例，确认和试阵不再重复显示奖励',()=>{
  const p=ui(slot(hero()));p.click('#worldHome');pick(p,3);
  const full=B.worldLoot(3,100,100,true),less=B.worldLoot(3,95,100,true);
  assert.equal(full.ore,less.ore);
  assert.ok(full.medals>less.medals&&full.shards>less.shards);
  p.click('rewardList',3);
  const table=get(p,'#popup .yLootTable');
  assert.match(table.textContent,/幽冥领域.*自损不计入全队累计伤害.*击败.*满额输出.*勋章和残页按实际输出结算/);
  const last=table.querySelector('tbody tr:last-child');
  assert.deepEqual([...last.children].slice(-2).map(el=>+el.textContent),[full.medals,full.shards]);
  p.click('#popup .cross');
  for(const action of ['prep','rehearse']){
    p.click(action,3);
    assert.equal(get(p,'#popup .yLootTable,#popup .yForgeGoal'),null);
    p.click('#popup .cross');
  }
  pick(p,4);p.click('rewardList',4);
  assert.doesNotMatch(get(p,'#popup .yLootTable').textContent,/幽冥领域/);
});
