import {roster} from './roster';
import type {Character,Match} from './model';
import {activePartner,canRomance} from './model';

// 0 unseen, 1 waiting for a reply, 2/3 choice, 4/5 journey completed.
// Keep story progress outside the expiring gift queue. No extra daily claims.
export const featured=[5,12,7];
export const totalLetters=featured.length+roster.length;
export function author(index:number){return featured[index]??index-featured.length}
export function canReadMemory(s:Character,index:number){
  return Number.isInteger(index)&&index>=0&&index<totalLetters&&
    (index<featured.length||canRomance(s,author(index)));
}
export function remember(s:Character,index:number){
  const b=s.bonds;
  if(!b||!canReadMemory(s,index)||!b.people[author(index)])return;
  if(index>=featured.length&&!activePartner(s,author(index)))return;
  const book=b.memories??(b.memories=Array(totalLetters).fill(0));
  if(!book[index])book[index]=1;
}
export function recallWin(s:Character,m:Match){
  if(m.status!==1||m.drill||m.kind===3)return;
  for(const ally of m.team.slice(1)){
    const index=featured.indexOf(ally.id);
    if(index>=0&&m.kind===0)remember(s,index);
    if(m.kind===0)remember(s,featured.length+ally.id);
  }
}
export function respond(s:Character,index:number,answer:number){
  const b=s.bonds;
  if(!canReadMemory(s,index)||b?.memories?.[index]!==1||![0,1].includes(answer))return false;
  b.memories[index]=2+answer;return true;
}
export function followUp(s:Character,id:number){
  const next:number[]=[];
  const book=s.bonds?.memories;
  book?.forEach((state,index)=>{
    if(canReadMemory(s,index)&&author(index)===id&&(state===2||state===3)){
      book[index]=state+2;next.push(index);
    }
  });
  return next;
}
