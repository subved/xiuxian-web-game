'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
function setup(id,arts){
  const s=role(80);
  s.known.fill(1);s.active=arts;
  for(const i of [0,1,14,16]){
    s.clears.fill(1);B.meet(s,i);Object.assign(s.bonds.people[i],{chapter:3,points:220});assert.ok(B.join(s,i));
  }
  assert.ok(B.begin(G,s,0,id,0,true));
  // Limit outgoing damage so this fixture can reach the round 18 lock.
  for(const u of s.bonds.raid.team){u.atk=1;u.hp=u.max=100000;u.def=0}
  return s;
}
function tick(s){
  let e;assert.ok(B.turn(G,s,false,ev=>e=ev));return e;
}
const reload=s=>G.restore(JSON.stringify(s));
test('狼啸被封不会加攻，已成功的狼啸仅强化之后两次出手，续战保留次数',()=>{
  const a=setup(8,[4]),b=setup(8,[]);
  assert.ok(tick(a).stopped);assert.equal(tick(b).stopped,false);
  assert.equal(a.bonds.raid.bossState.howl,undefined);assert.equal(b.bonds.raid.bossState.howl,2);
  const p=b.bonds.raid.power;
  assert.match(B.bossGuide(0,8),/狼啸.*20%/);
  assert.ok(b.bonds.raid.logs.some(log=>log.includes('攻击威力 +20%')));
  const old=structuredClone(b),book=old.bonds.raid.magic;
  book.balance=book.kit.balance=121;
  assert.match(B.bossGuide(0,8,old.bonds.raid),/狼啸.*18%/);
  const plain=tick(a),buff=tick(b);
  assert.equal(plain.actors[2].taken,Math.round(1.22*1.1*p+3500));
  assert.equal(buff.actors[2].taken,Math.round(1.22*1.1*p*1.20+3500));
  assert.equal(tick(reload(old)).actors[2].taken,Math.round(1.22*1.1*p*1.18+3500));
  assert.equal(b.bonds.raid.bossState.howl,1);
  const c=reload(b);
  const last=tick(c);assert.deepEqual(last,tick(b));
  assert.equal(c.bonds.raid.bossState.howl,undefined);
  assert.equal(last.actors[0].taken,Math.round(.84*1.05*p*1.20));
  assert.equal(tick(a).actors[0].taken,Math.round(.84*1.05*p));
  assert.equal(tick(c).actors[4].taken,Math.round(1.22*1.1*p));
  assert.equal(c.bonds.raid.bossState.howl,2);
});
test('噬灵夺魄成功后只封一轮，封招成功后主角和道友下一轮可照常施法',()=>{
  for(const interrupt of [true,false]){
    const s=setup(3,[12,6,interrupt?4:13]);
    tick(s);tick(s);
    assert.equal(tick(s).stopped,interrupt);
    assert.equal(!!s.bonds.raid.bossState.silence,!interrupt);
    const resumed=reload(s);
    const fourth=tick(resumed);assert.deepEqual(fourth,tick(s));
    assert.equal(fourth.art,interrupt?12:-1);
    assert.equal(fourth.actors[3].cast,interrupt);
    assert.equal(resumed.bonds.raid.bossState.silence,undefined);
    const fifth=tick(resumed);
    if(!interrupt){assert.equal(fifth.art,12);assert.equal(fifth.actors[3].skill,1)}
  }
});
test('八位首领的血线绝招占用第 8 或 18 轮时跳过固定杀招，不顺延也不计被打断',()=>{
  for(const id of B.worldIds)for(const t of [8,18]){
    const s=setup(id,[]),m=s.bonds.raid;
    for(const u of m.team)u.hp=u.max=1e8;
    delete m.legend.omens; // Stage only the original threshold and strike.
    m.turn=t-2;
    const hp=Math.floor(m.max*.64);
    m.team[0].dealt=m.teamDamage=m.hp-hp;m.hp=hp;
    tick(s);
    assert.equal(m.moves.lock,undefined);assert.equal(B.preview(m).kind,'health');
    const resumed=reload(s);
    assert.equal(tick(resumed).chargeMove.kind,'health');
    for(let i=0;i<3;i++)assert.notEqual(tick(resumed).chargeMove?.kind,'strike');
    const progress=resumed.bonds.raid.moves;
    assert.equal(progress.strikeCast,undefined);assert.equal(progress.strikeBroken,undefined);
  }
});
