import {currentBalance,usesGrowthTable,type Balance} from '../combat/balance';
import {bambooId,day,firstMeetings,meetingAt,meetingFor,roster,today} from './roster';
export const romanceTargets={opposite:'异性',same:'同性',any:'任意'} as const;
export interface Character {
  clock:number; created:number; lv:number; sect:number; name:string; sex:string; stones:number; kills:number; crafted:number;
  pills:number[]; clears:number[]; active:number[]; known:number[];
  paths:{herbs:number;iron:number;wisdom:number;fruit:number;companion:number;artifact:number;artLv:number;rank:number[];floor:number};
  bonds?:Bonds; romanceTarget:keyof typeof romanceTargets;
}
export interface Magic {
  balance?:Balance;
  divinity?:import('../combat/divinity').Divinity;
  active:number[];sect:number;factors:number[];cd:number[];
  stats?:{hp:number;atk:number;def:number;crit:number;critDmg:number};
  kit?:import('../combat/treasure').Kit & {companion:number;pet:number;gold:boolean};seed?:number;
  weave?:{shell?:number;echo?:true};ember?:{turns:number;damage:number};
}
export interface ArtCue {
  link?:{kind:'same'|'grow'|'counter';from:number;to:number;name:string};
  chain?:string;hot?:boolean;pulse?:number;
}
export interface Cast {id?:number;frozen?:boolean;cost?:number;arts?:ArtCue;damage:number;heal:number;guard:number;reflect:number;thorns:number;stun:boolean;critical:boolean;notes:string[]}
export interface World {
  Road:{rankPower(lv:number):number};
  Furnace?:{see(s:Character,name:string):void;challenge(s:Character,name:string):void};
  partyArts(s:Character):Magic;
  raidGuard(book:Magic,hero:Unit,turn:number,move:boolean,rage:boolean,openingHp:number):Defense;
  raidCast(book:Magic,hero:Unit,hp:number,max:number,sealed:boolean,
    target:{turn:number;openingHp:number;frozen?:boolean;afterBoss?:boolean;shield:number;rage:boolean;def:number;boss:boolean;elite:boolean;move:boolean}):Cast;
  stats(s:Character):{hp:number;atk:number;def:number;crit:number;power:number};
  X:{
    petMoveGuard(kit:Magic['kit']):number;
    guardian(floor:number,legacy?:boolean):{hp:number;atk:number};
  };
  rank(lv:number):string;
  legacySpells?:World['spells'];
  spells121?:World['spells'];
  spells:{name:string;cd:number;mul:number;heal:number;stun:number;rescue?:number;opening?:number;
    execute?:number;burn?:number;kindle?:number;leech?:number;guard?:number;reflect?:number}[];
}
export const giftKeys=['herbs','fruit','pill','stones','herbs','iron','wisdom','stones','iron','iron','herbs','wisdom'] as const;
export const giftCost=[2,1,1,30,3,3,3,50,6,4,5,4];
export const costName={herbs:'灵草',fruit:'灵果',pill:'清心丹',stones:'灵石',iron:'玄铁',wisdom:'心得'};
export const bit=(n:number,i:number)=>!!(n&(1<<i));
export function contact(s:Character,i:number){
  return {met:s.clock,points:20,chapter:0,choices:0,side:0,hidden:0,likes:0,sent:0,acts:0,visits:0,talks:0,travels:0,
    age:0,lv:Math.min(80,Math.max(s.lv,roster[i]!.lv)+i%4),train:0,skill:1,mood:0,where:0,need:0,
    partnerDays:0,ending:0,confess:false,token:false,gear:0,style:0};
}
// 'arrival' is removed after the first reading. The contact itself is the
// permanent grant record, independent of unread scenes and expiring mail.
export const pendingArrival=1,archivedArrival=2;
export type Friend=ReturnType<typeof contact> & {arrival?:typeof pendingArrival|typeof archivedArrival;choice?:number};
export interface Marriage {
  id:number; wedding:number; dual:boolean; home:number; pledge:number; decor:number; petals:number;
}
export type Mail={id:number;from:number;kind:number;stamp:number;gift:number;claimed:boolean;visited?:true};
export type Defense=Pick<Cast,'guard'|'reflect'|'thorns'>;
export interface Unit {
  // Effects from an action after the enemy apply to its next opportunity.
  response?:Defense & {seal?:true};
  id:number; hp:number;max:number; atk:number; def:number;plan:number; role:number;skill:number;
  dealt:number;taken:number;healed:number;control:number;guard:number;revived:boolean;frozen:number;
  // Only new battles snapshot technique choices. Companion slots are signature,
  // heritage. The hero counts the three loadout slots and uses Magic.cd.
  arts?:{choice:number;favor:number;cd:[number,number];counts:number[];ember?:{damage:number;turns:number}};
}
export interface BossProgress {
  reached:number;used:number;broken:number;style?:number;potency?:number;
  // V20.74 stores team slots between the warning and impact. A pending
  // echo and a resolved echo are mutually exclusive, even across reloads.
  lock?:number[];echo?:{index:number;due:number};echoResult?:'cast'|'blocked';
  resisted?:number;strikeCast?:number;strikeBroken?:number;
}
// Omitted for fights opened before the encounter update. Each mechanic owns
// its counters, with a stable discriminator independent of the calendar.
export interface Legend {
  omens?:import('../combat/world-break').Omens;
  kind:number;stack:number;phase:number;aux:number;
  // Undefined in earlier encounters, 0 while pending, then the round of use.
  half?:number;
}
export interface Match {
  onWaveHit?:(id:number,damage:number)=>void;
  legend?:Legend;
  oath?:{phase:number;start:number;score:number;aux:number;race?:true};
  hunt?:import('../combat/hunt').HuntFight;huntPrize?:import('./hunts').HuntPrize;
  moves?:BossProgress;
  bossState?:{silence?:boolean;howl?:number;initiative?:true};
  rules?:56|64|65|70|74|75;goldPill?:true;teamDamage?:number;magic?:Magic;archived?:Magic;bleed?:{slot:number;turns:number};
  petRestored?:true;
  difficulty?:number; drill?:boolean; formation?:number; peak?:number;
  tally?:{uses:number;damage:number;blocked:number};
  kind:number; target:number; when:number; turn:number; cap:number; team:Unit[];
  hp:number;max:number;power:number;shield:number;minions:number;poison:number;burn:number;
  charge:number; phoenix?:true; weaken:number; phase:number; logs:string[]; status:number; earned:number; first:boolean;
  auto:boolean;focus:number; tactic:number; pair:number; pet:number;artifact:number;combo:boolean;
  art:number;mastery:number;ward:number;event:number;
}
// A preview has no saved kit and always describes a new encounter. Resuming
// an existing kit must retain its hero, ally and boss rules as a unit.
export function legacyBalance(m?:Match){
  const book=m?.magic??m?.archived;
  return !!book&&book.balance===undefined;
}
// The 117 spell/guard rules are unchanged. Only encounters opened with
// the new party table use the revised ally and boss damage coefficients.
export const legacyParty=(m?:Match)=>!!m&&!usesGrowthTable((m.magic??m.archived)?.balance);
export function legacyOptional(m?:Match){
  const book=m?.magic??m?.archived;
  return !!book&&book.balance!==currentBalance;
}
export function create(s:Character){
  return {version:2,day:today(s.clock),hours:0,elapsed:0,serial:0,people:roster.map(()=>null as Friend|null),
    gifts:roster.slice(0,12).map(()=>1),mail:[] as Mail[],partner:-1,partners:[] as Marriage[],
    party:[] as number[],strategy:roster.map(()=>0),joints:0,worldDay:-1,expDay:-1,leagueDay:-1,raid:null as Match|null,
    victories:0,ores:Array<number>(8).fill(0),medals:0,shards:0,gear:0,heroArt:0,heroRelic:false,leagueWins:0,
    visited:0,chosen:-1,ascend:0,flying:0,worldWins:0};
}
export type Bonds=ReturnType<typeof create> & {
  wall?:import('./wall').WallBook;
  hunts?:import('./hunts').HuntBook;
  bambooPending?:boolean;honors?:number[];wolfBest?:number;memories?:number[];towerBook?:import('../combat/formation').RecordBook;
  worldUsed?:number;worldLesson?:true;
  autoPlans?:number;
  seen?:{mail:number;letters:number;arrivals:number};
};
export const bonds=(s:Character):Bonds=>s.bonds??(s.bonds=create(s));
// partner remembers the estate being viewed. Membership lives only in partners.
export const marriage=(b:Bonds,i=b.partner)=>b.partners.find(m=>m.id===i);
// Consult the current portrait, never the sex at the time of meeting. The
// setting only changes which stories and interactions are available. Stored
// vows, the selected estate and earned passive bonuses survive each change.
export function canRomance(s:Character,i:number){
  const npc=roster[i];
  if(!npc||(s.sex!=='male'&&s.sex!=='female'))return false;
  const same=npc.female===(s.sex==='female');
  return s.romanceTarget==='any'||s.romanceTarget===(same?'same':'opposite');
}
export const visiblePartners=(s:Character)=>s.bonds?.partners.filter(m=>canRomance(s,m.id))??[];
export function activePartner(s:Character,i?:number){
  const b=s.bonds;
  if(!b)return;
  if(i!==undefined)return canRomance(s,i)?marriage(b,i):undefined;
  return canRomance(s,b.partner)?marriage(b):b.partners.find(m=>canRomance(s,m.id));
}
export function selectPartner(s:Character,i:number){
  if(!activePartner(s,i))return false;
  s.bonds!.partner=i;
  return true;
}
export const pledgeBonus=(m:Marriage)=>Math.min(10,3+Math.floor(m.pledge/2));
export const canRecall=(s:Character,m:Marriage)=>Math.floor((today(s.clock)-today(m.wedding))/7)>m.decor;
export const timeSlice=day/24;
// The last two hundred points are a longer bond, shared by lovers and friends.
export function change(p:Friend,n:number){
  const old=p.points;
  if(n>0&&old+n>800){
    const full=Math.max(0,800-old);
    n=full+Math.max(1,Math.round((n-full)/7));
  }
  return Math.max(10,Math.min(1000,old+n))-old;
}
export function add(p:Friend,n:number){
  const delta=change(p,n);
  p.points+=delta;
  return delta;
}
export function grade(p:Friend|null,lover:boolean){
  if(!p)return 0;
  if(lover)return p.points>=1000?9:8;
  return Math.min(7,p.chapter+1,[10,50,100,200,350,500,700].filter(x=>p.points>=x).length);
}
export function bonus(s:Character){
  let best=0;
  if(s.bonds)for(const m of s.bonds.partners)if(m.dual)best=Math.max(best,pledgeBonus(m));
  return best;
}
export function teamLevel(s:Character,i:number){
  return bonds(s).people[i]!.lv;
}
export const bossDay=(s:Character)=>Math.max(today(s.clock),s.bonds?.day??-1);
export const worldLimit=3;
// Older saves have only a date. That date represents one paid attempt.
export const worldCount=(b:Bonds)=>b.worldDay<0?0:(b.worldUsed??1);
export function worldRemaining(s:Character){
  const b=s.bonds;
  return worldLimit-(b&&b.worldDay===bossDay(s)?worldCount(b):0);
}
export function letter(b:Bonds,from:number,kind:number,stamp:number,gift:number){
  if(b.mail.length>=40){
    const old=b.mail.findIndex(m=>m.claimed);
    if(old<0)return;
    b.mail.splice(old,1);
  }
  b.mail.unshift({id:++b.serial,from,kind,stamp,gift,claimed:false});
}
// No random calls on the combat stream. A 3x battle still advances one real clock.
export function tick(s:Character,ms:number,afterSlice?:(duration:number)=>void){
  const b=s.bonds;
  if(!b)return;
  const date=today(s.clock);
  if(date>b.day){
    for(const p of b.people)if(p)p.acts=0;
    b.day=date;
  }
  const previous=b.elapsed;
  b.elapsed+=ms;
  const elapsed=Math.floor(b.elapsed/timeSlice);
  b.elapsed%=timeSlice;
  if(!elapsed){if(ms)afterSlice?.(ms);return}
  const members=b.people.flatMap((p,i)=>p?[i]:[]);
  for(let step=elapsed-1;step>=0;step--){
    const t=++b.hours,stamp=s.clock-b.elapsed-step*timeSlice;
    const known=members.filter(i=>b.people[i]!.met<=stamp);
    const duration=step===elapsed-1?timeSlice-previous:timeSlice;
    if(!known.length){afterSlice?.(duration);continue}
    // An independent journey can start between two hourly ticks. Complete
    // strictly earlier stations before this hour's possible injury.
    if(duration>1)afterSlice?.(duration-1);
    for(const i of known){
      const p=b.people[i]!;
      p.age++;
      if(t%3===0){p.where=(t/3+i*3)%8;p.mood=(Math.floor(t/3)+i)%4}
      if(!p.need&&p.lv<80){
        p.train+=roster[i]!.apt;
        const next=900+Math.floor(p.lv/9)*310;
        if(p.train>=next){
          p.train-=next;
          if(p.lv%9===8){p.need=1;letter(b,i,3,stamp,2)}
          else p.lv++;
        }
      }
      if(p.age%24===0&&marriage(b,i))p.partnerDays++;
    }
    if(t%4===0){
      const i=known[(t/4-1)%known.length]!,p=b.people[i]!;
      const kind=(Math.floor((t/4-1)/known.length)+i)%8;
      if(kind===4&&!p.need)p.need=2;
      letter(b,i,kind===3?0:kind,stamp,(i+t/4)%12);
    }
    if(t%6===0)b.gifts[(t/6-1)%12]!++;
    // A letter can wound a traveller at exactly the next four-hour boundary.
    afterSlice?.(Math.min(duration,1));
  }
  if(b.elapsed)afterSlice?.(b.elapsed);
}
export function canMeet(s:Character,i:number){
  const n=roster[i],scene=meetingFor(i);
  return !!n&&!!s.sex&&(scene?!!s.clears[scene.zone]:s.lv>=n.lv);
}
export function meet(s:Character,i:number){
  const b=bonds(s),n=roster[i];
  if(!n||b.people[i]||!canMeet(s,i))return false;
  const p=contact(s,i);
  p.points=meetingFor(i)?.points??p.points;
  if(i===bambooId)p.mood=1;
  b.people[i]=p;b.chosen=i;
  letter(b,i,0,s.clock,n.like);
  return true;
}
// Only the first successful encounter creates a contact. A dismissed or
// separated relationship is never replaced on a later clear or reload.
export function meetOnClear(s:Character,zone:number,catchUp=false){
  const scene=meetingAt(zone);
  if(!scene||!s.sex||!s.clears[zone]||s.bonds?.people[scene.id])return false;
  const prior=s.bonds?.chosen??-1;
  if(!meet(s,scene.id))return false;
  const b=bonds(s);
  if(scene.id===bambooId)b.bambooPending=true;
  else b.people[scene.id]!.arrival=catchUp?archivedArrival:pendingArrival;
  if(prior!==-1)b.chosen=prior;
  return true;
}
export const rescue=(s:Character)=>meetOnClear(s,0);
export function catchUpMeetings(s:Character){
  for(const scene of firstMeetings)meetOnClear(s,scene.zone,true);
}
export function activeLinks(s:Character,i:number,j:number){
  return [i,j].every(k=>{const p=bonds(s).people[k];return p&&p.points>=200&&p.chapter>=3});
}
export function available(s:Character,i:number){
  const cost=giftKeys[i]!;
  return cost==='stones'?s.stones:cost==='pill'?s.pills[2]!:s.paths[cost];
}
export function craft(s:Character,i:number){
  const b=bonds(s),cost=giftKeys[i],count=giftCost[i];
  if(!cost||!count||available(s,i)<count)return false;
  if(cost==='stones')s.stones-=count;
  else if(cost==='pill')s.pills[2]!-=count;
  else s.paths[cost]-=count;
  b.gifts[i]!++;
  return true;
}
export function receive(s:Character,id:number){
  const b=bonds(s),m=b.mail.find(m=>m.id===id);
  if(!m||m.claimed)return false;
  m.claimed=true;b.gifts[m.gift]!++;
  return true;
}
export function giftValue(i:number,g:number){
  const a=roster[i]!;
  return g===a.fav?30:g===a.like?15:g===a.hate?-3:5;
}
export function give(s:Character,i:number,g:number){
  const b=bonds(s),p=b.people[i];
  if(!p||bit(p.acts,1)||!b.gifts[g])return null;
  b.gifts[g]!--;p.acts|=2;p.likes|=1<<g;p.sent|=1<<g;
  const amount=giftValue(i,g);
  p.mood=amount<0?2:1;
  return add(p,amount);
}
