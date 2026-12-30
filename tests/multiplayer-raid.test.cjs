'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
function party(boss,size){
  const s=role(80);
  s.xp=0;s.clears.fill(1);
  const day=boss.family==='star'?Array.from({length:7},(_,i)=>20003+i).find(d=>B.huntId(d)===boss.id):20003;
  s.clock=B.day*day;
  for(const id of [0,2,5,7].slice(0,size-1)){
    B.meet(s,id);Object.assign(s.bonds.people[id],{points:800,chapter:3});
    assert.ok(B.join(s,id));
  }
  B.tick(s,0);
  return s;
}
const reload=s=>G.restore(JSON.stringify(s));
test('多人首领目录按活动和编号定位，同编号不串场，守城不可绕过布阵，变阵与切磋除外',()=>{
  assert.deepEqual(B.raidFormat,{rules:75,min:2,max:5,rounds:30});
  for(const id of B.worldIds)assert.equal(B.raidBoss(0,id).name,B.bosses[id][0]);
  for(const [id,star] of B.stars.entries())assert.equal(B.raidBoss(4,id).name,star.name);
  assert.notEqual(B.raidBoss(0,0),B.raidBoss(4,0));
  for(const [kind,target,formation] of [[0,7],[4,7],[0,4,0],[0,2,1],[0,6,2],[1,7],[2,7],[3,1],[5,1],[6,2],[7,2]]){
    const m={kind,target,formation,rules:75};
    assert.equal(B.raidFor(m),undefined);assert.equal(B.raidStage(m),false);
  }
});

test('长城兵潮、敌营和妖帅使用多人战斗目录与站位，只能在守城战中出现',()=>{
  const names={wave:['攻城妖兵'],camp:B.siegeMissions,commander:B.siegeBosses};
  const siege=B.raidRoster.filter(x=>x.family==='siege');
  assert.equal(siege.length,5);
  for(const boss of siege){
    const {kind,id,role}=boss,s=party(boss,5),ids=[-1,...s.bonds.party];
    const m={kind,target:id,rules:B.raidFormat.rules};
    assert.equal(kind,B.siegeKinds[role]);
    assert.equal(boss.name,names[role][id]);
    assert.equal(B.raidFor(m),boss);assert.ok(B.raidStage(m));assert.equal(boss.cap,12);
    assert.deepEqual(B.raidOrder(kind,id,ids).map(a=>a.slot),[0,1,2,3,4,-1]);
    assert.ok(B.lock(s,kind,id).includes('剑气长城'));
    assert.equal(B.begin(G,s,kind,id),false);
    assert.equal(B.setBossPlan(s,kind,true),false);
    assert.ok(B.begin(G,s,0,0));
    Object.assign(s.bonds.raid,m);
    assert.equal(B.turn(G,s),false);
    assert.throws(()=>reload(s));
  }
});

test('同游各境借用多人战斗，禁止从世界首领入口开战、扣次或续战',()=>{
  const bosses=B.raidRoster.filter(x=>x.family==='duo');
  assert.equal(bosses.length,10);
  for(const {kind,id,speed} of bosses){
    const s=party({family:'duo'},2),m={kind,target:id,rules:B.raidFormat.rules};
    assert.equal(kind,B.voyageKind);assert.equal(speed,100);assert.ok(B.raidStage(m));
    assert.equal(B.raidOrder(kind,id,[-1,0]).length,3);
    assert.ok(B.lock(s,kind,id).includes('十境同游'));
    assert.equal(B.begin(G,s,kind,id),false);
    assert.equal(B.setBossPlan(s,kind,true),false);
    assert.ok(B.begin(G,s,0,0));
    Object.assign(s.bonds.raid,m);
    assert.equal(B.turn(G,s),false);assert.throws(()=>reload(s));
  }
});

test('守城共用观战时间线和战斗占用，回放不影响奖励和首领次数',()=>{
  for(const size of [2,5]){
    const s=party({family:'siege'},size);
    const initial=B.worldRemaining(s),b=s.bonds;
    assert.ok(B.wallStart(G,s,0,b.party.slice(0,1),true));
    const r=b.wall.report,record=JSON.stringify(s),timeline=B.raidTimeline(r.frames);
    assert.equal(timeline.current.t,1);
    assert.equal(B.begin(G,s,0,0),false);
    assert.equal(B.wallStart(G,s,1,[]),false);
    while(!timeline.last)assert.equal(timeline.seek().t,timeline.index+1);
    assert.equal(timeline.current,r.frames.at(-1));
    assert.equal(timeline.seek(0),r.frames[0]);
    assert.equal(JSON.stringify(s),record);
    assert.equal(B.worldRemaining(s),initial);
    assert.ok(B.wallFinish(s));
    assert.ok(B.begin(G,s,0,0));
    assert.equal(B.wallStart(G,s,1,[]),false);
    assert.deepEqual(B.wallInfo(s).report,r);
  }
});

// Every single-target boss must use the same save, action timeline, and terminal
// settlement. Rendering all steps and a restore mid-fight must not change loot.
for(const boss of B.raidRoster.filter(x=>B.singleRaid({kind:x.kind,target:x.id})))test(boss.name+' · 多人战斗通用流程与续战',()=>{
  const {kind,id}=boss;
  for(const size of [2,5]){
    const s=party(boss,size),ids=[-1,...s.bonds.party];
    const order=B.raidOrder(kind,id,ids);
    assert.equal(order.length,ids.length+1);
    assert.equal(order.find(x=>x.slot===-1).speed,boss.speed);
    assert.ok(B.setBossPlan(s,kind,true));
    const plans=B.bossPlans(s,kind,id);
    assert.ok(B.begin(G,s,kind,id));
    const m=s.bonds.raid;
    assert.equal(B.raidFor(m),boss);
    assert.ok(B.raidStage(m)&&B.ordered(m)&&m.auto);
    assert.equal(m.cap,B.raidFormat.rounds);
    assert.equal(m.legend.kind,boss.legendId);
    assert.equal(m.legend.half,0);assert.deepEqual(m.legend.omens.records,[]);
    assert.deepEqual(m.team.map(u=>u.id),ids);
    assert.deepEqual(m.team.slice(1).map(u=>u.plan),plans);
    assert.equal(m.max,boss.stats(m.hunt?.realm??0).hp);
    assert.equal(B.turn(G,s,true),false);
    let resumed=reload(s);
    while(!m.status){
      const before=m.teamDamage;
      let result;
      assert.ok(B.turn(G,s,false,event=>{result=event}));
      assert.equal(result.turn,m.turn);
      assert.equal(result.damage,m.teamDamage-before);
      assert.equal(result.finished,!!m.status);
      assert.ok(result.steps.length);
      if(m.turn===1)assert.equal(result.steps[0].slot,order[0].slot);
      assert.equal(result.steps.at(-1).view.hp,m.hp);
      assert.equal(m.teamDamage,m.team.reduce((sum,u)=>sum+u.dealt,0));
      assert.ok(B.turn(G,resumed));
      if(m.turn===2&&!m.status)resumed=reload(resumed);
      assert.deepEqual(resumed.bonds.raid,m);
    }
    assert.deepEqual(resumed,s);
    const saved=reload(s);
    assert.equal(B.turn(G,saved),false);
    assert.deepEqual(saved,s);
    assert.equal(B.worldRemaining(s),B.worldLimit-(boss.family==='world'?1:0));
    assert.equal(!!m.huntPrize,boss.family==='star');
  }
});
