'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui,watchRaid}=require('./game-ui.cjs'),B=G.Bonds;
const slot=s=>({[key]:JSON.stringify(s)});
const get=(p,q)=>p.document.querySelector(q);
const all=(p,q)=>Array.from(p.document.querySelectorAll(q));
const text=(p,q)=>get(p,q).textContent;
function hero(days=0){
  // Start one hour after Beijing midnight, free of a rollover during combat.
  const s=role(80);s.clock+=3600000+days*B.day;
  G.join(s,0);
  for(const id of [0,2,5,6]){
    assert.ok(B.meet(s,id));
    Object.assign(s.bonds.people[id],{points:240,chapter:3});
    assert.ok(B.join(s,id));
  }
  return s;
}
function enter(p){
  p.click('#nav-party');p.click('#sheet .yPartyCards [data-a=y-starHunt]');
}
function preview(p,h){
  assert.ok(get(p,'.travel-hunt'));
  assert.equal(+get(p,'.yStarDays [aria-pressed=true]').dataset.id,h.id);
  assert.ok(text(p,'.yStarBoss').includes(B.stars[h.id].name));
}
test('七宿按本周日程预览，只可开战今日星宿，换人后按身法重新排序',()=>{
  const s=hero(),h=B.huntInfo(s),monday=h.day-(h.day+3)%7,p=ui(slot(s));
  enter(p);preview(p,h);
  assert.match(text(p,'.yStarSky'),/限 30 轮.*第 27 轮.*追击.*半血/s);
  assert.deepEqual(all(p,'.yStarDays button').map(el=>+el.dataset.id),B.stars.map((_,i)=>B.huntId(monday+i)));
  for(const [id,star] of B.stars.entries()){
    p.click('starView',id);
    const order=B.huntOrder(id,[-1,...s.bonds.party]),today=id===h.id;
    const intro=get(p,'.yStarSky details.bossIntro');
    assert.ok(!intro.hasAttribute('open'));
    assert.equal(intro.querySelector('summary').textContent,'战前详情 · 首领介绍与技能');
    assert.ok(!text(p,'.yStarBoss').includes(star.move));
    assert.doesNotMatch(text(p,'.yStarBoss'),/气血|攻击|身法/);
    assert.match(intro.textContent,/气血.*攻击.*身法/);
    assert.ok(text(p,'.yStarBoss').includes('第 '+(order.findIndex(u=>u.slot<0)+1)+' 位出手'));
    assert.ok(intro.textContent.includes(star.move));
    const guide=B.bossGuide(4,id);
    assert.ok(guide&&intro.textContent.includes(guide));
    intro.setAttribute('open','');
    assert.equal(!!get(p,'[data-a=y-starStart]'),today);
    assert.equal(!!get(p,'.yStarBoxLink'),today);
    assert.equal(!!get(p,'.yStarPrize'),today);
    assert.equal(text(p,'.yStarBoss').includes('预览'),!today);
    assert.equal(text(p,'.yWorldActions').includes('返回今日'),!today);
    assert.equal(all(p,'#sheet [data-a=y-starBook]').length,1);
    assert.ok(!get(p,'.yStarOrder').closest('details.yBossPlan').hasAttribute('open'));
    assert.deepEqual(all(p,'.yStarOrder b').map(el=>+el.textContent),order.map(el=>el.speed));
  }
  p.click('starView',(h.id+1)%7);p.click('#sheet .yWorldActions [data-a=y-starView]');
  preview(p,h);
  assert.ok(get(p,'.yStarPrize + .yStarTeam'));
  assert.match(text(p,'.yStarBoxLink'),/50%.*锁定.*预选/);
  assert.match(text(p,'.yWorldActions'),/不限次.*只补差额/);
  p.click('#sheet .yStarScroll [data-a=y-page]');
  assert.match(text(p,'.yTeamBack'),/七宿悬赏/);
  p.click('focusMember',6);p.click('join',6);p.click('#sheet .yTeamBack');
  preview(p,h);
  assert.equal(all(p,'.yStarOrder span').length,5);
  assert.ok(!text(p,'.yStarOrder').includes(B.roster[6].name));
  assert.equal(p.state().bonds.raid,null);
  assert.equal(B.worldRemaining(p.state()),B.worldLimit);
  p.step(B.day);preview(p,B.huntInfo(p.state()));
});
test('未到筑基只可预览，未组队经邀请后返回，半血宝匣只开放已获首胜锻材',()=>{
  const low=ui(slot(role(8)));enter(low);
  assert.ok(get(low,'[data-a=y-starStart]').disabled);
  low.click('starRewards');
  assert.equal(get(low,'#popup [data-a=y-starBox]'),null);
  const s=hero(),h=B.huntInfo(s);s.bonds.party=[];
  s.bonds.victories=1<<B.victoryId(B.worldIds[0]);
  const p=ui(slot(s));p.click('#worldHome');p.click('#sheet .partyBack');p.click('#sheet .yPartyCards [data-a=y-starHunt]');
  assert.equal(get(p,'[data-a=y-starStart]'),null);
  p.click('#sheet .yWorldActions [data-a=y-page]');
  p.click('choose');p.click('join',0);p.click('#sheet .yTeamBack');
  assert.equal(+get(p,'[data-a=y-starStart]').dataset.id,h.id);
  p.click('starRewards');assert.equal(all(p,'.yStarTable>div').length,5);
  assert.ok(get(p,'#popup [data-a=y-starBox][data-id="3"]').disabled);
  p.click('starBox',2);assert.equal(B.huntInfo(p.state()).choice,2);
  assert.ok(text(p,'.yStarTable').includes(G.X.bossGear[0].ore));
  p.click('starBox',1);
  assert.equal(B.huntInfo(p.state()).choice,1);
  assert.ok(text(p,'.yStarTable').includes('玄铁 '+B.huntLoot(h.realm,.5,1).iron));
  p.click('#popup .cross');assert.match(text(p,'.yStarBoxLink'),/玄铁/);
});
test('跨日后旧宝匣弹窗不可改写新一天的预选',()=>{
  const s=hero(),h=B.huntInfo(s),p=ui(slot(s));enter(p);
  p.click('starRewards',1);p.step(B.day);
  p.click('starBox',1);
  const next=B.huntInfo(p.state());
  assert.equal(next.day,h.day+1);
  assert.equal(next.choice,h.choice);
  assert.equal(get(p,'#popup').open,false);
  preview(p,next);
  p.click('starRewards',1);p.click('starBox',1);
  assert.equal(B.huntInfo(p.state()).choice,1);
});
test('七宿战斗可暂停续战，显示破招预警与奖励补差，读档查看战报不重复结算',()=>{
  const s=hero(),h=B.huntInfo(s),store=slot(s);let p=ui(store);
  enter(p);p.click('starStart',h.id);
  const m=p.state().bonds.raid;
  assert.equal(m.kind,4);assert.equal(m.cap,30);
  assert.deepEqual(m.team.map(u=>u.id),[-1,...s.bonds.party]);
  assert.equal(text(p,'.yRaidNav h2'),'七宿悬赏');
  assert.ok(get(p,'.yRaidBreak .ySignals'));
  assert.equal(all(p,'.yGates>b').length,0);
  assert.deepEqual(all(p,'.yOrder span').map(el=>+el.dataset.slot),B.huntOrder(h.id,[-1,...s.bonds.party]).map(u=>u.slot));
  p.step(2600);p.step(2600);
  assert.ok(!get(p,'#yTell').hidden);
  assert.ok(text(p,'#yTell').includes(B.stars[h.id].move));
  if(m.target===2)assert.equal(all(p,'.yLineup .locked').length,1);
  p.click('details');
  assert.match(text(p,'#popup'),/破招.*追击.*第 21 轮.*七曜天陨/s);assert.doesNotMatch(text(p,'#popup'),/天威|气血阶段增攻|杀招/);
  assert.equal(get(p,'#popup [data-a=guide]').dataset.id,'hunt');
  p.click('#popup .cross');p.click('#sheet .yRaidNav [data-a=y-page]');
  preview(p,h);p.step(5000);assert.equal(p.state().bonds.raid.turn,2);
  assert.equal(all(p,'#sheet [data-a=y-starBook]').length,1);
  assert.equal(get(p,'#sheet [data-a=y-starStart]'),null);
  assert.match(text(p,'.yWorldActions'),/继续战斗/);
  p.click('starBook');assert.ok(get(p,'#popup .yStarBook'));p.click('#popup .cross');
  p.click('starRewards',1);assert.equal(get(p,'#popup [data-a=y-starBox]'),null);p.click('#popup .cross');
  p.click('starView',(h.id+1)%7);
  assert.equal(get(p,'.yStarBoxLink'),null);
  assert.match(text(p,'.yStarScroll'),/返回今日/);
  assert.match(text(p,'.yWorldActions'),/继续战斗/);
  p=ui(store);enter(p);assert.equal(p.state().bonds.raid.turn,2);
  assert.ok(get(p,'.yRaidBreak .ySignals #yTell'));
  watchRaid(p);
  const {raid,medals,shards}=p.state().bonds;
  assert.equal(medals-s.bonds.medals,raid.huntPrize.medals);
  assert.equal(get(p,'.yControls .yStats'),null);
  assert.doesNotMatch(text(p,'.yControls'),/人生还/);
  p.click('#sheet .yControls [data-a=y-details]');
  assert.ok(get(p,'#popup .yStats'));
  assert.match(text(p,'#popup'),/破招.*次/);
  assert.match(text(p,'#popup'),/人生还/);
  p.click('#popup .cross');
  assert.doesNotMatch(text(p,'.yControls'),/undefined|NaN|天威|气血阶段|首胜称号/);
  p=ui(store);enter(p);
  assert.equal(p.state().bonds.shards,shards);
  assert.equal(p.state().bonds.medals,medals);
  p.click('finish');preview(p,h);
  if(raid.huntPrize.box){
    p.click('starRewards');assert.equal(get(p,'#popup [data-a=y-starBox]'),null);
    p.click('#popup .cross');
  }
  p.click('starStart',h.id);watchRaid(p);p.click('finish');
  const after=p.state(),book=B.huntInfo(after);
  assert.equal(after.bonds.medals-s.bonds.medals,B.huntLoot(h.realm,book.best,h.choice).medals);
  assert.equal(B.worldRemaining(after),B.worldLimit);
});
test('图鉴显示星宿战绩、周进度与神装领取条件，领奖后重载仅持有一件',()=>{
  const s=hero();
  assert.ok(B.pickHunt(s,0));
  Object.assign(s.bonds.hunts,{wins:127,flawless:1,times:Array(7).fill(9),peaks:Array(7).fill(200000),days:G.starRelic.days,weekDays:1});
  const store=slot(s);let p=ui(store);
  enter(p);assert.match(text(p,'.yWorldActions'),/领取神装/);p.click('starBook');
  assert.equal(all(p,'.yStarBook .yRow').length,7);
  assert.match(text(p,'#popup'),/七宿星君.*头像框/);
  assert.match(text(p,'#popup'),/1 \/ 5 天/);
  assert.ok(text(p,'.yStarRelic').includes(G.starRelic.effect));
  p.click('claimStar');
  assert.ok(G.starOwned(p.state()));
  p=ui(store);enter(p);p.click('starBook');
  assert.ok(get(p,'#popup [data-a=y-claimStar]').disabled);
  assert.equal(p.state().vault.filter(g=>g.star).length,1);
});

