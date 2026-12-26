'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
const reload=s=>G.restore(JSON.stringify(s));

function fight(id,ids=[0],bind=false){
  const s=role(80);s.xp=0;
  if(bind){s.known[4]=1;s.active=[4]}
  for(const i of ids){
    B.meet(s,i);Object.assign(s.bonds.people[i],{points:210,chapter:3});
    assert.ok(B.join(s,i));
  }
  assert.ok(B.begin(G,s,0,id,0,true));
  const m=s.bonds.raid;assert.equal(m.rules,75);
  // Keep test battles alive while isolating one effect at a time.
  for(const u of m.team){u.hp=u.max=1e7;u.atk=1;u.def=0}
  if(bind)m.magic.cd[4]=3; // 缠藤咒与洛凝月在第三轮同时封招
  return s;
}
function tick(s){
  let e;assert.ok(B.turn(G,s,false,event=>e=event));
  const m=s.bonds.raid;
  assert.equal(m.teamDamage,m.team.reduce((n,u)=>n+u.dealt,0));
  return e;
}
function lower(m,pct=64){
  const d=m.hp-Math.floor(m.max*pct/100);assert.ok(d>=0);
  m.hp-=d;m.teamDamage+=d;m.team[0].dealt+=d;
}
function corrupt(s,fields){
  const bad=structuredClone(s);Object.assign(bad.bonds.raid.moves,fields);
  assert.throws(()=>reload(bad));
}

test('普攻与群攻只在普通轮扣防前增加 10% 和 5%，天威、合击打断轮不增伤',()=>{
  for(const rules of [70,74,75]){
    const s=fight(1),m=s.bonds.raid;m.rules=rules;
    if(rules<75){delete m.oath;delete m.legend;m.power=B.v74WorldPower(m.target)}
    for(const u of m.team)u.def=400;
    const hit=(factor,bonus=0)=>Math.round(m.power*factor*(1+(rules>=74?bonus:0))-400);
    assert.equal(tick(s).actors[1].taken,hit(1.22,.10));
    tick(s);
    assert.equal(tick(s).actors[0].taken,hit(.84,.05));
    tick(s);
    assert.equal(tick(s).actors[1].taken,hit(.84)+1.5e6);
    lower(m);tick(s);m.charge=3;
    const ev=tick(s);
    assert.ok(ev.technique.blocked);
    assert.equal(ev.actors[1].taken,hit(1.22*1.15*(rules===75?1.25:1)));
  }
});

test('八位首领在第 7、17 轮按战况预告，读档后锁定名单与轻重系数不变',()=>{
  const all=[0,1,2,3];
  for(const [id,name,slots,k] of [
    [8,'裂月噬心',[2],30],[0,'万根锁魂',[1,3],20],[1,'冰棺沉渊',[1,2],20],
    [2,'赤羽坠日',all,10],[3,'冥王夺魄',[3],30],[4,'镇岳沉碑',[3],30],
    [5,'刹那千年',[2,0],20],[6,'九霄劫雷',all,10]
  ])for(const turn of [8,18]){
    const s=fight(id,[0,1,5]),m=s.bonds.raid;
    delete m.legend.omens; // No intervening rounds in this lock-on fixture.
    m.turn=turn-2;
    for(const [i,u] of m.team.entries()){
      u.dealt=[10,500,300,100][i];u.hp=[6,9,3,7][i]*1e6;
      u.guard=i===2?5e6:2e6;
      m.teamDamage+=u.dealt;
    }
    m.hp-=m.teamDamage;m.team[3].healed=1e7;m.team[1].def=400; // Keep the healing leader ahead of the opening casts.
    tick(s);
    assert.deepEqual(m.moves.lock,slots,name);
    const cast=reload(s),next=B.preview(cast.bonds.raid);
    assert.deepEqual([next.kind,next.name,next.percent,next.resist],['strike',name,turn===8?k/2:k,true]);
    assert.deepEqual(next.targets,slots);
    const e=tick(cast);assert.deepEqual(e,tick(s));
    assert.deepEqual(e.chargeMove.targets,slots);
    assert.equal(m.moves.lock,undefined);assert.equal(m.moves.strikeCast,1);
    assert.deepEqual(reload(s),s);
  }
});

