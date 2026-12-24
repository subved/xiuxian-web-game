import {loadEngine} from '../src/pixi/load';
import {createScene,canvasPainter,type Painter,type Item,W,H} from './scene';

const el=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const status=el('status'),screen=el('screen'),meter=el<HTMLProgressElement>('meter');
const start=el<HTMLButtonElement>('start'),copy=el<HTMLButtonElement>('copy');
const controls=['normal','dense'].map(id=>el<HTMLButtonElement>(id));
const paint=canvasPainter();
let scene:Awaited<ReturnType<typeof createScene>>;
let count=48,running=false,report='',controller:AbortController|undefined;
document.body.style.setProperty('--view','url("'+new URL('../art/peaks.webp?v=v14.3',document.baseURI).href+'")');
function display(p:Painter){
  if(screen.firstChild!==p.canvas){screen.textContent='';screen.appendChild(p.canvas)}
}
function choose(dense:boolean){
  if(running||!scene)return;
  status.style.whiteSpace='';
  count=dense?192:48;
  controls.forEach((b,i)=>b.setAttribute('aria-pressed',String(!!i===dense)));
  meter.value=0;copy.hidden=true;report='';
  el('size').textContent=W+' × '+H+'　·　'+count+' 个粒子　·　在线 3 倍速';
  el('renderer').textContent='演武预览';
  status.textContent='请保持页面可见，切到后台会中止测试。';
  for(const cell of document.querySelectorAll('td'))cell.textContent='—';
  display(paint);paint.draw(scene(count)(184));
}
function sample(p:Painter,frame:(t:number)=>Item[],signal:AbortSignal,step:number,total:number){
  return new Promise<number[]>((resolve,reject)=>{
    display(p);
    let id=0,origin=-1,last=-1;
    const intervals:number[]=[];
    const abort=()=>{cancelAnimationFrame(id);reject(new Error('已停止'))};
    signal.addEventListener('abort',abort,{once:true});
    function draw(now:number){
      if(signal.aborted||document.hidden){abort();return}
      if(origin<0)origin=now;
      const elapsed=now-origin;
      try{p.draw(frame(elapsed))}catch(error){reject(error);return}
      if(elapsed>=1000){
        if(last>=0&&now>last)intervals.push(now-last);
        last=now;
      }
      meter.value=(step+Math.min(1,elapsed/5000))/total;
      if(elapsed<5000){id=requestAnimationFrame(draw);return}
      signal.removeEventListener('abort',abort);
      if(intervals.length<2)reject(new Error('采样不足'));
      else resolve(intervals);
    }
    id=requestAnimationFrame(draw);
  });
}
function show(id:string,times:number[]){
  if(!times.length)return null;
  const fps=times.length*1000/times.reduce((s,v)=>s+v,0);
  const p95=[...times].sort((a,b)=>a-b)[Math.ceil(times.length*.95)-1]!;
  const slow=100*times.filter(t=>t>50).length/times.length;
  const row=[fps.toFixed(1)+' fps',p95.toFixed(1)+' ms',slow.toFixed(1)+'%'];
  el(id).querySelectorAll('td').forEach((cell,i)=>cell.textContent=row[i]!);
  return {fps,p95,slow,text:row.join(' / ')};
}
async function compare(){
  if(running){controller?.abort();return}
  choose(count>48);running=true;
  controller=new AbortController();
  const {signal}=controller;
  controls.forEach(b=>b.disabled=true);
  start.textContent='停止测试';
  status.textContent='准备 WebGL 场景…';
  const frame=scene(count);
  let gpu:Painter|undefined;
  let reason='对比组件加载失败';
  let stalled=false;
  try{
    try{
      const host=window as Window & {YunLabPainter?:typeof import('./pixi').gpuPainter};
      if(!host.YunLabPainter)await loadEngine('../');
      const gpuPainter=host.YunLabPainter;
      if(!gpuPainter)throw Error('PixiJS 对比组件加载失败');
      if(signal.aborted)return;
      reason='PixiJS 初始化失败';
      gpu=await gpuPainter(frame(0));
      reason='WebGL 首帧绘制失败';
      gpu.draw(frame(0));
    }catch(error){
      if(error instanceof Error && error.message.includes('does not support WebGL'))
        reason='当前浏览器未提供 WebGL';
      console.warn(reason,error);
      gpu?.destroy();gpu=undefined;
    }
    const order=gpu?[paint,gpu,gpu,paint]:[paint,paint];
    const a:number[]=[],b:number[]=[];
    for(const [i,p] of order.entries()){
      if(signal.aborted)return;
      const engine=p===paint?'Canvas 2D':'PixiJS · WebGL';
      el('renderer').textContent=engine;
      status.textContent=(gpu?'':reason+'，仅测 Canvas。')+'正在测试第 '+(i+1)+' / '+order.length+' 轮…';
      const samples=await sample(p,frame,signal,i,order.length);
      if(samples.length<12||samples.some(ms=>ms>=650))stalled=true;
      (p===paint?a:b).push(...samples);
    }
    if(stalled){
      status.textContent=(gpu?'':reason+'。')+'页面长时间停顿，结果无效。请关闭其他高负载应用后重测。';
      return;
    }
    const base=show('a',a)!,trial=show('b',b);
    if(!trial)status.textContent=reason+'，已保留 Canvas 结果。正式游戏可正常使用。';
    else if(Math.abs(trial.p95-base.p95)<1.5 && Math.abs(trial.fps-base.fps)<3)
      status.textContent='两种画法在这次测试中表现接近。';
    else status.textContent='对比完成。请结合帧率和帧间隔判断流畅度。';
    report=['云岫问仙 V20.119 · 青竹林',el('size').textContent,
      '平均帧率 / P95 帧间隔 / 超过 50 ms',
      'Canvas 2D '+base.text,'PixiJS '+(trial?.text||'不可用')].join('\n');
    copy.hidden=false;
  }catch{
    if(!signal.aborted)status.textContent='渲染中断，本轮结果已舍弃。可重新测试。';
  }finally{
    if(signal.aborted)status.textContent='测试已停止，未完成的样本不会计入。';
    if(signal.aborted||!report)meter.value=0;
    display(paint);gpu?.destroy();paint.draw(frame(184));
    el('renderer').textContent='演武预览';
    controller=undefined;running=false;
    controls.forEach(b=>b.disabled=false);start.textContent='重新对比　约 20 秒';
  }
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)controller?.abort()});
window.addEventListener('pagehide',()=>controller?.abort());
start.addEventListener('click',compare);
controls.forEach((b,i)=>b.addEventListener('click',()=>choose(i===1)));
copy.addEventListener('click',async()=>{
  try{await navigator.clipboard.writeText(report);status.textContent='结果已复制。'}
  catch{status.style.whiteSpace='pre-line';status.textContent='长按可复制\n'+report}
});
createScene().then(s=>{scene=s;choose(false);start.disabled=false})
  .catch(()=>{status.textContent='演武资源未加载完成，请刷新页面重试。'});
