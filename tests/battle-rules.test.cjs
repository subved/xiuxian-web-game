'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,role,completeRaid}=require('./game-ui.cjs');
const {X,Bonds:B}=G;
const reload=s=>G.restore(JSON.stringify(s));
function hero(active=[4,12,7]){
  const s=role(63);
  s.created-=3600000;s.clock=s.created;
  s.clears.fill(1);s.paths.depths.fill(3);s.known.fill(4);s.active=active.slice();
  s.paths.eggs[1]=1;X.act(s,'hatch',1,()=>.5);
  assert.equal(s.paths.companion,1);
  s.equip[2]=G.makeGear(s,7,2,3,()=>.5);
  G.join(s,2);
  return s;
}
function ally(s){
  B.meet(s,0);Object.assign(s.bonds.people[0],{chapter:3,points:240});assert.ok(B.join(s,0));
}
function change(s){
  s.active=[21,0,3];G.join(s,1);
  s.paths.style=3;s.paths.mastery[3]=5;
  s.bag.push(s.equip[2]);s.equip[2]=null;
  X.act(s,'deploy',1);assert.equal(s.paths.companion,-1);
  assert.equal(G.consume(s,1),'');
  s.paths.medicine[3]=1;assert.equal(X.drink(s,3),'');
}
test('25 门功法、10 种跨宗连招双向，面对同一目标时单人与组队逐招一致',()=>{
  const patterns=G.spells.map(sp=>[sp.id]);
  for(const key of Object.keys(G.duos)){
    const pair=[...key].map(id=>G.schoolArts[id][0].id);
    patterns.push(pair,pair.slice().reverse());
  }
  for(const family of G.schoolArts)patterns.push(family.slice(0,3).map(a=>a.id));
  assert.equal(patterns.length,50);
  const chains=new Set();
  for(const [i,arts] of patterns.entries()){
    const s=hero(arts);s.equip[1]=G.makeGear(s,9,1,4,()=>.5);s.equip[1].forge=12;s.paths.style=i%5;s.paths.mastery[i%5]=8;
    s.paths.artOwned.fill(true);s.paths.artifact=i%5;s.paths.artLv=5;
    assert.equal(G.start(s,7,3),'');
    const b=s.run,book=G.partyArts(s),p=book.stats;
    b.w=G.zones[7].mobs.length-1;
    const m=G.foe(b);
    for(let t=1;t<=3;t++){
      // Reset the target and the actor's HP but keep actual burns, cooldowns
      // and links. This isolates a cast from the two enemies' counterattacks.
      b.hp=Math.round(p.hp*(t===2?1:.3));b.enemy=Math.round(m.hp*(t===2?.44:.9));
      const cast=G.raidCast(book,{...p,max:p.hp,hp:b.hp},b.enemy,m.hp,false,
        {boss:true,def:m.def,turn:t,move:!!G.special(b,t),rage:b.rage});
      const ev=G.beat(s);
      if(cast.arts?.chain)chains.add(cast.arts.chain);
      assert.deepEqual([ev.skill,ev.critical,ev.damage,ev.heal,ev.stun,ev.arts,ev.combo],
        [G.spells[cast.id]?.name||'普攻',cast.critical,cast.damage,cast.heal,cast.stun,cast.arts,cast.notes.join('·')],arts+' 第 '+t+' 回合');
      assert.deepEqual([b.fighter.seed,b.cd,b.ember],[book.seed,book.cd,book.ember]);
      // The solo enemy has already struck any new shield by now.
      if(book.weave?.shell)book.weave.shell=b.weave.shell;
    }
  }
  for(const key of Object.keys(G.duos))assert.ok(chains.has(key),key);
});
test('开战后换装、换功法、换宠、吃丹和刷新都不改变秘境本轮，下一轮才更新',()=>{
  const s=hero();assert.equal(G.start(s,0),'');
  G.beat(s);const expected=structuredClone(s);change(s);
  const t=reload(s);
  assert.ok(G.stats(t).hp<t.run.hp);
  assert.deepEqual(t.run,expected.run);
  const random=()=>.45;
  for(let i=0;i<140&&t.run.wins===0;i++){
    G.advance(t,t.clock+350,random);G.advance(expected,expected.clock+350,random);
    assert.deepEqual(t.run,expected.run);
  }
  assert.equal(t.run.wins,1);
  G.advance(t,t.clock+t.run.between*350,random);
  const f=t.run.fighter;
  assert.equal(t.run.w,0);assert.equal(f.stats.hp,G.stats(t).hp);assert.equal(f.stats.atk,G.stats(t).atk);
  assert.ok(f.kit.gold);assert.equal(f.kit.companion,-1);assert.deepEqual(f.active,t.active);
});
test('倍速、其他随机事件和读档不会改写战斗判定，战丹到期不会在本轮中途失效',()=>{
  const s=hero();s.paths.medicine[3]=1;assert.equal(X.drink(s,3),'');s.paths.effects[1]=s.clock+800;
  assert.equal(G.start(s,7,3),'');s.repeat=false;const t=reload(s);G.setSpeed(t,1);
  for(let i=0;i<60&&s.run;i++){
    G.advance(t,t.clock+1050,()=>.95);G.advance(s,s.clock+350,()=>.05);
    const state=b=>b&&[b.w,b.turn,b.hp,b.enemy,b.fighter,b.cd,b.mutation,b.weave];
    assert.deepEqual(state(t.run),state(s.run));
    if(s.run)assert.ok(s.run.fighter.kit.gold);
  }
  assert.equal(X.goldPill(s),false);assert.equal(t.result.status,s.result.status);
});
test('所有组队玩法及切磋都只用战前配置。旧操作不能影响回合、气势、目标和胜负',()=>{
  for(const [kind,id] of [[0,5],[1,7],[2,7],[3,0]]){
    const s=hero();ally(s);assert.ok(B.begin(G,s,kind,id));
    const initial=structuredClone(s.bonds.raid);assert.equal(B.turn(G,s,true),false);
    assert.deepEqual(s.bonds.raid,initial);assert.equal(B.surrender,undefined);
    const other=structuredClone(s);change(other);B.plan(other,0,1);
    const t=reload(other),m=t.bonds.raid;
    m.auto=false;m.tactic=1;
    while(B.turn(G,s)){
      assert.ok(B.turn(G,t));assert.deepEqual({...m,auto:true,tactic:0},s.bonds.raid);
    }
    assert.equal(B.turn(G,t),false);assert.equal(s.bonds.medals,t.bonds.medals);
  }
});
test('旧版进行中的战斗只补一次配置。保留出战顺序、冷却、血线、已扣次数与累计伤害',()=>{
  const s=hero();ally(s);G.start(s,0);s.run.rules=57;delete s.run.fighter;
  B.begin(G,s,0,5);const m=s.bonds.raid;
  m.rules=64;m.max=B.previousWorldHP(5);m.hp=Math.floor(m.max*.63);
  m.team[0].dealt=m.teamDamage=m.max-m.hp;m.turn=3;
  Object.assign(m.moves,{style:-1,potency:0,reached:1});
  const {active,sect,factors,cd}=m.magic;cd[4]=2;m.magic={active,sect,factors,cd};m.auto=false;
  s.active=[];const t=reload(s),r=t.bonds.raid;
  assert.deepEqual(r.magic.active,active);assert.equal(r.magic.cd[4],2);assert.equal(r.hp,m.hp);
  assert.equal(r.teamDamage,m.teamDamage);assert.deepEqual(r.moves,m.moves);assert.deepEqual(reload(t),t);
  assert.ok(t.run.fighter);assert.ok(completeRaid(t));assert.equal(t.bonds.worldDay,s.bonds.worldDay);
  assert.equal(completeRaid(t),false);assert.deepEqual(reload(t),t);
});
test('定身能阻止首领在本回合上盾、禁疗和召唤，读档后不补发',()=>{
  for(const z of [0,1,2]){
    const s=hero([4]);s.lv=G.zones[z].lv;assert.equal(G.start(s,z,3),'');
    const b=s.run;b.w=G.zones[z].mobs.length-1;b.enemy=G.foe(b).hp;b.turn=3;
    assert.equal(G.beat(s,()=>.5).stun,true);
    assert.equal(G.aura(b),'');assert.equal(b.ward,undefined);
    assert.equal(G.aura(reload(s).run),'');
  }
});
