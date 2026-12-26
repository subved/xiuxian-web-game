import {legacyBalance,legacyParty,legacyOptional,type Match,type Unit} from '../affinity/model';
import {roster} from '../affinity/roster';

// Legend is a snapshot taken at the start of a new world battle. Old fights
// (including already-paid retries and paused trials) keep the old rotation.
// Only the three bounded counters survive a save. An action is ephemeral.
const turtle=(m?:Match)=>legacyParty(m)?{rage:122,base:128,shield:42}:{rage:120,base:130,shield:40};
const timeBonus=(m?:Match)=>legacyParty(m)?14:15;
const rootRates=[0,1,1.5,2.5] as const;
const rootPercent=(m:Match,n:number)=>legacyBalance(m)?n*8/10:rootRates[n]!;
const soulPercent=(m?:Match)=>legacyBalance(m)?1.8:2;
export const howlBonus=(m?:Match)=>legacyOptional(m)?18:20;
export const rootStrike=(m?:Match)=>legacyOptional(m)?26:25;
export const rootExposure=(m?:Match)=>legacyOptional(m)?12:10;
const descriptions:Record<number,string>={
  1:'魔蛟每三轮冰封。凝冰后攻击本体累计六击可免当轮寒潮冰封，施法计两击。',
  2:'半血后出手燃一羽，封招、打断或抵消天威熄一羽。两成血涅槃，每羽回血 10%。',
  4:'每四轮凝聚相当于气血上限 15% 的护盾。落山前破盾可使玄武失衡，气血降至 30% 时弃甲猛攻。',
  5:'每四轮冻结两人并偷走气势，两次行动内打断可夺回，否则加重一击。',
  6:'气血降至 70% 和 35% 时唤出阴阳双鳞。天龙第二次出手前，普攻和招式各命中一次可压制龙息。'
};
export function worldGuide(id:number,m?:Match){
  if(id===8)return '狼啸后两次攻击威力 +'+howlBonus(m)+'%。撕咬、扑杀后追猎伤者。下次出手前有效治疗或留盾可挡追猎。';
  if(id===0)return '每四轮生出三条树根，'+(legacyBalance(m)?'每条每轮回复 0.8%':
    '剩 1 / 2 / 3 根时每轮合计回复 '+rootRates.slice(1).join('% / ')+'%')+' 气血。'+
    '有树根时，每次出手对全队额外造成攻击的 '+rootStrike(m)+'% 伤害。道友「先清小怪」可逐条断根，清光后本体多受 '+rootExposure(m)+'% 伤害。';
  if(id===3)return '三轮一次引魂，亡魂归位回复 '+soulPercent(m)+'% 气血。两次行动内封招、打断绝招或抵消天威可驱散。三成血进入幽冥领域，双方损血。';
  if(id===4){
    const {rage,base,shield}=turtle(m);
    return descriptions[id]+'落山威力为 '+base+'% 加上 '+shield+'% × 余盾比例，弃甲后威力为 '+rage+'%。';
  }
  if(id===5)return descriptions[id]+'时轮崩解每点气势提高 '+timeBonus(m)+'% 威力。';
  return descriptions[id]??'';
}
const title=(name:string,hint:string,value:string,hot=false)=>({name,hint,value,hot});
const unitName=(u:Unit)=>u.id<0?'主角':roster[u.id]!.name;
export function worldTell(m:Match){
  const l=m.legend;
  if(!l||m.kind!==0)return title('','','');
  const n=l.stack;
  switch(m.target){
    case 8:return n?title('血迹追猎','下次扑击前治疗或留盾',unitName(m.team[n-1]!),true):
      title('狼群围猎','撕咬后护住伤者',m.bossState?.howl?'狼啸 '+m.bossState.howl+' 次':'寻踪');
    case 0:return n?title('盘根汲灵','每轮合计回复 '+rootPercent(m,n)+'% 气血',n+'/3 根',n===1):
      l.phase?title('根脉断绝','本体承伤提高 '+rootExposure(m)+'%','已断根'):title('根脉复苏','优先清怪可以断根','待生根');
    case 1:return l.phase?title('凝冰',n===6?'本次寒潮不再冰封':'招式计两击，六击破冰',n+'/6 击',true):
      title('玄海寒潮','凝冰后连击可破冰','第 '+(Math.floor(m.turn/3)+1)*3+' 轮');
    case 2:return l.phase===2?title(n?'浴火重生':'涅槃失败','涅槃只触发一次','回复 '+n*10+'%'):
      l.phase?title('三羽涅槃','打断或抵消天威可熄羽',n+'/3 羽 · 回 '+n*10+'%',n===3||m.hp*4<=m.max):
      title('三羽涅槃','半血开始聚火','未燃');
    case 3:return l.phase?title('幽冥领域','魔尊出手时双方损血','决战',true):
      n?title('亡魂归途','封招、打断或抵消天威',n+' 次后回魂',true):title('噬灵夺魄','每三轮引来亡魂','未引魂');
    case 4:return l.phase?title('弃甲狂攻','不再凝盾，攻击全体','狂暴',true):
      n?title(n===3?'落山在即':'负山蓄力',m.shield?'落山前破盾可止重击':'已破盾，落山时失衡',(4-n)+' 轮后落山',n===3):
      title('玄甲列阵','凝盾后蓄力三轮','待凝盾');
    case 5:return n?title('窃取光阴','打断可夺回气势 '+n,l.aux+' 次后释放',true):
      title('回溯天轮','每四轮偷走合击气势','第 '+(Math.floor(m.turn/4)+1)*4+' 轮');
    case 6:return l.aux?title('阴阳双鳞',['待普攻和招式','还需招式','还需普攻','双鳞已破'][n]!,l.aux+' 次后吐息',n!==3):
      title('混沌龙息','变相时唤出阴阳双鳞',['七成血变相','三成半血变相','万雷齐发'][l.phase]!);
    default:return title('','','');
  }
}

