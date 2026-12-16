import {roster,linkKinds} from '../affinity/roster';
import type {Character,World,Unit,Match} from '../affinity/model';
import {bosses,comboName} from './catalog';

const write=(m:Match,msg:string)=>{m.logs.unshift('第 '+m.turn+' 轮 · '+msg);if(m.logs.length>48)m.logs.pop()};
const alive=(m:Match)=>m.team.filter(u=>u.hp>0);
const health=(u:Unit)=>u.hp/u.max;
const user=(u:Unit)=>u.id<0?'你':roster[u.id]!.name;
function heal(who:Unit,u:Unit,n:number){
  const amount=Math.min(u.max-u.hp,Math.round(n));who.healed+=amount;u.hp+=amount;u.frozen=0;
}
function hurt(u:Unit,n:number){
  const amount=Math.max(0,Math.round(n)),blocked=Math.min(u.guard,amount);
  u.guard-=blocked;const hit=Math.min(u.hp,amount-blocked);u.hp-=hit;u.taken+=hit;return hit;
}
function hit(m:Match,u:Unit,n:number,swarm=false){
  let d=Math.round(n);
  if(swarm&&m.minions>0){const a=Math.min(d,m.minions);m.minions-=a;u.dealt+=a;d-=a}
  if(m.shield>0){
    const shield=Math.min(d,m.shield);m.shield-=shield;d-=shield;u.dealt+=shield;
    if(m.formation===undefined&&m.kind===0&&m.target===4)hurt(u,shield*.18);
  }
  d=Math.min(m.hp,d);m.hp-=d;u.dealt+=d;
  if(m.formation===1&&d)hurt(u,Math.min(u.max*.06,d*.12));
  if(m.formation===undefined&&m.kind===0&&m.target===2&&m.phase===0&&m.hp<=m.max*.2){
    // The phoenix can revive even from a lethal hit. Preserve the pre-heal
    // milestone, reserving 100% and the final shard for its actual defeat.
    m.peak=Math.max(m.peak??0,Math.min(m.max-1,m.max-m.hp));
    m.phase=1;m.hp+=Math.round(m.max*.3);write(m,'朱雀涅槃，重燃三成气血');
  }
  if(m.formation===undefined&&m.kind===0&&m.target===6)m.phase=m.hp<=m.max*.35?2:m.hp<=m.max*.7?1:0;
  if(m.kind===0&&m.formation===undefined)m.peak=Math.max(m.peak??Math.ceil(m.max*m.earned/4),m.max-m.hp);
  m.earned=Math.max(m.earned,Math.floor((m.peak??(m.max-m.hp))*4/m.max));
}

