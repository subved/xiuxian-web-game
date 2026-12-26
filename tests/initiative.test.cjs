'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),B=G.Bonds;
const reload=s=>G.restore(JSON.stringify(s));
function raid(target,party=[2,5,0,8],active=[],drill=true){
  const s=role(80);s.xp=0;s.clears.fill(1);s.known.fill(1);s.active=active;
  for(const id of party){
    B.meet(s,id);
    Object.assign(s.bonds.people[id],{points:200,chapter:3});
    assert.ok(B.join(s,id));
  }
  assert.ok(B.begin(G,s,0,target,0,drill));
  const m=s.bonds.raid;
  for(const u of m.team){u.hp=u.max=1e7;u.atk=10;u.def=0}
  return s;
}
function next(s){
  let e;
  assert.ok(B.turn(G,s,false,event=>e=event));
  assert.equal(e.steps.reduce((n,a)=>n+a.damage,0),e.damage);
  for(const [i,a] of e.steps.entries()){
    assert.ok(a.actors.filter(u=>u.cast).length<=1);
    assert.ok(a.actors.every((u,j)=>!u.cast||j===a.slot));
    if(i)assert.deepEqual(a.before,e.steps[i-1].view);
  }
  assert.equal(e.steps.at(-1).view.hp,s.bonds.raid.hp);
  assert.equal('steps' in s.bonds.raid,false);
  return e;
}
const order=e=>e.steps.filter(a=>a.kind==='ally'||a.kind==='boss').map(a=>a.slot);

test('八位首领与二至五人队都按身法出手，队形不改，数字相同先我方再首领',()=>{
  for(const id of B.worldIds)for(const size of [2,3,4,5]){
    const ids=[2,5,0,8].slice(0,size-1);
    const s=raid(id,ids),m=s.bonds.raid,expected=B.worldOrder(id,[-1,...ids]);
    const e=next(s);
    assert.deepEqual(order(e),expected.map(a=>a.slot));
    assert.equal(new Set(order(e)).size,size+1);
    assert.ok(expected.every((a,i)=>!i||expected[i-1].speed>=a.speed));
    assert.deepEqual(m.team.map(u=>u.id),[-1,...ids]);
    assert.deepEqual(reload(s),s);
  }
  assert.deepEqual(order(next(raid(6,[2,1,0,5]))),[2,3,0,-1,1,4]);
  assert.deepEqual(order(next(raid(2,[2,1,0,5]))),[2,3,-1,0,1,4]);
  assert.deepEqual(order(next(raid(4,[2,1,0,5]))),[2,3,0,1,-1,4]);
});

test('只有出手前仍存活的队员能行动，医修拉起的慢速体修下一轮才出手',()=>{
  const s=raid(6,[5,2]),m=s.bonds.raid,tank=m.team[1];
  tank.hp=1;const first=next(s);
  assert.deepEqual(order(first),[0,-1,2]);
  assert.ok(first.steps[1].actors[1].fall);
  assert.ok(first.steps[2].actors[1].revive);
  assert.ok(tank.hp&&tank.revived);assert.deepEqual(tank.arts.counts,[0,0]);
  assert.deepEqual(order(next(s)),[0,-1,2,1]);
  assert.deepEqual(tank.arts.counts,[1,0]);
});

test('先手击杀截断本轮，后手治疗与首领均不再表演。合击单独结算',()=>{
  const s=raid(6,[5,2,0]),m=s.bonds.raid;
  m.team[3].atk=m.max;m.hp=1;m.teamDamage=m.team[0].dealt=m.max-1;
  const e=next(s);
  assert.deepEqual(order(e),[3]);assert.equal(e.steps.length,1);
  assert.equal(e.reply,-1);assert.equal(e.damage,1);
  assert.ok(e.finished&&e.defeated&&e.steps[0].defeated);
  const t=raid(6);t.bonds.raid.charge=3;
  const combo=next(t);assert.equal(combo.steps[0].kind,'combo');
  assert.equal(combo.steps[0].damage,t.bonds.raid.tally.damage);
  assert.equal(combo.steps.filter(a=>a.combo).length,1);
  assert.ok(combo.steps[0].actors.every(a=>!a.cast));
  assert.deepEqual(order(combo),[4,3,0,-1,1,2]);
  assert.equal(combo.steps.at(-1).kind,'status');
});

