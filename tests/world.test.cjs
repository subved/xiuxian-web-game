'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../world.js');
const half=()=>0.5;
const random = seed => () => ((seed=(1664525*seed+1013904223)>>>0)/4294967296);
const sum = a => a.reduce((acc,v)=>acc+v,0);

test('手动一次升一重，自动连续升重但不跨大境界，保留溢出修为',()=>{
  const s=G.fresh(0);s.auto=false;
  G.gain(s,600);assert.equal(s.lv,0);G.breathe(s);
  assert.equal(s.lv,1);assert.equal(s.xp,518);
  s.auto=true;G.ascend(s);assert(s.lv>1&&s.xp<G.need(s.lv));
  G.gain(s,1e9);assert.equal(G.rank(s.lv),'炼气九重');assert(s.xp>G.need(s.lv));
  assert(G.breathe(s));assert.equal(G.ascend(s,true),0);
  assert.equal(s.lv,8);
});

const reload=s=>G.restore(JSON.stringify(s));
test('九大境界各有九重，最后停在渡劫九重',()=>{
  assert.deepEqual(G.realms,['炼气','筑基','金丹','元婴','化神','炼虚','合体','大乘','渡劫']);
  assert.equal(G.MAX,80);
  const names=new Set();
  for(let i=0;i<=G.MAX;i++){
    names.add(G.rank(i));
    assert.equal(G.rank(i),G.realms[Math.floor(i/9)]+'一二三四五六七八九'[i%9]+'重');
    assert.equal(G.atGate({lv:i}),i%9===8&&i<80);
    if(i<80)assert(G.need(i)>0);
  }
  assert.equal(names.size,81);
  const s=G.fresh(0);s.lv=79;
  G.gain(s,G.need(79)+100);
  assert.equal(s.lv,80);assert.equal(s.xp,0);assert(G.breathe(s));assert(G.breakthrough(s,9));
  const pills=s.pills[0];assert(G.consume(s,0));assert.equal(s.pills[0],pills);
  G.advance(s,G.CAP);assert.equal(s.xp,0);assert.equal(G.rank(s.lv),'渡劫九重');
  assert.throws(()=>reload({...s,lv:81}));
});

test('切换男女角色不影响装备、属性、宗门或进行中的战斗，重读保留选择',()=>{
  const s=G.fresh(0);G.join(s,0);G.learn(s,0);G.keep(s,G.item(s,0));G.equipAll(s);G.start(s,0);
  const st=G.stats(s),a=reload(s);
  assert.equal(G.chooseRole(s,'female',' 月听澜 '),'');
  assert.deepEqual(reload(s),{...a,sex:'female',name:'月听澜'});assert.deepEqual(G.stats(s),st);
  assert(G.chooseRole(s,'other'));assert(G.chooseRole(s,'male','  '));assert.equal(s.sex,'female');
  G.chooseRole(s,'male');assert.equal(reload(s).sex,'male');assert.throws(()=>reload({...s,sex:'x'}));
});

test('旧存档兼容，保留旧渡劫重数和战斗进度，原真仙映射为渡劫九重',()=>{
  for(const [old,now] of [[0,0],[8,8],[27,27],[44,44],[45,72],[50,77],[53,80],[54,80]]){
    const v=G.fresh(0);v.lv=old;v.name='旧道友';v.v=1;delete v.sex;delete v.trialWon;
    G.start(v,0);G.beat(v,half);delete v.run.trial;
    const s=reload(v);
    assert.equal(s.lv,now);assert.equal(s.sex,null);assert.equal(s.v,2);assert.equal(s.name,v.name);
    assert.equal(s.run.enemy,v.run.enemy);assert.equal(s.run.trial,0);assert.deepEqual(reload(s),s);
    assert.equal(s.xp,now===80?0:v.xp);
  }
  assert.throws(()=>reload({...G.fresh(0),v:1,lv:55}));
});

test('所有关口都拒绝修为不足、越级或缺条件的请求，未破境不消耗资源',()=>{
  for(let to=1;to<9;to++){
    const s=G.fresh(0);s.lv=to*9-1;s.xp=0;
    assert(G.breakthrough(s,to));assert.equal(s.lv,to*9-1);
    s.xp=G.need(s.lv);
    const old=JSON.stringify(s);
    assert(G.breakthrough(s,to));assert(G.breakthrough(s,to+1));
    assert.equal(JSON.stringify(s),old);
    assert.equal(G.ascend(s,true),0);
  }
});

test('离线、服丹与连战不能替玩家消耗破境材料，手动确认仅扣一次',()=>{
  let s=G.fresh(0);s.lv=8;s.clears[0]=1;s.pills[0]=2;
  G.consume(s,0);const xp=s.xp;
  G.advance(s,G.CAP);s=reload(s);
  assert.equal(s.lv,8);assert.equal(s.pills[0],1);
  assert.equal(s.xp,xp+G.CAP*G.rate(s)/1000);
  s.auto=false;const rem=s.xp-G.need(s.lv);
  assert.equal(G.breakthrough(s,1),'');assert.equal(s.lv,9);
  assert.equal(s.xp,rem);assert.equal(s.pills[0],0);assert(G.breakthrough(s,1));
  s.auto=true;G.ascend(s);assert.equal(s.lv,17);
});

