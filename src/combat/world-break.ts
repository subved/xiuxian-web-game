import type {Match,Unit} from '../affinity/model';
import {roster} from '../affinity/roster';

// Store only this encounter's bounded counters. Missing = a battle already
// open before this update, including its settled result. No new RNG stream.
// A fight keeps the schedule it was created with, including after reload.
const oldTrials=[6,15,24] as const;
const previousFury=[35,40,45] as const;
const oldFury=[20,25,30] as const;
export const trials=[6,11,15,20,24,28] as const;
export const fury=[20,15,25,20,30,25] as const;
export const signatureBreak=(m:Match)=>m.kind===0&&m.legend?.omens?.version===135;
export const modernBreak=(m:Match)=>signatureBreak(m)||m.kind===0&&m.legend?.omens?.version===133;
export const trialsFor=(m:Match):readonly number[]=>signatureBreak(m)?trials:oldTrials;
export function rateAt(turn:number,m?:Match){
  if(!m||signatureBreak(m))return fury[trials.findIndex(t=>t===turn)]??0;
  return (modernBreak(m)?oldFury:previousFury)[oldTrials.findIndex(t=>t===turn)]??0;
}
type Metric='heals'|'wards'|'casts'|'hits'|'damage'|'stop'|'clear'|'mixed';
type Goal=readonly [Metric,number];
type Spec={name:string;goals:readonly [Goal,Goal];advice:string};
export const specs:Partial<Record<number,Spec>>={
  8:{name:'血月狼潮',goals:[['heals',2],['wards',2]],advice:'试试带医修，或让一人护卫危者。'},
  0:{name:'万藤绞杀',goals:[['clear',1],['casts',4]],advice:'分派道友先清小怪，或带冷却较短的功法。'},
  1:{name:'冰海倾覆',goals:[['hits',4],['casts',3]],advice:'重视解冻和连续出手，医修治疗也能解冻。'},
  2:{name:'焚天火雨',goals:[['stop',1],['damage',15]],advice:'试试定身功法，或集中输出压低本体气血。'},
  3:{name:'九幽摄魂',goals:[['heals',3],['stop',1]],advice:'尝试医修与回复功法，或用封招截断攻势。'},
  4:{name:'玄岳崩天',goals:[['clear',1],['casts',4]],advice:'让输出道友破盾留招，或增加施法频率。'},
  5:{name:'岁月洪流',goals:[['casts',5],['wards',2]],advice:'试试阵修群盾或护卫危者，留意冻结造成的空档。'},
  6:{name:'混沌灭世',goals:[['mixed',2],['damage',15]],advice:'搭配不同冷却的功法，兼顾普攻和施法，或集中爆发。'}
};
export const breakName=(m:Match)=>m.target===0&&!modernBreak(m)?'万木穿心':specs[m.target]!.name;
export interface Progress {
  heals:number;wards:number;casts:number;hits:number;basics:number;damage:number;stop:number;clear:number
}
export interface BreakRecord {
  round:number; via:number; broken:boolean; lost:number; a:number;b:number;
  // Snapshot actual targets or amounts. Never persist display text or recompute from end-of-fight stats.
  targets?:number[]; amount?:number
}
export interface Peak {round:number;slot:number;lost:number;source:number}
export interface Omens {
  // Absent on V20.132 saves. A deferred half-health reaction records the crossing turn.
  version?:133|135; halfDue?:number;
  records:BreakRecord[]; progress?:Progress; peak?:Peak; fall?:Peak;
  miss?:{round:number;phase:number;aux:number;stack:number;slot:number;value:number;late:boolean;down:boolean}
}
export const emptyProgress=():Progress=>({heals:0,wards:0,casts:0,hits:0,basics:0,damage:0,stop:0,clear:0});
export function startWatch(m:Match){
  const o=m.legend?.omens;
  if(o&&m.kind===0&&trialsFor(m).some(t=>m.turn===t-2))o.progress=emptyProgress();
}
export function finishWatch(m:Match,history:{healed:number}[],before:number,stop:boolean){
  const p=m.legend?.omens?.progress;
  if(!p||m.kind!==0||!trialsFor(m).some(t=>m.turn===t-1||m.turn===t-2))return;
  p.heals+=m.team.filter((u,i)=>u.healed>history[i]!.healed).length;
  p.wards+=m.team.filter(u=>u.hp&&u.guard>0).length;
  p.stop+=Number(stop);
  p.damage+=m.teamDamage!-before;
  p.clear=Number(m.target===0?!m.minions:!m.shield);
}
export function observeAction(m:Match,cast:boolean,body:number){
  const p=m.legend?.omens?.progress;
  if(!p||trialsFor(m).some(t=>t===m.turn))return;
  if(cast)p.casts++;
  if(body>0){p.hits++;if(!cast)p.basics++}
}
const labels:Record<Metric,string>={heals:'有效治疗',wards:'轮末持盾',casts:'施法',hits:'本体命中',
  damage:'本体伤害',stop:'封招',clear:'',mixed:'普攻命中、施法各'};
