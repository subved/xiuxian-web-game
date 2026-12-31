'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {completeRaid,G,start,role,key,ui}=require('./game-ui.cjs'),B=G.Bonds;
const restore=s=>G.restore(JSON.stringify(s));
function prepare(s,id,points=850){
  s.romanceTarget='any';
  const meeting=B.meetingFor(id);if(meeting)s.clears[meeting.zone]=1;
  if(!s.bonds?.people[id])assert.ok(B.meet(s,id));
  const p=s.bonds.people[id];Object.assign(p,{chapter:8,points,ending:1});
  assert.ok(B.vow(s,id,0));
  if(!s.bonds.gifts[5])assert.ok(B.craft(s,5));
  assert.ok(B.vow(s,id,1));
}
function marry(s,id,points){
  prepare(s,id,points);assert.ok(B.vow(s,id,2));
}
function days(s,k){
  for(let day=0;day<k;day++)G.advance(s,s.clock+B.day,()=>.5,{offline:true});
}
test('同一存档可与全名录结缘，仍按人校验条件，不可重复立誓或重复收礼',()=>{
  const s=role(80);s.romanceTarget='any';
  for(const {id} of B.roster){
    if(id)assert.ok(B.craft(s,5));
    const before=s.bonds?.gifts[5]??1;
    const meeting=B.meetingFor(id);if(meeting)s.clears[meeting.zone]=1;
    assert.ok(B.meet(s,id));
    const p=s.bonds.people[id];p.points=800;p.chapter=6;
    assert.equal(B.vow(s,id,0),false);
    if(id!==B.bambooId){
      p.chapter=7;assert.ok(B.vow(s,id,0));assert.equal(B.vow(s,id,2),false);
      assert.ok(B.vow(s,id,1));assert.equal(B.vow(s,id,2),false);
    }
    p.chapter=8;p.points=799;assert.equal(B.vow(s,id,2),false);
    p.points=800;assert.ok(B.vow(s,id,2));
    const after=structuredClone(s.bonds);
    for(const k of [0,1,2])assert.equal(B.vow(s,id,k),false);
    assert.deepEqual(s.bonds,after);
    assert.equal(s.bonds.gifts[5],before-Number(id!==B.bambooId));
  }
  const b=restore(s).bonds;
  assert.equal(b.partners.length,B.roster.length);
  assert.equal(B.bonus(s),3);
  for(const {id,lines} of B.roster){
    assert.ok(B.marriage(b,id));
    assert.equal(B.relationText(s,id),lines[3]);
    assert.ok(B.act(s,id,9));assert.ok(B.act(s,id,10));
    assert.equal(B.act(s,id,9),null);assert.equal(B.act(s,id,10),null);
  }
  assert.equal(s.crafted,B.roster.reduce((sum,{id})=>sum+1+Number((b.day+id)%4===0),0));
  assert.equal(restore(s).bonds.partners.length,B.roster.length);
});
test('约会、共忆、花笺、信物、景致和双修独立存档，仅解除指定关系，重新结缘不继承旧奖励',()=>{
  const s=role(80),b=B.bonds(s);
  marry(s,0,1000);days(s,3);marry(s,2,1000);
  const first=B.marriage(b,0),second=B.marriage(b,2);
  assert.equal(second.wedding-first.wedding,B.day*3);
  B.household(s,3,0);assert.equal(first.home,2);assert.equal(second.home,0);
  assert.ok(B.act(s,0,8));assert.equal(first.petals,1);assert.equal(second.petals,0);
  days(s,4);assert.equal(B.household(s,5,2),false);
  assert.ok(B.household(s,5,0));assert.equal(B.household(s,5,0),false);
  assert.equal(first.petals,3);assert.equal(B.household(s,4,2),false);
  assert.ok(B.household(s,4,0));assert.equal(first.petals,1);assert.equal(first.pledge,1);
  days(s,3);assert.ok(B.household(s,5,2));B.household(s,0,2);
  const old=structuredClone(second),person=structuredClone(b.people[2]);
  assert.ok(B.vow(s,0,3));assert.equal(B.vow(s,0,3),false);
  assert.equal(b.partner,2);assert.deepEqual(B.marriage(b),old);assert.deepEqual(b.people[2],person);
  assert.equal(b.people[0].points,850);assert.equal(b.people[0].ending,3);
  assert.equal(B.act(s,0,10),null);assert.equal(B.household(s,5,0),false);
  assert.equal(B.selectPartner(s,0),false);
  assert.ok(B.craft(s,5));for(let k=0;k<=2;k++)assert.ok(B.vow(s,0,k));
  assert.equal(B.marriage(b,0).wedding,s.clock);assert.equal(B.marriage(b,0).pledge,0);
  assert.equal(B.marriage(b,0).petals,0);assert.equal(B.household(s,5,0),false);
  assert.deepEqual(B.marriage(restore(s).bonds,2),old);
  assert.ok(B.vow(s,0,3));assert.equal(b.partner,2);
  assert.ok(B.vow(s,2,3));assert.equal(b.partner,-1);assert.equal(B.bonus(s),0);
  assert.deepEqual(restore(s).bonds.partners,[]);
});
test('旧版仙缘只迁移当前关系，保留日期、纪念进度、暂停状态与信物，重复读档不重复建档',()=>{
  for(const id of [-1,0,11]){
    const s=role(80),b=B.bonds(s);
    B.meet(s,3);Object.assign(b.people[3],{chapter:8,points:810,ending:3});
    if(id>=0)marry(s,id);
    delete b.partners;
    const record={wedding:id<0?0:start-16*B.day,dual:false,home:2,pledge:8,decor:2,petals:9};
    Object.assign(b,{version:1,...record});
    const loaded=restore(s),now=loaded.bonds;
    assert.equal(now.version,2);assert.equal(now.partner,id);
    assert.deepEqual(now.partners,id<0?[]:[{id,...record}]);
    assert.ok(!B.marriage(now,3));assert.deepEqual(restore(loaded).bonds,now);
    assert.equal(B.bonus(loaded),0);
    if(id>=0){assert.equal(B.household(loaded,5),false);B.household(loaded,0);assert.equal(B.bonus(loaded),7)}
    marry(loaded,5);assert.equal(restore(loaded).bonds.partners.length,id<0?1:2);
  }
});
test('拒绝重复、未达条件、越界或悬空的道侣存档',()=>{
  const s=role(80);marry(s,0);marry(s,1);B.meet(s,2);
  for(const bad of [b=>b.partner=2,b=>b.partner=-1,b=>b.partners=null,b=>b.partners[0]=null,
    b=>b.partners[0].id=1,b=>b.partners[0].id=21,b=>b.partners[0].id=2,b=>b.partners[0].pledge=15,
    b=>b.partners[1].home=3,b=>b.partners[0].wedding=start+1,b=>b.partners[1].dual=1,
    b=>b.partners[0].petals=-1,b=>b.partners[0].decor=1.5,b=>b.people[1].token=false,b=>b.version=99]){
    const copy=structuredClone(s);bad(copy.bonds);assert.throws(()=>restore(copy),/仙缘/);
  }
});
test('合击和护法只看实际出战队员，切换仙府不会改变战斗，飞升优先当前满好感道侣',()=>{
  const s=role(80);for(const id of [1,2,3])marry(s,id,id===2?850:1000);
  const b=s.bonds;
  B.marriage(b,1).pledge=10;B.marriage(b,2).pledge=4;
  assert.equal(B.combo(s,[2]),-1);assert.equal(B.combo(s,[1]),-2);
  B.join(s,1);B.join(s,2);B.join(s,3);
  assert.ok(require('./legacy-party.cjs')(G,s,1));assert.equal(b.raid.pair,-2);assert.equal(b.raid.ward,11);
  const before=structuredClone(b.raid);
  B.selectPartner(s,2);assert.deepEqual(restore(s).bonds.raid,before);
  completeRaid(s);b.raid=null;b.victories=1;
  assert.equal(B.flyingPartner(b),1);B.selectPartner(s,3);
  assert.ok(B.ascend(s));assert.equal(b.flying,3);
  B.selectPartner(s,1);assert.equal(restore(s).bonds.flying,3);
});
test('道侣名录按好感降序，当前道侣保留选中状态',()=>{
  const s=role(80);marry(s,0,850);marry(s,2,950);B.selectPartner(s,0);
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-bonds');p.click('filter',4);
  const ids=q=>Array.from(p.document.querySelectorAll(q),el=>Number(el.dataset.id));
  assert.deepEqual(ids('.yDirectory .yPerson'),[2,0]);
  assert.deepEqual(ids('.yHero'),[2]);
  p.click('page',2);p.click('partners');
  assert.deepEqual(ids('#popup .ySpouse'),[2,0]);
  assert.deepEqual(ids('#popup .ySpouse[aria-pressed=true]'),[0]);
  assert.equal(p.state().bonds.partner,0);
});
test('仙缘录、仙府切换和解缘确认在多位道侣间始终指向正确人物',()=>{
  const s=role(80);marry(s,0);prepare(s,2);
  const storage={[key]:JSON.stringify(s)},{click,state,document}=ui(storage);
  const sheet=document.getElementById('sheet'),popup=document.getElementById('popup');
  click('#nav-bonds');click('profile',2);click('tab',3);
  assert.match(sheet.textContent,/立誓/);click('proposal',2);
  assert.doesNotMatch(popup.textContent,/唯一/);click('vow',2);click('close');
  assert.equal(state().bonds.partners.length,2);assert.equal(state().bonds.partner,2);
  click('house',2);click('partners');
  assert.equal(popup.querySelectorAll('.ySpouse').length,2);click('partner',0);
  assert.equal(state().bonds.partner,0);assert.ok(sheet.querySelector('.yEstate.e0'));
  click('archive',0);assert.match(popup.textContent,/结缘 · /);click('#popup [data-a="close"]');
  click('page');click('filter',4);
  assert.equal(sheet.querySelectorAll('.yPerson').length,2);
  click('profile',2);assert.match(sheet.textContent,/共炼/);click('tab',3);click('partner',2);
  assert.ok(sheet.querySelector('.yEstate.e2'));
  assert.equal(ui(storage).state().bonds.partner,2);
  click('separate',2);assert.match(popup.textContent,/苏晚棠/);click('close');
  assert.equal(state().bonds.partners.length,2);click('separate',2);click('confirmSeparate',2);
  assert.equal(state().bonds.partner,0);assert.match(sheet.querySelector('.yEstate').textContent,/沈清霜/);
  assert.equal(state().bonds.partners.length,1);click('separate',0);click('confirmSeparate',0);
  assert.match(sheet.textContent,/尚|仙府待归/);
  assert.equal(state().bonds.partner,-1);
});
test('同时有多位道侣时每场破境试炼只护法一次，续战不重置',()=>{
  let s=role(53);s.xp=G.need(53);marry(s,0);marry(s,1);
  assert.equal(G.startTrial(s,6),'');s.run.hp=1;
  assert.ok(G.beat(s,()=>.6).rescued);s=restore(s);assert.ok(s.run.protected);
  B.selectPartner(s,0);s.run.hp=1;
  assert.ok(!G.beat(s,()=>.6).rescued);assert.equal(s.result.status,'loss');
});
