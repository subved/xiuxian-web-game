'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../world.js');
const half=()=>0.5;
const random = seed => () => ((seed=(1664525*seed+1013904223)>>>0)/4294967296);
const sum = a => a.reduce((acc,v)=>acc+v,0);

test('突破保留溢出修为，手动模式一次只进一层，自动模式可连续突破',()=>{
  const s=G.fresh(0);s.auto=false;
  G.gain(s,600);assert.equal(s.lv,0);G.breathe(s);
  assert.equal(s.lv,1);assert.equal(s.xp,518);
  s.auto=true;G.ascend(s);assert(s.lv>1&&s.xp<G.need(s.lv));
  G.gain(s,1e9);assert.equal(G.rank(s.lv),'真仙');assert.equal(s.xp,0);
});

test('吐纳冷却、任务奖励不可重复领取',()=>{
  const s=G.fresh(0);assert.equal(G.claim(s),0);
  assert.equal(G.breathe(s),'');assert.equal(s.xp,28);
  assert(G.breathe(s));assert.equal(s.breaths,1);
  assert.equal(G.claim(s),30);assert.equal(G.claim(s),0);
  G.advance(s,1300);assert.equal(G.breathe(s),'');assert.equal(s.breaths,2);
});

test('离线结算限时 8 小时，再次读取不重复结算，倒拨时间无收益',()=>{
  const s=G.fresh(0);s.auto=false;
  const e=G.advance(s,12*3600000);
  assert.equal(e.delta,G.CAP);assert.equal(s.xp,18+2*G.CAP/1000);
  const prev=JSON.stringify(s);
  G.advance(s,12*3600000);G.advance(s,5000);assert.equal(JSON.stringify(s),prev);
});

test('丹药增益按实际时长生效，重复服用延长，过期不多算',()=>{
  const s=G.fresh(0);s.auto=false;
  G.consume(s,2);G.craft(s,2);G.consume(s,2);
  assert.equal(s.buffs[2],1200000);
  G.advance(s,1300000);assert.equal(s.xp,18+1200*4+100*2);assert.equal(G.rate(s),2);
  const gold=s.stones;assert(G.craft(s,1));assert.equal(s.stones,gold);
  assert.equal(G.consume(s,1),'');assert.equal(G.stats(s).atk,31);G.advance(s,1900000);assert.equal(G.stats(s).atk,22);
});

test('初始角色可直接打通青竹林，保底掉落，首通只奖励一次',()=>{
  for(let i=0;i<30;i++){
    const s=G.fresh(0),rng=random(i);const pills=sum(s.pills);
    G.start(s,0);G.advance(s,30000,rng);
    assert.equal(s.result.status,'win');assert.equal(s.kills,3);assert(s.stones>170);assert(s.bag.length>=2);assert(sum(s.pills)>pills);
    assert.equal(s.result.reward.stones,s.stones-120);
  }
  const s=G.fresh(0);G.start(s,0);G.advance(s,30000,half);const a=s.result.reward;
  G.start(s,0);G.advance(s,60000,half);assert.equal(a.stones-s.result.reward.stones,50);
});

test('跨境限制、前置通关限制、失败后可重新挑战',()=>{
  const s=G.fresh(0);assert(G.start(s,5));s.lv=5;assert(G.start(s,1));
  s.clears[0]=1;assert.equal(G.start(s,1),'');G.advance(s,60000,half);
  assert.equal(s.result.status,'loss');assert(!s.clears[1]);assert(s.stones>120);
  assert.equal(G.start(s,1),'');G.finish(s,'leave');assert.equal(s.result.status,'leave');
});

test('宗门差异、学习限制、装配上限、转宗保留技能并自动施法',()=>{
  const s=G.fresh(0);assert(G.learn(s,0));G.join(s,0);assert.equal(G.stats(s).atk,25);
  assert(G.learn(s,1));G.learn(s,0);assert.deepEqual(s.active,[0]);
  G.start(s,0);assert.equal(G.beat(s,half).skill,'流云剑诀');G.finish(s,'leave');
  s.stones=5000;s.lv=9;G.learn(s,1);G.join(s,1);G.learn(s,3);
  assert(G.toggleSkill(s,3));assert.equal(s.active.length,2);
  G.toggleSkill(s,0);G.toggleSkill(s,3);assert.deepEqual(s.active,[1,3]);assert.equal(s.known[0],1);
  G.join(s,2);assert(G.stats(s).hp>400);
});

test('穿戴和强化按部位生效，分解不损失最强装备',()=>{
  const s=G.fresh(0);
  for(let i=0;i<80;i++)G.keep(s,G.item(s,0,false,random(i+789)));
  assert.equal(s.bag.length,G.BAG);
  const better=G.item(s,5,true,half);G.keep(s,better);assert(G.bestSet(s).includes(better));
  assert.equal(G.recycleList(s).includes(better),false);assert(G.equipAll(s));assert(s.equip.includes(better));
  const old=G.stats(s).hp;G.forge(s,2);assert(G.stats(s).hp>old);
  assert(G.recycle(s,G.recycleList(s).map(g=>g.id))>0);assert.equal(s.bag.length,0);
});

test('战斗中保存和读取恢复敌人气血、助战冷却、回合及收益',()=>{
  const s=G.fresh(0);G.start(s,0);G.assist(s,half);assert.equal(G.assist(s,half),null);
  G.advance(s,1500,half);const r=G.restore(JSON.stringify(s));assert.deepEqual(r,s);
  G.advance(r,40000,half);G.advance(s,40000,half);assert.deepEqual(r,s);
  assert.deepEqual(G.restore(JSON.stringify(s)),s);
  assert.throws(()=>G.restore('{"v":1}'));
  assert.throws(()=>G.restore(JSON.stringify({...s,speed:0})));
});

test('同一随机种子在线分段和离线连战得到相同掉落与境界',()=>{
  const s=G.fresh(0);s.repeat=true;s.speed=3;G.start(s,0);
  const copy=G.restore(JSON.stringify(s)),a=random(838),b=random(838);
  for(let t=0;t<120000;t+=200)G.advance(s,t+200,a);
  G.advance(copy,120000,b);
  for (let k of ['lv','stones','kills','pills','bag','clears','gearCount','run'])assert.deepEqual(copy[k],s[k],k);
  assert(Math.abs(s.xp-copy.xp)<.02);assert(s.clears[0]>=3);
});

test('八小时连续作战后仓库和日志有界，存档有效',()=>{
  const s=G.fresh(0);s.repeat=true;s.speed=3;G.start(s,0);
  G.advance(s,10*3600000,random(43));
  assert(s.clears[0]>100);assert.equal(s.bag.length,G.BAG);assert(s.logs.length<=55);
  assert(s.run.reward.recycled>0);assert(JSON.stringify(s).length<200000);G.restore(JSON.stringify(s));
});

test('三种门派搭配上一秘境装备均可通关六处秘境',()=>{
  for(let school=0;school<3;school++){
    const s=G.fresh(0);s.stones=2e6;G.join(s,school);
    for(let z=0;z<6;z++){
      s.lv=G.zones[z].lv;
      for(const id of [3*school,3*school+1])G.learn(s,id);
      if(z>0){
        for(let k=0;k<4;k++)G.keep(s,G.item(s,z-1,true,()=>k*.25+.1));
        G.equipAll(s);
        for(let i=0;i<4;i++)G.forge(s,i);
      }
      G.start(s,z);G.advance(s,s.clock+60_000,half);
      assert.equal(s.result.status,'win',G.schools[school].name+G.zones[z].name);
    }
  }
});
