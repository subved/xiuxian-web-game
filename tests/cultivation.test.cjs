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
  assert.deepEqual(f.sources.map(a=>a[1]),[40,16,16,16,40,15,15]);
  assert.equal(f.pct,158);assert.equal(f.current,G.rate(s));
  assert.ok(!f.sources.some(([name])=>name==='星潮两件'));
  const without=s.equip.slice();without[3]=null;
  assert.equal(G.forecast(s,without).pct,f.pct);
  assert.equal(G.forecast(s,without).current,G.rate(s,without));
  assert.equal(G.consume(s,2),'');assert.equal(G.bonuses(s).speed,178);
  medicine(s,2);
  assert.equal(G.bonuses(s).speed,188);
  assert.equal(G.forecast(s).permanent,f.permanent);
  assert.equal(G.forecast(s).current,G.rate(s));
  assert.ok(G.forecast(s).saved>0);
  assert.deepEqual(G.forecast(reload(s)),G.forecast(s));
});
test('同源神装不参与星潮，换上两件葬星海普通装备仍有 15% 修速',()=>{
  const s=example('max'),half=()=>.5;
  assert.equal(G.itemName(s.equip[0]),'太初剑');
  assert.equal(G.itemName(s.equip[3]),'乾坤戒');
  s.equip[0]=G.makeGear(s,7,0,0,half);
  const one=G.forecast(s);
  assert.ok(!one.sources.some(([name])=>name==='星潮两件'));
  s.equip[3]=G.makeGear(s,7,3,0,half);
  const two=G.forecast(reload(s));
  assert.equal(two.pct,one.pct+15);
  assert.deepEqual(two.sources.filter(([name])=>name==='星潮两件'),[['星潮两件',15]]);
});
test('只有灵根品阶影响出生修速，五行、功法资质与战斗倍速不重复加成',()=>{
  const s=example('start');s.fate.apt.fill(100);
  for(let i=0;i<G.roots.length;i++){
    s.fate.root=i;s.speed=i%2?1:3;assert.equal(G.rate(s),.55);
  }
  const item=G.makeGear(s,0,0,0,rng(6));item.mods=[['speed',1]];
  s.equip[0]=item;
  assert.equal(G.rate(reload(s)),.555);
  G.join(s,1);assert.equal(G.rate(s),.555);
  X.act(s,'build',1);assert.equal(G.rate(s),.575);
  assert.equal(G.consume(s,2),'');assert.equal(G.rate(s),.675);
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
    assert.equal(t.xp,lump.xp);assert.equal(t.clock,lump.clock);
  }
});
test('延长凝元丹、清心丹与旧档重叠药效，分段结算不吞时间',()=>{
  const s=example('mid');s.buffs[2]=10*minute;s.paths.effects[0]=8*minute;
  G.advance(s,9*minute);assert.equal(s.buffs[2]-s.clock,9*minute);
  s.paths.artOwned[1]=true;s.paths.artifact=1;s.paths.spirits[1]=true;s.paths.artLv=5;
  medicine(s,2);assert.equal(s.paths.effects[0]-s.clock,30*minute);
  G.consume(s,2);G.advance(s,10*minute);
  assert.deepEqual(G.forecast(s).queue,[['凝元丹',30,29*minute],['清心丹',20,19*minute]]);
  const t=reload(s);G.advance(t,58*minute);
  assert.deepEqual(G.forecast(t).queue,[]);
  assert.equal(G.rate(t),G.forecast(t).permanent);
  const u=reload(s),report=G.advance(u,3*R.day);
  assert.equal(report.practice,R.day);assert.equal(u.clock,3*R.day);assert.equal(G.forecast(u).queue.length,0);
});
test('吐纳和聚灵丹按常驻静修结算，不复制限时药力，也不推进时钟',()=>{
  for(const buff of ['none','essence','clear','both']){
    const s=example('mid'),initial=G.rate(s),time=s.clock;
    if(buff==='clear'||buff==='both')G.consume(s,2);
    if(buff==='essence'||buff==='both')medicine(s);
    assert.equal(G.breathe(s),'');assert.equal(s.xp,Math.round(initial*5));
    assert.equal(G.consume(s,0),'');assert.equal(s.xp,Math.round(initial*5)+Math.round(initial*60));
    assert.equal(s.clock,time);
    assert.equal(s.nextTap,30000);assert.equal(s.buffs[0],300000);
  }
});
test('分段计时与实测圆满时刻吻合，含药效中途耗尽与不同配装',()=>{
  for(const name of ['start','mid','sword','valley','max']){
    const s=example(name),level=s.lv;
    s.auto=false;s.buffs[2]=10*minute;s.paths.effects[0]=30*minute;
    const f=G.forecast(s);
    assert.equal(f.wait,f.xpTime);assert.equal(f.remaining,G.need(level)-s.xp);
    while(s.clock+R.day<f.wait)G.advance(s,s.clock+R.day);
    G.advance(s,f.wait-1);assert.equal(G.ready(s),false,name);
    G.advance(s,f.wait);assert.equal(G.ready(s),true,name);
    assert.equal(s.lv,level);
    assert.equal(G.forecast(s).wait,0);
  }
  assert.ok(measure('max').both.savedSeconds>0);
  assert.deepEqual(measure('valley').both,measure('sword').both);
  assert.ok(measure('sword').both.savedSeconds>250);
});
test('渡劫八重修为未满时仍可加速，足够满级才限制修炼药，不影响战斗丹药',()=>{
  const s=example('valley');s.paths.medicine[2]=1;s.pills[2]=2;s.xp=Math.floor(G.need(s.lv)*.1);
  const wait=G.forecast(s).wait;
  assert.equal(G.practiceStop(s),'');assert.equal(G.consume(s,2),'');
  assert.ok(G.forecast(s).wait<wait);assert.equal(G.breathe(s),'');
  s.auto=false;s.xp=G.need(s.lv);s.buffs[2]=0;
  const before=JSON.stringify(s);
  assert.match(G.consume(s,2),/修为/);assert.match(G.consume(s,0),/修为/);
  assert.match(X.act(s,'drink',2),/修为/);assert.equal(JSON.stringify(s),before);
  assert.equal(G.consume(s,1),'');assert.equal(G.breathe(s),'');
  assert.equal(s.lv,80);assert.equal(G.rate(s),0);
  assert.match(G.consume(s,0),/修为/);assert.match(X.act(s,'drink',2),/修为/);
  assert.equal(s.paths.medicine[2],1);
});
test('所有境界掉落、炼器、铸造神装、洗练和重铸都只随机生成七类词条',()=>{
  const random=rng(717);
  const types=new Set(['atk','def','hp','crit','critDmg','arts','stones']);
  const check=g=>{
    assert.ok(g);
    const keys=g.mods.map(([key])=>key);
    assert.equal(keys.length,[1,1,2,3,4,5][g.q]);
    assert.equal(new Set(keys).size,keys.length);
    assert.ok(keys.every(k=>types.has(k)));
  };
  for(let lv=0;lv<=G.MAX;lv++){
    const s=example('start'),x=s.paths;
    s.lv=lv;
    for(let q=0;q<6;q++){
      check(G.makeGear(s,0,0,q,random));
      check(G.item(s,0,q%2===0,random));
    }
    check(G.rollRelic(s,0,false,()=>0));
    check(G.rollRelic(s,7,true,()=>0));
    s.clears[0]=1;x.build[3]=10;x.cores[0]=2;x.cores[2]=160;G.Bonds.bonds(s).ores[0]=24;
    x.iron=700;x.sand=100;s.stones=5000;
    assert.match(X.act(s,'smith',0,()=>.8),/炼成/);
    const item=s.bag[0];check(item);
    assert.match(X.gearAction(s,item,'wash',0,()=>.8),/洗练完成/);check(item);
    assert.match(X.gearAction(s,item,'reforge',0,()=>.8),/重铸为/);check(item);
    if(s.lv>=G.Bonds.bossLevel(G.Bonds.worldIds[0])){
      assert.match(X.act(s,'huntForge',0,random),/铸成/);
    }else{
      assert.match(X.act(s,'huntForge',0,random),/开放/);
      G.keep(s,G.rollRelic(s,0,true,()=>0));
    }
    check(s.vault[0]);
    assert.equal(G.equip(s,s.vault[0].id),'');
    assert.equal(G.forecast(s).pct,10);
    assert.deepEqual(reload(s).equip,s.equip);
  }
});
test('未满级旧装备可保留聚气，解锁洗练或重铸后永久移除',()=>{
  for(const action of ['wash','reforge']){
    const s=example('mid'),g=s.equip[0],x=s.paths;
    x.sand=1000;x.iron=100;s.stones=2000;
    assert.deepEqual(g.mods[0],['speed',8]);
    X.gearAction(s,g,'pin',0);
    X.gearAction(s,g,'wash',0,()=>.8);
    assert.deepEqual(reload(s).equip[0].mods[0],['speed',8]);
    const before=G.forecast(s).pct;
    X.gearAction(s,g,'pin',0);
    X.gearAction(s,g,action,0,()=>.8);
    assert.ok(g.mods.every(([key])=>key!=='speed'));
    assert.equal(G.forecast(reload(s)).pct,before-8);
  }
});
test('满级洗练保持旧锁定词条，原有聚气不再提高评分',()=>{
  const s=example('sword'),r=rng(31415),item=s.equip[0];
  item.pins=[0];s.paths.sand=5000;
  const speed=item.mods[0].slice();
  assert.equal(speed[0],'speed');
  const lower={...item,mods:[['speed',12],...item.mods.slice(1)]};
  assert.ok(G.score(s,item)>G.score(s,lower));
  s.lv=G.MAX;
  assert.equal(G.score(s,item),G.score(s,lower));
  X.gearAction(s,item,'wash',0,r);assert.deepEqual(item.mods[0],speed);
  item.pins=[];X.gearAction(s,item,'wash',0,r);
  assert.ok(item.mods.every(([key])=>key!=='speed'));
  assert.equal(reload(s).lv,80);
  for(let i=0;i<100;i++){
    for(const g of [G.item(s,8,true,r),G.makeRelic(s,7,3,r)])assert.ok(g.mods.every(([key])=>key!=='speed'));
  }
});
test('单项对照验证不同阶段的修速收益',()=>{
  const rows=require('./cultivation.cjs').sensitivity();
  assert.ok(rows.find(r=>r.label==='移除八级聚灵阵').hoursSaved<0);
  assert.ok(rows.find(r=>r.label==='四阶山河图').hoursSaved>0);
  assert.ok(rows.at(-1).hours>0);
  assert.ok(rows.filter(r=>r.label==='改为同身份灵犀谷').every(r=>r.hoursSaved===0));
  assert.equal(rows.find(r=>r.label==='旧神戒移除历史标记').hoursSaved,0);
  assert.equal(rows.find(r=>r.label==='第 4 件装备增加 14% 聚气').hoursSaved,0);
});
