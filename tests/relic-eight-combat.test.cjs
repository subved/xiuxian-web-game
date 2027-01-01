'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs');
const half=()=>.5,reload=s=>G.restore(JSON.stringify(s));
function hero(){
  const s=role(80);
  s.clears.fill(1);s.paths.depths.fill(3);s.known.fill(1);s.active=[1];
  s.equip=s.equip.map((_,slot)=>G.makeRelic(s,9,slot,half,false,1));
  return s;
}
function book(crit=0){
  const f=G.partyArts(hero());
  f.seed=1;f.factors.fill(1000);
  Object.assign(f.stats,{crit,critDmg:150});
  return f;
}
function act(f,{hp=8000,cast=true,...info}={}){
  return G.raidCast(f,{atk:1000,hp,max:10000},10000,10000,!cast,{turn:1,...info});
}
test('长驱和照隙仅对本次普攻或法术直伤加算，暴击不额外抽签，宠物和灼烧不放大',()=>{
  const step=n=>(Math.imul(n,1664525)+1013904223)>>>0;
  const roll=.94+.12*step(step(1))/4294967296;
  for(const boss of [false,true])for(const cast of [false,true])for(const crit of [0,100]){
    const f=book(crit);
    f.ember={damage:123,turns:1};
    Object.assign(f.kit,{companion:0,pet:.1});
    const r=act(f,{cast,boss,turn:2,def:100});
    assert.equal(f.seed,step(step(1)));
    assert.equal(r.critical,!!crit);
    assert.equal(r.directRaw,Math.round((1000*(cast?4.4:1)*(crit?1.5:1)*roll-100)*(crit?1.37:1.25)));
    assert.equal(r.damage,r.directRaw+123+145);
    assert.equal(r.heal,cast?300:0);
  }
});
test('灵涌只随主角成功施法触发一次，遵守禁疗、减疗和血量上限',()=>{
  for(const [info,expected] of [[{},300],[{reduced:true},150],[{ban:true},0],[{hp:9900},100],
    [{frozen:true},0],[{cast:false},0]]){
    const f=book();
    assert.equal(act(f,info).heal,expected);
    assert.equal(act(f,{turn:2}).heal,info.frozen||info.cast===false?300:0);
  }
  const f=book();
  f.kit.wild={spell:1,cd:0};f.kit.pet=.1;
  assert.equal(act(f,{turn:2}).heal,300);
  assert.equal(act(f,{turn:8,cast:false}).heal,0);
});
test('霜铠以本回合初始气血为准，四成边界生效，自损、治疗和冻结都不改变档位',()=>{
  for(const [hp,hit] of [[4000,700],[4001,850]]){
    const s=hero();assert.equal(G.start(s,9),'');
    const b=s.run;
    b.hp=hp;b.turn=b.round=1;b.fighter.active=[];
    Object.assign(b.fighter.stats,{atk:100,def:G.foe(b).atk-1000,hp:10000});
    assert.equal(G.beat(s,half).incoming,hit);
    assert.equal(act(book(),{hp,frozen:true}).guard,hit/1000);
    assert.equal(act(book(),{hp,openingHp:hp===4000?4001:4000,cast:false}).guard,hp===4000?.85:.7);
  }
  const f=book();
  Object.assign(f.kit,{artifact:6,art:{cost:.1,fire:.3,form:0}});
  const strike=act(f,{hp:4001});
  assert.equal(strike.cost,1000);
  assert.equal(strike.guard,.85*.86); // 万剑归宗另有 14% 减伤
  assert.equal(act(book(),{hp:4000}).guard,.7*.86);
});
test('多人合击先治疗再行动，霜铠仍用开场血量，首领先手时不重复计入后手防御',()=>{
  const B=G.Bonds;
  for(const target of [5,6]){
    const s=hero();
    for(const id of [0,2,5,7]){
      B.meet(s,id);Object.assign(s.bonds.people[id],{chapter:3,points:300});assert.ok(B.join(s,id));
    }
    assert.ok(B.begin(G,s,0,target,0,true));
    const m=s.bonds.raid,h=m.team[0],opening=h.hp=Math.floor(h.max*.4);
    m.charge=3;m.pair=-2;
    let guarded=false,acted=false;
    const probe={...G,raidGuard(...args){
      guarded=true;
      const r=G.raidGuard(...args);
      assert.equal(args[5],opening);assert.equal(r.guard,.7);return r;
    },raidCast(...args){
      acted=true;
      assert.equal(args[5].openingHp,opening);assert.ok(h.hp>h.max*.4);
      const r=G.raidCast(...args);
      assert.equal(r.guard,target===5?.86:.86*.7);return r;
    }};
    assert.ok(B.turn(probe,s));assert.ok(acted);assert.equal(guarded,target===5);
    // Reopening with empty slots must preserve the saved rotation and defense.
    const copy=reload(s);
    for(const slot of [0,1,2,3])assert.equal(G.unequip(copy,slot),'');
    const t=reload(copy);
    assert.ok(B.turn(G,t));assert.ok(B.turn(G,s));
    assert.deepEqual(t.bonds.raid,s.bonds.raid);
  }
});
test('新神装在秘境和组队共用战斗结果，读档和卸下不重算本场神通',()=>{
  const s=hero(),f=G.partyArts(s),p=f.stats;
  assert.deepEqual(f.divinity,{types:[6,6,6,6],actions:0,casts:0,rescued:false});
  assert.equal(G.start(s,9),'');
  for(const slot of [0,1,2,3])assert.equal(G.unequip(s,slot),'');
  const t=reload(s),b=t.run,enemy=G.foe(b);
  assert.equal(G.partyArts(t).divinity,undefined);
  for(const invalid of [{types:[6,6,6,7]},{jadeHeal:2},{rescued:true}]){
    const copy=structuredClone(t);Object.assign(copy.run.fighter.divinity,invalid);
    assert.throws(()=>reload(copy));
  }
  // Keep the same target alive for a full spell cooldown.
  p.atk=b.fighter.stats.atk=8000;
  for(let turn=1;turn<=6;turn++){
    b.enemy=enemy.hp;b.hp=Math.round(p.hp*.3);
    const r=G.raidCast(f,{...p,hp:b.hp,max:p.hp},b.enemy,enemy.hp,false,{turn,boss:false,def:enemy.def});
    const e=G.beat(t);
    assert.deepEqual([e.damage,e.heal,e.critical,b.fighter.divinity],[r.damage,r.heal,r.critical,f.divinity]);
  }
});
test('面板估分按实际暴击率区分照隙、两仪，试算不会改变存档',()=>{
  const s=hero(),prev=JSON.stringify(s),old=structuredClone(s.equip);
  delete old[3].variant;
  for(const crit of [0,100]){
    const stats={...G.stats(s),crit};
    const current=G.displayRating(s,s.equip,stats),other=G.displayRating(s,old,stats);
    assert.equal(current.survival,other.survival);
    assert.equal(Math.sign(current.output-other.output),crit?1:-1);
  }
  assert.equal(JSON.stringify(s),prev);
});
