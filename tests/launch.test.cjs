'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {parseHTML}=require('linkedom');
const {G,role,key}=require('./game-ui.cjs');
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const read=f=>fs.readFileSync(path.join(base,f),'utf8');

// Hold back the second group of deferred scripts just like a slow connection.
function launch(storage={}){
  const {document,Event}=parseHTML(read('index.html'));
  const script=document.createElement('script');script.setAttribute('data-launch','');
  Object.defineProperty(document,'currentScript',{value:script});
  const link=document.querySelector('[data-skin]')||document.createElement('link');
  if(!link.isConnected){link.setAttribute('data-skin','');document.head.append(link)}
  Object.defineProperty(link,'sheet',{value:{}});
  for(const d of document.querySelectorAll('dialog')){d.showModal=()=>d.open=true;d.close=()=>d.open=false}
  const events={},window={Yun:G,addEventListener:(k,fn)=>events[k]=fn,navigator:{connection:{saveData:true}}};
  const writes=[];
  window.localStorage={getItem:k=>storage[k]??null,setItem(k,value){writes.push(k);storage[k]=value}};
  window.performance={now:()=>20};
  const context=vm.createContext({window,document,localStorage:window.localStorage,
    performance:window.performance,setTimeout(){},clearTimeout(){},setInterval(fn){events.tick=fn}});
  const run=file=>vm.runInContext(read(file+'.js'),context);
  const node=id=>document.getElementById(id);
  vm.runInContext(node('arrivalTracker').textContent,context);
  window.YunArrival.mount();
  run('game');
  return {document,node,writes,storage,events,window,
    click(selector){const b=document.querySelector(selector);assert.ok(b,selector);b.dispatchEvent(new Event('click',{bubbles:true}))},
    finish(ok=true){
      if(ok){run('journey');run('gate-ui');run('alchemy');run('friends');window.YunPresentation={create:()=>null};window.YunSound={}}
      document.dispatchEvent(new Event('DOMContentLoaded'));
    }};
}

