'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs'),B=G.Bonds;
function team(available=true){
  const s=role(80);s.clock+=3600000;
  for(const id of [0,2,5,6,7]){
    assert.ok(B.meet(s,id));
    Object.assign(s.bonds.people[id],{points:available&&id!==7?200:199,chapter:3});
  }
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-party');p.click('page',3);
  return {...p,q:sel=>p.document.querySelector(sel),all:sel=>[...p.document.querySelectorAll(sel)]};
}
test('空队从空位邀请，达标优先，满队保留更换与人物关系',()=>{
  const {q,all,click,state}=team();
  assert.ok(q('.yTeam [data-a=y-shop]'));
  assert.ok(q('.yTeam [data-a=y-links]'));
  assert.doesNotMatch(q('.yTeam').textContent,/待组队|合击|前尘往事|云外仙途|同行历练/);
  assert.match(q('.yTeam').textContent,/好感 200.*第三章/);
  for(const [i,id] of [0,2,5,6].entries()){
    const buttons=all('.yTeam [data-a=y-choose]');
    assert.equal(buttons.length,4-i);
    assert.ok(buttons.every(el=>el.closest('.yFormation')&&el.getAttribute('aria-label')==='邀请道友'));
    assert.equal(buttons.filter(el=>el.textContent.includes('邀请')).length,1);
    click('#sheet .yFormation .yVacant:last-child');
    assert.equal(q('#popup [data-a=y-join]').closest('details'),null);
    assert.ok(q('#popup details:not([open]) [data-a=y-visitInvite][data-id="7"]'));
    click('join',id);
  }
  assert.deepEqual(state().bonds.party,[0,2,5,6]);
  assert.equal(q('.yTeam [data-a=y-choose]'),null);
  assert.ok(q('.yTeam [data-a=y-swapMember]'));
  assert.match(q('.yTeamCombo').textContent,/合击/);
});
test('没有可上阵队友时直接显示拜访，前尘往事归仙缘录，仙府保留云外仙途',()=>{
  const {q,click}=team(false);
  click('choose');
  assert.equal(q('#popup [data-a=y-join]'),null);
  assert.match(q('#popup').textContent,/200.*第三章/);
  const visits=[...q('#popup').querySelectorAll('[data-a=y-visitInvite]')].filter(el=>el.dataset.id!=='-1');
  assert.equal(visits.length,5);
  assert.equal(visits.filter(el=>!el.closest('details')).length,1);
  assert.ok(q('#popup details:not([open]) [data-a=y-visitInvite]'));
  click('#popup .cross');click('#nav-bonds');
  assert.ok(q('.yAlbumHead [data-a=y-gallery]'));
  click('archiveList');click('archive',7);
  assert.ok(q('#popup').textContent.includes(B.roster[7].name));
  click('#popup .cross');click('page',2);
  assert.match(q('#sheet').textContent,/云外仙途/);
});
test('仙盟两套战术可分别展开，换人不折叠，重新进入默认收起',()=>{
  const {q,all,click}=team();
  for(const id of [0,2]){click('choose');click('join',id)}
  const plans=()=>all('.yTeam details.yBossPlan');
  assert.equal(plans().length,2);
  assert.ok(plans().every(panel=>!panel.hasAttribute('open')));
  plans()[1].setAttribute('open','');
  click('focusMember',0);click('swapMember',0);click('replaceMember',5);
  assert.equal(plans()[0].hasAttribute('open'),false);
  assert.ok(plans()[1].hasAttribute('open'));
  assert.ok(plans()[1].querySelector('[data-member="5"]'));
  click('bossPlan',41);
  assert.match(plans()[1].querySelector('summary').textContent,/七宿.*按首领布阵/);
  click('#sheet .partyBack');click('page',4);
  assert.ok(!q('.yWorldScroll .yBossPlan').hasAttribute('open'));
  click('page',3);
  assert.ok(plans().every(panel=>!panel.hasAttribute('open')));
  assert.equal(all('.yTeamBack').length,1);
});
