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
  p.click('#nav-party');p.click('duo');p.click('duo-zone',0);p.click('duo-edit',2);p.click('duo-main',4);
  p.document.querySelector('[data-fold=route]').setAttribute('open','');
  p.click('duo-route',1);assert.ok(p.document.querySelector('[data-fold=route][open]'));
  p.click('duo-done');
  p.click('duo-test');p.click('duo-skip');assert.equal(D.book(p.state()).serial,0);
  p.click('duo-back');p.click('duo-depart');
  const r=D.book(p.state()).recent[0];
  assert.equal(r.o.main,4);assert.equal(r.o.path,'safe');assert.ok(r.win);
  p=ui(storage);p.click('#nav-party');p.click('duo');p.click('duo-tab',3);p.click('duo-report',1);
  p.document.querySelector('[data-fold=copy]').setAttribute('open','');
  p.click('duo-copy',r.cards[0]);
  assert.ok(p.document.querySelector('[data-fold=copy][open] [data-a=y-duo-confirm]'));
  p.click('duo-confirm',r.cards[0]);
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
test('远征首屏列出十境，旧版自动保存的青竹林跟随最远，明确选择第一境则记住',()=>{
  const s=start(),plan=D.prepare(G,s,{zone:0});
  D.remember(s,plan);
  const old=D.book(s).plans.expedition;
  delete old.pick;
  assert.equal(old.z,0);assert.equal(D.prepare(G,s).z,9);
  old.z=4;assert.equal(D.prepare(G,s).z,4);
  old.z=0;
  const storage={[key]:JSON.stringify(s)};
  const enter=()=>{
    const p=ui(storage);p.click('#nav-party');p.click('duo');return p;
  };
  const names=p=>p.document.querySelector('.duoMaps .sel span')?.textContent;
  let p=enter();
  assert.equal(names(p),'太初雷狱');
  assert.equal(p.document.querySelectorAll('.duoMaps button').length,10);
  for(const z of [1,2,3,4,5,6,7,8,9,0]){
    p.click('duo-zone',z);
    assert.equal(names(p),G.zones[z].name);
    assert.ok(p.document.querySelector('.duoCover').textContent.includes(B.duoBosses[z].name));
    assert.ok(p.document.querySelector('[data-a=y-duo-depart]').textContent.includes(G.zones[z].name));
  }
  p.click('duo-tab',1);p.click('duo-tab',0);assert.equal(names(p),'青竹林');
  p=enter();assert.equal(names(p),'青竹林');
  p.click('duo-zone',7);p.click('duo-test');p.click('duo-skip');
  assert.match(p.document.querySelector('.duoCover').textContent,/葬星海/);
  p=enter();assert.equal(names(p),'葬星海');assert.equal(D.book(p.state()).serial,0);
  p.click('duo-farthest');p=enter();assert.equal(names(p),'太初雷狱');
  assert.equal(D.picked(p.state()),-1);
});
test('未开秘境不能选，自动选择随首通推进，已选地图不会被周题覆盖',()=>{
  const s=start();s.clears.fill(0);
  assert.equal(D.furthest(s),-1);assert.equal(D.selectZone(s,0),false);
  s.clears[0]=s.clears[1]=1;
  assert.equal(D.prepare(G,s).z,1);assert.equal(D.selectZone(s,9),false);
  D.remember(s,D.prepare(G,s));s.clears[2]=1;assert.equal(D.prepare(G,s).z,2);
  assert.ok(D.selectZone(s,1));s.clears[3]=1;
  assert.equal(D.prepare(G,s).z,1);assert.equal(D.furthest(s),3);
  const p=ui({[key]:JSON.stringify(s)});p.click('#nav-party');p.click('duo');
  assert.equal(p.document.querySelectorAll('.duoMaps button:disabled').length,6);
  p.click('duo-tab',3);p.click('duo-week',D.week(s));
  assert.equal(p.document.querySelector('.duoMaps'),null);
  assert.match(p.document.getElementById('sheet').textContent,/题图固定为/);
  p.click('duo-normal');
  assert.equal(p.document.querySelector('.duoMaps .sel span').textContent,'寒月洞');
  assert.equal(D.picked(p.state()),1);
});
test('低境速胜后可携同伴备战最远秘境，不会自动开战或变更奖励',()=>{
  const p=ui({[key]:JSON.stringify(start())});p.click('#nav-party');p.click('duo');
  p.click('duo-zone',0);p.click('duo-edit',1);p.click('duo-buddy',20);
  p.click('duo-edit',2);p.click('duo-main',4);p.click('duo-done');p.click('duo-depart');p.click('duo-skip');
  const before=D.book(p.state());assert.equal(before.serial,1);assert.equal(before.recent[0].o.id,20);
  p.click('duo-farther');
  assert.equal(p.document.querySelector('.duoMaps .sel span').textContent,'太初雷狱');
  assert.match(p.document.getElementById('sheet').textContent,/许青筠.*焰毒为主/s);
  const after=D.book(p.state());
  assert.equal(after.serial,1);assert.deepEqual(after.marks,before.marks);
});
test('首屏省去流派和行囊配置，试跑可直接转正式，再战重新计算，旧战报不能重复结算',()=>{
  const p=ui({[key]:JSON.stringify(start())}),q=sel=>p.document.querySelector(sel);
  p.click('#nav-party');p.click('duo');
  assert.equal(q('[data-a=y-duo-main],[data-a=y-duo-route],[data-a=y-duo-letter]'),null);
  assert.ok(q('.duoReady [data-a=y-duo-depart]:not(:disabled)'));
  p.click('duo-test');p.click('duo-skip');
  assert.equal(D.book(p.state()).serial,0);
  assert.match(q('[data-a=y-duo-again]').textContent,/正式出发/);
  p.click('duo-again');p.click('duo-skip');
  const first=D.book(p.state()).recent[0];
  assert.equal(first.serial,1);
  assert.match(q('[data-a=y-duo-again]').textContent,/再走一趟/);
  p.click('duo-again');p.click('duo-skip');
  const second=D.book(p.state()).recent[0];
  assert.equal(second.serial,2);
  assert.notEqual(first.o.seed,second.o.seed);
  for(const field of ['id','z','main','sub','path','plan'])assert.equal(second.o[field],first.o[field]);
  p.click('duo-back');p.click('duo-tab',3);p.click('duo-report',1);
  assert.equal(q('[data-a=y-duo-again]'),null);
  p.click('duo-play',1);p.click('duo-skip');
  assert.equal(D.book(p.state()).serial,2);
});
test('调整方案可切换四类设置，恢复推荐只改战术，仍用指定道友与秘境',()=>{
  const s=start();D.selectZone(s,7);
  const p=ui({[key]:JSON.stringify(s)});p.click('#nav-party');p.click('duo');
  p.click('duo-edit',1);p.click('duo-buddy',20);
  p.click('duo-edit',2);p.click('duo-main',4);
  p.click('duo-edit',3);p.click('duo-sub',1);p.click('duo-edit',4);
  assert.ok(p.document.querySelector('[data-a=y-duo-letter]'));
  p.click('duo-edit',5);assert.match(p.document.querySelector('#sheet').textContent,/携带一件/);
  p.click('duo-edit',2);p.click('duo-recommend');p.click('duo-done');
  const o=D.prepare(G,p.state());
  assert.deepEqual([o.id,o.z,o.main,o.sub,o.path,o.heal,o.risk],[20,7,2,3,'plan',60,80]);
  assert.equal(D.book(p.state()).serial,0);
});
test('关闭演出时连续轻触再战只结算一次，未开放秘境仍置灰',()=>{
  const s=start();s.reduced=true;s.clears.fill(0,2);
  const p=ui({[key]:JSON.stringify(s)});p.click('#nav-party');p.click('duo');
  assert.equal(p.document.querySelectorAll('.duoMaps button:disabled').length,8);
  p.click('duo-depart');assert.equal(D.book(p.state()).serial,1);
  p.step(500);p.click('duo-again');p.click('duo-again');
  assert.equal(D.book(p.state()).serial,2);
});

