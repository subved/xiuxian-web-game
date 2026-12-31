'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),C=G.Caravan;
const week=7*86400000,save=s=>G.restore(G.packSave(JSON.stringify(s)));
function player(home=2,rank=5){
  const s=role(80);
  s.clears.fill(1);
  if(home>=0){G.join(s,home);s.paths.rank[home]=rank}
  return s;
}
function send(s,g,r,opt={}){
  const {after}=C.preview(s,g,r,opt);
  assert.ok(C.accept(s,g,r,C.week(s),opt));
  assert.ok(C.valid(s));
  assert.ok(C.finish(s,opt.borrow??g));
  assert.deepEqual(C.view(s),after);
  assert.ok(C.valid(s));
  s.clock+=week;
}
test('势力 · 五宗各邻三关，逐关营造、开市、留守、三关鼎盛与永久纪念',()=>{
  for(let i=0;i<5;i++){
    const s=player(i,3),g=C.sides.flatMap((pair,k)=>pair.includes(i)?[k]:[]);
    assert.equal(g.length,3);
    for(const [j,k] of g.entries()){
      send(s,k,C.sides[k].indexOf(i));
      const v=C.view(s);
      assert.equal(v.points[i],2*(j+1));assert.equal(v.used[i],j+1);
      assert.equal(v.counts[i],j+1);assert.equal(v.markets[i],j>=1);
      assert.equal(v.peaks[i],j===2);
    }
    assert.equal(C.view(s).flags.find(x=>x.held).gate,g[0]);
    G.join(s,(i+1)%5);assert.equal(C.view(s).counts[i],2);
    G.join(s,i);assert.ok(C.view(s).peaks[i]);
    send(s,g[0],C.sides[g[0]].indexOf(i));
    assert.ok(C.view(s).peaks[i]);assert.equal(C.view(s).tiers[i],3);
    assert.ok(C.manage(s,'guard',0));
    assert.equal(C.view(s).counts[i],2);assert.equal(C.view(s).stars,1<<i);
    assert.ok(C.manage(s,'guard',1));assert.equal(C.view(s).counts[i],2);
    assert.deepEqual(save(s).caravan,s.caravan);
  }
});
test('势力 · 同关覆盖、普通共管、联保各算一处，联保不替代独办来信或独立开市',()=>{
  for(const rank of [2,3,4]){
    const s=player(2,rank);
    send(s,4,0);send(s,3,1);send(s,6,3);
    let v=C.view(s);
    assert.equal(v.counts[2],rank-1);assert.equal(v.peaks[2],rank===4);
    assert.equal(v.flags[0].signed,rank===4?2:-1);
    assert.equal(C.school(v.flags[0]),5);assert.equal(s.caravan.ends&(1<<18),0);
    send(s,1,0);
    v=C.view(s);
    assert.equal(v.markets[2],rank===4);
    assert.deepEqual(v.cases,[{school:2,open:rank===4,choice:-1}]);
    assert.ok(C.manage(s,'case',4));assert.ok(!C.manage(s,'case',5));
    send(s,4,2);send(s,3,2);
    assert.equal(C.view(s).counts[2],0);assert.ok(s.caravan.links&32);
    assert.ok(C.manage(s,'case',5));assert.equal(C.view(s).cases[0].choice,1);
    const opt=C.preview(s,6,5).swaps.find(x=>x.id===5);
    assert.ok(opt);send(s,6,5,{swap:opt.id});
    send(s,6,5);assert.equal(C.view(s).flags.length,1);
    assert.deepEqual(save(s).caravan,s.caravan);
  }
});
test('营造 · 立愿、题匾、分堂、借道、掌事、分舵按本门身份、级别、足迹授权',()=>{
  const s=player(-1),raw=JSON.stringify(s);
  assert.ok(!C.manage(s,'wish',4));
  const sim=C.simulate(C.simulate(s,4,0),3,1);
  assert.ok(C.view(sim).markets[2]);assert.equal(JSON.stringify(s),raw);
  G.join(s,2);assert.ok(C.manage(s,'wish',4));assert.ok(!C.manage(s,'wish',0));
  assert.deepEqual(save(s).caravan,s.caravan);
  send(s,4,0);assert.ok(!C.manage(s,'fast',1));
  assert.ok(!C.manage(s,'style',13));assert.ok(C.manage(s,'style',12));
  s.paths.rank[2]=1;
  assert.ok(C.manage(s,'fast',1));
  assert.ok(!C.preview(s,3,1).borrows.length);
  s.paths.rank[2]=2;
  assert.deepEqual(C.preview(s,3,1).borrows,[4,6]);
  send(s,4,1);assert.equal(C.view(s).style[4],0);
  send(s,4,0);assert.equal(C.view(s).tiers[2],1);
  assert.ok(!C.manage(s,'guard',0));assert.ok(!C.manage(s,'sign',0));
  s.paths.rank[2]=5;
  assert.ok(!C.manage(s,'chief',5));assert.ok(G.Bonds.meet(s,5));
  assert.ok(C.manage(s,'chief',5));assert.ok(!C.manage(s,'chief',6));
  send(s,3,1);send(s,0,0);assert.ok(!C.manage(s,'post',0));
  send(s,3,1);
  assert.ok(!C.manage(s,'post',4));assert.ok(!C.manage(s,'post',5));
  assert.ok(C.manage(s,'post',0));
  assert.ok(C.preview(s,0,1).swaps.some(x=>x.id===2));
  const q=C.preview(s,3,1);
  assert.ok(q.swaps.some(x=>x.id===0));assert.equal(q.order.minutes,60);
  assert.deepEqual(save(s).caravan,s.caravan);
});
test('营造 · 义驿、货栈与借道只按接单时授权。转宗、换堂、改选、推演不改在途',()=>{
  let s=player(2,4);send(s,4,0);
  for(const opt of [{swap:2},{swap:11},{borrow:0},{borrow:3},{swap:null},null])
    assert.ok(!C.accept(s,3,1,C.week(s),opt));
  assert.ok(C.accept(s,3,1,C.week(s),{swap:0,borrow:4}));
  assert.deepEqual(C.cargo(s.caravan.active),{iron:30,stones:100});
  assert.ok(C.manage(s,'fast',1));G.join(s,1);s=save(s);
  const raw=JSON.stringify(s),next=C.arrived(s);
  assert.ok(!next.caravan.active);assert.equal(JSON.stringify(s),raw);
  C.tick(s,60*C.minute);assert.ok(s.caravan.active);
  assert.ok(!C.finish(s,3));assert.ok(C.finish(s,4));
  assert.deepEqual(C.view(s),C.view(next));assert.equal(C.view(s).points[2],4);
  s.clock+=week;G.join(s,2);
  assert.ok(C.accept(s,6,3,C.week(s),{borrow:4}));
  assert.ok(C.manage(s,'fast',0));assert.ok(C.manage(s,'sign',0));G.join(s,1);
  C.tick(s,60*C.minute-1);s=save(s);assert.ok(s.caravan.active);
  C.tick(s,1);assert.ok(!s.caravan.active);assert.equal(s.caravan.recent[0].signed,2);
  assert.equal(s.caravan.recent[0].fast,false);assert.deepEqual(save(s).caravan,s.caravan);
});
test('迁移 · 回雁驿旧承运、旧结局及来信独立保留，灵犀不增第四关，旧单只结一次',()=>{
  for(const r of [1,2]){
    let s=player(1),w=C.week(s);
    s.caravan={
      ends:(1<<19)|(1<<20),links:0,
      recent:[{gate:6,route:1,fast:false,week:w-1},{gate:6,route:2,fast:true,week:w-2}],
      active:{gate:6,route:r,week:w,ms:C.minute}
    };
    const herbs=s.paths.herbs;
    s=save(s);
    assert.equal(s.caravan.ends,(1<<24)|(1<<25));
    assert.deepEqual(C.view(s).points,[0,3,1,0,0]);assert.equal(C.view(s).used[1],0);
    assert.equal(C.view(s).counts[1],0);
    assert.deepEqual(s.caravan.recent.map(C.school),[1,5]);
    assert.deepEqual(save(s).caravan,s.caravan);
    C.tick(s,89*C.minute);C.tick(s,90*C.minute);
    assert.equal(C.view(s).count,1);assert.equal(s.paths.herbs,herbs+(r===1?100:50));
    assert.deepEqual(save(s).caravan,s.caravan);
    s.clock+=week;
    assert.ok(!C.accept(s,6,r+5,C.week(s)));
    send(s,1,1);assert.equal(!!(s.caravan.links&2),r===1);
    assert.equal(C.view(s).used[1],1);assert.equal(C.view(s).counts[1],1);
    send(s,2,0);send(s,5,1);assert.equal(C.view(s).used[1],3);
  }
  const s=player(1),w=C.week(s);
  s.caravan={ends:(1<<4)|(1<<19),links:2,recent:[
    {gate:6,route:1,fast:false,week:w-1},{gate:1,route:1,fast:true,week:w-2}
  ]};
  const v=C.view(save(s));
  assert.equal(v.tiers[1],2);assert.equal(v.counts[1],1);assert.equal(v.markets[1],false);
  s.caravan.links=0;s.caravan.ends=1<<19;
  s.caravan.recent[1]={gate:6,route:1,fast:true,week:w-2};
  assert.equal(C.view(save(s)).points[1],4);
});
test('存档 · 拒绝损坏的订单、营造、留守、联保、题匾、公议和权限字段',()=>{
  const s=player(2,3);send(s,4,0);send(s,3,1);send(s,6,0);
  assert.ok(C.accept(s,1,1,C.week(s)));
  for(const bad of [c=>c.version=1,c=>c.count=-1,c=>c.count++,c=>c.active.swap=11,
    c=>c.active.borrow=0,c=>c.active.hold=4,c=>c.active.minutes=55,c=>c.recent[0].signed=2,
    c=>c.points[2]=5,c=>c.points[2]=9,c=>c.guards[2]=3,c=>c.guards[1]=1,c=>c.style[6]=5,
    c=>c.policies[2].chief=4,c=>c.policies[2].post=6,c=>c.policies[2].wish=1,
    c=>c.policies[1]=null,c=>c.cases=[{school:2,choice:0,open:true}]]){
    const t=structuredClone(s);bad(t.caravan);
    assert.throws(()=>save(t),/七关/,String(bad));
  }
});
test('留守 · 可在下一单改派到即将退旗的主理关，不能从旧闻复活驻点',()=>{
  const s=player(2,3);
  for(const [g,r] of [[4,0],[3,1],[6,0]])send(s,g,r);
  const a=C.preview(s,1,1),b=C.preview(s,1,1,{guard:3});
  assert.equal(a.reassign,3);
  assert.equal(a.after.flags.find(f=>f.held).gate,4);
  assert.equal(b.after.flags.find(f=>f.held).gate,3);
  assert.ok(!C.accept(s,1,1,C.week(s),{guard:6}));
  send(s,1,1,{guard:3});
  assert.ok(!C.accept(s,0,0,C.week(s),{guard:4}));
  G.join(s,1);send(s,3,0);G.join(s,2);
  assert.ok(C.view(s).flags.every(f=>!f.held));
  assert.deepEqual(save(s).caravan,s.caravan);
});
test('公议 · 跨组点亮的商路优先于本轮最多参与，议案定格，通用议案不重复积压',()=>{
  const s=player(-1);
  for(const [g,r] of [[0,0],[4,1],[1,0],[0,1],[3,0],[2,1],[6,2],[4,0]])send(s,g,r);
  assert.deepEqual(C.view(s).cases.map(x=>x.school),[3,4]);
  send(s,3,1);
  assert.equal(save(s).caravan.firstLink,2);
  for(let n=0;n<3;n++)send(s,0,0);
  assert.deepEqual(C.view(s).cases[2],{school:2,open:false,choice:-1});
  for(let n=0;n<8;n++)send(s,n%2?3:4,n%2?1:0);
  const v=C.view(s);
  assert.ok(v.markets[2]);
  assert.deepEqual(v.cases.map(x=>x.school),[3,4,2,5]);
  assert.equal(v.cases[2].open,false);
  assert.deepEqual(save(s).caravan,s.caravan);
});
test('留守 · 转宗期间送达的旧单仍会落地，返宗重新启用该驻点时才可留名',()=>{
  const s=player(2,3);
  send(s,4,0);send(s,3,1);
  assert.ok(C.accept(s,6,0,C.week(s)));
  G.join(s,0);
  assert.ok(C.finish(s,6));
  assert.equal(C.view(s).stars,0);assert.ok(!C.view(s).peaks[2]);
  G.join(s,2);
  assert.equal(C.view(s).stars,4);assert.ok(C.view(s).peaks[2]);
  assert.deepEqual(save(s).caravan,s.caravan);
});