test('锁定后不重新选人，双人招剩一人仍用原系数，单体目标倒地时跳过',()=>{
  const s=fight(1,[0,1]),m=s.bonds.raid;m.turn=6;
  tick(s);const [first,second]=m.moves.lock;
  for(const lock of [[first,first],[1,3],[],[0,1,2]])corrupt(s,{lock});
  m.team[first].hp=0;m.team[2].atk=1e5;
  const e=tick(s);
  assert.deepEqual(e.chargeMove.targets,[second]);assert.equal(e.chargeMove.percent,10);
  const a=fight(3,[0,1]),r=a.bonds.raid;r.turn=6;r.team[1].healed=20;
  tick(a);assert.deepEqual(r.moves.lock,[1]);
  r.team[1].hp=0;r.team[0].healed=30;
  const miss=tick(a).chargeMove;
  assert.ok(miss.empty);assert.deepEqual(miss.targets,[]);
  assert.ok(!miss.blocked&&!r.moves.strikeCast&&!r.moves.strikeBroken);
});

test('按命中前气血计算杀招，先封顶再折半，破半盾后与同轮直接伤害只取高值',()=>{
  for(const turn of [8,18]){
    const s=fight(3),m=s.bonds.raid,u=m.team[1];
    m.turn=turn-2;u.healed=100;tick(s);
    u.guard=1000;u.hp=5e6;u.def=400;
    const expected=(m.power*(turn===8?1.15:1.3)+u.hp*.30-u.def*.5)*(turn===8?.5:1);
    assert.equal(tick(s).actors[1].taken,Math.round(expected)-500);
  }
  const s=fight(3),m=s.bonds.raid;m.turn=6;m.team[1].healed=100;tick(s);
  m.team[1].max=m.team[1].hp=10000;
  assert.equal(tick(s).actors[1].taken,1750);
});

test('一次封招只令血量绝招伤害减半，保留冰封；同轮双封或合击可打断',()=>{
  for(const mode of ['none','single','double','combo']){
    const s=fight(1,mode==='none'?[0]:[6],mode==='double'),m=s.bonds.raid;
    tick(s);lower(m);tick(s);
    if(mode==='combo')m.charge=3;
    const e=tick(s),blocked=mode==='double'||mode==='combo';
    assert.equal(e.technique.blocked,blocked);
    assert.equal(e.chargeMove.resisted,mode==='single'||mode==='double');
    assert.equal(m.team[0].frozen,blocked?0:1);
    assert.equal(!!m.moves.echo,blocked);
    if(!blocked){
      const power=m.power*1.25,special=power*1.25+m.team[0].max*.14;
      assert.equal(e.actors[0].taken,Math.round(power*.84+special*(mode==='single'?.5:1)));
    }else assert.ok(e.actors.every(x=>!x.taken));
  }
});

test('蓄势保护也适用于固定杀招，压低招式伤害但保留常规群攻和破盾',()=>{
  const s=fight(3,[6]),m=s.bonds.raid;m.turn=16;m.team[1].healed=100;
  // This fixture jumps straight to round 17. 月落冰封 is due one round later.
  m.team[1].arts.cd[0]=1;
  tick(s);m.team[1].guard=1000;m.team[1].hp=4e6;
  const e=tick(s),power=m.power*1.3;
  assert.equal(e.chargeMove.kind,'strike');
  assert.ok(e.chargeMove.resisted&&!e.chargeMove.blocked);
  assert.equal(e.actors[0].taken,Math.round(power*.84));
  assert.equal(e.actors[1].taken,Math.round((power+4e6*.3)*.5)-500);
  assert.equal(m.moves.resisted,1);
  corrupt(s,{resisted:3});corrupt(s,{strikeCast:3});corrupt(s,{strikeBroken:2});
});