export function validWorldLegend(m:Match){
  const l=m.legend;
  if(!l||l.kind!==m.target||m.kind!==0||m.rules!==75||m.formation!==undefined||
    !m.moves||!m.bossState?.initiative||Array.isArray(l)||
    Object.keys(l).some(k=>!['kind','stack','phase','aux','half','omens'].includes(k)))return false;
  const {stack:n,phase:p,aux:a}=l;
  if(![n,p,a].every(i=>Number.isSafeInteger(i)&&i>=0)||!m.turn&&(n||p||a))return false;
  switch(m.target){
    case 8:return n<=m.team.length&&!p&&!a&&(!n||m.bleed?.slot===n-1);
    case 0:return p<=1&&!a&&n<=3&&(!n||p===1&&n===roots(m));
    case 1:return p<=1&&!a&&n<=6&&(p===1?(!!m.status||m.turn%3===2):n===0);
    case 2:return p<=2&&!a&&n<=3&&(!n||p>0)&&(p===2?m.phase===1:m.phase===0);
    case 3:return p<=1&&!a&&n<=2&&(!p||!n);
    case 4:return p<=1&&!a&&n<=3&&(!n||!p&&(!!m.status||n===m.turn%4));
    case 5:return !p&&n<=3&&a<=2&&!!n===!!a;
    case 6:return p<=2&&n<=3&&a<=2&&(!a?!n:p>0);
    default:return false;
  }
}