// Capture deltas in a transient turn event. Never serialize them.
function snapshot(m:Match){
  return m.team.map(u=>({hp:u.hp,damage:u.dealt,taken:u.taken,healed:u.healed,guard:u.guard,revived:u.revived,
    cast:false,hit:false}));
}
type History=ReturnType<typeof snapshot>;
function alliesAttack(G:World,s:Character,m:Match,z:number,t:number,history:History){
  const b=s.bonds!;
  let stop=false;
  const allies=alive(m);
  if(m.combo){
    const lead=allies[0]!,type=m.pair===-2?5:linkKinds[m.pair]??-1;
    m.charge=0;
    const before=lead.dealt;
    hit(m,lead,allies.reduce((v,u)=>v+u.atk,0)*(type===0?2:type===-1?.65:1.14),true);
    if(m.tally){m.tally.uses++;m.tally.damage+=lead.dealt-before}
    if(type===1||type===5)for(const u of allies)heal(lead,u,.22*u.max);
    if(type===1)m.poison=3;
    if(type===2){m.shield=0;m.weaken=3}
    if(type===3){stop=true;lead.control++}
    if(type===4||type===5)for(const u of allies)u.guard+=Math.round(u.max*.25);
    write(m,comboName(m,s)+'发动');
  }
  let aura=0,protector:Unit|undefined;
  const special=z===3&&t%3===1&&t>1;
  for(const u of allies){
    if(u.hp<=0||!m.hp)continue;
    if(u.frozen){u.frozen--;continue}
    const living=alive(m);
    const low=living.slice().sort((a,c)=>health(a)-health(c))[0]!;
    const hero=m.team[0]!,guard=u.plan===2&&hero.hp?hero:low;
    const support=u.plan===4&&health(low)<.5||u.plan===6&&health(low)<.25;
    const skill=!special&&((t+u.id+1)%3===1||support||u.plan===5&&m.shield>0)&&
      (u.plan!==5||m.shield>0||t>=m.cap-2);
    history[m.team.indexOf(u)]!.cast=skill&&(u.id>=0||m.art>=0);
    let dmg=u.atk*(skill?1.55:1);
    if(u.id<0){
      dmg+=u.atk*(m.pet+(m.artifact>=0?.14:0)+(b.heroRelic?.08:0)+Math.min(.2,b.heroArt*.03));
      if(skill&&m.art>=0)dmg+=u.atk*(G.spells[m.art]?.mul||1)*(.45+.1*m.mastery);
    }else{
      if(u.plan===2||u.plan===3){guard.guard+=Math.round(u.def*.7);dmg*=.92}
      if(support&&skill){heal(u,low,low.max*(u.plan===6?.29:.14));dmg*=.65}
      if(u.role===1){protector=u;if(skill)guard.guard+=Math.round(u.max*.24)}
      if(u.role===2&&!special){
        const dead=m.team.find(v=>!v.hp&&!v.revived);
        if(dead&&skill){dead.revived=true;heal(u,dead,dead.max*.33);write(m,user(u)+'起死回生')}
        else heal(u,low,low.max*(skill?.31:.075));
      }
      if(u.role===4){aura=.15;if(skill)for(const v of living)v.guard+=Math.round(v.max*.09)}
      if(skill){
        if(u.role===0){dmg*=1.38;if(u.id===9)m.weaken=2}
        if(u.role===3){if(u.id===8)m.burn=3;else{stop=true;u.control++}}
        if(u.role===5)m.poison=3;
        if(u.role===6){dmg+=u.atk*.8;if(u.id===10)m.weaken=2}
        if(u.role===7){hurt(u,Math.min(u.hp-1,u.max*.07));dmg*=1.8}
        if(u.plan===5&&m.shield)dmg*=2;
        write(m,user(u)+' · '+roster[u.id]!.skill);
      }
    }
    hit(m,u,dmg*(1+aura+(m.weaken?.2:0)),u.plan===1||u.id===-1&&m.tactic===1);
  }
  const first=alive(m)[0];
  if(m.hp&&first&&(m.poison||m.burn)){
    hit(m,first,m.max*((m.poison?.015:0)+(m.burn?.018:0)));
    if(m.poison)m.poison--;if(m.burn)m.burn--;
  }
  return {stop,aura,protector};
}
function retaliate(m:Match,z:number,t:number,aura:number,protector:Unit|undefined,history:History){
  const live=alive(m),strong=t%3===0;
  if(z===0){
    if(t%4===1)m.minions=Math.round(m.max*.045);
    if(m.minions)m.hp=Math.min(m.max,m.hp+Math.round(m.max*.024));
  }
  if(z===4&&t%3===1)m.shield=Math.round(m.max*.1);
  if(z===1&&strong||z===5&&t%4===0){
    live[t%live.length]!.frozen=1;
    if(z===5){m.charge=0;live[(t+1)%live.length]!.frozen=1}
  }
  // In harder forms, charge a telegraphed party-wide strike one turn after
  // the earliest combo. The player can hold charge, interrupt, or burst early.
  const surge=surgeAt(m,t),all=strong||m.phase===2||surge;
  const target=protector?.hp?protector:live[t%live.length]!;
  m.event=m.team.indexOf(target)+1;
  let total=0;
  for(const v of live){
    const power=m.power*(1+m.phase*.18)*(m.weaken?.77:1)*(1-aura)*(m.ward?.96:1);
    const direct=all||target===v?Math.max(1,power*(all?.84:1.22)-v.def):0;
    history[m.team.indexOf(v)]!.hit=all||target===v;
    const extra=surge?Math.round(v.max*(m.difficulty===2?.23:.15)):0;
    const strike=direct+(z===2?v.max*.035:0)+(m.minions?m.power*.26:0);
    if(m.combo&&extra&&m.tally){
      const damage=(n:number)=>Math.min(v.hp,Math.max(0,Math.round(n)-v.guard));
      m.tally.blocked+=damage(strike+extra)-damage(strike);
    }
    total+=hurt(v,strike+(m.combo?0:extra));
  }
  if(surge)write(m,m.combo?'合击抵消天威':'天威降临 · 全队受创');
  if(z===3&&strong)m.hp=Math.min(m.max,m.hp+total);
  if(strong&&z>=0)write(m,bosses[z]![2]+' · 伤害 '+total);
}

export const surgeAt=(m:Match,t=m.turn+1)=>!!m.difficulty&&t>=5&&t%4===1;
export function resolveRound(G:World,s:Character,m:Match,manual:boolean){
  const t=++m.turn,z=m.kind===0&&m.formation===undefined?m.target:-1;
  if(m.formation===0&&t>1&&t%3===1){m.shield=Math.round(m.max*.14);write(m,'玄壁重铸')}
  const start=m.hp,phase=m.phase,history=snapshot(m);
  m.combo=m.charge>=3&&(manual||m.auto);m.event=0;
  const {stop,aura,protector}=alliesAttack(G,s,m,z,t,history);
  const deltas=m.team.map((u,i)=>u.dealt-history[i]!.damage);
  m.focus=deltas.reduce((best,v,i)=>v>deltas[best]!?i:best,0);
  if(m.hp&&alive(m).length&&!stop)retaliate(m,z,t,aura,protector,history);
  if(m.formation===2&&m.hp&&t%3===0&&!stop){
    m.hp=Math.min(m.max,m.hp+Math.round(m.max*.05));m.charge=Math.max(0,m.charge-1);
    write(m,'逆潮回涌 · 回复 5%，气势 −1');
  }
  if(m.weaken)m.weaken--;
  m.charge=Math.min(3,m.charge+1);
  write(m,(stop?'封招成功 · ':'')+'敌方气血 '+(m.hp>start?'+':'−')+Math.abs(start-m.hp));
  const actors=m.team.map((u,i)=>{
    const prev=history[i]!,taken=u.taken-prev.taken;
    return {id:u.id,role:u.role,hp:u.hp,cast:prev.cast,damage:deltas[i]!,taken,hit:prev.hit,heal:Math.max(0,u.hp+taken-prev.hp),
      healed:u.healed-prev.healed,shield:u.guard>prev.guard,fall:prev.hp>0&&!u.hp,revive:!prev.revived&&u.revived};
  });
  return {turn:t,combo:m.combo,focus:m.focus,reply:m.event-1,actors,stopped:stop,
    damage:Math.max(0,start-m.hp),defeated:!m.hp,rebirth:z===2&&phase===0&&m.phase===1,
    finished:!m.hp||!alive(m).length||t>=m.cap};
}
export type RoundEvent=ReturnType<typeof resolveRound>;
