import {roster} from '../affinity/roster';
import type {Match} from '../affinity/model';

// Never sort the formation itself. Locks, counters and the hero's book use
// formation slots, even if the first actor is a companion or the enemy.
const byRole=[110,85,95,125,115,108,103,106] as const;
const byBoss=[96,98,105,99,90,108,100,0,97] as const;
export const initiative=(id:number)=>id<0?100:byRole[roster[id]!.role]!;
export const bossInitiative=(target:number)=>byBoss[target]!;
export function worldOrder(target:number,ids:number[]){
  return orderBySpeed(bossInitiative(target),ids);
}
export function orderBySpeed(speed:number,ids:number[]){
  const seats=ids.map((id,slot)=>({slot,speed:initiative(id)}));
  seats.push({slot:-1,speed});
  return seats.sort((a,b)=>b.speed-a.speed||(a.slot<0?ids.length:a.slot)-(b.slot<0?ids.length:b.slot));
}
export const ordered=(m:Match)=>m.rules===75&&m.bossState?.initiative===true;