test('第 8 轮优先杀招，第 9 轮天威，余招延至第 10 轮；合击可直接取消杀招',()=>{
  for(const combo of [false,true]){
    const s=fight(1),m=s.bonds.raid;delete m.legend.omens;m.turn=4;
    lower(m);tick(s);m.charge=3;
    assert.ok(tick(s).technique.blocked);
    assert.equal(m.moves.echo.due,8);
    tick(s);assert.equal(B.preview(m).kind,'strike');
    if(combo)m.charge=3;
    const saved=reload(s),r=saved.bonds.raid;
    const e=tick(saved);assert.deepEqual(tick(s),e);
    assert.equal(e.chargeMove.blocked,combo);
    assert.equal(r.moves[combo?'strikeBroken':'strikeCast'],1);
    assert.equal(r.moves.echo.due,8);assert.ok(B.surgeAt(r));
    assert.equal(tick(saved).chargeMove,undefined);
    const due=reload(saved),next=B.preview(due.bonds.raid);
    assert.equal(next.kind,'echo');assert.equal(next.resist,false);
    assert.equal(tick(due).chargeMove.kind,'echo');
    assert.equal(due.bonds.raid.moves.echoResult,'cast');
    assert.deepEqual(reload(due),due);
  }
});

test('余招间隔一轮、伤害减半、不破盾、整场限一次，读档不重复施放',()=>{
  const s=fight(3),m=s.bonds.raid;lower(m);tick(s);m.charge=3;
  assert.ok(tick(s).technique.blocked);
  assert.deepEqual(m.moves.echo,{index:0,due:4});
  corrupt(s,{echo:{index:0,due:1}});corrupt(s,{echoResult:'cast'});
  assert.equal(B.preview(m),undefined);tick(s);
  assert.equal(B.preview(m).kind,'echo');assert.equal(B.preview(m).resist,false);
  m.team[0].guard=1e7;
  const t=reload(s),e=tick(s);assert.deepEqual(tick(t),e);
  assert.equal(e.technique,undefined);assert.equal(e.chargeMove.kind,'echo');
  const power=m.power*1.25,expected=power*1.22+(power*1.7+1e7*.2)*.5;
  assert.equal(m.team[0].guard,1e7-Math.round(expected));
  assert.equal(m.moves.echoResult,'cast');assert.equal(m.moves.echo,undefined);
  lower(m,29);tick(s);
  assert.equal(tick(s).technique,undefined); // Round six belongs to the omen.
  m.charge=3;assert.ok(tick(s).technique.blocked);
  assert.equal(m.moves.echo,undefined);assert.equal(m.moves.used,2);
  assert.deepEqual(reload(s),s);
});

test('旧战天威顺延余招，余招可被单封，优先施放的血量招会取消余招',()=>{
  const s=fight(1,[6],true),m=s.bonds.raid;
  delete m.legend.omens.version;
  tick(s);lower(m);tick(s);assert.ok(tick(s).technique.blocked);
  tick(s);assert.equal(m.moves.echo.due,5);assert.equal(B.preview(m),undefined);
  assert.equal(tick(s).chargeMove,undefined);
  const ready=reload(s);assert.equal(B.preview(ready.bonds.raid).kind,'echo');
  const e=tick(ready);
  assert.ok(e.chargeMove.blocked&&!e.chargeMove.resisted);
  assert.equal(ready.bonds.raid.moves.echoResult,'blocked');
  assert.deepEqual(reload(ready),ready);

  const a=fight(1),r=a.bonds.raid;delete r.legend.omens.version;
  r.turn=5;lower(r);tick(a);r.charge=3;
  lower(r,29);assert.ok(tick(a).technique.blocked);
  assert.ok(r.moves.echo);assert.equal(r.moves.lock,undefined);
  assert.equal(B.preview(r).kind,'health');
  assert.equal(tick(a).technique.index,1);
  assert.equal(r.moves.echo,undefined);assert.equal(r.moves.strikeCast,undefined);
  tick(a);assert.equal(tick(a).chargeMove,undefined);
});

