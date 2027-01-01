'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');
const reload=s=>G.restore(JSON.stringify(s));
const play=(s,ms=0)=>ui({[key]:JSON.stringify(s)},()=>true,ms);
const get=(p,q)=>p.document.querySelector(q);
const roll=()=>.99, sum=list=>list.reduce((a,b)=>a+b,0);
function state(lv=80){
  const s=role(lv);
  s.clears.fill(1);
  return s;
}
function atBoss(){
  const s=state(30);
  G.Bonds.meet(s,20);
  assert.ok(G.Atlas.handle(s,'join',20));
  assert.equal(G.start(s,0,1),'');
  s.run.w=G.zones[0].mobs.length-1;s.run.enemy=1;
  return s;
}
test('预约可改可撤，选中锁定难度不会清空预约，主动撤离不换图',()=>{
  const s=state();s.paths.depths[1]=3;
  assert.ok(G.queueZone(s,0,0));assert.equal(G.start(s,0),'');
  assert.ok(G.queueZone(s,0,0));
  assert.equal(G.queueZone(s,1,3),'');
  assert.equal(G.queueZone(s,2,0),'');
  for(const [z,t] of [[10,0],[0,2],[-1,0],[1,1.1],[0,4],['1',0]])assert.ok(G.queueZone(s,z,t));
  assert.deepEqual(s.run.nextZone,{z:2,tier:0});
  assert.equal(G.lastTier(s,1),0);
  assert.equal(G.cancelZone(s),true);
  assert.equal(G.cancelZone(s),false);
  assert.equal(G.queueZone(s,1,3),'');
  G.retreat(s);
  assert.equal(s.result.z,0);
  assert.equal(s.run,null);
  assert.equal(G.lastTier(s,1),0);
  assert.equal(G.startTower(s),'');assert.ok(G.queueZone(s,1,0));
  assert.ok(!s.run.nextZone);
});
test('通关后换图保存已获奖励、掉落余数、计时和战绩，目标首关用新档难度',()=>{
  const s=atBoss();s.paths.depths[1]=2;
  assert.equal(G.queueZone(s,1,3),'');
  G.advance(s,s.clock+350,roll);
  assert.equal(G.pendingResult(s.run),'win');
  assert.equal(s.run.reward.cores,1);
  const c=reload(s);
  G.advance(c,c.clock+1049,roll);
  assert.equal(c.run.z,0);assert.equal(c.run.between,1);
  const before=reload(c),time=before.duo.travel.left[0];
  G.advance(c,c.clock+2,roll);
  assert.deepEqual([c.run.z,c.run.tier,c.run.w,c.run.wins,c.run.reward.cores,c.run.elapsed],[1,3,0,0,0,3]);
  assert.equal(c.run.enemy,G.monster(1,0,3).hp);assert.deepEqual(c.run.inferno,{});
  assert.equal(c.run.fighter.seed,before.run.fighter.seed);
  assert.equal(c.duo.travel.left[0],time-2);
  assert.equal(c.duo.atlas.draft,1);
  assert.equal(c.paths.cores[0],1);assert.equal(c.tracks[1].length,1);
  assert.deepEqual(c.lootCarry,before.lootCarry);
  assert.equal(c.stones,before.stones);
  assert.equal(c.run.nextZone,undefined);
  assert.equal(c.result,null);
  assert.equal(G.lastTier(c,0),1);
  assert.equal(G.lastTier(c,1),3);
  G.retreat(c);
  assert.equal(G.lastTier(reload(c),1),3);
});
test('失败也可换图，同境切换难度不用撤退，单轮只再跑目标一次',()=>{
  const s=state(76);s.paths.depths.fill(2);
  s.repeat=false;
  assert.equal(G.start(s,9,3),'');s.run.hp=1;
  assert.equal(G.queueZone(s,0,0),'');G.beat(s,roll,null);
  assert.equal(G.pendingResult(s.run),'loss');
  const c=reload(s);
  assert.ok(G.cancelZone(c));assert.equal(c.result.status,'loss');assert.equal(c.run,null);
  G.advance(s,s.clock+60000,roll);
  assert.equal(s.run,null);assert.equal(s.result.z,0);assert.equal(s.result.wins,1);
  assert.equal(s.tracks[39].length,1);assert.equal(s.tracks[0].length,1);
  const a=atBoss();
  G.beat(a,roll,null);
  assert.equal(G.queueZone(a,0,2),'');G.setRepeat(a,false);
  G.advance(a,a.clock+1050,roll);
  assert.deepEqual([a.run.z,a.run.tier,a.run.w],[0,2,0]);
  assert.equal(a.run.reward.kills,0);assert.equal(a.repeat,false);
});
test('长时离线跨境按原图与新图分别统计精魄，保留各段累计战果',()=>{
  for(const repeat of [true,false]){
    const s=atBoss();s.repeat=repeat;
    assert.equal(G.queueZone(s,1,1),'');
    const origin=s.run,ms=120000;
    const e=G.advance(s,s.clock+ms,roll,{offline:true});
    const end=s.run||s.result;
    assert.equal(end.z,1);assert.equal(!!s.run,repeat);
    assert.equal(e.wins,origin.wins+end.wins);
    assert.equal(e.kills,origin.reward.kills+end.reward.kills);
    assert.equal(e.battleStones,origin.reward.stones+end.reward.stones);
    assert.equal(e.battleXP,origin.reward.xp+end.reward.xp);
    assert.equal(e.pills,sum(origin.reward.pills)+sum(end.reward.pills));
    assert.deepEqual(e.coreDrops.slice(0,2),[1,1]);
    assert.equal(e.materials[6],2);
    assert.equal(e.coreDrops[1],s.paths.cores[1]);
    assert.equal(e.coreDrops[0],s.paths.cores[0]);
    assert.equal(e.dungeonSpeed,1);assert.equal(e.dungeonTime===ms,repeat);
    assert.ok(e.dungeonTime>4200);
    assert.equal(s.duo.travel.left[0],G.TravelLog.status(atBoss()).next-e.dungeonTime);
    assert.doesNotThrow(()=>reload(s));
  }
});
test('旧档保留原地图，锁图、非法预约和伪造难度记录不能开战',()=>{
  const s=atBoss();delete s.lastTiers;
  const c=reload(s);assert.equal(G.lastTier(c,0),1);
  assert.equal(c.run.nextZone,undefined);
  const switched=reload(s);G.queueZone(switched,1);
  G.advance(switched,switched.clock+1400,roll);
  assert.equal(switched.run.z,1);
  assert.equal(G.lastTier(reload(switched),0),1);
  for(const nextZone of [null,{z:1,tier:2},{z:0,tier:1},{z:0,tier:-1},{z:9,tier:0},{z:10,tier:0}]){
    const a=structuredClone(c);a.run.nextZone=nextZone;
    assert.throws(()=>reload(a),/预约/);
  }
  assert.throws(()=>reload({...c,lastTiers:Array(10).fill(4)}),/难度/);
  c.lastTiers=Array(10).fill(3);
  assert.equal(G.lastTier(reload(c),1),0);
  assert.equal(G.queueZone(c,1,1),'');
  c.paths.furnace.held=Array(G.BAG).fill({});
  G.advance(c,c.clock+3000,roll);
  assert.equal(c.run,null);assert.equal(c.result.z,0);
});
test('历练地图按实时天候、稀有进度与随行者显示提示，可改约和取消',()=>{
  const s=state();
  G.Bonds.meet(s,20);G.Atlas.handle(s,'join',20);
  s.duo.atlas.maps[0].found=15;
  s.duo.atlas.maps[1].found=1;
  for(let i=0;i<6&&!G.Atlas.survey(s,1).fast;i++)s.clock+=3600000;
  assert.equal(G.Atlas.survey(s,1).fast,true);
  assert.equal(G.start(s,0),'');
  const p=play(s);p.click('#nav-zones');
  const first='#sheet .zone[data-id="0"]',second='#sheet .zone[data-id="1"]';
  assert.match(get(p,first).textContent,/心愿地.*隐首现身/s);
  assert.ok(get(p,second).textContent.includes(G.Atlas.survey(s,1).sky+'双倍'));
  p.click(second);assert.ok(!p.document.querySelector('#popup [data-a=start]'));
  p.click('#popup [data-a=queueZone]');assert.deepEqual(p.state().run.nextZone,{z:1,tier:0});
  assert.match(get(p,'.routeNext').textContent,/寒月洞/);
  p.click('#sheet [data-a=cancelZone]');assert.ok(!p.state().run.nextZone);
  p.click(second);p.click('#popup [data-a=mode][data-id="5"]');p.click('#popup [data-a=queueZone]');
  p.click(second);assert.equal(get(p,'#popup .tierTabs [aria-pressed=true]').dataset.id,'5');
  assert.ok(get(p,'#popup [data-a=cancelZone]'));p.click('#popup [data-a=close]');
  p.click(first);p.click('#popup [data-a=mode][data-id="1"]');p.click('#popup [data-a=queueZone]');
  assert.deepEqual(p.state().run.nextZone,{z:0,tier:1});
  p.step(20000);
  assert.equal(p.state().run.tier,1);
  assert.match(get(p,'.travelRun').textContent,/困难/);
  assert.equal(get(p,'.routeNext'),null);
  p.click(first);assert.equal(get(p,'#popup .tierTabs [aria-pressed=true]').dataset.id,'1');
});
test('关闭游戏后切换，归山有获显示两地的精魄，没有误标为最后一处秘境',()=>{
  const s=atBoss();G.queueZone(s,1,1);
  const p=play(s,120000),popup=get(p,'#popup');
  assert.equal(popup.open,true);assert.equal(p.state().run.z,1);
  for(const z of G.zones.slice(0,2))assert.ok(popup.textContent.includes(z.prefix+'精魄 +'));
});
test('已结算的战果留在历练页，可以直接选择新秘境出发',()=>{
  const s=atBoss();s.repeat=false;G.beat(s,roll,null);
  const p=play(s);p.click('#nav-zones');
  assert.match(get(p,'.travelRun').textContent,/查看战果/);
  p.click('#sheet .zone[data-id="1"]');
  assert.equal(p.state().result.status,'win');
  p.click('#popup [data-a=start]');
  assert.equal(p.state().run.z,1);assert.equal(p.state().result,null);
  assert.equal(p.state().paths.cores[0],1);
});
