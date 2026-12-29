import type {Match} from '../affinity/model';
import {validWorldLegend} from './world-patterns';
import {singleRaid,raidFormat} from './raid';

export function bossTell(m:Match) {
  if(m.legend)return singleRaid(m)?.tell(m);
}
export function bossGuide(kind:number,id:number,m?:Match){
  return singleRaid({kind,target:id})?.guide(id,m)??'';
}
// A missing record identifies an old, already-open encounter. Never retrofit a
// new mechanic into it on load. Action views and display speed are transient.
export function validLegend(m:Match){
  const a=m.legend;
  if(a===undefined)return true;
  const boss=singleRaid(m);
  if(!a||typeof a!=='object'||Array.isArray(a)||m.rules!==raidFormat.rules||!boss||
      !m.bossState?.initiative||m.cap!==raidFormat.rounds||
      a.kind!==boss.legendId||Object.keys(a).length!==(a.half===undefined?4:5)+(a.omens?1:0))return false;
  if(a.half!==undefined&&(m.oath!==undefined||!Number.isSafeInteger(a.half)||a.half<0||a.half>m.turn||
      a.half>0&&(m.teamDamage??0)*2<m.max))return false;
  const counters=[a.stack,a.phase,a.aux];
  if(counters.some(n=>!Number.isSafeInteger(n)||n<0||(!m.turn&&n!==0)))return false;
  // Hunt-specific bounds, shield size and locks are checked in validHuntFight.
  return boss.family==='star'||validWorldLegend(m);
}
