'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs'),B=G.Bonds;
const reload=s=>G.restore(JSON.stringify(s));
const monday=20003;
const date=(s,d)=>{s.clock=d*B.day;B.tick(s,0)};
function team(lv=18){
  const s=role(lv);
  B.meet(s,0);Object.assign(s.bonds.people[0],{points:400,chapter:3});
  B.join(s,0);date(s,monday);
  return s;
}
// Stage a last round with a known amount of credit. Freeze the party for
// exact partial results; at 100% leave one point and let it land a real hit.
function stage(s,fraction){
  const h=B.huntInfo(s);
  assert.ok(B.begin(G,s,4,h.id));
  const m=s.bonds.raid;
  m.turn=m.cap-1;
  m.hp=fraction===1?1:m.max-Math.ceil(m.max*fraction);
  m.teamDamage=m.team[0].dealt=m.max-m.hp;
  for(const u of m.team){
    u.hp=u.max=100000000;
    if(fraction<1)u.frozen=1;
  }
}
function finish(s){
  const m=s.bonds.raid;
  assert.ok(B.turn(G,s));assert.ok(m.status);assert.equal(B.turn(G,s),false);
  assert.deepEqual(reload(s).bonds.raid,m);
  s.bonds.raid=null;
  return m.huntPrize;
}
const play=(s,p)=>{stage(s,p);return finish(s)};
test('每周七宿各出场一次，跨周不连排。旧入口拒绝开战，演武与其他首领不能套用悬赏',()=>{
  for(let d=monday;d<monday+700;d+=7){
    const ids=Array.from({length:7},(_,i)=>B.huntId(d+i));
    assert.deepEqual(ids.slice().sort(),[0,1,2,3,4,5,6]);
    assert.notEqual(ids[6],B.huntId(d+7));assert.notEqual(ids[0],B.huntId(d+7));
  }
  const s=team(),id=B.huntInfo(s).id;
  for(const k of [1,2])assert.equal(B.begin(G,s,k,7),false);
  assert.equal(B.begin(G,s,4,(id+1)%7),false);assert.equal(B.begin(G,s,4,id,0,true),false);
  s.lv=8;assert.equal(B.begin(G,s,4,id),false);assert.equal(B.pickHunt(s,0),false);
  s.lv=9;assert.ok(B.begin(G,s,4,id));assert.equal(B.worldRemaining(s),3);
  assert.equal(B.pickHunt(s,1),false);
  assert.equal(B.huntInfo(s).realm,1);
  s.lv=18;assert.equal(B.huntInfo(s).realm,1);
  date(s,monday+1);assert.equal(B.huntInfo(s).realm,2);
});
test('八境奖励边界、半血匣锁定、跨档补差与反复挑战。全取灵石至多等于同境一次世界首领常规全胜',()=>{
  for(let realm=1;realm<=8;realm++){
    const s=team(realm*9),b=s.bonds,start=s.stones,iron=s.paths.iron;
    for(const [p,units,medals,shards] of [[0,0,0,0],[.01,1,1,0],[.2499,1,1,0],[.25,2,2,1],[.4999,2,2,1],
      [.5,6,4,2],[.7499,6,4,2],[.75,7,5,3],[.9999,7,5,3],[1,8,6,4],[.25,8,6,4],[1,8,6,4]]){
      const r=play(s,p);
      assert.equal(r.box,p===.5);assert.equal(s.stones-start,units*B.stoneRates[realm-1]);
      assert.equal(b.medals,medals);assert.equal(b.shards,shards);
      if(p>=.5)assert.equal(B.pickHunt(s,1),false);
    }
    assert.equal(B.huntInfo(s).days,1);assert.equal(b.worldWins,0);assert.equal(b.victories,0);
    assert.equal(s.stones-start,B.worldLoot(B.worldIds[realm-1],100,100,true,false).stones);
    assert.equal(s.paths.iron,iron);assert.equal(b.worldLesson,undefined);
    date(s,monday+1);assert.ok(B.pickHunt(s,1));
    assert.equal(play(s,1).iron,8*realm);assert.equal(play(s,1).iron,0);
    assert.equal(s.paths.iron-iron,8*realm);
  }
});
test('锻材选项按首胜校验，跨日结算保留开战日选择，本周第五天达标后周一可重计',()=>{
  for(const [index,id] of B.worldIds.entries()){
    const s=team(80),b=s.bonds;
    assert.equal(B.pickHunt(s,index+2),false);
    b.victories=1<<B.victoryId(id);assert.ok(B.pickHunt(s,index+2));
    for(const d of [0,1,3,4]){date(s,monday+d);play(s,.51);play(s,.5)}
    date(s,monday+6);stage(s,.6);date(s,monday+7);
    assert.equal(B.huntInfo(s).weekDays,0);assert.equal(B.pickHunt(s,0),false);
    const t=reload(s),reward=finish(t);
    assert.ok(reward.weekly&&reward.box&&reward.ore===1&&reward.index===index);
    assert.equal(t.bonds.ores[index],5);
    assert.equal(B.huntInfo(t).weekDays,0);assert.equal(B.huntInfo(t).best,0);
    assert.ok(B.pickHunt(t,0));assert.equal(play(t,1).weekly,false);
    assert.equal(B.huntInfo(t).weekDays,1);assert.equal(B.huntInfo(t).days,6);
  }
});
test('两周全胜恰好承接旧周产出，七宿集齐后可佩戴头像框，第十四天星戒仅领一次',()=>{
  const s=team(18),b=s.bonds,gifts=b.gifts.slice(),wisdom=s.paths.wisdom;
  const oldCores=s.paths.cores.slice();
  for(let d=0;d<14;d++){
    date(s,monday+d);assert.equal(G.starReady(s),false);
    assert.equal(play(s,1).weekly,d%7===4);assert.equal(play(s,1).weekly,false);
    if(d===6){
      assert.equal(b.hunts.wins,127);assert.equal(b.hunts.flawless,127);
      G.X.dress(s,'title',8);assert.equal(s.collection.title,8);
      const page=ui({[key]:JSON.stringify(s)});
      assert.ok(page.document.querySelector('#person.starLord'));
      assert.equal(page.document.querySelector('#member').textContent,'七宿星君');
    }
  }
  assert.deepEqual([b.medals,b.shards,s.paths.wisdom-wisdom],[140,112,42]);
  assert.equal(b.gifts.reduce((a,x,i)=>a+x-gifts[i],0),14);
  assert.deepEqual(s.paths.cores,oldCores);
  const t=reload(s);assert.ok(G.starReady(t));
  G.claimStarRelic(t);G.claimStarRelic(t);
  assert.equal(reload(t).vault.filter(g=>g.star).length,1);
});
test('拒绝伪造半血、未首胜锻材、错误星宿、损坏战报和旧局夹带的星宿奖励',()=>{
  const s=team(80);stage(s,.51);
  for(const change of [b=>b.hunts.best=1.2,b=>b.hunts.choice=3,b=>b.hunts.weekDays=7,b=>b.hunts.wins=127,
    b=>b.hunts.times.pop(),b=>b.raid.hunt.realm--,b=>b.raid.target=(b.raid.target+1)%7,b=>b.raid.huntPrize={}]){
    const t=structuredClone(s);change(t.bonds);assert.throws(()=>reload(t));
  }
  B.turn(G,s);s.bonds.raid.huntPrize.stones+=1;assert.throws(()=>reload(s));
  s.bonds.raid=null;
  for(const k of [1,2]){
    require('./legacy-party.cjs')(G,s,k);const t=reload(s);
    t.bonds.raid.hunt={realm:8,breaks:0};assert.throws(()=>reload(t));s.bonds.raid=null;
  }
});
test('图鉴可保存第 30 轮的击杀记录，拒绝超过上限的轮次',()=>{
  const s=team(),id=B.huntInfo(s).id;
  play(s,1);
  assert.equal(reload(s).bonds.hunts.times[id],30);
  s.bonds.hunts.times[id]=31;
  assert.throws(()=>reload(s));
});
