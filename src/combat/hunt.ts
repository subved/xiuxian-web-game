import type {Match,Unit} from '../affinity/model';
import {roster} from '../affinity/roster';
import {week} from './formation';
import {initiative,orderBySpeed} from './initiative';

export interface HuntFight {realm:number;breaks:number;exposed?:true;mark?:number}

export const stars=[
  {name:'心月狐',speed:105,move:'双月镜',hint:'首领行动前、后各有一名队员出手命中本体。',advice:'剑修先手破前镜，主角后手破后镜。'},
  {name:'角木蛟',speed:102,move:'逆鳞甲',hint:'打碎上一轮末生成的护盾，盾量为首领气血上限的 4%。',advice:'为输出道友设置「破盾留招」，有盾时再放专属。'},
  {name:'亢金龙',speed:108,move:'雷印',hint:'锁定累计输出最高者。打断雷击，或让目标存活且本击扣血不超过自身上限的 15%。',advice:'可用封招打断，也可提前叠盾，保护被点名的输出。'},
  {name:'房日兔',speed:113,move:'踏日',hint:'在它行动前，至少一名队员出手命中本体，截断奔月。',advice:'阵修 115、法修 125 都有机会抢先。'},
  {name:'氐土貉',speed:91,move:'遁地',hint:'上一轮末出现两道地影，本轮结束前全部清除。',advice:'将高输出道友改为「先清小怪」，其余人继续集火。'},
  {name:'尾火虎',speed:97,move:'灼心',hint:'火浪命中时有护盾吸收伤害，或本轮火浪后有队员获得有效治疗。',advice:'医修身法 95，能在虎击之后救援。提前套盾也可破招。'},
  {name:'箕水豹',speed:103,move:'潜渊',hint:'本轮有中毒或灼烧的持续伤害打到本体，水下真身便会显形。',advice:'江蓠可施毒，姬如焰可点燃。主角也可携带灼烧功法。'}
] as const;

// Use a separate budget for the twelve-round fight, independent of party size.
const vitality=[98000,235000,645000,1920000,5100000,13500000,37000000,105000000];
const attack=[200,530,1280,3060,7350,18300,45000,115000];
export function huntStats(realm:number,id:number){
  // Some output goes to three shields or six shadows instead of the body.
  const power=attack[realm-1]!,scale=id===1?.94:id===4?.99:1;
  return {hp:Math.round(vitality[realm-1]!*scale),power,def:Math.round(power*.72)};
}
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

const trial=(turn:number)=>turn===3||turn===6||turn===9;
const shield=(m:Match)=>Math.round(m.max*.04);
const shadow=(m:Match)=>Math.round(m.max*.0035);
const leader=(m:Match)=>m.team.indexOf(m.team.filter(u=>u.hp>0).reduce((a,b)=>a.dealt>=b.dealt?a:b));
export function validHuntFight(m:Match):boolean{
  const h=m.hunt;
  if(m.kind!==4)return h===undefined;
  if(!h||!Number.isInteger(m.target)||!stars[m.target]||!Number.isInteger(h.realm)||h.realm<1||h.realm>8||
    !Number.isInteger(h.breaks)||h.breaks<0||h.breaks>Math.min(3,Math.floor(m.turn/3))||
    Object.keys(h).some(key=>!['realm','breaks','exposed','mark'].includes(key)))return false;
  if(!Array.isArray(m.team)||m.team.length<2||m.team.some(u=>!u)||
    m.team.reduce((n,u)=>n+u.dealt,0)!==m.teamDamage)return false;
  const {hp,power}=huntStats(h.realm,m.target);
  if(m.max!==hp||m.power!==power||m.cap!==12||m.rules!==75||m.teamDamage!==hp-m.hp||
    m.moves!==undefined||m.difficulty!==undefined||m.drill!==undefined||m.tally!==undefined||
    m.phase!==0||m.bleed!==undefined||m.formation!==undefined||m.bossState?.initiative!==true||
    Object.keys(m.bossState).some(key=>key!=='initiative'))return false;
  const warning=!m.status&&trial(m.turn+1);
  if(h.exposed!==undefined&&(h.exposed!==true||!trial(m.turn)||!h.breaks||m.status))return false;
  if(!m.status&&trial(m.turn)&&h.breaks===m.turn/3&&!h.exposed)return false;
  if(m.shield!==(warning&&m.target===1?shield(m):0)||m.minions!==(warning&&m.target===4?2*shadow(m):0))return false;
  return warning&&m.target===2?m.team.some(u=>u.hp>0)&&h.mark===leader(m):h.mark===undefined;
}

// Per-turn evidence only. The warning and its locked slot are already saved,
// so reloading cannot change the targeting or consume a second opportunity.
export interface HuntCheck {
  early?:true;late?:true;dot?:true;shielded?:true;healing?:number;
  stopped?:true;thunder?:number;downed?:true;
}
export const huntCheck=(m:Match):HuntCheck|undefined=>m.kind===4&&trial(m.turn)?{}:undefined;
export function ongoingHeroDamage(m:Match){
  const kit=m.magic?.kit as {style?:number;wild?:{ember?:unknown}}|undefined;
  return !!(m.magic?.ember||kit?.wild?.ember||kit?.style===3);
}
export const healing=(m:Match)=>m.team.reduce((sum,u)=>sum+u.healed,0);
function passed(m:Match,check:HuntCheck){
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
export function endHuntRound(m:Match,check:HuntCheck|undefined,finished:boolean,log:(msg:string)=>void){
  const h=m.hunt!,name=stars[m.target]!.move;
  delete h.exposed;
  if(check){
    const success=passed(m,check);
    if(success){
      h.breaks++;
      if(!finished)h.exposed=true;
    }
    const target=h.mark===undefined?undefined:m.team[h.mark];
    const detail=target&&check.thunder!==undefined?' · 本击损血 '+check.thunder+'/'+target.max:'';
    log(name+(check.stopped?' · 封招':'')+detail+(success?' · 破招成功'+(finished?'':'，下轮首领承伤 +25%'):' · 未破招'));
    delete h.mark;
    m.shield=0;m.minions=0;
  }else if(trial(m.turn+1)&&!finished){
    let text=name+'蓄势';
    if(m.target===1){
      m.shield=shield(m);
      text+=' · 护盾 '+m.shield;
    }else if(m.target===2){
      h.mark=leader(m);
      const u=m.team[h.mark]!;
      text+=' · 锁定'+(u.id<0?'主角':roster[u.id]!.name);
    }else if(m.target===4){
      m.minions=2*shadow(m);
      text+=' · 两道地影，各 '+shadow(m)+' 气血';
    }
    log(text);
  }
}
