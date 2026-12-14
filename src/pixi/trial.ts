import {BattleMeter,type Mode} from './meter';
import type {Cast,Factory,Frame,GPU,Graphics} from './model';

interface Host extends Window {YunScenery:Graphics; YunPixiFactory?:Factory}
const host=window as unknown as Host;
const $=(id:string)=>document.getElementById(id)!;
const meter=new BattleMeter();
const chooseGL=$('chooseGL'),choose2D=$('choose2D');
const testing=!!$('trialBar');
let selected:Mode='pixi',renderer:GPU|undefined,error='',loading=false,attempt=0;
let bound:HTMLElement|undefined,lastTick=-1,lastFrame=-1,mode:Mode|undefined;
let playing=false,reduced=false,roleSource='独立存档';
const show=(id:string,text:string)=>{const n=$(id);if(n.textContent!==text)n.textContent=text};
function status(){
  return error?'Canvas · 自动回退':selected==='native'?'Canvas 2D':loading?'PixiJS · 加载中':renderer?'PixiJS · '+renderer.version:'PixiJS · 进入战斗时加载';
}
function visible(){
  if(!testing){
    if($('battleDriver')){
      show('battleDriver',status());
      document.querySelectorAll('.drivers button').forEach((b,i)=>{
        const active=selected===(i?'native':'pixi');
        b.classList.toggle('selected',active);
        b.setAttribute('aria-pressed',String(active));
      });
    }
    return;
  }
  chooseGL.setAttribute('aria-pressed',String(selected==='pixi'));
  choose2D.setAttribute('aria-pressed',String(selected==='native'));
  const active=selected==='pixi'&&!error;
  const label=error?'已回退 · Canvas':active?loading?'加载中…':renderer?.version||'准备中':'Canvas 2D';
  show('engineType',label);
  $('trialBar').classList.toggle('glFailed',!!error);
  $('trialBar').dataset.mode=mode||'idle';
  const stats=mode&&meter.read(mode);
  show('liveRate',!playing?'试玩报告':reduced?'静态显示':!stats||stats.n<6?'采样中…':stats.fps.toFixed(1)+' FPS');
}
function detach(){
  if(bound){
    bound.removeAttribute('data-pixi');bound.removeAttribute('data-portrait');renderer?.canvas.remove();bound=undefined;
  }
}
function fail(message:string){
  ++attempt;loading=false;detach();
  const old=renderer;renderer=undefined;
  selected='native';mode=undefined;error=message;meter.pause();
  if(old){try{old.destroy()}catch{/* The graphics context is already gone. */}}
  visible();
}
// No WebGL context or engine download until the first encounter on the live page.
function loadEngine(){
  return new Promise<void>((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=(testing?'':'pixi/')+'engine.js?v=v14.1';
    const timer=setTimeout(()=>finish(false),12000);
    const finish=(ok:boolean)=>{
      clearTimeout(timer);script.remove();script.onload=script.onerror=null;
      if(ok)resolve();else reject(Error('Asset unavailable'));
    };
    script.onload=()=>finish(true);script.onerror=()=>finish(false);
    document.head.append(script);
  });
}
async function init(){
  if(loading||renderer||selected!=='pixi')return;
  const id=++attempt;loading=true;visible();
  try{
    if(!host.YunPixiFactory)await loadEngine();
    if(id!==attempt)return;
    if(!host.YunPixiFactory)throw Error('Asset unavailable');
    const instance=await host.YunPixiFactory(host.YunScenery,()=>{
      if(id===attempt)fail('WebGL 上下文已中断，点击 PixiJS 可重试。');
    });
    if(id!==attempt){instance.destroy();return}
    renderer=instance;loading=false;visible();
  }catch(err){
    if(id!==attempt)return;
    if(selected!=='pixi'){loading=false;return}
    const unavailable=err instanceof Error&&/not support WebGL|WebGL unavailable/i.test(err.message);
    fail(unavailable?'当前浏览器未提供 WebGL。可换用系统浏览器后重试。':'图形初始化失败，点击 PixiJS 可重试。');
  }
}
function select(next:Mode){
  if(next===selected&&!error)return;
  detach();meter.pause();mode=undefined;selected=next;error='';
  if(next==='native')renderer?.release();
  if(next==='pixi')void init();
  visible();
}
chooseGL?.addEventListener('click',()=>select('pixi'));
choose2D?.addEventListener('click',()=>select('native'));
function leave(){
  if(!playing&&!bound)return;
  detach();meter.pause();playing=false;mode=undefined;
  renderer?.release();visible();
}
function frame(f:Frame,speed:number,isCovered:boolean){
  const {arena,now,settings}=f;
  if(bound!==arena&&bound)detach();
  if(selected==='pixi'&&!renderer&&!loading)void init();
  let gpu=false;
  if(selected==='pixi'&&renderer){
    try{
      if(!bound){renderer.canvas.className='pixiScene';arena.prepend(renderer.canvas);bound=arena}
      renderer.draw(f);
      if(!arena.hasAttribute('data-pixi'))arena.setAttribute('data-pixi','on');
      gpu=true;
    }catch{fail('绘制中断，已恢复 Canvas。点击 PixiJS 可重试。')}
  }
  const current=gpu?'pixi':'native';
  const changed=!playing||mode!==current||reduced!==f.reduced;
  playing=true;mode=current;reduced=f.reduced;
  const preview=arena.id!=='liveArena';
  if(!testing||f.reduced||isCovered||preview||loading||document.hidden)meter.pause();
  else {
    const tag=[f.zone,speed,settings.name,settings.fps,f.w,f.h,Math.min(devicePixelRatio||1,settings.dpr)].join('/');
    meter.tick(current,now,tag);
  }
  if(changed||(testing&&now-lastTick>750)){visible();lastTick=now}
  lastFrame=now;
  return gpu;
}
function cast(arena:HTMLElement,event:Cast){
  if(!renderer||bound!==arena||mode!=='pixi'||performance.now()-lastFrame>800)return false;
  renderer.cast(event);
  return true;
}
const label=(m:Mode)=>m==='pixi'?'PixiJS':'Canvas';
function row(m:Mode){
  const data=meter.read(m);
  if(!data||data.n<6)return label(m)+' · 暂无有效样本';
  const [zone,speed,name,cap,w,h,dpr]=data.tag.split('/');
  return label(m)+' · '+data.fps.toFixed(1)+' FPS · '+data.span.toFixed(1)+' 秒\n'
    +'P95 '+data.p95.toFixed(1)+' ms · 慢帧 '+data.slow.toFixed(1)+'%\n'
    +'场景 '+(Number(zone)+1)+' · '+speed+' 倍 · '+name+' '+cap+' 帧 · '+w+'×'+h+' @'+Number(dpr).toFixed(1);
}
function report(){
  const a=meter.read('pixi'),b=meter.read('native');
  const note=a&&b&&a.tag!==b.tag?'两次采样的场景、画质或倍速不同，建议固定画质后再测。':
    '保持同一秘境、倍速和画质，两档各运行至少 20 秒。P95 帧间隔和超过 50 毫秒的慢帧占比越低越好。';
  return {note,error,roleSource,rows:[row('pixi'),row('native')],
    text:['云岫问仙 V14.1 试玩 · '+(renderer?.version||'Canvas 2D'),error,row('pixi'),row('native')].filter(Boolean).join('\n')};
}
document.addEventListener('visibilitychange',()=>{meter.pause()});
window.addEventListener('pagehide',()=>{
  ++attempt;loading=false;leave();renderer?.destroy();renderer=undefined;meter.pause();
});
const controller={frame,cast,leave,report,status,select,active:()=>selected,reset:()=>meter.reset(),
  start:(source:string)=>{roleSource=source;void init()}};
Object.assign(window,{YunBattle:controller});
if(testing)Object.assign(window,{YunTrial:controller});
visible();