test('固定杀招先锁定，血线技等天威结束才出手，读档保留预告和目标',()=>{
  for(const turn of [8,18]){
    const s=fight(6),m=s.bonds.raid;
    while(m.turn<turn-2){
      for(const u of m.team)u.hp=u.max;
      tick(s);
    }
    lower(m);tick(s);
    assert.deepEqual([m.moves.reached,m.moves.used],[1,0]);
    assert.deepEqual(m.moves.lock,[0,1]);
    assert.equal(B.preview(m).kind,'strike');
    corrupt(s,{lock:undefined});
    const saved=reload(s),strike=tick(s);
    assert.deepEqual(strike,tick(saved));
    assert.equal(strike.chargeMove.kind,'strike');
    assert.equal(strike.technique,undefined);
    assert.equal(m.moves.used,0);
    if(turn===8){
      assert.ok(B.surgeAt(m));assert.equal(B.preview(m),undefined);
      assert.equal(tick(s).chargeMove,undefined);
    }
    assert.equal(B.preview(m).kind,'health');
    assert.equal(tick(s).technique.index,0);assert.equal(m.moves.used,1);
    assert.deepEqual(reload(s),s);
  }
});

test('余招从第五轮顺延，依次让位于天威、破招、半血反击、锁定和天威',()=>{
  const s=fight(6),m=s.bonds.raid;
  tick(s);lower(m);tick(s);m.charge=3;
  assert.ok(tick(s).technique.blocked);
  assert.deepEqual(m.moves.echo,{index:0,due:5});
  tick(s);
  // Cross half on the opening combo of a surge round.
  const delta=m.hp-Math.floor(m.max/2)-1;
  m.hp-=delta;m.teamDamage+=delta;m.team[0].dealt+=delta;m.charge=3;
  for(let turn=5;turn<=9;turn++){
    const e=tick(s);
    assert.equal(e.chargeMove?.kind,turn===8?'strike':undefined);
    assert.equal(e.steps.some(a=>a.kind==='burst'),turn===7);
    assert.equal(m.legend.omens.halfDue,turn<=6?5:undefined);
    assert.equal(m.moves.echo.due,5);
    assert.deepEqual(reload(s),s);
    if(turn===6)corrupt(s,{echo:{index:0,due:7}});
  }
  assert.equal(B.preview(m).kind,'echo');
  const saved=reload(s);
  assert.equal(tick(s).chargeMove.kind,'echo');
  tick(saved);assert.deepEqual(saved,s);
  assert.equal(m.moves.echo,undefined);
  assert.ok(m.moves.echoResult);
  assert.deepEqual(reload(s),s);
});

test('半血反击在第一个空档先出手，拒绝伪造的固定轮落招和过期排队',()=>{
  const s=fight(6),m=s.bonds.raid;
  for(let turn=1;turn<=4;turn++)tick(s);
  m.hp=Math.floor(m.max/2)+1;m.charge=3;
  m.team[0].dealt+=m.max-m.hp-m.teamDamage;
  m.teamDamage=m.max-m.hp;
  tick(s);tick(s);
  assert.equal(m.legend.omens.halfDue,5);
  assert.deepEqual(reload(s),s);
  assert.equal(tick(s).steps[0].kind,'burst');
  assert.equal(m.legend.half,7);assert.equal(m.moves.used,0);
  assert.deepEqual(reload(s),s);
  m.legend.half=6;assert.throws(()=>reload(s));
  m.legend.half=0;m.legend.omens.halfDue=5;
  assert.throws(()=>reload(s));
});

test('新战六轮破招和旧战三轮破招各用原排期，三十轮内的预兆、天威与锁定读档一致',()=>{
  for(const version of [133,135]){
    const s=fight(6),m=s.bonds.raid,o=m.legend.omens;
    if(version===133)o.version=133;
    assert.equal(o.version,version);
    const turns=version===135?[6,11,15,20,24,28]:[6,15,24];
    for(let t=1;t<=30;t++){
      for(const u of m.team)u.hp=u.max;
      const surge=[5,9,13,17,21,25,29].includes(t),strike=t===8||t===18;
      assert.equal(B.fixedSpecial(m,t),surge||strike||turns.includes(t));
      assert.equal(B.surgeAt(m),surge);
      const copy=reload(s),e=tick(s);
      assert.ok(B.turn(G,copy));
      assert.deepEqual(copy,s);
      assert.equal(e.chargeMove?.kind,strike?'strike':undefined);
      assert.equal(!!o.progress,turns.some(r=>r===t+1||r===t+2));
      assert.deepEqual(o.records.map(r=>r.round),turns.filter(r=>r<=t));
      const cast=turns.includes(t)&&!o.records.at(-1).broken;
      assert.equal(e.steps.filter(a=>a.kind==='heavy').length,+cast);
    }
    assert.deepEqual(reload(s),s);
    o.version=version===135?133:135;
    assert.throws(()=>reload(s));
  }
});

