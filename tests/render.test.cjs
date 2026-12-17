'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {scene}=require('./render.cjs');
test('3 倍速连战途中复用场景和行动按钮，关卡、血条、战报和状态持续更新',()=>{
  const {get,advance,click,stats,read}=scene();
  const arena=get('.arena'),repeat=get('[data-a="repeat"]');
  assert.ok(repeat);assert.equal(get('[data-a="assist"]'),null);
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
  advance(6);
  assert.notEqual(get('#foePic').innerHTML,enemy);
  assert.match(get('#fightNode').textContent,/2 \/ /);
  assert.equal(get('.track li').classList.contains('done'),true);
  assert.equal(get('.track .here').getAttribute('aria-current'),'step');
  advance(325);
  assert.ok(get('.arena')===arena);assert.equal(get('#pursue'),null);assert.equal(get('[data-a="repeat"]'),repeat);
  assert.equal(stats().full,0);assert.ok(stats().scans<10);
  assert.ok(get('#log0').textContent);
  click('#fightSpeed');assert.equal(read().speed,1);
  assert.equal(get('#fightSpeed').textContent,'在线 1 倍');
  click('#nav-home');click('#nav-zones');
  assert.ok(get('#liveArena'));assert.ok(get('#foeName').textContent);
  click('[data-a="leave"]');
  assert.equal(get('#liveArena'),null);assert.ok(get('.outcome'));
});
test('通天塔、破境和问道试炼仍可手动御剑，追击后按钮进入冷却',()=>{
  const {G,role,ui,key}=require('./game-ui.cjs');
  for(const mode of ['tower','trial','vow']){
    const s=role(mode==='trial'?53:8);
    s.clears[0]=1;s.xp=G.need(s.lv);s.road.marks[0]=7;
    assert.equal(mode==='trial'?G.startTrial(s,6):mode==='tower'?G.startTower(s):G.startVow(s,0),'');
    const game=ui({[key]:JSON.stringify(s)});game.click('#nav-zones');
    const button=game.document.querySelector('#pursue');
    assert.equal(button.textContent,'御剑追击');assert.equal(button.disabled,false);
    assert.equal(game.document.querySelector('.combatBtns [data-a=repeat]'),null);
    game.click('#pursue');
    assert.ok(game.state().run.enemy<s.run.enemy);assert.equal(game.state().run.cooldown,6);
    assert.equal(button.disabled,true);
  }
});
test('首领反复进入仍使用同一战斗节点，通关后出现法宝入口',()=>{
  const {get,advance,stats}=scene(undefined,false);
  const stage=get('#liveArena');let boss=false,after=false;
  for(let i=0;i<850;i++){
    advance(1);
    if(get('.arena.boss'))boss=true;
    else if(boss)after=true;
  }
  assert.ok(boss&&after);assert.equal(stats().full,0);
  assert.equal(get('#liveArena'),stage);assert.equal(get('#artSwitch').hidden,false);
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
