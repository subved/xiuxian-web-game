'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../world.js');
const half=()=>0.5;
const random = seed => () => ((seed=(1664525*seed+1013904223)>>>0)/4294967296);
const sum = a => a.reduce((acc,v)=>acc+v,0);

test('手动一次升一重，自动连续升重但不跨大境界，保留溢出修为',()=>{
  const s=G.fresh(0,half);s.auto=false;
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
  const s=G.fresh(0,half);s.lv=79;
  G.gain(s,G.need(79)+100);
  assert.equal(s.lv,80);assert.equal(s.xp,0);assert(G.breathe(s));assert(G.breakthrough(s,9));
  const pills=s.pills[0];assert(G.consume(s,0));assert.equal(s.pills[0],pills);
  G.advance(s,G.CAP);assert.equal(s.xp,0);assert.equal(G.rank(s.lv),'渡劫九重');
  assert.throws(()=>reload({...s,lv:81}));
});

test('切换男女角色不影响装备、属性、宗门或进行中的战斗，重读保留选择',()=>{
  const s=G.fresh(0,half);G.join(s,0);G.learn(s,0);G.keep(s,G.item(s,0,false,half));G.equipAll(s);G.start(s,0);
  const st=G.stats(s),a=reload(s);
  assert.equal(G.chooseRole(s,'female',' 月听澜 '),'');
  assert.deepEqual(reload(s),{...a,sex:'female',name:'月听澜'});assert.deepEqual(G.stats(s),st);
  assert(G.chooseRole(s,'other'));assert(G.chooseRole(s,'male','  '));assert.equal(s.sex,'female');
  G.chooseRole(s,'male');assert.equal(reload(s).sex,'male');assert.throws(()=>reload({...s,sex:'x'}));
});

test('灵根版本从新档起步，拒绝旧版与非法资质存档',()=>{
  const s=G.fresh(0,half);
  assert.equal(s.v,3);assert.deepEqual(reload(s),s);
  for(const v of [1,2])assert.throws(()=>reload({...s,v}),/旧版存档/);
  for(const change of [{root:5},{grade:-1},{apt:[70,70]},{apt:[70,500,70]},{apt:[39,70,88]}]){
    assert.throws(()=>reload({...s,fate:{...s.fate,...change}}));
  }
});

test('所有关口都拒绝修为不足、越级或缺条件的请求，未破境不消耗资源',()=>{
  for(let to=1;to<9;to++){
    const s=G.fresh(0,half);s.lv=to*9-1;s.xp=0;
    assert(G.breakthrough(s,to));assert.equal(s.lv,to*9-1);
    s.xp=G.need(s.lv);
    const old=JSON.stringify(s);
    assert(G.breakthrough(s,to));assert(G.breakthrough(s,to+1));
    assert.equal(JSON.stringify(s),old);
    assert.equal(G.ascend(s,true),0);
  }
});

test('离线、服丹与连战不能替玩家消耗破境材料，手动确认仅扣一次',()=>{
  let s=G.fresh(0,half);s.lv=8;s.clears[0]=1;s.pills[0]=2;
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
  const s=G.fresh(0,half);s.lv=to*9-1;s.xp=G.need(s.lv);s.auto=false;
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
    const s=G.fresh(0,half);s.repeat=true;s.lv=to*9-1;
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
  const s=G.fresh(0,half);assert.equal(G.claim(s),0);
  assert.equal(G.breathe(s),'');assert.equal(s.xp,29);
  assert(G.breathe(s));assert.equal(s.breaths,1);
  assert.equal(G.claim(s),30);assert.equal(G.claim(s),0);
  G.advance(s,1300);assert.equal(G.breathe(s),'');assert.equal(s.breaths,2);
});

test('离线结算限时 8 小时，再次读取不重复结算，倒拨时间无收益',()=>{
  const s=G.fresh(0,half);s.auto=false;
  const e=G.advance(s,12*3600000);
  assert.equal(e.delta,G.CAP);assert.equal(s.xp,18+2.2*G.CAP/1000);
  const prev=JSON.stringify(s);
  G.advance(s,12*3600000);G.advance(s,5000);assert.equal(JSON.stringify(s),prev);
});

test('丹药增益按实际时长生效，重复服用延长，过期不多算',()=>{
  const s=G.fresh(0,half);s.auto=false;
  G.consume(s,2);G.craft(s,2);G.consume(s,2);
  assert.equal(s.buffs[2],1200000);
  G.advance(s,1300000);assert.equal(s.xp,18+1200*4.4+100*2.2);assert.equal(G.rate(s),2.2);
  const gold=s.stones;assert(G.craft(s,1));assert.equal(s.stones,gold);
  assert.equal(G.consume(s,1),'');assert.equal(G.stats(s).atk,31);G.advance(s,1900000);assert.equal(G.stats(s).atk,22);
});

