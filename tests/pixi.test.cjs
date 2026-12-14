'use strict';
const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const {parseHTML}=require('linkedom');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const G=require('../world.js'),root=path.join(__dirname,'..');
const main='yunxiu.save.v3',demo='yunxiu.pixi.save.v3';
const src=name=>fs.readFileSync(path.join(process.env.GAME_DIST||root,name),'utf8');
let page,controls;
before(async()=>{
  if(process.env.GAME_DIST){page=src('pixi/index.html');controls=src('pixi/trial.js');return}
  const {trialPage,trialBundle}=await import('../scripts/trial.mjs');
  page=await trialPage(src('index.html'));controls=await trialBundle('trial');
});
function role(){
  const s=G.fresh(0,()=>.5);
  G.chooseRole(s,'female','南溪');G.start(s,0);s.run.enemy=1;
  return JSON.stringify(s);
}
function build(stored,mode='ok'){
  const {document,Event}=parseHTML(page);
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
  vm.runInContext(controls,ctx);
  for(const f of ['journey.js','game.js'])vm.runInContext(src(f),ctx);
  const get=q=>document.querySelector(q),click=q=>get(q).dispatchEvent(new Event('click',{bubbles:true}));
  return {get,click,writes,ctrl:window.YunTrial,lose:()=>loss(),counts:()=>({draws,disposed}),
    advance(ticks){for(let i=0;i<ticks;i++){now+=180;interval()}},
    frame(t,covered=false){
      return window.YunTrial.frame({now:t,w:350,h:160,settings:{name:'高清',fps:60,dpr:1.5},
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
