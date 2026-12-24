import type {Match,Unit} from '../affinity/model';

// Health is checked on each hit, before a rebirth or counter-heal. The two
// monotone cursors also represent a saved, charged move across a page reload.
export const thresholds=[65,30] as const;
type Aim='all'|'leader'|'weak';
type Effect='bleed'|'hunt'|'roots'|'forest'|'freeze'|'chill'|'sear'|'fire'|'dispel'|'drain'|'shell'|'crush'|'delay'|'eclipse'|'thunder'|'breath';
function move(name:string,hint:string,aim:Aim,effect:Effect,power:number,health:number){
  return {name,hint,aim,effect,power,health};
}
export type Move=ReturnType<typeof move>;
const patterns:Record<number,[Move,Move]>={
  8:[move('逐影扑杀','扑向血量比例最低者，撕开伤口，流血两轮','weak','bleed',1.25,.12),
     move('群狼噬月','群狼围攻全队，流血者额外受创','all','hunt',.85,.11)],
  0:[move('盘根结阵','树根横扫全队，召来树卫','all','roots',.75,.065),
     move('万木穿心','树刺贯穿全队，树卫存活时威力提高','all','forest',1.05,.14)],
  1:[move('深海冰牢','重击累计输出最高者，冰封一轮','leader','freeze',1.25,.14),
     move('寒潮覆海','冰潮席卷全队，半血以下更危险','all','chill',1.15,.18)],
  2:[move('朱羽焚心','火羽齐射累计输出最高者，穿透一半防御','leader','sear',1.55,.16),
     move('赤炎焚天','火雨灼烧全队，气血至少过半者额外受创','all','fire',1.25,.18)],
  3:[move('幽冥破印','击碎输出最高者的护盾，再发动重击','leader','dispel',1.7,.2),
     move('万魂归渊','汲取全队气血，最多回复自身 1% 气血','all','drain',1.2,.17)],
  4:[move('玄甲列阵','震击全队，补盾至自身气血上限的 5%','all','shell',.6,.06),
     move('负岳崩山','撞击血量比例最低者，玄武有盾时威力提高','weak','crush',1.35,.17)],
  5:[move('日蚀夺势','冲击全队，本轮无法积攒合击气势','all','delay',1,.13),
     move('岁月封尘','重创输出最高者，冰封一轮','leader','eclipse',1.65,.22)],
  6:[move('惊雷锁魄','雷击输出最高者，穿透一半防御','leader','thunder',2.2,.30),
     move('灭世龙息','龙息横扫全队，半血以下追加一道劫雷','all','breath',2,.31)]
};
// Omit the phase for a legacy encounter. The lobby describes both outcomes;
// an in-progress warning can already know that the boss has changed phase.
export function moveHint(move:Move,phase?:number){
  if(phase===undefined)return move.hint;
  switch(move.effect){
    case 'roots':return '树根横扫全队，补生树根';
    case 'forest':return '树刺贯穿全队，尚有树根时威力提高';
    case 'shell':return phase?'弃甲后震击全队，不再补盾':'震击全队，未弃甲时补盾至气血上限的 5%';
    case 'crush':return phase?'撞击气血比例最低者，弃甲后无护盾增幅':move.hint;
    case 'drain':return '汲取全队气血，幽冥领域中不再回血';
    default:return move.hint;
  }
}
export const bossMoves=(id:number,current=false)=>{
  const pair=patterns[id];
  return current?pair?.map(move=>({...move,hint:moveHint(move,0)})):pair;
};
export function markHealth(m:Match){
  const q=m.moves;
  if(!q)return;
  while(q.reached<thresholds.length&&m.hp*100<=m.max*thresholds[q.reached]!)q.reached++;
}
export function chargedMove(m:Match){
  const q=m.moves;
  return q&&!m.status&&m.hp>0&&q.used<q.reached?patterns[m.target]![q.used]:undefined;
}
export function aimAt(move:Move,live:Unit[]){
  if(move.aim==='weak')return live.reduce((a,b)=>a.hp/a.max<=b.hp/b.max?a:b);
  return live.reduce((a,b)=>a.dealt>=b.dealt?a:b);
}
export function moveHit(m:Match,move:Move,v:Unit,power:number){
  const effect=move.effect,low=v.hp*2<v.max;
  const heavy=effect==='forest'&&m.minions>0||effect==='crush'&&m.shield>0||
    (effect==='chill'||effect==='breath')&&low||effect==='fire'&&!low||
    effect==='hunt'&&m.bleed&&m.team[m.bleed.slot]===v;
  const armor=effect==='sear'||effect==='thunder' ? .5 : 1;
  return Math.max(0,power*move.power+v.max*move.health-v.def*armor)*(heavy?1.5:1);
}
export function applyMove(m:Match,move:Move,target:Unit,total:number){
  switch(move.effect){
    case 'roots':m.minions=Math.max(m.minions,Math.round(m.max*.025));break;
    case 'shell':if(!m.legend?.phase)m.shield=Math.max(m.shield,Math.round(m.max*.05));break;
    case 'bleed':if(target.hp)m.bleed={slot:m.team.indexOf(target),turns:2};break;
    case 'freeze':case 'eclipse':if(target.hp)target.frozen=1;break;
    case 'drain':if(!m.legend?.phase)m.hp=Math.min(m.max,m.hp+Math.min(total,Math.round(m.max*.01)));break;
  }
}