test('行卷逐招重放仅用原局数据，兼容旧行卷，拒绝损坏的阵位和血量',()=>{
  const s=start(),{entry,frames}=D.depart(G,s,{buddy:20,zone:0});
  const saved=copy(s),r=D.records(saved)[0],before=JSON.stringify(saved);
  const rounds=[];
  B.duoRun(G,s,{...entry.o,snapshot:JSON.parse(JSON.stringify(entry.snapshot))},rounds);
  frames.forEach((f,i)=>{
    const row=D.expandRound(G,r,f,i);
    if(!f.turn)return assert.equal(row,undefined);
    assert.equal(row.steps.length,rounds[i].steps.length);
    row.steps.forEach((a,j)=>{
      const source=rounds[i].steps[j];
      for(const key of ['slot','kind','damage','art','shieldLoss'])assert.equal(a[key],source[key]);
      for(const k of ['before','view']){
        assert.equal(a[k].hp,source[k].hp);
        assert.deepEqual(a[k].team.map(u=>[u.hp,u.guard]),source[k].team.map(u=>[u.hp,u.guard]));
      }
    });
  });
  assert.equal(JSON.stringify(saved),before);
  const step=r.history.actions[0][1],slot=step[1];
  step[1]=3;assert.throws(()=>copy(saved));step[1]=slot;
  step[9][0]=-1;assert.throws(()=>copy(saved));
  delete r.history.actions;
  const old=D.records(copy(saved))[0];
  assert.deepEqual(D.unpack(old.history),frames);
  assert.equal(D.expandRound(G,old,frames[0],0),undefined);
});
