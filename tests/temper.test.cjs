'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const T=require('../temper.js');
const purse=()=>({stones:100000000,paths:{iron:5000000}});
const gear=forge=>({forge,mark:T.markAt(forge),locked:false});
const noRoll=()=>assert.fail('必成和材料不足不应消耗随机数');
const win=()=>0,loss=()=>.99999;

test('强化至 +30 的报价与境界无关，单价逐级上升、基础概率逐级降低',()=>{
  assert.equal(T.cap,30);
  const stones=[150,300,600,1200,2400,4800,10000,22000,48000,64000,66000,68000,
    70000,72000,74000,76000,78000,80000,82000,84000,90000,120000,130000,140000,150000,160000,170000,180000,190000,200000];
  const iron=[40,80,150,260,500,850,1260,1620,1840,1930,1960,1970,
    1980,1990,2000,2010,2020,2030,2040,2050,2100,2400,2600,2800,3000,3200,3400,3600,3800,4000];
  const rates=[100,98,95,90,82,73,65,60,56,54,53,50,48,46,44,42,41,40,38,35,32,30,27,26,25,24,23,22,21,20];
  for(let n=1;n<=T.cap;n++){
    const g=gear(n-1),s=purse(),q=T.quote({...s,lv:0},g);
    const expected={stones:stones[n-1],iron:iron[n-1],chance:rates[n-1]};
    if(n>1){
      const prev=T.prices(n-1);
      assert.ok(q.stones>prev.stones&&q.iron>prev.iron&&q.chance<prev.chance);
    }
    assert.ok(q.chance>=20);
    assert.equal(q.down,g.forge<=12||[15,18,21,24,27].includes(g.forge)?g.forge:g.forge-1);
    assert.deepEqual(T.prices(n),expected);
    assert.deepEqual(T.quote({...s,lv:80},g),q);
    assert.equal(q.target,n);
    assert.deepEqual({stones:q.stones,iron:q.iron,chance:q.chance},expected);
    assert.ok(T.bonus(n)>T.bonus(n-1));
  }
  assert.deepEqual(Array.from({length:21},(_,i)=>T.bonus(i)),[0,3,6,9,12,15,30,45,60,80,100,120,142,148,154,160,166,172,178,184,190]);
  for(let n=13;n<=T.cap;n++)assert.equal(T.bonus(n)-T.bonus(n-1),6);
});

test('到达 +30 后禁止继续强化，不掷骰、不扣材料、不再记录保底',()=>{
  const g=gear(29),s=purse();
  assert.equal(T.forge(s,g,win),'');
  assert.equal(g.forge,30);assert.equal(g.mark,6);assert.ok(T.valid(g));
  const before=structuredClone([s,g]);
  const q=T.quote(s,g);
  assert.ok(q.max);assert.match(q.reason,/上限.*\+30/);
  assert.deepEqual([q.target,q.stones,q.iron,q.chance],[30,0,0,0]);
  assert.equal(T.forge(s,g,noRoll),q.reason);assert.deepEqual([s,g],before);
  assert.ok(!T.valid({...g,forgeFails:1}));assert.ok(!T.valid({...g,forge:31}));
});

test('所有灵纹均不参与主属性倍率，强化 +13 至 +30 每级增加基础值的 6%',()=>{
  for(const [level,pct] of [[0,100],[5,115],[6,130],[7,145],[8,160],[12,242],[15,260],[18,278],[20,290],[21,296],[30,350]]){
    assert.ok(Math.abs(T.factor(level)*100-pct)<1e-10);
    for(let mark=0;mark<T.marks.length;mark++)assert.equal(T.factor(level,mark),T.factor(level));
  }
  for(const m of T.marks)assert.ok(!Object.hasOwn(m,'bonus'));
});

test('每个关口只校验灵石与玄铁，失败全额扣费，成功升纹并锁定',()=>{
  const gates=new Set([5,8,12,15,18,21]);
  let tier=0;
  for(let n=1;n<=T.cap;n++){
    const s=purse(),g=gear(n-1),q=T.quote(s,g);
    if(gates.has(n))tier++;
    assert.equal(q.nextMark,tier);assert.ok(!('runes' in q));
    for(const name of ['stones','iron']){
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
      assert.ok(!('runes' in a.paths));assert.equal(b.mark,g.mark);assert.ok(T.valid(b));
    }
    const exact={stones:q.stones,paths:{iron:q.iron}};
    assert.equal(T.forge(exact,g,q.chance===100?noRoll:win),'');
    assert.deepEqual(exact,{stones:0,paths:{iron:0}});
    assert.equal(g.forge,n);assert.equal(g.mark,tier);assert.ok(T.valid(g));
    assert.equal(g.locked,gates.has(n));assert.equal(g.attune,undefined);
  }
});

