'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,rng}=require('./progression.cjs');
const hour=3600000,day=24*hour,half=()=>.5;
const reload=s=>G.restore(JSON.stringify(s));
const away={offline:true};
function active(speed=3){
  const s=G.fresh(0,half);G.chooseRole(s,'female','云岫');
  s.lv=26;s.auto=false;s.speed=speed;
  s.clears[0]=2;s.kills=100;s.paths.depths[0]=3;
  assert.equal(G.start(s,0,1),'');
  return s;
}
test('一次离线 24 小时与分三次各八小时的战斗、收成和自动炼丹完全一致',()=>{
  assert.equal(G.CAP,day);assert.equal(G.ESTATE_CAP,day);
  const s=active(1);s.paths.build.fill(3);s.paths.autoPill=2;s.buffs[1]=9*hour;
  const t=reload(s),r=rng(5281);
  const report=G.advance(s,day,rng(5281),away);
  assert.equal('omen' in report.origin,false);assert.equal(s.paths.omen,-1);
  const e1=G.advance(t,8*hour,r,away),e2=G.advance(t,16*hour,r,away),e3=G.advance(t,day,r,away);
  for(const key of ['kills','gear','divine','wins','pills','battleXP','dungeonTime','stones','estate']){
    assert.equal(report[key],e1[key]+e2[key]+e3[key],key);
  }
  assert.ok(e2.wins>0&&e3.kills>0&&e3.gear>0);
  assert.equal(report.dungeonTime,day);assert.equal(report.estate,day);
  assert.deepEqual(s.run,t.run);assert.deepEqual(s.lootCarry,t.lootCarry);
  assert.equal(t.stones,s.stones);assert.equal(s.stones-s.run.reward.stones,120+288*30);
  assert.equal(s.paths.minutes,1440);assert.equal(s.crafted,288);
  assert.deepEqual(t.paths,s.paths);assert.deepEqual(t.pills,s.pills);
  assert.equal(s.clock,t.clock);assert.equal(s.xp,t.xp);
});
test('分帧与同步结算使用同一战斗序列，离线超过一天截断，恢复后不等次日',()=>{
  const s=active(3),other=reload(s);G.setSpeed(other,1);
  const task=G.settlement(s,2*day+1,rng(812),away);
  let last=0,part=task.next();
  while(!part.done){
    assert.ok(last<part.value&&part.value<1);last=part.value;
    part=task.next();
  }
  assert.ok(last>.95);
  const report=part.value,second=G.advance(other,day,rng(812),away);
  assert.deepEqual(report,second);assert.deepEqual(s.run,other.run);
  assert.equal(report.dungeonTime,day);assert.equal(report.dungeonSpeed,1);assert.equal(report.wins,s.run.wins);
  assert.equal(s.clock,2*day+1);assert.equal(s.paths.minutes,1440);
  const restored=reload(s);
  assert.equal(G.advance(restored,s.clock),null);
  assert.equal(G.advance(restored,s.clock-1),null);
  const next=G.advance(restored,restored.clock+60000,rng(128));
  assert.equal(next.dungeonSpeed,3);assert.equal(next.offline,false);
  assert.equal(next.dungeonTime,60000);assert.ok(next.kills>0&&next.wins>0);
  assert.equal(next.wins,restored.run.wins-s.run.wins);
  assert.equal(next.kills,restored.kills-s.kills);
});
test('关闭连战只结算剩余的一轮，无在途秘境不产生战斗奖励',()=>{
  const s=active();s.repeat=false;
  const e=G.advance(s,day,half,away);assert.equal(e.dungeonSpeed,1);
  assert.equal(s.run,null);assert.equal(s.result.status,'win');assert.equal(e.wins,1);
  assert.equal(e.kills,G.zones[0].mobs.length);assert.ok(e.dungeonTime>0&&e.dungeonTime<60000);
  const idle=G.advance(s,day*2,half,away);
  for(const k of ['kills','gear','pills','divine','dungeonTime','wins','battleXP'])assert.equal(idle[k],0);
});
test('V11.12 与 V11.13 秘境余数无损迁移，读档不重复放大',()=>{
  const s=active();s.lootCarry={xp:29,stones:17,divisor:30};
  s.run.elapsed=175;
  const last=reload(s);
  assert.equal(last.run.elapsed,525);assert.equal(last.speed,3);
  assert.deepEqual(last.lootCarry,{xp:174,stones:102,divisor:180});
  assert.deepEqual(reload(last),last);
  s.lootCarry={xp:9,stones:8};
  let a=reload(s);
  assert.deepEqual(a.lootCarry,{xp:162,stones:144,divisor:180});
  assert.deepEqual(reload(a),a);
  const start=a.stones,oldXP=a.xp;
  for(let j=0;j<3;j++){
    a.run.enemy=1;G.beat(a,half);
    if(j<2)G.beat(a,half);
    a=reload(a);
  }
  assert.equal(a.xp-oldXP,1);
  assert.equal(a.stones-start,1);
  assert.deepEqual(a.lootCarry,{xp:12,stones:99,divisor:180});
  assert.throws(()=>reload({...s,lootCarry:{xp:1,stones:2,divisor:29}}));
});
test('装备、丹药、精英材料分开调节，首通与重复通关均不再抽取山中奇遇',()=>{
  assert.equal(G.gearRates.normal,.01/3);assert.equal(G.gearRates.elite,.01);
  assert.equal(G.pillRates.mob,.005/3);assert.equal(G.pillRates.boss,.04/3);
  assert.equal(G.X.materialRate,.04);
  for(const [tier,rate] of [.06,.08,.09,.10].entries())assert.equal(G.bossGearRate(tier),rate/3);
  for(const z of G.zones){
    const b={z:z.i,w:z.mobs.length-1};
    for(const first of [true,false])for(const hit of [true,false]){
      const s=active();s.clears[z.i]=first?0:1;
      const eps=hit?1e-8:0;
      const values=[...(first?[]:[.9]),(.035+.01*z.i)*(.2/3)-eps,...(hit?[.5]:[])];
      const materials=G.X.drops(s,b,z.boss,()=>{assert.ok(values.length);return values.shift()},first);
      assert.equal(materials,first);assert.equal(values.length,0);
      assert.equal(s.paths.gems,undefined);
      assert.equal(s.paths.omen,-1);
    }
  }
});

