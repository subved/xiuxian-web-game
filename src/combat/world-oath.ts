import type {Match} from '../affinity/model';
import type {OathEvent,OathInfo} from './oath';

// A two-round response starts only after reaching half health at the end
// of an early round. These windows are fixed for each boss, even in drills.
const deadlines=[2,4,4,7,3,9,10,0,2];
export const worldLimitTurn=(id:number)=>deadlines[id]??0;

export function worldOathInfo(m:Match):OathInfo{
  const {score:s,aux:a}=m.oath!;
  const cue=(name:string,hint:string,value:string)=>({name,hint,value});
  switch(m.target){
    case 8:return cue('血月狼群','用两次行动有效治疗或加盾','救援 '+s+'/2');
    case 0:return cue('万木归根','削根两次（含合击）或道友招式命中本体三次','根'+a+'/2招'+s+'/3');
    case 1:return cue('寒渊冰镜','后手命中或打断，合计两次','冰镜 '+s+'/2');
    case 2:return cue('焚天劫火','封招、打断、抵消天威或零羽涅槃',s?'已熄火':'待熄火');
    case 3:return cue('黄泉渡魂','有效治疗一次，另需毒火持续伤害或打断',['待治疗和反制','待治疗','待毒火或打断','已渡魂'][s]!);
    case 4:return cue('裂岳天门','单击削去气血上限的 10%，破盾伤害也计入',s>=10?'已碎山':'最高 '+s+'%');
    case 5:return cue('时光倒流','合击和打断各一次，或主角连续两轮施招命中',
      a===2?'连招完成':s===3?'合击和打断完成':(s===1?'待打断':'待合击')+'·招'+a+'/2');
    case 6:return cue('四象雷劫','普攻、招式、合击、打断完成三种',s+'/3 '+['普','招','合','断'].filter((_,i)=>a&(1<<i)).join(''));
    default:return cue('','','');
  }
}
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
export function worldOath(m:Match,e:OathEvent){
  const o=m.oath!;
  const hit=e.kind==='ally'&&e.damage>0;
  switch(m.target){
    case 8:
      // One action helping several allies still counts as one rescue.
      if(e.heal>0||e.guard>0)o.score++;
      if(o.score===2)o.phase=2;
      break;
    case 0:
      // A combo also damages roots. Count the action, not roots destroyed.
      if(e.minionLoss>0)o.aux++;
      if(hit&&e.slot>0&&e.cast)o.score++;
      if(o.aux===2||o.score>=3)o.phase=2;
      break;
    case 1:
      if(hit&&e.after||e.stopped)o.score++;
      if(o.score>=2)o.phase=2;
      break;
    case 2:
      if(e.stopped||m.legend?.phase===2&&!m.legend.stack){o.score=1;o.phase=2}
      break;
    case 3:
      if(e.dot&&e.damage>0||e.stopped)o.score|=1;
      if(e.heal>0)o.score|=2;
      if(o.score===3)o.phase=2;
      break;
    case 4:
      if(e.kind==='ally'||e.kind==='combo'){
        // Combine the shield portion with the overflow of this same attack.
        const pct=Math.floor(100*(e.damage+e.shieldLoss)/m.max);
        o.score=Math.min(10,Math.max(o.score,pct));
        if(o.score>=10)o.phase=2;
      }
      break;
    case 5:
      if(e.kind==='combo'&&e.damage>0)o.score|=1;
      if(e.stopped)o.score|=2;
      if(hit&&!e.slot&&e.cast)o.aux++;
      if(o.score===3||o.aux===2)o.phase=2;
      break;
    case 6:{
      // Distinct actions, not hits. A combo can both connect and cancel
      // a telegraph; credit the latter only when the boss actually acts.
      const bit=hit?(e.cast?2:1):e.kind==='combo'&&e.damage>0?4:e.stopped?8:0;
      if(bit&&!(o.aux&bit)){o.aux|=bit;o.score++}
      if(o.score>=3)o.phase=2;
      break;
    }
  }
}
