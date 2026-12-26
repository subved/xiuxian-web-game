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
test('八首领前两轮独立计数，未破独立追加一次全体重击，观战、静默与读档一致',()=>{
  const names=new Set();
  for(const id of B.worldIds){
    const s=open(id),m=s.bonds.raid;
    assert.match(B.breakIntro(id),/或.*20%.*25%.*30%/s);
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
    assert.equal(rec.lost,4000000);assert.equal(o.peak.lost,2000000);
    assert.equal(o.progress,undefined);
    const boss=e.steps.filter(a=>a.kind==='boss');
    assert.equal(boss.length,1);
    const extra=e.steps.filter(a=>a.kind==='heavy');
    assert.equal(extra.length,1);
    assert.ok(e.steps.indexOf(extra[0])===e.steps.indexOf(boss[0])+1);
    assert.ok(extra[0].actors.every(u=>u.taken===2000000&&u.hit));
    assert.equal(boss[0].view.legend.omens.records.length,0);
    assert.equal(extra[0].view.legend.omens.records[0].lost,4000000);
    names.add(extra[0].legendName);assert.ok(B.breakIntro(id).includes(extra[0].legendName));
    assert.match(B.breakLive(m),/未破/);
    assert.match(B.breakSummary(m),/第 6 轮.*未破.*4000000/);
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
  for(const [mode,expected] of [['normal',0],['seal',0],['combo',0],['shield',0],['legacy',-1],
    ['v132',0],['v132seal',3],['v132combo',4]]){
    const t=restore(base),m=t.bonds.raid;
    if(mode==='legacy')delete m.legend.omens;
    if(mode.startsWith('v132'))delete m.legend.omens.version;
    if(mode.endsWith('seal')){m.magic.active=[4];m.magic.cd[4]=0;m.magic.factors[4]=100}
    if(mode.endsWith('combo'))m.charge=3;
    if(mode==='shield')for(const u of m.team)u.guard=u.max;
    const e=tick(t);
    const r=m.legend.omens?.records[0];
    assert.equal(r?.via??-1,expected,mode);
    if(mode==='legacy'){
      assert.ok(e.actors.every(a=>a.taken<3500000));
      assert.equal(B.breakLive(m),'');assert.equal(B.breakReport(m),'');
    }else if(mode==='shield'){assert.equal(r.lost,0);assert.ok(m.team.every(u=>u.guard<1e7))}
    else if(mode.startsWith('v132')){
      assert.equal(r.lost,expected?0:7000000);assert.ok(!e.steps.some(a=>a.kind==='heavy'));
    }else{
      if(mode==='seal')assert.ok(e.stopped);
      if(mode==='combo')assert.ok(e.combo);
      assert.equal(r.lost,4000000);
      assert.ok(e.steps.some(a=>a.kind==='heavy'&&!a.stopped));
    }
  }
});
test('第 6、15、24 轮分别追加 20%、25%、30%，读档拒绝伪造预兆、重复计数和崩坏的战报',()=>{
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
    assert.equal(o.records[idx].lost,4000000+idx*1000000);
    assert.deepEqual(restore(s),s);
    bad(v=>v.records[idx].round++);bad(v=>v.records[idx].broken=true);
    bad(v=>v.peak.slot=15);bad(v=>v.records.push(v.records[idx]));
  }
});
test('首次被首领击倒的对象、轮次和攻击种类在结算和读档后均能核对',()=>{
  const s=advance(open(6),5),m=s.bonds.raid;
  for(const u of m.team){u.hp=1500000;u.def=10000000}
  tick(s);
  assert.equal(m.status,2);
  assert.equal(m.legend.omens.fall.round,6);
  assert.match(B.breakReport(m),/第 6 轮，主角被未破重击击倒/);
  assert.equal(B.breakReport(restore(s).bonds.raid),B.breakReport(m));
});
test('三次成功破招只免除追加重击，下一轮直伤、合击、持续伤害均不额外增幅',()=>{
  const s=open(6),m=s.bonds.raid;
  for(const u of m.team){u.atk=1000;u.def=10000000}
  for(const round of [6,15,24]){
    while(m.turn<round-1){
      for(const u of m.team)u.hp=u.max;
      tick(s);
    }
    Object.assign(m.legend.omens.progress,{basics:2,hits:2,casts:2});
    const e=tick(s);
    assert.equal(m.legend.omens.records.at(-1).via,1);
    assert.ok(!e.steps.some(a=>a.kind==='heavy'));
    assert.match(B.breakLive(m),/已破招.*免除本次追加重击/);
    assert.doesNotMatch(m.logs.join(' '),/首领承伤|破招奏效/);
    m.charge=3;m.burn=1;
    const saved=restore(s),control=structuredClone(saved);
    // Both start with the same HP, guards, turn and cooldowns. Only the
    // historical outcome differs, isolating any next-round damage scaling.
    Object.assign(control.bonds.raid.legend.omens.records.at(-1),{a:0,b:0,via:0,broken:false});
    const next=tick(saved),plain=tick(control);
    assert.equal(next.turn,round+1);
    for(const kind of ['ally','combo','status'])assert.ok(plain.steps.some(a=>a.kind===kind&&a.damage>0),kind);
    assert.deepEqual(next.steps.map(a=>a.damage),plain.steps.map(a=>a.damage));
    assert.equal(next.damage,plain.damage);
    assert.doesNotMatch(saved.bonds.raid.logs.join(' '),/首领承伤|破招奏效/);
  }
});
test('V20.133 的待结算破招提示在恢复时更新，已打伤害、次数和破招记录不变',()=>{
  const s=advance(open(6),5),m=s.bonds.raid;
  Object.assign(m.legend.omens.progress,{basics:2,hits:2,casts:2});
  tick(s);
  const previous=structuredClone(s),logs=previous.bonds.raid.logs;
  const i=logs.findIndex(l=>l.includes('破招成功'));
  assert.ok(i>=0);
  logs[i]=logs[i].replace('免除本次追加重击','下轮首领承伤 +20%');
  const resumed=restore(previous);
  assert.deepEqual(resumed,s);
  assert.deepEqual(tick(resumed),tick(s));
});
test('额外重击在原伤害超过20%时仍独立扣血，战报不把原伤计入追加',()=>{
  const s=advance(open(6),5),m=s.bonds.raid;
  for(const u of m.team){u.max=u.hp=600000;u.guard=0}
  const e=tick(s),boss=e.steps.find(a=>a.kind==='boss'),extra=e.steps.find(a=>a.kind==='heavy');
  assert.ok(boss.actors.some(a=>a.taken>120000));
  assert.ok(extra.actors.every(a=>a.taken===120000));
  assert.equal(m.legend.omens.records[0].lost,240000);
  for(const [i,a] of e.actors.entries())assert.equal(a.taken,boss.actors[i].taken+120000);
});
