import {bossPlans} from './boss-plans';
export {bossPlans,usesBossPlan,setBossPlan} from './boss-plans';
import {openingDelay} from '../combat/companion';
import {roster,links,strategies} from './roster';
import {add,bit,bonds,bossDay,type Character,type World,type Unit,type Match,type Friend} from './model';
import {formations,prepare,finishFormation} from '../combat/formation';
export {formations,formationInfo,floorFor,week,formationStats} from '../combat/formation';
import {bosses} from '../combat/catalog';
import {resolveRound,type RoundEvent} from '../combat/round';
import {healthScale} from '../combat/world';
import {raidBoss,raidFor,raidFormat} from '../combat/raid';
import {raidLock,openRaid,settleRaid,damageTotal,prize} from './raids';
export {damageTotal,progress,raidLoot,prize} from './raids';
export {raidBoss,raidFor,raidRoster,raidFormat,raidStage,raidOrder,worldOrder,huntOrder} from '../combat/raid';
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
  if(!p||p.chapter<3||p.points<200||b.party.length>=raidFormat.max-1)return false;
  b.party.push(i);return true;
}
export const difficultyNames=['普通','试炼','绝境'];
export function lock(s:Character,kind:number,id:number,drill=false){
  const b=bonds(s);
  if(b.wall?.report&&!b.wall.report.seen)return '请先到组队查看守城战报';
  if(b.raid)return '请先完成当前战斗并查看战报';
  if(kind===3){
    const p=b.people[id];
    return !p||p.points<100?'成为道友后开放':bit(p.acts,7)?'今日已切磋':'';
  }
  const boss=raidBoss(kind,id);
  if(boss)return raidLock(s,boss,drill);
  if(kind===1||kind===2)return '该历练已结束';
  return kind===0?'未知首领':kind===4?'仅可挑战今日星宿':'未知试炼';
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
  const boss=raidFor({kind,target,formation});
  const b=bonds(s);
  if(formation!==undefined){
    if(!Number.isInteger(formation)||formations[formation]?.boss!==target||s.paths.floor!==81||
       b.raid||b.wall?.report&&!b.wall.report.seen||!b.party.length||!drill||legacyLevel!==0||kind!==0)return false;
  }else if(!Number.isInteger(legacyLevel)||!healthScale[legacyLevel]||typeof drill!=='boolean'||
    (boss?.family!=='world'&&legacyLevel)||(kind===3&&drill)||lock(s,kind,target,drill))return false;
  const d=bossDay(s),ids=kind===3?[]:b.party.slice(0,raidFormat.max-1);
  // Snapshot only the effective plan. Tower formations and friendly
  // matches are never configured by the two boss preferences.
  const plans=boss?bossPlans(s,kind,target):ids.map(i=>b.strategy[i]!);
  const {team,magic}=prepareParty(G,s,ids,plans);
  const art=s.active[0]??-1;
  const m:Match={rules:65,magic,kind,target,when:d,turn:0,cap:10,team,hp:0,max:0,power:0,
    shield:0,minions:0,poison:0,burn:0,charge:0,weaken:0,phase:0,logs:[],status:0,earned:0,first:false,
    auto:true,focus:0,tactic:0,pair:combo(s,ids),pet:magic.kit!.pet,artifact:s.paths.artifact,combo:false,
    art,mastery:art<0?0:s.known[art]!,ward:b.partners.reduce((v,m)=>ids.includes(m.id)?Math.max(v,m.pledge+1):v,0),event:0};
  if(boss)openRaid(G,s,m,boss,drill);
  else if(formation!==undefined){
    m.difficulty=0;m.drill=true;m.tally={uses:0,damage:0,blocked:0};
    prepare(G,m,formation);
  }else{
    const p=b.people[target]!,lv=Math.min(80,Math.max(p.lv,s.lv-6));
    const base=1.099**lv,realm=Math.floor(lv/9);
    m.max=m.hp=Math.round(base*(660+realm*1280));m.power=Math.round(base*(28+realm*6));
    p.acts|=1<<7;
  }
  b.raid=m;
  return true;
}
export const nameOf=(m:Match)=>raidFor(m)?.name??(m.formation!==undefined?formations[m.formation]!.name:m.kind===3?roster[m.target]!.name:m.kind===2?'镇岳金狮 · 宗门大比':m.kind===1?'镇岳金狮 · 试剑台':bosses[m.target]![0]);
function settle(s:Character,m:Match){
  const b=bonds(s);if(m.status)return;
  const win=!m.hp;m.status=win?1:2;
  const boss=raidFor(m);
  if(boss)return settleRaid(s,m,boss);
  if(m.formation!==undefined)return finishFormation(b,m);
  if(m.drill)return;
  if(m.kind===3){m.earned=add(b.people[m.target]!,win?6:3);return}
  // Import-only expedition and league matches.
  if(win&&m.kind===2){b.leagueWins++;s.paths.wisdom+=3}
  if(win&&m.kind===1)b.gifts[(m.when+1)%12]!++;
  b.medals+=prize(m);b.shards+=m.earned;
  for(const u of m.team.slice(1))add(b.people[u.id]!,win?10:2);
}
export function turn(G:World,s:Character,legacyManual=false,publish?:(event:RoundEvent)=>void){
  const b=bonds(s),m=b.raid;
  if(!m||m.status||legacyManual)return false;
  if(m.teamDamage===undefined&&raidFor(m))m.teamDamage=damageTotal(m);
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
