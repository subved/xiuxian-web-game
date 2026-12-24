'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),vm=require('node:vm');
const {parseHTML}=require('linkedom');
const {G,key,role,ui}=require('./game-ui.cjs');
const {X,Bonds:B}=G;
function pills(s,tab=1){
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#app header [data-a=pills]');
  if(tab)p.click('#sheet [data-a=pillTab][data-id="'+tab+'"]');
  return {...p,q:selector=>p.document.querySelector(selector)};
}
function rolls(t,rng){
  const act=X.act;
  t.mock.method(X,'act',(s,key,id)=>act(s,key,id,key==='brewTen'?rng:undefined));
}
test('十炉按本次下品、上品、极品和失败的实数分组，刷新保留明细，读档不重放',async t=>{
  const s=role();s.paths.build[3]=1;
  s.paths.medicine.splice(0,3,7,12,15);
  const samples=[.95,0,0,0,.2,0,.8,.98,0,.8,0,.2,0,0,0,.8,0,0];
  rolls(t,()=>{assert.ok(samples.length);return samples.shift()});
  const p=pills(s);
  p.click('#sheet [data-a=x-askBrew][data-id="0"]');
  p.click('#popup [data-a=x-brewTen]');await Promise.resolve();
  const receipt=()=>p.q('#danReceipt-3');
  assert.deepEqual(samples,[]);
  assert.deepEqual(p.state().paths.medicine.slice(0,3),[10,14,18]);
  assert.equal(p.state().paths.herbs,440);
  assert.match(receipt().textContent,/成丹 8 枚 · 失败 2 炉.*下品 3.*上品 2.*极品 3.*灵草 −12/s);
  assert.deepEqual([...receipt().querySelectorAll('.danBeads i')].map(i=>i.className),
    ['g0','g0','g0','g1','g1','g2','g2','g2','lost','lost']);
  assert.ok(receipt().classList.contains('danFresh'));
  p.click('#sheet [data-a=pillTab][data-id="0"]');p.click('#sheet [data-a=pillTab][data-id="1"]');
  assert.ok(!receipt().classList.contains('danFresh'));
  assert.equal(pills(p.state()).q('.danReceipt'),null);
});
test('全损列出损失，简化动效仍给结果，取消不出结果，基础丹不虚构品级',async t=>{
  const s=role();s.paths.build[3]=1;s.reduced=true;
  rolls(t,()=>.99);
  const p=pills(s);
  p.click('#sheet [data-a=x-askBrew][data-id="1"]');
  p.click('#popup .cross');assert.equal(p.q('.danReceipt'),null);
  p.click('#sheet [data-a=x-askBrew][data-id="1"]');
  p.click('#popup [data-a=x-brewTen]');await Promise.resolve();
  assert.match(p.q('.danReceipt.burnt').textContent,/成丹 0 枚 · 失败 10 炉.*灵草 −120 · 玄铁 −80/s);
  assert.equal(p.q('.danFresh'),null);
  assert.equal(p.state().paths.herbs,380);assert.equal(p.state().paths.iron,420);
  p.click('#sheet [data-a=pillTab][data-id="0"]');
  p.click('#sheet [data-a=askCraft][data-id="1"]');p.click('#popup [data-a=craftTen]');
  assert.match(p.q('.danReceipt').textContent,/成丹 10 枚 · 失败 0 炉/);
  assert.equal(p.q('.danReceipt .danGrades'),null);
  assert.equal(p.q('.danBeads').children.length,10);
});
test('连服首枚和结束各发一次提示，长按过程只更新数量，聚灵丹分列待服',()=>{
  const s=role();s.pills[0]=20;
  const {document,Event}=parseHTML('<div id="sheet"><button data-dose="0"></button></div>');
  const timer=new Map(),cues=[],notes=[],noop=()=>{},window={addEventListener:noop};
  vm.runInNewContext(readFileSync(require.resolve('../alchemy.js'),'utf8'),{window,document,
    setTimeout(fn,ms){timer.set(fn,ms);return fn},clearTimeout(fn){timer.delete(fn)}});
  window.YunAlchemy({G,read:()=>s,tab:()=>0,put:noop,prepare:noop,flush:noop,active:()=>true,total:()=>0,n:String,
    duration:String,cultivate:e=>cues.push(e.cue),notify:text=>notes.push(text)});
  const button=document.querySelector('button');
  const fire=type=>button.dispatchEvent(Object.assign(new Event(type,{bubbles:true}),{pointerId:8,button:0}));
  fire('pointerdown');
  for(const ms of [380,190,190,190,190,105,105]){
    const [fn,delay]=timer.entries().next().value;
    assert.equal(delay,ms);timer.delete(fn);fn();
  }
  assert.deepEqual(cues,['dew']);assert.equal(button.textContent,'× 7');
  fire('pointerup');
  assert.deepEqual(cues,['dew','ink']);assert.equal(timer.size,0);
  assert.deepEqual(notes,['聚灵丹 · 本次 7 枚，待服 6 枚']);
  assert.equal(s.pills[0],13);assert.equal(s.queuedPills,6);
  fire('pointerdown');fire('pointercancel');
  assert.equal(timer.size,0);assert.equal(cues.length,2);
});
test('仙盟功法只点亮本次新重，十重显示圆满，重开和简化模式不放动画',()=>{
  for(const reduced of [true,false]){
    const s=role(80);s.reduced=reduced;B.meet(s,0);
    Object.assign(s.bonds.people[0],{points:300,chapter:3,skill:8});
    B.join(s,0);s.bonds.shards=120;
    const p=ui({[key]:JSON.stringify(s)}),q=sel=>p.document.querySelector('#popup '+sel);
    p.click('#nav-party');p.click('page',3);p.click('upgrade',0);
    assert.equal(q('.newest'),null);
    p.click('spend',0);
    assert.ok(q('.yTraining').textContent.includes(B.roster[0].skill));
    assert.match(q('.yTraining').textContent,/8 重 → 9 重.*功法精进 · 残页 −50/s);
    assert.equal(!!q('.yTraining.imprinted'),!reduced);
    assert.equal(q('.ySkillMarks').querySelectorAll('.newest').length,1);
    p.click('spend',0);
    assert.match(q('.yTraining.mastered').textContent,/9 重 → 10 重.*功法圆满 · 残页 −70/s);
    assert.equal(q('.ySkillMarks').querySelectorAll('.filled').length,10);
    assert.ok(q('.yTraining button').disabled);assert.equal(p.state().bonds.shards,0);
    assert.equal(p.state().bonds.people[0].skill,10);
    p.click('#popup .cross');p.click('upgrade',0);
    assert.equal(q('.imprinted'),null);assert.equal(q('.newest'),null);
  }
});