test('初始角色可直接打通青竹林，保底掉落，首通只奖励一次',()=>{
  for(let i=0;i<30;i++){
    const s=G.fresh(0,half),rng=random(i);const pills=sum(s.pills);
    G.start(s,0);G.advance(s,30000,rng);
    assert.equal(s.result.status,'win');assert.equal(s.kills,3);assert(s.stones>170);assert(s.bag.length>=2);assert(sum(s.pills)>pills);
    assert.equal(s.result.reward.stones,s.stones-120);
  }
  const s=G.fresh(0,half);G.start(s,0);G.advance(s,30000,half);const a=s.result.reward;
  G.start(s,0);G.advance(s,60000,half);assert.equal(a.stones-s.result.reward.stones,50);
});

test('跨境限制、前置通关限制、失败后可重新挑战',()=>{
  const s=G.fresh(0,half);assert(G.start(s,5));s.lv=5;assert(G.start(s,1));
  s.clears[0]=1;assert.equal(G.start(s,1),'');G.advance(s,60000,half);
  assert.equal(s.result.status,'loss');assert(!s.clears[1]);assert(s.stones>120);
  assert.equal(G.start(s,1),'');G.finish(s,'leave');assert.equal(s.result.status,'leave');
});

test('宗门差异、学习限制、装配上限、转宗保留技能并自动施法',()=>{
  const s=G.fresh(0,half);assert(G.learn(s,0));G.join(s,0);assert.equal(G.stats(s).atk,25);
  assert(G.learn(s,1));G.learn(s,0);assert.deepEqual(s.active,[0]);
  G.start(s,0);assert.equal(G.beat(s,half).skill,'流云剑诀');G.finish(s,'leave');
  s.stones=5000;s.lv=9;G.learn(s,1);G.join(s,1);G.learn(s,3);
  assert(G.toggleSkill(s,3));assert.equal(s.active.length,2);
  G.toggleSkill(s,0);G.toggleSkill(s,3);assert.deepEqual(s.active,[1,3]);assert.equal(s.known[0],1);
  G.join(s,2);assert(G.stats(s).hp>400);
});

test('穿戴和强化按部位生效，分解不损失最强装备',()=>{
  const s=G.fresh(0,half);
  for(let i=0;i<80;i++)G.keep(s,G.item(s,0,false,random(i+789)));
  assert.equal(s.bag.length,G.BAG);
  const better=G.item(s,5,true,half);G.keep(s,better);assert(G.bestSet(s).includes(better));
  assert.equal(G.recycleList(s).includes(better),false);assert(G.equipAll(s));assert(s.equip.includes(better));
  const old=G.stats(s).hp;G.forge(s,2);assert(G.stats(s).hp>old);
  assert(G.recycle(s,G.recycleList(s).map(g=>g.id))>0);assert.equal(s.bag.length,0);
});

test('战斗中保存和读取恢复敌人气血、助战冷却、回合及收益',()=>{
  const s=G.fresh(0,half);G.start(s,0);G.assist(s,half);assert.equal(G.assist(s,half),null);
  G.advance(s,1500,half);const r=G.restore(JSON.stringify(s));assert.deepEqual(r,s);
  G.advance(r,40000,half);G.advance(s,40000,half);assert.deepEqual(r,s);
  assert.deepEqual(G.restore(JSON.stringify(s)),s);
  assert.throws(()=>G.restore('{"v":1}'));
  assert.throws(()=>G.restore(JSON.stringify({...s,speed:0})));
});

test('同一随机种子在线分段和离线连战得到相同掉落与境界',()=>{
  const s=G.fresh(0,half);s.repeat=true;s.speed=3;G.start(s,0);
  const copy=G.restore(JSON.stringify(s)),a=random(838),b=random(838);
  for(let t=0;t<120000;t+=200)G.advance(s,t+200,a);
  G.advance(copy,120000,b);
  for (let k of ['lv','stones','kills','pills','bag','clears','gearCount','run'])assert.deepEqual(copy[k],s[k],k);
  assert(Math.abs(s.xp-copy.xp)<.02);assert(s.clears[0]>=3);
});

test('八小时连续作战后仓库和日志有界，存档有效',()=>{
  const s=G.fresh(0,half);s.repeat=true;s.speed=3;G.start(s,0);
  G.advance(s,10*3600000,random(43));
  assert(s.clears[0]>100);assert.equal(s.bag.length,G.BAG);assert(s.logs.length<=55);
  assert(s.run.reward.recycled>0);assert(JSON.stringify(s).length<200000);G.restore(JSON.stringify(s));
});

