'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs');
const reload=s=>G.restore(JSON.stringify(s)),half=()=>.5;
const item=s=>G.makeGear(s,7,0,3,half);

test('旧九境、十三档强化和四档灵纹按合并时的规则迁移，调低倍率不额外升阶，第二次读档不再改动',()=>{
  const original=[0,3,6,9,12,15,27,42,60,84,108,126,144];
  for(const [realm,rate] of [3,3,4,6,10,12,12,12,12].entries()){
    const s=role(realm*9);s.forgeVersion=1;
    for(let level=0;level<=12;level++)for(let mark=0;mark<=3;mark++){
      const g=item(s);g.forge=level;
      if(level>=3&&level<12)g.forgeFails=2;
      if(mark)g.mark=mark;
      g.attune=level%3;g.locked=true;s.bag.push(g);
    }
    const t=reload(s);
    assert.deepEqual([t.stones,t.paths.iron,t.paths.runes,t.forgeVersion],[s.stones,s.paths.iron,s.paths.runes,3]);
    for(const [i,old] of s.bag.entries()){
      const g=t.bag[i],mark=old.mark||0;
      const expected=original.findIndex((v,i)=>i>=old.forge&&v>=old.forge*rate);
      assert.equal(g.forge,expected);
      const pct=G.Temper.bonus(expected);
      assert.equal(G.boost(t,g),Math.round(old.value*(1+pct/100)));
      assert.equal(G.boost(t,g),G.boost(t,{...g,mark:0}));
      assert.ok((g.mark||0)>=Math.max(mark,G.Temper.markAt(g.forge)));
      assert.equal(g.attune,old.attune);assert.equal(g.forgeFails,old.forgeFails?10:undefined);
      assert.deepEqual(G.Temper.attune(g),[6,10,4]);
    }
    assert.deepEqual(reload(t),t);
  }
});

test('连续掉级读档后继承，保底随强化走，灵纹石只在合成仙纹时支付一次',()=>{
  let s=role(0);
  s.paths.runes=48;s.paths.iron=1000000;s.stones=100000000;
  s.equip[0]=Object.assign(item(s),{forge:14,mark:3,attune:2,locked:true});
  const spare=Object.assign(item(s),{forge:2,mark:1,attune:0,locked:true});
  s.bag.push(spare);
  for(const level of [13,12]){
    assert.match(G.forge(s,0,()=>.9999),/降至/);
    s=reload(s);assert.equal(s.equip[0].forge,level);
    assert.equal(s.paths.runes,48);
  }
  const before=structuredClone(s),q=G.inheritQuote(s,spare.id);
  assert.deepEqual(s,before);assert.deepEqual(q.up.forgeMemory,{14:1,15:1});
  q.up.forgeMemory[15]=2;assert.deepEqual(s,before);
  assert.equal(G.inheritEquip(s,spare.id),'');s=reload(s);
  assert.equal(s.equip[0].id,spare.id);
  const expected={...before.equip[0],forge:2,mark:1,attune:0};delete expected.forgeMemory;
  assert.deepEqual(s.bag[0],expected);
  for(const level of [13,14]){
    assert.equal(G.forge(s,0,()=>0),'');s=reload(s);
    assert.equal(s.equip[0].forge,level);assert.equal(s.equip[0].forgeFails,1);
  }
  for(let count=2;count<=10;count++){
    assert.match(G.forge(s,0,()=>.99),/降至/);
    assert.equal(G.forge(s,0,()=>0),'');s=reload(s);
    assert.equal(s.equip[0].forgeFails,count);
  }
  assert.equal(s.equip[0].forgeFails,10);assert.equal(s.paths.runes,48);
  assert.equal(G.forge(s,0,()=>assert.fail('保底不应抽取随机数')),'');
  assert.equal(s.paths.runes,0);assert.equal(s.equip[0].mark,4);
  assert.equal(s.equip[0].attune,2);assert.equal(s.equip[0].forgeMemory,undefined);
  assert.deepEqual(reload(s),s);
});

test('神藏换装前检查满包，失败不改变原装备和待换神装，空出一格后正常交换',()=>{
  const s=role(80),g=s.equip[0]=Object.assign(item(s),{forge:20,mark:6,attune:1,locked:true});
  s.xp=0;const r=G.makeRelic(s,8,0,half);G.keep(s,r);
  s.bag=Array.from({length:G.BAG},()=>item(s));
  const snapshot=structuredClone(s);
  assert.match(G.inheritEquip(s,r.id),/一格行囊/);
  assert.ok(G.inheritEquip(s,-1));assert.ok(G.inheritEquip(s,g.id));
  assert.deepEqual(s,snapshot);
  s.bag.pop();assert.equal(G.inheritEquip(s,r.id),'');
  assert.equal(s.equip[0],r);assert.equal(r.mark,6);assert.equal(r.attune,1);
  assert.equal(g.forge,0);assert.equal(g.attune,undefined);assert.equal(g.mark,undefined);
  s.stones=850000;s.paths.iron=16000;
  assert.equal(G.forge(s,0,()=>0),'');assert.equal(r.forge,21);
  assert.deepEqual(reload(s),s);
});

