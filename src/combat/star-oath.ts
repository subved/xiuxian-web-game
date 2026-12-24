import type {Match} from '../affinity/model';
import {week} from './formation';
import {initiative} from './initiative';
import {stars} from './hunt';
import type {OathEvent,OathInfo} from './oath';

// Use the hunt's own Beijing-week rotation. Keep both alternatives visible
// in an undated preview, and lock the practical counter to the opening day.
const variant=(m:Match)=>m.when!==undefined&&week(m.when)%2===1;
export const starLimitTurn=(_id:number)=>4;
const guides=[
  ['四相月镜','前后手各以普攻和招式命中','同一人连续两轮都普攻或都施招命中'],
  ['金鳞脱壳','破盾或首轮先手普攻命中','破盾、单击10%或同一后手道友先普攻后施招'],
  ['引雷渡劫','封招或加盾三次','封招或发动合击'],
  ['日蚀回环','首轮施招次轮普攻命中，均先手或均后手','先手两招命中，或合击加后手一招'],
  ['三窟遁影','清空地影或同一人连续两轮普攻命中','清空地影或同一人首轮施招次轮普攻命中'],
  ['余火焚骨','加盾并有效治疗两次','封招、先手加盾或普攻加盾'],
  ['逆流潜踪','毒火持续伤害或后手普攻命中三次','毒火持续伤害、合击或先手普攻命中两次']
] as const;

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
export function starOath(m:Match,e:OathEvent){
  const o=m.oath!,v=variant(m),hit=e.kind==='ally'&&e.damage>0;
  switch(m.target){
    case 0:
      if(v&&hit){
        const bit=1<<(e.slot+(e.cast?mirrorWidth:0));
        if(m.turn===o.start+1)o.score|=bit;
        else if(o.score&bit)o.aux=bit;
      }else if(hit)o.score|=(e.after?4:1)*(e.cast?2:1);
      break;
    case 1:
      if(e.shieldLoss&&!m.shield)o.aux|=brokenScale;
      if(v&&hit&&e.slot>0&&e.after){
        const bit=1<<e.slot;
        if(m.turn===o.start+1&&!e.cast)o.aux|=bit;
        if(m.turn===o.start+2&&e.cast&&(o.aux&bit))o.aux|=followed;
      }
      if(v&&hit)o.score=Math.min(100,Math.max(o.score,Math.floor(e.damage*1000/m.max)));
      if(!v&&hit&&!e.cast&&!e.after&&m.turn===o.start+1)o.score=1;
      break;
    case 2:
      if(e.stopped||v&&e.kind==='combo')o.aux=1;
      if(!v&&e.guard)o.score++;
      break;
    case 3:
      if(v){
        if(hit&&e.cast){
          if(!e.after)o.score++;
          else o.aux|=2;
        }
        if(e.kind==='combo')o.aux|=1;
      }else if(hit){
        const side=e.after?2:1;
        if(m.turn===o.start+1&&e.cast)o.score|=side;
        if(m.turn===o.start+2&&!e.cast&&(o.score&side))o.aux=side;
      }
      break;
    case 4:
      // The follower's position in the formation, not action order, must
      // match between rounds. A combo or an add-only hit cannot impersonate it.
      if(e.minionLoss&&!m.minions)o.score=1;
      else if(hit){
        const bit=1<<e.slot;
        if(m.turn===o.start+1){if(e.cast===v)o.aux|=bit}
        else if(!e.cast&&(o.aux&bit))o.score=2;
      }
      break;
    case 5:
      if(v){
        if(e.stopped)o.aux=1;
        else if(e.guard&&e.kind==='ally'&&(!e.after||!e.cast))o.aux=e.after?3:2;
      }else{
        if(e.guard)o.aux=1;
        if(e.heal)o.score=Math.min(2,o.score+1);
      }
      break;
    case 6:
      if(hit&&!e.cast&&e.after!==v)o.score++;
      if(e.dot&&e.damage)o.aux=1;
      if(v&&e.kind==='combo')o.aux=2;
      break;
  }
  if(cleared(m,v))o.phase=2;
}
export function starOathInfo(m:Match):OathInfo{
  const {score:s,aux:a}=m.oath!,v=variant(m);
  const [name,base,alt]=guides[m.target]!;
  const hint=m.when===undefined?'常规周'+base+'。变招周'+alt:v?alt:base;
  const cue=(value:string)=>({name,hint,value});
  const half=(mask:number)=>['空','普','招','齐'][mask&3];
  switch(m.target){
    case 0:return cue(v?(a?(a&mirrorSlots?'普攻映照':'招式映照'):s?'待同人复现':'待首轮命中'):
      '前'+half(s)+'后'+half(s>>2));
    case 1:return cue(a&brokenScale?'已破盾':a&followed?'接招成功':!v?(s?'抢先命中':'待破鳞'):
      s===100?'单击10%':a?'待同人施招':'单击'+s/10+'%');
    case 2:return cue(a?(v?'已化雷':'已封招'):v?'封招或合击':'加盾'+s+'/3');
    case 3:return cue(v?'先'+s+'/2'+(a&1?'合':'')+(a&2?'后':''):
      a?(a===1?'先手追上':'后手追上'):['待首轮施招','待先手普攻','待后手普攻','待普攻'][s]!);
    case 4:return cue(s===1?'影已清':s===2?'已追击':a?'待同人普攻':'待清影');
    case 5:return cue(v?['待封招或加盾','已封招','先手加盾','普攻加盾'][a]!:'盾'+a+'/1疗'+s+'/2');
    default:return cue(a===2?'已合击':a?'水痕已显':(v?'先普':'后普')+s+'/'+(v?2:3));
  }
}
