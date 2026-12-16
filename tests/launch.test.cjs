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
  const context=vm.createContext({window,document,localStorage:window.localStorage,
    performance:{now:()=>1},setTimeout(){},clearTimeout(){},setInterval(){}});
  const run=file=>vm.runInContext(read(file+'.js'),context);
  run('game');
  const node=id=>document.getElementById(id);
  return {document,node,writes,storage,events,
    click(selector){const b=document.querySelector(selector);assert.ok(b,selector);b.dispatchEvent(new Event('click',{bubbles:true}))},
    finish(ok=true){
      if(ok){run('journey');run('friends');window.YunPresentation={create:()=>null};window.YunSound={}}
      document.dispatchEvent(new Event('DOMContentLoaded'));
    }};
}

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
});
