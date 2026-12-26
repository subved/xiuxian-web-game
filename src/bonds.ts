import {roundedArtsVersion} from './combat/balance';
import {modernBreak,signatureBreak,trials,specialText,effectText,validOmens} from './combat/world-break';
import {breakIntro,breakLive,breakReport,breakSummary} from './combat/encounter-report';
import {bossPlanReason} from './affinity/boss-plans';
import {validOath} from './combat/oath';
import {halfGuide,halfMove} from './combat/half-strike';
import {bossGuide,bossTell,validLegend} from './combat/legend';
import * as Wall from './affinity/wall';
import * as Letters from './affinity/memories';
import * as R from './affinity/roster';
import * as M from './affinity/model';
import * as C from './affinity/relationship';
import * as P from './affinity/party';
import {interludes,stories} from './affinity/stories';
import {fixedSpecial,selectTargets,strikeAt} from './combat/charged';
import {companionInfo,companionEffect} from './combat/companion';
import {guardTactic} from './combat/round';

const last=R.roster.length-1;
const num=(v:number,max=1e14,min=0)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const vec=(v:number[],length:number,max=1e12)=>Array.isArray(v)&&v.length===length&&v.every(n=>num(n,max));
const unique=(ids:number[])=>new Set(ids).size===ids.length;
const check=(o:object)=>!!o&&Object.values(o).every(x=>typeof x==='boolean'||num(x));
// Read-only compatibility with fights already paid for before V20.56.
// The legacy max is checked here only; no new match uses these percentages.
function archivedHP(m:M.Match){
  const base=Math.round(1.099**P.bossLevel(m.target)*(m.target===8?1180:1580+m.target*75));
  const scale=m.magic?([100,100,75,85,95,100][m.team.length]??100):100;
  return Math.round(base*P.healthScale[m.difficulty!]!*scale/100);
}
// Check the newly saved intents only after validating the team. Reconstruct
// the warning from the same end-of-round snapshot, without advancing combat.
function validCharges(m:M.Match,q:M.BossProgress){
  const {lock,echo,echoResult,resisted,strikeCast,strikeBroken}=q;
  if(m.rules!==74&&m.rules!==75)return [lock,echo,echoResult,resisted,strikeCast,strikeBroken].every(v=>v===undefined);
  const live=!m.status&&m.hp>0&&m.team.some(u=>u.hp>0);
  const modern=modernBreak(m);
  const due=m.legend?.omens?.halfDue;
  if(due!==undefined){
    // A health charge or echo may own the crossing round itself. Every
    // subsequent free round must begin with the deferred half strike.
    if(live&&!fixedSpecial(m,due)&&!q.used)return false;
    for(let t=due+1;t<=m.turn;t++)if(!fixedSpecial(m,t))return false;
  }
  if(m.legend?.half&&fixedSpecial(m,m.legend.half))return false;
  if(live&&strikeAt(m.turn+1)&&(modern||q.used===q.reached)){
    const slots=selectTargets(m);
    if(!Array.isArray(lock)||lock.length!==slots.length||slots.some((slot,i)=>lock[i]!==slot))return false;
  }else if(lock!==undefined)return false;
  const strikes=Number(m.turn>=8)+Number(m.turn>=18);
  if(strikeCast!==undefined&&!num(strikeCast,strikes)||
     strikeBroken!==undefined&&!num(strikeBroken,strikes-(strikeCast??0))||
     resisted!==undefined&&!num(resisted,q.used+strikes))return false;
  if(echoResult!==undefined&&(!q.broken||m.turn<4||echoResult!=='cast'&&echoResult!=='blocked'))return false;
  if(echo!==undefined){
    const reserved=(t:number)=>modern?fixedSpecial(m,t)||m.legend?.half===t:P.surgeAt(m,t);
    if(!live||!echo||echo.index!==0||echoResult!==undefined||!q.broken||q.used!==q.broken||
       !num(echo.due,Math.min(m.cap,m.turn+2),4)||reserved(echo.due-2))return false;
    // A due echo waits for fixed specials, a delayed half strike or the
    // second gate. Check the executed half round, not the crossing round.
    let remaining=q.used-1;
    for(let t=echo.due;t<=m.turn;t++)
      if(!reserved(t)&&!strikeAt(t)&&--remaining<0)return false;
  }else if(live&&m.turn+2<=m.cap&&q.broken&&q.used===q.broken&&echoResult===undefined)return false;
  return true;
}
// The hero and a wild pet can both cast 天罡震岳 alongside 焰铠 and the awakened tower.
const maxHeroReflect=1.25+1.25+.75+.22;
// The encounter snapshot is authoritative even if a player changes a loadout
// or gains affinity while the fight is put away. Older encounters have none
// of these fields and keep their original rotation through settlement.
function validArts(m:M.Match){
  const state=m.bossState;
  for(const u of m.team){
    const r=u.response;
    if(r!==undefined&&(!r||!P.ordered(m)||!m.turn||P.initiative(u.id)>=(m.kind===4?P.stars[m.target]!.speed:P.bossInitiative(m.target))||
       !Number.isFinite(r.guard)||r.guard<0||r.guard>1||
       !Number.isFinite(r.reflect)||r.reflect<0||r.reflect>(u.id<0?maxHeroReflect:3)||
       !num(r.thorns,u.id<0?u.max:0)||r.seal!==undefined&&r.seal!==true))return false;
  }
  if(m.team[0]!.arts===undefined)return state===undefined&&m.team.every(u=>u.arts===undefined);
  if(m.kind===0&&m.formation===undefined){
    if(!state||typeof state!=='object'||Array.isArray(state)||
       Object.keys(state).some(key=>key!=='silence'&&key!=='howl'&&key!=='initiative')||
       state.initiative!==undefined&&state.initiative!==true||
       state.silence!==undefined&&(m.target!==3||typeof state.silence!=='boolean')||
       state.howl!==undefined&&(m.target!==8||!num(state.howl,2)))return false;
  }else if(m.kind!==4&&state!==undefined)return false;
  const slots=(m.magic??m.archived)?.active?.length??0;
  return m.team.every(u=>{
    const a=u.arts,hero=u.id===-1;
    if(!a||!vec(a.counts,hero?3:2,m.turn)||a.counts.reduce((n,v)=>n+v,0)>m.turn||
       !vec(a.cd,2,hero?0:7)||a.cd[0]>4)return false;
    if(hero)return a.favor===0&&a.choice===0&&a.ember===undefined&&a.counts.every((v,i)=>!v||i<slots);
    if(a.ember!==undefined&&(!a.ember||!a.counts[1]||!num(a.ember.turns,2,1)||
       !num(a.ember.damage,Math.max(1,u.atk),1)))return false;
    return num(a.favor,1000,10)&&num(a.choice,P.companionUnlock.length-1)&&
      (a.choice===0||a.favor>=P.companionUnlock[a.choice]!);
  });
}
function validFight(m:M.Match,b:M.Bonds){
  const form=m?.formation;
  const hunt=m?.kind===4;
  const currentWorld=!hunt&&(m?.rules===70||m?.rules===74||m?.rules===75);
  if(currentWorld&&(m.kind!==0||form!==undefined||!m.status&&m.turn>=P.worldRounds))return false;
  if(form!==undefined&&(!num(form,2)||!m.drill||m.difficulty!==0||m.target!==P.formations[form]!.boss))return false;
  const cap=hunt?(m.cap===P.oldHuntRounds?P.oldHuntRounds:P.huntRounds):form!==undefined?P.formations[form]!.cap:currentWorld?P.worldRounds:m?.kind===0?15:10;
  if(!m||!num(m.kind,4)||!num(m.target,hunt?6:m.kind===3?last:m.kind===0?8:7)||(m.kind===0&&!P.worldIds.includes(m.target))||
    !num(m.status,3)||!num(m.turn,m.cap)||m.cap!==cap||!num(m.when,b.day)||
    (m.kind===0&&!m.drill&&m.when!==b.worldDay)||(m.kind===3&&!b.people[m.target])||
    !num(m.max)||!m.max||!num(m.hp,m.max)||!num(m.earned,m.kind===3?6:4)||!num(m.event,5)||
    !num(m.charge,3)||!num(m.pair,R.links.length-1,-2)||!num(m.art,24,-1)||!num(m.artifact,9,-1)||
    !Number.isFinite(m.pet)||m.pet<0||m.pet>1000||!Array.isArray(m.team)||!m.team.length||m.team.length>5||
    m.team[0]?.id!==-1||!num(m.focus,m.team.length-1)||
    !Array.isArray(m.logs)||m.logs.length>48||m.logs.some(x=>typeof x!=='string'||x.length>160))return false;
  if(m.goldPill!==undefined&&m.goldPill!==true)return false;
  if(m.petRestored!==undefined&&(m.petRestored!==true||m.rules!==64||
    m.moves?.style!==4||!m.magic?.kit||m.pet!==m.magic.kit.pet))return false;
  if(m.teamDamage!==undefined&&(!hunt&&m.kind!==0||form!==undefined||!num(m.teamDamage,16*m.max)))return false;
  if(m.bleed!==undefined&&(m.kind!==0||m.target!==8||!m.bleed||!num(m.bleed.slot,m.team.length-1)||!num(m.bleed.turns,2,1)))return false;
  if(m.kind===0&&m.target===8&&(!m.magic||m.earned>2))return false;
  if(m.magic!==undefined){
    const a=m.magic;
    if(m.kind===0&&form===undefined){
      if(m.teamDamage!==m.team.reduce((sum,u)=>sum+(u?.dealt??0),0)||m.team.length<2||
        m.difficulty!==P.trialLevel||typeof m.drill!=='boolean')return false;
    }else if(!hunt&&m.rules!==56&&m.rules!==65)return false;
    if(!a||a.balance!==undefined&&!roundedArtsVersion(a.balance)||a.balance!==a.kit?.balance||
      !num(a.sect,4,-1)||!Array.isArray(a.active)||a.active.length>3||
      !a.active.every(i=>num(i,24))||!unique(a.active)||!vec(a.cd,25,10)||!vec(a.factors,25,100000)||
      a.ember!==undefined&&(!a.ember||!num(a.ember.turns,2,1)||!num(a.ember.damage,1e12,1)))return false;
  }
  if(m.rules!==undefined&&((m.rules!==56&&m.rules!==64&&m.rules!==65&&!currentWorld&&!hunt)||!m.magic))return false;
  if(m.phoenix!==undefined&&m.phoenix!==true)return false;
  if((m.rules===65||currentWorld||hunt)&&!m.magic?.kit)return false;
  if(currentWorld||m.rules===64||m.rules===65&&m.kind===0&&form===undefined){
    const q=m.moves;
    if(m.kind!==0||form!==undefined||!q||!num(q.reached,2)||!num(q.used,q.reached)||q.used>m.turn||
      !num(q.broken,q.used))return false;
    if(m.rules===64&&(!num(q.style!,4,-1)||!Number.isFinite(q.potency)||q.potency!<0||
      q.potency!>(q.style===0?1.56:q.style===2 ? .096 : q.style===3 ? .34 : 0)))return false;
  }else if(m.moves!==undefined)return false;
  if(m.peak!==undefined&&(m.kind!==0||form!==undefined||!num(m.peak,m.max)))return false;
  if(m.drill!==undefined||m.difficulty!==undefined||m.tally!==undefined){
    if(m.kind!==0||typeof m.drill!=='boolean'||!num(m.difficulty!,2)||!m.tally||
      !num(m.tally.uses,m.turn)||!num(m.tally.damage)||!num(m.tally.blocked))return false;
    if(form===undefined){
      if(currentWorld){
        if(m.max!==P.worldHP(m.target)||m.power!==(m.rules===75?P.worldPower:P.v74WorldPower)(m.target))return false;
      }else if(m.rules===56||m.rules===64||m.rules===65){
        const power=m.rules===56?P.previousWorldPower(m.target):m.rules===64?P.v64WorldPower(m.target):P.v65WorldPower(m.target);
        const hp=m.rules===65?P.v65WorldHP(m.target):P.previousWorldHP(m.target);
        if(m.max!==hp||m.power!==power)return false;
      }else if(m.max!==archivedHP(m))return false;
    }
  }
  for(const k of ['combo','auto','first'] as const)if(typeof m[k]!=='boolean')return false;
  if(![m.power,m.shield,m.minions,m.poison,m.burn,m.phase,m.weaken,m.mastery,m.tactic,m.ward].every(n=>num(n)))return false;
  return m.team.every(u=>u&&num(u.id,last,-1)&&(u.id===-1||b.people[u.id])&&
    num(u.hp,u.max)&&num(u.max)&&u.max>0&&num(u.plan,6)&&num(u.role,7)&&typeof u.revived==='boolean'&&
    [u.atk,u.def,u.skill,u.dealt,u.taken,u.healed,u.control,u.guard,u.frozen].every(n=>num(n)))&&unique(m.team.map(u=>u.id))&&
    (hunt?P.validHuntFight(m)&&P.validHuntResult(m,b):m.hunt===undefined&&m.huntPrize===undefined)&&
    validLegend(m)&&validOmens(m)&&validOath(m)&&validArts(m)&&(!m.moves||validCharges(m,m.moves));
}
function validatePartners(b:M.Bonds,clock:number){
  const valid=(m:M.Marriage)=>num(m.wedding,clock)&&typeof m.dual==='boolean'&&num(m.home,2)&&
    num(m.pledge,14)&&num(m.decor)&&num(m.petals);
  if(b.version===1){
    // Old endings can include former partners. Only the current vow migrates.
    const old=b as M.Bonds & Omit<M.Marriage,'id'>;
    const {wedding,dual,home,pledge,decor,petals}=old;
    const marriage={id:b.partner,wedding,dual,home,pledge,decor,petals};
    if(b.partners!==undefined||!valid(marriage))return false;
    b.partners=b.partner<0?[]:[marriage];
    for(const key of ['wedding','dual','home','pledge','decor','petals'] as const)Reflect.deleteProperty(old,key);
    b.version=2;
  }
  if(b.version!==2||!Array.isArray(b.partners)||b.partners.length>b.people.length)return false;
  const ids=new Set<number>();
  for(const m of b.partners){
    if(!m||!num(m.id,b.people.length-1)||ids.has(m.id)||!valid(m))return false;
    const p=b.people[m.id];
    if(!p?.token||!p.confess||m.id!==R.bambooId&&p.chapter!==8)return false;
    ids.add(m.id);
  }
  return ids.size?ids.has(b.partner):b.partner===-1;
}
function validate(s:M.Character){
  const b=s.bonds;
  if(b===undefined)return true;
  // The pre-20.6 arrays used stable IDs 0–19. Never renumber contacts,
  // pending letters, partner lists, team members or strategy assignments.
  if(Array.isArray(b?.people)&&Array.isArray(b.strategy)&&b.people.length===20&&b.strategy.length===20){
    b.people.push(null);b.strategy.push(0);
    if(Array.isArray(b.memories)&&b.memories.length===Letters.totalLetters-1)b.memories.push(0);
  }
  const book=b?.towerBook;
  if(book!==undefined&&(s.paths.floor!==81||!book||!num(book.week,P.week(b.day))||!vec(book.times,3,12)||
     !vec(book.best,3,12)||!num(book.flawless,7)||!num(book.allies,2**R.roster.length-1)||
     book.best.some((v,i)=>v>P.formations[i]!.cap||book.times[i]!>P.formations[i]!.cap||
       book.times[i]&&(!v||v>book.times[i]!))))return false;
  if(b?.raid?.formation!==undefined&&s.paths.floor!==81)return false;
  if(b?.wolfBest!==undefined&&!num(b.wolfBest,P.worldRounds,1))return false;
  if(b?.autoPlans!==undefined&&!num(b.autoPlans,3,1))return false;
  if(b?.worldLesson!==undefined&&b.worldLesson!==true)return false;
  if(b?.worldUsed!==undefined&&(b.worldDay<0||!num(b.worldUsed,M.worldLimit,1)))return false;
  if(b?.seen!==undefined&&(!b.seen||!num(b.seen.mail,b.serial)||!num(b.seen.letters,2**Letters.totalLetters-1)||
     !num(b.seen.arrivals,2**R.roster.length-1)))return false;
  if(b?.honors!==undefined&&!vec(b.honors,14,P.worldRounds))return false;
  if(!b||!num(b.day,R.today(s.clock))||!num(b.elapsed,M.timeSlice-1)||!num(b.partner,R.roster.length-1,-1)||!num(b.chosen,last,-1)||
    !num(b.flying,last)||!num(b.ascend,2)||!num(b.joints,8191)||!num(b.victories,255)||
    ![b.worldDay,b.expDay,b.leagueDay].every(d=>num(d,b.day,-1))||
    ![b.hours,b.serial,b.medals,b.shards,b.gear,b.leagueWins,b.visited,b.worldWins].every(n=>num(n))||
    !num(b.heroArt,b.ascend===2?6:5)||
    typeof b.heroRelic!=='boolean'||!vec(b.gifts,12)||!vec(b.strategy,R.roster.length,6)||
    !Array.isArray(b.people)||b.people.length!==R.roster.length||!Array.isArray(b.party)||b.party.length>4||
    !unique(b.party)||b.party.some(i=>!num(i,last)||!b.people[i])||
    !P.validHunts(s,b)||!Wall.validWall(s,b)||!validatePartners(b,s.clock)||
    b.ascend&&!b.people[b.flying])return false;
  // A missing inventory identifies a save from before V20.75. Once created,
  // even eight zeroes are authoritative (materials may already be spent).
  if(b.ores===undefined)b.ores=P.worldIds.map(id=>M.bit(b.victories,P.victoryId(id))?P.firstOre:0);
  if(!vec(b.ores,P.worldIds.length))return false;
  if(b.people[R.bambooId]&&!s.clears[0]||b.bambooPending!==undefined&&
     (b.bambooPending!==true||!b.people[R.bambooId]||M.marriage(b,R.bambooId)))return false;
  for(const [id,p] of b.people.entries()){
    if(p===null)continue;
    // Before V20.12 these six people could be met by rank alone. Their
    // existing relationships remain valid even without the new clear.
    if(p?.arrival!==undefined){
      const scene=R.meetingFor(id);
      if(!scene||id===R.bambooId||!s.clears[scene.zone]||
         (p.arrival!==M.pendingArrival&&p.arrival!==M.archivedArrival))return false;
    }
    if(p&&p.sent===undefined)p.sent=0;
    if(!check(p)||!Object.keys(M.contact(s,0)).every(key=>Object.hasOwnProperty.call(p,key))||
       !num(p.lv,80)||!num(p.chapter,8)||!num(p.points,1000,10)||!num(p.mood,3)||!num(p.where,7)||
       !num(p.need,2)||!num(p.side,7)||!num(p.hidden,3)||!num(p.skill,10,1)||!num(p.gear,10)||
       !num(p.style,2)||p.choice!==undefined&&!num(p.choice,P.companionUnlock.length-1)||
       typeof p.confess!=='boolean'||typeof p.token!=='boolean')return false;
  }
  if(b.memories!==undefined&&(!vec(b.memories,Letters.totalLetters,5)||
     b.memories.some((state,i)=>state&&!b.people[Letters.author(i)])))return false;
  const valid=Array.isArray(b.mail)&&b.mail.length<=40&&b.mail.every(m=>m&&num(m.from,last)&&b.people[m.from]&&
     num(m.kind,9)&&num(m.id,b.serial)&&num(m.gift,11)&&num(m.stamp)&&typeof m.claimed==='boolean'&&
     (m.visited===undefined||m.kind===2&&m.visited===true))&&
    unique(b.mail.map(m=>m.id))&&(b.raid===null||validFight(b.raid,b));
  // Retire live V20.98 deadlines, without a retroactive hit. Completed
  // reports keep their original result and do not run settlement again.
  const raid=b.raid;
  // A V20.133 save may still promise a bonus for the next round. Retire
  // just that outstanding message, leaving historical damage and logs intact.
  if(valid&&raid&&!raid.status&&raid.legend?.omens?.version===133&&raid.legend.omens.records.some(r=>r.broken&&r.round===raid.turn)){
    const prefix='第 '+raid.turn+' 轮 · ';
    raid.logs=raid.logs.map(l=>l.startsWith(prefix)&&l.includes('破招成功')?
      l.replace(' · 下轮首领承伤 +20%',' · 免除本次追加重击'):l);
  }
  if(valid&&raid?.oath&&!raid.status){
    if(!raid.oath.phase&&raid.hp*2>raid.max)raid.legend!.half=0;
    if(raid.oath.phase===1)raid.logs=raid.logs.filter(l=>!l.includes(' · 速攻 · '));
    delete raid.oath;
  }
  return valid;
}
// One local calendar record per character, shared by all world bosses. Backups
// and imports keep the later date, then the higher count on that date.
export function reconcile(s:M.Character,used:number,count=1){
  if(!num(used,M.bossDay(s))||!num(count,M.worldLimit,1))return;
  const b=M.bonds(s);
  if(used<b.worldDay||used===b.worldDay&&count<=M.worldCount(b))return;
  if(used>b.day)M.tick(s,0);
  // A still older pending encounter has already been superseded on this device.
  if(b.raid?.kind===0&&!b.raid.drill)b.raid=null;
  b.worldDay=used;b.worldUsed=count;
}
// The next skill rank and the companion's current realm share the same nine price bands.
const trainingPrices=Object.freeze([3,5,8,12,18,25,35,50,70]);
const skillPrice=(skill:number)=>trainingPrices[skill-1]??0;
const levelPrice=(lv:number)=>lv>=80?0:trainingPrices[Math.floor(lv/9)]??0;
export function spend(s:M.Character,k:number,i:number){
  const b=M.bonds(s),p=b.people[i];
  if(k===0&&p){
    const cost=skillPrice(p.skill);
    if(!cost||b.shards<cost)return false;
    b.shards-=cost;p.skill++;return true;
  }
  if(k===1&&p){
    const cost=levelPrice(p.lv);
    if(!cost||b.medals<cost)return false;
    b.medals-=cost;p.lv++;p.need=0;return true;
  }
  if(k===2&&b.medals>=2&&R.gifts[i]){b.medals-=2;b.gifts[i]!++;return true}
  // IDs 3 and 4 belonged to retired hero upgrades. Never reuse them.
  if(k===5&&p&&b.medals>=6&&!p.style){b.medals-=6;p.style=1;return true}
  return false;
}
export function giftEquipment(p:M.Friend,q:number){
  return {gear:Math.min(10,p.gear+(q>=3?2:1)),points:p.points+M.change(p,10)};
}
export function equip(s:M.Character&{bag:{id:number;locked:boolean;q:number;forge?:number}[]},i:number,id:number,available:{id:number}[]){
  const p=M.bonds(s).people[i],item=s.bag.find(o=>o.id===id);
  if(!p||p.points<200||p.gear>=10||M.bit(p.acts,12)||!item||item.locked||item.forge||item.q>=5||!available.some(x=>x.id===id))return false;
  Object.assign(p,giftEquipment(p,item.q));
  s.bag.splice(s.bag.indexOf(item),1);p.acts|=1<<12;return true;
}
Object.assign(globalThis,{YunBonds:{...R,...M,...C,...P,...Wall,...Letters,stories,interludes,validate,reconcile,trainingPrices,skillPrice,levelPrice,spend,equip,giftEquipment,
  bossPlanReason,breakIntro,breakLive,breakReport,breakSummary,fixedSpecial,trials,signatureBreak,modernBreak,specialText,effectText,
  guardTactic,companionInfo,companionEffect,bossGuide,bossTell,halfGuide,halfMove}});
