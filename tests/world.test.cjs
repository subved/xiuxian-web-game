'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../world.js');
const half=()=>0.5;
const random = seed => () => ((seed=(1664525*seed+1013904223)>>>0)/4294967296);
const sum = a => a.reduce((acc,v)=>acc+v,0);

test('手动一次升一重，自动连续升重但不跨大境界，保留溢出修为',()=>{
  const s=G.fresh(0,half);s.auto=false;
  G.gain(s,100);assert.equal(s.lv,0);G.breathe(s);
  assert.equal(s.lv,1);assert.equal(s.xp,118-G.need(0));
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
  let s=G.fresh(0,half);s.lv=8;s.clears[0]=1;s.pills[0]=2;s.xp=1e7;
  G.consume(s,0);const xp=s.xp;
  G.advance(s,G.CAP);s=reload(s);
  assert.equal(s.lv,8);assert.equal(s.pills[0],1);
  assert(Math.abs(s.xp-(xp+G.CAP*G.rate(s)/1000))<1e-8);
  s.auto=false;const rem=s.xp-G.need(s.lv);
  assert.equal(G.breakthrough(s,1),'');assert.equal(s.lv,9);
  assert.equal(s.xp,rem);assert.equal(s.pills[0],0);assert(G.breakthrough(s,1));
  s.auto=true;G.ascend(s);assert.equal(s.lv,17);assert.ok(G.ready(s));
});

function prepared(to,school=0){
  const s=G.fresh(0,half);s.lv=to*9-1;s.xp=G.need(s.lv);s.auto=false;
  s.stones=200000;s.paths.iron=500;s.paths.wisdom=500;s.paths.runes=32;s.pills.fill(12);s.clears.fill(5);s.crafted=3;
  G.join(s,school);
  for(let i=0;i<4;i++){
    G.keep(s,G.item(s,5,true,()=>i/4+.11));
    G.equipAll(s);
    for(let l=0;l<5;l++)assert.equal(G.forge(s,i,half),'');
    assert.equal(s.equip[i].mark,1);
  }
  assert.equal(s.paths.runes,0);
  for(let id of G.schoolArts[school].slice(0,2).map(sp=>sp.id))for(let l=0;l<5;l++)assert.equal(G.learn(s,id),'');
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
        case 'temper':missing.equip[2].forge=r.id-1;break;
        case 'forge':for(const g of missing.equip)g.forge=0;break;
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
  for(const to of [6,7,8])for(const sect of G.schools.keys()){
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
  assert.equal(G.breathe(s),'');assert.equal(s.xp,21);
  assert(G.breathe(s));assert.equal(s.breaths,1);
  assert.equal(G.claim(s),30);assert.equal(G.claim(s),0);
  G.advance(s,29999);assert.ok(G.breathe(s));
  G.advance(s,30000);assert.equal(G.breathe(s),'');assert.equal(s.breaths,2);
});

test('离线静修与洞府最多 24 小时，再次读取或倒拨时间无收益',()=>{
  const s=G.fresh(0,half);s.auto=false;
  const e=G.advance(s,36*3600000,half,{offline:true});
  assert.equal(e.delta,G.CAP);assert.equal(e.practice,86400000);assert.equal(e.estate,86400000);assert.equal(e.dungeonTime,0);
  assert(Math.abs(s.xp-(18+.55*86400))<1e-8);
  const prev=JSON.stringify(s);
  G.advance(s,36*3600000,half,{offline:true});G.advance(s,5000);assert.equal(JSON.stringify(s),prev);
});

test('丹药增益按实际时长生效，重复服用延长，过期不多算',()=>{
  const s=G.fresh(0,half);s.auto=false;
  G.consume(s,2);G.craft(s,2);G.consume(s,2);
  assert.equal(s.buffs[2],1200000);
  G.advance(s,1300000);assert.equal(s.xp,18+1200*.65+100*.55);assert.equal(G.rate(s),.55);
  const gold=s.stones;assert(G.craft(s,1));assert.equal(s.stones,gold);
  assert.equal(G.consume(s,1),'');assert.equal(G.stats(s).atk,24);G.advance(s,1900000);assert.equal(G.stats(s).atk,22);
});