export function goalText(id:number,[k,n]:Goal,value?:number){
  if(k==='clear')return (id===0?'末轮无树根':'末轮无盾')+(value===undefined?'':value?' ✓':' ×');
  return labels[k]+(value===undefined?' '+n:value+'/'+n)+(k==='damage'?'%':k==='wards'||k==='heals'?'人次':k==='stop'?'轮':'次');
}
export function progressValue(m:Match,p:Progress,[k]:Goal){
  if(k==='damage')return Math.floor(100*p.damage/m.max);
  return k==='mixed'?Math.min(p.casts,p.basics):p[k];
}
// Only the two complete rounds before the attack count. A scheduled combo
// or a seal at impact can only cancel the old, pre-V20.133 blow.
export function decideBreak(m:Match,stop:boolean){
  const o=m.legend?.omens,idx=trialsFor(m).findIndex(t=>t===m.turn);
  if(!o?.progress||m.kind!==0||idx<0)return;
  const {goals}=specs[m.target]!;
  const a=progressValue(m,o.progress,goals[0]),b=progressValue(m,o.progress,goals[1]);
  const via=a>=goals[0][1]?1:b>=goals[1][1]?2:modernBreak(m)?0:stop?3:m.combo?4:0;
  const result:BreakRecord={round:m.turn,via,broken:via!==0,lost:0,a,b};
  o.records.push(result);
  delete o.progress;
  return result;
}
export function observeLoss(m:Match,u:Unit,lost:number,source:number){
  const o=m.legend?.omens;
  if(!o||!lost)return;
  const mark={round:m.turn,slot:m.team.indexOf(u),lost,source};
  if(lost>(o.peak?.lost??0))o.peak=mark;
  // Immediate rescues have already resolved. A later revive must not erase the first KO.
  if(!u.hp&&!o.fall)o.fall=mark;
}
export function omenView(m:Match){
  const o=m.legend?.omens;
  if(!o)return {};
  // Old results are immutable after the enemy action completes.
  return {omens:{...o,records:o.records.slice(),...(o.progress&&{progress:{...o.progress}})}};
}
const num=(n:number,limit:number,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=limit;
function fields(o:object,keys:string){
  return !!o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).every(k=>keys.split(' ').includes(k));
}
export function validOmens(m:Match){
  const o=m.legend?.omens;
  if(o===undefined)return true;
  const schedule=trialsFor(m);
  if(!fields(o,'version halfDue records progress peak fall miss')||!m.legend||m.rules!==75||m.formation!==undefined||
    ![0,4].includes(m.kind)||!Array.isArray(o.records)||o.records.length>(m.kind===4?0:schedule.length))return false;
  if(o.version!==undefined&&(!modernBreak(m)||m.legend.half===undefined))return false;
  if(o.halfDue!==undefined&&(!modernBreak(m)||m.legend.half!==0||!num(o.halfDue,m.turn,1)||
    m.turn-o.halfDue>2||(m.teamDamage??0)*2<m.max))return false;
  const p=o.progress,last=m.team.length-1;
  if(p!==undefined){
    if(m.kind!==0||!fields(p,Object.keys(emptyProgress()).join(' '))||
      !schedule.some(t=>m.turn===t-1||m.turn===t-2||m.status&&m.turn===t)||
      ![p.heals,p.wards,p.casts,p.hits,p.basics].every(n=>num(n,2*m.team.length))||
      p.basics>p.hits||!num(p.stop,2)||!num(p.clear,1)||!num(p.damage,m.teamDamage!))return false;
  }
  if(m.kind===0&&schedule.some(t=>m.turn===t-1||m.turn===t-2)&&!p)return false;
  const h=o.miss;
  for(const x of [o.peak,o.fall])if(x!==undefined&&(!fields(x,'round slot lost source')||!num(x.round,m.turn,1)||!num(x.slot,last)||
    !num(x.lost,m.team[x.slot]!.max,1)||!num(x.source,6)))return false;
  if(o.fall&&(!o.peak||o.fall.lost>o.peak.lost))return false;
  if(h!==undefined&&(m.kind!==4||!fields(h,'round phase aux stack slot value late down')||!num(h.round,m.turn,1)||
    h.round%3!==0||!num(h.phase,2)||!num(h.aux,15)||!num(h.stack,3)||!num(h.slot,last,-1)||
    !num(h.value,1e14)||typeof h.late!=='boolean'||typeof h.down!=='boolean'))return false;
  if(m.kind===0&&o.records.length!==schedule.filter(t=>t<=m.turn).length&&
    !(m.status&&p&&schedule.some(t=>t===m.turn)&&o.records.length===schedule.filter(t=>t<m.turn).length))return false;
  return o.records.every((r,i)=>{
    if(!fields(r,'round via broken lost a b targets amount')||!validEffect(m,r)||r.round!==schedule[i]||r.round>m.turn||!num(r.via,modernBreak(m)?2:4)||
      r.broken!==(r.via!==0)||!num(r.lost,r.broken?0:m.team.reduce((n,u)=>n+u.max,0))||!num(r.a,1600)||!num(r.b,1600))return false;
    const [a,b]=specs[m.target]!.goals;
    return r.a>=a[1]?r.via===1:r.b>=b[1]?r.via===2:r.via===0||r.via>=3;
  });
}