test('旧版天纹保留，灵纹属性随装备提升，旧淬炼不缩水',()=>{
  const s=purse(),g={forge:0,mark:3,attune:1};

  for(let i=1;i<=14;i++){
    assert.equal(T.quote(s,g).nextMark,3);assert.equal(T.forge(s,g,win),'');
    assert.equal(g.mark,3);assert.equal(g.attune,1);assert.equal(T.attune(g)[1],10);
  }
  assert.equal(T.forge(s,g,win),'');assert.equal(g.mark,4);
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
  assert.ok(!('runes' in state.paths));assert.equal(old.attune,2);
  assert.deepEqual(T.attune(old),[8,14,6]);
  assert.equal(T.forge(state,old,win),'');assert.deepEqual(T.attune(old),[10,16,7]);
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
  const reserve=s.paths.iron;
  s.paths.iron=T.prices(15).iron-1;
  const before=structuredClone([s,g]);
  assert.match(T.forge(s,g,noRoll),/玄铁不足/);
  assert.deepEqual([s,g],before);
  s.paths.iron=reserve;step(noRoll,15);
  assert.equal(g.forgeFails,undefined);assert.equal(g.forgeMemory,undefined);
  assert.equal(g.mark,4);assert.ok(!('runes' in s.paths));
  step(loss,15);assert.equal(g.mark,4);assert.equal(g.forgeFails,1);
});

test('从 +12 到 +30 的最少与最多尝试次数、材料和保护档与预算一致',()=>{
  for(const [rng,tries,stones,iron] of [[win,18,2146000,47020],[loss,8118,922526000,20426120]]){
    const s=purse(),g=gear(12);s.stones=s.paths.iron=2e9;const before=structuredClone(s);
    let floor=12,n=0;
    while(g.forge<30&&n<tries){
      const q=T.quote(s,g);
      assert.equal(q.reason,'');
      T.forge(s,g,q.chance===100?noRoll:rng);
      assert.ok(g.forge>=floor);assert.ok(T.valid(g));
      if([15,18,21,24,27,30].includes(g.forge))floor=g.forge;
      n++;
    }
    assert.equal(floor,30);assert.equal(n,tries);
    assert.equal(before.stones-s.stones,stones);
    assert.equal(before.paths.iron-s.paths.iron,iron);
    assert.ok(!('runes' in s.paths));
    assert.equal(g.forgeMemory,undefined);assert.equal(g.forgeFails,undefined);
  }
});

test('拒绝越界灵纹、伪造保底和跨保护档记录，兼容待补灵纹和天然掉落',()=>{
  for(const forge of [-1,1.5,'2',undefined,NaN,Infinity])assert.equal(T.valid({forge}),false);
  for(const mark of [-1,1.5,4,7,'2',null])assert.equal(T.valid({forge:12,mark}),false);
  for(const mark of [undefined,0,1,2,3])assert.equal(T.valid({forge:12,mark}),true);
  assert.ok(T.valid({forge:0,mark:3}));
  assert.ok(!T.valid({forge:0,forgeFails:1}));
  for(const forge of [1,2])assert.ok(T.valid({forge,forgeFails:1}));
  for(const forgeFails of [null,0,-1,11,1.5,'2'])assert.ok(!T.valid({forge:4,forgeFails}));
  for(const forgeMemory of [[],null,{},true,{'014':1},{13:2},{14:0},{14:11},{14:'1'},{15:1},{14:2,16:1}]){
    assert.ok(!T.valid({forge:12,forgeMemory}));
  }
  for(const forge of [14,17,20,23,26,29]){
    assert.ok(!T.valid({forge,forgeMemory:{[forge+2]:1}}));
    assert.ok(T.valid({forge:forge-2,forgeMemory:{[forge]:1,[forge+1]:10}}));
  }
  assert.ok(T.valid({forge:12,forgeFails:2,forgeMemory:{14:1,15:2}}));
});

test('每级抽取严格按基础成功率判定，已有十次失败保底优先',()=>{
  for(let n=2;n<=30;n++){
    const g=gear(n-1),threshold=T.prices(n).chance/100;
    assert.equal(T.forge(purse(),g,()=>threshold-0.000001),'');assert.equal(g.forge,n);
    const missed=gear(n-1);
    assert.match(T.forge(purse(),missed,()=>threshold),/强化失败/);
    const saved={...gear(n-1),forgeFails:10};
    assert.equal(T.quote(purse(),saved).chance,100);
    assert.equal(T.forge(purse(),saved,noRoll),'');
    assert.equal(saved.forge,n);assert.equal(saved.forgeFails,undefined);
  }
});
