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
  const treasures=[
    ['诛仙剑','提高暴击率，暴击追加剑气','剑灵 · 剑气伤害提高 35%'],
    ['混元鼎','每四回合回复气血，提高炼丹与炼器成功率','丹灵 · 回合开始时气血不足一半，获得减伤'],
    ['玄黄塔','常驻减伤，适合越境迎战','塔灵 · 反震部分受击伤害'],
    ['万魂幡','收集兽魂，每三回合召灵出击','幡灵 · 每两回合召灵，千魂后召灵当回合减伤 18%'],
    ['山河图','静修与收成加成，每逢偶数回合护体','画灵 · 灵田与玄铁产量翻倍，护体增强']
  ];
  // These are permanent achievements. Progress counts even before the player
  // opens the treasure page, including clears and crafting while offline.
  const treasureQuests=[
    ['竹林试剑','竹海深处，一缕剑气正与你的灵剑共鸣。',[
      ['clear',0,3],['forge',0,1]]],
    ['寒潭炼火','取寒潭之水温养炉火，炼出一炉清气。',[
      ['clear',1,1],['kiln',3,2],['craft',0,12]]],
    ['十层镇岳','身披淬炼法袍，登上十层，取回镇塔金印。',[
      ['tower',0,10],['forge',1,3]]],
    ['幽冥引魂','请灵宠辨认归路，引幽冥渊的游魂入幡。',[
      ['clear',3,5],['pets',0,3]]],
    ['山河入卷','登临凌霄殿，将行过的山河与自己的洞府绘入画卷。',[
      ['clear',4,1],['home',0,30]]]
  ];
  function treasureQuest(s,id){
    const x=s.paths,[name,story,steps]=treasureQuests[id];
    const goals=steps.map(([kind,k,target])=>{
      let label,value;
      switch(kind){
        case 'clear':label='通关'+G.zones[k].name;value=s.clears[k];break;
        case 'forge':label='穿戴'+G.slots[k]+'强化至 +'+target;value=s.equip[k]?.forge||0;break;
        case 'kiln':label='丹炉等级';value=x.build[k];break;
        case 'craft':label='累计炼丹（枚）';value=s.crafted;break;
        case 'tower':label='通天塔通过层数';value=x.floor;break;
        case 'pets':label='孵化不同种类的灵宠';value=x.pets.slice(0,pets.length).filter(Boolean).length;break;
        case 'home':label='洞府建筑总等级';value=x.build.reduce((a,b)=>a+b,0);break;
      }
      return {kind,k,label,value:Math.min(value,target),target,done:value>=target};
    });
    return {name,story,goals,ready:!x.artOwned[id]&&goals.every(g=>g.done)};
  }
  const readyTreasure=s=>treasures.findIndex((_,i)=>!s.paths.artOwned[i]&&treasureQuest(s,i).ready);
  function claimTreasure(s,id){
    const x=s.paths;
    if(!treasures[id])return '法宝不存在';
    if(x.artOwned[id])return '已领取此法宝';
    const q=treasureQuest(s,id);
    if(!q.ready)return '请先完成「'+q.name+'」';
    const first=!x.artOwned.some(Boolean);
    x.artOwned[id]=true;
    const name=treasures[id][0];
    G.log(s,'完成「'+q.name+'」，获得法宝「'+name+'」。','gold');
    if(first){
      switchTreasure(s,id);
      return '获得'+name+(s.run?' · 已预约出战':' · 已出战');
    }
    return '获得法宝 · '+name;
  }
  const deeds=[
    ['暴击触发剑气',100,'次'],['炼成丹药（含自动炼丹）',30,'枚'],
    ['受击时触发护体',200,'次'],['秘境积攒兽魂',300,'点'],['持图完成灵田或灵矿收成',12,'次']
  ];
  const record=(x,id,n=1)=>{
    if(x.artifact===id&&n>0)x.deeds[id]=Math.min(1e12,x.deeds[id]+n);
  };
  const spiritCount=x=>x.spirits.filter(Boolean).length;
  const spiritCost={wisdom:120,essence:200};
  const needsEssence=x=>x.artifact>=0&&(x.artLv<10||
    x.essence<spiritCost.essence*(treasures.length-spiritCount(x)));
  function useTreasure(s,id){
    const x=s.paths;
    x.artifact=id;
    if(!x.artLv)x.artLv=1;
    x.mapHold=0;
    G.log(s,'出战法宝换为「'+treasures[id][0]+'」。','jade');
  }
  function switchTreasure(s,id){
    const x=s.paths,b=s.run;
    if(!treasures[id]||!x.artOwned[id])return '请先完成寻宝任务并领取法宝';
    if(x.artifact===id)return '该法宝已出战';
    if(b){
      if(id===b.nextArtifact)return '已预约此法宝';
      b.nextArtifact=id;
      return '本轮结束后换为'+treasures[id][0];
    }
    useTreasure(s,id);
    return '已出战 · '+treasures[id][0];
  }
  function applySwitch(s,b){
    if(b.nextArtifact==null)return;
    if(s.paths.artOwned[b.nextArtifact])useTreasure(s,b.nextArtifact);
    delete b.nextArtifact;
  }
  function canAwaken(x,i){
    return i>=0&&i<treasures.length&&x.artOwned[i]&&!x.spirits[i]&&x.artLv>=5&&
      x.deeds[i]>=deeds[i][1]&&x.wisdom>=spiritCost.wisdom&&x.essence>=spiritCost.essence;
  }
  const harvestMinutes=5,omenMinutes=60;
  const harvestIn=x=>(harvestMinutes-x.minutes%harvestMinutes)*60000-x.rest;
  const waitingForMap=x=>x.artifact===4&&x.mapHold+harvestIn(x)<harvestMinutes*60000;
  const mapYield=x=>x.spirits[4]?2:1.3;
  const cauldronGuard=s=>.15*training(s).combat;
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
  function autoYield(s,herbs=s.paths.herbs){
    const x=s.paths,id=x.autoPill;
    if(id<0||!x.build[3])return 0;
    const material=Math.floor((herbs-(x.herbReserve||0))/basicHerbs);
    const limit=x.pillTarget?x.pillTarget-s.pills[id]:Infinity;
    return Math.max(0,Math.min(Math.ceil(x.build[3]/3),material,limit));
  }
  const attunements=[['攻击','atk',6,'锋锐'],['防御','def',10,'坚壁'],['暴击率','crit',4,'会心']];
  const attuneCosts=Object.freeze([2,5,10,20,50,100]);
  const canAttune=(s,g)=>s.clears[g.slot]>0||!!(s.paths.legacySlots&(1<<g.slot));
  function attuneEffect(id){
    const [label,,bonus]=attunements[id];
    return label+' +'+bonus+(id===2?' 个百分点':'%');
  }
  const attuneText=id=>id==null||id===3?'留空':attunements[id][3]+' · '+attuneEffect(id);
  // A change is priced by this item's current quality, including a reset to empty.
  function attuneQuote(s,g,id){
    const cost=attuneCosts[g.q],current=(g.attune??3)===id;
    const reason=!int(id,3)||!int(g.q,attuneCosts.length-1)?'无效的淬炼选择':
      !canAttune(s,g)?'首通'+G.zones[g.slot].name+'后开放此部位':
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
  const omens=[
    ['古修遗府','崖下的石门渗出青光。门上两道阵纹，一道将熄，一道已裂。',
      '以力破阵 · 六成得 18 份洗髓砂，失手则无所得','以 80 灵石开门 · 得 6 份洗髓砂与 8 份玄铁'],
    ['云游药师','白发药师携着药篓过桥，邀你辨认一株奇草。',
      '帮忙采药 · 得 18 株灵草','请教药理 · 得 12 点心得与一颗凝元丹'],
    ['残碑剑意','雨水洗去山壁的苔痕，残缺的剑谱浮现出来。',
      '静观石刻 · 得 25 点心得','淬炼法宝 · 增加 40 点器韵'],
    ['山中客商','夜色里亮起一盏灯，来客只收丹药和灵石。',
      '用 3 枚聚灵丹换 15 份洗髓砂','用 160 灵石换 12 份洗髓砂'],
    ['衔星白鹿','雾散时，一头白鹿把灵果推到你脚边。它的角上缠着一张破网，网结上凝着三颗露珠。','剪断罗网 · 灵果 ×6','收下露珠放它走 · 洗髓砂 ×18'],
    ['空舟夜渡','一叶空舟靠了岸，灯下摊着一本浸水的游记。你只来得及救下其中几页。','护住阵图 · 灵纹石 ×2','烘干手记 · 心得 ×36'],
    ['无名小楼','密室里，机关木偶仍一遍遍温着炉火。案上摊着主人的字条：后来人，可替我关窗？','关窗留火 · 金身丹 ×1','熄炉封门 · 玄铁 ×24']
  ];
  const towerMods=['叠甲 · 防御翻倍','狂战 · 攻击提高 25%','再生 · 每回合回血 3%','碎甲 · 忽略 30% 防御'];
  const maxFloor=81;
  const names=[
    ['云游客','十处秘境全部通关',s=>s.clears.every(Boolean)],
    ['凌云客','登顶通天塔',s=>s.paths.floor===81],
    ['破阵师','三种变阵均告捷',s=>s.bonds?.towerBook?.best.every(Boolean)],
    ['长明使','三种变阵均曾全员无倒地',s=>s.bonds?.towerBook?.flawless===7],
    ['山海知交','与八位不同同伴赢过变阵',s=>(s.bonds?.towerBook?.allies||0).toString(2).split('1').length>=9],
    ['试锋','试炼首领首胜',s=>s.bonds?.wolfBest||s.bonds?.honors?.slice(0,7).some(Boolean)],
    ['镇八荒','击败金丹至渡劫的七位试炼首领',s=>s.bonds?.honors?.slice(7).some(Boolean)||s.bonds?.honors?.slice(0,7).every(Boolean)],
    ['纸上春秋','收到三位挚友的短笺并续写结局',s=>s.bonds?.memories?.slice(0,3).every(v=>v>=4)]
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
    {forge:3,combat:.30},{forge:3,combat:.35},{forge:4,combat:.40},
    {forge:6,combat:.55},{forge:10,combat:.80},{forge:12,combat:1}
  ];
  const training=s=>trainingSteps[Math.min(G.realm(s.lv),trainingSteps.length-1)];
  // Use the same effective values for the character sheet and the combat engine.
  function artifactStats(s,id=s.paths.artifact){
    const x=s.paths,l=x.artLv||1,k=training(s).combat,awake=x.spirits[id];
    switch(id){
      case 0:return {crit:Math.round((3+l)*k),blade:(.30+.06*l)*k*(awake?1.35:1)};
      case 1:return {heal:(.04+.009*l)*k,craft:8+l,period:4,shelter:awake?cauldronGuard(s):0};
      case 2:return {guard:(.045+l*.01)*k,reflect:awake ? .22*k : 0};
      case 3:return {strike:(.4+l*.09+Math.min(1,x.deeds[3]/1000))*k,period:awake?2:3};
      case 4:return {speed:5+l,harvest:mapYield(x),ward:(.06+.008*l+(awake?.03:0))*k};
      default:return {};
    }
  }
  function styleStats(s,id=s.paths.style){
    const l=s.paths.mastery[id],k=training(s).combat;
    switch(id){
      case 0:return {crit:Math.round((4+l)*k),blade:(.55+.1*l)*k};
      case 1:return {arts:Math.round((12+l*2)*k)};
      case 2:return {atk:Math.round(Math.max(0,l-7)*15*k),hp:Math.round((12+l*3)*k),thorns:(.035+.006*l)*k};
      case 3:return {poison:(.12+.021*l+.02*Math.max(0,l-7))*k};
      case 4:return {summon:(.54+.1*l+.72*Math.max(0,l-7))*k,pet:(.55+.06*l)*k};
      default:return {};
    }
  }
  function init(){
    return {herbs:12,iron:6,sand:4,wisdom:10,fruit:2,cores:list(10),build:list(6),
      crop:0,autoPill:-1,rest:0,minutes:0,medicine:list(medicines.length*3),effects:list(medicines.length),eggs:list(9),
      pets:Array(9).fill(null),hatch:null,companion:-1,artifact:-1,essence:0,artLv:0,
      artOwned:treasures.map(()=>false),spirits:treasures.map(()=>false),deeds:list(5),mapHold:0,
      style:-1,mastery:list(5),merit:list(G.schools.length),rank:list(G.schools.length),floor:0,omen:-1,depths:list(10),runes:0};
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
  function migrateTreasures(x,queued){
    if(!x||x.artOwned!==undefined)return;
    if(x.spirits===undefined&&x.deeds===undefined&&x.mapHold===undefined){
      if(!int(x.artifact,4,-1)||typeof x.awake!=='boolean'||!int(x.souls)||
        (x.awake&&(x.artifact<0||x.artLv<5)))throw Error('旧法宝记录无效');
      x.spirits=treasures.map((_,i)=>i===x.artifact&&x.awake);
      x.deeds=list(5);x.deeds[3]=x.souls;
      x.mapHold=x.artifact===4?harvestMinutes*60000:0;
      delete x.awake;delete x.souls;
    }
    // V11.8 recorded use, but had no ownership list. Preserve all invested progress.
    x.artOwned=treasures.map((_,i)=>i===x.artifact||i===queued||x.spirits?.[i]===true||x.deeds?.[i]>0);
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
      int(x.companion,x.pets.length-1,-1)&&(x.companion<0||x.pets[x.companion])&&int(x.artifact,4,-1)&&int(x.artLv,10)&&
      ((x.artifact<0)===(x.artLv===0))&&x.awake===undefined&&x.souls===undefined&&
      Array.isArray(x.artOwned)&&x.artOwned.length===5&&x.artOwned.every(v=>typeof v==='boolean')&&
      (x.artifact<0||x.artOwned[x.artifact])&&
      Array.isArray(x.spirits)&&x.spirits.length===5&&x.spirits.every((v,i)=>typeof v==='boolean'&&(!v||x.artOwned[i]&&x.artLv>=5))&&
      vec(x.deeds,5)&&x.deeds.every((v,i)=>!v||x.artOwned[i])&&int(x.mapHold,harvestMinutes*60000)&&(!x.mapHold||x.artifact===4)&&
      int(x.style,4,-1)&&vec(x.mastery,5,10)&&vec(x.merit,G.schools.length)&&vec(x.rank,G.schools.length,5)&&int(x.floor,maxFloor)&&
      int(x.omen,omens.length-1,-1)&&vec(x.depths,10,3)&&int(x.runes);
  }
  function validGear(g){
    return g.gem===undefined&&(g.attune===undefined||int(g.attune,2))&&
      (g.mark===undefined||int(g.mark,3,1))&&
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
      if(it.attune!=null){const [,k,v]=attunements[it.attune];a[k]+=v}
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
    if(x.artifact===4)apply('speed',artifactStats(s).speed,'山河图');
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
  function petRoll(i,rng){
    return {id:i,power:50+pick(51,rng),growth:80+pick(71,rng),trait:pick(traits.length,rng),
      rare:rng()<.04,lv:1,xp:0,evo:false};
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
  const artNeed=l=>25*l*l;
  const learnCost=l=>[10,40,90,160,400,1200,3200,9000,16000,28000][l]??0;
  const success=x=>Math.min(100,72+3*x.build[3]+(x.artifact===1?8+x.artLv:0));
  function yields(x,full=true){
    const m=x.artifact===4&&full?mapYield(x):1;
    return [Math.ceil(x.build[0]*m),Math.ceil(x.build[2]*m),x.build[2]*10,x.build[4]*3,x.build[5]*2];
  }
  function clock(s,ms,rng){
    const x=s.paths;x.rest+=ms;
    const held=x.artifact===4?x.mapHold+ms:0;
    x.mapHold=Math.min(harvestMinutes*60000,held);
    while(x.rest>=60000){
      x.rest-=60000;x.minutes++;
      if(x.omen<0&&x.minutes%omenMinutes===0)discover(s,rng);
      if(x.minutes%harvestMinutes!==0)continue;
      // A batch may span several harvests. Only count time up to this harvest.
      const full=held-x.rest>=harvestMinutes*60000;
      const [field,ore,stones,xp,study]=yields(x,full);
      if(full&&(field||ore))record(x,4);
      if(x.crop)x.fruit+=field;else x.herbs+=field;
      x.iron+=ore;s.stones+=stones;x.wisdom+=study;
      petXp(s,x.pets[x.companion],xp);
      if(x.autoPill>=0&&x.build[3]){
        const made=autoYield(s);
        x.herbs-=basicHerbs*made;s.pills[x.autoPill]+=made;s.crafted+=made;record(x,1,made);
      }
    }
  }
  function discover(s,rng,z=0){
    s.paths.omen=pick(z>=2?omens.length:4,rng);
    G.log(s,'奇遇「'+omens[s.paths.omen][0]+'」待抉择，可在万象中查看。','gold');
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
      if(elite){x.herbs++;x.iron+=1+Math.floor(z/3)}
      if(boss){x.cores[z]++;x.sand+=1+Math.floor(z/3);x.wisdom+=1+z}
    }
    if(boss){
      // Retain the former bonus roll's place in the seeded stream. No item is awarded.
      // This keeps subsequent gear, medicine and encounter rolls aligned with older saves.
      if(rng()<(.035+.01*z)*rareRate)rng();
      if(x.omen<0&&(!s.clears[z]||rng()<.055*rareRate))discover(s,rng,z);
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
  function encounter(s,choice,rng){
    const x=s.paths,id=x.omen;
    if(id<0||!int(choice,1))return '暂时没有奇遇';
    let reward='';
    if(id===0){
      if(choice){
        if(s.stones<80)return '还需 80 灵石';s.stones-=80;x.iron+=8;
        x.sand+=6;reward='洗髓砂 +6，玄铁 +8';
      }else if(rng()<.6){
        x.sand+=18;reward='破阵成功，洗髓砂 +18';
      }else reward='阵纹碎裂，宝物归尘';
    }else if(id===1){
      if(choice){x.wisdom+=12;x.medicine[0]++;reward='心得 +12，凝元丹 ×1'}
      else{x.herbs+=18;reward='灵草 +18'}
    }else if(id===2){
      if(choice){x.essence+=40;reward='器韵 +40'}
      else{x.wisdom+=25;reward='心得 +25'}
    }else if(id===4){
      if(choice){x.sand+=18;reward='洗髓砂 +18'}else{x.fruit+=6;reward='灵果 +6'}
    }else if(id===5){
      if(choice){x.wisdom+=36;reward='心得 +36'}else{x.runes+=2;reward='灵纹石 +2'}
    }else if(id===6){
      if(choice){x.iron+=24;reward='玄铁 +24'}else{x.medicine[1]++;reward='金身丹 ×1'}
    }else if(choice){
      if(s.stones<160)return '还需 160 灵石';s.stones-=160;
      x.sand+=12;reward='洗髓砂 +12';
    }else{
      if(s.pills[0]<3)return '需要 3 枚聚灵丹';s.pills[0]-=3;x.sand+=15;reward='洗髓砂 +15';
    }
    x.omen=-1;G.log(s,omens[id][0]+' · '+reward,'gold');return reward;
  }
  // All costs and prerequisite checks happen before consuming any resource.
  function act(s,key,i=key==='awaken'?s.paths.artifact:0,rng=Math.random){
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
      case 'hatch':{
        if(x.hatch)return '请先决定新灵宠的去留';
        if(!x.eggs[i])return '没有该灵卵';
        x.eggs[i]--;const baby=petRoll(i,rng);
        if(x.pets[i]){x.hatch=baby;return '孵化成功，请对比天赋'}
        x.pets[i]=baby;if(x.companion<0)x.companion=i;
        return (baby.rare?'变异灵宠降生！':'孵化成功')+(x.companion===i?' · 已出战':'');
      }
      case 'adopt':{
        if(!x.hatch)return '没有待选灵宠';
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
        petXp(s,p,100);return '灵宠经验 +100';
      }
      case 'evolve':{
        const p=x.pets[i];
        if(!p||p.lv<5||p.evo)return '需未进化且达到 5 级';
        const z=(p.wild||pets[i]).z;
        if(x.cores[z]<3||s.stones<150)return '需要 3 枚'+G.zones[z].prefix+'精魄与 150 灵石';
        s.stones-=150;x.cores[z]-=3;p.evo=true;return '灵宠化形成兽，协战伤害提升 60%';
      }
      case 'claimTreasure':return claimTreasure(s,i);
      case 'bind':return switchTreasure(s,i);
      case 'cancelSwap':
        if(s.run?.nextArtifact!==i)return '该预约已结束';
        delete s.run.nextArtifact;return '已取消换宝';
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
      case 'awaken':{
        const id=x.artifact;
        if(id<0)return '请先让法宝出战';
        if(id!==i)return '请先让此法宝出战';
        if(x.spirits[id])return '器灵已经苏醒';
        if(x.deeds[id]<deeds[id][1])return '请先完成这件法宝的修行目标';
        if(!canAwaken(x,id))return '需五阶法宝、120 心得与 200 器韵';
        x.spirits[id]=true;x.wisdom-=spiritCost.wisdom;x.essence-=spiritCost.essence;
        G.log(s,treasures[id][0]+'器灵苏醒！','gold');
        return '器灵苏醒 · '+treasures[id][0];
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
        G.log(s,'首领神装 · '+r.gear.name+'已入神藏','gold');
        return '铸成'+r.gear.name+'，已入神藏';
      }
      case 'omen':return encounter(s,i,rng);
      default:return '未知操作';
    }
  }

  const washBase=Object.freeze([1,2,3,6,12,24]);
  const washCost=g=>washBase[g.q]*(1+(g.pins?.length||0)*2);
  function gearAction(s,g,key,i=0,rng=Math.random){
    if(!g||![...s.equip,...s.bag,...s.vault].includes(g))return '装备不在行囊中';
    const x=s.paths;
    if(key==='inscribe'){
      const level=(g.mark||0)+1;
      if(level>3)return '此装备已铭刻天纹';
      const tier=G.tiers[level];
      if(x.depths[g.zone]<level)return '请先通关'+G.zones[g.zone].name+'的'+tier.name+'难度';
      if(x.runes<tier.cost)return '灵纹石不足';
      x.runes-=tier.cost;g.mark=level;g.locked=true;
      return '已铭刻'+tier.mark+'，装备已锁定';
    }
    if(key==='pin'&&int(i,g.mods.length-1)){
      const pins=g.pins||[];
      if(pins.includes(i)){g.pins=pins.filter(k=>k!==i);return '词条已解封'}
      if(pins.length>=g.mods.length-1)return '至少保留一条可洗练词条';
      g.pins=[...pins,i];g.locked=true;return '已锁定词条和装备';
    }
    if(key==='wash'){
      const cost=washCost(g);if(x.sand<cost)return '洗髓砂不足';
      x.sand-=cost;
      g.mods=G.rollMods(g.q,rng,g.mods,g.pins);g.locked=true;return '洗练完成，装备已锁定';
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
      const {cost,reason}=attuneQuote(s,g,i);
      if(reason)return reason;
      x.iron-=cost;
      if(i===3)delete g.attune;
      else g.attune=i;
      return (i===3?'已清除淬炼属性':'已淬炼为'+attunements[i][3])+'，玄铁 −'+cost;
    }
    return '操作不可用';
  }
  function petAttack(s){
    const x=s.paths,p=x.pets[x.companion];
    if(!p)return 0;
    const base=(.12+p.power*.0015+p.lv*p.growth*.00008)*training(s).combat;
    return base*(p.evo?1.6:1)*(p.rare?1.25:1)*(p.wild&&p.evo&&p.lv>=20?1.15:1)*
      (attackPill(s)===5?1+battlePills[5].value/100:1)*(x.style===4?1+styleStats(s).pet:1);
  }
  // Copy just the combat values, never live references to gear, pets or timers.
  function combatKit(s){
    const x=s.paths,id=x.companion,p=x.pets[id];
    return {companion:id,pet:petAttack(s),grown:!!(p?.evo&&p.lv>=20),
      ...(p?.wild&&{wild:{id:p.wild.id,mob:p.wild.mob,spell:p.wild.spell,cd:0}}),
      style:x.style,mastered:x.mastery[x.style]>=8,origin:resonantSet(s),passive:styleStats(s),
      artifact:x.artifact,art:artifactStats(s),soul:!!(x.spirits[3]&&x.deeds[3]>=1000),gold:goldPill(s)};
  }
  function support(s,b,st,critical,target){
    const x=s.kit||combatKit(s),id=x.companion,t=b.round,style=x.passive,art=x.art,origin=x.origin;
    let damage=0,healing=0,stun=false,guard=1,thorns=0;
    const notes=[];
    const hit=(name,k)=>{damage+=Math.round(st.atk*k);notes.push(name)};
    if(x.style===0&&t%3===0)hit('剑气',style.blade);
    if(x.style===1&&t%4===0){for(let j=0;j<b.cd.length;j++)if(b.cd[j])b.cd[j]--;notes.push('凝法')}
    if(x.style===2)thorns=Math.round(st.hp*style.thorns);
    if(x.style===3)hit('毒伤×'+Math.min(5,b.turn),Math.min(5,b.turn)*style.poison);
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
        if(id===1&&move)guard*=.78;
        if(id===2&&b.hp<st.hp/2)guard*=.75;
        if(id===3&&critical){
          hit('裂甲',x.pet*1.45);guard*=.80;
          if(b.ward)damage+=Math.floor(b.ward*.70);
        }
        if(id===4&&b.rage)guard*=.88;
        if(id===5&&boss&&(target?target.ban:G.aura({...b,turn:b.turn-1})==='ban'))guard*=.88;
        if(id===7&&boss){if(move)guard*=.79;if(b.turn%3===0)healing+=.04}
        if(id===8&&boss){hit('劫雷',x.pet*1.9);if(move)guard*=.84}
      }
      if(id===4)guard*=.84;if(id===2)guard*=.92;
      if(t%2===0||id===1&&t%5===0){
        const k=x.pet;
        hit(pets[id].skill,k*(id===0?1.45:id===8||id===3&&critical?2:1));
        if(id===1&&t%5===0||id===5&&t%6===0)stun=true;
        if(id===5)healing+=.035;
      }
    }
    if(x.artifact===0&&critical)hit('诛仙',art.blade);
    if(x.artifact===1){
      if(t%art.period===0){healing+=art.heal;notes.push('鼎息')}
      if(art.shelter&&b.hp<st.hp*.5){guard*=1-art.shelter;notes.push('丹灵护心')}
    }
    if(x.artifact===2)guard*=1-art.guard;
    if(x.artifact===3&&t%art.period===0){
      hit('摄魂',art.strike);
      if(x.soul){guard*=.82;notes.push('魂衣')}
    }
    if(x.artifact===4&&b.turn%2===0){guard*=1-art.ward;notes.push('山河护体')}
    if(x.gold)guard*=goldGuard;
    return {damage,healing,stun,guard,thorns,reflect:art.reflect||0,notes};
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
  return {bind:api=>G=api,wares,marketLimits,allowance,sellable,trade,buildSupply,temperQuote,init,valid,validGear,migratePetTraits,pets,traits,instincts,insight,treasures,buildings,styles,ranks,rankLevel,rankCost,
    adoptWild,teachWild,releaseLock,releaseWild,wildCap,wildFull,validWildBindings,
    treasureQuest,readyTreasure,deeds,record,spiritCount,spiritCost,needsEssence,canAwaken,migrateTreasures,applySwitch,waitingForMap,cauldronGuard,
    battlePills,pillGroups,pillGroup,pillBonus,activePill,attackPill,defensePill,goldPill,goldGuard,activatePill,restoreBattlePills,
    shop,sectQuote,sectTrade,migrateResources,medicines,basicHerbs,fires,grades,alchemyRank,brewOdds,brewQuote,brewBatch,medicineStop,drink,reserves,targets,autoYield,attunements,attuneCosts,attuneQuote,canAttune,attuneEffect,attuneText,sets,bossGear,bossRecipe,oreTrade,smithIron,omens,towerMods,maxFloor,names,scenery,dress,validCollection,setCounts,resonantSet,setGift,schoolsBySet,add,petNeed,feedCost,canFeed,buildCost,artNeed,
    learnCost,success,yields,clock,drops,feedable,foodValue,devour,act,washBase,washCost,gearAction,petAttack,combatKit,support,
    arrayBonus,essenceBonus,harvestMinutes,harvestIn,omenMinutes,materialRate,training,artifactStats,styleStats,towerZone,guardian,towerReward,conquer};
}
if(typeof module!=='undefined'&&module.exports)module.exports=create;
else root.YunPaths=create;
})(globalThis);
