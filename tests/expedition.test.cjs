'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const G=require('../world.js');
const half=()=>.5,reload=s=>G.restore(JSON.stringify(s));
const seeded=n=>()=>((n=(n*1664525+1013904223)>>>0)/4294967296);
function hero(level=0){
  const s=G.fresh(0,half);G.chooseRole(s,'male','明川');s.lv=level;s.xp=0;s.repeat=false;
  return s;
}
function enter(z=0,tier=0,atBoss=false,prepare=()=>{}){
  const s=hero(G.zones[z].lv);
  s.clears.fill(1);s.paths.depths[z]=Math.max(tier-1,0);
  prepare(s);
  assert.equal(G.start(s,z,tier),'');
  if(atBoss){s.run.w=G.zones[z].mobs.length-1;s.run.enemy=G.foe(s.run).hp}
  return s;
}
test('V11 战斗中升级，旧开关及待生效的标记不再影响出招或读档',()=>{
  const s=enter(1,0,true);s.run.turn=3;s.run.cooldown=4;
  s.run.interrupted=true;s.paths.autoGuard=true;
  delete s.paths.depths;delete s.paths.runes;delete s.run.tier;
  const r=reload(s);
  assert.ok(!('autoGuard' in r.paths));assert.ok(!('interrupted' in r.run));
  assert.deepEqual(r.clears,s.clears);assert.equal(r.run.cooldown,4);assert.equal(r.run.tier,0);
  assert.equal(G.beat(r,half).counter,'凝冰覆鳞');assert.ok(r.run.ward);
  assert.deepEqual(reload(r),r);assert.equal(G.lock(r,1,1),'');
});
test('前两境沿用原数值，中段加强，普通末两境平滑过渡，旧战斗换敌后切换',()=>{
  for(const z of G.zones)for(let tier=0;tier<4;tier++){
    const w=z.mobs.length-1,now=G.monster(z.i,w,tier),old=G.foe({rules:55,z:z.i,w,tier});
    if(z.i<2)assert.deepEqual(now,old);
    if(z.i>=4&&z.i<=6)assert.ok(now.hp>old.hp&&now.atk>old.atk);
    if(z.i>=8&&!tier)assert.ok(now.hp<old.hp&&now.atk<old.atk);
  }
  const s=enter(9,0,true),b=s.run;delete b.rules;
  b.enemy=G.foe({...b,rules:55}).hp;
  const t=reload(s);assert.equal(t.run.rules,55);assert.equal(t.run.enemy,b.enemy);
  assert.ok(G.foe(t.run).hp>G.foe(b).hp);
  const x=enter(4,1);delete x.run.rules;x.run.between=1;x.run.enemy=0;
  const y=reload(x);G.beat(y,half);
  assert.equal(y.run.rules,65);assert.equal(y.run.w,1);
  assert.equal(y.run.enemy,G.foe(y.run).hp);assert.deepEqual(reload(y).run,y.run);
});
test('十处秘境四档难度均不可手动追击，旧冷却可读档且不影响敌技',()=>{
  for(const z of G.zones)for(const tier of [0,1,2,3])for(const boss of [true,false]){
    const s=enter(z.i,tier,boss);s.run.turn=1;
    const before=structuredClone(s);
    assert.equal(G.assist(s,()=>assert.fail('秘境不能消耗随机数')),null);
    assert.deepEqual(s,before);
    if(!boss)continue;
    s.run.cooldown=4;
    const copy=reload(s);
    assert.equal(G.assist(copy,half),null);
    assert.deepEqual(G.beat(copy,half),G.beat(before,half));
    assert.equal(copy.run?.enemy,before.run?.enemy);assert.deepEqual(copy.result,before.result);
  }
});
test('通天塔自动出招，旧御剑请求不造成伤害或改变冷却',()=>{
  const s=hero();s.clears[0]=1;
  assert.equal(G.startTower(s),'');
  const b=s.run;b.hp=8000;b.enemy=100000;
  for(let i=0;i<6;i++){
    const before=structuredClone(b);
    assert.equal(G.assist(s,half),null);assert.deepEqual(b,before);
    assert.ok(G.beat(s,half).damage>0);assert.equal(b.cooldown,0);
  }
});
test('旧属性不能触发自动御剑，三倍速与单倍速同样结算',()=>{
  const s=enter(2,0,true);s.run.turn=1;
  const copy=reload(s);s.paths.autoGuard=true;copy.speed=1;
  G.advance(s,350,half);G.advance(copy,1050,half);
  assert.deepEqual(s.run,copy.run);assert.equal(s.run.cooldown,0);
});
test('十境逐级通关，失败不解锁，难度解锁只限同一秘境',()=>{
  const s=hero(80);
  assert.ok(G.start(s,0,1));assert.ok(G.start(s,0,-1));assert.ok(G.start(s,0,4));
  for(let z=0;z<10;z++){
    for(let tier=0;tier<4;tier++){
      if(tier<3)assert.ok(G.lock(s,z,tier+1));
      assert.equal(G.start(s,z,tier),'');
      const before=s.paths.runes;
      G.finish(s,'leave');assert.equal(s.paths.runes,before);
      assert.equal(G.start(s,z,tier),'');
      while(s.run){
        if(!s.run.between)s.run.enemy=1;
        G.beat(s,half);
      }
      assert.equal(s.result.status,'win');assert.equal(s.result.tier,tier);
      assert.equal(s.paths.runes,before+tier);assert.equal(s.paths.depths[z],tier);
      if(z<9)assert.ok(G.lock(s,z+1,1));
      assert.deepEqual(reload(s),s);
    }
  }
  assert.equal(s.paths.runes,60);
});
test('难度倍率只影响秘境，神装概率边界精确，首领和普通妖兽均掉落基础神装',()=>{
  for(const [tier,d] of G.tiers.entries()){
    assert.deepEqual([d.hp,d.atk,d.drop],[[1,1,1],[2.5,1.5,2],[6,2.5,3],[15,4,4]][tier]);
    const s=enter(0,tier),m=G.foe(s.run);
    assert.equal(m.hp,Math.round(53*d.hp*.80));assert.equal(m.atk,Math.round(12*.88*d.atk));
    for(const boss of [true,false]){
      const edge=d.drop/(boss?30000:300000);
      const it=G.rollRelic(s,8,boss,()=>edge-1e-8,tier);
      assert.equal(it.q,5);assert.equal(it.seal,undefined);assert.equal(G.relicInfo(it),G.relics[0]);
      assert.equal(G.rollRelic(s,8,boss,()=>edge,tier),null);
    }
    const b={trial:6,z:3,w:G.zones[3].mobs.length-1,tier};assert.equal(G.foe(b).hp,570*210);
    assert.equal(G.special(b,2),null);assert.equal(G.special(b,4)[0],'蚀魂');
    assert.deepEqual(G.foe({tower:3,tier}),G.X.guardian(3));
  }
});
test('高难度首领实战掉落基础神装、带灵纹的装备与灵纹石，连战不降档',()=>{
  const s=enter(8,3,true);s.repeat=true;s.run.enemy=1;
  const seq=[.6,.6,.6,4/30000-1e-8];
  G.beat(s,()=>seq.shift()??.6);
  assert.equal(s.paths.runes,3);assert.equal(s.paths.depths[8],3);
  assert.equal(s.bag[0].mark,3);assert.equal(G.relicInfo(s.vault[0]),G.relics[2]);assert.equal(s.run.wins,1);
  for(let i=0;i<3;i++)G.beat(s,half);
  assert.equal(s.run.tier,3);assert.equal(s.run.w,0);assert.equal(s.run.enemy,G.monster(8,0,3).hp);
  assert.ok(!s.run.mutation&&!s.run.ward&&!s.run.rage);assert.deepEqual(reload(s),s);
});
test('五种随机精英特性入场判定、读档不重抽，普通难度无特性',()=>{
  for(let i=0;i<5;i++){
    const s=enter(0,1,false,h=>{G.join(h,1);G.learn(h,3)}),b=s.run;b.w=1;b.enemy=0;b.between=1;
    G.beat(s,()=>(i+.1)/5);
    assert.equal(b.w,2);assert.equal(b.mutation,i);assert.equal(reload(s).run.mutation,i);
    const m=G.foe(b),base=G.monster(0,2,1);
    assert.equal(m.atk>base.atk,i===1);assert.equal(m.def>base.def,i===0);
    b.hp=50;
    const ev=G.beat(s,half);
    if(i===2)assert.ok(b.enemy>m.hp-ev.damage);
    if(i===3)assert.ok(ev.incoming>m.atk-G.stats(s).def);
    if(i===4)assert.equal(ev.heal,Math.round(G.spellPreview(s,3).heal*G.stats(s).hp*.5));
    b.enemy=1;G.beat(s,half);G.beat(s,half);assert.equal(b.mutation,undefined);
  }
  const s=enter();s.run.w=1;s.run.between=1;G.beat(s,half);assert.equal(s.run.mutation,undefined);
});
test('每位首领双技能轮换，半血后狂暴，定身也能封住绝招',()=>{
  for(const z of G.zones){
    const equip=s=>{
      s.equip[1]=G.makeRelic(s,6,1,half);s.equip[2]=G.makeGear(s,9,2,4,half);
      s.equip[1].forge=s.equip[2].forge=12;
    };
    const freeze=enter(z.i,1,true,h=>{equip(h);h.known[4]=1;h.active=[4]});
    freeze.run.turn=1;const stopped=G.beat(freeze,half);
    assert.ok(stopped.stun);assert.equal(stopped.incoming,0);assert.ok(!stopped.counter);
    const s=enter(z.i,1,true,equip),b=s.run;
    assert.deepEqual([1,2,3,4,5,6].map(t=>G.special(b,t)?.[0]),
      [undefined,G.powers[z.i][0],undefined,G.tactics[z.i][0],undefined,G.powers[z.i][0]]);
    b.turn=1;b.enemy=Math.floor(b.enemy/2);
    const skill=G.beat(s,half);assert.equal(skill.counter,G.powers[z.i][0]);
    assert.ok(b.rage);assert.ok(skill.incoming>0);
    b.turn=3;assert.equal(G.beat(s,half).counter,G.tactics[z.i][0]);assert.equal(G.aura(b),G.tactics[z.i][2]);
    assert.deepEqual(reload(s),s);G.beat(s,half);G.beat(s,half);
    assert.equal(G.aura(b),'');assert.equal(b.ward,undefined);
  }
});
test('首领的召唤、反弹、禁疗、护盾实装，护盾可吸收普攻',()=>{
  for(const z of [0,4,2,1]){
    const s=enter(z,2,true,h=>{if(z===2){G.join(h,1);G.learn(h,3)}}),b=s.run;b.turn=3;b.hp=1e7;
    G.beat(s,half);const m=G.foe(b),p=G.stats(s);
    if(z===1){
      const raw=b.enemy,ward=b.ward;
      const ev=G.beat(s,half);assert.equal(ev.damage,0);assert.ok(ev.blocked);
      assert.equal(b.enemy,raw);assert.equal(b.ward,ward-ev.blocked);
    }
    if(z===2){b.cd[3]=0;b.hp=p.hp-50}
    const next=G.beat(s,half);
    if(z===0)assert.equal(next.incoming,m.atk-p.def+Math.round(m.atk*.25));
    if(z===4)assert.ok(next.incoming>m.atk-p.def);
    if(z===2)assert.equal(next.heal,0);
  }
});
test('强化直接获得各阶灵纹，无需铭刻；保留神通、灵纹方向、词条与品质',()=>{
  const s=hero(80),x=s.paths;s.clears.fill(1);s.stones=6000000;x.iron=110000;x.runes=384;
  const g=G.huntRelic(s,7,half);G.keep(s,g);
  const lines=structuredClone(g.mods),power=G.relicInfo(g),before=structuredClone(s);
  assert.equal(G.X.gearAction(s,g,'inscribe'),'操作不可用');
  assert.match(G.X.gearAction(s,g,'attune',0),/灵纹/);assert.deepEqual(s,before);
  const base=G.boost(s,g),levels=[5,8,12,15,18,20],remaining=[376,360,336,288,192,0];
  for(let i=0;i<levels.length;i++){
    while(g.forge<levels[i])assert.equal(G.forgeItem(s,g.id,()=>0),'');
    assert.equal(g.mark,i+1);assert.equal(x.runes,remaining[i]);
    if(!i){
      const iron=x.iron;
      assert.match(G.X.gearAction(s,g,'attune',0),/锋锐/);assert.equal(x.iron,iron-100);
    }
    assert.equal(g.attune,0);assert.equal(G.relicInfo(g),power);
    assert.equal(G.Temper.attune(g)[g.attune],[2,4,6,7,8,10][i]);
    assert.ok(Math.abs(G.boost(s,g)/base-G.Temper.factor(g.forge,g.mark))<.001);
    assert.ok(x.depths.every(depth=>!depth));assert.deepEqual(reload(s),s);
  }
  assert.equal(g.hunt,7);assert.equal(g.q,5);assert.deepEqual(g.mods,lines);
});
test('高难度在线分步、离线和读档续战完全一致，灵纹奖励不重复',()=>{
  const s=hero(80);s.repeat=true;s.clears[0]=1;s.paths.depths[0]=2;
  G.start(s,0,3);const r=reload(s),ra=seeded(99),rb=seeded(99);
  G.setSpeed(r,1);
  const e=G.advance(s,360000,ra,{offline:true});assert.ok(s.run.wins>10);assert.ok(s.run.reward.cores>0&&s.run.reward.cores<s.run.wins);
  assert.equal(e.materials[5],s.run.reward.runes);assert.equal(s.run.reward.runes,s.run.reward.cores*3);
  assert.equal(s.run.reward.cores,s.paths.cores[0]);
  for(let t=200;t<=360000;t+=200)G.advance(r,t,rb);
  for(const k of ['run','bag','vault','paths','clears','kills','stones'])assert.deepEqual(r[k],s[k]);
  const next=reload(r);G.advance(next,360000,rb);assert.equal(next.paths.runes,s.paths.runes);
});
test('战败连战从第一关回满气血，保留已有掉落，失败不发首通奖励',()=>{
  for(const speed of [1,3]){
    const s=hero();s.speed=speed;G.setRepeat(s,true);G.start(s,0);
    const tick=1050/speed;assert.equal(G.battleSpeed(s),speed);
    for(let i=0;i<60&&!G.pendingResult(s.run);i++)G.advance(s,s.clock+tick,half);
    assert.equal(G.pendingResult(s.run),'loss');assert.equal(s.result,null);
    assert.ok(s.run.w>0&&!G.isBoss(s.run));assert.ok(s.run.enemy>0);
    assert.ok(s.run.reward.gear>0);assert.ok(s.run.reward.stones>0);
    const {reward,between}=s.run;
    assert.equal(G.assist(s,half),null);
    G.advance(s,s.clock+between*tick-1,half);
    assert.equal(s.run.hp,0);
    const copy=reload(s);G.advance(copy,copy.clock+1,half);
    const b=copy.run;
    assert.equal(b.hp,G.stats(copy).hp);assert.equal(b.w,0);assert.equal(b.round,0);
    assert.equal(b.enemy,G.monster(0,0).hp);assert.equal(b.between,0);
    assert.deepEqual(b.reward,reward);assert.deepEqual(copy.bag,s.bag);
    assert.equal(copy.stones,120+reward.stones);assert.equal(copy.kills,reward.kills);
    assert.equal(b.wins,0);assert.equal(copy.clears[0],0);assert.equal(copy.paths.cores[0],0);
    G.advance(copy,copy.clock+tick,half);assert.equal(b.turn,1);
  }
});
test('十境四档普通妖兽、精英和首领处落败均保持难度并清空本轮状态',()=>{
  for(const z of G.zones)for(let tier=0;tier<4;tier++)for(const w of [0,z.elites[0]-1,z.mobs.length-1]){
    const s=enter(z.i,tier),b=s.run;G.setRepeat(s,true);
    b.w=w;b.hp=1;b.cd[0]=4;b.cooldown=5;b.turn=3;b.revived=true;
    if(tier&&G.elite(z.i,w))b.mutation=1;
    if(G.isBoss(b))b.rage=true;
    b.enemy=G.foe(b).hp;G.beat(s,half);
    assert.equal(G.pendingResult(b),'loss');assert.deepEqual(reload(s),s);
    G.advance(s,1050,half);
    assert.equal(s.run,b);assert.equal(b.z,z.i);assert.equal(b.tier,tier);
    assert.equal(b.w,0);assert.equal(b.enemy,G.monster(z.i,0,tier).hp);
    assert.equal(b.hp,G.stats(s).hp);assert.equal(b.turn,0);assert.equal(b.cooldown,0);
    assert.ok(b.cd.every(t=>t===0));
    for(const key of ['revived','rage','mutation','ward'])assert.equal(b[key],undefined);
    assert.equal(s.paths.depths[z.i],Math.max(0,tier-1));assert.equal(s.paths.runes,0);
    assert.equal(s.clears[z.i],1);assert.equal(b.wins,0);assert.equal(b.reward.kills,0);
  }
});
test('重试等待中关闭连战或撤离立即停下，保留正确战果，途中关掉只打完本轮',()=>{
  const s=enter(0,1,true);G.setRepeat(s,true);s.run.hp=1;G.beat(s,half);
  for(const status of ['leave','loss']){
    const r=reload(s);
    if(status==='leave')G.finish(r,'leave');else G.setRepeat(r,false);
    assert.equal(r.run,null);assert.equal(r.result.status,status);
    G.advance(r,60000,half);assert.equal(r.run,null);assert.equal(r.result.tier,1);
    assert.equal(r.result.wins,0);assert.equal(r.clears[0],1);
  }
  const active=enter();G.setRepeat(active,true);active.run.enemy=1;G.beat(active,half);
  G.setRepeat(active,false);assert.ok(active.run);assert.equal(G.pendingResult(active.run),null);
  G.beat(active,half);assert.equal(active.run.w,1);
  active.run.hp=1;G.beat(active,half);assert.equal(active.result.status,'loss');
  const won=enter(1,2,true);G.setRepeat(won,true);won.run.enemy=1;G.beat(won,half);
  G.setRepeat(won,false);assert.equal(won.result.status,'win');assert.equal(won.result.wins,1);
});
test('先胜后败仍累计战利品和通关数，首领奖励只发一次',()=>{
  const s=enter(0,2,true);G.setRepeat(s,true);s.run.enemy=1;
  G.beat(s,half);G.advance(s,1050,half);
  const won=reload(s);s.run.hp=1;G.beat(s,half);
  assert.equal(G.pendingResult(s.run),'loss');G.advance(s,2100,half);
  G.finish(s,'leave');assert.equal(s.result.wins,1);
  assert.deepEqual(s.result.reward,won.run.reward);assert.deepEqual(s.clears,won.clears);
  assert.equal(s.paths.runes,2);assert.equal(s.paths.cores[0],1);assert.equal(s.stones,won.stones);
});
test('反复战败时离线推进、在线逐步战斗与读档续战一致',()=>{
  const s=hero();G.setRepeat(s,true);G.start(s,0);
  let r=reload(s),losses=0;
  const a=seeded(123),b=seeded(123);
  G.setSpeed(r,1);
  const e=G.advance(s,360000,a,{offline:true});
  for(let t=350;t<=360000;t+=350){
    const ev=G.advance(r,t,b);
    if(ev&&G.pendingResult(r.run)==='loss'){losses++;r=reload(r)}
  }
  G.advance(r,360000,b);assert.ok(losses>=2);assert.equal(e.kills,r.kills);
  for(const key of ['run','result','equip','bag','vault','paths','clears','kills','stones','pills','lv'])
    assert.deepEqual(r[key],s[key]);
});
test('拒绝虚构的难度、词条、铭刻和护盾数据',()=>{
  const s=enter();s.bag.push(G.item(s,0,true,half));
  for(const change of [r=>r.run.tier=2,r=>r.run.mutation=1,r=>r.paths.depths[0]=4,r=>r.paths.runes=-1,
      r=>r.run.ward=1,r=>r.bag[0].mark=4,r=>r.run.rage=true]){
    const t=reload(s);change(t);assert.throws(()=>reload(t));
  }
});

