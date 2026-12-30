import type {Match} from '../affinity/model';
import {voyageTargets,type VoyageTarget} from './duo-catalog';
import {bosses} from './catalog';
import {siegeTargets,type SiegeEnemy} from './siege-catalog';
import {bossInitiative,orderBySpeed,initiative} from './initiative';
import {worldIds,worldHP,worldPower,worldDefense} from './world';
import {worldGuide,worldTell,worldContact} from './world-patterns';
import {startWatch,observeAction,finishWatch,trialsFor,breakName,signatureBreak} from './world-break';
import {stars,starGuide,starTell,starHit,huntStats,huntPressure,huntRounds,huntCheck,endHuntRound,type HuntCheck} from './hunt';
import {raidFormat} from './raid-format';
export {raidFormat};

// A saved battle contains only its existing kind, target and counters. Resolve
// the same definition for the lobby, restored round, action replay and report.
type Log=(line:string)=>void;
interface Mechanics {
  family:'world'|'star';order:'speed';cap:number;
  kind:number;tab:string;page:number;title:string;planBit:number;
  guide:(id:number,m?:Match)=>string;
  tell:(m:Match)=>ReturnType<typeof starTell>;
  pressure:(m:Match)=>number;
  openRound:(m:Match,log:Log)=>HuntCheck|undefined;
  contact:(m:Match,cast:boolean,damage:number,late:boolean,dot:boolean,check:HuntCheck|undefined,log:Log)=>void;
  afterActions?:(m:Match,history:{healed:number}[],before:number,stop:boolean,log:Log)=>void;
  closeRound?:(m:Match,check:HuntCheck|undefined,finished:boolean,log:Log)=>void;
}
export interface RaidBoss extends Mechanics {
  id:number;name:string;speed:number;legendId:number;
  stats:(realm:number,cap?:number)=>{hp:number;power:number;def:number};
}
const world:Mechanics={
  family:'world',order:'speed',cap:raidFormat.rounds,kind:0,tab:'boss',page:4,title:'万界会猎',planBit:1,
  guide:worldGuide,tell:worldTell,
  pressure:m=>m.rules===undefined?0:m.turn>=11?30:m.turn>=6?15:0,
  openRound(m){startWatch(m);return undefined},
  contact(m,cast,dealt,_late,_dot,_check,log){
    observeAction(m,cast,dealt);
    if(dealt&&m.legend)worldContact(m,cast,log);
  },
  afterActions(m,history,before,stop,log){
    if(!m.legend?.omens)return;
    finishWatch(m,history,before,stop);
    const t=m.turn;
    if(trialsFor(m).some(r=>r===t+3)&&m.hp&&m.team.some(u=>u.hp))
      log(breakName(m)+'蓄势 · 第 '+(t+1)+' 至 '+(t+2)+' 轮破招，第 '+(t+3)+' 轮未破'+(signatureBreak(m)?'发动专属技能':'全队重击'));
  }
};
const star:Mechanics={
  family:'star',order:'speed',cap:raidFormat.rounds,kind:4,tab:'hunt',page:8,title:'七宿悬赏',planBit:2,
  guide:starGuide,tell:starTell,
  pressure:m=>m.cap===huntRounds?huntPressure(m.turn,m.hp,m.max,m):0,
  openRound(m,log){
    if(m.cap===huntRounds&&(m.turn===11||m.turn===21))log('星宿怒意 · 轮次增攻 +'+huntPressure(m.turn)+'%');
    return huntCheck(m);
  },
  contact(m,cast,dealt,late,dot,check){
    if(!dealt)return;
    if(dot&&m.target===6&&m.legend)m.legend.aux=1;
    if(!check)return;
    starHit(m,check,late,cast,dealt);
    if(late)check.late=true;else check.early=true;
    if(dot)check.dot=true;
  },
  closeRound:endHuntRound
};
// Register bosses here, never in a second turn loop or a separate renderer.
// IDs are scoped by activity. World ID 7 belongs to a retired expedition.
export type RaidTarget=Readonly<RaidBoss>|SiegeEnemy|VoyageTarget;
export const raidRoster:readonly RaidTarget[]=Object.freeze([
  ...worldIds.map(id=>{
    const stats=Object.freeze({hp:worldHP(id),power:worldPower(id),def:worldDefense(id)});
    return Object.freeze({...world,id,name:bosses[id]![0],speed:bossInitiative(id),legendId:id,stats:()=>stats});
  }),
  ...stars.map((entry,id)=>Object.freeze({...star,id,name:entry.name,speed:entry.speed,legendId:10+id,
    stats:(realm:number,cap?:number)=>huntStats(realm,id,cap)})),
  ...siegeTargets,...voyageTargets
]);
const registry=new Map<number,{planBit:number;byId:Map<number,RaidTarget>}>();
for(const boss of raidRoster){
  const group=registry.get(boss.kind)??{planBit:boss.planBit,byId:new Map<number,RaidTarget>()};
  if(group.byId.has(boss.id)||group.planBit!==boss.planBit)throw new Error('多人首领编号或布阵配置冲突');
  group.byId.set(boss.id,boss);
  registry.set(boss.kind,group);
}
export const raidBoss=(kind:number,id:number)=>registry.get(kind)?.byId.get(id);
export const raidPlanBit=(kind:number)=>registry.get(kind)?.planBit??0;
type Encounter=Pick<Match,'kind'|'target'|'formation'|'rules'>;
// The tower reuses world IDs, but never raid rules or raid rewards.
export const raidFor=(m?:Encounter|null)=>m&&m.formation===undefined?raidBoss(m.kind,m.target):undefined;
// Only a single-target raid is stored in bonds.raid. Never accept a forged
// camp/commander as a paid fight or reconstruct a wall from a single lane.
export function singleRaid(m?:Encounter|null){
  const target=raidFor(m);
  return target?.family==='siege'||target?.family==='duo'?undefined:target;
}
export const raidStage=(m?:Encounter|null)=>!!raidFor(m)&&(m?.rules===74||m?.rules===raidFormat.rules);
export function raidOrder(kind:number,id:number,ids:number[]){
  const boss=raidBoss(kind,id);
  if(!boss)return [];
  if(boss.order==='speed')return orderBySpeed(boss.speed,ids);
  // Sortie first, then defenders. Within a front use the original seats.
  // Its enemy acts after status damage, just as in historical wall reports.
  return [...ids.map((id,slot)=>({slot,speed:initiative(id)})),{slot:-1,speed:0}];
}
// Playback may advance one action or seek straight to the saved clock.
// Reading a timeline never mutates combat state or commits a reward.
export function raidTimeline<T>(steps:readonly T[],index=0){
  return {
    get index(){return index},
    get current(){return steps[index]},
    get last(){return index===steps.length-1},
    seek(to=index+1){index=to;return steps[index]}
  };
}
// Compatibility for existing simulations and older clients.
export const worldOrder=(id:number,ids:number[])=>raidOrder(world.kind,id,ids);
export const huntOrder=(id:number,ids:number[])=>raidOrder(star.kind,id,ids);
