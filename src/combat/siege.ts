import {bossDay,type Character,type World,type Match,type Magic,type Unit} from '../affinity/model';
import {combo,prepareParty} from '../affinity/party';
import {roster} from '../affinity/roster';
import {resolveRound,siegeKinds} from './round';

export const siegeMissions=['驭兽鼓','悬剑台'] as const;
export const siegeBosses=['赤鬃熊王','阴司鬼将'] as const;
export const siegeWeeks=['百兽叩关','悬剑压城'] as const;
export const siegeMoon={bonus:200,second:4,loss:25,turns:[6,9]} as const;

export interface SiegePlan {
  realm:number; w:number; aim:number; out:number[]; aid:string;
  chain?:boolean; hard?:boolean;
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
}
export type SiegeResult=ReturnType<typeof simulateSiege>;

// Neither equipment changes nor the number of party members change these
// budgets. The realm is frozen at the first challenge of the week.
export function siegeStats(G:World,realm:number,hard=false){
  const lv=realm*9,base=G.Road.rankPower(lv);
  const force=(26+2.5*lv)*base;
  const near=(x:number,n:number)=>Math.round(x/n)*n;
  const hp=near(force*340,100),camp=near(force*22,50);
  return {
    hp:hard?hp*(100+siegeMoon.bonus)/100:hp,camp,secondCamp:hard?camp*siegeMoon.second:camp,
    foot:near(force*4,10),ram:near(force*6,10),
    power:near(base*100,5),guard:near(base*50,5)
  };
}
const waves=[3,3,2,2,3,1,3,2,1,1,0,0];
const pct=(hp:number,max:number)=>Math.ceil(hp*100/max);
const names=(ids:number[])=>ids.map(id=>roster[id]!.name).join('、');