function startReminder(p){
  let report;
  p.window.YunReleaseReminder=({version,onChange})=>{
    assert.equal(version,p.document.documentElement.dataset.version);
    report=onChange;
  };
  p.finish();p.events.load();
  return report;
}
test('新版本到达时保留选角输入，不写档、不弹窗，进入洞府后只提醒一次',()=>{
  const p=launch(),input=p.node('heroName'),notice=p.node('releaseNotice');
  input.value='初见';
  const report=startReminder(p);
  const writes=p.writes.length;
  report('21.2');
  assert.equal(p.writes.length,writes);
  p.events.tick(); // The normal game clock has its own autosave.
  assert.equal(input.value,'初见');
  assert.equal(p.node('popup').dataset.page,'roles');
  assert.equal(notice.textContent,'');
  p.click('[data-a=confirmRole]');
  p.events.tick();
  assert.match(notice.textContent,/V21\.2.*F5/);
  assert.ok(!p.node('popup').open);
  assert.ok(!p.node('settingsButton').querySelector('.dot').hidden);
  notice.classList.remove('show');notice.textContent='';
  p.events.tick();
  assert.equal(notice.textContent,'');
  p.click('#settingsButton');
  assert.match(p.document.querySelector('.releaseHint').textContent,/V21\.2.*手机.*刷新/);
  const before=p.storage[key];
  report('');
  assert.ok(p.node('settingsButton').querySelector('.dot').hidden);
  assert.ok(!p.document.querySelector('.releaseHint'));
  assert.equal(p.storage[key],before);
});
for(const repeat of [false,true])test('秘境'+(repeat?'自动连战':'单场战斗')+'中立即提醒新版，不覆盖战斗提示或写档',()=>{
  const s=role();s.clock=Date.now();G.setRepeat(s,repeat);G.start(s,0);
  const p=launch({[key]:JSON.stringify(s)}),report=startReminder(p);
  p.click('#hunt');
  const arena=p.node('liveArena'),toast=p.node('toast'),notice=p.node('releaseNotice');
  const state=G.restore(p.storage[key]);
  assert.ok(arena&&G.isDungeon(state.run)&&!G.pendingResult(state.run));
  assert.equal(G.autoDungeon(state),repeat);
  toast.className='notice show';toast.textContent='拾取灵石';
  const writes=p.writes.length;
  report('21.2');
  assert.ok(notice.classList.contains('show'));
  assert.match(notice.textContent,/V21\.2.*F5/);
  assert.equal(toast.textContent,'拾取灵石');
  assert.ok(toast.classList.contains('show'));
  assert.equal(p.writes.length,writes);
  assert.equal(p.node('liveArena'),arena);
  assert.ok(!p.node('popup').open);
});
test('首次载入时能选角、改名、重测，提前点入山后只使用最后一次灵根结果',()=>{
  const p=launch();
  assert.equal(p.node('popup').dataset.page,'roles');assert.ok(p.node('popup').open);
  assert.equal(p.node('nav-zones'),null);
  p.click('[data-a="pickRole"][data-id="female"]');p.click('[data-a="reroll"]');
  const input=p.node('heroName');input.value='许山月';
  const fate=p.node('birthRoll').querySelector('h4').textContent;
  const apt=Array.from(p.node('birthRoll').querySelectorAll('.apt b'),b=>+b.textContent);
  p.click('[data-a="confirmRole"]');p.events.pagehide();
  assert.deepEqual(p.writes,[]);
  p.finish();
  const s=G.restore(p.storage[key]);
  assert.equal(s.sex,'female');assert.equal(s.name,'许山月');
  assert.ok(fate.includes(G.roots[s.fate.root].name+'灵根'));
  assert.deepEqual(apt,G.roots.map(root=>s.fate.apt[G.schools.findIndex(s=>s.element===root.name)]));
  assert.equal(p.node('popup').open,false);assert.ok(p.node('nav-zones'));
});
test('后续脚本就绪时不重建正在输入的角色弹窗',()=>{
  const p=launch(),input=p.node('heroName');input.value='正输入';
  p.finish();assert.equal(p.node('heroName'),input);assert.equal(input.value,'正输入');
  assert.ok(p.node('popup').open);assert.equal(p.node('popup').dataset.page,'roles');
});
test('延迟载入时保留旧档，资源失败时不写主备，存档损坏仍优先恢复',()=>{
  const s=role(8);s.clock=Date.now();
  for(const raw of [JSON.stringify(s),'broken']){
    const store={[key]:raw,[key+'.backup']:raw};
    const p=launch({...store});assert.ok(!p.node('popup').open);
    p.finish(false);assert.deepEqual(p.storage,store);assert.deepEqual(p.writes,[]);
    assert.match(p.node('arrival').textContent,/载入失败/);
    const q=launch({...store});q.finish();
    if(raw==='broken'){
      assert.equal(q.node('popup').dataset.page,'recovery');assert.deepEqual(q.storage,store);
    }else assert.equal(G.restore(q.storage[key]).name,s.name);
  }
});
test('快速选角期间另一页写入新进度，本页继续暂停',()=>{
  const p=launch();p.click('[data-a="confirmRole"]');
  p.events.storage({key,newValue:'other'});p.finish();
  assert.deepEqual(p.writes,[]);assert.match(p.node('popup').textContent,/其他页面/);
  assert.equal(p.window.YunArrival,undefined);
  assert.ok(p.node('arrival').contains(p.node('arrivalMeter')));
});
test('快速刷新时忽略读档前已排队的存档通知，读档后其他页面的写入仍会暂停本页',()=>{
  const p=launch({[key]:JSON.stringify(G.fresh())});
  p.events.storage({key,newValue:'last-page',timeStamp:15});
  assert.equal(p.node('popup').dataset.page,'roles');
  p.finish();
  assert.equal(p.node('popup').dataset.page,'roles');
  p.events.storage({key,newValue:'new-progress',timeStamp:21});
  assert.match(p.node('popup').textContent,/其他页面/);
});
test('入山按文件计数，提前完成、缓存命中和重复使用样式都只计一次',()=>{
  const {document,Event}=parseHTML(read('index.html'));
  const node=id=>document.getElementById(id);
  let timing,disconnected=false;
  class PerformanceObserver{
    constructor(cb){timing=(...entries)=>cb({getEntries:()=>entries})}
    observe(options){assert.equal(options.type,'resource');assert.ok(options.buffered)}
    disconnect(){disconnected=true}
  }
  const code=node('arrivalTracker').textContent,window={PerformanceObserver};
  document.head.innerHTML='<link rel="preload" as="style" href="skin.css"><link rel="stylesheet" href="skin.css">'+
    '<script defer src="code.js"></script><link rel="preload" as="image" href="face.webp">';
  document.querySelector('[data-skin]')?.remove();
  const [hint,style,script,image]=document.head.children;
  const send=(el,type='load')=>el.dispatchEvent(new Event(type,{bubbles:true}));
  vm.runInNewContext(code,{window,document,PerformanceObserver});
  send(hint);
  window.YunArrival.mount();
  const bar=node('arrivalBar');
  assert.equal(bar.max,3);assert.equal(bar.value,1);
  send(style);send(hint);
  timing({name:script.src,responseStatus:304},{name:image.href,responseStatus:404},{name:'extra.js',responseStatus:200});
  assert.equal(bar.value,2);
  send(script);
  assert.equal(bar.value,2);assert.equal(node('arrivalPercent').textContent,'66%');
  assert.equal(bar.getAttribute('aria-valuetext'),'已载入 2 / 3 个文件');
  const dialog=node('popup');dialog.innerHTML='<div class="popTitle"></div>';
  window.YunArrival.editor(dialog);window.YunArrival.started();
  assert.ok(dialog.contains(bar));
  send(image);
  assert.equal(bar.value,3);assert.equal(node('arrivalPercent').textContent,'100%');
  assert.ok(disconnected);assert.equal(window.YunArrival,undefined);
  assert.ok(node('arrival').contains(bar));
});
test('没有资源计时接口时仍按事件更新，脚本失败不算完成并恢复入山页',()=>{
  const p=launch(),bar=p.node('arrivalBar');
  assert.ok(p.node('popup').contains(bar));
  const [a,b]=p.document.querySelectorAll('script[defer][src]');
  const send=(el,type)=>el.dispatchEvent(new p.document.defaultView.Event(type,{bubbles:true}));
  send(a,'load');send(a,'load');send(b,'error');
  assert.equal(bar.value,1);assert.ok(p.node('arrival').hasAttribute('data-failed'));
  p.finish(false);
  assert.equal(p.window.YunArrival,undefined);assert.ok(p.node('arrival').contains(bar));
  assert.deepEqual(p.writes,[]);
});
test('分段耗时独立于进度条，恢复、选角、挂载及可交互均只记一次',()=>{
  const p=launch();const t=p.window.YunBoot;
  assert.equal(t.read().editor,20);assert.equal(t.read().interactive,undefined);
  p.finish();p.window.performance.now=()=>100;
  t.mark('interactive');
  const {launch:start,restored,client,mounted,interactive,measured}=t.read();
  assert.deepEqual([start,restored,client,mounted,interactive,measured],[20,20,20,20,20,0]);
  p.click('[data-a="confirmRole"]');p.click('#app [data-a="settings"]');p.click('[data-a="loadReport"]');
  assert.match(p.node('popup').textContent,/启动完成/);assert.doesNotMatch(p.node('popup').textContent,/undefined|NaN/);
});
