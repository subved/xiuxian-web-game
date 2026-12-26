import {legacyBalance,legacyParty,type Match,type Unit} from '../affinity/model';
import {roster} from '../affinity/roster';
import {week} from './formation';
import {initiative,orderBySpeed} from './initiative';

export interface HuntFight {realm:number;breaks:number;exposed?:true;mark?:number}

export const stars=[
  {name:'心月狐',speed:105,move:'双月镜',hint:'首领行动前、后各有一名队员出手命中本体。',advice:'剑修先手破前镜，主角后手破后镜。'},
  {name:'角木蛟',speed:102,move:'逆鳞甲',hint:'打碎上一轮末生成的护盾，盾量为首领气血上限的 1.5%。',advice:'为输出道友设置「破盾留招」，有盾时再放专属。'},
  {name:'亢金龙',speed:108,move:'雷印',hint:'锁定累计输出最高者。打断雷击，或让目标存活且本击扣血不超过自身上限的 15%。',advice:'可用封招打断，也可提前叠盾，保护被点名的输出。'},
  {name:'房日兔',speed:113,move:'踏日',hint:'在它行动前，至少一名队员出手命中本体，截断奔月。',advice:'阵修 115、法修 125 都有机会抢先。'},
  {name:'氐土貉',speed:91,move:'遁地',hint:'上一轮末出现两道地影，本轮结束前全部清除。',advice:'将高输出道友改为「先清小怪」，其余人继续集火。'},
  {name:'尾火虎',speed:97,move:'灼心',hint:'火浪命中时有护盾吸收伤害，或本轮火浪后有队员获得有效治疗。',advice:'医修身法 95，能在虎击之后救援。提前套盾也可破招。'},
  {name:'箕水豹',speed:103,move:'潜渊',hint:'本轮有中毒或灼烧的持续伤害打到本体，水下真身便会显形。',advice:'江蓠可施毒，姬如焰可点燃。主角也可携带灼烧功法。'}
] as const;

// V20.95 saves keep the original 12-round opponent, including shields and defense.
export const huntRounds=30;
export const oldHuntRounds=12;
const vitality=[98000,235000,645000,1920000,5100000,13500000,37000000,105000000];
const attack=[200,530,1280,3060,7350,18300,45000,115000];
export function huntStats(realm:number,id:number,cap=huntRounds){
  const old=cap===oldHuntRounds,base=attack[realm-1]!;
  const scale=id===1?.94:id===4?.99:1;
  // Keep defense independent of offense so an attack increase does not
  // silently lower hero damage. Health and power never read the lineup.
  return {hp:Math.round(vitality[realm-1]!*(old?1:2.5)*scale),
    power:Math.round(base*(old?1:1.4)),def:Math.round(base*.72)};
}
// The last round is a finisher, never a break promising a nonexistent next turn.
export const huntTrial=(turn:number,cap=huntRounds)=>turn>0&&turn<cap&&turn%3===0;
export const huntRage=(m?:Match)=>legacyBalance(m)?50:55;
export const huntPressure=(turn:number,hp=1,max=1,m?:Match)=>
  (turn>=21?50:turn>=11?25:0)+(hp*2<=max?huntRage(m):0);
export const huntPunish=(m:Match,turn:number)=>m.cap===huntRounds&&m.kind===4&&
  huntTrial(turn-1,m.cap)&&!m.hunt?.exposed;
export function huntMove(m:Match,turn:number){
  if(huntTrial(turn,m.cap))return m.legend?starTell(m).name:stars[m.target]!.move;
  if(m.cap===huntRounds&&turn===m.cap)return '七曜天陨';
  return huntPunish(m,turn)?'追击':'';
}
export const huntHint=(m:Match)=>m.legend?starTell(m).hint:m.target===1?
  '打碎上一轮末生成的护盾，盾量为首领气血上限的 '+(m.cap===oldHuntRounds?4:armorRate(m)/10)+'%。':stars[m.target]!.hint;
export const huntOrder=(id:number,ids:number[])=>orderBySpeed(stars[id]!.speed,ids);

