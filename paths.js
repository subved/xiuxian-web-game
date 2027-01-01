/* 云岫问仙 · 灵兽、法宝、洞府、工坊和历练。规则只读游戏时钟，不访问 DOM。 */
(function(root){
'use strict';
function create(rewardDivisor=1){
  let G;
  const list=n=>Array(n).fill(0);
  const pick=(n,rng)=>Math.floor(rng()*n);
  const int=(n,m=1e12,lo=0)=>Number.isSafeInteger(n)&&n>=lo&&n<=m;
  const vec=(a,n,m)=>Array.isArray(a)&&a.length===n&&a.every(x=>int(x,m));
  const pets=[
    [35,0,'协猎','追击造成额外伤害'],[39,1,'寒缚','每五回合冻结敌人一次'],
    [43,2,'铁背','受到伤害降低 8%'],[5,4,'撕裂','暴击后追加一次灵宠伤害'],
    [19,6,'玄甲','抵消 16% 伤害'],[2,8,'魅心','出手时治疗，敌人每六回合失神'],
    [14,8,'涅槃','每轮历练濒死时复生一次，回复 35% 气血'],
    [15,9,'龙威','提高攻击、防御与气血各 10%'],[31,9,'连雷','每次出手连击两次']
  ].map(([mob,z,skill,desc],id)=>({id,mob,z,skill,desc,capture:id===6||id===7?6:3}));
  const instincts=[
    '逐风 · 换敌首击追猎，非首领受创更重，首击减伤 35%，精英战减伤 20%',
    '霜缚 · 遇首领招式减伤 22%',
    '坚壁 · 半血以下额外减伤 25%',
    '裂甲 · 暴击减伤 20% 并连斩，击碎当前护盾的 70%',
    '镇海 · 首领狂暴后再减伤 12%',
    '月华 · 禁疗时获得 12% 减伤',
    '涅槃 · 沿用每轮一次的复生',
    '护主 · 每逢首领招式减伤 21%，每三回合回血 4%',
    '劫雷 · 对首领每回合追加雷击，首领招式减伤 16%'
  ];
  const insight=[
    '叠剑 · 暴击追加剑气，第三回合双剑齐发',
    '归元 · 每四回合凝法同时回复 2% 气血',
    '卸力 · 减伤 5%，半血以下反震提高五成',
    '蛊裂 · 三层起每三回合引爆毒伤，削弱当回合反击',
    '双生 · 召灵时双影齐攻，同时减伤 24%'
  ];
  const traits=[['骁勇','atk',6],['坚韧','def',10],['长生','hp',8],['聪慧','arts',9]];
  // Retire 聚灵 without rerolling pets, including the pending second hatch.
  function migratePetTraits(x){
    if(!Array.isArray(x?.pets))return;
    for(const p of [...x.pets,x.hatch])if(p?.trait===4)p.trait=3;
  }
  const T=(typeof module!=='undefined'&&module.exports?require('./treasures.js'):root.YunTreasures)();
  const {artNeed,needsEssence}=T.api;
  const record=(x,id,n=1)=>{
    if(x.artifact===id&&n>0)x.deeds[id]=Math.min(1e12,x.deeds[id]+n);
  };
  const harvestMinutes=5;
  const harvestIn=x=>(harvestMinutes-x.minutes%harvestMinutes)*60000-x.rest;
  const mapYield=x=>x.spirits[4]?2:1.3;
  const cauldronGuard=s=>root.YunCombat.halfRate(.15*training(s).combat);
  // Elite herb and ore income overlaps the 24-hour estate. Boss specials do not.
  const materialRate=.12/rewardDivisor,rareRate=.2/rewardDivisor;
  const arrayBonus=4,essenceBonus=30;
  const buildings=[
    ['灵田','收获灵草或灵果'],['聚灵阵','每级提高 '+arrayBonus+'% 静修速度'],
    ['灵矿','产出灵石与玄铁'],['丹炉','消耗灵草自动炼丹，精进丹器技艺'],
    ['灵兽园','培养出战灵宠'],['藏经阁','自动参悟，积攒心得']
  ];
  const styles=[
    ['剑修','会心','每三回合追加一道剑气，提升暴击率'],
    ['法修','通玄','提升法术威力，每四回合缩短法术冷却'],
    ['体修','金身','增强气血，受击时以气血上限反伤'],
    ['毒修','蚀骨','每回合叠加毒伤，最多五层，换敌重置'],
    ['御灵','唤魂','召唤灵兽虚影协战，强化出战灵宠']
  ];
  const ranks=['外门弟子','内门弟子','真传弟子','执事','长老','宗主'];
  const rankLevel=[0,4,12,25,45,68],rankCost=[0,20,120,600,2400,9000];
  // Cost in sect contribution, output field, units per order, optional shared daily cap.
  const shop=[
    ['灵草',6,'herbs',20],['玄铁',10,'iron',12],['心得',16,'wisdom',30],
    ['灵石',500,'stones',10000,5],['洗髓砂',15,'sand',10]
  ];
  function sectQuote(s,kind,id,reserve=true){
    const x=s.paths,j=s.sect,donate=kind==='donate';
    if(j<0||!int(id)||!(donate?G.pills[id]:kind==='exchange'&&shop[id]))return null;
    const [name,cost,key,amount,limit]=donate?[G.pills[id].name,5,'merit',10]:shop[id];
    const balance=x.merit[j],keep=reserve&&!donate?rankCost[x.rank[j]+1]||0:0;
    const stock=donate?s.pills[id]:balance,owned=donate?balance:key==='stones'?s.stones:x[key];
    const day=G.Bonds.today(s.clock);
    // One ledger per character across all five schools. A backward clock cannot reset it.
    const used=x.sectStones?.day>=day?x.sectStones.used:0;
    const left=limit?limit-used:null;
    const max=Math.max(0,Math.min(Math.floor((stock-keep)/cost),Math.floor((1e12-owned)/amount),left??Infinity));
    return {name,cost,key,amount,stock,balance,keep,max,limit,left,day,donate};
  }
  function sectTrade(s,kind,id,lots,reserve=true){
    const q=sectQuote(s,kind,id,reserve);
    if(!q||!int(lots,1e12,1))return '请选择有效数量';
    if(lots>q.max){
      if(q.limit&&lots>q.left)return '今日灵石兑换次数不足';
      if(q.stock<q.cost*lots)return q.donate?'丹药不足':'宗门贡献不足';
      if(q.stock-q.keep<q.cost*lots)return '已预留晋升贡献';
      return '超出库存上限';
    }
    const x=s.paths,j=s.sect,gain=q.amount*lots;
    if(q.donate){
      s.pills[id]-=lots*q.cost;x.merit[j]+=gain;
      return '宗门贡献 +'+gain;
    }
    x.merit[j]-=q.cost*lots;
    if(q.limit){
      s.stones+=gain;
      x.sectStones={day:Math.max(q.day,x.sectStones?.day??0),used:q.limit-q.left+lots};
    }else x[q.key]+=gain;
    return '换得'+q.name+' ×'+gain;
  }
  // Recipe costs are per attempt. Mastery comes from existing successful crafts,
  // so returning characters and automatic production count without a second ledger.
  const basicHerbs=3,brewBatch=10;
  // Stable ids match the medicine screen: 0..2 basic, 3..7 advanced.
  // Only the active medicine uses a deadline. Paused entries store milliseconds
  // left so that offline time and clock corrections never consume them.
  const battlePills=Object.freeze({
    1:{name:'赤阳丹',stat:'攻击',value:10},
    6:{name:'破妄丹',stat:'暴击率',value:15},
    5:{name:'御灵丹',stat:'灵宠协战伤害',value:100},
    4:{name:'金身丹',stat:'减伤',value:6},
    7:{name:'玄甲丹',stat:'防御',value:30}
  });
  const pillGroups=[{name:'攻击丹',ids:[1,6,5]},{name:'防御丹',ids:[4,7]}];
  const pillGroup=id=>pillGroups.find(group=>group.ids.includes(id));
  const pillBonus=id=>battlePills[id].stat+' +'+battlePills[id].value+'%';
  const goldGuard=1-battlePills[4].value/100;
  const deadline=(s,id)=>id===1?s.buffs[1]:s.paths.effects[id-3];
  function setDeadline(s,id,value){
    if(id===1)s.buffs[1]=value;else s.paths.effects[id-3]=value;
  }
  function activePill(s,group){
    let active=-1,until=s.clock;
    for(const id of group.ids){
      const end=deadline(s,id);
      if(end>until){active=id;until=end}
    }
    return active;
  }
  const attackPill=s=>activePill(s,pillGroups[0]);
  const defensePill=s=>activePill(s,pillGroups[1]);
  const goldPill=s=>defensePill(s)===4;
  function pauseOthers(s,group,keep){
    for(const id of group.ids){
      if(id===keep)continue;
      const left=deadline(s,id)-s.clock;
      if(left>0){
        (s.paths.pausedPills??={})[id]=left;
        setDeadline(s,id,0);
      }
    }
  }
  function restoreBattlePills(s){
    const held=s.paths.pausedPills;
    if(held!==undefined){
      if(!held||typeof held!=='object'||Array.isArray(held))throw Error('战丹记录无效');
      for(const [key,ms] of Object.entries(held)){
        const id=Number(key);
        if(String(id)!==key||!pillGroup(id)||!int(ms,1e14,1)||deadline(s,id)!==0)
          throw Error('战丹余时无效');
      }
    }
    // V20.62 allowed multiple medicines of the same group. Resolve at the
    // save timestamp before offline replay, retaining the longest in each.
    for(const group of pillGroups)pauseOthers(s,group,activePill(s,group));
  }
  function activatePill(s,id,added=0){
    const group=pillGroup(id),held=s.paths.pausedPills;
    if(!group||(!added&&!held?.[id]))return '没有可恢复的药效';
    const end=Math.max(s.clock,deadline(s,id))+(held?.[id]||0)+added;
    if(!int(end,1e14))return '药效时长超出上限';
    pauseOthers(s,group,id);
    if(held?.[id]){
      delete held[id];
      if(!Object.keys(held).length)delete s.paths.pausedPills;
    }
    setDeadline(s,id,end);
    return '';
  }
  const medicines=[
    ['凝元丹','静修 +'+essenceBonus+'%，优先于清心丹',0,6,0,0,0],
    [battlePills[4].name,pillBonus(4),5,12,8,0,0],
    [battlePills[5].name,pillBonus(5),12,16,12,30,0],
    [battlePills[6].name,pillBonus(6),18,18,0,40,60],
    [battlePills[7].name,pillBonus(7),18,18,32,0,60]
  ];
  const fires=['常火','文火','武火'];
  const grades=['下品','上品','极品'];
  const masterySteps=[0,30,150,600,2000];
  function alchemyRank(s){
    const tier=masterySteps.filter(n=>s.crafted>=n).length-1;
    return {tier,bonus:tier*2,start:masterySteps[tier],next:masterySteps[tier+1]};
  }
  function brewOdds(s){
    const x=s.paths,fire=x.fire??0,base=success(x);
    if(fire===1)return {chance:Math.min(100,base+20),quality:[0,100,0]};
    const extra=fire===2?30:0,bonus=alchemyRank(s).bonus;
    return {chance:base-(fire===2?15:0),quality:[58-bonus-extra,34-x.build[3],8+x.build[3]+bonus+extra]};
  }
  function brewQuote(s,i,count=1){
    if(!int(i,medicines.length-1)||(count!==1&&count!==brewBatch))return null;
    const [name,,lv,h,o,f,w]=medicines[i],x=s.paths;
    const herbs=count*(x.fire===1?h*1.5:h),iron=count*o,fruit=count*f,wisdom=count*w;
    const unlocked=s.lv>=lv&&x.build[3]>0;
    const ready=unlocked&&x.herbs>=herbs&&x.iron>=iron&&x.fruit>=fruit&&x.wisdom>=wisdom;
    return {name,herbs,iron,fruit,wisdom,unlocked,ready};
  }
  function brew(s,i,count=1,rng=Math.random){
    const q=brewQuote(s,i,count),x=s.paths;
    if(!q?.unlocked)return '未达丹方要求或尚未建造丹炉';
    if(!q.ready)return '丹方材料不足';
    x.herbs-=q.herbs;x.iron-=q.iron;x.fruit-=q.fruit;x.wisdom-=q.wisdom;
    let made=0,grade;
    const results=[0,0,0];
    for(let j=0;j<count;j++){
      // Re-evaluate mastery on each success, including a rank-up during a batch.
      const {chance,quality}=brewOdds(s);
      if(rng()*100>=chance)continue;
      const r=rng()*100;
      grade=r<quality[2]?2:r<quality[2]+quality[1]?1:0;
      results[grade]++;made++;s.crafted++;x.medicine[i*3+grade]++;record(x,1);
    }
    if(!made)return '丹火过盛，材料损毁';
    G.Caravan.finish(s,2);
    if(count===1)return '炼成'+grades[grade]+q.name;
    return '炼成'+q.name+' ×'+made+'，'+results.map((v,k)=>grades[k]+v).join(' · ')+' · 失败'+(count-made);
  }
  function medicineStop(s,k){
    return k===0?G.practiceStop(s):'';
  }
  function drink(s,i){
    const x=s.paths;
    if(!int(i,x.medicine.length-1)||!x.medicine[i])return '灵丹不足';
    const k=Math.floor(i/3),stop=medicineStop(s,k);
    if(stop)return stop;
    const ms=((i%3)+1)*600000;
    if(k===0)x.effects[0]=Math.max(s.clock,x.effects[0])+ms;
    else{
      const err=activatePill(s,k+3,ms);if(err)return err;
    }
    x.medicine[i]--;
    return '';
  }
  const reserves=[0,30,100,300,1000],targets=[0,12,36,72,144];
  const furnaceCapacity=lv=>Math.ceil(lv/3);
  const nextFurnaceLevel=lv=>lv>=10?null:furnaceCapacity(lv)*3+1;
  function autoYield(s,herbs=s.paths.herbs){
    const x=s.paths,id=x.autoPill;
    if(id<0||!x.build[3])return 0;
    const material=Math.floor((herbs-(x.herbReserve||0))/basicHerbs);
    const limit=x.pillTarget?x.pillTarget-s.pills[id]:Infinity;
    return Math.max(0,Math.min(furnaceCapacity(x.build[3]),material,limit));
  }
  const attunements=[['攻击','atk',6,'锋锐'],['防御','def',10,'坚壁'],['暴击率','crit',4,'会心']];
  const attunePrices=Object.freeze([2,5,10,20,50,100]);
  const canAttune=(s,g)=>!!(g?.mark||g?.legacyAttune);
  function attuneEffect(id,g){
    const [label,,original]=attunements[id];
    const bonus=g?G.Temper.attune(g)[id]:original;
    return label+' +'+bonus+(id===2?' 个百分点':'%');
  }
  const attuneText=(id,g)=>id==null||id===3?'留空':attunements[id][3]+' · '+attuneEffect(id,g);
  function attuneQuote(s,g,id){
    const current=(g?.attune??3)===id;
    const cost=!g||current||id===3||!int(id,3)?0:attunePrices[g.q];
    const reason=!g?'未找到这件装备':!int(id,3)?'无效的灵纹属性':!canAttune(s,g)?'强化至 +5 或获得带灵纹的装备后可选':
      current?(id===3?'当前已留空':'该属性已生效'):
      s.paths.iron<cost?'玄铁不足，还差 '+(cost-s.paths.iron)+' 份':'';
    return {cost,current,reason};
  }
  const sets=[
    ['竹影','atk',5,'speed',10],['月魄','def',10,'hp',14],['灼日','atk',8,'crit',6],
    ['幽灯','arts',14,'critDmg',24],['云阙','hp',12,'def',22],['太虚','crit',5,'arts',24],
    ['玄武','def',22,'hp',32],['星潮','speed',15,'atk',22],['天狐','arts',28,'crit',12],['灭世','atk',22,'critDmg',55]
  ];
  const schoolsBySet=[0,2,0,3,2,1,2,4,4,1];
  function setGift(z){
    const id=schoolsBySet[z];
    return styles[id][0]+'六重 · '+['暴击追加 60% 攻击','开场追加 90% 攻击','受击减伤 7%','三层毒起额外追伤 85%','协战时回复 2% 气血'][id];
  }
  // Saves through V20.79 may carry a seal. Keep it for a future redesign,
  // validating the original zone and slot without granting a second skill.
  const legacySealSlots=[1,3,2,0];
  // Stable hunt indices follow realm order, not the older monster IDs.
  const bossGear=[
    ['啸月狼牙剑',0,'碧瞳狼牙',24,'逐月','每次交战前两次出手直伤 +55%，其后 +25%。'],
    ['青帝回春佩',2,'万年树心',30,'长青','气血上限 +10%。受伤后存活且气血不高于 40% 时回复 25% 最大气血，每场一次。'],
    ['沧浪蛟鳞袍',1,'玄海蛟鳞',36,'化浪','每次受击，最大气血 20% 以内的部分减伤 10%，超出部分减伤 50%。'],
    ['南明离火戒',3,'朱雀心焰',42,'南明','第 1、5、9 次及此后每隔 4 次主动施法，直伤 +35%。'],
    ['九幽蚀心佩',2,'九幽魂玉',48,'逆命','出手前气血不高于 70% 时直伤 +25%，不高于 50% 时另回复 5% 最大气血。'],
    ['山河镇岳袍',1,'玄武甲片',54,'不动','每场前 5 回合减伤 10%，第 6 回合起减伤 28%。'],
    ['烛阴流光戒',3,'烛阴龙瞳',60,'回溯','每完成 5 次主动施法，所有已装配功法的剩余冷却减少 1 回合。'],
    ['混沌天龙剑',0,'混沌龙髓',72,'龙吟','每次主动施法后，后续直伤 +12%，最多 5 层。']
  ].map(([name,slot,ore,need,skill,effect],i)=>({name,slot,ore,need,skill,effect,
    type:i<4?3:4,zone:i+2,cores:160+i*20,iron:(i+1)*600,...(i===1?{key:'hp',value:10}:{})}));
  const oreTrade={ore:8,sand:24};
  function bossRecipe(s,i){
    if(!int(i,bossGear.length-1))return null;
    const gear=bossGear[i],boss=G.Bonds.worldIds[i],lv=G.Bonds.bossLevel(boss);
    const zone=G.zones[gear.zone],core=zone.prefix+'精魄',count=s.paths.cores[gear.zone];
    const ore=s.bonds?.ores?.[i]??0,owned=s.vault.find(g=>g.hunt===i)||s.equip.find(g=>g?.hunt===i);
    const lack=[];
    for(const [label,missing] of [[gear.ore,gear.need-ore],[core,gear.cores-count],['玄铁',gear.iron-s.paths.iron]])
      if(missing>0)lack.push(label+' ×'+missing);
    const reason=owned?'已铸成，每种限一件':s.lv<lv?G.rank(lv)+'开放':lack.length?'还缺'+lack.join('、'):'';
    return {gear,boss,lv,zone,core,count,ore,owned,reason,ready:!reason};
  }
  // Both inventory views and the actual transaction quote this recipe.
  const smithIron=Object.freeze([6,6,12,24,48,90,150,240,360,480]);
  const towerMods=['叠甲 · 防御翻倍','狂战 · 攻击提高 25%','再生 · 每回合回血 3%','碎甲 · 忽略 30% 防御'];
  const maxFloor=81;
  const stoneCollection=typeof module!=='undefined'&&module.exports?require('./stone-collection.js').YunStoneCollection:root.YunStoneCollection;
  const names=[
    ['云游客','十处秘境全部通关',s=>s.clears.every(Boolean)],
    ['凌云客','登顶通天塔',s=>s.paths.floor===81],
    ['破阵师','三种变阵均告捷',s=>s.bonds?.towerBook?.best.every(Boolean)],
    ['长明使','三种变阵均曾全员无倒地',s=>s.bonds?.towerBook?.flawless===7],
    ['山海知交','与八位不同同伴赢过变阵',s=>(s.bonds?.towerBook?.allies||0).toString(2).split('1').length>=9],
    ['试锋','试炼首领首胜',s=>s.bonds?.wolfBest||s.bonds?.honors?.slice(0,7).some(Boolean)],
    ['镇八荒','击败金丹至渡劫的七位试炼首领',s=>s.bonds?.honors?.slice(7).some(Boolean)||s.bonds?.honors?.slice(0,7).every(Boolean)],
    ['纸上春秋','收到三位挚友的短笺并续写结局',s=>s.bonds?.memories?.slice(0,3).every(v=>v>=4)],
    ['七宿星君','击败全部七宿 · 佩戴时显示星曜头像框',s=>s.bonds?.hunts?.wins===127],
    ['长城守剑人','在百兽叩关和悬剑压城中各守城斩帅一次',s=>s.bonds?.wall?.wins===3],
    ['赤月剑魁','在两种战况下各连破两营并斩帅一次',s=>(s.bonds?.wall?.chainWins??s.bonds?.wall?.moonWins)===3],
    ...stoneCollection.titles
  ];
  const scenery=[
    ['松间灯','檐下双灯 · 琥珀头像框',450000],
    ['澄江月','山间明月 · 玉色头像框',1800000],
    ['星河渡','星垂云海 · 紫金头像框',4800000],
    ['长明金阙','三阵全员无倒地 · 金色月轮',0]
  ];
  function dress(s,kind,id){
    const box=s.collection||{title:-1,view:-1,owned:0};
    if(!Number.isInteger(id)||id<0)return '选择无效';
    if(kind==='title'){
      if(!names[id]?.[2](s))return '该称号尚未获得';
      box.title=box.title===id?-1:id;
    }else if(kind==='view'&&scenery[id]){
      if(id===3&&!names[3][2](s))return '先取得长明使称号';
      if(!(box.owned&(1<<id))){
        const cost=scenery[id][2];if(s.stones<cost)return '灵石不足';
        s.stones-=cost;box.owned|=1<<id;
      }
      box.view=box.view===id?-1:id;
    }else return '选择无效';
    s.collection=box;return '';
  }
  function validCollection(s){
    const c=s.collection;
    return c===undefined||!!c&&int(c.title,names.length-1,-1)&&int(c.view,scenery.length-1,-1)&&int(c.owned,15)&&
      (!(c.owned&8)||names[3][2](s))&&(c.title<0||names[c.title][2](s))&&(c.view<0||!!(c.owned&(1<<c.view)));
  }
  // Keyed only by the character's realm. Equipment and saved levels never change.
  const trainingSteps=[
    {combat:.30},{combat:.35},{combat:.40},
    {combat:.55},{combat:.80},{combat:1}
  ];
  const training=s=>trainingSteps[Math.min(G.realm(s.lv),trainingSteps.length-1)];
  // Both preview and live snapshots select the same final per-form growth.
  function artifactStats(s,id=s.paths.artifact,form=s.paths.relicBook?.forms?.[id]??0){
    const x=s.paths;
    return root.YunCombat.treasureGrowth(id,form,G.realm(s.lv),x.artLv||1,x.spirits[id],
      training(s).combat,x.deeds[3],x.relicBook?.shadows??[0,1]);
  }
  function artifactPreview(s,id,form){
    const a=artifactStats(s,id,form),C=root.YunCombat;
    if(id===5)a.shadows=[C.shadowRate(a,a.a,false),C.shadowRate(a,a.b,a.a===a.b)];
    return a;
  }
  function styleStats(s,id=s.paths.style){
    return root.YunCombat.styleGrowth(id,G.realm(s.lv),s.paths.mastery[id],training(s).combat);
  }
  function init(){
    return {herbs:12,iron:6,sand:4,wisdom:10,fruit:2,cores:list(10),build:list(6),
      crop:0,autoPill:-1,rest:0,minutes:0,medicine:list(medicines.length*3),effects:list(medicines.length),eggs:list(9),
      pets:Array(9).fill(null),hatch:null,companion:-1,artifact:-1,essence:0,artLv:0,
      ...T.init(),furnace:G.Furnace.init(),
      // Older v3 clients require the retired field to read a save. -1 always means no event.
      omen:-1,style:-1,mastery:list(5),merit:list(G.schools.length),rank:list(G.schools.length),floor:0,depths:list(10),runes:0};
  }
  const petOK=p=>p&&int(p.power,100,50)&&int(p.growth,150,80)&&int(p.trait,traits.length-1)&&
    typeof p.rare==='boolean'&&int(p.lv,30,1)&&int(p.xp)&&typeof p.evo==='boolean'&&(!p.evo||p.lv>=5);
  // The first nine indices are fixed egg species. Each mountain companion owns
  // a separate stable slot. Releasing one must not renumber a saved build.
  const wildCap=30;
  const wildFull=s=>s.paths.pets.length>=pets.length+wildCap&&!s.paths.pets.slice(pets.length).includes(null);
  function wildOK(w){
    return w&&int(w.id,1e12,1)&&int(w.z,G.zones.length-1)&&G.Wild.info(w)?.z===w.z&&
      int(w.wins)&&int(w.grade,4)&&typeof w.awakened==='boolean'&&
      Array.isArray(w.arts)&&w.arts.length>=1&&w.arts.length<=3&&new Set(w.arts).size===w.arts.length&&
      w.arts.every(i=>int(i,G.spells.length-1))&&(w.spell===-1||w.arts.includes(w.spell))&&
      Array.isArray(w.story)&&w.story.length<=3&&w.story.every(v=>typeof v==='string'&&v.length<=180)&&w.story.join('').length<=240;
  }
  function validWildBindings(s){
    const seen=new Set();
    for(const p of s.paths.pets.slice(pets.length))if(p){
      if(seen.has(p.wild.id)||!p.wild.arts.every(id=>s.known[id]))return false;
      seen.add(p.wild.id);
    }
    const raid=s.bonds?.raid;
    return [s.run?.fighter,raid?.magic,raid?.archived].every(actor=>{
      const k=actor?.kit;
      if(!k||k.companion<pets.length)return k?.wild===undefined;
      const w=s.paths.pets[k.companion]?.wild;
      return w&&k.wild?.id===w.id&&k.wild.mob===w.mob&&(k.wild.spell===-1||w.arts.includes(k.wild.spell));
    });
  }
  function adoptWild(s,info,rng=Math.random){
    const x=s.paths;
    if(!info||wildFull(s)||x.pets.some(p=>p?.wild?.id===info.id))return -1;
    const {id,mob,z,wins,arts,grade,talent,rare,awakened,story,spell}=info;
    if(!int(talent,3,-1)||typeof rare!=='boolean'||!Array.isArray(story)||!Array.isArray(arts))return -1;
    // Only keep a compact personal keepsake alongside the full encounter book.
    // It remains available even when newer tales supersede the book entry.
    const memories=[],retry=story.findIndex(line=>typeof line==='string'&&line.includes('百折不挠'));
    for(const i of new Set([story.length-1,0,retry>=0?retry:story.length-2])){
      const line=story[i];
      if(typeof line==='string'&&line&&line.length+memories.reduce((n,j)=>n+story[j].length,0)<=240)memories.push(i);
    }
    const wild={id,mob,z,wins,arts:arts.slice(),grade,awakened,story:memories.sort((a,b)=>a-b).map(i=>story[i]),spell};
    if(!wildOK(wild)||!arts.every(i=>s.known[i]))return -1;
    let slot=x.pets.indexOf(null,pets.length);
    if(slot<0)slot=x.pets.length;
    const pet=petRoll(slot,rng);
    pet.wild=wild;pet.rare=rare;
    if(talent>=0)pet.trait=talent;
    pet.power=Math.min(100,pet.power+grade*3+(awakened?5:0));
    pet.growth=Math.min(150,pet.growth+grade*4+(awakened?8:0));
    x.pets[slot]=pet;
    if(x.companion<0)x.companion=slot;
    return slot;
  }
  function teachWild(s,slot,spell){
    const w=s.paths.pets[slot]?.wild;
    if(!w||!(spell===-1||w.arts.includes(spell)))return '未曾学过这门功法';
    w.spell=spell;
    return '下场战斗使用'+(spell===-1?'本能协击':G.spells[spell].name);
  }
  function releaseLock(s,slot){
    if(!s.paths.pets[slot]?.wild)return '仅可送奇遇灵宠归山';
    if(s.paths.companion===slot)return '请先让这只灵宠休息';
    if(s.plans?.some(p=>p?.pet===slot))return '配装方案仍在使用这只灵宠';
    const raid=s.bonds?.raid;
    if([s.run?.fighter,raid?.magic,raid?.archived].some(f=>f?.kit?.companion===slot))return '本场战斗结束后再送它归山';
    return '';
  }
  function releaseWild(s,slot,id){
    const reason=releaseLock(s,slot),all=s.paths.pets;
    if(reason)return reason;
    if(all[slot].wild.id!==id)return '请重新选择要放归的灵宠';
    all[slot]=null;
    while(all.length>pets.length&&!all.at(-1))all.pop();
    return '';
  }
  // Convert only the retired fields. No RNG, no new items on subsequent loads.
  function migrateResources(s){
    const x=s.paths;
    if(!x)return;
    if(x.seals!==undefined){
      if(!vec(x.seals,pets.length)||!vec(x.cores,10)||!vec(x.eggs,pets.length))throw Error('旧灵宠材料记录无效');
      for(const {id,z} of pets){
        const count=x.seals[id],pet=x.pets?.[id];
        // An already eligible evolution has priority over one additional egg.
        const keep=pet&&!pet.evo&&pet.lv>=5&&count>=3?3:0;
        x.eggs[id]+=Math.floor((count-keep)/3);
        x.cores[z]+=keep+count%3;
      }
      delete x.seals;
    }
    if(x.gems!==undefined){
      if(!vec(x.gems,3)||x.legacyCrystals!==undefined)throw Error('旧装备材料记录无效');
      if(x.gems.some(Boolean))x.legacyCrystals=x.gems;
      delete x.gems;
    }
    // Current loadout, both inventories, pre-19.3 slots and cached drops.
    function convert(g){
      if(g?.gem===undefined)return;
      if(!int(g.gem,2)||g.attune!==undefined||!g.locked||!int(g.slot,3))throw Error('旧装备属性无效');
      g.attune=g.gem;delete g.gem;
      x.legacySlots=(x.legacySlots||0)|(1<<g.slot);
    }
    for(const pool of [s.equip,s.bag,s.vault,s.divineEquip])if(Array.isArray(pool))pool.forEach(convert);
    convert(s.run?.reward?.top);convert(s.result?.reward?.top);
  }
  function valid(x){
    return x&&['herbs','iron','sand','wisdom','fruit','minutes','essence'].every(k=>int(x[k]))&&
      vec(x.cores,10)&&x.gems===undefined&&x.seals===undefined&&
      (x.legacyCrystals===undefined||vec(x.legacyCrystals,3))&&(x.legacySlots===undefined||int(x.legacySlots,15))&&
      (x.sectStones===undefined||(x.sectStones&&int(x.sectStones.day,2e6)&&int(x.sectStones.used,shop[3][4],1)))&&
      vec(x.build,6,10)&&int(x.crop,1)&&int(x.autoPill,2,-1)&&int(x.rest,59999)&&
      vec(x.medicine,medicines.length*3)&&vec(x.effects,medicines.length,1e14)&&
      (x.fire===undefined||int(x.fire,fires.length-1))&&
      (x.herbReserve===undefined||reserves.includes(x.herbReserve))&&(x.pillTarget===undefined||targets.includes(x.pillTarget))&&
      vec(x.eggs,9)&&Array.isArray(x.pets)&&int(x.pets.length,pets.length+wildCap,pets.length)&&
      (x.pets.length===pets.length||x.pets.at(-1)!==null)&&
      x.pets.every((p,i)=>p===null||(petOK(p)&&p.id===i&&(i<pets.length?p.wild===undefined:wildOK(p.wild))))&&
      (x.hatch===null||(petOK(x.hatch)&&int(x.hatch.id,8)&&x.pets[x.hatch.id]))&&
      int(x.companion,x.pets.length-1,-1)&&(x.companion<0||x.pets[x.companion])&&
      G.Furnace.valid(x.furnace,x)&&T.valid(x)&&
      int(x.style,4,-1)&&vec(x.mastery,5,10)&&vec(x.merit,G.schools.length)&&vec(x.rank,G.schools.length,5)&&int(x.floor,maxFloor)&&
      vec(x.depths,10,3)&&int(x.runes);
  }
  function validGear(g){
    return g.gem===undefined&&(g.attune===undefined||int(g.attune,2))&&
      (g.mark===undefined||int(g.mark,G.Temper.marks.length-1,1))&&
      (g.star===undefined||(g.star===true&&g.hunt===undefined&&g.seal===undefined&&g.firstClear===undefined&&
        g.q===5&&g.zone===G.starRelic.zone&&g.slot===G.starRelic.slot))&&
      (g.hunt===undefined||(int(g.hunt,bossGear.length-1)&&g.seal===undefined&&g.q===5&&
        g.zone===bossGear[g.hunt].zone&&g.slot===bossGear[g.hunt].slot))&&
      (g.seal===undefined||(int(g.seal,legacySealSlots.length-1)&&g.zone===g.seal+6&&g.q===5&&g.slot===legacySealSlots[g.seal]))&&
      (g.pins===undefined||(Array.isArray(g.pins)&&g.pins.length<g.mods.length&&
      new Set(g.pins).size===g.pins.length&&g.pins.every(i=>int(i,g.mods.length-1))));
  }
  // Divine gear keeps its source zone for inscriptions, never for set effects.
  const setZone=g=>g&&!G.divine(g)?g.zone:null;
  function setCounts(equipment){
    const count=list(sets.length);
    for(const g of equipment){
      const z=setZone(g);
      if(z!=null)count[z]++;
    }
    return count;
  }
  function resonantSet(s,equipment=s.equip){
    const x=s.paths,z=setZone(equipment[0]);
    return z!=null&&equipment.length===4&&schoolsBySet[z]===x.style&&x.mastery[x.style]>=6&&
      equipment.every(g=>setZone(g)===z)?z:-1;
  }
  function add(s,equipment,a,apply){
    const x=s.paths;
    if(!x)return;
    const count=setCounts(equipment);
    for(const it of equipment)if(it){
      if(it.attune!=null){const [,k]=attunements[it.attune];a[k]+=G.Temper.attune(it)[it.attune]}
      const power=G.relicInfo(it);
      if(power?.key)apply(power.key,power.value,power.name+'专属')
    }
    for(let z=0;z<count.length;z++)if(count[z]>=2){
      const [name,key,v,key2,v2]=sets[z];
      apply(key,v,name+'两件');if(count[z]===4)apply(key2,v2,name+'四件');
    }
    apply('speed',x.build[1]*arrayBonus,'聚灵阵');
    const buddy=x.pets[x.companion];
    if(buddy){
      const [,key,v]=traits[buddy.trait];a[key]+=v*(buddy.rare?2:1);
      if(x.companion===7){a.atk+=10;a.hp+=10;a.def+=10}
    }
    if(x.artifact===0)a.crit+=artifactStats(s).crit;
    if(T.legacyMap(x))apply('speed',5+x.artLv,'旧版离线修炼');
    const rank=x.rank[s.sect]||0;
    a.atk+=rank*3;apply('speed',rank*3,'宗门身份');
    if(x.style===0)a.crit+=styleStats(s).crit;
    if(x.style===1)a.arts+=styleStats(s).arts;
    if(x.style===2){const stats=styleStats(s);a.hp+=stats.hp;a.atk+=stats.atk}
  }
  const petNeed=p=>p.lv*25;
  function petXp(s,p,n){
    const cap=G.Road.limit(s.lv).pet;
    if(!p||p.lv>=cap)return;
    p.xp+=n;
    while(p.lv<cap&&p.xp>=petNeed(p)){p.xp-=petNeed(p);p.lv++}
    if(p.lv>=30)p.xp=0;
  }
  const feedXP=100;
  function feedPreview(s,p){
    const next={...p};
    petXp(s,next,feedXP);
    return next;
  }
  const petMutation=.04;
  function petRoll(i,rng){
    return {id:i,power:50+pick(51,rng),growth:80+pick(71,rng),trait:pick(traits.length,rng),
      rare:rng()<petMutation,lv:1,xp:0,evo:false};
  }
  // A stored egg replaces the entire capture cost. Wild companions have no egg pool.
  function petWashCost(x,i){
    if(!int(i,pets.length-1)||!x.pets[i]||x.pets[i].wild)return null;
    return x.eggs[i]?0:pets[i].capture;
  }
  const buildCost=l=>Math.round(30*2.25**l);
  const buildSupply=l=>[0,1,2,4,8,20,40,80,150,300][l]||0;
  // The quote follows the pet, so changing realms never raises a new pet's first meal.
  const feedCost=lv=>[1,3,6,12,24,48][Math.floor((lv-1)/5)];
  const canFeed=(x,p)=>x.fruit>=feedCost(p.lv)||x.herbs>=5*feedCost(p.lv);
  const temperCores=[0,1,2,3,4,10,24,48,90,150,0];
  // Only spend early-zone cores here. The final four are available for smithing and boss recipes.
  function temperQuote(x){
    const need=temperCores[x.artLv],iron=8*need;
    let left=need;
    const parts=x.cores.slice(0,6).map(stock=>{
      const take=Math.min(left,stock);left-=take;return take;
    });
    return {need,iron,parts,left};
  }
  const wares=[['herbs','灵草',15],['iron','玄铁',20],['fruit','灵果',15],['wisdom','心得',10],['sand','洗髓砂',30]];
  // 一刀问仙. All quotes and payouts are integer percentages of the stake.
  const quarry=(()=>{
    const baseCost=100,multipliers=[1,2,5,10,50,100,250];
    const prices=multipliers.map(m=>baseCost*m),maxCost=prices[prices.length-1];
    // Saves through V20.178 carry realm-based stakes, including 20-stone purchases.
    const legacyPrices=[0,100,200,400,600,1000,1600,2000,3000];
    const rows=(name,risk,unlock,data,weights)=>({name,risk,unlock,weights,
      grades:data.map(([title,quote,chance,win,loss,refund=0],row)=>{
        // The same core settles either cut. Coverage never rerolls an outcome.
        const keep=v=>100+v*(quote-100)/quote;
        return {title,quote,chance,win,loss,refund,weight:weights[1][row]/10,
          cover:quote>100&&loss<100?{win:keep(win),loss:keep(loss)}:null};
      })});
    // Opening weights in thousandths: 厚底, 平料, 星胎. Integer thresholds
    // preserve the small 6.6% and 13.4% branches exactly. Every row has
    // conditional EV = its quote, every profile has total EV = 95%.
    const types=[
      rows('青纹石','稳健',1,[['浅青薄玉',75,25,150,50],['温润灵玉',100,50,150,50],['碧玉凝髓',150,25,300,100]],
        [[500,350,150],[600,200,200],[700,50,250]]),
      rows('赤焰石','均衡',1,[['灰白裂纹',40,20,200,0],['翠玉流光',125,50,200,50],['紫气东来',250,25,1000,0]],
        [[450,484,66],[500,400,100],[550,316,134]]),
      rows('混沌石','高风险',2,[['灵气散尽',50,25,140,0,15],['星辰残光',100,20,200,0,60],['大道显化',600,20,3000,0]],
        [[400,570,30],[600,350,50],[800,130,70]])
    ];
    // Never reprice legacy cores already paid for, or their saved receipts.
    const oldChaos=[200,500].map((win,i)=>({...types[2].grades[i],win,refund:0}));
    const grade=p=>p.v===undefined&&p.kind===2&&p.row<2?oldChaos[p.row]:types[p.kind].grades[p.row];
    const amount=(p,rate)=>p.cost*rate/100;
    const modes=['直接出售','封本取芯','全石取芯'];
    function rate(p,mode){
      const g=grade(p);
      if(mode===0)return g.quote;
      if(mode===2&&p.refund)return 100;
      return (mode===1?g.cover:g)?.[p.hit?'win':'loss'];
    }

    const roles=['厚底','平料','星胎'],features=['松花','金线','蟒带','裂绺','灵雾','沙眼'];
    const layouts=['交纹','分脉','连生','藏锋','双生','迷雾'];
    const tools=['叩石听音','灵灯透照','清水洗石','神识探查'];
    const signs=[
      ['回声沉厚','一声即止','清鸣两响'],
      ['暖光沉底','微光均匀','星芒聚心'],
      ['水线连成一片','水珠均匀散开','水珠聚成星点'],
      ['灵脉沉稳如山','灵息平缓','星火忽明忽灭']
    ];
    const mines=['青竹林','寒月洞','大荒泽','幽冥渊','太初雷狱'];
    // Source changes daily. The inspection is tied to the table, across all
    // price points and ore types, and pins its origin even over midnight.
    const veins=[[0,1,2],[3,1,1],[5,0,2],[2,3,0],[2,1,3]];
    const letters='甲乙丙丁';
    function shuffle(items,random){
      for(let i=items.length-1;i>0;--i){
        const j=random(i+1);
        [items[i],items[j]]=[items[j],items[i]];
      }
      return items;
    }
    // Reproducible tabletop only; neither the window nor the core uses this
    // stream. Their two independent draws happen at purchase and are saved.
    function deck(s,day,seq,salt){
      let n=(s.created^Math.imul(day,0x85ebca6b)^Math.imul(seq,0x9e3779b1)^salt)>>>0;
      return max=>{
        n=(n+0x6d2b79f5)>>>0;
        let x=Math.imul(n^(n>>>15),n|1);
        x^=x+Math.imul(x^(x>>>7),x|61);
        return Math.floor(((x^(x>>>14))>>>0)*max/4294967296);
      };
    }
    function board(s,day,seq,checked){
      const mine=day%mines.length,[a,b,tool]=veins[mine],A=1<<a,B=1<<b,L=features[a],R=features[b];
      const order=shuffle([0,1,2,3,4,5],deck(s,0,Math.floor(seq/6),731));
      if(seq<6){const i=order.indexOf(0);[order[0],order[i]]=[order[i],order[0]]}
      const layout=order[seq%6],deal=deck(s,day,seq,269);
      const rules=[
        [[A,A|B,B,0],'厚底必有'+L+'，星胎必有'+R+'。','两种纹路交在一处，辨一块常能看出另两块。'],
        [[A,A,B,B],'厚底必有'+L+'，星胎必有'+R+'。','先想好找哪一种，再从对应的两块里选一块鉴定。'],
        [[A,B,A,B],'厚底有'+L+'，星胎有'+R+'，二者相邻。','首尾不相连。两端的石头各自只有一位邻居。'],
        [[0,0,A,B],'星胎藏在素皮里，厚底不带'+R+'。','一块素皮若是厚底或平料，另一块便是星胎。'],
        [[A,A,B,B],'厚底和星胎同纹，另外两块都是平料。','同矿双生，若遇厚底或星胎，可以再看同纹的那块。'],
        [[A,A,B,16],'灵雾中必有厚底或星胎。雾外，厚底有'+L+'，星胎有'+R+'。','先辨雾中那块，能排除另一种特殊料的一部分位置。']
      ];
      const [skins,rule,hint]=rules[layout];
      if(layout===2){if(deal(2))skins.reverse()}else shuffle(skins,deal);
      // Enumerate admissible placements before looking at a single answer.
      // Each pair represents exactly one layout (the two 平料 are identical).
      const all=[];
      for(let t=0;t<4;t++)for(let z=0;z<4;z++){
        if(t===z)continue;
        const l=skins[t],r=skins[z];
        const match=layout===3?l!==B&&r===0:layout===4?l===r:
          layout===5?(l===16&&r===B)||(l===A&&r===16):
          (l&A)&&(r&B)&&(layout!==2||Math.abs(t-z)===1);
        if(match)all.push(skins.map((_,i)=>i===t?0:i===z?2:1));
      }
      const answer=all[deck(s,day,seq,1783)(all.length)];
      const possible=checked<0?all:all.filter(row=>row[checked]===answer[checked]);
      const certain=(choices,i)=>choices.every(row=>row[i]===choices[0][i]);
      const known=skins.map((_,i)=>certain(possible,i));
      const inferred=known.some((yes,i)=>yes&&i!==checked&&!certain(all,i));
      return {layout,mine,tool,rule,hint,checked,skins,answer,possible,known,inferred,solved:known.every(Boolean)};
    }
    function status(s){
      const h=s.paths.quarry,today=G.Bonds.today(s.clock),checked=h?.checked??-1;
      const day=checked>=0?h.day:Math.max(today,h?.day??today);
      return {day,checked,realm:G.realm(s.lv),count:h?.count||0,pending:h?.pending};
    }
    // Only reveal deductions. Selection cannot read which possible answer was
    // chosen. For each slot, mix exact weights over all remaining placements.
    function slotInfo(type,skin,choices,i){
      const counts=roles.map((_,r)=>choices.filter(row=>row[i]===r).length);
      const odds=counts.map(n=>100*n/choices.length);
      const weights=type.grades.map((_,j)=>counts.reduce((v,n,r)=>v+n*type.weights[r][j],0)/(10*choices.length));
      const result=[0,0,0,0];
      type.grades.forEach((g,j)=>{
        const add=(v,w)=>{result[v===0?0:v===100?1:v>100?2:3]+=weights[j]*w/100};
        add(g.win,g.chance);add(100,g.refund);add(g.loss,100-g.chance-g.refund);
      });
      const [empty,even,profit,partial]=result;
      const skinName=features.filter((_,j)=>skin&(1<<j)).join('')||'素皮';
      return {skin,skinName,role:counts.indexOf(choices.length),odds,weights,empty,even,profit,partial,
        peak:weights[2]*type.grades[2].chance/100};
    }
    function table(s,kind,p){
      const reveal=p?.v===2&&int(p.seq)&&p.seq<(s.paths.quarry?.count||0),q=reveal?p:status(s);
      const b=board(s,q.day,reveal?p.seq:q.count,q.checked);
      const {layout,mine,tool,rule,hint,checked,inferred,solved}=b;
      const feedback=checked<0?'':letters[checked]+'石 · '+signs[tool][b.answer[checked]]+' · '+roles[b.answer[checked]];
      const choices=reveal?[b.answer]:b.possible;
      const slots=b.skins.map((v,i)=>slotInfo(types[reveal?p.kind:kind],v,choices,i));
      return {layout,mine,tool,rule,hint,checked,feedback,inferred,solved,slots,
        layoutName:layouts[layout]+'局',mineName:mines[mine],toolName:tools[tool]};
    }
    function stamp(s,day,seq,checked,slot){
      const b=board(s,day,seq,checked);
      const {layout,mine,tool,solved,inferred}=b;
      return {v:2,day,seq,checked,slot,layout,mine,tool,solved,inferred,skin:b.skins[slot],role:b.answer[slot],known:b.known[slot]};
    }
    const fresh=()=>({count:0,spent:0,paid:0,top:0,best:0,recent:[],pending:null});
    function valid(s){
      const h=s.paths.quarry;
      if(h===undefined)return true;
      if(!h||!int(h.day,2e6)||!int(h.count)||!int(h.spent,h.count*maxCost,h.count*20)||h.spent%20||
         !int(h.paid,h.spent*30)||!int(h.top,maxCost*29)||!int(h.best,3000)||!Array.isArray(h.recent))return false;
      if(h.checked===undefined){
        if(!int(h.used,3,1)||h.count<h.used)return false; // V1 history only
      }else if(!int(h.checked,3,-1)||(h.checked>=0&&h.pending!==null))return false;
      const stone=(p,seq)=>{
        if(!p||!int(p.kind,2)||!int(p.row,2)||typeof p.hit!=='boolean'||
          !int(p.realm,G.realm(s.lv),types[p.kind].unlock))return false;
        if(p.multiple===undefined){
          const old=legacyPrices[p.realm];
          if(p.cost!==old&&p.cost!==old/5)return false;
        }else if(p.v!==2||!multipliers.includes(p.multiple)||p.cost!==baseCost*p.multiple)return false;
        if(p.v===undefined)return p.refund===undefined&&p.role===undefined&&p.seq===undefined;
        if(p.v!==2||!int(p.day,h.day)||p.seq!==seq||!int(p.slot,3)||!int(p.checked,3,-1)||
          typeof p.refund!=='boolean'||(p.refund&&(!grade(p).refund||p.hit)))return false;
        const actual=stamp(s,p.day,seq,p.checked,p.slot);
        return Object.keys(actual).every(k=>p[k]===actual[k]);
      };
      if(h.pending!==null&&(!stone(h.pending,h.count-1)||h.spent<h.pending.cost||h.pending.mode!==undefined))return false;
      const count=h.count-(h.pending?1:0);
      if(h.recent.length!==Math.min(count,6))return false;
      let spent=h.pending?.cost||0,paid=0,top=0,best=0;
      for(const [i,p] of h.recent.entries()){
        if(!stone(p,count-i-1)||!int(p.mode,2))return false;
        const r=rate(p,p.mode);if(!int(r,3000))return false;
        spent+=p.cost;paid+=amount(p,r);top=Math.max(top,amount(p,r)-p.cost);best=Math.max(best,r);
      }
      if(!stoneCollection.valid(h,rate))return false;
      return count<=6?spent===h.spent&&paid===h.paid&&top===h.top&&best===h.best:
        spent<=h.spent&&paid<=h.paid&&top<=h.top&&best<=h.best;
    }
    function quote(s,kind,size,slot=0){
      const q=status(s),ok=int(kind,2)&&int(size,prices.length-1)&&int(slot,3),type=types[kind];
      const cost=ok?prices[size]:0;
      const reason=!ok?'请选择原石和金额':
        q.pending?'请先处理已开窗的原石':q.realm<1?'筑基期开放':q.realm<type.unlock?'金丹期开放':
        s.stones<cost?'灵石不足，还差 '+(cost-s.stones).toLocaleString('en-US')+' 灵石':
        s.stones+cost*(type.grades[2].win/100-1)>1e12?'灵石将超出上限':'';
      return {...q,kind,size,slot,cost,reason,weights:ok?table(s,kind).slots[slot].weights:[]};
    }
    // Swap a new ledger in one step. A failed local checkpoint restores both
    // the exact previous ledger (even an old save with no ledger) and balance.
    function commit(s,ledger,delta,save){
      const before=s.paths.quarry,balance=s.stones;
      s.paths.quarry=ledger;s.stones+=delta;
      let ok=false;
      try{ok=!save||save()}finally{
        if(!ok){
          s.stones=balance;
          if(before)s.paths.quarry=before;else delete s.paths.quarry;
        }
      }
      return ok?'':'保存失败，未扣费或结算，请检查存储空间';
    }
    function inspect(s,slot,save){
      const q=status(s);
      if(q.realm<1)return '筑基期开放';
      if(q.pending||!int(slot,3))return '请选择石台上的原石';
      if(q.checked>=0)return '这桌已经鉴定过了';
      const h={...(s.paths.quarry||fresh()),day:q.day,checked:slot};
      delete h.used;
      // Compute from a detached ledger so an interrupted write cannot
      // consume the single inspection or unlock a title.
      const t=table({...s,paths:{quarry:h}},0);
      stoneCollection.onInspect(h,t);
      return commit(s,h,0,save);
    }
    function buy(s,kind,size,offer,rng=Math.random,save){
      const q=quote(s,kind,size,offer?.slot);
      if(q.reason)return q.reason;
      if(!offer||['count','cost','day','realm','kind','size','slot','checked'].some(k=>offer[k]!==q[k]))
        return '报价已变化，请重新确认';
      const h=s.paths.quarry||fresh(),details=stamp(s,q.day,q.count,q.checked,q.slot);
      const roll=rng()*1000,weights=types[kind].weights[details.role];
      const row=roll<weights[0]?0:roll<1000-weights[2]?1:2;
      const g=types[kind].grades[row],core=rng()*100,hit=core<g.chance;
      const pending={...details,kind,row,realm:q.realm,multiple:multipliers[size],cost:q.cost,hit,refund:!hit&&core<g.chance+g.refund};
      const next={...h,day:q.day,checked:-1,count:q.count+1,spent:h.spent+q.cost,pending};
      delete next.used;
      return commit(s,next,-q.cost,save);
    }
    function finish(s,seq,mode,save){
      const h=s.paths.quarry,p=h?.pending;
      if(!p||seq!==h.count||!int(mode,2))return '请重新查看原石';
      const r=rate(p,mode);
      if(r==null)return '这块原石不能封本';
      // Passive income may have filled the wallet since purchase. Checking
      // the hidden payout would let an overflow warning reveal a winning core
      // before committing to the chosen option. Only use public amounts here.
      const g=grade(p),ceiling=mode===0?g.quote:mode===1?g.cover.win:g.win;
      if(s.stones+amount(p,ceiling)>1e12)return '请先留出 '+amount(p,ceiling)+' 灵石的到账空间';
      const payout=amount(p,r);
      const receipt={...p,mode};
      const next={...h,pending:null,paid:h.paid+payout,top:Math.max(h.top,payout-p.cost),
        best:Math.max(h.best,r),recent:[receipt,...h.recent.slice(0,5)]};
      stoneCollection.onFinish(next,receipt,r);
      return commit(s,next,payout,save);
    }
    return {types,baseCost,multipliers,prices,modes,roles,features,layouts,tools,mines,grade,amount,rate,status,table,inspect,quote,buy,finish,valid};
  })();
  const marketLimits=[600,1800,5000,9000,14000,22000,32000,42000,60000];
  function allowance(s){
    const x=s.paths,day=G.Bonds.today(s.clock),limit=marketLimits[G.realm(s.lv)];
    const used=x.market&&x.market.day>=day?x.market.used:0;
    return {day:Math.max(day,x.market?.day??0),limit,used,left:Math.max(0,limit-used)};
  }
  function sellable(s,i){
    if(!int(i,wares.length-1))return 0;
    const [key,,price]=wares[i];
    return Math.min(Math.floor(s.paths[key]/10),Math.floor(allowance(s).left/price),Math.floor((1e12-s.stones)/price));
  }
  function trade(s,i,lots){
    if(!Number.isSafeInteger(lots)||lots<=0||lots>sellable(s,i))return '库存或今日额度不足';
    const [key,name,price]=wares[i],gain=lots*price,{day,used}=allowance(s);
    s.paths[key]-=lots*10;s.stones+=gain;s.paths.market={day,used:used+gain};
    G.log(s,'坊市出售'+name+' ×'+lots*10+'，灵石 +'+gain+'。','gold');
    return '';
  }
  const learnCost=l=>[10,40,90,160,400,1200,3200,9000,16000,28000][l]??0;
  const success=x=>Math.min(100,72+3*x.build[3]+(x.artifact===1?8+x.artLv:0));
  function yields(x,full=true){
    const m=full&&T.legacyMap(x)?mapYield(x):1;
    return [Math.ceil(x.build[0]*m),Math.ceil(x.build[2]*m),x.build[2]*10,x.build[4]*3,x.build[5]*2];
  }
  function clock(s,ms){
    const x=s.paths;x.rest+=ms;
    const held=T.legacyMap(x)?x.mapHold+ms:0;
    x.mapHold=Math.min(harvestMinutes*60000,held);
    while(x.rest>=60000){
      x.rest-=60000;x.minutes++;
      if(x.minutes%harvestMinutes!==0)continue;
      // A batch may span several harvests. Only count time up to this harvest.
      const full=held-x.rest>=harvestMinutes*60000;
      const [field,ore,stones,xp,study]=yields(x,full);
      if(full&&(field||ore))record(x,4);
      if(x.crop)x.fruit=Math.min(1e12,x.fruit+field);else x.herbs=Math.min(1e12,x.herbs+field);
      x.iron+=ore;s.stones+=stones;x.wisdom+=study;
      petXp(s,x.pets[x.companion],xp);
      if(x.autoPill>=0&&x.build[3]){
        const made=autoYield(s);
        x.herbs-=basicHerbs*made;s.pills[x.autoPill]+=made;s.crafted+=made;record(x,1,made);
        if(made)G.Caravan.finish(s,2);
      }
    }
  }
  // Each difficulty's first clear guarantees materials. First pet eggs are independent.
  function drops(s,b,id,rng,first=false){
    const x=s.paths,boss=G.isBoss(b),z=b.z,elite=G.elite(z,b.w);
    const materials=first||rng()<(boss?G.zones[z].bossMaterials:materialRate);
    const p=pets.find(k=>k.mob===id&&k.z===z);
    if(p&&!x.eggs[p.id]&&!x.pets[p.id]&&x.hatch?.id!==p.id){
      x.eggs[p.id]++;
      G.log(s,'收得'+G.beasts[id]+'灵卵，可前往万象孵化。','gold');
    }
    if(materials){
      record(x,3,1+z);
      const sect=b.fighter?.sect??s.sect;
      if(sect>=0&&(boss||elite))x.merit[sect]+=boss?2+z:1;
      if(elite){x.herbs=Math.min(1e12,x.herbs+1);x.iron+=1+Math.floor(z/3)}
      if(boss){x.cores[z]++;x.sand+=1+Math.floor(z/3);x.wisdom+=1+z}
    }
    if(boss){
      // Retain the former bonus roll's place in the seeded stream. No item is awarded.
      if(rng()<(.035+.01*z)*rareRate)rng();
    }
    return materials;
  }
  function feedable(s){return G.recycleList(s).filter(it=>!it.pins?.length)}
  const foodValue=it=>(it.zone+1)*(it.q+1)*2;
  function devour(s,ids){
    const x=s.paths;if(!needsEssence(x))return '当前无需吞噬';
    const list=feedable(s).filter(it=>ids.includes(it.id));
    if(!list.length)return '没有可以吞噬的多余装备';
    const gain=list.reduce((n,it)=>n+foodValue(it),0);
    s.bag=s.bag.filter(it=>!list.includes(it));x.essence+=gain;
    return '吞噬 '+list.length+' 件装备，器韵 +'+gain;
  }
  // All costs and prerequisite checks happen before consuming any resource.
  function act(s,key,i=key==='awaken'?s.paths.artifact:(key==='petWash'||key==='petAgain')?-1:0,rng=Math.random){
    const x=s.paths,sect=s.sect;
    if(!int(i,100))return '操作无效';
    switch(key){
      case 'build':{
        if(i>=buildings.length)return '建筑不存在';
        const l=x.build[i];if(l>=10)return '建筑已满级';
        if(s.stones<buildCost(l))return '灵石不足';
        const need=buildSupply(l);
        if(x.herbs<need||x.iron<need)return '升级需要灵草、玄铁各 '+need+' 份';
        x.herbs-=need;x.iron-=need;
        s.stones-=buildCost(l);x.build[i]++;return buildings[i][0]+'升至 '+(l+1)+' 级';
      }
      case 'sow':
        if(!x.build[0])return '请先开辟灵田';
        x.crop=1-x.crop;return x.crop?'改种灵果':'改种灵草';
      case 'fire':
        if(!fires[i])return '火候无效';
        x.fire=i;return '已切换至'+fires[i];
      case 'herbReserve':
        if(i>=reserves.length)return '留存量无效';
        x.herbReserve=reserves[i];return '自动炼丹保留 '+x.herbReserve+' 株灵草';
      case 'pillTarget':
        if(i>=targets.length)return '库存目标无效';
        x.pillTarget=targets[i];return x.pillTarget?'自动补至 '+x.pillTarget+' 枚':'自动炼丹不限库存';
      case 'autoBrew':
        if(!x.build[3]||i>3)return '请先建造丹炉';
        x.autoPill=i-1;return i?'自动炼制'+G.pills[i-1].name:'已停炉';
      case 'capture':{
        const d=pets[i];
        if(!d)return '未知灵宠';
        if(x.cores[d.z]<d.capture)return '需 '+d.capture+' 枚'+G.zones[d.z].prefix+'精魄';
        if(x.eggs[i]>=1e12)return '灵卵已满';
        x.cores[d.z]-=d.capture;x.eggs[i]++;return '捕获灵卵 ×1';
      }
      case 'petAgain':case 'petWash':case 'hatch':{
        const again=key==='petAgain';
        if(again){
          if(x.hatch?.id!==i)return '请重新查看待选灵宠';
          if(x.hatch.rare!==false)return '请先决定变异灵宠的去留';
          if(x.fruit>=1e12)return '灵果已满';
        }else if(x.hatch)return '请先决定新灵宠的去留';
        const cost=key==='hatch'?0:petWashCost(x,i);
        if(cost===null)return '仅已孵化的灵宠可洗练';
        if(!cost&&!x.eggs[i])return '没有该灵卵';
        const z=pets[i].z;
        if(cost&&x.cores[z]<cost)return '需 '+cost+' 枚'+G.zones[z].prefix+'精魄';
        const baby=petRoll(i,rng);
        if(cost)x.cores[z]-=cost;else x.eggs[i]--;
        if(again)x.fruit++;
        if(x.pets[i]){x.hatch=baby;return '孵化成功，请对比天赋'}
        x.pets[i]=baby;if(x.companion<0)x.companion=i;
        return (baby.rare?'变异灵宠降生！':'孵化成功')+(x.companion===i?' · 已出战':'');
      }
      case 'adopt':{
        if(!x.hatch)return '没有待选灵宠';
        if(x.fruit>=1e12)return '灵果已满';
        const n=x.hatch.id,old=x.pets[n];
        if(i)x.pets[n]={...x.hatch,lv:old.lv,xp:old.xp,evo:old.evo};
        x.hatch=null;x.fruit++;return '已保留'+(i?'新':'原')+'天赋，灵果 +1';
      }
      case 'deploy':
        if(!x.pets[i])return '尚未孵化';
        x.companion=x.companion===i?-1:i;return x.companion===i?'灵宠已出战':'灵宠休息中';
      case 'feed':{
        const p=x.pets[i];
        if(!p||p.lv>=30)return '无法继续培养';
        if(p.lv>=G.Road.limit(s.lv).pet)return '当前境界的灵宠培养已达上限';
        const cost=feedCost(p.lv);
        if(!canFeed(x,p))return '需要 '+cost+' 枚灵果或 '+5*cost+' 株灵草';
        if(x.fruit>=cost)x.fruit-=cost;else x.herbs-=5*cost;
        petXp(s,p,feedXP);return '灵宠经验 +'+feedXP;
      }
      case 'evolve':{
        const p=x.pets[i];
        if(!p||p.lv<5||p.evo)return '需未进化且达到 5 级';
        const z=(p.wild||pets[i]).z;
        if(x.cores[z]<3||s.stones<150)return '需要 3 枚'+G.zones[z].prefix+'精魄与 150 灵石';
        s.stones-=150;x.cores[z]-=3;p.evo=true;return '灵宠化形成兽，协战伤害提升 60%';
      }
      case 'claimTreasure':case 'bind':case 'cancelSwap':case 'awaken':
      case 'inquire':case 'form':case 'shape':case 'shadow':return T.act(s,key,i);
      case 'temper':{
        const l=x.artLv;
        if(!l||l>=10)return '无法继续祭炼';
        if(l>=G.Road.limit(s.lv).art)return '当前境界的法宝祭炼已达上限';
        if(x.essence<artNeed(l)||s.stones<100*l)return '器韵或灵石不足';
        const q=temperQuote(x);
        if(q.left||x.iron<q.iron)return '需要前六境精魄共 '+q.need+' 枚、玄铁 '+q.iron+' 份';
        x.iron-=q.iron;q.parts.forEach((take,j)=>x.cores[j]-=take);
        x.essence-=artNeed(l);s.stones-=100*l;x.artLv++;return '祭炼成功，法宝 '+x.artLv+' 阶';
      }
      case 'style':
        if(sect<0||!styles[i])return '先拜入一个宗门';
        x.style=i;return '已运转'+styles[i][0]+'心法';
      case 'study':{
        if(sect<0||!styles[i])return '先拜入一个宗门';
        const l=x.mastery[i];
        if(l>=10)return '流派已圆满';
        if(l>=G.Road.limit(s.lv).style)return '当前境界的心法精进已达上限';
        if(x.wisdom<learnCost(l))return '心得不足，可建造藏经阁';
        x.wisdom-=learnCost(l);x.mastery[i]++;return styles[i][0]+'精进至 '+(l+1)+' 重';
      }
      case 'donate':
      case 'exchange':return sectTrade(s,key,i,1);
      case 'promote':{
        if(sect<0)return '请先拜师';
        const next=x.rank[sect]+1;
        if(next>=ranks.length)return '已为一宗之主';
        if(s.lv<rankLevel[next]||x.merit[sect]<rankCost[next])return '境界或贡献不足';
        x.merit[sect]-=rankCost[next];x.rank[sect]=next;return '晋升为'+ranks[next];
      }
      case 'brew':
      case 'brewTen':return brew(s,i,key==='brew'?1:brewBatch,rng);
      case 'drink':return drink(s,i)||medicines[Math.floor(i/3)][0]+'生效，时长 +'+(i%3+1)*10+' 分钟';
      case 'smith':{
        const z=Math.floor(i/4),slot=i%4;
        if(!s.clears[z]||!x.build[3])return '需建造丹炉并通关对应秘境';
        if(s.bag.length>=G.BAG)return '先腾出一个行囊位置';
        if(x.cores[z]<2||x.iron<smithIron[z]||s.stones<80*(z+1))return '材料或灵石不足';
        x.cores[z]-=2;x.iron-=smithIron[z];s.stones-=80*(z+1);
        if(rng()*100>=success(x))return '炉火失控，炼器材料损毁';
        const r=rng(),q=r<.08+.01*x.build[3]?4:r<.5?3:2;
        const g=G.makeGear(s,z,slot,q,rng);g.locked=q===4;G.keep(s,g);s.gearCount++;
        G.Caravan.finish(s,3);
        return '炼成'+G.qualities[q]+G.itemName(g)+(g.locked?'，已锁定':'，已收入行囊');
      }
      case 'oreTrade':{
        const r=bossRecipe(s,i);
        if(!r?.owned)return '先铸成对应首领神装';
        if(r.ore<oreTrade.ore)return r.gear.ore+'不足';
        s.bonds.ores[i]-=oreTrade.ore;x.sand+=oreTrade.sand;
        return r.gear.ore+' −'+oreTrade.ore+'，洗髓砂 +'+oreTrade.sand;
      }
      case 'huntForge':{
        const r=bossRecipe(s,i);
        if(!r)return '未知首领神装';
        if(!r.ready)return r.reason;
        // Roll first. A rejected order cannot consume materials or a gear ID.
        const it=G.huntRelic(s,i,rng);
        s.bonds.ores[i]-=r.gear.need;x.cores[r.zone.i]-=r.gear.cores;x.iron-=r.gear.iron;
        G.keep(s,it);s.gearCount++;
        G.Caravan.finish(s,3);
        G.log(s,'首领神装 · '+r.gear.name+'已入神藏','gold');
        return '铸成'+r.gear.name+'，已入神藏';
      }
      default:return '未知操作';
    }
  }

  const washBase=Object.freeze([1,2,3,6,12,24]);
  const washCost=g=>washBase[g.q]*(1+(g.pins?.length||0)*2);
  function gearAction(s,g,key,i=0,rng=Math.random){
    if(!g||![...s.equip,...s.bag,...s.vault].includes(g))return '装备不在行囊中';
    const x=s.paths;
    if(key==='pin'&&int(i,g.mods.length-1)){
      const pins=g.pins||[];
      if(pins.includes(i)){g.pins=pins.filter(k=>k!==i);return '词条已解封'}
      if(pins.length>=g.mods.length-1)return '至少保留一条可洗练词条';
      g.pins=[...pins,i];g.locked=true;return '已锁定词条和装备';
    }
    if(key==='wash'){
      const cost=washCost(g);if(x.sand<cost)return '洗髓砂不足';
      x.sand-=cost;
      g.mods=G.rollMods(g.q,rng,g.mods,g.pins,g.star);g.locked=true;return '洗练完成，装备已锁定';
    }
    if(key==='reforge'){
      if(g.q>=4)return '最高可重铸至仙品';
      if(g.pins?.length)return '请先解除词条锁定';
      const cost=10*(g.q+1);
      if(x.iron<cost||s.stones<cost*20)return '玄铁或灵石不足';
      x.iron-=cost;s.stones-=cost*20;
      g.value=Math.max(g.value+1,Math.round(g.value*(1+(g.q+1)*.38)/(1+g.q*.38)));
      g.q++;g.mods=G.rollMods(g.q,rng);g.locked=true;return '重铸为'+G.qualities[g.q]+'，装备已锁定';
    }
    if(key==='attune'){
      const {reason,cost}=attuneQuote(s,g,i);
      if(reason)return reason;
      x.iron-=cost;
      if(i===3)delete g.attune;
      else g.attune=i;
      g.locked=true;
      return i===3?'已清除灵纹属性':'已选择'+attuneText(i,g)+' · 消耗 '+cost+' 玄铁';
    }
    return '操作不可用';
  }
  function petAttack(s,p=s.paths.pets[s.paths.companion]){
    const x=s.paths;
    if(!p)return 0;
    const base=(.12+p.power*.0015+p.lv*p.growth*.00008)*training(s).combat;
    return base*(p.evo?1.6:1)*(p.rare?1.25:1)*(p.wild&&p.evo&&p.lv>=20?1.15:1)*
      (attackPill(s)===5?1+battlePills[5].value/100:1)*(x.style===4?1+styleStats(s).pet:1);
  }
  // Copy just the combat values, never live references to gear, pets or timers.
  function combatKit(s){
    const x=s.paths,id=x.companion,p=x.pets[id];
    return {balance:root.YunCombat.currentBalance,companion:id,pet:petAttack(s),grown:!!(p?.evo&&p.lv>=20),
      ...(p?.wild&&{wild:{id:p.wild.id,mob:p.wild.mob,spell:p.wild.spell,cd:0}}),
      style:x.style,mastered:x.mastery[x.style]>=8,origin:resonantSet(s),passive:styleStats(s),
      ...(x.relicBook?.skins?.[x.artifact]&&{skin:true}),
      artifact:x.artifact,art:artifactStats(s),soul:!!(x.spirits[3]&&x.deeds[3]>=1000),gold:goldPill(s)};
  }
  // A special following a normal attack only needs this move-specific factor.
  function petMoveGuard(kit){
    if(!kit?.grown)return 1;
    return kit.companion===1?.78:kit.companion===7?.79:kit.companion===8?.84:1;
  }
  function support(s,b,st,critical,target){
    const x=s.kit||combatKit(s),id=x.companion,t=b.round,style=x.passive,art=x.art,origin=x.origin;
    let damage=0,healing=0,stun=false,guard=1,castGuard=1,thorns=0;
    const notes=[];
    let petRaw=0,toxin=0;
    const hit=(name,k)=>{const amount=Math.round(st.atk*k);damage+=amount;notes.push(name);return amount};
    if(x.style===0&&t%3===0)hit('剑气',style.blade);
    if(x.style===1&&t%4===0){for(let j=0;j<b.cd.length;j++)if(b.cd[j])b.cd[j]--;notes.push('凝法')}
    if(x.style===2)thorns=Math.round(st.hp*style.thorns);
    if(x.style===3)toxin=hit('毒伤×'+Math.min(5,b.turn),Math.min(5,b.turn)*style.poison);
    if(x.style===4&&t%2===0)hit('召灵',style.summon);
    if(origin>=0&&(target||b.z!=null)){
      const name=sets[origin][0]+'共鸣';
      if(x.style===0&&critical)hit(name,.6);
      if(x.style===1&&b.turn===1)hit(name,.9);
      if(x.style===2)guard*=.93;
      if(x.style===3&&b.turn>=3)hit(name,.85);
      if(x.style===4&&id>=0&&t%2===0)healing+=.02;
    }
    if(x.mastered){
      if(x.style===0&&critical)hit('叠剑',t%3===0?4.8:2.4);
      if(x.style===1&&t%4===0)healing+=.02;
      if(x.style===2){guard*=.95;if(b.hp<st.hp/2)thorns=Math.round(thorns*1.5)}
      if(x.style===3&&b.turn%3===0){hit('蛊裂',Math.min(5,b.turn)*1.55);guard*=.68}
      if(x.style===4&&t%2===0){hit('双生',style.summon);guard*=.76}
    }
    if(id>=0&&id<pets.length){
      if(x.grown&&(target||b.z!=null)){
        const boss=target?target.boss:G.isBoss(b),move=boss&&(target?target.move:G.special(b,b.turn));
        if(id===0&&b.turn===1){hit('逐风',x.pet*(boss?1:3));guard*=.65}
        if(id===0&&(target?target.elite:G.elite(b.z,b.w)))guard*=.8;
        if(move)guard*=petMoveGuard(x);
        if(id===2&&b.hp<st.hp/2)guard*=.75;
        if(id===3&&critical){
          hit('裂甲',x.pet*1.45);castGuard*=.80;
          if(b.ward)damage+=Math.floor(b.ward*.70);
        }
        if(id===4&&b.rage)guard*=.88;
        if(id===5&&boss&&(target?target.ban:G.aura({...b,turn:b.turn-1})==='ban'))guard*=.88;
        if(id===7&&boss&&b.turn%3===0)healing+=.04;
        if(id===8&&boss)hit('劫雷',x.pet*1.9);
      }
      if(id===4)guard*=.84;if(id===2)guard*=.92;
      if(t%2===0||id===1&&t%5===0){
        const k=x.pet;
        petRaw=hit(pets[id].skill,k*(id===0?1.45:id===8||id===3&&critical?2:1));
        if(id===1&&t%5===0||id===5&&t%6===0)stun=true;
        if(id===5)healing+=.035;
      }
    }
    // Only reduction triggered by the actual cast follows a late action.
    // The enemy evaluates passive reduction and thorns on its own turn.
    if(target?.afterBoss){guard=1;thorns=0}
    const aid={petRaw,toxin,damage,healing,stun,guard:guard*castGuard,thorns,reflect:art.reflect||0,notes};
    if(x.artifact>=0)root.YunCombat.treasureSupport(x,b,st,critical,target||{},s.active||[],aid);
    if(x.gold&&!target?.afterBoss)aid.guard*=goldGuard;
    return aid;
  }
  const towerZone=n=>Math.min(9,Math.floor((n-1)/8));
  function guardian(n,legacy=false,previous=false){
    const z=towerZone(n),pool=G.zones[z].originalMobs;
    const id=n%5===0||n===maxFloor?pool[pool.length-1]:pool[(n-1)%(pool.length-1)];
    const k=1.099**(n-1)*(1+n/32),strong=n%5===0||n===maxFloor;
    const depth=legacy?0:Math.max(0,n-10)/(maxFloor-10);
    const summit=legacy||previous?0:Math.max(0,n-60)/21;
    return {id,hp:Math.round(k*(strong?520:275)*(1+n/50)*(1+depth*(strong?2.1:2.7))*(1+.24*summit)),
      atk:Math.round(k*(strong?29:22)*(n%4===2?1.25:1)*(1+.3*depth)*(1+.42*summit)),def:Math.round(k*(n%4===1?10:5))};
  }
  function towerReward(n){
    return {stones:120*n,wisdom:10+n,iron:3+n,sand:2+n+(n%5===0?3:1)};
  }
  function conquer(s,b,rng){
    if(b.tower!==s.paths.floor+1)throw Error('通天塔层数不符');
    const x=s.paths,r=towerReward(b.tower);
    x.floor++;s.stones+=r.stones;x.wisdom+=r.wisdom;x.iron+=r.iron;x.sand+=r.sand;
    b.reward.stones=r.stones;b.reward.kills=1;b.wins=1;
  }
  return {bind:api=>{G=api;T.bind(api)},quarry,wares,marketLimits,allowance,sellable,trade,buildSupply,temperQuote,init,valid,validGear,migratePetTraits,pets,traits,instincts,insight,buildings,styles,ranks,rankLevel,rankCost,
    adoptWild,teachWild,releaseLock,releaseWild,wildCap,wildFull,validWildBindings,petMutation,petWashCost,
    feedXP,feedPreview,furnaceCapacity,nextFurnaceLevel,
    ...T.api,record,beginLegacy:T.begin,finishLegacy:T.finish,cauldronGuard,
    battlePills,pillGroups,pillGroup,pillBonus,activePill,attackPill,defensePill,goldPill,goldGuard,activatePill,restoreBattlePills,
    shop,sectQuote,sectTrade,migrateResources,medicines,basicHerbs,fires,grades,alchemyRank,brewOdds,brewQuote,brewBatch,medicineStop,drink,reserves,targets,autoYield,attunements,attunePrices,attuneQuote,canAttune,attuneEffect,attuneText,sets,bossGear,bossRecipe,oreTrade,smithIron,towerMods,maxFloor,names,scenery,dress,validCollection,setCounts,resonantSet,setGift,schoolsBySet,add,petNeed,feedCost,canFeed,buildCost,
    learnCost,success,yields,clock,drops,feedable,foodValue,devour,act,washBase,washCost,gearAction,petAttack,combatKit,petMoveGuard,support,
    arrayBonus,essenceBonus,harvestMinutes,harvestIn,materialRate,training,artifactStats,artifactPreview,styleStats,towerZone,guardian,towerReward,conquer};
}
if(typeof module!=='undefined'&&module.exports)module.exports=create;
else root.YunPaths=create;
})(globalThis);
