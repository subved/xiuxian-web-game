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
    assert.deepEqual([t.stones,t.paths.iron,t.forgeVersion],[s.stones,s.paths.iron,4]);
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

test('连续掉级读档后继承，保底随强化走，首次升到 +15 自动获得仙纹',()=>{
  let s=role(0);
  s.paths.iron=1000000;s.stones=100000000;
  s.equip[0]=Object.assign(item(s),{forge:14,mark:3,attune:2,locked:true});
  const spare=Object.assign(item(s),{forge:2,mark:1,attune:0,locked:true});
  s.bag.push(spare);
  for(const level of [13,12]){
    assert.match(G.forge(s,0,()=>.9999),/降至/);
    s=reload(s);assert.equal(s.equip[0].forge,level);
    assert.ok(!('runes' in s.paths));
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
  assert.equal(s.equip[0].forgeFails,10);assert.ok(!('runes' in s.paths));
  assert.equal(G.forge(s,0,()=>assert.fail('保底不应抽取随机数')),'');
  assert.ok(!('runes' in s.paths));assert.equal(s.equip[0].mark,4);
  assert.equal(s.equip[0].attune,2);assert.equal(s.equip[0].forgeMemory,undefined);
  assert.deepEqual(reload(s),s);
});

test('神藏换装前检查满包，失败不改变原装备和待换神装，空出一格后正常交换',()=>{
  const s=role(80),g=s.equip[0]=Object.assign(item(s),{forge:20,mark:5,attune:1,locked:true});
  s.xp=0;const r=G.makeRelic(s,8,0,half);G.keep(s,r);
  s.bag=Array.from({length:G.BAG},()=>item(s));
  const snapshot=structuredClone(s);
  assert.match(G.inheritEquip(s,r.id),/一格行囊/);
  assert.ok(G.inheritEquip(s,-1));assert.ok(G.inheritEquip(s,g.id));
  assert.deepEqual(s,snapshot);
  s.bag.pop();assert.equal(G.inheritEquip(s,r.id),'');
  assert.equal(s.equip[0],r);assert.equal(r.mark,5);assert.equal(r.attune,1);
  assert.equal(g.forge,0);assert.equal(g.attune,undefined);assert.equal(g.mark,undefined);
  s.stones=850000;s.paths.iron=16000;
  assert.equal(G.forge(s,0,()=>0),'');assert.equal(r.forge,21);assert.equal(r.mark,6);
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
  const s=role(80);s.forgeVersion=3;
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
  assert.deepEqual(t.equip,[s.equip[0],{...s.equip[1],legacyDao:true},null,null]);
  assert.deepEqual(G.stats(t),current);
  assert.deepEqual([t.stones,t.paths.iron],[s.stones,s.paths.iron]);
  assert.equal(G.forge(t,0,()=>assert.fail('满保底无需再次判定')),'');
  assert.equal(t.equip[0].forge,13);
  assert.equal(t.equip[0].forgeFails,2);
  assert.deepEqual(t.run.fighter,s.run.fighter);
});

test('旧 +20 道纹与保底在退级、换装和重进后仍有效，抵达 +21 后清除旧档标记',()=>{
  const s=role(25);s.forgeVersion=3;s.stones=1e7;s.paths.iron=1e5;
  s.equip[0]=Object.assign(item(s),{forge:20,mark:6,attune:1,locked:true,forgeFails:9});
  const spare=item(s);s.bag.push(spare);
  let t=reload(s);
  for(const level of [19,18]){
    assert.match(G.forge(t,0,()=>.99),/降至/);t=reload(t);
    const g=t.equip[0];assert.equal(g.forge,level);assert.equal(g.legacyDao,true);
    assert.equal(g.mark,6);assert.equal(g.forgeMemory[21],10);
    assert.deepEqual(G.Temper.attune(g),[10,16,7]);
  }
  assert.equal(G.inheritEquip(t,spare.id),'');t=reload(t);
  const g=t.equip[0];
  assert.equal(g.legacyDao,true);assert.equal(t.bag[0].legacyDao,undefined);
  assert.deepEqual(g.forgeMemory,{20:1,21:10});
  for(const level of [19,20]){assert.equal(G.forge(t,0,()=>0),'');assert.equal(g.forge,level)}
  assert.equal(G.forge(t,0,()=>assert.fail('保底应生效')),'');
  assert.equal(g.forge,21);assert.equal(g.legacyDao,undefined);assert.equal(g.mark,6);assert.equal(g.attune,1);
  assert.deepEqual(reload(t),t);
});

test('上版已到 +21、+27 后退级的装备按新保护点恢复，超限装备截到 +30，重复读档不再改写',()=>{
  const s=role(80);s.forgeVersion=3;
  s.equip[0]=Object.assign(item(s),{forge:20,mark:6,forgeFails:3,forgeMemory:{22:10}});
  s.bag.push(Object.assign(item(s),{forge:26,mark:6,forgeMemory:{28:7}}));
  s.vault.push(Object.assign(G.makeRelic(s,9,1,half),{forge:38,mark:6,forgeFails:9,forgeMemory:{40:2}}));
  s.bag.push(Object.assign(item(s),{forge:30,mark:6,forgeFails:10}));
  const t=reload(s);assert.equal(t.forgeVersion,4);
  assert.deepEqual([t.stones,t.paths.iron],[s.stones,s.paths.iron]);
  for(const [g,level,fails] of [[t.equip[0],21,10],[t.bag[0],27,7],[t.vault[0],30,undefined],[t.bag[1],30,undefined]]){
    assert.equal(g.forge,level);assert.equal(g.mark,6);
    assert.equal(g.forgeFails,fails);assert.equal(g.forgeMemory,undefined);assert.equal(g.legacyDao,undefined);
  }
  const capped=t.vault[0];
  assert.deepEqual([G.forgeChance(capped),G.forgeIron(capped),G.itemForgePrice(capped)],[0,0,0]);
  assert.match(G.forgeItem(t,capped.id,()=>assert.fail('满级无需掷骰')),/上限/);
  assert.deepEqual(reload(t),t);
});

test('读档先校验旧版保护点与失败计数，新版禁止伪造旧道纹和超过 +30 的记录',()=>{
  const s=role(80);
  for(const bad of [{forge:18,mark:6,legacyDao:true},{forge:20,mark:6},{forge:21,mark:6,legacyDao:true},
    {forge:30,forgeFails:1},{forge:31},{forge:20,forgeMemory:{22:1}}]){
    s.equip[0]=Object.assign(item(s),bad);assert.throws(()=>reload(s));
  }
  s.forgeVersion=3;
  for(const bad of [{forge:20,mark:6,legacyDao:true},{forge:20,forgeMemory:{22:11}},{forge:21,forgeMemory:{23:1}},
    {forge:30,forgeFails:11},{forge:31,forgeMemory:{33:1}}]){
    s.equip[0]=Object.assign(item(s),bad);assert.throws(()=>reload(s));
  }
});
