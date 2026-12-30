import {add,bit,bonds,bossDay,worldRemaining,worldLimit,type Character,type World,type Match,type Magic,type Unit} from './model';
import {recallWin} from './memories';
import {huntId,openHunt,settleHunt} from './hunts';
import {resolveRound,type RoundEvent} from '../combat/round';
import {raidFormat,raidFor,type RaidBoss,type RaidTarget} from '../combat/raid';
import {bossLevel,trialLevel,worldIds,worldLoot,victoryId,firstOre} from '../combat/world';

// Single-target admission and payouts. A multi-front defence instead passes
// its objective and one settlement callback to the same encounter clock.
interface Activity {
  lock:(s:Character,id:number,drill:boolean)=>string;
  enter:(G:World,s:Character,m:Match,boss:RaidBoss,drill:boolean)=>Pick<Match,'moves'|'hunt'>;
  omenVersion?:135;
  pay:(s:Character,m:Match)=>void;
}
const activities:Record<RaidBoss['family'],Activity>={
  world:{
    omenVersion:135,
    lock(s,id,drill){
      if(!drill&&!worldRemaining(s))return '今日世界首领次数已用完';
      return s.lv<bossLevel(id)?'需达到对应境界':'';
    },
    enter(G,s,m,boss,drill){
      m.difficulty=trialLevel;m.drill=drill;m.tally={uses:0,damage:0,blocked:0};
      if(!drill){
        const b=bonds(s);
        b.worldUsed=worldLimit-worldRemaining(s)+1;
        b.worldDay=m.when;
        G.Furnace?.challenge(s,boss.name);
      }
      return {moves:{reached:0,used:0,broken:0}};
    },
    pay:settleWorld
  },
  star:{
    lock(s,id,drill){
      if(s.lv<9)return '筑基期开放';
      return drill||id!==huntId(bossDay(s))?'仅可挑战今日星宿':'';
    },
    enter(_G,s){return {hunt:openHunt(s)}},
    pay:settleHunt
  }
};
export function raidLock(s:Character,boss:RaidBoss,drill:boolean){
  return activities[boss.family].lock(s,boss.id,drill)||
    (bonds(s).party.length<raidFormat.min-1?'至少邀请一名挚友上阵':'');
}
// The factory is also used when a party splits. Opening another front must
// never rebuild a participant, reroll a loadout or refresh a cooldown.
export function createMatch(s:Character,kind:number,target:number,team:Unit[],magic:Magic,pair=-1,ward=0):Match{
  const art=s.active[0]??-1;
  return {rules:65,magic,kind,target,when:bossDay(s),turn:0,cap:10,team,hp:0,max:0,power:0,
    shield:0,minions:0,poison:0,burn:0,charge:0,weaken:0,phase:0,logs:[],status:0,earned:0,first:false,
    auto:true,focus:0,tactic:0,pair,pet:magic.kit?.pet??0,artifact:s.paths.artifact,combo:false,
    art,mastery:art<0?0:s.known[art]!,ward,event:0};
}
export function openRaid(G:World,s:Character,m:Match,boss:RaidTarget,drill=false){
  m.rules=raidFormat.rules;m.cap=boss.cap;
  if(boss.family==='duo'){
    m.teamDamage=0;m.bossState={initiative:true};m.drill=true;
    return; // Per-station attributes and the win condition belong to the itinerary.
  }
  if(boss.family==='siege'){
    // The active wave/camp sets the HP budget. It has no single-boss
    // charge gates, personal challenge debit or daily damage reward.
    m.teamDamage=0;
    return;
  }
  const activity=activities[boss.family],counters=activity.enter(G,s,m,boss,drill);
  // Preserve the key order of historical JSON replays as well as the values.
  m.teamDamage=0;
  Object.assign(m,counters);
  m.bossState={initiative:true};
  const omens=activity.omenVersion?{version:activity.omenVersion,records:[]}:{records:[]};
  m.legend={kind:boss.legendId,stack:0,phase:0,aux:0,half:0,omens};
  const stats=boss.stats(m.hunt?.realm??0,m.cap);
  m.hp=m.max=stats.hp;m.power=stats.power;
}
export type Exchange=(front:Match)=>RoundEvent|undefined;
interface Battle {
  settle:()=>void;
  // A precomputed itinerary publishes its rounds without pausing for playback.
  drain?:boolean;
  capture?:boolean;
  publish?:(event:RoundEvent)=>void;
  // Multi-front objectives can replace targets and determine victory after
  // all exchanges and environmental effects have resolved, once per turn.
  objective?:(turn:number,exchange:Exchange)=>boolean;
}
// One clock and one terminal transition. A foreground duel commits one
// complete turn per call. A recorded defence drains the same clock at entry.
export function advanceRaid(G:World,s:Character,lead:Match,battle:Battle){
  if(lead.status||lead.turn>=lead.cap)return false;
  do{
    const t=lead.turn+1;
    const exchange:Exchange=front=>{
      if(front.turn>=t)throw new Error('同一战线不能在一轮内重复行动');
      front.turn=t-1;
      // Even an empty gate must receive the current wave and siege damage.
      if(battle.objective&&!front.team.some(u=>u.hp>0)){front.turn=t;return}
      if(front.teamDamage===undefined&&raidFor(front))front.teamDamage=damageTotal(front);
      return resolveRound(G,s,front,battle.capture??!!battle.publish);
    };
    const event=battle.objective?undefined:exchange(lead);
    const finished=battle.objective?battle.objective(t,exchange):event!.finished;
    if(lead.turn!==t)throw new Error('多人战斗缺少主战线回合');
    if(finished||t===lead.cap)battle.settle();
    else if(battle.objective)continue;
    if(event)battle.publish?.(event);
    if(!finished&&battle.drain&&t<lead.cap)continue;
    return true;
  }while(true);
}
// An old save records only its best health loss. Retain that as the
// opening balance; from then on count actual HP damage from all sources.
export const damageTotal=(m:Match)=>m.teamDamage??Math.max(m.peak??0,m.max-m.hp,Math.ceil(m.max*m.earned/4));
export const progress=(m:Match)=>Math.min(1,damageTotal(m)/m.max);
export function raidLoot(m:Match,first=m.first){
  return worldLoot(m.target,damageTotal(m),m.max,m.status===1,first);
}
export function prize(m:Match){
  if(m.drill)return 0;
  if(raidFor(m)?.family==='star')return m.huntPrize?.medals??0;
  if(m.kind!==0)return 1+m.earned;
  if(m.rules===75)return raidLoot(m).medals;
  if(m.teamDamage===undefined&&m.peak===undefined&&m.status)return 1+m.earned*(1+m.target)+(m.first?5:0);
  const count=m.target===8?2:4*(m.target+1);
  const total=damageTotal(m);
  return total>0?1+Math.floor(Math.min(total,m.max)*count/m.max)+(m.first?5:0):0;
}
function settleWorld(s:Character,m:Match){
  const b=bonds(s),win=m.status===1;
  b.worldLesson=true;
  m.earned=Math.floor((m.target===8?2:4)*Math.min(m.max,m.teamDamage!)/m.max);
  if(m.drill||!m.teamDamage)return;
  recallWin(s,m);
  if(win&&m.target===8)b.wolfBest=Math.min(b.wolfBest||m.cap,m.turn);
  else if(win&&m.difficulty){
    const times=b.honors??(b.honors=Array(14).fill(0));
    const id=7*(m.difficulty-1)+m.target;
    times[id]=Math.min(times[id]||m.cap,m.turn);
  }
  if(win){
    m.first=!bit(b.victories,victoryId(m.target));b.victories|=1<<victoryId(m.target);b.worldWins++;
    b.gifts[8]!++;
    // Preserve pre-upgrade settlement for an already paid fight. If it awards
    // a new title, it also earns the same one-time ore as a migrated title.
    if(m.rules!==75&&m.first){
      if(m.target!==8)b.shards+=3;
      b.ores[worldIds.indexOf(m.target)]!+=firstOre;
    }
  }
  if(m.rules===75){
    const loot=raidLoot(m);
    b.ores[loot.index]!+=loot.ore;s.stones+=loot.stones;s.paths.iron+=loot.iron;
    b.medals+=loot.medals;b.shards+=loot.shards;
  }else{b.medals+=prize(m);b.shards+=m.earned}
  for(const u of m.team.slice(1))add(b.people[u.id]!,win?10:2);
}
// Called exactly once by the terminal round, never by the report or animation.
export function settleRaid(s:Character,m:Match,boss:RaidBoss){
  m.teamDamage=damageTotal(m);
  activities[boss.family].pay(s,m);
}