test('先手与后手封招分别制止当轮和下一轮，读档不重复，不能追溯取消伤害',()=>{
  const quick=raid(8,[0],[4]);
  const stop=next(quick);
  assert.equal(stop.reply,-1);assert.equal(stop.stopped,true);
  const slow=raid(2,[0],[4]),first=next(slow);
  assert.equal(first.stopped,false);
  assert.ok(first.reply>=0&&first.actors.some(a=>a.taken>0));
  assert.ok(slow.bonds.raid.team[0].response.seal);
  const resumed=reload(slow),blocked=next(slow);
  assert.deepEqual(next(resumed),blocked);
  assert.ok(blocked.stopped&&blocked.reply===-1);
  assert.ok(!next(slow).stopped);
  assert.equal(slow.bonds.raid.team[0].control,1);
});

test('体修后手传承的减伤和反震保护下一轮，读档后精确到单次行动',()=>{
  const s=raid(6,[4]),m=s.bonds.raid,tank=m.team[1];
  tank.arts.choice=2;tank.arts.favor=800;tank.arts.cd[0]=2;
  // 天罡震岳 has both reduction and reflection. Select it before the first swing.
  const first=next(s);assert.deepEqual(order(first),[0,-1,1]);
  assert.equal(first.actors[1].spell,20);
  assert.equal(first.steps[1].damage,0);
  const guard=tank.response;
  assert.ok(guard.guard<1&&guard.reflect>0);
  const resumed=reload(s),second=next(s);
  assert.deepEqual(next(resumed),second);
  const boss=second.steps.find(a=>a.kind==='boss');
  assert.equal(boss.actors[1].taken,Math.round(m.power*1.22*1.1*guard.guard));
  assert.equal(boss.damage,Math.round(boss.actors[1].taken*guard.reflect));
  assert.equal(tank.response,undefined);
});

test('后手主角的逐风只护首轮，霜缚只护招式轮，主动减伤仍作用于下一击',()=>{
  for(const companion of [0,1]){
    const s=raid(2,[2],[20]),m=s.bonds.raid;
    Object.assign(m.magic.kit,{companion,grown:true,pet:0});
    const burn=m.team[0].max*.035,normal=burn+m.power*1.22*1.1,group=burn+m.power*.84*1.05;
    // 朱雀首轮只灼烧主角。主角施放的天罡震岳从第二轮生效。
    assert.equal(next(s).actors[0].taken,Math.round(burn*(companion===0?.65:1)));
    const resumed=reload(s),second=next(s);
    assert.deepEqual(next(resumed),second);
    assert.equal(second.actors[0].taken,Math.round(normal*.8));
    assert.equal(second.steps[0].damage,Math.round(second.actors[0].taken*1.25));
    assert.equal(next(s).actors[0].taken,Math.round(group*(companion===1?.78:1)));
    assert.equal(next(s).actors[0].taken,Math.round(normal));
  }
});

test('快于主角的道友压过血线时，霜缚不会把当轮普攻误认成下轮的蓄势招式',()=>{
  const s=raid(6,[0]),m=s.bonds.raid;
  m.turn=1;m.hp=Math.ceil(m.max*.65)+1;
  m.teamDamage=m.team[0].dealt=m.max-m.hp;
  const bare=structuredClone(s);
  Object.assign(m.magic.kit,{companion:1,grown:true,pet:0});
  const plain=next(s);
  assert.deepEqual(order(plain),[1,0,-1]);
  assert.equal(plain.steps[0].view.moves.reached,1);
  assert.equal(plain.chargeMove,undefined);
  assert.equal(plain.actors[0].taken,next(bare).actors[0].taken);
  const charged=next(s);
  assert.equal(charged.chargeMove.kind,'health');
  assert.ok(charged.actors[0].taken<next(bare).actors[0].taken);
});

