import type {Interval, Request, Reply, State, Summary} from './protocol';
interface World {
  settlement(state:State, now:number, rng:()=>number, options:Interval, batch:number):
    Generator<number,Summary,unknown>
}
const scope=globalThis as unknown as {
  importScripts(...urls:string[]):void;
  Yun:World;
  postMessage(reply:Reply):void;
  onmessage:(e:MessageEvent<Request>)=>void;
};
// Reuse the same versioned scripts as the foreground. postMessage clones the save.
scope.importScripts('treasures.js?v=v20.182','temper.js?v=v20.182','stone-collection.js?v=v20.182','paths.js?v=v20.182','road.js?v=v20.182','dungeon.js?v=v20.182','bonds.js?v=v20.182','wild-combat.js?v=v20.182','wild.js?v=v20.182','furnace.js?v=v20.182','duo-training.js?v=v20.182','duo-atlas.js?v=v20.182','duo.js?v=v20.182','duo-stories.js?v=v20.182','duo-events.js?v=v20.182','caravan.js?v=v20.182','world.js?v=v20.182');
scope.onmessage=({data})=>{
  try {
    const {state,now,offline}=data;
    const turns=scope.Yun.settlement(state,now,Math.random,{now,offline},2048);
    let next=turns.next(), last=-1;
    while(!next.done){
      const pct=Math.floor(next.value*100);
      if(pct!==last){scope.postMessage({type:'progress',ratio:next.value});last=pct}
      next=turns.next();
    }
    scope.postMessage({type:'done',state,report:next.value});
  } catch {
    scope.postMessage({type:'error'});
  }
};
