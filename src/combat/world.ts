import {raidFormat} from './raid-format';
import {legacyBalance,type Match} from '../affinity/model';

// Indexed by realm, shared by first-clear migration, rewards and the forge.
// Boss IDs are historical (7 belongs to the expedition, 8 is the wolf).
export const worldIds=[8,0,1,2,3,4,5,6];
export const victoryId=(id:number)=>id===8?7:id;
export const bossLevel=(id:number)=>id===8?9:18+id*9;
const force=[58,64,63,74,77,84,94,0,44];
const attackRaise=[8,12,12,12,4,10,20,0,8];
export const previousWorldPower=(id:number)=>Math.round(1.099**bossLevel(id)*force[id]!);
export const v64WorldPower=(id:number)=>Math.round(previousWorldPower(id)*(1+attackRaise[id]!/100));
export const v65WorldPower=(id:number)=>id===6?Math.round(1.099**bossLevel(id)*209):v64WorldPower(id);
export const v74WorldPower=(id:number)=>Math.round(v65WorldPower(id)*115/100);
export const worldPower=(id:number)=>Math.round(v74WorldPower(id)*1.25);
// Don't let an attack buff raise the defense used by the hero's attack.
export const worldDefense=(id:number)=>Math.round(v74WorldPower(id)*.9);
export const stageRaise=(reached:number,m?:Match)=>reached>=2?(legacyBalance(m)?50:55):reached===1?25:0;

export const firstOre=8;
export const rewardSteps=[0,10,25,50,75,100];
export const stoneRates=[200,400,700,1100,1600,2400,3600,5000];
// Integer comparisons keep exact breakpoints, even after a boss heals.
export function worldLoot(id:number,damage:number,max:number,won=false,first=false){
  const index=worldIds.indexOf(id);
  const dealt=Math.min(damage,max);
  if(index<0||!(dealt>0))return {index,units:0,ore:0,stones:0,iron:0,medals:0,shards:0,feathers:0,affinity:0,first:false};
  const units=won?8:rewardSteps.filter(n=>dealt*100>=n*max).length;
  const bonus=won&&first,wolf=id===8;
  return {index,units,ore:units+(bonus?firstOre:0),stones:units*stoneRates[index]!,iron:units*(index+1),
    medals:2*(1+Math.floor(dealt*(wolf?2:4*(id+1))/max))+(bonus?5:0),
    shards:Math.floor(dealt*(wolf?2:4)/max)+(units>=4?2:units>=2?1:0)+(bonus&&!wolf?3:0),
    feathers:won?1:0,affinity:won?10:2,first:bonus};
}

// Older records may contain a normal or extreme encounter already in progress.
export const healthScale=[1,3,4];
export const trialLevel=1;
// Fixed per boss, indexed by the original boss id. The expedition lion
// is not a world boss. Neither team size nor player power enters this table.
const fortitude=[2.1,3.4,3.9,5.7,5.1,7.25,9.8,0,2.45];
export function previousWorldHP(id:number){
  const base=Math.round(1.099**bossLevel(id)*(id===8?1180:1580+id*75));
  return Math.round(base*healthScale[trialLevel]!*fortitude[id]!);
}
// Independent encounter budgets. Never scale with party size or player stats.
const vitality=[3.1,4.4,3.65,4.1,3.7,4.5,4.1,1,2.4];
export const v65WorldHP=(id:number)=>Math.round(previousWorldHP(id)*vitality[id]!);
// New world fights only. Xuanwu's recurring shield scales with its maximum HP.
export const worldRounds=raidFormat.rounds;
const healthPercent=[180,190,205,195,125,195,190,100,220];
export const worldHP=(id:number)=>Math.round(v65WorldHP(id)*healthPercent[id]!/100);
