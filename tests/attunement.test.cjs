'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs'),X=G.X;
const half=()=>.5,reload=s=>G.restore(JSON.stringify(s));
function play(iron=500,attribute){
  const s=role(76),g=s.equip[0]=G.huntRelic(s,7,half);
  s.clears.fill(1);s.paths.iron=iron;
  if(attribute!=null)g.attune=attribute;
  return s;
}
function open(s){
  const game=ui({[key]:JSON.stringify(s)}),{click,document}=game;
  const get=q=>document.querySelector(q);
  click('#nav-bag');click('#sheet .worn [data-a="detail"]');click('#popup [data-a="x-tune"]');
  return {...game,get,box:get('#popup'),ask:id=>click('#sheet [data-a="x-attune"][data-id="'+id+'"]'),
    pay:()=>click('#popup [data-a="x-confirmAttune"]')};
}

test('凡品至神品首次选择、切换、清除逐档扣玄铁，数值确定，重复操作不收费',()=>{
  const prices=[2,5,10,20,50,100];
  for(const [q,cost] of prices.entries()){
    const s=role(76),g=q===5?G.makeRelic(s,9,0,half):G.makeGear(s,0,0,q,half);
    G.keep(s,g);s.clears[0]=1;s.paths.iron=4*cost;
    const before=structuredClone(s),once=()=>{throw Error('属性淬炼不应消耗随机数')};
    for(const [step,id] of [0,1,2,3].entries()){
      assert.equal(X.attuneQuote(s,g,id).cost,cost);
      X.gearAction(s,g,'attune',id,once);
      assert.equal(g.attune,id===3?undefined:id);
      assert.equal(s.paths.iron,(3-step)*cost);
      const after=structuredClone(s);X.gearAction(s,g,'attune',id,once);
      assert.deepEqual(s,after);
      assert.deepEqual(reload(s),s);
    }
    before.paths.iron=0;assert.deepEqual(s,before);
  }
});
test('首领神装与基础神装同价，差一份、部位未开放、错误指令和过期装备均原样保留',()=>{
  const s=play(99,0),g=s.equip[0];
  const unchanged=(item,id)=>{
    const before=structuredClone(s);X.gearAction(s,item,'attune',id);assert.deepEqual(s,before);
  };
  for(const i of [1,2,3])unchanged(g,i);
  s.paths.iron=100;s.clears[0]=0;unchanged(g,1);unchanged(g,3);
  s.clears[0]=1;unchanged({...g},2);
  for(const i of [-1,.5,'1',NaN,4])unchanged(g,i);
  X.gearAction(s,g,'attune',1);
  assert.equal(g.attune,1);assert.equal(s.paths.iron,0);assert.ok(g.locked);
  const t=play(100);G.unequip(t,0);
  X.gearAction(t,t.vault[0],'attune',2);assert.equal(t.vault[0].attune,2);assert.equal(t.paths.iron,0);
});
test('旧档读入不追扣，同名同部位装备独立计费，反复套用配装与穿脱不再扣费',()=>{
  const s=role(76),a=G.makeRelic(s,9,0,half),b=G.makeRelic(s,9,0,half);
  s.equip[0]=a;a.attune=0;s.clears[0]=1;s.paths.iron=100;
  G.keep(s,b);G.Plans.save(s,0);
  const t=reload(s);assert.equal(t.paths.iron,100);
  assert.equal(t.equip[0].attune,0);assert.equal(G.equip(t,b.id),'');
  X.gearAction(t,t.equip[0],'attune',1);G.Plans.save(t,1);
  for(const id of [0,1,0,1]){
    assert.equal(G.applyPlan(t,id),'');assert.equal(t.equip[0].id,id?b.id:a.id);
    assert.equal(t.equip[0].attune,id);assert.equal(t.paths.iron,0);
    assert.equal(G.unequip(t,0),'');assert.equal(t.paths.iron,0);
  }
  assert.deepEqual(reload(t),t);
});
test('确认前可核对前后属性、花费及余量，取消和已关闭的确认不生效，不能重复付款',()=>{
  const {state,box,get,ask,pay,click}=open(play(300,0));
  const current=()=>get('#sheet [data-a="x-attune"][data-id="0"]');
  assert.ok(current().disabled);assert.equal(current().textContent,'已生效');
  ask(2);assert.equal(state().paths.iron,300);assert.equal(state().equip[0].attune,0);
  assert.match(box.textContent,/锋锐 · 攻击 \+6%/);assert.match(box.textContent,/会心 · 暴击率 \+4 个百分点/);
  assert.match(box.textContent,/消耗 100 玄铁/);assert.match(box.textContent,/剩余 200 玄铁/);
  click('#popup .cross');assert.ok(!box.open);
  pay();assert.equal(state().paths.iron,300);assert.equal(state().equip[0].attune,0);
  ask(2);pay();assert.equal(state().paths.iron,200);assert.equal(state().equip[0].attune,2);
  pay();assert.equal(state().paths.iron,200);
  ask(3);assert.match(box.textContent,/清除后留空/);pay();assert.equal(state().paths.iron,100);
  assert.equal(state().equip[0].attune,undefined);assert.ok(!get('#sheet .tuneClear'));
  ask(1);pay();assert.equal(state().paths.iron,0);assert.equal(state().equip[0].attune,1);
  assert.ok(current().disabled);assert.match(get('.tuneBox').textContent,/还差 100 份/);
});
test('淬炼确认框在灵矿收成后更新余额，只按报价扣款',()=>{
  const s=play(100);s.paths.build[2]=1;s.paths.minutes=X.harvestMinutes-1;s.paths.rest=59900;
  const {ask,pay,step,state,box}=open(s);
  ask(1);assert.match(box.textContent,/剩余 0 玄铁/);
  step(200);assert.match(box.textContent,/现有 101，剩余 1 玄铁/);
  pay();assert.equal(state().paths.iron,1);assert.equal(state().equip[0].attune,1);
});
