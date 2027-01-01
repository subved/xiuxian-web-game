'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');
const W=G.Wild,C=G.WildCombat,hour=3600000;
function first(){
  const s=role(9);
  s.clears[0]=1;G.join(s,0);G.learn(s,0);s.active=[];
  W.tick(s,hour/2,0);
  return s;
}
function open(s){
  const p=ui({[key]:JSON.stringify(s)}),sheet=p.document.getElementById('sheet'),pop=p.document.getElementById('popup');
  p.click('#nav-journey');p.click('[data-a=wild]');
  const use=(action,id)=>p.click('[data-a="wild-'+action+'"]'+(id===undefined?'':'[data-id="'+id+'"]'));
  return {...p,sheet,pop,use};
}
function preview(want){
  const s=first(),c=s.wild.active;
  for(c.seed=1;c.seed<1000;c.seed++){
    if(C.duel(c,C.routes(c)[1]).win===want)return s;
  }
  assert.fail('没有找到对应的实战样本');
}
test('万象放虎归山 · 老存档可看条件、名录与小传，浏览不触发奇遇',()=>{
  const old=role(0);delete old.wild;
  const p=open(old);
  assert.match(p.sheet.textContent,/首通青竹林/);assert.match(p.sheet.textContent,/学一门主动功法/);
  assert.equal(p.document.querySelector('#nav-journey').getAttribute('aria-current'),'true');
  p.use('tab',1);assert.equal(p.sheet.querySelectorAll('.wSpecies').length,W.catalog.length);
  p.use('origin',0);assert.match(p.pop.textContent,/竹山剑王/);
  p.click('#popup [data-a=close]');p.use('tab',2);
  assert.match(p.sheet.textContent,/第一封传书/);
  assert.equal(W.read(p.state()).seen,0);
});
test('首遇可从已学功法偷师，切换路线只预览，确认后只打一场，战报可重读',()=>{
  const s=preview(true),c=s.wild.active,foes=C.routes(c),p=open(s);
  assert.match(p.sheet.textContent,/灰竹鼠/);assert.match(p.sheet.textContent,/流云剑诀/);
  assert.equal(p.sheet.querySelectorAll('.wWay').length,2);
  for(const [i,e] of foes.entries()){
    p.use('route',i);
    assert.ok(p.pop.textContent.includes(e.skill)&&p.pop.textContent.includes(e.desc));
    assert.ok(p.pop.textContent.includes(e.hp.toLocaleString('en-US')));
    assert.ok(!p.pop.querySelector('.bossIntro'));
    assert.equal(p.state().wild.active.phase,'ready');
  }
  p.use('confirm');
  assert.equal(p.state().wild.active.route,1);assert.equal(p.state().wild.active.phase,'away');
  assert.ok(!p.sheet.querySelector('[data-a=wild-route]'));
  p.step(10*hour);
  const now=p.state().wild.active;
  assert.equal(now.wins,1);assert.equal(now.bank,4*hour);
  assert.match(p.sheet.textContent,/立即挑战/);
  p.use('report');assert.ok(p.pop.textContent.includes(now.last.log[0]));
  p.click('#popup [data-a=close]');p.use('story',c.id);
  assert.ok(p.pop.textContent.includes(now.story[0]));
});
test('三胜宝物预览说明共享概率，新基础神装的名称和神通与领取后相同',()=>{
  const s=first(),c=s.wild.active;
  c.wins=2;c.route=0;c.last={win:true,turns:2,hp:50,enemy:0,name:'霜蚕',log:['胜']};
  const p=open(s);p.use('route',0);
  assert.match(p.pop.textContent,/3% 机会获得基础神装，只判定一次，八件等概率/);
  c.wins=3;c.relicPool=8;
  for(c.seed=1;c.seed<2000;c.seed++)if(W.reward(c).gear.variant===1)break;
  assert.ok(c.seed<2000);
  const q=open(s),r=G.relicInfo(W.reward(c).gear);
  q.use('loot');assert.ok(q.pop.textContent.includes(r.name)&&q.pop.textContent.includes(r.effect));
  q.click('#popup [data-a=close]');q.use('take');q.use('confirm');
  assert.equal(G.relicInfo(q.state().vault[0]),r);
});
test('放虎归山切换首领后收起对手资料，保留确认入口',()=>{
  const s=first(),c=s.wild.active;
  c.wins=3;c.route=0;c.last={win:true,turns:2,hp:50,enemy:0,name:'霜蚕',log:['胜']};
  const p=open(s);
  for(const [i,e] of C.routes(c).entries()){
    p.use('route',i);
    const intro=p.pop.querySelector('details.bossIntro');
    assert.ok(e.boss&&!intro.hasAttribute('open'));
    assert.ok(intro.textContent.includes(e.skill)&&intro.textContent.includes(e.desc));
    assert.ok(p.pop.querySelector('[data-a=wild-confirm]')&&!intro.querySelector('button'));
    intro.setAttribute('open','');
  }
  assert.equal(p.state().wild.active.phase,'ready');
});
test('取消、重复确认和行囊满均不会多发宝物，收宠只保留选中的协战招式',()=>{
  const s=first(),p=open(s),prize=W.reward(s.wild.active);
  p.use('take');p.click('#popup [data-a=close]');
  // A delayed click from an already closed dialog cannot collect.
  p.use('confirm');assert.ok(p.state().wild.active);
  p.use('take');p.use('confirm');p.use('confirm');
  const after=p.state();
  assert.equal(after.wild.active,null);assert.equal(after.stones,s.stones+prize.stones);
  assert.equal(after.bag.length,s.bag.length+1);
  while(s.bag.length<G.BAG)s.bag.push(G.makeGear(s,0,0,0,()=>.42));
  const q=open(s);q.use('take');
  assert.match(q.pop.textContent,/行囊已满/);assert.ok(!q.pop.querySelector('[data-a=wild-confirm]'));
  q.click('#popup [data-a=close]');q.use('adopt');q.use('spell',-1);q.use('confirm');
  const adopted=G.restore(JSON.stringify(q.state()));
  assert.equal(adopted.stones,s.stones);assert.equal(adopted.wild.active,null);
  assert.equal(adopted.paths.pets[adopted.paths.companion].wild.spell,-1);
  assert.equal(adopted.wild.book[0].ending,'结契相伴');
});
test('战败传书 · 仅显示可做的选择，苦修不会无限重开，复仇会结束奇遇',()=>{
  const s=preview(false);W.act(s,'go',1);W.tick(s,2*hour,-1);
  assert.equal(s.wild.active.phase,'lost');
  const p=open(s);assert.ok(!p.sheet.querySelector('[data-a=wild-take]'));
  p.use('retry');p.use('confirm');assert.equal(p.state().wild.active.phase,'away');
  p.step(2*hour);assert.ok(!p.sheet.querySelector('[data-a=wild-retry]'));
  const q=open(s);q.use('revenge');assert.match(q.pop.textContent,/无论胜负/);
  q.use('confirm');assert.equal(q.state().wild.active,null);
  assert.match(q.state().wild.book[0].story.at(-1),/师徒复仇/);
});
test('六胜出师后可重读回访，传书与小传只展示纯文本',()=>{
  const s=first(),c=s.wild.active;
  c.wins=6;c.awakened=true;c.talent=0;c.route=0;
  c.last={win:true,turns:2,hp:50,enemy:0,name:'霜蚕',log:['胜']};
  c.letter='<img id="forged">';c.story.push(c.letter);
  const p=open(s);
  assert.match(p.sheet.textContent,/竹山剑王/);assert.ok(!p.sheet.querySelector('#forged'));
  p.use('graduate');p.use('confirm');
  const returned=p.state();W.tick(returned,24*hour,0);
  const q=open(returned);q.use('tab',2);q.use('story',c.id);
  assert.match(q.pop.textContent,/故人来访/);assert.ok(q.pop.textContent.includes(c.letter));
  assert.ok(!q.pop.querySelector('#forged'));
});
