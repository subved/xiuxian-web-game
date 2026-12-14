const tiers = [
  {name:'省电',quality:0,fps:15,dpr:1,particles:.1,eco:true},
  {name:'流畅',quality:0,fps:30,dpr:1,particles:.4,eco:false},
  {name:'高清',quality:1,fps:60,dpr:1.5,particles:.75,eco:false},
  {name:'极致',quality:2,fps:60,dpr:2,particles:1,eco:false}
] as const;
const idleDelay = 5*60*1000;
interface Hints {hardwareConcurrency?:number; deviceMemory?:number; connection?:{saveData?:boolean}}
interface Choice {preset:number; fps:number; autoEco:boolean; shake:boolean}
export function recommend(device:Hints) {
  const cores=device.hardwareConcurrency||0, memory=device.deviceMemory||0;
  if(device.connection?.saveData || (memory&&memory<=3) || (cores&&cores<=4))return 1;
  if(cores>=8 && memory>=8)return 3;
  return 2;
}
export function createQuality(device:Hints, now:()=>number) {
  const base=recommend(device);
  let lastAction=now(), automatic=base, start=-1, frames=0, last=-1, slow=0;
  let seen=-2, lastCap=0;
  let cached: {tier:number; name:string; recommended:string; quality:number; fps:number; dpr:number; particles:number; eco:boolean; shake:boolean; idle:boolean} | undefined;
  function resetWindow(){start=last=-1;frames=slow=0}
  function input(){
    if(now()-lastAction>=idleDelay)resetWindow();
    lastAction=now();
  }
  function reset(){automatic=base;resetWindow()}
  // Measure displayed scene frames, ignoring the hidden tab, manual modes,
  // long pauses and intentional low-frequency rendering. Never poll the GPU.
  function sample(t:number,cap:number,enabled:boolean){
    if(!enabled||automatic<=1){resetWindow();return}
    if(start<0||t-last>650||lastCap!==cap){
      resetWindow();start=last=t;lastCap=cap;return;
    }
    last=t;frames++;
    if(t-start<3000)return;
    const fps=1000*frames/(t-start);
    slow=fps<cap*.72?slow+1:0;
    start=t;frames=0;
    if(slow>=2){automatic--;resetWindow()}
  }
  function current(o:Choice){
    if(seen!==o.preset){seen=o.preset;reset()}
    const idle=o.autoEco && now()-lastAction>=idleDelay;
    const tier=idle?0:o.preset===-1?automatic:o.preset;
    const row=tiers[tier]||tiers[1];
    const fps=Math.min(row.fps,o.fps),shake=o.shake&&tier>=2,recommended=tiers[automatic]!.name;
    if(!cached||cached.tier!==tier||cached.idle!==idle||cached.fps!==fps||
        cached.shake!==shake||cached.recommended!==recommended)
      cached={...row,tier,idle,recommended,fps,shake};
    return cached;
  }
  return {input,reset,sample,current};
}
