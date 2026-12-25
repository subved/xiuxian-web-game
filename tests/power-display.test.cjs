'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,key,ui,role}=require('./game-ui.cjs');
const {endgame}=require('./endgame.cjs');
const {rng}=require('./progression.cjs');
const shown=(s,gear)=>G.displayStats(s,gear).power;
const fields=({power,...rest})=>rest;
const play=s=>ui({[key]:JSON.stringify(s)});
const fmt=x=>x.toLocaleString('en-US');
test('显示战力独立于原始属性、装备、冷却、战斗随机数和存档',t=>{
  const s=endgame(17);s.active.push(1);G.start(s,9,3);G.advance(s,350,rng(5));
  const before=structuredClone(s),sheet=G.stats(s),kit=G.partyArts(s);
  const seed=s.run.fighter.seed;
  t.mock.method(Math,'random',()=>{throw Error('显示不能消耗随机数')});
  for(let j=0;j<5;j++){
    const p=G.displayStats(s);
    assert.deepEqual(fields(p),fields(sheet));assert.notEqual(p.power,sheet.power);
    assert.equal(p.power,shown(structuredClone(s)));assert.equal(s.run.fighter.seed,seed);
  }
  assert.deepEqual(s,before);assert.deepEqual(G.stats(s),sheet);assert.deepEqual(G.partyArts(s),kit);
});
test('同面板下可区分金身丹、法宝、神通，展示缓存跟随实际装备与药效',()=>{
  const s=endgame(1);s.active.push(1);
  const base=G.stats(s),initial=shown(s);
  const t=structuredClone(s);t.paths.effects[1]=0;
  assert.deepEqual(G.stats(t),base);assert.ok(shown(t)<initial);
  s.clock=s.paths.effects[1];s.buffs[1]+=600000;
  assert.equal(shown(s),shown(t));s.clock=0;assert.equal(shown(s),initial);
  for(let i=0;i<4;i++){
    const gear=structuredClone(s.equip);delete gear[i].hunt;
    assert.deepEqual(G.stats(s,gear),base);
    const preview=shown(s,gear);
    assert.notEqual(preview,initial);
    assert.equal(preview,shown({...s,equip:gear}));
    assert.equal(shown(s),initial);
  }
  s.paths.artifact=4;s.paths.spirits[4]=true;
  assert.deepEqual(G.stats(s),base);
  assert.notEqual(shown(s),initial);
  const first=shown(s);s.active.reverse();assert.notEqual(shown(s),first);
  assert.equal(shown(s),shown(structuredClone(s)));
});
test('界面读取战力不改变秘境的每次行动、战利品与结算',()=>{
  const a=endgame(23),b=structuredClone(a),ra=rng(4242),rb=rng(4242);
  assert.equal(G.start(a,9,3),'');assert.equal(G.start(b,9,3),'');
  let n=0;
  while(a.run&&++n<2000){
    G.displayRating(a);G.displayStats(a);
    assert.deepEqual(G.advance(a,a.clock+350,ra),G.advance(b,b.clock+350,rb));
    assert.deepEqual(a.run,b.run);
  }
  assert.equal(a.run,null);assert.deepEqual(a,b);
});
test('八位世界首领的基础属性、满队快照、每轮伤害和最后战报不受显示战力影响',()=>{
  const B=G.Bonds,s=endgame(6);
  for(const id of [20,2,0,5]){
    if(!s.bonds?.people[id])B.meet(s,id);
    Object.assign(s.bonds.people[id],{lv:80,chapter:3,points:id===20?815:200});
    assert.ok(B.join(s,id));
  }
  for(const id of B.worldIds){
    const a=structuredClone(s),b=structuredClone(s);G.displayStats(a);
    for(const c of [a,b])assert.ok(B.begin(G,c,0,id));
    const m=a.bonds.raid;
    assert.equal(m.power,B.worldPower(id));assert.equal(m.max,B.worldHP(id));
    assert.deepEqual(m,b.bonds.raid);
    while(!m.status){
      G.displayStats(a);
      assert.ok(B.turn(G,a));assert.ok(B.turn(G,b));assert.deepEqual(m,b.bonds.raid);
      assert.ok(m.turn<=30);
    }
    assert.deepEqual(a,b);
  }
});
test('一键穿戴拦住旧算法误选，反向换装时优标、预览、实际战力增幅一致',()=>{
  const s=role(48),r=rng(1);s.active=[0,3,8];s.known.fill(5);
  s.equip=G.slots.map((_,i)=>G.makeGear(s,6,i,3,r));
  const g=G.makeGear(s,6,0,3,r);G.keep(s,g);
  const candidate=G.gearPreview(s,g);
  assert.equal(G.stats(s,candidate.gear).power-G.stats(s).power,1191);
  assert.equal(G.resonance(s.active).damage,1.10);
  assert.equal(candidate.delta,-11092);
  assert.equal(candidate.delta,shown(s,candidate.gear)-shown(s));
  const reject=play(s),before=structuredClone(s);
  assert.equal(G.gearAdvice(s).gain,0);assert.equal(G.equipAll(s),0);assert.deepEqual(s,before);
  reject.click('#nav-bag');
  assert.equal(reject.document.querySelector('#nav-bag .dot').hidden,true);
  assert.equal(reject.document.querySelector('.upgrade'),null);
  reject.click('#sheet [data-a="best"]');assert.deepEqual(reject.state().equip,s.equip);
  const original=s.equip[0];assert.equal(G.equip(s,g.id),'');
  const advice=G.gearAdvice(s);
  assert.equal(advice.gain,-candidate.delta);assert.equal(advice.top[0],original);
  const u=play(s),doc=u.document;u.click('#nav-bag');
  assert.equal(doc.querySelector('#nav-bag .dot').hidden,false);
  const label='战力 +'+fmt(advice.gain);
  assert.ok(doc.querySelector('.gearAdvice').textContent.includes(label));
  assert.ok(doc.querySelector('.upgrade.topPick').title.includes(label));
  u.click('#sheet [data-a="gearPlan"]');
  const text=doc.querySelector('#popup').textContent;
  assert.ok(text.includes(label));assert.ok(text.includes(fmt(shown(s))+' → '+fmt(shown(s,advice.best))));
  u.click('#popup [data-a="best"]');
  assert.ok(doc.querySelector('#toast').textContent.includes(label));
  assert.equal(u.state().equip[0].id,original.id);
  assert.equal(shown(u.state()),shown(s,advice.best));
  assert.equal(doc.querySelector('#nav-bag .dot').hidden,true);
});
test('角色、秘境和装备对比使用相同的显示战力，十境四档建议数字只做展示',()=>{
  const s=endgame(11);s.active.push(1);const u=play(s),d=u.document,p=shown(s);
  assert.equal(d.querySelector('#power').textContent,+(p/1e4).toFixed(1)+'万');
  u.click('#person');assert.equal(d.querySelector('#popup .facts b').textContent,fmt(p));
  for(let z=0;z<10;z++)for(let t=0;t<4;t++){
    const m=G.monster(z,G.zones[z].mobs.length-1,t),blocked=G.lock(s,z,t);
    assert.ok(G.displayRecommended(z,t)>0);
    if(t)assert.ok(G.displayRecommended(z,t)>G.displayRecommended(z,t-1));
    if(z)assert.ok(G.displayRecommended(z,t)>G.displayRecommended(z-1,t));
    assert.deepEqual(G.monster(z,G.zones[z].mobs.length-1,t),m);
    assert.equal(G.lock(s,z,t),blocked);
  }
  assert.equal(G.recommended(9,3),62032755);assert.equal(G.displayRecommended(9,3),53200000);
});
