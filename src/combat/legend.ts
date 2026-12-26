import type {Match} from '../affinity/model';
import {worldGuide,worldTell,validWorldLegend} from './world-patterns';
import {starGuide,starTell,huntRounds} from './hunt';
import {worldRounds} from '../affinity/party';

export function bossTell(m:Match) {
  if(!m.legend)return;
  return m.kind===4?starTell(m):worldTell(m);
}
export function bossGuide(kind:number,id:number,m?:Match){
  return kind===4?starGuide(id,m):kind===0?worldGuide(id,m):'';
}
// A missing record identifies an old, already-open encounter. Never retrofit a
// new mechanic into it on load. Action views and display speed are transient.
export function validLegend(m:Match){
  const a=m.legend;
  if(a===undefined)return true;
  const star=m.kind===4;
  if(!a||typeof a!=='object'||Array.isArray(a)||m.rules!==75||m.formation!==undefined||
      !m.bossState?.initiative||(!star&&m.kind!==0)||m.cap!==(star?huntRounds:worldRounds)||
      a.kind!==m.target+(star?10:0)||Object.keys(a).length!==(a.half===undefined?4:5)+(a.omens?1:0))return false;
  if(a.half!==undefined&&(m.oath!==undefined||!Number.isSafeInteger(a.half)||a.half<0||a.half>m.turn||
      a.half>0&&(m.teamDamage??0)*2<m.max))return false;
  const counters=[a.stack,a.phase,a.aux];
  if(counters.some(n=>!Number.isSafeInteger(n)||n<0||(!m.turn&&n!==0)))return false;
  // Hunt-specific bounds, shield size and locks are checked in validHuntFight.
  return star||validWorldLegend(m);
}
