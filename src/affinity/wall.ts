// Multiplayer combat is shared. Only the campaign ledger and compact replay
// are persisted here. An unread defence occupies the same slot as a raid.
import {bossDay,tick,type Character,type World,type Bonds} from './model';
import {roster,strategies} from './roster';
import {week} from '../combat/formation';
import {runSiege,type SiegeResult} from '../combat/siege';
export {siegeKinds,siegeWeeks,siegeBosses,siegeMissions,siegeStats,siegeMoon,siegeDefense} from '../combat/siege';
export const wallMarks=['回马','孤骑','寸土','同袍','破阵','血月'] as const;
export const wallLoot=[[0,0,0,0],[120,80,2,2],[240,140,4,4],[300,180,5,5]] as const;
export const wallFrameMs=1600;
const legacyFrameMs=1100;
const rules=130;
const bloodMoonRules=127;
export const wallGates=['玉门关','雁门关','剑门关','镇妖关','龙骸关','天堑关','斩仙关'] as const;
// Four basic divine pieces. The final gate also recommends attack attunement.
export const wallLevels=Object.freeze([24,34,44,53,62,71,80]);
export const wallForge=Object.freeze([5,8,9,11,12,16,18]);
export const wallArrays=['万剑归宗','天地剑幕','剑气长河'] as const;
export const wallBlades=[
  {name:'斩妖',desc:'万剑归宗伤害 +15%'},
  {name:'镇山',desc:'城甲 +20%'},
  {name:'归鸿',desc:'夺营反击伤害 +20%'},
  {name:'流萤',desc:'开战多 3 剑'},
  {name:'寒江',desc:'天地剑幕拦截量 +20%'},
  {name:'焚天',desc:'剑气长河伤害 +20%'},
  {name:'长明',desc:'城防耐久上限 +10%'},
  {name:'问天',desc:'每次发动剑阵后返还 1 剑'}
] as const;
const fruitCaps=[300,400,500,600,700,800,1000] as const;
const lastGate=wallGates.length-1,allGates=(1<<wallGates.length)-1;
export const wallFirstKill=50;
type Route={gate:number;array:number;blade:number;heroPlan:number};
export function wallPrize(gate:number,rank:number){
  const prize:number[]=[...wallLoot[rank]!];
  if(rank>=2)prize[0]=fruitCaps[gate]!*(rank===2?4:5)/5;
  return prize;
}
type Order={aim:number;out:number[];chain?:boolean;hard?:boolean};
type MoonScore={gate?:number;week:number;rank:number;turn:number;wall:number;hp:number};
type Lineup=Order & {gate?:number;week:number;w:number;team:number[];rules?:number};
type Inscription=Lineup & {wall:number};
type Report=Lineup & SiegeResult & Partial<Route> & {
  priorFruit?:number;first?:boolean;bonus?:number;newBlades?:number[];
  realm:number;aid:string;mob:number;started:number;seen:boolean;prior:number;earned:number[];gain:number[];stored?:number[];
};
export interface WallBook {
  route?:Route;cleared?:number;slain?:number;
  marks:(Inscription|null)[];wins:number;plans?:number[];
  order?:Order;report?:Report;moon?:MoonScore;moonWins?:number;chainWins?:number;
}
type WallCharacter=Character & {wild?:{book:{ending:string;mob:number;grade:number;lv:number;wins:number;awakened:boolean}[]}};
type WallWorld=World & {Caravan?:{finish(s:WallCharacter,gate:number):boolean},Wild?:{info(row:{mob:number}):{title:string}|undefined}};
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
  const aid=row&&G?.Wild?.info(row)?.title;
  // A graduate's archived level and achievements survive release. Never
  // borrow stats from a different, currently active student.
  if(!row||!G||!aid)return {mob:-1,aid:''};
  const pct=100+row.grade*10+Math.min(10,row.wins)*5+(row.awakened?20:0);
  return {mob:row.mob,aid,aidPower:Math.round((26+2.5*row.lv)*G.Road.rankPower(row.lv)*pct/100)};
}
function recommended(ids:number[],w:number):Order{
  // Keep one companion alongside the hero when possible. Prefer damage
  // dealers on the sortie, without requiring any particular companion.
  const attackers=ids.filter(id=>[0,3,5,7].includes(roster[id]!.role));
  return {aim:w,out:[...attackers,...ids.filter(id=>!attackers.includes(id))]
    .slice(0,Math.min(2,Math.max(1,ids.length-1)))};
}
const validRoute=(r:Route,cleared:number,slain:number)=>!!r&&numberIn(r.gate,Math.min(lastGate,cleared))&&
  numberIn(r.array,wallArrays.length-1)&&numberIn(r.heroPlan,1)&&
  (numberIn(r.blade,cleared-1,-1)||r.blade===7&&slain===allGates);
