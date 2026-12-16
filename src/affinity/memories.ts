import {roster} from './roster';
import type {Bonds,Match} from './model';
import {marriage} from './model';

// 0 unseen, 1 waiting for a reply, 2/3 choice, 4/5 journey completed.
// Keep story progress outside the expiring gift queue. No extra daily claims.
export const featured=[5,12,7];
export const totalLetters=featured.length+roster.length;
export function author(index:number){return featured[index]??index-featured.length}
export function remember(b:Bonds,index:number){
  if(!Number.isInteger(index)||index<0||index>=totalLetters||!b.people[author(index)])return;
  if(index>=featured.length&&!marriage(b,author(index)))return;
  const book=b.memories??(b.memories=Array(totalLetters).fill(0));
  if(!book[index])book[index]=1;
}
export function recallWin(b:Bonds,m:Match){
  if(m.status!==1||m.drill||m.kind===3)return;
  for(const ally of m.team.slice(1)){
    const index=featured.indexOf(ally.id);
    if(index>=0&&m.kind===0)remember(b,index);
    if(marriage(b,ally.id)&&m.kind===0)remember(b,featured.length+ally.id);
  }
}
export function respond(b:Bonds,index:number,answer:number){
  if(b.memories?.[index]!==1||![0,1].includes(answer))return false;
  b.memories[index]=2+answer;return true;
}
export function followUp(b:Bonds,id:number){
  const next:number[]=[];
  b.memories?.forEach((state,index)=>{
    if(author(index)===id&&(state===2||state===3)){
      b.memories![index]=state+2;next.push(index);
    }
  });
  return next;
}