function treasure(s,id,form){
  s.paths.artOwned.fill(true);s.paths.artLv=10;
  const art=G.X.artifactStats(s,id,form);
  Object.assign(s.bonds.raid.magic.kit,{artifact:id,art});
  return art;
}
test('流火散钱的单轮阴钱盾在后手施放后，能抵挡下一击且可读档',()=>{
  const s=raid(2,[2]),m=s.bonds.raid,art=treasure(s,7,1);
  m.magic.seed=3; // 第一轮阴面，第二轮阳面
  next(s);
  const shell=Math.round(m.team[0].max*art.shield);
  assert.equal(m.magic.kit.echo.shell,shell);
  const resumed=reload(s),second=next(s);
  assert.deepEqual(next(resumed),second);
  assert.equal(second.actors[0].taken,Math.round(m.team[0].max*.035+m.power*1.22*1.1)-shell);
  assert.equal(m.magic.kit.echo.shell,0);
});

test('后手凝露护盾在随后的两轮抵挡伤害，第三轮即使有余量也会失效',()=>{
  const s=raid(2,[2]),m=s.bonds.raid;
  treasure(s,1,1);
  delete m.legend.omens; // Isolate the two-round shell from the new sixth-round hit.
  m.turn=3;m.charge=2; // 第五轮合击抵消天威，保留足够盾量以检查到期时间。
  next(s);
  assert.ok(m.magic.kit.echo.shell>0);
  const resumed=reload(s);
  assert.equal(next(resumed).actors[0].taken,0);
  assert.equal(next(resumed).actors[0].taken,0);
  assert.ok(resumed.bonds.raid.magic.kit.echo.shell>0);
  assert.equal(next(resumed).actors[0].taken,Math.round(m.team[0].max*.035));
});

test('寒甲只挡第一次直接攻击，后手行动不会重置，朱雀的单独灼烧不消耗寒甲',()=>{
  const s=raid(5,[2]),m=s.bonds.raid,art=treasure(s,2,1);
  m.team[1].hp=0; // 烛九阴开场直接命中主角。
  const raw=Math.round(m.power*1.22*1.1*(1-art.guard));
  assert.equal(next(s).actors[0].taken,raw-Math.round(raw*art.cold));
  assert.equal(m.magic.kit.echo.first,true);
  assert.equal(next(reload(s)).actors[0].taken,raw);
  const fire=raid(2,[2]),kit=fire.bonds.raid.magic.kit;
  treasure(fire,2,1);
  const first=next(fire).actors[0];
  assert.ok(!first.hit&&first.taken>0);
  assert.ok(!kit.echo.first);
  assert.ok(next(fire).actors[0].hit&&kit.echo.first);
});

test('旧战斗结算顺序保留，非法身法标记和伪造的跨轮效果被拒绝',()=>{
  const s=raid(6),m=s.bonds.raid;
  delete m.oath;delete m.legend;delete m.bossState.initiative;
  assert.deepEqual(order(next(reload(s))),[0,1,2,3,4,-1]);
  m.bossState.initiative=1;assert.throws(()=>reload(s));
  m.bossState.initiative=true;next(s);
  m.team[0].response={guard:1,reflect:0,thorns:0,seal:true};
  assert.throws(()=>reload(s));
  delete m.team[0].response;
  m.team[2].response={guard:-1,reflect:50,thorns:0};assert.throws(()=>reload(s));
});

test('后手冰封跳过本次施法。画面事件不改变自动结算、队伍输出和奖励',()=>{
  for(const id of B.worldIds){
    const s=raid(id,[2,5,7,0],[1,3,20],false),direct=structuredClone(s);
    while(!s.bonds.raid.status){
      const e=next(s);
      assert.ok(B.turn(G,direct));
      assert.deepEqual(s,direct);
      for(const a of e.steps.filter(a=>a.kind==='frozen')){
        assert.ok(a.before.team[a.slot].frozen);
        assert.equal(a.actors[a.slot].cast,false);assert.equal(a.damage,0);
      }
    }
    assert.equal(B.turn(G,s),false);
    assert.equal(B.worldRemaining(s),2);
    assert.deepEqual(reload(s),s);
  }
});