// The week's variation changes ordinary attacks only. A living tank can
// still intercept, and the dragon's charged strike always honors its mark.
const priorities=['身法最快','防御最高','攻击最高','累计治疗最高','身法最慢','气血上限最高','累计伤害最高'];
export function huntVariant(day:number,id:number){
  return week(day)%2?'无护卫拦截时，普攻优先追击'+priorities[id]+'的队员。':'';
}
export function huntTarget(m:Match,live:Unit[],fallback:Unit){
  if(m.kind!==4||!huntVariant(m.when,m.target)||m.turn%3===0)return fallback;
  function score(u:Unit){
    switch(m.target){
      case 0:return initiative(u.id);
      case 1:return u.def;
      case 2:return u.atk;
      case 3:return u.healed;
      case 4:return -initiative(u.id);
      case 5:return u.max;
      default:return u.dealt;
    }
  }
  return live.reduce((a,b)=>score(a)>=score(b)?a:b);
}

const armorRates=(m?:Match)=>legacyBalance(m)?[16,22,28]:[15,20,30];
const armorRate=(m:Match)=>armorRates(m)[m.legend?.stack??0]!;
const lightningBonus=(m?:Match)=>legacyParty(m)?32:30;
const reboundPercent=(m?:Match)=>legacyBalance(m)?1.2:1;
const shield=(m:Match)=>Math.round(m.max*(m.cap===oldHuntRounds?.04:armorRate(m)/1000));
const shadow=(m:Match)=>Math.round(m.max*(m.cap===oldHuntRounds?.0035:.0015));
const shades=(m:Match)=>[2,3,1][m.legend?.phase??0]!;
const leader=(m:Match)=>m.team.indexOf(m.team.filter(u=>u.hp>0).reduce((a,b)=>a.dealt>=b.dealt?a:b));

// The wave clock, body damage ledger and rewards are shared with V20.96.
// Only new, versioned challenges carry the next form across a reload.
const guide=[
  '先后手各命中一次。破镜后依次改为前后都用招式、都用普攻。失手回双月镜。',
  '', // See starGuide for the encounter's shield tiers.
  '锁定输出最高者，打断或存活且本击损血不超 15% 即破。每轮蓄一珠，打断雷印可减一珠。',
  '首招要抢先命中。截住后须抢先施招，失手后改在它身后用招式追击。',
  '先清两道地影。下次地影模仿本次破招轮命中本体的招式次数，最少一道、最多三道。只有一道时也可三次招式命中本体逼出。',
  '护盾吸收或火浪后有效治疗。挡住后改考治疗，救回后改考护盾，失手回灼心。',
  '首招靠毒或灼烧显形。深潜时近三轮中两轮持续伤害，且本轮后手招式命中。失手后可用两招命中破浮痕，直到持续伤害再把它逼入深潜。'
] as const;
export function starGuide(id:number,m?:Match){
  if(id===1){
    const [first,second,third]=armorRates(m).map(v=>v/10);
    return '轮末前破盾。连续击碎时，盾量从气血上限的 '+first+'% 升至 '+second+'%、'+third+'%。失手后回到 '+first+'%。';
  }
  if(id===2)return guide[id]+'满三珠后改放天劫，威力 +'+lightningBonus(m)+'%，全队无损或打断才破。打断天劫可反噬首领 '+reboundPercent(m)+'% 气血。';
  return guide[id]??'';
}
export function validStarLegend(m:Match){
  const v=m.legend;
  if(!v||m.kind!==4||m.cap!==huntRounds||v.kind!==10+m.target||v.aux!==0||
    !Number.isInteger(v.stack)||v.stack<0||!Number.isInteger(v.phase)||v.phase<0||
    Object.keys(v).some(k=>!['kind','stack','phase','aux','half','omens'].includes(k)))return false;
  if(m.turn<3&&v.phase)return false;
  switch(m.target){
    case 0:case 3:case 4:case 5:return v.phase<=2&&!v.stack;
    case 1:return !v.phase&&v.stack<=Math.min(2,m.hunt?.breaks??0);
    case 2:return !v.phase&&v.stack<=Math.min(3,m.turn);
    case 6:return v.phase<=2&&v.stack<=Math.min(2,m.turn%3);
    default:return false;
  }
}
const lightning=(m:Match)=>m.target===2&&m.kind===4&&m.legend?.stack===3;
// The charged strike replaces the normal hit, never grants another action.
export const starStrike=(m:Match)=>lightning(m)&&huntTrial(m.turn,m.cap)?(100+lightningBonus(m))/100:1;
export const starRebound=(m:Match)=>lightning(m)&&m.hunt?.mark!==undefined?
  Math.min(m.hp,Math.round(m.max*(reboundPercent(m)/100))):0;