function disciple(){
  const s=G.fresh(0,half);s.lv=8;
  G.join(s,0);G.learn(s,0);return s;
}
test('新角色在线连战默认三倍速，每 350 毫秒一回合，通关后自动重进',()=>{
  const s=disciple();
  G.chooseRole(s,'male');
  assert.equal(s.repeat,true);assert.equal(s.speed,3);assert.equal(s.run,null);
  assert.equal(G.start(s,0),'');
  G.advance(s,349,half);assert.equal(s.run.turn,0);
  G.advance(s,350,half);assert.equal(s.run.turn,1);
  const r=reload(s);G.advance(r,90000,half);
  assert(r.run.wins>=2);assert.equal(r.run.wins,r.clears[0]);assert.equal(r.result,null);
  G.finish(r,'leave');const wins=r.clears[0];G.advance(r,120000,half);
  assert.equal(r.run,null);assert.equal(r.clears[0],wins);
});
test('旧档或手动选择的单次挑战和一倍速读档后仍生效，静修速度独立',()=>{
  const s=disciple();s.repeat=false;s.speed=1;
  const r=reload(s);assert(!r.repeat);assert.equal(r.speed,1);
  assert.equal(G.rate(r),G.rate(disciple()));
  G.start(r,0);G.advance(r,1049,half);assert.equal(r.run.turn,0);
  G.advance(r,1050,half);assert.equal(r.run.turn,1);
  G.advance(r,60000,half);assert.equal(r.run,null);
  assert.equal(r.result.wins,1);assert.equal(r.clears[0],1);
});
test('散修初探青竹林可带回装备，拜师修炼后能通关，首通只奖励一次',()=>{
  const young=G.fresh(0,half);young.repeat=false;G.start(young,0);G.advance(young,60000,half);
  assert.equal(young.result.status,'loss');assert(young.bag.length);assert(young.kills>0);assert(!young.clears[0]);
  for(let i=0;i<30;i++){
    const s=disciple(),rng=random(i);s.repeat=false;const pills=sum(s.pills);
    G.start(s,0);G.advance(s,60000,rng);
    assert.equal(s.result.status,'win');assert.equal(s.kills,G.zones[0].mobs.length);assert(s.stones>170);assert(s.bag.length>=2);assert(sum(s.pills)>pills);
    assert.equal(s.result.reward.stones,s.stones-120);
  }
  const s=disciple();s.repeat=false;G.start(s,0);G.advance(s,30000,half);const a=s.result.reward;
  const carry=s.lootCarry.stones;
  G.start(s,0);G.advance(s,60000,half);
  assert.equal((a.stones-s.result.reward.stones)*180+2*carry-s.lootCarry.stones,9000);
});

test('跨境限制、前置通关限制、失败后可重新挑战',()=>{
  const s=G.fresh(0,half);s.repeat=false;assert(G.start(s,5));s.lv=5;assert(G.start(s,1));
  s.clears[0]=1;assert.equal(G.start(s,1),'');G.advance(s,60000,half);
  assert.equal(s.result.status,'loss');assert(!s.clears[1]);assert.equal(s.kills,2);assert.equal(s.lootCarry.stones,110);
  assert.equal(G.start(s,1),'');G.finish(s,'leave');assert.equal(s.result.status,'leave');
});

test('宗门差异、学习限制、装配上限、转宗保留技能并自动施法',()=>{
  const s=G.fresh(0,half);assert(G.learn(s,0));G.join(s,0);assert.equal(G.stats(s).atk,25);
  assert(G.learn(s,1));G.learn(s,0);assert.deepEqual(s.active,[0]);
  G.start(s,0);assert.equal(G.beat(s,half).skill,'流云剑诀');G.finish(s,'leave');
  s.stones=5000;s.lv=9;G.learn(s,1);G.join(s,1);G.learn(s,3);
  assert.deepEqual(s.active,[0,1,3]);
  G.toggleSkill(s,0);assert.deepEqual(s.active,[1,3]);assert.equal(s.known[0],1);
  G.join(s,2);assert(G.stats(s).hp>400);
});

test('穿戴和强化按装备生效，分解不损失最强装备',()=>{
  const s=G.fresh(0,half);
  for(let i=0;i<G.BAG+32;i++)G.keep(s,G.item(s,0,false,random(i+789)));
  assert.equal(s.bag.length,G.BAG);
  const better=G.item(s,5,true,half);G.keep(s,better);assert(G.bestSet(s).includes(better));
  assert.equal(G.recycleList(s).includes(better),false);assert(G.equipAll(s));assert(s.equip.includes(better));
  const old=G.stats(s).hp;G.forge(s,2);assert(G.stats(s).hp>old);
  assert(G.recycle(s,G.recycleList(s).map(g=>g.id))>0);assert.equal(s.bag.length,0);
});

