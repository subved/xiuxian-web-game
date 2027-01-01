'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const T=require('../temper.js');
const purse=()=>({stones:100000000,paths:{iron:5000000,runes:500}});
const gear=forge=>({forge,mark:T.markAt(forge),locked:false});
const noRoll=()=>assert.fail('必成和材料不足不应消耗随机数');
const win=()=>0,loss=()=>.99999;

test('强化逐级报价与境界无关，+20 后费用与主属性继续增加',()=>{
  const stones=[56,105,210,420,840,1750,3850,10500,24500,63000,175000,420000];
  const iron=[1,1,1,3,5,16,60,180,500,1400,3600,7200];
  const rates=[100,100,100,95,90,85,80,75,65,55,55,50,50,40,30,30,25,20,20,20];
  for(let n=1;n<=100;n++){
    const g=gear(n-1),s=purse(),q=T.quote({...s,lv:0},g);
    const expected={stones:stones[n-1]??(n-4)*50000,iron:iron[n-1]??(n-5)*1000,chance:rates[n-1]??20};
    assert.deepEqual(T.prices(n),expected);
    assert.deepEqual(T.quote({...s,lv:80},g),q);
    assert.equal(q.target,n);
    assert.deepEqual({stones:q.stones,iron:q.iron,chance:q.chance},expected);
    assert.ok(T.bonus(n)>T.bonus(n-1));
  }
  assert.deepEqual(Array.from({length:21},(_,i)=>T.bonus(i)),[0,3,6,9,12,15,30,45,60,80,100,120,142,148,154,160,166,172,178,184,190]);
  for(let n=13;n<=100;n++)assert.equal(T.bonus(n)-T.bonus(n-1),n<=20?6:1);
  const g=gear(100),s=purse();
  assert.equal(T.forge(s,g,win),'');
  assert.equal(g.forge,101);assert.equal(g.mark,6);
  assert.match(T.forge(s,g,loss),/降至 \+100/);
  assert.equal(g.forge,100);assert.equal(g.mark,6);assert.ok(T.valid(g));
});

test('所有灵纹均不参与主属性倍率，强化 +13 至 +20 每级增加基础值的 6%',()=>{
  for(const [level,pct] of [[0,100],[5,115],[6,130],[7,145],[8,160],[12,242],[15,260],[18,278],[20,290],[99,369]]){
    assert.ok(Math.abs(T.factor(level)*100-pct)<1e-10);
    for(let mark=0;mark<T.marks.length;mark++)assert.equal(T.factor(level,mark),T.factor(level));
  }
  for(const m of T.marks)assert.ok(!Object.hasOwn(m,'bonus'));
});

test('每个关口预先校验三种材料，失败扣灵石与玄铁，成功才扣灵纹石并锁定',()=>{
  const fees=new Map([[5,8],[8,16],[12,24],[15,48],[18,96],[20,192]]);
  let tier=0;
  for(let n=1;n<=20;n++){
    const s=purse(),g=gear(n-1),q=T.quote(s,g);
    if(fees.has(n))tier++;
    assert.equal(q.nextMark,tier);assert.equal(q.runes,fees.get(n)||0);
    for(const name of ['stones','iron','runes']){
      if(!q[name])continue;
      const low=purse();
      (name==='stones'?low:low.paths)[name]=q[name]-1;
      const snapshot=structuredClone([low,g]);
      assert.match(T.forge(low,g,noRoll),/不足，还差 1/);
      assert.deepEqual([low,g],snapshot);
    }
    if(q.chance<100){
      const a=purse(),b={...g};
      assert.match(T.forge(a,b,()=>q.chance/100),/强化失败/);
      assert.equal(b.forge,q.down);assert.equal(b.locked,false);
      assert.equal(a.stones,s.stones-q.stones);assert.equal(a.paths.iron,s.paths.iron-q.iron);
      assert.equal(a.paths.runes,s.paths.runes);assert.equal(b.mark,g.mark);assert.ok(T.valid(b));
    }
    const exact={stones:q.stones,paths:{iron:q.iron,runes:q.runes}};
    assert.equal(T.forge(exact,g,q.chance===100?noRoll:win),'');
    assert.deepEqual(exact,{stones:0,paths:{iron:0,runes:0}});
    assert.equal(g.forge,n);assert.equal(g.mark,tier);assert.ok(T.valid(g));
    assert.equal(g.locked,fees.has(n));assert.equal(g.attune,undefined);
  }
});

test('掉落自带天纹不再支付低阶费用；灵纹属性随装备提升，旧淬炼不缩水',()=>{
  const s=purse(),g={forge:0,mark:3,attune:1};
  s.paths.runes=0;
  for(let i=1;i<=14;i++){
    assert.equal(T.quote(s,g).runes,0);assert.equal(T.forge(s,g,win),'');
    assert.equal(g.mark,3);assert.equal(g.attune,1);assert.equal(T.attune(g)[1],10);
  }
  assert.equal(T.quote(s,g).runes,48);assert.match(T.forge(s,g,noRoll),/灵纹石不足/);
  const old={forge:4,attune:2,legacyAttune:true},state=purse();
  assert.deepEqual(T.attune({forge:0}),[0,0,0]);
  assert.deepEqual(T.attune({mark:1}),[2,4,1]);
  assert.deepEqual(T.attune({mark:2}),[4,7,2]);
  for(let i=5;i<=12;i++){
    assert.equal(T.forge(state,old,win),'');
    assert.deepEqual(T.attune(old),[6,10,4]);assert.equal(old.attune,2);
    assert.equal(old.legacyAttune,i<12?true:undefined);
  }
  for(let i=13;i<=20;i++)assert.equal(T.forge(state,old,win),'');
  assert.equal(state.paths.runes,500-384);assert.equal(old.attune,2);
  assert.deepEqual(T.attune(old),[10,16,7]);
});

