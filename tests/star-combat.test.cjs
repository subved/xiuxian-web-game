'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
const reload=s=>G.restore(JSON.stringify(s));
function battle(target,party=[0],active=[],variant=false){
  const s=role(80);s.xp=0;s.clears.fill(1);s.known.fill(1);s.active=active;
  let day=20003+(variant?7:0);
  while(B.huntId(day)!==target)day++;
  s.clock=day*B.day;
  for(const id of party){
    B.meet(s,id);
    Object.assign(s.bonds.people[id],{chapter:3,points:200});
    assert.ok(B.join(s,id));
  }
  B.tick(s,0);
  assert.ok(B.begin(G,s,4,target));
  const m=s.bonds.raid;
  // Keep everyone alive through all nine windows, independent of rolls.
  for(const u of m.team)Object.assign(u,{hp:1e7,max:1e7,atk:100,def:0});
  return s;
}
function next(s){
  const m=s.bonds.raid;
  let e;
  assert.ok(B.turn(G,s,false,event=>e=event));
  assert.equal(e.steps.reduce((n,a)=>n+a.damage,0),e.damage);
  assert.equal(e.chargeMove,undefined);
  assert.equal(e.technique,undefined);
  for(const [i,a] of e.steps.entries()){
    assert.ok(a.actors.every((u,j)=>!u.cast||j===a.slot));
    if(i)assert.deepEqual(a.before,e.steps[i-1].view);
  }
  const last=e.steps.at(-1).view;
  assert.deepEqual(last.hunt,m.hunt);
  assert.equal(last.hp,m.hp);
  assert.equal(last.shield,m.shield);
  assert.equal(last.minions,m.minions);
  assert.equal(m.teamDamage,m.max-m.hp);
  return e;
}
function warning(...args){
  const s=battle(...args);
  next(s);next(s);
  return s;
}
const broke=s=>{next(s);return s.bonds.raid.hunt.breaks};
test('七宿按身法逐人出手，变招不改速度，快照与读档没有世界首领技能',()=>{
  assert.deepEqual(B.stars.map(a=>a.speed),[105,102,108,113,91,97,103]);
  for(const variant of [false,true])for(let id=0;id<7;id++){
    const s=battle(id,[5,0,2,7],[],variant),m=s.bonds.raid;
    assert.equal(!!B.huntVariant(m.when,id),variant);
    const order=B.huntOrder(id,m.team.map(u=>u.id)).map(o=>o.slot);
    assert.equal(m.moves,undefined);assert.equal(m.difficulty,undefined);
    assert.equal(m.cap,30);
    assert.ok(B.validHuntFight(m));
    while(!m.status){
      const restored=reload(s),e=next(s);
      assert.deepEqual(next(restored),e);
      assert.deepEqual(restored,s);
      assert.deepEqual(e.steps.filter(a=>a.kind==='ally'||a.kind==='boss').map(a=>a.slot),order);
      assert.equal(m.phase,0);
      assert.equal(B.surgeAt(m),false);
      assert.equal(B.preview(m),undefined);
      assert.ok(B.validHuntFight(m));
      assert.ok(!m.logs.some(log=>/天威|绝招|狼啸|涅槃|噬灵|首领威压/.test(log)));
    }
    assert.equal(m.turn,30);
    assert.deepEqual(reload(s),s);
  }
});
test('周变招只改无护卫的普攻选择，不改变首领强度和护卫拦截',()=>{
  const plain=battle(0,[5,0]),changed=battle(0,[5,0],[],true);
  assert.equal(next(plain).reply,1);assert.equal(next(changed).reply,1);
  const a=battle(0,[2,0]),b=battle(0,[2,0],[],true);
  assert.equal(next(a).reply,1);assert.equal(next(b).reply,2);
  assert.equal(a.bonds.raid.max,b.bonds.raid.max);
  assert.equal(a.bonds.raid.power,b.bonds.raid.power);
});
test('双月镜要前后各一次本体命中，踏日要快过 113。合击不代替先手',()=>{
  assert.equal(broke(warning(0,[0])),1);
  assert.equal(broke(warning(0,[2])),0);
  assert.equal(broke(warning(3,[0])),0);
  assert.equal(broke(warning(3,[7])),1);
  for(const id of [0,3]){
    const slow=warning(id,[2]);slow.bonds.raid.charge=3;
    assert.equal(broke(slow),0);
  }
  const missed=warning(0,[0]);missed.bonds.raid.team[0].frozen=1;
  assert.equal(broke(missed),0);
});
test('V20.96 旧局依旧能连续破九镜，成功后只在下一整轮增伤，合击和各行动各算一次',()=>{
  const s=warning(0,[0]);
  delete s.bonds.raid.oath;delete s.bonds.raid.legend;
  for(let t=3;t<=27;t+=3){
    const m=s.bonds.raid;
    assert.equal(broke(s),t/3);
    assert.equal(m.hunt.exposed,true);
    assert.match(m.logs[0],/下轮首领承伤 \+25%/);
    const plain=structuredClone(s);
    delete plain.bonds.raid.hunt.exposed;
    const bonus=next(s),regular=next(plain);
    assert.equal(bonus.steps[0].kind,'combo');
    assert.equal(bonus.steps[0].damage,Math.round(regular.steps[0].damage*1.25));
    for(const [i,a] of bonus.steps.entries()){
      assert.ok(Math.abs(a.damage-regular.steps[i].damage*1.25)<=1);
    }
    assert.equal(m.hunt.exposed,undefined);
    assert.equal(next(s).damage,next(plain).damage);
  }
  next(s);
  assert.equal(s.bonds.raid.hunt.breaks,9);
  assert.equal(s.bonds.raid.hunt.exposed,undefined);
});
test('逆鳞甲只计穿盾伤害，地影须清两道，剩余护盾与地影当轮消散',()=>{
  for(const id of [1,4]){
    const s=warning(id,[0]),m=s.bonds.raid;
    const barrier=m.shield+m.minions;
    assert.ok(barrier>0);
    if(id===1)assert.equal(m.shield,Math.round(m.max*.015));
    else m.team[1].plan=1;
    const sweep=reload(s);
    assert.equal(broke(s),0);
    assert.equal(m.shield+m.minions,0);
    if(id===1)assert.equal(m.logs[1].endsWith('−0'),true);
    const attack=sweep.bonds.raid;
    attack.team[1].atk=barrier*2;
    const e=next(sweep);
    assert.equal(attack.hunt.breaks,1);
    const companion=e.steps.find(a=>a.slot===1);
    assert.ok(companion.damage>0);
    assert.ok(companion.damage<attack.team[1].atk*3);
    assert.equal(attack.shield+attack.minions,0);
    assert.equal(attack.teamDamage,attack.team.reduce((n,u)=>n+u.dealt,0));
  }
  const bypass=warning(4,[0]);
  bypass.bonds.raid.team[1].atk=1e7;
  assert.equal(broke(bypass),0);
});
test('雷印维持蓄势时的累计输出锁定，单击实损恰好 15% 算破招，治疗不能追溯',()=>{
  const s=battle(2,[0,2,1]),m=s.bonds.raid;
  m.team[1].atk=10000;
  next(s);next(s);
  assert.equal(m.hunt.mark,1);
  const target=m.team[1];
  const raw=next(reload(s)).actors[1].taken,limit=target.max*.15;
  assert.ok(raw>limit);
  for(const margin of [0,1]){
    const copy=reload(s),n=copy.bonds.raid;
    n.team[1].guard=raw-limit-margin;
    n.team[3].atk=3e6; // A faster ally overtakes the locked slot before impact.
    const e=next(copy);
    assert.equal(e.reply,1);
    assert.ok(n.team[3].dealt>n.team[1].dealt);
    assert.equal(e.actors[1].taken,limit+margin);
    assert.equal(n.hunt.breaks,1-margin);
    assert.equal(n.hunt.mark,undefined);
  }
  const revived=reload(s),r=revived.bonds.raid;
  r.team[1].hp=1;r.team[2].arts.cd[0]=0;
  assert.equal(broke(revived),0);
  assert.ok(r.team[1].revived&&r.team[1].hp>0);
  m.team[0].response={guard:1,reflect:0,thorns:0,seal:true};
  const stopped=next(s);
  assert.ok(stopped.stopped&&stopped.actors.every(a=>!a.taken));
  assert.equal(m.hunt.breaks,1);
});
test('灼心只认可真实吸收和火浪后的有效治疗，潜渊只认可持续伤害',()=>{
  assert.equal(broke(warning(5,[0])),0);
  assert.equal(broke(warning(5,[2])),1);
  const shield=warning(5,[0]);
  shield.bonds.raid.team[1].guard=1;
  assert.equal(broke(shield),1);
  const early=warning(5,[0],[3]),m=early.bonds.raid;
  m.team[0].hp=m.team[0].max/2;m.magic.cd.fill(0);
  assert.ok(next(early).actors[0].healed>0);
  assert.equal(m.hunt.breaks,0);
  const newBurn=warning(6,[0]);
  newBurn.bonds.raid.magic.active=[12];
  assert.equal(broke(newBurn),0);
  assert.ok(newBurn.bonds.raid.magic.ember);
  assert.equal(broke(warning(6,[0],[12])),1);
  for(const key of ['poison','burn']){
    const dot=warning(6,[0]);dot.bonds.raid[key]=1;
    assert.equal(broke(dot),1);
  }
});
test('读档拒绝错误的蓄势、目标、跨轮增伤和伪造本体计分',()=>{
  const invalid=(s,change)=>{
    const m=s.bonds.raid;
    change(m);
    assert.equal(B.validHuntFight(m),false);
    assert.throws(()=>reload(s));
  };
  invalid(warning(1),m=>m.shield--);
  invalid(warning(2),m=>m.hunt.mark=1-m.hunt.mark);
  invalid(warning(4),m=>m.minions=0);
  invalid(warning(0),m=>m.hunt.exposed=true);
  invalid(warning(0),m=>m.hunt.breaks=1);
  invalid(warning(3),m=>m.teamDamage++);
  invalid(warning(5),m=>m.bossState.howl=1);
  invalid(warning(6),m=>m.moves={reached:0,used:0,broken:0});
});
test('七宿固定基础数值。怒意在第 11、21 轮换档，剩余半血时额外加攻',()=>{
  for(let realm=1;realm<=8;realm++)for(let id=0;id<7;id++){
    const old=B.huntStats(realm,id,12),now=B.huntStats(realm,id);
    assert.equal(now.hp,old.hp*2.5);
    assert.equal(now.power,Math.round(old.power*1.4));
    assert.equal(now.def,old.def);
  }
  const damage=(round,below)=>{
    const s=battle(3,[0]),m=s.bonds.raid;
    m.turn=round-1;
    m.hp=m.max/2+(below?0:1);
    m.teamDamage=m.team[0].dealt=m.max-m.hp;
    const e=next(reload(s));
    return e.steps.find(a=>a.kind==='boss').actors.reduce((n,u)=>n+u.taken,0);
  };
  assert.equal(B.huntPressure(10),0);assert.equal(B.huntPressure(11),25);
  assert.equal(B.huntPressure(20),25);assert.equal(B.huntPressure(21),50);
  for(const [turn,up] of [[1,0],[11,.25],[21,.50]]){
    // The rabbit acts first. A slower ally crossing half only affects the next hit.
    const base=damage(turn%3?1:3,false);
    assert.ok(base>0);
    assert.ok(Math.abs(damage(turn,false)-base*(1+up))<=2);
    assert.ok(Math.abs(damage(turn,true)-base*(1.55+up))<=2);
  }
  const s=battle(0,[0]),m=s.bonds.raid;
  m.hp=m.max/2+1;m.teamDamage=m.team[0].dealt=m.max-m.hp;
  next(s);next(s);
  assert.equal(m.logs.filter(l=>l.includes('半血狂怒')).length,1);
});
test('失手仅强化下轮一次单体攻击，封招仍能阻止追击。末轮全体受击且不再发起破招',()=>{
  const s=warning(3,[0]),m=s.bonds.raid;
  assert.equal(broke(s),0);
  assert.equal(B.huntMove(m,4),'追击');
  m.charge=0;
  const sealed=reload(s),plain=reload(s);
  sealed.bonds.raid.team[0].response={guard:1,reflect:0,thorns:0,seal:true};
  const blocked=next(sealed);
  assert.ok(blocked.stopped&&blocked.actors.every(a=>!a.taken));
  assert.equal(B.huntMove(sealed.bonds.raid,5),'');
  // Keep the same target, stats and initiative for the ordinary attack.
  plain.bonds.raid.turn=1;
  const normal=next(plain),hit=next(s);
  assert.equal(hit.steps.filter(a=>a.kind==='boss').length,1);
  assert.equal(hit.actors.filter(u=>u.taken).length,1);
  assert.equal(hit.reply,normal.reply);
  assert.ok(Math.abs(hit.actors[hit.reply].taken-normal.actors[normal.reply].taken*1.5)<=1);
  assert.equal(B.huntMove(m,5),'');
  const final=battle(3,[0]),f=final.bonds.raid;
  f.turn=29;
  assert.equal(B.huntMove(f,30),'七曜天陨');
  assert.ok(!B.huntTrial(30));
  const normalWave=reload(final);normalWave.bonds.raid.turn=26;
  const wave=next(normalWave),end=next(final);
  assert.equal(end.steps.filter(a=>a.kind==='boss').length,1);
  assert.ok(end.actors.every((a,i)=>a.taken>0&&Math.abs(a.taken-wave.actors[i].taken*1.5)<=1));
  assert.ok(f.logs.some(l=>l.includes('七曜天陨')));
  assert.equal(f.hunt.breaks,0);assert.equal(f.status,2);
  assert.deepEqual(reload(final),final);
});
test('V20.95 旧局保留 12 轮、旧护盾与伤害，不能通过篡改轮数改变数值',()=>{
  for(const id of [1,2,4]){
    const s=battle(id,[0,2]),m=s.bonds.raid;
    m.cap=12;assert.throws(()=>reload(s));
    delete m.oath;delete m.legend;
    const old=B.huntStats(8,id,12);
    m.hp=m.max=old.hp;m.power=old.power;
    assert.equal(m.power,115000);
    next(s);next(s);
    if(id===1){
      assert.match(B.huntHint(m),/ 4%/);
      assert.equal(m.shield,Math.round(m.max*.04));
    }
    if(id===4)assert.equal(m.minions,Math.round(m.max*.0035)*2);
    while(!m.status){
      assert.deepEqual(reload(s),s);
      if((m.turn+1)%3||m.turn===11)assert.equal(B.huntMove(m,m.turn+1),'');
      next(s);
    }
    assert.equal(m.turn,12);assert.deepEqual(reload(s),s);
    assert.ok(!m.logs.some(l=>/追击|怒意|天陨|狂怒/.test(l)));
    m.cap=30;assert.throws(()=>reload(s));
    s.bonds.raid=null;assert.ok(B.begin(G,s,4,id));
    assert.equal(s.bonds.raid.cap,30);
  }
});
