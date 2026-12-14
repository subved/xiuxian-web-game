import {BattleMeter,type Mode} from './meter';
import type {Cast,Factory,Frame,GPU,Graphics} from './model';

interface Host extends Window {YunScenery:Graphics; YunPixiFactory?:Factory}
const host=window as unknown as Host;
const $=(id:string)=>document.getElementById(id)!;
const meter=new BattleMeter();
const chooseGL=$('chooseGL'),choose2D=$('choose2D');
let selected:Mode='pixi',renderer:GPU|undefined,error='',loading=false,attempt=0;
let bound:HTMLElement|undefined,lastTick=-1,lastFrame=-1,mode:Mode|undefined;
let playing=false,reduced=false,roleSource='独立存档';
const show=(id:string,text:string)=>{const n=$(id);if(n.textContent!==text)n.textContent=text};
function visible(){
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
    bound.removeAttribute('data-pixi');renderer?.canvas.remove();bound=undefined;
  }
}
function fail(message:string){
  ++attempt;loading=false;detach();
  const old=renderer;renderer=undefined;
  selected='native';mode=undefined;error=message;meter.pause();
  if(old){try{old.destroy()}catch{/* The graphics context is already gone. */}}
  visible();
}
async function init(){
  if(loading||renderer||selected!=='pixi')return;
  if(!host.YunPixiFactory){fail('PixiJS 资源未载入，请检查网络后刷新。');return}
  const id=++attempt;loading=true;visible();
  try{
    const instance=await host.YunPixiFactory(host.YunScenery,()=>{
      if(id===attempt)fail('WebGL 上下文已中断，点击 PixiJS 可重试。');
    });
    if(id!==attempt){instance.destroy();return}
    renderer=instance;loading=false;visible();
  }catch(err){
    if(id!==attempt)return;
    const unavailable=err instanceof Error&&/not support WebGL|WebGL unavailable/i.test(err.message);
    fail(unavailable?'当前浏览器未提供 WebGL。可换用系统浏览器后重试。':'图形初始化失败，点击 PixiJS 可重试。');
  }
}
function select(next:Mode){
  if(next===selected&&!error)return;
  detach();meter.pause();mode=undefined;selected=next;error='';
  if(next==='pixi')void init();
  visible();
}
chooseGL.addEventListener('click',()=>select('pixi'));
choose2D.addEventListener('click',()=>select('native'));
function leave(){
  if(!playing&&!bound)return;
  detach();meter.pause();playing=false;mode=undefined;
  renderer?.release();visible();
}
function frame(f:Frame,speed:number,isCovered:boolean){
  const {arena,now,settings}=f;
  if(bound!==arena&&bound)detach();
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
  if(f.reduced||isCovered||preview||loading||document.hidden)meter.pause();
  else {
    const tag=[f.zone,speed,settings.name,settings.fps,f.w,f.h,Math.min(devicePixelRatio||1,settings.dpr)].join('/');
    meter.tick(current,now,tag);
  }
  if(changed||now-lastTick>750){visible();lastTick=now}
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
    text:['云岫问仙 V13.8 试玩 · '+(renderer?.version||'Canvas 2D'),error,row('pixi'),row('native')].filter(Boolean).join('\n')};
}
document.addEventListener('visibilitychange',()=>{meter.pause()});
window.addEventListener('pagehide',()=>{
  ++attempt;detach();renderer?.destroy();renderer=undefined;meter.pause();
});
Object.assign(window,{YunTrial:{frame,cast,leave,report,reset:()=>meter.reset(),
  start:(source:string)=>{roleSource=source;void init()}}});
visible();