export function starTell(m:Match):{name:string;hint:string;value:string;hot:boolean}{
  const {phase:p=0,stack=0,aux=0}=m.legend??{};
  const hot=huntTrial(m.turn+1,m.cap);
  function tell(name:string,hint:string,value:string){return {name,hint,value,hot}}
  switch(m.target){
    case 0:{
      const need=['命中','施招命中','普攻命中'][p]!;
      const mask=[15,5,10][p]!;
      return tell(['双月镜','术镜','凡镜'][p]!,'首领出手前、后各'+need+'本体一次。',
        '前镜'+(aux&mask&3?'已破':'未破')+' · 后镜'+(aux&mask&12?'已破':'未破'));
    }
    case 1:return tell('逆鳞甲','本轮结束前击碎护盾，溢出伤害贯穿本体。',
      '鳞甲 '+armorRate(m)/10+'%'+(m.shield?' · 余盾 '+m.shield:''));
    case 2:return tell(lightning(m)?'万雷天劫':'雷印',
      lightning(m)?'雷击增强 '+lightningBonus(m)+'%。全队本击无损，或打断反噬首领 '+reboundPercent(m)+'% 气血。':
        '锁定输出最高者。打断或让目标存活且本击损血不超 15%。','雷珠 '+stack+' / 3');
    case 3:return tell(['踏日','逐日','折返'][p]!,[
      '先于房日兔出手命中本体。','先于房日兔以招式命中本体。','在房日兔出手后以招式命中本体。'
    ][p]!,aux?'截住':'身法 113 · '+(p===2?'追身':'抢先'));
    case 4:return tell(['遁地','三影阵','孤影'][p]!,p===2?'清除孤影或三次招式命中本体。':'本轮结束前清除所有地影。',
      '地影 ×'+shades(m)+(p===2?' · 招式 '+aux+'/3':''));
    case 5:return tell(['灼心','余烬','怒扑'][p]!,[
      '护盾吸收火浪伤害，或火浪后有效治疗。','火浪后必须有有效治疗。','护盾必须实际吸收火浪伤害。'
    ][p]!,['盾或治疗','等候救援','护盾抵挡'][p]!);
    default:return tell(['潜渊','深潜','浮痕'][p]!,[
      '本轮毒或灼烧命中本体。','近三轮至少两轮毒或灼烧命中，且本轮在它出手后以招式命中。','本轮毒或灼烧命中，或两次招式命中本体。'
    ][p]!,p===1?'水痕 '+Math.min(2,stack+aux)+' / 2':p===2?'水痕或两招':'毒或灼烧');
  }
}
export function validHuntFight(m:Match):boolean{
  const h=m.hunt;
  if(m.kind!==4)return h===undefined;
  if(!h||!Number.isInteger(m.target)||!stars[m.target]||!Number.isInteger(h.realm)||h.realm<1||h.realm>8||
    !Number.isInteger(h.breaks)||h.breaks<0||h.breaks>Math.min(m.cap/3-1,Math.floor(m.turn/3))||
    Object.keys(h).some(key=>!['realm','breaks','exposed','mark'].includes(key)))return false;
  if(!Array.isArray(m.team)||m.team.length<2||m.team.some(u=>!u)||
    m.team.reduce((n,u)=>n+u.dealt,0)!==m.teamDamage)return false;
  if(m.cap!==huntRounds&&m.cap!==oldHuntRounds)return false;
  const {hp,power}=huntStats(h.realm,m.target,m.cap);
  if(m.max!==hp||m.power!==power||m.rules!==75||m.teamDamage!==hp-m.hp||
    m.moves!==undefined||m.difficulty!==undefined||m.drill!==undefined||m.tally!==undefined||
    m.phase!==0||m.bleed!==undefined||m.formation!==undefined||m.bossState?.initiative!==true||
    Object.keys(m.bossState).some(key=>key!=='initiative'))return false;
  const warning=!m.status&&huntTrial(m.turn+1,m.cap);
  if(h.exposed!==undefined&&(h.exposed!==true||!huntTrial(m.turn,m.cap)||!h.breaks||m.status))return false;
  if(!m.status&&huntTrial(m.turn,m.cap)&&h.breaks===m.turn/3&&!h.exposed)return false;
  if(m.legend!==undefined&&!validStarLegend(m))return false;
  if(m.shield!==(warning&&m.target===1?shield(m):0)||m.minions!==(warning&&m.target===4?shades(m)*shadow(m):0))return false;
  return warning&&m.target===2?m.team.some(u=>u.hp>0)&&h.mark===leader(m):h.mark===undefined;
}

