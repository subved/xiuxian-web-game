import {createDirector} from './director';
import {monitor} from './monitor';
import {enginePath,loadEngine} from './load';
import {BattleMeter,type Mode} from './meter';
import type {Cast,Factory,Frame,GPU,Graphics} from './model';

interface Host extends Window {YunScenery:Graphics; YunPixiFactory?:Factory}
const host=window as unknown as Host;
const $=(id:string)=>document.getElementById(id)!;
const meter=new BattleMeter(),profile=monitor();
const scenes=createDirector(leave);
let releaseTimer:number|undefined;
const bytes=()=>renderer?.bytes?.()||0;
function cancelRelease(){
  if(releaseTimer!==undefined){clearTimeout(releaseTimer);releaseTimer=undefined}
}
function idleRelease(){
  if(releaseTimer!==undefined||typeof window.setTimeout!=='function')return;
  releaseTimer=window.setTimeout(()=>{
    releaseTimer=undefined;
    if(!playing||document.hidden){
      ++attempt;loading=false;detach();renderer?.destroy();renderer=undefined;
      if(scenes.current())scenes.current()!.dirty=true;
      visible();
    }
  },60000);
}
const chooseGL=$('chooseGL'),choose2D=$('choose2D');
const testing=!!$('trialBar');
let selected:Mode='pixi',renderer:GPU|undefined,error='',loading=false,attempt=0;
let bound:HTMLElement|undefined,lastTick=-1,lastFrame=-1,mode:Mode|undefined;
let playing=false,reduced=false,roleSource='独立存档';
const show=(id:string,text:string)=>{const n=$(id);if(n.textContent!==text)n.textContent=text};
function status(){
  return error?'Canvas · 自动回退 · '+error:selected==='native'?'Canvas 2D':loading?'PixiJS · 加载中':renderer?'PixiJS · '+renderer.version:'PixiJS · 进入战斗时加载';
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
  if(scenes.current())scenes.current()!.dirty=true;
  visible();
}
// Only hint after the player chooses an unlocked route. No execution or GPU
// allocation until battle. Failed prefetches never disable the regular loader.
let hinted=false;
function prefetch(){
  if(hinted||testing||selected!=='pixi'||renderer||loading||host.YunPixiFactory||document.hidden||
    !document.documentElement.dataset.engine)return;
  const hint=document.createElement('link');
  hint.rel='preload';hint.as='script';hint.fetchPriority='low';hint.href=enginePath();
  hint.onerror=()=>hint.remove();
  document.head.append(hint);hinted=true;
}
async function init(){
  if(loading||renderer||selected!=='pixi')return;
  const id=++attempt;loading=true;visible();
  try{
    if(!host.YunPixiFactory)await loadEngine(testing?'../':'');
    if(id!==attempt)return;
    if(!host.YunPixiFactory)throw Error('Asset unavailable');
    const instance=await host.YunPixiFactory(host.YunScenery,()=>{
      if(id===attempt)fail('WebGL 上下文已中断，点击 PixiJS 可重试。');
    });
    if(id!==attempt){instance.destroy();return}
    renderer=instance;loading=false;if(scenes.current())scenes.current()!.dirty=true;visible();
  }catch(err){
    if(id!==attempt)return;
    if(selected!=='pixi'){loading=false;return}
    const message=err instanceof Error?err.message:'';
    const unavailable=/not support WebGL|WebGL unavailable|WebGL context|WebGL.*available|WebGL.*supported/i.test(message);
    fail(unavailable?'当前浏览器未提供 WebGL':message==='Asset unavailable'?'引擎加载失败':'图形初始化失败');
  }
}
function select(next:Mode){
  if(next===selected&&!error)return;
  detach();meter.pause();mode=undefined;selected=next;error='';
  if(next==='native')renderer?.release();
  if(scenes.current())scenes.current()!.dirty=true;
  if(next==='pixi')void init();
  visible();
}
chooseGL?.addEventListener('click',()=>select('pixi'));
choose2D?.addEventListener('click',()=>select('native'));
function leave(){
  if(!playing&&!bound)return;
  detach();meter.pause();playing=false;mode=undefined;
  renderer?.release();profile.pause();idleRelease();visible();
}
function frame(f:Frame,speed:number,isCovered:boolean){
  const {arena,now,settings}=f;
  cancelRelease();
  if(bound!==arena&&bound){detach();renderer?.release();profile.pause();meter.pause()}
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
  const preview=arena.id!=='liveArena'&&!f.party;
  if(f.reduced||settings.eco||isCovered||preview||loading||document.hidden)profile.pause();
  else profile.tick(f,current,speed,bytes);
  if(!testing||f.reduced||isCovered||preview||loading||document.hidden)meter.pause();
  else {
    const tag=[f.scene||f.zone,speed,settings.name,settings.fps,f.w,f.h,f.density??Math.min(devicePixelRatio||1,settings.dpr)].join('/');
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
    +'场景 '+(Number.isFinite(Number(zone))?Number(zone)+1:zone)+' · '+speed+' 倍 · '+name+' '+cap+' 帧 · '+w+'×'+h+' @'+Number(dpr).toFixed(1);
}
function report(){
  const a=meter.read('pixi'),b=meter.read('native');
  const note=a&&b&&a.tag!==b.tag?'两次采样的场景、画质或倍速不同，建议固定画质后再测。':
    '保持同一秘境、倍速和画质，两档各运行至少 20 秒。P95 帧间隔和超过 50 毫秒的慢帧占比越低越好。';
  return {note,error,roleSource,rows:[row('pixi'),row('native')],
    text:['云岫问仙 V'+document.documentElement.dataset.version+' 试玩 · '+(renderer?.version||'Canvas 2D'),error,row('pixi'),row('native')].filter(Boolean).join('\n')};
}
document.addEventListener('visibilitychange',()=>{
  meter.pause();profile.pause();scenes.suspend(document.hidden);
  if(document.hidden)idleRelease();else if(playing)cancelRelease();
});
window.addEventListener('pagehide',()=>{
  ++attempt;loading=false;scenes.clear();cancelRelease();renderer?.destroy();renderer=undefined;meter.pause();
});
const controller={frame,cast,leave,report,status,select,prefetch,active:()=>selected,reset:()=>meter.reset(),
  scenes,profile,
  start:(source:string)=>{roleSource=source;void init()}};
Object.assign(window,{YunBattle:controller});
if(testing)Object.assign(window,{YunTrial:controller});
visible();
