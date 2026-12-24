'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role,completeRaid}=require('./game-ui.cjs'),B=G.Bonds;
const reload=s=>G.restore(JSON.stringify(s));
const defaults=['追风剑式','万剑归宗','回春术','缠藤咒','惊雷诀','镇岳印','霜华引','潮生诀','赤焰轮','焚心诀',
  '灵狐幻影','幽冥刺','聚宝灵阵','仙露甘霖','寒梅剑诀','血煞诀','御风诀','星辰引','龙息诀','五行诀','青竹灵息'];
function party(ids=[20,10,2,12],points=800){
  const s=role(80);
  s.clears.fill(1);s.known.fill(5);s.active=[12,6,13];
  for(const i of ids){
    B.meet(s,i);
    Object.assign(s.bonds.people[i],{points,chapter:3});
    assert.ok(B.join(s,i));
  }
  return s;
}
function start(s,target=6,drill=true){
  assert.ok(B.begin(G,s,0,target,0,drill));
  const m=s.bonds.raid;
  // Keep the party alive and the boss above its gates to isolate cast timing.
  for(const u of m.team){u.hp=u.max=10000000;u.atk=100;u.def=1000000}
  return m;
}
function tick(s){
  let event;
  assert.ok(B.turn(G,s,false,e=>event=e));
  return event;
}

test('21 名同伴各有三种传承，按好感解锁，不能选未结识的同伴或无效招式',()=>{
  assert.equal(B.roster.length,defaults.length);
  for(const {id,name,sect} of B.roster){
    const s=party([id]),p=s.bonds.people[id],names=[];
    assert.equal(B.chooseCompanion(s,(id+1)%B.roster.length,0),false);
    for(const [choice,points] of [200,400,800].entries()){
      const info=B.companionInfo(G,id,choice);
      names.push(info.name);
      if(id<10){
        const spell=G.spells[info.spell];
        assert.equal(G.schools[spell.school].name,sect,name);
        assert.equal(info.name,spell.name);
        assert.equal(info.cd,spell.cd);
      }
      p.points=points-1;
      const before=p.choice;
      assert.equal(B.chooseCompanion(s,id,choice),false,name);
      assert.equal(p.choice,before);
      p.points=points;
      assert.ok(B.chooseCompanion(s,id,choice),name);
      assert.equal(p.choice,choice);
    }
    assert.equal(names[0],defaults[id]);
    assert.equal(new Set(names).size,3,name);
    for(const bad of [-1,3,1.5,'0',null])assert.equal(B.chooseCompanion(s,id,bad),false);
    assert.equal(p.choice,2);
    p.points=399;
    const saved=reload(s);
    assert.equal(start(saved).team[1].arts.choice,0,name);
    assert.equal(saved.bonds.people[id].choice,2);
  }
});

test('63 种传承逐一实战，专属优先，独立冷却，每人每轮最多施法一次，战报与实际招式相符',()=>{
  for(let id=0;id<B.roster.length;id++)for(let choice=0;choice<3;choice++){
    const s=party([id]);
    assert.ok(B.chooseCompanion(s,id,choice));
    const info=B.companionInfo(G,id,choice),m=start(s),u=m.team[1];
    const counts=[0,0],hero=[0,0,0],ready=[3-id%3,1];
    for(let t=1;t<=10;t++){
      const e=tick(s),a=e.actors[1],slot=ready.findIndex(round=>round<=t);
      const tag=B.roster[id].name+' '+info.name+' 第 '+t+' 轮';
      assert.equal(a.skill,slot+1,tag);
      assert.equal(a.cast,slot>=0,tag);
      if(slot>=0){
        const name=slot===0?B.roster[id].skill:info.name;
        assert.equal(a.name,name,tag);
        assert.ok(m.logs.includes('第 '+t+' 轮 · '+B.roster[id].name+' · '+name),tag);
        if(slot===1)assert.equal(a.spell,info.spell,tag);
        ready[slot]=t+(slot===0?info.signatureCd:info.cd);
        counts[slot]++;
      }
      if(e.art>=0)hero[m.magic.active.indexOf(e.art)]++;
      assert.deepEqual(u.arts.counts,counts,tag);
      assert.deepEqual(m.team[0].arts.counts,hero,tag);
    }
    assert.ok(counts.every(Boolean)&&hero.every(Boolean));
  }
});

test('两名队友同轮施放控制传承，普通轮不封招，蓄势轮全队只计一次',()=>{
  for(const charged of [false,true]){
    const s=party([3,6,0,1]),m=start(s);
    // Delay 缠藤咒 and 霜华引 together so both are ready after the warning.
    m.team[1].frozen=m.team[2].frozen=1;
    if(charged){
      m.hp=Math.floor(m.max*.64);
      m.team[0].dealt=m.teamDamage=m.max-m.hp;
    }
    tick(s);
    const e=tick(s);
    assert.deepEqual(e.actors.slice(1,3).map(a=>a.name),['缠藤咒','霜华引']);
    assert.equal(e.stopped,false);
    if(charged){
      assert.ok(e.chargeMove.resisted&&!e.chargeMove.blocked);
      assert.equal(m.moves.resisted,1);
    }else assert.equal(e.chargeMove,undefined);
  }
});

