// Campaign state is separate from the 30-turn raid format. A paid encounter
// and an unread siege share one slot, even when the player leaves the panel.
import {bossDay,tick,type Character,type World,type Bonds} from './model';
import {roster,strategies} from './roster';
import {week} from '../combat/formation';
import {simulateSiege,type SiegeResult} from '../combat/siege';
export {siegeWeeks,siegeBosses,siegeMissions,siegeStats} from '../combat/siege';
export const wallMarks=['回马','孤骑','寸土','同袍'] as const;
export const wallLoot=[[0,0,0,0],[120,80,2,2],[240,140,4,4],[300,180,5,5]] as const;
const frameMs=1100;
type Order={aim:number;out:number[]};
type Lineup=Order & {week:number;w:number;team:number[]};
type Inscription=Lineup & {wall:number};
type Report=Lineup & SiegeResult & {
  realm:number;aid:string;mob:number;started:number;seen:boolean;prior:number;earned:number[];gain:number[];stored?:number[];
};
export interface WallBook {
  marks:(Inscription|null)[];wins:number;plans?:number[];
  order?:Order;report?:Report;
}
type WallCharacter=Character & {wild?:{book:{ending:string;mob:number}[]}};
type WallWorld=World & {Wild?:{info(row:{mob:number}):{title:string}|undefined}};
const emptyMarks=() => [null,null,null,null];
const book=(b:Bonds):WallBook=>b.wall??(b.wall={marks:emptyMarks(),wins:0});
const pending=(r?:Report)=>!!r&&!r.seen;
const numberIn=(n:number,max:number,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const validOrder=(team:number[],aim:number,out:number[])=>numberIn(aim,1)&&Array.isArray(out)&&
  out.length<=2&&new Set(out).size===out.length&&out.every(id=>team.includes(id));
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
  const same=r?.week===stamp;
  const elapsed=!r||s.clock<r.started?Infinity:Math.floor((s.clock-r.started)/frameMs);
  const locked=lock(s),busy=pending(r);
  return {week:stamp,w,realm:same?r.realm:Math.floor(s.lv/9),aim:order.aim,out:order.out.slice(),
    best:same?Math.max(r.prior,r.rank):0,wins:j?.wins??0,marks:j?.marks??emptyMarks(),report:r??null,
    plans:(j?.plans??b?.strategy??roster.map(()=>0)).slice(),...relief(s,G,stamp),locked,
    block:locked||(b?.raid?'请先查看当前组队战报':busy?'请先查看守城战报':!team.length?'至少邀请一名挚友上阵':''),
    pending:busy,running:busy&&elapsed<r!.frames.length,step:r?Math.min(r.frames.length-1,elapsed):0};
}
export function wallPlan(s:Character,aim:number,out:number[]){
  const b=s.bonds;
  if(!b||lock(s)||pending(b.wall?.report)||!b.party.length||!validOrder(b.party,aim,out))return false;
  book(b).order={aim,out:out.slice()};return true;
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
function awards(r:SiegeResult,out:number[]){
  const end=r.frames[r.frames.length-1]!;
  return [r.frames.some(f=>f.flag==='beast'),out.length===1&&!!r.capture,r.rank===3&&end.wall<=10,!out.length]
    .flatMap((won,i)=>won&&r.rank>=2?[i]:[]);
}
function delta(rank:number,prior:number){
  return wallLoot[Math.max(prior,rank)]!.map((v,i)=>v-wallLoot[prior]![i]!);
}
export function wallStart(G:WallWorld,s:WallCharacter,aim:number,out:number[]){
  const b=s.bonds,info=wallInfo(s,G);
  if(!b||info.block||!validOrder(b.party,aim,out))return false;
  const {w,realm,aid,mob,plans,best:prior}=info;
  const lineup:Lineup={week:info.week,w,team:b.party.slice(),out:out.slice(),aim};
  // Resolve once on the chosen loadout. Replay, clock changes and the
  // background worker only advance the cursor through the resulting frames.
  const result=simulateSiege(G,{...s,bonds:{...b,strategy:plans}},{w,realm,aim,out:lineup.out,aid});
  const gain=delta(result.rank,prior),j=book(b);
  const earned=awards(result,out).filter(i=>!j.marks[i]);
  const wall=result.frames[result.frames.length-1]!.wall;
  tick(s,0);
  j.order={aim,out:out.slice()};
  j.plans=plans;
  for(const i of earned)j.marks[i]={...lineup,wall};
  if(result.rank===3)j.wins|=1<<w;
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
    x.team.length>0&&validOrder(x.team,x.aim,x.out);
  if(!j||lock(s)||!numberIn(j.wins,3)||!Array.isArray(j.marks)||j.marks.length!==4||
    !j.marks.every((mark,i)=>mark===null||validLine(mark)&&numberIn(mark.wall,i===2?10:100,1)&&
      (i!==0||mark.aim===0&&mark.out.length>0)&&(i!==1||mark.out.length===1)&&(i!==3||!mark.out.length))||
    j.order!==undefined&&(!j.order||!numberIn(j.order.aim,1)||!vec(j.order.out,2))||
    j.plans!==undefined&&(!Array.isArray(j.plans)||j.plans.length!==roster.length||
      !j.plans.every(v=>numberIn(v,strategies.length-1))))return false;
  const r=j.report;
  if(r===undefined)return !j.wins&&j.marks.every(v=>v===null);
  if(!validLine(r)||typeof r.seen!=='boolean'||!r.seen&&b.raid||
    !numberIn(r.realm,Math.floor(s.lv/9),2)||!numberIn(r.started,1e14)||!numberIn(r.prior,3)||
    !numberIn(r.rank,3)||!equal(r.gain,delta(r.rank,r.prior))||!text(r.aid)||!numberIn(r.mob,1e6,-1)||(r.mob===-1)!==!r.aid||
    r.stored!==undefined&&(!Array.isArray(r.stored)||r.stored.length!==4||!r.stored.every((v,i)=>numberIn(v,r.gain[i]!)))||
    !numberIn(r.kills,500)||!numberIn(r.breach,500)||!numberIn(r.capture,8)||!numberIn(r.back,9)||
    !Array.isArray(r.frames)||r.frames.length<1||r.frames.length>12||
    !Array.isArray(r.earned)||r.earned.length>4||new Set(r.earned).size!==r.earned.length||
    Math.max(r.prior,r.rank)===3&&!(j.wins&(1<<r.w)))return false;
  let wall=100;
  for(const [k,f] of r.frames.entries()){
    if(!f||!wall||f.t!==k+1||!pct(f.wall)||!pct(f.hp)||!pct(f.raidHP)||!numberIn(f.blades,10)||
      ![f.cut,f.leaked,f.stopped,f.take,f.mobs].every(n=>numberIn(n,500))||!numberIn(f.attack,1e14)||
      !['','turn','rescue','beast','rain','swords'].includes(f.flag)||!text(f.subject)||
      !lines(f.events)||!lines(f.tactic)||!Array.isArray(f.life)||f.life.length!==r.team.length+1||
      !f.life.every(pct)||!vec(f.onDuty,4)||f.onDuty.some(id=>!r.team.includes(id))||
      ![f.spent,f.reinforced,f.moved,f.strike,f.beast].every(v=>typeof v==='boolean')||
      f.wall!==Math.max(0,wall-f.take))return false;
    wall=f.wall;
  }
  const end=r.frames[r.frames.length-1]!;
  const rank=wall>0?(end.hp===0?3:2):(end.t>4?1:0);
  return r.rank===rank&&(rank!==2||end.t===12)&&
    r.earned.every(i=>numberIn(i,3)&&j.marks[i]?.week===r.week&&awards(r,r.out).includes(i));
}
