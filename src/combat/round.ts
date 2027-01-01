import {decideBreak,observeLoss,breakName,modernBreak,rateAt,omenView,signatureBreak,prepareBreakArt,extraPercent,freezeSurvivor,effectText,type BreakRecord} from './world-break';
import {halfMove,halfTargets} from './half-strike';
import {roster,linkKinds} from '../affinity/roster';
import {legacyParty,legacyOptional,type Character,type World,type Unit,type Match,type Cast,type Defense} from '../affinity/model';
import {robeHit,rescue} from './divinity';
import {borrow,repaid,treasureHit} from './treasure';
import type {DuoScene} from './duo-scene';
import {ordered,initiative} from './initiative';
import {starStrike,starRebound,huntMove,huntRounds,huntRage,huntPunish,huntTarget,ongoingHeroDamage,healing,type HuntCheck} from './hunt';
import {howlBonus,rootStrike,rootExposure,liftMark,syncRoots,worldHit,prepareWorld,type WorldAction} from './world-patterns';
import {raidFor,raidOrder,raidFormat,type RaidTarget} from './raid';
import {stageRaise} from './world';
import {bosses,comboName} from './catalog';
import {companionCast,companionEffect,signaturePercent} from './companion';
import {bossMoves,markHealth,chargedMove,aimAt,moveHit,applyMove,thresholds,type Move} from './thresholds';
import {fixedSpecial,surgeAt,preview,impact,strikeDamage,type Preview,type ChargeMove} from './charged';
export {surgeAt} from './charged';
export const guardTactic={damage:90,shield:70} as const;

const write=(m:Match,msg:string)=>{m.logs.unshift('第 '+m.turn+' 轮 · '+msg);if(m.logs.length>48)m.logs.pop()};
const alive=(m:Match)=>m.team.filter(u=>u.hp>0);
// A local expedition scene observes the ordinary combat ledger. Neither
// the scene nor its callbacks ever enter a stored raid or a battle replay.
export const expeditionScene=Symbol('expedition');
type RoundMatch=Match&{[expeditionScene]?:DuoScene};
const health=(u:Unit)=>u.hp/u.max;
const user=(u:Unit)=>u.id<0?'你':roster[u.id]!.name;
function heal(m:RoundMatch,who:Unit,u:Unit,n:number,thaw=true){
  const amount=Math.min(u.max-u.hp,Math.round(n));who.healed+=amount;u.hp+=amount;
  if(amount)m[expeditionScene]?.onHeal(u,amount);
  if(amount&&m.kind===0&&m.target===8&&m.legend)liftMark(m,u,msg=>write(m,msg));
  if(thaw)u.frozen=0;
}
function hurt(m:Match,u:Unit,n:number){
  const amount=Math.max(0,Math.round(n)),blocked=Math.min(u.guard,amount);
  u.guard-=blocked;const hit=Math.min(u.hp,amount-blocked);u.hp-=hit;u.taken+=hit;
  if(u.id<0){
    const restored=rescue((m.magic??m.archived)?.divinity,u.hp,u.max,hit);
    if(restored){u.hp+=restored;u.healed+=restored;write(m,'长青 · 回复 '+restored+' 气血')}
  }
  return hit;
}
// Handle fatalities from normal retaliation and from an enemy's recoil.
// A paper counter passes through the regular damage ledger exactly once.
function rescueHero(m:Match,u:Unit,history:History){
  if(u.hp||u.id>=0)return;
  const kit=(m.magic??m.archived)?.kit;
  if(!m.phoenix&&kit?.companion===6){
    m.phoenix=true;u.hp=Math.ceil(u.max*.35);write(m,'神凰涅槃 · 重燃生机');
    return;
  }
  if(!m.hp)return;
  const replay=borrow(kit);
  if(replay===undefined)return;
  u.hp=1;
  if(kit?.echo?.owed)write(m,'借命纸人 · 留住一线生机');
  else{
    write(m,'百鬼送行 · 还击 '+replay);
    hit(m,u,replay,history,false,true);
    u.hp=m.hp?0:1;
  }
}
// Latch a crossing before any same-action healing, but resolve it only
// once the action (including recoil, counters and revivals) has finished.
function loseHealth(m:Match,d:number,history:History){
  const above=m.hp*2>m.max;
  m.hp-=d;
  if(above&&m.hp*2<=m.max){
    if(m.legend?.half===0)history.crossed=true;
    if(history.boss?.family==='star'&&m.cap===huntRounds&&m.hp>0)write(m,'半血狂怒 · 首领额外增攻 '+huntRage(m)+'%');
  }
}
function hit(m:RoundMatch,u:Unit,n:number,history:History,swarm=false,replay=false){
  // One common multiplier for every source, including the opening combo.
  const shieldBefore=m.shield;
  if(m[expeditionScene])n*=m[expeditionScene].taken;
  const world=history.boss?.family==='world';
  const bare=world&&m.target===0&&m.legend?.phase&&!m.minions;
  let d=Math.round(m.hunt?.exposed?n*1.25:bare?n*((100+rootExposure(m))/100):n);
  // Transient siege observer only. Credit actual last hits in attack order,
  // never overkill, companion totals, or unpersisted visual playback events.
  if(swarm&&m.minions>0){
    const a=Math.min(d,m.minions);m.minions-=a;if(m.teamDamage===undefined||history.siege)u.dealt+=a;d-=a;
    m.onWaveHit?.(u.id,a);
  }
  if(m.shield>0){
    const shield=Math.min(d,m.shield);m.shield-=shield;d-=shield;if(m.teamDamage===undefined)u.dealt+=shield;
    if(world&&m.target===4){
      let recoil=Math.round(shield*(m.moves ? .13 : .18));
      if(m.rules===74||m.rules===75){
        // Combo, attack, damage over time and thorns share one recoil budget.
        const spent=history[m.team.indexOf(u)]!;
        recoil=Math.min(recoil,Math.round(u.max*.12)-spent.recoil);
        spent.recoil+=recoil;
      }
      hurt(m,u,recoil);
    }
  }
  d=Math.min(m.hp,d);loseHealth(m,d,history);u.dealt+=d;
  if(history.siege?.role==='wave')m.onWaveHit?.(u.id,d);
  if(m.moves)markHealth(m);
  // Exactly one credit point after adds, shields and overkill, before healing.
  if(m.teamDamage!==undefined)m.teamDamage+=d;
  if(m.formation===1&&d)hurt(m,u,Math.min(u.max*.06,d*.12));
  if(m.legend&&world)worldHit(m,msg=>write(m,msg));
  else if(world&&m.target===2&&m.phase===0&&m.hp<=m.max*.2){
    m.phase=1;m.hp+=Math.round(m.max*.3);write(m,'朱雀涅槃，重燃三成气血');
  }
  if(world&&m.target===6)m.phase=m.hp<=m.max*.35?2:m.hp<=m.max*.7?1:0;
  const damage=Math.min(m.max,m.teamDamage??(m.max-m.hp));
  if(history.boss?.family!=='star')m.earned=Math.max(m.earned,Math.floor(damage*(m.kind===0&&m.target===8?2:4)/m.max));
  if(!replay&&!u.hp&&u.id<0)rescueHero(m,u,history);
  if(shieldBefore&&!m.shield&&m.hp)m[expeditionScene]?.shatter();
  return d;
}

