'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const {G,role,ui,key}=require('./game-ui.cjs');
const C=G.Caravan;
const governs=p=>p.document.querySelector('#sheet .court');
const popup=p=>p.document.getElementById('popup');
const click=(p,k,id)=>p.click((popup(p).open?'#popup':'#sheet')+' [data-a="x-court'+k+'"]'+(id==null?'':'[data-id="'+id+'"]'));
const storeFor=s=>({[key]:G.packSave(JSON.stringify(s))});
function enter(s){
  const p=ui(storeFor(s));
  p.click('#nav-sect');p.click('#sheet .sectRealm');
  assert.ok(governs(p));
  return p;
}
function setup(home,rank=3){
  const s=role(80);
  s.clears.fill(1);
  if(home!=null){
    G.join(s,home);
    s.paths.rank[home]=rank;
  }
  return s;
}
function ship(s,gate=C.simple(s).gate){
  assert.ok(C.dispatch(s,gate,C.week(s)));
  assert.ok(C.finish(s,s.caravan.active.gate));
  s.clock+=604800000;
}

test('五宗经营 · 首通前不显示派车，散修可从宗门或万象进入，改选与取消不写进度',()=>{
  const p=ui(storeFor(role(36)));
  p.click('#nav-sect');
  assert.equal(p.document.querySelector('#sheet .sectRealm'),null);
  p.click('#nav-journey');p.click('#sheet [data-a=x-go][data-id="7"]');
  assert.equal(p.document.querySelector('#sheet [data-a=x-go][data-id="11"]'),null);
  const q=enter(setup());
  assert.match(governs(q).textContent,/散修/);
  assert.equal(governs(q).querySelectorAll('.courtVisit .courtLine').length,5);
  click(q,'Dispatch');
  assert.equal(popup(q).querySelectorAll('[data-a=x-courtPick]').length,7);
  for(let i=0;i<7;i++){
    click(q,'Pick',i);
    assert.ok(popup(q).textContent.includes(C.gates[i]));
    assert.ok(popup(q).textContent.includes(C.manifest(C.simple(q.state(),i).goods)));
  }
  q.click('#popup .cross');
  assert.ok(!q.state().caravan);
  q.click('#nav-journey');q.click('#sheet [data-a=x-go][data-id="7"]');q.click('#sheet [data-a=x-go][data-id="11"]');
  click(q,'Dispatch');click(q,'Pick',6);click(q,'Confirm');
  assert.equal(q.state().caravan.active.gate,6);
  assert.match(governs(q).textContent,/回雁驿 · 在途/);
  assert.equal(governs(q).querySelector('[data-a=x-courtDispatch]'),null);
});

test('五宗经营 · 三关页只给一次确认，留守自动生效；在途、线索及交付不必切到地图',()=>{
  const s=setup(2,5);
  ship(s,4);ship(s,3);
  for(const [k,i] of [['wish',6],['style',12],['guard',0],['fast',0],['sign',0]])assert.ok(C.manage(s,k,i));
  const p=enter(s),el=governs(p);
  assert.equal(el.querySelectorAll('.courtRoads>div').length,3);
  assert.equal(el.querySelectorAll('.courtRoads .held').length,2);
  assert.match(el.textContent,/天工堡 · 二级.*再占 1 关/s);
  assert.equal(el.querySelectorAll('[data-a^="sect-"],[data-a=atlas],.courtTabs').length,0);
  assert.doesNotMatch(el.textContent,/待议|公议|调货|借道|留守|联保|分舵|试推演|题匾|掌事/);
  assert.equal(el.querySelectorAll('.primary').length,1);
  click(p,'Dispatch');
  assert.match(popup(p).textContent,/本周推荐.*回雁驿.*60 分钟.*达成三关鼎盛/s);
  assert.equal(p.state().caravan.active,undefined);
  click(p,'Confirm');
  const order=p.state().caravan.active;
  assert.equal(order.gate,6);assert.equal(order.minutes,60);
  assert.match(governs(p).textContent,/回雁驿 · 在途/);
  p.step(C.clue);
  assert.match(governs(p).textContent,/沿途线索/);
  p.step(C.clue);
  const after=p.state();
  assert.equal(after.caravan.active,undefined);
  assert.match(governs(p).textContent,/三关鼎盛.*回雁驿 · 已送达/s);
  assert.equal(governs(p).querySelector('[data-a=x-courtDispatch]'),null);
  const expected=s.caravan.policies.map((x,i)=>i===2?{...x,guard:true}:x);
  assert.deepEqual(after.caravan.policies,expected);
  assert.equal(after.caravan.pinned,s.caravan.pinned);
});

