import {robeHit,type Divinity} from './divinity';

// Persist only encounter counters. No time, animation state or extra RNG.
interface Seals {
  ice?:number; frost?:boolean; embers?:number; lamp?:number; stored?:number;
  wind?:boolean; hoof?:number; calm?:boolean; shadows?:number; art?:number;
  broken?:number; shelter?:number;
}
interface Boss {
  z:number; turn:number; enemy:number; ward?:number; rage?:boolean; inferno:Seals;
}
interface Sign {z:number; fx:'ready'|'break'|'hit'; n:number; label:string}
interface Cast {damage:number; stun:boolean; id?:number}
interface Exchange {inferno?:Sign; boost:number; field:number; higherOnly:boolean}
export const inferno=[
  ['双狼夹击','第一、三回合，狼影随狼王夹击。压低狼王气血，可逐只驱散狼影。'],
  ['冰鳞碎爆','寒潭蟒入场和凝冰时覆鳞。两回合内未击破冰盾，下一回合碎冰将袭来。'],
  ['地火余烬','焚爪点燃地面，余火持续两回合。打断焚爪可阻止点火。'],
  ['鬼灯借魂','半血时魂灯暂存两次行动的部分伤害。定身可碎灯，追回暂存伤害。'],
  ['伏虎蓄势','啸月前一爪若伤及气血，啸月更强。护盾挡尽前爪可阻止蓄势。'],
  ['踏云逐电','每第三次出手附带雷霆追击。定身可推迟追击，蹄印不会消失。'],
  ['负碑镇泽','护体后下一回合若仍有余盾，玄武将发动碑击。破盾或定身可化解。'],
  ['星海倒灌','星潮逐浪增强。打断星海鲸吞可以削弱下一波潮水。'],
  ['双生狐影','狐影护住本体。轮换两门不同的功法可照破双影，残影会扑向你。'],
  ['九天雷劫','第八至十二回合，狂暴的雷龙引动天雷。压低龙血破印可抵雷，定身仍可打断本体招式。']
] as const;

const openingIce=.30;
const soulCap=.15;
const bounds:Record<string,number|boolean>[]=[
  {},{ice:1e12,frost:true},{embers:2},{lamp:2,stored:1e12},{wind:true},
  {hoof:2},{},{calm:true},{shadows:2,art:24},{broken:3,shelter:3}
];
export function validInferno(b:Boss,boss:boolean,max:number){
  const a=b.inferno;
  if(!a||Array.isArray(a)||typeof a!=='object')return false;
  const allowed=boss?bounds[b.z]:undefined;
  for(const [key,v] of Object.entries(a)){
    const cap=allowed?.[key];
    if(typeof cap==='boolean'?typeof v!=='boolean':
       typeof cap!=='number'||!Number.isSafeInteger(v)||v<0||v>cap)return false;
  }
  return (a.ice===undefined||b.turn===1&&a.ice<=Math.round(max*openingIce))&&
    (a.stored??0)<=Math.round(max*soulCap)&&(a.shelter??0)<=(a.broken??0);
}

// The opening ward is separate from the existing two-turn tactic in saves.
// Expose it to the normal shield-breaking skills only during the exchange.
export function openIce(b:Boss,max:number){
  if(b.turn===1)b.ward=Math.round(max*openingIce);
  else if(b.inferno.ice)b.ward=b.inferno.ice;
  delete b.inferno.ice;
}
function show(x:Exchange,z:number,fx:Sign['fx'],label:string,n=1){
  x.inferno={z,fx,n,label};
}
export function infernoCast(b:Boss,max:number,cast:Cast){
  const {z,turn:t,inferno:a}=b;
  const x:Exchange={boost:0,field:0,higherOnly:false};
  if(z===3&&b.rage){
    // Half health reached by a counter also arms the lamp for the next action.
    if(a.lamp===undefined){a.lamp=2;a.stored=0}
    if(a.lamp){
      if(cast.stun){
        cast.damage+=a.stored??0;
        a.lamp=0;
        show(x,z,'break','魂灯破碎',0);
      }else{
        const held=a.stored??0;
        const lost=Math.min(Math.round(cast.damage*.40),Math.round(max*soulCap)-held);
        cast.damage-=lost;a.stored=held+lost;a.lamp--;
        show(x,z,'hit','鬼灯借魂',a.lamp);
      }
      if(!a.lamp)delete a.stored;
    }
  }
  if(z===8){
    if(t===1)a.shadows=2;
    if(a.shadows){
      if(cast.id!=null&&cast.id!==a.art){
        a.art=cast.id;a.shadows--;
        show(x,z,'break',a.shadows?'照破狐影':'双影尽散',a.shadows);
      }else if(t===1)show(x,z,'ready','双生狐影',2);
      cast.damage=Math.round(cast.damage*(100-5*a.shadows)/100);
    }
  }
  return x;
}