test('第 11、20、28 轮保留给破招，血线技与半血反击均能等到下一空档',()=>{
  for(const [at,free] of [[11,12],[20,22],[28,30]])for(const half of [false,true]){
    const s=fight(6),m=s.bonds.raid;
    while(m.turn<at-2){
      for(const u of m.team)u.hp=u.max;
      tick(s);
    }
    lower(m);tick(s);
    assert.equal(m.moves.reached,1);
    assert.equal(B.preview(m),undefined);
    if(half){
      // Cross 50% on the combo that opens the break round.
      m.hp=Math.floor(m.max/2)+1;m.charge=3;
      m.team[0].dealt+=m.max-m.hp-m.teamDamage;
      m.teamDamage=m.max-m.hp;
    }
    for(let t=at;t<free;t++){
      for(const u of m.team)u.hp=u.max;
      const e=tick(s);
      assert.equal(e.chargeMove,undefined);
      assert.equal(m.moves.used,0);
      assert.equal(m.legend.omens.halfDue,half?at:undefined);
      assert.equal(m.legend.omens.records.at(-1).round,at);
      assert.deepEqual(reload(s),s);
    }
    const e=tick(s);
    assert.equal(e.turn,free);
    assert.equal(e.steps[0].kind==='burst',half);
    assert.equal(e.chargeMove?.kind,half?undefined:'health');
    assert.deepEqual(reload(s),s);
  }
});

test('第 28 轮到期的余招等待破招和天威，在末轮只施放一次',()=>{
  const s=fight(6),m=s.bonds.raid;
  while(m.turn<24){
    for(const u of m.team)u.hp=u.max;
    tick(s);
  }
  lower(m);tick(s);m.charge=3;
  assert.ok(tick(s).technique.blocked);
  for(let t=27;t<=29;t++){
    for(const u of m.team)u.hp=u.max;
    assert.equal(tick(s).chargeMove,undefined);
    assert.equal(m.moves.echo.due,28);
    assert.deepEqual(reload(s),s);
  }
  assert.equal(tick(s).chargeMove.kind,'echo');
  assert.equal(m.moves.echo,undefined);
  assert.equal(B.turn(G,reload(s)),false);
});

test('玄武每人每轮累计反震上限 12%，旧局仍用原反震，旧局与试剑台都不生成杀招',()=>{
  for(const rules of [70,74,75]){
    const s=fight(4),m=s.bonds.raid;m.rules=rules;
    if(rules<75){delete m.oath;delete m.legend;m.power=B.v74WorldPower(m.target)}
    const h=m.team[0];h.hp=h.max=1e5;h.atk=1e5;m.shield=1e7;m.charge=3;
    const e=tick(s);
    if(rules>=74)assert.equal(e.actors[0].taken,12000);
    else assert.ok(e.actors[0].taken>12000);
  }
  const s=fight(1,[6]),m=s.bonds.raid;delete m.oath;delete m.legend;m.rules=70;m.power=B.v74WorldPower(1);
  tick(s);lower(m);tick(s);assert.ok(tick(s).technique.blocked);assert.equal(m.moves.echo,undefined);
  const old=reload(s);
  while(!old.bonds.raid.status){
    assert.equal(B.preview(old.bonds.raid),undefined);
    assert.equal(tick(old).chargeMove,undefined);
  }
  assert.deepEqual(reload(old),old);
  s.bonds.raid=null;assert.ok(require('./legacy-party.cjs')(G,s,1));
  assert.equal(s.bonds.raid.moves,undefined);
  assert.equal(B.preview(s.bonds.raid),undefined);
});
