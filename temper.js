/* 云岫问仙 · 装备强化
 * prices(目标等级) 给出基础费用与成功率；bonus(当前等级) 返回主属性加成百分比。
 * factor(当前等级, 纹级) 返回合并后的主属性倍率。
 * marks / traits 按纹级查表，markAt(等级) 给出应得纹级，attune(装备) 返回三个属性选项的数值。
 * valid(装备) 校验强化记录；quote(存档, 装备) 只读预览；forge(存档, 装备, 随机函数) 执行一次。
 * 装备归属由调用者检查。所有接口均不依赖界面、玩家境界或当前战斗。
 */
(function(root){
'use strict';
const stones=[56,105,210,420,840,1750,3850,10500,24500,63000,175000,420000];
const iron=[1,1,1,3,5,16,60,180,500,1400,3600,7200];
const rates=[100,100,100,95,90,85,80,75,65,55,55,50,50,40,30,30,25,20,15,10];
const growth=[0,3,6,9,12,15,27,42,60,84,108,126,144];
const marks=Object.freeze([
  {mark:'',bonus:0,cost:0,level:0},
  {mark:'玄纹',bonus:8,cost:8,level:5},
  {mark:'地纹',bonus:16,cost:16,level:8},
  {mark:'天纹',bonus:24,cost:24,level:12},
  {mark:'仙纹',bonus:30,cost:48,level:15},
  {mark:'神纹',bonus:35,cost:96,level:18},
  {mark:'道纹',bonus:40,cost:192,level:20}
].map(Object.freeze));
// 锋锐、坚壁、会心。低阶旧淬炼迁移后保留原有数值，直至达到天纹。
const traits=Object.freeze([
  [0,0,0],[2,4,1],[4,7,2],[6,10,4],[7,12,5],[8,14,6],[10,16,7]
].map(Object.freeze));
const attune=g=>traits[Math.max(g?.mark||0,g?.legacyAttune===true?3:0)];
const bonus=n=>growth[n]??144+n-12;
// +12 天纹以内保留原有乘算；更高的强化和灵纹只按基础主属性相加。
function factor(level,mark=0){
  const f=bonus(level),m=marks[mark].bonus;
  return (1+Math.min(f,144)/100)*(1+Math.min(m,24)/100)+
    (Math.max(0,f-144)+Math.max(0,m-24))/100;
}
const pity=10;
function markAt(n){
  for(let i=marks.length-1;i>0;i--)if(n>=marks[i].level)return i;
  return 0;
}
function prices(n){
  return {
    stones:stones[n-1]??450000+(n-13)*50000,
    iron:iron[n-1]??8000+(n-13)*1000,
    chance:rates[n-1]??10
  };
}
// n 是尝试前的强化等级。达到保护等级后不能再跌破它。
const down=n=>n<=12||n===15||n===18||(n>=20&&n%2===0)?n:n-1;
const failureCount=n=>Number.isInteger(n)&&n>=1&&n<=pity;
function valid(g){
  if(!g||!Number.isSafeInteger(g.forge)||g.forge<0)return false;
  const level=g.forge,mark=g.mark===undefined?0:g.mark;
  // 玄、地、天纹也可随装备掉落。灵纹低于应有等级的旧装备允许迁移。
  if(!Number.isInteger(mark)||mark<0||mark>=marks.length||mark>3&&marks[mark].level>level)return false;
  if(g.forgeFails!==undefined&&(!failureCount(g.forgeFails)||rates[level]===100))return false;
  const memory=g.forgeMemory;
  if(memory===undefined)return true;
  if(!memory||typeof memory!=='object'||Array.isArray(memory))return false;
  // 退级时未完成的高阶目标必然连续，且不能穿越保护等级。
  const keys=Object.keys(memory);
  if(!keys.length||keys.length>2)return false;
  for(let i=0;i<keys.length;i++){
    const target=level+2+i;
    if(!Object.hasOwn(memory,target)||down(target-1)!==target-2||!failureCount(memory[target]))return false;
  }
  return true;
}
const fmt=n=>n.toLocaleString('en-US');
function quote(s,g){
  const level=g?.forge??0,target=level+1,mark=g?.mark||0;
  const {stones,iron,chance:base}=prices(target),fails=g?.forgeFails||0;
  const nextMark=Math.max(mark,markAt(target));
  const runes=nextMark>mark?marks[nextMark].cost:0;
  const chance=fails>=pity?100:base,x=s.paths;
  const reason=!g?'未找到这件装备':
    s.stones<stones?'灵石不足，还差 '+fmt(stones-s.stones)+' 灵石':
    x.iron<iron?'玄铁不足，还差 '+fmt(iron-x.iron)+' 份':
    runes>(x.runes||0)?'灵纹石不足，还差 '+fmt(runes-(x.runes||0))+' 枚':'';
  return {target,stones,iron,runes,chance,down:down(level),fails,mark,nextMark,reason};
}
function forge(s,g,rng=Math.random){
  const q=quote(s,g);
  if(q.reason)return q.reason;
  const success=q.chance===100||rng()<q.chance/100;
  s.stones-=q.stones;
  s.paths.iron-=q.iron;
  if(!success){
    const drop=q.down<g.forge;
    if(drop){
      // forgeFails 只记下一次能尝试的目标；较高目标在重升期间单独保留。
      if(!g.forgeMemory)g.forgeMemory={};
      g.forgeMemory[q.target]=q.fails+1;
      delete g.forgeFails;
      g.forge=q.down;
    }else g.forgeFails=q.fails+1;
    return '强化失败，'+(drop?'降至':'保留')+' +'+g.forge+' · 消耗 '+fmt(q.stones)+' 灵石、'+fmt(q.iron)+' 玄铁';
  }
  g.forge=q.target;
  delete g.forgeFails;
  const memory=g.forgeMemory;
  if(memory){
    g.forgeFails=memory[g.forge+1];
    delete memory[g.forge+1];
    if(!Object.keys(memory).length)delete g.forgeMemory;
  }
  if(q.runes){
    s.paths.runes-=q.runes;
    g.mark=q.nextMark;
    g.locked=true;
    if(g.mark>=3)delete g.legacyAttune;
  }
  return '';
}
const api={prices,bonus,factor,marks,traits,attune,markAt,valid,quote,forge,pity};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.YunTemper=api;
})(globalThis);
