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
function battle(s,aim=1,out=[0,1],chain=true){
  assert.ok(B.wallStart(G,s,aim,out,chain));
  const r=s.bonds.wall.report;
  assert.deepEqual(load(s).bonds.wall,s.bonds.wall);
  assert.equal(r.losses.reduce((n,v)=>n+v,0),100-r.frames.at(-1).wall);
  assert.ok(B.wallFinish(s));
  return r;
}
test('V20.124 四项刻字、进行中的普通战报及本周已发奖励原样延续',()=>{
  const old=party();levels(old,50,2,2);
  assert.deepEqual(battle(old,0,[],false).earned,[2,3,5]);
  levels(old);assert.ok(B.wallStart(G,old,0,[0]));
  const j=old.bonds.wall,r=j.report;
  // V20.124 did not store alternate targets, difficulty or a damage breakdown.
  j.marks.length=4;delete j.moon;delete j.moonWins;delete j.chainWins;
  for(const x of [j.order,r,...j.marks]){delete x.chain;delete x.hard;delete x.rules}
  delete r.second;delete r.losses;
  for(const f of r.frames)delete f.next;
  const s=load(old),q=B.wallInfo(s),before=stock(s);
  assert.ok(q.running);assert.equal(q.best,3);assert.equal(q.report.hard,undefined);assert.equal(q.chain,false);
  assert.deepEqual(q.marks,[...j.marks,null,null]);assert.deepEqual(s.bonds.wall,j);
  assert.equal(q.frameMs,1100);s.clock+=1100;assert.equal(B.wallInfo(s).step,1);
  assert.equal(B.wallStart(G,s,1,[0,1],true),false);
  assert.ok(B.wallFinish(s));assert.ok(B.wallPlan(s,1,[0,1],true));
  const next=battle(s);
  assert.equal(next.rank,3);assert.deepEqual(next.earned,[4,5]);
  assert.deepEqual(load(s).bonds.wall.marks.slice(0,4),j.marks);
  assert.deepEqual(next.gain,[0,0,0,0]);assert.deepEqual(stock(s),before);
});
test('V20.125 血月旧报保留开战时刻与赤月剑魁，旧普通战报可在下一战补领差额',()=>{
  const old=party(),title=G.X.names.findIndex(t=>t[0]==='赤月剑魁');
  for(let w=0;w<2;w++){
    if(w){old.clock+=7*B.day;B.tick(old,0)}
    battle(old,0,[0],false);
  }
  assert.ok(B.wallStart(G,old,0,[0]));
  const j=old.bonds.wall;
  delete j.chainWins;delete j.report.rules;j.order.hard=true;
  for(const m of j.marks)if(m)delete m.rules;
  assert.ok(G.X.names[title][2](old));G.X.dress(old,'title',title);
  old.clock+=2200;
  const s=load(old),q=B.wallInfo(s);
  assert.equal(q.step,2);assert.equal(q.frameMs,1100);
  assert.deepEqual(q.report,j.report);assert.equal(q.chainWins,3);
  assert.ok(B.wallFinish(s));assert.equal(battle(s,0,[0],false).rank,3);
  assert.equal(load(s).collection.title,title);assert.equal(B.wallInfo(s).chainWins,3);
  const plain=party(),before=stock(plain);
  levels(plain,18,2,2);const r=battle(plain);assert.equal(r.rank,1);
  const p=plain.bonds.wall;
  delete p.chainWins;delete p.moon;delete r.rules;p.order.hard=r.hard=false;
  r.seen=false;
  const t=load(plain);assert.deepEqual(B.wallInfo(t).report,r);assert.ok(B.wallFinish(t));
  levels(t);assert.deepEqual(battle(t).gain,B.wallLoot[3].map((v,i)=>v-B.wallLoot[1][i]));
  assert.deepEqual(change(t,before),B.wallLoot[3]);
});
test('首战直接血月，连破两营必须派兵，改阵不能沿用已离队的奇兵',()=>{
  const s=party();
  for(const args of [[0,[],true],[0,[0],1],[0,[0],'']]){
    assert.equal(B.wallPlan(s,...args),false);assert.equal(B.wallStart(G,s,...args),false);
  }
  assert.equal(s.bonds.wall,undefined);
  assert.ok(B.wallPlan(s,0,[0],true));
  const q=B.wallInfo(load(s));assert.ok(q.hard&&q.chain);assert.deepEqual(q.out,[0]);
  assert.ok(B.join(s,0));
  const changed=B.wallInfo(load(s));
  assert.ok(!changed.out.includes(0));assert.equal(changed.chain,false);assert.equal(changed.hard,true);
  assert.equal(B.wallStart(G,s,0,[0],true),false);
  assert.equal(B.wallStart(G,s,0,[],true),false);
  assert.ok(B.wallStart(G,s,0,[1],true,false)); // A stale caller cannot switch back to normal.
  const r=s.bonds.wall.report;
  assert.ok(r.second>0);assert.equal(r.hard,true);assert.equal(r.rules,127);
  assert.deepEqual(s.bonds.wall.order,{aim:0,out:[1],chain:true});
  assert.equal(B.wallFrameMs,1600);assert.equal(B.wallInfo(s).frameMs,B.wallFrameMs);
  s.clock+=1599;assert.equal(B.wallInfo(load(s)).step,0);s.clock++;assert.equal(B.wallInfo(load(s)).step,1);
  assert.ok(B.wallFinish(s));assert.ok(B.wallReset(s));
  assert.equal(B.wallInfo(s).hard,true);assert.equal(B.wallInfo(s).chain,false);
});
test('血月成绩按守城、妖帅余血和斩帅轮次择优，反复挑战不降低最佳或重复发奖',()=>{
  const s=party(),before=stock(s);
  const run=lv=>{
    levels(s,lv,2,2);
    const prior=B.wallInfo(s).best,r=battle(s),info=B.wallInfo(load(s));
    assert.equal(r.prior,prior);assert.equal(info.best,Math.max(prior,r.rank));
    assert.deepEqual(r.gain,B.wallLoot[info.best].map((v,i)=>v-B.wallLoot[prior][i]));
    assert.deepEqual(change(s,before),B.wallLoot[info.best]);
    return info.moon;
  };
  assert.equal(run(18).rank,1);
  const hold=run(26),closer=run(30);assert.equal(hold.rank,2);assert.ok(closer.hp<hold.hp);
  assert.deepEqual(run(26),closer);
  const kill=run(33),fast=run(39);assert.equal(kill.rank,3);assert.ok(fast.turn<kill.turn);
  assert.deepEqual(run(33),fast);assert.deepEqual(run(18),fast);
  assert.equal(battle(s).rank,1);
  assert.deepEqual(B.wallInfo(load(s)).moon,fast);assert.deepEqual(change(s,before),B.wallLoot[3]);
});
test('跨周保留血月刻字与旧报，两类战况均连破两营并斩帅才授予赤月剑魁',()=>{
  const s=party(),before=stock(s),title=G.X.names.findIndex(t=>t[0]==='赤月剑魁');
  assert.ok(title>=0);assert.ok(B.wallStart(G,s,1,[0,1],true));
  const prev=B.wallInfo(s),mark=structuredClone(prev.marks[5]);
  assert.equal(prev.moonWins,1<<prev.w);assert.equal(prev.chainWins,prev.moonWins);
  assert.equal(G.X.names[title][2](s),false);
  assert.deepEqual(change(s,before),B.wallLoot[3]);
  s.clock+=7*B.day;B.tick(s,0);
  const t=load(s),q=B.wallInfo(t);
  assert.equal(q.week,prev.week+1);assert.notEqual(q.w,prev.w);
  assert.equal(q.best,0);assert.equal(q.moon,null);assert.equal(q.hard,true);
  assert.equal(q.pending,true);assert.deepEqual(q.report,prev.report);
  assert.ok(B.wallFinish(t));assert.ok(B.wallPlan(t,0,[0],false));
  assert.equal(battle(t,0,[0],false).rank,3);assert.equal(B.wallInfo(t).moonWins,3);
  assert.equal(B.wallInfo(t).wins,3);assert.equal(B.wallInfo(t).chainWins,prev.chainWins);
  assert.equal(G.X.names[title][2](t),false);
  assert.equal(battle(t).rank,3);assert.equal(B.wallInfo(t).chainWins,3);
  assert.deepEqual(B.wallInfo(t).marks[5],mark);
  assert.deepEqual(change(t,before),B.wallLoot[3].map(v=>v*2));
  assert.ok(G.X.names[title][2](t));G.X.dress(t,'title',title);
  assert.equal(load(t).collection.title,title);
});
test('同袍须全员留守撑过第八轮或提前斩帅，旧报不追授',()=>{
  const s=party();s.clock+=7*B.day;B.tick(s,0);
  for(const id of s.bonds.party)assert.ok(B.wallStrategy(s,id,1));
  levels(s,23,1,2);const early=battle(s,0,[],false);
  assert.equal(early.frames.length,8);assert.deepEqual(early.earned,[]);
  levels(s,24,1,2);const held=battle(s,0,[],false);
  assert.equal(held.frames.length,9);assert.equal(held.rank,1);assert.deepEqual(held.earned,[3]);
  assert.equal(load(s).bonds.wall.marks[3].wall,0);
  const legacy=structuredClone(s),j=legacy.bonds.wall;
  delete j.chainWins;delete j.moon;delete j.report.rules;j.report.hard=false;
  delete j.marks[3].rules;j.marks[3].hard=false;j.marks[3].wall=1;
  assert.throws(()=>load(legacy),/仙缘存档无效/);
  const fast=battle(party(),0,[],false);
  assert.equal(fast.rank,3);assert.ok(fast.frames.length<8);assert.ok(fast.earned.includes(3));
});
test('城防损失只累计实际扣量，损坏的分项、夺营时间与血月记录拒绝读入',()=>{
  const s=party();levels(s,26,2,2);const r=battle(s);
  assert.deepEqual(r.losses,[24,30,0,25,16]);
  for(const corrupt of [
    x=>x.report.losses.pop(),x=>x.report.losses[0]++,
    x=>{x.report.losses[0]+=1;x.report.losses[2]=-1},
    x=>{x.report.losses[0]+=.5;x.report.losses[1]-=.5},
    x=>x.report.second=x.report.capture,x=>x.report.frames[1].next=false,
    x=>x.moon.week++,x=>x.moon.hp++,x=>delete x.moon,
    x=>delete x.report.rules,x=>x.report.rules++,x=>x.report.hard=false,
    x=>delete x.chainWins,x=>x.chainWins=1,x=>delete x.report.losses,
    x=>delete x.report.frames[0].next
  ]){
    const bad=structuredClone(s);corrupt(bad.bonds.wall);assert.throws(()=>load(bad),/仙缘存档无效/);
  }
  levels(s,22,2,2);const lost=battle(s);
  assert.equal(lost.frames.at(-1).wall,0);
  assert.deepEqual(lost.losses,[37,30,0,25,8]);
});
