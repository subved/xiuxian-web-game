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
  assert.deepEqual(e.steps.at(-1).view.oath,m.oath);
  assert.equal(m.teamDamage,m.team.reduce((n,u)=>n+u.dealt,0));
  return e;
}
function lower(m,pct=45){
  const loss=m.hp-Math.floor(m.max*pct/100);
  assert.ok(loss>0);m.hp-=loss;m.teamDamage+=loss;m.team[0].dealt+=loss;
}
function warn(s){
  const m=s.bonds.raid;lower(m);tick(s);
  assert.deepEqual(m.oath,{phase:1,start:1,score:0,aux:0});
  return m;
}

test('八道速攻阵各有提示和固定截止轮。以轮末气血为准，过期、首轮击杀和旧档不触发',()=>{
  const distinct=new Set();
  for(const id of B.worldIds){
    const s=trial(id),m=s.bonds.raid;
    const info=B.oathInfo(m),guide=B.oathGuide(0,id);
    distinct.add(info.name);
    assert.ok(guide.includes(info.name)&&guide.includes(info.hint)&&guide.includes(String(info.limit)));
    assert.ok(info.hint.length<=22&&info.value.length<=8);
    const old=structuredClone(s),legacy=old.bonds.raid;
    delete legacy.oath;lower(legacy);
    for(let i=0;i<4;i++)tick(old);
    assert.equal(B.oathInfo(legacy),undefined);
    assert.deepEqual(reload(old),old);
    while(m.turn<info.limit-1)tick(s);
    const late=reload(s);
    lower(m);tick(s);
    assert.equal(m.oath.start,info.limit);assert.equal(m.oath.phase,1);
    assert.deepEqual(reload(s),s);
    tick(late);lower(late.bonds.raid);tick(late);assert.equal(late.bonds.raid.oath.phase,0);
  }
  assert.equal(distinct.size,8);
  const tree=trial(0),m=tree.bonds.raid;
  lower(m,49);tick(tree);
  assert.ok(m.hp*2>m.max);assert.equal(m.oath.phase,0);
  const quick=trial(8),r=quick.bonds.raid;
  r.team[1].atk=r.max;tick(quick);
  assert.equal(r.status,1);assert.equal(r.oath.phase,0);
});

test('狼群需救援两次，树皇可削根两次或用三次道友招式阻止遁走',()=>{
  const wolf=trial(8),guard=warn(wolf);
  guard.team[1].plan=3;guard.team[1].def=100;
  const brace=tick(wolf);
  assert.equal(guard.oath.score,1);assert.equal(guard.oath.phase,1);
  assert.equal(brace.steps[0].before.oath.score,0);assert.equal(brace.steps[0].view.oath.score,1);
  const resume=reload(wolf);tick(resume);assert.equal(resume.bonds.raid.oath.phase,2);
  const medic=trial(8,[2]),help=warn(medic);
  help.team[1].plan=3;help.team[1].def=100;
  const cover=tick(medic);
  assert.ok(cover.actors[1].healed>0&&cover.actors[0].shield);
  assert.equal(help.oath.score,1); // 同一次治疗兼加盾，只算一次行动。
  tick(medic);assert.equal(help.oath.phase,2);
  const small=trial(0),tree=warn(small),root=Math.round(tree.max*.015);
  tree.team[1].atk=root;tree.team[1].plan=1;
  const cut=tick(small).steps[0];
  assert.equal(cut.minionLoss,root);assert.equal(cut.damage,0);assert.equal(tree.oath.aux,1);
  assert.equal(tree.oath.phase,1);tick(small);assert.equal(tree.oath.phase,2);
  const pair=trial(0),both=warn(pair);both.charge=3;both.team[1].plan=1;
  const burstRoots=tick(pair);
  assert.equal(burstRoots.steps[0].kind,'combo');assert.equal(burstRoots.steps[0].view.oath.aux,1);
  assert.equal(both.oath.aux,2);assert.equal(both.oath.phase,2);
  const large=trial(0,[0,1,14,16]),burst=warn(large);
  tick(large);assert.equal(burst.oath.phase,2);assert.equal(burst.oath.score,3);assert.equal(burst.oath.aux,0);
});

test('魔蛟只计首领之后命中和打断，朱雀要打断或使涅槃落空',()=>{
  const s=trial(1,[2,5]),m=warn(s);
  const e=tick(s);
  assert.equal(e.steps.find(a=>a.kind==='boss').view.oath.score,0);
  assert.equal(e.steps.at(-2).view.oath.score,1);
  assert.equal(m.oath.score,2);assert.equal(m.oath.phase,2);
  const seal=trial(1,[2]),other=warn(seal);other.charge=3;
  const stopped=tick(seal);
  assert.ok(stopped.chargeMove.blocked);assert.equal(other.oath.phase,2);
  for(const interrupt of [false,true]){
    const fire=trial(2),bird=warn(fire);
    if(interrupt)bird.charge=3;
    else{bird.legend.stack=0;lower(bird,19)}
    const round=tick(fire);
    if(interrupt)assert.ok(round.chargeMove.blocked);
    else{assert.equal(round.rebirth,false);assert.equal(bird.legend.phase,2)}
    assert.equal(bird.oath.phase,2);assert.deepEqual(reload(fire),fire);
  }
});

