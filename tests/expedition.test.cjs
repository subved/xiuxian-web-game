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
function enter(z=0,tier=0,atBoss=false){
  const s=hero(G.zones[z].lv);
  s.clears.fill(1);s.paths.depths[z]=Math.max(tier-1,0);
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
test('无论敌技是否蓄力，御剑手动发动只扣敌方气血，六次交手后恢复',()=>{
  const s=enter(0,3,true),b=s.run;b.turn=1;b.hp=8000;
  const foe=b.enemy,atk=G.stats(s).atk;
  assert.equal(G.special(b)[0],'群狼扑杀');
  const ev=G.assist(s,half);assert.equal(ev.damage,Math.round(atk*1.2));
  assert.equal(b.enemy,foe-ev.damage);assert.equal(b.turn,1);assert.equal(b.hp,8000);
  assert.equal(G.beat(s,half).counter,'群狼扑杀');assert.ok(b.hp<8000);
  for(let i=0;i<5;i++){assert.equal(G.assist(s,half),null);G.beat(s,half)}
  assert.equal(b.cooldown,0);assert.ok(G.assist(s,half));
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
test('难度倍率只影响秘境，神装概率边界精确，普通神装与四境专属仍分开判定',()=>{
  for(const [tier,d] of G.tiers.entries()){
    assert.deepEqual([d.hp,d.atk,d.drop],[[1,1,1],[2.5,1.5,2],[6,2.5,5],[15,4,10]][tier]);
    const s=enter(0,tier),m=G.foe(s.run);
    assert.equal(m.hp,Math.round(53*d.hp));assert.equal(m.atk,Math.round(12*d.atk));
    for(const boss of [true,false]){
      const edge=d.drop/(boss?1000:10000);
      const it=G.rollRelic(s,8,boss,()=>edge-1e-8,tier);
      assert.equal(it.q,5);assert.equal(it.seal,boss?2:undefined);
      assert.equal(G.rollRelic(s,8,boss,()=>edge,tier),null);
    }
    const b={trial:6,z:3,w:6,tier};assert.equal(G.foe(b).hp,215*210);
    assert.equal(G.special(b,2),null);assert.equal(G.special(b,4)[0],'蚀魂');
    assert.deepEqual(G.foe({tower:3,tier}),G.X.guardian(3));
  }
});
test('高难度首领实战掉落专属神装、带灵纹的装备与灵纹石，连战不降档',()=>{
  const s=enter(8,3,true);s.repeat=true;s.run.enemy=1;
  const seq=[.6,.6,.6,.009999];
  G.beat(s,()=>seq.shift()??.6);
  assert.equal(s.paths.runes,3);assert.equal(s.paths.depths[8],3);
  assert.equal(s.bag[0].mark,3);assert.equal(s.vault[0].seal,2);assert.equal(s.run.wins,1);
  for(let i=0;i<3;i++)G.beat(s,half);
  assert.equal(s.run.tier,3);assert.equal(s.run.w,0);assert.equal(s.run.enemy,G.monster(8,0,3).hp);
  assert.ok(!s.run.mutation&&!s.run.ward&&!s.run.rage);assert.deepEqual(reload(s),s);
});
test('五种随机精英特性入场判定、读档不重抽，普通难度无特性',()=>{
  for(let i=0;i<5;i++){
    const s=enter(0,1),b=s.run;b.w=1;b.enemy=0;b.between=1;
    G.beat(s,()=>(i+.1)/5);
    assert.equal(b.w,2);assert.equal(b.mutation,i);assert.equal(reload(s).run.mutation,i);
    const m=G.foe(b),base=G.monster(0,2,1);
    assert.equal(m.atk>base.atk,i===1);assert.equal(m.def>base.def,i===0);
    G.join(s,1);G.learn(s,3);b.hp=50;
    const ev=G.beat(s,half);
    if(i===2)assert.ok(b.enemy>m.hp-ev.damage);
    if(i===3)assert.ok(ev.incoming>m.atk-G.stats(s).def);
    if(i===4)assert.equal(ev.heal,Math.round(.072*G.skillFactor(s,3)*G.stats(s).hp*.5));
    b.enemy=1;G.beat(s,half);G.beat(s,half);assert.equal(b.mutation,undefined);
  }
  const s=enter();s.run.w=1;s.run.between=1;G.beat(s,half);assert.equal(s.run.mutation,undefined);
});
test('每位首领双技能轮换，半血后狂暴，出招时免疫定身',()=>{
  for(const z of G.zones){
    const s=enter(z.i,1,true),b=s.run;
    // Use a real HP pool so that an imported mid-fight save is already in bounds.
    s.equip[1]=G.legend(s,6,half);s.equip[2]=G.makeGear(s,9,2,4,half);
    s.forge[1]=s.forge[2]=12;b.hp=G.stats(s).hp;
    assert.deepEqual([1,2,3,4,5,6].map(t=>G.special(b,t)?.[0]),
      [undefined,G.powers[z.i][0],undefined,G.tactics[z.i][0],undefined,G.powers[z.i][0]]);
    b.turn=1;b.enemy=Math.floor(b.enemy/2);s.known[4]=1;s.active=[4];
    const skill=G.beat(s,half);assert.equal(skill.counter,G.powers[z.i][0]);
    assert.ok(b.rage);assert.ok(skill.incoming>0);
    b.turn=3;assert.equal(G.beat(s,half).counter,G.tactics[z.i][0]);assert.equal(G.aura(b),G.tactics[z.i][2]);
    assert.deepEqual(reload(s),s);G.beat(s,half);G.beat(s,half);
    assert.equal(G.aura(b),'');assert.equal(b.ward,undefined);
  }
});
test('首领的召唤、反弹、禁疗、护盾实装，护盾也能吸收追击',()=>{
  for(const z of [0,4,2,1]){
    const s=enter(z,2,true),b=s.run;b.turn=3;b.hp=1e7;
    G.beat(s,half);const m=G.foe(b),p=G.stats(s);
    if(z===1){
      const raw=b.enemy,ward=b.ward;
      const ev=G.assist(s,half);assert.equal(ev.damage,0);assert.ok(ev.blocked);
      assert.equal(b.enemy,raw);assert.equal(b.ward,ward-ev.blocked);
    }
    if(z===2){s.known[3]=1;s.active=[3];b.hp=p.hp-50}
    const next=G.beat(s,half);
    if(z===0)assert.equal(next.incoming,m.atk-p.def+Math.round(m.atk*.25));
    if(z===4)assert.ok(next.incoming>m.atk-p.def);
    if(z===2)assert.equal(next.heal,0);
  }
});
test('铭刻需要同一秘境通关，消耗灵纹石并保留神通、宝石、词条与品质',()=>{
  const s=hero(80),x=s.paths;s.clears.fill(1);
  const g=G.legend(s,9,half);G.keep(s,g);x.gems[0]=1;G.X.gearAction(s,g,'socket',0);
  const lines=JSON.stringify(g.mods),base=G.boost(s,g);x.runes=48;x.depths[0]=3;
  G.X.gearAction(s,g,'inscribe');assert.equal(g.mark,undefined);assert.equal(x.runes,48);
  x.depths[9]=3;
  for(let t=1;t<4;t++){
    G.X.gearAction(s,g,'inscribe');assert.equal(g.mark,t);
    assert.ok(Math.abs(G.boost(s,g)/base-(1+.08*t))<.001);
  }
  assert.equal(x.runes,0);assert.equal(g.seal,3);assert.equal(g.q,5);assert.equal(g.gem,0);
  assert.equal(JSON.stringify(g.mods),lines);assert.deepEqual(reload(s),s);
});
test('高难度在线分步、离线和读档续战完全一致，灵纹奖励不重复',()=>{
  const s=hero(80);s.repeat=true;s.clears[0]=1;s.paths.depths[0]=2;
  G.start(s,0,3);const r=reload(s),ra=seeded(99),rb=seeded(99);
  const e=G.advance(s,120000,ra);assert.ok(s.run.wins>10);assert.equal(e.materials[5],s.run.wins*3);
  for(let t=200;t<=120000;t+=200)G.advance(r,t,rb);
  for(const k of ['run','bag','vault','paths','clears','kills','stones'])assert.deepEqual(r[k],s[k]);
  const next=reload(r);G.advance(next,120000,rb);assert.equal(next.paths.runes,s.paths.runes);
});
test('拒绝虚构的难度、词条、铭刻和护盾数据',()=>{
  const s=enter();s.bag.push(G.item(s,0,true,half));
  for(const change of [r=>r.run.tier=2,r=>r.run.mutation=1,r=>r.paths.depths[0]=4,r=>r.paths.runes=-1,
      r=>r.run.ward=1,r=>r.bag[0].mark=4,r=>r.run.rage=true]){
    const t=reload(s);change(t);assert.throws(()=>reload(t));
  }
});
