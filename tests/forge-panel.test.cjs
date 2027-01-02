'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');

function ready(level,mark){
  const s=role(1);
  s.stones=1e8;s.paths.iron=1e6;
  s.equip[0]=Object.assign(G.makeGear(s,0,0,3,()=>.5),{forge:level,mark,locked:true,attune:0});
  return s;
}
function detail(s,id=s.equip[0].id){
  const game=ui({[key]:JSON.stringify(s)});
  const get=q=>game.document.querySelector('#popup '+q),hit=a=>game.click('#popup [data-a="'+a+'"]');
  game.click('#nav-bag');
  game.click('#sheet [data-a="detail"][data-id="'+id+'"]');
  return {...game,get,hit};
}
test('降级后显示更高目标保底，读档重升后保底生效。保底成功时自动升纹',t=>{
  const s=ready(14,3),attempt=G.forgeItem;
  s.equip[0].forgeFails=9;
  let roll=.999;
  t.mock.method(G,'forgeItem',(state,id)=>attempt(state,id,()=>roll));
  const p=detail(s);
  assert.match(p.get('#forgeOdds').textContent,/失败降至 \+13/);
  assert.match(p.get('.forgeUnlock').textContent,/强化成功自动获得仙纹/);
  assert.doesNotMatch(p.get('.popbody').textContent,/灵纹石/);
  assert.doesNotMatch(p.get('.forgeUnlock').textContent,/%|undefined/);
  assert.match(p.get('.forgeTrait').textContent,/攻击 \+6% → 攻击 \+7%/);
  p.hit('forge');
  assert.match(p.get('.forgeMiss').textContent,/再冲 \+15必成.*降至 \+13/);
  assert.match(p.get('#forgeOdds').textContent,/升至 \+14.*保底已保留 · \+15 必成/s);
  assert.equal(p.state().equip[0].forge,13);assert.ok(!('runes' in p.state().paths));
  const q=detail(p.state());
  roll=0;q.hit('forge');
  assert.match(q.get('#forgeOdds').textContent,/升至 \+15.*本次保底/);
  assert.ok(!('runes' in q.state().paths));
  roll=.999;q.hit('forge');
  assert.match(q.get('.forgeHit').textContent,/灵纹突破 · 仙纹.*保底成功/);
  assert.equal(q.state().equip[0].mark,4);assert.ok(!('runes' in q.state().paths));
  assert.match(q.get('.forgeTrait').textContent,/攻击 \+7%/);
  assert.match(q.get('#forgeOdds').textContent,/失败不降级/);
});
test('道纹在 +21 突破，炼气同样可继续强化，缺玄铁时提示差额并保留保底',()=>{
  const s=ready(20,5);s.paths.iron=G.Temper.prices(21).iron-1;s.equip[0].forgeFails=10;
  const p=detail(s);
  assert.match(p.get('#forgeStock').textContent,/玄铁不足.*还差 1/);
  p.hit('forge');assert.equal(p.state().equip[0].forgeFails,10);
  assert.equal(p.state().stones,s.stones);assert.equal(p.state().paths.iron,s.paths.iron);
  s.paths.iron++;
  const q=detail(s);q.hit('forge');
  assert.match(q.get('.forgeLimit').textContent,/道纹/);
  assert.match(q.get('#forgeOdds').textContent,/升至 \+22.*失败不降级/s);
  assert.equal(q.get('.forgeUnlock'),null);assert.ok(!('runes' in q.state().paths));
  assert.doesNotMatch(q.get('.popbody').textContent,/强化上限|强化满级|铭刻|淬炼/);
});
test('换装预览完整展示双方转移的灵纹、属性和保底。取消或过期操作不改变装备',()=>{
  const s=ready(13,3),old=s.equip[0];
  old.forgeMemory={15:1};old.forgeFails=10;
  const item=Object.assign(G.makeGear(s,0,0,1,()=>.35),{forge:5,mark:1,attune:1,locked:false});
  s.bag.push(item);
  const p=detail(s,item.id),preview=()=>p.hit('inheritPreview');
  preview();
  assert.match(p.get('.inheritPiece').textContent,/穿戴.*\+5 → \+13.*天纹.*锋锐.*\+14 必成、\+15 1\/10/s);
  assert.match(p.get('.inheritPiece+.inheritPiece').textContent,/卸下.*\+13 → \+5.*玄纹.*坚壁/s);
  p.hit('close');p.hit('inheritEquip');
  assert.deepEqual(p.state().equip[0],old);assert.deepEqual(p.state().bag[0],item);
  p.click('#sheet [data-a="detail"][data-id="'+item.id+'"]');preview();p.hit('inheritEquip');
  const {equip,bag}=p.state();
  assert.deepEqual(equip[0],{...item,forge:13,mark:3,attune:0,locked:true,forgeMemory:{15:1},forgeFails:10});
  const back={...old,forge:5,mark:1,attune:1};delete back.forgeFails;delete back.forgeMemory;
  assert.deepEqual(bag[0],back);
});

