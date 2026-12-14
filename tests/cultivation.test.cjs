'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,rng}=require('./progression.cjs');
const {measure,example}=require('./cultivation.cjs');
const {X,Road:R}=G;
const reload=s=>G.restore(JSON.stringify(s));
const minute=60000;
function medicine(s,i=0){
  s.paths.medicine[i]++;
  return X.act(s,'drink',i);
}
test('常驻明细、试穿、加算和两种药效使用同一份数值',()=>{
  const s=example('max'),f=G.forecast(s);
  assert.deepEqual(f.sources.map(a=>a[1]),[40,25,16,16,16,16,15,10,15,40,20,50,15]);
  assert.equal(f.pct,294);assert.equal(f.current,G.rate(s));
  const without=s.equip.slice();without[3]=null;
  assert.equal(G.forecast(s,without).pct,294-16-15-10-15);
  assert.equal(G.forecast(s,without).current,G.rate(s,without));
  assert.equal(G.consume(s,2),'');assert.equal(G.bonuses(s).speed,314);
  medicine(s,2);
  assert.equal(G.bonuses(s).speed,324);
  assert.equal(G.forecast(s).permanent,f.permanent);
  assert.equal(G.forecast(s).current,G.rate(s));
  assert.equal(G.forecast(s).saved,0);
  assert.deepEqual(G.forecast(reload(s)),G.forecast(s));
});
test('只有灵根品阶影响出生修速，五行、功法资质与战斗倍速不重复加成',()=>{
  const s=example('start');s.fate.apt.fill(100);
  for(let i=0;i<G.roots.length;i++){
    s.fate.root=i;s.speed=i%2?1:3;assert.equal(G.rate(s),.55);
  }
  const item=G.makeGear(s,0,0,0,rng(6));item.mods=[['speed',1]];
  s.equip[0]=item;
  assert.equal(G.rate(reload(s)),.555);
  G.join(s,1);assert.equal(G.rate(s),.68);
  X.act(s,'build',1);assert.equal(G.rate(s),.7);
  assert.equal(G.consume(s,2),'');assert.equal(G.rate(s),.8);
});
test('清心丹与凝元丹服用顺序无关，先结算凝元，再结算完整的清心时间',()=>{
  for(const order of [0,1]){
    const s=example('start');s.auto=false;
    if(order)medicine(s);
    assert.equal(G.consume(s,2),'');
    if(!order)medicine(s);
    assert.deepEqual(G.forecast(s).queue,[['凝元丹',30,600000],['清心丹',20,600000]]);
    const lump=reload(s);G.advance(lump,21*minute);
    G.advance(s,599999);assert.equal(G.rate(s),.7);
    assert.equal(s.buffs[2]-s.clock,600000);
    const t=reload(s);G.advance(t,600000);
    assert.equal(G.rate(t),.65);assert.equal(t.buffs[2]-t.clock,600000);
    G.advance(t,1200000);assert.equal(G.rate(t),.55);
    G.advance(t,21*minute);
    assert.equal(t.xp,18+600*.7+600*.65+60*.55);
    assert.equal(t.xp,lump.xp);assert.equal(t.road.time,lump.road.time);
  }
});
test('延长凝元丹、清心丹与旧档重叠药效，分段结算不吞时间',()=>{
  const s=example('mid');s.buffs[2]=10*minute;s.paths.effects[0]=8*minute;
  G.advance(s,9*minute);assert.equal(s.buffs[2]-s.clock,9*minute);
  s.paths.artifact=1;s.paths.awake=true;s.paths.artLv=5;
  medicine(s,2);assert.equal(s.paths.effects[0]-s.clock,60*minute);
  G.consume(s,2);G.advance(s,10*minute);
  assert.deepEqual(G.forecast(s).queue,[['凝元丹',30,59*minute],['清心丹',20,19*minute]]);
  const t=reload(s);G.advance(t,88*minute);
  assert.deepEqual(G.forecast(t).queue,[]);
  assert.equal(G.rate(t),G.forecast(t).permanent);
  const u=reload(s);G.advance(u,3*R.day);
  assert.equal(u.road.time,s.road.time+R.day);assert.equal(G.forecast(u).queue.length,0);
});
test('吐纳和聚灵丹按常驻静修结算，不复制限时药力，也不增加周天',()=>{
  for(const buff of ['none','essence','clear','both']){
    const s=example('mid'),initial=G.rate(s),time=s.road.time;
    if(buff==='clear'||buff==='both')G.consume(s,2);
    if(buff==='essence'||buff==='both')medicine(s);
    assert.equal(G.breathe(s),'');assert.equal(s.xp,Math.round(initial*5));
    assert.equal(G.consume(s,0),'');assert.equal(s.xp,Math.round(initial*5)+Math.round(initial*60));
    assert.equal(s.road.time,time);
    assert.equal(s.nextTap,30000);assert.equal(s.buffs[0],300000);
  }
});
test('分段计时与实测圆满时刻吻合，含药效中途耗尽和等待周天',()=>{
  for(const name of ['start','mid','sword','valley','max']){
    const s=example(name),level=s.lv;
    s.auto=false;s.buffs[2]=10*minute;s.paths.effects[0]=30*minute;
    const f=G.forecast(s);
    assert.equal(f.wait,Math.max(f.cycle,f.xpTime));
    while(s.clock+R.day<f.wait)G.advance(s,s.clock+R.day);
    G.advance(s,f.wait-1);assert.equal(G.ready(s),false,name);
    G.advance(s,f.wait);assert.equal(G.ready(s),true,name);
    assert.equal(s.lv,level);
    assert.equal(G.forecast(s).wait,0);
  }
  assert.equal(measure('valley').both.savedSeconds,0);
  assert.ok(measure('sword').both.savedSeconds>250);
});
test('渡劫八重若只等周天，省下修炼药。换装后重新评估，不影响战斗丹药',()=>{
  const s=example('valley');s.paths.medicine[2]=1;
  const before=JSON.stringify(s);
  assert.match(G.consume(s,2),/周天/);assert.match(G.consume(s,0),/周天/);
  assert.match(X.act(s,'drink',2),/周天/);assert.match(G.breathe(s),/周天/);
  assert.equal(JSON.stringify(s),before);
  assert.equal(G.consume(s,1),'');assert.equal(G.unequip(s,3),'');
  assert.equal(G.practiceStop(s),'');assert.equal(G.consume(s,2),'');
  s.xp=G.need(s.lv);assert.match(X.act(s,'drink',2),/修为/);
  s.auto=false;s.road.time=R.at[80];assert.equal(G.breathe(s),'');
  assert.equal(s.lv,80);assert.equal(G.rate(s),0);
  assert.match(G.consume(s,0),/修为/);assert.match(X.act(s,'drink',2),/修为/);
  assert.equal(s.paths.medicine[2],1);
});
test('满级不再随机生成聚气，洗练保持旧锁定词条，原有聚气不再提高评分',()=>{
  const s=example('sword'),r=rng(31415),item=s.equip[0];
  item.pins=[0];s.paths.sand=5000;
  const speed=item.mods[0].slice();
  assert.equal(speed[0],'speed');
  const lower={...item,mods:[['speed',12],...item.mods.slice(1)]};
  assert.ok(G.score(s,item)>G.score(s,lower));
  s.lv=G.MAX;s.road.time=R.at[80];
  assert.equal(G.score(s,item),G.score(s,lower));
  X.gearAction(s,item,'wash',0,r);assert.deepEqual(item.mods[0],speed);
  item.pins=[];X.gearAction(s,item,'wash',0,r);
  assert.ok(item.mods.every(([key])=>key!=='speed'));
  assert.equal(reload(s).lv,80);
  for(let i=0;i<100;i++){
    for(const g of [G.item(s,8,true,r),G.legend(s,7,r)])assert.ok(g.mods.every(([key])=>key!=='speed'));
  }
});
test('单项对照区分修速收益与周天上限',()=>{
  const rows=require('./cultivation.cjs').sensitivity();
  assert.equal(rows.find(r=>r.label==='移除八级聚灵阵').hoursSaved,-5.584);
  assert.equal(rows.find(r=>r.label==='四阶山河图').hoursSaved,3.243);
  assert.equal(rows.at(-1).hours,63);
  assert.equal(rows.at(-2).hours,63);
});