// Capture deltas in a transient turn event. Never serialize them.
function snapshot(m:Match,target:RaidTarget|undefined){
  const team=m.team.map(u=>({hp:u.hp,damage:u.dealt,taken:u.taken,healed:u.healed,guard:u.guard,revived:u.revived,
    cast:false,hit:false,burstHit:false,recoil:0,reflect:0,protect:0,
    skill:0 as 0|1|2,spell:undefined as number|undefined,name:undefined as string|undefined}));
  const siege=target?.family==='siege'?target:undefined;
  return Object.assign(team,{crossed:false,siege,boss:target?.family==='siege'||target?.family==='duo'?undefined:target});
}
type History=ReturnType<typeof snapshot>;
// Each slot stores the number of *future* rounds it must sit out. A missed
// action leaves a ready slot at zero. Only an actual cast spends its cooldown.
function companionTurn(G:World,m:Match,u:Unit,entry:History[number],blocked:boolean,support:boolean){
  const hold=u.plan===5&&!m.shield&&m.turn<m.cap-2;
  const arts=u.arts;
  if(!arts){
    // Preserve the original, calendar-based rotation in an ongoing old save.
    if(!blocked&&!hold&&((m.turn+u.id+1)%3===1||support||u.plan===5&&m.shield>0))entry.skill=1;
  }else{
    const {cd,counts,choice,favor}=arts;
    if(!blocked){
      if(!hold&&!cd[0])entry.skill=1;
      else if(favor>=200&&!cd[1])entry.skill=2;
    }
    if(cd[0])cd[0]--;
    if(cd[1])cd[1]--;
    if(entry.skill){
      const info=companionCast(G,u.id,choice),slot=entry.skill===1?0:1;
      cd[slot]=(slot===0?info.signatureCd:info.cd)-1;
      counts[slot]!++;
      if(slot===1){entry.spell=info.spell;entry.name=info.name}
    }
  }
  if(entry.skill===1)entry.name=roster[u.id]!.skill;
  entry.cast=entry.skill!==0;
  return entry.skill===1;
}
type Technique={index:number;name:string;blocked:boolean;all:boolean};
type Action='ally'|'boss'|'heavy'|'burst'|'combo'|'status'|'frozen';
// Only the foreground presentation needs these short-lived views. The
// simulation is still committed and saved once, at the end of a whole round.
function actionView(m:Match){
  return {hp:m.hp,phase:m.phase,shield:m.shield,minions:m.minions,teamDamage:m.teamDamage!,
    charge:m.charge,logs:m.logs.slice(),moves:m.moves&&{...m.moves},bossState:{...m.bossState},
    ...(m.legend&&{legend:{...m.legend,...omenView(m)}}),
    ...(m.hunt&&{hunt:{...m.hunt}}),
    cd:m.magic!.cd.slice(),team:m.team.map(u=>({...u,
      arts:u.arts&&{...u.arts,counts:u.arts.counts.slice(),cd:[...u.arts.cd]}}))};
}
function recordActions(m:RoundMatch,history:History){
  let before=actionView(m);
  function frame(kind:Action,slot:number,cast?:Cast,stopped=false,technique?:Technique,chargeMove?:ChargeMove,legendName?:string,burstSlot?:number){
    const view=actionView(m),boss=kind==='boss';
    const actors=m.team.map((u,i)=>{
      const old=before.team[i]!,entry=history[i]!,owner=kind==='ally'&&i===slot;
      const taken=u.taken-old.taken;
      return {id:u.id,role:u.role,hp:u.hp,cast:owner&&entry.cast,
        ...(owner&&u.id>=0&&{skill:entry.skill,spell:entry.spell,name:entry.name}),
        damage:u.dealt-old.dealt,taken,hit:kind==='heavy'?old.hp>0:kind==='burst'?entry.burstHit:boss&&(m[expeditionScene]?!!(m[expeditionScene].targets&(1<<i)):entry.hit),
        heal:Math.max(0,u.hp+taken+(owner?cast?.cost??0:0)-old.hp),healed:u.healed-old.healed,
        shield:u.guard>old.guard,fall:old.hp>0&&!u.hp,revive:!old.revived&&u.revived};
    });
    const result={turn:m.turn,kind,slot,before,view,actors,stopped,technique,chargeMove,...(legendName&&{legendName}),
      shieldLoss:Math.max(0,before.shield-view.shield),minionLoss:Math.max(0,before.minions-view.minions),
      focus:Math.max(0,slot),reply:burstSlot??(boss?m.event-1:-1),combo:kind==='combo',
      art:cast?.id??-1,arts:cast?.arts,damage:view.teamDamage-before.teamDamage,
      defeated:!m.hp,rebirth:m.target===2&&!before.phase&&m.phase===1&&(!m.legend||m.legend.stack>0)};
    before=view;
    return result;
  }
  const steps:ReturnType<typeof frame>[]=[];
  function station(scene:DuoScene){
    const targets=scene.targets;
    if(!targets&&before.hp===m.hp&&before.shield===m.shield&&
      m.team.every((u,i)=>u.hp===before.team[i]!.hp&&u.guard===before.team[i]!.guard))return;
    const log=m.logs.length>before.logs.length?m.logs[0]?.split(' · ')[0]:'';
    const name=scene.impact||log||(m.team.some((u,i)=>u.hp>before.team[i]!.hp)?'回复':'护盾');
    steps.push(frame(targets?'boss':'status',-1,undefined,false,undefined,undefined,name,targets?targets&1?0:1:-1));
  }
  return {steps,station,add:(...args:Parameters<typeof frame>)=>steps.push(frame(...args))};
}
function receive(m:RoundMatch,v:Unit,t:number,strike:number,direct:boolean,beforeHero:boolean,extra=0,check?:HuntCheck){
  const divinity=v.id<0?(m.magic??m.archived)?.divinity:undefined;
  strike=robeHit(divinity,strike,v.max);
  const book=m.magic??m.archived;
  if(v.id<0&&book?.kit&&[1,2,7].includes(book.kit.artifact)){
    const raw=Math.round(strike+(m.combo?0:extra));
    const shell=book.kit.echo?.shell??0;
    const remaining=treasureHit(book.kit,t,raw,v.max,direct,beforeHero);
    if(check&&shell>(book.kit.echo?.shell??0))check.shielded=true;
    if(remaining<raw)write(m,'法宝抵挡 '+(raw-remaining));
    // The surge is added separately below. Retain the attack as one hit
    // for the tower's single-hit threshold and the shield's capacity.
    strike=remaining-(m.combo?0:extra);
  }
  const w=book?.weave;
  if(v.id<0&&w?.shell&&strike>0){
    const blocked=Math.min(w.shell,Math.round(strike));w.shell-=blocked;strike=Math.max(0,strike-blocked);
    if(check&&blocked)check.shielded=true;
  }
  if(m.combo&&extra&&m.tally){
    const damage=(n:number)=>Math.min(v.hp,Math.max(0,Math.round(n)-v.guard));
    m.tally.blocked+=damage(strike+extra)-damage(strike);
  }
  if(check&&v.guard>0&&Math.round(strike)>0)check.shielded=true;
  if(m[expeditionScene])strike=m[expeditionScene].covered(v,strike);
  return hurt(m,v,strike+(m.combo?0:extra));
}
function actInOrder(G:World,s:Character,m:RoundMatch,z:number,t:number,history:History,cue:Preview|undefined,
  armed:Move|undefined,check:HuntCheck|undefined,frames?:ReturnType<typeof recordActions>){
  const sorted=ordered(m),q=m.moves,boss=history.boss;
  // The 65% and 30% charges still warn a round ahead, independently of the half strike.
  const duo=m[expeditionScene];
  const specialAttack=duo?duo.warn:t%3===0||surgeAt(m,t)||!!cue;
  function grant(u:Unit,n:number){
    const amount=Math.round(n);
    if(duo)duo.native(u,amount);else u.guard+=amount;
  }
  let afterBoss=false;
  let aura=0,protector:Unit|undefined,cast:Cast|undefined;
  let stop=false,resisted:Unit|undefined,heritageSeal=false;
  // The hero's skill and support effects are already folded into cast.stun.
  // A combo cancels the charge independently of any individual seal.
  function seal(u:Unit){
    if(afterBoss){
      u.response={...(u.response??{guard:1,reflect:0,thorns:0}),seal:true};
      return;
    }
    if(cue?.resist&&!m.combo&&!resisted){resisted=u;return}
    if(u!==resisted){stop=true;u.control++}
  }
  const modern=modernBreak(m),omens=m.legend?.omens;
  // Hold a crossed half-health gate across fixed slots or an announced move.
  // On a free round the pending reaction fires before a new party action.
  function interrupt(){
    if(m.legend?.half!==0||(!history.crossed&&!omens?.halfDue)||!m.hp||!alive(m).length)return;
    if(modern&&t<m.cap&&(fixedSpecial(m,t)||cue)){
      if(!omens!.halfDue){
        omens!.halfDue=t;
        write(m,'半血绝招 · 避开本轮大招，顺延至下个空档');
      }
      return;
    }
    if(omens?.halfDue)delete omens.halfDue;
    m.legend.half=t; // latch before thorns, paper counters or resurrection
    const targets=halfTargets(m),name=halfMove(m.kind,m.target,m)!.name;
    const losses:string[]=[],counters:[Unit,number][]=[];
    for(const {u,slot,percent} of targets){
      const entry=history[slot]!;
      entry.burstHit=true;
      const response=u.response;
      let guard=response?.guard??(1-entry.protect),reflect=response?.reflect??entry.reflect,thorns=0;
      if(u.id<0){
        if(cast&&!afterBoss){
          ({guard,reflect,thorns}=cast);
        }else{
          const passive=G.raidGuard(m.magic!,u,t,true,m.phase>0,entry.hp);
          guard*=passive.guard;
          reflect=response?.reflect??passive.reflect;
          thorns=passive.thorns;
        }
      }
      const raw=u.max*percent/100*guard*(1-aura)*(m.weaken?.77:1)*(m.ward?.96:1);
      const lost=receive(m,u,t,raw,true,!cast);
      losses.push(user(u)+(lost?' −'+lost:' 格挡'));
      if(lost){
        const back=thorns+Math.round(lost*reflect);
        if(back)counters.push([u,back]);
        if(!u.hp&&u.id<0)rescueHero(m,u,history);
        observeLoss(m,u,lost,1);
      }
    }
    write(m,'半血绝招 · '+name+' · '+losses.join('、'));
    for(const [u,n] of counters){
      if(!m.hp)break;
      hit(m,u,n,history);write(m,user(u)+' · 反震 '+n);
    }
    frames?.add('burst',-1,undefined,false,undefined,undefined,name,targets[0]!.slot);
  }
  if(omens?.halfDue&&!fixedSpecial(m,t))interrupt();
  const allies=alive(m),prior=legacyParty(m);
  const ids=m.team.map(u=>u.id);
  const order=sorted||history.siege?raidOrder(m.kind,m.target,ids):undefined;
  const slots=order?order.filter(a=>duo||sorted||a.slot>=0).map(a=>a.slot):m.team.map((_,i)=>i);
  // An ally already down at the opening of this round cannot gain a turn
  // from a revive. A late seal affects the next enemy action, never the last.
  for(const u of allies)if(u.response?.seal)seal(u);
  if(m.combo&&m.hp&&allies.length){
    const lead=allies[0]!,type=m.pair===-2?5:linkKinds[m.pair]??-1;
    m.charge=0;
    const before=lead.dealt;
    hit(m,lead,allies.reduce((v,u)=>v+u.atk,0)*(type===0?2:type===-1?.65:prior?1.14:1.15),history,true);
    duo?.combo();
    if(m.tally){m.tally.uses++;m.tally.damage+=lead.dealt-before}
    if(type===1||type===5)for(const u of allies)heal(m,lead,u,.22*u.max);
    if(type===1)m.poison=3;
    if(type===2){m.shield=0;m.weaken=3}
    if(type===3){stop=true;lead.control++}
    if(type===4||type===5)for(const u of allies)grant(u,u.max*.25);
    write(m,comboName(m,s)+'发动');
    frames?.add('combo',-2);
    interrupt();
  }
  let technique:Technique|undefined,chargeMove:ChargeMove|undefined;
  function enemyTurn(){
    if(!m.hp||!alive(m).length)return;
    const hero=m.team[0]!;
    let defense:Defense|undefined=cast;
    if(sorted){
      for(const [i,u] of m.team.entries()){
        const previous=u.response;
        delete u.response;
        if(!u.hp)continue;
        // Interception is a passive stance. Active shields and on-cast
        // defenses must wait for the tank's actual action.
        if(u.role===1&&!u.frozen)protector=u;
        if(!i&&!cast){
          // Evaluate opening, low-HP and special-move passives at the hit.
          // A late cast carries its active guard and total reflection rate
          // (including the fixed artifact bonus), never last round's passives.
          const passive=G.raidGuard(m.magic!,hero,t,specialAttack,m.phase>0,history[i]!.hp);
          defense=previous?{guard:passive.guard*previous.guard,reflect:previous.reflect,thorns:passive.thorns}:passive;
        }
        else if(previous){
          history[i]!.protect=1-previous.guard;
          history[i]!.reflect=previous.reflect;
        }
      }
    }
    if(duo){
      duo.targets=0;duo.impact='';
      duo.attack(defense,stop,aura);
      frames?.add('boss',-1,undefined,stop,undefined,undefined,stop?'封招':duo.impact||'普攻',stop?-1:duo.targets&1?0:1);
      afterBoss=true;return;
    }
    const blocked=stop||m.combo;
    if(cue){
      chargeMove=impact(m,cue,blocked,!!resisted);
      if(resisted)write(m,user(resisted)+'的封招被抵挡'+(blocked?'':' · 本次招式伤害减半'));
      if(blocked){
        const reason=m.combo?'合击':resisted?'双人封招':'封招';
        write(m,reason+'打断 · '+(cue.kind==='echo'?'余招 ':'')+cue.name);
      }
    }
    if(q&&armed){
      q.used++;
      technique={index:q.used-1,name:armed.name,blocked,all:armed.aim==='all'};
      if(blocked){
        q.broken++;
        if(!cue)write(m,(stop?'封招':'合击')+'打断 · '+armed.name);
      }
    }
    const move=cue?.kind==='echo'?bossMoves(z)![cue.index]:armed;
    const surge=surgeAt(m,t);
    const verdict=modern?undefined:decideBreak(m,stop);
    const failed=verdict&&!verdict.broken;
    const pattern=z>=0&&m.legend?prepareWorld(m,stop,stop||!!chargeMove?.blocked||surge&&m.combo,
      !!cue||surge||!!failed,msg=>write(m,msg)):undefined;
    // A motionless shell can still cross the time-based pressure gate.
    if(pattern?.stagger&&!stop&&(t===6||t===11))write(m,'首领威压 · 攻击提高 '+(t===6?15:30)+'%');
    if(!stop&&!pattern?.stagger)retaliate(m,z,t,aura,protector,history,defense,m.combo?undefined:move,chargeMove,check,pattern,verdict);
    else if(check){
      check.stopped=true;
      const recoil=starRebound(m);
      if(recoil){hit(m,m.team[m.hunt!.mark!]!,recoil,history);write(m,'万雷反噬 · '+recoil)}
    }
    if(verdict){
      const reason=['','第一条件','第二条件','封招','合击'][verdict.via];
      write(m,breakName(m)+(failed?' · 未破招，全队重击 · 本击损血 '+verdict.lost:' · 破招成功 · '+reason));
    }
    afterBoss=true;
    frames?.add('boss',-1,undefined,stop,technique,chargeMove,failed?breakName(m):stop?undefined:pattern?.name);
    // A normal seal still suppresses the regular action, not the consequence
    // of missing the two-round objective. A lethal counter ends the fight.
    if(modern&&m.hp&&alive(m).length){
      const record=decideBreak(m,stop);
      if(record?.broken){
        write(m,breakName(m)+' · 破招成功 · 第'+(record.via===1?'一':'二')+'条件 · 免除本次'+(signatureBreak(m)?'专属技能':'追加重击'));
      }else if(record){
        const first=m.team.findIndex(u=>u.hp>0);
        // The original three rounds are already group attacks with move
        // mitigation. On a normal round, apply it only to this extra art.
        const guard=defense&&!specialAttack&&signatureBreak(m)?
          {...defense,guard:defense.guard*G.X.petMoveGuard(m.magic!.kit)}:defense;
        extraBlow(m,record,history,aura,guard);
        frames?.add('heavy',-1,undefined,false,undefined,undefined,breakName(m),record.targets?.[0]??first);
      }
    }
    interrupt();
  }
  const special=z===3&&(m.bossState?!!m.bossState.silence:t%3===1&&t>1);
  if(special&&m.bossState){
    delete m.bossState.silence;
    write(m,'噬灵夺魄 · 本轮全队术法被封');
  }
  for(const slot of slots){
    if(!m.hp||!alive(m).length||duo?.fallen())break;
    if(slot<0){enemyTurn();continue}
    const u=m.team[slot]!,entry=history[slot]!;
    if(!u.hp||!entry.hp||sorted&&u.revived&&!entry.revived)continue;
    const frozen=!!u.frozen;
    if(frozen)u.frozen--;
    let dmg:number,ongoing=false,burn=0;
    const book=(m.magic??m.archived)!;
    const debt=u.id<0&&book.kit?.echo?.owed;
    if(u.id<0){
      if(m.target===6&&(check||m.legend&&boss?.family==='star'))ongoing=ongoingHeroDamage(m);
      cast=G.raidCast(book,u,m.hp,m.max,special,{
        turn:t,openingHp:entry.hp,frozen,afterBoss,shield:m.shield,rage:m.phase>0,
        def:duo?duo.def:boss&&m.rules===raidFormat.rules?boss.stats(m.hunt?.realm??0,m.cap).def:Math.round(m.power*.9),
        boss:m.kind!==3&&history.siege?.role!=='wave',elite:false,move:specialAttack||(!sorted&&!!chargedMove(m))
      });
      if(afterBoss&&u.hp)u.response={guard:cast.guard,reflect:cast.reflect,thorns:cast.thorns};
      if(cast.frozen){frames?.add('frozen',slot);continue}
      entry.cast=cast.id!==undefined;
      if(u.arts&&cast.id!==undefined){
        const slot=book.active.indexOf(cast.id);
        if(slot>=0)u.arts.counts[slot]!++;
      }
      if(cast.heal)heal(m,u,u,cast.heal);
      if(cast.stun)seal(u);
      const title=cast.id===undefined?'普攻':G.spells[cast.id]!.name;
      if(cast.id!==undefined||cast.notes.length)write(m,'主角 · '+title+(cast.critical?'暴击':'')+' '+cast.notes.join(' · '));
      dmg=cast.damage;
    }else{
      const living=alive(m);
      const low=living.reduce((a,b)=>health(a)<=health(b)?a:b);
      const hero=m.team[0]!,guard=u.plan===2&&hero.id<0&&hero.hp?hero:low;
      const support=u.plan===4&&health(low)<.5||u.plan===6&&health(low)<.25;
      const signature=companionTurn(G,m,u,entry,special||frozen||!!duo?.reserve,support);
      if(frozen){frames?.add('frozen',slot);continue}
      // Evaluate talents before this action heals an ally or grants a shield.
      const effect=u.arts&&companionEffect(G,m,u,low,entry.skill,u.arts.choice,u.arts.favor);
      // A heritage spell replaces a basic attack. It never gets the
      // signature's role multiplier, revive, shield or control as well.
      dmg=u.atk*(signature?(prior?1.55:signaturePercent(u.role)/100):1);
      if(u.plan===2||u.plan===3){
        grant(guard,u.def*(guardTactic.shield/100));
        dmg*=legacyOptional(m)?.92:guardTactic.damage/100;
      }
      if(support&&signature){heal(m,u,low,low.max*(u.plan===6?.29:.14));dmg*=.65}
      if(u.role===1){protector=u;if(signature)grant(guard,u.max*.24)}
      if(u.role===2&&!special){
        const dead=m.team.find(v=>!v.hp&&!v.revived);
        if(dead&&signature){dead.revived=true;heal(m,u,dead,dead.max*.33);write(m,user(u)+'起死回生')}
        else heal(m,u,low,low.max*(signature?.31:.075));
      }
      if(u.role===4){aura=.15;if(signature)for(const v of living)grant(v,v.max*.09)}
      if(signature){
        if(u.role===0){if(prior)dmg*=1.38;if(u.id===9)m.weaken=2}
        if(u.role===3){if(u.id===8)m.burn=3;else seal(u)}
        if(u.role===5)m.poison=3;
        if(u.role===6){dmg+=u.atk*.8;if(u.id===10)m.weaken=2}
        if(u.role===7){hurt(m,u,Math.min(u.hp-1,u.max*.07));if(prior)dmg*=1.8}
        if(u.plan===5&&m.shield)dmg*=2;
      }
      if(effect){
        entry.reflect=effect.reflect;entry.protect=effect.protect;
        if(afterBoss&&(effect.reflect||effect.protect))
          u.response={guard:1-effect.protect,reflect:effect.reflect,thorns:0};
        dmg=dmg*effect.mul+effect.burn;
        burn=effect.burn;ongoing=burn>0;
        if(effect.heal>0)heal(m,u,low,effect.heal,u.role===2);
        if(effect.guard>0)grant(guard,effect.guard);
        // Limit extra seals from the inherited spells across the whole team.
        if(effect.stun&&(t%3===0||cue)&&!heritageSeal){seal(u);heritageSeal=true}
      }
      if(entry.cast)write(m,user(u)+' · '+entry.name);
    }
    if(duo)dmg=duo.modify(slot,entry.cast,dmg,cast,burn);
    const dealt=hit(m,u,dmg*(1+aura+(m.weaken?.2:0)),history,u.plan===1);
    duo?.after(slot,entry.cast,cast,dealt);
    boss?.contact(m,entry.cast,dealt,afterBoss,ongoing,check,msg=>write(m,msg));
    if(debt&&!repaid(book.kit,u.hp,u.max,!m.hp)){
      u.hp=0;
      write(m,'借命已尽 · 未能还命');
    }
    frames?.add('ally',slot,u.id<0?cast:undefined);
    interrupt();
  }
  const first=alive(m)[0];
  if(m.hp&&first&&!duo?.fallen()&&(m.poison||m.burn)){
    duo?.dot(!!m.burn,!!m.poison);
    const dealt=hit(m,first,(duo?.has(18)?1.5:1)*m.max*((m.poison?.015:0)+(m.burn?.018:0)),history);
    if(dealt&&boss?.family==='star'&&m.target===6&&m.legend)m.legend.aux=1;
    if(check&&dealt)check.dot=true;
    if(m.poison)m.poison--;if(m.burn)m.burn--;
    frames?.add('status',-3);
    interrupt();
  }
  if(!sorted)enemyTurn();
  return {stop,cast,technique,chargeMove};
}
// A second, independent hit uses the shield that remains after the main
// action. Count only this hit in the break report and its own reflection.
function extraBlow(m:Match,record:BreakRecord,history:History,aura:number,defense?:Defense){
  const t=m.turn,base=rateAt(t,m),art=signatureBreak(m);
  if(art)prepareBreakArt(m,record);
  const counters:[Unit,number][]=[];
  for(const [slot,u] of m.team.entries()){
    if(!u.hp)continue;
    const entry=history[slot]!,hero=u.id<0,guard=hero&&defense?defense.guard:1-entry.protect;
    const early=hero&&history.boss!.speed>initiative(u.id);
    const rate=(base+(art?extraPercent(m,record,slot):0))/100*(m.weaken?.77:1)*(1-aura)*(m.ward?.96:1);
    const lost=receive(m,u,t,u.max*rate*guard,true,early);
    entry.hit=true;
    record.lost+=lost;
    if(!lost)continue;
    const back=hero&&defense?defense.thorns+Math.round(lost*defense.reflect):Math.round(lost*entry.reflect);
    if(back)counters.push([u,back]);
    if(hero&&!u.hp)rescueHero(m,u,history);
    observeLoss(m,u,lost,2);
  }
  if(art&&m.target===1)freezeSurvivor(m,record);
  write(m,breakName(m)+' · 未破招，'+(art?'发动专属技能 · '+effectText(m,record):'全队追加重击')+' · 追加损血 '+record.lost);
  for(const [u,n] of counters){
    if(!m.hp)break;
    hit(m,u,n,history);write(m,user(u)+' · 反震 '+n);
  }
}
function retaliate(m:Match,z:number,t:number,aura:number,protector:Unit|undefined,history:History,cast?:Defense,move?:Move,action?:ChargeMove,check?:HuntCheck,pattern?:WorldAction,verdict?:BreakRecord){
  const live=alive(m),strong=t%3===0;
  const hunt=history.boss?.family==='star'&&m.cap===huntRounds;
  const pressure=history.boss?.pressure(m)??0;
  if(!hunt&&pressure&&(t===6||t===11))write(m,'首领威压 · 攻击提高 '+pressure+'%');
  if(z===0&&!pattern){
    if(t%4===1)m.minions=Math.round(m.max*.045);
    if(m.minions)m.hp=Math.min(m.max,m.hp+Math.round(m.max*.024));
  }
  if(z===4&&!pattern&&t%3===1)m.shield=Math.round(m.max*.1);
  if(z===1&&strong&&pattern?.frost!==false||z===5&&t%4===0){
    live[t%live.length]!.frozen=1;
    if(z===5){m.charge=0;live[(t+1)%live.length]!.frozen=1}
  }
  // A full automatic combo blocks the telegraphed surge on this round.
  const surge=surgeAt(m,t),all=strong||m.phase===2||surge||!!pattern?.all;
  // Even when interrupted, special turns never gain the plain-attack bonus.
  const ordinary=(m.rules===74||m.rules===75)&&m.moves&&!action&&!surge;
  const punish=hunt&&huntPunish(m,t),finale=hunt&&t===m.cap;
  // Raise the power of this action only. Keep the ordinary guard, armor,
  // intercept and seal paths and never grant an extra turn.
  const scale=punish||finale?1.5:ordinary?(all?1.05:1.1)*(pattern?.scale??1):pattern?pattern.scale:starStrike(m);
  const strikeCue=action?.kind==='strike'&&!action.blocked?action:undefined;
  const echo=action?.kind==='echo';
  const mark=m.hunt?.mark;
  const target=mark!==undefined?m.team[mark]!:protector?.hp?protector:huntTarget(m,live,live[t%live.length]!);
  if(check&&m.target===5)check.healing=healing(m);
  const marked=move?aimAt(move,live):target;
  m.event=(strikeCue?.targets[0]??m.team.indexOf(marked))+1;
  const losses:string[]=[],others:string[]=[];
  let total=0,back=0;
  const counters:[Unit,number][]=[];
  const howl=z===8&&t%3===1,bite=z===8&&t%3===2;
  // Only an actual enemy action reaches this function. A skipped howl
  // grants no stacks. Store the remaining attacks once, not per target.
  const state=m.bossState;
  const furious=z===8&&(state?!!state.howl:!howl);
  if(furious&&state?.howl){
    state.howl--;
    if(!state.howl)delete state.howl;
  }
  if(howl){
    if(state)state.howl=2;
    write(m,'狼啸 · 接下来两次攻击威力 +'+howlBonus(m)+'%');
  }
  if(bite){
    m.bleed={slot:m.team.indexOf(target),turns:2};
    if(m.legend)m.legend.stack=m.bleed.slot+1;
    write(m,'撕咬 · '+user(target)+'流血两轮')
  }
  const attack=m.rules===75&&m.moves?m.power*(1+stageRaise(m.moves.reached,m)/100):m.power;
  for(const v of live){
    const power=attack*(1+pressure/100)*(1+m.phase*.18)*(m.weaken?.77:1)*(1-aura)*(m.ward?.96:1)*(furious?(100+howlBonus(m))/100:1);
    const slot=m.team.indexOf(v);
    let direct=scale&&(all||target===v)?Math.max(1,power*(all?.84:1.22)*scale-v.def):0;
    // One thunder strike replaces this target's share of the party hit.
    if(mark===slot)direct=Math.max(direct,power*1.25*scale-v.def,v.max*.19*power*scale/attack);
    const selected=strikeCue?.targets.includes(slot);
    if(strikeCue&&selected){
      v.guard=Math.round(v.guard*.5);
      direct=Math.max(direct,strikeDamage(strikeCue,v,power));
    }
    const struck=!!move&&(move.aim==='all'||v===marked);
    history[slot]!.hit=!!scale&&(all||target===v)||struck||!!selected||pattern?.stalking===slot;
    if(!echo&&struck&&move.effect==='dispel'){
      v.guard=0;
      const book=m.magic??m.archived;
      if(v.id<0){
        if(book?.weave)delete book.weave.shell;
        if(book?.kit?.echo?.shell)book.kit.echo.shell=0;
      }
    }
    const specialHit=struck?moveHit(m,move,v,power)*(echo||action?.resisted ? .5 : 1):0;
    const mitigation=v.id<0&&cast?cast.guard:1-history[slot]!.protect;
    const divinity=v.id<0?(m.magic??m.archived)?.divinity:undefined;
    const extra=surge?Math.round(robeHit(divinity,v.max*(m.difficulty===2?.23:.15)*mitigation,v.max)):0;
    const bleed=m.bleed&&m.team[m.bleed.slot]===v?v.max*.035:0;
    const hazard=(pattern?.realm?v.max*.02:0)+(pattern?.stalking===slot?v.max*.045:0);
    let strike=(direct+specialHit+bleed+hazard+(z===2?v.max*.035:0)+(z>=0&&m.minions?attack*(rootStrike(m)/100):0))*mitigation;
    // Only V20.132 fights use a shared hit with a minimum damage floor.
    if(verdict&&!verdict.broken){
      const heavy=v.max*rateAt(t,m)/100*(m.weaken?.77:1)*(1-aura)*(m.ward?.96:1);
      strike=Math.max(strike,heavy*mitigation);
      history[slot]!.hit=true;
    }
    const beforeHero=v.id<0&&ordered(m)&&history.boss!.speed>initiative(v.id);
    const lost=receive(m,v,t,strike,history[slot]!.hit,beforeHero,extra,check);
    if(verdict&&!verdict.broken)verdict.lost+=lost;
    if(check&&lost&&m.target===2)check.wounded=true;
    if(check&&mark===slot){
      // A slower healer can revive the target, but cannot undo this knockout.
      check.thunder=lost;
      if(!v.hp)check.downed=true;
    }
    // Only HP lost to this attack counts. Recoil and self-costs from
    // the party's earlier actions must never be reflected a second time.
    const reflected=Math.round(lost*history[slot]!.reflect);
    if(v.id>=0&&reflected)counters.push([v,reflected]);
    if(action&&!action.blocked&&history[slot]!.hit){
      const label=user(v)+(lost?' −'+lost:' 未损血');
      if(struck||selected)losses.push(label);
      else others.push(label);
    }
    total+=lost;
    if(v.id<0){
      if(cast&&lost)back=cast.thorns+Math.round(lost*cast.reflect);
      if(!v.hp)rescueHero(m,v,history);
    }
    observeLoss(m,v,lost,verdict&&!verdict.broken?2:check?3:surge&&!m.combo?4:
      action&&!action.blocked&&(struck||selected)?5:strong?6:0);
  }
  if(m.bleed&&!--m.bleed.turns)delete m.bleed;
  if(back){hit(m,m.team[0]!,back,history);write(m,'主角 · 反震 '+back)}
  for(const [u,n] of counters){
    if(!m.hp)break;
    hit(m,u,n,history);write(m,user(u)+' · 反震 '+n);
  }
  if(surge)write(m,m.combo?'合击抵消天威':'天威降临 · 全队受创');
  if(z===3&&strong&&m.hp){
    if(!pattern)m.hp=Math.min(m.max,m.hp+total);
    if(state){state.silence=true;write(m,'噬灵夺魄 · 下一轮全队封术')}
  }
  if(move&&m.hp&&!echo){
    applyMove(m,move,marked,total);
    if(m.legend&&move.effect==='roots')syncRoots(m,msg=>write(m,msg));
    if(m.legend&&move.effect==='bleed'&&marked.hp)m.legend.stack=m.team.indexOf(marked)+1;
  }
  if(pattern?.realm&&m.hp){
    // Field attrition cannot finish the boss and grants no personal damage.
    const loss=Math.min(m.hp-1,Math.round(m.max*.01));
    loseHealth(m,loss,history);
    write(m,'幽冥领域 · 魔尊损血 '+loss+'，全队承受额外伤害');
  }
  if(action&&!action.blocked){
    if(others.length)write(m,(all?'同轮群攻':'同轮普攻')+' · '+others.join('、'));
    const label=echo?'余招':strikeCue?'杀招':'绝招';
    write(m,label+' · '+action.name+' · '+(action.empty?'目标已倒下，未命中':losses.join('、')));
  }else if(move){
    write(m,move.name+' · '+(move.aim==='all'?'全队':user(marked))+' · 本轮伤害 '+total);
  }
  if(check)write(m,huntMove(m,t)+' · 伤害 '+total);
  if(punish)write(m,'追击 · '+user(target)+' · 伤害 '+total);
  if(finale)write(m,'七曜天陨 · 全队损血 '+total);
  if(strong&&z>=0)write(m,bosses[z]![2]+(action?' · 本轮合计损血 ':' · 伤害 ')+total);
}