test('战斗中保存和读取恢复敌人气血、旧冷却、回合及收益',()=>{
  const s=G.fresh(0,half);G.start(s,0);s.run.cooldown=6;assert.equal(G.assist(s,half),null);
  G.advance(s,1500,half);const r=G.restore(JSON.stringify(s));assert.deepEqual(r,s);
  G.advance(r,40000,half);G.advance(s,40000,half);assert.deepEqual(r,s);
  assert.deepEqual(G.restore(JSON.stringify(s)),s);
  assert.throws(()=>G.restore('{"v":1}'));
  assert.throws(()=>G.restore(JSON.stringify({...s,speed:0})));
});

test('同一随机种子在线分段和离线连战得到相同掉落与境界',()=>{
  const s=disciple();G.start(s,0);
  const copy=G.restore(JSON.stringify(s)),a=random(838),b=random(838);
  for(let t=0;t<120000;t+=200)G.advance(s,t+200,a);
  G.advance(copy,120000,b);
  for (let k of ['lv','stones','kills','pills','bag','clears','gearCount','run'])assert.deepEqual(copy[k],s[k],k);
  assert(Math.abs(s.xp-copy.xp)<.02);assert(s.clears[0]>=3);
});

test('连续作战突破旧上限后仍可收纳，达到 300 格才处理溢出，日志和存档有界',()=>{
  const s=disciple(),r=random(43);G.start(s,0);
  G.advance(s,10*3600000,r);
  assert.ok(s.bag.length>200&&s.bag.length<300);
  assert.equal(s.run.reward.recycled,0);assert.deepEqual(reload(s),s);
  G.advance(s,16*3600000,r);
  assert(s.clears[0]>100);assert.equal(s.bag.length,G.BAG);assert(s.logs.length<=55);
  assert(s.run.reward.recycled>0);assert(JSON.stringify(s).length<200000);G.restore(JSON.stringify(s));
});

test('十处秘境均需按顺序解锁，旧三关的终点已成为精英',()=>{
  const s=G.fresh(0,half);s.lv=G.MAX;s.xp=0;s.repeat=false;
  assert.deepEqual(G.zones.map(z=>z.mobs.length),[11,11,12,12,13,13,14,14,15,15]);
  assert.equal(new Set(G.zones.flatMap(z=>z.mobs)).size,112);
  for(const z of G.zones){
    if(z.i){
      assert(G.start(s,z.i));s.clears[z.i-1]=1;s.lv=z.lv-1;
      assert(G.start(s,z.i));s.lv=G.MAX;
    }
    assert.equal(G.start(s,z.i),'');const b=s.run;
    for(let i=0;i<z.mobs.length;i++){
      assert.equal(b.w,i);assert.equal(G.foe(b).id,z.mobs[i]);
      assert.equal(G.isBoss(b),i===z.mobs.length-1);
      assert.equal(G.elite(z.i,i),z.elites.includes(i+1));
      assert.equal(G.nodeType(z.i,2),'精英');
      assert.equal(s.clears[z.i],0);assert.equal(b.wins,0);
      assert.deepEqual(reload(s),s);
      b.enemy=1;G.beat(s,half);
      if(s.run)G.beat(s,half);
    }
    assert.equal(s.result.wins,1);assert.equal(s.result.reward.kills,z.mobs.length);
    assert.equal(s.clears[z.i],1);assert.deepEqual(reload(s),s);
    s.clears[z.i]=0;
  }
});

