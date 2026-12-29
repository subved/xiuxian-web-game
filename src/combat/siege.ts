import type {Character,World,Match,Magic,Unit} from '../affinity/model';
import {combo,prepareParty} from '../affinity/party';
import {roster} from '../affinity/roster';
import {advanceRaid,createMatch,openRaid,type Exchange} from '../affinity/raids';
import {raidBoss} from './raid';
import {siegeKinds,siegeMissions,siegeBosses,waves} from './siege-catalog';
export {siegeKinds,siegeMissions,siegeBosses} from './siege-catalog';

export const siegeWeeks=['百兽叩关','悬剑压城'] as const;
export const siegeMoon={bonus:200,second:4,turns:[6,9]} as const;

export interface SiegePlan {
  realm:number; w:number; aim:number; out:number[]; aid:string;
  chain?:boolean;array?:number;heroPlan?:number;blade?:number;aidPower?:number;
}
export interface SiegeFrame {
  t:number;wall:number;hp:number; // Remaining boss HP as an integer percentage, 100 before round 6.
  blades:number;spent:boolean;cut:number;leaked:number;stopped:number;take:number;
  flag:''|'turn'|'rescue'|'beast'|'rain'|'swords';subject:string;events:string[];
  mobs:number;onDuty:number[]; // At the gate, excluding the hero, including any fallen allies.
  raidHP:number; // Remaining camp HP as an integer percentage, 100 if no sortie.
  next:boolean; // Sortie fighting the second camp on this specific turn.
  reinforced:boolean;moved:boolean;strike:boolean; // Camp captured, party reunited, boss in play.
  tactic:string[];life:number[]; // Remaining HP percentages in original order, hero first.
  attack:number;beast:boolean; // Total damage to boss this round, whether the three beasts arrived.
  wallHP:number;cast:number;blocked:number;counter:number;swordDamage:number;aidDamage:number;volley:number;
}
export interface SiegeResult {
  frames:SiegeFrame[];rank:number;kills:number;breach:number;capture:number;second:number;back:number;
  losses:number[];wallMax:number;armor:number;
  contributions:{id:number;damage:number;kills:number;taken:number;healed:number}[];
  support:{damage:number;kills:number;blocked:number};
}

// Fixed budgets for a five-person party at the local relic dungeon's
// unlock level. The weights multiply each realm's own (rising) base.
// Neither actual equipment nor party size is inspected at runtime.
const passBudgets=[
  // Commander HP before blood moon, bombardment per remaining camp.
  [245,825],[255,905],[295,1020],[310,1210],[315,1225],[325,1270],[275,1215]
] as const;
export function siegeStats(G:World,realm:number){
  const lv=realm*9,base=G.Road.rankPower(lv);
  const force=(26+2.5*lv)*base;
  const near=(x:number,n:number)=>Math.round(x/n)*n;
  const tier=realm-2,[boss,cannon]=passBudgets[tier]!;
  const hp=near(force*boss,100),camp=near(force*30,50);
  const weapon=(n:number,step=0)=>near(base*(n+tier*step),5);
  return {
    hp:hp*(100+siegeMoon.bonus)/100,camp,secondCamp:camp*siegeMoon.second,
    foot:near(force*12,10),ram:near(force*18,10),
    power:weapon(140),guard:weapon(70),
    leak:weapon(120,48),beast:[weapon(312,136),weapon(224,80)],rain:[weapon(320,80),weapon(632,152)],
    moon:weapon(cannon),roar:weapon(320,32),patrol:Math.round(force)
  };
}
function fortification(home:Unit[],blade:number){
  // Only the troops stationed here at the start build the wall. Returning
  // raiders strengthen subsequent sword casts, not the original structure.
  const hp=home.reduce((n,u)=>n+u.max,0),def=home.reduce((n,u)=>n+u.def,0);
  return {wallMax:Math.round(hp*(blade===6?1.1:1)),armor:Math.round(def*(blade===1?1.2:1))};
}
export function siegeDefense(G:World,s:Character,out:number[],blade=-1){
  const b=s.bonds!,{team}=prepareParty(G,s,b.party,b.party.map(i=>b.strategy[i]!));
  return fortification(team.filter(u=>!out.includes(u.id)),blade);
}
const pct=(hp:number,max:number)=>Math.ceil(hp*100/max);
const names=(ids:number[])=>ids.map(id=>roster[id]!.name).join('、');

