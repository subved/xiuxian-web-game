'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {scene}=require('./render.cjs');
test('3 倍速连战途中复用场景和撤退入口，关卡、血条、战报和状态持续更新',()=>{
  const {get,advance,click,stats,read}=scene();
  const arena=get('.arena'),mode=get('#battleMode');
  assert.equal(mode.textContent,'自动连战');
  const retreat=get('.panelTitle [data-a=leave]');
  assert.equal(retreat.textContent,'撤退');
  for(const op of ['assist','repeat','speed','pace'])assert.equal(get('[data-a="'+op+'"]'),null);
  assert.doesNotMatch(get('.jGuard').textContent,/御剑|冷却/);
  const enemy=get('#foePic').innerHTML;
  // This DOM-only fixture also exercises a missing presentation script.
  assert.match(get('#playerUnit .rim').innerHTML,/sword-peach\.webp/);
  assert.match(enemy,/legends8\.webp/);
  assert.doesNotMatch(enemy,/class="beast/);
  advance(2);
  assert.equal(get('#turnName').textContent,'已击败');
  assert.equal(get('#enemyBar').style.width,'0%');
  assert.equal(get('#pursue'),null);
  assert.match(get('#haulGear').textContent,/1/);
  assert.equal(get('#haulCores').textContent,'精魄');
  assert.equal(get('#haulCores').dataset.a,'cores');
  assert.doesNotMatch(get('#sheet').textContent,/本轮配置已锁定|击败精英回血|灵纹石 \+0/);
  advance(6);
  assert.notEqual(get('#foePic').innerHTML,enemy);
  assert.match(get('#fightNode').textContent,/2 \/ /);
  assert.equal(get('.track li').classList.contains('done'),true);
  assert.equal(get('.track .here').getAttribute('aria-current'),'step');
  advance(325);
  assert.ok(get('.arena')===arena);assert.equal(get('#pursue'),null);assert.equal(get('#battleMode'),mode);
  assert.equal(stats().full,0);assert.ok(stats().scans<10);
  assert.ok(get('#log0').textContent);
  click('#fightSpeed');assert.equal(read().speed,3);
  assert.equal(get('#fightSpeed').textContent,'在线 3 倍');
  assert.equal(get('[data-a=leave]'),retreat);
  click('#nav-home');click('#nav-zones');click('#sheet [data-a=adventure]');
  assert.ok(get('#liveArena'));assert.ok(get('#foeName').textContent);
  assert.ok(get('.panelTitle [data-a=leave]'));assert.ok(read().run);
  click('[data-a=leave]');assert.equal(read().run,null);
  assert.ok(get('.outcome'));assert.equal(get('[data-a=leave]'),null);
  advance(50);assert.equal(read().run,null);
});
test('历练标记随战斗和战果显示，返回洞府保留，返回秘境或整理行囊清除',()=>{
  const {G,role,ui,key}=require('./game-ui.cjs');
  const dot=p=>!p.document.querySelector('#nav-zones .dot').hidden;
  for(const action of ['worldmap','resultBag']){
    const s=role(18);s.clears[0]=1;
    assert.equal(dot(ui({[key]:JSON.stringify(s)})),false);
    assert.equal(G.start(s,0),'');
    const p=ui({[key]:JSON.stringify(s)});
    assert.ok(dot(p));p.click('#nav-zones');p.click('#nav-home');assert.ok(dot(p));
    p.click('#nav-zones');p.click('#sheet [data-a=adventure]');p.click('#sheet [data-a=leave]');
    assert.equal(p.state().run,null);assert.ok(p.state().result);assert.ok(dot(p));
    p.click('#nav-home');assert.ok(dot(p));
    p.click('#nav-zones');p.click('#sheet [data-a=adventure]');p.click('#sheet [data-a='+action+']');
    assert.equal(p.state().result,null);assert.equal(dot(p),false);
  }
});
test('通天塔、破境和问道试炼均自动进行，不显示御剑、撤离或变更战斗的按钮',()=>{
  const {G,role,ui,key}=require('./game-ui.cjs');
  for(const mode of ['tower','trial','vow']){
    const s=role(mode==='trial'?53:8);
    s.clears[0]=1;s.xp=G.need(s.lv);s.road.marks[0]=7;
    assert.equal(mode==='trial'?G.startTrial(s,6):mode==='tower'?G.startTower(s):G.startVow(s,0),'');
    const before=structuredClone(s);assert.equal(G.retreat(s),false);assert.deepEqual(s,before);
    const game=ui({[key]:JSON.stringify(s)});game.click('#nav-zones');game.click('#sheet [data-a=adventure]');
    assert.equal(game.document.querySelector('#battleMode').textContent,'自动战斗');
    assert.equal(game.document.querySelector('#pursue,[data-a=assist],[data-a=leave],#artSwitch,.combatBtns button'),null);
    game.step(3100);assert.ok(game.state().run?.turn||game.state().result);
  }
});
test('首领反复进入仍使用同一战斗节点，通关后不再出现临场法宝入口',()=>{
  const {get,advance,stats}=scene(undefined,false);
  const stage=get('#liveArena');let boss=false,after=false;
  for(let i=0;i<850;i++){
    advance(1);
    if(get('.arena.boss'))boss=true;
    else if(boss)after=true;
  }
  assert.ok(boss&&after);assert.equal(stats().full,0);
  assert.equal(get('#liveArena'),stage);assert.equal(get('#artSwitch'),null);
});
test('洞府进度、修速预估、九章明细和九境图使用同一套修为数据',()=>{
  const {get,click,read,advance}=scene();
  click('#nav-home');
  const s=read(),cost=require('../world.js').need(s.lv);
  assert.equal(get('#xpPct').textContent,Math.floor(s.xp*100/cost)+'%');
  assert.equal(get('#cultivation').getAttribute('aria-valuenow')+'%',get('#xpPct').textContent);
  assert.equal(get('#xp').textContent,Math.floor(s.xp)+' / '+cost);
  click('#rate');
  assert.match(get('#practiceBody').textContent,/本重所需39/);
  assert.doesNotMatch(get('#popup').textContent,/周天/);
  click('#popup [data-a="road"]');
  assert.equal(get('.rankSchedule summary').textContent,'九重修为明细');
  assert.equal(get('.rankSchedule tr[aria-current] td').textContent,String(cost));
  click('#popup [data-a="realms"]');
  assert.doesNotMatch(get('#popup').textContent,/周天/);
  assert.match(get('#pathDetail').textContent,/修为满/);
  click('#popup [data-a="close"]');
  advance(250);
  assert.equal(get('#rank').textContent,'炼气二重');
});
