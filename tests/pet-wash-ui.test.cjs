'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');
const fixed=()=>.5;
const wash='#sheet [data-a=x-petWash]',again='#popup [data-a=x-petAgain]',show='#sheet [data-a=x-compare]';
const take=i=>'#popup [data-a=x-adopt][data-id="'+i+'"]';
function pet(){
  const s=role(76),a=s.paths;
  a.eggs[6]=2;a.cores[8]=8;
  G.X.act(s,'hatch',6,fixed);
  Object.assign(a.pets[6],{lv:10,xp:65,evo:true,trait:1});
  return s;
}
function open(s){
  const q=ui({[key]:JSON.stringify(s)});
  q.click('#nav-journey');q.click('#sheet [data-a=x-go][data-id="2"]');
  return {...q,get:sel=>q.document.querySelector(sel),x:()=>q.state().paths};
}

test('洗练按所示价格用灵卵，再洗用精魄，缺料保留选择，弹窗关闭和读档均不丢结果',t=>{
  t.mock.method(Math,'random',fixed);
  const s=pet(),q=open(s),x=s.paths;
  assert.match(q.get(wash).textContent,/洗练 · 1 灵卵/);
  assert.equal(q.get('.petSource').hasAttribute('open'),false);
  q.click(wash);
  assert.equal(q.x().eggs[6],0);assert.equal(q.x().cores[8],8);
  assert.ok(q.get('.petDuel[data-motion]'));
  assert.equal(q.document.querySelectorAll('.petDelta[data-change=same]').length,2);
  assert.match(q.get(again).textContent,/保留原宠再洗 · 6 青丘精魄/);
  q.click(again);
  assert.equal(q.x().fruit,x.fruit+1);
  assert.equal(q.x().cores[8],2);assert.equal(q.get(again),null);
  assert.match(q.get('.petAgain').textContent,/还差 4 枚青丘精魄/);
  const keep=q.x().hatch;
  q.click('#popup [data-a=close]');
  assert.equal(q.get(wash),null);assert.ok(q.get(show));
  const reopened=open(q.state());
  reopened.click(show);
  assert.deepEqual(reopened.x().hatch,keep);
  assert.equal(reopened.get('.petDuel[data-motion]'),null);
  reopened.click(take(1));
  assert.deepEqual(reopened.x().pets[6],{...keep,lv:10,xp:65,evo:true});
  assert.equal(reopened.x().fruit,x.fruit+2);assert.equal(reopened.x().cores[8],2);
  assert.ok(reopened.get(wash).disabled);
});

test('放弃任一方的变异须确认，取消或回看不扣费，新变异不能被连续洗掉',()=>{
  for(const pick of [0,1]){
    const s=pet(),x=s.paths;
    x.pets[6].rare=!!pick;
    G.X.act(s,'hatch',6,fixed);
    Object.assign(x.hatch,{rare:!pick,power:100,growth:80,trait:3});
    const q=open(s);q.click(show);
    assert.match(q.get('[data-pick="1"]').textContent,pick?/法术威力 \+9%/:/法术威力 \+18%/);
    assert.ok(q.get('.petDelta[data-change=up]'));assert.ok(q.get('.petDelta[data-change=down]'));
    if(!pick)assert.equal(q.get(again),null);
    else assert.ok(q.get('.petCaution'));
    q.click(take(pick));assert.equal(q.get('#popup').dataset.page,'discardRare');
    q.click('#popup [data-a=x-compare]');assert.deepEqual(q.x().hatch,x.hatch);
    q.click(take(pick));q.click('#popup [data-a=x-discardRare]');
    assert.equal(q.x().hatch,null);assert.equal(q.x().pets[6].rare,false);
    assert.equal(q.x().fruit,x.fruit+1);assert.equal(q.x().cores[8],8);
  }
});

test('价格失效、快速连点均不多扣，减少动态效果时不播放动画',t=>{
  t.mock.method(Math,'random',fixed);
  const s=pet();s.reduced=true;
  const q=open(s);
  q.get(wash).dataset.cost='6';q.click(wash);
  assert.equal(q.x().eggs[6],1);assert.equal(q.x().hatch,null);
  const tap=sel=>{
    const evt=new q.document.defaultView.Event('click',{bubbles:true});
    Object.assign(evt,{detail:1,clientX:180,clientY:420});
    q.get(sel).dispatchEvent(evt);
  };
  q.get(wash).dataset.cost='0';tap(wash);
  assert.equal(q.get('.petDuel[data-motion]'),null);
  assert.ok(q.x().hatch);tap(again);
  assert.equal(q.x().fruit,s.paths.fruit);assert.equal(q.x().cores[8],8);
});

test('洗练按继承等级及进化比较当前与本境上限，换宠后基础协战与预览一致',()=>{
  const s=pet(),a=s.paths;
  s.lv=36;
  Object.assign(a.pets[6],{power:80,growth:110});
  G.X.act(s,'hatch',6,fixed);
  Object.assign(a.hatch,{power:95,growth:95,trait:0});
  const q=open(s);q.click(show);
  const cells=q.document.querySelectorAll('.petForecast div');
  const hit=(s,lv)=>Math.round(G.stats(s).atk*G.X.petAttack(s,{...s.paths.pets[6],lv})).toLocaleString('en-US');
  assert.equal(q.x().hatch.lv,1);assert.equal(q.x().pets[6].lv,10);
  assert.equal(cells.length,2);
  q.click(take(1));
  [10,20].forEach((lv,i)=>assert.ok(cells[i].textContent.startsWith(lv+' 级 · '+hit(s,lv)+' → '+hit(q.state(),lv))));
  assert.equal(q.x().pets[6].evo,true);assert.equal(q.x().pets[6].lv,10);
});
