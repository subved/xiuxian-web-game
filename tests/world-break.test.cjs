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
test('八首领前两轮独立计数，未破独立施放一次专属技能，观战、静默与读档一致',()=>{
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
    const targeted=[8,3,6].includes(id);
    const total=targeted?5000000:4000000;
    assert.equal(rec.lost,total);
    assert.equal(o.peak.lost,id===6?2500000:targeted?3000000:2000000);
    assert.ok(B.effectText(m,rec));
    assert.equal(o.progress,undefined);
    const boss=e.steps.filter(a=>a.kind==='boss');
    assert.equal(boss.length,1);
    const extra=e.steps.filter(a=>a.kind==='heavy');
    assert.equal(extra.length,1);
    assert.ok(e.steps.indexOf(extra[0])===e.steps.indexOf(boss[0])+1);
    assert.ok(extra[0].actors.every(u=>u.hit));
    assert.deepEqual(extra[0].actors.map(u=>u.taken).sort(),id===6?[2500000,2500000]:
      targeted?[2000000,3000000]:[2000000,2000000]);
    assert.equal(boss[0].view.legend.omens.records.length,0);
    assert.equal(extra[0].view.legend.omens.records[0].lost,total);
    names.add(extra[0].legendName);assert.ok(B.breakIntro(id).includes(extra[0].legendName));
    assert.match(B.breakLive(m),/未破/);
    assert.match(B.breakSummary(m),/第 6 轮.*未破/);
    assert.ok(B.breakSummary(m).includes('追加损血 '+total));
    assert.equal(B.breakReport(m),'');
    while(B.turn(G,s)){}
    assert.ok(B.breakReport(m).includes(B.effectText(m,rec)));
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
    assert.equal(B.effectText(m,record),'');
    assert.ok(!e.steps.some(a=>a.kind==='heavy'));
    assert.equal(record.targets,undefined);assert.equal(record.amount,undefined);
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
      assert.equal(r.lost,5000000);
      assert.ok(e.steps.some(a=>a.kind==='heavy'&&!a.stopped));
    }
  }
});
test('六个破招轮分别核算基础伤害与点名伤害，读档拒绝伪造预兆、重复计数和崩坏的战报',()=>{
  const s=open(8),m=s.bonds.raid;
  const bad=fn=>{const c=structuredClone(s);fn(c.bonds.raid.legend.omens);assert.throws(()=>restore(c))};
  for(const [idx,round] of [6,11,15,20,24,28].entries()){
    advance(s,round-1);
    const o=m.legend.omens;
    bad(v=>v.progress.damage=-1);bad(v=>v.progress.stop=3);
    m.charge=0;
    for(const u of m.team){u.hp=u.max;u.guard=0}
    for(const k of Object.keys(o.progress))o.progress[k]=0;
    tick(s);
    const expected=[20,15,25,20,30,25][idx];
    assert.equal(o.records[idx].lost,(2*expected+10)*100000);
    bad(v=>v.records[idx].targets=[99]);bad(v=>v.records[idx].amount=10);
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
  assert.match(B.breakReport(m),/第 6 轮，主角被「混沌灭世」击倒/);
  assert.equal(B.breakReport(restore(s).bonds.raid),B.breakReport(m));
});
test('六次成功破招只免除本次专属技能，下一轮直伤、合击、持续伤害均不额外增幅',()=>{
  const s=open(6),m=s.bonds.raid;
  for(const u of m.team){u.atk=1000;u.def=10000000}
  for(const round of [6,11,15,20,24,28]){
    while(m.turn<round-1){
      for(const u of m.team)u.hp=u.max;
      tick(s);
    }
    Object.assign(m.legend.omens.progress,{basics:2,hits:2,casts:2});
    const e=tick(s);
    assert.equal(m.legend.omens.records.at(-1).via,1);
    assert.ok(!e.steps.some(a=>a.kind==='heavy'));
    assert.match(B.breakLive(m),/已破招.*免除本次专属技能/);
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
  m.legend.omens.version=133;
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
  assert.ok(extra.actors.every(a=>a.taken===150000));
  assert.equal(m.legend.omens.records[0].lost,300000);
  for(const [i,a] of e.actors.entries())assert.equal(a.taken,boss.actors[i].taken+150000);
});
test('八位首领未破各有实际效果，点名取常规攻击后幸存者，被选目标和数值保留在战报',()=>{
  for(const id of B.worldIds){
    const s=advance(open(id),10),m=s.bonds.raid;
    for(const key in m.legend.omens.progress)m.legend.omens.progress[key]=0;
    m.charge=1;
    for(const u of m.team)Object.assign(u,{hp:u.max,guard:0,frozen:0});
    if(id===8)m.team[1].hp=6e6;
    if(id===3)m.team[1].healed=1e6;
    if(id===1||id===0){
      const amount=Math.round(m.max*.1);
      m.teamDamage+=amount;m.team[1].dealt+=amount;m.hp-=amount;
    }
    if(id===2)for(const u of m.team)u.guard=2e6;
    const e=tick(s),art=e.steps.find(a=>a.kind==='heavy');
    const {before,view}=art,r=view.legend.omens.records.at(-1);
    assert.equal(r.round,11);
    assert.ok(B.effectText(m,r));
    assert.equal(r.lost,art.actors.reduce((n,a)=>n+a.taken,0));
    switch(id){
      case 8:case 3:
        assert.deepEqual(r.targets,[1]);assert.deepEqual(art.actors.map(u=>u.taken),[15e5,25e5]);break;
      case 0:
        assert.equal(r.amount,Math.round(m.max*.02));
        assert.equal(view.hp-before.hp,r.amount);break;
      case 1:
        assert.deepEqual(r.targets,[1]);assert.equal(view.team[1].frozen,1);
        assert.ok(tick(s).steps.some(a=>a.kind==='frozen'&&a.slot===1));break;
      case 2:
        assert.equal(r.amount,before.team.reduce((n,u)=>n+Math.round(u.guard*.5),0));
        assert.ok(r.amount>0);
        for(const [i,u] of before.team.entries())assert.equal(art.actors[i].taken,15e5-Math.floor(u.guard*.5));
        break;
      case 4:
        assert.equal(r.amount,Math.round(m.max*.05));assert.equal(view.shield-before.shield,r.amount);break;
      case 5:assert.equal(m.charge,1);break;
      case 6:
        assert.deepEqual(r.targets,[0,1]);assert.deepEqual(art.actors.map(u=>u.taken),[2e6,2e6]);break;
    }
    assert.deepEqual(restore(s),s);
    assert.ok(B.breakIntro(id).includes(B.specialText(id)));
  }
});
test('普通攻击之后的专属招式只吃一次灵宠招式减伤，非招式的原攻击不受影响',()=>{
  for(const [pet,factor] of [[1,.78],[7,.79],[8,.84]]){
    for(const round of [6,11]){
      const s=advance(open(6),round-1),m=s.bonds.raid;
      for(const k in m.legend.omens.progress)m.legend.omens.progress[k]=0;
      for(const u of m.team)Object.assign(u,{hp:u.max,guard:0});
      m.charge=0;Object.assign(m.magic.kit,{grown:true,companion:pet,pet:0});
      const normal=structuredClone(s);normal.bonds.raid.magic.kit.grown=false;
      const a=tick(s),b=tick(normal);
      const taken=(e,kind)=>e.steps.find(a=>a.kind===kind).actors[0].taken;
      assert.equal(taken(a,'heavy'),Math.round(taken(b,'heavy')*factor));
      if(round===11)assert.equal(taken(a,'boss'),taken(b,'boss'));
    }
  }
});