test('离线不满一分钟也固定一倍速，切换设置或读档不加速、不重复发奖',()=>{
  const s=active(),t=active(1);
  const a=rng(95),b=rng(95);
  for(const ms of [349,350,700,1049,1050,2001,5000,9000,36000]){
    G.advance(s,ms,a,away);G.advance(t,ms,b);
    G.setSpeed(s,s.speed===1?3:1);
    assert.equal(G.battleSpeed(s,true),1);
    assert.deepEqual(s.run,t.run);assert.deepEqual(s.lootCarry,t.lootCarry);
    if(ms<1050)assert.equal(s.run.reward.kills,0);
    assert.deepEqual(reload(s).run,s.run);
  }
  assert.ok(s.run.wins>0);
});
test('在连战、单轮和离线间切换保留当前回合进度，恢复在线后按所选速度推进',()=>{
  const s=active();
  s.run.enemy=1;
  G.advance(s,525,half,away);G.setRepeat(s,false);
  assert.equal(G.battleSpeed(s),3);assert.equal(s.run.elapsed,525);
  G.setSpeed(s,1);assert.equal(s.run.elapsed,525);
  G.setSpeed(s,3);G.setRepeat(s,true);
  assert.equal(s.run.elapsed,525);assert.equal(s.run.reward.kills,0);
  G.setRepeat(s,false);
  G.advance(s,699,half);assert.equal(s.run.reward.kills,0);
  G.advance(s,700,half);assert.equal(s.run.reward.kills,1);
  assert.equal(s.run.elapsed,0);
  const t=reload(s);
  G.setRepeat(t,true);G.advance(t,1049,half);assert.equal(t.run.between,1);
  G.advance(t,1050,half);assert.equal(t.run.w,1);assert.equal(t.run.reward.kills,1);
});
test('自动连战开关不限制通天塔、破境试炼和问道试炼的手动速度',()=>{
  for(const start of [s=>G.startTower(s),s=>G.startTrial(s,6),s=>G.startVow(s,0)]){
    const s=G.fresh(0,half);s.lv=53;s.xp=G.need(s.lv);
    s.clears[0]=1;s.road.marks[0]=7;
    assert.equal(start(s),'');assert.ok(s.repeat);assert.equal(G.autoDungeon(s),false);
    assert.equal(G.battleSpeed(s),3);G.advance(s,349,half);
    assert.equal(s.run.turn,0);
    G.advance(s,350,half);
    assert.ok(!s.run||s.run.turn===1);
    const report=G.advance(s,day,half);
    assert.equal(report.dungeonTime,0);assert.equal(s.run,null);
  }
});

