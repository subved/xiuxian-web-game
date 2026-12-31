'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui,watchRaid}=require('./game-ui.cjs'),B=G.Bonds;
const play=s=>ui({[key]:JSON.stringify(s)});
const get=(p,q)=>p.document.querySelector(q);
const all=(p,q)=>Array.from(p.document.querySelectorAll(q));
const party=p=>p.state().bonds.party;
function hero(){
  const s=role(80);s.clock+=3600000;
  G.join(s,0);
  for(const id of [0,1,2,5,6,7]){
    assert.ok(B.meet(s,id));
    Object.assign(s.bonds.people[id],{points:id===7?199:240,chapter:3});
  }
  for(const id of [0,2,5,6])assert.ok(B.join(s,id));
  return s;
}
function section(p,tab){
  const social=['仙缘录','传书','仙府'],bond=social.includes(tab),map=tab==='秘境';
  const nav=all(p,'#sheet.travelSheet .travelTabs button');
  const name=b=>b.textContent.replace(/\d+$/,'');
  assert.deepEqual(nav.map(name),bond?social:[]);
  assert.deepEqual(nav.filter(b=>b.getAttribute('aria-pressed')==='true').map(name),bond?[tab]:[]);
  assert.equal(get(p,'#sheet h2').textContent,bond?'仙缘':map?'历练':tab);
  assert.deepEqual(all(p,'#nav [aria-current=true]').map(b=>b.id),[bond?'nav-journey':map?'nav-zones':'nav-party']);
}
test('底栏五项，历练、组队和仙缘独立，各战场可返回大厅且不自动开战',()=>{
  const p=play(hero());
  assert.deepEqual(all(p,'#nav .navItem:not([hidden]) span').map(el=>el.textContent),['洞府','历练','组队','行囊','万象']);
  p.click('#nav-journey');p.click('#sheet [data-a=bonds]');section(p,'仙缘录');
  p.click('page',2);section(p,'仙府');
  p.click('page',1);section(p,'传书');
  p.click('#nav-zones');section(p,'秘境');
  assert.equal(get(p,'#sheet [data-a=y-page],#sheet [data-a=y-starHunt]'),null);
  p.click('#nav-party');section(p,'组队');
  assert.deepEqual(all(p,'.yPartyCard strong').map(t=>t.textContent),['剑气长城','世界首领','七宿悬赏']);
  assert.equal(all(p,'.yPartySlot').length,5);
  assert.ok(get(p,'#nav-party .dot').hidden);
  for(const [cmd,id,title] of [['page',3,'仙盟'],['page',4,'世界首领'],['starHunt',8,'七宿悬赏'],['page',10,'剑气长城']]){
    p.click(cmd,id);section(p,title);
    p.click('#sheet .partyBack');section(p,'组队');
  }
  p.click('partyMember',2);section(p,'仙盟');
  assert.ok(get(p,'.yTeamDetail').textContent.includes(B.roster[2].name));
  p.click('#nav-journey');p.click('#sheet [data-a=bonds]');section(p,'仙缘录');
  p.click('#nav-home');p.click('#worldHome');section(p,'世界首领');
  p.click('#nav-zones');section(p,'秘境');
  assert.equal(p.state().run,null);assert.equal(p.state().bonds.raid,null);
  assert.equal(B.worldRemaining(p.state()),3);
});
test('大厅空位直达邀请，通天塔登顶后才显示变阵入口，调整阵容可回塔',()=>{
  const s=hero();s.paths.floor=81;s.bonds.party.pop();
  const p=play(s);p.click('#nav-party');
  p.click('#sheet .yPartySlot.empty');section(p,'仙盟');
  assert.ok(get(p,'#popup').open);p.click('join',6);
  p.click('#sheet .partyBack');section(p,'组队');
  assert.equal(get(p,'.yPartySlot.empty'),null);
  p.click('#sheet .yPartyCard.tower');assert.match(get(p,'#sheet').textContent,/登临绝顶/);
  p.click('#sheet [data-a=y-towerTeam]');section(p,'仙盟');
  p.click('#sheet .yTeamBack');assert.match(get(p,'#sheet').textContent,/登临绝顶/);
  p.click('formation',0);assert.equal(p.state().bonds.raid.formation,0);
  p.click('#nav-party');assert.ok(get(p,'.yPartyCard.tower:first-child .raidBadge.live'));
});
test('长城战报待看时，世界首领与通天塔均能返回长城，不占用其他挑战次数',()=>{
  const s=hero();s.paths.floor=81;s.clears.fill(1);
  assert.ok(B.wallStart(G,s,0,[0,2]));
  const p=play(s);p.click('#nav-party');
  assert.ok(get(p,'.yPartyCard.wall:first-child .raidBadge.live'));
  p.click('#sheet .yPartyCard.tower');
  assert.ok(get(p,'#sheet [data-a=y-formation]').disabled);
  p.step(21000);p.click('#nav-party');
  assert.equal(get(p,'.yPartyCard.wall .raidBadge').getAttribute('aria-label'),'查看战报');
  p.click('page',4);section(p,'世界首领');
  assert.equal(get(p,'#sheet [data-a=y-prep]'),null);
  p.click('page',10);section(p,'剑气长城');
  assert.ok(p.state().bonds.wall.report.seen);
  assert.equal(B.worldRemaining(p.state()),3);
  p.click('#nav-party');p.click('#sheet .yPartyCard.tower');
  assert.ok(!get(p,'#sheet [data-a=y-formation]').disabled);
});
test('从首领调整满队阵容，未达标道友可拜访再回到原换人位置，返回原目标试阵',()=>{
  const p=play(hero());
  p.click('#worldHome');p.click('worldList');p.click('pickWorld',1);
  p.click('#sheet .yWorldTeam [data-a=y-page]');section(p,'仙盟');
  assert.equal(all(p,'.yFormation button').length,5);
  assert.match(get(p,'.yTeamBack').textContent,/深海魔蛟/);
  p.click('focusMember',5);assert.match(get(p,'.yTeamDetail').textContent,/秦岳/);
  p.click('swapMember',5);
  assert.equal(get(p,'#popup [data-a=y-replaceMember][data-id="7"]'),null);
  p.click('visitInvite',7);section(p,'仙缘录');
  assert.equal(get(p,'.yBio h3').textContent,B.roster[7].name);
  p.click('backInvite');section(p,'仙盟');
  assert.ok(get(p,'#popup').open);assert.deepEqual(party(p),[0,2,5,6]);
  p.click('replaceMember',1);assert.deepEqual(party(p),[0,2,1,6]);
  p.click('up',1);assert.deepEqual(party(p),[0,1,2,6]);
  p.click('upgrade',1);p.click('strat',12);p.click('#popup .cross');
  assert.equal(p.state().bonds.strategy[1],2);
  assert.ok(get(p,'.yTeamDetail').textContent.includes(B.strategies[2]));
  p.click('#sheet .yTeamBack');section(p,'世界首领');
  assert.equal(+get(p,'.yWorld').dataset.boss,1);
  assert.equal(B.worldRemaining(p.state()),3);
  p.click('rehearse',1);p.click('sim',1);
  const m=p.state().bonds.raid;
  assert.ok(m.drill);assert.equal(m.target,1);assert.deepEqual(m.team.map(u=>u.id),[-1,0,1,2,6]);
  watchRaid(p);p.click('finish');section(p,'世界首领');
  assert.equal(+get(p,'.yWorld').dataset.boss,1);
  assert.equal(B.worldRemaining(p.state()),3);
});
test('仙盟可邀请、撤下与调整同伴，组队游历和宗门大比已移除',()=>{
  const s=hero();s.bonds.party=[];
  const p=play(s);p.click('#nav-party');p.click('page',3);
  assert.equal(all(p,'.yFormation .yVacant').length,4);
  for(const id of [0,2,5]){
    p.click('#sheet .yVacant');p.click('join',id);
  }
  p.click('focusMember',2);p.click('join',2);assert.deepEqual(party(p),[0,5]);
  p.click('choose');p.click('join',6);p.click('up',6);
  assert.deepEqual(party(p),[0,6,5]);
  assert.doesNotMatch(get(p,'.yTeam').textContent,/组队游历|宗门大比|仅带前两位/);
  assert.equal(get(p,'.yTeam [data-a=y-prep]'),null);
  assert.equal(get(p,'.yTeam [data-a=y-starHunt]'),null);
  assert.ok(get(p,'.partyBack'));
  // Old tabs or cached buttons must not open preparation or start either activity.
  const legacy=p.document.createElement('button');
  legacy.id='legacyButton';get(p,'body').appendChild(legacy);
  for(const code of [107,207])for(const cmd of ['prep','begin']){
    legacy.dataset.a='y-'+cmd;legacy.dataset.id=String(code);
    p.click('#legacyButton');
    assert.ok(!get(p,'#popup').open);
    assert.equal(p.state().bonds.raid,null);
  }
  assert.equal(B.worldRemaining(p.state()),3);
});
test('切换世界首领同步更新锻材、配方与伤害档，境界不足仍可查看但不能开战',()=>{
  const s=hero();s.lv=18;s.bonds.ores=B.worldIds.map((_,k)=>k+1);
  const p=play(s);p.click('#worldHome');
  assert.equal(+get(p,'.yWorld').dataset.boss,0);
  for(const [k,id] of B.worldIds.entries()){
    const g=G.X.bossGear[k],r=B.worldLoot(id,50,100);
    p.click('worldList');p.click('pickWorld',id);
    assert.equal(+get(p,'.yWorld').dataset.boss,id);
    assert.equal(get(p,'.yWorld h3').textContent,B.bosses[id][0]);
    const intro=get(p,'.yWorldScroll details.bossIntro');
    assert.ok(!intro.hasAttribute('open'));
    assert.equal(intro.querySelector('summary').textContent,'首领介绍与技能');
    assert.ok(intro.textContent.includes(B.bossGuide(0,id)));
    assert.ok(intro.textContent.includes(B.signature(id).name));
    assert.ok(!intro.querySelector('.yBossPlan,.yWorldGoal,.yWorldActions'));
    intro.setAttribute('open','');
    const goal=get(p,'.yWorldGoal').textContent;
    for(const value of [g.name,g.ore,(k+1)+' / '+g.need]){
      assert.ok(goal.includes(value),value);
    }
    assert.doesNotMatch(goal,/伤害 50% 档|还差/);
    assert.equal(+get(p,'.yWorldGoal [data-a=y-rewardList]').dataset.id,id);
    assert.equal(get(p,'.yWorldScroll [data-a=y-report],.yWorldScroll [data-a=y-starHunt]'),null);
    assert.equal(+get(p,'.yWorldGoal [data-a=x-bossRecipe]').dataset.id,k);
    for(const action of ['prep','rehearse']){
      const btn=get(p,'.yWorldActions [data-a=y-'+action+']');
      assert.equal(+btn.dataset.id,id);assert.equal(btn.disabled,s.lv<B.bossLevel(id));
    }
    p.click('rewardList',id);
    const row=get(p,'#popup .yLootTable[open] tbody tr:nth-child(4)');
    assert.deepEqual(Array.from(row.children,td=>td.textContent),['50%',String(r.ore),r.stones.toLocaleString('en-US'),String(r.iron),String(r.medals),String(r.shards)]);
    p.click('#popup .cross');
  }
  assert.deepEqual(p.state().bonds.ores,s.bonds.ores);assert.equal(B.worldRemaining(p.state()),3);
  assert.equal(p.state().bonds.raid,null);
});
test('秘境连战中查看历练会更新当前关卡，切换仙盟与首领后仍可从原位置观战',()=>{
  const s=hero();assert.equal(G.start(s,0),'');s.run.enemy=1;
  const p=play(s);p.click('#nav-zones');section(p,'秘境');
  assert.ok(get(p,'#nav-zones.running'));
  assert.match(get(p,'.travelRun').textContent,/连战中.*3 倍速.*青竹林.*观战/s);
  assert.equal(get(p,'.currentRun').dataset.id,'0');
  assert.match(get(p,'#travelStep').textContent,/第 1 \/ 11 关/);
  p.step(1600);
  assert.match(get(p,'#travelStep').textContent,/第 [2-9] \/ 11 关/);
  p.click('#nav-party');p.click('page',3);p.click('#sheet .partyBack');p.click('page',4);p.step(1600);
  const run=p.state().run;
  p.click('#nav-zones');p.click('#sheet [data-a=adventure]');
  assert.ok(get(p,'#liveArena'));assert.deepEqual(p.state().run,run);
  p.click('#sheet [data-a=leave]');p.click('#nav-zones');
  assert.equal(get(p,'#nav-zones.running'),null);
  assert.match(get(p,'.travelRun').textContent,/查看战果/);
  const result=p.state().result;
  p.click('#nav-party');p.click('page',3);p.click('#nav-zones');p.click('#sheet [data-a=adventure]');
  assert.ok(get(p,'.outcome'));assert.deepEqual(p.state().result,result);
});

