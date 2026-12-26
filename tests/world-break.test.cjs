'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
const restore=s=>G.restore(JSON.stringify(s));
function open(id,plan=0){
  const s=role(80);s.xp=0;s.known.fill(1);s.active=[];
  B.meet(s,0);Object.assign(s.bonds.people[0],{chapter:3,points:220});
  assert.ok(B.join(s,0));assert.ok(B.plan(s,0,plan));assert.ok(B.begin(G,s,0,id,0,true));
  const m=s.bonds.raid;
  // Isolate the health percentages from the regular attack and the kill clock.
  for(const u of m.team)Object.assign(u,{hp:1e7,max:1e7,atk:1,def:0,guard:0});
  return s;
}
function tick(s){
  let e;assert.ok(B.turn(G,s,false,v=>e=v));
  assert.equal(s.bonds.raid.teamDamage,s.bonds.raid.team.reduce((n,u)=>n+u.dealt,0));
  return e;
}
function advance(s,t){while(s.bonds.raid.turn<t)tick(s);return s}
test('八首领前两轮独立计数，未破只以一次全体重击结算，观战、静默与读档一致',()=>{
  const names=new Set();
  for(const id of B.worldIds){
    const s=open(id),m=s.bonds.raid;
    assert.match(B.breakIntro(id),/或.*35%.*40%.*45%/s);
    assert.equal(B.breakLive(m),'');
    advance(s,3);assert.match(B.breakLive(m),/第 6 轮/);
    const v=tick(s).steps.at(-1).view;
    assert.deepEqual(v.legend,m.legend);
    const after4=JSON.stringify(v.legend);tick(s);
    assert.equal(JSON.stringify(v.legend),after4);
    const saved=restore(s);B.turn(G,saved);
    const e=tick(s),o=m.legend.omens,rec=o.records[0];
    assert.deepEqual(saved,s);
    assert.deepEqual(restore(s),s);
    assert.equal(rec.via,0);assert.equal(rec.broken,false);
    assert.equal(rec.lost,7000000);assert.equal(o.peak.lost,3500000);
    assert.equal(o.progress,undefined);
    const boss=e.steps.filter(a=>a.kind==='boss');
    assert.equal(boss.length,1);
    assert.ok(boss[0].actors.every(u=>u.taken===3500000&&u.hit));
    names.add(boss[0].legendName);assert.ok(B.breakIntro(id).includes(boss[0].legendName));
    assert.match(B.breakLive(m),/未破/);
    assert.match(B.breakSummary(m),/第 6 轮.*未破.*7000000/);
    assert.equal(B.breakReport(m),'');
    while(B.turn(G,s)){}
    assert.match(B.breakReport(m),/战局复盘.*未破.*逐次查看破招/);
    assert.deepEqual(restore(s),s);
  }
  assert.equal(names.size,8);
});
test('八种首领两路分别独立达标，不消除正常攻击。落招回合本身不补计进度',()=>{
  const routes={
    8:[{heals:2},{wards:2}],0:[{clear:1},{casts:4}],1:[{hits:4},{casts:3}],
    2:[{stop:1},{damage:true}],3:[{heals:3},{stop:1}],4:[{clear:1},{casts:4}],
    5:[{casts:5},{wards:2}],6:[{basics:2,hits:2,casts:2},{damage:true}]
  };
  for(const id of B.worldIds)for(const [idx,raw] of routes[id].entries()){
    const s=advance(open(id),5),m=s.bonds.raid,p=m.legend.omens.progress;
    for(const k of Object.keys(p))p[k]=0;
    Object.assign(p,raw);
    if(raw.damage){
      p.damage=Math.ceil(m.max*.15);
      m.teamDamage+=p.damage;m.team[0].dealt+=p.damage;m.hp-=p.damage;
    }
    if('clear' in raw)m.minions=m.shield=0;
    assert.match(B.breakLive(m),/已达标/);
    const e=tick(s),record=m.legend.omens.records[0];
    assert.equal(record.via,idx+1);assert.equal(record.lost,0);
    assert.ok(e.steps.some(a=>a.kind==='boss'));
    assert.match(B.breakLive(m),/已破招/);
  }
});
test('第六轮合击、有效封招、实际护盾和未破的代价能够区分，旧战没有新加的全队重击',()=>{
  const base=advance(open(8),5);
  for(const [mode,expected] of [['normal',0],['seal',3],['combo',4],['shield',0],['legacy',-1]]){
    const t=restore(base),m=t.bonds.raid;
    if(mode==='legacy')delete m.legend.omens;
    if(mode==='seal'){m.magic.active=[4];m.magic.cd[4]=0;m.magic.factors[4]=100}
    if(mode==='combo')m.charge=3;
    if(mode==='shield')for(const u of m.team)u.guard=u.max;
    const e=tick(t);
    const r=m.legend.omens?.records[0];
    assert.equal(r?.via??-1,expected,mode);
    if(mode==='legacy'){
      assert.ok(e.actors.every(a=>a.taken<3500000));
      assert.equal(B.breakLive(m),'');assert.equal(B.breakReport(m),'');
    }else if(mode==='shield'){assert.equal(r.lost,0);assert.ok(m.team.every(u=>u.guard<1e7))}
    else assert.equal(r.lost,expected?0:7000000);
  }
});
test('第 6、15、24 轮分别 35%、40%、45%，读档拒绝伪造预兆、重复计数和崩坏的战报',()=>{
  const s=open(8),m=s.bonds.raid;
  const bad=fn=>{const c=structuredClone(s);fn(c.bonds.raid.legend.omens);assert.throws(()=>restore(c))};
  for(const [idx,round] of [6,15,24].entries()){
    advance(s,round-1);
    const o=m.legend.omens;
    bad(v=>v.progress.damage=-1);bad(v=>v.progress.stop=3);
    m.charge=0;
    for(const u of m.team){u.hp=u.max;u.guard=0}
    for(const k of Object.keys(o.progress))o.progress[k]=0;
    tick(s);
    assert.equal(o.records[idx].lost,7000000+idx*1000000);
    assert.deepEqual(restore(s),s);
    bad(v=>v.records[idx].round++);bad(v=>v.records[idx].broken=true);
    bad(v=>v.peak.slot=15);bad(v=>v.records.push(v.records[idx]));
  }
});
test('首次被首领击倒的对象、轮次和攻击种类在结算和读档后均能核对',()=>{
  const s=advance(open(6),5),m=s.bonds.raid;
  m.team[0].hp=100;m.team[1].hp=1;
  tick(s);
  assert.equal(m.status,2);
  assert.equal(m.legend.omens.fall.round,6);
  assert.match(B.breakReport(m),/第 6 轮，主角被未破重击击倒/);
  assert.equal(B.breakReport(restore(s).bonds.raid),B.breakReport(m));
});