test('装备栏和详情保留强化档位，原有灵纹独立决定边框颜色',()=>{
  const s=ready(0,3);
  const levels=[1,4,5,7,8,11,12,14,15,17,18,19,20,21,30];
  const lights=[1,1,2,2,3,3,4,4,5,5,6,6,6,7,7];
  for(const forge of levels)s.bag.push(Object.assign(G.makeGear(s,0,0,2,()=>.5),{forge,mark:Math.max(3,G.Temper.markAt(forge)),locked:true}));
  const p=detail(s),worn=()=>p.document.querySelector('#sheet .worn .gear');
  assert.equal(worn().dataset.mark,'3');
  assert.equal(worn().dataset.glow,undefined);
  assert.equal(p.get('.gearTitle').dataset.glow,undefined);
  assert.equal(p.document.querySelector('#sheet .empty[data-glow]'),null);
  assert.doesNotMatch(p.get('.gearMain').textContent,/灵纹/);
  for(const [i,g] of s.bag.entries()){
    const cell=p.document.querySelector('#sheet .gear[data-a="detail"][data-id="'+g.id+'"]');
    assert.equal(cell.dataset.glow,String(lights[i]));
    assert.equal(cell.dataset.mark,String(g.mark));
  }
  p.hit('forge');
  assert.equal(p.get('.gearTitle').dataset.glow,'1');
  assert.equal(p.get('.gearTitle').dataset.mark,'3');
  p.hit('close');
  assert.equal(worn().dataset.glow,'1');
  assert.equal(worn().dataset.forge,'1');
});

test('强化面板显示逐级递减概率、新保护点与降级风险，十次失败显示必成',()=>{
  for(const [level,rate] of [[11,50],[12,48],[17,40],[18,38],[19,35],[20,32],[21,30],[24,25],[27,22],[29,20]]){
    const s=ready(level,G.Temper.markAt(level)),g=s.equip[0];
    const text=detail(s).get('#forgeOdds').textContent;
    assert.ok(text.includes('升至 +'+(level+1)+' · 成功率 '+rate+'%'));
    assert.ok(text.includes(level<=12||level%3===0?'失败不降级':'失败降至 +'+(level-1)));
    assert.ok(text.includes('+'+G.boost(s,g)+' → +'+G.boost(s,g,level+1)));
    g.forgeFails=10;
    assert.match(detail(s).get('#forgeOdds').textContent,/成功率 100%.*本次保底/s);
  }
});
test('新保护点成功有反馈，满级不再报价或显示强化按钮，淬炼仍可用',()=>{
  for(const target of [24,27,30]){
    const s=ready(target-1,6);s.equip[0].forgeFails=10;
    const p=detail(s);p.hit('forge');
    assert.equal(p.state().equip[0].forge,target);
    if(target<30){
      assert.ok(p.get('.forgeLimit').textContent.includes('强化 +'+target+' · 失败保级'));
      assert.match(p.get('#forgeOdds').textContent,/失败不降级/);
      continue;
    }
    assert.match(p.get('.forgePerfect').textContent,/强化满级.*\+30/);
    for(const q of [p,detail(p.state())]){
      assert.match(q.get('#forgeOdds').textContent,/强化 \+30.*已满级/);
      assert.equal(q.get('[data-a="forge"],#forgeStock'),null);
      assert.doesNotMatch(q.get('.popbody').textContent,/升至 \+31|NaN|undefined/);
      assert.match(q.get('.forgeTrait').textContent,/道纹.*切换属性/s);
      assert.ok(q.get('[data-a="forgeTraits"]'));
    }
  }
});

