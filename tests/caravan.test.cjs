'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {G,role}=require('./game-ui.cjs'),C=G.Caravan,B=G.Bonds;
const D=require(path.resolve(process.env.GAME_DIST||'.','atlas-data.js'));
const minute=60000,hour=60*minute,week=168*hour;
const save=s=>G.restore(G.packSave(JSON.stringify(s)));
function player(){
  const s=role(80);
  s.clears.fill(1);
  return s;
}
function send(s,k,r=0){
  assert.ok(C.accept(s,k,r,C.week(s)));
}
const advance=(s,ms,offline=false)=>G.advance(s,s.clock+ms,()=>.42,{offline});
test('七关 · 首通前只读，旧存档、确认时换周、重复确认、转宗与读档',()=>{
  const s=role();
  assert.equal(C.accept(s,4,0,C.week(s)),false);
  const raw=JSON.stringify(s);assert.equal(G.restore(raw).caravan,undefined);
  D.dispatches(G,s,D.outings(G,s).zones);
  assert.equal(JSON.stringify(s),raw);
  s.clears[0]=1;
  const stamp=C.week(s);s.clock+=week;
  for(const [gate,route,w] of [[4,1,stamp],[7,0,stamp+1],[2,3,stamp+1],[-1,0,stamp+1]])
    assert.equal(C.accept(s,gate,route,w),false);
  send(s,4);assert.equal(C.accept(s,3,0,C.week(s)),false);
  G.join(s,0);G.join(s,1);
  const original=s.caravan.active;
  assert.equal(original.gate,4);assert.equal(original.route,0);assert.equal(original.ms,0);
  assert.equal(original.week,stamp+1);assert.deepEqual(save(s).caravan.active,original);
  for(const edit of [{gate:7},{ms:-1},{ms:C.deadline},{route:3},{week:null}]){
    const bad=structuredClone(s);Object.assign(bad.caravan.active,edit);
    assert.throws(()=>G.restore(JSON.stringify(bad)),/七关/);
  }
});
test('七关 · 24 种选择等值，只有物资入账，六种商路可逆序，不同关口才连线',()=>{
  const s=player(),all=new Set(),ids=[];
  for(const [gate,pair] of C.sides.entries()){
    const t=D.tales[gate],site=D.sites['g'+gate];
    assert.equal(site.name,C.gates[gate]);assert.deepEqual(site.sides,pair);
    ids.push(t.i,t.j,D.witness[gate][0]);assert.equal(D.conversations[gate].length,2);
    const count=gate===6?6:3;
    assert.equal(t.ways.length,count);
    for(let route=0;route<count;route++){
      const o={gate,route},goods=C.cargo(o);
      const owners=gate===6?[[2,2],[3,3],[4,4],[2,3],[2,4],[3,4]][route]:route===2?pair:[pair[route],pair[route]];
      assert.deepEqual(C.pair(o),owners);
      assert.equal(C.school(o),owners[0]===owners[1]?owners[0]:5);
      const value=(goods.iron||0)*5/6+(goods.herbs||0)*.3+(goods.sand||0)*1.5+(goods.stones||0)/20;
      assert.equal(value,30);assert.ok(C.gates[t.ways[route][3]]);
      const before=structuredClone(s);
      send(s,gate,route);assert.ok(!C.finish(s,(gate+1)%7));assert.ok(C.finish(s,gate));
      for(const key of ['iron','herbs','sand'])assert.equal(s.paths[key]-before.paths[key],goods[key]||0);
      assert.equal(s.stones-before.stones,goods.stones||0);
      assert.deepEqual(s.paths.rank,before.paths.rank);assert.deepEqual(s.paths.merit,before.paths.merit);
      assert.equal(C.link(o,o),-1);
      for(const prev of s.caravan.recent.slice(1)){
        assert.equal(C.link(o,prev),C.link(prev,o));
      }
      s.clock+=week;
    }
  }
  assert.deepEqual(ids.sort((a,b)=>a-b),Array.from({length:21},(_,i)=>i));
  assert.equal(save(s).caravan.ends,2**24-1);assert.equal(s.caravan.recent.length,2);
  for(let i=0;i<6;i++){
    const routes=C.sides.flatMap((p,gate)=>i===5||p.includes(i)?[{gate,route:i===5?p.length:p.indexOf(i)}]:[]);
    const [a,b]=routes;
    assert.ok(a&&b);assert.equal(C.link(a,b),i);assert.equal(C.link(b,a),i);
    for(const o of [a,b]){send(s,o.gate,o.route);C.finish(s,o.gate);s.clock+=week}
    assert.ok(s.caravan.links&(1<<i));all.add(D.letters[i]);
  }
  assert.equal(all.size,6);assert.equal(save(s).caravan.links,63);
});
test('七关 · 有效挂机按实际时间，跨周在途与新周各一单，离线多周不补领',()=>{
  let s=player();
  s.clock=Date.parse('2026-12-27T23:40:00+08:00');
  G.setSpeed(s,3);send(s,4);
  advance(s,29*minute);assert.equal(s.caravan.active.ms,29*minute);assert.ok(!C.available(s));
  s=save(s);advance(s,minute);assert.equal(s.caravan.active.ms,C.clue);
  advance(s,60*minute-1,true);assert.ok(s.caravan.active);
  const ore=s.paths.iron;
  advance(s,1,true);assert.equal(C.recent(s).fast,false);assert.equal(s.paths.iron,ore+24);
  assert.equal(C.finish(s,4),false);assert.ok(C.available(s));
  send(s,3,1);C.finish(s,3);
  assert.deepEqual(s.caravan.recent.map(x=>x.gate),[3,4]);
  assert.equal(s.caravan.links,4);assert.equal(C.links[2],'失踪匠人');
  s=save(s);assert.equal(C.available(s),false);s.clock-=week;assert.equal(C.available(s),false);
  advance(s,9*week,true);send(s,0,2);advance(s,30*hour,true);
  assert.equal(C.recent(s).gate,0);assert.equal(C.available(s),false);
  assert.equal(save(s).caravan.links,4);
});
test('七关 · 重游首领、传书回复、炼丹、炼器均须正式成功，浏览或失败不结算',()=>{
  for(const z of [0,1]){
    const s=player();G.join(s,0);G.learn(s,0);
    send(s,z?0:6);assert.equal(G.start(s,z),'');assert.ok(s.caravan.active);
    advance(s,minute);assert.ok(C.recent(s).fast);
  }
  const w=player();G.join(w,0);G.learn(w,0);
  send(w,1);G.Wild.tick(w,hour/2,0);assert.ok(w.caravan.active);
  G.Wild.act(w,'go',0);assert.ok(C.recent(w).fast);
  const a=player();send(a,2);a.paths.herbs=0;
  assert.ok(G.craft(a,0));assert.ok(a.caravan.active);a.paths.herbs=50;
  assert.equal(G.craft(a,0),'');assert.ok(C.recent(a).fast);
  const b=player();send(b,3);G.X.act(b,'smith',0);assert.ok(b.caravan.active);
  Object.assign(b.paths,{iron:700,sand:100});b.paths.build[3]=10;b.paths.cores[0]=2;
  assert.match(G.X.act(b,'smith',0,()=>.8),/炼成/);assert.ok(C.recent(b).fast);
});
test('七关 · 守城战报只算一次，远征试跑与正式出发分离',()=>{
  const s=player();G.join(s,0);G.learn(s,0);
  for(const id of [4,5,0,1]){
    B.meet(s,id);Object.assign(s.bonds.people[id],{points:500,chapter:3,lv:80,skill:2,gear:2});B.join(s,id);
  }
  send(s,4);assert.ok(B.wallStart(G,s,0,[0,1]));assert.ok(C.recent(s).fast);
  const ledger=structuredClone(s.caravan);
  B.wallFinish(s);assert.deepEqual(save(s).caravan,ledger);
  const p=player();G.join(p,0);B.meet(p,20);Object.assign(p.bonds.people[20],{points:800,chapter:3,gear:10});
  send(p,5);const opts={buddy:20,zone:0,main:6};
  G.Voyage.depart(G,p,opts,true);assert.ok(p.caravan.active);
  // A passing rare beast uses the same engine, but is not an expedition.
  G.Atlas.handle(p,'join',20);assert.equal(G.start(p,0),'');
  assert.ok(G.Voyage.depart(G,p,{...opts,mode:'expedition',encounter:'hunt',variant:1},false,true).entry);
  assert.ok(save(p).caravan.active);G.retreat(p);
  assert.ok(G.Voyage.depart(G,p,opts).entry);assert.ok(C.recent(p).fast);
});
test('七关 · 两人实际停留交集，离开后 72 小时留信，地方消息在北京时间 06/18 点切换',()=>{
  const s=player(),time=Date.parse('2027-01-03T11:42:51+08:00'),end=Date.parse('2027-01-03T11:51:26+08:00');
  assert.equal(D.encounter(s,3,time),'anonymous');
  for(const id of [4,9])B.meet(s,id);
  assert.notEqual(D.encounter(s,3,time-1),'here');assert.equal(D.encounter(s,3,time),'here');
  assert.equal(D.encounter(s,3,end-1),'here');assert.equal(D.encounter(s,3,end),'letter');
  // They meet again before the first letter expires. The newer letter remains.
  assert.equal(D.encounter(s,3,end+72*hour),'letter');
  for(const id of [2,3])B.meet(s,id);
  const expires=Date.parse('2027-01-01T15:17:09+08:00')+72*hour;
  assert.equal(D.encounter(s,2,expires-1),'letter');assert.equal(D.encounter(s,2,expires),'relay');
  const start=Date.parse('2026-12-30T06:00:00+08:00'),titles=new Set();
  const news=when=>{s.clock=when;return D.rumor(G,s,D.outings(G,s).zones)};
  for(let i=0;i<6;i++){
    const t=start+i*12*hour,n=news(t);titles.add(n.title);
    assert.ok(D.sites[n.place]);assert.notEqual(news(t-1).title,n.title);
    assert.equal(n.next,i%2?'06:00':'18:00');
  }
  assert.equal(titles.size,6);
});