test('魔尊需要治疗配合毒火或打断，玄武只计同一击的破盾与本体总和',()=>{
  for(const dot of [false,true]){
    const s=trial(3,[2]),m=warn(s);
    if(dot)m.poison=2;else m.charge=3;
    const e=tick(s);
    if(dot){
      assert.equal(e.steps.at(-1).kind,'status');
      assert.equal(e.steps.at(-1).before.oath.score,2);
    }else assert.equal(e.steps.find(a=>a.kind==='boss').view.oath.score,1);
    assert.equal(m.oath.score,3);assert.equal(m.oath.phase,2);
  }
  const s=trial(4),m=warn(s);
  const exact=Math.ceil(m.max/10);
  m.shield=Math.floor(exact/2);
  m.team[1].atk=exact-1;
  const full=reload(s);full.bonds.raid.team[1].atk=exact;
  const short=tick(s);
  assert.equal(short.steps[0].damage+short.steps[0].shieldLoss,exact-1);
  assert.equal(m.oath.score,9);assert.equal(m.oath.phase,1);
  const split=tick(full).steps[0];
  assert.equal(split.damage+split.shieldLoss,exact);assert.equal(split.view.oath.phase,2);
});

test('烛九阴可用主角连续施招或合击配合打断，天龙要求三种不同动作',()=>{
  const s=trial(5,[0],true,[0,1,2]),m=warn(s);
  tick(s);assert.equal(m.oath.aux,1);assert.equal(m.oath.phase,1);
  const t=reload(s);
  tick(t);assert.equal(t.bonds.raid.oath.aux,2);assert.equal(t.bonds.raid.oath.phase,2);
  for(const id of [5,6]){
    const q=trial(id),r=warn(q);r.charge=3;
    const e=tick(q),boss=e.steps.find(a=>a.kind==='boss');
    assert.equal(e.steps[0].kind,'combo');assert.equal(e.steps[0].view.oath.score,1);
    assert.ok(boss.chargeMove.blocked);assert.equal(boss.view.oath.phase,2);
    if(id===6){
      assert.equal(boss.before.oath.score,2);
      assert.equal(boss.view.oath.aux,1|4|8);
    }
    assert.deepEqual(reload(q),q);
  }
});

test('八位首领给足两整轮。失败按伤害结算，观战、自动、旧存档均不改次数或重复发奖',()=>{
  for(const id of B.worldIds){
    const s=trial(id,[0],false),m=warn(s);
    const direct=structuredClone(s);
    tick(s);assert.equal(m.oath.phase,1);assert.equal(m.status,0);
    const t=reload(s);
    tick(t);assert.ok(B.turn(G,direct));assert.ok(B.turn(G,direct));
    assert.deepEqual(t,direct);
    const b=t.bonds,r=b.raid;
    assert.equal(r.turn,3);assert.equal(r.status,2);assert.equal(r.oath.phase,3);
    assert.ok(r.hp&&r.team.some(u=>u.hp));assert.equal(b.worldWins,0);
    assert.equal(b.worldUsed,1);assert.equal(r.first,false);
    const loot=B.raidLoot(r,false);
    assert.equal(b.medals,loot.medals);assert.equal(b.shards,loot.shards);
    assert.equal(b.ores[loot.index],loot.ore);
    assert.ok(r.logs.some(line=>line.includes('首领遁走')));
    const done=reload(t);assert.equal(B.turn(G,done),false);assert.deepEqual(done,t);
  }
  const s=trial(8,[0],false),m=warn(s);
  tick(s);m.team[1].atk=m.max;
  tick(s);assert.equal(m.status,1);assert.equal(m.first,true);
  assert.equal(m.oath.phase,2);assert.equal(m.oath.race,true);
  assert.equal(s.bonds.worldWins,1);assert.deepEqual(reload(s),s);
});

test('拒绝越界进度、伪造达成、天龙标记不一致和提前两轮施招',()=>{
  for(const id of B.worldIds){
    const s=trial(id),m=warn(s);tick(s);assert.equal(m.oath.phase,1);
    for(const fields of [{score:65535},{aux:65535},{phase:2},{phase:3},{race:true},{start:0}]){
      const bad=structuredClone(s);Object.assign(bad.bonds.raid.oath,fields);
      assert.throws(()=>reload(bad));
    }
    if(id===6){
      m.oath.aux=0;m.oath.score=1;assert.throws(()=>reload(s));
    }else if(id===5){
      m.oath.phase=2;m.oath.aux=2;assert.throws(()=>reload(s));
    }
  }
});
