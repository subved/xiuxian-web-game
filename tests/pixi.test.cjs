'use strict';
const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const {parseHTML}=require('linkedom');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const G=require('../world.js'),root=path.join(__dirname,'..');
const main='yunxiu.save.v3',demo='yunxiu.pixi.save.v3';
const src=name=>fs.readFileSync(path.join(process.env.GAME_DIST||root,name),'utf8');
let page,controls;
const engineSelector=process.env.GAME_DIST?'script[src^="pack/engine-"]':'script[src^="pixi/engine.js"]';
before(async()=>{
  if(process.env.GAME_DIST){page=src('pixi/index.html');controls=src('battle.js');return}
  const {trialPage}=await import('../scripts/trial.mjs');
  page=await trialPage(src('index.html'));controls=src('battle.js');
});
function role(){
  const s=G.fresh(0,()=>.5);
  G.chooseRole(s,'female','南溪');G.start(s,0);s.run.enemy=1;
  return JSON.stringify(s);
}
function build(stored,mode='ok',live=false){
  const {document,Event}=parseHTML(live?src('index.html'):page);
  for(const d of document.querySelectorAll('dialog')){
    d.showModal=()=>d.open=true;d.close=()=>d.open=false;
  }
  let now=0,interval,loss,draws=0,disposed=0;
  const events={},writes=[];
  const window={Yun:G,addEventListener:(name,cb)=>events[name]=cb,
    async YunPixiFactory(art,cb){
      loss=cb;if(mode==='blocked')throw Error('WebGL unavailable');
      return {version:'WebGL 2',canvas:document.createElement('canvas'),draw(){draws++},
        cast(){},destroy(){disposed++},release(){}};
    }};
  const ctx=vm.createContext({document,window,devicePixelRatio:2,performance:{now:()=>now},
    localStorage:{getItem:k=>stored[k]||null,setItem(k,v){writes.push(k);stored[k]=v}},
    Date:class extends Date{static now(){return now}},
    Math:Object.assign(Object.create(Math),{random:()=>.5}),setInterval(fn){interval=fn},
    setTimeout(){},clearTimeout(){}});
  const load=window.YunPixiFactory;
  if(mode==='lazy')delete window.YunPixiFactory;
  vm.runInContext(controls,ctx);
  for(const f of ['journey.js','game.js'])vm.runInContext(src(f),ctx);
  const get=q=>document.querySelector(q),click=q=>get(q).dispatchEvent(new Event('click',{bubbles:true}));
  return {get,click,writes,ctrl:window.YunBattle,trial:window.YunTrial,
    supply(){window.YunPixiFactory=load;get(engineSelector).onload()},
    lose:()=>loss(),counts:()=>({draws,disposed}),
    advance(ticks){for(let i=0;i<ticks;i++){now+=180;interval()}},
    frame(t,covered=false){
      return window.YunBattle.frame({now:t,w:350,h:160,settings:{name:'高清',fps:60,dpr:1.5},
        zone:0,arena:get('#liveArena'),mob:0,reduced:false},3,covered);
    }};
}
test('首次试玩复制角色，试战读写、备份与再次进入均不修改正式版',async()=>{
  const raw=role(),store={[main]:raw,[main+'.backup']:'untouched'};
  const p=build(store);await new Promise(setImmediate);
  assert.ok(p.get('#liveArena'));assert.equal(p.get('#fighterName').textContent,'南溪');
  p.advance(190);p.click('#fightSpeed');
  assert.equal(JSON.parse(store[demo]).speed,1);assert.ok(JSON.parse(store[demo]).kills>0);
  assert.ok(p.writes.every(k=>k===demo||k===demo+'.backup'));assert.ok(store[demo+'.backup']);
  assert.equal(store[main],raw);assert.equal(store[main+'.backup'],'untouched');
  const next=build(store);assert.equal(next.get('#fightSpeed').textContent,'在线 1 倍');
  assert.equal(store[main],raw);
});
test('没有角色时一键进入青竹林 3 倍速实际连战，非演示回放',async()=>{
  const store={},p=build(store);
  p.click('[data-a="trial-new"]');p.advance(40);
  assert.ok(p.get('#liveArena'));assert.equal(p.get('#fightSpeed').textContent,'在线 3 倍');
  const s=JSON.parse(store[demo]);
  assert.ok(s.sex&&s.repeat&&s.kills>0);assert.equal(store[main],undefined);
  p.click('#testReadout');assert.equal(p.get('#popup').dataset.page,'trial');
  p.click('[data-a="trial-start"]');assert.equal(p.get('#popup').open,false);
});
test('切换渲染不重置战斗，帧率分开记录，丢失 WebGL 后立即回退',async()=>{
  const store={[main]:role()},p=build(store);await new Promise(setImmediate);
  const arena=p.get('#liveArena'),saved=store[demo];
  for(let i=0;i<=120;i++)assert.ok(p.frame(i*1000/60));
  assert.equal(arena.querySelectorAll('.pixiScene').length,1);
  assert.match(p.ctrl.report().rows[0],/60.0 FPS/);
  p.click('#choose2D');assert.equal(arena.querySelectorAll('.pixiScene').length,0);
  for(let i=0;i<=70;i++)assert.equal(p.frame(2100+i*1000/30),false);
  assert.match(p.ctrl.report().rows[1],/30.0 FPS/);
  assert.equal(store[demo],saved);
  p.click('#chooseGL');p.frame(4700);p.lose();
  assert.equal(p.frame(4800),false);assert.equal(arena.getAttribute('data-pixi'),null);
  assert.match(p.get('#engineType').textContent,/已回退/);assert.equal(p.counts().disposed,1);
  assert.ok(p.get('#liveArena')===arena);assert.equal(store[demo],saved);
});
test('WebGL 不可用时保留真实 Canvas 战斗并明确显示状态',async()=>{
  const store={[main]:role()},p=build(store,'blocked');await new Promise(setImmediate);
  assert.equal(p.frame(300),false);p.advance(40);
  assert.ok(JSON.parse(store[demo]).kills>0);
  assert.equal(p.get('#choose2D').getAttribute('aria-pressed'),'true');
  assert.match(p.get('#engineType').textContent,/已回退/);
  assert.doesNotMatch(src('index.html'),/engine\.js|data-edition="pixi"/);
});
test('正式版进入首战按需加载 PixiJS，手动切换和上下文中断不改存档', async()=>{
  const store={[main]:role(),[demo]:'independent'},p=build(store,'lazy',true);
  assert.equal(p.get('#liveArena'),null);p.click('#nav-zones');
  const arena=p.get('#liveArena'),before=store[main];
  assert.equal(p.trial,undefined);
  assert.equal(p.ctrl.active(),'pixi');
  assert.equal(p.get('#trialBar'),null);
  assert.ok(Number.isInteger(Number(arena.dataset.mob)));
  assert.equal(p.get(engineSelector),null);
  assert.equal(p.frame(0),false);
  const pending=p.get(engineSelector);
  assert.ok(pending);
  assert.equal(p.frame(110),false);
  assert.equal(pending,p.get(engineSelector));
  p.supply();await new Promise(setImmediate);
  assert.ok(p.frame(150));
  assert.equal(arena.querySelectorAll('.pixiScene').length,1);
  assert.match(p.ctrl.status(),/PixiJS · WebGL/);
  p.ctrl.select('native');
  assert.equal(p.frame(220),false);
  assert.equal(arena.hasAttribute('data-pixi'),false);
  p.ctrl.select('pixi');assert.equal(p.frame(225),true);
  p.lose();assert.equal(p.frame(250),false);
  assert.equal(arena.querySelector('.pixiScene'),null);
  assert.match(p.ctrl.status(),/自动回退/);
  assert.equal(store[main],before);
  assert.equal(store[demo],'independent');
  assert.ok(p.writes.every(k=>k===main||k===main+'.backup'));
});
test('正式版载入失败后停止自动重试，保留战斗和手动重试',async()=>{
  const p=build({[main]:role()},'lazy',true);p.click('#nav-zones');
  assert.equal(p.frame(0),false);
  p.get(engineSelector).onerror();
  await new Promise(setImmediate);
  for(let i=1;i<=25;i++)assert.equal(p.frame(i*30),false);
  assert.equal(p.get(engineSelector),null);
  p.ctrl.select('pixi');p.supply();await new Promise(setImmediate);
  assert.equal(p.frame(900),true);
  p.ctrl.leave();assert.equal(p.get('.pixiScene'),null);
});
test('两种渲染器共用蓄势、突刺、暴击停顿、格挡与受击时序',()=>{
  const {action,beat,strike}=require('../landscape.js').YunScenery;
  const a={x:90,y:75,r:52},b={x:270,y:75,r:52};
  const f={arena:{},time:1,settings:{eco:false}};
  for(const fast of [false,true]){
    const duration=fast?303:867;
    const cue=Object.freeze({at:0,duration,fast,critical:true,incoming:true});
    strike(f.arena,cue);
    const read=p=>action({...f,now:duration*p},a,b);
    assert.equal(read(.09).frame,2);
    assert.equal(read(.28).frame,7);
    assert.ok(read(.28).dx>40&&read(.28).flash>.75);
    assert.equal(beat(.31,true,fast),fast ? .31 : .28);
    assert.equal(read(.68).frame,fast?14:13);
    assert.equal(read(1).frame,0);
    strike(f.arena,{...cue,guard:true});
    assert.equal(read(.68).frame,12);
    const still=action({...f,now:duration*.31,reduced:true},a,b);
    assert.equal(still.frame,0);assert.equal(still.dx,0);assert.equal(still.flash,0);
  }
});
test('完整回合在 30 帧下涵盖 16 个动作，3 倍速仍保留刺出、击退与反扑',()=>{
  const {action}=require('../motion.js').YunMotion;
  const a={x:83,y:77,r:51},b={x:247,y:77,r:51};
  for(const [duration,fps] of [[867,30],[867,60],[303,30],[303,60],[1734,30]]){
    const seen=new Set(),foe=new Set(),fast=duration===303;
    const turn={duration,fast,incoming:true,at:0};
    for(let t=0;t<duration;t+=1000/fps){
      const f=action({time:t/1000,now:t,w:330,mob:35,settings:{fps}},a,b,turn);
      seen.add(f.frame);foe.add(f.enemyFrame);
      assert.ok(Number.isFinite(f.ex+f.ey+f.dx+f.dy));
    }
    if(!fast)assert.equal(seen.size,16);
    else assert.ok(seen.size>=8&&seen.has(7));
    assert.deepEqual([...foe],[0,2,1]);
  }
});
test('所有妖兽有攻击和受击动作，定身、破盾、反震及换怪分开处理',()=>{
  const {family,action}=require('../motion.js').YunMotion;
  const a={x:94,y:87,r:55},b={x:281,y:87,r:55};
  const groups=new Set();
  for(let mob=0;mob<G.beasts.length;mob++){
    const turn={mob,duration:1000,at:0,incoming:true};
    const read=(now,extra={})=>action({time:1,now,w:375,mob,settings:{}},a,b,{...turn,...extra});
    groups.add(family(mob));
    assert.equal(read(355).enemyFrame,2);assert.equal(read(635).enemyFrame,1);
    assert.ok(read(355).ex>b.x);assert.ok(read(635).ex<b.x);
    assert.equal(read(355,{absorbed:true}).enemyFrame,0);
    assert.equal(read(635,{stun:true}).drive,0);
    assert.equal(read(635,{incoming:false}).enemyFrame,0);
    assert.equal(read(635,{defeated:true}).enemyFrame,2);
    assert.equal(read(635,{defeated:true,reflected:true}).enemyFrame,1);
    assert.equal(read(755,{defeated:true,reflected:true}).enemyFrame,2);
    assert.equal(read(635,{mob:(mob+1)%112}).enemyFrame,0);
    assert.equal(read(990).enemyFrame,0);
    assert.equal(read(1030,{defeated:true}).vanished,1);
    assert.equal(read(1030,{mob:mob+1,defeated:true}).vanished,0);
    assert.equal(read(671,{defeated:true,reflected:true}).vanished,0);
  }
  assert.equal(groups.size,8);
});
test('三倍速下改变首帧相位，省电和流畅两档都能看到命中与反扑',()=>{
  const {action}=require('../motion.js').YunMotion;
  const a={x:82,y:74,r:46},b={x:248,y:74,r:46};
  for(const fps of [15,30]){
    const tick=1000/fps;
    for(let delay=0;delay<tick;delay+=1){
      const poses=new Set(),enemy=new Set();
      const cue={duration:303,at:0,fast:true,incoming:true};
      for(let t=delay;t<cue.duration;t+=tick){
        const m=action({now:t,time:1,w:330,mob:35,settings:{fps,eco:fps===15}},a,b,cue);
        poses.add(m.frame);enemy.add(m.enemyFrame);
      }
      assert.ok(poses.has(7)&&poses.has(14));
      assert.ok(enemy.has(2)&&enemy.has(1));
    }
  }
});
test('生产版预载只发一个低优先级提示，进入战斗才执行同一路径的引擎',async()=>{
  const p=build({[main]:role()},'lazy',true);
  const doc=p.get('html').ownerDocument;
  doc.documentElement.dataset.engine='pack/engine-1234567890abcdef.js';
  p.ctrl.prefetch();p.ctrl.prefetch();
  const links=[...doc.querySelectorAll('link[rel=preload]')].filter(l=>l.as==='script');
  assert.equal(links.length,1);assert.equal(links[0].fetchPriority,'low');
  assert.equal(links[0].href,doc.documentElement.dataset.engine);
  assert.ok(!p.get('script[src^="pack/engine-"]'));
  p.click('#nav-zones');assert.equal(p.frame(0),false);
  const script=p.get('script[src^="pack/engine-"]');
  assert.equal(script.src,links[0].href);
  script.onerror();await new Promise(setImmediate);
  assert.equal(p.ctrl.active(),'native');
});
