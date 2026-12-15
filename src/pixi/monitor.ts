import type {Frame} from './model';
import type {Mode} from './meter';
type Battery={level:number;charging:boolean};
type Phone=Navigator&{getBattery?:()=>Promise<Battery>};
const mib=(bytes:number)=>+(bytes/1048576).toFixed(2);
const heap=()=>(performance as Performance&{memory?:{usedJSHeapSize:number}}).memory?.usedJSHeapSize;
type Row={name:string;count:number;slow:number;sum:number;bins:Uint32Array;tex:number;heap:number;lastHeap:number;firstHeap:number};
const keys=['秘境','首领','游历','大比','切磋','试阵'] as const;

// A fixed-size histogram per scene. No per-frame history or polling in normal play.
export function monitor(){
  let active=false,prev=-1,previous='',began=0,ended=0,generation=0;
  let battery:Battery|undefined,level:number|undefined,charging=false;
  const stats=new Map<string,Row>();
  function pause(){prev=-1}
  function start(){
    const session=++generation;
    active=true;pause();stats.clear();began=performance.now();ended=0;
    level=undefined;battery=undefined;charging=false;
    if(typeof navigator==='undefined')return;
    try{
      (navigator as Phone).getBattery?.().then(b=>{
        if(session!==generation||!active)return;
        battery=b;level=b.level;charging=b.charging;
      }).catch(()=>{});
    }catch{/* Battery status is optional. */}
  }
  function stop(){
    if(!active)return;
    active=false;ended=performance.now();pause();
    if(battery)battery={level:battery.level,charging:battery.charging};
  }
  function tick(f:Frame,mode:Mode,speed:number,bytes:()=>number){
    if(!active)return;
    const now=f.now,dt=now-prev;
    const scene=f.scene||'秘境';
    if(!(keys as readonly string[]).includes(scene)){pause();return}
    const name=scene+' · '+(mode==='pixi'?'PixiJS':'Canvas')+' · '+(f.party?speed>1?'快进':'常速':speed+' 倍')+' · '+f.settings.name+' '+f.settings.fps;
    if(prev<0||dt>1500||dt<=0||previous!==name){prev=now;previous=name;return}
    prev=now;
    let r=stats.get(name);
    if(!r){
      r={name,count:0,slow:0,sum:0,bins:new Uint32Array(1501),tex:0,heap:0,lastHeap:0,firstHeap:0};
      stats.set(name,r);
    }
    if(r.count%30===0){
      if(battery?.charging)charging=true;
      r.tex=Math.max(r.tex,bytes());r.lastHeap=heap()||0;r.heap=Math.max(r.heap,r.lastHeap);
      if(!r.firstHeap)r.firstHeap=r.lastHeap;
    }
    r.count++;r.sum+=dt;if(dt>50)r.slow++;
    const bin=Math.round(dt);r.bins[bin]=r.bins[bin]!+1;
  }
  function read(){
    const rows=Array.from(stats.values(),r=>{
      let target=Math.ceil(.95*r.count),p95=0;
      while(p95<1500&&(target-=r.bins[p95]!)>0)p95++;
      return {name:r.name,seconds:Math.round(r.sum/1000),fps:+(1000*r.count/r.sum).toFixed(1),p95,
        slow:+(100*r.slow/r.count).toFixed(1),textures:mib(r.tex),heap:mib(r.heap),initial:mib(r.firstHeap),latest:mib(r.lastHeap)};
    });
    const power=level===undefined||!battery?'浏览器未提供电量':charging||battery.charging?'充电期间不计电量差':
       Math.round(level*100)+'% → '+Math.round(battery.level*100)+'%';
    return {active,rows,power,seconds:active||ended?Math.round(((active?performance.now():ended)-began)/1000):0};
  }
  return {start,stop,read,pause,tick};
}
