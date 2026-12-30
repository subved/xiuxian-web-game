'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs');
const A=G.Atlas,M=60000,H=60*M;
function setup(){
  const s=role(80);s.clears.fill(1);
  for(let i=0;i<21;i++){
    G.Bonds.meet(s,i);
    Object.assign(s.bonds.people[i],{points:800,chapter:3});
  }
  return s;
}
const action=(s,k,n=0,c)=>A.handle(s,k,n,c);
const step=(s,ms)=>{s.clock+=ms;A.tick(s,ms)};
function walk(s,z){
  s.run={z};A.begin(s,z);A.clear(s,z);
}
function finish(s,z){
  s.run={z};
  for(let i=0;i<3&&A.progress(s,z)<100;i++)step(s,24*H);
  assert.equal(A.progress(s,z),100);
}
test('首邀只在同行整轮后兑现，和普通秘境共用时间但不占用掉落随机序列',()=>{
  const s=setup(),other=structuredClone(s);
  assert.equal(A.progress(s,0),20);
  assert.equal(A.valid(s),true);
  action(s,'join',20);
  for(const q of [s,other]){
    assert.equal(G.start(q,0),'');
    G.advance(q,q.clock+30000,()=>.3);
  }
  assert.equal(A.progress(s,0),35);
  assert.deepEqual(s.run.reward,other.run.reward);
  assert.deepEqual(s.paths,other.paths);
  assert.equal(A.progress(s,1),20);
  const copy=G.restore(JSON.stringify(s));assert.equal(A.valid(copy),true);
  walk(copy,1);assert.equal(A.progress(copy,1),20);
  A.begin(copy,2);action(copy,'join',0);A.clear(copy,2);
  assert.equal(copy.duo.atlas.people[0].walk,0);
  assert.equal(A.open(s,0,'hidden',20,0,true),true);
  assert.equal(A.open(s,0,'hidden',20,0,false),false);
});
test('十境寻踪，时间拆分与天候切换不改变记录，观察不算双人首胜',()=>{
  for(let z=0;z<10;z++){
    const s=setup();action(s,'join',z);s.run={z};
    step(s,30*M-1);assert.equal(A.progress(s,z),20);
    step(s,1);assert.equal(A.progress(s,z),30);
    const other=structuredClone(s);
    step(s,17*H);
    step(other,8*H+119);step(other,9*H-119);
    assert.deepEqual(s.duo,other.duo);
    finish(s,z);
    assert.equal(s.duo.atlas.maps[z].duo,false);
    assert.equal(A.claim(s,z,0),false);
    assert.ok(A.valid(s));
    const w=Array.from({length:12},(_,k)=>A.weather(z,Date.UTC(2026,11,28,16+2*k)).sky);
    for(let n=0;n<3;n++)assert.equal(w.filter(x=>x===n).length,4);
  }
});
test('隐首分开登记观察、试跑、单人和双人。勋章与残页互斥，累计仅三十份',()=>{
  const s=setup();action(s,'join',20);
  for(let z=0;z<10;z++){
    finish(s,z);
    const o={mode:'hidden',zone:z,buddy:20},r={win:true};
    A.settle(s,{...o,trial:true},r);A.settle(s,{...o,mode:'solo'},r);A.settle(s,o,{win:false});
    assert.equal(A.claim(s,z,1),false);
    assert.match(A.settle(s,o,r),/双人首胜.*勋章或专属残页 ×3/);
    assert.ok(A.claim(s,z,z%2));A.settle(s,o,r);
    assert.equal(A.claim(s,z,1-z%2),false);
    assert.equal(A.valid(s),true);
  }
  assert.ok(s.duo.atlas.maps.every(m=>m.duo&&m.claim));
  assert.equal(s.bonds.medals,15);assert.equal(s.bonds.shards,15);
});
test('随行心愿和独行联动，换人后可带一门所学，临行约定按知己阶段限量',()=>{
  const s=setup();action(s,'join',20);action(s,'person',20);
  walk(s,0);assert.equal(action(s,'wish',1),false);
  walk(s,1);assert.equal(action(s,'wish',1),true);
  assert.equal(A.wish(s,20),true);assert.ok(s.duo.training.people[20].wish);
  assert.equal(action(s,'wish',0),false);
  assert.equal(action(s,'vow',2),false);
  assert.equal(action(s,'vow',0),true);assert.equal(action(s,'vow',1),false);
  assert.equal(action(s,'borrow',0),true);
  finish(s,1);finish(s,2);
  assert.equal(action(s,'vow',1),true);assert.deepEqual(A.promises(s,20),[0,1]);
  action(s,'join',4);assert.equal(A.follow(s),4);assert.equal(s.duo.atlas.borrow,0);
  assert.ok(A.valid(s)&&G.Training.valid(s));
});
test('旧档只撤下开篓约定，已领的首胜奖励和待领的首胜奖励各自保留',()=>{
  const s=setup();action(s,'join',20);action(s,'person',20);
  walk(s,0);walk(s,1);assert.ok(action(s,'wish',1));
  for(const z of [0,1]){
    finish(s,z);A.settle(s,{mode:'hidden',zone:z,buddy:20},{win:true});
  }
  assert.ok(A.claim(s,0,0));
  s.run=null;s.duo.atlas.people[20].vows=[2,1];s.duo.atlas.people[0].vows=[2];
  assert.ok(A.valid(s));
  const loaded=G.restore(JSON.stringify(s));
  assert.deepEqual(A.promises(loaded,20),[1]);assert.deepEqual(loaded.duo.atlas.people[0].vows,[]);
  assert.deepEqual(G.restore(JSON.stringify(loaded)).duo,loaded.duo);
  assert.equal(A.claim(loaded,0,1),false);assert.ok(A.claim(loaded,1,1));
  assert.equal(A.claim(loaded,1,0),false);assert.deepEqual([loaded.bonds.medals,loaded.bonds.shards],[3,3]);
});
test('护送分支跟随道友，见闻不送陈设，正式三路独立登记',()=>{
  const s=setup();action(s,'join',20);
  for(const [j,id,z] of [[0,20,0],[1,11,3],[2,17,7]]){
    action(s,'story',j);assert.equal(action(s,'read',(j+2)%3),false);
    action(s,'read',j);assert.equal(s.duo.atlas.decor,j-1);
    finish(s,z);assert.equal(A.open(s,z,'escort',id,j),false);
    action(s,'listen',id);assert.equal(A.open(s,z,'escort',id,j),true);
    assert.equal(A.open(s,z,'escort',id,(j+2)%3),false);
    s.bonds.people[id].points=199;assert.equal(A.open(s,z,'escort',id,j),false);s.bonds.people[id].points=200;
    let opts;action(s,'guard',j,{go:(view,o)=>{assert.equal(view,'run');opts=o}});
    assert.ok(opts);A.settle(s,opts,{win:true});assert.equal(s.duo.atlas.decor,j);
    assert.ok(A.estate(s));assert.ok(A.valid(s));
  }
  assert.equal(s.duo.atlas.read,7);assert.equal(s.duo.atlas.escorted,7);
  assert.equal(s.bonds.medals+s.bonds.shards,0);
});
test('闲宠同一路线不占主角线索。出战宠不巡查，单次离线只推进二十四小时',()=>{
  const s=setup();s.run={z:0};s.paths.pets=[{},{},{},{}];s.paths.companion=3;
  assert.equal(action(s,'pet',3),false);
  for(const p of [0,1,2])assert.equal(action(s,'pet',p),true);
  assert.ok(action(s,'road',0));
  step(s,29*M);assert.equal(A.progress(s,0),20);assert.equal(A.progress(s,8),20);
  step(s,M);assert.equal(A.progress(s,0),30);assert.equal(A.progress(s,8),30);
  s.paths.companion=1;step(s,M);
  assert.ok(!s.duo.atlas.pets.includes(1));
  const other=structuredClone(s);
  A.tick(s,48*H);A.tick(other,24*H);assert.deepEqual(s.duo,other.duo);
});
test('真实地方志界面覆盖十境、二十一人、三种护送归途及首胜确认',()=>{
  const s=setup(),c={G};
  for(const k of ['tip','tray','card','row','bar','act','heading','thumb'])c[k]=(...args)=>args.join(' ');
  for(let j=0;j<5;j++){action(s,'tab',j);assert.ok(A.render(s,c).length>50)}
  for(let i=0;i<21;i++){action(s,'person',i);assert.match(A.render(s,c),new RegExp(G.Bonds.roster[i].name))}
  action(s,'join',20);
  for(let z=0;z<10;z++){
    finish(s,z);action(s,'map',z);
    A.settle(s,{mode:'hidden',zone:z,buddy:20},{win:true});
    const view=A.render(s,c);
    assert.match(view,new RegExp(A.book[z].boss));assert.match(view,/双人首胜/);
    assert.doesNotMatch(view,/秘宝|开光|还原/);
    action(s,'pick',0);assert.match(A.render(s,c),/确认领取/);
    assert.equal(action(s,'take',1),false);assert.equal(action(s,'take',0),true);
  }
  action(s,'tab',4);action(s,'dye',0);assert.match(A.petStyle(s,0),/hue-rotate/);
  assert.match(A.render(s,c),/渡口陈设.*衣橱与风物/);
  assert.doesNotMatch(A.render(s,c),/秘宝|开光/);
  action(s,'back');assert.match(A.render(s,c),/已首胜.*近日见闻.*双人首胜/);
  assert.doesNotMatch(A.render(s,c),/秘宝|开光/);
  for(let j=0;j<3;j++){
    action(s,'story',j);assert.match(A.render(s,c),/护送/);
    action(s,'read',j);assert.match(A.render(s,c),/回到渡口/);
  }
});
test('从历练进入地方志挑战隐首，领取后存档重载不再重复显示领取项',()=>{
  const {ui,key}=require('./game-ui.cjs');
  const s=setup();action(s,'join',20);finish(s,0);s.run=null;
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-zones');p.click('duo',2);p.click('duo-atlas-map',0);
  p.click('duo-atlas-boss',3);p.click('duo-depart');p.click('duo-skip');p.click('duo-back');
  p.click('duo-atlas-pick',1);p.click('duo-atlas-take',1);
  const after=G.restore(JSON.stringify(p.state()));
  assert.equal(after.bonds.shards,s.bonds.shards+3);assert.equal(after.bonds.medals,s.bonds.medals);
  assert.equal(A.claim(after,0,0),false);assert.equal(after.duo.atlas.maps[0].claim,2);
  assert.equal(p.document.querySelector('[data-a=y-duo-atlas-pick]'),null);
  p.click('#sheet .partyBack');
  assert.equal(p.document.querySelector('#sheet h2').textContent,'历练');
  assert.equal(p.document.querySelector('#nav-zones').getAttribute('aria-current'),'true');
});
test('追猎按当前随行和重游地点收录稀有，指定优先，集齐后重复追猎不改档',()=>{
  const s=setup(),z=2,id=3;
  action(s,'join',id);action(s,'map',z);
  s.clears[0]=0;
  const before=structuredClone(s);
  for(const args of [[0,id,1],[z,20,1],[10,id,2],[z,id,NaN]])assert.equal(A.hunt(s,...args),-1);
  assert.deepEqual(s,before);
  s.clears[0]=1;
  const t=s.clock-10;
  assert.equal(A.hunt(s,z,id,2,t),0);
  const a=s.duo.atlas,m=a.maps[z];
  assert.deepEqual(a.news[0],[z,0,t]);assert.equal(a.people[id].visit,1<<z);
  assert.ok(action(s,'target',3));
  assert.equal(A.hunt(s,z,id,0),3);assert.equal(m.focus,-1);
  const copy=structuredClone(s);
  for(const seed of [-5,53])assert.equal(A.hunt(s,z,id,seed),A.hunt(copy,z,id,seed));
  assert.equal(m.found,15);assert.ok(A.open(s,z,'hidden',id,0));
  assert.equal(A.hunt(s,z,id,5),1);assert.deepEqual(s,copy);
  assert.ok(A.valid(G.restore(JSON.stringify(s))));
});
test('一键巡查优先手选闲宠，自动匹配有效路线，跳过协战灵宠与主角当前线索',()=>{
  const s=setup();s.paths.pets=[{},{},{},{}];s.paths.companion=1;
  assert.ok(action(s,'patrol',0));
  assert.deepEqual(s.duo.atlas.pets,[0,2,3]);assert.equal(s.duo.atlas.road,0);
  assert.equal(action(s,'patrol',1),false);
  assert.ok(action(s,'recall'));assert.ok(action(s,'pet',3));
  s.clears.fill(0);s.clears[0]=1;s.run={z:0};
  assert.equal(action(s,'patrol',0),false);
  s.run=null;assert.ok(action(s,'patrol',0));assert.deepEqual(s.duo.atlas.pets,[3]);
  assert.ok(A.valid(s));
});
