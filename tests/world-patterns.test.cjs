'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
const reload=s=>G.restore(JSON.stringify(s));
function fight(id,ids=[0],active=[]){
  const s=role(80);s.xp=0;s.known.fill(1);s.active=active;s.clears.fill(1);
  for(const i of ids){
    B.meet(s,i);Object.assign(s.bonds.people[i],{chapter:3,points:220});assert.ok(B.join(s,i));
  }
  assert.ok(B.begin(G,s,0,id,0,true));
  const m=s.bonds.raid;
  for(const u of m.team){u.hp=u.max=1e7;u.atk=1;u.def=0;u.guard=0}
  return s;
}
function tick(s){
  let event;assert.ok(B.turn(G,s,false,e=>event=e));
  const m=s.bonds.raid;
  assert.equal(m.teamDamage,m.team.reduce((total,u)=>total+u.dealt,0));
  return event;
}
function lower(m,pct){
  const loss=m.hp-Math.floor(m.max*pct/100);
  assert.ok(loss>0);m.hp-=loss;m.teamDamage+=loss;m.team[0].dealt+=loss;
}
const enemy=e=>e.steps.find(a=>a.kind==='boss');
const logged=(m,re)=>assert.ok(m.logs.some(x=>re.test(x)),m.logs.slice(0,10).join('\n'));

test('狼王追击流血的队友，有效治疗解除标记，余盾挡住追击',()=>{
  const s=fight(8),m=s.bonds.raid;
  tick(s);tick(s);
  const marked=m.bleed.slot;
  assert.equal(m.legend.stack,marked+1);assert.ok(B.bossTell(m).hot);
  const protectedTeam=reload(s),other=protectedTeam.bonds.raid;
  other.team[marked].guard=1e6;
  const unguarded=enemy(tick(s)),guarded=enemy(tick(protectedTeam));
  logged(m,/血迹追猎/);logged(other,/追猎落空/);
  assert.equal(guarded.actors[marked].taken,0);
  assert.ok(unguarded.actors[marked].taken>m.team[marked].max*.045);
  assert.equal(other.legend.stack,0);assert.equal(m.legend.stack,0);
  const medic=fight(8,[2]);tick(medic);
  const bite=tick(medic);
  assert.ok(enemy(bite).view.legend.stack);assert.ok(bite.actors[1].healed);
  assert.equal(bite.steps.at(-1).view.legend.stack,0);
  logged(medic.bonds.raid,/血迹已消/);
});

test('树皇按活根数量回血，斩根不计伤害，断根后到下次生根前承伤提高',()=>{
  const s=fight(0),m=s.bonds.raid;
  lower(m,90);
  const start=enemy(tick(s)),root=Math.round(m.max*.015);
  assert.equal(m.minions,3*root);assert.equal(m.legend.stack,3);
  assert.equal(start.view.hp-start.before.hp,Math.round(m.max*.025));
  m.team[1].plan=1;m.team[1].atk=root;
  const two=tick(s);
  assert.equal(two.steps[0].minionLoss,root);assert.equal(two.steps[0].damage,0);
  assert.equal(m.legend.stack,2);assert.equal(enemy(two).view.hp-enemy(two).before.hp,Math.round(m.max*.015));
  m.team[1].atk=4*root;
  const cut=tick(s);
  assert.equal(m.minions,0);assert.equal(m.legend.stack,0);logged(m,/根脉断绝/);
  assert.equal(enemy(cut).before.hp,enemy(cut).view.hp);
  m.team[1].atk=100;m.charge=0;
  const sealed=reload(s);
  sealed.bonds.raid.minions=3*root;sealed.bonds.raid.legend.stack=3;
  sealed.bonds.raid.team[1].plan=m.team[1].plan=0;
  const prior=structuredClone(s),book=prior.bonds.raid.magic;
  book.balance=book.kit.balance=121;
  assert.match(B.bossGuide(0,0),/25%.*多受 10%/);
  assert.match(B.bossGuide(0,0,prior.bonds.raid),/26%.*多受 12%/);
  assert.match(B.bossTell(m).hint,/10%/);
  logged(m,/树皇承伤 \+10%/);
  const bare=tick(s).steps[0],full=tick(sealed).steps[0];
  assert.equal(bare.damage,Math.round(full.damage*1.10));
  assert.equal(tick(reload(prior)).steps[0].damage,Math.round(full.damage*1.12));
  tick(s);assert.equal(m.legend.stack,3);
});

