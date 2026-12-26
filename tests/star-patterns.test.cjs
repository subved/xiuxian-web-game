'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
function team(id,ids=[0],arts=[]){
  const s=role(80);s.xp=0;s.known.fill(1);s.clears.fill(1);s.active=arts;
  let day=20003;
  while(B.huntId(day)!==id)day++;
  s.clock=day*B.day;
  for(const i of ids){
    B.meet(s,i);Object.assign(s.bonds.people[i],{chapter:3,points:200});
    assert.ok(B.join(s,i));
  }
  B.tick(s,0);
  assert.ok(B.begin(G,s,4,id));
  const m=s.bonds.raid;
  assert.deepEqual(m.legend,{kind:10+id,stack:0,phase:0,aux:0,half:0,omens:{records:[]}});
  for(const u of m.team)Object.assign(u,{hp:1e7,max:1e7,atk:100,def:0});
  return s;
}
function tick(s,end=s.bonds.raid.turn+1){
  const m=s.bonds.raid;
  let event;
  while(m.turn<end){
    assert.ok(B.turn(G,s,false,e=>event=e));
    const steps=event.steps;
    assert.ok(steps.filter(a=>a.kind==='boss').length<=1);
    assert.deepEqual(steps.at(-1).view.legend,m.legend);
    assert.equal(steps.reduce((a,b)=>a+b.damage,0),event.damage);
    assert.equal(m.legend.aux,0);
    assert.ok(B.validHuntFight(m));
  }
  return event;
}
function ready(m,value){
  m.magic.cd.fill(value);
  for(const u of m.team.slice(1))u.arts.cd.fill(value);
}
const resume=s=>G.restore(JSON.stringify(s));
test('七宿特性各自保存，变招预告与逐人快照同步，拒收越界计数',()=>{
  for(let id=0;id<7;id++){
    const s=team(id,[7,0,2,4],[0]),m=s.bonds.raid;
    tick(s,5);const f=B.bossTell(m);
    assert.ok(f.hot&&f.name&&f.hint&&f.value&&B.bossGuide(4,id));
    assert.equal(B.huntMove(m,6),f.name);
    assert.equal(B.huntHint(m),f.hint);
    const restored=resume(s);
    for(const prop of ['kind','phase','stack','aux']){
      const bad=structuredClone(s);
      bad.bonds.raid.legend[prop]=99;
      assert.throws(()=>resume(bad));
    }
    assert.deepEqual(tick(s),tick(restored));
    assert.deepEqual(s,restored);
    assert.equal(B.huntMove(m,7),m.hunt.exposed?'':'追击');
  }
});
test('七宿实际出招名与蓄势预告、伤害记录和破招结果相符，旧档保留原招名',()=>{
  const names=['术镜','逆鳞甲','万雷天劫','折返','孤影','余烬','浮痕'];
  for(const [id,name] of names.entries()){
    const s=team(id,id===5?[2]:[0],[0]);
    if(id===5){tick(s,2);s.bonds.raid.team[1].guard=1}
    tick(s,5);
    const saved=resume(s),m=saved.bonds.raid;
    assert.equal(B.huntMove(m,6),name);
    const boss=tick(saved).steps.find(a=>a.kind==='boss');
    const prefix='第 6 轮 · '+name+' · ';
    assert.ok(boss.view.logs.some(line=>line.startsWith(prefix+'伤害 ')));
    assert.ok(m.logs.some(line=>line.startsWith(prefix)&&line.includes('破招')));
    assert.deepEqual(saved,resume(saved));
  }
  const old=team(2,[0],[0]),m=old.bonds.raid;
  delete m.oath;delete m.legend;
  while(m.turn<6)assert.ok(B.turn(G,old));
  assert.ok(m.logs.some(line=>line.startsWith('第 6 轮 · 雷印 · 伤害 ')));
  assert.deepEqual(old,resume(old));
});
test('心月狐破镜后改考前后招式、前后普攻，不能靠同一种招式通吃三镜',()=>{
  const s=team(0,[0],[0]),m=s.bonds.raid;
  tick(s,5);assert.equal(B.huntMove(m,6),'术镜');
  ready(m,3);const missed=resume(s);
  ready(m,0);tick(s);
  assert.equal(m.legend.phase,2);
  tick(missed);assert.equal(missed.bonds.raid.legend.phase,0);
  tick(s,8);assert.equal(B.huntMove(m,9),'凡镜');
  ready(m,3);tick(s);assert.equal(m.hunt.breaks,3);assert.equal(m.legend.phase,0);
});
test('角木蛟连续破甲提高下一次盾量，失手恢复初始厚度',()=>{
  const s=team(1),m=s.bonds.raid;
  tick(s,2);
  for(const rate of [15,20,30]){
    assert.equal(m.shield,Math.round(m.max*rate/1000));
    m.team[1].atk=rate===30?1:1e7;
    tick(s,m.turn+3);
  }
  assert.equal(m.shield,Math.round(m.max*.015));assert.equal(m.hunt.breaks,2);
});
test('亢金龙三珠天劫护一人不足以破招，全队护盾或打断可破，反噬只结算一次',()=>{
  const s=team(2),m=s.bonds.raid;
  tick(s,5);
  assert.equal(B.huntMove(m,6),'万雷天劫');
  m.team[m.hunt.mark].guard=1e7;
  const full=resume(s),stop=resume(s);
  for(const u of full.bonds.raid.team)u.guard=1e7;
  stop.bonds.raid.team[0].response={guard:1,reflect:0,thorns:0,seal:true};
  tick(s);assert.equal(m.hunt.exposed,undefined);
  tick(full);assert.equal(full.bonds.raid.hunt.exposed,true);
  const event=tick(stop);
  const strike=event.steps.find(a=>a.kind==='boss');
  assert.ok(strike.stopped&&strike.actors.every(u=>!u.taken));
  assert.equal(strike.damage,Math.round(m.max*.01));
  assert.equal(stop.bonds.raid.hunt.exposed,true);
  assert.equal(stop.bonds.raid.legend.stack,0);
  assert.deepEqual(stop,resume(stop));
});
test('房日兔先手命中转逐日，未施招后折返，主角可以后手追上',()=>{
  const s=team(3,[7],[0]),m=s.bonds.raid;
  tick(s,5);assert.equal(B.huntMove(m,6),'逐日');
  ready(m,3);tick(s);assert.equal(m.hunt.breaks,1);
  tick(s,8);assert.equal(B.huntMove(m,9),'折返');
  ready(m,0);tick(s);assert.equal(m.hunt.breaks,2);
});
test('氐土貉模仿上一轮破招时实际命中本体的招式数量，孤影可由三招逼出',()=>{
  const s=team(4,[7,0],[0]),m=s.bonds.raid;
  tick(s,2);const hp=m.minions/2;
  ready(m,3);tick(s,5);assert.equal(m.minions,hp);
  ready(m,0);tick(s);assert.equal(m.hunt.breaks,1);
  assert.ok(m.logs.some(s=>s.includes('连招逼出孤影')));
  tick(s,8);assert.equal(m.minions,3*hp);
});
test('尾火虎在护盾和治疗之间切换，同一个护盾无法应付余烬',()=>{
  const s=team(5,[2]),m=s.bonds.raid;
  tick(s,2);m.team[1].guard=1;tick(s,5);
  assert.equal(B.huntMove(m,6),'余烬');
  const blocked=resume(s);
  blocked.bonds.raid.team[1].frozen=1;
  blocked.bonds.raid.team[0].guard=1;
  tick(blocked);assert.equal(blocked.bonds.raid.hunt.exposed,undefined);
  tick(s,8);assert.equal(B.huntMove(m,9),'怒扑');
  m.team[1].guard=1;tick(s);assert.equal(m.hunt.breaks,3);
});
test('箕水豹深潜按轮数记录持续伤害，浮痕连招可连续破招，毒火才可逼回深潜',()=>{
  const s=team(6,[0],[0]),m=s.bonds.raid;
  tick(s,2);m.poison=1;tick(s);
  assert.equal(m.legend.phase,1);
  m.poison=m.burn=2;tick(s);assert.equal(m.legend.stack,1);
  tick(s);assert.equal(m.legend.stack,2);
  const noCast=resume(s);ready(noCast.bonds.raid,3);
  tick(noCast);assert.equal(noCast.bonds.raid.hunt.exposed,undefined);
  ready(m,0);tick(s);assert.equal(m.hunt.exposed,true);
  tick(s,9);assert.equal(m.legend.phase,2);
  tick(s,11);ready(m,0);tick(s);assert.equal(m.hunt.exposed,true);assert.equal(m.legend.phase,2);
  tick(s,14);m.poison=1;tick(s);assert.equal(m.legend.phase,1);
});
test('新版角木蛟按 1.5%、2%、3% 破盾。旧战读档保留盾量、反噬和狂怒',()=>{
  for(const old of [false,true]){
    let s=team(1);
    const q=s.bonds.raid;
    assert.equal(q.magic.balance,128);
    if(old){delete q.magic.balance;delete q.magic.kit.balance}
    tick(s,2);
    const rates=old?[16,22,28]:[15,20,30];
    for(const rate of rates){
      s=resume(s);
      const m=s.bonds.raid;
      assert.equal(m.shield,Math.round(m.max*rate/1000));
      assert.ok(B.bossTell(m).value.includes(rate/10+'%'));
      assert.equal(B.huntPressure(21,1,2,m),old?100:105);
      assert.ok(B.bossGuide(4,2,m).includes(old?'1.2%':'1%'));
      const invalid=structuredClone(s);
      const book=invalid.bonds.raid.magic;
      if(old)book.balance=book.kit.balance=117;
      else{delete book.balance;delete book.kit.balance}
      assert.throws(()=>resume(invalid));
      m.team[1].atk=1e7;tick(s,m.turn+3);
    }
  }
});

test('三珠天劫新战 130%，117 与更早已开战快照保留 132%，预告与出手一致',()=>{
  const s=team(2);
  tick(s,5);
  for(const version of [128,121,117,undefined]){
    const book=s.bonds.raid.magic;
    if(version)book.balance=book.kit.balance=version;
    else{delete book.balance;delete book.kit.balance}
    const m=resume(s).bonds.raid,value=version===128||version===121?30:32;
    assert.ok(B.bossTell(m).hint.includes('增强 '+value+'%'));
    assert.ok(B.bossGuide(4,2,m).includes('+'+value+'%'));
    m.turn++;
    assert.equal(B.starStrike(m),(100+value)/100);
  }
});
