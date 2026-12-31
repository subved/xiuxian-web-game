'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');
const half=()=>.5,high=()=>.999999;
function setup(q=5){
  const s=role(54);
  s.equip[0]=q===5?G.makeRelic(s,2,0,half):G.makeGear(s,2,0,q,half);
  s.clears.fill(1);s.paths.depths[2]=3;s.paths.sand=1000;s.paths.runes=48;
  return s;
}
function open(s,smith=false){
  const p=ui({[key]:JSON.stringify(s)}),get=q=>p.document.querySelector('#sheet '+q);
  const hit=(key,i=0,root='#sheet')=>p.click(root+' [data-a="x-'+key+'"][data-id="'+i+'"]');
  const confirm=(key,i=0)=>hit(key,i,'#popup');
  if(smith){p.click('#nav-journey');hit('forgeTab');hit('zoneSelect',0)}
  else{p.click('#nav-bag');p.click('#sheet .worn [data-a="detail"]');confirm('tune',s.equip[0].id)}
  return {...p,get,hit,confirm,wash(){hit('askWash');confirm('wash')}};
}
test('按词条名称跨行比较，锁定和满值分开，升降用百分点，改名分列新增与移除',async t=>{
  const s=setup(),g=s.equip[0];
  g.mods=[['atk',16],['hp',24],['critDmg',24],['crit',7],['stones',28]];
  g.locked=true;g.pins=[0];
  const after=[['atk',16],['critDmg',32],['hp',18],['def',21],['crit',7]];
  t.mock.method(G,'rollMods',()=>structuredClone(after));
  const p=open(s);p.wash();await Promise.resolve();
  assert.equal(p.get('.modBox').dataset.motion,'full');
  assert.equal(p.get('.modBox').dataset.rare,'1');
  assert.match(p.get('[data-change=fixed]').textContent,/锋锐.*攻击 \+16%满值/s);
  assert.doesNotMatch(p.get('[data-change=fixed]').textContent,/原|持平|百分点|新增/);
  assert.match(p.get('[data-change=up]').textContent,/暴击伤害 \+32%满值原 \+24% · ↑8 个百分点/);
  assert.match(p.get('[data-change=down]').textContent,/气血 \+18%原 \+24% · ↓6 个百分点/);
  assert.match(p.get('[data-change=new]').textContent,/防御 \+21%新增/);
  assert.match(p.get('[data-change=same]').textContent,/暴击率 \+7%持平/);
  const summary=p.get('.workshopSummary').textContent;
  assert.match(summary,/1 条新满值.*消耗 72 洗髓砂.*移除 寻宝 \+28%/);
  assert.deepEqual(p.state().equip[0].mods,after);
  p.step(3000);assert.equal(p.get('.workshopSummary').textContent,summary);
  p.wash();await Promise.resolve();
  assert.equal(p.get('.modBox').dataset.motion,'brief');
  assert.equal(p.get('.modBox').dataset.rare,undefined);
  assert.doesNotMatch(p.get('.workshopSummary').textContent,/新满值|移除/);
  assert.equal(p.document.querySelectorAll('#sheet [data-change=same]').length,4);
  p.hit('pin',0);
  assert.ok(p.get('[data-result=unpin] [data-pin-change]'));
  assert.ok(p.get('[data-change=same]'));
  p.hit('forgeTab',2);assert.equal(p.get('.workshopSummary'),null);
});
test('五条锁四条仅刷新第五条，已锁旧聚气不变，解封后提示永久移除，关闭动态仍可读',async t=>{
  const s=setup(),g=s.equip[0];
  s.reduced=true;g.locked=true;g.pins=[0,1,2,3];
  g.mods=[['speed',16],['hp',24],['critDmg',24],['crit',7],['stones',28]];
  const call=G.X.gearAction;
  t.mock.method(G.X,'gearAction',(s,g,k,i)=>call(s,g,k,i,high));
  const p=open(s);p.wash();await Promise.resolve();
  assert.equal(p.get('[data-motion]'),null);
  assert.equal(p.document.querySelectorAll('#sheet [data-change=fixed]').length,4);
  assert.equal(p.state().paths.sand,784);
  assert.deepEqual(p.state().equip[0].mods.slice(0,4),g.mods.slice(0,4));
  assert.match(p.get('[data-change=up]').textContent,/妖兽灵石 \+32%满值/);
  p.hit('pin',0);p.hit('askWash');
  assert.match(p.document.getElementById('popup').textContent,/移除旧版「聚气」/);
  p.confirm('wash');assert.match(p.get('.workshopSummary').textContent,/移除 聚气 \+16%/);
  assert.equal(p.state().equip[0].mods.some(([k])=>k==='speed'),false);
});
test('锁词条、撤销、重复确认与余额不足不产生成功演出或二次扣款',()=>{
  const s=setup(2);s.paths.sand=0;
  const p=open(s);p.hit('pin',0);
  assert.ok(p.get('[data-result=pin] [data-pin-change]'));
  p.hit('askForge');p.confirm('reforge');
  assert.equal(p.get('[data-workshop]'),null);assert.equal(p.state().equip[0].q,2);
  p.hit('pin',0);
  assert.ok(p.get('[data-a="x-askWash"]').disabled);
  assert.match(p.get('.washAction').textContent,/还差 3 洗髓砂/);
  assert.equal(p.get('[data-workshop]')?.dataset.result,'unpin');
  assert.ok(!p.get('[data-result=wash]'));
  assert.deepEqual(p.state().equip[0].mods,s.equip[0].mods);
  assert.equal(p.state().paths.sand,0);
  p.hit('askForge');p.click('#popup [data-a="close"]');p.confirm('reforge');
  assert.equal(p.state().paths.iron,500);
  p.hit('askForge');p.confirm('reforge');p.confirm('reforge');
  assert.equal(p.state().paths.iron,470);assert.equal(p.state().equip[0].q,3);
});
test('重铸至仙品保留强化与灵纹，地纹、天纹分别显示总加成及实际属性，淬炼与清除显示前后和消耗',()=>{
  const s=setup(3),g=s.equip[0];g.forge=4;g.mark=1;
  const p=open(s);p.hit('askForge');p.confirm('reforge');
  const info=()=>p.get('[data-workshop] .workshopSummary').textContent;
  assert.match(info(),/重铸 · 玄品 → 仙品.*词条重抽 3 → 4 条 · 保留强化 \+4、玄纹.*40 玄铁、800 灵石/);
  assert.ok(p.get('[data-result=reforge][data-rare]'));
  assert.equal(p.get('[data-a=x-askForge]'),null);
  p.hit('inscribe');assert.match(info(),/铭刻地纹.*\+8% → \+16%.*攻击 \+\d+ → \+\d+.*16 灵纹石/);
  p.hit('inscribe');assert.match(info(),/铭刻天纹.*\+16% → \+24%.*24 灵纹石/);
  assert.equal(p.document.querySelectorAll('.runePath .engraved').length,3);
  assert.equal(p.get('.runePath .latest').textContent,'天');
  for(const id of [0,2,3]){
    p.hit('attune',id);p.confirm('confirmAttune',id);
    if(id===2)assert.match(info(),/锋锐 · 攻击 \+6% → 会心 · 暴击率 \+4 个百分点 · 消耗 50 玄铁/);
  }
  assert.match(info(),/已清除属性.*会心.*→ 留空 · 消耗 50 玄铁/);
  assert.equal(p.state().paths.iron,310);
  assert.equal(p.state().equip[0].forge,4);assert.equal(p.state().equip[0].mark,3);
});
test('定向炼器失控和炼成仙品展示不同，成功链接指向实际物品，换部位清除显示',t=>{
  const s=setup(2);s.paths.build[3]=1;s.paths.cores[0]=4;
  const act=G.X.act;let roll=high;
  t.mock.method(G.X,'act',(s,k,i)=>act(s,k,i,roll));
  const p=open(s,true);p.hit('smith');
  assert.match(p.get('[data-result=misfire] .craftPreview').textContent,/炉火失控.*损耗 2 精魄 · 6 玄铁 · 80 灵石/);
  assert.equal(p.state().bag.length,0);
  roll=()=>0;p.hit('smith');
  const card=p.get('[data-result=smith][data-rare] .craftPreview');
  assert.match(card.textContent,/炼器成功 · 仙品青竹剑.*已入行囊 · 已锁定/);
  assert.equal(+card.querySelector('button').dataset.id,p.state().bag[0].id);
  assert.equal(p.state().paths.cores[0],0);
  p.hit('slot',1);assert.equal(p.get('[data-workshop]'),null);
});
test('各品质暴击率上限与词条生成一致，半点向上取整',()=>{
  for(let q=0;q<=5;q++)for(const [k,v] of G.rollMods(q,high))assert.equal(v,G.modCeiling(q,k));
  assert.equal(G.modCeiling(4,'crit'),5);assert.equal(G.modCeiling(5,'critDmg'),32);
});