export function wallRoute(s:Character,gate:number,array:number,blade:number,heroPlan:number){
  const b=s.bonds,route={gate,array,blade,heroPlan};
  if(!b||lock(s)||pending(b.wall?.report)||!validRoute(route,b.wall?.cleared??0,b.wall?.slain??0))return false;
  book(b).route=route;return true;
}
// Keep the fruit high-water mark separate from the highest result tier.
// A hold at a later pass can be worth more fruit than an earlier kill.
function weekPrize(r:Report){
  const prize=wallPrize(0,Math.max(r.prior,r.rank));
  if(r.rules===rules)prize[0]=Math.max(r.priorFruit!,wallPrize(r.gate!,r.rank)[0]!);
  return prize;
}
export function wallInfo(s:WallCharacter,G?:WallWorld){
  const b=s.bonds,j=b?.wall,r=j?.report,stamp=week(bossDay(s)),w=stamp%2;
  const team=b?.party??[],old=j?.order;
  const order=old&&validOrder(team,old.aim,old.out)?old:recommended(team,w);
  const same=r?.week===stamp,best=same?Math.max(r.prior,r.rank):0;
  const moon=j?.moon?.week===stamp?j.moon:null;
  const cleared=j?.cleared??0,slain=j?.slain??0,open=Math.min(lastGate,cleared);
  const route=j?.route??{gate:open,array:0,blade:-1,heroPlan:1};
  const weekLoot=same?weekPrize(r):wallPrize(0,0);
  const gateBest=moon&&moon.rank>=2?moon.gate??-1:-1;
  const frameMs=r&&r.rules===undefined?legacyFrameMs:wallFrameMs;
  const elapsed=!r||s.clock<r.started?Infinity:Math.floor((s.clock-r.started)/frameMs);
  const locked=lock(s),busy=pending(r);
  return {week:stamp,w,realm:route.gate+2,...route,open,cleared,slain,weekLoot,gateBest,aim:order.aim,out:order.out.slice(),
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
    .flatMap((won,i)=>won&&(i===3&&(version??0)>=bloodMoonRules?end.t>8||r.rank===3:r.rank>=2)?[i]:[]);
}
function delta(rank:number,prior:number){
  return wallLoot[Math.max(prior,rank)]!.map((v,i)=>v-wallLoot[prior]![i]!);
}
// The weekly prize ledger includes older normal battles. Compare the
// detailed record only against other blood moon encounters.
function better(a:MoonScore,b:MoonScore){
  if(a.rank>=2&&b.rank>=2&&a.gate!==b.gate)return (a.gate??-1)>(b.gate??-1);
  if(a.rank!==b.rank)return a.rank>b.rank;
  if(a.turn!==b.turn)return a.rank===3?a.turn<b.turn:a.turn>b.turn;
  if(a.hp!==b.hp)return a.hp<b.hp;
  return a.wall>b.wall;
}
export function wallStart(G:WallWorld,s:WallCharacter,aim:number,out:number[],chain=false){
  const b=s.bonds,info=wallInfo(s,G);
  if(!b||info.block||!allowed(b,aim,out,chain))return false;
  const {w,realm,aid,aidPower,plans,gate,array,blade,heroPlan,cleared,slain}=info;
  if(!validRoute(info,cleared,slain))return false;
  const lineup:Lineup={gate,week:info.week,w,team:b.party.slice(),out:out.slice(),aim,chain,hard:true,rules};
  // Resolve once on the chosen loadout. Replay, clock changes and the
  // background worker only advance the cursor through the resulting frames.
  return runSiege(G,{...s,bonds:{...b,strategy:plans}},
    {w,realm,aim,out:lineup.out,aid,aidPower,chain,array,blade,heroPlan},
    result=>{settleWall(s,b,info,lineup,result);G.Caravan?.finish(s,4)});
}
function settleWall(s:WallCharacter,b:Bonds,info:ReturnType<typeof wallInfo>,lineup:Lineup,result:SiegeResult){
  const {w,realm,aid,mob,plans,best:prior,gate,array,blade,heroPlan,cleared,slain}=info;
  const {aim,out,chain}=lineup;
  const first=gate===cleared&&result.rank>=2;
  const bonus=result.rank===3&&!(slain&(1<<gate))?wallFirstKill:0;
  const newBlades=first?[gate]:[];
  const j=book(b);
  j.route={gate,array,blade,heroPlan};
  j.cleared=cleared+Number(first);
  j.slain=slain|(result.rank===3?1<<gate:0);
  if(j.slain===allGates&&slain!==allGates)newBlades.push(7);
  const priorFruit=info.weekLoot[0]!;
  const gain=wallPrize(gate,result.rank).map((v,i)=>Math.max(0,v-info.weekLoot[i]!));
  gain[0]!+=bonus;
  j.marks=marksFor(j);
  const earned=awards(result,out,true,rules).filter(i=>!j.marks[i]);
  const {wall,hp,t:turn}=result.frames[result.frames.length-1]!;
  const score={gate,week:info.week,rank:result.rank,wall,hp,turn};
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
  j.report={...lineup,...result,gate,array,blade,heroPlan,first,bonus,newBlades,priorFruit,realm,aid,mob,prior,gain,earned,started:s.clock,seen:false};
  const room=[1e12-s.paths.fruit,1e12-s.paths.herbs,1e14-b.medals,1e14-b.shards];
  const stored=gain.map((v,i)=>Math.min(v,room[i]!));
  if(!equal(stored,gain))j.report.stored=stored;
  s.paths.fruit+=stored[0]!;s.paths.herbs+=stored[1]!;b.medals+=stored[2]!;b.shards+=stored[3]!;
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
function validCampaign(j:WallBook,r:Report){
  const {cleared,slain}=j,gate=r.gate!;
  if(cleared===undefined||slain===undefined||!numberIn(cleared,7)||!numberIn(slain,(1<<cleared)-1)||
    !validRoute(r as Route,cleared,slain)||!numberIn(r.rank,3)||!numberIn(r.prior,3)||
    !numberIn(r.wallMax,1e14,1)||!numberIn(r.armor,1e14)||
    typeof r.first!=='boolean'||r.first&&(gate+1!==cleared||r.rank<2)||
    r.rank>=2&&gate>=cleared||r.rank===3&&!(slain&(1<<gate))||
    r.bonus!==0&&(r.bonus!==wallFirstKill||r.rank!==3)||
    r.first&&r.rank===3&&!r.bonus)return false;
  const blades=r.first?[gate]:[];
  if(r.bonus&&slain===allGates)blades.push(7);
  if(!r.newBlades||!equal(r.newBlades,blades))return false;
  const prev=wallPrize(0,r.prior);
  if(!numberIn(r.priorFruit!,1000,prev[0]!)||
    (r.priorFruit!==prev[0]&&(r.prior<2||!fruitCaps.some((cap,i)=>i<cleared&&
      (cap*4/5===r.priorFruit||r.prior===3&&cap===r.priorFruit)))))return false;
  prev[0]=r.priorFruit!;
  const earned=wallPrize(gate,r.rank).map((v,i)=>Math.max(0,v-prev[i]!));
  earned[0]!+=r.bonus;
  if(!equal(r.gain,earned))return false;
  const m=j.moon;
  if(!m||m.gate!==undefined&&!numberIn(m.gate,m.rank>=2?cleared-1:Math.min(lastGate,cleared)))return false;
  const c=r.contributions,a=r.support;
  return Array.isArray(c)&&c.length===r.team.length+1&&c.every((v,i)=>v&&v.id===(i?r.team[i-1]:-1)&&
    [v.damage,v.taken,v.healed].every(n=>numberIn(n,1e14))&&numberIn(v.kills,500))&&
    !!a&&numberIn(a.damage,1e14)&&numberIn(a.kills,500)&&numberIn(a.blocked,1e14)&&
    c.reduce((sum,x)=>sum+x.kills,a.kills)===r.kills;
}
export function validWall(s:Character,b:Bonds){
  const j=b.wall;if(j===undefined)return true;
  const maxWeek=week(b.day);
  const vec=(a:number[],max:number)=>Array.isArray(a)&&a.length<=max&&new Set(a).size===a.length&&
    a.every(id=>numberIn(id,roster.length-1)&&!!b.people[id]);
  const validLine=(x:Lineup)=>!!x&&numberIn(x.week,maxWeek)&&x.w===x.week%2&&vec(x.team,4)&&
    x.team.length>0&&validOrder(x.team,x.aim,x.out)&&options(x)&&
    (x.rules===rules?numberIn(x.gate!,Math.min(lastGate,j.cleared??0)):x.gate===undefined)&&
    (x.rules===undefined||(x.rules===rules||x.rules===bloodMoonRules)&&x.hard===true&&typeof x.chain==='boolean');
  if(!j||lock(s)||!numberIn(j.wins,3)||!Array.isArray(j.marks)||(j.marks.length!==4&&j.marks.length!==wallMarks.length)||
    j.moonWins!==undefined&&(!numberIn(j.moonWins,3)||!!(j.moonWins&~j.wins)||!!j.moonWins!==!!j.marks[5])||
    j.chainWins!==undefined&&(!numberIn(j.chainWins,3)||!!(j.chainWins&~(j.moonWins??0)))||
    !j.marks.every((mark,i)=>mark===null||validLine(mark)&&numberIn(mark.wall,i===2?10:100,i===3&&(mark.rules??0)>=bloodMoonRules?0:1)&&
      (i!==0||(mark.aim===0||mark.chain)&&mark.out.length>0)&&(i!==1||mark.out.length===1)&&(i!==3||!mark.out.length)&&
      (i!==4||mark.chain)&&(i!==5||mark.hard&&!!((j.moonWins??0)&(1<<mark.w))))||
    j.order!==undefined&&(!j.order||!numberIn(j.order.aim,1)||!vec(j.order.out,2)||!options(j.order))||
    j.plans!==undefined&&(!Array.isArray(j.plans)||j.plans.length!==roster.length||
      !j.plans.every(v=>numberIn(v,strategies.length-1))))return false;
  const r=j.report;
  if(j.route!==undefined&&!validRoute(j.route,j.cleared??0,j.slain??0))return false;
  if(r?.rules!==rules&&(j.cleared!==undefined||j.slain!==undefined))return false;
  if(r===undefined)return !j.wins&&!j.moon&&!j.order?.hard&&j.chainWins===undefined&&j.marks.every(v=>v===null);
  if(!validLine(r))return false;
  const campaign=r.rules===rules,current=campaign||r.rules===bloodMoonRules,m=j.moon;
  const best=Math.max(r.prior,r.rank);
  // Legacy reports remain immutable, including their original prerequisite,
  // timeline and claims. Only a newly resolved battle adopts the new format.
  if(campaign){
    if(!validCampaign(j,r))return false;
  }else if(m?.gate!==undefined)return false;
  if(current){
    if(j.chainWins===undefined||j.marks.length!==wallMarks.length||j.order?.hard!==undefined||
      !m||r.second===undefined||r.losses===undefined||r.rank===3&&r.second&&!(j.chainWins&(1<<r.w)))return false;
  }else if(j.chainWins!==undefined||r.hard&&(r.prior!==3||!m)||j.order?.hard&&best!==3)return false;
  if(m!==undefined&&(!m||m.week!==r.week||!numberIn(m.rank,3)||!numberIn(m.turn,12,1)||!pct(m.hp)||!pct(m.wall)||
    (m.wall===0)!==(m.rank<2)||m.rank===3&&(m.hp!==0||!((j.moonWins??0)&(1<<r.w)))||
    m.rank===2&&(m.turn!==12||!m.hp)||m.rank>best||!current&&best!==3))return false;
  if(typeof r.seen!=='boolean'||!r.seen&&b.raid||
    !(campaign?r.realm===r.gate!+2:numberIn(r.realm,Math.floor(s.lv/9),2))||!numberIn(r.started,1e14)||!numberIn(r.prior,3)||
    !numberIn(r.rank,3)||
    !numberIn(r.second??0,8)||r.second&&(!r.chain||!r.capture||r.second<=r.capture)||
    !campaign&&!equal(r.gain,delta(r.rank,r.prior))||!text(r.aid)||!numberIn(r.mob,1e6,-1)||(r.mob===-1)!==!r.aid||
    r.stored!==undefined&&(!Array.isArray(r.stored)||r.stored.length!==4||!r.stored.every((v,i)=>numberIn(v,r.gain[i]!)))||
    !numberIn(r.kills,500)||!numberIn(r.breach,500)||!numberIn(r.capture,8)||!numberIn(r.back,9)||
    !Array.isArray(r.frames)||r.frames.length<1||r.frames.length>12||
    !Array.isArray(r.earned)||r.earned.length>wallMarks.length||new Set(r.earned).size!==r.earned.length||
    best===3&&!(j.wins&(1<<r.w)))return false;
  const limit=r.frames.length;
  if(r.capture>limit||r.second>limit||!r.out.length&&(r.capture||r.back))return false;
  const returnTurn=(r.chain?r.second:r.capture)||8;
  if(r.back!==(r.out.length&&returnTurn<limit?returnTurn+1:0))return false;
  let wall=100,hp=r.wallMax;
  for(const [k,f] of r.frames.entries()){
    if(!f||!wall||f.t!==k+1||!pct(f.wall)||!pct(f.hp)||!pct(f.raidHP)||!numberIn(f.blades,campaign?20:10)||
      ![f.cut,f.leaked,f.stopped,f.take,f.mobs].every(n=>numberIn(n,500))||!numberIn(f.attack,1e14)||
      !['','turn','rescue','beast','rain','swords'].includes(f.flag)||!text(f.subject)||
      !lines(f.events)||!lines(f.tactic)||!Array.isArray(f.life)||f.life.length!==r.team.length+1||
      !f.life.every(pct)||!vec(f.onDuty,4)||f.onDuty.some(id=>!r.team.includes(id))||
      ![f.spent,f.reinforced,f.moved,f.strike,f.beast].every(v=>typeof v==='boolean')||
      f.reinforced!==!!(r.capture&&f.t>=r.capture)||f.moved!==!!(r.back&&f.t>=r.back)||
      current&&typeof f.next!=='boolean'||(f.next??false)!==!!(r.chain&&r.capture&&f.t>r.capture&&f.t<=returnTurn)||
      f.wall!==Math.max(0,wall-f.take))return false;
    if(campaign){
      if(!numberIn(f.wallHP,hp)||Math.ceil(100*f.wallHP/r.wallMax)!==f.wall||
        !numberIn(f.cast,2,-1)||f.cast>=0&&f.cast!==r.array||f.spent!==(f.cast>=0)||
        ![f.blocked,f.counter,f.swordDamage,f.aidDamage].every(v=>numberIn(v,1e14))||!numberIn(f.volley,2))return false;
      hp=f.wallHP;
    }
    wall=f.wall;
  }
  if(campaign&&(
    r.frames.reduce((sum,f)=>sum+f.counter+f.aidDamage+f.swordDamage,0)!==r.support.damage||
    r.frames.reduce((sum,f)=>sum+f.blocked,0)!==r.support.blocked||
    r.frames.reduce((sum,f)=>sum+f.cut+f.stopped,0)!==r.kills))return false;
  const end=r.frames[r.frames.length-1]!;
  const rank=wall>0?(end.hp===0?3:2):(end.t>4?1:0);
  if(r.losses!==undefined&&(!Array.isArray(r.losses)||r.losses.length!==5||
    !r.losses.every(pct)||r.losses.reduce((n,v)=>n+v,0)!==100-wall))return false;
  if(r.hard&&m&&better({gate:r.gate,week:r.week,rank,turn:end.t,hp:end.hp,wall},m))return false;
  return r.rank===rank&&(rank!==2||end.t===12)&&
    r.earned.every(i=>numberIn(i,wallMarks.length-1)&&j.marks[i]?.week===r.week&&awards(r,r.out,r.hard,r.rules).includes(i));
}
