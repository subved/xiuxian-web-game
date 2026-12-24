'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui,watchRaid,completeRaid}=require('./game-ui.cjs'),B=G.Bonds;
const read=(p,q)=>p.document.querySelector(q);
const dot=p=>!read(p,'#nav-bonds .dot').hidden;
const remaining=p=>read(p,'#worldState').textContent;
const slot=s=>({[key]:JSON.stringify(s)});
function chooseBoss(p,id){
  p.click('worldList');p.click('pickWorld',id);
  assert.equal(+read(p,'.yWorld').dataset.boss,id);
}
function hero(){
  const s=role(80);
  // The fixture clock normally starts a second before Beijing midnight.
  s.clock+=3600000;
  B.meet(s,0);Object.assign(s.bonds.people[0],{points:300,chapter:3});
  assert.ok(B.join(s,0));
  return s;
}
test('筑基解锁洞府首领入口，未组队时可直达组队，进出面板不扣次',()=>{
  assert.ok(read(ui(slot(role(8))),'#worldHome').hidden);
  const p=ui(slot(role(9)));
  assert.equal(p.state().bonds,undefined);
  assert.ok(!read(p,'#worldHome').hidden);assert.equal(remaining(p),'3/3');
  p.click('#worldHome');assert.equal(+read(p,'.yWorld').dataset.boss,8);
  assert.match(read(p,'.yWorldQuota').textContent,/今日剩余\s*3\s*\/\s*3 次.*八位共享/s);
  p.click('worldList');assert.equal(p.document.querySelectorAll('#popup .yBoss').length,8);
  p.click('pickWorld',8);
  assert.equal(p.document.querySelectorAll('.travel-boss [data-a=y-page][data-id="3"]').length,1);
  assert.equal(read(p,'.yWorldActions [data-a=y-prep],.yWorldActions [data-a=y-rehearse]'),null);
  p.click('#sheet .yWorldActions [data-a=y-page]');
  assert.match(read(p,'#sheet').textContent,/出战阵容\s*1 \/ 5/);
  p.click('#sheet .yTeamBack');assert.equal(+read(p,'.yWorld').dataset.boss,8);
  assert.equal(p.state().bonds.worldDay,-1);
});
test('洞府正式挑战、续战、战报、耗尽和试阵，共享额度跨刷新保留，不影响仙缘红点',()=>{
  const s=hero(),store=slot(s);let p=ui(store);
  assert.equal(remaining(p),'3/3');assert.ok(dot(p));
  for(const [i,target] of [8,8,0].entries()){
    p.click('#worldHome');chooseBoss(p,target);
    assert.ok(dot(p));
    p.click('prep',target);assert.ok(read(p,'#popup').textContent.includes('今日剩余 '+(3-i)+' 次'));
    p.click('close');assert.equal(B.worldRemaining(p.state()),3-i);
    p.click('prep',target);p.click('begin',target);
    assert.equal(p.state().bonds.worldUsed,i+1);
    p.click('#nav-home');assert.equal(remaining(p),'续战');
    p=ui(store);p.click('#worldHome');assert.ok(read(p,'#allianceStage'));
    watchRaid(p);assert.ok(p.state().bonds.raid.status);
    const {medals,shards,worldUsed}=p.state().bonds;
    p.click('#nav-home');assert.equal(remaining(p),'战报');
    p.click('#worldHome');p.click('finish');
    assert.deepEqual([p.state().bonds.medals,p.state().bonds.shards],[medals,shards]);
    assert.equal(worldUsed,i+1);p.click('#nav-home');
    assert.equal(remaining(p),(2-i)+'/3');
  }
  p=ui(store);assert.equal(remaining(p),'0/3');
  p.click('#worldHome');assert.match(read(p,'.yWorldQuota').textContent,/次数已用完/);
  for(const id of B.worldIds){
    chooseBoss(p,id);
    assert.ok(read(p,'.yWorldActions [data-a=y-prep]').disabled);
    assert.equal(read(p,'.yWorldActions [data-a=y-rehearse]').disabled,false);
  }
  chooseBoss(p,8);
  const before=p.state().bonds;
  p.click('rehearse',8);p.click('sim',8);watchRaid(p);p.click('finish');
  assert.equal(p.state().bonds.worldUsed,3);assert.equal(p.state().bonds.medals,before.medals);
  assert.equal(p.state().bonds.shards,before.shards);
  p.click('#nav-home');p.step(B.day);assert.equal(remaining(p),'3/3');
});
test('旧日期与新计数按角色合并，读回备份不增加次数，跨日清零后从一开始',()=>{
  const s=hero(),raw=JSON.stringify(s),d=B.bossDay(s),marker=key+'.world.'+s.created;
  const store={[key]:raw,[marker]:String(d)};
  let p=ui(store);assert.equal(remaining(p),'2/3');assert.equal(p.state().bonds.worldUsed,1);
  const old=hero();assert.ok(B.begin(G,old,0,8));delete old.bonds.worldUsed;
  assert.equal(remaining(ui(slot(old))),'续战');
  completeRaid(old);old.bonds.raid=null;
  assert.equal(remaining(ui(slot(old))),'2/3');
  for(const used of [2,3]){
    p.click('#worldHome');chooseBoss(p,8);p.click('prep',8);p.click('begin',8);
    assert.equal(p.state().bonds.worldUsed,used);assert.equal(store[marker],d+':'+used);
    watchRaid(p);p.click('finish');
    store[key]=raw;p=ui(store);
    assert.equal(remaining(p),(3-used)+'/3');
  }
  p.step(B.day);p.click('#worldHome');chooseBoss(p,0);p.click('prep',0);p.click('begin',0);
  assert.equal(p.state().bonds.worldUsed,1);assert.equal(store[marker],(d+1)+':1');
  const other=hero();other.created-=1500;store[key]=JSON.stringify(other);
  assert.equal(remaining(ui(store)),'3/3');
});
test('免费变阵与游历的进行中状态不会冒充世界首领，首领列表仍可返回未结战斗',()=>{
  for(const form of [false,true]){
    const s=hero();s.paths.floor=81;
    assert.ok(form?B.begin(G,s,0,B.formations[0].boss,0,true,0):require('./legacy-party.cjs')(G,s,1));
    const p=ui(slot(s));assert.equal(remaining(p),'3/3');
    p.click('#worldHome');assert.ok(read(p,'.yWorld'));assert.equal(read(p,'#allianceStage'),null);
    assert.equal(p.state().bonds.worldDay,-1);
  }
});
test('传书数字只计未读来信和可读回忆，进仙缘录保留提醒，查看传书不领取或回复',()=>{
  const s=hero(),b=s.bonds;
  B.meet(s,5);B.remember(s,0);
  s.clears[1]=1;assert.ok(B.meetOnClear(s,1,true));
  const store=slot(s);let p=ui(store);assert.ok(dot(p));
  assert.equal(read(p,'#nav-bonds .dot').textContent,String(b.mail.length+1));
  p.click('#nav-bonds');assert.ok(dot(p));assert.match(read(p,'#sheet').textContent,/1 篇待阅/);
  assert.equal(read(p,'.travelTabs .mailCount').textContent,String(b.mail.length+1));
  p.click('page',1);assert.ok(!dot(p));
  const next=p.state().bonds;
  for(const field of ['mail','people','memories','gifts','party'])assert.deepEqual(next[field],b[field]);
  assert.equal(next.memories[0],1);assert.ok(next.seen.letters&1);
  assert.ok(read(p,'[data-a=y-all]'));assert.ok(read(p,'[data-a=y-reply]')===null);
  assert.ok(read(p,'[data-a=y-letter]'));p.click('#nav-home');p=ui(store);
  assert.ok(!dot(p));
  const fresh=p.state();B.letter(fresh.bonds,0,1,fresh.clock,0);store[key]=JSON.stringify(fresh);
  p=ui(store);assert.ok(dot(p));p.click('#nav-bonds');assert.ok(dot(p));
  assert.equal(read(p,'.travelTabs .mailCount').textContent,'1');
  p.click('page',1);assert.ok(!dot(p));p.click('all');assert.ok(!dot(p));
  assert.ok(p.state().bonds.mail.every(m=>m.claimed));assert.equal(p.state().bonds.memories[0],1);
  const extra=p.state();B.meet(extra,12);extra.bonds.mail.forEach(m=>m.claimed=true);B.remember(extra,1);
  p=ui(slot(extra));assert.ok(dot(p));p.click('#nav-bonds');assert.ok(dot(p));
  p.click('page',1);assert.ok(!dot(p));
});
test('点开洞府到访提示只消除这次到访，附件不自动领取',()=>{
  const s=hero(),b=s.bonds;b.mail.forEach(m=>m.claimed=true);
  B.letter(b,0,2,s.clock,0);const store=slot(s),p=ui(store);
  assert.match(read(p,'#bondHome').textContent,/到访/);assert.ok(dot(p));
  p.click('#bondHome');p.click('#nav-home');
  const q=ui(store);assert.ok(!dot(q));assert.ok(read(q,'#bondHome').hidden);
  assert.ok(!q.state().bonds.mail[0].claimed);assert.deepEqual(q.state().bonds.gifts,b.gifts);
});
test('非法次数和提醒记录拒绝载入，已付次数与同一角色本地记录取较大值',()=>{
  const s=hero();B.begin(G,s,0,8);const day=s.bonds.worldDay;
  for(const worldUsed of [-1,0,1.5,4,'1',null]){
    const t=structuredClone(s);t.bonds.worldUsed=worldUsed;assert.throws(()=>G.restore(JSON.stringify(t)),/仙缘/);
  }
  for(const seen of [null,{mail:999,letters:0,arrivals:0},{mail:0,letters:-1,arrivals:0}]){
    const t=structuredClone(s);t.bonds.seen=seen;assert.throws(()=>G.restore(JSON.stringify(t)),/仙缘/);
  }
  B.reconcile(s,day,1);assert.ok(s.bonds.raid);
  B.reconcile(s,day,3);assert.equal(B.worldRemaining(s),0);assert.equal(s.bonds.raid,null);
  B.reconcile(s,day,2);assert.equal(B.worldRemaining(s),0);
  const t=hero();t.bonds.worldUsed=1;assert.throws(()=>G.restore(JSON.stringify(t)),/仙缘/);
});
test('第二场开战写档失败不扣次，恢复写入后只记一次',()=>{
  const s=hero();assert.ok(B.begin(G,s,0,8));completeRaid(s);s.bonds.raid=null;
  const store=slot(s),marker=key+'.world.'+s.created;
  let writable=true;
  const p=ui(store,()=>writable);p.click('#worldHome');chooseBoss(p,8);p.click('prep',8);
  writable=false;p.click('begin',8);
  assert.equal(p.state().bonds.worldUsed,1);assert.equal(p.state().bonds.raid,null);
  assert.equal(store[marker],B.bossDay(s)+':1');assert.match(read(p,'#insideNote').textContent,/未开战/);
  writable=true;p.click('begin',8);
  assert.equal(p.state().bonds.worldUsed,2);assert.equal(store[marker],B.bossDay(s)+':2');
});
test('满信箱时新初遇只在仙缘录提示，保留待阅入口，不重复计入传书',()=>{
  const s=hero(),b=s.bonds;
  while(b.mail.length<40)B.letter(b,0,1,s.clock,0);
  const p=ui(slot(s));p.click('#nav-bonds');p.click('page',1);assert.ok(!dot(p));
  const first=p.state();first.clears[1]=1;assert.ok(B.meetOnClear(first,1,true));
  assert.equal(first.bonds.serial,b.serial);
  const store=slot(first),q=ui(store);assert.ok(!dot(q));q.click('#nav-bonds');
  assert.match(read(q,'#sheet').textContent,/1 篇待阅/);
  assert.ok(!dot(q));assert.ok(read(q,'[data-a=y-intro]'));
  assert.equal(q.state().bonds.people[14].arrival,B.archivedArrival);
  assert.ok(!dot(ui(store)));assert.deepEqual(q.state().bonds.mail,b.mail);
});
