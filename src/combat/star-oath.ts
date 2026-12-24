import type {Match} from '../affinity/model';
import {week} from './formation';
import {initiative} from './initiative';
import {stars} from './hunt';
const variant=(m:Match)=>m.when!==undefined&&week(m.when)%2===1;
export const starLimitTurn=(_id:number)=>4;
// Gold scales reserve bits 1–4 for companions who landed a basic after
// the boss in the first round. The hero, slot zero, is never a substitute.
const brokenScale=1,followed=32,eligible=30;
// Store one bit per slot and attack type. Combos cannot copy an ally.
const mirrorWidth=5,mirrorSlots=31;
function cleared(m:Match,v:boolean){
  const {score:s,aux:a}=m.oath!;
  switch(m.target){
    case 0:return v?!!a:s===15;
    case 1:return !!(a&(brokenScale|followed))||s===(v?100:1);
    case 2:return !!a||s===3;
    case 3:return v?s===2||a===3:!!a;
    case 4:return !!s;
    case 5:return v?!!a:a===1&&s===2;
    case 6:return !!a||s===(v?2:3);
    default:return false;
  }
}
// The shared validator checks the phase, timer, primitive types and race
// outcome. Here the saved counter must agree with the actual winning path.
export function validStarOath(m:Match){
  const o=m.oath;
  if(!o)return true;
  const {score:s,aux:a}=o,v=variant(m);
  if(cleared(m,v)!==(o.phase===2&&!o.race))return false;
  const elapsed=m.turn-o.start;
  const trial=Math.floor((o.start+Math.min(2,elapsed))/3)>Math.floor(o.start/3);
  switch(m.target){
    case 0:{
      if(!v)return s<=15&&!a;
      const basic=s&mirrorSlots,cast=s>>mirrorWidth;
      return !(basic&cast)&&!((basic|cast)>>m.team.length)&&
        (!a||elapsed>=2&&!(a&(a-1))&&!!(s&a));
    }
    case 1:{
      if(!v)return a<=Number(trial)&&s<=1&&(!s||m.team.some(u=>initiative(u.id)>=stars[1].speed));
      if(s>100||a>63||a&brokenScale&&!trial)return false;
      const slots=a&eligible;
      if(a&followed&&(!slots||elapsed<2))return false;
      if(slots>>m.team.length)return false;
      return m.team.every((u,i)=>!(slots&(1<<i))||initiative(u.id)<stars[1].speed);
    }
    case 2:return s<=(v?0:3)&&a<=1&&!(a&&s===3);
    case 3:return v?a<=3&&s<=2&&!(a===3&&s===2):
      s<=3&&(!a||a<=2&&elapsed>=2&&!!(s&a));
    case 4:return s<=2&&(a>>m.team.length)===0&&(s!==1||trial)&&(s!==2||!!a&&elapsed>=2);
    case 5:return v?s===0&&a<=3:a<=1&&s<=2;
    case 6:return a<=(v?2:1)&&s<=(v?2:3);
    default:return false;
  }
}
