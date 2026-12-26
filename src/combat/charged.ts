import type {Match,Unit} from '../affinity/model';
import {aimAt,bossMoves,chargedMove,moveHint} from './thresholds';
import {modernBreak,trialsFor} from './world-break';

export const surgeAt=(m:Match,t=m.turn+1)=>!!m.difficulty&&t>=5&&t%4===1;
export const strikeAt=(t:number)=>t===8||t===18;
// V20.133 reserves these rounds even if a charge will be broken. A warning
// cannot be replaced by a different special after the party has acted.
export const fixedSpecial=(m:Match,t:number)=>modernBreak(m)&&
  (surgeAt(m,t)||strikeAt(t)||trialsFor(m).some(round=>round===t));

type Scope='single'|'pair'|'all';
const percentages={single:30,pair:20,all:10} as const;
function strike(name:string,scope:Scope,hint:string){
  return {name,scope,hint,percent:percentages[scope]};
}
const strikes:Record<number,ReturnType<typeof strike>>={
  8:strike('裂月噬心','single','护盾最高，同值时优先气血比例低者'),
  0:strike('万根锁魂','pair','当前气血最高的两人'),
  1:strike('冰棺沉渊','pair','累计输出最高的两人'),
  2:strike('赤羽坠日','all','全体存活队员'),
  3:strike('冥王夺魄','single','治疗量最高，同值时优先气血比例低者'),
  4:strike('镇岳沉碑','single','优先体修，再选防御最高者'),
  5:strike('刹那千年','pair','气血比例最低的两人'),
  6:strike('九霄劫雷','all','全体存活队员')
};
export const signature=(id:number)=>strikes[id];

const fraction=(u:Unit)=>u.hp/u.max;
function compare(id:number,a:Unit,b:Unit){
  switch(id){
    case 8:return b.guard-a.guard||fraction(a)-fraction(b);
    case 0:return b.hp-a.hp;
    case 1:return b.dealt-a.dealt;
    case 3:return b.healed-a.healed||fraction(a)-fraction(b);
    case 4:return Number(b.role===1)-Number(a.role===1)||b.def-a.def;
    case 5:return fraction(a)-fraction(b);
    default:return 0;
  }
}
const livingSlots=(m:Match)=>m.team.map((_,i)=>i).filter(i=>m.team[i]!.hp>0);
export function selectTargets(m:Match){
  const spec=signature(m.target);
  if(!spec)return [];
  const slots=livingSlots(m);
  if(spec.scope==='all')return slots;
  slots.sort((a,b)=>compare(m.target,m.team[a]!,m.team[b]!)||a-b);
  return slots.slice(0,spec.scope==='single'?1:2);
}

export interface Preview {
  kind:'health'|'strike'|'echo';index:number;name:string;all:boolean;
  targets:number[];percent:number;hint:string;resist:boolean;
}
export interface ChargeMove extends Preview {
  blocked:boolean;resisted:boolean;empty:boolean;
}

// Both the renderer and resolveRound observe the same next action. Older
// encounters still allow a pending threshold to replace a fixed strike.
export function preview(m:Match):Preview|undefined{
  const q=m.moves,t=m.turn+1;
  if((m.rules!==74&&m.rules!==75)||!q||m.status||!m.hp||t>m.cap||surgeAt(m,t))return;
  const original=chargedMove(m);
  const fixed=fixedSpecial(m,t);
  if(strikeAt(t)&&(!original||fixed)){
    const spec=signature(m.target);
    if(!spec)return;
    return {kind:'strike',index:t===8?0:1,name:spec.name,hint:spec.hint,all:spec.scope==='all',
      targets:q.lock?.slice()??selectTargets(m),percent:spec.percent*(t===8?.5:1),resist:true};
  }
  if(fixed||m.legend?.omens?.halfDue)return;
  if(!original&&(!q.echo||q.echo.due>t))return;
  const index=original?q.used:q.echo!.index,move=original??bossMoves(m.target)![index]!;
  const all=move.aim==='all';
  // A threshold or echo uses the original post-attack target selection.
  return {kind:original?'health':'echo',index,name:move.name,all,targets:all?livingSlots(m):[],
    percent:0,hint:original?moveHint(move,m.legend?.phase):'半威力余招，可封招打断，无附加效果',resist:!!original};
}

// Only fixed strikes lock before the allied turn. Never transfer a fallen
// target's share to a replacement or recalculate the scope from team size.
export function impact(m:Match,cue:Preview,blocked:boolean,resisted:boolean):ChargeMove{
  const q=m.moves!;
  let targets:number[];
  if(cue.kind==='strike'){
    targets=cue.targets.filter(i=>m.team[i]!.hp>0);
    if(blocked)q.strikeBroken=(q.strikeBroken??0)+1;
    else if(targets.length)q.strikeCast=(q.strikeCast??0)+1;
  }else{
    const move=bossMoves(m.target)![cue.index]!;
    targets=cue.all?livingSlots(m):[m.team.indexOf(aimAt(move,m.team.filter(u=>u.hp>0)))];
    if(cue.kind==='echo'){
      delete q.echo;q.echoResult=blocked?'blocked':'cast';
    }else if(!blocked)delete q.echo;
    else if(cue.index===0&&m.turn+2<=m.cap)q.echo={index:cue.index,due:m.turn+2};
  }
  if(resisted)q.resisted=(q.resisted??0)+1;
  return {...cue,targets,blocked,resisted,empty:!targets.length};
}

export function strikeDamage(cue:ChargeMove,u:Unit,power:number){
  const factor=cue.index===0?.5:1;
  // The displayed percentage already includes the light strike multiplier.
  // Recover the scope's full rate, cap once, then apply each reduction once.
  const rate=cue.percent/(100*factor);
  const hit=Math.max(0,power+u.hp*rate-u.def*.5);
  return Math.min(u.max*.35,hit)*factor*(cue.resisted ? .5 : 1);
}