test('冲 +15 失败后连退两级，恢复低阶不会吞掉高阶保底，读档后每一阶独立结算',()=>{
  let g=gear(14);
  const s=purse();
  const step=(rng,level)=>{
    const result=T.forge(s,g,rng);
    if(rng===loss)assert.match(result,/强化失败/);else assert.equal(result,'');
    assert.equal(g.forge,level);assert.ok(T.valid(g));
    g=JSON.parse(JSON.stringify(g));
  };
  step(loss,13);step(loss,12);
  assert.deepEqual(g.forgeMemory,{14:1,15:1});
  for(let i=1;i<=10;i++)step(loss,12);
  assert.equal(T.quote(s,g).chance,100);
  step(noRoll,13);
  assert.equal(g.forgeFails,1);assert.deepEqual(g.forgeMemory,{15:1});
  for(let i=2;i<=10;i++){step(loss,12);step(win,13)}step(noRoll,14);
  assert.equal(g.forgeFails,1);assert.equal(g.forgeMemory,undefined);
  for(let i=2;i<=10;i++){step(loss,13);step(win,14)}
  assert.equal(g.forgeFails,10);assert.equal(T.quote(s,g).chance,100);
  s.paths.runes=47;
  const before=structuredClone([s,g]);
  assert.match(T.forge(s,g,noRoll),/灵纹石不足/);
  assert.deepEqual([s,g],before);
  s.paths.runes=48;step(noRoll,15);
  assert.equal(g.forgeFails,undefined);assert.equal(g.forgeMemory,undefined);
  assert.equal(g.mark,4);assert.equal(s.paths.runes,0);
  step(loss,15);assert.equal(g.mark,4);assert.equal(g.forgeFails,1);
});

test('从 +12 到 +20 的最少与最多尝试次数、材料和保护档与预算一致',()=>{
  for(const [rng,tries,stones,iron] of [[win,8,5000000,92000],[loss,2838,1534500000,27852000]]){
    const s=purse(),g=gear(12);s.stones=s.paths.iron=2e9;const before=structuredClone(s);
    let floor=12,n=0;
    while(g.forge<20&&n<3000){
      const q=T.quote(s,g);
      assert.equal(q.reason,'');
      T.forge(s,g,q.chance===100?noRoll:rng);
      assert.ok(g.forge>=floor);assert.ok(T.valid(g));
      if([15,18,20].includes(g.forge))floor=g.forge;
      n++;
    }
    assert.equal(floor,20);assert.equal(n,tries);
    assert.equal(before.stones-s.stones,stones);
    assert.equal(before.paths.iron-s.paths.iron,iron);
    assert.equal(before.paths.runes-s.paths.runes,336);
    assert.equal(g.forgeMemory,undefined);assert.equal(g.forgeFails,undefined);
  }
});

test('拒绝越界灵纹、伪造保底和跨保护档记录，兼容待补灵纹和天然掉落',()=>{
  for(const forge of [-1,1.5,'2',undefined,NaN,Infinity])assert.equal(T.valid({forge}),false);
  for(const mark of [-1,1.5,4,7,'2',null])assert.equal(T.valid({forge:12,mark}),false);
  for(const mark of [undefined,0,1,2,3])assert.equal(T.valid({forge:12,mark}),true);
  assert.ok(T.valid({forge:0,mark:3}));
  assert.ok(!T.valid({forge:2,forgeFails:1}));
  for(const forgeFails of [null,0,-1,11,1.5,'2'])assert.ok(!T.valid({forge:4,forgeFails}));
  for(const forgeMemory of [[],null,{},true,{'014':1},{13:2},{14:0},{14:11},{14:'1'},{15:1},{14:2,16:1}]){
    assert.ok(!T.valid({forge:12,forgeMemory}));
  }
  assert.ok(!T.valid({forge:14,forgeMemory:{16:1}}));
  assert.ok(T.valid({forge:12,forgeFails:2,forgeMemory:{14:1,15:2}}));
});

test('冲 +18 起成功率最低 20%，包含 +20 以后，已有十次失败保底优先',()=>{
  for(const n of [18,19,20,21,22,40,101]){
    const g=gear(n-1);
    assert.equal(T.quote(purse(),g).chance,20);
    assert.equal(T.forge(purse(),g,()=>.199999),'');assert.equal(g.forge,n);
    const missed=gear(n-1);
    assert.match(T.forge(purse(),missed,()=>.20),/强化失败/);
    const saved={...gear(n-1),forgeFails:10};
    assert.equal(T.quote(purse(),saved).chance,100);
    assert.equal(T.forge(purse(),saved,noRoll),'');
    assert.equal(saved.forge,n);assert.equal(saved.forgeFails,undefined);
  }
});
