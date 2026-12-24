import {bonds,type Character} from './model';
import {roster} from './roster';

// Keep hand-picked strategies intact. Each mode is opt-in and remembered
// independently; a world rehearsal and its paid fight share the same mode.
const worldMode=1, huntMode=2;
const flag=(kind:number)=>kind===0?worldMode:kind===4?huntMode:0;
export function usesBossPlan(s:Character,kind:number){
  return !!((s.bonds?.autoPlans??0)&flag(kind));
}
export function setBossPlan(s:Character,kind:number,enabled:boolean){
  const bit=flag(kind);
  if(!bit||typeof enabled!=='boolean')return false;
  const b=bonds(s),old=b.autoPlans??0;
  const next=enabled?old|bit:old&~bit;
  if(next)b.autoPlans=next;
  else delete b.autoPlans;
  return true;
}

const focus=0,clearAdds=1,protectHero=2,protectWeak=3,saveForShield=5;
const huntPlans=[focus,saveForShield,protectHero,focus,clearAdds,protectHero,focus] as const;
const worldPlans:Readonly<Record<number,number>>={8:protectWeak,0:clearAdds,1:focus,2:focus,3:focus,4:saveForShield,5:focus,6:focus};
const defensiveRoles=[1,2,4], offensiveRoles=[0,3,7,6];

// Only return the allies' instructions, in stable party order. Preview and
// actual battle call the same function, even after a replacement or rollover.
export function bossPlans(s:Character,kind:number,id:number){
  const b=s.bonds;
  if(!b)return [];
  const party=b.party;
  const plan=Number.isInteger(id)?(kind===0?worldPlans[id]:kind===4?huntPlans[id]:undefined):undefined;
  if(plan===undefined||!usesBossPlan(s,kind))return party.map(i=>b.strategy[i]!);
  if(kind===0&&id===0)return party.map(()=>party.length===4?clearAdds:focus);
  if(plan===focus)return party.map(()=>focus);
  const roles=plan===protectHero||plan===protectWeak?defensiveRoles:offensiveRoles;
  const chosen=roles.map(role=>party.find(i=>roster[i]!.role===role)).find(i=>i!==undefined)??party[0];
  return party.map(i=>i===chosen?plan:focus);
}