test('五宗经营 · 跨周的确认不会占用下一周次数',()=>{
  const s=setup(1);s.clock=Date.parse('2026-12-27T23:59:59+08:00');
  const p=enter(s);
  click(p,'Dispatch');p.step(1500);click(p,'Confirm');
  assert.ok(!p.state().caravan?.active);
  click(p,'Dispatch');click(p,'Confirm');
  assert.ok(p.state().caravan.active);
});

test('五宗经营 · 五宗三关逐一核对，寻访旧闻预告失地，建筑与鼎盛纪念永久保留',()=>{
  for(let j=0;j<5;j++){
    const s=setup(j);
    for(let i=0;i<3;i++)ship(s);
    let p=enter(s);
    const roads=governs(p).querySelector('.courtRoads');
    for(const [k,ids] of C.sides.entries())assert.equal(roads.textContent.includes(C.gates[k]),ids.includes(j));
    assert.equal(roads.querySelectorAll('.held').length,3);
    assert.match(governs(p).textContent,/三关鼎盛/);
    click(p,'Feast',j);
    assert.match(popup(p).textContent,/三关鼎盛/);
    assert.equal(C.view(p.state()).stars,1<<j);
    p.click('#popup .cross');click(p,'Dispatch');
    assert.doesNotMatch(popup(p).textContent,/寻访旧闻/);
    ship(s);p=enter(s);click(p,'Dispatch');
    assert.match(popup(p).textContent,/维持三关鼎盛/);
    click(p,'Pick',7);
    const q=C.simple(s,7);
    assert.ok(popup(p).textContent.includes(C.gates[q.gate]));
    assert.match(popup(p).textContent,/交付后将失去.*鼎盛纪念保留/);
    click(p,'Confirm');
    const after=p.state();
    assert.deepEqual(after.caravan.active,q.order);
    assert.ok(C.finish(after,q.gate));
    p=enter(after);
    assert.ok(!C.view(p.state()).peaks[j]);
    assert.equal(C.view(p.state()).tiers[j],3);
    assert.match(governs(p).textContent,/重温盛会/);
    assert.doesNotMatch(governs(p).textContent,/待议|公议|undefined|NaN/);
  }
});

test('七关旧闻 · 重读全部结局、旧约、商路来信及盛会，无额外派车或进度变化',async()=>{
  const data=require('../atlas-data.js'),s=setup(2),window={},before=JSON.stringify(s);
  let book;
  const app=()=>window.YunJourney({G,read:()=>s,openView(){},popup:(title,body)=>{book=body}});
  vm.runInNewContext(fs.readFileSync(require.resolve('../journey.js'),'utf8'),{window});
  window.YunAtlasData=data;
  const j=app();j.jump(11);
  await j.handle('courtArchive');
  assert.match(book,/首趟商队送达/);
  assert.equal(JSON.stringify(s),before);
  for(let i=0;i<4;i++)ship(s);
  for(let n=0;n<36&&C.simple(s,7);n++)ship(s,7);
  assert.equal(C.simple(s,7),null);
  s.caravan.ends|=3<<24;
  const ledger=JSON.stringify(s);
  await j.handle('courtArchive');
  assert.match(book,/结局 24\/24.*来信 6\/6.*旧约 2/s);
  assert.match(book,/盛会 · 百工点名/);
  for(const name of C.links)assert.ok(book.includes(name));
  for(const t of data.tales)for(const [title] of t.ways)assert.ok(book.includes(title));
  for(const [title] of data.oldWays.slice(1))assert.ok(book.includes('旧约 · '+title));
  assert.ok(!book.includes('data-a='));
  assert.equal(JSON.stringify(s),ledger);
});
