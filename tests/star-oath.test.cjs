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
  assert.deepEqual(event.steps.at(-1).view.legend,m.legend);
  assert.equal(m.teamDamage,m.max-m.hp);
  assert.equal(m.teamDamage,m.team.reduce((n,u)=>n+u.dealt,0));
  return event;
}
function near(m,extra=1){
  m.hp=m.max/2+extra;
  m.team[0].dealt=m.teamDamage=m.max-m.hp;
}
test('七宿两周轮换均可即时触发，各有目标与绝招。读档后奖励与完整模拟一致',()=>{
  const names=new Set(B.worldIds.map(id=>B.halfMove(0,id).name));
  for(const alt of [false,true])for(let id=0;id<7;id++){
    const s=team(id,alt,[0,2,4,7]),m=s.bonds.raid;near(m);
    const sim=structuredClone(s),e=tick(s);
    assert.ok(B.turn(G,sim));assert.deepEqual(sim,s);
    const bursts=e.steps.filter(step=>step.kind==='burst');assert.equal(bursts.length,1);
    const a=bursts[0];names.add(a.legendName);
    assert.ok(B.halfGuide(4,id).includes(a.legendName));assert.equal(m.legend.half,1);
    assert.deepEqual(e.steps.filter(a=>a.kind!=='burst').map(a=>a.slot),
      B.huntOrder(id,m.team.map(u=>u.id)).map(a=>a.slot));
    assert.equal(a.actors.filter(u=>u.hit).length,[2,2,5,5,3,5,5][id]);
    assert.equal(m.hunt.breaks,0);assert.equal(m.charge,1);
    const resumed=restore(s);
    resumed.bonds.raid.team[1].atk=m.max;
    while(B.turn(G,resumed,false,e=>assert.ok(!e.steps.some(a=>a.kind==='burst')))){}
    assert.equal(resumed.bonds.raid.status,1);
    assert.equal(resumed.bonds.raid.huntPrize.box,true);
    const done=restore(resumed);assert.equal(B.turn(G,done),false);assert.deepEqual(done,resumed);
  }
  assert.equal(names.size,15);
});
test('半血插招与七宿破招同轮时不会额外推进破招、怒意、冷却或雷印',()=>{
  for(let id=0;id<7;id++){
    const s=team(id,false,[0,2,4,7]),m=s.bonds.raid;
    tick(s);tick(s);near(m);
    m.team.slice(1).forEach(u=>{u.dealt=0;u.atk=Math.round(m.max*.03)});
    const old=structuredClone(s);delete old.bonds.raid.legend.half;
    const e=tick(s),baseline=tick(old);
    assert.equal(e.steps.filter(a=>a.kind==='burst').length,1);
    assert.equal(e.steps.filter(a=>a.kind==='boss').length,1);
    assert.deepEqual(e.steps.filter(a=>a.kind!=='burst').map(a=>a.kind),baseline.steps.map(a=>a.kind));
    assert.equal(m.legend.half,3);assert.equal(m.charge,old.bonds.raid.charge);
    assert.deepEqual(m.magic.cd,old.bonds.raid.magic.cd);
    assert.equal(m.hunt.mark,undefined);assert.ok(m.hunt.breaks<=1);
    assert.equal(m.logs.filter(l=>l.includes('半血狂怒')).length,1);
    assert.ok(B.validate(s));
  }
});
test('第 20 轮和第 1 轮的半血绝招伤害相同，不随爆发量增加',()=>{
  for(const id of [0,5,6]){
    const compare=(turn,atk)=>{
      const s=team(id),m=s.bonds.raid;m.turn=turn;near(m);m.team[1].atk=atk;
      const hit=tick(s).steps.find(a=>a.kind==='burst');
      return hit.actors.map(a=>a.taken);
    };
    assert.deepEqual(compare(0,100),compare(19,10000000));
  }
});
