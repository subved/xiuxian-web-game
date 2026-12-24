'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
const restore=s=>G.restore(JSON.stringify(s));
function team(id,alt=false,ids=[0],arts=[]){
  const s=role(80);s.xp=0;s.known.fill(1);s.clears.fill(1);s.active=arts;
  let day=20003+(alt?7:0);
  while(B.huntId(day)!==id)day++;
  s.clock=day*B.day;
  for(const i of ids){
    B.meet(s,i);Object.assign(s.bonds.people[i],{chapter:3,points:200});
    assert.ok(B.join(s,i));
  }
  B.tick(s,0);
  assert.ok(B.begin(G,s,4,id));
  const m=s.bonds.raid;
  assert.equal(!!B.huntVariant(m.when,id),alt);
  for(const u of m.team)Object.assign(u,{hp:1e7,max:1e7,atk:100,def:0});
  return s;
}
function tick(s){
  const m=s.bonds.raid;
  let event;
  assert.ok(B.turn(G,s,false,e=>event=e));
  assert.deepEqual(event.steps.at(-1).view.oath,m.oath);
  assert.equal(m.teamDamage,m.max-m.hp);
  assert.equal(m.teamDamage,m.team.reduce((n,u)=>n+u.dealt,0));
  if(m.oath)assert.ok(B.oathInfo(m).value.length<=8);
  return event;
}
function ready(m,cd){
  m.magic.cd.fill(cd);
  for(const u of m.team.slice(1))u.arts.cd.fill(cd);
}
function lower(m){
  const loss=m.hp-Math.floor(m.max*.45);
  assert.ok(loss>0);m.hp-=loss;m.teamDamage+=loss;m.team[0].dealt+=loss;
}
function warn(s){
  const m=s.bonds.raid;
  lower(m);tick(s);
  assert.deepEqual(m.oath,{phase:1,start:m.turn,score:0,aux:0});
  return m;
}
function won(s){
  const m=s.bonds.raid;
  assert.equal(m.oath.phase,2);
  assert.equal(m.oath.race,undefined);
  assert.equal(m.logs.filter(line=>line.includes('破阵成功')).length,1);
  assert.deepEqual(restore(s),s);
}

test('七宿速攻按开战周预告，第四轮仍能触发。第五轮、首轮击杀与旧档不追补',()=>{
  const names=new Set();
  for(let id=0;id<7;id++){
    const undated=B.oathGuide(4,id);
    const base=team(id),alt=team(id,true);
    const normal=B.oathInfo(base.bonds.raid),other=B.oathInfo(alt.bonds.raid);
    names.add(normal.name);
    assert.notEqual(normal.hint,other.hint);
    assert.ok(undated.includes(normal.hint)&&undated.includes(other.hint));
    assert.ok(B.oathGuide(4,id,0).includes(normal.hint));
    for(const s of [base,alt]){
      const m=s.bonds.raid,f=B.oathInfo(m);
      assert.equal(f.limit,4);assert.ok(f.hint.length<=22);
      assert.ok(B.oathGuide(4,id,m.when).includes(f.hint));
      while(m.turn<3)tick(s);
      const late=restore(s);warn(s);assert.deepEqual(restore(s),s);
      tick(late);lower(late.bonds.raid);tick(late);
      assert.equal(late.bonds.raid.oath.phase,0);
    }
    const old=team(id),m=old.bonds.raid;delete m.oath;
    lower(m);for(let t=0;t<4;t++)tick(old);
    assert.equal(B.oathInfo(m),undefined);assert.deepEqual(restore(old),old);
  }
  assert.equal(names.size,7);
  const quick=team(0),m=quick.bonds.raid;
  m.team[1].atk=m.max;tick(quick);
  assert.equal(m.status,1);assert.equal(m.oath.phase,0);
});

