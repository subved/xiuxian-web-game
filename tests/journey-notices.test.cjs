'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');
const offline=s=>ui({[key]:JSON.stringify(s)},()=>true,360001);
const dot=p=>!p.document.querySelector('#nav-journey .dot').hidden;
const go=id=>'[data-a=x-go][data-id="'+id+'"]';
function firstLetter(){
  const s=role(9);
  s.clears[0]=1;G.join(s,0);G.learn(s,0);
  G.Wild.tick(s,1800000,0);
  return s;
}
function repeatedEgg(){
  const s=role(9);
  s.paths.eggs[0]=2;
  G.X.act(s,'hatch',0,()=>.5);
  return s;
}

test('只有放虎归山来信时不报空的灵卵待办，出发后没有待回信红点',()=>{
  const s=firstLetter(),p=offline(s),popup=p.document.querySelector('#popup');
  assert.equal(dot(p),true);
  assert.equal(popup.querySelectorAll('[data-a=wild]').length,1);
  assert.match(popup.textContent,/灰竹鼠来信/);
  assert.equal(popup.querySelector('[data-a=x-go]'),null);
  p.click('#popup [data-a=wild]');
  assert.equal(p.document.querySelector('#sheet h2').textContent,'放虎归山');
  assert.equal(p.state().wild.active.phase,'ready');
  G.Wild.act(s,'go',0);
  const away=offline(s);
  assert.equal(dot(away),false);
  assert.equal(away.document.querySelector('#popup [data-a=wild]'),null);
});

test('重复灵卵不催办，待选天赋优先于新物种，选择后新灵卵只在灵宠入口提示',()=>{
  const s=repeatedEgg(),p=offline(s);
  assert.equal(dot(p),false);
  assert.equal(p.document.querySelector('#popup '+go(2)),null);
  p.click('#popup [data-a=close]');p.click('#nav-journey');
  assert.equal(p.document.querySelector('#sheet .jTile.waiting'),null);
  assert.match(p.document.querySelector('#sheet '+go(2)).textContent,/灵卵 × 1/);
  s.paths.eggs[1]=1;
  G.X.act(s,'hatch',0,()=>.5);
  const q=offline(s);
  assert.equal(dot(q),true);
  assert.equal(q.document.querySelectorAll('#popup '+go(2)).length,1);
  assert.match(q.document.querySelector('#popup '+go(2)).textContent,/待选天赋/);
  q.click('#popup '+go(2));
  assert.equal(q.document.querySelector('.petPick.picked').dataset.id,'0');
  q.click('#sheet [data-a=x-compare]');
  q.click('#popup [data-a=x-adopt][data-id="0"]');
  assert.equal(q.state().paths.hatch,null);
  assert.equal(dot(q),false);
  q.click('#nav-journey');assert.match(q.document.querySelector('#sheet '+go(2)).textContent,/可孵化/);q.click('#sheet '+go(2));
  assert.equal(q.document.querySelector('.petPick.picked').dataset.id,'0');
  q.click('#sheet .jPrompt [data-a=x-pet][data-id="1"]');
  assert.equal(q.document.querySelector('.petPick.picked').dataset.id,'1');
  q.click('#sheet [data-a=x-hatch][data-id="1"]');
  assert.equal(dot(q),false);
});

test('离线和秘境战果仅催办来信与法宝，灵卵提示留在灵宠入口，不自动结算',()=>{
  const s=firstLetter();
  s.clears[0]=3;s.equip[0]=G.makeGear(s,0,0,1,()=>.5);s.equip[0].forge=1;
  s.paths.eggs[0]=2;G.X.act(s,'hatch',0,()=>.5);
  s.paths.eggs[1]=1;
  const p=offline(s);
  const h=ui({[key]:JSON.stringify(s)});h.click('#nav-journey');
  assert.equal(h.document.querySelectorAll('#sheet .jTile.waiting').length,1);
  assert.equal(h.document.querySelectorAll('#sheet .wEntry.wNew').length,1);
  for(const action of ['[data-a=wild]',go(2),go(3)])assert.equal(h.document.querySelectorAll('#sheet '+action).length,1);
  assert.equal(G.start(s,0),'');assert.ok(G.retreat(s));
  const q=ui({[key]:JSON.stringify(s)});q.click('#hunt');
  for(const box of [p.document.querySelector('#popup'),q.document.querySelector('#sheet')]){
    for(const action of ['[data-a=wild]',go(3)])assert.equal(box.querySelectorAll(action).length,1);
    assert.ok(!box.querySelector(go(2)));
    assert.match(box.querySelector(go(3)).textContent,/诛仙剑/);
    assert.doesNotMatch(box.textContent,/查看灵卵与奇遇|山中奇遇/);
  }
  p.click('#popup [data-a=close]');p.click('#nav-journey');p.click('#sheet '+go(2));
  assert.equal(p.document.querySelector('.petPick.picked').dataset.id,'0');
  p.click('#sheet .jPrompt [data-a=x-pet][data-id="1"]');
  assert.equal(p.document.querySelector('.petPick.picked').dataset.id,'1');
  assert.equal(p.state().paths.eggs[1],1);
  q.click('#sheet '+go(3));
  assert.ok(q.document.querySelector('#sheet [data-a=x-claimTreasure][data-id="0"]'));
  assert.equal(q.state().paths.artOwned[0],false);
});
