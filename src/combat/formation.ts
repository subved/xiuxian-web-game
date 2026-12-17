import type {Character,Match,Bonds,World} from '../affinity/model';
import {bossDay} from '../affinity/model';
export const formations=[
  {name:'玄壁阵',boss:4,cap:12,hint:'每三轮重铸护盾，破盾策略能提高伤害。'},
  {name:'照心阵',boss:2,cap:10,hint:'每次攻击反震，单次最多损失自身气血的 6%。带上护卫与医修。'},
  {name:'逆潮阵',boss:6,cap:8,hint:'每三轮消耗气势并回血，蓄满合击后宜尽早出手。'}
] as const;
export type RecordBook={week:number;times:number[];best:number[];flawless:number;allies:number};
export const week=(day:number)=>Math.floor((day+3)/7); // Beijing Monday, 00:00
export const floorFor=(day:number,k:number)=>70+4*k+(week(day)+k)%4;
export function formationInfo(s:Character){
  const date=bossDay(s),book=s.bonds?.towerBook;
  return formations.map((entry,i)=>({...entry,floor:floorFor(date,i),
    turns:book?.week===week(date)?book.times[i]:0,best:book?.best[i]||0}));
}
export function formationStats(G:World,day:number,k:number,legacy=false){
  // Weekly formations have their own weights, independent of solo tower scaling.
  const guard=G.X.guardian(floorFor(day,k),true);
  const weights=legacy?[3.05,5.04,4.725]:[4.1,6.1,5.8];
  return {max:Math.round(guard.hp*weights[k]!),power:Math.round(guard.atk*(legacy?.78:.91))};
}
export function prepare(G:World,m:Match,k:number){
  const def=formations[k]!,stats=formationStats(G,m.when,k);
  m.formation=k;m.cap=def.cap;m.max=m.hp=stats.max;m.power=stats.power;
  if(k===0)m.shield=Math.round(m.max*.14);
}
export function finishFormation(b:Bonds,m:Match){
  const k=m.formation!,stamp=week(m.when);
  if(m.status!==1)return;
  const book=b.towerBook??(b.towerBook={week:stamp,times:[0,0,0],best:[0,0,0],flawless:0,allies:0});
  if(book.week<stamp){book.week=stamp;book.times.fill(0)}
  if(book.week===stamp)book.times[k]=Math.min(book.times[k]||m.cap,m.turn);
  book.best[k]=Math.min(book.best[k]||m.cap,m.turn);
  if(!m.team.some(u=>u.hp===0||u.revived))book.flawless|=1<<k;
  for(const u of m.team)if(u.id>=0)book.allies|=1<<u.id;
}
