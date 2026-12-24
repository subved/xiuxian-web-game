import {bit,bonds,bossDay,type Character,type Match,type Bonds} from './model';
import {stoneRates,victoryId,worldIds} from '../combat/world';
import {huntRounds} from '../combat/hunt';
import {week} from '../combat/formation';

export interface HuntBook {
  day:number;realm:number;best:number;choice:number;weekDays:number;days:number;
  wins:number;times:number[];peaks:number[];flawless:number;
}
export const huntWeekly={medals:28,shards:28,wisdom:21,gifts:7};
// Each Beijing week has all seven stars. Rotate Monday's lead by two.
export const huntId=(day:number)=>(day+3+week(day)*2)%7;
const realmOf=(s:Character)=>Math.max(1,Math.min(8,Math.floor(s.lv/9)));
function allowed(b:Bonds,choice:number){
  return Number.isInteger(choice)&&choice>=0&&choice<=9&&
    (choice<2||bit(b.victories,victoryId(worldIds[choice-2]!)));
}
function book(s:Character):HuntBook{
  const b=bonds(s),day=bossDay(s),h=b.hunts;
  if(h?.day===day)return h;
  return {day,realm:realmOf(s),best:0,choice:h&&allowed(b,h.choice)?h.choice:0,
    weekDays:h&&week(h.day)===week(day)?h.weekDays:0,days:h?.days??0,wins:h?.wins??0,
    times:h?.times??Array(7).fill(0),peaks:h?.peaks??Array(7).fill(0),flawless:h?.flawless??0};
}
export function huntInfo(s:Character){
  const h=book(s);
  return {...h,id:huntId(h.day),box:h.best>=.5,weekly:h.weekDays>=5};
}
export function pickHunt(s:Character,choice:number){
  const b=bonds(s),h=book(s);
  if(s.lv<9||b.raid||h.best>=.5||!allowed(b,choice))return false;
  h.choice=choice;b.hunts=h;
  return true;
}
export function openHunt(s:Character){
  const h=book(s);
  bonds(s).hunts=h;
  return {realm:h.realm,breaks:0};
}
export function huntLoot(realm:number,progress:number,choice=0){
  const tier=progress>=1?5:progress>=.75?4:progress>=.5?3:progress>=.25?2:progress>0?1:0;
  const medals=[0,1,2,4,5,6][tier]!,box=tier>=3,ore=box&&choice>=2?1:0;
  return {stones:(medals+(box&&choice===0?2:0))*stoneRates[realm-1]!,medals,shards:Math.max(0,tier-1),
    iron:box&&choice===1?8*realm:0,ore,index:ore?choice-2:-1};
}
export type HuntPrize=ReturnType<typeof huntLoot>&{weekly:boolean;box:boolean;record:boolean};
const amounts=['stones','medals','shards','iron','ore'] as const;
export function settleHunt(s:Character,m:Match){
  // Finish against the opening day's ledger, even across Sunday midnight.
  const b=bonds(s),h=b.hunts!,id=m.target,damage=m.max-m.hp;
  const best=Math.max(h.best,damage/m.max),box=h.best<.5&&best>=.5;
  const before=huntLoot(h.realm,h.best,h.choice),gain=huntLoot(h.realm,best,h.choice);
  for(const k of amounts)gain[k]-=before[k];
  if(!gain.ore)gain.index=-1;
  const weekly=box&&h.weekDays===4,record=damage>h.peaks[id]!;
  m.huntPrize={...gain,box,weekly,record};
  s.stones+=gain.stones;s.paths.iron+=gain.iron;b.medals+=gain.medals;b.shards+=gain.shards;
  if(gain.ore)b.ores[gain.index]!+=gain.ore;
  if(weekly){
    b.medals+=huntWeekly.medals;b.shards+=huntWeekly.shards;s.paths.wisdom+=huntWeekly.wisdom;
    for(let i=0;i<huntWeekly.gifts;i++)b.gifts[(week(m.when)+i)%b.gifts.length]!++;
  }
  if(box){h.days++;h.weekDays++}
  h.best=best;
  if(record)h.peaks[id]=damage;
  if(m.status===1){
    h.wins|=1<<id;h.times[id]=Math.min(h.times[id]||m.cap,m.turn);
    if(!m.phoenix&&m.team.every(u=>u.hp>0&&!u.revived))h.flawless|=1<<id;
  }
}
const nat=(n:number,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
export function validHunts(s:Character,b:Bonds){
  const h=b.hunts;
  if(h===undefined)return true;
  if(!h||s.lv<9||!nat(h.day,b.day)||!nat(h.realm,realmOf(s))||!h.realm||
     !allowed(b,h.choice)||!Number.isFinite(h.best)||h.best<0||h.best>1||
     !nat(h.weekDays,(h.day+3)%7+1)||!nat(h.days,h.day+1)||h.days<h.weekDays||
     (h.best>=.5&&!h.weekDays)||!nat(h.wins,127)||!nat(h.flawless,127)||(h.flawless&~h.wins)||
     !Array.isArray(h.times)||h.times.length!==7||!Array.isArray(h.peaks)||h.peaks.length!==7)return false;
  return h.times.every((t,i)=>nat(t,huntRounds)&&!!t===bit(h.wins,i)&&nat(h.peaks[i]!)&&(!t||h.peaks[i]!>0))&&
    h.times.filter(Boolean).length<=h.days;
}
export function validHuntResult(m:Match,b:Bonds){
  const h=b.hunts,p=m.huntPrize;
  if(!h||h.day!==m.when||h.realm!==m.hunt?.realm||m.target!==huntId(h.day)||m.first||m.earned||
    !m.auto||m.team.length<2||m.teamDamage!==m.team.reduce((sum,u)=>sum+u.dealt,0))return false;
  if(!m.status)return p===undefined&&m.turn<m.cap&&m.hp>0&&m.team.some(u=>u.hp>0);
  if(!p||!m.turn||m.status!==(m.hp?2:1)||m.hp&&m.turn<m.cap&&m.team.some(u=>u.hp>0)&&m.oath?.phase!==3||
    h.best<m.teamDamage/m.max||h.peaks[m.target]!<m.teamDamage||(!m.hp&&!bit(h.wins,m.target)))return false;
  const limit=huntLoot(h.realm,h.best,h.choice);
  return amounts.every(k=>nat(p[k],limit[k]))&&p.index===(p.ore?limit.index:-1)&&
    typeof p.record==='boolean'&&typeof p.box==='boolean'&&typeof p.weekly==='boolean'&&
    (!p.box||m.teamDamage*2>=m.max)&&(!p.weekly||p.box&&h.weekDays===5);
}
