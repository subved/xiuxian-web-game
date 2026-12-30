import type {Cast,Defense,Magic,Match,Unit} from '../affinity/model';
import {roster} from '../affinity/roster';
import {expeditionScene,heal,hit,receive,rescueHero,snapshot} from './round';
import {createMatch,openRaid,advanceRaid} from '../affinity/raids';
import {raidBoss} from './raid';
import {voyageKind,duoStats,duoBosses,hiddenNames,hazards,family,detourEnemy} from './duo-catalog';
import type {DuoRun} from './duo';

type Sources=Cast&{petRaw?:number;toxin?:number;directRaw?:number;burnRaw?:number};
const {round}=Math;
const frac=(v:Unit)=>v.hp/v.max;
const label=(v:Unit)=>v.id<0?'主角':roster[v.id]!.name;
const escorts=[0,1,3,8,11,14,15,16,19];
const warns=[[4],[5],[],[6],[2,9],[8],[3],[2,5,7],[],[3,6,9]];
const signatures=['崩桥碎石','寒镜映霜','赤炉飞焰','逆渡夜河','天门落戟','云海翻涌','泽底惊潮','陨星沉海','百灯齐燃','天雷贯鼓'];

// One scene per fight. Only current HP and the explicit journey flags in
// DuoRun survive between scenes. The same native ledger resolves skills,
// cooldowns, basic attacks, control, passives, reflection and resurrection.
export class DuoScene {
  readonly m:Match&{[expeditionScene]:DuoScene};
  readonly z:number;
  readonly def:number;
  readonly h:Unit;
  readonly b:Unit;
  readonly name:string;
  readonly expedition:boolean;
  readonly firePair:boolean;
  readonly petPair:boolean;
  readonly used=new Set<number>();
  readonly hits:number[];
  readonly spring=new Set<Unit>();
  hist:ReturnType<typeof snapshot>;
  warn=false;reserve=false;taken=1;
  private defense?:Defense;
  private aura=0;
  private basic=false;
  private follow=false;
  private cover=0;
  private normal=0;
  private dual=0;
  private chords=0;
  private pets=0;
  private dots=0;
  private chain=0;
  private crack=0;
  private rip=false;
  private counter=false;
  private fire=false;
  private tox=false;
  private gate=false;
  private miss=false;
  private prev=false;
  private cured=false;
  private cloud=false;
  private earlyShield=false;
  private earlyHeal=false;
  private heroCast=false;
  private mirrorCasts=0;
  private unsealedAt=0;
  private marked?:Unit;
  private reduced?:{v:Unit;t:number};
  constructor(public r:DuoRun,public n:number,public a:Unit[],magic:Magic,pair:number,log:string[]){
    this.hits=a.map(()=>0);
    this.z=r.z;this.h=a[0]!;this.b=a[1]??this.h;
    this.expedition=r.mode==='expedition'&&!r.detour;
    const base=duoStats(r.frozen.base,r.z,n,r.risk,r.mode,r.tier,r.detour);
    this.def=base.def;
    const match=createMatch(r.s,voyageKind,r.z,a,magic,pair);
    openRaid(r.G,r.s,match,raidBoss(voyageKind,r.z)!);
    this.m=Object.assign(match,base,{[expeditionScene]:this,logs:log.reverse(),artifact:magic.kit?.artifact??-1,art:-1,mastery:0});
    this.hist=snapshot(this.m,undefined);
    this.firePair=r.cards.filter(v=>family(v)===4).length>=2;
    this.petPair=r.cards.filter(v=>family(v)===6).length>=2;
    this.name=r.detour?detourEnemy(r.G,r.z,r.detour,n,r.o.variant??0).name:
      this.expedition?({1:'观潮前哨',3:r.risk?'险滩夺弩':'浅滩渡河',5:'拦路将',7:'断索 · '+hazards[r.haz],10:duoBosses[r.z]!.name} as Record<number,string>)[n]!:
      r.mode==='escort'?(n===1?r.o.id===20?'拦桥猿':r.o.id===11?'噬墨灯':'逐星鳐':(['逆水','守渡','送灯'][r.o.route??0]+' · '+(n===2?'夜航':'归渡'))):hiddenNames[r.z]!;
  }
  private log(s:string){this.m.logs.unshift(s)}
  private all(f:(v:Unit)=>void){for(const v of this.a)if(v.hp>0)f(v)}
  fallen(){return this.a.some(v=>v.hp<=0)}
  private low(){return frac(this.h)<=frac(this.b)?this.h:this.b}
  private other(v:Unit){return v===this.h?this.b:this.h}
  has(id:number){return this.r.cards.includes(id)}
  private once(key:number){
    if(this.used.has(key))return false;
    this.used.add(key);return true;
  }
  private extra(u:Unit,k:number,skill:string){
    if(!this.m.hp||!u.hp||this.follow)return;
    const start=this.m.hp+this.m.shield;
    this.follow=true;
    hit(this.m,u,Math.max(1,u.atk*k-this.def),this.hist);
    this.follow=false;
    this.log(skill+' · '+label(u)+'追击 '+(start-this.m.hp-this.m.shield));
  }
  native(v:Unit,x:number){
    v.guard+=x;
    if(v===this.h&&x&&this.m.turn<=2)this.earlyShield=true;
    if(this.has(9))this.other(v).guard+=round(x/2);
  }
  private guard(v:Unit,k:number){v.guard+=round(v.max*k)}
  private heal(v:Unit,k:number){if(v.hp)heal(this.m,v,v,k*v.max,false)}
  onHeal(v:Unit,x:number){
    if(v===this.marked&&this.m.turn>=4)this.cured=true;
    if(this.m.turn<=2)this.earlyHeal=true;
    if(this.has(14)&&this.other(v).hp&&this.once(14))heal(this.m,v,this.other(v),x/2,false);
  }
  covered(v:Unit,n:number){
    const {r,h,b}=this,need=round(n)-v.guard;
    if(this.expedition&&v===h&&this.basic&&escorts.includes(b.id)&&this.cover<2&&b.hp>round(b.max*.4)&&
      need>0&&h.hp-need<=round(h.max*.5)){
      this.cover++;
      const fee=round(b.max*.1),block=Math.min(round(n),round(h.max*.2));
      b.hp-=fee;
      this.log('掠阵 · '+label(b)+'消耗 '+fee+'，为主角格挡 '+block);
      return Math.max(0,n-block);
    }
    if(this.expedition&&v===b&&!r.returned&&need>=v.hp&&h.hp>round(h.max*.2)){
      r.returned=true;
      const fee=round(h.max*.2);h.hp-=fee;
      this.log('回护 · 主角付出 '+fee+'，为'+label(b)+'挡下 '+need);
      return v.guard;
    }
    if(round(n)>=v.hp+v.guard&&this.has(38)&&this.once(38)){
      this.log('孤城灯火');this.guard(v,.25);this.guard(this.other(v),.1);
    }
    return n;
  }
  shatter(){
    if(this.follow)return;
    if(this.has(30)&&this.once(30))this.extra(this.b,4,'破阵追击');
  }
  private shield(k:number){
    if(!this.gate){
      this.gate=true;
      if(this.has(40)&&this.once(40)){k=0;this.log('开天 · 消去首盾')}
      if(this.has(29)){k*=.25;this.all(v=>this.guard(v,.15));this.log('裂甲 · 双人得盾')}
    }
    const value=round(this.m.max*k);
    this.m.shield+=value;
    this.log('敌方加盾 '+value);
  }
  combo(){
    this.chords++;
    if(this.chords===1&&this.has(7))this.all(v=>this.guard(v,.15));
    if(this.chords<=2&&this.has(8))this.extra(this.h,1.5,'余音');
  }
  attack(def:Defense|undefined,stop:boolean,aura:number){
    this.defense=def;this.aura=aura;
    if(stop){this.log('封招 · 敌方未能出手');return}
    const {m,r,n}=this,t=m.turn;
    // The enemy spends its own action on a special move, so normal speed,
    // sealing, protection and retaliation rules still apply.
    if(r.detour==='hunt'&&t%3===2){
      switch(r.o.variant){
        case 0:this.strike(this.low(),1.2,false,'穿林突袭');break;
        case 1:this.strike(this.b,1.3,false,'掠影');break;
        case 2:this.wave(.065,'震地');break;
        default:this.strike(this.h,1.5,false,'裂牙');
      }
    }else if(r.detour==='surge'&&t===2){
      if(n===3)this.wave(.09,'群妖齐啸');
      else this.strike(n===1?this.h:this.b,1.25,false,n===1?'冲阵':'绕袭');
    }else if(r.detour==='grotto'&&n===2&&t%3===0)this.wave(.08,'泉涌');
    else if(r.detour==='mutant'&&n===2&&t%3===1||this.unsealedAt&&t===this.unsealedAt+1){
      const move=signatures[r.z]!;
      if(r.z%3===0)this.wave(.10,move);
      else if(r.z%3===1)this.strike(this.low(),1.28,false,move);
      else this.all(v=>this.strike(v,.95,false,move));
    }else if(this.expedition&&r.tier>=1&&n===5&&t===2)this.strike(this.h,1.15,false,'精英 · 破阵');
    else if(this.expedition&&r.tier>=2&&n===10&&t===3)this.strike(this.b,1.15,false,'合围 · 断援');
    else this.strike(this.h,1,false,'普攻',true);
  }
  // Captured before/after the regular speed order, including fully blocked waves.
  impact='';
  targets=0;
  private strike(v:Unit,k:number,fixed:boolean,text:string,basic=false){
    const {m,h,r}=this,t=m.turn;
    if(!v.hp||!m.hp)return;
    this.impact=text;this.targets|=1<<this.a.indexOf(v);
    const block=v===h?(this.defense?.guard??1):1-this.hist[1]!.protect;
    const reduction=(t===3&&this.has(31)?.2:0)+(this.reduced?.v===v&&this.reduced.t===t?.3:0);
    const base=fixed?k*v.max:Math.max(1,m.power*k*(m.weaken?.77:1)*(1-this.aura)-v.def);
    this.basic=basic;
    const shield=v.guard,loss=receive(m,v,t,base*block*(1-reduction),!fixed,false);
    this.basic=false;
    this.log(text+' · '+label(v)+(loss?' −'+loss:' 格挡'));
    if(!v.hp&&v===h)rescueHero(m,v,this.hist);
    if(!v.hp&&this.has(22)&&!r.saved&&t>=7){
      r.saved=true;v.hp=round(.3*v.max);this.log('浴火重生 · '+label(v));
    }
    if(!v.hp)return;
    if(shield>0&&!v.guard&&this.has(10)&&!this.rip){this.rip=true;this.extra(v,1,'碎盾回击')}
    if(loss){
      if(this.has(12)&&frac(v)<.3&&this.once(12))this.guard(v,.15);
      if(this.has(16)&&frac(v)<.4&&!this.spring.has(v)){this.spring.add(v);this.heal(v,.1)}
      if(this.has(23)&&frac(v)<.5&&this.once(23))this.reduced={v,t:t+1};
      if(!fixed&&m.hp){
        const back=v===h?(this.defense?.thorns??0)+round(loss*(this.defense?.reflect??0)):round(loss*this.hist[1]!.reflect);
        if(back)hit(m,v,back,this.hist);
      }
      if(!fixed&&this.has(32)&&!this.counter){this.counter=true;this.extra(v,.8,'以守为攻')}
    }
  }
  dot(fire:boolean,tox:boolean){
    this.fire||=fire;this.tox||=tox;
    if(++this.dots<=2&&this.has(20))this.heal(this.low(),.1);
  }
  modify(i:number,cast:boolean,damage:number,c:Sources|undefined,burn:number){
    let x=0;
    if(!cast){if(this.has(1))x+=.5;if(this.has(4)&&this.m.hp<this.m.max*.3)x+=.8}
    if(this.has(21)&&frac(this.a[i]!)<.3)x++;
    const fire=i?burn:c?.burnRaw??0,poison=i?0:c?.toxin??0;
    const direct=i?damage-fire:c?.directRaw??0;
    if(fire||poison){
      this.dot(fire>0,poison>0);
      if(this.has(18))damage+=(fire+poison)*.5;
    }
    if(!i&&this.has(25))damage+=c?.petRaw??0;
    return damage+x*direct;
  }
  after(i:number,cast:boolean,c:Sources|undefined,dealt:number){
    const v=this.a[i]!;
    if(!cast&&(i||!c?.notes.length))this.log(label(v)+' · 普攻'+(!i&&c?.critical?'暴击':'')+' '+dealt);
    if(cast){
      if(!i){
        this.heroCast=true;
        if(this.m.turn>3)this.mirrorCasts++;
      }
    }else{
      this.normal++;this.hits[i]!++;
      if(this.has(2)&&this.hits[i]===1){this.guard(v,.1);this.extra(v,3,'先声夺人')}
      if(this.has(3)&&[3,6,9].includes(this.normal))this.extra(v,1.5,'三叠浪');
      if(this.has(33)&&this.hits[i]!<=2)this.extra(v,1.5,'万剑同归');
      if(this.has(24)&&frac(this.other(v))<.4&&this.once(24))this.extra(v,2,'破釜');
    }
    if(i||!c?.petRaw)return;
    this.pets++;
    if(this.petPair){
      this.r.relay=true;
      if(this.n===10&&this.pets===1){
        this.guard(this.low(),.05);this.log('御灵护渡 · 协战护住低血者');
        if(this.z===8)this.all(u=>this.guard(u,.1));
      }
      if(this.n===10&&this.pets===2){
        if(this.z===8){
          this.extra(this.b,1,'青丘护渡');this.all(u=>this.heal(u,.1));
          this.log('青丘护渡 · 各回10%气血');
        }else this.extra(this.h,1,'御灵护渡');
      }
    }
    if(this.has(26)&&this.pets<=2){this.guard(this.low(),.1);this.guard(this.other(this.low()),.05)}
    if(this.has(27)&&this.pets===1)this.all(u=>this.heal(u,.1));
    if(this.has(28)&&this.pets===2)this.extra(this.h,3,'逐影');
    if(this.has(39)&&this.pets<=3)this.extra(this.h,1.5,'万灵来朝');
  }
  private wave(k:number,text:string){this.all(v=>this.strike(v,k,true,text))}
  private recover(k:number){
    const m=this.m,amount=Math.min(m.max-m.hp,round(m.max*k));
    if(!amount)return;
    m.hp+=amount;
    this.log('敌方回复 '+amount);
  }
  private open(){
    const {r,n}=this;
    if(r.detour){
      if(r.detour==='hunt')this.log('寻踪 · '+this.name+'现身');
      if(r.detour==='surge'){
        this.log('妖兽暴动 · 第'+n+'波');
        this.shield(.1);
      }
      if(r.detour==='grotto'&&n===2){
        this.log('过泉 · 各回复20%气血');
        this.all(v=>this.heal(v,.2));
      }
      if(r.detour==='mutant'){
        if(n===1)this.shield(.15);
        else this.log('真形显露 · '+signatures[r.z]);
      }
      return;
    }
    if(!this.expedition){
      if(r.mode!=='escort'&&r.z===4)this.shield(.2);
      return;
    }
    if(r.tier>=1&&n===3){this.log('精英 · 铁甲');this.shield(.12)}
    if(r.tier>=2&&n===5)this.log('精英 · 连弩，第二轮前未破盾将齐射');
    if(r.tier>=2&&n===10)this.log('合围 · 第三轮断援');
    if(r.tier===3&&n===10)this.log('炼狱 · 半血显露真形');
    if(n===7&&!r.risk){this.all(v=>this.guard(v,.1));this.log('护船盾 · 各得10%盾')}
    if(this.has(11))this.all(v=>this.guard(v,.1));
    if(n===7&&r.haz===2)this.shield(.4);
    if(n===5||n===10&&r.z===4)this.shield(.25);
    if(n===10&&r.risk)this.all(v=>this.extra(v,r.haz===2?6.5:4.5,'夺弩齐射'));
    if(n===7&&this.petPair&&r.relay){
      this.guard(this.low(),.1);this.log('御灵护渡 · 断索前架盾');
    }
  }
  beforeTurn(t:number,history:ReturnType<typeof snapshot>){
    this.impact='';this.targets=0;
    if(t===1)this.open();
    this.rip=this.counter=this.fire=this.tox=false;
    if(!this.m.hp)return;

    const {n,r,m}=this;
    this.warn=n===10&&(warns[this.z]!.includes(t)||r.tier>=2&&t===3||!!this.unsealedAt&&t===this.unsealedAt+1)
      ||n===5&&r.tier>=1&&t===2
      ||r.detour==='hunt'&&t%3===2||r.detour==='surge'&&t===2
      ||r.detour==='grotto'&&n===2&&t%3===0||r.detour==='mutant'&&n===2&&t%3===1;
    this.reserve=n===10&&r.hold===t;
    if(this.reserve)this.log('留招 · 本轮双人普攻');
    (m.magic as Magic&{reserve?:boolean}).reserve=this.reserve;
    this.taken=this.cloud&&t<=7?.7:!r.detour&&!this.expedition&&r.mode!=='escort'&&this.z===5&&t>=9&&t<=11?.8:1;
    this.defense=undefined;this.aura=0;
    if(t===4&&this.has(15))this.heal(this.low(),.2);
    if((t===1||t===3)&&this.has(35)){this.all(v=>this.guard(v,.15));this.log('万竹同荫')}
    if((t===2||t===4)&&this.has(36)){this.all(v=>this.heal(v,.15));this.log('春归')}
    this.hist=Object.assign(history,snapshot(m,undefined));
    if(!this.expedition)return;
    if(n===3&&t===1&&r.risk)this.wave(.3,'险滩浪击');
    if(n!==7)return;
    if(t===1&&r.rope)this.strike(this.h,r.rope/100,true,'断索');
    if(this.fallen()||!m.hp)return;
    if(r.haz===0&&t<=2)this.wave(.3,'洪峰');
    if(r.haz===1&&t===2)this.wave(.5,'逆风');
    if(r.haz===2&&t===1)this.wave(.2,'石闸');
    if(r.haz===0&&t===1&&r.risk)this.shield(.2);
  }
  private shortTurn(t:number){
    const {n,r,z,m,h}=this;
    if(r.mode==='escort'){
      if(n===1){
        if(r.o.id===20&&t===4)this.shield(.15);
        if(r.o.id===11&&t===4&&!this.fire&&!this.tox)this.recover(.1);
        if(r.o.id===17&&t===3)this.wave(.1,'浪击');
      }else if(r.o.route===0&&n===3&&t===3)this.wave(.2,'洪峰');
      else if(r.o.route===1){
        if(n===2&&t===3)this.wave(.15,'浪击');
        if(n===3&&t===4)this.shield(.2);
      }else if(r.o.route===2&&n===2&&(t===3||t===6))this.wave(.1,'灯火');
      return;
    }
    switch(z){
      case 0:
        if(t===4&&this.hits[0]!<2)this.shield(.15);
        if(r.mode==='hidden'&&t===6)this.wave(.2,'山魈捶地');
        break;
      case 1:
        if(t===3)this.shield(.15);
        if(m.shield&&this.mirrorCasts>=2){m.shield=0;this.log('双咒破镜')}
        break;
      case 2:if(t===6&&!this.fire&&!this.tox)this.recover(.1);break;
      case 3:if(t===5&&!this.earlyHeal)this.strike(h,.15,true,'抹名');break;
      case 4:if(t===5&&m.shield)this.strike(h,1,false,'金猊追击');break;
      case 5:if(t===8)this.log('吞笺 · 随后三轮减伤20%');break;
      case 6:if(t===4||t===8)this.strike(h,.1,true,'潮水');break;
      case 7:if(t===6&&(!this.hits[0]||!this.heroCast))this.recover(.1);break;
      case 8:
        if(t<=2&&h.guard)this.earlyShield=true;
        if(t===5&&!this.earlyShield)this.strike(h,1.2,false,'窃火');
        break;
      case 9:if([3,6,9].includes(t))this.strike(h,t/60,true,'雷击');break;
    }
  }
  private finalTurn(t:number,both:boolean){
    const {m,h,b,z}=this;
    if(this.has(40)&&!this.gate&&t===4&&this.once(40))this.extra(h,2.5,'开天');
    if(this.firePair){
      this.chain=this.fire||this.tox?this.chain+1:0;
      if(this.chain>=3&&this.once(41))this.extra(h,z===2?6.5:1.5,z===2?'地火引燃':'焰毒蓄火');
    }
    if(!m.hp)return;
    switch(z){
      case 0:
        if(t===2&&!this.hits.every(Boolean))this.shield(.2);
        if(t===4&&m.shield)this.strike(h,1.5,false,'断桥追击');
        break;
      case 1:
        if(t===2||t===4){this.log('霜潭镜盾');this.shield(t===2?.1:.15)}
        if(t===5){
          if(m.shield>round(.05*m.max))this.wave(.2,'霜击');else this.log('镜盾已弱 · 避开霜击');
        }
        break;
      case 2:if((t===4||t===8)&&!this.fire&&!this.tox)this.recover(.1);break;
      case 3:
        if(t===3){this.marked=this.low();this.log('夜河印 · '+label(this.marked))}
        if(t===6&&this.marked&&!this.cured)this.strike(this.marked,.25,true,'夜河渡厄');
        break;
      case 4:if((t===2||t===9)&&m.shield)this.strike(b,1.5,false,'执戟追击');break;
      case 5:
        if(t===4&&!both&&!this.prev){this.cloud=true;this.log('云幕 · 随后三轮减伤30%')}
        if(t===8)this.wave(.1,'天风');
        break;
      case 6:
        if(t===3)this.wave(.2,'镇潮');
        if(t===6&&!this.fire&&!this.tox)this.recover(.15);
        break;
      case 7:
        if(t===2||t===5){
          const v=t===2?h:b,shield=v.guard;
          this.strike(v,.15,true,'沉星');
          if(!shield||!v.guard)this.crack++;
        }
        if(t===7&&this.crack===2)this.strike(this.low(),1.5,false,'鲲影追击');
        break;
      case 8:
        if(t===3&&!both&&!(this.pets&&this.a.some(v=>v.guard)))this.shield(.2);
        if(t===6&&m.shield)this.recover(.1);
        break;
      case 9:if([3,6,9].includes(t))this.wave((1+t/3-(this.prev?1:0))*.05,'雷鼓');break;
    }
    this.prev=both;
  }
  private end(t:number){
    const {m,r,n,h,b}=this;
    if(r.detour)return;
    if(!this.expedition){this.shortTurn(t);return}
    const both=this.hist.every(x=>x.cast);
    if(both){
      this.dual++;
      if(this.has(5)){
        this.extra(h,1,'并肩');
        if(this.dual===1){m.charge=Math.min(3,m.charge+1);this.all(v=>this.guard(v,.1))}
      }
      if(this.dual<=2&&this.has(34))this.all(v=>this.extra(v,1.5,'日月交辉'));
    }
    if(this.has(6)&&this.hist[0]!.cast!==this.hist[1]!.cast)this.extra(b,1.5,'一唱一和');
    if(this.has(17)&&t<=4&&m.hp){
      this.dot(true,false);hit(m,h,h.atk*(this.has(18)?1.5:1)*.75,this.hist);this.log('余烬 · 灼烧');
    }
    if(this.has(37)&&t<=6&&m.hp){
      this.dot(true,false);hit(m,b,b.atk*(this.has(18)?1.2:.8),this.hist);this.log('赤焰长明');
    }
    if(this.has(19)&&this.fire&&this.tox)this.extra(b,1.5,'双生藤');
    if(!m.hp)return;
    if(n===3&&t===1&&m.hp>round(m.max*.3)){
      r.chase=true;this.log('追旗已挂 · 拦路将首轮末将有援箭');
    }
    if(n===5&&t===1&&r.chase)this.strike(h,.25,true,'追兵箭');
    if(n===5&&t===2&&m.hp>round(m.max*.3)&&!this.fire&&!this.tox){
      this.miss=true;this.wave(.25,'失票冲击');this.log('断索伤害提高10个百分点');
    }
    if(n===7&&r.haz===2&&t===2&&m.shield)this.wave(.35,'石闸反震');
    if(n===5&&r.tier>=2&&t===2&&m.shield)this.wave(.07,'连弩齐射');
    if(n===10){
      this.finalTurn(t,both);
      if(r.tier===3&&!this.unsealedAt&&m.hp>0&&m.hp*2<=m.max&&!this.fallen()&&t<m.cap){
        this.unsealedAt=t;
        this.shield(.06);
        this.log('真形显露 · 下轮发动'+signatures[r.z]);
      }
    }
  }
  private finish(win:boolean){
    const {r,m,n}=this;
    r.turn=m.turn;
    if(!win){
      r.stop=n;r.why=!this.h.hp?'主角倒下':!this.b.hp?'道友倒下':'超过回合上限';
      this.log(r.why);return;
    }
    if(this.has(13)){this.all(v=>this.heal(v,.1));this.log('甘露 · 各回10%气血')}
    if(!this.expedition)return;
    if(n===1){r.tickets=2;this.log('得到2票 · 第七站'+hazards[r.haz])}
    if(n===3&&r.risk){r.tickets++;this.log('夺弩成功 · 得到1票')}
    if(n===5&&!this.miss){r.tickets++;r.bonus=true;this.log('拦路将试炼通过 · 得到1票')}
    if(n===7)r.low7=frac(this.low());
  }
  afterTurn(t:number){
    this.impact='';this.targets=0;
    if(this.m.hp&&!this.fallen())this.end(t);
  }
  fight(){
    const {r,m,n}=this;
    advanceRaid(r.G,r.s,m,{
      drain:true,capture:!!r.rounds,
      settle:()=>{
        const won=!this.fallen()&&!m.hp;
        m.status=won?1:2;
        this.finish(won);
      },
      publish:event=>{
        if(r.rounds)r.rounds[r.frames.length]=event;
        r.hp=this.a.map(v=>v.hp);
        r.frame(n,this.unsealedAt?'真形 · '+this.name:this.name,m.logs.splice(0).reverse(),[],m,this.hist.map(x=>x.cast));
      }
    });
  }
}
