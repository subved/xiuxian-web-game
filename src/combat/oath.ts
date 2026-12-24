import type {Match} from '../affinity/model';
import {validStarOath,starOath,starLimitTurn,starOathInfo} from './star-oath';
import {validWorldOath,worldOath,worldLimitTurn,worldOathInfo} from './world-oath';

export interface OathInfo {name:string;hint:string;value:string}
export interface OathEvent {
  kind:'ally'|'combo'|'boss'|'status'|'end';slot:number;cast:boolean;after:boolean;
  damage:number;heal:number;guard:number;shieldLoss:number;minionLoss:number;
  stopped:boolean;dot:boolean;
}
type Log=(line:string)=>void;
export const openingLimit=(kind:number,id:number)=>kind===4?starLimitTurn(id):worldLimitTurn(id);
export function oathInfo(m:Match){
  if(!m.oath||!m.legend)return;
  return {...(m.kind===4?starOathInfo(m):worldOathInfo(m)),limit:openingLimit(m.kind,m.target)};
}
export function oathGuide(kind:number,id:number,when?:number){
  if(!Number.isInteger(id)||id<0||!(kind===0&&(id<=6||id===8)||kind===4&&id<=6))return '';
  const mock={kind,target:id,when,oath:{phase:0,start:0,score:0,aux:0}} as Match;
  const info=kind===4?starOathInfo(mock):worldOathInfo(mock);
  return '速攻 · '+info.name+'　前 '+openingLimit(kind,id)+' 轮内，轮末气血不高于一半时触发。接下来两轮内'+info.hint.replace(/[。！]$/,'')+'，或抢先击败首领。否则首领遁走，按累计伤害结算。';
}
// Snapshots contain only observable progress. There is no loadout, character
// level, equipment tier or party-size gate, nor an RNG draw for a clear.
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
export function oathAction(m:Match,e:OathEvent,write:Log){
  if(!m.legend||m.oath?.phase!==1)return;
  const o=m.oath;
  (m.kind===4?starOath:worldOath)(m,e);
  if(o.phase===2)write('破阵成功 · '+oathInfo(m)!.name);
  else if(!m.hp){
    o.phase=2;o.race=true;
    write('抢先击破 · '+oathInfo(m)!.name);
  }
}
// Count direct actions once, including the leading combo and a separate
// status tick. No data is derived from animation playback or frame rate.
export function observeOath(m:Match,write:Log){
  if(!m.legend||m.oath?.phase!==1)return;
  let damage=m.teamDamage!,shield=m.shield,adds=m.minions;
  const healing=()=>m.team.reduce((v,u)=>v+u.healed,0);
  const guard=()=>m.team.reduce((v,u)=>v+u.guard,0);
  let prevHeal=healing(),prevGuard=guard();
  return (kind:OathEvent['kind'],slot=-1,cast=false,after=false,stopped=false,dot=false)=>{
    if(m.oath?.phase!==1)return;
    const h=healing(),g=guard();
    oathAction(m,{kind,slot,cast,after,damage:m.teamDamage!-damage,heal:h-prevHeal,
      guard:Math.max(0,g-prevGuard),shieldLoss:Math.max(0,shield-m.shield),
      minionLoss:Math.max(0,adds-m.minions),stopped,dot},write);
    damage=m.teamDamage!;prevHeal=h;prevGuard=g;shield=m.shield;adds=m.minions;
  };
}
export function endOath(m:Match,write:Log):boolean{
  const o=m.oath;
  if(!m.legend||!o||!m.hp||!m.team.some(u=>u.hp))return false;
  if(!o.phase&&m.turn<=openingLimit(m.kind,m.target)&&m.hp*2<=m.max){
    o.start=m.turn;o.phase=1;
    const f=oathInfo(m)!;
    write('速攻 · '+f.name+'，两轮内'+f.hint+'，或抢先击杀');
  }else if(o.phase===1){
    oathAction(m,{kind:'end',slot:-1,damage:0,cast:false,after:false,heal:0,guard:0,
      shieldLoss:0,minionLoss:0,stopped:false,dot:false},write);
    if(o.phase===1&&m.turn===o.start+2){
      o.phase=3;write(oathInfo(m)!.name+' · 未能破阵，首领遁走，按累计伤害结算');
      return true;
    }
  }
  return false;
}
