import type {Match} from '../affinity/model';
const deadlines=[2,4,4,7,3,9,10,0,2];
export const worldLimitTurn=(id:number)=>deadlines[id]??0;

// The race path records a kill before the counter was complete. Only a
// successful counter can persist a completed score or an alternate clear.
export function validWorldOath(m:Match){
  const o=m.oath;
  if(!o)return true;
  const {score:s,aux:a}=o;
  const success=o.phase===2&&!o.race;
  switch(m.target){
    case 2:return !a&&s===Number(success);
    case 0:return s<=3&&a<=2&&(s===3||a===2)===success;
    case 8:case 1:return !a&&s<=2&&(s===2)===success;
    case 3:return !a&&s<=3&&(s===3)===success;
    case 4:return !a&&s<=10&&(s===10)===success;
    case 5:return s<=3&&a<=2&&a<=m.turn-o.start&&(s===3||a===2)===success;
    case 6:return a<=15&&s<=3&&s===[1,2,4,8].filter(bit=>a&bit).length&&(s===3)===success;
    default:return false;
  }
}