for(const risk of [false,true])test('五宗从新档走完九境与十处秘境 · '+(risk?'随机强化并精进法修心法':'沿用原两门法术路线，强化一次成功'),()=>{
  let failures=0;
  for(const school of G.schools.keys()){
    // Keep the original no-failure control. A second route spends earned
    // insight on mastery and rolls each upgrade independently of the loot RNG.
    const rng=random(517+school),forgeRoll=risk?random(4000+school):()=>0;
    let s=G.fresh(0,half);
    G.chooseRole(s,'female','云舒');
    G.join(s,school);G.learn(s,G.schoolArts[school][0].id);G.breathe(s);
    function train(){
      const x=s.paths,B=G.Bonds;
      if(!x.build[0])G.X.act(s,'build',0);
      if(!x.pets[0]&&x.eggs[0])G.X.act(s,'hatch',0,half);
      if(x.style<0)G.X.act(s,'style',1);
      if(!s.road.marks[0]&&s.clears[0])G.Road.claim(G,s,0);
      if(!x.rank[school]&&x.merit[school]>=20)G.X.act(s,'promote');
      if(x.floor<1&&s.clears[1]&&!s.run){
        assert.equal(G.startTower(s),'');G.advance(s,s.clock+60000,half);assert.equal(s.run,null);
      }
      if(s.clears[0]&&!s.bonds.party.length){
        for(let c=0;c<3;c++)assert.ok(B.chapter(s,B.bambooId,c,0));
        assert.ok(B.join(s,B.bambooId));
      }
      if(s.lv>=9&&!s.bonds.worldLesson){
        assert.ok(B.begin(G,s,0,8,0,true));while(B.turn(G,s)){}
        assert.equal(B.worldRemaining(s),B.worldLimit);s.bonds.raid=null;
      }
      const ready=G.X.readyTreasure(s);
      if(ready>=0&&!x.artOwned.some(Boolean))G.X.act(s,'claimTreasure',ready);
    }
    function upgrade(refit){
      // A forged weapon can outrank an unrefined drop even when the new base
      // is much stronger. Invest spare materials before comparing on a stall.
      if(refit){
        for(const old of s.equip){
          if(!old||old.q===5)continue;
          const best=s.bag.filter(g=>g.slot===old.slot&&g.value>old.value*1.15)
            .sort((a,b)=>b.value-a.value)[0];
          if(!best)continue;
          while(best.forge<old.forge&&!G.forgeItem(s,best.id,forgeRoll)){}
        }
      }
      if(s.bag.length)G.recycle(s,G.recycleList(s).map(g=>g.id));
      G.equipAll(s);
      const ids=G.schoolArts[school].slice(0,2).map(sp=>sp.id);
      train();while(G.claim(s)){}
      const reserve=s.lv<27?500:s.lv<54?1500:5000;
      for(const id of ids)while(s.known[id]<5&&s.stones>=G.price(s,id)+reserve&&!G.learn(s,id)){}
      // Use the route's suggested investment as a budget, independent of forge eligibility.
      for(let j=1;j<=G.Road.limit(s.lv).forge;j++)for(let i=0;i<4;i++){
        const g=s.equip[i];
        if(!g||g.forge>=j||s.stones<reserve+G.forgePrice(s,i)||G.Temper.quote(s,g).reason)continue;
        const error=G.forge(s,i,forgeRoll);
        if(error){assert.match(error,/强化失败/);failures++}
      }
      if(risk)G.X.act(s,'study',1);
      // A new sword can replace this one at the next stop. Collect the
      // treasure while the just-forged item is still equipped.
      train();while(G.claim(s)){}
    }
    function runBatch(z,tier=0){
      assert.equal(G.start(s,z,tier),'');
      G.advance(s,s.clock+(z===0?1800000:600000),rng);
      G.setRepeat(s,false);
      if(s.run)G.advance(s,s.clock+120000,rng);
      assert.equal(s.run,null,'停在一整轮的结尾');G.setRepeat(s,true);
    }
    function clear(z){
      for(let k=0;k<80&&s.clears[z]<5;k++){
        if(s.buffs[1]<=s.clock&&s.pills[1])G.consume(s,1);
        runBatch(z);
        upgrade(!risk&&k>=20);
      }
      assert(s.clears[z]>=5,G.schools[school].name+' · '+G.zones[z].name);
    }
    for(let to=1;to<=8;to++){
      for(let i=0;i<180&&(!G.atGate(s)||!G.ready(s));i++)G.advance(s,s.clock+G.Road.day/3,rng);
      assert.equal(s.lv,to*9-1);
      if(to===1){
        clear(0);for(let k=0;k<3;k++)assert.equal(G.craft(s,k),'');
      }
      clear(to);
      if(to>=6){
        if(!s.pills[1])assert.equal(G.craft(s,1),'');
        assert.equal(G.consume(s,1),'');
        assert.equal(G.startTrial(s,to),'');
        G.advance(s,s.clock+30000,rng);
        assert.equal(s.result.status,'win');
      }
      // The short-session route crafts missing pills using earned stones.
      for(const {kind,id,goal} of G.requirements(s,to)){
        const ids=kind==='pill'?[id]:kind==='elixirs'?[0,1,2]:[];
        for(const i of ids)while(s.pills[i]<goal)assert.equal(G.craft(s,i),'');
      }
      // A new drop can leave a slot below the gate after the last refit.
      // With pills covered, spend the reserve on that item, including failed attempts.
      const temper=G.requirements(s,to).find(r=>r.kind==='temper'&&!r.ok);
      if(temper)for(const g of s.equip){
        while(g&&g.forge<temper.id){
          const level=g.forge,previous=g.forgeFails||0;
          // A first inscription needs real drops from hard Qingzhulin. Keep the
          // chosen loadout until the gate is met, even if a new item drops.
          const {runes,nextMark}=G.Temper.quote(s,g);
          for(let k=0;k<12&&s.paths.runes<runes;k++){
            runBatch(0,1);
            G.recycle(s,G.recycleList(s).map(it=>it.id));
          }
          assert.equal(G.Temper.quote(s,g).reason,'');
          const before=s.paths.runes;
          const stones=s.stones-G.forgePrice(s,g.slot),iron=s.paths.iron-G.forgeIron(g);
          const error=G.forge(s,g.slot,forgeRoll);
          if(error){
            assert.match(error,/强化失败/);
            assert.equal(g.forgeFails,previous+1,error);
            failures++;
          }
          assert.equal(before-s.paths.runes,error?0:runes);
          if(!error)assert.equal(g.mark||0,nextMark);
          assert.equal(g.forge,error?level:level+1);
          assert.equal(s.stones,stones);assert.equal(s.paths.iron,iron);
        }
      }
      // Pill purchases can dip below the reserve after the last upgrade.
      // Use only earned surplus, in real market lots, without changing the gate.
      const fee=G.requirements(s,to).find(r=>r.kind==='stones')?.goal||0;
      for(const i of [4,0,2,1,3]){
        if(s.stones>=fee)break;
        const lots=Math.min(G.X.sellable(s,i),Math.ceil((fee-s.stones)/G.X.wares[i][2]));
        if(lots)assert.equal(G.X.trade(s,i,lots),'');
      }
      assert.deepEqual(G.requirements(s,to).filter(r=>!r.ok),[]);
      assert.equal(G.breakthrough(s,to),'');
      s=reload(s);assert.equal(G.realm(s.lv),to);
    }
    for(let i=0;i<180&&s.lv<G.MAX;i++)G.advance(s,s.clock+G.Road.day/3,rng);
    assert.equal(G.rank(s.lv),'渡劫九重');assert.equal(s.sex,'female');
    clear(9);
    train();while(G.claim(s)){}
    assert.equal(s.quest,G.missions.length,G.missions[s.quest]?.[0]);assert.deepEqual(reload(s),s);
  }
  assert.equal(failures>0,risk);
});