test('魔蛟凝冰窗口跨轮保留，招式计两击，六击免去寒潮冰封',()=>{
  for(const ids of [[0],[0,1,14,16]]){
    const s=fight(1,ids);tick(s);tick(s);assert.equal(s.bonds.raid.legend.phase,1);
    const t=reload(s),e=tick(t),boss=enemy(e);
    const cast=e.steps.find(a=>a.kind==='ally'&&a.actors[a.slot].cast&&a.before.legend.stack<=4);
    assert.equal(cast.view.legend.stack-cast.before.legend.stack,2);
    const broken=ids.length===4;
    assert.equal(boss.before.legend.stack===6,broken);
    assert.equal(boss.view.team.some(u=>u.frozen),!broken);
    assert.equal(t.bonds.raid.legend.phase,0);
  }
});

test('朱雀每羽恢复一成，零羽不显示复活，打断蓄力和抵消天威均可熄羽',()=>{
  // Exercise the original V20.97 plume counter past the new escape window.
  for(let n=0;n<=3;n++){
    const s=fight(2),m=s.bonds.raid;delete m.oath;
    lower(m,49);
    tick(s);assert.equal(m.legend.stack,1);
    if(!n)m.charge=3;
    if(n!==1)tick(s);
    if(n===3)tick(s);
    assert.equal(m.legend.stack,n);
    lower(m,19);m.charge=0;
    const e=tick(s),a=e.steps[0];
    assert.equal(a.view.hp,a.before.hp-a.damage+Math.round(m.max*n/10));
    assert.equal(a.rebirth,n>0);assert.equal(e.rebirth,n>0);
    assert.equal(m.legend.phase,2);assert.equal(m.phase,1);
    assert.equal(m.moves.reached,2);assert.deepEqual(reload(s),s);
    if(n)lower(m,18);
    const again=tick(s);assert.equal(again.rebirth,false);
  }
  const s=fight(2),m=s.bonds.raid;delete m.oath;lower(m,49);
  for(let i=0;i<4;i++)tick(s);
  assert.equal(m.legend.stack,3);assert.ok(B.surgeAt(m));
  m.charge=3;tick(s);assert.equal(m.legend.stack,2);logged(m,/熄灭火羽/);
});

test('魔尊亡魂等待两次行动，可驱散。领域扣血不算玩家伤害',()=>{
  const s=fight(3),m=s.bonds.raid;lower(m,85);
  for(let i=0;i<3;i++)tick(s);
  assert.equal(m.legend.stack,2);
  tick(s);assert.equal(m.legend.stack,1);
  const interrupt=reload(s);interrupt.bonds.raid.charge=3;
  const healed=enemy(tick(s)),denied=enemy(tick(interrupt));
  assert.equal(healed.view.hp-healed.before.hp,Math.round(m.max*.02));
  assert.equal(denied.view.hp,denied.before.hp);logged(interrupt.bonds.raid,/魂散/);
  lower(m,29);
  const hp=m.hp,dealt=m.teamDamage,field=tick(s);
  assert.equal(m.legend.phase,1);assert.equal(m.legend.stack,0);
  assert.equal(hp-m.hp,field.damage+Math.round(m.max*.01));
  assert.equal(m.teamDamage-dealt,field.damage);
  assert.ok(enemy(field).actors.every(u=>u.taken>=2e5));
  assert.deepEqual(reload(s),s);
  tick(s);assert.equal(B.preview(m).kind,'strike');
  tick(s);assert.ok(B.surgeAt(m));
  tick(s);assert.match(B.preview(m).hint,/不再回血/);
});

