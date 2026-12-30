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
test('每境只留一个收藏，近三趟滚动，无需从手牌中额外选取',()=>{
  let s=start();const first=D.depart(G,s,{id:8,z:0}).entry;
  assert.equal(D.pin(s,first.serial),true);
  assert.equal('prints' in D.book(s),false);
  assert.equal(D.imprint,undefined);
  for(let i=0;i<7;i++){
    D.depart(G,s,{id:0,z:1,main:i});s=copy(s);
  }
  assert.equal(D.records(s).length,4);
  assert.equal(D.book(s).recent.length,3);
  assert.equal(D.book(s).saved[0].serial,1);
  assert.ok(Buffer.byteLength(JSON.stringify(s))<153600);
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
test('历练自动结算后重载，收藏与回放不重新出发',()=>{
  const s=start();G.Atlas.handle(s,'join',20);G.start(s,0);
  G.TravelLog.tick(s,3600000);
  const storage={[key]:JSON.stringify(s)};
  const p=ui(storage);p.click('#nav-zones');p.click('duo',3);p.click('duo-report',1);
  assert.equal(p.document.querySelector('[data-fold=copy],[data-a=y-duo-confirm]'),null);
  assert.doesNotMatch(p.document.getElementById('sheet').textContent,/拓印|秘宝|密函|素装/);
  p.click('duo-pin');
  assert.equal(D.book(p.state()).saved[0].serial,1);
  p.click('duo-play',1);p.step(500);p.click('duo-skip');
  assert.equal(D.book(p.state()).serial,1);
  assert.equal(D.book(p.state()).marks[0].count,1);
});
test('存档写入失败不得保留首胜、神兵事迹或战报',()=>{
  const s=start();G.Atlas.handle(s,'join',20);
  for(let i=0;i<4;i++)G.Atlas.hunt(s,0,20,i);
  let ok=true;const storage={[key]:JSON.stringify(s)};
  const p=ui(storage,()=>ok);p.click('#nav-zones');p.click('duo',2);
  p.click('duo-atlas-map',0);p.click('duo-atlas-boss',3);
  ok=false;p.click('duo-depart');ok=true;p.click('duo-back');p.click('duo-tab',3);
  assert.equal(D.book(p.state()).serial,0);
  assert.equal(T.weapon(p.state(),0).stage,2);
  assert.equal(p.document.querySelector('[data-a=y-duo-report]'),null);
});
test('旧方案保留自由选图记录，自动远征使用当前挂机地图和道友',()=>{
  const s=start();D.remember(s,D.prepare(G,s,{zone:0,buddy:0,preset:3}));D.selectZone(s,0);
  const old=JSON.stringify(D.book(s).plans);
  G.Atlas.handle(s,'join',20);G.start(s,1);G.TravelLog.tick(s,3600000);
  const {o}=D.book(s).recent[0];
  assert.deepEqual([o.id,o.preset,o.z,o.main],[20,1,1,7]);
  assert.equal(JSON.stringify(D.book(s).plans),old);
  assert.equal(D.picked(s),0);
});
test('未开秘境不能选，自动选择随首通推进，已选地图不会被周题覆盖',()=>{
  const s=start();s.clears.fill(0);
  assert.equal(D.furthest(s),-1);assert.equal(D.selectZone(s,0),false);
  s.clears[0]=s.clears[1]=1;
  assert.equal(D.prepare(G,s).z,1);assert.equal(D.selectZone(s,9),false);
  D.remember(s,D.prepare(G,s));s.clears[2]=1;assert.equal(D.prepare(G,s).z,2);
  assert.ok(D.selectZone(s,1));s.clears[3]=1;
  assert.equal(D.prepare(G,s).z,1);assert.equal(D.furthest(s),3);
  D.depart(G,s,{week:D.week(s)},true);
  assert.equal(D.picked(s),1);
});
test('十境搭配只需选打法，旧携带字段不改变种子、取牌或战果',()=>{
  const s=start();s.paths.companion=-1;
  const fresh=D.prepare(G,s,{zone:1});
  assert.deepEqual([fresh.preset,fresh.main,fresh.plan],[1,7,5]);
  assert.equal(D.prepare(G,s,{zone:8}).main,1);
  s.paths.companion=0;D.selectZone(s,1);
  const before=JSON.stringify(s);
  const retired={letter:5,fork:1,imprint:17,challenge:1,relics:[{id:4,slot:0,node:1}]};
  for(const [zone,main] of [0,7,4,3,7,1,4,2,6,2].entries()){
    const o=D.prepare(G,s,{...fresh,zone});
    assert.equal(o.main,main);
    assert.deepEqual(o,D.prepare(G,s,o));
    assert.deepEqual(D.prepare(G,s,{...retired,zone}),D.prepare(G,s,{zone}));
    for(const field of ['letter','fork','imprint','relics'])assert.ok(!(field in o));
  }
  for(const preset of [1,2,3]){
    const options={zone:0,buddy:20,preset};
    assert.deepEqual(D.depart(G,s,{...options,...retired},true),D.depart(G,s,options,true));
  }
  assert.equal(D.prepare(G,s,{mode:'solo'}).preset,0);
  assert.equal(JSON.stringify(s),before);
});
test('旧档清除三种携带物和两枚旧印，保留手调备份、收藏、神兵与旧局回放，不重复结算',()=>{
  const s=start();D.selectZone(s,0);
  const {entry:r,frames}=D.depart(G,s,{buddy:20,main:4,sub:2,heal:40});
  const b=D.book(s),m=b.marks[0];
  const retired={letter:5,imprint:17,fork:1,relics:[{id:4,slot:0,node:1}],challenge:1};
  b.prints=[17];m.seals=63;
  r.v=42;r.note='行卷初成 · 可从手牌中选一张拓印。许青筠已记下神兵远征事迹';
  Object.assign(r.o,retired,{promises:[2,1]});D.pin(s,r.serial);
  D.remember(s,D.prepare(G,s,{preset:2}));
  Object.assign(b.plans.expedition,retired);Object.assign(b.plans.expedition.manual,retired);
  for(const raw of [JSON.stringify(s),G.packSave(JSON.stringify(s))]){
    const n=G.restore(raw),v=D.book(n),plan=v.plans.expedition;
    assert.equal('prints' in v,false);
    assert.equal(v.marks[0].seals,1|4|16|32);
    assert.equal(v.marks[0].first,20);assert.equal(v.serial,1);
    assert.equal(n.duo.training.people[20].win,true);
    for(const record of [v.recent[0],v.saved[0]]){
      assert.deepEqual(D.unpack(record.history),frames);
      assert.deepEqual(record.o.promises,[1]);assert.match(record.note,/神兵/);
      assert.doesNotMatch(record.note,/拓印/);
      assert.match(D.compare(G,n,record,'route').error,/仅供回看/);
    }
    for(const o of [plan,plan.manual,v.recent[0].o,v.saved[0].o]){
      for(const field of ['letter','fork','imprint','relics'])assert.ok(!(field in o));
      assert.equal(o.challenge,0);
    }
    const manual=D.custom(n,D.prepare(G,n));
    assert.deepEqual([manual.id,manual.main,manual.sub,manual.heal],[20,4,2,40]);
    assert.deepEqual(copy(n).duo,n.duo);
    const p=ui({[key]:raw});p.click('#nav-zones');p.click('duo',3);
    const sheet=p.document.getElementById('sheet');
    assert.doesNotMatch(sheet.textContent,/无秘宝|素装|拓印/);assert.match(sheet.textContent,/轻舟.*故人/);
    p.click('duo-report',1);
    assert.equal(sheet.querySelector('[data-fold=compare]'),null);
    p.click('duo-play',1);p.click('duo-skip');assert.equal(D.book(p.state()).serial,1);
  }
  b.prints=[33];assert.throws(()=>copy(s),/十境同游记录无效/);
});
test('自由同行不再因未带物品留印，轻舟和故人保留原印位和故人限制',()=>{
  const s=start();D.selectZone(s,0);
  D.depart(G,s,{buddy:20,challenge:1});
  const mark=D.book(s).marks[0];
  assert.equal(mark.seals&~4,1);
  assert.match(D.depart(G,s,{buddy:8,challenge:3}).error,/故人/);
  for(const challenge of [2,3]){
    const r=D.depart(G,s,{buddy:20,challenge}).entry;
    assert.equal(r.o.challenge,challenge);assert.equal(r.o.light,challenge===2);
    assert.ok(r.win);assert.ok(mark.seals&(4<<challenge));
  }
  assert.equal(mark.seals&(2|8),0);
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
