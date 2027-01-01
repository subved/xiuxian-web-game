'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs');
const {X,Bonds:B}=G,half=()=>.5,reload=s=>G.restore(JSON.stringify(s));

// Row 1 is a V20.79 fixture. Only a battle already in progress can still
// carry type 2. Newly built fighters use the basic skill for these items.
const sets=[
  ['诛邪','御虚','归元','两仪'],['天罚','镇海','灵心','引星'],
  ['逐月','化浪','长青','南明'],['龙吟','不动','逆命','回溯']
];
function hero(...skills){
  const s=role(80);s.clears.fill(1);s.paths.depths.fill(3);s.known.fill(1);
  for(const name of skills){
    const row=sets.findIndex(line=>line.includes(name)),slot=sets[row].indexOf(name);
    const rolls=[0,(slot+.25)/4],zone=[9,6,8,7][slot];
    s.equip[slot]=row===0?G.rollRelic(s,3,false,()=>rolls.shift()??.5)
      :row===1?{...G.makeRelic(s,zone,slot,half),seal:zone-6}
      :G.huntRelic(s,X.bossGear.findIndex(g=>g.skill===name),half);
  }
  return s;
}
test('十二种神装与四种旧藏品逐件读档，专属神通、基础加成和套装归属相互独立',()=>{
  for(const [i,group] of sets.entries())for(const [slot,name] of group.entries()){
    const s=reload(hero(name)),item=s.equip[slot],info=G.relicInfo(item);
    assert.equal(info.skill,i===1?sets[0][slot]:name);assert.equal(G.itemName(item),info.name);
    assert.deepEqual(G.partyArts(s).divinity.types,G.slots.map((_,j)=>j===slot?(i===1?1:i+1):0));
    const base=structuredClone(item);delete base.seal;delete base.hunt;
    assert.equal(G.score(s,item),G.score(s,base));
    const plain=s.equip.slice();plain[slot]=base;
    const expected=G.bonuses(s,plain);
    const passive={长青:['hp',10]}[name];
    if(passive)expected[passive[0]]+=passive[1];
    assert.deepEqual(G.bonuses(s),expected,name);
    assert.equal(X.setCounts(s.equip)[item.zone],0);
  }
  const s=hero('灵心','回溯');
  assert.equal(X.setCounts(s.equip)[8],0);
  assert.equal(G.Road.goal(G,hero('龙吟'),8,0).value,1);
});
test('旧神装强化取得灵纹并使用基础神通，只有同源普通装备可激活两件、四件属性和六重共鸣',()=>{
  // Keep the same affixes, but give every ordinary item a different source.
  const unpaired=(s,gear)=>G.bonuses(s,gear.map((g,i)=>!g||G.divine(g)?g:{...g,zone:i}));
  for(const name of sets[1]){
    const s=hero(name),x=s.paths;
    const it=s.equip.find(Boolean),z=it.zone,slot=it.slot;
    const [,key,bonus,key4,bonus4]=X.sets[z];
    x.style=X.schoolsBySet[z];x.mastery[x.style]=6;x.runes=100;
    for(let n=1;n<=5;n++)assert.equal(G.forgeItem(s,it.id,half),'');
    assert.equal(x.runes,92);
    assert.equal(it.mark,1);
    for(let n=1;n<=3;n++){
      s.equip[(slot+n)%4]=G.makeGear(s,z,(slot+n)%4,0,half);
      const saved=reload(s),base=unpaired(saved,saved.equip);
      assert.equal(X.setCounts(saved.equip)[z],n);
      assert.equal(G.bonuses(saved)[key],base[key]+(n>=2?bonus:0));
      assert.equal(G.bonuses(saved)[key4],base[key4]);
      assert.equal(G.partyArts(saved).kit.origin,-1);
      assert.equal(G.partyArts(saved).divinity.types[slot],1);
      assert.equal(saved.equip[slot].mark,1);
    }
    const regular=s.equip.slice();
    regular[slot]=G.makeGear(s,z,slot,0,half);
    assert.equal(X.resonantSet(s,regular),z);
    assert.equal(G.bonuses(s,regular)[key4],unpaired(s,regular)[key4]+bonus4);
    s.equip=regular;
    assert.equal(G.partyArts(reload(s)).kit.origin,z);
  }
});
test('普通戒、三种神戒及旧神戒的旧聚气保留存档，静修、离线、评分均不受影响',()=>{
  for(const name of [null,...sets.map(row=>row[3])]){
    const s=name?hero(name):hero();s.lv=78;
    const g=s.equip[3]??=G.makeGear(s,4,3,4,half);
    const [hi,lo]=name?[16,12]:[10,7];
    g.mods[0]=['speed',hi];g.pins=[0];g.locked=true;
    const t=reload(s),reduced=structuredClone(t.equip[3]);reduced.mods[0][1]=lo;
    assert.deepEqual(t.equip[3].mods[0],['speed',hi]);
    assert.equal(G.score(t,t.equip[3]),G.score(t,reduced));
    const bare=reload(t);G.unequip(bare,3);
    assert.deepEqual(G.forecast(t),G.forecast(bare));
    for(const a of [t,bare])G.advance(a,a.clock+60000,half,{offline:true});
    assert.equal(t.xp,bare.xp);
  }
});

