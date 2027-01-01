'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {readFileSync}=require('node:fs'),{parseHTML}=require('linkedom');
const src=readFileSync(require.resolve('../rites.js'),'utf8');
function stage(){
  const {document,Event}=parseHTML('<html><body><dialog id="rite"></dialog><div id="insideNote"></div></body></html>');
  const colors=[],sounds=[],pending=new Map(),frames=new Map();
  const brush=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient},{get:(target,k)=>target[k]||(()=>{})});
  function gradient(...args){assert.ok(args.every(Number.isFinite));return {addColorStop(i,color){colors.push(color)}}}
  const create=document.createElement.bind(document);
  Object.getPrototypeOf(document.createElement('canvas')).getContext=()=>brush;
  document.createElement=tag=>{
    const e=create(tag);
    if(tag==='dialog'){e.showModal=()=>e.open=true;e.close=()=>e.open=false}
    if(tag==='canvas')e.getContext=()=>brush;
    return e;
  };
  let serial=0,now=0;
  const window={YunScenery:{},requestAnimationFrame:f=>{frames.set(++serial,f);return serial},cancelAnimationFrame:id=>frames.delete(id)};
  const ctx=vm.createContext({window,document,performance:{now:()=>now},
    setTimeout:(f,d)=>{pending.set(++serial,{f,at:now+d});return serial},clearTimeout:id=>pending.delete(id)});
  vm.runInContext('Math.random=()=>{throw Error("强化动画消耗了战斗随机数")}',ctx);
  vm.runInContext(src,ctx);
  const prefs={settings:{shake:true,ui:1,quality:1},state:{quiet:false},reduced:false};
  const fx=window.YunRites.create({read:()=>prefs,sound:{hit:key=>sounds.push(key)}});
  function step(time){
    now=time;
    for(const [id,{f,at}] of [...pending])if(at<=now&&pending.delete(id))f();
    for(const [id,f] of [...frames])if(frames.delete(id))f(time);
  }
  function show(success,slot=0){
    return fx.forgeSequence({success,slot,attempt:12,name:'天纹剑',oldName:'地纹剑',picture:'<i class="s9"></i>'},area=>{
      area.textContent=success?'强化成功':'强化失败';fx.forgeResult('',success,{staged:true});
    });
  }
  return {show,step,fx,prefs,colors,sounds,document,Event,draw:window.YunRites.paintForge,brush};
}
for(const success of [true,false])test('强化蓄力阶段保密，震动后播放独立'+(success?'成功':'失败')+'演出并清理',()=>{
  const {show,step,fx,colors,sounds,document}=stage();
  assert.ok(show(success));const box=document.querySelector('.temperShow');
  step(780);step(1510);assert.ok(fx.forging());
  assert.deepEqual(sounds,['forge','ironKnock']);assert.ok(colors.includes('#69ebe0'));
  assert.match(box.textContent,/地纹剑.*正在强化/s);assert.doesNotMatch(box.textContent,/失败|成功|天纹/);
  step(1560);step(1750);assert.ok(box.classList.contains(success?'temperWon':'temperLost'));
  assert.ok(colors.includes(success?'#ffd579':'#ff8960'));
  assert.deepEqual(sounds,['forge','ironKnock',success?'forgeWin':'forgeFail']);
  step(5000);assert.equal(document.querySelector('.temperShow'),null);assert.ok(!fx.forging());
});
test('切后台、跳过、重开和减弱动态效果都不会多次播放或遗漏清理',()=>{
  const {show,step,fx,sounds,document,Event,prefs}=stage();
  show(false,1);step(40);assert.ok(document.querySelector('.temperItem .s9'));
  document.hidden=true;document.dispatchEvent(new Event('visibilitychange'));step(1800);
  assert.ok(!fx.forging());assert.deepEqual(sounds,['forge']);document.hidden=false;
  show(true);document.querySelector('.temperShow button').click();step(3500);
  assert.deepEqual(sounds,['forge','forge','forgeWin']);
  document.querySelector('.temperShow button').click();assert.ok(!fx.forging());
  prefs.reduced=true;assert.equal(show(false),false);assert.equal(document.querySelector('.temperShow'),null);
});
test('武器震幅随蓄力增长，关闭震动后不抖，成功上升、失败回落',()=>{
  const {draw,brush}=stage();
  const at=(ms,after=-1,win=true,shake=true)=>draw(brush,ms,after,win,true,false,shake);
  assert.ok(Math.abs(at(1450).dx)>Math.abs(at(70).dx));
  assert.equal(at(1450,-1,false,false).dx,0);
  assert.deepEqual(at(1250),at(1250,-1,false));
  assert.ok(at(2100,540).dy<0&&at(2100,540,false).dy>0);
});
