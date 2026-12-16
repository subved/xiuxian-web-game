// Use the same browser cache entry from the main game, trial and lab.
export function loadEngine(base:string){
  return new Promise<void>((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=base+'pixi/engine.js?v=v20.38';
    const timer=setTimeout(()=>finish(false),12000);
    const finish=(ok:boolean)=>{
      clearTimeout(timer);script.remove();script.onload=script.onerror=null;
      if(ok)resolve();else reject(Error('Asset unavailable'));
    };
    script.onload=()=>finish(true);script.onerror=()=>finish(false);
    document.head.append(script);
  });
}