// Keep buffs and combo eligibility local to living participants on this front.
function defend(s:Character,m:Match,exchange:Exchange,tactic:string[],where:string){
  const living=m.team.filter(u=>u.hp>0).map(u=>u.id);
  if(!living.length){exchange(m);return}
  // An isolated ally cannot invoke a partnership with someone on the
  // other front. The sole survivor may still be rescued after reunification.
  const hero=living.includes(-1);
  m.pair=combo(s,living,hero);
  m.ward=hero?s.bonds!.partners.reduce((n,v)=>living.includes(v.id)?Math.max(n,v.pledge+1):n,0):0;
  if(living.length<2)m.charge=0;
  m.logs.length=0;
  const result=exchange(m)!;
  for(const line of m.logs.slice().reverse()){
    const skill=line.replace(/^第 \d+ 轮 · /,'');
    if(!skill.startsWith('敌方气血'))tactic.push(where+' · '+skill);
  }
  for(const a of result.actors){
    if(a.fall)tactic.push(where+' · '+(a.id<0?'主角':roster[a.id]!.name)+'倒下');
  }
}

// Compute the complete bounded timeline from one isolated combat snapshot.
// The owner persists the frames and handles presentation and settlement.
export function runSiege(G:World,s:Character,plan:SiegePlan,commit:(result:SiegeResult)=>void){
  const {realm,w,aim,out,aid,chain,array=0,blade=-1}=plan,b=s.bonds!,stats=siegeStats(G,realm);
  const {team,magic}=prepareParty(G,s,b.party,b.party.map(i=>b.strategy[i]!));
  const camp=siegeMissions[aim]!,other=siegeMissions[1-aim]!,boss=siegeBosses[w]!;
  const home=team.filter(u=>!out.includes(u.id)),away=team.filter(u=>out.includes(u.id));
  team[0]!.plan=plan.heroPlan??1;
  const {wallMax,armor}=fortification(home,blade);
  const raidAttack=away.reduce((n,u)=>n+u.atk,0);
  const credit=new Map(team.map(u=>[u.id,0]));
  const support={damage:0,kills:0,blocked:0};
  function front(kind:number,id:number,units:Unit[],book:Magic,hp:number){
    const target=raidBoss(kind,id)!;
    const m=createMatch(s,kind,id,units,book);
    openRaid(G,s,m,target);
    m.max=m.hp=hp;m.power=stats.guard;
    return m;
  }
  const gate=front(siegeKinds.wave,0,home,magic,stats.hp);
  let rear=front(siegeKinds.camp,aim,away,{...magic},stats.camp);
  const frames:SiegeFrame[]=[];
  // In event order, attribute only actual damage up to the last point of
  // integrity. A finishing salvo must not inflate the post-battle totals.
  const losses=[0,0,0,0,0]; // Foot soldiers, beasts, rain, red moon, commander.
  let capture=0,second=0,back=0,wallHP=wallMax,commander=stats.hp,kills=0,breach=0,blades=blade===3?3:0;
  function objective(t:number,exchange:Exchange){
    const events:string[]=[],tactic:string[]=[];
    const strike=t>=6,beast=t<=9&&t%3===0,rain=t%4===0;
    const next=!!chain&&!!capture&&!second&&t<=8;
    let flag:SiegeFrame['flag']='',subject=t===1?'妖潮压境':strike?'城下鏖战':'坚守关口';
    if(t===1)events.push(away.length?names(out)+'绕道奇袭'+camp+'。':'全员守关，迎击两座敌营。');
    // Resolve the sortie before this turn's weapon fires. A new owner
    // may fire immediately, but its living fighters cannot act twice.
    if(away.length&&!back){
      if(t>8||capture&&!next){
        back=t;gate.team=team;
        const survivors=away.filter(u=>u.hp).map(u=>u.id);
        subject=survivors.length?'奇兵回城':'迎回伤员';
        events.push(survivors.length?names(survivors)+'已归队。':'奇兵倒下，城卫将伤员接回。');
        if([4,5].every(id=>team.some(u=>u.id===id&&u.hp)))
          events.push('秦岳轻叩门闩，叶红绫喊道「给回来的人让条道！」');
      }else{
        if(next&&t===capture+1){
          // Retain the very same fighters and their shared charge. Only the
          // target changes, so the new guard starts free of enemy debuffs.
          const charge=rear.charge;
          rear=front(siegeKinds.camp,1-aim,away,rear.magic!,stats.secondCamp);
          rear.charge=charge;
          events.push('奇兵转攻'+other+'。');
        }
        defend(s,rear,exchange,tactic,'敌后');
        if(!rear.hp){
          if(next)second=t;else capture=t;
          flag='turn';subject=next?'连破两营':camp+'易主';
          const order=next?'，两营易主，下一轮归队。':chain&&t<8?'，下一轮转攻'+other+'。':'，下一轮归队。';
          events.push(names(out)+'夺下'+(next?other:camp)+order);
        }else if(t===8)events.push(next?other+'未破，保住'+camp+'，下一轮撤回。':'奇袭未成，下一轮撤回。');
      }
    }
    const reversed=!!second?(beast||rain):!!capture&&(aim===0?beast:rain);
    const mobs=waves[t-1]!,rams=beast&&!reversed?3:0;
    const pool=mobs*stats.foot+rams*stats.ram;
    if(t===6){events.push(boss+'亲临城下。');subject='妖帅临阵'}
    // Before turn six each new wave is the sole target. Later it is an
    // add pool in front of the commander. Apply the same damage ledger
    // to both, infantry first, then whole rams. Survivors reach the wall.
    if(!strike||t===6){
      gate.poison=gate.burn=gate.weaken=0;
      delete magic.ember;
    }
    if(t===6){
      gate.kind=siegeKinds.commander;gate.target=w;
      gate.teamDamage=0;
    }
    gate.power=strike?stats.power:stats.guard;
    gate.max=strike?stats.hp:pool;gate.hp=strike?commander:pool;
    gate.minions=strike?pool:0;
    // All sources share this queue. The blow that finishes a soldier earns
    // the kill. Weapon/formation kills never inflate a party member's row.
    let wave=pool,cut=0,stopped=0;
    function intercept(id:number,n:number){
      const dealt=Math.min(wave,n);
      wave-=dealt;
      const foot=Math.min(mobs,Math.floor((pool-wave)/stats.foot));
      const beasts=Math.max(0,Math.floor((pool-wave-mobs*stats.foot)/stats.ram));
      const count=foot+beasts-cut-stopped;
      if(count){
        if(id===-2)support.kills+=count;
        else credit.set(id,credit.get(id)!+count);
        kills+=count;blades=Math.min(20,blades+count);
        cut=foot;stopped=beasts;
      }
      return dealt;
    }
    gate.onWaveHit=intercept;
    defend(s,gate,exchange,tactic,'城头');
    const before=commander;
    if(strike)commander=gate.hp;
    function strikeBoss(n:number){
      const value=Math.min(n,commander);
      commander-=value;
      return value;
    }
    let cast=-1,aidDamage=0,counter=0,swordDamage=0,blocked=0;
    if(t===5){
      const teacher=!!aid&&aid!=='巡关剑士';
      flag='rescue';subject=teacher?'「师父，这一回换我守你。」':'暗道援军';
      aidDamage=intercept(-2,6*(teacher&&plan.aidPower?plan.aidPower:stats.patrol));
      const help=teacher?aid+'带着弟子':'巡关剑士';
      events.push(help+'从暗道杀出，'+(aidDamage?'截击妖兵，造成 '+aidDamage+' 伤害。':'城外已无残兵。'));
    }
    if(reversed){
      flag=beast?'beast':'rain';subject=beast?'鼓声倒转 · 以妖破妖':'剑雨倒卷';
      const force=Math.round((beast?raidAttack*3+stats.ram:raidAttack*4)*(blade===2?1.2:1));
      counter=intercept(-2,force);
      if(strike)counter+=strikeBoss(force-counter);
      const text=beast?'三头冲城兽掉头撞向妖军':'悬剑台调转剑锋';
      events.push(text+(counter?'，造成 '+counter+' 伤害。':'，前锋已溃。'));
    }
    const defenders=gate.team.filter(u=>u.hp);
    const attack=defenders.reduce((n,u)=>n+u.atk,0);
    const lead=team[0]!.hp?team[0]!.atk:0;
    function spend(cost:number){
      blades-=cost-(blade===7?1:0);
      cast=array;
    }
    if(array===2&&blades>=5&&wave&&attack){
      spend(5);
      swordDamage=intercept(-2,Math.round(attack*2*(blade===5?1.2:1)));
      if(!flag)subject='剑气长河';
      events.push('剑气长河横扫残兵，造成 '+swordDamage+' 伤害。');
    }
    if(array===0&&blades>=10&&strike&&commander&&attack){
      spend(10);
      swordDamage=strikeBoss(Math.round((attack*5+lead*10)*(blade===0?1.15:1)));
      if(!flag){flag='swords';subject='剑气长城 · 万剑归宗'}
      events.push('十柄阵剑齐鸣，万千剑影直取妖帅，造成 '+swordDamage+' 伤害。');
    }
    support.damage+=counter+aidDamage+swordDamage;
    const leaked=mobs-cut;
    breach+=leaked;
    const volley=commander&&siegeMoon.turns.some(turn=>turn===t)?second?0:capture?1:2:0;
    const shake=commander&&(t===7||t===10);
    const cost=(n:number)=>Math.max(1,n-armor);
    const incoming=[leaked*cost(stats.leak),(rams-stopped)*cost(stats.beast[w]!),
      rain&&!reversed?cost(stats.rain[w]!):0,volley*cost(stats.moon),shake?cost(stats.roar):0];
    let shield=0;
    if(array===1&&blades>=5&&incoming.some(n=>n>0)&&defenders.length){
      spend(5);
      const {wallMax:hp,armor:def}=fortification(defenders,-1);
      shield=Math.round((hp*.2+def)*(blade===4?1.2:1));
      if(!flag)subject='天地剑幕';
    }
    // Armor is applied to each impact. Drain the shield first, then account
    // for exact HP loss and displayed percentage deltas in the same order.
    const prior=pct(wallHP,wallMax);
    const loss=incoming.map((n,i)=>{
      const absorbed=Math.min(shield,n);
      blocked+=absorbed;shield-=absorbed;
      const old=pct(wallHP,wallMax);
      wallHP=Math.max(0,wallHP-n+absorbed);
      const d=old-pct(wallHP,wallMax);
      losses[i]=losses[i]!+d;
      return d;
    });
    const hurt=(i:number)=>loss[i]?'，城防 −'+loss[i]+'%':'';
    if(blocked){
      support.blocked+=blocked;
      events.push('天地剑幕拦下 '+blocked+' 点城防伤害。');
    }
    if(mobs)events.push('截杀 '+cut+' 只妖兵'+(leaked?'，漏过 '+leaked+' 只'+hurt(0):'')+'。');
    if(!reversed&&(beast||rain)){
      if(!flag&&cast<0)subject=beast?(stopped<3?'冲城兽撞门':'三兽尽伏'):'敌阵剑雨';
      events.push((beast?'截住 '+stopped+' 头冲城兽'+hurt(1):'敌方剑雨落下'+hurt(2))+'。');
    }
    if(commander&&siegeMoon.turns.some(turn=>turn===t)){
      events.push(volley?'血月围城 · '+volley+' 座敌营轰城'+hurt(3)+'。':'血月围城 · 两营已破，敌军无炮可发。');
    }
    if(shake)events.push('妖帅震城'+hurt(4)+'。');
    const wall=pct(wallHP,wallMax),take=prior-wall;
    if(!wall)events.push('城门失守。');
    else if(!commander)events.push('妖帅伏诛，妖军溃散！');
    else if(t===waves.length)events.push('东方既白，妖军退去。');
    frames.push({t,wall,hp:pct(commander,stats.hp),blades,spent:cast>=0,cut,leaked,stopped,take,flag,subject,events,mobs,
      onDuty:gate.team.slice(1).map(u=>u.id),raidHP:pct(rear.hp,rear.max),next,reinforced:!!capture,moved:!!back,
      strike,tactic:tactic.slice(0,20),life:team.map(u=>pct(u.hp,u.max)),attack:before-commander,beast,
      wallHP,cast,blocked,counter,swordDamage,aidDamage,volley});
    return !wallHP||!commander;
  }
  return advanceRaid(G,s,gate,{objective,settle(){
    const rank=wallHP?(commander?2:3):frames.length>4?1:0;
    const contributions=team.map(u=>({id:u.id,damage:u.dealt,kills:credit.get(u.id)!,taken:u.taken,healed:u.healed}));
    commit({frames,rank,kills,breach,capture,second,back,losses,wallMax,armor,contributions,support});
  }});
}