test('拒绝高阶灵纹越级、越过保级点的保底记录及旧版越界数据',()=>{
  const s=role(),g=s.equip[0]=item(s);
  for(const state of [{forge:12,mark:4},{forge:14,mark:3,forgeMemory:{16:1}},
    {forge:18,mark:3,legacyAttune:true},{forge:20,mark:6,forgeMemory:{23:2}}]){
    s.equip[0]={...g,...state};assert.throws(()=>reload(s));
  }
  s.forgeVersion=1;
  for(const state of [{forge:13},{forge:12,forgeFails:1},{forge:3,legacyAttune:true}]){
    s.equip[0]={...g,...state};assert.throws(()=>reload(s));
  }
});
test('V20.169 旧版满保底只迁移一次，区分不同目标的进度，旧属性不补收玄铁',()=>{
  const s=role(25);s.forgeVersion=2;
  s.equip[0]=Object.assign(item(s),{forge:12,mark:3,attune:0,forgeFails:2,forgeMemory:{14:1,15:2}});
  s.stones=1e7;s.paths.iron=50000;
  const t=reload(s),g=t.equip[0];
  assert.equal(g.forgeFails,10);assert.deepEqual(g.forgeMemory,{14:1,15:10});
  assert.equal(t.paths.iron,s.paths.iron);assert.equal(g.attune,0);assert.deepEqual(reload(t),t);
  assert.equal(G.forge(t,0,()=>assert.fail('旧保底已满')),'');
  assert.equal(g.forgeFails,1);assert.match(G.forge(t,0,()=>.99),/降至/);
  assert.deepEqual(reload(t).equip[0].forgeMemory,{14:2,15:10});
  s.equip[0].forgeMemory[15]=3;assert.throws(()=>reload(s),/旧强化保底/);
});

test('普通装备和神装的灵纹本身不改变主属性、战力和出战面板，只有选中的淬炼生效',()=>{
  for(const divine of [false,true]){
    const s=role(80);s.clears.fill(1);
    const gears=s.equip=G.slots.map((_,i)=>divine?G.makeRelic(s,9,i,half):G.makeGear(s,9,i,4,half));
    const base=G.stats(s),score=gears.map(g=>G.score(s,g));
    for(const g of gears)g.mark=3;
    assert.deepEqual(G.stats(s),base);
    assert.deepEqual(gears.map(g=>G.score(s,g)),score);
    assert.equal(G.start(s,0,0),'');
    assert.equal(s.run.fighter.stats.atk,base.atk);
    const main=gears.map(g=>G.boost(s,g));
    gears[0].attune=0;
    assert.equal(G.stats(s).bonus.atk-base.bonus.atk,6);
    assert.equal(s.run.fighter.stats.atk,base.atk);
    gears[0].mark=1;
    assert.equal(G.stats(s).bonus.atk-base.bonus.atk,2);
    assert.deepEqual(gears.map(g=>G.boost(s,g)),main);
  }
});

test('微调只影响新面板，读档保留装备等级、材料、保底和进行中的旧战斗',()=>{
  const s=role(80);
  s.equip[0]=Object.assign(item(s),{forge:12,mark:3,locked:true,attune:0,forgeFails:10,forgeMemory:{14:2}});
  s.equip[1]=Object.assign(G.makeRelic(s,9,1,half),{forge:20,mark:6,attune:1});
  s.stones=1e7;s.paths.iron=50000;
  assert.equal(G.start(s,0,0),'');
  // Simulate the previous revision's +12 and +20 combat snapshot.
  const current=G.stats(s);
  s.run.fighter.stats.atk+=100;
  s.run.fighter.stats.def+=50;
  const t=reload(s);
  assert.deepEqual(t.run.fighter,s.run.fighter);
  assert.deepEqual(t.equip,s.equip);
  assert.deepEqual(G.stats(t),current);
  assert.deepEqual([t.stones,t.paths.iron,t.paths.runes],[s.stones,s.paths.iron,s.paths.runes]);
  assert.equal(G.forge(t,0,()=>assert.fail('满保底无需再次判定')),'');
  assert.equal(t.equip[0].forge,13);
  assert.equal(t.equip[0].forgeFails,2);
  assert.deepEqual(t.run.fighter,s.run.fighter);
});
