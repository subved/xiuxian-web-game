'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
function party(lv=22,gear=2,ids=[4,5,0,1]){
  const s=role(18);
  s.created=s.clock=1704067200000;
  s.clears.fill(1,0,3);
  G.join(s,0);s.known.fill(3);s.active=[0,1,2];
  for(const id of ids){
    B.meet(s,id);
    Object.assign(s.bonds.people[id],{lv,gear,chapter:3,points:500,skill:2});
    assert.ok(B.join(s,id));
  }
  for(const [k,[a,b]] of B.links.entries())if(ids.includes(a)&&ids.includes(b))s.bonds.joints|=1<<k;
  return s;
}
function equipSet(s,divine){
  s.lv=21;s.clears[3]=1;
  for(let slot=0;slot<4;slot++){
    const item=divine?G.makeRelic(s,3,slot,()=>.4):G.makeGear(s,3,slot,4,()=>.4);
    (divine?s.vault:s.bag).push(item);assert.equal(G.equip(s,item.id),'');
  }
}
function play(s,out=[0,1],aim=1,world=G,w=1){
  if(B.wallInfo(s).w!==w)s.clock+=7*B.day;
  assert.ok(B.wallStart(world,s,aim,out));
  return s.bonds.wall.report;
}
test('夺营先于当轮剑雨，分兵时只在各自战场合击，归队保留伤势与冷却',()=>{
  const r=play(party()),f=r.frames;
  assert.equal(r.capture,4);assert.ok(f[2].raidHP>0);
  assert.equal(f[3].raidHP,0);assert.equal(f[3].flag,'rain');assert.equal(f[3].take,0);
  assert.deepEqual(f[3].onDuty,[4,5]);assert.deepEqual(f[4].onDuty,[4,5,0,1]);
  assert.match(f[3].tactic.join(''),/敌后 · 双剑归宗发动/);
  assert.match(f[3].tactic.join(''),/城头 · 山河作盾发动/);
  assert.ok(f[3].life[3]<100);assert.deepEqual(f[4].life.slice(3),f[3].life.slice(3));
  assert.doesNotMatch(f[4].tactic.join(''),/敌后/);
  assert.match(f[5].tactic.join(''),/顾长歌 · 醉里挑灯/);
  const drum=play(party(23),[0,1],0);
  assert.equal(drum.capture,3);assert.equal(drum.frames[2].flag,'beast');
  assert.equal(drum.frames[2].take,0);assert.equal(drum.back,4);
  const guard=party();equipSet(guard,true);
  assert.ok(B.wallRoute(guard,0,1,-1,1));
  const split=play(guard,[4,1]);
  assert.doesNotMatch(split.frames[3].tactic.join(''),/双剑归宗|山河作盾/);
  assert.match(split.frames[6].tactic.join(''),/城头 · 双剑归宗发动/);
});
test('孤骑在敌后倒下不能隔空复活，撤回后由医修按原专属技能救起',()=>{
  const s=party(39,10,[4,5,0,2]);
  Object.assign(s.bonds.people[0],{lv:20,gear:2});
  assert.ok(B.wallRoute(s,0,1,-1,1));
  for(const id of s.bonds.party)assert.ok(B.wallStrategy(s,id,1));
  const r=play(s,[0],0,G,0),f=r.frames;
  assert.equal(r.capture,0);assert.equal(r.back,9);
  assert.deepEqual(f.slice(5,8).map(row=>row.life[3]),[0,0,0]);
  assert.ok(f[8].life[3]>0);assert.match(f[8].tactic.join(''),/苏晚棠起死回生/);
  assert.ok(f.every(row=>row.tactic.every(x=>!/^敌后 · .*合击发动/.test(x))));
});
test('首轮功法与组队原技能一致，主角专属效果不会转给敌后奇兵',()=>{
  const s=party(),kit=G.partyArts(s),calls=[];
  const r=play(s,[0,1],1,{...G,raidCast(book,u,hp,max,sealed,info){
    assert.equal(u.id,-1);
    assert.equal(info.boss,info.turn>=6);
    const before=structuredClone(u),actual=G.raidCast(book,u,hp,max,sealed,info);
    if(!calls.length){
      assert.deepEqual(actual,G.raidCast(kit,before,hp,max,sealed,info));
      assert.deepEqual(book.cd,kit.cd);assert.equal(book.seed,kit.seed);
    }
    calls.push(info.turn);
    return actual;
  }});
  assert.ok(calls.includes(1)&&calls.includes(6));assert.equal(new Set(calls).size,calls.length);
  assert.ok(r.frames.every(f=>f.tactic.every(x=>!x.startsWith('敌后 · 主角'))));
  const other=party();other.active=[4,12,7];other.paths.style=3;other.paths.mastery[3]=5;
  const changed=play(other);
  assert.deepEqual(changed.frames.slice(0,4).map(f=>f.raidHP),r.frames.slice(0,4).map(f=>f.raidHP));
  assert.notDeepEqual(changed.frames[0].tactic,r.frames[0].tactic);
});
test('先清小怪减少撞门，但消耗原本用于集火的伤害',()=>{
  const s=party(27),focus=play(party(27));
  for(const id of s.bonds.party)assert.ok(B.wallStrategy(s,id,1));
  const clear=play(s);
  assert.equal(clear.capture,focus.capture);
  assert.ok(clear.frames[5].wall>focus.frames[5].wall);
  assert.ok(clear.frames[5].hp>focus.frames[5].hp);
});
test('天明同轮斩帅破城按失守结算，不能领取斩帅奖励和刻字',()=>{
  const s=party(33),r=play(s,[4,5],0,G,0),end=r.frames.at(-1);
  assert.equal(end.t,12);assert.equal(end.wall,0);assert.equal(end.hp,0);
  assert.ok(r.frames.at(-2).wall>0&&r.frames.at(-2).hp>0);
  assert.equal(r.rank,1);assert.deepEqual(r.gain,B.wallLoot[1]);
  assert.equal(s.bonds.wall.wins,0);assert.deepEqual(r.earned,[]);
});
test('同一悬剑周主角由幽冥渊四件仙品换为同源四件神装，守军耐久、城甲、阵剑伤害和实际斩帅结果同时变化',()=>{
  function trial(divine){
    const s=party(28);
    s.created=s.clock=Date.UTC(2024,0,8);
    equipSet(s,divine);
    // Same hero level and unenhanced gear in both runs. At 元婴一重
    // the hero's own rank overtakes the raw attack of this local 仙品.
    s.lv=27;
    const out=[0,1],preview=B.siegeDefense(G,s,out);
    assert.ok(B.wallStart(G,s,1,out,true));
    const r=s.bonds.wall.report;
    assert.deepEqual(preview,{wallMax:r.wallMax,armor:r.armor});
    assert.equal(r.contributions.reduce((sum,u)=>sum+u.kills,r.support.kills),r.kills);
    assert.equal(r.kills,r.frames.reduce((sum,f)=>sum+f.stopped+f.cut,0));
    assert.equal(r.support.damage,r.frames.reduce((sum,f)=>sum+f.counter+f.swordDamage+f.aidDamage,0));
    assert.equal(r.frames[5].cast,0);
    return r;
  }
  const base=trial(false),armed=trial(true);
  assert.deepEqual([base.gate,armed.gate],[0,0]);
  assert.ok(armed.wallMax>base.wallMax&&armed.armor>base.armor);
  assert.ok(armed.contributions[0].damage>base.contributions[0].damage);
  assert.ok(armed.frames[5].swordDamage>base.frames[5].swordDamage);
  assert.ok(armed.frames.filter(f=>f.cast===0).length>=2);
  assert.deepEqual([base.rank,armed.rank],[2,3]);
});