test('单轮与连战中撤退保留击杀所得和连战偏好，不记胜负、首通或重复奖励',()=>{
  for(const repeat of [false,true])for(const between of [false,true]){
    const s=enter(0,0,false,s=>s.clears.fill(0));
    G.setRepeat(s,repeat);s.run.enemy=1;G.beat(s,half);
    if(!between)G.beat(s,half);
    const earned=structuredClone(s.run.reward),before=structuredClone({...s,run:null,logs:null,result:null});
    assert.equal(earned.kills,1);assert.equal(G.retreat(s),true);
    assert.equal(s.result.status,'leave');assert.deepEqual(s.result.reward,earned);
    assert.deepEqual({...s,run:null,logs:null,result:null},before);
    const t=reload(s);assert.equal(G.retreat(t),false);assert.deepEqual(t,s);
    G.advance(t,t.clock+60000,half,{offline:true});assert.equal(t.run,null);
    assert.equal(t.repeat,repeat);assert.equal(t.kills,s.kills);
    assert.equal(G.start(t,0),'');assert.equal(t.run.w,0);assert.equal(t.run.reward.kills,0);
  }
});
test('连战等待时撤退，保留已经判定的通关或战败与奖励，未打完首领则无首通',()=>{
  for(const outcome of ['win','loss','leave']){
    const s=enter(0,0,true,s=>s.clears.fill(0));G.setRepeat(s,true);
    if(outcome==='win')s.run.enemy=1;
    if(outcome==='loss')s.run.hp=1;
    if(outcome!=='leave')G.beat(s,half);
    assert.equal(G.pendingResult(s.run),outcome==='leave'?null:outcome);
    const reward=structuredClone(s.run.reward),record=G.routeStats(s,0,0);
    assert.ok(G.retreat(s));assert.equal(s.result.status,outcome);
    assert.equal(s.clears[0],Number(outcome==='win'));
    assert.deepEqual(s.result.reward,reward);assert.deepEqual(G.routeStats(s,0,0),record);
    assert.deepEqual(reload(s),s);
  }
});
test('秘境半血狂暴只提高新局后九境，首图、旧局和共用怪物的其他玩法保留原攻势',()=>{
  for(const z of [0,1,9]){
    const s=enter(z,1,true),b=s.run;
    b.enemy=Math.floor(G.foe(b).hp/2);
    const legacy=reload(s);delete legacy.run.fighter.balance;delete legacy.run.fighter.kit.balance;
    const old=reload(legacy);
    assert.equal(G.rageBonus(z),z?15:8);
    for(const [state,bonus] of [[s,z?15:8],[old,z?12:8]]){
      const run=state.run,foe=G.foe(run);
      assert.equal(G.rageBonus(z,run),bonus);
      const event=G.beat(state,half);
      assert.ok(run.rage);assert.ok(run.history.includes('首领狂暴 · 攻击提高 '+bonus+'%'));
      assert.equal(event.incoming,Math.max(1,Math.round(foe.atk*(1+bonus/100)-run.fighter.stats.def)));
    }
    for(const other of ['wild','trial','tower','vow'])assert.equal(G.rageBonus(z,{...b,[other]:1}),z?12:8);
  }
});
