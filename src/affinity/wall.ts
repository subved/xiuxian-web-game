// Campaign state is separate from the 30-turn raid format. A paid encounter
// and an unread siege share one slot, even when the player leaves the panel.
import {bossDay,tick,type Character,type World,type Bonds} from './model';
import {roster,strategies} from './roster';
import {week} from '../combat/formation';
import {simulateSiege,type SiegeResult} from '../combat/siege';
export {siegeWeeks,siegeBosses,siegeMissions,siegeStats,siegeMoon} from '../combat/siege';
export const wallMarks=['回马','孤骑','寸土','同袍','破阵','血月'] as const;
export const wallLoot=[[0,0,0,0],[120,80,2,2],[240,140,4,4],[300,180,5,5]] as const;
export const wallFrameMs=1600;
const legacyFrameMs=1100;
const rules=127;
type Order={aim:number;out:number[];chain?:boolean;hard?:boolean};
type MoonScore={week:number;rank:number;turn:number;wall:number;hp:number};
type Lineup=Order & {week:number;w:number;team:number[];rules?:number};
type Inscription=Lineup & {wall:number};
type Report=Lineup & SiegeResult & {
  realm:number;aid:string;mob:number;started:number;seen:boolean;prior:number;earned:number[];gain:number[];stored?:number[];
};
export interface WallBook {
  marks:(Inscription|null)[];wins:number;plans?:number[];
  order?:Order;report?:Report;moon?:MoonScore;moonWins?:number;chainWins?:number;
}
type WallCharacter=Character & {wild?:{book:{ending:string;mob:number}[]}};
type WallWorld=World & {Wild?:{info(row:{mob:number}):{title:string}|undefined}};
// Preserve the indices of the four original inscriptions, even when a
// V20.124 report is still playing. Expand only when a new battle is saved.
const marksFor=(j?:WallBook)=>wallMarks.map((_,i)=>j?.marks[i]??null);
const book=(b:Bonds):WallBook=>b.wall??(b.wall={marks:marksFor(),wins:0});
const pending=(r?:Report)=>!!r&&!r.seen;
const numberIn=(n:number,max:number,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const validOrder=(team:number[],aim:number,out:number[])=>numberIn(aim,1)&&Array.isArray(out)&&
  out.length<=2&&new Set(out).size===out.length&&out.every(id=>team.includes(id));
const options=(x:Order)=>(x.chain===undefined||typeof x.chain==='boolean'&&(!x.chain||x.out.length>0))&&
  (x.hard===undefined||typeof x.hard==='boolean');
const lock=(s:Character)=>s.lv<18?'金丹一重开放':!s.clears[2]?'首通赤焰谷后开放':'';
function relief(s:WallCharacter,G:WallWorld|undefined,stamp:number){
  const past=s.wild?.book?.filter(m=>m.ending==='开山立派')??[];
  const row=past.length?past[stamp%past.length]:undefined;
  return {mob:row?.mob??-1,aid:row?G?.Wild?.info(row)?.title??'':''};
}
function recommended(ids:number[],w:number):Order{
  // Keep one companion alongside the hero when possible. Prefer damage
  // dealers on the sortie, without requiring any particular companion.
  const attackers=ids.filter(id=>[0,3,5,7].includes(roster[id]!.role));
  return {aim:w,out:[...attackers,...ids.filter(id=>!attackers.includes(id))]
    .slice(0,Math.min(2,Math.max(1,ids.length-1)))};
}
export function wallInfo(s:WallCharacter,G?:WallWorld){
  const b=s.bonds,j=b?.wall,r=j?.report,stamp=week(bossDay(s)),w=stamp%2;
  const team=b?.party??[],old=j?.order;
  const order=old&&validOrder(team,old.aim,old.out)?old:recommended(team,w);
  const same=r?.week===stamp,best=same?Math.max(r.prior,r.rank):0;
  const moon=j?.moon?.week===stamp?j.moon:null;
  const frameMs=r&&r.rules!==rules?legacyFrameMs:wallFrameMs;
  const elapsed=!r||s.clock<r.started?Infinity:Math.floor((s.clock-r.started)/frameMs);
  const locked=lock(s),busy=pending(r);
  return {week:stamp,w,realm:same?r.realm:Math.floor(s.lv/9),aim:order.aim,out:order.out.slice(),
    best,wins:j?.wins??0,marks:marksFor(j),report:r??null,
    chain:!!order.chain,hard:true,moon,moonWins:j?.moonWins??0,frameMs,
    chainWins:j?.chainWins??j?.moonWins??0,
    plans:(j?.plans??b?.strategy??roster.map(()=>0)).slice(),...relief(s,G,stamp),locked,
    block:locked||(b?.raid?'请先查看当前组队战报':busy?'请先查看守城战报':!team.length?'至少邀请一名挚友上阵':''),
    pending:busy,running:busy&&elapsed<r!.frames.length,step:r?Math.min(r.frames.length-1,elapsed):0};
}
function allowed(b:Bonds,aim:number,out:number[],chain:boolean){
  return b.party.length>0&&validOrder(b.party,aim,out)&&typeof chain==='boolean'&&(!chain||out.length>0);
}
export function wallPlan(s:Character,aim:number,out:number[],chain=false){
  const b=s.bonds;
  if(!b||lock(s)||pending(b.wall?.report)||!allowed(b,aim,out,chain))return false;
  book(b).order={aim,out:out.slice(),chain};return true;
}
export function wallReset(s:Character){
  const b=s.bonds;
  if(!b||lock(s)||pending(b.wall?.report))return false;
  if(b.wall)delete b.wall.order;
  return true;
}
export function wallStrategy(s:Character,id:number,plan:number){
  const b=s.bonds;
  if(!b||lock(s)||pending(b.wall?.report)||!b.party.includes(id)||!numberIn(plan,strategies.length-1))return false;
  const j=book(b);
  (j.plans??(j.plans=b.strategy.slice()))[id]=plan;return true;
}
function awards(r:SiegeResult,out:number[],hard=false,version?:number){
  const end=r.frames[r.frames.length-1]!;
  return [r.frames.some(f=>f.flag==='beast'),out.length===1&&!!r.capture,r.rank===3&&end.wall<=10,!out.length,!!r.second,hard&&r.rank===3]
    .flatMap((won,i)=>won&&(i===3&&version===rules?end.t>8||r.rank===3:r.rank>=2)?[i]:[]);
}
function delta(rank:number,prior:number){
  return wallLoot[Math.max(prior,rank)]!.map((v,i)=>v-wallLoot[prior]![i]!);
}
// The weekly prize ledger includes older normal battles. Compare the
// detailed record only against other blood moon encounters.
function better(a:MoonScore,b:MoonScore){
  if(a.rank!==b.rank)return a.rank>b.rank;
  if(a.turn!==b.turn)return a.rank===3?a.turn<b.turn:a.turn>b.turn;
  if(a.hp!==b.hp)return a.hp<b.hp;
  return a.wall>b.wall;
}
export function wallStart(G:WallWorld,s:WallCharacter,aim:number,out:number[],chain=false){
  const b=s.bonds,info=wallInfo(s,G);
  if(!b||info.block||!allowed(b,aim,out,chain))return false;
  const {w,realm,aid,mob,plans,best:prior}=info;
  const lineup:Lineup={week:info.week,w,team:b.party.slice(),out:out.slice(),aim,chain,hard:true,rules};
  // Resolve once on the chosen loadout. Replay, clock changes and the
  // background worker only advance the cursor through the resulting frames.
  const result=simulateSiege(G,{...s,bonds:{...b,strategy:plans}},{w,realm,aim,out:lineup.out,aid,chain});
  const gain=delta(result.rank,prior),j=book(b);
  j.marks=marksFor(j);
  const earned=awards(result,out,true,rules).filter(i=>!j.marks[i]);
  const {wall,hp,t:turn}=result.frames[result.frames.length-1]!;
  const score={week:info.week,rank:result.rank,wall,hp,turn};
  if(!info.moon||better(score,info.moon))j.moon=score;
  // V20.125 awarded 赤月剑魁 progress for any blood moon kill. Keep those
  // bits, then count only kills with both camps captured in this battle.
  j.chainWins=info.chainWins;
  if(result.rank===3){
    j.wins|=1<<w;
    j.moonWins=(j.moonWins??0)|(1<<w);
    if(result.second)j.chainWins|=1<<w;
  }
  tick(s,0);
  j.order={aim,out:out.slice(),chain};
  j.plans=plans;
  for(const i of earned)j.marks[i]={...lineup,wall};
  j.report={...lineup,...result,realm,aid,mob,prior,gain,earned,started:s.clock,seen:false};
  const room=[1e12-s.paths.fruit,1e12-s.paths.herbs,1e14-b.medals,1e14-b.shards];
  const stored=gain.map((v,i)=>Math.min(v,room[i]!));
  if(!equal(stored,gain))j.report.stored=stored;
  s.paths.fruit+=stored[0]!;s.paths.herbs+=stored[1]!;b.medals+=stored[2]!;b.shards+=stored[3]!;
  return true;
}
export function wallFinish(s:Character){
  const r=s.bonds?.wall?.report;
  if(!r||r.seen)return false;
  r.seen=true;return true;
}
const text=(v:string)=>typeof v==='string'&&v.length<=240;
const lines=(v:string[])=>Array.isArray(v)&&v.length<=20&&v.every(text);
const pct=(v:number)=>numberIn(v,100);
const equal=(a:number[],b:number[])=>Array.isArray(a)&&a.length===b.length&&a.every((v,i)=>v===b[i]);
export function validWall(s:Character,b:Bonds){
  const j=b.wall;if(j===undefined)return true;
  const maxWeek=week(b.day);
  const vec=(a:number[],max:number)=>Array.isArray(a)&&a.length<=max&&new Set(a).size===a.length&&
    a.every(id=>numberIn(id,roster.length-1)&&!!b.people[id]);
  const validLine=(x:Lineup)=>!!x&&numberIn(x.week,maxWeek)&&x.w===x.week%2&&vec(x.team,4)&&
    x.team.length>0&&validOrder(x.team,x.aim,x.out)&&options(x)&&
    (x.rules===undefined||x.rules===rules&&x.hard===true&&typeof x.chain==='boolean');
  if(!j||lock(s)||!numberIn(j.wins,3)||!Array.isArray(j.marks)||(j.marks.length!==4&&j.marks.length!==wallMarks.length)||
    j.moonWins!==undefined&&(!numberIn(j.moonWins,3)||!!(j.moonWins&~j.wins)||!!j.moonWins!==!!j.marks[5])||
    j.chainWins!==undefined&&(!numberIn(j.chainWins,3)||!!(j.chainWins&~(j.moonWins??0)))||
    !j.marks.every((mark,i)=>mark===null||validLine(mark)&&numberIn(mark.wall,i===2?10:100,i===3&&mark.rules===rules?0:1)&&
      (i!==0||(mark.aim===0||mark.chain)&&mark.out.length>0)&&(i!==1||mark.out.length===1)&&(i!==3||!mark.out.length)&&
      (i!==4||mark.chain)&&(i!==5||mark.hard&&!!((j.moonWins??0)&(1<<mark.w))))||
    j.order!==undefined&&(!j.order||!numberIn(j.order.aim,1)||!vec(j.order.out,2)||!options(j.order))||
    j.plans!==undefined&&(!Array.isArray(j.plans)||j.plans.length!==roster.length||
      !j.plans.every(v=>numberIn(v,strategies.length-1))))return false;
  const r=j.report;
  if(r===undefined)return !j.wins&&!j.moon&&!j.order?.hard&&j.chainWins===undefined&&j.marks.every(v=>v===null);
  if(!validLine(r))return false;
  const current=r.rules===rules,m=j.moon;
  const best=Math.max(r.prior,r.rank);
  // Legacy reports remain immutable, including their original prerequisite,
  // timeline and claims. Only a newly resolved battle adopts the new format.
  if(current){
    if(j.chainWins===undefined||j.marks.length!==wallMarks.length||j.order?.hard!==undefined||
      !m||r.second===undefined||r.losses===undefined||r.rank===3&&r.second&&!(j.chainWins&(1<<r.w)))return false;
  }else if(j.chainWins!==undefined||r.hard&&(r.prior!==3||!m)||j.order?.hard&&best!==3)return false;
  if(m!==undefined&&(!m||m.week!==r.week||!numberIn(m.rank,3)||!numberIn(m.turn,12,1)||!pct(m.hp)||!pct(m.wall)||
    (m.wall===0)!==(m.rank<2)||m.rank===3&&(m.hp!==0||!((j.moonWins??0)&(1<<r.w)))||
    m.rank===2&&(m.turn!==12||!m.hp)||m.rank>best||!current&&best!==3))return false;
  if(typeof r.seen!=='boolean'||!r.seen&&b.raid||
    !numberIn(r.realm,Math.floor(s.lv/9),2)||!numberIn(r.started,1e14)||!numberIn(r.prior,3)||
    !numberIn(r.rank,3)||
    !numberIn(r.second??0,8)||r.second&&(!r.chain||!r.capture||r.second<=r.capture)||
    !equal(r.gain,delta(r.rank,r.prior))||!text(r.aid)||!numberIn(r.mob,1e6,-1)||(r.mob===-1)!==!r.aid||
    r.stored!==undefined&&(!Array.isArray(r.stored)||r.stored.length!==4||!r.stored.every((v,i)=>numberIn(v,r.gain[i]!)))||
    !numberIn(r.kills,500)||!numberIn(r.breach,500)||!numberIn(r.capture,8)||!numberIn(r.back,9)||
    !Array.isArray(r.frames)||r.frames.length<1||r.frames.length>12||
    !Array.isArray(r.earned)||r.earned.length>wallMarks.length||new Set(r.earned).size!==r.earned.length||
    best===3&&!(j.wins&(1<<r.w)))return false;
  const limit=r.frames.length;
  if(r.capture>limit||r.second>limit||!r.out.length&&(r.capture||r.back))return false;
  const returnTurn=(r.chain?r.second:r.capture)||8;
  if(r.back!==(r.out.length&&returnTurn<limit?returnTurn+1:0))return false;
  let wall=100;
  for(const [k,f] of r.frames.entries()){
    if(!f||!wall||f.t!==k+1||!pct(f.wall)||!pct(f.hp)||!pct(f.raidHP)||!numberIn(f.blades,10)||
      ![f.cut,f.leaked,f.stopped,f.take,f.mobs].every(n=>numberIn(n,500))||!numberIn(f.attack,1e14)||
      !['','turn','rescue','beast','rain','swords'].includes(f.flag)||!text(f.subject)||
      !lines(f.events)||!lines(f.tactic)||!Array.isArray(f.life)||f.life.length!==r.team.length+1||
      !f.life.every(pct)||!vec(f.onDuty,4)||f.onDuty.some(id=>!r.team.includes(id))||
      ![f.spent,f.reinforced,f.moved,f.strike,f.beast].every(v=>typeof v==='boolean')||
      f.reinforced!==!!(r.capture&&f.t>=r.capture)||f.moved!==!!(r.back&&f.t>=r.back)||
      current&&typeof f.next!=='boolean'||(f.next??false)!==!!(r.chain&&r.capture&&f.t>r.capture&&f.t<=returnTurn)||
      f.wall!==Math.max(0,wall-f.take))return false;
    wall=f.wall;
  }
  const end=r.frames[r.frames.length-1]!;
  const rank=wall>0?(end.hp===0?3:2):(end.t>4?1:0);
  if(r.losses!==undefined&&(!Array.isArray(r.losses)||r.losses.length!==5||
    !r.losses.every(pct)||r.losses.reduce((n,v)=>n+v,0)!==100-wall))return false;
  if(r.hard&&m&&better({week:r.week,rank,turn:end.t,hp:end.hp,wall},m))return false;
  return r.rank===rank&&(rank!==2||end.t===12)&&
    r.earned.every(i=>numberIn(i,wallMarks.length-1)&&j.marks[i]?.week===r.week&&awards(r,r.out,r.hard,r.rules).includes(i));
}
