'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');

// Fix only the random input. Repeat rolls use the actual model and save path.
function chooser(s,draws=[],writable=()=>true){
  let count=0;
  const model={...G,refineFate:s=>G.refineFate(s,()=>.6),replaceFate(s){
    const value=draws[count++];
    assert.ok(value!==undefined,'额外重抽了一次');
    return G.replaceFate(s,()=>value);
  }};
  const window={Yun:model,addEventListener(){}};
  const p=ui({[key]:JSON.stringify(s)},writable,0,null,null,{window});
  const button=name=>p.document.querySelector('#popup [data-a='+name+']');
  const click=name=>p.click('[data-a='+name+']');
  const open=()=>{p.click('#person');click('refine')};
  open();
  return {...p,click,open,button,count:()=>count};
}

test('连续改命逐次扣费，黄、玄、地阶一次重抽，只换候选，关窗重看可直接换用',()=>{
  const s=role(),cost=G.fateCost(s),p=chooser(s,[.3,.1,.01]);
  p.click('fateRoll');
  for(let grade=0;grade<=3;grade++){
    if(grade)p.click('fateAgain');
    const state=p.state();
    assert.equal(p.count(),grade);
    assert.equal(state.stones,s.stones-(grade+1)*cost);
    assert.deepEqual(state.fate,s.fate);
    assert.equal(state.fateOffer.grade,grade);
    assert.equal(p.document.querySelectorAll('#popup .fateDraft').length,1);
    assert.equal(p.document.getElementById('fateBalance').textContent,state.stones.toLocaleString('en-US'));
    assert.equal(p.document.getElementById('fateReceipt').textContent,
      '本轮 '+(grade+1)+' 次 · 已扣除 '+((grade+1)*cost).toLocaleString('en-US')+' 灵石');
  }
  const last=p.state();
  p.click('close');p.open();
  assert.equal(p.document.getElementById('fateReceipt').textContent,'上次已扣除 800 灵石');
  p.click('fateTake');
  assert.equal(p.count(),3);
  assert.deepEqual(p.state().fate,last.fateOffer);
  assert.equal(p.state().fateOffer,undefined);
  assert.equal(p.state().stones,last.stones);
});

test('天阶候选需明确放弃，取消或关闭不扣费，确认才重抽',()=>{
  const s=role();G.refineFate(s,()=>.01);
  const p=chooser(s,[.6]);
  p.click('fateAgain');p.click('fateCancel');
  assert.equal(p.button('fateOverride'),null);
  p.click('fateAgain');p.click('close');p.open();
  assert.equal(p.button('fateOverride'),null);
  p.click('fateAgain');
  assert.equal(p.count(),0);assert.equal(p.state().stones,s.stones);
  assert.deepEqual(p.state().fateOffer,s.fateOffer);
  p.click('fateOverride');
  assert.equal(p.count(),1);assert.equal(p.state().fateOffer.grade,0);
  p.click('fateKeep');
  assert.equal(p.state().stones,s.stones-G.fateCost(s));
  assert.deepEqual(p.state().fate,s.fate);
});

test('跨境按新价重抽，旧报价无效，余额不足仍可换用最后的候选',()=>{
  const s=role(8);s.stones=301;G.refineFate(s,()=>.6);s.lv=9;
  const p=chooser(s,[.3]);
  assert.equal(p.button('fateAgain').dataset.id,'300');
  p.button('fateAgain').dataset.id='1';p.click('fateAgain');
  assert.equal(p.count(),0);assert.equal(p.state().stones,300);
  assert.deepEqual(p.state().fateOffer,s.fateOffer);
  assert.equal(p.state().fateOfferCost,1);
  assert.equal(p.button('fateAgain').dataset.id,'300');
  p.click('fateAgain');
  const last=p.state();
  assert.equal(last.fateOfferCost,300);assert.equal(last.stones,0);
  assert.ok(p.button('fateAgain').disabled);
  p.click('fateTake');assert.deepEqual(p.state().fate,last.fateOffer);
  assert.equal(p.state().stones,0);
});

test('重抽存档失败后，旧候选、旧费用和余额在内存与存档中都保留',()=>{
  let writable=true;
  const s=role(8);G.refineFate(s,()=>.6);s.lv=9;
  const p=chooser(s,[.3],()=>writable);
  writable=false;p.click('fateAgain');
  assert.equal(p.count(),1);
  writable=true;p.click('close');p.open();p.step(3200);
  assert.equal(p.state().stones,s.stones);assert.equal(p.state().fateOfferCost,1);
  assert.deepEqual(p.state().fateOffer,s.fateOffer);
  p.click('fateTake');assert.deepEqual(p.state().fate,s.fateOffer);
});

test('没有候选或灵石不足时，重抽不改动灵根、不调用随机数',()=>{
  const s=role(),rng=()=>assert.fail('无效重抽不应消耗随机数');
  assert.ok(G.replaceFate(s,rng));
  s.stones=G.fateCost(s);G.refineFate(s,()=>.6);
  const before=structuredClone(s);
  assert.ok(G.replaceFate(s,rng));assert.deepEqual(s,before);
});

test('放弃天阶后的同位置双击不会换用新结果，连点再测本身不限速',()=>{
  const s=role();G.refineFate(s,()=>.01);
  const p=chooser(s,[.6,.4,.1]);
  const tap=(action,x,timeStamp)=>{
    const e=new p.document.defaultView.Event('click',{bubbles:true});
    Object.defineProperties(e,{clientX:{value:x},clientY:{value:650},detail:{value:1},timeStamp:{value:timeStamp}});
    p.button(action).dispatchEvent(e);
  };
  tap('fateAgain',300,0);tap('fateOverride',160,100);tap('fateTake',165,200);
  assert.equal(p.count(),1);assert.deepEqual(p.state().fate,s.fate);
  tap('fateAgain',300,250);tap('fateAgain',300,300);
  assert.equal(p.count(),3);assert.equal(p.state().fateOffer.grade,2);
});
