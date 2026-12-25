import {usesGrowthTable,roundedArtsVersion,type Balance} from './balance';
import {wholeRate,halfRate} from './rounding';
export {wholeRate,halfRate};

// The battle owns its counters. A frozen kit is never rebuilt from the profile
// when resuming a dungeon or party battle, including after a formation change.
interface Power {
  form?:number; blade:number; later?:number; heal:number; period:number; shelter:number;
  guard:number; cold:number; block:number; cap:number; strike:number;
  ward:number; fire:number; ring:number; a:number; b:number; cost:number;
  shield:number; repeat:number; reflect:number;
}
interface Echo {
  // Rounds advance through enemy changes, turns count the current enemy only.
  count?:number; next?:number; charged?:true; first?:true;
  until?:number; shell?:number; ring?:number; robe?:number; face?:number;
  spent?:true; owed?:true; last?:number;
}
export interface Kit {balance?:Balance;artifact:number;art:Power;echo?:Echo;skin?:true;soul:boolean}
interface Room {turn:number;round:number;cd:number[];hp:number}
interface Actor {atk:number;hp:number}
interface Target {sealed?:boolean;frozen?:boolean;spell?:number;flip?:number;mirrored?:boolean;afterBoss?:boolean}
interface Aid {damage:number;healing:number;guard:number;notes:string[];direct?:number;cost?:number}
const cycle=(e:Echo,n:number)=>!(e.count=((e.count??0)+1)%n);
const valid=(n:number,hi:number)=>Number.isSafeInteger(n)&&n>=0&&n<=hi;
const limits:Record<string,number>={
  count:2,next:1e12+6,until:1e12+2,shell:1e12,ring:1,robe:1,face:1,last:1e14
};
const flags=['first','charged','spent','owed'];
const fields=[
  ['blade'],['period','heal','shelter'],['guard','reflect'],['period','strike'],
  ['guard','fire'],['blade','guard','heal','ring','a','b'],['cost','fire'],
  ['period','blade','shield'],['period','blade'],['fire','repeat']
];
const permitted=[
  ['count'],['next','until','shell'],['next','first'],['count'],['count','next','charged'],
  ['ring','robe'],['count','next'],['count','face','until','shell'],['count','next','charged'],
  ['spent','owed','last']
];
export function validTreasure(x:Kit,round:number){
  const a=x.art,i=x.artifact,e=x.echo;
  if(x.balance!==undefined&&!roundedArtsVersion(x.balance))return false;
  if(x.skin!==undefined&&(x.skin!==true||i<0))return false;
  if(i===-1)return e===undefined&&a.form===undefined;
  // The first five legacy snapshots had no form. Preserve their remaining
  // encounter (including the old map's ward), never allow it in a new form.
  if(a.form===undefined){
    if(i>4||e!==undefined)return false;
    if(i===4)return Number.isFinite(a.ward);
  }else{
    if(!valid(a.form,2)||a.ward!==undefined)return false;
    // 三雷归一 and 群猎 now freeze their final multipliers, not an intermediate.
    const bladeCap=usesGrowthTable(x.balance)&&i===0&&a.form===2?4.32:4;
    const strikeCap=usesGrowthTable(x.balance)&&i===3&&a.form===1?5.29:3;
    if(a.guard>1||a.fire>1||a.heal>1||a.shelter>1||a.shield>1||a.ring>1||
      a.blade>bladeCap||a.strike>strikeCap||a.repeat>1.2)return false;
    if(usesGrowthTable(x.balance)&&i===0&&a.form===1){
      if(a.later===undefined||!Number.isFinite(a.later)||a.later<0||a.later>.84)return false;
    }
    if(i===1&&a.period!==(a.form===2?6:4))return false;
    if(i===2&&![a.cold,a.block,a.cap].every(n=>n>=0&&n<=1))return false;
    if(i===3&&a.period!==2&&a.period!==3)return false;
    if(i===5&&(!valid(a.a,3)||!valid(a.b,3)))return false;
    if(i===6&&a.cost!==[.04,.02,.08][a.form])return false;
    if(i===7&&a.period!==(a.form===1?1:2))return false;
    if(i===8&&a.period!==[6,4,0][a.form])return false;
    if(e!==undefined){
      if(!e||typeof e!=='object'||Array.isArray(e))return false;
      for(const [k,v] of Object.entries(e)){
        if(!permitted[i]!.includes(k))return false;
        if(flags.includes(k)?v!==true:!Object.prototype.hasOwnProperty.call(limits,k)||
          (k==='ring'||k==='robe'? !Number.isFinite(v)||v<0||v>1:!valid(v,limits[k]!)))return false;
      }
      if(e.owed&&(!e.spent||i!==9||a.form===1))return false;
      if((e.shell===undefined)!==(e.until===undefined))return false;
      if((e.next??0)>round+6||(e.until??0)>round+2)return false;
    }
  }
  return fields[i]!.every(k=>Number.isFinite(a[k as keyof Power]));
}
function reduce(active:number[],cd:number[],excluded?:number){
  let best=-1;
  for(const i of active)if(i!==excluded&&cd[i]!>(cd[best]??0))best=i;
  if(best<0)return false;
  cd[best]!--;
  return true;
}
function shield(e:Echo,t:number,duration:number,n:number){
  e.shell=Math.round(n);e.until=t+duration;
}
// Resolve controls when they would actually prevent an action or delay a
// cooldown. Wasting a freeze on a target already cleansed costs nothing.
export function deflect(x:Kit,r:number,kind:'freeze'|'seal'|'delay'){
  if(x.artifact!==8)return false;
  const a=x.art,e=x.echo??={};
  if(a.form===2){e.charged=true;return false}
  if((a.form===1&&kind!=='freeze')||r<(e.next??0))return false;
  e.next=r+a.period;
  return true;
}
// New snapshots already contain the final hit for each form. Older snapshots
// carry the unscaled base, with rounding introduced in revision 117.
function swordRate(a:Power,first:boolean,balance:Kit['balance']){
  if(usesGrowthTable(balance))return a.form===1&&!first?a.later!:a.blade;
  const value=a.blade*(a.form===2?3.6:first?1.8:.7);
  return balance===117?wholeRate(value):value;
}
function soulRate(a:Power,balance:Kit['balance']){
  if(usesGrowthTable(balance))return a.strike;
  const value=a.strike*(a.form===1?2.3:.85);
  return balance===117?wholeRate(value):value;
}
export function shadowRate(a:Power,slot:number,duplicate:boolean,rounded=true){
  const value=(slot===0?a.blade:slot===1?a.guard:slot===2?a.heal:a.ring)*(duplicate?.75:1);
  return !rounded?value:slot===1||slot===2?halfRate(value):wholeRate(value);
}
export function treasureSupport(x:Kit,b:Room,p:Actor,critical:boolean,target:Target,active:number[],aid:Aid){
  const i=x.artifact,a=x.art,f=a.form??0,t=b.turn,r=b.round;
  const hit=(name:string,k:number)=>{aid.damage+=Math.round(p.atk*k);aid.notes.push(name)};
  const e:Echo=a.form===undefined?{}:(x.echo??={});
  if(t===1){
    if(i===0||i===3)delete e.count;
    // A faster boss may already have spent this encounter's opening guard.
    if(i===2&&!target.afterBoss)delete e.first;
    if(i===5){delete e.ring;delete e.robe}
  }
  const cast=target.spell!==undefined;
  if(!target.afterBoss){
    if(i===1&&a.shelter&&b.hp<p.hp*.5){aid.guard*=1-a.shelter;aid.notes.push('丹灵护心')}
    if(i===2)aid.guard*=1-a.guard;
    if(i===3&&x.soul&&r%a.period===0){aid.guard*=.82;aid.notes.push('魂衣')}
  }
  if(i===5&&e.robe){
    aid.guard*=1-e.robe;delete e.robe;aid.notes.push('袍影延护');
  }
  // Frozen actors retain passive defenses. They never cast, pay HP, flip
  // coins, count a basic attack, or consume their next primary-hit charge.
  if(target.frozen)return;
  switch(i){
    case 0: {
      if(!critical)break;
      if(f===1){hit('先声',swordRate(a,!e.count,x.balance));e.count=1}
      else if(f===2){if(cycle(e,3))hit('三雷归一',swordRate(a,false,x.balance))}
      else hit('诛仙',a.blade);
      break;
    }
    case 1:{
      if(f===2){
        if(b.hp<p.hp*.4&&r>=(e.next??0)){
          aid.healing+=a.heal;e.next=r+a.period;aid.notes.push('余烬');
        }
      }else if(r%a.period===0){
        if(f===1){shield(e,r,2,a.heal*p.hp);aid.notes.push('凝露护盾')}
        else{aid.healing+=a.heal;aid.notes.push('鼎息')}
      }
      break;
    }
    case 3:{
      if(r%a.period)break;
      if(!f)hit('摄魂',a.strike);
      else if(f===1){if(cycle(e,2))hit('群猎',soulRate(a,x.balance));else aid.notes.push('群猎潜伏')}
      else if(!cycle(e,2)){
        const rate=soulRate(a,x.balance);
        hit('借明日',rate);hit('双魂',rate);
      }
      break;
    }
    case 4:{
      if(a.form===undefined){if(t%2===0){aid.guard*=1-a.ward;aid.notes.push('旧图护体')}break}
      // Only a real basic attack with a non-empty rotation counts. Check
      // after any simultaneous reductions from the player's other passives.
      if(f===2){
        if(cast&&cycle(e,3)){
          aid.guard*=1-a.guard;reduce(active,b.cd,target.spell);aid.notes.push('逆刻');
        }
      }else if(f===1&&cast&&e.charged){
        aid.direct=1+a.fire;delete e.charged;aid.notes.push('焚星');
      }else if(!cast&&!target.sealed&&active.length&&active.every(j=>b.cd[j]!>0)){
        if(f===1){if(!e.charged)aid.notes.push('蓄星');e.charged=true}
        else{
          aid.guard*=1-a.guard;
          const reduced=r>=(e.next??0)&&reduce(active,b.cd);
          if(reduced)e.next=r+4;
          aid.notes.push(reduced?'周天回转':'周天护身');
        }
      }
      break;
    }
    case 5:{
      // A ring affects the next attack only, never the hit summoning it.
      if(e.ring){aid.direct=1+e.ring;delete e.ring;aid.notes.push('戒影破敌')}
      const turn=(t+(f===2?1:0))%4;
      if(turn===0&&f===1||turn===2&&f!==1)shadow(a.a,false);
      if(turn===0)shadow(a.b,a.b===a.a);
      function shadow(slot:number,duplicate:boolean){
        const rate=shadowRate(a,slot,duplicate,x.balance!==undefined);
        switch(slot){
          case 0:hit('剑影',rate);break;
          case 1:
            aid.guard*=1-rate;
            if(duplicate)e.robe=rate;
            aid.notes.push('袍影');break;
          case 2:aid.healing+=rate;aid.notes.push('佩影');break;
          case 3:e.ring=(e.ring??0)+rate;aid.notes.push('凝戒影');break;
        }
      }
      break;
    }
    case 6:{
      if(!cast||b.hp<=p.hp*.4||r<(e.next??0))break;
      const fee=Math.min(b.hp-1,Math.max(1,Math.round(p.hp*a.cost)));
      if(fee<=0)break;
      b.hp-=fee;aid.cost=fee;aid.direct=1+a.fire;e.next=r+3;
      aid.notes.push((f===2?'夺魄':f===1?'焚爪引火':'焚心')+' −'+fee);
      if(cycle(e,3)){aid.healing+=fee*.5/p.hp;aid.notes.push('还焰')}
      break;
    }
    case 7:{
      if((r-1)%a.period)break;
      const face=f===2&&e.face!==undefined?e.face:Number((target.flip??0)<.5);
      if(f!==2&&e.face!==face)e.count=0;
      e.face=face;
      const extra=cycle(e,3)?(f===2?.5:1):0;
      if(face||extra)hit('阳钱',a.blade*(face?1:extra));
      if(!face||extra){shield(e,r,a.period,p.hp*a.shield*(face?extra:1));aid.notes.push('阴钱护盾')}
      break;
    }
    case 8:{
      if(cycle(e,3))hit('镜光',a.blade);
      if(target.mirrored)hit('照妖破障',a.blade);
      if(e.charged){hit('幻心',a.blade*2);delete e.charged}
      break;
    }
    case 9:
      if(e.owed){aid.direct=f===2?.5:1+a.fire;aid.notes.push('借命还击')}
      break;
  }
}
// Guard and robes have already applied. Resolve one incoming strike, before
// ordinary shields. A non-direct tick never spends the tower's opening guard.
export function treasureHit(x:Kit|undefined,r:number,n:number,max:number,direct:boolean,beforeHero=false){
  if(!x||n<=0)return n;
  const a=x.art;
  if(x.artifact===2&&a.form){
    const e=x.echo??={};
    if(a.form===1&&direct&&!e.first){
      e.first=true;
      n-=Math.round(n*a.cold);
    }else if(a.form===2&&n>=max*.3&&r>=(e.next??0)){
      n-=Math.round(Math.min(n*a.block,max*a.cap));e.next=r+4;
    }
  }
  const e=x.echo;
  // Only a shield's lifetime starts at the caster's action. Tower cooldowns
  // above use the actual hit round even against a faster boss.
  if(e?.shell&&r-(beforeHero?1:0)<e.until!){
    const blocked=Math.min(e.shell,n);e.shell-=blocked;n-=blocked;
  }
  return n;
}
// One life across the entire encounter, after existing resurrection effects.
// A replay uses primary damage only and must pass through the enemy's shield.
export function borrow(x:Kit|undefined){
  if(!x||x.artifact!==9||x.echo?.spent)return;
  const e=x.echo??={};e.spent=true;
  if(x.art.form===1)return Math.round((e.last??0)*x.art.repeat);
  e.owed=true;
  return 0;
}
export function repaid(x:Kit|undefined,hp:number,max:number,won:boolean){
  if(!x?.echo?.owed)return true;
  delete x.echo.owed;
  return won||x.art.form===2&&hp*5>=max;
}
