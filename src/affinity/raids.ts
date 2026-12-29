import {add,bit,bonds,bossDay,worldRemaining,worldLimit,type Character,type World,type Match} from './model';
import {recallWin} from './memories';
import {huntId,openHunt,settleHunt} from './hunts';
import {raidFormat,raidFor,type RaidBoss} from '../combat/raid';
import {bossLevel,trialLevel,worldIds,worldLoot,victoryId,firstOre} from '../combat/world';

// Activity policy owns admission and rewards only. Both modes use the same
// saved Match and the same turn / playback pipeline, including a free drill.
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
export function openRaid(G:World,s:Character,m:Match,boss:RaidBoss,drill:boolean){
  m.rules=raidFormat.rules;m.cap=raidFormat.rounds;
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
