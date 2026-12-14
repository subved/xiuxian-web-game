'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,rng}=require('./progression.cjs');
const hour=3600000,day=24*hour,half=()=>.5;
const reload=s=>G.restore(JSON.stringify(s));
function active(speed=3){
  const s=G.fresh(0,half);G.chooseRole(s,'female','云岫');
  s.lv=26;s.road.time=G.Road.at[s.lv];s.auto=false;s.speed=speed;
  s.paths.omen=0;s.clears[0]=2;s.kills=100;s.paths.depths[0]=3;
  assert.equal(G.start(s,0,1),'');
  return s;
}
test('离线 24 小时不中断连战，分三次八小时只有洞府收成次数不同',()=>{
  assert.equal(G.CAP,day);assert.equal(G.ESTATE_CAP,8*hour);
  const s=active(1);s.paths.build[2]=1;s.buffs[1]=9*hour;
  const t=reload(s),r=rng(5281);
  const report=G.advance(s,day,rng(5281));
  const e1=G.advance(t,8*hour,r),e2=G.advance(t,16*hour,r),e3=G.advance(t,day,r);
  for(const key of ['kills','gear','divine','wins','pills','battleXP','dungeonTime']){
    assert.equal(report[key],e1[key]+e2[key]+e3[key],key);
  }
  assert.ok(e2.wins>0&&e3.kills>0&&e3.gear>0);
  assert.equal(report.dungeonTime,day);assert.equal(report.estate,8*hour);
  assert.deepEqual(s.run,t.run);assert.deepEqual(s.lootCarry,t.lootCarry);
  assert.equal(t.stones-s.stones,192*10);assert.equal(t.paths.iron-s.paths.iron,192);
  assert.equal(s.paths.minutes,480);assert.equal(t.paths.minutes,1440);
  assert.equal(s.road.time,t.road.time);assert.equal(s.xp,t.xp);
});
test('分帧与同步结算使用同一战斗序列，离线超过一天截断，恢复后不等次日',()=>{
  const s=active(),other=reload(s);
  const task=G.settlement(s,2*day+1,rng(812));
  let last=0,part=task.next();
  while(!part.done){
    assert.ok(last<part.value&&part.value<1);last=part.value;
    part=task.next();
  }
  assert.ok(last>.95);
  const report=part.value,second=G.advance(other,day,rng(812));
  assert.deepEqual(report,second);assert.deepEqual(s.run,other.run);
  assert.equal(report.dungeonTime,day);assert.equal(report.wins,s.run.wins);
  assert.equal(s.clock,2*day+1);assert.equal(s.paths.minutes,480);
  const restored=reload(s);
  assert.equal(G.advance(restored,s.clock),null);
  assert.equal(G.advance(restored,s.clock-1),null);
  const next=G.advance(restored,restored.clock+60000,rng(128));
  assert.equal(next.dungeonTime,60000);assert.ok(next.kills>0&&next.wins>0);
  assert.equal(next.wins,restored.run.wins-s.run.wins);
  assert.equal(next.kills,restored.kills-s.kills);
});
test('关闭连战只结算剩余的一轮，无在途秘境不产生战斗奖励',()=>{
  const s=active();s.repeat=false;
  const e=G.advance(s,day,half);
  assert.equal(s.run,null);assert.equal(s.result.status,'win');assert.equal(e.wins,1);
  assert.equal(e.kills,G.zones[0].mobs.length);assert.ok(e.dungeonTime>0&&e.dungeonTime<60000);
  const idle=G.advance(s,day*2,half);
  for(const k of ['kills','gear','pills','divine','dungeonTime','wins','battleXP'])assert.equal(idle[k],0);
});
test('V11.12 已积累的十分之一余数只换算一次，后续收益按三十分之一累计',()=>{
  const s=active();s.lootCarry={xp:9,stones:8};
  let a=reload(s);
  assert.deepEqual(a.lootCarry,{xp:27,stones:24,divisor:30});
  assert.deepEqual(reload(a),a);
  const start=a.stones,oldXP=a.xp;
  for(let j=0;j<3;j++){
    a.run.enemy=1;G.beat(a,half);
    if(j<2)G.beat(a,half);
    a=reload(a);
  }
  assert.equal(a.xp-oldXP,1);
  assert.equal(a.stones-start,1);
  assert.deepEqual(a.lootCarry,{xp:2,stones:21,divisor:30});
  assert.throws(()=>reload({...s,lootCarry:{xp:1,stones:2,divisor:29}}));
});
test('所有难度的常规掉率与神装概率缩为三分之一，宝石和奇遇只折算一次',()=>{
  assert.equal(G.gearRates.normal,.01/3);assert.equal(G.gearRates.elite,.03/3);
  assert.equal(G.pillRates.mob,.01/3);assert.equal(G.pillRates.boss,.08/3);
  assert.equal(G.X.materialRate,.2/3);
  for(const [tier,rate] of [.06,.08,.10,.12].entries())assert.equal(G.bossGearRate(tier),rate/3);
  for(const z of G.zones){
    const b={z:z.i,w:z.mobs.length-1};
    for(const hit of [true,false]){
      const s=active();s.clears.fill(1);s.paths.omen=-1;
      const eps=hit?1e-8:0;
      const values=[.9,(.035+.01*z.i)*G.X.materialRate-eps,...(hit?[.5]:[]),.055*G.X.materialRate-eps,.5];
      G.X.drops(s,b,z.boss,()=>values.shift());
      assert.equal(s.paths.gems[1],Number(hit));
      assert.equal(s.paths.omen>=0,hit);
    }
  }
});