// Each front uses the existing raid rotation. The castle and camp share
// neither target status nor aura, healing, shields or attack opportunities.
function lane(s:Character,magic:Magic,team:Unit[],hp:number,power:number):Match{
  return {rules:65,kind:siegeKinds.commander,target:0,magic,team,when:bossDay(s),turn:0,cap:waves.length,
    max:hp,hp,power,shield:0,minions:0,poison:0,burn:0,charge:0,weaken:0,phase:0,
    logs:[],status:0,earned:0,first:false,auto:true,focus:0,tactic:0,pair:-1,
    pet:magic.kit!.pet,artifact:s.paths.artifact,combo:false,art:-1,mastery:0,ward:0,event:0};
}
function fight(G:World,s:Character,m:Match,t:number,tactic:string[],where:string){
  const living=m.team.filter(u=>u.hp>0).map(u=>u.id);
  if(!living.length)return;
  // An isolated ally cannot invoke a partnership with someone on the
  // other front. The sole survivor may still be rescued after reunification.
  const hero=living.includes(-1);
  m.pair=combo(s,living,hero);
  m.ward=hero?s.bonds!.partners.reduce((n,v)=>living.includes(v.id)?Math.max(n,v.pledge+1):n,0):0;
  if(living.length<2)m.charge=0;
  m.turn=t-1;m.logs.length=0;
  const result=resolveRound(G,s,m);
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
export function simulateSiege(G:World,s:Character,plan:SiegePlan){
  const {realm,w,aim,out,aid,chain,hard}=plan,b=s.bonds!,stats=siegeStats(G,realm,hard);
  const {team,magic}=prepareParty(G,s,b.party,b.party.map(i=>b.strategy[i]!));
  const camp=siegeMissions[aim]!,other=siegeMissions[1-aim]!,boss=siegeBosses[w]!;
  const home=team.filter(u=>!out.includes(u.id)),away=team.filter(u=>out.includes(u.id));
  // The protagonist intercepts attackers at the wall. Allies retain their
  // selected tactics, including the option to concentrate on the commander.
  team[0]!.plan=1;
  const gate=lane(s,magic,home,stats.hp,stats.power);
  let rear=lane(s,{...magic},away,stats.camp,stats.guard);
  const frames:SiegeFrame[]=[];
  // In event order, attribute only actual damage up to the last point of
  // integrity. A finishing salvo must not inflate the post-battle totals.
  const losses=[0,0,0,0,0]; // Foot soldiers, beasts, rain, red moon, commander.
  let capture=0,second=0,back=0,wall=100,commander=stats.hp,kills=0,breach=0,spent=false;
  for(let t=1;t<=waves.length&&wall>0&&commander>0;t++){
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
          rear=lane(s,rear.magic!,away,stats.secondCamp,stats.guard);
          rear.charge=charge;
          events.push('奇兵转攻'+other+'。');
        }
        fight(G,s,rear,t,tactic,'敌后');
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
    gate.kind=strike?siegeKinds.commander:siegeKinds.wave;
    gate.power=strike?stats.power:stats.guard;
    gate.max=strike?stats.hp:pool;gate.hp=strike?commander:pool;
    gate.minions=strike?pool:0;
    fight(G,s,gate,t,tactic,'城头');
    const before=commander;
    if(strike)commander=gate.hp;
    const damage=pool-(strike?gate.minions:gate.hp);
    const cut=t===5||reversed?mobs:Math.min(mobs,Math.floor(damage/stats.foot));
    const stopped=Math.min(rams,Math.max(0,Math.floor((damage-mobs*stats.foot)/stats.ram)));
    const leaked=mobs-cut;
    kills+=cut+stopped;breach+=leaked;
    let loss=0;
    function hit(kind:number,value:number){
      losses[kind]=losses[kind]!+Math.min(wall-loss,value);
      loss=Math.min(wall,loss+value);
    }
    hit(0,leaked*6);
    if(t===5){
      const teacher=!!aid&&aid!=='巡关剑士';
      flag='rescue';subject=teacher?'「师父，这一回换我守你。」':'暗道援军';
      events.push(teacher?aid+'带着弟子从暗道杀出，拦下这一波妖兵。':'巡关剑士从暗道杀出，拦下这一波妖兵。');
    }
    if(mobs)events.push('截杀 '+cut+' 只妖兵'+(leaked?'，漏过 '+leaked+' 只，城防 −'+loss:'')+'。');
    function counter(value:number){
      if(strike)commander=Math.max(0,commander-Math.round(stats.hp*value/100));
    }
    if(reversed){
      if(beast){
        flag='beast';subject='鼓声倒转 · 以妖破妖';
        events.push('三头冲城兽掉头撞向'+(strike?boss:'妖军前锋')+'！');
      }else{
        flag='rain';subject='剑雨倒卷';
        events.push('悬剑台调转剑锋，横扫妖军。');
      }
      counter(10);
    }else if(beast||rain){
      const cost=beast?(3-stopped)*(w?5:10):w?25:10;
      hit(beast?1:2,cost);
      if(!flag)subject=beast?(cost?'冲城兽撞门':'三兽尽伏'):'敌阵剑雨';
      events.push((beast?'截住 '+stopped+' 头冲城兽':'敌方剑雨落下')+(cost?'，城防 −'+cost:'')+'。');
    }
    const blades=Math.min(10,kills);
    if(!spent&&blades===10&&strike&&!reversed&&commander){
      spent=true;flag='swords';subject='剑气长城 · 万剑归宗';
      events.push('十柄阵剑齐鸣，万千剑影直取妖帅。');counter(25);
    }
    if(hard&&commander&&siegeMoon.turns.some(turn=>turn===t)){
      const camps=second?0:capture?1:2;
      const volley=camps*siegeMoon.loss;
      hit(3,volley);
      events.push(camps?'血月围城 · '+camps+' 座敌营轰城，城防 −'+volley+'。':'血月围城 · 两营已破，敌军无炮可发。');
    }
    if((t===7||t===10)&&commander){hit(4,8);events.push('妖帅震城，城防 −8。')}
    const take=Math.min(wall,loss);wall-=take;
    if(!wall)events.push('城门失守。');
    else if(!commander)events.push('妖帅伏诛，妖军溃散！');
    else if(t===waves.length)events.push('东方既白，妖军退去。');
    frames.push({t,wall,hp:pct(commander,stats.hp),blades,spent,cut,leaked,stopped,take,flag,subject,events,mobs,
      onDuty:gate.team.slice(1).map(u=>u.id),raidHP:pct(rear.hp,rear.max),next,reinforced:!!capture,moved:!!back,
      strike,tactic:tactic.slice(0,20),life:team.map(u=>pct(u.hp,u.max)),attack:before-commander,beast});
  }
  const rank=wall?(commander?2:3):frames.length>4?1:0;
  return {frames,rank,kills,breach,capture,second,back,losses};
}