export function resolveRound(G:World,s:Character,m:RoundMatch,capture=false){
  const duo=m[expeditionScene],cue=duo?undefined:preview(m);
  const target=raidFor(m),boss=target?.family==='siege'||target?.family==='duo'?undefined:target;
  const log=(msg:string)=>write(m,msg);
  const t=++m.turn,z=boss?.family==='world'?boss.id:-1;
  if(m.formation===0&&t>1&&t%3===1){m.shield=Math.round(m.max*.14);write(m,'玄壁重铸')}
  const check=boss?.openRound(m,log);
  const start=m.hp,phase=m.phase,history=snapshot(m,target);
  m.combo=(!duo||m.team.length>1)&&m.charge>=3;m.event=0;
  // Only a move already announced on the previous turn may resolve.
  // Natural surges have priority. A burst crossing both gates queues both.
  const q=m.moves,armed=modernBreak(m)?(cue?.kind==='health'?chargedMove(m):undefined):
    surgeAt(m,t)?undefined:chargedMove(m);
  if(q?.lock)delete q.lock;
  const prior=q?.reached??0;
  const before=m.teamDamage;
  const frames=capture&&target&&m.rules===raidFormat.rules?recordActions(m,history):undefined;
  if(duo){duo.beforeTurn(t,history);frames?.station(duo)}
  const {stop,cast,technique,chargeMove}=duo&&(!m.hp||duo.fallen())?
    {stop:false,cast:undefined,technique:undefined,chargeMove:undefined}:
    actInOrder(G,s,m,z,t,history,cue,armed,check,frames);
  if(duo){duo.afterTurn(t);frames?.station(duo)}
  if(before!==undefined)boss?.afterActions?.(m,history,before,stop,log);
  // Update the last real action instead of playing an extra boss animation.
  const last=frames?.steps[frames.steps.length-1];
  if(last&&boss?.afterActions&&m.legend?.omens)last.view=actionView(m);
  // Only a live official challenge can teach the furnace an enemy art.
  // A rapid kill counts even before the first scheduled move.
  if(z>=0&&!m.drill&&(!m.hp||m.legend?.half===t||!stop&&(t%3===0||z===5&&t%4===0||armed&&!m.combo||cue&&!m.combo)))
    G.Furnace?.see(s,bosses[z]![0]);
  const deltas=m.team.map((u,i)=>u.dealt-history[i]!.damage);
  m.focus=deltas.reduce((best,v,i)=>v>deltas[best]!?i:best,0);
  if(m.formation===2&&m.hp&&t%3===0&&!stop){
    m.hp=Math.min(m.max,m.hp+Math.round(m.max*.05));m.charge=Math.max(0,m.charge-1);
    write(m,'逆潮回涌 · 回复 5%，气势 −1');
  }
  if(m.weaken)m.weaken--;
  const stolen=signatureBreak(m)&&z===5&&m.legend!.omens!.records.some(r=>r.round===t&&!r.broken);
  if(!stolen&&(armed?.effect!=='delay'||!technique||technique.blocked))m.charge=Math.min(3,m.charge+1);
  if(!duo)write(m,(stop?'封招成功 · ':'')+'敌方气血 '+(m.hp>start?'+':'−')+Math.abs(start-m.hp));
  const finished=!m.hp||(duo?duo.fallen():!alive(m).length)||t>=m.cap;
  boss?.closeRound?.(m,check,finished,log);
  if(last&&boss?.closeRound)last.view=actionView(m);
  if(q&&q.reached>prior&&!finished){
    if(m.rules===75)write(m,'首领攻势 · 攻击提高至基础的 '+(100+stageRaise(q.reached,m))+'%');
    for(let i=prior;i<q.reached;i++)write(m,'气血降至 '+thresholds[i]+'% · '+bossMoves(z)![i]!.name+'蓄势');
  }
  if(q&&(m.rules===74||m.rules===75)){
    if(finished)delete q.echo;
    else if(t===7||t===17||q.echo||modernBreak(m)){
      const next=preview(m);
      if(next?.kind==='strike'){
        q.lock=next.targets;
        const names=next.targets.map(i=>user(m.team[i]!)).join('、');
        write(m,next.name+'蓄势 · 锁定'+names+' · 当前气血 '+next.percent+'% · 抗封 1 次');
      }else if(modernBreak(m)&&m.legend?.omens?.halfDue&&!fixedSpecial(m,t+1)){
        write(m,'下轮发动半血绝招 · '+halfMove(m.kind,z,m)!.name);
      }else if(next?.kind==='health'&&modernBreak(m)&&q.reached===prior){
        write(m,'下轮发动血线绝招 · '+next.name);
      }else if(next?.kind==='echo')write(m,next.name+'余招蓄势 · 半威力，可打断');
    }
  }
  if(last&&z>=0&&m.legend?.half)last.view=actionView(m);
  const actors=m.team.map((u,i)=>{
    const prev=history[i]!,taken=u.taken-prev.taken;
    return {id:u.id,role:u.role,hp:u.hp,cast:prev.cast,
      ...(u.id>=0&&u.arts&&{skill:prev.skill,spell:prev.spell,name:prev.name}),
      damage:deltas[i]!,taken,hit:prev.hit||prev.burstHit,heal:Math.max(0,u.hp+taken+(u.id<0?cast?.cost??0:0)-prev.hp),
      healed:u.healed-prev.healed,shield:u.guard>prev.guard,fall:prev.hp>0&&!u.hp,revive:!prev.revived&&u.revived};
  });
  return {turn:t,technique,...(chargeMove&&{chargeMove}),combo:m.combo,focus:m.focus,reply:m.event-1,actors,stopped:stop,
    art:cast?.id??(m.magic?-1:m.art),arts:cast?.arts,damage:before===undefined?Math.max(0,start-m.hp):m.teamDamage!-before,defeated:!m.hp,rebirth:z===2&&phase===0&&m.phase===1&&(!m.legend||m.legend.stack>0),
    ...(frames&&{steps:frames.steps}),finished};
}
export type RoundEvent=ReturnType<typeof resolveRound>;

export {hit,heal,receive,rescueHero,snapshot};