test('仙盟队友按自身境界出战，阵容、培养与读档同步，未满旧下限的突破也提升属性',()=>{
  const s=hero(),b=s.bonds;
  b.people[0].lv=62;b.people[2].lv=74;b.people[5].lv=73;b.people[6].lv=80;
  b.medals=200;
  const p=play(s);p.click('#nav-party');p.click('page',3);
  const rank=()=>get(p,'.yTeamDetail .yTeamBar small').textContent;
  const displayed=name=>{
    assert.equal(rank(),name);
    assert.doesNotMatch(get(p,'.yTeamDetail').textContent,/协战补正/);
  };
  displayed('合体九重');
  assert.equal(B.teamLevel(p.state(),0),62);assert.equal(p.state().bonds.people[0].lv,62);
  p.click('upgrade',0);
  assert.match(get(p,'#popup').textContent,/合体九重.*提升至大乘一重/s);
  assert.doesNotMatch(get(p,'#popup').textContent,/协战补正/);
  p.click('spend',100);p.click('#popup .cross');
  displayed('大乘一重');
  assert.equal(p.state().bonds.medals,200-B.levelPrice(62));
  p.click('focusMember',2);displayed('渡劫三重');
  p.click('focusMember',6);displayed('渡劫九重');
  p.click('focusMember',5);displayed('渡劫二重');
  p.click('upgrade',5);p.click('spend',105);p.click('#popup .cross');
  displayed('渡劫三重');
  const copy=G.restore(JSON.stringify(p.state()));
  assert.equal(copy.bonds.people[0].lv,63);assert.equal(copy.bonds.people[5].lv,74);
  const a=structuredClone(copy),t=structuredClone(copy);t.bonds.people[0].lv=62;
  for(const state of [a,t])assert.ok(B.begin(G,state,0,6,0,true));
  const current=a.bonds.raid.team,previous=t.bonds.raid.team;
  for(const stat of ['max','atk','def'])assert.ok(current[1][stat]>previous[1][stat]);
  assert.deepEqual(current.filter(u=>u.id!==0),previous.filter(u=>u.id!==0));
});

