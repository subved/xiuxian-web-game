'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs'),B=G.Bonds,X=G.X;
const {endgame}=require('./endgame.cjs');
const roundtrip=s=>G.restore(JSON.stringify(s)),half=()=>.5;
function veteran(){
  const s=endgame(1);s.paths.floor=81;s.stones=8000000;
  for(const i of [5,7,12,0]){
    B.meet(s,i);Object.assign(s.bonds.people[i],{points:850,chapter:8});B.join(s,i);
  }
  return s;
}
const go=(p,a,i)=>p.click('[data-a="'+a+'"]'+(i==null?'':'[data-id="'+i+'"]'));
test('破碎 JSON 从启动到手动恢复之前始终只读，主档缺失也能读备份',()=>{
  const data={[key]:'{',[key+'.backup']:'not JSON'},copy={...data};
  const p=ui(data);p.step(3600000);
  assert.deepEqual(data,copy);assert.match(p.document.getElementById('popup').textContent,/SAVE_JSON/);
  assert.equal(ui({[key+'.backup']:JSON.stringify(role(32))}).state().lv,32);
});
test('战报只追踪离线新增物品，战绩每档最多十轮，试算不消耗进度或重置连战',()=>{
  const s=veteran();s.repeat=true;s.paths.depths.fill(3);G.start(s,0);
  const first=s.uid,report=G.advance(s,360000,half,{offline:true});
  assert.equal(report.origin.uid,first);assert.equal(G.routeStats(s,0,0).total,10);
  assert.equal(G.routeStats(s,0,0).wins,10);assert.equal(G.routeStats(s,0,1).total,0);
  const before=structuredClone(s),estimate=G.previewRoute(s,0,3);
  assert.equal(estimate.wins,10);assert.deepEqual(s,before);
  assert.deepEqual(estimate,G.previewRoute(s,0,3));assert.deepEqual(roundtrip(s),s);
  s.tracks[0].push([0,33]);assert.throws(()=>roundtrip(s),/战绩/);
});
test('四格换装保留灵宠、流派与术法顺序，保护分解和吞噬，缺件与满包不部分换装',()=>{
  const s=veteran(),x=s.paths;const original=s.equip.map(g=>g.id);
  G.Plans.save(s,0);const g=G.makeGear(s,0,0,1,half);G.keep(s,g);G.equip(s,g.id);
  x.style=0;x.companion=-1;s.active.reverse();G.Plans.save(s,1);
  assert.equal(G.applyPlan(s,0),'');
  assert.deepEqual(s.equip.map(v=>v.id),original);assert.deepEqual(s.active,[3,2]);
  assert.equal(s.paths.style,1);assert.equal(s.paths.companion,6);
  assert.equal(G.recycle(s,[g.id]),0);assert.ok(!X.feedable(s).includes(g));
  for(let j=1;j<G.BAG;j++)G.keep(s,G.makeGear(s,8,j%4,3,half));
  G.keep(s,G.makeGear(s,9,0,4,half));assert.ok(s.bag.includes(g));
  assert.equal(G.applyPlan(s,1),'');G.keep(s,G.makeGear(s,9,0,1,half));
  const snapshot=structuredClone(s);assert.match(G.applyPlan(s,0),/行囊/);assert.deepEqual(s,snapshot);
  assert.deepEqual(roundtrip(s),s);
  s.plans[0].ids[0]=s.uid+1;assert.match(G.applyPlan(s,0),/失效/);assert.throws(()=>roundtrip(s));
});
test('八重流派有独立领悟，四件共鸣仅匹配对应流派，新增奇遇二选一只结算一次',()=>{
  const s=veteran(),x=s.paths;
  s.equip=G.slots.map((_,i)=>G.makeGear(s,3,i,4,half));
  x.style=3;x.mastery[3]=8;
  const cast=()=>X.support(s,{z:3,w:0,turn:3,round:3,hp:100,cd:[0]},G.stats(s),false).notes;
  assert.ok(cast().includes('蛊裂'));assert.ok(cast().includes('幽灯共鸣'));
  s.equip[0]=null;assert.ok(!cast().includes('幽灯共鸣'));
  for(const id of [4,5,6])for(const k of [0,1]){
    x.omen=id;assert.ok(X.act(s,'omen',k));assert.equal(x.omen,-1);
    const old=structuredClone(x);X.act(s,'omen',k);assert.deepEqual(x,old);
  }
});
test('三位同伴在正式胜利后寄信，试阵无信，回信和下次游历的分支可重读',()=>{
  const s=veteran(),b=s.bonds;
  B.begin(G,s,0,0,1,true);while(B.turn(G,s)){}assert.equal(b.memories,undefined);b.raid=null;
  B.begin(G,s,0,0,1);while(B.turn(G,s)){}assert.deepEqual(b.memories.slice(0,3),[1,1,1]);b.raid=null;
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-bonds');p.click('page',1);p.click('letter',0);p.click('reply',1);
  assert.equal(p.state().bonds.memories[0],3);p.click('profile',5);p.click('daily',5);p.click('travel',50);
  assert.equal(p.state().bonds.memories[0],5);
  assert.match(p.document.getElementById('popup').textContent,/卸下护臂/);
  const saved=roundtrip(p.state());assert.equal(B.respond(saved,0,0),false);
  B.remember(saved,0);assert.equal(saved.bonds.memories[0],5);
});
test('三阵复用组队战斗，逐轮加载，跨周重置周榜但保留最快、无倒地、阵容及收藏',()=>{
  let s=veteran();const before=s.stones;
  for(const [k,def] of B.formations.entries()){
    // 逆潮阵限八轮，改用御灵丹追击。金身丹应保留，赤阳丹不能叠加。
    if(k===2){
      s.paths.medicine[6]=1;assert.equal(X.drink(s,6),'');
      assert.deepEqual([X.attackPill(s),X.defensePill(s)],[5,4]);
      assert.equal(s.paths.pausedPills[1],600000);
    }
    assert.ok(B.begin(G,s,0,def.boss,0,true,k));
    while(B.turn(G,s))s=roundtrip(s);
    assert.equal(s.bonds.raid.status,1);s.bonds.raid=null;
  }
  const book=s.bonds.towerBook;
  assert.ok(book.times.every(Boolean));assert.equal(book.flawless,7);
  assert.equal(s.stones,before);assert.equal(s.bonds.worldDay,-1);assert.equal(s.bonds.medals,0);
  assert.ok(!s.bonds.memories);const score=G.stats(s);
  assert.equal(X.dress(s,'title',3),'');assert.equal(X.dress(s,'view',3),'');
  assert.equal(X.dress(s,'view',1),'');assert.equal(X.dress(s,'view',1),'');
  assert.equal(X.dress(s,'view',1),'');assert.equal(s.stones,before-1800000);
  assert.deepEqual(G.stats(s),score);
  s.clock+=7*G.Road.day;s.bonds.day=B.today(s.clock);s=roundtrip(s);
  assert.ok(B.formationInfo(s).every(d=>d.turns===0&&d.best));
  assert.equal(s.collection.title,3);
  s.paths.floor=80;assert.ok(!B.begin(G,s,0,4,0,true,0));assert.throws(()=>roundtrip(s));
});
test('万象进入变阵、结算返回、收藏与配装均可实际点击',()=>{
  const s=veteran();const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-journey');go(p,'x-go',8);p.click('formation',1);
  for(let j=0;j<12&&!p.state().bonds.raid.status;j++)p.step(2000);
  assert.equal(p.state().bonds.raid.status,1);
  p.click('finish');go(p,'collection');go(p,'previewDecor',0);go(p,'buyDecor',0);
  assert.equal(p.state().collection.view,0);go(p,'close');
  p.click('#nav-bag');go(p,'plans');go(p,'savePlan',0);go(p,'applyPlan',0);
  assert.deepEqual(p.state().plans[0].skills,s.active);
});
