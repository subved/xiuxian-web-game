'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role,ui,key,watchRaid}=require('./game-ui.cjs'),B=G.Bonds;
const get=(p,q)=>p.document.querySelector(q);
const stock=s=>[s.paths.fruit,s.paths.herbs,s.bonds.medals,s.bonds.shards];
function launch(){
  const s=role(18);
  s.clock+=3600000; // Stay clear of the daily reset while switching between encounters.
  G.join(s,0);G.learn(s,0);s.clears.fill(1,0,3);
  for(const id of [4,5,0,1]){
    B.meet(s,id);Object.assign(s.bonds.people[id],{points:500,chapter:3,lv:80,gear:10,skill:10});
    assert.ok(B.join(s,id));
  }
  B.tick(s,0);
  const store={[key]:JSON.stringify(s)},p=ui(store);
  p.click('#nav-party');p.click('page',10);
  assert.ok(get(p,'#sheet.travelSheet .wcSetup'));
  assert.equal(get(p,'#sheet.yBossScreen'),null);
  p.click('wall-start');
  const after=p.state(),report=after.bonds.wall.report;
  assert.equal(report.seen,false);
  assert.ok(report.gain[0]>0);
  assert.deepEqual(stock(after),stock(s).map((n,i)=>n+report.gain[i]));
  return {p,store,report,paid:stock(after)};
}
function live(p,round){
  const root=get(p,'#sheet.yBossScreen .wcLive');
  assert.ok(root);
  assert.equal(get(p,'#sheet.travelSheet,#sheet .travelBody,#allianceStage'),null);
  assert.equal(root.querySelector('#wcFrame .wcStage[data-round]').dataset.round,String(round));
  for(const q of ['.wcGauge','.wcSwords','.wcRoster','.wcBrief','[data-a=y-wall-hub]','[data-a=home]','[data-a=y-wall-skip]'])
    assert.ok(root.querySelector(q),q);
}
function finished(p,report,paid){
  assert.equal(get(p,'#sheet.yBossScreen,#wcFrame,#allianceStage'),null);
  assert.ok(get(p,'#sheet.travelSheet .wcReport'));
  const s=p.state();
  assert.deepEqual(s.bonds.wall.report,{...report,seen:true});
  assert.deepEqual(stock(s),paid);
}
test('长城开战和回放都占满战斗页，五人同屏，逐轮自动推进后回到战报',()=>{
  const {p,report,paid}=launch();
  for(const replay of [false,true]){
    if(replay)p.click('wall-replay');
    live(p,1);
    const roster=get(p,'.wcRoster').outerHTML;
    assert.match(roster,/云初|主角/);
    for(const id of report.team)assert.ok(roster.includes(B.roster[id].name),B.roster[id].name);
    for(let turn=2;turn<=report.frames.length;turn++){
      p.step(B.wallFrameMs);live(p,turn);
    }
    p.step(B.wallFrameMs);finished(p,report,paid);
  }
});
test('收起长城和回洞府保留未读战局，重进沿用原进度，跳过实战和回放均不补发',()=>{
  const {p,store,report,paid}=launch();
  p.click('#sheet [data-a=y-wall-hub]');
  assert.equal(get(p,'#sheet.yBossScreen,#wcFrame'),null);
  assert.ok(get(p,'#sheet.travelSheet .yPartyCard.wall .raidBadge.live'));
  p.step(B.wallFrameMs);p.click('page',10);live(p,2);
  p.click('#sheet .wcLive [data-a=home]');
  assert.ok(get(p,'#sheet').hidden);
  assert.equal(get(p,'#sheet.yBossScreen'),null);
  assert.deepEqual(p.state().bonds.wall.report,report);
  const q=ui(store,undefined,B.wallFrameMs);
  q.click('#nav-party');q.click('page',10);live(q,3);
  q.click('wall-skip');finished(q,report,paid);
  q.click('wall-replay');live(q,1);q.click('wall-skip');finished(q,report,paid);
});
test('长城战报切换世界首领试阵再回放，两个全屏战场各自清理，挑战次数不变',()=>{
  const {p,report,paid}=launch();
  p.click('wall-skip');finished(p,report,paid);
  p.click('#sheet .partyBack');p.click('page',4);
  const id=Number(get(p,'.yWorld').dataset.boss);
  p.click('rehearse',id);p.click('sim',id);
  assert.ok(get(p,'#sheet.yBossScreen #allianceStage.yWorldStage'));
  assert.equal(get(p,'.wcLive,[data-a=y-wall-skip]'),null);
  watchRaid(p);p.click('finish');
  assert.equal(get(p,'#sheet.yBossScreen,#allianceStage'),null);
  p.click('#sheet .partyBack');p.click('page',10);p.click('wall-report');
  p.click('wall-replay');live(p,1);p.click('wall-skip');finished(p,report,paid);
  assert.equal(B.worldRemaining(p.state()),B.worldLimit);
});
