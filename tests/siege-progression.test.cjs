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
// V20.129 save using rules 127. Omit only verbose per-turn combat messages.
function legacy(){
  const s=party();s.bonds.wall=structuredClone(require('./fixtures/wall-127.json'));return s;
}
test('V20.124 四项刻字、进行中的普通战报及本周已发奖励原样延续',()=>{
  const old=legacy(),j=old.bonds.wall,r=j.report;
  j.marks.length=4;r.earned=[2,3];delete j.moon;delete j.moonWins;delete j.chainWins;
  for(const x of [j.order,r,...j.marks])if(x){delete x.chain;delete x.hard;delete x.rules}
  delete r.second;delete r.losses;
  for(const f of r.frames)delete f.next;
  const s=load(old),q=B.wallInfo(s),before=stock(s);
  assert.ok(q.running);assert.equal(q.best,3);assert.equal(q.report.hard,undefined);assert.equal(q.chain,false);
  assert.deepEqual(q.marks,[...j.marks,null,null]);assert.deepEqual(s.bonds.wall,j);
  assert.equal(q.frameMs,1100);s.clock+=1100;assert.equal(B.wallInfo(s).step,1);
  assert.equal(B.wallStart(G,s,1,[0,1],true),false);
  assert.ok(B.wallFinish(s));assert.ok(B.wallPlan(s,1,[0,1],true));
  const next=battle(s);
  assert.equal(next.rank,3);assert.deepEqual(next.earned,[0,4,5]);
  assert.deepEqual(load(s).bonds.wall.marks.slice(2,4),j.marks.slice(2));
  assert.deepEqual(next.gain,[50,0,0,0]);assert.deepEqual(change(s,before),next.gain);
});
test('V20.125 血月战报保留时间轴、称号和旧奖励，本周首次通关只补新首斩',()=>{
  const old=legacy(),title=G.X.names.findIndex(t=>t[0]==='赤月剑魁'),j=old.bonds.wall;
  j.wins=j.moonWins=3;j.report.prior=3;j.report.gain=[0,0,0,0];
  delete j.chainWins;delete j.report.rules;j.order.hard=true;
  for(const m of j.marks)if(m)delete m.rules;
  assert.ok(G.X.names[title][2](old));G.X.dress(old,'title',title);
  old.clock+=2200;
  const s=load(old),q=B.wallInfo(s);
  assert.equal(q.step,2);assert.equal(q.frameMs,1100);
  assert.deepEqual(q.report,j.report);assert.equal(q.chainWins,3);
  assert.ok(B.wallFinish(s));assert.deepEqual(battle(s,0,[0],false).gain,[50,0,0,0]);
  assert.equal(load(s).collection.title,title);assert.equal(B.wallInfo(s).chainWins,3);
});
test('V20.127～129 旧战报保留 1600ms 播放和旧刻字，已领满周奖不可重领',()=>{
  const s=legacy(),j=s.bonds.wall;s.clock+=3200;
  const copy=load(s),q=B.wallInfo(copy);
  assert.equal(q.step,2);assert.equal(q.frameMs,1600);assert.deepEqual(q.report,j.report);
  assert.deepEqual(q.weekLoot,[300,180,5,5]);assert.equal(q.open,0);
  assert.ok(B.wallFinish(copy));assert.ok(B.wallRoute(copy,0,1,-1,0));
  assert.deepEqual(battle(load(copy)).gain,[50,0,0,0]);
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
  assert.ok(r.second>0);assert.equal(r.hard,true);assert.equal(r.rules,130);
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
    assert.deepEqual(r.gain,B.wallLoot[info.best].map((v,i)=>v-B.wallLoot[prior][i]+(i===0?r.bonus:0)));
    assert.deepEqual(change(s,before),B.wallLoot[info.best].map((v,i)=>v+(i===0&&info.slain?50:0)));
    return info.moon;
  };
  assert.equal(run(22).rank,1);
  const hold=run(30);assert.equal(hold.rank,2);assert.deepEqual(run(22),hold);
  const kill=run(33),fast=run(40);assert.equal(kill.rank,3);assert.ok(fast.turn<kill.turn);
  assert.deepEqual(run(33),fast);assert.deepEqual(run(22),fast);
  assert.equal(battle(s).rank,1);
  assert.deepEqual(B.wallInfo(load(s)).moon,fast);assert.deepEqual(change(s,before),[350,180,5,5]);
});
test('跨周保留血月刻字与旧报，两类战况均连破两营并斩帅才授予赤月剑魁',()=>{
  const s=party(),before=stock(s),title=G.X.names.findIndex(t=>t[0]==='赤月剑魁');
  assert.ok(title>=0);assert.ok(B.wallStart(G,s,1,[0,1],true));
  const prev=B.wallInfo(s),mark=structuredClone(prev.marks[5]);
  assert.equal(prev.moonWins,1<<prev.w);assert.equal(prev.chainWins,prev.moonWins);
  assert.equal(G.X.names[title][2](s),false);
  assert.deepEqual(change(s,before),[350,180,5,5]);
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
  assert.deepEqual(change(t,before),[650,360,10,10]);
  assert.ok(G.X.names[title][2](t));G.X.dress(t,'title',title);
  assert.equal(load(t).collection.title,title);
});
test('同袍须全员留守撑过第八轮或提前斩帅，旧报不追授',()=>{
  const s=party();s.clock+=7*B.day;B.tick(s,0);
  for(const id of s.bonds.party)assert.ok(B.wallStrategy(s,id,1));
  levels(s,26,1,2);const early=battle(s,0,[],false);
  assert.ok(early.frames.length<=8);assert.deepEqual(early.earned,[]);
  levels(s,27,1,2);const held=battle(s,0,[],false);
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
  const s=party();levels(s,29,5,2);const r=battle(s);
  assert.deepEqual(r.losses,[20,33,0,26,18]);
  for(const corrupt of [
    x=>x.report.losses.pop(),x=>x.report.losses[0]++,
    x=>{x.report.losses[0]+=1;x.report.losses[2]=-1},
    x=>{x.report.losses[0]+=.5;x.report.losses[1]-=.5},
    x=>x.report.second=x.report.capture,x=>x.report.frames[1].next=false,
    x=>x.moon.week++,x=>x.moon.hp++,x=>delete x.moon,
    x=>delete x.report.rules,x=>x.report.rules++,x=>x.report.hard=false,
    x=>delete x.chainWins,x=>x.chainWins=1,x=>delete x.report.losses,
    x=>delete x.report.frames[0].next,x=>x.report.frames[0].wallHP++,
    x=>x.report.contributions[0].id=1,x=>x.report.contributions.pop(),x=>x.report.support.kills=-1,
    x=>x.report.gate=2,x=>x.report.gain[0]++,x=>x.route.blade=7,x=>x.cleared=0,x=>x.report.frames[0].cast=2
  ]){
    const bad=structuredClone(s);corrupt(bad.bonds.wall);assert.throws(()=>load(bad),/仙缘存档无效/);
  }
  levels(s,26,5,2);const lost=battle(s);
  assert.equal(lost.frames.at(-1).wall,0);
  assert.deepEqual(lost.losses,[27,47,0,26,0]);
});
test('七关固定敌军，首守授剑，首斩另计，周奖只补最高差，异周进度不回退',()=>{
  const s=require('./siege-balance.cjs').team(6,1,'九重'),before=stock(s);
  for(const route of [[1,0,-1,1],[7,0,-1,1],[0,3,-1,1],[0,0,0,1],[0,0,7,1],[0,0,-1,2]])
    assert.equal(B.wallRoute(s,...route),false);
  assert.equal(s.bonds.wall,undefined);
  const caps=[300,400,500,600,700,800,1000];
  for(let gate=0;gate<7;gate++){
    assert.equal(B.wallInfo(s).open,gate);assert.ok(B.wallRoute(s,gate,0,gate?0:-1,1));
    assert.equal(B.wallInfo(s).realm,gate+2);
    const r=battle(s);
    assert.equal(r.rank,3);assert.equal(r.gate,gate);assert.equal(r.first,true);
    assert.deepEqual(r.newBlades,gate===6?[6,7]:[gate]);
    assert.equal(r.bonus,50);assert.equal(B.wallInfo(s).gateBest,gate);
    assert.deepEqual(change(s,before),[caps[gate]+(gate+1)*50,180,5,5]);
    assert.deepEqual(B.wallInfo(s).weekLoot,[caps[gate],180,5,5]);
    const again=battle(s);assert.deepEqual(again.gain,[0,0,0,0]);assert.deepEqual(again.newBlades,[]);
  }
  assert.ok(B.wallRoute(s,0,1,7,0));
  assert.deepEqual(battle(s).gain,[0,0,0,0]);assert.equal(B.wallInfo(s).moon.gate,6);
  s.clock+=7*B.day;B.tick(s,0);
  const copy=load(s),w=B.wallInfo(copy);
  assert.equal(w.cleared,7);assert.equal(w.slain,127);assert.equal(w.open,6);assert.equal(w.blade,7);
  assert.equal(w.gateBest,-1);assert.equal(w.moon,null);assert.deepEqual(w.weekLoot,[0,0,0,0]);
  assert.ok(B.wallRoute(copy,6,0,0,1));assert.deepEqual(battle(copy).gain,[1000,180,5,5]);
});
test('高关守成与低关斩帅分别补最高差额，新周可直守已开关隘',()=>{
  const s=party();const first=battle(s);assert.equal(first.bonus,50);
  assert.ok(B.wallRoute(s,1,0,-1,1));levels(s,40,2,2);
  const held=battle(s);assert.equal(held.rank,2);assert.deepEqual(held.gain,[20,0,0,0]);
  assert.deepEqual(held.newBlades,[1]);assert.equal(B.wallInfo(s).gateBest,1);
  assert.deepEqual(B.wallInfo(s).weekLoot,[320,180,5,5]);
  s.clock+=7*B.day;B.tick(s,0);s.clock+=7*B.day;B.tick(s,0);
  assert.deepEqual(battle(s).gain,[320,140,4,4]);
  assert.ok(B.wallRoute(s,0,0,-1,1));levels(s);assert.deepEqual(battle(s).gain,[0,40,1,1]);
  assert.ok(B.wallRoute(s,1,0,1,1));const slain=battle(s);
  assert.deepEqual(slain.gain,[130,0,0,0]);assert.equal(slain.bonus,50);assert.deepEqual(slain.newBlades,[]);
  assert.equal(B.wallInfo(load(s)).weekLoot[0],400);
});
test('三阵随战局发动，实际截杀和战场贡献逐项对得上，战中锁定配置',()=>{
  for(const array of [0,1,2]){
    const s=party();levels(s,24,2,2);
    s.lv=24;s.clears[3]=1;
    // Keep this fixture on the rank 1/2 boundary after the pendant HP increase.
    s.equip=G.slots.map((_,slot)=>{
      const forge=slot===2?6:7;
      return {...G.makeRelic(s,3,slot,()=>.4),forge,mark:G.Temper.markAt(forge)};
    });
    assert.ok(B.wallRoute(s,0,array,-1,1));
    assert.ok(B.wallStart(G,s,1,[0,1],true));assert.equal(B.wallRoute(s,0,0,-1,0),false);
    const r=load(s).bonds.wall.report;
    assert.equal(r.array,array);assert.equal(r.contributions.length,5);
    assert.equal(r.contributions.reduce((n,c)=>n+c.kills,0)+r.support.kills,r.kills);
    assert.equal(r.frames.reduce((n,f)=>n+f.counter+f.swordDamage+f.aidDamage,0),r.support.damage);
    assert.equal(r.frames.reduce((n,f)=>n+f.blocked,0),r.support.blocked);
    assert.ok(r.frames.filter(f=>f.cast===array).length>=(array===0?1:2));
    if(array===1)assert.ok(r.support.blocked>0);
    assert.equal(r.rank,array===0?1:2);
  }
});