// Called after the hero's hit and before the old shield expires or is refreshed.
// boost changes only the boss's attack. Independent hazards use field instead.
export function infernoReply(x:Exchange,b:Boss,max:number,hp:number,atk:number,stun:boolean){
  const {z,turn:t,inferno:a}=b;
  const heavy=t%4===2,tactic=t%4===0;
  switch(z){
    case 0:{
      if(t>3)break;
      const wolves=Number(b.enemy*10>max*7)+Number(b.enemy*10>max*4);
      if(t%2&&wolves&&!stun){x.boost=45*wolves;show(x,z,'hit','双狼夹击',wolves)}
      else if(t%2&&wolves&&stun)show(x,z,'break','扑击落空',wolves);
      break;
    }
    case 1:
      if(t===1)show(x,z,b.ward?'ready':'break',b.ward?'冰鳞覆身':'冰鳞已破');
      if(heavy){
        a.frost=!!b.ward;
        if(a.frost)show(x,z,'ready','碎冰将至');
        else if(b.ward===0)show(x,z,'break','冰鳞已破');
      }else if(t%4===3&&a.frost){
        delete a.frost;x.field=Math.round(hp*.10);show(x,z,'hit','冰鳞碎爆');
      }else if(tactic&&!stun)show(x,z,'ready','凝冰覆鳞');
      break;
    case 2:
      if(heavy&&!stun){a.embers=2;show(x,z,'ready','地火燃起',2)}
      else if(a.embers){x.field=Math.round(hp*.03);show(x,z,'hit','地火余烬',a.embers--)}
      else if(heavy)show(x,z,'break','焚爪受阻',0);
      break;
    case 3:
      if(b.rage&&a.lamp===undefined)show(x,z,'ready','魂灯点亮',2);
      break;
    case 4:
      if(heavy&&a.wind){
        if(!stun)x.boost=15;
        show(x,z,stun?'break':'hit',stun?'啸月受阻':'蓄势啸月');
        delete a.wind;
      }
      break;
    case 5:
      if(!stun){
        a.hoof=((a.hoof??0)+1)%3;
        if(!a.hoof){x.boost=25;show(x,z,'hit','踏云逐电',3)}
        else if(a.hoof===2)show(x,z,'ready','双印已明',2);
      }
      break;
    case 6:
      if(t%4===1&&t<32&&b.ward!==undefined){
        if(b.ward&&!stun){x.boost=t<20?30:15;show(x,z,'hit','负碑镇泽')}
        else show(x,z,'break','碑击化解',0);
      }else if(tactic&&!stun&&t<32)show(x,z,'ready','古碑升起');
      break;
    case 7:
      if(heavy){a.calm=stun;show(x,z,stun?'break':'ready',stun?'鲸吞受阻':'星潮将至',Math.min(3,(t+2)/4))}
      if(t%4===3){
        const waves=Math.min(3,(t+1)/4)-Number(!!a.calm);
        delete a.calm;
        x.field=Math.round(hp*.04*waves);
        show(x,z,waves?'hit':'break',waves?'星海倒灌':'潮平',waves);
      }
      break;
    case 8:
      if(t%4===3&&a.shadows){
        x.field=Math.round(atk*.25*a.shadows);
        show(x,z,'hit','残影扑袭',a.shadows);a.shadows=0;
      }
      if(tactic&&!stun){a.shadows=2;delete a.art;show(x,z,'ready','双生狐影',2)}
      break;
    case 9:{
      const count=Math.floor((max-b.enemy)*4/max);
      if(count>(a.broken??0)){
        a.shelter=(a.shelter??0)+count-(a.broken??0);a.broken=count;
        show(x,z,'break','雷印破碎',a.shelter);
      }
      if(t===7&&!x.inferno)show(x,z,'ready','劫云汇聚',a.shelter??0);
      if(b.rage&&t>=8&&t<=12){
        if(a.shelter){a.shelter--;show(x,z,'break','破印抵雷',a.shelter)}
        else{x.field=Math.round(hp*.65);x.higherOnly=true;show(x,z,'hit','九天雷劫')}
      }
      break;
    }
  }
}
export function infernoHit(x:Exchange,normal:number,guard:number,hp:number,d?:Divinity){
  if(!x.field)return normal;
  const field=Math.max(1,Math.round(robeHit(d,x.field*guard,hp)));
  return x.higherOnly?Math.max(normal,field):normal+field;
}
export function infernoAfter(x:Exchange,b:Boss,hit:number,stun:boolean){
  if(b.z===4&&b.turn%4===1){
    b.inferno.wind=!stun&&hit>0;
    if(b.inferno.wind)show(x,b.z,'ready','伏虎蓄势');
    else show(x,b.z,'break','蓄势受阻',0);
  }
  return x.inferno;
}
