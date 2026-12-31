import {type Character,type World,type Unit,type Match} from '../affinity/model';
import {prepareParty,combo} from '../affinity/party';
import {companionCast} from './companion';
import {duoPrefs,duoCards,family,hazards,detours,type Detour} from './duo-catalog';
import type {RoundEvent} from './round';
import {DuoScene} from './duo-scene';
export {duoCards,duoPrefs,duoBosses,voyageKind,detourEnemy} from './duo-catalog';

type Mode='solo'|'hidden'|'escort'|'expedition';
type Base={hp:number;atk:number;def:number};
type Game=World&{monster(z:number,w:number,tier:number):Base;zones:{mobs:number[];elites:number[];boss:number}[];
  beasts:string[];Atlas:{book:{rare:string[]}[]}};
type Options={
  id:number;z:number;seed:number;guest?:number;mode?:Mode;main?:number;sub?:number;path?:'plan'|'safe'|'risk';
  encounter?:Detour|'trio';variant?:number;tier?:number;
  heal?:number;risk?:number;hold?:number;prefs?:number[];rank?:number;branch?:number;
  force?:boolean;light?:boolean;plan?:number;route?:number;promises?:number[];
  snapshot?:ReturnType<typeof duoSnapshot>;skipSupplyInReplay?:boolean;
};
type Frame={
  node:number;turn:number;name:string;hp:number[];max:number[];guard:number[];
  enemy:number;total:number;shield:number;tickets:number;cards:number[];chase:boolean;rope:number;
  log:string[];options:number[];cd:number[][];casts:boolean[];combo:boolean;
};
const defaultHeal=[30,30,60,60,40,40,50,50],defaultRisk=[60,60,80,80,70,70,70,70];
const ordinary=Array.from({length:32},(_,i)=>i+1);
const title=(n:number)=>duoCards[n]!.name;
const copy=<T>(x:T):T=>JSON.parse(JSON.stringify(x));
// Independent substreams for terrain, each draft, and each battle. Drafting,
// previewing and replaying can never spend an idle loot roll.
function stream(z:number,seed:number,n:number){
  let a=(seed*20173+z*220021+n*1800923+47)>>>0;
  return ()=>{
    a=(a+0x6D2B79F5)|0;
    let t=Math.imul(a^a>>>15,1|a);
    t=t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
export function duoSnapshot(G:Game,s:Character,o:Options){
  // A solo preview may be opened before the first friendship is recorded.
  if(!s.bonds)s={...s};
  const {id,z}=o,ids=o.mode==='solo'?[]:[id];
  const plan=o.plan??s.bonds?.strategy[id]??0;
  const plans=[plan];
  // A chance meeting can add a third combatant to a one-off skirmish.
  // The expedition and its saved replay format keep their original party.
  if(o.mode==='hidden'&&o.guest!=null&&o.guest!==id&&s.bonds?.people[o.guest]){
    ids.push(o.guest);plans.push(s.bonds.strategy[o.guest]??0);
  }
  const {team,magic}=prepareParty(G,s,ids,plans);
  const {hp,atk,def}=G.monster(z,G.zones[z]!.mobs.length-1,0);
  // Keep the enemy rules with the frozen map, including in same-seed trials.
  return {team,magic,base:{hp,atk,def,...((!o.mode||o.mode==='expedition')&&{rules:154})},pair:combo(s,ids)};
}

export class DuoRun {
  readonly frozen:ReturnType<typeof duoSnapshot>;
  readonly mode:Mode;
  readonly tier:number;
  readonly detour?:Detour;
  readonly d:number;
  readonly z:number;
  readonly seed:number;
  readonly haz:number;
  readonly prefs:number[];
  readonly branch:number;
  readonly promises:number[];
  readonly frames:Frame[]=[];
  readonly cards:number[]=[];
  readonly max:number[];
  readonly poison:boolean;
  readonly flame:boolean;
  readonly hold:number;
  hp:number[];
  risk=false;
  bonus=false;
  chase=false;
  tied=false;
  forgone=0;
  low7=1;
  returned=false;
  saved=false;
  relay=false;
  promised=false;
  tickets=0;
  turn=0;
  stop=0;
  why='';
  constructor(public G:Game,public s:Character,public o:Options,public rounds?:RoundEvent[]){
    this.mode=o.mode??'expedition';
    this.tier=this.mode==='expedition'&&o.tier&&[1,2,3].includes(o.tier)?o.tier:0;
    if(this.mode==='expedition'&&o.encounter&&o.encounter!=='trio')this.detour=o.encounter;
    this.z=o.z;this.seed=o.seed>>>0;this.d=o.main??0;
    this.frozen=o.snapshot??duoSnapshot(G,s,o);
    this.promises=(o.promises??[]).filter(p=>p===0||p===1);
    this.max=this.frozen.team.map(u=>u.max);
    this.hp=this.max.slice();
    this.haz=Math.floor(this.gen(7)()*3);
    this.prefs=o.prefs??duoPrefs[this.d]!;
    this.branch=(o.rank??0)>=4&&o.branch!=null&&o.branch>=0?o.branch:this.d;
    this.hold=o.hold??(o.z===1&&[5,6].includes(this.d)?4:
      o.z===0&&this.d===0||[5,8].includes(o.z)&&this.d===1?2:0);
    const {magic,team}=this.frozen,b=team[1];
    this.poison=(magic.kit as {style?:number})?.style===3||b?.role===5;
    this.flame=b?.id===8||magic.active.some(j=>G.spells[j]?.burn)||
      !!(b&&G.spells[companionCast(G,b.id,b.arts!.choice).spell]?.burn);
  }
  min(){return Math.min(...this.hp.map((v,i)=>v/this.max[i]!))}
  get rope(){return Math.max(0,(this.z<5?15:30)+(this.bonus?0:10)-(this.tied?10:0))}
  gen(n:number){return stream(this.z,this.seed,n)}
  frame(node:number,name:string,log:string[],options:number[]=[],m?:Match,casts:boolean[]=[]){
    this.frames.push({node,name,log,options,turn:m?.turn??0,hp:this.hp.slice(),max:this.max.slice(),
      guard:m?.team.map(v=>v.guard)??this.max.map(()=>0),enemy:m?.hp??0,total:m?.max??0,shield:m?.shield??0,
      tickets:this.tickets,cards:this.cards.slice(),chase:this.chase&&node<=5,
      rope:node<5||node===5&&m?.hp?this.z<5?15:30:this.rope,
      cd:m?m.team.map((u,i)=>i?u.arts!.cd.slice():m.magic!.active.map(id=>m.magic!.cd[id]!)):[],
      casts,combo:!!m?.combo});
  }
  heal(k:number){
    this.hp=this.hp.map((v,i)=>Math.min(this.max[i]!,v+Math.round(this.max[i]!*k)));
    return '二人各回复'+Math.round(k*100)+'%气血';
  }
  score=(id:number)=>{
    const rank=this.prefs.indexOf(id),kind=family(id);
    return rank>=0?100-rank:kind===this.d?50:kind===(this.o.sub??(this.d^1))?40:10;
  };
  higher=(a:number,b:number)=>this.score(b)-this.score(a)||a-b;
  choices(n:number,count:number){
    const {o,cards}=this,rng=this.gen(n),opts:number[]=[];
    const fire=this.flame||cards.includes(17),pet=(this.frozen.magic.kit?.companion??-1)>=0;
    const pool=ordinary.filter(id=>!cards.includes(id)&&(pet||family(id)!==6)&&
      (id!==19||this.poison&&fire)&&(![18,20].includes(id)||this.poison||fire));
    const draw=(kind?:number,top=false)=>{
      const row=pool.filter(id=>kind===undefined||family(id)===kind);
      if(!row.length)return;
      const id=top?row.sort(this.higher)[0]!:row[Math.floor(rng()*row.length)]!;
      opts.push(id);pool.splice(pool.indexOf(id),1);
    };
    if(n===2){
      draw(this.d);
      if((o.rank??0)>=4&&!opts.some(id=>family(id)===this.branch))draw(this.branch);
    }
    if(n===6&&count===1)draw(undefined,true);
    while(opts.length<count&&pool.length)draw();
    return opts;
  }
  draft(n:number,count:number,log:string[]){
    const {cards:c,o}=this,opts=this.choices(n,count);
    c.sort(this.higher);
    if(n===9&&(o.rank??0)>=5){
      let idx=-1;
      for(let i=c.length-1;i>=0;i--){
        const v=c[i]!;
        if(family(v)===this.branch&&(o.force||!this.prefs.includes(v))){idx=i;break}
      }
      if(o.force&&this.branch===6&&c.filter(v=>family(v)===6).length>=2&&c.includes(25))idx=c.indexOf(25);
      if(idx>=0){
        const awake=33+this.branch;
        log.push('神兵觉醒 · '+title(c[idx]!)+'换为'+title(awake));
        c[idx]=awake;
        return opts;
      }
    }
    const id=opts.slice().sort(this.higher)[0],last=c[2];
    if(!id||last&&this.score(id)<=this.score(last)){
      log.push('保留原有机缘');return opts;
    }
    if(last===17&&!this.flame&&[...c.slice(0,2),id].some(v=>v===19||!this.poison&&[18,20].includes(v))){
      log.push('保留余烬，维持毒火来源');return opts;
    }
    if(last)c[2]=id;else c.push(id);
    log.push((last?'换下'+title(last)+'，':'')+'取得'+title(id));
    return opts;
  }
  // Route and shops use only information already revealed at this station.
  prepare(n:number){
    const {o,d,haz}=this,log:string[]=[],line=(o.heal??defaultHeal[d]!)/100;
    let opts:number[]=[],name='';
    if(n===2){
      name='取牌';
      this.risk=o.path==='risk'||o.path!=='safe'&&this.min()>=(o.risk??defaultRisk[d]!)/100&&
        (haz===2||haz===1&&([2,3,4,6].includes(d)||this.z===4));
      log.push('前路有'+hazards[haz]+'，'+(this.risk?'闯险滩夺弩':'走浅滩留盾'));
      opts=this.draft(n,3,log);
    }else if(n===4){
      name='药泉';
      if(this.min()<=line)log.push(this.heal(.3));else opts=this.draft(n,3,log);
      if(this.chase)log.push('追旗未甩脱，下一战首轮末敌方未倒将射出25%箭伤');
    }else if(n===6){
      name='渡口商人';
      this.tied=(this.min()<=.55&&(!this.bonus||haz!==2))||(this.risk&&haz===1&&this.hp[1]!<=Math.round(this.max[1]!*.6));
      const paid=this.tickets>=3;
      // A frozen report may replay the same draw without buying the rope.
      // This option is never accepted by the live departure planner.
      const compare=paid&&o.snapshot&&o.skipSupplyInReplay;
      if(!o.light&&!compare&&(this.tied||this.min()<=line)){
        const lost=paid?this.choices(n,1)[0]:undefined;
        this.tickets-=2;
        log.push('花2票'+(this.tied?'买带绳补给，断索减10个百分点':'购买补给')+'，'+this.heal(.3));
        if(lost){
          if(this.tied)this.forgone=lost;
          log.push('放弃指定机缘 · '+title(lost));
        }
      }else if(!o.light){
        this.tied=false;
        const before=this.cards.slice().sort(this.higher).join();
        opts=this.draft(n,paid?1:2,log);
        if(before!==this.cards.join()){
          this.tickets-=paid?3:1;
          log.unshift(paid?'花3票指定机缘':'花1票二选一');
        }
      }else{this.tied=false;log.push('轻舟 · 不花船票')}
      log.push('前位将受'+this.rope+'%断索，随后是'+hazards[haz]);
    }else if(n===8){
      name='夜宿';
      if(this.min()<=.65){
        log.push('休整 · '+this.heal(.2));
        opts=this.choices(n,2);
      }else opts=this.draft(n,2,log);
    }else{
      name='护送整备';
      opts=this.draft(n,3,log);
      if(!o.light&&this.low7<=.2&&this.tickets>0){
        this.tickets--;log.push('险渡余票 · 花1票'+this.heal(.1));
      }
      if(this.hold)log.push('第'+this.hold+'轮预留主动招式');
    }
    this.frame(n,name,log,opts);
  }
  promise(node:number,b:Unit,log:string[]){
    if(this.promised||node===1)return;
    for(const p of this.promises){
      if(p===0&&b.plan!==2&&this.hp[0]!<=this.max[0]!*.3){b.plan=2;log.push('临行约定 · 你先护我')}
      else if(p===1&&b.plan!==0&&this.turn>=6){b.plan=0;log.push('临行约定 · 一起抢攻')}
      else continue;
      this.promised=true;break;
    }
  }
  run(){
    const nodes=this.detour?detours[this.detour].map((_,i)=>i+1):
      this.mode==='expedition'?[1,3,5,7,10]:this.mode==='escort'?[1,2,3]:[1];
    for(const n of nodes){
      const {team,magic,pair}=copy(this.frozen),log:string[]=[];
      if(team[1]){
        if(this.o.plan!=null)team[1].plan=this.o.plan;
        this.promise(n,team[1],log);
      }
      team.forEach((u,i)=>u.hp=this.hp[i]!);
      magic.seed=this.gen(n+50)()*2147483646|0;
      new DuoScene(this,n,team,magic,pair,log).fight();
      if(this.stop)break;
      if(this.mode==='expedition'&&!this.detour&&n!==10){
        this.prepare(n+1);
        if(n===7)this.prepare(9);
      }
    }
    if(!this.promised&&this.promises.length)this.frames[this.frames.length-1]!.log.push('临行约定 · 沿用原计划，未触发改动');
    return {win:!this.stop,why:this.why,stop:this.stop,cards:this.cards,risk:this.risk,haz:this.haz,turn:this.turn,
      frames:this.frames,seed:this.seed,returned:this.returned,bonus:this.bonus,tied:this.tied,forgone:this.forgone};
  }
}
export function duoRun(G:Game,s:Character,o:Options,rounds?:RoundEvent[]){return new DuoRun(G,s,o,rounds).run()}