test('七宿主页和奖励表直接展示下一档补差，宝匣与周奖各发一次，查看不改存档',()=>{
  for(const [best,target,paid,choice] of [[0,.01,0,0],[.0001,.25,1,0],[.25,.5,2,0],[.49,.5,2,1],[.49,.5,2,2],
    [.5,.75,3,1],[.74,.75,3,2],[.75,1,4,0],[1,null,5,1]]){
    const s=hero(1),days=best>=.5?5:4;
    s.bonds.victories=1<<B.victoryId(B.worldIds[0]);
    assert.ok(B.pickHunt(s,choice));
    Object.assign(s.bonds.hunts,{best,days,weekDays:days});
    const p=ui(slot(s));enter(p);
    const before=p.state(),shown=text(p,'.yStarPrize .yStarNext');
    assert.equal(!!get(p,'.yStarPrize .yStarWeekly'),days===4);
    assert.equal(text(p,'.yStarBoxLink').includes('已发放'),days===5);
    assert.equal(text(p,'.yWorldActions').includes('周奖已领'),days===5);
    if(target){
      const prev=B.huntLoot(8,best,choice),after=B.huntLoot(8,target,choice);
      for(const [key,label] of [['stones','灵石'],['medals','勋章'],['shards','残页'],['iron','玄铁']]){
        const amount=after[key]-prev[key];
        assert.equal(shown.includes(label),!!amount,shown);
        if(amount)assert.ok(shown.includes(label+' '+amount.toLocaleString('en-US')),shown);
      }
      assert.equal(shown.includes(G.X.bossGear[0].ore),after.ore>prev.ore);
      assert.equal(shown.includes('含宝匣'),target===.5);
    }else{
      assert.equal(shown,'今日奖励已领完');
      assert.ok(!get(p,'[data-a=y-starStart]').disabled);
    }
    p.click('starRewards');
    assert.equal(text(p,'#popup .yStarNext'),shown);
    assert.equal(all(p,'.yStarTable>div').length,5);
    assert.equal(all(p,'.yStarTable .done').length,paid);
    assert.equal(get(p,'#starDamage'),null);
    assert.doesNotMatch(text(p,'#popup'),/本体伤害试算/);
    assert.equal(!!get(p,'#popup [data-a=y-starBox]'),days===4);
    assert.deepEqual(p.state(),before);
  }
});
test('读档后会预告第 28 轮追击和第 30 轮全队重击，旧局不显示新怒意',()=>{
  const s=hero(),h=B.huntInfo(s);
  assert.ok(B.begin(G,s,4,h.id));
  const m=s.bonds.raid;
  m.turn=27;
  m.hp=m.max/2;m.teamDamage=m.team[0].dealt=m.max-m.hp;
  function show(){
    const p=ui(slot(s));enter(p);
    assert.equal(p.state().bonds.raid.turn,m.turn);
    return p;
  }
  let p=show();
  assert.match(text(p,'#yHuntPower'),/增攻 \+105%/);
  assert.ok(!get(p,'#yTell').hidden);
  assert.match(text(p,'#yTell'),/追击.*单体攻击威力提高 50%/);
  m.hunt.breaks=1;m.hunt.exposed=true;
  p=show();
  assert.ok(get(p,'#yTell').hidden);
  assert.match(text(p,'.yRaidAim'),/破招成功/);
  delete m.hunt.exposed;
  m.turn=29;p=show();
  assert.ok(get(p,'.yRaidBreak .ySignals #yTell'));
  assert.ok(!get(p,'#yTell').hidden);
  assert.match(text(p,'#yTell'),/七曜天陨.*全队/);
  const old=B.huntStats(h.realm,h.id,12);
  delete m.oath;delete m.legend;
  Object.assign(m,{turn:11,cap:12,hp:old.hp,max:old.hp,power:old.power,teamDamage:0});m.team[0].dealt=0;
  p=show();
  assert.ok(get(p,'#yTell').hidden);
  assert.equal(get(p,'#yHuntPower'),null);
  p.click('details');
  assert.match(text(p,'#popup'),/第 3、6、9 轮/);
  assert.doesNotMatch(text(p,'#popup'),/七曜天陨|第 27 轮/);
});
test('七宿奖励进度向下、存活气血向上，过半前不误报，残血条保留实际宽度',()=>{
  for(const [damaged,shown,health] of [[.499,'49%','51%'],[.5,'50%','50%'],[.501,'50%','50%'],[.999,'99%','不足 1%']]){
    const s=hero(),id=B.huntInfo(s).id;assert.ok(B.begin(G,s,4,id));
    const m=s.bonds.raid;
    m.teamDamage=m.team[0].dealt=Math.round(m.max*damaged);
    m.hp=m.max-m.teamDamage;
    const p=ui(slot(s));enter(p);
    assert.equal(text(p,'.yHealth strong'),'气血 '+health);
    assert.equal(text(p,'.yHealth span'),'累计伤害 '+shown);
    assert.equal(get(p,'.yGates>i').style.width,100*m.hp/m.max+'%');
  }
});
