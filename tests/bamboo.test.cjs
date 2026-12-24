'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,key,ui,role}=require('./game-ui.cjs');
const B=G.Bonds,id=B.bambooId,restore=s=>G.restore(JSON.stringify(s)),slot=s=>({[key]:JSON.stringify(s)});
function dominant(f){
  const school=G.schools.findIndex(o=>o.element===G.roots[f.root].name);
  assert.equal(G.schools[school].skill,G.roots[f.root].name+'修');
  assert.equal(f.apt.length,5);
  assert.ok(f.apt.every((n,i)=>n>=40&&n<=100&&(i===school||n<f.apt[school])));
}
function forest(){
  const s=role(0);G.chooseRole(s,'male');s.repeat=false;
  assert.equal(G.start(s,0),'');
  s.run.w=G.zones[0].mobs.length-1;s.run.enemy=1;
  return s;
}
test('五行资质严格以本属性为首，兼容旧档、全满、同分与免费重测',()=>{
  let seed=4321;
  const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32;
  for(let i=0;i<5000;i++)dominant(G.rollFate(rand));
  for(const [root] of G.roots.entries()){
    for(const v of [0,.5,.9999]){
      const s=G.fresh(0,rand);let n=0;
      assert.equal(G.reroll(s,()=>n++?v:(root+.5)/5),'');
      assert.equal(s.fate.root,root);dominant(s.fate);
      s.fate.apt.fill(100);
      const t=restore(s);dominant(t.fate);assert.deepEqual(restore(t).fate,t.fate);
      assert.equal(t.fate.apt.filter(n=>n===99).length,4);
    }
  }
  const old=role(1);old.fate={root:4,grade:1,apt:[88,90,40,78,83]};
  assert.deepEqual(restore(old).fate.apt,[88,90,91,78,83]);
});
test('逆天改命按次扣费，预览存档、保留与采用互斥，换灵根不影响已有修行',()=>{
  const s=role(0);s.stones=G.fateCost(s)-1;
  assert.ok(G.refineFate(s));assert.equal(s.stones,G.fateCost(s)-1);
  assert.ok(G.reroll(s));assert.equal(s.fateOffer,undefined);
  s.fate=G.rollFate(()=>.25);s.stones=2*G.fateCost(s);
  G.start(s,0);
  const preserved=structuredClone(s);
  assert.equal(G.refineFate(s,()=>.65),'');dominant(s.fateOffer);
  assert.ok(G.refineFate(s));assert.equal(s.stones,G.fateCost(s));
  const t=restore(s);assert.deepEqual(t.fate,s.fate);
  assert.equal(G.chooseFate(t,false),'');assert.deepEqual(t.fate,preserved.fate);
  assert.ok(G.chooseFate(t,true));assert.equal(t.stones,G.fateCost(s));
  assert.equal(G.refineFate(t,()=>.65),'');
  const candidate=t.fateOffer,oldHp=t.run.hp;
  assert.equal(G.chooseFate(t,true),'');assert.equal(t.fateOffer,undefined);
  assert.deepEqual(t.fate,candidate);assert.ok(G.stats(t).hp<oldHp);assert.equal(t.run.hp,oldHp);assert.equal(restore(t).run.hp,oldHp);
  for(const field of ['lv','sect','known','active','equip','paths'])assert.deepEqual(t[field],preserved[field]);
  assert.equal(t.stones,0);assert.deepEqual(restore(t).fate,candidate);
  const corrupt=structuredClone(s);corrupt.fateOffer.apt[2]=101;assert.throws(()=>restore(corrupt));
});
test('角色页可比较逆天改命结果，关窗重进不重复收费，存储不可写时不展示付费结果',()=>{
  const s=role(),fee=G.fateCost(s);s.stones=fee*2;
  const save=slot(s),p=ui(save);p.click('#person');p.click('[data-a=refine]');
  assert.match(p.document.getElementById('popup').textContent,/逆天改命/);
  const popup=p.document.getElementById('popup');
  assert.deepEqual([...popup.querySelectorAll('.apt span')].map(el=>el.textContent),['金修','木修','水修','火修','土修']);
  p.click('[data-a=fateRoll]');assert.equal(popup.querySelectorAll('.rootPeak').length,2);
  const pending=p.state();assert.equal(pending.stones,fee);dominant(pending.fateOffer);
  const q=ui(save);q.click('#person');q.click('[data-a=refine]');q.click('[data-a=fateTake]');
  assert.deepEqual(q.state().fate,pending.fateOffer);assert.equal(q.state().stones,fee);
  let writable=true;
  const t=ui(save,()=>writable);t.click('#person');t.click('[data-a=refine]');writable=false;
  t.click('[data-a=fateRoll]');assert.equal(t.document.querySelectorAll('#popup .rootPeak').length,1);
  writable=true;t.click('[data-a=fateRoll]');assert.equal(t.state().stones,0);
  t.click('[data-a=fateKeep]');assert.deepEqual(t.state().fate,pending.fateOffer);
});
test('首通青竹林前不得结识，撤退与查看路线不触发。普通攻击、在线和离线击败均只救一次',()=>{
  const locked=role(80);assert.equal(B.meet(locked,id),false);assert.equal(B.rescue(locked),false);
  const p=ui(slot(locked));p.click('#nav-zones');p.click('#sheet [data-a=zone][data-id="0"]');
  assert.ok(!p.state().bonds.people[id]);assert.equal(p.state().clears[0],0);
  const f=forest();G.finish(f,'leave');assert.ok(!f.bonds);
  for(const kill of [s=>G.beat(s),s=>G.advance(s,s.clock+350,()=>.6),s=>G.advance(s,s.clock+120000,()=>.6,{offline:true})]){
    const s=forest();kill(s);assert.equal(s.clears[0],1);
    const b=s.bonds,p=b.people[id];assert.equal(b.bambooPending,true);assert.equal(p.points,800);
    assert.equal(p.chapter,0);assert.equal(b.partners.length,0);assert.equal(b.mail.length,1);
    assert.ok(!B.rescue(s));assert.equal(restore(s).bonds.people[id].points,800);
    delete b.bambooPending;G.start(s,0);s.run.w=G.zones[0].mobs.length-1;s.run.enemy=1;kill(s);
    assert.equal(s.clears[0],2);assert.equal(b.mail.length,1);assert.equal(b.bambooPending,undefined);
  }
});
test('炼气一重可在林中确认结缘，白玉簪和八章进度不动，传记仍可从第一章读起',()=>{
  const save=slot(forest()),p=ui(save);p.step(2000);
  const pop=p.document.getElementById('popup');
  assert.match(pop.textContent,/林深闻铃/);assert.match(pop.textContent,/许青筠/);
  assert.equal(p.state().bonds.partner,-1);p.click('bambooAsk',id);assert.equal(p.state().bonds.partner,-1);
  p.click('bambooYes',id);assert.match(pop.textContent,/良缘天成/);assert.match(pop.textContent,/许青筠/);
  const s=restore(p.state());assert.equal(s.bonds.partner,id);assert.equal(s.lv,0);
  assert.equal(s.bonds.gifts[5],1);assert.equal(s.bonds.people[id].chapter,0);assert.equal(s.bonds.people[id].ending,2);
  assert.ok(!B.vow(s,id,2));assert.ok(!B.rescue(s));
  const later=ui(save);later.click('#nav-bonds');later.click('profile',id);later.click('tab',1);
  later.click('read',0);later.click('chapter',0);
  assert.equal(later.state().bonds.people[id].chapter,1);assert.equal(restore(later.state()).bonds.partner,id);
  assert.ok(B.vow(s,id,3));assert.equal(s.bonds.people[id].points,650);
  assert.ok(!B.rescue(s));assert.ok(!B.vow(s,id,2));assert.equal(restore(s).bonds.partner,-1);
});
test('离线先看战报再触发初遇，暂缓后可重温并主动缔结，旧角色门槛保持不变',()=>{
  const save=slot(forest()),p=ui(save,undefined,90000),pop=p.document.getElementById('popup');
  assert.ok(pop.open);assert.equal(p.state().bonds.bambooPending,true);
  p.click('#popup .cross');p.step();assert.match(pop.textContent,/林深闻铃/);
  p.click('close');p.step();assert.equal(pop.open,false);assert.equal(p.state().bonds.partner,-1);
  const q=ui(save);assert.ok(!q.document.getElementById('popup').open);
  q.click('#nav-bonds');q.click('profile',id);q.click('bamboo');q.click('close');
  q.click('tab',3);q.click('bambooAsk',id);q.click('bambooYes',id);
  const s=restore(q.state());assert.equal(s.bonds.partner,id);
  B.meet(s,0);s.bonds.people[0].points=800;
  assert.ok(!B.vow(s,0,2));assert.equal(s.bonds.partners.length,1);
});
test('已通关的旧档补发一次，保留旧仙缘、传书、同伴位置与记忆',()=>{
  for(const logged of [true,false]){
    const old=role(45);G.chooseRole(old,'male');old.clears[0]=55;
    if(logged){
      B.meet(old,0);Object.assign(old.bonds.people[0],{chapter:8,points:825,ending:1});
      for(let step=0;step<3;step++)assert.ok(B.vow(old,0,step));
      B.join(old,0);B.plan(old,0,5);
      old.bonds.strategy.pop();old.bonds.people.pop();old.bonds.memories=Array(23).fill(0);old.bonds.memories[3]=2;
    }
    const save=slot(old),p=ui(save);assert.match(p.document.getElementById('popup').textContent,/林深闻铃/);
    const t=restore(p.state());assert.equal(t.bonds.people[id].points,800);assert.equal(t.clears[0],55);
    if(logged){
      assert.equal(t.bonds.partner,0);assert.equal(t.bonds.strategy[0],5);
      assert.deepEqual(t.bonds.party,[0]);assert.equal(t.bonds.memories.length,24);assert.equal(t.bonds.memories[3],2);
      assert.deepEqual(t.bonds.people[0],old.bonds.people[0]);assert.equal(t.bonds.chosen,0);
    }
    p.click('close');assert.ok(!ui(save).document.getElementById('popup').open);
  }
});