// Per-turn evidence only. The warning and its locked slot are already saved,
// so reloading cannot change the targeting or consume a second opportunity.
export interface HuntCheck {
  early?:true;late?:true;dot?:true;shielded?:true;healing?:number;
  stopped?:true;thunder?:number;downed?:true;
  casts?:number;wounded?:true;lateCast?:true;
}
// Mirrors distinguish an actual cast from an auto attack. Combos,
// reflections, and damage over time are not extra party actions.
export function starHit(m:Match,check:HuntCheck,late:boolean,cast:boolean,dealt:number){
  const v=m.legend;
  if(!v||!dealt)return;
  if(cast)check.casts=(check.casts??0)+1;
  if(late&&cast)check.lateCast=true;
  if(m.target===0)v.aux|=(late?4:1)*(cast?1:2);
  if(m.target===3&&(!v.phase?!late:cast&&late===(v.phase===2)))v.aux=1;
  if(m.target===4&&v.phase===2)v.aux=Math.min(3,check.casts??0);
}
export const huntCheck=(m:Match):HuntCheck|undefined=>m.kind===4&&huntTrial(m.turn,m.cap)?{}:undefined;
export function ongoingHeroDamage(m:Match){
  const kit=m.magic?.kit as {style?:number;wild?:{ember?:unknown}}|undefined;
  return !!(m.magic?.ember||kit?.wild?.ember||kit?.style===3);
}
export const healing=(m:Match)=>m.team.reduce((sum,u)=>sum+u.healed,0);
function passed(m:Match,check:HuntCheck){
  const v=m.legend,p=v?.phase??0;
  if(v)switch(m.target){
    case 0:return p===1?(v.aux&5)===5:p===2?(v.aux&10)===10:!!(check.early&&check.late);
    case 2:if(lightning(m))return check.stopped||check.thunder!==undefined&&!check.wounded;
      break;
    case 3:return !!v.aux;
    case 4:return !m.minions||p===2&&v.aux===3;
    case 5:return !!(p!==1&&check.shielded||p!==2&&check.healing!==undefined&&healing(m)>check.healing);
    case 6:return p===1?v.stack+(check.dot?1:0)>=2&&check.lateCast:!!check.dot||p===2&&(check.casts??0)>=2;
  }
  switch(m.target){
    case 0:return check.early&&check.late;
    case 1:return !m.shield;
    case 2:{
      const marked=m.team[m.hunt!.mark!]!;
      return check.stopped||check.thunder!==undefined&&!check.downed&&marked.hp>0&&check.thunder*100<=marked.max*15;
    }
    case 3:return check.early;
    case 4:return !m.minions;
    case 5:return check.shielded||check.healing!==undefined&&healing(m)>check.healing;
    case 6:return check.dot;
  }
}
function settlePattern(m:Match,check:HuntCheck,success:boolean){
  const v=m.legend!;
  switch(m.target){
    case 0:v.phase=success?(v.phase+1)%3:0;break;
    case 1:v.stack=success?Math.min(2,v.stack+1):0;break;
    case 2:v.stack=lightning(m)?0:check.stopped?Math.max(0,v.stack-1):Math.min(3,v.stack+1);break;
    case 3:v.phase=success?1:2;break;
    case 4:{
      const casts=check.casts??0;
      v.phase=casts<=1?2:casts===2?0:1;
      break;
    }
    case 5:v.phase=!success?0:v.phase===1||!check.shielded?2:1;break;
    case 6:v.phase=success&&(v.phase!==2||check.dot)?1:2;v.stack=0;break;
  }
  v.aux=0;
}
export function endHuntRound(m:Match,check:HuntCheck|undefined,finished:boolean,log:(msg:string)=>void){
  const h=m.hunt!,v=m.legend,name=v?starTell(m).name:stars[m.target]!.move;
  delete h.exposed;
  if(v&&!check&&m.target===6){
    v.stack=m.turn%3?Math.min(2,v.stack+v.aux):0;
    v.aux=0;
  }
  // Ordinary turns gather charge even if their damage is absorbed. A full
  // gauge is spent by the next lightning trial, whether interrupted or not.
  if(v&&!check&&m.target===2&&!finished&&m.turn<27&&v.stack<3){
    if(++v.stack===3)log('三雷齐聚 · 下次雷印化为万雷天劫');
  }
  if(check){
    const success=!!passed(m,check);
    if(!success&&v?.omens){
      // Retain the failed requirement before the variant and target rotate.
      v.omens.miss={round:m.turn,phase:v.phase,aux:v.aux,stack:v.stack,slot:h.mark??-1,
        value:m.target===1?m.shield:m.target===4?m.minions:m.target===6?Number(!!check.dot):check.thunder??0,
        late:!!check.lateCast,down:!!check.downed};
    }
    if(success){
      h.breaks++;
      if(!finished)h.exposed=true;
    }
    const target=h.mark===undefined?undefined:m.team[h.mark];
    let detail=target&&check.thunder!==undefined?' · 本击损血 '+check.thunder+'/'+target.max:'';
    if(v){
      if(m.target===0||m.target===3)detail+=' · '+starTell(m).value;
      if(m.target===1&&m.shield)detail+=' · 余盾 '+m.shield;
      if(m.target===4){
        if(m.minions)detail+=success?' · 连招逼出孤影':' · 地影残血 '+m.minions;
        if(!finished&&m.turn<27)detail+=' · 下次地影 ×'+Math.max(1,Math.min(3,check.casts??0));
      }
      if(m.target===5&&success)detail+=check.shielded&&v.phase!==1?' · 护盾吸收':' · 火后救援';
      if(m.target===6)detail+=v.phase===1?' · 水痕 '+Math.min(2,v.stack+Number(!!check.dot))+'/2'+(check.lateCast?'':' · 缺后手招式'):
        check.dot?' · 持续伤害':success?' · 连招显形':'';
      settlePattern(m,check,success);
    }
    log(name+(check.stopped?' · 封招':'')+detail+(success?' · 破招成功'+(finished?'':'，下轮首领承伤 +25%'):' · 未破招'+(finished||m.cap===oldHuntRounds?'':'，下轮追击')));
    delete h.mark;
    m.shield=0;m.minions=0;
  }else if(huntTrial(m.turn+1,m.cap)&&!finished){
    let text=name+'蓄势';
    if(m.target===1){
      m.shield=shield(m);
      text+=' · 护盾 '+m.shield;
    }else if(m.target===2){
      h.mark=leader(m);
      const u=m.team[h.mark]!;
      text+=' · 锁定'+(u.id<0?'主角':roster[u.id]!.name);
    }else if(m.target===4){
      m.minions=shades(m)*shadow(m);
      text+=' · '+['','一道','两道','三道'][shades(m)]+'地影，各 '+shadow(m)+' 气血';
    }
    log(text);
  }
}
