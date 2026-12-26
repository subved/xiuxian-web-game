import {legacyBalance,type Match,type Unit} from '../affinity/model';
import {initiative} from './initiative';
import {modernBreak} from './world-break';

// The preview and the attack share the same targets and damage caps. Nothing
// reads party damage, the triggering hit, the round or the time to half HP.
const ranks={
  wounded:['气血比例最低', (u:Unit)=>-u.hp/u.max],
  healthy:['气血比例最高', (u:Unit)=>u.hp/u.max],
  fast:['身法最高', (u:Unit)=>initiative(u.id)],
  slow:['身法最低', (u:Unit)=>-initiative(u.id)],
  sturdy:['气血上限最高', (u:Unit)=>u.max],
  armored:['防御最高', (u:Unit)=>u.def],
  exposed:['护盾最少', (u:Unit)=>-u.guard],
} as const;
type Rank=keyof typeof ranks;
const move=(name:string,percent:number,rank?:Rank,count=1,splash=0)=>({name,percent,rank,count,splash});
const world=[
  move('万木穿心',14),
  move('寒渊冰刺',18,'slow',2),
  move('焚天劫火',16),
  move('黄泉引魂',22,'healthy',1,7),
  move('裂岳天崩',25,'armored',1,6),
  move('刹那千锋',19,'fast',2),
  move('四象雷劫',17),
  undefined,
  move('血月狼袭',18,'wounded'),
];
const stars=[
  move('镜月双刃',17,'healthy',2),
  move('逆鳞飞刃',19,'exposed',2),
  move('金雷贯顶',24,'sturdy',1,6),
  move('逐日流矢',23,'fast',1,7),
  move('地裂三重',15,'slow',3),
  move('余火焚骨',15),
  move('逆流潜袭',18,'wounded',1,8),
];
// Keep the original rates for battles already underway. Only the main
// targets move to the nearest five points. Splash uses its own small rate.
function quantize(a:ReturnType<typeof move>|undefined){
  return a&&{...a,percent:Math.round(a.percent/5)*5};
}
const worldMoves=world.map(quantize),starMoves=stars.map(quantize);
const treeBurst={...worldMoves[0]!,name:'穿林棘雨'};
const legacyTreeBurst={...world[0]!,name:treeBurst.name};
export function halfMove(kind:number,id:number,m?:Match){
  const old=legacyBalance(m);
  if(kind===0&&id===0&&(!m||modernBreak(m)))return old?legacyTreeBurst:treeBurst;
  return kind===0?(old?world:worldMoves)[id]:kind===4?(old?stars:starMoves)[id]:undefined;
}
export function halfGuide(kind:number,id:number,m?:Match){
  const a=halfMove(kind,id,m);
  if(!a)return '';
  const target=a.rank?ranks[a.rank][0]+'的 '+a.count+' 人':'全队';
  const queued=kind===0&&(!m||modernBreak(m));
  return '半血 · '+a.name+'　首次降至 50% 或以下且仍存活时，'+(queued?'':'立即')+'额外攻击'+
    target+'一次，伤害为目标气血上限的 '+a.percent+'%'+(a.splash?'，其余人受 '+a.splash+'%':'')+'。可用护盾或减伤抵挡，无法封招。'+
    (queued?'遇固定大招或已预告的绝招、余招，顺延至下一空档。最后一轮不再顺延。':'');
}
export function halfTargets(m:Match){
  const {rank,count,percent,splash}=halfMove(m.kind,m.target,m)!;
  const live=m.team.map((u,slot)=>({slot,u})).filter(({u})=>u.hp>0);
  if(rank){
    const score=ranks[rank][1];
    live.sort((a,b)=>score(b.u)-score(a.u)||a.slot-b.slot);
  }
  return live.slice(0,rank&&!splash?count:live.length)
    .map(({u,slot},i)=>({u,slot,percent:!rank||i<count?percent:splash}));
}
