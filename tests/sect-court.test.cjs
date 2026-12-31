'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {G,role,ui,key}=require('./game-ui.cjs');
const C=G.Caravan;
const governs=p=>p.document.querySelector('#sheet .court');
const action=(p,k,i)=>p.click('#sheet [data-a="'+k+'"][data-id="'+i+'"]');
const tab=(p,id)=>action(p,'x-courtTab',id);
function enter(store){
  const p=ui(store);
  p.click('#nav-sect');
  p.click('#sheet .sectRealm');
  assert.ok(governs(p));
  return p;
}
function setup(home,rank=3){
  const s=role(80);
  s.clears.fill(1);
  G.join(s,home);
  s.paths.rank[home]=rank;
  return s;
}
function ship(s,gate,route){
  assert.ok(C.accept(s,gate,route,C.week(s)));
  assert.ok(C.finish(s,gate));
  s.clock+=604800000;
}
const storeFor=s=>({[key]:G.packSave(JSON.stringify(s))});

test('五宗经营 · 宗门与万象均可进入，散修客访不写经营进度，首通前不可立愿',()=>{
  const s=role(36),p=ui(storeFor(s));
  p.click('#nav-sect');
  assert.equal(p.document.querySelector('#sheet .sectRealm'),null);
  s.clears.fill(1);
  const q=enter(storeFor(s));
  for(let i=0;i<5;i++){
    action(q,'x-courtHouse',i);
    const el=governs(q);
    assert.equal(el.querySelectorAll('.courtRoads button').length,3);
    assert.ok(el.textContent.includes(C.facilities[i]));
    for(const [g,ids] of C.sides.entries())
      assert.equal(el.querySelector('.courtRoads').textContent.includes(C.gates[g]),ids.includes(i));
  }
  for(const i of [1,2,3,0]){
    tab(q,i);
    assert.doesNotMatch(governs(q).textContent,/undefined|NaN|\[object Object\]/);
  }
  assert.ok(!q.state().caravan);
  q.click('#nav-journey');action(q,'x-go',7);action(q,'x-go',11);
  assert.ok(governs(q));
});

test('五宗经营 · 宗门职权、立愿、改堂和题匾保存在读档后的本宗，外门看不到越权操作',()=>{
  const s=setup(2,0);
  ship(s,4,0);ship(s,3,1);
  const store=storeFor(s),p=enter(store);
  tab(p,1);action(p,'sect-wish',6);
  assert.equal(C.view(p.state()).policies[2].wish,6);
  for(const k of ['guard','chief','sign','fast','post'])assert.ok(!governs(p).querySelector('[data-a="sect-'+k+'"]'));
  tab(p,2);action(p,'sect-style',12);
  const restored=G.restore(store[key]);
  assert.equal(restored.caravan.pinned,1<<4);
  restored.paths.rank[2]=4;
  const state=storeFor(restored),q=enter(state);
  tab(q,1);
  action(q,'sect-fast',1);action(q,'sect-guard',0);action(q,'sect-sign',0);
  const after=G.restore(state[key]);
  const records=C.view(after);
  assert.deepEqual(records.policies[2],{wish:6,fast:true,guard:false,sign:false,chief:-1,post:-1});
  assert.equal(records.policies[1].wish,-1);
  assert.equal(records.tiers[2],2);
  assert.equal(C.preview(after,6,0).order.minutes,60);
  assert.deepEqual(after.paths,restored.paths);
});

test('五宗经营 · 五宗逐一在第三关结算，鼎盛弹窗能重温，失去关旗保留建筑和纪念',()=>{
  for(let j=0;j<5;j++){
    const s=setup(j);
    const [a,b,c]=C.sides.flatMap((pair,k)=>pair.includes(j)?[k]:[]);
    for(const gate of [a,b,c])ship(s,gate,C.sides[gate].indexOf(j));
    let p=enter(storeFor(s));
    assert.match(governs(p).textContent,/三关鼎盛/);
    action(p,'x-courtFeast',j);
    assert.match(p.document.querySelector('#popup').textContent,/三关鼎盛/);
    assert.equal(C.view(p.state()).stars,1<<j);
    ship(s,C.sides.findIndex(ids=>!ids.includes(j)),0);
    p=enter(storeFor(s));
    assert.ok(!C.view(p.state()).peaks[j]);
    assert.equal(C.view(p.state()).tiers[j],2);
    assert.match(governs(p).textContent,/重温盛会/);
    tab(p,3);
    assert.match(governs(p).textContent,/待议/);
    action(p,'sect-case',2*j+1);
    assert.equal(C.view(p.state()).cases[0].choice,1);
    assert.match(governs(p).textContent,/已议/);
    assert.ok(governs(p).querySelector('[data-a="sect-case"]').disabled);
  }
});
