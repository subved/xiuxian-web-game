'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');

function play(s){
  const storage={[key]:JSON.stringify(s)},p=ui(storage);
  const selector=(a,id)=>'#sheet .heartPanel [data-a="'+a+'"]'+(id==null?'':'[data-id="'+id+'"]');
  const get=q=>p.document.querySelector(q);
  return {...p,get,button:(a,id)=>get(selector(a,id)),hit:(a,id)=>p.click(selector(a,id)),
    reload:()=>ui(storage).state()};
}

test('万象不再列出流派，功法默认收起主修心法，逐门预览和收起不改变存档',()=>{
  const s=role();G.join(s,0);G.learn(s,0);s.paths.style=3;
  const p=play(s);
  p.click('#nav-journey');
  assert.equal(p.get('#sheet [data-a=x-go][data-id="6"]'),null);
  assert.doesNotMatch(p.get('#sheet').textContent,/修行流派/);
  p.click('#nav-spells');
  assert.equal(p.get('#sheet h2').textContent,'功法');
  const before=p.state();
  assert.equal(p.button('heartToggle').getAttribute('aria-expanded'),'false');
  p.hit('heartToggle');
  for(const [id] of G.X.styles.entries()){
    p.hit('heartPreview',id);
    assert.equal(p.button('heartPreview',id).getAttribute('aria-pressed'),'true');
    assert.deepEqual(p.state(),before);
  }
  p.hit('heartToggle');
  assert.equal(p.button('heartToggle').getAttribute('aria-expanded'),'false');
  assert.match(p.get('.heartPanel').textContent,/毒修/);
  assert.deepEqual(p.state(),before);
});

test('百日问道直达心法，精进第二门后才满足双六重，免费切换不改三格招式、已存配装和本轮战斗',()=>{
  const s=role(50);G.join(s,0);
  for(const id of [0,1,2])assert.equal(G.learn(s,id),'');
  s.equip=G.slots.map((_,i)=>G.makeGear(s,6,i,3,()=>.5));
  Object.assign(s.paths,{mastery:[3,6,5,2,2],style:1,wisdom:1500});
  assert.ok(G.Plans.save(s,0));assert.equal(G.start(s,0),'');
  const p=play(s);
  p.click('[data-a=road]');p.click('#roadBody [data-a=x-go][data-id="6"]');
  assert.equal(p.button('heartToggle').getAttribute('aria-expanded'),'true');
  p.hit('heartPreview',2);
  assert.match(p.get('.heartGain').textContent,/27%.*30%.*6%.*6\.5%/);
  assert.match(p.get('.heartSet').textContent,/玄武.*六重.*7%/);
  assert.equal(G.Road.goal(G,p.state(),5,0).ready,false);
  p.hit('x-study',2);
  const paid=p.state();
  assert.deepEqual(paid.paths.mastery,[3,6,6,2,2]);
  assert.equal(paid.paths.style,1);
  assert.equal(paid.paths.wisdom,s.paths.wisdom-G.X.learnCost(5));
  assert.equal(G.Road.goal(G,paid,5,0).ready,true);
  assert.equal(G.X.resonantSet(paid),-1);
  assert.ok(p.button('x-study',2).disabled);
  p.hit('x-style',2);
  assert.match(p.get('.heartSet').textContent,/玄武.*已共鸣/);
  p.hit('heartPreview',1);
  assert.match(p.get('.heartSet').textContent,/切换将失去玄武共鸣/);
  const t=p.reload();
  assert.equal(t.paths.style,2);assert.equal(G.X.resonantSet(t),6);
  assert.deepEqual(t.paths.mastery,paid.paths.mastery);
  assert.equal(t.paths.wisdom,paid.paths.wisdom);assert.equal(t.stones,s.stones);
  assert.deepEqual(t.active,[0,1,2]);assert.deepEqual(t.plans,s.plans);
  assert.deepEqual(t.run.fighter,s.run.fighter);
});

test('心法入门从主线直达，未运转时不代选，心得不足也可免费运转零重心法',()=>{
  const s=role();G.join(s,0);s.paths.wisdom=0;
  s.quest=G.missions.findIndex(m=>m[0]==='心法入门');
  const p=play(s);
  p.click('#task');p.click('#questFocus .btn.primary');
  assert.equal(p.button('heartToggle').getAttribute('aria-expanded'),'true');
  p.hit('heartPreview',4);
  assert.match(p.get('.heartDetail').textContent,/仍可召灵/);
  assert.equal(p.state().paths.style,-1);
  assert.ok(p.button('x-study',4).disabled);
  p.hit('x-style',4);
  assert.equal(p.state().paths.style,4);
  assert.equal(p.state().paths.wisdom,0);
  assert.deepEqual(p.state().paths.mastery,[0,0,0,0,0]);
  p.click('#nav-home');p.click('#task');p.click('#questFocus [data-a=claim]');
  assert.equal(p.state().quest,s.quest+1);
});

test('未拜师只引导择师，不开放运转或精进',()=>{
  const p=play(role(0));p.click('#nav-spells');
  assert.equal(p.button('x-study'),null);assert.equal(p.button('x-style'),null);
  p.click('#sheet [data-a=sect]');assert.equal(p.get('#sheet h2').textContent,'仙门择师');
});

test('炼气法修的精进预览显示一重增量及下次解锁境界',()=>{
  const s=role(0);G.join(s,0);s.paths.style=1;
  const p=play(s);p.click('#nav-spells');p.hit('heartToggle');
  assert.match(p.get('.heartGain').textContent,/法术威力 \+3% → \+4%/);
  p.hit('x-study',1);
  assert.equal(G.X.styleStats(p.state()).arts,4);
  assert.ok(p.button('x-study',1).disabled);
  assert.match(p.get('.heartGain').textContent,/筑基.*二重/);
});

test('炼气封顶后，先显示突破后的同重数值，再显示精进与下次暴击跳档',()=>{
  const s=role(0);G.join(s,0);s.paths.style=0;s.paths.mastery[0]=1;
  const p=play(s);p.click('#nav-spells');p.hit('heartToggle');
  const preview=p.get('.heartGain').textContent;
  assert.match(preview,/当前 → 突破同重 → 再精进.*剑气 20% → 23% → 26%/);
  assert.match(preview,/暴击率 \+2%（金丹一重 · 三重 \+3%）/);
  assert.equal(p.state().lv,0);assert.equal(p.state().paths.mastery[0],1);
  assert.ok(p.button('x-study',0).disabled);
});