test('心月狐常规周需四面镜，变招周同一人重复普攻或施招，换人和合击无效',()=>{
  const base=team(0,false,[0],[0]),m=warn(base);
  ready(m,3);tick(base);assert.equal(m.oath.score,5);
  const repeat=restore(base);tick(repeat);assert.equal(repeat.bonds.raid.oath.phase,3);
  ready(m,0);tick(base);won(base);assert.equal(m.oath.score,15);
  const alt=team(0,true,[2],[0]),r=warn(alt);
  r.charge=3;ready(r,3);r.magic.cd.fill(0);
  const first=tick(alt).steps[0];
  assert.equal(first.kind,'combo');assert.equal(first.view.oath.score,0);
  assert.equal(first.view.oath.aux,0);
  assert.equal(r.oath.phase,1);assert.equal(r.oath.score,34);
  const switched=restore(alt),spell=restore(alt);
  ready(switched.bonds.raid,3);switched.bonds.raid.team[1].arts.cd.fill(0);
  tick(switched);assert.equal(switched.bonds.raid.oath.phase,3);
  ready(spell.bonds.raid,0);tick(spell);won(spell);
  assert.equal(B.oathInfo(spell.bonds.raid).value,'招式映照');
  ready(r,3);const auto=restore(alt);tick(alt);won(alt);
  assert.equal(B.oathInfo(r).value,'普攻映照');
  assert.ok(B.turn(G,auto));assert.deepEqual(alt,auto);
});

test('角木蛟常规周首轮先手普攻或破盾，变招周单次扣血一成，分次不累加',()=>{
  const base=team(1),m=warn(base);ready(m,3);tick(base);won(base);
  assert.equal(m.oath.score,1);assert.ok(m.shield);
  const late=team(1,false,[4]),t=warn(late);ready(t,3);
  tick(late);assert.equal(t.oath.phase,1);assert.equal(t.oath.score,0);
  t.team[1].atk=t.shield;tick(late);won(late);assert.equal(t.oath.aux,1);
  const delayed=team(1);tick(delayed);tick(delayed);
  const h=warn(delayed);ready(h,0);tick(delayed);
  ready(h,3);tick(delayed);assert.equal(h.oath.phase,3);
  const alt=team(1,true),other=warn(alt);
  ready(other,3);other.team[1].atk=Math.ceil(other.max/10)-1;
  const exact=restore(alt);exact.bonds.raid.team[1].atk++;
  tick(exact);won(exact);assert.equal(exact.bonds.raid.oath.score,100);
  tick(alt);assert.equal(other.oath.score,99);assert.equal(other.oath.phase,1);
  const hit=tick(alt).steps.find(step=>step.shieldLoss>0);
  assert.equal(hit.view.oath.aux,1);won(alt);
});

test('角木蛟无盾窗口可由同一后手道友先普后招，主角、先手和换人均不顶替',()=>{
  const s=team(1,true,[4,5,0],[0]),m=s.bonds.raid;
  tick(s);tick(s);warn(s);
  assert.equal(m.oath.start,3);assert.equal(m.shield,0);
  // The hero and the fast sword ally also use basics. Only the first tank
  // qualifies. The second tank uses a named skill instead.
  ready(m,3);m.team[2].arts.cd.fill(0);
  const open=tick(s);
  assert.equal(open.steps[0].kind,'combo');
  assert.equal(m.oath.phase,1);assert.equal(m.oath.aux,2);
  assert.equal(B.oathInfo(m).value,'待同人施招');
  const early=structuredClone(s),forged=structuredClone(s);
  Object.assign(early.bonds.raid.oath,{phase:2,aux:34});
  forged.bonds.raid.oath.aux=8;
  assert.throws(()=>restore(early));assert.throws(()=>restore(forged));
  ready(m,0);
  const missed=restore(s),watched=restore(s);
  missed.bonds.raid.team[1].arts.cd.fill(3);
  tick(missed);assert.equal(missed.bonds.raid.oath.phase,3);
  const steps=tick(watched).steps,contact=steps.find(e=>e.slot===1);
  assert.equal(contact.before.oath.phase,1);assert.equal(contact.view.oath.phase,2);
  assert.equal(B.oathInfo(watched.bonds.raid).value,'接招成功');
  assert.ok(contact.actors[1].cast&&contact.actors[1].damage>0);
  assert.ok(B.turn(G,s));assert.deepEqual(s,watched);won(s);
});