function prepared(to,school=0){
  const s=G.fresh(0);s.lv=to*9-1;s.xp=G.need(s.lv);s.auto=false;
  s.stones=200000;s.pills.fill(12);s.clears.fill(5);s.crafted=3;
  G.join(s,school);
  for(let i=0;i<4;i++){
    G.keep(s,G.item(s,5,true,()=>i/4+.11));
    G.equipAll(s);
    for(let l=0;l<5;l++)assert.equal(G.forge(s,i),'');
  }
  for(let id of [school*3,school*3+1])for(let l=0;l<5;l++)assert.equal(G.learn(s,id),'');
  return s;
}
test('每个破境条件都单独生效，缺任一种材料不能扣其他材料',()=>{
  for(let to=1;to<=8;to++){
    const s=prepared(to);
    if(to>=6)s.trialWon=to;
    for(const r of G.requirements(s,to)){
      assert(r.ok);
      const missing=reload(s);
      switch(r.kind){
        case 'zone':missing.clears[r.id]=r.goal-1;break;
        case 'pill':missing.pills[r.id]=r.goal-1;break;
        case 'craft':missing.crafted=r.goal-1;break;
        case 'stones':missing.stones=r.goal-1;break;
        case 'skills':missing.known.fill(0);missing.active=[];break;
        case 'temper':missing.forge[2]=r.id-1;break;
        case 'forge':missing.forge.fill(0);break;
        case 'elixirs':missing.pills[1]=r.goal-1;break;
        case 'trial':missing.trialWon=0;break;
        default:assert.fail('未测试的条件');
      }
      const before=JSON.stringify(missing);
      assert(G.breakthrough(missing,to),r.label);assert.equal(JSON.stringify(missing),before);
    }
    const stones=s.stones,pills=s.pills.slice();
    assert.equal(G.breakthrough(s,to),'');assert.equal(s.lv,to*9);assert.equal(s.xp,0);
    assert.equal(stones-s.stones,({2:200,4:1000,7:5000})[to]||0);
    assert.deepEqual(pills.map((p,i)=>p-s.pills[i]),({1:[1,0,0],3:[0,0,3],5:[0,0,5],8:[9,9,9]})[to]||[0,0,0]);
    assert.deepEqual(reload(s),s);
  }
});

test('试炼失败、退出可重试，不扣材料，不给秘境掉落，不触发连战',()=>{
  for(const to of [6,7,8]){
    const s=G.fresh(0);s.repeat=true;s.lv=to*9-1;
    assert(G.startTrial(s,to));s.xp=G.need(s.lv);assert(G.startTrial(s,to-1));
    assert.equal(G.startTrial(s,to),'');assert(G.startTrial(s,to));G.finish(s,'leave');
    assert.equal(s.result.status,'leave');assert.equal(G.startTrial(s,to),'');
    G.advance(s,60000,half);assert.equal(s.result.status,'loss');assert.equal(s.run,null);
    assert.equal(s.stones,120);assert.deepEqual(s.pills,[2,1,1]);assert.equal(s.trialWon,0);
    assert.equal(sum(s.clears),0);assert.equal(G.startTrial(s,to),'');
    assert.throws(()=>reload({...s,run:{...s.run,trial:3}}));
  }
});
test('各宗门都能通过三场试炼，战斗中途和获胜后可读档，手动突破生效',()=>{
  for(const to of [6,7,8])for(const sect of [0,1,2]){
    let s=prepared(to,sect);s.repeat=true;
    const {stones,pills,clears}=reload(s);
    assert.equal(G.startTrial(s,to),'');G.beat(s,half);s=reload(s);
    G.advance(s,60000,half);s=reload(s);
    assert.equal(s.result.status,'win');assert.equal(s.run,null);assert.equal(s.trialWon,to);
    assert.deepEqual(s.clears,clears);assert.deepEqual(s.pills,pills);assert.equal(s.stones,stones);
    assert(G.startTrial(s,to));assert.equal(G.breakthrough(s,to),'');
    assert.equal(s.lv,to*9);assert.equal(s.result,null);assert.deepEqual(reload(s),s);
  }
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

test('从新档走完九境，不直接改等级、资源或通关记录',()=>{
  const rng=random(517);
  let s=G.fresh(0);
  G.chooseRole(s,'female','云舒');
  G.join(s,1);G.learn(s,3);s.speed=3;
  for(let to=1;to<=8;to++){
    // Accumulate time in independent offline windows. The player must confirm each gate.
    for(let i=0;i<8&&(!G.atGate(s)||s.xp<G.need(s.lv));i++)G.advance(s,s.clock+G.CAP,rng);
    assert.equal(s.lv,to*9-1);
    if(to<=6){
      s.repeat=true;
      assert.equal(G.start(s,to-1),'');
      G.advance(s,s.clock+(to===1?1800000:120000),rng);
      if(s.run)G.finish(s,'leave');
      assert(s.clears[to-1]>=5);
      G.equipAll(s);
    }
    if(to===1){
      for(let k=0;k<3;k++)assert.equal(G.craft(s,k),'');
      for(let id of [3,4])while(s.known[id]<5)assert.equal(G.learn(s,id),'');
      for(let i=0;i<4;i++)for(let j=0;j<5;j++)assert.equal(G.forge(s,i),'');
    }
    if(to>=6){
      assert.equal(G.consume(s,1),'');
      assert.equal(G.startTrial(s,to),'');
      G.advance(s,s.clock+30000,rng);
      assert.equal(s.result.status,'win');
    }
    assert.equal(G.breakthrough(s,to),'');
    s=reload(s);assert.equal(G.realm(s.lv),to);
  }
  for(let i=0;i<10&&s.lv<G.MAX;i++)G.advance(s,s.clock+G.CAP,rng);
  assert.equal(G.rank(s.lv),'渡劫九重');assert.equal(s.sex,'female');
  while(G.claim(s)){}
  assert.equal(s.quest,G.missions.length);
});