test('仅已穿戴的有纹装备显示一道流光，背包、空槽和无纹装备无流光',()=>{
  const s=ready(0,3);
  for(const level of [0,4,5,8,12,15,18,21]){
    const g=G.makeGear(s,0,1,4,()=>.5);
    g.forge=level;
    if(level>=5)g.mark=G.Temper.markAt(level);
    s.bag.push(g);
  }
  const p=detail(s);
  const trails=cell=>cell.querySelectorAll('.runeTrail');
  const header=p.get('.gearTitle');
  assert.equal(trails(header).length,1);
  assert.ok(header.querySelector('.token > canvas.runeTrail[aria-hidden="true"]'));
  for(const card of p.document.querySelectorAll('#sheet .gear')){
    const lit=card.closest('.worn')&&Number(card.dataset.mark)>0;
    assert.equal(trails(card).length,lit?1:0);
    if(lit){
      assert.equal(trails(card)[0].parentNode,card);
      assert.equal(trails(card)[0].localName,'canvas');
    }
  }
  assert.equal(p.document.querySelectorAll('#sheet .gear > .runeTrail').length,1);
  assert.equal(p.document.querySelectorAll('#sheet .gears:not(.worn) .gear').length,8);
});

test('四件装备换装和卸下后，流光随穿戴状态变化，背包和神藏的详情保持静态',()=>{
  const s=role(70),half=()=>.5;
  const marked=(g,forge)=>Object.assign(g,{forge,mark:G.Temper.markAt(forge),locked:true,attune:0});
  s.equip=[5,8,12,15].map((level,i)=>marked(G.makeGear(s,0,i,3,half),level));
  const old=s.equip[0],item=marked(G.makeGear(s,0,0,4,half),18),relic=marked(G.makeRelic(s,8,1,half),21);
  s.bag.push(item);s.vault.push(relic);
  const p=detail(s,item.id);
  const card=g=>'#sheet .gear[data-id="'+g.id+'"]';
  const count=()=>p.document.querySelectorAll('#sheet .worn .gear > .runeTrail').length;
  const checkStatic=g=>{
    assert.equal(p.get('.gearTitle').dataset.mark,String(g.mark));
    assert.equal(p.get('.runeTrail'),null);
    assert.equal(p.document.querySelector(card(g)).querySelector('.runeTrail'),null);
  };
  assert.equal(count(),4);
  checkStatic(item);
  p.hit('equip');
  assert.equal(count(),4);
  p.click(card(old));checkStatic(old);p.hit('close');
  p.click(card(item));assert.ok(p.get('.runeTrail'));p.hit('unequip');
  assert.equal(count(),3);
  p.click(card(item));checkStatic(item);p.hit('close');
  p.click('#sheet [data-a="filter"][data-id="4"]');
  p.click(card(relic));checkStatic(relic);p.hit('equip');
  assert.equal(count(),3);
  assert.ok(p.document.querySelector(card(relic)+' > .runeTrail'));
});

test('首次升纹后立即点亮边框，强化刷新不叠加流光',t=>{
  const s=ready(4,0),g=s.equip[0],forge=G.forgeItem;
  delete g.mark;delete g.attune;
  t.mock.method(G,'forgeItem',(state,id)=>forge(state,id,()=>0));
  const p=detail(s);
  assert.equal(p.get('.runeTrail'),null);
  for(const level of [5,6]){
    p.hit('forge');
    assert.equal(p.state().equip[0].forge,level);
    assert.equal(p.get('.gearTitle').dataset.mark,'1');
    assert.equal(p.get('.gearTitle').querySelectorAll('.runeTrail').length,1);
  }
  p.hit('close');
  assert.equal(p.document.querySelectorAll('#sheet .worn .runeTrail').length,1);
});
