import {legacyBalance,legacyOptional,type Match,type Unit,type World} from '../affinity/model';
import {wholeRate,halfRate} from './rounding';
import {roster} from '../affinity/roster';

// A named variant shares the underlying spell's coefficients, cooldown and
// painting. The saved choice is the index within that character's own three.
type Spell = number | readonly [number,string];
type Skill = 0|1|2; // basic, signature, heritage
// A pair keeps the pre-128 and current values together. Previews use the latter.
type Rate = number | readonly [previous:number,current:number];
const percent=(rate:Rate,old=false)=>typeof rate==='number'?rate:rate[old?0:1];
type Bonus = {damage?:Rate;heal?:number;guard?:number;protect?:number;reflect?:Rate};
type Test = (m:Match,u:Unit,low:Unit,kind:Skill)=>boolean;
type Talent = {
  spells:readonly [Spell,Spell,Spell]; signatureCd:number;
  passive:string; when:string; test:Test; bonus:Bonus; mastery:Bonus;
};
function talent(spells:Talent['spells'],signatureCd:number,passive:string,when:string,
  test:Test,bonus:Bonus,mastery:Bonus):Talent {
  return {spells,signatureCd,passive,when,test,bonus,mastery};
}

// Stable roster IDs. The first ten are members of the five playable schools.
// Effects are local to a companion acting, so turn order never grants a second
// action and neither passives nor chance-to-cast checks consume the hero's RNG.
const talents:Talent[]=[
  talent([15,1,16],3,'雪照锋芒','敌方气血过半时',m=>m.hp*2>m.max,{damage:12},{damage:20}),
  talent([1,0,2],3,'酒酣剑意','每逢合击轮',m=>m.combo,{damage:25},{damage:[16,15],heal:2}),
  talent([3,17,18],3,'悬壶','出手时有队员气血不足一半',(_m,_u,v)=>v.hp*2<v.max,{heal:5},{heal:6,guard:4}),
  talent([4,5,17],4,'百草入骨','敌方中毒时',m=>m.poison>0,{damage:10},{damage:[18,20],heal:3}),
  talent([6,7,20],3,'红绫卸劲','自身气血不足一半时',(_m,u)=>u.hp*2<u.max,{protect:12},{reflect:35}),
  talent([19,8,20],3,'石心','自身有盾时',(_m,u)=>u.guard>0,{protect:8},{guard:6}),
  talent([10,11,21],3,'寒月','每逢常规群攻轮',m=>m.turn%3===0,{damage:[18,20]},{damage:[16,15],protect:8}),
  talent([9,11,22],3,'回潮','施放传承时',(_m,_u,_v,k)=>k===2,{guard:5},{guard:4,heal:3}),
  talent([13,14,24],4,'浴火','敌方正被灼烧时',m=>burning(m),{damage:10},{damage:20}),
  talent([12,23,14],3,'熔金','敌方有盾时',m=>m.shield>0,{damage:[24,25]},{damage:[17,15],guard:3}),

  talent([[15,'灵狐幻影'],[17,'青丘灵露'],[16,'九尾追魂']],3,'摄心','敌方虚弱时',
    m=>m.weaken>0,{damage:10},{damage:[18,20]}),
  talent([[0,'幽冥刺'],[11,'夜雨照魂'],[16,'百灯送夜']],3,'灯下无影','自身气血不足一半时',
    (_m,u)=>u.hp*2<u.max,{damage:15},{damage:[12,10],heal:4}),
  talent([[19,'聚宝灵阵'],[1,'万宝齐发'],[17,'金玉护心']],3,'珠联','自身有盾时',
    (_m,u)=>u.guard>0,{damage:[8,10]},{guard:5}),
  talent([[3,'仙露甘霖'],[11,'梦回水镜'],[18,'太虚续命']],3,'回梦','队中有人已复生时',
    m=>m.team.some(v=>v.revived&&v.hp>0),{heal:4},{guard:8}),
  talent([[15,'寒梅剑诀'],[2,'疏影横斜'],[16,'踏雪寻梅']],3,'傲雪','敌方气血不高于一半时',
    m=>m.hp*2<=m.max,{damage:[13,15]},{damage:[22,20]}),
  talent([[12,'血煞诀'],[23,'饮血归元'],[20,'孤城反照']],3,'孤城','有队员倒下时',
    m=>m.team.some(v=>!v.hp),{protect:14},{heal:5,protect:12}),
  talent([[15,'御风诀'],[4,'青笛引藤'],[16,'乘风千里']],3,'踏风','自身气血过半时',
    (_m,u)=>u.hp*2>u.max,{damage:[9,10]},{damage:[14,15],protect:10}),
  talent([[6,'星辰引'],[11,'斗转星移'],[8,'天河坠星']],3,'星盘','每逢合击轮',
    m=>m.combo,{guard:5},{guard:3,protect:15}),
  talent([[9,'龙息诀'],[20,'逆鳞震海'],[22,'归墟怒潮']],3,'逆鳞','自身气血不足一半时',
    (_m,u)=>u.hp*2<u.max,{reflect:[22,20]},{protect:18}),
  talent([[3,'五行诀'],[6,'春雷动'],[14,'山火连营']],3,'生生不息','普通攻击时',
    (_m,_u,_v,k)=>k===0,{heal:3},{damage:[12,10],guard:4}),
  talent([[3,'青竹灵息'],[17,'灵篁护心'],[4,'缚影青藤']],3,'竹露','出手时气血比例最低者无盾',
    (_m,_u,v)=>!v.guard,{heal:3},{guard:4,heal:3})
];
export const signaturePercent=(role:number)=>role===0?215:role===7?280:155;
const signatures=[
  '以剑气重创敌方','为保护目标加盾，盾量为自身气血上限的 24%',
  '复生一名未复生过的队员，若无需复生则为危者回复 31% 气血','尝试封招',
  '给全队每人附加自身气血上限 9% 的护盾','使敌方中毒三轮','驱灵追加攻击','耗自身气血上限的 7% 发动重击，至少留 1 点气血'
];
function signatureText(id:number) {
  const role=roster[id]!.role;
  const description=id===8?'使敌方灼烧三轮':signatures[role]!;
  const power='造成攻击的 '+signaturePercent(role)+'% 伤害';
  const effect=role===0?power:role===7?description+'，'+power:description;
  return effect+(id===9||id===10?'，使敌方虚弱两轮':'');
}
const rate=.75;
type Art=World['spells'][number];
// The same coefficient is used by the preview and the action. A conditional
// heal rounds the combined amount once. Its tooltip shows only the difference.
const hitRate=(value:number)=>wholeRate(value*rate);
const aidRate=(value:number)=>halfRate(value*rate);
function description(sp:Art){
  const pct=(n:number)=>Math.round(n*10000)/100+'%';
  const extra=(v:number)=>pct(aidRate(sp.heal+v)-aidRate(sp.heal));
  const parts=['追加攻击的 '+pct(hitRate(sp.mul))+' 伤害'];
  if(sp.opening)parts.push('敌方气血过半时追加伤害提高 '+pct(sp.opening));
  if(sp.execute)parts.push('敌方半血及以下时追加伤害提高 '+pct(sp.execute));
  if(sp.burn)parts.push('灼烧两轮，每轮造成攻击的 '+pct(hitRate(sp.burn))+' 伤害');
  if(sp.kindle)parts.push('对灼烧目标的追加伤害提高 '+pct(sp.kindle));
  if(sp.heal)parts.push('为气血比例最低的队员回复施术者气血上限的 '+pct(aidRate(sp.heal)));
  if(sp.rescue)parts.push('目标不足半血时额外回复施术者气血上限的 '+extra(sp.rescue));
  if(sp.leech)parts.push('命中灼烧目标时额外回复施术者气血上限的 '+extra(sp.leech));
  if(sp.guard)parts.push('敌方下次行动时自身减伤 '+pct(aidRate(sp.guard)));
  if(sp.reflect)parts.push('敌方下次行动时反震所受伤害的 '+pct(hitRate(sp.reflect)));
  if(sp.stun)parts.push('每三轮的群攻或蓄势时可封招，全队传承每轮限一人封招');
  return parts.join('，');
}
function bonusText(b:Bonus){
  const parts=[];
  if(b.damage)parts.push('本次直伤提高 '+percent(b.damage)+'%');
  if(b.heal)parts.push('为危者回复自身气血上限的 '+b.heal+'%');
  if(b.guard)parts.push('为保护目标加盾，盾量为自身气血上限的 '+b.guard+'%');
  if(b.protect)parts.push('敌方下次行动时自身减伤 '+b.protect+'%');
  if(b.reflect)parts.push('敌方下次行动时反震所受伤害的 '+percent(b.reflect)+'%');
  return parts.join('，');
}
// Stagger the opening turns as in pre-20.77 parties. Later cooldowns run independently.
export function openingDelay(id:number){return 2-id%3}
export function companionCast(G:World,id:number,choice=0){
  const t=talents[id]!,variant=t.spells[choice]!;
  const spell=typeof variant==='number'?variant:variant[0],sp=G.spells[spell]!;
  return {name:typeof variant==='number'?sp.name:variant[1],spell,cd:sp.cd,signatureCd:t.signatureCd};
}
export function companionInfo(G:World,id:number,choice=0){
  const t=talents[id]!,cast=companionCast(G,id,choice);
  return {...cast,readyOn:openingDelay(id)+1,text:description(G.spells[cast.spell]!),signatureText:signatureText(id),
    passive:t.passive,passiveText:t.when+'，'+bonusText(t.bonus),mastery:bonusText(t.mastery)};
}
function burning(m:Match){
  return !!(m.burn||m.magic?.ember||m.team.some(v=>v.hp>0&&v.arts?.ember));
}
// The hero keeps the original three-slot kit. Each companion borrows a
// single spell at 75% strength, with no player equipment or mastery attached.
// A personal ember belongs to the caster and expires after two more actions.
export function companionEffect(G:World,m:Match,u:Unit,low:Unit,kind:Skill,choice:number,points:number){
  const t=talents[u.id]!,arts=u.arts!,ember=arts.ember,old=legacyOptional(m);
  const e={mul:1,heal:0,guard:0,stun:false,reflect:0,protect:0,burn:ember?.damage??0};
  if(ember&&!--ember.turns)delete arts.ember;
  if(kind===2){
    const prior=legacyBalance(m),spells=(prior?G.legacySpells:old?G.spells121:G.spells)??G.spells;
    const variant=t.spells[choice]!,sp=spells[typeof variant==='number'?variant:variant[0]]!;
    const hot=(sp.kindle||sp.leech)&&(ember||burning(m));
    const bonus=m.hp*2>m.max?sp.opening:sp.execute;
    const heal=sp.heal+(low.hp*2<low.max?sp.rescue??0:0)+(hot?sp.leech??0:0);
    e.mul+=(prior?sp.mul*rate:hitRate(sp.mul))*(1+(bonus??0))*(1+(hot?sp.kindle??0:0));
    e.heal=prior?u.max*rate*heal:u.max*aidRate(heal);
    e.stun=!!sp.stun;
    e.protect=prior?(sp.guard??0)*rate:aidRate(sp.guard??0);
    e.reflect=prior?(sp.reflect??0)*rate:hitRate(sp.reflect??0);
    if(sp.burn){
      const burn=prior?u.atk*sp.burn*rate:u.atk*hitRate(sp.burn);
      arts.ember={damage:Math.max(1,Math.round(burn)),turns:2};
    }
  }
  function add(b:Bonus){
    if(b.damage)e.mul*=1+percent(b.damage,old)/100;
    if(b.guard)e.guard+=u.max*b.guard/100;
    if(b.heal)e.heal+=u.max*b.heal/100;
    if(b.protect)e.protect+=b.protect/100;
    if(b.reflect)e.reflect+=percent(b.reflect,old)/100;
  }
  if(points>=600&&t.test(m,u,low,kind))add(t.bonus);
  if(points>=1000&&kind===1)add(t.mastery);
  return e;
}