test('V11.14 连战和单轮的回合进度、已赚分数只转换一次',()=>{
  for(const repeat of [true,false])for(const speed of [1,3]){
    const s=active(speed);s.repeat=repeat;
    s.lootCarry={xp:59,stones:37,divisor:60};s.run.elapsed=repeat?820:175;
    const t=reload(s);
    assert.deepEqual(t.lootCarry,{xp:177,stones:111,divisor:180});
    assert.equal(t.run.elapsed,repeat?820:175*speed);
    assert.deepEqual(reload(t),t);assert.equal(t.speed,speed);
    t.run.enemy=1;
    G.advance(t,1049-t.run.elapsed,half,away);
    assert.equal(t.run.reward.kills,0);assert.equal(t.run.elapsed,1049);
    G.advance(t,t.clock+1,half);
    assert.equal(t.run.reward.kills,1);assert.equal(t.run.elapsed,speed-1);
    assert.equal(t.run.reward.xp,1);assert.equal(t.run.reward.stones,0);
  }
});

test('在线三倍与等回合的一倍连战战果逐项相同，洞府和药效只随实时时间推进',()=>{
  for(const tier of [0,1,2,3]){
    const s=active();G.finish(s,'leave');G.start(s,0,tier);
    s.paths.build.fill(1);s.buffs[1]=4*hour;
    const single=reload(s),offline=reload(s);G.setSpeed(single,1);
    const r=G.advance(s,hour,rng(351)),one=G.advance(single,3*hour,rng(351)),off=G.advance(offline,3*hour,rng(351),away);
    assert.equal(r.dungeonSpeed,3);assert.equal(one.dungeonSpeed,1);assert.equal(off.dungeonSpeed,1);
    assert.equal(r.offline,false);assert.equal(off.offline,true);
    assert.equal(s.paths.minutes,60);assert.equal(single.paths.minutes,180);
    assert.equal(single.clock-s.clock,2*hour);assert.equal(s.buffs[1]-s.clock,3*hour);
    assert.equal(s.stones-s.run.reward.stones,120+12*10);
    assert.equal(offline.speed,3);assert.ok(r.kills>0&&r.gear>0&&r.wins>0);
    for(const t of [single,offline]){
      assert.deepEqual(t.run,s.run);assert.deepEqual(t.lootCarry,s.lootCarry);
      assert.deepEqual(t.bag,s.bag);assert.deepEqual(t.vault,s.vault);
    }
  }
});

test('频繁切后台与换倍速不丢失零头，在线三倍只增加回合数',()=>{
  let s=active(),elapsed=0;
  const t=active(1),a=rng(799),b=rng(799);
  for(let i=0;i<180;i++){
    const offline=i%3===1,ms=127+i*7;
    G.setSpeed(s,i%4===0?1:3);
    elapsed+=ms*(offline?1:s.speed);
    G.advance(s,s.clock+ms,a,{offline});
    if(i%17===0)s=reload(s);
    assert.equal(s.run.elapsed,elapsed%1050);
  }
  G.advance(t,elapsed,b);
  assert.deepEqual(s.run,t.run);assert.deepEqual(s.lootCarry,t.lootCarry);
});