test('组队大厅优先展示续战、战报和领取神装，查看不改变次数',()=>{
  for(const kind of [0,4]){
    const s=hero(),target=kind?B.huntInfo(s).id:6;
    assert.ok(B.begin(G,s,kind,target));
    const tabs=kind?'[data-a=y-starHunt]':'[data-a=y-page][data-id="7"]';
    for(const status of ['继续战斗','查看战报']){
      if(status==='查看战报')while(B.turn(G,s)){}
      const left=B.worldRemaining(s),p=play(s);
      p.click('#nav-party');
      const badge=get(p,'.yPartyCards '+tabs+' .raidBadge');
      assert.ok(badge.closest('.yPartyCard:first-child'));
      assert.equal(get(p,'#nav-party .dot').hidden,false);
      assert.equal(badge.getAttribute('aria-label'),status);
      assert.equal(badge.classList.contains('live'),status==='继续战斗');
      assert.equal(B.worldRemaining(p.state()),left);
      assert.equal(p.state().bonds.raid.turn,s.bonds.raid.turn);
    }
  }
  const s=hero();
  assert.ok(B.pickHunt(s,0));
  Object.assign(s.bonds.hunts,{wins:127,times:Array(7).fill(9),peaks:Array(7).fill(200000),days:G.starRelic.days,weekDays:1});
  const p=play(s);p.click('#nav-party');
  assert.equal(get(p,'.yPartyCards .raidBadge').getAttribute('aria-label'),'神装可领');
  p.click('starHunt',8);p.click('starBook');p.click('claimStar');p.click('#nav-party');
  assert.equal(get(p,'.yPartyCards .raidBadge'),null);assert.ok(G.starOwned(p.state()));
});
test('随行道友在普通秘境观战时现身，换人、结束随行即时生效，不替换灵宠或加入战斗',()=>{
  const s=hero();s.clears[0]=1;B.meet(s,20);
  s.paths.eggs[0]=1;G.X.act(s,'hatch',0,()=>.6);
  assert.equal(G.start(s,0),'');
  const p=play(s),before=p.state().run;
  function watch(id){
    p.click('#nav-zones');p.click('#sheet [data-a=adventure]');
    const arena=get(p,'#liveArena'),name=get(p,'#liveArena .battleFollower');
    if(id<0){assert.ok(!name);assert.equal(arena.dataset.follower,undefined)}
    else{
      assert.equal(name.textContent,'随行'+B.roster[id].name);
      assert.equal(arena.dataset.follower,String(id));
      assert.ok(arena.dataset.face.endsWith('/i'+id));
      assert.equal(all(p,'#liveArena .unit').length,2);
    }
    assert.equal(get(p,'#playerUnit .battlePet').dataset.pet,'0');
    assert.deepEqual(p.state().run,before);
  }
  watch(-1);
  for(const id of [0,20,7]){
    p.click('#nav-zones');p.click('duo',0);p.click('duo-follow',id);
    watch(id);
  }
  p.click('#nav-zones');p.click('duo',0);p.click('duo-stop',7);
  watch(-1);
  assert.deepEqual(party(p),s.bonds.party);
});
test('随行道友不出现在通天塔试炼中',()=>{
  const s=hero();s.clears[0]=1;B.meet(s,20);
  G.Atlas.handle(s,'join',0);
  assert.equal(G.startTower(s),'');
  const p=play(s);p.click('#nav-zones');p.click('#sheet [data-a=adventure]');
  assert.ok(get(p,'#liveArena'));assert.equal(get(p,'.battleFollower'),null);
  assert.equal(G.Atlas.follow(p.state()),0);
});
