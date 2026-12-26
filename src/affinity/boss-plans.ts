import {bonds,type Character} from './model';
import {roster,strategies} from './roster';
import {initiative,bossInitiative} from '../combat/initiative';
import {stars} from '../combat/hunt';
import {worldIds} from '../combat/world';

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

const focus=0,clearAdds=1,protectWeak=3,saveForShield=5;
const defensiveRoles=[1,2,4],breakerRoles=[0,7,6,3],clearerRoles=[0,3,7,6];
// Resolve on the current seats only. A plan must never reorder a party,
// change skills or replace the player's saved personal instructions.
function recommendation(s:Character,kind:number,id:number){
  const party=s.bonds?.party;
  if(!party?.length||!Number.isInteger(id)||!usesBossPlan(s,kind))return;
  const star=kind===4?stars[id]:undefined;
  if(!star&&(kind!==0||!worldIds.includes(id)))return;
  const speed=star?.speed??bossInitiative(id);
  const first=(i:number)=>initiative(i)>=speed;
  const role=(i:number)=>roster[i]!.role;
  const pick=(roles:number[])=>{
    for(const r of roles){
      const found=party.find(i=>role(i)===r);
      if(found!==undefined)return found;
    }
    return party[0]!;
  };
  const all=(plan:number,reason:string)=>({plans:party.map(()=>plan),reason});
  const specialist=(i:number,plan:number,reason:string)=>({
    plans:party.map(member=>i===member?plan:focus),
    reason:roster[i]!.name+'「'+strategies[plan]+'」'+(first(i)?'先手':'后手')+'。'+reason
  });
  const defend=(reason:string)=>{
    // Prefer a support who can place a shield before this boss acts.
    // A slower guard cannot undo a hit that has already landed.
    const guard=party.find(i=>first(i)&&defensiveRoles.includes(role(i)))??pick(defensiveRoles);
    return specialist(guard,protectWeak,reason);
  };
  if(star){
    switch(id){
      case 0:case 3:{
        const lead=party.find(first);
        if(lead===undefined)return all(focus,'全队集火。首次破招缺少先手，可换入法修或阵修。');
        return all(focus,roster[lead]!.name+'能先于首领行动。'+
          (id===0?'集火破镜，首领出手前后都需命中本体。':'集火抢先命中，折返时改看后手招式。'));
      }
      case 1:return specialist(pick(breakerRoles),saveForShield,'逆鳞甲须在当轮击碎，有盾时再出专属。');
      case 2:return defend('雷印追击累计输出最高者，护危只看剩余气血比例，留意点名与封招。');
      case 4:return specialist(pick(clearerRoles),clearAdds,'优先清掉地影，地影清空后转攻本体。');
      case 5:return defend('用盾接火浪，余烬还需在火浪后有效治疗。');
      case 6:return all(focus,'集火本体，潜渊时需用中毒或灼烧逼出真身。');
    }
    return;
  }
  switch(id){
    case 8:return defend('狼王追猎伤者，扑击前的治疗或余盾可挡追猎。');
    case 0:return party.length===4?all(clearAdds,'全体道友优先断根，清光后本体承伤提高。'):
      specialist(pick(clearerRoles),clearAdds,'树根会回血，分一人断根，无根时照常攻击树皇。');
    case 1:return all(focus,'集火破冰，凝冰后施法命中计两击。');
    case 2:return all(focus,'集火朱雀，封招或打断可熄羽，减少涅槃回复。');
    case 3:return all(focus,'集火魔尊，封招或打断可驱散亡魂。');
    case 4:return specialist(pick(breakerRoles),saveForShield,'落山前破盾可使玄武失衡，有盾时再出专属。');
    case 5:return defend('刹那千年优先锁定气血比例最低的两人，先照应危者。');
    case 6:return all(focus,'集火天龙，双鳞出现后靠普攻和招式分别命中压制龙息。');
  }
}

export function bossPlans(s:Character,kind:number,id:number){
  const b=s.bonds;
  return recommendation(s,kind,id)?.plans??b?.party.map(i=>b.strategy[i]!)??[];
}
export function bossPlanReason(s:Character,kind:number,id:number){
  return recommendation(s,kind,id)?.reason??'';
}
