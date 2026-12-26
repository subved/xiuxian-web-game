'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
const reload=s=>G.restore(JSON.stringify(s));
function trial(id,ids=[0],drill=true,active=[]){
  const s=role(80);s.xp=0;s.known.fill(1);s.active=active;s.clears.fill(1);
  for(const i of ids){
    B.meet(s,i);Object.assign(s.bonds.people[i],{chapter:3,points:220});assert.ok(B.join(s,i));
  }
  assert.ok(B.begin(G,s,0,id,0,drill));
  const m=s.bonds.raid;
  for(const u of m.team){u.hp=u.max=1e7;u.atk=1;u.def=0;u.guard=0}
  return s;
}
function tick(s){
  let e;assert.ok(B.turn(G,s,false,event=>e=event));
  const m=s.bonds.raid;
  assert.deepEqual(e.steps.at(-1).view.legend,m.legend);
  assert.equal(m.teamDamage,m.team.reduce((n,u)=>n+u.dealt,0));
  return e;
}
function near(m,extra=1){
  m.hp=Math.floor(m.max/2)+extra;
  m.team[0].dealt=m.teamDamage=m.max-m.hp;
}
function burst(e){return e.steps.filter(a=>a.kind==='burst')}

test('八位首领在本体首次到达半血时独立出招，观战与直接结算相同，原出手顺序不变',()=>{
  const names=new Set();
  for(const id of B.worldIds){
    const s=trial(id,[0,2,4,7]),m=s.bonds.raid;
    assert.equal(m.oath,undefined);assert.equal(m.legend.half,0);
    near(m);m.team[4].atk=100;
    const sim=structuredClone(s);assert.ok(B.turn(G,sim));
    const e=tick(s);assert.deepEqual(sim,s);
    assert.equal(burst(e).length,1);
    const [a]=burst(e),hit=e.steps[e.steps.indexOf(a)-1];
    assert.ok(hit.before.hp*2>m.max&&hit.view.hp*2<=m.max);
    assert.equal(a.before,hit.view);assert.equal(a.before.legend.half,0);
    assert.equal(a.view.legend.half,1);assert.equal(a.stopped,false);
    assert.ok(a.actors[a.reply].hit&&a.actors.some(u=>u.taken));
    assert.equal(a.legendName,B.halfMove(0,id).name);names.add(a.legendName);
    assert.ok(B.halfGuide(0,id).includes(a.legendName));
    assert.deepEqual(e.steps.filter(x=>['boss','ally'].includes(x.kind)).map(x=>x.slot),
      B.worldOrder(id,m.team.map(u=>u.id)).map(x=>x.slot));
    assert.equal(e.steps.find(a=>a.kind==='boss').chargeMove,undefined);
    assert.equal(m.moves.reached,1);assert.equal(m.moves.used,0);
    assert.equal(m.charge,1);assert.equal(m.turn,1);
    const old=reload(s);assert.deepEqual(old,s);
    const next=tick(old);assert.equal(burst(next).length,0);
    assert.equal(old.bonds.raid.moves.used,1);
    assert.ok(!m.logs.some(l=>/破阵|遁走/.test(l)));
  }
  assert.equal(names.size,8);
});
test('恰好 50% 立即追加，原定首领先动或后动均不会丢失行动，锁定未被消耗',()=>{
  const s=trial(6,[0,4]),m=s.bonds.raid;
  near(m,100);m.team[1].atk=100;m.team[1].arts.cd.fill(2);
  const e=tick(s);
  assert.equal(burst(e)[0].before.hp*2,m.max);
  assert.deepEqual(e.steps.map(a=>a.kind),['ally','burst','ally','boss','ally']);
  const late=trial(2,[4]),n=late.bonds.raid;
  near(n,100);n.team[1].atk=1000;
  const actions=tick(late).steps;
  assert.equal(actions[0].kind,'boss');
  assert.equal(actions.at(-1).kind,'burst');assert.equal(actions.at(-2).slot,1);
  const lock=trial(6),z=lock.bonds.raid;
  z.turn=7;near(z);z.moves.reached=z.moves.used=1;
  const t=tick(lock);
  assert.ok(t.steps.find(a=>a.kind==='boss').chargeMove);
  assert.equal(burst(t).length,0);assert.equal(z.legend.omens.halfDue,8);
  assert.equal(burst(tick(lock)).length,0); // Round 9 is reserved for 天威.
  assert.equal(tick(lock).steps[0].kind,'burst');
  assert.equal(z.legend.half,10);assert.equal(z.legend.omens.halfDue,undefined);
  assert.equal(burst(tick(lock)).length,0);
});
test('合击、持续伤害和反震可触发。半血招不会占用合击、已排定的封招或减伤',()=>{
  const s=trial(6),m=s.bonds.raid;
  near(m);m.charge=3;
  assert.deepEqual(tick(s).steps.slice(0,2).map(a=>a.kind),['combo','burst']);
  assert.equal(m.tally.uses,1);
  const d=trial(6),z=d.bonds.raid;near(z,1e5);z.burn=1;
  assert.deepEqual(tick(d).steps.slice(-2).map(a=>a.kind),['status','burst']);
  const r=trial(2,[4]),h=r.bonds.raid;near(h);h.team[0].response={guard:1,reflect:1,thorns:0};
  h.team[1].hp=0;
  const re=tick(r);assert.equal(re.steps[0].kind,'boss');assert.ok(re.steps[0].damage>0);
  assert.equal(re.steps[1].kind,'burst');assert.equal(burst(re).length,1);
  const f=trial(6,[6]),v=f.bonds.raid;near(v);v.team[1].arts.cd.fill(0);v.team[0].guard=v.team[0].max;
  const fe=tick(f);
  assert.equal(fe.steps.find(a=>a.kind==='boss').stopped,true);
  assert.ok(burst(fe)[0].actors[0].hit);assert.equal(burst(fe)[0].actors[0].taken,0);
  assert.ok(v.team[0].guard<v.team[0].max);
});
test('不锁血、不按累计伤害触发。破盾不触发，直接击败不还击，回血再过线不重放',()=>{
  const s=trial(6),m=s.bonds.raid;near(m);m.shield=m.max;
  assert.equal(burst(tick(s)).length,0);
  const k=trial(6),b=k.bonds.raid;b.team[1].atk=b.max*3;
  assert.equal(burst(tick(k)).length,0);assert.equal(b.status,1);assert.equal(b.legend.half,0);
  const h=trial(0),r=h.bonds.raid;near(r);
  assert.equal(burst(tick(h)).length,1);
  assert.ok(r.hp*2>r.max); // live roots healed the boss after the interrupt
  r.team[1].atk=Math.floor(r.max*.1);
  const again=tick(h);assert.equal(burst(again).length,0);assert.ok(r.hp*2<r.max);
  assert.equal(r.legend.half,1);
});
test('最后一轮依然生效。半血绝招击倒未行动的队员后跳过该席，团灭立即结束',()=>{
  const s=trial(6,[0,4]),m=s.bonds.raid;
  m.turn=29;near(m);m.team[2].hp=1;
  const e=tick(s);
  assert.ok(burst(e)[0].actors[2].fall);assert.ok(!e.steps.some(a=>a.slot===2));
  assert.equal(m.legend.half,30);assert.equal(m.status,2);
  const k=trial(6),b=k.bonds.raid;near(b);
  for(const u of b.team)u.hp=1;
  const events=tick(k);assert.equal(events.steps.at(-1).kind,'burst');
  assert.ok(events.finished);assert.equal(b.status,2);
});
test('未开阵的旧局转入半血规则，老倒计时清除，已过半血不补招，不接受非法触发轮次',()=>{
  const s=trial(6),m=s.bonds.raid;
  for(const half of [-1,1,.5,null]){
    const copy=structuredClone(s);copy.bonds.raid.legend.half=half;assert.equal(B.validate(copy),false);
  }
  m.oath={phase:0,start:0,score:0,aux:0};assert.equal(B.validate(s),false);
  delete m.legend.omens; // A pre-half-strike save also predates the break ledger.
  delete m.legend.half;
  const migrated=reload(s);assert.equal(migrated.bonds.raid.legend.half,0);
  assert.equal(migrated.bonds.raid.oath,undefined);
  near(m,0);m.turn=1;m.moves.reached=1;m.oath.phase=m.oath.start=1;
  const restored=reload(s),r=restored.bonds.raid;
  assert.equal(r.oath,undefined);assert.equal(r.legend.half,undefined);
  for(let i=0;i<3;i++)assert.equal(burst(tick(restored)).length,0);
  assert.equal(r.status,0);assert.ok(!r.logs.some(l=>l.includes('遁走')));
  m.turn=3;m.status=2;m.oath.phase=3;
  const report=reload(s);assert.equal(report.bonds.raid.oath.phase,3);
  assert.equal(B.turn(G,report),false);
});
