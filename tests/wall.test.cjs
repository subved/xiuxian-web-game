'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,ui,key}=require('./game-ui.cjs'),B=G.Bonds,weekMs=7*86400000;
const reload=s=>G.restore(JSON.stringify(s));
const resources=s=>[s.paths.fruit,s.paths.herbs,s.bonds.medals,s.bonds.shards];
const minus=(s,before)=>resources(s).map((v,i)=>v-before[i]);
function team(ids=[4,5,0,1],lv=18){
  const s=role(lv);
  G.join(s,0);G.learn(s,0);s.clears.fill(1,0,3);
  for(const id of ids){
    assert.ok(B.meet(s,id)||s.bonds.people[id]);
    Object.assign(s.bonds.people[id],{points:500,chapter:3,lv,skill:2,gear:2});assert.ok(B.join(s,id));
  }
  return s;
}
function train(s,lv=80){
  for(const id of s.bonds.party)Object.assign(s.bonds.people[id],{lv,gear:10,skill:10});
  return s;
}
const play=(s,aim=0,out=[0,1])=>{
  assert.ok(B.wallStart(G,s,aim,out));
  const r=s.bonds.wall.report;
  assert.deepEqual(reload(s).bonds.wall,s.bonds.wall);
  assert.ok(B.wallFinish(s));assert.equal(B.wallFinish(s),false);
  return r;
};
test('旧存档可直接恢复，金丹和赤焰谷双门槛，不接受重复、陌生或超额奇兵',()=>{
  const s=reload(team()),b=s.bonds;
  assert.equal(b.wall,undefined);
  s.lv=17;assert.match(B.wallInfo(s).locked,/金丹/);assert.equal(B.wallStart(G,s,0,[]),false);
  s.lv=18;s.clears[2]=0;assert.match(B.wallInfo(s).locked,/赤焰谷/);assert.equal(B.wallStart(G,s,0,[]),false);
  s.clears[2]=1;
  for(const [aim,out] of [[0,[0,0]],[0,[2]],[0,[1,4,5]],[2,[]],[-1,[]],[1.1,[]],[1,null]]){
    assert.equal(B.wallStart(G,s,aim,out),false);assert.equal(B.wallPlan(s,aim,out),false);
  }
  assert.equal(b.wall,undefined);
  const everyone=b.party;b.party=[];assert.equal(B.wallStart(G,s,0,[]),false);
  b.party=everyone;assert.ok(B.wallPlan(s,1,[5]));
  assert.ok(B.wallStrategy(s,5,3));assert.equal(B.wallStrategy(s,2,1),false);
  assert.equal(B.wallStrategy(s,5,7),false);assert.equal(b.strategy[5],0);
  const q=B.wallInfo(reload(s));assert.deepEqual(q.out,[5]);assert.equal(q.aim,1);assert.equal(q.plans[5],3);
  B.join(s,5);assert.ok(!B.wallInfo(reload(s)).out.includes(5));
  B.join(s,5);assert.ok(B.wallReset(s));assert.equal(B.wallInfo(s).aim,B.wallInfo(s).w);
});
test('开战锁定阵容、战术及账本，其他组队战互斥，秘境继续，重载跨周不补领旧档',()=>{
  const s=train(team()),b=s.bonds,before=resources(s);
  s.paths.floor=81;
  G.start(s,0);assert.ok(s.run);const dungeon=structuredClone(s.run);
  assert.ok(B.wallStart(G,s,0,[1]));const r=b.wall.report;
  assert.deepEqual(s.run,dungeon);assert.equal(B.wallInfo(s).running,true);
  assert.equal(b.worldDay,-1);assert.equal(b.hunts,undefined);
  assert.equal(B.wallStart(G,s,0,[1]),false);
  assert.equal(B.wallPlan(s,1,[]),false);
  assert.equal(B.wallStrategy(s,1,3),false);
  assert.equal(B.begin(G,s,0,8),false);assert.equal(B.begin(G,s,3,0),false);
  assert.equal(B.begin(G,s,4,B.huntInfo(s).id),false);
  assert.equal(B.begin(G,s,0,B.formations[0].boss,0,true,0),false);
  assert.equal(B.worldRemaining(s),3);
  const t=reload(s);assert.equal(B.wallInfo(t).step,0);
  G.advance(t,t.clock+3200,()=>.42);assert.equal(B.wallInfo(t).step,2);
  assert.notDeepEqual(t.run,dungeon);assert.deepEqual(t.bonds.wall.report,r);
  assert.deepEqual(minus(t,before),r.gain);
  t.clock+=weekMs;B.tick(t,0);
  const u=reload(t),q=B.wallInfo(u);
  assert.equal(q.week,r.week+1);assert.equal(q.best,0);assert.equal(q.running,false);assert.equal(q.pending,true);
  assert.equal(B.wallStart(G,u,0,[]),false);assert.ok(B.wallFinish(u));assert.deepEqual(resources(u),resources(t));
  assert.ok(B.begin(G,u,0,8,0,true));assert.equal(B.wallStart(G,u,0,[]),false);
  assert.deepEqual(reload(u).bonds.wall.report.gain,r.gain);
});
test('周奖励只补差，关隘不跟随突破，跨周分别计奖，称号和首次刻字保留',()=>{
  const s=team(undefined,19),before=resources(s),first=play(s,0,[]);
  assert.equal(first.rank,1);assert.deepEqual(minus(s,before),B.wallLoot[1]);
  s.lv=27;train(s);assert.equal(B.wallInfo(s).realm,2);
  const win=play(s,0,[0]);assert.equal(win.rank,3);assert.equal(win.realm,2);
  assert.deepEqual(win.gain,[230,100,3,3]);assert.deepEqual(minus(s,before),[350,180,5,5]);
  const prior=structuredClone(s.bonds.wall.marks[1]);assert.ok(prior);
  assert.equal(s.bonds.wall.marks[0].aim,0);
  const retry=play(s,1,[1]);assert.deepEqual(retry.gain,[0,0,0,0]);
  assert.deepEqual(s.bonds.wall.marks[1],prior);
  const hold=play(s,0,[]);assert.ok(hold.rank>=2);assert.ok(s.bonds.wall.marks[3]);
  assert.deepEqual(minus(s,before),[350,180,5,5]);
  const title=G.X.names.findIndex(x=>x[0]==='长城守剑人');
  assert.ok(title>=0);assert.equal(G.X.names[title][2](s),false);
  s.clock+=weekMs;B.tick(s,0);
  const other=play(s);assert.equal(other.realm,2);assert.notEqual(other.w,win.w);
  assert.deepEqual(minus(s,before),[650,360,10,10]);assert.equal(s.bonds.wall.wins,3);
  G.X.dress(s,'title',title);assert.equal(reload(s).collection.title,title);
  assert.deepEqual(s.bonds.wall.marks[1],prior);
});
test('援军按出师小传选取，未出师也能守住第五轮。夺营当轮可用，奇兵次轮归队',()=>{
  const s=train(team()),t=reload(s);
  G.Wild.tick(t,1800000,0);
  const student=t.wild.active;assert.equal(student.mob,32);
  Object.assign(student,{wins:6,awakened:true,talent:0});
  G.Wild.act(t,'graduate');const wild=structuredClone(t.wild);
  const a=play(s),b=play(t);
  assert.equal(b.aid,'竹山剑王');assert.equal(b.mob,32);assert.equal(a.mob,-1);
  assert.equal(a.frames[4].flag,'rescue');assert.match(a.frames[4].events.join(''),/巡关剑士/);
  assert.match(b.frames[4].events.join(''),/竹山剑王/);assert.deepEqual(wild,t.wild);
  assert.deepEqual(a.frames.map(f=>f.wall),b.frames.map(f=>f.wall));
  assert.equal(b.capture,1);assert.equal(b.back,2);assert.deepEqual(b.frames[0].onDuty,[4,5]);
  assert.deepEqual(b.frames[1].onDuty,b.team);assert.match(b.frames[1].events.join(''),/秦岳.*叶红绫/);
  assert.equal(b.frames[2].flag,'beast');assert.equal(b.frames[2].stopped,0);
  assert.equal(b.frames[2].take,0);assert.equal(b.frames[4].leaked,0);
});
test('两人至五人、两种战况、七个大境界均可恢复。每轮城防与兵潮吻合，剑阵持续积累',()=>{
  let swords=0;
  for(let lv=18;lv<=72;lv+=9)for(const ids of [[0],[4,5],[1,4,5],[0,1,4,5]])for(const aim of [0,1])for(const offset of [0,weekMs]){
    const s=team(ids,lv);s.clock+=offset;B.tick(s,0);
    if(ids.length===4)for(const id of ids){s.bonds.people[id].lv=lv+6;B.wallStrategy(s,id,1)}
    const r=play(s,aim,ids.slice(0,Math.min(2,ids.length)));
    assert.ok(r.frames.length>0&&r.frames.length<=12);
    assert.equal(r.realm,2);
    let wall=100;for(const f of r.frames){
      const stats=B.siegeStats(G,r.realm);
      const enemy=idx=>![r.capture,r.second].some((t,j)=>t&&t<=f.t&&idx===(j?1-aim:aim));
      const cost=n=>Math.max(1,n-r.armor);
      const beasts=f.beast&&enemy(0)?(3-f.stopped)*cost(stats.beast[r.w]):0;
      const rain=f.t%4===0&&enemy(1)?cost(stats.rain[r.w]):0;
      const hit=(f.t===7||f.t===10)&&f.hp>0?cost(stats.roar):0;
      const volley=(f.t===6||f.t===9)&&f.hp>0?(Number(enemy(0))+Number(enemy(1)))*cost(stats.moon):0;
      const prior=r.frames[f.t-2]?.wallHP??r.wallMax;
      assert.equal(f.wallHP,Math.max(0,prior-f.leaked*cost(stats.leak)-beasts-rain-hit-volley));
      wall-=f.take;
      assert.equal(f.wall,wall);assert.equal(f.life.length,r.team.length+1);
      if(f.cast===0){assert.ok(f.swordDamage>0);assert.ok(f.strike);swords++}
    }
  }
  assert.ok(swords>0);
});
test('拒绝损坏的守城记录，查看与跳过不会使用伪造的帧再次结算',()=>{
  const s=train(team());play(s);
  for(const corrupt of [r=>r.rank=100,r=>{r.mob=112;r.aid="未知"},r=>r.gain[0]++,r=>r.team.push(0),r=>r.out=[3],r=>r.w=1-r.w,
    r=>r.frames[1].wall--,r=>r.frames[1].hp=-1,r=>r.frames[1].life=[],r=>r.frames[1].events=[{}],
    r=>r.frames[0].flag='unknown',r=>r.frames.length=0]){
    const invalid=structuredClone(s);corrupt(invalid.bonds.wall.report);
    assert.throws(()=>reload(invalid));
  }
});
test('组队 → 长城支持无存档预览、换人往返、战术记忆、自动战斗、离开后回看与跳过',()=>{
  const locked=ui({[key]:JSON.stringify(role(9))});
  locked.click('#nav-party');locked.click('page',10);
  assert.match(locked.document.querySelector('#sheet').textContent,/金丹/);
  assert.equal(locked.document.querySelector('[data-a=y-wall-start]'),null);
  const s=train(team()),storage={[key]:JSON.stringify(s)},p=ui(storage);
  p.click('#nav-party');p.click('page',10);
  p.click('#sheet .panelHelp');
  assert.match(p.document.querySelector('#popup details[open]').textContent,/驭兽鼓.*悬剑台.*万剑归宗/s);
  p.click('#popup .cross');
  p.click('wall-team');p.click('page',10);
  p.click('wall-member',1);p.click('wall-strategy',11);
  assert.equal(p.state().bonds.wall.plans[1],1);
  p.click('wall-reset');p.click('wall-move',1);p.click('wall-aim',0);
  p.click('wall-start');
  const after=p.state(),r=after.bonds.wall.report;
  assert.deepEqual(r.out,[0]);assert.equal(r.aim,0);assert.equal(r.seen,false);
  assert.ok(p.document.querySelector('#wcFrame'));
  p.step(1300);p.click('#nav-zones');p.step(15000);
  const q=ui(storage,undefined,21000);
  q.click('#nav-party');q.click('page',10);
  assert.ok(q.document.querySelector('.wcReport'));
  assert.equal(q.state().bonds.wall.report.seen,true);
  q.click('wall-replay');assert.ok(q.document.querySelector('#wcFrame'));q.click('wall-skip');
  assert.deepEqual(resources(q.state()),resources(after));
  q.click('wall-prepare');q.click('wall-start');q.step(21000);
  assert.ok(q.document.querySelector('.wcReport'));
  assert.equal(q.state().bonds.wall.report.seen,true);
  assert.deepEqual(q.state().bonds.wall.report.gain,[0,0,0,0]);
});
test('守城触及库存上限只显示实际入库量，后续灵田收成仍可存取',()=>{
  const s=train(team());s.paths.fruit=1e12-5;s.paths.herbs=1e12-6;s.paths.build[0]=1;
  const r=play(s);
  assert.deepEqual(r.stored,[5,6,5,5]);
  for(const crop of [0,1]){
    s.paths.crop=crop;G.advance(s,s.clock+300000,()=>.5);
    assert.deepEqual(resources(reload(s)).slice(0,2),[1e12,1e12]);
  }
});
test('直接进入血月，可切换首营，战报、重置和回看都不能切回普通或重复结算',()=>{
  const s=train(team()),storage={[key]:JSON.stringify(s)},p=ui(storage);
  const view=q=>p.document.querySelector(q),press=(k,id=0)=>p.click('wall-'+k,id);
  p.click('#nav-party');p.click('page',10);
  const initial=resources(s);
  assert.ok(view('.wcSetup.wcNight'));assert.equal(view('[data-a=y-wall-mode]'),null);
  assert.match(view('.wcBanner').textContent,/血月围城.*6、9.*轰城/);
  press('chain',1);press('aim',1);
  assert.match(view('.wcSetup .wcHint').textContent,/先夺悬剑台.*再攻驭兽鼓/);
  press('start');press('skip');
  const before=resources(p.state());
  assert.ok(view('.wcPath'));assert.match(view('.wcPath').textContent,/夺悬剑台.*夺驭兽鼓.*斩帅/);
  assert.ok(view('.wcReport.wcNight'));assert.equal(view('[data-a=y-wall-mode]'),null);
  assert.deepEqual(minus(p.state(),initial),[350,180,5,5]);
  assert.match(view('.wcGain').textContent,/灵果 \+350.*首斩.*血月最佳/);
  press('prepare');
  assert.ok(view('.wcSetup.wcNight'));
  assert.match(view('.wcSetup').textContent,/本关灵果周奖已满/);
  assert.deepEqual(resources(p.state()),before);
  press('reset');assert.ok(view('.wcSetup.wcNight'));
  for(const id of B.wallInfo(p.state()).out)press('move',id);
  assert.match(view('.wcSetup .wcHint').textContent,/齐射.*天地剑幕/);
  assert.equal(p.state().bonds.wall.order.chain,false);
  press('reset');press('chain',1);
  assert.equal(view('.wcMode'),null);
  press('start');assert.ok(view('.wcStage.wcBlood'));press('skip');
  assert.ok(view('.wcReport.wcNight'));assert.match(view('.wcGain').textContent,/已领同档或更高档.*血月最佳/);
  press('replay');assert.ok(view('#wcFrame'));press('skip');
  assert.deepEqual(resources(p.state()),before);press('prepare');
  assert.ok(view('.wcSetup.wcNight'));
  const q=ui(storage);q.click('#nav-party');q.click('page',10);
  assert.ok(q.document.querySelector('.wcSetup.wcNight'));
  assert.deepEqual(resources(q.state()),before);
});
