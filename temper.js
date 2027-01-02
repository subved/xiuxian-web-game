/* 云岫问仙 · 装备强化
 * prices(目标等级) 给出基础费用与成功率；bonus(当前等级) 返回主属性加成百分比。
 * factor(当前等级) 返回强化主属性倍率。灵纹仅影响淬炼和外观。
 * marks / traits 按纹级查表，markAt(等级) 给出应得纹级，attune(装备) 返回三个属性选项的数值。
 * valid(装备) 校验强化记录；quote(存档, 装备) 只读预览；forge(存档, 装备, 随机函数) 执行一次。
 * 装备归属由调用者检查。所有接口均不依赖界面、玩家境界或当前战斗。
 */
(function(root){
'use strict';
// 以目标等级查表，每行十级。失败和补升均按当次目标全额计费。
const stones=[
  150,300,600,1200,2400,4800,10000,22000,48000,64000,
  66000,68000,70000,72000,74000,76000,78000,80000,82000,84000,
  90000,120000,130000,140000,150000,160000,170000,180000,190000,200000
];
const iron=[
  40,80,150,260,500,850,1260,1620,1840,1930,
  1960,1970,1980,1990,2000,2010,2020,2030,2040,2050,
  2100,2400,2600,2800,3000,3200,3400,3600,3800,4000
];
const rates=[
  100,98,95,90,82,73,65,60,56,54,
  53,50,48,46,44,42,41,40,38,35,
  32,30,27,26,25,24,23,22,21,20
];
const cap=rates.length;
// Cumulative percentage of the unenhanced main stat. No rank or quality scaling.
const growth=[0,3,6,9,12,15,30,45,60,80,100,120,142,148,154,160,166,172,178,184,190];
const marks=Object.freeze([
  {mark:'',level:0},
  {mark:'玄纹',level:5},
  {mark:'地纹',level:8},
  {mark:'天纹',level:12},
  {mark:'仙纹',level:15},
  {mark:'神纹',level:18},
  {mark:'道纹',level:21}
].map(Object.freeze));
// 锋锐、坚壁、会心。低阶旧淬炼迁移后保留原有数值，直至达到天纹。
const traits=Object.freeze([
  [0,0,0],[2,4,1],[4,7,2],[6,10,4],[7,12,5],[8,14,6],[10,16,7]
].map(Object.freeze));
const attune=g=>traits[Math.max(g?.mark||0,g?.legacyAttune===true?3:0)];
const bonus=n=>growth[n]??growth[20]+(Math.min(n,cap)-20)*(growth[20]-growth[19]);
const factor=level=>1+bonus(level)/100;
const pity=10;
function markAt(n){
  for(let i=marks.length-1;i>0;i--)if(n>=marks[i].level)return i;
  return 0;
}
function prices(n){
  if(n>cap)return {stones:0,iron:0,chance:0,max:true};
  return {stones:stones[n-1],iron:iron[n-1],chance:rates[n-1]};
}
// n 是尝试前的强化等级。达到保护等级后不能再跌破它。
const down=n=>n<=12||n%3===0?n:n-1;
const oldDown=n=>n<=12||n===15||n===18||(n>=20&&n%2===0)?n:n-1;
const failureCount=n=>Number.isInteger(n)&&n>=1&&n<=pity;
function validRecord(g,old){
  if(!g||!Number.isSafeInteger(g.forge)||g.forge<0)return false;
  const level=g.forge,mark=g.mark===undefined?0:g.mark;
  if(!old&&level>cap)return false;
  // 旧 +20 道纹在冲 +21 时可能连退到 +18，原有道纹始终随强化继承。
  if(g.legacyDao!==undefined&&(old||g.legacyDao!==true||mark!==6||
    level<18||level>20||level<20&&!g.forgeMemory?.[21]))return false;
  // 早期存档的低强化装备可能保有玄、地、天纹。灵纹低于应有等级的旧装备允许迁移。
  if(!Number.isInteger(mark)||mark<0||mark>=marks.length)return false;
  if(mark>3&&marks[mark].level>level&&!(mark===6&&(old?level===20:g.legacyDao)))return false;
  if(g.forgeFails!==undefined&&(!failureCount(g.forgeFails)||
    (old?level<3:level===cap||rates[level]===100)))return false;
  const memory=g.forgeMemory;
  if(memory===undefined)return true;
  if(!memory||typeof memory!=='object'||Array.isArray(memory))return false;
  // 退级时未完成的高阶目标必然连续，且不能穿越保护等级。
  const keys=Object.keys(memory);
  if(!keys.length||keys.length>2||!old&&level+1+keys.length>cap)return false;
  const drop=old?oldDown:down;
  for(let i=0;i<keys.length;i++){
    const target=level+2+i;
    if(!Object.hasOwn(memory,target)||drop(target-1)!==target-2||!failureCount(memory[target]))return false;
  }
  return true;
}
const valid=g=>validRecord(g,false);
function migrate(g,version){
  // 先验证旧版保护点和计数，避免非法记录经截断或回升后变得合法。
  if(!validRecord(g,true))throw Error('旧强化记录无效');
  if(version<3&&(g.forgeFails>2||Object.values(g.forgeMemory||{}).some(n=>n>2)))
    throw Error('旧强化保底无效');
  if(g.forge>=cap){
    g.forge=cap;
    delete g.forgeFails;
    delete g.forgeMemory;
  }else if((g.forge===20||g.forge===26)&&g.forgeMemory){
    // 旧档冲 +22/+28 时退级，新保护点已达成。补回该级并恢复下一目标的保底。
    g.forge++;
    g.forgeFails=g.forgeMemory[g.forge+1];
    delete g.forgeMemory;
  }else if(g.forge===20&&g.mark===6)g.legacyDao=true;
}
const fmt=n=>n.toLocaleString('en-US');
function quote(s,g){
  const level=g?.forge??0,target=level+1,mark=g?.mark||0;
  if(level>=cap)return {...prices(target),target:cap,down:cap,fails:0,mark,nextMark:mark,reason:'强化已达上限 +'+cap};
  const {stones,iron,chance:base}=prices(target),fails=g?.forgeFails||0;
  const nextMark=Math.max(mark,markAt(target));
  const chance=fails>=pity?100:base,x=s.paths;
  const reason=!g?'未找到这件装备':
    s.stones<stones?'灵石不足，还差 '+fmt(stones-s.stones)+' 灵石':
    x.iron<iron?'玄铁不足，还差 '+fmt(iron-x.iron)+' 份':'';
  return {target,stones,iron,chance,down:down(level),fails,mark,nextMark,reason};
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
  if(g.legacyDao&&g.forge>=marks[6].level)delete g.legacyDao;
  const memory=g.forgeMemory;
  if(memory){
    g.forgeFails=memory[g.forge+1];
    delete memory[g.forge+1];
    if(!Object.keys(memory).length)delete g.forgeMemory;
  }
  if(q.nextMark>q.mark){
    g.mark=q.nextMark;
    g.locked=true;
    if(g.mark>=3)delete g.legacyAttune;
  }
  return '';
}
const api={prices,bonus,factor,marks,traits,attune,markAt,valid,migrate,quote,forge,pity,cap,down};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.YunTemper=api;
})(globalThis);
