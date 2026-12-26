import {bossPlans} from './boss-plans';
export {bossPlans,usesBossPlan,setBossPlan} from './boss-plans';
import {openingDelay} from '../combat/companion';
import {roster,links,strategies} from './roster';
import {add,bit,bonds,bossDay,worldRemaining,worldLimit,type Character,type World,type Unit,type Match,type Friend} from './model';
import {formations,prepare,finishFormation} from '../combat/formation';
export {formations,formationInfo,floorFor,week,formationStats} from '../combat/formation';
import {recallWin} from './memories';
import {bosses} from '../combat/catalog';
import {resolveRound,type RoundEvent} from '../combat/round';
import {worldIds,bossLevel,worldPower,victoryId,worldLoot,firstOre} from '../combat/world';
import {stars,huntStats,huntRounds} from '../combat/hunt';
import {huntId,openHunt,settleHunt} from './hunts';
export {huntId,huntInfo,pickHunt,huntLoot,huntWeekly,validHunts,validHuntResult} from './hunts';
export * from '../combat/hunt';
export * from '../combat/world';
export * from '../combat/initiative';
export {surgeAt} from '../combat/round';
export {bossMoves,thresholds,chargedMove} from '../combat/thresholds';
export {signature,preview} from '../combat/charged';
export {bosses,comboName} from '../combat/catalog';
export const companionUnlock=[200,400,800] as const;
// A disliked gift or a separation can put an unlocked technique out of reach.
// Keep the preference, but equip only a technique available at battle start.
export function companionChoice(p:Friend){
  const choice=p.choice??0;
  return p.points>=companionUnlock[choice]! ? choice : 0;
}
export function chooseCompanion(s:Character,id:number,choice:number){
  const p=s.bonds?.people[id];
  if(!Number.isInteger(id)||!p||!Number.isInteger(choice)||choice<0||choice>=companionUnlock.length||
     p.points<companionUnlock[choice]!)return false;
  p.choice=choice;
  return true;
}
export function join(s:Character,i:number){
  const b=bonds(s),p=b.people[i];
  if(b.party.includes(i)){b.party=b.party.filter(j=>j!==i);return true}
  if(!p||p.chapter<3||p.points<200||b.party.length>=4)return false;
  b.party.push(i);return true;
}
export const difficultyNames=['普通','试炼','绝境'];
// Older records may contain a normal or extreme encounter already in progress.
export const healthScale=[1,3,4];
export const trialLevel=1;
// Fixed per boss, indexed by the original boss id. The expedition lion
// is not a world boss. Neither team size nor player power enters this table.
const fortitude=[2.1,3.4,3.9,5.7,5.1,7.25,9.8,0,2.45];
export function previousWorldHP(id:number){
  const base=Math.round(1.099**bossLevel(id)*(id===8?1180:1580+id*75));
  return Math.round(base*healthScale[trialLevel]!*fortitude[id]!);
}
// Independent encounter budgets. Never scale with party size or player stats.
const vitality=[3.1,4.4,3.65,4.1,3.7,4.5,4.1,1,2.4];
export const v65WorldHP=(id:number)=>Math.round(previousWorldHP(id)*vitality[id]!);
// New world fights only. Xuanwu's recurring shield scales with its maximum HP.
export const worldRounds=30;
const healthPercent=[180,190,205,195,125,195,190,100,220];
export const worldHP=(id:number)=>Math.round(v65WorldHP(id)*healthPercent[id]!/100);
export function lock(s:Character,kind:number,id:number,drill=false){
  const b=bonds(s),d=bossDay(s);
  if(b.wall?.report&&!b.wall.report.seen)return '请先到组队查看守城战报';
  if(b.raid)return '请先完成当前战斗并查看战报';
  if(kind===3){
    const p=b.people[id];
    return !p||p.points<100?'成为道友后开放':bit(p.acts,7)?'今日已切磋':'';
  }
  if(kind===0){
    if(!worldIds.includes(id))return '未知首领';
    if(!drill&&!worldRemaining(s))return '今日世界首领次数已用完';
    if(s.lv<bossLevel(id))return '需达到对应境界';
  }else if(kind===4){
    if(s.lv<9)return '筑基期开放';
    if(id!==huntId(d)||drill)return '仅可挑战今日星宿';
  }else if(kind===1||kind===2)return '该历练已结束';
  else return '未知试炼';
  return b.party.length?'':'至少邀请一名挚友上阵';
}
export function combo(s:Character,ids:number[],withHero=true){
  const b=bonds(s);
  const linked=links.findIndex(([a,c],k)=>bit(b.joints,k)&&ids.includes(a)&&ids.includes(c));
  return withHero&&b.partners.some(m=>ids.includes(m.id)&&b.people[m.id]!.points>=1000)?-2:linked;
}
// Attack differs from HP/defense because the previous realm anchor also
// included a flat level term. Each step replaces (never adds to) the first.
// Columns: ordinary, entering ranks 4, 7 and 9. Units: points of rank 1.
const attackSteps=[
  [24,30,55,70],[17,25,45,45],[15,20,40,40],
  [14,20,30,40],[13,20,30,35],[14,15,25,35],
  [13,15,30,30],[13,15,25,30],[13,15,25,30]
] as const;
function attackBase(G:World,lv:number){
  const rank=lv%9+1,first=lv-rank+1;
  const [step,four,seven,nine]=attackSteps[first/9]!;
  let percent=100;
  for(let i=2;i<=rank;i++)percent+=i===4?four:i===7?seven:i===9?nine:step;
  return (26+2.5*first)*G.Road.rankPower(first)*percent/100;
}
// The same quote powers a gift, an upgrade preview and a new battle.
// Round each independent percentage source, then round the final stats only.
export function companionStats(G:World,id:number,p:Pick<Friend,'lv'|'gear'|'skill'|'points'>){
  const r=roster[id]!,power=G.Road.rankPower(p.lv);
  const aptitude=Math.round(r.apt/5),favor=Math.round(p.points/40),gear=p.gear*4,skill=p.skill*4;
  const percent=85+aptitude+favor+gear+skill,scale=percent/100;
  return {aptitude,favor,gear,skill,percent,nextFavor:favor<25?favor*40+20:null,
    hp:Math.round((r.role===1?340:210)*power*scale),
    atk:Math.round(attackBase(G,p.lv)*scale),def:Math.round(7*power*scale)};
}
// One snapshot of hero rotation, ally choices and independent cooldowns.
// A siege can then split and reunite these same units without rebuilding them.
export function prepareParty(G:World,s:Character,ids:number[],plans:number[]){
  const b=bonds(s);
  const magic=G.partyArts(s),st=magic.stats!;
  function unit(id:number,hp:number,atk:number,def:number,role:number,plan:number,p?:Friend):Unit{
    const max=Math.round(hp);
    return {id,hp:max,max,atk:Math.round(atk),def:Math.round(def),role,plan,skill:p?.skill??1,
      arts:p?{choice:companionChoice(p),favor:p.points,cd:[openingDelay(id),0],counts:[0,0]}:
        {choice:0,favor:0,cd:[0,0],counts:[0,0,0]},
      dealt:0,taken:0,healed:0,control:0,guard:0,revived:false,frozen:0};
  }
  const team=[unit(-1,st.hp,st.atk,st.def,0,0)];
  for(const [slot,i] of ids.entries()){
    const p=b.people[i]!,{hp,atk,def}=companionStats(G,i,p);
    team.push(unit(i,hp,atk,def,roster[i]!.role,plans[slot]!,p));
  }
  return {team,magic};
}
export function begin(G:World,s:Character,kind:number,target:number,legacyLevel=0,drill=false,formation?:number){
  const world=kind===0&&formation===undefined;
  const difficulty=world?trialLevel:0;
  const b=bonds(s);
  if(formation!==undefined){
    if(!Number.isInteger(formation)||formations[formation]?.boss!==target||s.paths.floor!==81||
       b.raid||b.wall?.report&&!b.wall.report.seen||!b.party.length||!drill||legacyLevel!==0||kind!==0)return false;
  }else if(!Number.isInteger(legacyLevel)||!healthScale[legacyLevel]||typeof drill!=='boolean'||
    (kind!==0&&(legacyLevel||drill))||lock(s,kind,target,drill))return false;
  const d=bossDay(s),ids=kind===3?[]:b.party.slice(0,4);
  // Snapshot only the effective plan. Tower formations and friendly
  // matches are never configured by the two boss preferences.
  const plans=world||kind===4?bossPlans(s,kind,target):ids.map(i=>b.strategy[i]!);
  const {team,magic}=prepareParty(G,s,ids,plans);
  // Sparring opponents retain their own scaling, independent of party members.
  const lv=kind===0?bossLevel(target):kind===3?Math.min(80,Math.max(b.people[target]!.lv,s.lv-6)):s.lv;
  const base=1.099**lv;
  const realm=Math.floor(lv/9);
  const hunt=kind===4?openHunt(s):undefined,star=hunt&&huntStats(hunt.realm,target);
  const max=star?star.hp:kind===0?worldHP(target):Math.round(base*(660+realm*1280));
  const art=s.active[0]??-1;
  const m:Match={rules:world||hunt?75:65,magic,kind,target,when:d,turn:0,cap:world?worldRounds:hunt?huntRounds:10,team,hp:max,max,power:star?star.power:kind===0?worldPower(target):Math.round(base*(28+realm*6)),
    shield:0,minions:0,poison:0,burn:0,charge:0,weaken:0,phase:0,logs:[],status:0,earned:0,first:false,
    auto:true,focus:0,tactic:0,pair:combo(s,ids),pet:magic.kit!.pet,artifact:s.paths.artifact,combo:false,
    art,mastery:art<0?0:s.known[art]!,ward:b.partners.reduce((v,m)=>ids.includes(m.id)?Math.max(v,m.pledge+1):v,0),event:0};
  if(difficulty||drill){
    m.difficulty=difficulty;m.drill=drill;m.tally={uses:0,damage:0,blocked:0};
  }
  if(formation!==undefined)prepare(G,m,formation);
  if(world||hunt){
    m.teamDamage=0;
    if(hunt)m.hunt=hunt;else m.moves={reached:0,used:0,broken:0};
    m.bossState={initiative:true};
    m.legend={kind:(hunt?10:0)+target,stack:0,phase:0,aux:0,half:0,omens:world?{version:133,records:[]}:{records:[]}};
  }
  b.raid=m;
  if(kind===0&&!drill){
    b.worldUsed=worldLimit-worldRemaining(s)+1;
    b.worldDay=d;
    G.Furnace?.challenge(s,bosses[target]![0]);
  }
  if(kind===3)b.people[target]!.acts|=1<<7;
  return true;
}
export const nameOf=(m:Match)=>m.kind===4?stars[m.target]!.name:m.formation!==undefined?formations[m.formation]!.name:m.kind===3?roster[m.target]!.name:m.kind===2?'镇岳金狮 · 宗门大比':m.kind===1?'镇岳金狮 · 试剑台':bosses[m.target]![0];
// An old save records only its best health loss. Retain that as the
// opening balance; from then on count actual HP damage from all sources.
export const damageTotal=(m:Match)=>m.teamDamage??Math.max(m.peak??0,m.max-m.hp,Math.ceil(m.max*m.earned/4));
export const progress=(m:Match)=>Math.min(1,damageTotal(m)/m.max);
export function raidLoot(m:Match,first=m.first){
  return worldLoot(m.target,damageTotal(m),m.max,m.status===1,first);
}
export function prize(m:Match){
  if(m.drill)return 0;
  if(m.kind===4)return m.huntPrize?.medals??0;
  if(m.kind!==0)return 1+m.earned;
  if(m.rules===75)return raidLoot(m).medals;
  if(m.teamDamage===undefined&&m.peak===undefined&&m.status)return 1+m.earned*(1+m.target)+(m.first?5:0);
  const count=m.target===8?2:4*(m.target+1);
  const total=damageTotal(m);
  return total>0?1+Math.floor(Math.min(total,m.max)*count/m.max)+(m.first?5:0):0;
}
function settle(s:Character,m:Match){
  const b=bonds(s);if(m.status)return;
  if(m.kind===0&&m.formation===undefined){
    // One tutorial credit on settlement, even in a free drill. No raid payout changes.
    b.worldLesson=true;
    m.teamDamage=damageTotal(m);
    m.earned=Math.floor((m.target===8?2:4)*Math.min(m.max,m.teamDamage)/m.max);
  }
  const win=!m.hp;m.status=win?1:2;
  if(m.kind===4)return settleHunt(s,m);
  if(m.formation!==undefined)return finishFormation(b,m);
  if(m.drill||m.kind===0&&!m.teamDamage)return;
  recallWin(s,m);
  if(win&&m.kind===0&&m.target===8)b.wolfBest=Math.min(b.wolfBest||m.cap,m.turn);
  else if(win&&m.kind===0&&m.difficulty){
    const times=b.honors??(b.honors=Array(14).fill(0));
    const id=7*(m.difficulty-1)+m.target;
    times[id]=Math.min(times[id]||m.cap,m.turn);
  }
  if(m.kind===3){m.earned=add(b.people[m.target]!,win?6:3);return}
  if(win&&m.kind===0){
    m.first=!bit(b.victories,victoryId(m.target));b.victories|=1<<victoryId(m.target);b.worldWins++;
    b.gifts[8]!++;
    // Preserve pre-upgrade settlement for an already paid fight. If it awards
    // a new title, it also earns the same one-time ore as a migrated title.
    if(m.rules!==75&&m.first){
      if(m.target!==8)b.shards+=3;
      b.ores[worldIds.indexOf(m.target)]!+=firstOre;
    }
  }
  if(win&&m.kind===2){b.leagueWins++;s.paths.wisdom+=3}
  if(win&&m.kind===1)b.gifts[(m.when+1)%12]!++;
  if(m.rules===75){
    const loot=raidLoot(m);
    b.ores[loot.index]!+=loot.ore;s.stones+=loot.stones;s.paths.iron+=loot.iron;
    b.medals+=loot.medals;b.shards+=loot.shards;
  }else{b.medals+=prize(m);b.shards+=m.earned}
  for(const u of m.team.slice(1))add(b.people[u.id]!,win?10:2);
}
export function turn(G:World,s:Character,legacyManual=false,publish?:(event:RoundEvent)=>void){
  const b=bonds(s),m=b.raid;
  if(!m||m.status||legacyManual)return false;
  if(m.kind===0&&m.formation===undefined&&m.teamDamage===undefined)m.teamDamage=damageTotal(m);
  const event=resolveRound(G,s,m,!!publish);
  if(event.finished)settle(s,m);
  publish?.(event);
  return true;
}
export function plan(s:Character,i:number,k:number){
  const b=bonds(s);
  if(!b.party.includes(i)||!strategies[k])return false;
  b.strategy[i]=k;return true;
}