test('三种门派搭配上一秘境装备均可通关六处秘境',()=>{
  for(let school=0;school<3;school++){
    const s=G.fresh(0,half);s.stones=2e6;G.join(s,school);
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
  let s=G.fresh(0,half);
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

const sequence=(...values)=>()=>values.length?values.shift():.5;
const godItem=(s,slot)=>G.rollRelic(s,0,false,sequence(0,(slot+.5)/4));
test('灵根阶品影响修速，五行有各自天赋，重测只在开局有效',()=>{
  const s=G.fresh(0,half);
  assert.deepEqual(s.fate,{root:2,grade:0,apt:[70,70,70]});
  const speeds=[];
  for(const x of [.9,.25,.1,.02]){
    assert.equal(G.reroll(s,sequence(.2,x,0,0,0,0,.9)),'');
    assert(Math.max(...s.fate.apt)>=70);speeds.push(G.rate(s));
  }
  assert.deepEqual(speeds,[2.2,2.4,2.7,3]);
  for(let i=0;i<5;i++){
    G.reroll(s,sequence((i+.5)/5,.9));
    const r=G.roots[i];assert.equal(s.fate.root,i);assert.equal(G.bonuses(s)[r.key],r.value);
  }
  G.chooseRole(s,'female');const f=reload(s).fate;
  assert(G.reroll(s,()=>0));G.chooseRole(s,'male');
  G.join(s,1);assert.deepEqual(reload(s).fate,f);
});
test('功法按所属宗门计算资质，影响学习、精进、额外伤害和治疗',()=>{
  const s=G.fresh(0,sequence(.1,.9,0,.5,.999));s.lv=17;s.stones=2600;
  assert.deepEqual(s.fate.apt,[40,70,100]);
  assert.equal(G.price(s,0),0);assert.equal(G.price(s,1),144);assert.equal(G.price(s,7),120);
  G.join(s,0);G.learn(s,0);assert.equal(G.price(s,0),90);
  G.learn(s,0);assert.equal(G.skillFactor(s,0),1.44);
  G.join(s,1);G.learn(s,3);assert.equal(G.skillFactor(s,0),1.44);
  assert.equal(G.skillFactor(s,3),1.35);
  G.toggleSkill(s,0);G.start(s,0);s.run.hp=1;
  const st=G.stats(s),ev=G.beat(s,half);
  assert.equal(ev.heal,Math.round(st.hp*.12*1.35));
  assert.equal(ev.damage,Math.round(st.atk*(1+.65*1.35)-1));
});
test('不同品质随机词条数量正确，不重名，取值和落盘一致',()=>{
  const s=G.fresh(0,half);
  const drops=[.9,.4,.17,.05,.01].map(roll=>G.item(s,2,false,sequence(.6,roll)));
  drops.push(godItem(s,3));
  for(const [q,g] of drops.entries()){
    assert.equal(g.q,q);assert.equal(g.mods.length,[1,1,2,3,4,5][q]);
    assert.equal(new Set(g.mods.map(m=>m[0])).size,g.mods.length);
    G.keep(s,g);
  }
  assert.deepEqual(reload(s),s);
  const invalid=reload(s);invalid.bag[2].mods[1]=invalid.bag[2].mods[0];
  assert.throws(()=>reload(invalid));
  for(const mod of [['crit',400],['unknown',2],['__proto__',1]]){
    const t=reload(s);t.bag[0].mods[0]=mod;assert.throws(()=>reload(t));
  }
  const rng=random(97),kinds=new Set();
  for(let i=0;i<100;i++)for(const [key] of G.item(s,0,false,rng).mods)kinds.add(key);
  assert.equal(kinds.size,8);
});
test('八类词条作用于实战、静修和妖兽掉落，卸下即解除',()=>{
  const s=G.fresh(0,half);s.lv=30;
  const gear=G.item(s,1,false,sequence(.9,.04));G.keep(s,gear);G.equip(s,gear.id);
  gear.mods=[['atk',8],['def',12],['hp',12]];
  const st=G.stats(s);gear.mods=[['crit',4],['critDmg',16],['arts',12]];
  const alt=G.stats(s);assert(st.hp>alt.hp&&st.def>alt.def&&st.atk>alt.atk);
  assert.equal(alt.crit,st.crit+4);assert.equal(alt.critDmg,176);
  const f=G.skillFactor(s,0);G.start(s,0);
  const ev=G.beat(s,sequence(0,.5));assert.equal(ev.damage,Math.round(alt.atk*1.76-1));
  G.finish(s,'leave');gear.mods=[['speed',8],['stones',16],['atk',5]];
  const speed=G.rate(s);assert(speed>G.rate(s,[null,null,null,null]));
  assert(G.skillFactor(s,0)<f);
  G.start(s,0);G.advance(s,60000,half);
  assert.equal(s.result.reward.stones,50+2*Math.round(6*1.1*1.16)+Math.round(24*1.1*1.16));
  G.unequip(s,gear.slot);assert.equal(G.bonuses(s).stones,0);assert(G.rate(s)<speed);
});
test('神装按每只妖兽独立判定，概率边界精确，不挤掉普通掉落',()=>{
  assert.deepEqual(G.dropOdds,{mob:1e6,boss:1e5});
  const s=G.fresh(0,half);
  for(const [boss,denom] of [[false,1e6],[true,1e5]]){
    assert(G.rollRelic(s,0,boss,sequence(.999/denom)));
    assert.equal(G.rollRelic(s,0,boss,sequence(1/denom)),null);
    assert.equal(G.rollRelic(s,0,boss,half),null);
  }
  s.lv=25;s.kills=15;
  G.start(s,0);
  // Critical, damage, stones, divine check. All remaining rolls miss ordinary mob drops.
  G.beat(s,sequence(.5,.5,.5,0));
  assert.equal(s.vault.length,1);assert.equal(s.bag.length,0);
  G.beat(s,half);G.beat(s,half);G.beat(s,half);
  G.beat(s,sequence(.5,.5,.5,.000009));
  assert.equal(s.vault.length,2);assert.equal(s.bag.length,1);assert.equal(s.result.reward.gear,3);
  assert.equal(s.result.reward.divine,2);assert.equal(s.result.reward.top.q,5);
  assert.deepEqual(reload(s),s);
});
test('离线连战与御剑助战可以触发神装，破境试炼不掉落',()=>{
  const s=G.fresh(0,half);s.lv=30;s.repeat=true;G.start(s,0);
  G.assist(s,()=>0);assert.equal(s.vault.length,1);
  const e=G.advance(s,60000,()=>0);
  assert(e.divine>0);assert.equal(e.divine,e.kills);
  assert.equal(s.vault.length,1+e.divine);assert.equal(s.run.reward.divine,s.vault.length);
  assert.equal(s.run.reward.top.q,5);assert.equal(reload(s).vault.length,s.vault.length);
  const t=prepared(6);G.startTrial(t,6);G.advance(t,60000,()=>0);
  assert.equal(G.divineCount(t),0);assert.equal(t.result.reward.gear,0);
});
test('普通行囊满且全部锁定时，神装仍进神藏，任何分解路径都保留',()=>{
  const s=G.fresh(0,half);
  for(let i=0;i<G.BAG;i++){const it=G.item(s,0,false,half);G.keep(s,it);G.toggleLock(s,it.id)}
  const before=reload(s).bag;
  assert(G.keep(s,G.item(s,5,true,half))>0);assert.deepEqual(s.bag,before);
  const g=godItem(s,0);assert.equal(G.keep(s,g),0);assert.equal(s.vault.length,1);
  assert.equal(G.recycleList(s).length,0);
  assert.equal(G.recycle(s,[...s.bag,g].map(it=>it.id)),0);assert.deepEqual(s.bag,before);
  assert.equal(G.equip(s,g.id),'');assert(G.toggleLock(s,g.id));assert.equal(s.equip[0].locked,true);
  assert.equal(G.unequip(s,0),'');assert.equal(s.vault[0],g);
  G.toggleLock(s,s.bag[0].id);assert(G.recycle(s,[s.bag[0].id])>0);
  assert.deepEqual(reload(s),s);
});
test('神装具有成长基础属性与四项独立神通',()=>{
  const s=G.fresh(0,half);
  for(let i=0;i<4;i++)G.keep(s,godItem(s,i));
  assert.equal(G.equipAll(s),4);assert.equal(G.divineCount(s),4);
  const base=G.boost(s,s.equip[0]);s.lv=10;assert(G.boost(s,s.equip[0])>base);
  const ordinary=reload(s);
  for(const g of ordinary.equip){g.value=G.boost(s,g);g.q=4}
  assert.equal(G.bonuses(s).speed-G.bonuses(ordinary).speed,45);
  for(const p of [s,ordinary]){
    G.start(p,0);p.run.w=2;p.run.enemy=1e5;p.run.hp=1;
  }
  const v=G.beat(s,half),o=G.beat(ordinary,half);
  assert(Math.abs(v.damage-o.damage*1.35)<2);assert.equal(v.heal,Math.round(G.stats(s).hp*.03));
  assert.equal(v.incoming,Math.max(1,Math.round(.8*o.incoming)));
});
test('词条参与装备评分、推荐和批量分解保护',()=>{
  const s=G.fresh(0,half);
  const a=G.item(s,0,false,sequence(.1,.9,.3,.05,.01));
  const b=G.item(s,0,false,sequence(.1,.9,.3,.05,.99));
  assert.equal(a.value,b.value);assert(G.score(s,b)>G.score(s,a));G.keep(s,a);G.keep(s,b);
  assert.deepEqual(G.recycleList(s),[a]);assert.equal(G.equipAll(s),1);assert.equal(s.equip[0],b);
});
