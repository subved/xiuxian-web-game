import {roster,links,strategies} from './roster';
import {add,bit,bonds,bossDay,worldRemaining,worldLimit,teamLevel,type Character,type World,type Unit,type Match} from './model';
import {formations,prepare,finishFormation} from '../combat/formation';
export {formations,formationInfo,floorFor,week,formationStats} from '../combat/formation';
import {recallWin} from './memories';
import {bosses} from '../combat/catalog';
import {resolveRound,type RoundEvent} from '../combat/round';
export {surgeAt} from '../combat/round';
export {bossMoves,thresholds,chargedMove} from '../combat/thresholds';
export {signature,preview} from '../combat/charged';
export {bosses,comboName} from '../combat/catalog';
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
// Keep the seven historical world ids and the expedition lion (7) stable.
export const worldIds=[8,0,1,2,3,4,5,6];
export const bossLevel=(id:number)=>id===8?9:18+id*9;
// Fixed per boss, indexed by the original boss id. The expedition lion
// is not a world boss. Neither team size nor player power enters this table.
const fortitude=[2.1,3.4,3.9,5.7,5.1,7.25,9.8,0,2.45];
const force=[58,64,63,74,77,84,94,0,44];
export function previousWorldHP(id:number){
  const base=Math.round(1.099**bossLevel(id)*(id===8?1180:1580+id*75));
  return Math.round(base*healthScale[trialLevel]!*fortitude[id]!);
}
// Independent encounter budgets. Never scale with party size or player stats.
const vitality=[3.1,4.4,3.65,4.1,3.7,4.5,4.1,1,2.4];
export const v65WorldHP=(id:number)=>Math.round(previousWorldHP(id)*vitality[id]!);
// A saved fight keeps its original power and rules. Tower formations use
// their own power and never take on the world boss's new move set.
export const previousWorldPower=(id:number)=>Math.round(1.099**bossLevel(id)*force[id]!);
const attackRaise=[8,12,12,12,4,10,20,0,8];
export const v64WorldPower=(id:number)=>Math.round(previousWorldPower(id)*(1+attackRaise[id]!/100));
export const v65WorldPower=(id:number)=>id===6?Math.round(1.099**bossLevel(id)*209):v64WorldPower(id);
// New world fights only. Xuanwu's recurring shield scales with its maximum HP.
export const worldRounds=30;
const healthPercent=[180,190,205,195,125,195,190,100,220];
export const worldHP=(id:number)=>Math.round(v65WorldHP(id)*healthPercent[id]!/100);
export const worldPower=(id:number)=>Math.round(v65WorldPower(id)*115/100);
export const victoryId=(id:number)=>id===8?7:id;
export function lock(s:Character,kind:number,id:number,drill=false){
  const b=bonds(s),d=bossDay(s);
  if(b.raid)return '请先完成当前战斗并查看战报';
  if(kind===3){
    const p=b.people[id];
    return !p||p.points<100?'成为道友后开放':bit(p.acts,7)?'今日已切磋':'';
  }
  if(kind===0){
    if(!worldIds.includes(id))return '未知首领';
    if(!drill&&!worldRemaining(s))return '今日世界首领次数已用完';
    if(s.lv<bossLevel(id))return '需达到对应境界';
  }else if(kind===1||kind===2){
    if(!bosses[id]||id!==7)return '未知对手';
    if(kind===2&&s.sect<0)return '拜师后可参赛';
    if(s.lv<18)return '金丹期开放';
    if((kind===1?b.expDay:b.leagueDay)>=d)return '今日已完成';
  }else return '未知试炼';
  return b.party.length?'':'至少邀请一名挚友上阵';
}
export function combo(s:Character,ids:number[]){
  const b=bonds(s);
  const linked=links.findIndex(([a,c],k)=>bit(b.joints,k)&&ids.includes(a)&&ids.includes(c));
  return b.partners.some(m=>ids.includes(m.id)&&b.people[m.id]!.points>=1000)?-2:linked;
}
export function begin(G:World,s:Character,kind:number,target:number,legacyLevel=0,drill=false,formation?:number){
  const world=kind===0&&formation===undefined;
  const difficulty=world?trialLevel:0;
  const b=bonds(s);
  if(formation!==undefined){
    if(!Number.isInteger(formation)||formations[formation]?.boss!==target||s.paths.floor!==81||
       b.raid||!b.party.length||!drill||legacyLevel!==0||kind!==0)return false;
  }else if(!Number.isInteger(legacyLevel)||!healthScale[legacyLevel]||typeof drill!=='boolean'||
    (kind!==0&&(legacyLevel||drill))||lock(s,kind,target,drill))return false;
  const d=bossDay(s),ids=kind===3?[]:b.party.slice(0,kind===0?4:2);
  const magic=G.partyArts(s),st=magic.stats!;
  function unit(id:number,hp:number,atk:number,def:number,role:number,plan:number,skill:number):Unit{
    const max=Math.round(hp);
    return {id,hp:max,max,atk:Math.round(atk),def:Math.round(def),role,plan,skill,
      dealt:0,taken:0,healed:0,control:0,guard:0,revived:false,frozen:0};
  }
  const team=[unit(-1,st.hp,st.atk,st.def,0,0,1)];
  for(const i of ids){
    const p=b.people[i]!,r=roster[i]!,lvl=teamLevel(s,i);
    const power=1.099**Math.min(s.lv+6,lvl),scale=(.85+r.apt/500+p.points/4000+p.gear*.035+p.skill*.045);
    team.push(unit(i,(r.role===1?340:210)*power*scale,(26+2.5*lvl)*power*scale,7*power*scale,r.role,b.strategy[i]!,p.skill));
  }
  const lv=kind===0?bossLevel(target):kind===3?teamLevel(s,target):s.lv;
  const base=1.099**lv;
  const realm=Math.floor(lv/9);
  const max=kind===0?worldHP(target):Math.round(base*(kind===3?660+realm*1280:kind===1?2340+realm*2230:3000+realm*3220));
  const art=s.active[0]??-1;
  const m:Match={rules:world?74:65,magic,kind,target,when:d,turn:0,cap:world?worldRounds:10,team,hp:max,max,power:kind===0?worldPower(target):Math.round(base*(kind===3?28+realm*6:kind===1?30+realm*7:38+realm*9)),
    shield:0,minions:0,poison:0,burn:0,charge:0,weaken:0,phase:0,logs:[],status:0,earned:0,first:false,
    auto:true,focus:0,tactic:0,pair:combo(s,ids),pet:magic.kit!.pet,artifact:s.paths.artifact,combo:false,
    art,mastery:art<0?0:s.known[art]!,ward:b.partners.reduce((v,m)=>ids.includes(m.id)?Math.max(v,m.pledge+1):v,0),event:0};
  if(difficulty||drill){
    m.difficulty=difficulty;m.drill=drill;m.tally={uses:0,damage:0,blocked:0};
  }
  if(formation!==undefined)prepare(G,m,formation);
  if(world){
    m.teamDamage=0;
    m.moves={reached:0,used:0,broken:0};
  }
  b.raid=m;
  if(kind===0&&!drill){
    b.worldUsed=worldLimit-worldRemaining(s)+1;
    b.worldDay=d;
  }
  if(kind===1)b.expDay=d;
  if(kind===2)b.leagueDay=d;
  if(kind===3)b.people[target]!.acts|=1<<7;
  return true;
}
export const nameOf=(m:Match)=>m.formation!==undefined?formations[m.formation]!.name:m.kind===3?roster[m.target]!.name:m.kind===2?'镇岳金狮 · 宗门大比':m.kind===1?'镇岳金狮 · 试剑台':bosses[m.target]![0];
// An old save records only its best health loss. Retain that as the
// opening balance; from then on count actual HP damage from all sources.
export const damageTotal=(m:Match)=>m.teamDamage??Math.max(m.peak??0,m.max-m.hp,Math.ceil(m.max*m.earned/4));
export const progress=(m:Match)=>Math.min(1,damageTotal(m)/m.max);
export function prize(m:Match){
  if(m.drill)return 0;
  if(m.kind!==0)return 1+m.earned;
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
    b.gifts[8]!++;if(m.first&&m.target!==8)b.shards+=3;
  }
  if(win&&m.kind===2){b.leagueWins++;s.paths.wisdom+=3}
  if(win&&m.kind===1)b.gifts[(m.when+1)%12]!++;
  b.medals+=prize(m);b.shards+=m.earned;
  for(const u of m.team.slice(1))add(b.people[u.id]!,win?10:2);
}
export function turn(G:World,s:Character,legacyManual=false,publish?:(event:RoundEvent)=>void){
  const b=bonds(s),m=b.raid;
  if(!m||m.status||legacyManual)return false;
  if(m.kind===0&&m.formation===undefined&&m.teamDamage===undefined)m.teamDamage=damageTotal(m);
  const event=resolveRound(G,s,m);
  if(event.finished)settle(s,m);
  publish?.(event);
  return true;
}
export function plan(s:Character,i:number,k:number){
  const b=bonds(s);
  if(!b.party.includes(i)||!strategies[k])return false;
  b.strategy[i]=k;return true;
}
