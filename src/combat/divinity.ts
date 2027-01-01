// Persisted combat codes: 0 empty, 1 original basic, 3/4 world bosses, 5 star ring,
// 6 alternate basic. Code 2 only resumes battles started before V20.80.
export const jadeHeal=2;
export interface Divinity {
  types:number[];actions:number;casts:number;rescued:boolean;jadeHeal?:number;
}
export function resetDivinity(d:Divinity|undefined){
  if(d){d.actions=0;d.casts=0;d.rescued=false}
}
export function validDivinity(d:Divinity|undefined,slots:boolean[],turn:number){
  if(d===undefined)return true;  // Pre-20.75 fights have only the four flags.
  return !!d&&Array.isArray(d.types)&&d.types.length===4&&
    d.types.every((k,i)=>Number.isInteger(k)&&k>=0&&(k<=4||k===6||i===3&&k===5)&&!!k===slots[i])&&
    (d.jadeHeal===undefined||d.jadeHeal===jadeHeal&&d.types[2]===1)&&
    Number.isSafeInteger(d.actions)&&d.actions>=0&&d.actions<=turn&&
    Number.isSafeInteger(d.casts)&&d.casts>=0&&d.casts<=d.actions&&
    typeof d.rescued==='boolean'&&(!d.rescued||d.types[2]===3);
}
// Read both health bars before healing. Only the direct part is multiplied;
// the caller adds damage from burn, companions and the rest of the party.
export function relicAttack(d:Divinity,skill:boolean,boss:boolean,hp:number,max:number,enemy:number,total:number,
  aid:{damage:number;healing:number;notes:string[]},legacyStar=false,critical=false){
  const [blade,,jade,ring]=d.types;
  let bonus=0;
  if(blade===1&&boss)bonus=35;
  if(blade===2&&enemy*5<=total*3)bonus=55;
  if(blade===3)bonus=d.actions<2?55:25;
  if(blade===4)bonus=Math.min(d.casts,5)*12;
  if(blade===6)bonus=25;
  if(jade===2&&skill)aid.healing+=.04;
  if(jade===4){
    if(hp*10<=max*7)bonus+=25;
    if(hp*2<=max)aid.healing+=.05;
  }
  // The hero's one cast is resolved here, before follow-ups or individual hits.
  if(jade===6&&skill)aid.healing+=.03;
  if(ring===1)bonus+=8;
  if(ring===2)aid.damage=Math.round(aid.damage*1.4);
  if(ring===3&&skill&&d.casts%4===0){bonus+=35;aid.notes.push('南明')}
  if(ring===5&&(d.actions+1)%3===0){bonus+=legacyStar?18:20;aid.healing+=.02;aid.notes.push('星轨')}
  if(ring===6&&critical)bonus+=12;
  return 1+bonus/100;
}
export function finishAction(d:Divinity,skill:boolean,active:number[],cd:number[],notes:string[]){
  d.actions++;
  if(!skill)return;
  d.casts++;
  if(d.types[0]===4&&d.casts<=5)notes.push('龙吟 '+d.casts+' 层');
  if(d.types[3]===4&&d.casts%5===0){
    for(const id of active)if(cd[id]!>0)cd[id]!--;
    notes.push('回溯');
  }
}
// Flat mitigation is folded into the guard multiplier. A segmented robe
// processes each mitigated hit exactly once, before shield absorption.
export function robeGuard(d:Divinity,turn:number,openingHp:number,max:number){
  const robe=d.types[1];
  if(robe===6)return openingHp*5<=max*2?.7:.85;
  return robe===1?.8:robe===4?(turn<6?.9:.72):1;
}
export function robeHit(d:Divinity|undefined,amount:number,max:number){
  const robe=d?.types[1];
  if(robe!==2&&robe!==3)return amount;
  const first=Math.min(amount,max/5);
  return robe===2?amount-first*.3:first*.9+(amount-first)*.5;
}
export function rescue(d:Divinity|undefined,hp:number,max:number,lost:number,ban=false,reduced=false){
  if(!d||d.types[2]!==3||d.rescued||!lost||hp<=0||hp*5>max*2||ban)return 0;
  d.rescued=true;
  return Math.min(max-hp,Math.round(max*(reduced?.125:.25)));
}
