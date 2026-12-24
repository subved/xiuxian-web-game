'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {completeRaid,expireRaid,watchRaid,G,key,ui,role}=require('./game-ui.cjs'),B=G.Bonds;
const reload=s=>G.restore(JSON.stringify(s));
function party(){
  const s=role(80);s.xp=0;
  for(const id of [0,2,5,7]){
    B.meet(s,id);Object.assign(s.bonds.people[id],{chapter:3,points:200});B.join(s,id);
  }
  return s;
}
test('原七位首领共享三次，旧难度参数均进入试炼，免费试阵可续战且无收益',()=>{
  for(let i=0;i<7;i++)for(const d of [0,1,2]){
    const s=party(),ref=structuredClone(s);
    assert.ok(B.begin(G,ref,0,i));
    assert.ok(B.begin(G,s,0,i,d));
    const b=s.bonds,m=b.raid;
    assert.equal(m.difficulty,1);
    assert.equal(m.max,B.worldHP(i));
    assert.equal(m.max,ref.bonds.raid.max);assert.equal(m.power,ref.bonds.raid.power);
    while(B.turn(G,s))reload(s);
    assert.ok(m.status);b.raid=null;
    assert.equal(B.worldRemaining(s),2);const before=structuredClone(s);
    assert.ok(B.begin(G,s,0,i,d,true));const t=reload(s);
    while(B.turn(G,t))reload(t);
    t.bonds.raid=null;assert.deepEqual(t,before);
  }
});
test('试炼第五轮自动合击可抵挡天威，气势与战报可读档，不能篡改倍率',()=>{
  const s=party();B.begin(G,s,0,6,2);
  const m=s.bonds.raid;m.auto=false;
  for(const u of m.team){u.atk=20;u.hp=u.max=500000;u.def=20}
  while(m.turn<4)B.turn(G,s);
  const t=reload(s);
  m.charge=3;assert.ok(B.surgeAt(m));assert.equal(B.turn(G,s,true),false);assert.ok(B.turn(G,s));B.turn(G,t);
  assert.ok(m.tally.blocked>0&&m.tally.damage>0);
  assert.equal(m.tally.blocked,m.team.reduce((v,u,i)=>v+u.hp-t.bonds.raid.team[i].hp,0));
  assert.deepEqual(reload(s),s);
  m.difficulty=2;assert.throws(()=>reload(s));
});
test('界面试阵不消耗首领次数，试炼实战确认才落档',()=>{
  const p=ui({[key]:JSON.stringify(party())});
  p.click('#nav-party');p.click('page',4);assert.equal(p.document.querySelector('[data-a=y-difficulty]'),null);p.click('rehearse',6);p.click('sim',6);
  assert.ok(p.state().bonds.raid.drill);assert.equal(p.state().bonds.worldDay,-1);
  watchRaid(p);p.click('finish');p.click('prep',6);p.click('begin',6);
  const b=p.state().bonds;assert.equal(b.raid.difficulty,1);assert.equal(b.worldDay,b.day);
});
test('正式与免费确认常显代价、功法和返回入口，布阵与出手顺序同折叠，调整阵容后仍选中原首领',()=>{
  const s=party();s.known.fill(2);s.active=[12,6,13];
  const p=ui({[key]:JSON.stringify(s)}),get=q=>p.document.querySelector('#popup '+q);
  p.click('#worldHome');p.click('worldList');p.click('pickWorld',3);
  for(const free of [true,false]){
    p.click(free?'rehearse':'prep',3);
    assert.match(get('.yPrepCost').textContent,free?/不扣次数，无奖励，不计战绩/:/今日剩余 3 次.*八位共享.*开战即扣次/);
    assert.ok(get('.yPrepScroll').textContent.includes(s.active.map(i=>G.spells[i].name).join(' · ')));
    assert.ok(get('details.yBossPlan:not([open]) .yOrderPreview'));
    assert.ok(get('details.bossIntro:not([open])'));
    const actions=get('.yWorldPrep>.yTray');
    assert.deepEqual([...actions.querySelectorAll('button')].map(el=>el.textContent),
      ['返回',free?'开始试阵':'确认挑战 · 消耗 1 次']);
    assert.equal(get('.yPrepScroll .yTray'),null);
    assert.equal(get('[data-a=x-bossRecipe],#popup .yLootTable'),null);
    p.click('#popup .yPrepScroll [data-a=y-page]');
    assert.ok(p.document.querySelector('.yTeamBack').textContent.includes(B.bosses[3][0]));
    p.click('#sheet .yTeamBack');
    assert.equal(+p.document.querySelector('.yWorld').dataset.boss,3);
    assert.equal(B.worldRemaining(p.state()),B.worldLimit);assert.equal(p.state().bonds.raid,null);
  }
});
test('正式战从首次有效伤害开始发勋章，按全队本体伤害另发残页，超时及读档只发一次',()=>{
  for(const pct of [0,.0001,.24,.25,.49,.5,.74,.75,.99]){
    const s=party();assert.ok(B.begin(G,s,0,6));
    const m=s.bonds.raid;
    m.teamDamage=Math.ceil(m.max*pct);m.team[0].dealt=m.teamDamage;
    // Healing can refill the visible health bar but cannot erase the best result.
    m.hp=m.max;
    const t=reload(s);assert.ok(expireRaid(t));
    const b=t.bonds;
    assert.equal(b.medals,pct?2*(1+Math.floor(28*pct)):0);
    assert.equal(b.shards,Math.floor(4*pct)+(pct>=.5?2:pct>=.1?1:0));assert.equal(b.worldWins,0);
    assert.equal(b.victories,0);assert.equal(b.raid.first,false);
    assert.equal(b.medals,B.prize(b.raid));
    assert.equal(b.gifts[8],1);assert.equal(b.honors,undefined);
    const done=reload(t);assert.equal(completeRaid(done),false);assert.equal(B.turn(G,done),false);
    assert.deepEqual(done,t);done.bonds.raid=null;assert.equal(B.worldRemaining(done),2);
  }
});
test('试炼落败保留实际伤害进度，护盾与小怪不计，旧版朱雀涅槃保留原伤害但不发首胜',()=>{
  const s=party();B.begin(G,s,0,6);
  const b=s.bonds,m=b.raid;
  m.shield=1e8;assert.ok(B.turn(G,s));assert.equal(m.hp,m.max);
  assert.equal(B.progress(m),0);
  m.shield=0;
  for(const u of m.team){u.atk=1000;u.max=u.hp=1e6}
  while(B.turn(G,s)){}
  assert.equal(m.status,2);assert.ok(B.progress(m)>0&&B.progress(m)<1);
  const pct=B.progress(m);
  assert.equal(b.medals,2*(1+Math.floor(pct*28)));assert.equal(b.shards,Math.floor(4*pct)+(pct>=.5?2:pct>=.1?1:0));
  assert.equal(reload(s).bonds.medals,b.medals);
  const t=party();B.begin(G,t,0,2);
  const n=t.bonds.raid;delete n.oath;delete n.legend;
  n.hp=Math.floor(n.max*.201);n.teamDamage=n.max-n.hp;n.team[0].dealt=n.teamDamage;n.team[0].atk=Math.round(n.max*.05);
  for(const u of n.team.slice(1))u.atk=1;
  B.turn(G,t);assert.equal(n.phase,1);
  assert.ok(B.progress(n)>.8&&n.hp>n.max*.3);
  assert.ok(expireRaid(t));assert.equal(t.bonds.shards,5);assert.equal(t.bonds.victories,0);
  const x=party();B.begin(G,x,0,0);
  const w=x.bonds.raid;w.team[0].frozen=1;w.minions=1e8;
  // Use a non-summoning round so the test barrier survives until the last ally.
  w.turn=1;
  for(const u of w.team.slice(1))u.plan=1;
  B.turn(G,x);assert.equal(B.progress(w),0);
  w.teamDamage=-1;assert.throws(()=>reload(x));
});
test('旧普通和绝境战斗按原血量续打，跨日新开正式战一律为试炼',()=>{
  for(const old of [0,2]){
    const s=party();assert.ok(B.begin(G,s,0,3));
    const m=s.bonds.raid;m.cap=15;delete m.oath;delete m.legend;delete m.rules;delete m.moves;delete m.peak;delete m.teamDamage;delete m.magic;
    if(!old){delete m.difficulty;delete m.drill;delete m.tally}
    else m.difficulty=old;
    m.max=m.hp=Math.round(1.099**45*(1580+3*75))*B.healthScale[old];
    const t=reload(s);assert.equal(t.bonds.raid.max,m.max);
    B.turn(G,t);completeRaid(t);t.bonds.raid=null;
    G.advance(t,t.clock+B.day);assert.ok(B.begin(G,t,0,3));
    assert.equal(t.bonds.raid.difficulty,1);
  }
});