test('亢金龙数加盾动作、封招或变招周合击，同一招给多人加盾只记一次',()=>{
  const base=team(2,false,[7,0]),m=warn(base);
  ready(m,3);m.team[1].arts.cd.fill(0);m.team[2].def=100;m.team[2].plan=2;
  tick(base);assert.equal(m.oath.score,2);
  tick(base);won(base);assert.equal(m.oath.score,3);
  const seal=team(2),u=warn(seal);
  u.team[0].response={guard:1,reflect:0,thorns:0,seal:true};
  tick(seal);won(seal);assert.equal(B.oathInfo(u).value,'已封招');
  const alt=team(2,true),r=warn(alt);r.charge=3;
  assert.equal(tick(alt).steps[0].view.oath.phase,2);won(alt);
});

test('房日兔常规周两轮依次施招、普攻，出手时机须一致，可由不同人接力',()=>{
  const base=team(3,false,[0]),m=warn(base);
  ready(m,3);m.team[1].arts.cd.fill(0);tick(base);
  assert.equal(m.oath.phase,1);assert.equal(m.oath.score,2);
  m.team[1].frozen=1;
  const auto=restore(base);tick(base);won(base);assert.equal(m.oath.aux,2);
  assert.ok(B.turn(G,auto));assert.deepEqual(base,auto);
  const fast=team(3,false,[7]),r=warn(fast);
  ready(r,3);r.team[1].arts.cd.fill(0);tick(fast);
  assert.equal(r.oath.score,1);
  const missed=restore(fast);missed.bonds.raid.team[1].frozen=1;
  tick(missed);assert.equal(missed.bonds.raid.oath.phase,3);
  ready(r,3);tick(fast);won(fast);assert.equal(r.oath.aux,1);
});

test('房日兔变招周两次先手招或合击配后手招可截回',()=>{
  const alt=team(3,true,[6,7]),x=warn(alt);
  ready(x,0);tick(alt);won(alt);assert.equal(x.oath.score,2);
  const chase=team(3,true,[0]),y=warn(chase);
  y.charge=3;ready(y,0);tick(chase);won(chase);assert.equal(y.oath.aux,3);
});

test('氐土貉按队内站位追踪两轮，换人无效，清空地影不要求本体溢伤',()=>{
  for(const alt of [false,true]){
    const s=team(4,alt),m=warn(s);ready(m,alt?0:3);
    if(!alt)m.team[1].arts.cd.fill(0);
    tick(s);assert.equal(m.oath.aux,alt?2:1);
    const wrong=restore(s);ready(wrong.bonds.raid,3);
    wrong.bonds.raid.team[alt?1:0].frozen=1;
    tick(wrong);assert.equal(wrong.bonds.raid.oath.phase,3);
    ready(m,3);tick(s);won(s);assert.equal(m.oath.score,2);
  }
  const shadow=team(4),r=warn(shadow);ready(r,3);tick(shadow);
  r.team[1].plan=1;r.team[1].atk=r.minions;
  const step=tick(shadow).steps.find(a=>a.minionLoss);
  assert.equal(step.damage,0);assert.equal(step.view.oath.score,1);won(shadow);
});