// Hold stats, initial roll and target defense fixed. Basic attacks and casts
// run through the real shared rotation, including damage over time.
function oldRotation(f,names){
  for(const name of names){
    const slot=sets[1].indexOf(name);
    if(slot>=0)f.divinity.types[slot]=2;
    if(slot===2)delete f.divinity.jadeHeal;
  }
  return f;
}
function book(...names){
  const s=hero(...names);s.active=[1];
  const f=oldRotation(G.partyArts(s),names);f.stats.crit=0;f.factors.fill(1000);
  return f;
}
function hit(f,{hp=8000,enemy=10000,boss=false,cast=false,frozen=false,turn=1}={}){
  f.seed=1;
  if(cast)f.cd[1]=0;
  return G.raidCast(f,{atk:1000,hp,max:10000},enemy,10000,!cast,{turn,boss,frozen});
}
const roll=n=>(Math.imul(1664525,n)+1013904223)>>>0;
const damage=(pct=0,mul=1)=>Math.round(1000*mul*(.94+.12*roll(roll(1))/4294967296)*(1+pct/100));
test('诛邪限首领，天罚含六成边界，逐月只数实际出手，两仪与直伤相加',()=>{
  const base=book('诛邪','两仪'),late=book('天罚'),fast=book('逐月');
  assert.equal(hit(base).damage,damage(8));
  assert.equal(hit(base,{boss:true}).damage,damage(43));
  assert.equal(hit(late,{boss:true,enemy:6001}).damage,damage());
  assert.equal(hit(late,{enemy:6000}).damage,damage(55));
  assert.equal(hit(fast,{frozen:true}).damage,0);
  assert.deepEqual([1,2,3].map(()=>hit(fast,{boss:true}).damage),[damage(55),damage(55),damage(25)]);
  const opening=book('逐月','南明');opening.ember={damage:123,turns:1};
  assert.equal(hit(opening,{cast:true}).damage,damage(90,4.4)+123);
});
test('龙吟在施法后叠层至五层，南明仅在第 1、5、9 次主动施法触发',()=>{
  const f=book('龙吟','南明');
  for(let i=0;i<10;i++){
    assert.equal(hit(f,{cast:true,frozen:true}).damage,0);
    assert.equal(hit(f).damage,damage(Math.min(i,5)*12));
    const cast=hit(f,{cast:true,boss:true});
    assert.equal(cast.id,1);
    assert.equal(cast.damage,damage(Math.min(i,5)*12+(i%4?0:35),4.4+(i%3===2?1.2:0)));
  }
});
test('回溯在写入本次冷却后仅缩短已装配功法，普攻和冻结不计次',()=>{
  const f=book('回溯');f.active.push(6,10);
  for(let i=0;i<4;i++)assert.equal(hit(f,{cast:true}).id,1);
  hit(f);hit(f,{frozen:true,cast:true});
  f.cd[6]=2;f.cd[10]=1;f.cd[8]=4;
  const event=hit(f,{cast:true});
  assert.equal(event.id,1);assert.equal(f.divinity.casts,5);
  assert.deepEqual([1,6,10,8].map(i=>f.cd[i]),[G.spells[1].cd-1,0,0,3]);
});
test('引星只增强额外攻击，直伤、灼烧、反震和回复不受加成',()=>{
  const f=book('引星');
  Object.assign(f.kit,{companion:5,pet:.1,style:0,passive:{blade:.2},artifact:3,art:{period:3,strike:.3,reflect:.2}});
  f.ember={damage:100,turns:1};
  const cast=hit(f,{turn:6});
  assert.equal(cast.damage,damage()+100+Math.round(600*1.4));
  assert.equal(cast.reflect,.2);assert.equal(cast.heal,350);
});
test('归元每回合回复，灵心只在施法回复，逆命先判定气血再增伤及回复',()=>{
  for(const cast of [true,false]){
    assert.equal(hit(book('归元'),{cast}).heal,200);
    assert.equal(hit(book('灵心'),{cast}).heal,cast?400:0);
  }
  for(const hp of [7001,7000,5001,5000]){
    const event=hit(book('逆命'),{hp});
    assert.equal(event.damage,damage(hp<=7000?25:0));
    assert.equal(event.heal,hp<=5000?500:0);
  }
});

