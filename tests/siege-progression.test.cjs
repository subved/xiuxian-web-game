'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
const load=s=>G.restore(JSON.stringify(s));
const stock=s=>[s.paths.fruit,s.paths.herbs,s.bonds.medals,s.bonds.shards];
const change=(s,before)=>stock(s).map((v,i)=>v-before[i]);
function levels(s,lv=80,gear=10,skill=10){
  for(const id of s.bonds.party)Object.assign(s.bonds.people[id],{lv,gear,skill});
}
function party(){
  const s=role(18);G.join(s,0);G.learn(s,0);s.clears.fill(1,0,3);
  for(const id of [4,5,0,1]){
    B.meet(s,id);Object.assign(s.bonds.people[id],{points:500,chapter:3});assert.ok(B.join(s,id));
  }
  levels(s);return s;
}
function battle(s,hard=false,aim=1,out=[0,1],chain=true){
  assert.ok(B.wallStart(G,s,aim,out,chain,hard));
  const r=s.bonds.wall.report;
  assert.deepEqual(load(s).bonds.wall,s.bonds.wall);
  assert.equal(r.losses.reduce((n,v)=>n+v,0),100-r.frames.at(-1).wall);
  assert.ok(B.wallFinish(s));
  return r;
}
test('V20.124 四项刻字和进行中的战报可以续读，本周旧版斩帅直接解锁血月',()=>{
  const old=party();levels(old,35,4,2);
  assert.deepEqual(battle(old,false,0,[],false).earned,[2,3]);
  levels(old);assert.ok(B.wallStart(G,old,0,[0]));
  const j=old.bonds.wall,r=j.report;
  // Old saves contain no new options, no second target and no damage breakdown.
  j.marks.length=4;
  for(const x of [j.order,r,...j.marks]){delete x.chain;delete x.hard}
  delete r.second;delete r.losses;
  for(const f of r.frames)delete f.next;
  const s=load(old),q=B.wallInfo(s),before=stock(s);
  assert.ok(q.running);assert.equal(q.best,3);assert.equal(q.hard,false);assert.equal(q.chain,false);
  assert.deepEqual(q.marks,[...j.marks,null,null]);assert.deepEqual(s.bonds.wall,j);
  assert.equal(B.wallStart(G,s,1,[0,1],true,true),false);
  assert.ok(B.wallFinish(s));assert.ok(B.wallPlan(s,1,[0,1],true,true));
  const next=battle(s,true);
  assert.equal(next.rank,3);assert.deepEqual(next.earned,[4,5]);
  assert.deepEqual(load(s).bonds.wall.marks.slice(0,4),j.marks);
  assert.deepEqual(next.gain,[0,0,0,0]);assert.deepEqual(stock(s),before);
});
test('连破两营必须派兵，血月需本周斩帅，改阵时不能沿用已离队的奇兵',()=>{
  const s=party();
  for(const args of [[0,[],true,false],[0,[0],true,true],[0,[0],1,false],[0,[0],false,1]]){
    assert.equal(B.wallPlan(s,...args),false);assert.equal(B.wallStart(G,s,...args),false);
  }
  assert.equal(s.bonds.wall,undefined);
  levels(s,21,2,2);assert.equal(battle(s).rank,2);
  assert.equal(B.wallStart(G,s,1,[0,1],true,true),false);
  levels(s);assert.equal(battle(s).rank,3);
  assert.ok(B.wallPlan(s,0,[0],true,true));
  const q=B.wallInfo(load(s));assert.ok(q.hard&&q.chain);assert.deepEqual(q.out,[0]);
  assert.ok(B.join(s,0));
  const changed=B.wallInfo(load(s));
  assert.ok(!changed.out.includes(0));assert.equal(changed.chain,false);assert.equal(changed.hard,false);
  assert.equal(B.wallStart(G,s,0,[0],true,true),false);
  assert.equal(B.wallStart(G,s,0,[],true,true),false);
  assert.ok(battle(s,true,0,[1]).second>0);
  assert.ok(B.wallReset(s));assert.equal(B.wallInfo(s).hard,false);assert.equal(B.wallInfo(s).chain,false);
});
test('血月成绩按守城、妖帅余血和斩帅轮次择优，反复挑战不降低最佳或重复发奖',()=>{
  const s=party(),before=stock(s);
  const normal=battle(s);assert.equal(normal.rank,3);
  const base=B.siegeStats(G,normal.realm),hard=B.siegeStats(G,normal.realm,true);
  assert.equal(hard.hp,base.hp*3);assert.equal(hard.camp,base.camp);assert.equal(hard.secondCamp,base.camp*4);
  const run=lv=>{
    levels(s,lv,2,2);
    const r=battle(s,true);
    assert.deepEqual(r.gain,[0,0,0,0]);assert.equal(r.prior,3);
    assert.deepEqual(change(s,before),B.wallLoot[3]);
    return B.wallInfo(load(s)).moon;
  };
  assert.equal(run(18).rank,1);
  const hold=run(26),closer=run(30);assert.equal(hold.rank,2);assert.ok(closer.hp<hold.hp);
  assert.deepEqual(run(26),closer);
  const kill=run(33),fast=run(39);assert.equal(kill.rank,3);assert.ok(fast.turn<kill.turn);
  assert.deepEqual(run(33),fast);assert.deepEqual(run(18),fast);
  assert.equal(battle(s).rank,1);
  assert.deepEqual(B.wallInfo(load(s)).moon,fast);assert.deepEqual(change(s,before),B.wallLoot[3]);
});
test('跨周保留血月刻字与旧报，重新斩帅才能发起新周挑战，两类血月斩帅授予赤月剑魁',()=>{
  const s=party(),before=stock(s),title=G.X.names.findIndex(t=>t[0]==='赤月剑魁');
  assert.ok(title>=0);assert.equal(battle(s).rank,3);assert.ok(B.wallStart(G,s,1,[0,1],true,true));
  const prev=B.wallInfo(s),mark=structuredClone(prev.marks[5]);
  assert.equal(prev.moonWins,1<<prev.w);assert.equal(G.X.names[title][2](s),false);
  assert.deepEqual(change(s,before),B.wallLoot[3]);
  s.clock+=7*B.day;B.tick(s,0);
  const t=load(s),q=B.wallInfo(t);
  assert.equal(q.week,prev.week+1);assert.notEqual(q.w,prev.w);
  assert.equal(q.best,0);assert.equal(q.moon,null);assert.equal(q.hard,false);
  assert.equal(q.pending,true);assert.deepEqual(q.report,prev.report);
  assert.ok(B.wallFinish(t));assert.equal(B.wallPlan(t,0,[0],true,true),false);
  assert.equal(B.wallStart(G,t,0,[0],true,true),false);
  assert.equal(battle(t).rank,3);assert.equal(G.X.names[title][2](t),false);
  assert.equal(battle(t,true).rank,3);assert.equal(B.wallInfo(t).moonWins,3);
  assert.deepEqual(B.wallInfo(t).marks[5],mark);
  assert.deepEqual(change(t,before),B.wallLoot[3].map(v=>v*2));
  assert.ok(G.X.names[title][2](t));G.X.dress(t,'title',title);
  assert.equal(load(t).collection.title,title);
});
test('城防损失只累计实际扣量，损坏的分项、夺营时间与血月记录拒绝读入',()=>{
  const s=party();battle(s);levels(s,26,2,2);const r=battle(s,true);
  assert.deepEqual(r.losses,[24,30,0,25,16]);
  for(const corrupt of [
    x=>x.report.losses.pop(),x=>x.report.losses[0]++,
    x=>{x.report.losses[0]+=1;x.report.losses[2]=-1},
    x=>{x.report.losses[0]+=.5;x.report.losses[1]-=.5},
    x=>x.report.second=x.report.capture,x=>x.report.frames[1].next=false,
    x=>x.moon.week++,x=>x.moon.hp++,x=>delete x.moon
  ]){
    const bad=structuredClone(s);corrupt(bad.bonds.wall);assert.throws(()=>load(bad),/仙缘存档无效/);
  }
  levels(s,22,2,2);const lost=battle(s,true);
  assert.equal(lost.frames.at(-1).wall,0);
  assert.deepEqual(lost.losses,[37,30,0,25,8]);
});