function disciple(home=2,rank=3){
  const s=player();
  G.join(s,home);s.paths.rank[home]=rank;
  return s;
}
function deliverSimple(s,choice=C.simple(s).gate){
  const q=C.simple(s,choice),stamp=C.week(s);
  assert.ok(C.dispatch(s,choice,stamp));
  assert.deepEqual(s.caravan.active,q.order);
  assert.ok(C.valid(s));
  assert.ok(C.finish(s,q.gate));
  assert.deepEqual(C.view(s),q.after);
  assert.ok(C.valid(s));
  s.clock+=week;
  return q;
}
test('简易派车 · 浏览不写档，先验首通、周次、目的地，再扣每周唯一名额',()=>{
  const s=role(),stamp=C.week(s),start=structuredClone(s);
  const q=C.simple(s);
  assert.ok(q);assert.ok(!C.dispatch(s,q.gate,stamp));
  assert.deepEqual(s,start);
  s.clears[0]=1;
  for(const choice of [null,-1,.5,'2',7,8,Infinity]){
    assert.equal(C.simple(s,choice),null);
    assert.equal(C.dispatch(s,choice,stamp),false);
  }
  assert.ok(!C.dispatch(s,undefined,stamp));
  assert.ok(!C.dispatch(s,q.gate,stamp,{swap:2}));
  s.clock+=week;
  assert.ok(!C.dispatch(s,q.gate,stamp));
  assert.equal(s.caravan,undefined);
  assert.ok(C.dispatch(s,q.gate,stamp+1));
  assert.ok(!C.dispatch(s,q.gate,stamp+1));
  s.clock+=week;
  assert.ok(!C.dispatch(s,1,stamp+2));
  assert.ok(C.finish(s,q.gate));
  assert.ok(C.dispatch(s,1,stamp+2));
  assert.ok(C.finish(s,1));
  assert.ok(!C.dispatch(s,0,stamp+2));
  assert.deepEqual(save(s).caravan,s.caravan);
});
test('简易派车 · 五宗自动补齐三关并维持鼎盛，旧档关闭留守也能恢复，四单不再下发公议',()=>{
  for(let h=0;h<5;h++){
    let s=disciple(h),visited=new Set();
    for(let i=0;i<8;i++){
      if(i===2)assert.ok(C.manage(s,'guard',0));
      const raw=structuredClone(s),q=C.simple(s);
      assert.deepEqual(s,raw);
      assert.deepEqual(q,C.simple(s,q.gate));
      assert.equal(C.school(q),h);assert.ok(C.sides[q.gate].includes(h));
      if(i<3)assert.ok(!visited.has(q.gate));
      visited.add(q.gate);
      assert.equal(q.order.minutes??90,i?60:90);
      assert.deepEqual(q.goods,C.cargo(q.order));
      assert.ok(C.dispatch(s,q.gate,C.week(s)));
      s=save(s);
      assert.deepEqual(s.caravan.active,q.order);
      C.tick(s,(q.order.minutes??90)*minute-1);
      assert.ok(s.caravan.active);C.tick(s,1);
      const v=C.view(s);
      assert.deepEqual(v,q.after);
      assert.equal(v.counts[h],Math.min(i+1,3));
      assert.equal(v.tiers[h],[1,2,2,3,3,3,3,3][i]);
      assert.equal(v.markets[h],i>=1);
      assert.equal(v.peaks[h],i>=2);
      assert.equal(v.stars,i>=2?1<<h:0);
      assert.deepEqual(v.cases,[]);
      assert.equal(!!C.simple(s,7),i>=3);
      assert.deepEqual(save(s).caravan,s.caravan);
      s.clock+=week;
    }
    assert.ok(!s.logs.some(x=>x.text.includes('公文')));
  }
});
test('简易派车 · 内门义驿只在本门建成后生效，转宗与离线不重定价，旧在途仍按换货、借道约定交付',()=>{
  let s=disciple(2,0);
  deliverSimple(s,4);
  assert.equal(C.simple(s,3).order.minutes??90,90);
  s.paths.rank[2]=1;
  assert.equal(C.simple(s,3).order.minutes,60);
  assert.equal(C.simple(s,1).order.minutes??90,90);
  assert.ok(C.dispatch(s,3,C.week(s)));
  for(const extra of [{swap:0},{simple:0},{borrow:4},{signed:2}]){
    const bad=structuredClone(s);Object.assign(bad.caravan.active,extra);
    assert.ok(!C.valid(bad));
  }
  G.join(s,0);s=save(s);
  advance(s,hour-1,true);assert.ok(s.caravan.active);
  assert.ok(s.logs.some(x=>x.text.includes('可在五宗经营查看')));
  advance(s,1,true);assert.equal(C.recent(s).gate,3);
  assert.equal(C.view(s).points[2],4);
  s.clock+=week;G.join(s,2);s.paths.rank[2]=4;
  assert.ok(C.accept(s,3,1,C.week(s),{swap:0,borrow:4}));
  s=save(s);
  const active=structuredClone(s.caravan.active),ore=s.paths.iron;
  C.simple(s,3);C.simple(s,4);
  assert.deepEqual(s.caravan.active,active);
  C.tick(s,hour);assert.ok(!C.finish(s,3));
  assert.ok(C.finish(s,4));assert.equal(s.paths.iron,ore+30);
  assert.ok(!C.finish(s,4));
  s.clock+=week;deliverSimple(s,6);
  assert.equal(C.view(s).cases.length,0);
});
test('简易派车 · 散修逐关收录，五宗不转宗也能寻全二十四种旧闻和六封商路来信',()=>{
  const roam=player();
  for(let i=0;i<24;i++)deliverSimple(roam);
  assert.equal(roam.caravan.ends,(1<<24)-1);
  for(let h=0;h<5;h++){
    const s=disciple(h,5);
    for(let i=0;i<4;i++)deliverSimple(s);
    for(let i=0;i<33&&C.simple(s,7);i++){
      const q=deliverSimple(s,7);
      assert.ok(q.gate<7);
      for(const key of ['swap','borrow','signed'])assert.equal(q.order[key],undefined);
    }
    assert.equal(s.sect,h);assert.equal(s.caravan.ends,(1<<24)-1);assert.equal(s.caravan.links,63);
    assert.equal(s.caravan.stars,1<<h);
    assert.equal(C.simple(s,7),null);assert.equal(C.dispatch(s,7,C.week(s)),false);
    assert.deepEqual(save(s).caravan,s.caravan);
  }
});
test('简易派车 · 旧闻已齐时仍可补商路，断周不影响来信，已裁决的旧议案照常保留',()=>{
  const s=disciple(2,5);
  for(let i=0;i<4;i++)deliverSimple(s);
  for(let k=0;k<7;k++)for(let r=0;r<C.routes(k);r++){
    send(s,k,r);C.finish(s,k);s.clock+=week;
  }
  assert.equal(s.caravan.ends,(1<<24)-1);assert.notEqual(s.caravan.links,63);
  assert.ok(C.manage(s,'case',4));
  const old=structuredClone(s.caravan.cases);
  for(let i=0;i<12&&C.simple(s,7);i++){
    s.clock+=week*2;
    deliverSimple(s,7);
  }
  assert.equal(s.caravan.links,63);assert.deepEqual(save(s).caravan.cases,old);
});
