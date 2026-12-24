// V20.98 import only. No live fight creates or advances these counters.
import type {Match} from '../affinity/model';
import {validStarOath,starLimitTurn} from './star-oath';
import {validWorldOath,worldLimitTurn} from './world-oath';
export const openingLimit=(kind:number,id:number)=>kind===4?starLimitTurn(id):worldLimitTurn(id);
export function validOath(m:Match){
  const o=m.oath;
  if(o===undefined)return true;
  if(!m.legend||!o||typeof o!=='object'||Array.isArray(o)||
     Object.keys(o).some(k=>!['phase','start','score','aux','race'].includes(k))||
     [o.phase,o.start,o.score,o.aux].some(n=>!Number.isSafeInteger(n)||n<0||n>65535)||
     o.phase>3||o.race!==undefined&&o.race!==true)return false;
  if(m.kind===0&&!validWorldOath(m))return false;
  if(m.kind===4&&!validStarOath(m))return false;
  if(!o.phase)return !(o.start||o.score||o.aux||o.race);
  if(!o.start||o.start>m.turn||o.start>openingLimit(m.kind,m.target))return false;
  const elapsed=m.turn-o.start;
  if(o.race&&(o.phase!==2||elapsed>2||m.hp||m.status!==1))return false;
  if(o.phase===1)return m.hp>0&&(!elapsed?!o.score&&!o.aux&&m.hp*2<=m.max:true)&&
    (m.status===2?elapsed<=2&&!m.team.some(u=>u.hp):!m.status&&elapsed<2);
  if(o.phase===3)return elapsed===2&&m.status===2&&m.hp>0&&m.team.some(u=>u.hp)&&!m.first;
  return elapsed>=1;
}
