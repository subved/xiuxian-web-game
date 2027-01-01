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
  click('#nav-bag');click('#sheet .worn [data-a="detail"]');
  return {...game,get,box:get('#popup'),choose:()=>click('#popup [data-a="forgeTraits"]'),
    pick:id=>click('#popup [data-a="pickTrait"][data-id="'+id+'"]')};
}
test('各品质获得灵纹后免费选属性、切换和清空，重复操作不修改存档',()=>{
  for(let q=0;q<6;q++){
    const s=role(76),g=q===5?G.makeRelic(s,9,0,half):G.makeGear(s,0,0,q,half);
    g.mark=q%3+1;g.locked=true;G.keep(s,g);s.paths.iron=0;
    const before=structuredClone(s),once=()=>{throw Error('属性淬炼不应消耗随机数')};
    for(const id of [0,1,2,3]){
      assert.equal(X.attuneQuote(s,g,id).cost,0);
      X.gearAction(s,g,'attune',id,once);
      assert.equal(g.attune,id===3?undefined:id);
      assert.equal(s.paths.iron,0);
      const after=structuredClone(s);X.gearAction(s,g,'attune',id,once);
      assert.deepEqual(s,after);
      assert.deepEqual(reload(s),s);
    }
    assert.deepEqual(s,before);
  }
});
test('首领神装无纹时不可切换，错误指令和过期装备均原样保留，神藏内也可切换',()=>{
  const s=play(0),g=s.equip[0];
  const unchanged=(item,id)=>{
    const before=structuredClone(s);X.gearAction(s,item,'attune',id);assert.deepEqual(s,before);
  };
  for(const i of [1,2,3])unchanged(g,i);
  s.clears[0]=0;g.mark=2;unchanged({...g},2);
  for(const i of [-1,.5,'1',NaN,4])unchanged(g,i);
  X.gearAction(s,g,'attune',1);
  assert.equal(g.attune,1);assert.equal(s.paths.iron,0);assert.ok(g.locked);
  const t=play(0);t.equip[0].mark=1;G.unequip(t,0);
  X.gearAction(t,t.vault[0],'attune',2);assert.equal(t.vault[0].attune,2);assert.equal(t.paths.iron,0);
});
test('旧档读入不追扣，同名同部位装备独立选择属性，反复套用配装与穿脱不再扣费',()=>{
  const s=role(76),a=G.makeRelic(s,9,0,half),b=G.makeRelic(s,9,0,half);
  s.forgeVersion=1;s.equip[0]=a;a.attune=0;b.mark=2;s.clears[0]=1;s.paths.iron=100;
  G.keep(s,b);G.Plans.save(s,0);
  const t=reload(s);assert.equal(t.paths.iron,100);
  assert.equal(t.equip[0].attune,0);assert.equal(G.equip(t,b.id),'');
  X.gearAction(t,t.equip[0],'attune',1);G.Plans.save(t,1);
  for(const id of [0,1,0,1]){
    assert.equal(G.applyPlan(t,id),'');assert.equal(t.equip[0].id,id?b.id:a.id);
    assert.equal(t.equip[0].attune,id);assert.equal(t.paths.iron,100);
    assert.equal(G.unequip(t,0),'');assert.equal(t.paths.iron,100);
  }
  assert.deepEqual(reload(t),t);
});
test('从装备详情免费切换、清空属性，停留在同一装备。关闭后旧按钮失效',()=>{
  const s=play(0,0);s.equip[0].mark=3;
  const {state,box,get,choose,pick,click}=open(s);
  const current=()=>get('#popup [data-a="pickTrait"][data-id="0"]');
  choose();assert.ok(current().disabled);
  assert.match(box.textContent,/锋锐 · 攻击 \+6%/);assert.match(box.textContent,/会心 · 暴击率 \+4 个百分点/);
  click('#popup .cross');assert.ok(!box.open);
  pick(2);assert.equal(state().equip[0].attune,0);
  click('#sheet .worn [data-a="detail"]');choose();pick(2);
  assert.equal(state().equip[0].attune,2);assert.equal(box.dataset.page,'item');
  assert.match(get('.forgeTrait').textContent,/会心.*切换属性/s);
  choose();pick(3);assert.equal(state().equip[0].attune,undefined);
  choose();pick(1);assert.equal(state().equip[0].attune,1);
  assert.equal(state().paths.iron,0);assert.equal(state().stones,s.stones);
});
test('灵矿收成后强化详情更新玄铁库存，未获得灵纹的装备先提示解锁等级',()=>{
  const s=play(0);s.paths.build[2]=1;s.paths.minutes=X.harvestMinutes-1;s.paths.rest=59900;
  const {step,box,get}=open(s);
  assert.match(box.textContent,/强化 \+5 解锁玄纹/);assert.equal(get('[data-a="forgeTraits"]'),null);
  assert.match(get('#forgeStock').textContent,/玄铁不足，还差 1 份/);
  step(200);
  assert.equal(get('#forgeIron').textContent,'1');assert.doesNotMatch(get('#forgeStock').textContent,/不足/);
});
