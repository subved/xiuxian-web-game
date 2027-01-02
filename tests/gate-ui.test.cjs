'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');
const ready=(lv=8)=>{
  const s=role(lv);
  s.clears.fill(6);s.crafted=4;s.xp=G.need(lv);s.paths.cores.fill(50);s.stones=2e5;s.pills.fill(20);
  if(lv===71){
    s.trialWon=8;
    s.equip=G.slots.map((_,i)=>({...G.makeGear(s,7,i,3,()=>.5),forge:5,mark:1}));
  }
  return s;
};
// Only the UI's roll is fixed. The actual settlement and local save paths run unmodified.
function visit(s,roll=.995,canWrite=()=>true){
  const p=ui({[key]:JSON.stringify(s)},canWrite,0,null,null,{Math:Object.assign(Object.create(Math),{random:()=>roll})});
  const get=sel=>p.document.querySelector(sel);
  const act=(...actions)=>actions.forEach(a=>p.click('[data-a="'+a+'"]'));
  return {...p,get,act,dialog:()=>get('#popup').textContent.replace(/\s+/g,' ')};
}
test('七重开放单枚破境丹，确认前不扣材料，重复点击与失效确认均不结算',()=>{
  const early=visit(ready(5));early.act('pills');
  assert.match(early.get('.gateRecipe').textContent,/七重可炼制/);
  assert.equal(early.get('[data-a=gateBrewAsk]'),null);
  const s=ready(6),p=visit(s);p.act('pills','gateBrewAsk');
  assert.match(p.dialog(),/炼制必成/);
  p.act('close');
  assert.equal(p.state().stones,s.stones);
  const stale=p.get('[data-a=gateBrew]');
  p.act('gateBrewAsk');
  // Even an old button reattached to the current dialog has no valid order.
  p.get('#popup').append(stale);stale.click();
  assert.equal(p.state().stones,s.stones);
  p.act('gateBrew');
  assert.equal(p.state().stones,s.stones-200);
  assert.equal(p.state().paths.herbs,s.paths.herbs-6);
  assert.equal(p.state().crafted,s.crafted+1);
  assert.equal(p.get('#popup').open,false);
  p.get('#popup [data-a=gateBrew]').click();
  assert.equal(p.state().crafted,s.crafted+1);
  assert.match(p.get('.gateRecipe').textContent,/已备 1 枚/);
  assert.equal(p.get('[data-a=gateBrewAsk]'),null);
  const final=visit(ready(72));final.act('pills');
  assert.equal(final.get('.gateRecipe'),null);
});
test('九境图直达丹房，取消冲关保留丹药，服丹成功显示实际费用与新境界',()=>{
  const s=ready(),p=visit(s);
  p.act('realms');
  assert.match(p.dialog(),/直接突破 80% 服丹突破 100%/);
  assert.match(p.dialog(),/失败 −1,392 修为/);
  p.act('gatePills','gateBrewAsk','gateBrew','realms','breakthrough');
  assert.match(p.dialog(),/成功扣除 13,920 修为、聚灵丹 ×1/);
  p.act('close');
  assert.equal(G.gateInfo(p.state()).stock,1);
  p.act('realms','breakthrough','gateDose');
  assert.equal(p.state().lv,9);
  assert.equal(p.state().pills[0],s.pills[0]-1);
  assert.match(p.dialog(),/突破成功.*筑基一重.*聚灵丹 ×1.*筑基丹已消耗/);
  p.act('home');
  assert.equal(p.get('#popup').open,false);
});
test('上三境服丹失败后药效消失，试炼保留，溢出修为够再试但需要重新确认',()=>{
  const s=ready(71),q=G.gateInfo(s);
  s.xp+=q.loss;
  const p=visit(s);
  p.act('realms');
  assert.match(p.dialog(),/可连续尝试 2 次/);
  p.act('gatePills','gateBrewAsk','gateBrew','realms','breakthrough');
  assert.match(p.dialog(),/聚灵丹、赤阳丹、清心丹各 9 枚/);
  p.act('gateDose');
  assert.match(p.dialog(),/突破失败.*感悟 \+20 个百分点.*药效消失.*九霄雷劫已通过/);
  assert.match(p.dialog(),/直接突破 40% 服丹突破 60%/);
  assert.match(p.dialog(),/10,642,276 \/ 10,642,276.*可连续尝试 1 次/);
  assert.equal(p.state().trialWon,8);
  p.act('breakthrough');
  assert.equal(p.get('#popup [data-a=gateDose]'),null);
  assert.equal(p.state().gate.failures,1);
  p.act('gateDirect');
  assert.equal(p.state().gate.failures,2);
  assert.match(p.dialog(),/9,578,048 \/ 10,642,276.*还差 1,064,228 修为 · 静修约/);
  assert.equal(p.get('#popup [data-a=breakthrough]').disabled,true);
  assert.deepEqual(p.state().pills,s.pills);
});
test('修为不足时实时补修，保底禁用服丹，修满后沿用原按钮重试',()=>{
  const p=visit(ready());
  p.act('realms','breakthrough','gateDirect');
  const retry=p.get('#popup [data-a=breakthrough]');
  assert.ok(retry.disabled);
  assert.match(p.dialog(),/本次必成，无需服丹/);
  assert.equal(p.get('#popup [data-a=gatePills]'),null);
  p.step(G.forecast(p.state()).wait+1500);
  assert.equal(p.get('#popup [data-a=breakthrough]'),retry);
  assert.equal(retry.disabled,false);
  p.act('breakthrough');
  assert.equal(p.get('#popup [data-a=gateDose]'),null);
  p.act('gateDirect');
  assert.equal(p.state().lv,9);
  assert.match(p.dialog(),/突破成功/);
});
test('已有丹药但直接突破，显示退还材料与原有费用，灵石不足时提示另备破境费',()=>{
  const s=ready(17);s.stones=800;
  let p=visit(s);
  p.act('pills','gateBrewAsk');
  assert.match(p.dialog(),/炼制后还差 200/);
  s.stones+=200;
  p=visit(s,0);
  p.act('pills','gateBrewAsk','gateBrew','realms','breakthrough','gateDirect');
  assert.match(p.dialog(),/灵石 ×200.*未服用凝金丹.*材料已退还/);
  assert.equal(p.state().stones,s.stones-200);
  assert.equal(p.state().paths.herbs,s.paths.herbs);
});
test('本机拒写时，炼丹与冲关回滚，不提供虚假的突破结果',()=>{
  let writable=true;
  const s=ready(),p=visit(s,.1,k=>k!==key||writable);
  p.act('pills','gateBrewAsk');
  writable=false;
  p.act('gateBrew');
  assert.match(p.get('#toast').textContent,/存档写入失败/);
  assert.equal(p.state().stones,s.stones);
  writable=true;
  p.act('gateBrewAsk','gateBrew','realms','breakthrough');
  writable=false;
  p.act('gateDose');
  assert.equal(p.get('#popup').dataset.page,'realms');
  assert.match(p.dialog(),/已备 1 枚.*存档写入失败/);
  assert.equal(p.state().lv,s.lv);
  assert.equal(p.state().xp,s.xp);
  writable=true;
  p.act('breakthrough','gateDose');
  assert.equal(p.state().lv,9);
  assert.equal(p.state().stones,s.stones-200);
});