const rootHp=(m:Match)=>Math.round(m.max*.015);
const roots=(m:Match)=>Math.min(3,Math.ceil(m.minions/rootHp(m)));
type Log=(s:string)=>void;
export function syncRoots(m:Match,log:Log){
  const l=m.legend!,count=roots(m);
  if(l.stack===count)return;
  l.phase=1;
  log(count?(l.stack<count?'根脉复苏':'斩断树根')+' · 余 '+count+' 根':'根脉断绝 · 树皇承伤 +'+rootExposure(m)+'%');
  l.stack=count;
}
export function worldHit(m:Match,log:Log){
  const l=m.legend!;
  switch(m.target){
    case 0:syncRoots(m,log);break;
    case 2:
      if(l.phase===0&&m.hp*2<=m.max){l.phase=1;log('三羽涅槃 · 打断可熄羽')}
      if(l.phase===1&&m.hp*5<=m.max){
        l.phase=2;m.phase=1;
        m.hp+=Math.round(m.max*l.stack/10);
        log(l.stack?'朱雀涅槃 · '+l.stack+' 羽，回复 '+l.stack*10+'%':'涅槃失败 · 火羽尽灭');
      }
      break;
    case 3:
      if(!l.phase&&m.hp*10<=m.max*3){
        l.phase=1;l.stack=0;log('幽冥领域 · 引魂中止，出手时双方损血');
      }
      break;
    case 4:
      if(!l.phase&&m.hp*10<=m.max*3){
        l.phase=1;l.stack=0;m.shield=0;log('弃甲狂攻 · 玄武转攻全体');
      }
      break;
    case 6:{
      const p=m.hp*100<=m.max*35?2:m.hp*10<=m.max*7?1:0;
      if(p>l.phase){
        l.phase=p;l.stack=0;l.aux=2;log('阴阳双鳞 · 普攻与招式各命中一次可破');
      }
      break;
    }
  }
}
export function worldContact(m:Match,cast:boolean,log:Log){
  const l=m.legend!;
  if(m.target===1&&l.phase&&l.stack<6){
    l.stack=Math.min(6,l.stack+(cast?2:1));
    if(l.stack===6)log('凝冰破碎 · 本次寒潮不再冰封');
  }
  if(m.target===6&&l.aux&&l.stack<3){
    l.stack|=cast?2:1;
    if(l.stack===3)log('阴阳双鳞已破 · 龙息受制');
  }
}
export function liftMark(m:Match,target:Unit,log:Log){
  const l=m.legend!;
  if(l.stack&&m.team[l.stack-1]===target){
    l.stack=0;log('血迹已消 · '+unitName(target)+' 避开追猎');
  }
}
export interface WorldAction {
  name?:string;stalking?:number;stagger?:boolean;all?:boolean;frost?:boolean;realm?:boolean;scale:number;
}
// The existing charge/surge owns the action. A stagger cancels only the
// ordinary strike; queued threshold effects and their interrupts still resolve.
export function prepareWorld(m:Match,stopped:boolean,blocked:boolean,reserved:boolean,log:Log):WorldAction{
  const l=m.legend!,t=m.turn;
  const effect:WorldAction={scale:1};
  switch(m.target){
    case 8:
      if(l.stack){
        const v=m.team[l.stack-1]!;
        if(v.hp&&!stopped&&!v.guard){effect.stalking=l.stack-1;log('血迹追猎 · '+unitName(v)+' 额外受创')}
        else log('追猎落空 · '+unitName(v));
        l.stack=0;
      }
      break;
    case 0:
      if(!stopped){
        if(t%4===1)m.minions=3*rootHp(m);
        syncRoots(m,log);
        if(l.stack){
          const heal=legacyBalance(m)?m.max*.008*l.stack:m.max*rootPercent(m,l.stack)/100;
          m.hp=Math.min(m.max,m.hp+Math.round(heal));
        }
      }
      break;
    case 1:
      if(t%3===2&&!stopped){l.phase=1;l.stack=0;log('玄海凝冰 · 六击可破')}
      if(t%3===0){
        effect.frost=l.stack<6;
        if(!effect.frost)effect.scale=.9;
        l.phase=0;l.stack=0;
      }
      break;
    case 2:
      if(l.phase===1){
        const old=l.stack;
        l.stack=Math.min(3,Math.max(0,old+(blocked?-1:1)));
        if(l.stack!==old)log((blocked?'熄灭火羽':'点燃火羽')+' · '+l.stack+'/3');
      }
      break;
    case 3:
      if(l.phase){effect.realm=true;break}
      if(l.stack){
        if(blocked){l.stack=0;log('魂散 · 亡魂未能归位')}
        else if(!--l.stack){
          const percent=soulPercent(m);
          m.hp=Math.min(m.max,m.hp+Math.round(m.max*(percent/100)));
          log('亡魂归位 · 回复 '+percent+'% 气血');
        }
      }
      if(!stopped&&t%3===0){l.stack=2;log('引魂 · 两次行动后回复气血')}
      break;
    case 4:
      if(l.phase){effect.all=true;effect.scale=turtle(m).rage/100;effect.name='弃甲狂攻';break}
      l.stack=t%4;
      if(t%4===1&&!stopped){
        m.shield=Math.round(m.max*.15);effect.name='负山凝甲';
        log('负山凝甲 · 三轮后落山');
      }
      if(t%4===2&&!reserved){effect.stagger=true;effect.name='负山蓄势';if(!stopped)log('负山蓄势 · 本轮不攻击')}
      if(t%4===0){
        if(m.shield){
          const {base,shield}=turtle(m);
          effect.all=true;effect.scale=base/100+shield/100*Math.min(1,m.shield/Math.round(m.max*.15));effect.name='山岳倾覆';
          if(!stopped)log('山岳倾覆 · 余盾 '+m.shield+'，撞击全队');
        }else{
          effect.stagger=!reserved;effect.scale=0;effect.name='破甲失衡';
          if(!stopped)log('破甲失衡 · 落山中止'+(reserved?'，原绝招照常判定':''));
        }
      }
      break;
    case 5:
      if(l.stack){
        if(blocked){
          const prior=m.charge;
          m.charge=Math.min(3,m.charge+l.stack);
          log('夺回光阴 · 气势 +'+(m.charge-prior));
          l.aux=l.stack=0;
        }else if(!--l.aux){
          effect.scale=1+timeBonus(m)/100*l.stack;effect.name='时轮崩解';
          log('时轮崩解 · 消耗气势 '+l.stack+' 加重一击');l.stack=0;
        }
      }
      if(t%4===0&&!stopped&&m.charge){
        l.stack=m.charge;l.aux=2;log('窃取光阴 · 夺走 '+l.stack+' 点气势，两次行动内可夺回');
      }
      break;
    case 6:
      if(l.aux&&!--l.aux){
        if(l.stack===3||blocked){
          log('龙息消散 · '+(l.stack===3?'双鳞尽碎':'招式被打断'));effect.scale=.8;
        }else{
          effect.name='双鳞吐息';effect.all=true;effect.scale=1.2;log('双鳞吐息 · 鳞片未破，冲击全队');
        }
        l.stack=0;
      }
      break;
  }
  return effect;
}