const sequence=(...values)=>()=>values.length?values.shift():.5;
const godItem=(s,slot)=>G.rollRelic(s,0,false,sequence(0,(slot+.25)/4));
test('灵根阶品影响修速，五行有各自天赋，重测只在开局有效',()=>{
  const s=G.fresh(0,half);
  assert.deepEqual(s.fate,{root:2,grade:0,apt:[70,70,70,71,70]});
  const speeds=[];
  for(const x of [.9,.25,.1,.02]){
    assert.equal(G.reroll(s,sequence(.2,x,0,0,0,0,.9)),'');
    assert(Math.max(...s.fate.apt)>=70);speeds.push(G.rate(s));
  }
  assert.deepEqual(speeds,[.55,.6,.65,.7]);
  for(let i=0;i<5;i++){
    G.reroll(s,sequence((i+.5)/5,.9));
    const r=G.roots[i];assert.equal(s.fate.root,i);assert.equal(G.bonuses(s)[r.key],r.value);
  }
  G.chooseRole(s,'female');const f=reload(s).fate;
  assert(G.reroll(s,()=>0));G.chooseRole(s,'male');
  G.join(s,1);assert.deepEqual(reload(s).fate,f);
});
test('功法按所属宗门计算资质，影响学习、精进、额外伤害和治疗',()=>{
  const s=G.fresh(0,sequence(.9,.9,0,.5,.999));s.lv=17;s.stones=2600;
  assert.deepEqual(s.fate.apt,[40,70,100,70,70]);
  assert.equal(G.price(s,0),0);assert.equal(G.price(s,1),144);assert.equal(G.price(s,7),120);
  G.join(s,0);G.learn(s,0);assert.equal(G.price(s,0),45);
  G.learn(s,0);assert.equal(G.skillFactor(s,0),1.44);
  G.join(s,1);G.learn(s,3);assert.equal(G.skillFactor(s,0),1.44);
  assert.equal(G.skillFactor(s,3),1.35);
  G.toggleSkill(s,0);G.start(s,0);s.run.hp=1;
  const st=G.stats(s),ev=G.beat(s,half);
  assert.equal(ev.heal,Math.round(st.hp*.105)); // 7% × 1.35 × 1.1 → 10.5%
  assert.equal(ev.damage,Math.round(st.atk*(1+1.28)-1)); // 95% × 1.35 → 128%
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
  assert.deepEqual(kinds,new Set(['atk','def','hp','crit','critDmg','arts','stones']));
});
test('七类随机词条和旧版聚气分别作用于实战、静修和妖兽掉落，卸下即解除',()=>{
  const s=G.fresh(0,half);s.lv=30;
  const gear=G.item(s,1,false,sequence(.1,.04));G.keep(s,gear);G.equip(s,gear.id);
  gear.mods=[['atk',8],['def',12],['hp',12]];
  const st=G.stats(s);gear.mods=[['crit',4],['critDmg',16],['arts',12]];
  const alt=G.stats(s);assert(st.hp>alt.hp&&st.def>alt.def&&st.atk>alt.atk);
  assert.equal(alt.crit,st.crit+4);assert.equal(st.critDmg,150);assert.equal(alt.critDmg,166);
  const f=G.skillFactor(s,0);G.start(s,0);
  const ev=G.beat(s,sequence(0,.5));assert.equal(ev.damage,Math.round(alt.atk*1.66-1));
  G.finish(s,'leave');gear.mods=[['speed',8],['stones',16],['atk',5]];
  const speed=G.rate(s);assert(speed>G.rate(s,[null,null,null,null]));
  assert(G.skillFactor(s,0)<f);
  s.repeat=false;G.start(s,0);G.advance(s,60000,half);
  const raw=Math.round(6*1.1)+8*Math.round(6*1.1*1.16)+2*Math.round(12*1.1*1.16)+Math.round(24*1.1*1.16);
  assert.equal(s.result.reward.stones,50+Math.floor(raw/36));assert.equal(s.lootCarry.stones,raw*5%180);
  G.unequip(s,gear.slot);assert.equal(G.bonuses(s).stones,0);assert(G.rate(s)<speed);
});
test('神装按每只妖兽独立判定，概率边界精确，不挤掉普通掉落',()=>{
  assert.deepEqual(G.dropOdds,{mob:300000,boss:30000});
  const s=G.fresh(0,half);
  for(const [boss,denom] of [[false,3e5],[true,3e4]]){
    assert(G.rollRelic(s,0,boss,sequence(.999/denom)));
    assert.equal(G.rollRelic(s,0,boss,sequence(1/denom)),null);
    assert.equal(G.rollRelic(s,0,boss,half),null);
  }
  s.lv=25;s.kills=15;s.repeat=false;
  G.start(s,0);
  // Critical, damage, stones, divine check. All remaining rolls miss ordinary mob drops.
  G.beat(s,sequence(.5,.5,.5,0));
  assert.equal(s.vault.length,1);assert.equal(s.bag.length,0);
  while(!G.isBoss(s.run))G.beat(s,half);
  assert.equal(s.vault.length,1);assert.equal(s.bag.length,0);
  s.run.enemy=1;
  G.beat(s,sequence(.5,.5,.5,.0000333));
  assert.equal(s.vault.length,2);assert.equal(s.bag.length,1);assert.equal(s.result.reward.gear,3);
  assert.equal(s.result.reward.divine,2);assert.equal(s.result.reward.top.q,5);
  assert.deepEqual(reload(s),s);
});
test('在线与离线连战可以触发神装，破境试炼不掉落',()=>{
  const s=G.fresh(0,half);s.lv=30;s.repeat=true;G.start(s,0);
  G.beat(s,()=>0);assert.equal(s.vault.length,1);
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
test('原四件基础神装具有成长基础属性与四项独立神通',()=>{
  const s=G.fresh(0,half);
  for(let i=0;i<4;i++)G.keep(s,godItem(s,i));
  assert.equal(G.equipAll(s),4);assert.equal(G.divineCount(s),4);
  assert.deepEqual(s.equip.map(G.relicInfo),G.relics);
  const base=G.boost(s,s.equip[0]);s.lv=10;assert(G.boost(s,s.equip[0])>base);
  // Use the same set beyond the three early zones to isolate the relic passives.
  for(const g of s.equip)g.zone=3;
  const ordinary=reload(s);
  for(const g of ordinary.equip){g.value=G.boost(s,g);g.q=4}
  assert.equal(G.bonuses(s).speed,G.bonuses(ordinary).speed);
  for(const p of [s,ordinary]){
    G.start(p,0);p.run.w=G.zones[0].mobs.length-1;p.run.enemy=1e5;p.run.hp=1;
  }
  const v=G.beat(s,half),o=G.beat(ordinary,half);
  assert(Math.abs(v.damage-o.damage*1.43)<2);assert.equal(v.heal,Math.round(G.stats(s).hp*.02));
  assert.equal(v.incoming,Math.max(1,Math.round(.8*o.incoming)));
});
test('词条参与装备评分、推荐和批量分解保护',()=>{
  const s=G.fresh(0,half);
  const a=G.item(s,0,false,sequence(.1,.9,.3,.05,.01));
  const b=G.item(s,0,false,sequence(.1,.9,.3,.05,.99));
  assert.equal(a.value,b.value);assert(G.score(s,b)>G.score(s,a));G.keep(s,a);G.keep(s,b);
  assert.deepEqual(G.recycleList(s),[a]);assert.equal(G.equipAll(s),1);assert.equal(s.equip[0],b);
});

test('黄阶纯静修可达到筑基修为要求，后续各重需求仍单调递增',()=>{
  const s=G.fresh(0,half);
  for(let i=0;i<G.MAX;i++){
    assert(G.need(i)>0);
    if(i)assert(G.need(i)>G.need(i-1));
  }
  G.advance(s,16*3600000);assert(G.atGate(s)&&G.ready(s));
  assert.match(G.breakthrough(s,1),/条件/);
});

test('聚灵丹按常驻修速计 60 秒，读档与跨界不解除调息，不影响破境扣丹',()=>{
  const s=G.fresh(0,half);s.lv=8;s.auto=false;s.clears[0]=1;s.pills[0]=3;
  const permanent=G.rate(s);G.consume(s,2);const xp=s.xp;
  assert.equal(G.consume(s,0),'');assert.equal(s.xp-xp,Math.round(permanent*60));
  s.xp=G.need(8);assert.equal(G.breakthrough(s,1),'');
  const r=reload(s);G.advance(r,299999);
  assert(G.consume(r,0));assert.equal(r.pills[0],1);
  G.advance(r,300000);assert.equal(G.consume(r,0),'');assert.equal(r.pills[0],0);
});

test('秘境精英第 3 回合重击，击败回复 15%，无首通奖励',()=>{
  let s=G.fresh(0,half);
  G.start(s,0);
  const b=s.run;b.w=2;b.turn=2;b.enemy=G.foe(b).hp;
  assert.equal(G.special(b)[0],'冲撞');
  const c=reload(s),ev=G.beat(c,half);
  assert.equal(ev.counter,'冲撞');assert.equal(ev.incoming,Math.round(G.foe(b).atk*1.5-G.stats(s).def));
  assert.equal(G.assist(s,half),null);
  s=reload(s);assert(G.assist(s,half)===null);
  const counter=G.beat(s,half);assert.equal(counter.incoming,ev.incoming);assert.equal(counter.counter,'冲撞');
  assert(G.beat(s,half).incoming>0);
  s.run.hp=20;s.run.enemy=1;
  G.beat(s,half);
  assert.equal(s.run.hp,20+Math.round(G.stats(s).hp*.15));
  assert.equal(s.clears[0],0);assert.equal(s.run.reward.stones,0);assert.equal(s.lootCarry.stones,65);assert.equal(s.run.wins,0);
  G.beat(s,half);assert.equal(s.run.w,3);assert.equal(s.run.turn,0);
});

test('十境首领第二回合发动主招，旧追击操作不改变其伤害和效果',()=>{
  for(const z of G.zones){
    const s=G.fresh(0,half);s.clears.fill(1);s.lv=G.MAX;s.xp=0;G.start(s,z.i);
    const b=s.run;b.w=z.mobs.length-1;b.turn=1;
    const m=G.foe(b),p=G.stats(s);
    b.enemy=z.i<6?1e6:Math.floor(m.hp*.6);
    const other=reload(s);
    assert.equal(G.special(b)[0],G.powers[z.i][0]);
    assert.equal(G.assist(other,half),null);assert.equal(G.beat(other,half).counter,G.powers[z.i][0]);
    const before=b.enemy,hit=G.beat(s,half);assert(hit.boss);
    assert.equal(hit.counter,G.powers[z.i][0]);assert(!G.special(b));
    if(z.i===6)assert.equal(b.enemy,before-hit.damage+Math.round(m.hp*.12));
    if(z.i===7)assert.equal(hit.incoming,Math.round(m.atk*1.5-p.def)+Math.round(p.hp*.1));
    if(z.i===8)assert.equal(hit.incoming,Math.round(m.atk*1.8));
    if(z.i===9)assert.equal(hit.incoming,Math.round(m.atk*2-p.def*.5)+Math.round(p.hp*.12));
  }
});

test('普通、精英、首领的新概率在实际掉落中生效，第三关不会误判为首领',()=>{
  const boss=G.zones[9].mobs.length-1;
  for(const [w,rate] of [[0,1/300000],[2,1/300000],[boss,1/30000]]){
    for(const [roll,success] of [[rate-.0000001,true],[rate,false]]){
      const s=G.fresh(0,half);s.lv=G.MAX;s.xp=0;s.clears.fill(1);
      G.start(s,9);s.run.w=w;s.run.enemy=1;
      const event=G.beat(s,sequence(.5,.5,.5,roll));
      assert.equal(event.boss,w===boss);assert.equal(s.vault.length,+success);
      assert.equal(s.clears[9],w===boss?2:1);
      if(success)assert.equal(s.vault[0].zone,9);
      assert.deepEqual(reload(s),s);
    }
  }
});

test('旧灵根版保留修为进度、六区战绩、在途首领和试炼，不重复发奖',()=>{
  const old=disciple();old.clears=[2,1,0,0,0,0];old.repeat=true;old.xp=170;
  G.start(old,1);old.run.w=2;old.run.enemy=0;old.run.between=1;old.run.wins=1;
  const s=reload(old);
  assert.deepEqual(s.clears,[2,1,0,0,0,0,0,0,0,0]);assert.equal(s.run.w,G.zones[1].mobs.length-1);
  assert.equal(s.xp,170/(Math.round(20*1.165**8)*5)*G.need(8));G.beat(s,half);
  assert.equal(s.run.w,0);assert.equal(s.run.wins,1);assert.equal(s.clears[1],1);
  const trial=prepared(6);G.startTrial(trial,6);
  trial.clears.length=6;trial.run.w=2;
  trial.xp=Math.round(20*1.165**44*1.095**9)*5+47;
  const migrated=reload(trial);
  assert.equal(migrated.xp,G.need(trial.lv)+47);
  assert(G.isBoss(migrated.run));assert.equal(G.foe(migrated.run).id,11);
  assert.deepEqual(reload(migrated),migrated);
  const end=G.fresh(0,half);end.lv=G.MAX;end.xp=0;end.quest=14;end.clears=[1,1,1,1,1,1];
  const r=reload(end);r.clears.fill(1);
  assert.equal(G.paidCount(r),14);assert.equal(G.claim(r),0);
  const remaining=G.missions.filter((m,i)=>m.legacy!==undefined&&!G.missionPaid(r,i));
  assert.deepEqual(remaining.map(m=>m[4]),[6000,8000,9000,20000]);
  assert.deepEqual(reload(r),r);
});

test('末关战斗与战果可存取，拒绝越界关卡及已废弃的临时状态',()=>{
  const s=G.fresh(0,half);s.lv=79;s.clears.fill(1);G.start(s,9);s.run.w=G.zones[9].mobs.length-1;s.run.enemy=G.foe(s.run).hp;
  assert.deepEqual(reload(s),s);
  for(const change of [{w:15},{w:-1},{z:10},{z:2,w:12},{interrupted:true}]){
    assert.throws(()=>reload({...s,run:{...s.run,...change}}));
  }
  G.finish(s,'leave');assert.deepEqual(reload(s),s);s.result.w=15;assert.throws(()=>reload(s));
});