test('玄武蓄山时停攻，破盾使落山失衡，三成血弃甲且绝招不再补盾',()=>{
  const s=fight(4),m=s.bonds.raid;
  tick(s);assert.equal(m.shield,Math.round(m.max*.15));
  const charge=enemy(tick(s));assert.equal(charge.legendName,'负山蓄势');
  assert.ok(charge.actors.every(u=>!u.hit&&!u.taken));
  tick(s);assert.equal(m.legend.stack,3);assert.ok(B.bossTell(m).hot);
  const cracked=reload(s);cracked.bonds.raid.shield=1;
  const heavy=enemy(tick(s)),stagger=enemy(tick(cracked));
  assert.equal(heavy.legendName,'山岳倾覆');assert.ok(heavy.actors.every(u=>u.hit));
  assert.equal(stagger.legendName,'破甲失衡');assert.ok(stagger.actors.every(u=>!u.hit&&!u.taken));
  const low=fight(4),b=low.bonds.raid;lower(b,29);
  const rage=enemy(tick(low));
  assert.equal(rage.legendName,'弃甲狂攻');assert.ok(rage.actors.every(u=>u.hit));
  assert.match(B.preview(b).hint,/不再补盾/);
  assert.equal(b.shield,0);assert.equal(tick(low).technique.name,'玄甲列阵');
  assert.equal(b.shield,0);assert.equal(b.legend.phase,1);assert.deepEqual(reload(low),low);
});

test('烛九阴窃取合击气势，两次行动后释放，抵消天威可以夺回',()=>{
  const s=fight(5),m=s.bonds.raid;
  delete m.legend.omens; // Isolate the original time wheel on round six.
  for(let i=0;i<3;i++)tick(s);
  m.charge=2;
  const steal=enemy(tick(s));
  assert.equal(steal.view.team.filter(u=>u.frozen).length,2);
  assert.equal(m.charge,1);assert.equal(m.legend.stack,2);assert.equal(m.legend.aux,2);
  const saved=reload(s),other=saved.bonds.raid;other.charge=3;
  tick(saved);logged(other,/夺回光阴/);
  assert.equal(other.charge,3);assert.equal(other.legend.stack,0);assert.equal(other.legend.aux,0);
  tick(s);assert.equal(m.legend.aux,1);
  const hit=enemy(tick(s));assert.equal(hit.legendName,'时轮崩解');
  assert.equal(m.legend.stack,0);assert.equal(m.legend.aux,0);
});

test('天龙两次变相各起双鳞，普攻与招式缺一则遭全体吐息',()=>{
  for(const broken of [true,false]){
    const s=fight(6),m=s.bonds.raid;
    if(!broken)m.team[1].arts.cd=[2,2];
    lower(m,67);
    tick(s);
    assert.equal(m.legend.phase,1);assert.equal(m.legend.aux,1);
    assert.equal(m.legend.stack,broken?3:1);
    const t=reload(s),r=t.bonds.raid,breath=enemy(tick(t));
    if(broken)logged(r,/龙息消散/);
    else assert.equal(breath.legendName,'双鳞吐息');
    assert.equal(breath.actors.every(u=>u.hit),!broken);assert.equal(r.legend.aux,0);
    lower(r,34);tick(t);
    assert.equal(r.legend.phase,2);assert.equal(r.legend.aux,1);assert.deepEqual(reload(t),t);
  }
});

