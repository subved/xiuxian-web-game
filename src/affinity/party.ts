import {roster,links,linkKinds,strategies,today} from './roster';
import {add,bit,bonds,bossDay,teamLevel,type Character,type World,type Unit,type Match} from './model';
export const bosses=[
 ['上古树皇','召唤树卫，树卫存活时每回合回复气血','枯木逢春','青枝引'],
 ['深海魔蛟','每三回合封冻一人，医修能提前解冻','玄海冰牢','沧海潮'],
 ['焚天朱雀','全队持续灼烧，首次濒危时涅槃回血','赤羽涅槃','朱雀羽'],
 ['九幽魔尊','每三回合吸取气血，封锁下一轮的术法','噬灵夺魄','幽冥引'],
 ['太古玄武','定期凝盾，护盾存在时反震攻击者','山河反震','玄甲印'],
 ['烛九阴','每四轮逆转时序，消去合击气势并封冻两人','回溯天轮','流光轮'],
 ['混沌天龙','气血降至 70% 和 35% 时狂暴，末阶段全体雷击','万雷陨世','雷龙珠'],
 ['镇岳金狮','金狮镇守，破阵后可得演武勋章','金狮长啸','狮心令']
] as const;
export function join(s:Character,i:number){
  const b=bonds(s),p=b.people[i];
  if(b.party.includes(i)){b.party=b.party.filter(j=>j!==i);return true}
  if(!p||p.chapter<3||p.points<200||b.party.length>=4)return false;
  b.party.push(i);return true;
}
export function lock(s:Character,kind:number,id:number){
  const b=bonds(s),d=bossDay(s);
  if(b.raid)return '请先完成当前战斗并查看战报';
  if(kind===3){
    const p=b.people[id];
    return !p||p.points<100?'成为道友后开放':bit(p.acts,7)?'今日已切磋':'';
  }
  if(kind===0){
    if(id<0||id>6||!bosses[id])return '未知首领';
    if(b.worldDay>=d)return '今日世界首领次数已用完';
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
  return b.partner>=0&&ids.includes(b.partner)&&b.people[b.partner]!.points>=1000?-2:linked;
}
export function comboName(m:Match){return m.pair===-2?'同心共命':links[m.pair]?.[3]??'同道合击'}
export function begin(G:World,s:Character,kind:number,target:number){
  const b=bonds(s);
  if(lock(s,kind,target))return false;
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
  const max=Math.round(base*(kind===0?1580+target*75:kind===3?155:kind===1?550:750));
  const art=s.active[0]??-1;
  const m:Match={kind,target,when:d,turn:0,cap:kind===0?15:10,team,hp:max,max,power:Math.round(base*(kind===0?38:kind===3?26:28)),
    shield:0,minions:0,poison:0,burn:0,charge:0,weaken:0,phase:0,logs:[],status:0,earned:0,first:false,
    auto:true,focus:0,tactic:0,pair:combo(s,ids),pet:G.X.petAttack(s),artifact:s.paths.artifact,combo:false,
    art,mastery:art<0?0:s.known[art]!,ward:ids.includes(b.partner)?b.pledge+1:0,event:0};
  b.raid=m;
  if(kind===0)b.worldDay=d;
  if(kind===1)b.expDay=d;
  if(kind===2)b.leagueDay=d;
  if(kind===3)b.people[target]!.acts|=1<<7;
  return true;
}
const write=(m:Match,msg:string)=>{m.logs.unshift('第 '+m.turn+' 轮 · '+msg);if(m.logs.length>48)m.logs.pop()};
export const nameOf=(m:Match)=>m.kind===3?roster[m.target]!.name:m.kind===2?'镇岳金狮 · 宗门大比':m.kind===1?'镇岳金狮 · 试剑台':bosses[m.target]![0];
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
    if(m.kind===0&&m.target===4)hurt(u,shield*.18);
  }
  d=Math.min(m.hp,d);m.hp-=d;u.dealt+=d;
  if(m.kind===0&&m.target===2&&m.phase===0&&m.hp<=m.max*.2){
    m.phase=1;m.hp+=Math.round(m.max*.3);write(m,'朱雀涅槃，重燃三成气血');
  }
  if(m.kind===0&&m.target===6)m.phase=m.hp<=m.max*.35?2:m.hp<=m.max*.7?1:0;
  m.earned=Math.max(m.earned,Math.floor((m.max-m.hp)*4/m.max));
}
export function prize(m:Match){return 1+m.earned*(1+(m.kind===0?m.target:0))+(m.first?5:0)}
function settle(s:Character,m:Match,withdraw=false){
  const b=bonds(s);if(m.status)return;
  const win=!m.hp;m.status=withdraw?3:win?1:2;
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
export function turn(G:World,s:Character,manual=false){
  const b=bonds(s),m=b.raid;
  if(!m||m.status||manual&&m.charge<3)return false;
  const t=++m.turn,z=m.kind===0?m.target:-1;
  const start=m.hp,old=m.team.map(u=>u.dealt);
  let stop=false;
  m.combo=m.charge>=3&&(manual||m.auto);m.event=0;
  const allies=alive(m);
  if(m.combo){
    const lead=allies[0]!,type=m.pair===-2?5:linkKinds[m.pair]??-1;
    m.charge=0;
    hit(m,lead,allies.reduce((v,u)=>v+u.atk,0)*(type===0?2:type===-1?.65:1.14),true);
    if(type===1||type===5)for(const u of allies)heal(lead,u,.22*u.max);
    if(type===1)m.poison=3;
    if(type===2){m.shield=0;m.weaken=3}
    if(type===3){stop=true;lead.control++}
    if(type===4||type===5)for(const u of allies)u.guard+=Math.round(u.max*.25);
    write(m,comboName(m)+'发动');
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
  m.focus=m.team.map((u,i)=>u.dealt-old[i]!).reduce((best,v,i)=>v>m.team[best]!.dealt-old[best]!?i:best,0);
  if(m.hp&&alive(m).length&&!stop){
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
    const all=strong||m.phase===2;
    const target=protector?.hp?protector:live[t%live.length]!;
    m.event=m.team.indexOf(target)+1;
    let total=0;
    for(const v of live){
      const power=m.power*(1+m.phase*.18)*(m.weaken?.77:1)*(1-aura)*(m.ward?.96:1);
      const direct=all||target===v?Math.max(1,power*(all?.84:1.22)-v.def):0;
      total+=hurt(v,direct+(z===2?v.max*.035:0)+(m.minions?m.power*.26:0));
    }
    if(z===3&&strong)m.hp=Math.min(m.max,m.hp+total);
    if(strong&&z>=0)write(m,bosses[z]![2]+' · 伤害 '+total);
  }
  if(m.weaken)m.weaken--;
  m.charge=Math.min(3,m.charge+1);
  write(m,(stop?'封招成功 · ':'')+'敌方气血 '+(m.hp>start?'+':'−')+Math.abs(start-m.hp));
  if(!m.hp||!alive(m).length||t>=m.cap)settle(s,m);
  return true;
}
export function plan(s:Character,i:number,k:number){
  const b=bonds(s);
  if(!b.party.includes(i)||!strategies[k])return false;
  b.strategy[i]=k;return true;
}
