import {roster,links,strategies} from './roster';
import {add,bit,bonds,bossDay,teamLevel,type Character,type World,type Unit,type Match} from './model';
import {formations,prepare,finishFormation} from '../combat/formation';
export {formations,formationInfo,floorFor,week,formationStats} from '../combat/formation';
import {recallWin} from './memories';
import {bosses} from '../combat/catalog';
import {resolveRound,type RoundEvent} from '../combat/round';
export {surgeAt} from '../combat/round';
export {bosses,comboName} from '../combat/catalog';
export function join(s:Character,i:number){
  const b=bonds(s),p=b.people[i];
  if(b.party.includes(i)){b.party=b.party.filter(j=>j!==i);return true}
  if(!p||p.chapter<3||p.points<200||b.party.length>=4)return false;
  b.party.push(i);return true;
}
export const difficultyNames=['普通','试炼','绝境'];
// Older records may contain a normal or extreme encounter already in progress.
export const healthScale=[1,3,4];
export const trialLevel=1;
export function lock(s:Character,kind:number,id:number,drill=false){
  const b=bonds(s),d=bossDay(s);
  if(b.raid)return '请先完成当前战斗并查看战报';
  if(kind===3){
    const p=b.people[id];
    return !p||p.points<100?'成为道友后开放':bit(p.acts,7)?'今日已切磋':'';
  }
  if(kind===0){
    if(id<0||id>6||!bosses[id])return '未知首领';
    if(!drill&&b.worldDay>=d)return '今日世界首领次数已用完';
    if(s.lv<18+id*9)return '需达到对应境界';
  }else if(kind===1||kind===2){
    if(!bosses[id]||id!==7)return '未知对手';
    if(kind===2&&s.sect<0)return '拜师后可参赛';
    if(s.lv<18)return '金丹期开放';
    if((kind===1?b.expDay:b.leagueDay)>=d)return '今日已完成';
  }else return '未知试炼';
  return b.party.length?'':'至少邀请一名挚友上阵';
}
export function combo(s:Character,ids:number[]){
  const b=bonds(s);
  const linked=links.findIndex(([a,c],k)=>bit(b.joints,k)&&ids.includes(a)&&ids.includes(c));
  return b.partners.some(m=>ids.includes(m.id)&&b.people[m.id]!.points>=1000)?-2:linked;
}
export function begin(G:World,s:Character,kind:number,target:number,legacyLevel=0,drill=false,formation?:number){
  const difficulty=kind===0&&formation===undefined?trialLevel:0;
  const b=bonds(s);
  if(formation!==undefined){
    if(!Number.isInteger(formation)||formations[formation]?.boss!==target||s.paths.floor!==81||
       b.raid||!b.party.length||!drill||legacyLevel!==0||kind!==0)return false;
  }else if(!Number.isInteger(legacyLevel)||!healthScale[legacyLevel]||typeof drill!=='boolean'||
    (kind!==0&&(legacyLevel||drill))||lock(s,kind,target,drill))return false;
  const d=bossDay(s),ids=kind===3?[]:b.party.slice(0,kind===0?4:2);
  const st=G.stats(s);
  function unit(id:number,hp:number,atk:number,def:number,role:number,plan:number,skill:number):Unit{
    const max=Math.round(hp);
    return {id,hp:max,max,atk:Math.round(atk),def:Math.round(def),role,plan,skill,
      dealt:0,taken:0,healed:0,control:0,guard:0,revived:false,frozen:0};
  }
  const team=[unit(-1,st.hp,st.atk*(1+st.crit/240),st.def,0,0,1)];
  for(const i of ids){
    const p=b.people[i]!,r=roster[i]!,lvl=teamLevel(s,i);
    const power=1.099**Math.min(s.lv+6,lvl),scale=(.85+r.apt/500+p.points/4000+p.gear*.035+p.skill*.045);
    team.push(unit(i,(r.role===1?340:210)*power*scale,26*power*scale,7*power*scale,r.role,b.strategy[i]!,p.skill));
  }
  const lv=kind===0?18+target*9:kind===3?teamLevel(s,target):s.lv;
  const base=1.099**lv;
  const max=healthScale[difficulty]!*Math.round(base*(kind===0?1580+target*75:kind===3?155:kind===1?550:750));
  const art=s.active[0]??-1;
  const m:Match={kind,target,when:d,turn:0,cap:kind===0?15:10,team,hp:max,max,power:Math.round(base*(kind===0?38:kind===3?26:28)),
    shield:0,minions:0,poison:0,burn:0,charge:0,weaken:0,phase:0,logs:[],status:0,earned:0,first:false,
    auto:true,focus:0,tactic:0,pair:combo(s,ids),pet:G.X.petAttack(s),artifact:s.paths.artifact,combo:false,
    art,mastery:art<0?0:s.known[art]!,ward:b.partners.reduce((v,m)=>ids.includes(m.id)?Math.max(v,m.pledge+1):v,0),event:0};
  if(difficulty||drill){
    m.difficulty=difficulty;m.drill=drill;m.tally={uses:0,damage:0,blocked:0};
  }
  if(formation!==undefined)prepare(G,m,formation);
  if(kind===0&&formation===undefined)m.peak=0;
  b.raid=m;
  if(kind===0&&!drill)b.worldDay=d;
  if(kind===1)b.expDay=d;
  if(kind===2)b.leagueDay=d;
  if(kind===3)b.people[target]!.acts|=1<<7;
  return true;
}
export const nameOf=(m:Match)=>m.formation!==undefined?formations[m.formation]!.name:m.kind===3?roster[m.target]!.name:m.kind===2?'镇岳金狮 · 宗门大比':m.kind===1?'镇岳金狮 · 试剑台':bosses[m.target]![0];
// Measure the deepest HP loss reached, excluding damage to shields and
// minions. Recovery never removes a milestone or pays for the same HP twice.
export function progress(m:Match){
  return Math.min(1,Math.max(m.peak??0,m.max-m.hp,Math.ceil(m.max*m.earned/4))/m.max);
}
export function prize(m:Match){
  if(m.drill)return 0;
  if(m.kind!==0)return 1+m.earned;
  if(m.peak===undefined&&m.status)return 1+m.earned*(1+m.target)+(m.first?5:0);
  const fraction=progress(m);
  return fraction>0?1+Math.floor(fraction*4*(m.target+1))+(m.first?5:0):0;
}
function settle(s:Character,m:Match,withdraw=false){
  const b=bonds(s);if(m.status)return;
  if(m.kind===0&&m.formation===undefined){
    m.peak=Math.round(progress(m)*m.max);
    m.earned=Math.floor(4*m.peak/m.max);
  }
  const win=!m.hp;m.status=withdraw?3:win?1:2;
  if(m.formation!==undefined)return finishFormation(b,m);
  if(m.drill||m.kind===0&&!m.peak)return;
  recallWin(s,m);
  if(win&&m.kind===0&&m.difficulty){
    const times=b.honors??(b.honors=Array(14).fill(0));
    const id=7*(m.difficulty-1)+m.target;
    times[id]=Math.min(times[id]||m.cap,m.turn);
  }
  if(m.kind===3){m.earned=add(b.people[m.target]!,win?6:3);return}
  if(win&&m.kind===0){
    m.first=!bit(b.victories,m.target);b.victories|=1<<m.target;b.worldWins++;
    b.gifts[8]!++;if(m.first)b.shards+=3;
  }
  if(win&&m.kind===2){b.leagueWins++;s.paths.wisdom+=3}
  if(win&&m.kind===1)b.gifts[(m.when+1)%12]!++;
  b.medals+=prize(m);b.shards+=m.earned;
  for(const u of m.team.slice(1))add(b.people[u.id]!,win?10:2);
}
export function surrender(s:Character){
  const m=bonds(s).raid;if(!m||m.status)return false;
  settle(s,m,true);return true;
}
export function turn(G:World,s:Character,manual=false,publish?:(event:RoundEvent)=>void){
  const b=bonds(s),m=b.raid;
  if(!m||m.status||manual&&m.charge<3)return false;
  const event=resolveRound(G,b,m,manual);
  if(event.finished)settle(s,m);
  publish?.(event);
  return true;
}
export function plan(s:Character,i:number,k:number){
  const b=bonds(s);
  if(!b.party.includes(i)||!strategies[k])return false;
  b.strategy[i]=k;return true;
}