test('队友与主角分别保存灼烧，两轮后消退，中途读档不重复计为施法',()=>{
  const s=party([9],200),m=start(s);
  const first=tick(s);
  assert.equal(first.art,12);
  assert.equal(first.actors[1].spell,12);
  const arts=m.team[1].arts;
  assert.equal(arts.ember.turns,2);
  assert.notEqual(arts.ember,m.magic.ember);
  for(const turn of [1,0]){
    const resumed=reload(s);
    assert.deepEqual(tick(resumed),tick(s));
    assert.equal(arts.ember?.turns??0,turn);
    assert.equal(arts.counts[1],1);
  }
});

test('冰封和封术延后已就绪的招式，解除后先放专属，另一门保留到下一轮',()=>{
  for(const freeze of [true,false]){
    const s=party([5,0,1,18]),m=start(s,3);
    if(freeze)m.team[1].frozen=1;
    else m.bossState.silence=true;
    const e=tick(s);
    assert.equal(e.actors[1].cast,false);
    if(!freeze)assert.ok(e.actors.every(a=>!a.cast));
    assert.deepEqual(m.team[1].arts.counts,[0,0]);
    const saved=reload(s);
    assert.equal(tick(saved).actors[1].skill,1);
    assert.equal(tick(saved).actors[1].skill,2);
    assert.deepEqual(saved.bonds.raid.team[1].arts.counts,[1,1]);
  }
});

test('破盾留招只保留专属，半血和濒危援救不能绕过专属冷却',()=>{
  const s=party([5],200);
  assert.ok(B.plan(s,5,5));
  const m=start(s);
  assert.equal(tick(s).actors[1].skill,2);
  assert.equal(tick(s).actors[1].skill,0);
  m.shield=1e6;
  assert.equal(tick(s).actors[1].skill,1);
  assert.notEqual(tick(s).actors[1].skill,1);
  for(const plan of [4,6]){
    const actor=party([5],200);
    assert.ok(B.plan(actor,5,plan));
    const raid=start(actor),hero=raid.team[0];
    hero.hp=hero.max/10;
    const rescue=tick(actor).actors[1];
    assert.equal(rescue.skill,1);
    assert.ok(rescue.healed>0);
    hero.hp=hero.max/10;
    assert.notEqual(tick(actor).actors[1].skill,1);
  }
});

test('五人队中途改选传承、提升好感和精进只影响下一场，读档续战计数和出招一致',()=>{
  const s=party(),m=start(s);
  tick(s);
  const other=reload(s);
  const p=other.bonds.people[20];
  p.points=1000;other.bonds.shards=3;
  assert.ok(B.spend(other,0,20));
  assert.ok(B.chooseCompanion(other,20,2));
  const resumed=reload(other);
  while(!m.status)assert.deepEqual(tick(resumed),tick(s));
  assert.deepEqual(reload(resumed).bonds.raid,m);
  assert.equal(B.turn(G,resumed),false);
  resumed.bonds.raid=null;
  const next=start(resumed).team[1];
  assert.deepEqual([next.skill,next.arts.favor,next.arts.choice],[2,1000,2]);
  assert.deepEqual(next.arts.counts,[0,0]);
  assert.equal(tick(resumed).actors[1].name,B.roster[20].skill);
  assert.equal(tick(resumed).actors[1].name,B.companionInfo(G,20,2).name);
});

test('旧五人战斗保持原技能节奏和次数，结束后才启用新技能',()=>{
  const s=party(),m=start(s,6,false);
  for(const u of m.team)delete u.arts;
  delete m.oath;delete m.legend;delete m.bossState;
  tick(s);
  const saved=reload(s);
  for(const ids of [[10],[12],[20,2]]){
    const e=tick(saved);
    assert.deepEqual(e.actors.filter(a=>a.id>=0&&a.cast).map(a=>a.id),ids);
  }
  assert.ok(completeRaid(saved));
  assert.equal(B.worldRemaining(saved),B.worldLimit-1);
  saved.bonds.raid=null;
  assert.ok(start(saved).team.every(u=>u.arts));
});

test('读档拒绝混用新旧战斗快照、未解锁传承、异常冷却和虚增次数',()=>{
  const s=party();
  start(s);tick(s);reload(s);
  for(const change of [
    b=>b.people[20].choice=3,b=>delete b.raid.team[2].arts,b=>delete b.raid.bossState,
    b=>b.raid.team[0].arts.counts=[1,0],b=>b.raid.team[0].arts.counts=[1,1,0],
    b=>b.raid.team[1].arts={...b.raid.team[1].arts,choice:2,favor:799},
    b=>b.raid.team[1].arts.favor=1001,b=>b.raid.team[1].arts.choice=-1,
    b=>b.raid.team[1].arts.cd=[5,0],b=>b.raid.team[1].arts.cd=[0,8],
    b=>b.raid.team[0].arts.ember={damage:1,turns:2},b=>b.raid.team[2].arts.ember={damage:1,turns:3},
    b=>b.raid.team[1].arts.counts=[1,1],b=>b.raid.team[1].arts.counts=[-1,0]
  ]){
    const copy=structuredClone(s);change(copy.bonds);
    assert.throws(()=>reload(copy),String(change));
  }
});
