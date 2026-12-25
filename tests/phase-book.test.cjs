'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');
function open(ids,reduced=false){
  const s=role(80);
  G.join(s,0);s.known.fill(5);s.active=ids;s.reduced=reduced;
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-spells');
  return {...p,get:q=>p.document.querySelector(q)};
}
const pick=id=>'#phaseBook [data-a=sealPick][data-id="'+id+'"]';
const status=p=>p.get('#sealStatus').textContent;
const current=p=>p.get('#phaseBook [aria-pressed=true]').dataset.id;
test('功法页的法印总是跟随前两格，交换顺序时保持五行方向，连招直达对应演示',()=>{
  const p=open([3,9,0]);
  assert.equal(p.get('.miniSeal').dataset.id,'31');
  assert.equal(p.get('.miniSeal').textContent,'水木');
  p.click('#sheet [data-a=swapOrder][data-id="0"]');
  assert.equal(p.get('.miniSeal').dataset.id,'31');
  p.click('#sheet [data-a=swapOrder][data-id="1"]');
  assert.equal(p.get('.miniSeal').dataset.id,'3');
  p.click('#sheet .miniSeal');
  assert.equal(current(p),'3');assert.equal(status(p),'已生效');
  assert.equal(p.get('#sealName').textContent,'金生水');
  p.click('#popup .cross');p.click('#sheet .comboPick[data-id="103"]');
  assert.equal(current(p),'103');assert.equal(status(p),'可用');
  assert.equal(p.get('#sealName').textContent,'金水 · 流光');
  assert.equal(p.get('#phaseBook .sealCaption').textContent,'凝聚剑影');
  assert.equal(p.document.querySelectorAll('#phaseBook .inKit').length,4);
});
test('未装配也可点选全部二十五种合参与连招，解释和实战取自同一规则，预览和重播不写档',()=>{
  const p=open([]),before=p.state();
  assert.equal(p.get('.miniSeal'),null);
  p.click('#sheet [data-a=elements]');
  assert.equal(current(p),'0');assert.equal(status(p),'');
  const buttons=p.document.querySelectorAll('#phaseBook [data-a=sealPick]');
  assert.match(p.get('.phaseRules').textContent,/相克.*法术额外直伤 \+10%，仅限前两格，灼烧不计/s);
  assert.match(p.get('.phaseRules').textContent,/燃尽.*无灼烧可续时.*20%.*24%/s);
  assert.equal(buttons.length,25);
  assert.equal(new Set([...buttons].map(b=>b.dataset.id)).size,25);
  for(const b of buttons){
    const id=+b.dataset.id;
    p.click(pick(id));
    const picked=p.get('#phaseBook .sealStage');
    assert.equal(current(p),String(id));assert.equal(+picked.dataset.id,id);
    assert.equal(picked.querySelectorAll('.sealDisc').length,2);
    assert.equal(picked.querySelectorAll('canvas').length,1);
    const pair=String(id%100).padStart(2,'0');
    const link=id<100?G.resonance([G.schoolArts[pair[0]][0].id,G.schoolArts[pair[1]][1].id]):null;
    assert.equal(p.get('#sealEffect').textContent,link?.effect||G.duos[pair][1]);
    assert.equal(+p.get('[data-a=sealPickAgain]').dataset.id,id);
    p.click('#popup [data-a=sealPickAgain]');assert.equal(current(p),String(id));
  }
  assert.deepEqual(p.state(),before);
});
test('关动态效果时仍能静态查看同源和连招，不显示重播，关闭后功法与出战组合不变',()=>{
  const p=open([0,1,9],true),before=p.state();
  p.click('#sheet .castLink .link');
  assert.equal(current(p),'0');assert.ok(p.get('#phaseBook [data-a=sealPickAgain]').hidden);
  p.click(pick(134));assert.match(p.get('#sealEffect').textContent,/灼烧/);
  assert.equal(status(p),'');p.click('#popup .cross');
  assert.deepEqual(p.state(),before);
});
