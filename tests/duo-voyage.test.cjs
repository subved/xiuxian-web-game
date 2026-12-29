'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs'),D=G.Voyage,B=G.Bonds,T=G.Training;
function start(){
  const s=role(80);G.join(s,0);s.clears.fill(1);
  for(const id of [0,8,20]){
    B.meet(s,id);Object.assign(s.bonds.people[id],{points:800,chapter:3,gear:10});
  }
  return s;
}
const copy=s=>G.restore(JSON.stringify(s));
test('旧存档不会自动出发，寒月洞、好感与章节条件缺一不可',()=>{
  const s=start(),before=JSON.stringify(s);s.clears[1]=0;
  assert.match(D.depart(G,s,{id:0}).error,/寒月洞/);
  s.clears[1]=1;s.bonds.people[8].points=199;
  assert.match(D.depart(G,s,{buddy:8}).error,/200/);
  s.bonds.people[8].points=800;s.bonds.people[8].chapter=2;
  assert.match(D.depart(G,s,{buddy:8}).error,/第三章/);
  assert.equal(G.restore(before).duo,undefined);
  assert.equal(s.duo,undefined);
});
test('同种子免费试跑、冻结阵容对照与重载回放不会消耗次数或写入神兵事迹',()=>{
  const s=start(),o={buddy:20,zone:0,main:6},before=JSON.stringify(s);
  const trial=D.depart(G,s,o,true);
  assert.equal(JSON.stringify(s),before);
  const {entry:r,frames}=D.depart(G,s,o);
  assert.ok(r.win);
  assert.deepEqual(frames,trial.frames);
  assert.deepEqual(D.unpack(copy(s).duo.voyages.recent[0].history),frames);
  assert.deepEqual([...new Set(frames.map(f=>f.node))],[1,2,3,4,5,6,7,8,9,10]);
  assert.equal(s.duo.training.people[20].win,true);
  assert.equal(s.duo.voyages.marks[0].first,20);
  const controls=JSON.parse(before);delete controls.duo;
  const after=JSON.parse(JSON.stringify(s));delete after.duo;
  assert.deepEqual(after,controls);
  s.bonds.people[20].gear=1;
  const frozen=JSON.stringify(s);
  for(const choice of ['route','hold','heal','current']){
    const other=D.compare(G,s,r,choice);
    assert.ok(other.trial);assert.equal(other.entry.o.seed,r.o.seed);
    if(choice==='current')assert.notEqual(other.frames[0].max[1],frames[0].max[1]);
    else assert.deepEqual(other.frames[0].max,frames[0].max);
    if(choice==='route')assert.notEqual(other.entry.risk,r.risk);
  }
  assert.equal(JSON.stringify(s),frozen);
});
test('每境只留一个收藏，近三趟滚动，拓印必须来自正式通关的普通机缘',()=>{
  let s=start();const first=D.depart(G,s,{id:8,z:0}).entry;
  assert.equal(D.pin(s,first.serial),true);assert.equal(D.imprint(s,first.serial,33),false);
  assert.equal(D.imprint(s,first.serial,first.cards[0]),true);
  assert.equal(D.prepare(G,s,{imprint:first.cards[0]}).imprint,first.cards[0]);
  for(let i=0;i<7;i++){
    D.depart(G,s,{id:0,z:1,main:i});s=copy(s);
  }
  assert.equal(D.records(s).length,4);
  assert.equal(D.book(s).recent.length,3);
  assert.equal(D.book(s).saved[0].serial,1);
  assert.ok(Buffer.byteLength(JSON.stringify(s))<153600);
  assert.equal(D.imprint(s,3,first.cards[0]),false);
  s.duo.voyages.recent[0].history.rows[0][0]=500;
  assert.throws(()=>copy(s));
});
test('出发时不改变挂机随机源，单人试招与双人护送分别校验资格',()=>{
  const s=start();
  assert.ok(D.depart(G,s,{id:0,mode:'hidden',z:0},true).error);
  assert.ok(D.depart(G,s,{id:20,mode:'escort',z:0,route:0}).error);
  G.Atlas.handle(s,'join',20);G.Atlas.begin(s,0);G.Atlas.clear(s,0);
  const before=JSON.stringify(s);
  const solo=D.depart(G,s,{mode:'solo',z:0},true);
  assert.equal(solo.frames[0].hp.length,1);
  assert.equal(JSON.stringify(s),before);
  assert.ok(D.depart(G,s,{mode:'solo',z:0}).error);
  G.start(s,0);const orig=copy(s);D.depart(G,s,{buddy:20,zone:0});
  for(const state of [orig,s])G.advance(state,state.clock+45000,()=>.42);
  assert.deepEqual(orig.run,s.run);
  assert.deepEqual(orig.bag,s.bag);
});
test('固定周题重复试跑不改最佳。下一周沿用旧种子只能试跑',()=>{
  const s=start(),w=D.week(s);
  const a=D.prepare(G,s,{id:20,week:w}),x=D.depart(G,s,a).entry;
  assert.equal(x.o.z,D.weeklyZone(w));
  assert.equal(D.prepare(G,s,{week:w}).seed,x.o.seed);
  const before=JSON.stringify(s);
  D.depart(G,s,{id:0,week:w},true);
  assert.equal(JSON.stringify(s),before);
  s.clock+=7*86400000;
  assert.ok(D.depart(G,s,a).error);
  assert.equal(D.depart(G,s,a,true).entry.o.seed,x.o.seed);
});
test('组队入口可调预设，重载跳过演出不重复结算，行卷主动拓印及回看',()=>{
  const storage={[key]:JSON.stringify(start())};
  let p=ui(storage);
  p.click('#nav-party');p.click('duo');p.click('duo-main',4);
  p.click('duo-edit',2);p.click('duo-route',1);p.click('duo-done');
  p.click('duo-test');p.click('duo-skip');assert.equal(D.book(p.state()).serial,0);
  p.click('duo-back');p.click('duo-depart');
  const r=D.book(p.state()).recent[0];
  assert.equal(r.o.main,4);assert.equal(r.o.path,'safe');assert.ok(r.win);
  p=ui(storage);p.click('#nav-party');p.click('duo');p.click('duo-tab',3);p.click('duo-report',1);
  p.click('duo-copy',r.cards[0]);p.click('duo-confirm',r.cards[0]);
  assert.equal(D.book(p.state()).prints[0],r.cards[0]);
  p.click('duo-play',1);p.step(500);p.click('duo-skip');
  assert.equal(D.book(p.state()).serial,1);
  assert.equal(D.book(p.state()).marks[0].count,1);
});
test('存档写入失败不得保留首胜、神兵事迹或战报',()=>{
  let ok=true;const storage={[key]:JSON.stringify(start())};
  const p=ui(storage,()=>ok);
  p.click('#nav-party');p.click('duo');
  ok=false;p.click('duo-depart');ok=true;p.click('duo-tab',3);
  assert.equal(D.book(p.state()).serial,0);
  assert.equal(T.weapon(p.state(),0).stage,2);
  assert.equal(p.document.querySelector('[data-a=y-duo-report]'),null);
});