test('尾火虎只认有效治疗，变招周封招、先手加盾或普攻加盾均可破阵',()=>{
  const base=team(5,false,[2]),m=warn(base);
  m.team[0].hp=1000000;m.team[1].def=100;m.team[1].plan=2;
  ready(m,3);tick(base);assert.equal(m.oath.score,1);
  tick(base);won(base);
  const early=team(5,true,[7]),x=warn(early);
  ready(x,0);tick(early);won(early);assert.equal(x.oath.aux,2);
  const stopped=team(5,true),y=warn(stopped);
  y.team[0].response={guard:1,reflect:0,thorns:0,seal:true};
  tick(stopped);won(stopped);assert.equal(y.oath.aux,1);
  const late=team(5,true,[4]),r=warn(late);
  r.team[1].def=100;r.team[1].plan=2;
  ready(r,0);tick(late);assert.equal(r.oath.phase,1);
  const missed=restore(late);ready(missed.bonds.raid,0);
  tick(missed);assert.equal(missed.bonds.raid.oath.phase,3);
  ready(r,3);tick(late);won(late);assert.equal(r.oath.aux,3);
});

test('箕水豹毒火命中当场显形。无毒火时按周切换先后手普攻，变招周还可合击',()=>{
  for(const alt of [false,true]){
    const s=team(6,alt),m=warn(s);
    m.poison=1;ready(m,3);
    const last=tick(s).steps.at(-1);
    assert.equal(last.kind,'status');assert.equal(last.view.oath.aux,1);won(s);
    const plain=team(6,alt,alt?[0,1]:[2,4]),r=warn(plain);
    ready(r,3);tick(plain);won(plain);assert.equal(r.oath.score,alt?2:3);
  }
  const combo=team(6,true),x=warn(combo);x.charge=3;
  tick(combo);won(combo);assert.equal(x.oath.aux,2);
});

test('遁走仍结算半血宝匣和当周奖励，观战与自动相同且重载不重复发奖',()=>{
  const s=team(2),m=warn(s);
  const h=s.bonds.hunts;
  h.weekDays=4;h.days=4;
  tick(s);assert.equal(m.oath.phase,1);
  const replay=restore(s);
  tick(s);assert.ok(B.turn(G,replay));assert.deepEqual(s,replay);
  assert.equal(m.oath.phase,3);assert.equal(m.turn,m.oath.start+2);
  assert.equal(m.status,2);assert.ok(m.hp&&m.team.every(u=>u.hp));
  assert.ok(m.huntPrize.box&&m.huntPrize.weekly);assert.equal(h.wins,0);
  assert.equal(h.days,5);assert.equal(h.weekDays,5);
  const done=restore(s);assert.equal(B.turn(G,done),false);assert.deepEqual(done,s);
  const quick=team(2),r=warn(quick);
  r.team[1].atk=r.max;tick(quick);
  assert.equal(r.oath.race,true);assert.equal(r.status,1);assert.deepEqual(restore(quick),quick);
});

test('读档拒收假达成、伪装提前遁走和越界计数，包括镜像位置、影子站位与出手时机',()=>{
  for(let i=0;i<7;i++)for(const alt of [false,true]){
    const s=team(i,alt),m=warn(s);
    for(const fields of [{phase:2},{phase:3},{score:65535},{aux:65535},{race:true}]){
      const bad=structuredClone(s);Object.assign(bad.bonds.raid.oath,fields);
      assert.throws(()=>restore(bad));
    }
    tick(s);
    for(const fields of [{score:65535},{aux:65535}]){
      const bad=structuredClone(s);Object.assign(bad.bonds.raid.oath,fields);
      assert.throws(()=>restore(bad));
    }
    if(i===4){m.oath.aux=4;assert.throws(()=>restore(s))}
    if(i===0&&alt){
      const duplicate=structuredClone(s);
      duplicate.bonds.raid.oath.score=33;assert.throws(()=>restore(duplicate));
      m.oath.aux=1;m.oath.phase=2;assert.throws(()=>restore(s));
    }
    if(i===3&&!alt){m.oath.aux=2;m.oath.phase=2;assert.throws(()=>restore(s))}
    if(i===5&&alt){m.oath.aux=4;m.oath.phase=2;assert.throws(()=>restore(s))}
  }
});
