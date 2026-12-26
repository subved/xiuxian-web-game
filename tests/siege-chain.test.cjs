'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
function party(lv,clear=false,gear=2){
  const s=role(18);s.created=s.clock=Date.UTC(2024,0,8);
  G.join(s,0);s.clears.fill(1,0,3);s.known.fill(3);s.active=[0,1,2];
  for(const id of [4,5,0,1]){
    B.meet(s,id);
    Object.assign(s.bonds.people[id],{lv,gear,chapter:3,points:500,skill:2});
    assert.ok(B.join(s,id));
    if(clear)s.bonds.strategy[id]=1;
  }
  for(const [k,[a,b]] of B.links.entries()){
    if(s.bonds.party.includes(a)&&s.bonds.party.includes(b))s.bonds.joints|=1<<k;
  }
  return s;
}
function play(s,out=[0,1],aim=1,chain=true){
  assert.ok(B.wallStart(G,s,aim,out,chain));
  return s.bonds.wall.report;
}
test('连破两营先夺台再夺鼓，气势、伤势与冷却延续，奇兵不能重复出手',()=>{
  const s=party(30,true),r=play(s),f=r.frames;
  assert.equal(r.capture,1);assert.equal(r.second,6);assert.equal(r.back,7);
  assert.deepEqual(f.filter(x=>x.next).map(x=>x.t),[2,3,4,5,6]);
  assert.equal(f[0].raidHP,0);assert.ok(f[1].raidHP>0);assert.equal(f[5].raidHP,0);
  assert.match(f[3].tactic.join(''),/敌后 · 双剑归宗发动/);
  assert.doesNotMatch(f[3].tactic.join(''),/追风剑式/);
  assert.match(f[4].tactic.join(''),/敌后 · 沈清霜 · 追风剑式/);
  assert.equal(f[2].life[4],f[3].life[4]);assert.ok(f[3].life[4]<100);
  assert.equal(f[5].life[4],f[6].life[4]);assert.ok(f[6].life[4]<100);
  assert.deepEqual(f[5].onDuty,[4,5]);assert.deepEqual(f[6].onDuty,[4,5,0,1]);
  assert.deepEqual([4,6,8,9].map(t=>f[t-1].flag),['rain','beast','rain','beast']);
  assert.equal(f[5].take,0);
  for(const frame of f)for(const who of ['沈清霜','顾长歌']){
    assert.ok(frame.tactic.filter(line=>line.includes(who+' · ')).length<=1);
  }
  const single=play(party(30,true),[0,1],1,false);
  assert.equal(single.capture,1);assert.equal(single.second,0);assert.equal(single.back,2);
  assert.equal(single.frames[3].flag,'rain');assert.notEqual(single.frames[5].flag,'beast');
});
test('第八轮夺台立即调转剑雨，若未攻克则撤回并保留首营',()=>{
  const won=play(party(27,true,3),[0,1],0);
  assert.equal(won.capture,2);assert.equal(won.second,8);assert.equal(won.back,9);
  assert.equal(won.frames[7].flag,'rain');assert.equal(won.frames[7].take,0);
  assert.equal(won.frames[8].flag,'beast');
  const squad=party(30,true);squad.bonds.people[0].lv=24;
  const missed=play(squad,[0],0),f=missed.frames;
  assert.equal(missed.capture,6);assert.equal(missed.second,0);assert.equal(missed.back,9);
  assert.equal(f[7].next,true);assert.ok(f[7].raidHP>0);
  assert.equal(f[6].wallHP-f[7].wallHP,B.siegeStats(G,missed.realm).rain[missed.w]-missed.armor);
  assert.match(f[7].events.join(''),/悬剑台未破/);
  assert.equal(f[8].next,false);assert.equal(f[8].flag,'beast');
});
test('第八轮才夺首营，无额外出手机会，下一轮直接归队',()=>{
  const s=party(31,true);s.bonds.people[4].lv=23;
  const r=play(s,[4]);
  assert.equal(r.capture,8);assert.equal(r.second,0);assert.equal(r.back,9);
  assert.ok(!r.frames.some(f=>f.next));assert.equal(r.frames[7].flag,'rain');
  assert.doesNotMatch(r.frames[7].events.join(''),/转攻/);
});
test('血月额外轰击按当轮夺营后计算，妖帅当轮伏诛免去轰击',()=>{
  const {bonus,second,turns}=B.siegeMoon;
  assert.deepEqual([bonus,second,turns],[200,4,[6,9]]);
  const hp=[245,255,295,310,315,325,275],moonPower=[825,905,1020,1210,1225,1270,1215];
  for(let realm=2;realm<=8;realm++){
    const stats=B.siegeStats(G,realm),lv=realm*9,force=(26+2.5*lv)*G.Road.rankPower(lv);
    assert.equal(stats.hp,Math.round(force*hp[realm-2]/100)*100*3);
    assert.equal(stats.camp,Math.round(force*30/50)*50);
    assert.equal(stats.moon,Math.round(G.Road.rankPower(lv)*moonPower[realm-2]/5)*5);
    assert.equal(stats.secondCamp,stats.camp*4);
    assert.deepEqual(B.siegeStats(G,realm,false),stats);
  }
  const both=play(party(30,true),[0,1],1,true);
  assert.equal(both.second,6);assert.equal(both.frames[5].take,0);
  assert.match(both.frames[5].events.join(''),/血月围城 · 两营已破/);
  assert.equal(both.frames[5].volley,0);
  assert.equal(both.frames[8].volley,0);
  const one=play(party(27,true,3),[0,1],0,true);
  assert.equal(one.second,8);
  const {moon}=B.siegeStats(G,one.realm);
  assert.equal(one.frames[5].volley,1);assert.equal(one.frames[8].take,0);
  assert.equal(one.frames[4].wallHP-one.frames[5].wallHP,moon-one.armor);
  assert.match(one.frames[5].events.join(''),/血月围城 · 1 座敌营轰城/);
  assert.match(one.frames[8].events.join(''),/血月围城 · 两营已破/);
  const none=play(party(35,true),[],1,false);
  for(const i of [5,8]){
    assert.ok(none.frames[i].hp>0);assert.equal(none.frames[i].volley,2);
    assert.equal(none.frames[i-1].wallHP-none.frames[i].wallHP,2*(moon-none.armor));
  }
  const dead=play(party(80,true),[],1,false);
  assert.equal(dead.frames.at(-1).t,6);assert.equal(dead.rank,3);
  assert.equal(dead.frames[5].take,0);assert.doesNotMatch(dead.frames[5].events.join(''),/轰城/);
  assert.equal(none.hard,true);assert.equal(none.prior,0);assert.equal(none.rules,130);
});