// Isolate an incoming hit with exact post-defense damage. The chosen turns
// have no enemy skill, so a discrepancy comes from the mitigation order.
function encounter(name,raw,turn,hp=10000,boss=false){
  const s=hero(name);assert.equal(G.start(s,9),'');
  const b=s.run;oldRotation(b.fighter,[name]);if(boss)b.w=G.zones[9].mobs.length-1;
  const foe=G.foe(b);
  b.enemy=foe.hp;b.hp=hp;b.turn=b.round=turn-1;
  Object.assign(b.fighter.stats,{atk:100,def:foe.atk-raw,hp:10000});
  assert.equal(G.special(b,turn),null);
  return s;
}
test('御虚、镇海、化浪、不动分别结算，按气血分段后再扣盾，第六回合不动切换',()=>{
  const matrix=[
    [2,1000,[800,700,900,900]],
    [5,2000,[1600,1400,1800,1800]],
    [6,4000,[3200,3400,2800,2880]]
  ];
  for(const [turn,raw,expected] of matrix)for(const [i,row] of sets.entries()){
    const s=encounter(row[1],raw,turn);
    s.run.weave={shell:250};
    const event=G.beat(s,half);
    assert.equal(event.incoming,expected[i]-250,row[1]+' 第'+turn+'轮');
    assert.equal(s.run.hp,10000-event.incoming);
    assert.equal(s.run.weave.shell,0);
  }
});
test('长青仅在受伤且存活时触发一次，读档保留，禁疗不扣次数，减疗减半',()=>{
  const s=encounter('长青',1000,2,5000);
  const event=G.beat(s,half);
  assert.equal(event.heal,2500);assert.equal(s.run.hp,6500);
  const t=reload(s);t.run.hp=4100;
  assert.equal(G.beat(t,half).heal,0);assert.equal(t.run.hp,3100);
  for(const [hp,shell,next,healing] of [[1000,0,0,0],[5001,0,4001,0],[4000,1000,4000,0],[5000,0,5250,1250]]){
    const trial=encounter('长青',1000,2,hp),b=trial.run;
    b.weave={shell};b.mutation=4;
    const e=G.beat(trial,half);
    assert.equal(e.heal,healing);
    assert.equal(b.hp,next);
    assert.equal(b.fighter.divinity.rescued,healing>0);
  }
  const ban=encounter('长青',1000,5,5000,true),room=ban.run;
  assert.equal(G.aura(room),'ban');
  assert.equal(G.beat(ban,half).heal,0);assert.equal(room.fighter.divinity.rescued,false);
  room.turn=6;assert.equal(G.aura(room),'');
  assert.equal(G.beat(ban,half).heal,2500);
});
test('首领神装强化可获灵纹但不凑同源套装，也不触发心法四件共鸣',()=>{
  const s=hero('南明'),x=s.paths;
  for(let i=0;i<3;i++)s.equip[i]=G.makeGear(s,5,i,3,half);
  x.style=X.schoolsBySet[5];x.mastery[x.style]=6;x.runes=100;
  const ring=s.equip[3];
  for(let n=1;n<=5;n++)assert.equal(G.forgeItem(s,ring.id,half),'');
  assert.equal(x.runes,92);
  assert.equal(ring.mark,1);assert.equal(X.setCounts(s.equip)[5],3);
  assert.equal(X.combatKit(s).origin,-1);
  s.equip[3]=G.makeGear(s,5,3,3,half);
  assert.equal(X.combatKit(s).origin,5);
});
test('秘境逐敌重置施法、出手和长青，战中换装与刷新保留本次出战神通',()=>{
  const s=hero('龙吟','长青','回溯');
  s.active=[1];assert.equal(G.start(s,9,3),'');
  s.run.hp=Math.floor(s.run.fighter.stats.hp*.4);
  s.run.fighter.stats.atk=100;
  G.beat(s,half);
  const expected={types:[4,0,3,4],actions:1,casts:1,rescued:true};
  assert.deepEqual(s.run.fighter.divinity,expected);
  const copy=reload(s);
  for(const slot of [0,2,3])assert.equal(G.unequip(copy,slot),'');
  const t=reload(copy);
  assert.deepEqual(t.run.fighter.divinity,expected);
  s.run.enemy=t.run.enemy=1;
  for(const a of [s,t]){G.beat(a,half);G.beat(a,half)}
  assert.deepEqual(t.run,s.run);assert.equal(s.run.w,1);
  assert.deepEqual(s.run.fighter.divinity,{...expected,actions:0,casts:0,rescued:false});
});
test('五人试阵途中刷新，换装不影响原神通，异常层数与伪造触发记录被拒绝',()=>{
  const s=hero('龙吟','不动','归元','回溯');s.active=[1,6,10];
  for(const i of [0,2,5,7]){
    B.meet(s,i);Object.assign(s.bonds.people[i],{chapter:3,points:300});assert.ok(B.join(s,i));
  }
  assert.ok(B.begin(G,s,0,6,0,true));
  assert.ok(B.turn(G,s));assert.equal(s.bonds.raid.magic.divinity.casts,1);
  for(const change of [{types:[4,4,2,5]},{actions:2},{casts:2},{casts:-1},{rescued:true}]){
    const invalid=structuredClone(s);Object.assign(invalid.bonds.raid.magic.divinity,change);
    assert.throws(()=>reload(invalid));
  }
  const copy=reload(s);
  for(let slot=0;slot<4;slot++)assert.equal(G.unequip(copy,slot),'');
  const t=reload(copy);
  while(B.turn(G,t)){assert.ok(B.turn(G,s));assert.deepEqual(t.bonds.raid,s.bonds.raid)}
  assert.deepEqual(reload(t).bonds.raid,s.bonds.raid);
});
test('相同属性、状态和随机序列下，三组神装和旧藏品在秘境与组队的每次出手一致',()=>{
  for(const group of sets){
    const s=hero(...group);
    s.active=[1,6,10];s.paths.eggs[0]=1;X.act(s,'hatch',0,half);
    const f=G.partyArts(s),p=f.stats;
    assert.equal(G.start(s,9,3),'');
    const b=s.run;
    b.w=G.zones[b.z].mobs.length-1;
    b.fighter.stats.def=10**7; // prevent counterattacks from triggering a second heal
    const foe=G.foe(b);
    for(let turn=1;turn<=12;turn++){
      b.hp=Math.round(p.hp*(turn%2?.45:.85));b.enemy=Math.round(foe.hp*(turn%2?.9:.55));
      b.silenced=true; // isolate outgoing attacks from the boss's anti-heal
      const cast=G.raidCast(f,{...p,hp:b.hp,max:p.hp},b.enemy,foe.hp,false,
        {turn,boss:true,def:foe.def,move:!!G.special(b,turn),rage:b.rage});
      const e=G.beat(s);
      assert.deepEqual([e.damage,e.heal,b.cd,b.fighter.divinity],[cast.damage,cast.heal,f.cd,f.divinity],group.join(' · ')+' '+turn);
    }
  }
});
test('旧藏品兼容战斗快照，保留强化、宝石、灵纹、词条、原始标记与配装引用',()=>{
  const s=hero(...sets[1]);
  for(const [slot,g] of s.equip.entries())Object.assign(g,{forge:8+slot,mark:2,attune:slot%3,pins:[0]});
  G.Plans.save(s,0);
  assert.equal(G.start(s,9),'');
  oldRotation(s.run.fighter,sets[1]);
  const stored=structuredClone(s);
  for(const g of stored.equip){g.gem=g.attune;delete g.attune}
  const t=reload(stored);
  assert.deepEqual(t.equip,s.equip);assert.deepEqual(t.plans,s.plans);
  assert.deepEqual(t.run.fighter.divinity.types,[2,2,2,2]);
  assert.deepEqual(G.partyArts(t).divinity.types,[1,1,1,1]);
  assert.deepEqual(t.equip.map(G.itemName),G.relics.map(g=>g.name));
  G.finish(t,'leave');assert.equal(G.start(t,9),'');
  assert.deepEqual(t.run.fighter.divinity.types,[1,1,1,1]);
  assert.deepEqual(reload(t),t);
});
test('旧神装按原强化收益迁移一次，保留会心和保底，升至天纹后移除旧淬炼保留标记',()=>{
  const s=hero('南明'),ring=s.equip[3];
  s.forgeVersion=1;
  Object.assign(ring,{forge:8,mark:2,attune:2,forgeFails:2});
  s.stones=595000;s.paths.iron=10800;s.paths.runes=24;
  assert.equal(G.start(s,9),'');
  const t=reload(s),g=t.equip[3];
  assert.equal(t.forgeVersion,3);
  assert.deepEqual(g,{...ring,forge:10,legacyAttune:true,forgeFails:10});
  assert.deepEqual(t.run.fighter,s.run.fighter);assert.deepEqual(reload(t),t);
  const crit=G.bonuses(t).crit;
  assert.equal(crit-G.bonuses(t,[null,null,null,{...g,attune:undefined}]).crit,4);
  assert.equal(G.forgeItem(t,g.id,()=>assert.fail('旧保底应生效')),'');
  assert.deepEqual([g.forge,g.mark,g.legacyAttune],[11,2,true]);
  assert.equal(G.forgeItem(t,g.id,()=>0),'');
  assert.deepEqual([g.forge,g.mark,g.attune,g.legacyAttune],[12,3,2,undefined]);
  assert.deepEqual([t.stones,t.paths.iron,t.paths.runes],[0,0,0]);
  assert.equal(G.bonuses(t).crit,crit);assert.deepEqual(t.run.fighter,s.run.fighter);
  assert.deepEqual(reload(t),t);
});
test('V20.74 及以前的旧战斗保留原快照，新战斗使用基础神通',()=>{
  const s=hero(...sets[1]);assert.equal(G.start(s,9),'');
  delete s.run.fighter.divinity; // V20.74 had only the four boolean flags
  const t=reload(s);
  assert.equal(t.run.fighter.divinity,undefined);
  const legacy=t.run.fighter;legacy.cd=Array(25).fill(0);legacy.stats.crit=0;
  const strike=hit(legacy,{boss:true,enemy:9000});
  assert.deepEqual([strike.damage,strike.heal,strike.guard],[damage(35),300,.8]);
  const updated=G.partyArts(t);updated.stats.crit=0;
  const next=hit(updated,{boss:true,enemy:9000});
  assert.deepEqual([next.damage,next.heal,next.guard],[damage(43),200,.8]);
});

test('长生佩新战斗回复 2%，旧战斗继续回复 3%，战斗存档不能抬高回血比例',()=>{
  const s=hero('归元');assert.equal(G.start(s,9),'');
  assert.equal(s.run.fighter.divinity.jadeHeal,2);
  assert.match(G.relicInfo(s.equip[2]).effect,/2%/);
  const cast=state=>{
    const f=reload(state).run.fighter;
    f.cd=Array(25).fill(0);return hit(f).heal;
  };
  assert.equal(cast(s),200);
  delete s.run.fighter.divinity.jadeHeal;
  assert.equal(cast(s),300);
  assert.equal(hit(G.partyArts(s)).heal,200);
  s.run.fighter.divinity.jadeHeal=20;
  assert.throws(()=>reload(s),/战斗/);
});