test('八位首领逐步观战与直接结算相同，旧档不补机制，拒绝错配或越界进度',()=>{
  assert.match(B.bossMoves(4,true)[0].hint,/未弃甲/);
  assert.match(B.bossMoves(3,true)[1].hint,/不再回血/);
  assert.match(B.bossMoves(4)[0].hint,/震击全队，补盾至/);
  assert.match(B.bossMoves(3)[1].hint,/最多回复自身/);
  const guides=new Set();
  for(const id of B.worldIds){
    guides.add(B.bossGuide(0,id));
    let s=fight(id);
    const old=structuredClone(s),direct=structuredClone(s);
    delete old.bonds.raid.oath;delete old.bonds.raid.legend;
    tick(old);assert.equal(B.bossTell(old.bonds.raid),undefined);
    assert.equal(reload(old).bonds.raid.legend,undefined);
    for(const fields of [{kind:id+1},{stack:1},{phase:1},{aux:1},{damage:1}]){
      const bad=structuredClone(s);Object.assign(bad.bonds.raid.legend,fields);
      assert.throws(()=>reload(bad));
    }
    while(!s.bonds.raid.status){
      const event=tick(s),m=s.bonds.raid;
      assert.ok(B.turn(G,direct));
      assert.deepEqual(m,direct.bonds.raid);
      assert.deepEqual(event.steps.at(-1).view.legend,m.legend);
      assert.notEqual(event.steps.at(-1).view.legend,m.legend);
      if(m.turn===3)for(const fields of [{stack:9},{phase:3},{aux:3}]){
        const bad=structuredClone(s);Object.assign(bad.bonds.raid.legend,fields);
        assert.throws(()=>reload(bad));
      }
      s=reload(s);
    }
    assert.deepEqual(s,direct);
  }
  assert.equal(guides.size,8);assert.ok(!guides.has(''));
});
test('半血反击主目标就近取五，旧战仍用原比例，末阶段增攻与树根回复尊重开战快照',()=>{
  const s=fight(0),m=s.bonds.raid;
  assert.equal(m.magic.balance,128);
  const bad=structuredClone(s);bad.bonds.raid.magic.balance=118;
  assert.equal(B.validate(bad),false);
  const prior=structuredClone(s);
  delete prior.bonds.raid.magic.balance;
  assert.equal(B.validate(prior),false);
  delete prior.bonds.raid.magic.kit.balance;
  const old=reload(prior),v=old.bonds.raid;
  for(const [kind,ids,expected] of [[0,B.worldIds,[18,14,18,16,22,25,19,17]],[4,[0,1,2,3,4,5,6],[17,19,24,23,15,15,18]]]){
    for(const [i,id] of ids.entries()){
      const a=B.halfMove(kind,id,v),b=B.halfMove(kind,id,m);
      assert.equal(a.percent,expected[i]);
      assert.deepEqual(b,{...a,percent:Math.round(expected[i]/5)*5});
    }
  }
  assert.deepEqual([0,1,2].map(k=>B.stageRaise(k,v)),[0,25,50]);
  assert.deepEqual([0,1,2].map(k=>B.stageRaise(k,m)),[0,25,55]);
  lower(v,90);
  const first=enemy(tick(old));
  assert.equal(first.view.hp-first.before.hp,Math.round(v.max*.024));
  assert.ok(B.bossGuide(0,0,v).includes('0.8%'));
  lower(m,90);tick(s);
  m.team[1].plan=1;m.team[1].atk=2*Math.round(m.max*.015);
  const one=enemy(tick(s));
  assert.equal(m.legend.stack,1);
  assert.equal(one.view.hp-one.before.hp,Math.round(m.max*.01));
  assert.ok(B.bossTell(m).hint.includes('1%'));
});
test('玄武半盾、弃甲与烛九阴两点气势使用开战版本的独立招式倍率',()=>{
  for(const prior of [false,true]){
    function sample(id){
      const s=fight(id),a=s.bonds.raid.magic;
      delete s.bonds.raid.legend.omens; // Compare only the original signature multipliers.
      if(prior)a.balance=a.kit.balance=117;
      return reload(s);
    }
    const s=sample(4),m=s.bonds.raid;
    const group=.84*1.05; // 普通群攻倍率与招式加成分别结算
    tick(s);tick(s);tick(s);
    m.charge=0;m.shield=Math.round(m.max*.15/2);
    const fall=enemy(tick(s));
    assert.equal(fall.legendName,'山岳倾覆');
    assert.equal(fall.actors[1].taken,Math.round(m.power*group*(prior?1.49:1.50)));
    const low=sample(4),r=low.bonds.raid;lower(r,29);
    const rage=enemy(tick(low));
    assert.equal(rage.legendName,'弃甲狂攻');
    assert.equal(rage.actors[1].taken,Math.round(r.power*1.55*group*(prior?1.22:1.20)));
    const clock=sample(5),t=clock.bonds.raid;
    tick(clock);tick(clock);tick(clock);t.charge=2;tick(clock);tick(clock);
    const strike=enemy(tick(clock));
    assert.equal(strike.legendName,'时轮崩解');
    assert.equal(strike.actors[1].taken,Math.round(t.power*1.15*group*(prior?1.28:1.30)));
  }
});
