export * from './treasure';
export * from './balance';
export {styleGrowth,treasureGrowth} from './growth';
import {robeHit,type Divinity} from './divinity';
export {jadeHeal,resetDivinity,validDivinity,relicAttack,finishAction,robeGuard,rescue} from './divinity';
// Deterministic, dependency-free arithmetic. State transitions and RNG stay in world.
interface Room {turn:number; vow?:number; mutation?:number; tower?:number; rage?:boolean; hp:number}
interface Stats {hp:number; atk:number; def:number; critDmg:number}
interface Aid {damage:number; healing:number;guard:number}
export function outgoing(b:Room,p:Stats,enemyDef:number,aid:Aid,art:{burn:number;mul:number;heal:number},
  aura:string,critical:boolean,bonus:number,jadeRecovery:number,roll:number){
  const criticalPower=b.vow===8?Math.min(p.critDmg,130):p.critDmg;
  let direct=Math.max(1,Math.round((p.atk*(1+art.mul)*(critical?criticalPower/100:1)*(.94+.12*roll)-enemyDef)*bonus));
  let damage=aid.damage+art.burn+direct;
  if(b.vow===6&&b.turn<=3){damage=Math.round(damage*.65);direct=Math.round(direct*.65)}
  const recovery=art.heal+jadeRecovery+aid.healing;
  const reduced=b.mutation===4||b.vow===3||b.vow===9;
  const heal=aura==='ban'?0:Math.min(Math.max(0,p.hp-b.hp),Math.round(recovery*p.hp*(reduced?.5:1)));
  return {damage,heal,direct};
}
export function incoming(b:Room,p:Stats,atk:number,rage:number,scale:number,pierce:number,burn:number,
  damage:number,aura:string,stun:boolean,guard:number,divine:boolean,d?:Divinity){
  const attack=atk*(b.rage?1+rage/100:1)*(b.vow===1&&b.turn%3===0?1.3:1);
  const armor=b.vow===4||b.tower&&b.tower%4===0 ? .7 : 1;
  const base=Math.max(1,Math.round(attack*scale-p.def*(1-pierce)*armor))+Math.round(p.hp*burn);
  const extra=aura==='summon'?Math.round(attack*.25):0;
  const reflect=aura==='reflect'||b.mutation===3?Math.round(Math.min(damage*.08,p.hp*.04)):0;
  const scorch=b.turn%3===0?Math.round(p.hp*(b.vow===2?.03:b.vow===9?.06:0)):0;
  const hit=(stun?0:Math.max(1,Math.round(robeHit(d,(base+extra)*guard*(divine ? .8 : 1),p.hp))))+reflect+scorch;
  return {hit,extra,reflect};
}

export * from './inferno';