// Each unbroken art is one independent hit, including its targeted portion.
// Lock targets after the ordinary action so that a fallen ally cannot soak it.
const effects:Record<number,string>={
  8:'气血比例最低者额外受伤 10%',
  0:'树皇回复自身气血上限的 2%',
  1:'冰封未冻结的累计输出最高者一次，治疗可解',
  2:'先烧去每人剩余队伍护盾的 50%',
  3:'累计治疗最高者额外受伤 10%',
  4:'获得 5% 气血盾，弃甲后全队额外受伤 5%',
  5:'取消本轮结束时的 1 点气势',
  6:'攻击最高的两人各额外受伤 5%'
};
export const specialText=(id:number)=>effects[id]??'';
function topSlots(m:Match,count:number,score:(u:Unit)=>number,thawed=false){
  return m.team.map((_,i)=>i).filter(i=>m.team[i]!.hp&&(!thawed||!m.team[i]!.frozen))
    .sort((i,j)=>score(m.team[j]!)-score(m.team[i]!)||i-j).slice(0,count);
}
export function prepareBreakArt(m:Match,r:BreakRecord){
  switch(m.target){
    case 8:r.targets=topSlots(m,1,u=>-u.hp/u.max);break;
    case 0:
      r.amount=Math.min(m.max-m.hp,Math.round(m.max*.02));
      m.hp+=r.amount;
      break;
    case 2:
      r.amount=0;
      for(const u of m.team)if(u.hp){
        const burn=Math.round(u.guard*.5);
        u.guard-=burn;r.amount+=burn;
      }
      break;
    case 3:r.targets=topSlots(m,1,u=>u.healed);break;
    case 4:
      r.amount=m.legend!.phase?0:Math.round(m.max*.05);
      m.shield+=r.amount;
      break;
    case 6:r.targets=topSlots(m,2,u=>u.atk);break;
  }
}
export function extraPercent(m:Match,r:BreakRecord,slot:number){
  if(m.target===4&&r.amount===0)return 5;
  return r.targets?.includes(slot)?(m.target===6?5:10):0;
}
export function freezeSurvivor(m:Match,r:BreakRecord){
  r.targets=topSlots(m,1,u=>u.dealt,true);
  if(r.targets.length)m.team[r.targets[0]!]!.frozen=1;
}
export function effectText(m:Match,r:BreakRecord){
  if(r.broken||!signatureBreak(m))return '';
  const names=r.targets?.map(i=>m.team[i]!.id<0?'主角':roster[m.team[i]!.id]!.name).join('、');
  switch(m.target){
    case 8:return '追猎'+names+' · 额外 10%';
    case 0:return '树皇回复 '+r.amount+' 气血';
    case 1:return names?'冰封'+names+'一次':'无可冰封目标';
    case 2:return '烧去队伍护盾 '+r.amount;
    case 3:return '摄魂'+names+' · 额外 10%';
    case 4:return r.amount?'玄武获得 '+r.amount+' 护盾':'弃甲 · 全队额外 5%';
    case 5:return '本轮气势不增长';
    case 6:return '劫雷点名'+names+' · 额外 5%';
    default:return '';
  }
}
function validEffect(m:Match,r:BreakRecord){
  const {targets,amount}=r;
  const empty=targets===undefined&&amount===undefined;
  if(!signatureBreak(m)||r.broken)return empty;
  switch(m.target){
    case 0:return targets===undefined&&num(amount!,Math.round(m.max*.02));
    case 2:return targets===undefined&&num(amount!,m.team.length*5e13);
    case 4:return targets===undefined&&(amount===0||amount===Math.round(m.max*.05));
    case 5:return empty;
    default:return amount===undefined&&Array.isArray(targets)&&targets.length<=(m.target===6?2:1)&&
      (m.target===1||targets.length>0)&&new Set(targets).size===targets.length&&targets.every(i=>num(i,m.team.length-1));
  }
}
