import type {Request, Reply, Result} from './protocol';

export function startReplay(request:Request, progress:(ratio:number)=>void,
                            complete:(result:Result)=>void, fallback:()=>void) {
  if(location.protocol==='file:' || typeof Worker==='undefined') return null;
  let worker:Worker;
  const base=document.documentElement?.dataset.edition==='pixi'?'../':'';
  try {worker=new Worker(base+(document.documentElement?.dataset.worker||'settlement.worker.js'))}
  catch {return null}
  let stopped=false, timeout:number;
  const stop=()=>{
    if(stopped)return;
    stopped=true;
    clearTimeout(timeout);
    worker.onmessage=worker.onerror=worker.onmessageerror=null;
    worker.terminate();
  };
  const fail=()=>{if(!stopped){stop();fallback()}};
  const watch=()=>{clearTimeout(timeout);timeout=window.setTimeout(fail,12000)};
  worker.onerror=e=>{e.preventDefault();fail()};
  worker.onmessageerror=fail;
  worker.onmessage=({data}:MessageEvent<Reply>)=>{
    if(stopped)return;
    if(data?.type==='progress' && data.ratio>=0 && data.ratio<=1){
      watch();progress(data.ratio);return;
    }
    if(data?.type!=='done'||data.state?.clock!==request.now||!data.state.paths||
       (request.state?.bonds&&!data.state.bonds)||
       !data.state.road||!Number.isInteger(data.state.lv)||data.report?.offline!==request.offline||
       !Number.isFinite(data.report.kills)||!Number.isFinite(data.report.delta)){
      fail();return;
    }
    stop();complete(data);
  };
  try {watch();worker.postMessage(request)}
  catch {stop();return null}
  return stop;
}
