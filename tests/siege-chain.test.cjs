'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
function party(lv,clear=false){
  const s=role(18);s.created=s.clock=Date.UTC(2024,0,8);
  G.join(s,0);s.clears.fill(1,0,3);s.known.fill(3);s.active=[0,1,2];
  for(const id of [4,5,0,1]){
    B.meet(s,id);
    Object.assign(s.bonds.people[id],{lv,gear:2,chapter:3,points:500,skill:2});
    assert.ok(B.join(s,id));
    if(clear)s.bonds.strategy[id]=1;
  }
  for(const [k,[a,b]] of B.links.entries()){
    if(s.bonds.party.includes(a)&&s.bonds.party.includes(b))s.bonds.joints|=1<<k;
  }
  return s;
}
function play(s,out=[0,1],aim=1,chain=true,hard=false){
  if(hard){
    // Unlock the trial using a prior victory before testing each formation.
    const allies=s.bonds.party.map(id=>s.bonds.people[id]),levels=allies.map(p=>p.lv);
    for(const ally of allies)ally.lv=80;
    assert.ok(B.wallStart(G,s,1,[0,1]));assert.equal(s.bonds.wall.report.rank,3);
    assert.ok(B.wallFinish(s));
    allies.forEach((ally,i)=>ally.lv=levels[i]);
  }
  assert.ok(B.wallStart(G,s,aim,out,chain,hard));
  return s.bonds.wall.report;
}
test('连破两营先夺台再夺鼓，气势、伤势与冷却延续，奇兵不能重复出手',()=>{
  const s=party(21),r=play(s),f=r.frames;
  assert.equal(r.capture,3);assert.equal(r.second,6);assert.equal(r.back,7);
  assert.deepEqual(f.filter(x=>x.next).map(x=>x.t),[4,5,6]);
  assert.equal(f[2].raidHP,0);assert.ok(f[3].raidHP>0);assert.equal(f[5].raidHP,0);
  assert.match(f[3].tactic.join(''),/敌后 · 双剑归宗发动/);
  assert.doesNotMatch(f[3].tactic.join(''),/追风剑式/);
  assert.match(f[4].tactic.join(''),/敌后 · 沈清霜 · 追风剑式/);
  assert.equal(f[2].life[4],f[3].life[4]);assert.ok(f[3].life[4]<100);
  assert.deepEqual(f[5].life.slice(3),f[6].life.slice(3));
  assert.deepEqual(f[5].onDuty,[4,5]);assert.deepEqual(f[6].onDuty,[4,5,0,1]);
  assert.deepEqual([4,6,8,9].map(t=>f[t-1].flag),['rain','beast','rain','beast']);
  assert.equal(f[5].take,0);
  for(const frame of f)for(const who of ['沈清霜','顾长歌']){
    assert.ok(frame.tactic.filter(line=>line.includes(who+' · ')).length<=1);
  }
  const single=play(party(21),[0,1],1,false);
  assert.equal(single.capture,3);assert.equal(single.second,0);assert.equal(single.back,4);
  assert.equal(single.frames[3].flag,'rain');assert.notEqual(single.frames[5].flag,'beast');
});
test('第八轮夺台立即调转剑雨，若未攻克则撤回并保留首营',()=>{
  const won=play(party(25,true),[0],0);
  assert.equal(won.capture,4);assert.equal(won.second,8);assert.equal(won.back,9);
  assert.equal(won.frames[7].flag,'rain');assert.equal(won.frames[7].take,0);
  assert.equal(won.frames[8].flag,'beast');
  const missed=play(party(21,true),[0],0),f=missed.frames;
  assert.equal(missed.capture,6);assert.equal(missed.second,0);assert.equal(missed.back,9);
  assert.equal(f[7].next,true);assert.ok(f[7].raidHP>0);assert.equal(f[7].take,25);
  assert.match(f[7].events.join(''),/悬剑台未破/);
  assert.equal(f[8].next,false);assert.equal(f[8].flag,'beast');
});
test('第八轮才夺首营，无额外出手机会，下一轮直接归队',()=>{
  const s=party(31,true);Object.assign(s.bonds.people[0],{lv:19,gear:3});
  const r=play(s,[0]);
  assert.equal(r.capture,8);assert.equal(r.second,0);assert.equal(r.back,9);
  assert.ok(!r.frames.some(f=>f.next));assert.equal(r.frames[7].flag,'rain');
  assert.doesNotMatch(r.frames[7].events.join(''),/转攻/);
});
test('血月额外轰击按当轮夺营后计算，妖帅当轮伏诛免去轰击',()=>{
  const {bonus,second,loss}=B.siegeMoon;
  assert.deepEqual([bonus,second,loss],[200,4,25]);
  for(let realm=2;realm<=8;realm++){
    const base=B.siegeStats(G,realm);
    assert.equal(base.secondCamp,base.camp);
    assert.deepEqual(B.siegeStats(G,realm,true),{...base,hp:base.hp*3,secondCamp:base.camp*4});
  }
  const both=play(party(27,true),[0,1],1,true,true);
  assert.equal(both.second,6);assert.equal(both.frames[5].take,0);
  for(const i of [5,8])assert.match(both.frames[i].events.join(''),/血月围城 · 两营已破/);
  const one=play(party(25,true),[0,1],0,true,true);
  assert.equal(one.second,8);
  assert.equal(one.frames[5].take,loss);assert.equal(one.frames[8].take,0);
  assert.ok(one.frames[5].events.includes('血月围城 · 1 座敌营轰城，城防 −'+loss+'。'));
  const none=play(party(27,true),[],1,false,true);
  assert.equal(none.frames[5].take,2*loss);assert.ok(none.frames[5].hp>0);
  const dead=play(party(80,true),[],1,false,true);
  assert.equal(dead.frames.at(-1).t,6);assert.equal(dead.rank,3);
  assert.equal(dead.frames[5].take,0);assert.doesNotMatch(dead.frames[5].events.join(''),/轰城/);
  assert.ok(play(party(21)).frames.every(f=>!f.events.join('').includes('血月围城')));
});
