/* 云岫问仙 · 时钟、战斗和物品。这里不依赖 DOM，在线和离线共用同一套规则。 */
(function (root) {
  'use strict';
  // Scale repeat loot equally at every speed, including offline.
  // First-kill and first-clear guarantees bypass these rates.
  const rewardDivisor=3;
  const Temper=typeof module!=='undefined'&&module.exports?require('./temper.js'):root.YunTemper;
  const X=(typeof module!=='undefined'&&module.exports?require('./paths.js'):root.YunPaths)(rewardDivisor);
  const Road=typeof module!=='undefined'&&module.exports?require('./road.js'):root.YunRoad;
  if(typeof module!=='undefined'&&module.exports){require('./dungeon.js');require('./bonds.js');require('./vault.js')}
  const Bonds=root.YunBonds, Combat=root.YunCombat, Routes=root.YunRoutes, Plans=root.YunPlans;
  const {need,ready}=Road;
  const realms = ['炼气','筑基','金丹','元婴','化神','炼虚','合体','大乘','渡劫'];
  const digits = '一二三四五六七八九';
  // The saved level is zero-based. There is no extra rank beyond 渡劫九重.
  const MAX = realms.length * 9 - 1, CAP = Road.day, ESTATE_CAP = CAP, BAG = 300;
  const realm = n => Math.floor(n/9);
  const rank = n => realms[realm(n)] + digits[n%9] + '重';
  const atGate = s => s.lv<MAX && s.lv%9===8;
  const pacing = [5,4.5,4,3.5,3.2,3,2.8,2.65,2.5];
  const baseNeed = n => Math.round(20 * 1.165**Math.min(44,n) * 1.095**Math.max(n-44,0)) * 5;
  const oldNeed=n=>Math.round(baseNeed(n)*pacing[realm(n)]);
  const slots = ['灵剑','法袍','玉佩','灵戒'];
  const props = ['攻击','防御','气血','攻击'];
  const qualities = ['凡品','良品','珍品','玄品','仙品','神品'];
  const roots = [
    {name:'金',key:'crit',value:6},
    {name:'木',key:'hp',value:15},
    {name:'水',key:'arts',value:15},
    {name:'火',key:'atk',value:10},
    {name:'土',key:'def',value:20}
  ];
  const grades = [
    {name:'黄阶',speed:10},{name:'玄阶',speed:20},{name:'地阶',speed:30},{name:'天阶',speed:40}
  ];
  const affixes = {
    atk:{name:'锋锐',label:'攻击',scale:1},
    def:{name:'磐石',label:'防御',scale:1.5},
    hp:{name:'长生',label:'气血',scale:1.5},
    crit:{name:'会心',label:'暴击率',scale:.5},
    critDmg:{name:'破势',label:'暴击伤害',scale:2},
    arts:{name:'通玄',label:'法术威力',scale:1.5},
    speed:{name:'聚气',label:'修炼速度',scale:1},
    stones:{name:'寻宝',label:'妖兽灵石',scale:2}
  };
  // Keep speed in the registry for legacy saves, fixed bonuses and pinned lines.
  const randomAffixes=Object.keys(affixes).filter(key=>key!=='speed');
  const rolls = [[1,1,2],[1,3,4],[2,4,6],[3,5,8],[4,7,10],[5,12,16]];
  // Match the displayed roll after scaling and rounding, including crit.
  const modCeiling=(quality,key)=>Math.round(rolls[quality][2]*affixes[key].scale);
  const clearBonus=20,valleyHealBonus=10;
  const spellHealFactor=sect=>sect===1?1+valleyHealBonus/100:1;
  const breath={seconds:5,cooldown:30000};
  const {jadeHeal}=Combat;
  const relics = [
    {name:'太初剑',skill:'诛邪',effect:'对首领与试炼法相伤害 +35%'},
    {name:'九霄袍',skill:'御虚',effect:'受到的伤害 −20%'},
    {name:'长生佩',skill:'归元',effect:'每回合回复最大气血的 '+jadeHeal+'%'},
    {name:'乾坤戒',skill:'两仪',effect:'普攻与主动法术的直伤 +8%'}
  ].map((r,slot)=>({...r,slot}));
  // Keep the four original definitions and their indices for legacy gear.
  const baseRelics=relics.concat([
    {name:'逐风剑',skill:'长驱',effect:'对所有目标的普攻与主动法术直伤 +25%'},
    {name:'玄霜袍',skill:'霜铠',effect:'减伤 15%，回合开始时气血不高于 40%，本回合改为减伤 30%'},
    {name:'听泉佩',skill:'灵涌',effect:'主动施法成功时回复最大气血的 3%，每回合最多一次'},
    {name:'惊鸿戒',skill:'照隙',effect:'普攻或主动法术暴击时，本次直伤 +12%'}
  ].map((r,slot)=>({...r,slot,type:6})));
  const starRelic=Object.freeze({name:'七曜星辰戒',skill:'星轨',slot:3,zone:1,type:5,days:14,
    effect:'每场战斗从头计数，每出手 3 次，本次直伤 +20%，回复最大气血的 2%。'});
  const dropOdds={mob:100000*rewardDivisor,boss:10000*rewardDivisor};
  const tiers=[
    {name:'普通',hp:1,atk:1,drop:1,bossGear:.06},
    {name:'困难',hp:2.5,atk:1.5,drop:2,bossGear:.08},
    {name:'噩梦',hp:6,atk:2.5,drop:3,bossGear:.09},
    {name:'炼狱',hp:15,atk:4,drop:4,bossGear:.10}
  ];
  const gearRates={normal:.01/rewardDivisor,elite:.03/rewardDivisor};
  const pillRates={mob:.005/rewardDivisor,boss:.04/rewardDivisor};
  const bossGearRate=tier=>tiers[tier].bossGear/rewardDivisor;
  // 180 units exactly represent XP / 30, stones / 36 and earlier save fractions.
  const dungeonDivisor=60*rewardDivisor,payoutUnits={xp:6,stones:5};
  const emptyCarry=()=>({xp:0,stones:0,divisor:dungeonDivisor});
  const oldSwordCooldown=6;
  const mutations=[
    ['铁甲','防御提高 70%'],['凶猛','攻击提高 16%'],
    ['嗜血','回复实际伤害的 25%'],['荆棘','反弹 8% 伤害，至多扣除你 4% 气血'],
    ['封灵','你的治疗效果减半']
  ];
  const divine=it=>it?.q===5;
  const divineCount=s=>s.vault.length+s.equip.filter(divine).length;
  const rand=(rng,size)=>Math.floor(rng()*size);
  // School IDs and root IDs are both persisted, but in different orders.
  function matchRoot(f,legacy=false){
    const target=schools.findIndex(school=>school.element===roots[f.root].name);
    const a=f.apt,high=Math.max(...a),index=a.indexOf(high);
    if(a[target]<high){
      // A legacy player may have trained around an existing aptitude. Preserve
      // it where possible. New rolls only move the strongest value into place.
      if(!legacy)a[index]=a[target];
      a[target]=high;
    }
    if(a.some((v,i)=>i!==target&&v===high)){
      if(high<100)a[target]++;
      else for(let i=0;i<a.length;i++)if(i!==target&&a[i]===100)a[i]=99;
    }
    return f;
  }
  function rollFate(rng=Math.random){
    const root=rand(rng,roots.length),p=rng();
    const grade=p<.03?3:p<.18?2:p<.50?1:0;
    const apt=schools.map(()=>40+rand(rng,61));
    if(Math.max(...apt)<70)apt[rand(rng,schools.length)]=70+rand(rng,31);
    return matchRoot({root,grade,apt});
  }
  function reroll(s,rng=Math.random){
    if(s.sex!==null)return '请在角色属性中选择「逆天改命」';
    s.fate=rollFate(rng);return '';
  }
  // Quote by current realm. A paid offer retains its own price across promotions.
  const fateFees=[1,300,800,1500,3000,6000,10000,15000,20000];
  const legacyFateFee=5000;
  const fateCost=s=>fateFees[realm(s.lv)];
  function refineFate(s,rng=Math.random){
    if(s.fateOffer)return '请先选择上次逆天改命的结果';
    return paidFate(s,rng);
  }
  function replaceFate(s,rng=Math.random){
    if(!s.fateOffer)return '暂无待选的改命结果';
    return paidFate(s,rng);
  }
  // Both paid actions replace only the pending offer. Never clear it before
  // checking affordability, or let a reroll touch the equipped root.
  function paidFate(s,rng){
    if(!s.sex)return '选角时可以免费重测';
    const cost=fateCost(s);
    if(s.stones<cost)return '逆天改命需要 '+cost+' 灵石';
    s.fateOffer=rollFate(rng);
    s.fateOfferCost=cost;s.stones-=cost;
    return '';
  }
  function chooseFate(s,accept){
    if(!s.fateOffer||typeof accept!=='boolean')return '暂无待选的改命结果';
    if(accept){s.fate=s.fateOffer;clampLife(s)}
    delete s.fateOffer;delete s.fateOfferCost;
    log(s,accept?'逆天改命，改为'+grades[s.fate.grade].name+roots[s.fate.root].name+'灵根。':'逆天改命后保留了原有灵根和资质。');
    return '';
  }
  function aptitude(s,school){
    const value=s.fate.apt[school];
    return {value,bonus:Math.floor(value/2),discount:Math.floor(value/4)};
  }
  function timedBonus(s){
    const dose=s.paths.effects[0]>s.clock?X.essenceBonus:s.buffs[2]>s.clock?clearBonus:0;
    return dose+(s.duo?.travel?.springUntil>s.clock?10:0);
  }
  function bonuses(s,equipment=s.equip,details=null){
    const root=roots[s.fate.root];
    const a={atk:0,def:0,hp:0,crit:0,critDmg:0,arts:0,speed:0,stones:0};
    // Trace the actual calculation, including alternate equipment previews.
    const apply=(key,value,name)=>{
      a[key]+=value;
      if(details&&key==='speed'&&value)details.push([name,value]);
    };
    const grade=grades[s.fate.grade];
    apply('speed',grade.speed,grade.name+'灵根');
    if(s.bonds)apply('speed',Bonds.bonus(s),details&&s.bonds.partners.some(m=>m.dual&&!Bonds.canRomance(s,m.id))?'仙缘修炼加成':'道侣双修');
    if(s.sect===4)a.crit+=8;
    a[root.key]+=root.value;
    for(const g of equipment)if(g)for(const [key,val] of g.mods){
      if(g.slot===3&&key==='speed')continue;
      apply(key,val,details&&slots[g.slot]+' · 聚气');
    }
    X.add(s,equipment,a,apply);
    a.speed+=timedBonus(s);
    Road.bonus(s,a);
    return a;
  }
  const pills = [
    {name:'聚灵丹', icon:2, cost:65, seconds:60, cooldown:300000, desc:'获得 60 秒常驻静修的修为，不受限时丹药加成。调息 5 分钟，期间可照常破境。'},
    {name:X.battlePills[1].name, icon:12, cost:95, desc:X.pillBonus(1)+' · 每枚 10 分钟'},
    {name:'清心丹', icon:13, cost:110, desc:'静修速度 +'+clearBonus+'% · 每枚 10 分钟，凝元丹优先'}
  ];
  const schools = [
    { name:'青云剑宗', element:'金', motto:'一剑乘风，万里青云。', perk:'攻击 +15%', skill:'金修', style:'剑气斩杀' },
    { name:'灵犀谷', element:'木', motto:'草木有灵，生息不绝。', perk:'功法回复量 +'+valleyHealBonus+'%', skill:'木修', style:'回春续航' },
    { name:'玄天门', element:'土', motto:'引雷入体，山海为盾。', perk:'气血 +25%', skill:'土修', style:'护体反震' },
    { name:'沧澜宫', element:'水', motto:'潮来月满，冰封万川。', perk:'受击减伤 8%', skill:'水修', style:'凝冰控场' },
    { name:'赤霄殿', element:'火', motto:'一念燃灯，万里燎原。', perk:'暴击率 +8%', skill:'火修', style:'灼烧追击' }
  ];
  // Keep the original nine IDs stable. Add the two new schools' basic arts,
  // then append the advanced pair for each school.
  const gradesOfArt=[
    {lv:0,price:0,rank:0},{lv:4,price:160,rank:0},{lv:13,price:850,rank:0},
    {lv:18,price:2200,rank:2},{lv:54,price:6800,rank:4}
  ];
  // A saved fight has the spell ids and aptitude factors, not the spell
  // coefficients. Keep their original values for builds predating V20.117.
  const legacySpells = [
    ['流云剑诀',3,1.55,.02,0,'飞剑追击'],
    ['万剑归宗',5,3.4,0,0,'剑阵齐发',{guard:.14}],
    ['斩月式',7,4.65,.07,0,'斩月回生'],
    ['回春术',3,.95,.072,0,'灵叶回春'],
    ['缠藤咒',5,2.24,0,1,'藤蔓束缚',{rescue:.045}],
    ['枯木逢春',6,2.82,.205,0,'万木复苏'],
    ['惊雷诀',4,2.28,.025,0,'雷霆落下'],
    ['玄武印',5,1.9,.065,1,'玄武镇压'],
    ['九霄雷狱',7,4.05,0,1,'天雷降世'],
    ['潮生诀',3,1.39,.035,0,'潮汐护体',{guard:.14}],
    ['霜华引',5,2.3,0,1,'寒霜凝滞'],
    ['水月镜',6,3.12,.09,0,'镜面反震',{reflect:.85}],
    ['焚心诀',3,1.5,.03,0,'点燃心火',{burn:.2}],
    ['赤焰轮',5,2.92,.02,0,'趁火追击',{kindle:.42}],
    ['火莲劫',7,3.65,.055,0,'火莲绽放',{burn:.46}],
    ['追风剑式',4,2.42,.015,0,'乘风破阵',{opening:.22}],
    ['天外飞仙',7,4.35,.035,0,'残血斩杀',{execute:.32}],
    ['灵藤护心',5,2.25,.09,0,'护心生息',{guard:.25}],
    ['青帝回天',8,3.9,.17,0,'濒危回春',{rescue:.12}],
    ['镇岳印',4,2.28,.025,0,'山岳护体',{guard:.27}],
    ['天罡震岳',7,4.35,.035,0,'天罡反震',{reflect:1.25,guard:.2}],
    ['冰封千里',6,3.25,.04,1,'凝冰封脉'],
    ['沧海归墟',7,3.95,.075,0,'沧海御势',{guard:.42}],
    ['离火归元',5,2.95,.035,0,'离火回气',{leech:.095}],
    ['凤舞九霄',8,4.55,0,0,'凤火燎原',{burn:.5}]
  ].map(([name,cd,mul,heal,stun,flavor,effects],id)=>{
    const school=id<15?Math.floor(id/3):Math.floor((id-15)/2);
    const slot=id<15?id%3:3+(id-15)%2;
    return {id,name,cd,mul,heal,stun,flavor,school,slot,...gradesOfArt[slot],...effects};
  });
  const spells121=legacySpells.map(sp=>({...sp,mul:Math.round(sp.mul*20)/20,heal:Combat.halfRate(sp.heal)}));
  // Versions 117 and 121 share the original conditional bonuses.
  const currentEffects={13:{kindle:.40},14:{burn:.45},15:{opening:.20},16:{execute:.30}};
  const spells=spells121.map(sp=>({...sp,...currentEffects[sp.id]}));
  const schoolArts=schools.map((_,i)=>spells.filter(sp=>sp.school===i));
  const generates={金:'水',水:'木',木:'火',火:'土',土:'金'};
  const overcomes={金:'木',木:'土',土:'水',水:'火',火:'金'};
  const elementOf=sp=>schools[sp.school].element;
  // The first two slots define resonance. All three can chain spells.
  const inPair=(active,id)=>active[0]===id||active[1]===id;
  const sameSchool=[
    '目标半血及以下，额外直伤再提高 10%',
    '溢出治疗化为灵刺，最多追加攻击的 340%',
    '第二枚雷印即破防',
    '碎冰再追加攻击的 110%',
    '新施加的灼烧伤害提高 20%'
  ];
  // Cache the 15 symmetric links. No combat state lives on the descriptors.
  function makeLink(i,j,counter){
    const a=schools[i].element,b=schools[j].element;
    if(a===b)return {kind:'same',from:i,to:i,name:a+'行同源',effect:'威力 +5% · '+sameSchool[i],power:1.05};
    for(const [first,last,from,to] of [[a,b,i,j],[b,a,j,i]]){
      if(generates[first]===last)return {kind:'grow',from,to,name:first+'生'+last,target:last,
        effect:last+'系施法回血 3%，当回合减伤 12%',heal:.03,guard:.12};
      if(overcomes[first]===last)return {kind:'counter',from,to,name:first+'克'+last,
        effect:'对精英和首领的法术额外直伤 +'+counter+'%',damage:(100+counter)/100};
    }
  }
  const linkTable=counter=>schools.map((_,i)=>schools.map((_,j)=>Object.freeze(makeLink(i,j,counter))));
  const links=linkTable(10),priorLinks=linkTable(9);
  function resonance(active,table=links){
    return active.length<2?null:table[spells[active[0]].school][spells[active[1]].school];
  }
  function studyLock(s,sp){
    if(s.lv<sp.lv)return rank(sp.lv)+'解锁';
    if(s.paths.rank[sp.school]<sp.rank)return '需'+X.ranks[sp.rank];
    return '';
  }
  // Append three portrait sheets without renumbering earlier encounters.
  const additions=[
    ['斑尾獾','掘根爪',1],['青翅蛾','迷烟粉',4],['赤腹山狸','破风爪',0],
    ['铁角甲虫','撼竹角',6],['碧眼山魈','攀枝突袭',9],['雪爪猞猁','踏雪',1],
    ['幽蓝冰蛾','寒尘',4],['寒鳍岩鱼','寒鳍飞刺',2],['霜羽隼','裂冰俯冲',8],
    ['玄甲冰蟹','碎冰钳',6],['炭尾豺','灰烬噬咬',0],['火羽雉','燎羽',2],
    ['焦岩蜈蚣','流火钩',1],['熔火龟','熔甲回流',7],['炎角犀','冲山烈角',8],
    ['冥渡鸦','啄魂',3],['白面夜枭','枭啼',4],['缚魂锁妖','牵魂锁',3],
    ['鬼火骷髅','幽磷灼骨',2],['镇墓石兽','镇魂重踏',8],['鎏金灵雀','金羽乱舞',0],
    ['守阶石猿','捣玉拳',6],['云鬃天鹿','踏月飞蹄',9],['照影铜镜','返照',7],
    ['玄甲卫傀','破阙斩',5],['流霞仙鹭','落霞喙',1],['风眼灵貂','疾风掠影',9],
    ['青霄龙雀','引风雷',4],['御风神獒','裂云吼',6],['扶摇翼蛇','云翼穿心',5],
    ['芦花水獭','卷浪',0],['苍苔巨螺','噬苔',3],['蚀骨蜻','腐沼毒针',2],
    ['泽雾水蚺','雾锁',4],['瘴林树王','万根回生',10],['星砂鳐','星砂潮',2],
    ['玄海龙虾','断流',1],['灯笼乌贼','墨潮封脉',4],['吞月海狼','裂月噬',8],
    ['覆海章皇','深海汲灵',10],['桃花灵蝶','桃花瘴',2],['月宫玉兔','月华缚',4],
    ['幻梦香炉','幻香引魄',3],['赤金飞鸾','霞光破云',9],['三尾幻狐','三影夺心',7],
    ['雷火金蟾','落雷吐息',5],['紫霄螳皇','雷刃双斩',8],['劫云魔像','劫雷崩山',11]
  ];
  const beasts = [
    '青岚狼','碧鳞蛇','九尾灵狐','夜翼蝠','玄冰蝎','啸月白虎','噬焰鸦','熔岩巨灵',
    '赤炎牛王','幽魂使','紫睛魔猿','九幽蛟龙','镇门金狮','金雷麒麟','焚天神凰','太古苍龙',
    '瘴云蟾','铁甲鳄','枯骨灵鹿','镇泽玄武','逐星鲨','赤甲蟹将','噬魂海妖','吞星巨鲲',
    '金翎鹏','六牙白象','赤发夜叉','不动明王','紫电豹','霜羽雷鸮','三首狱犬','灭世雷龙',
    '灰竹鼠','翠刀螳','黑鬃山猪','苍鬃狼王','霜蚕','冰窟蛛','雪影貂','寒潭蟒',
    '地火蜥','赤钩蝎','煤山魈','赤鬃熊王','引魂灯','鬼面蛛','白骨校尉','阴司鬼将',
    '铜翎鹤','白玉盘羊','金背穿山甲','云纹狻猊','翠屏孔雀','枯木妖','金睛猞猁','赤焰灵狐',
    '月华海蜇','深渊灯鲛','珊瑚蛟','玄铁鹏','青狮天将','踏云天马','紫雷夔牛','金翼雷蛇',
    ...additions.map(([name])=>name)
  ];
  // Final columns: boss material chance, non-boss HP/attack, boss HP.
  const zones = [
    ['青竹林',0,'青竹','竹叶簌簌，林间传来一声低嗥。',[32,33,34,1,64,65,67,66,68,0,35],[3,7],1,1,'#8ddfb4',.32,.80,.88],
    ['寒月洞',5,'霜华','月光落在冰封的水面，一道黑影掠过潭底。',[36,3,37,69,38,70,71,72,4,73,39],[3,6,9],2.6,1,'#9fdbff',.32,.90,.94],
    ['赤焰谷',12,'赤霄','地火翻涌，熊掌的焦痕直通谷底。',[40,6,41,74,75,42,76,7,77,8,78,43],[3,7,10],6.1,1.12,'#ffa679',.30],
    ['幽冥渊',21,'幽冥','鬼灯下沉，渊底传来铁甲相击之声。',[44,45,9,79,3,80,81,10,82,46,83,47],[3,7,10],15,1.28,'#d7b0ff',.30],
    ['凌霄殿',31,'凌霄','古殿无人，白虎依旧守着登天石阶。',[48,49,50,84,52,85,54,86,12,87,51,88,5],[3,6,11],39,1.5,'#ffce78',.28],
    ['天外天',41,'太虚','九重云门洞开，麒麟踏雷而至。',[24,61,25,89,48,90,59,91,51,92,60,93,13],[3,6,11],98,1.72,'#ffe8a4',.28],
    ['大荒泽',50,'沧溟','瘴雾漫过枯林，玄武背负古碑浮出水泽。',[16,17,18,94,53,95,45,96,10,50,97,11,98,19],[3,6,9,12],230,1.94,'#90e0bc',.27],
    ['葬星海',59,'星澜','星河倒悬入海，巨鲲一息吞尽千星。',[56,20,21,99,57,100,17,101,22,11,102,58,103,23],[3,6,9,12],540,2.16,'#a4c8ff',.27],
    ['青丘天宫',68,'青丘','九重幻境尽头，白狐踏月，九尾如云。',[54,52,55,104,53,105,61,106,26,18,107,60,14,108,2],[3,6,9,13],1250,2.4,'#ffd28b',.25],
    ['太初雷狱',76,'劫天','万雷归一，雷龙在劫云中睁开双眼。',[28,29,30,63,59,62,109,60,27,26,110,111,58,15,31],[3,6,9,12,14],2600,2.75,'#d6b2ff',.23,1.10,1,.98]
  ].map(([name,lv,prefix,desc,mobs,elites,scale,difficulty,color,bossMaterials,mobHp=1,mobAtk=1,bossHealth=1],i)=>({
    i,name,lv,prefix,desc,mobs,elites,scale,difficulty,color,boss:mobs[mobs.length-1],
    bossMaterials:bossMaterials/rewardDivisor,mobHp,mobAtk,bossHealth,
    // Earlier enemies retain their order, ranks and IDs. The tower also uses this roster.
    originalMobs:mobs.filter(id=>id<64),
    power:Math.round(scale*difficulty*[340,380,410,450,500,570,670,775,900,1150][i])
  }));
  // Attack multiplier, defense penetration, HP damage, healing, cooldown delay.
  const patterns=[
    ['奋力扑击，造成 125% 伤害',1.25],
    ['利爪破甲，忽略 35% 防御',1.05,.35],
    ['造成 90% 伤害，毒伤额外扣除 2% 最大气血',.9,0,.02],
    ['汲取生机，回自身 6% 气血',1,0,0,.06],
    ['封脉，冷却中的法术延后 1 回合',.9,0,0,0,1],
    ['穿透一半防御，额外扣血 3%',1,.5,.03],
    ['重创，造成 150% 伤害',1.5],
    ['反噬，造成 120% 伤害并回复 8% 气血',1.2,0,0,.08],
    ['蓄力猛击，造成 135% 伤害，忽略 20% 防御',1.35,.2],
    ['掠袭，忽略 25% 防御，冷却中的法术延后 1 回合',.95,.25,0,0,1],
    ['汲取，额外扣除 2% 最大气血，回复自身 8% 气血',.9,0,.02,.08],
    ['雷崩，造成 140% 伤害并额外扣除 3% 最大气血',1.4,0,.03]
  ];
  const moves=[
    '疾风扑咬','淬毒獠牙','九尾迷心','饮血','冰棘穿刺','白虎啸月','烬羽','熔岩震地',
    '蛮牛冲撞','夺魄','裂山拳','幽蛟噬魂','狮吼','麒麟掣电','涅槃火','苍龙逆鳞',
    '吐瘴','钢颚','枯荣咒','玄甲回潮','碎星咬','断浪钳','缚魂触须','星海鲸吞',
    '金羽穿云','踏地','夜叉夺焰','明王破障','电光突袭','霜鸣','三首噬心','万雷归墟',
    '啮足','双镰斩','冲撞','群狼扑杀','寒丝','霜网','掠影','寒牙',
    '灼尾','火毒针','落岩','焚爪','引魂','腐毒蛛丝','断骨斩','百鬼夜行',
    '穿云喙','裂石角','碎甲','镇邪吼','迷眸','根须汲取','伏袭','赤焰缚心',
    '麻痹触手','幽灯噬咬','截潮','裂空','狮王盾击','踏星','轰雷震','翼刃',
    ...additions.map(([,move])=>move)
  ];
  const kinds=[0,2,4,3,1,6,2,0,6,3,6,5,4,6,7,5,2,1,3,7,1,0,4,5,1,6,7,5,1,4,7,6,
    0,1,6,6,4,2,0,1,0,2,1,6,3,2,1,5,1,0,1,6,4,3,0,5,4,3,5,1,6,4,6,5,
    ...additions.map(([,,kind])=>kind)];
  const monsterSkills=moves.map((name,id)=>[name,...patterns[kinds[id]]]);
  const powers=[
    ['群狼扑杀','造成 145% 伤害',1.45],
    ['寒牙','造成 145% 伤害，忽略一半防御',1.45,.5],
    ['焚爪','造成 150% 伤害，回复自身 8% 气血',1.5,0,0,.08],
    ['百鬼夜行','额外扣除你 6% 的最大气血',1,0,.06],
    ['白虎啸月','造成双倍伤害',2],
    ['麒麟掣电','造成 180% 伤害，忽略一半防御',1.8,.5],
    ['玄甲回潮','造成 160% 伤害，回复自身 12% 气血',1.6,0,0,.12],
    ['星海鲸吞','造成 150% 伤害，额外扣除你 10% 的最大气血',1.5,0,.1],
    ['九尾迷心','无视防御造成 180% 伤害，法术冷却延后 1 回合',1.8,1,0,0,1],
    ['万雷归墟','造成双倍伤害，无视一半防御，额外扣血 12%',2,.5,.12]
  ];
  const isBoss=b=>b.w===zones[b.z].mobs.length-1;
  const dungeonBoss=b=>!b.trial&&!b.tower&&isBoss(b);
  // Second boss move. Each state lasts for the next two exchanges.
  const tactics=[
    ['呼朋引伴','召来青岚狼，连续两回合追加 25% 攻击','summon',0],
    ['凝冰覆鳞','凝聚相当于 6% 最大气血的护盾','shield'],
    ['灼脉','烈焰灼身，两回合内无法治疗','ban'],
    ['阴兵借道','唤来白骨校尉，连续两回合追加 25% 攻击','summon',46],
    ['白虎罡气','反弹 8% 伤害，每回合至多扣除你 4% 气血','reflect'],
    ['金雷锁脉','雷印封脉，两回合内无法治疗','ban'],
    ['玄甲护体','凝聚相当于 6% 最大气血的护盾','shield'],
    ['唤潮','唤来逐星鲨，连续两回合追加 25% 攻击','summon',20],
    ['镜花水月','反弹 8% 伤害，每回合至多扣除你 4% 气血','reflect'],
    ['天罚雷印','雷劫侵体，两回合内无法治疗','ban']
  ];
  const aura=b=>!b.silenced&&dungeonBoss(b)&&b.turn>=4&&b.turn%4<2?tactics[b.z][2]:'';
  // In the marsh, sustained builds could fight the restoring turtle forever.
  // Use the existing per-enemy counter so reloading cannot reset its fatigue.
  const marshRecovery=b=>b.z===6&&!b.vow&&dungeonBoss(b)&&b.turn>=20?(b.turn>=32?0:.5):1;
  // Only a fresh dungeon run gets the new rage step. The vow and the
  // mountain duel also reuse these boss moves but retain their own tuning.
  const roundedArts=f=>Combat.roundedArtsVersion(f?.balance);
  function rageBonus(z,b){
    if(z===0)return 8;
    if(b&&(!roundedArts(b.fighter)||!isDungeon(b)||b.wild))return 12;
    return 15;
  }
  // Keep the old enemy when resuming an encounter. A fresh enemy uses the new tuning.
  const encounters=[
    // Boss HP, attack, elite HP, attack, in percent. Rows are difficulty tiers.
    [[100,100,100,100],[100,100,100,100],[100,100,100,100],[100,100,100,100]], // opening
    [[108,100,103,100],[119,104,108,102],[112,103,106,101],[100,100,100,100]], // valleys
    [[122,103,107,101],[134,109,114,103],[128,106,110,102],[117,104,106,102]], // midgame
    [[100,100,100,100],[119,104,106,102],[113,103,104,101],[104,101,102,100]], // sea
    [[92,93,94,94],[110,103,104,101],[106,102,103,100],[100,100,100,100]], // palace
    [[85,87,90,91],[108,102,103,100],[103,101,100,100],[99,100,98,96]]    // thunder
  ];
  const lateEncounters=[
    [[100,100,100,100],[110,101,104,101],[121,109,107,102],[112,106,106,102]],
    [[92,93,94,94],[99,97,101,99],[113,106,105,101],[108,106,103,101]],
    [[85,87,90,91],[96,93,97,96],[114,108,103,102],[102,93,96,94]]
  ];
  const encounter=(z,t,previous=false)=>z===3&&!t&&!previous?[116,104,103,100]:z>=7&&!previous?lateEncounters[z-7][t]:encounters[[0,0,1,1,2,2,2,3,4,5][z]][t];
  // Late hard routes penalize teams that depend on recovery or unguarded burst.
  // Keep the entrance rules separate from this approximate reference.
  const recommended=(z,t=0)=>Math.round(zones[z].power*Math.sqrt(tiers[t].hp*tiers[t].atk*encounter(z,t)[0]*encounter(z,t)[1]/10000)*
    (t&&z>=5?[1.15,1.15,1,1.2,1][z-5]:1));
  const elite=(z,w)=>zones[z].elites.includes(w+1);
  const nodeType=(z,w)=>isBoss({z,w})?'首领':elite(z,w)?'精英':'妖兽';
  function moveFor(b){
    if(b.trial)return gates[b.trial].trial.move;
    if(!b.tower&&isBoss(b))return powers[b.z];
    const id=b.tower?foe(b).id:zones[b.z].mobs[b.w];
    // Existing runs resolve by monster ID. Keep the old poison attack
    // until the next fight, including for saves without a balance marker.
    if(kinds[id]===2&&b.fighter&&!Combat.usesGrowthTable(b.fighter.balance))
      return [moves[id],'毒伤额外扣除 2% 最大气血',.88,0,.02];
    return monsterSkills[id];
  }
  function special(b,turn=b.turn+1){
    if(b.tower)return turn%3===0?moveFor(b):null;
    if(b.trial)return turn%4===0?moveFor(b):null;
    if(isBoss(b))return turn%2?null:turn%4===2?powers[b.z]:tactics[b.z].slice(0,2);
    return turn%3===(elite(b.z,b.w)?0:1)?moveFor(b):null;
  }
  // The legacy id is the zero-based position in the original 18-step save.
  // New objectives have no legacy id. The route id drives both checks and links.
  const original=(legacy,...row)=>Object.assign(row,{legacy});
  const clearMission=(legacy,name,z,gold)=>original(legacy,name,'通关'+(z?'':'一次')+zones[z].name,'zones',s=>s.clears[z]>0,gold,z);
  // Preserve the original amount for saves that claimed a lesson in V20.72.
  const lesson=(name,goal,route,done,oldGold,gold)=>Object.assign([name,goal,route,done,gold],{bonus:gold-oldGold});
  const missions = [
    original(0,'凝神吐纳','在洞府凝神吐纳一次','home',s=>s.breaths>0||s.lv>=8,30),
    original(3,'拜入仙门','加入一个宗门','sect',s=>s.sect>=0,100),
    original(4,'初习仙术','学会并装配一门法术','spells',s=>s.active.length>0,100),
    clearMission(1,'初探秘境',0,60),
    original(2,'灵宝加身','穿戴任意一件装备','bag',s=>s.equip.some(Boolean),60),
    lesson('安家栖云','建造一座洞府建筑','estate',s=>s.paths.build.some(Boolean),30,150),
    original(5,'炉火初燃','在丹房炼制一枚丹药','pills',s=>s.crafted>0,150),
    lesson('灵卵初生','孵化一只灵宠','pet',s=>s.paths.pets.slice(0,X.pets.length).some(Boolean),40,200),
    lesson('初试锋芒','拥有一件强化至 +1 的装备','enhance',s=>[s.equip,s.bag,s.vault].some(items=>items.some(g=>g?.forge>=1)),60,300),
    lesson('心法入门','运转一门心法','style',s=>s.paths.style>=0,50,250),
    lesson('道印初明','点亮一枚道印','seal',s=>s.road.marks.some(Boolean),40,200),
    lesson('五行合参','同时装配两门功法','pair',s=>s.active.length>=2,80,400),
    clearMission(6,'寒月试炼',1,260),
    lesson('展卷识友','读完一位道友的传记第一章','story',s=>!!s.bonds?.people.some(p=>p?.chapter>=1),60,300),
    lesson('登塔试剑','通过通天塔第一层','tower',s=>s.paths.floor>=1,80,400),
    original(7,'筑就道基','突破至筑基期','home',s=>s.lv>=9,400),
    lesson('同道同行','邀请一位挚友入队','party',s=>!!s.bonds?.party.length,100,500),
    lesson('万界初会','完成一次世界首领试阵或挑战','boss',s=>!!s.bonds?.worldLesson,100,500),
    clearMission(8,'烈焰淬身',2,600),
    lesson('名列内门','在任一宗门晋升为内门弟子','promotion',s=>s.paths.rank.some(r=>r>=1),160,800),
    original(9,'金丹大道','突破至金丹期','home',s=>s.lv>=18,1000),
    lesson('寻宝有成','领取一件法宝','treasure',s=>s.paths.artOwned.some(Boolean),220,1100),
    clearMission(10,'踏破幽冥',3,1500),
    clearMission(11,'凌霄之巅',4,2200),
    clearMission(12,'踏雷问道',5,5000),
    clearMission(13,'雾锁大荒',6,6000),
    clearMission(14,'星河归海',7,8000),
    clearMission(15,'天宫问心',8,9000),
    original(16,'渡劫圆满','修至渡劫九重','home',s=>s.lv===MAX,10000),
    clearMission(17,'万雷归寂',9,20000)
  ];
  // Indexed by the destination realm. Conditions without a cost are milestones.
  const gates = [
    null,
    {name:'洗髓筑基', rules:[['zone',1,0],['pill',1,0]]},
    {name:'三花聚顶', rules:[['zone',1,1],['craft',3],['stones',200]]},
    {name:'碎丹成婴', rules:[['zone',3,2],['skills',2,1],['pill',3,2]]},
    {name:'元神出窍', rules:[['zone',3,3],['skills',1,3],['stones',1000]]},
    {name:'炼神还虚', rules:[['zone',5,4],['forge',8],['pill',5,2]]},
    {name:'神形合一', rules:[['zone',1,6],['temper',4,3],['trial',1]],
      trial:{title:'归一心劫',z:3,scale:210,id:11,move:['蚀魂','额外扣除 6% 最大气血',1,0,.06]}},
    {name:'万法归一', rules:[['zone',1,7],['skills',2,5],['stones',5000],['trial',1]],
      trial:{title:'涅槃火劫',z:4,scale:500,id:14,move:['凰焰','造成双倍伤害',2]}},
    {name:'引雷淬体', rules:[['zone',1,8],['temper',4,5],['elixirs',9],['trial',1]],
      trial:{title:'九霄雷劫',z:5,scale:1120,id:15,move:['逆鳞','造成 180% 伤害，忽略一半防御',1.8,.5]}}
  ];
  // The requirements panel and the transaction below use the same counts.
  function requirements(s,to){
    return gates[to].rules.map(([kind,goal,id])=>{
      let value,label,page,cost=false;
      switch(kind){
        case 'zone': value=s.clears[id];label='通关'+zones[id].name;page='zones';break;
        case 'craft': value=s.crafted;label='累计炼丹';page='pills';break;
        case 'skills': value=s.known.filter(l=>l>=id).length;label=id===1?'已学法术':'法术达到'+digits[id-1]+'重';page='spells';break;
        case 'forge': value=s.equip.reduce((a,g)=>a+(g?.forge||0),0);label='穿戴装备强化总等级';page='bag';break;
        case 'temper': value=s.equip.filter(g=>g?.forge>=id).length;label='穿戴装备强化至 +'+id;page='bag';break;
        case 'stones': value=s.stones;label='消耗灵石';cost=true;page='zones';break;
        case 'pill': value=s.pills[id];label='消耗'+pills[id].name;cost=true;page='pills';break;
        case 'elixirs': value=Math.min(...s.pills);label='消耗三种丹药各 '+goal+' 枚';cost=true;page='pills';break;
        case 'trial': value=Number(s.trialWon===to||s.lv>=to*9);label='通过'+gates[to].trial.title;page='trial';break;
        default: throw Error('未知破境条件');
      }
      return {kind,id,goal,value,label,page,cost,ok:value>=goal};
    });
  }
  // Only the current gate is active. Its single prepared dose is separate
  // from basic medicines, battle buffs, donations and the auto-brew queue.
  const gateRecipes=[
    null,
    ['筑基丹',80,6,200,0],['凝金丹',70,12,800,1],
    ['结婴丹',60,30,5000,3],['化神丹',50,60,12000,5],
    ['还虚丹',45,100,24000,10],['合体丹',40,150,40000,15],
    ['大乘丹',30,240,60000,20],['渡劫丹',20,360,80000,30]
  ];
  const insight=20,gateBonus=20;
  const gateChance=(base,failures)=>Math.min(100,base+failures*insight);
  const gateLoss=to=>Math.round(need(to*9-1)/10);
  const gateLimit=chance=>1+Math.ceil((100-chance)/insight);
  function gateInfo(s){
    const to=realm(s.lv)+1;
    if(!gateRecipes[to])return null;
    const [pill,base,herbs,stones,cores]=gateRecipes[to];
    const zone=gates[to].rules.find(r=>r[0]==='zone')[2],x=s.paths;
    const state=s.gate?.to===to?s.gate:null,failures=state?.failures??0,stock=state?.stock??0;
    const chance=gateChance(base,failures),boosted=Math.min(100,chance+gateBonus);
    const attemptsLeft=gateLimit(chance),loss=gateLoss(to);
    const tries=atGate(s)&&ready(s)?Math.min(attemptsLeft,1+Math.floor((s.xp-need(s.lv))/loss)):0;
    const brewReason=s.lv%9<6?'本境七重可炼制':chance===100?'下次必成，无需炼丹':
      stock?'已有一枚'+pill+'待用':s.crafted>=1e12?'累计炼丹已达上限':
      x.herbs<herbs?'灵草不足':s.stones<stones?'灵石不足':
      x.cores[zone]<cores?zones[zone].prefix+'精魄不足':'';
    return {to,base,chance,boosted,failures,insight,loss,stock,pill,herbs,stones,zone,cores,brewReason,
      attemptsLeft,boostedAttemptsLeft:gateLimit(boosted),tries,nextLv:to*9,
      ready:tries>0&&requirements(s,to).every(r=>r.ok)};
  }
  function brewGate(s,to){
    const q=gateInfo(s);
    if(!q||q.to!==to)return '当前境界不可炼制此丹';
    if(q.brewReason)return q.brewReason;
    const x=s.paths;
    x.herbs-=q.herbs;x.cores[q.zone]-=q.cores;s.stones-=q.stones;s.crafted++;
    s.gate={to,failures:q.failures,stock:1};
    X.record(x,1);api.Caravan.finish(s,2);
    log(s,'炼成'+q.pill+'一枚，消耗灵草 ×'+q.herbs+'、灵石 ×'+q.stones+
      (q.cores?'、'+zones[q.zone].prefix+'精魄 ×'+q.cores:'')+'。','jade');
    return '';
  }
  function attemptGate(s,to,usePill=false,rng=Math.random,expectedAttempt){
    if(s.lv===MAX)return {error:'渡劫九重已圆满'};
    if(!atGate(s)||to!==realm(s.lv)+1)return {error:'需先修至当前境界九重'};
    if(!ready(s))return {error:'修为尚未圆满'};
    const q=gateInfo(s),attempt=q.failures+1;
    if(!q.ready)return {error:'尚未满足全部破境条件'};
    if(expectedAttempt!==undefined&&attempt!==expectedAttempt)return {error:'冲关进度已变，请重新确认'};
    if(typeof usePill!=='boolean')return {error:'请确认是否服丹'};
    if(usePill&&q.chance===100)return {error:'本次必成，无需服丹'};
    if(usePill&&!q.stock)return {error:'请先炼制'+q.pill};
    const chance=usePill?q.boosted:q.chance,fromLv=s.lv;
    const win=chance===100||rng()<chance/100;
    const nextChance=win?0:gateChance(q.base,attempt);
    const refunded=!!q.stock&&!usePill&&(win||nextChance===100);
    const label='冲击'+realms[to]+'第 '+attempt+' 次 · '+(usePill?'消耗'+q.pill+' ×1':'未服丹')+' · '+chance+'%';
    // A completed trial stays won, even if the failed roll takes XP below full.
    if(s.result?.trial===to)s.result=null;
    if(win){
      const cost=need(s.lv),paid=['修为 ×'+cost];
      for(const r of requirements(s,to)){
        if(r.kind==='pill'){s.pills[r.id]-=r.goal;paid.push(pills[r.id].name+' ×'+r.goal)}
        if(r.kind==='elixirs'){s.pills=s.pills.map(count=>count-r.goal);paid.push('三种基础丹药各 ×'+r.goal)}
        if(r.kind==='stones'){s.stones-=r.goal;paid.push('灵石 ×'+r.goal)}
      }
      delete s.gate;
      s.xp-=cost;
      s.lv++;
      log(s,label+' · '+gates[to].name+'，突破至'+rank(s.lv)+'！消耗'+paid.join('、')+'。','gold');
      ascend(s);
    }else{
      s.xp-=q.loss;
      s.gate={to,failures:attempt,stock:usePill||refunded?0:q.stock};
      log(s,label+' · 突破失败，修为 −'+q.loss+'，感悟 +'+insight+' 个百分点，下次直接突破 '+nextChance+'%。');
    }
    // A dose made in advance must never be spent on a direct attempt or
    // stranded at an obsolete gate. Return the ingredients once, within caps.
    if(refunded){
      const x=s.paths;
      x.herbs=Math.min(1e12,x.herbs+q.herbs);
      x.cores[q.zone]=Math.min(1e12,x.cores[q.zone]+q.cores);
      s.stones=Math.min(1e12,s.stones+q.stones);
      log(s,'未使用的'+q.pill+'已返还炼制材料与灵石。','jade');
    }
    return {error:'',to,win,usePill,attempt,chance,insight:win?0:insight,loss:win?0:q.loss,pill:q.pill,fromLv,toLv:s.lv,
      entryLv:to*9,nextChance,nextBoosted:win?0:Math.min(100,nextChance+gateBonus),
      attemptsLeft:win?0:gateLimit(nextChance),refunded};
  }
  // Older simulations expect an empty string only upon success.
  function breakthrough(s,to,rng=Math.random){
    const result=attemptGate(s,to,false,rng);
    return result.error||(result.win?'':'突破失败');
  }
  function chooseRole(s,sex,name=s.name){
    if(!['male','female'].includes(sex))return '请选择角色';
    if(typeof name!=='string'||!name.trim()||name.trim().length>8)return '道号需为 1 至 8 个字';
    s.sex=sex;s.name=name.trim();return '';
  }
  function fresh(now=Date.now(),rng=Math.random) {
    const s={v:3,routeVersion:2,sex:null,fate:rollFate(rng),vault:[],trialWon:0,name:'云归客',lv:0,xp:18,stones:120,sect:-1,clock:now,created:now,
      auto:true,repeat:true,speed:3,quiet:false,reduced:false,romanceTarget:'opposite',paths:X.init(),road:Road.init(),lootCarry:emptyCarry(),
      breaths:0,nextTap:0,crafted:0,questVersion:2,quest:0,kills:0,uid:1,gearCount:0,
      pills:[2,1,1],buffs:[0,0,0],clears:zones.map(()=>0),equip:slots.map(()=>null),
      forgeVersion:4,bag:[],recycleRules:defaultRecycleRules(),known:spells.map(()=>0),active:[],logs:[],run:null,result:null};
    log(s,'晨钟初响，踏上问仙之途。');
    log(s,'获赠灵石 ×120、丹药 ×4。','gold');
    log(s,'已在栖云峰开始自动修炼。','jade');
    return s;
  }
  function log(s,text,tone=''){
    s.logs.unshift({time:s.clock,text,tone}); if(s.logs.length>55)s.logs.length=55;
  }

  // All speed modifiers add percentages of the same base. Keep three decimals
  // so that even a one-point roll changes early cultivation.
  const rateAt=(lv,pct)=>lv===MAX?0:Math.round(Road.baseRate(lv)*(100+pct)*10)/1000;
  const rate=(s,equipment=s.equip)=>rateAt(s.lv,bonuses(s,equipment).speed);
  function instant(s,seconds){
    return Math.round(rateAt(s.lv,bonuses(s).speed-timedBonus(s))*seconds);
  }
  // Match gain()'s millionths of XP to avoid losing a millisecond to float drift.
  const earnTime=(amount,speed)=>amount>0?Math.max(1,Math.ceil(Math.round(amount*1e6)/Math.round(speed*1000))):0;
  // Project this rank only. Keep the same expiration boundaries as advance().
  // Include committed doses, but no unplanned pills, kills or changes of gear.
  function forecast(s,equipment=s.equip){
    const sources=[],pct=bonuses(s,equipment,sources).speed-timedBonus(s);
    const permanent=rateAt(s.lv,pct),current=rateAt(s.lv,pct+timedBonus(s));
    const remaining=Math.max(0,need(s.lv)-s.xp);
    const plain=earnTime(remaining,permanent);
    const spring=Math.max(0,(s.duo?.travel?.springUntil||0)-s.clock);
    const queue=[];
    if(s.paths.effects[0]>s.clock)queue.push(['凝元丹',X.essenceBonus,s.paths.effects[0]-s.clock]);
    if(s.buffs[2]>s.clock)queue.push(['清心丹',clearBonus,s.buffs[2]-s.clock]);
    let due=remaining,elapsed=0,doses=s.queuedPills||0,next=s.buffs[0]-s.clock;
    // Count the cooldown at real time even while a weaker speed effect is paused.
    for(const [,value,ms] of [...queue,['',0,Infinity]]){
      if(due<=0)break;
      const end=elapsed+ms;
      while(due>0&&elapsed<end){
        const speed=rateAt(s.lv,pct+value+(elapsed<spring?10:0));
        const time=earnTime(due,speed);
        const step=Math.min(time,end-elapsed,doses?next-elapsed:Infinity,elapsed<spring?spring-elapsed:Infinity);
        elapsed+=step;
        if(step===time){due=0;break}
        due=Math.round((due-step*speed/1000)*1e6)/1e6;
        if(doses&&elapsed===next){
          due-=Math.round(permanent*pills[0].seconds);
          doses--;next+=pills[0].cooldown;
        }
      }
    }
    const wait=elapsed;
    return {pct,sources,permanent,current,queue,...(spring?{spring}:{}),remaining,xpTime:wait,wait,saved:Math.max(0,plain-wait)};
  }
  // Only earlier ranks can bank surplus XP for future ranks.
  function practiceStop(s){
    if(Road.enough(s))return '修为已足至渡劫九重';
    return '';
  }
  function ascend(s,manual=false) {
    if(!s.auto&&!manual)return 0;
    const before=s.lv;
    while(!atGate(s)&&ready(s)) {
      s.xp-=need(s.lv++);
      if(!s.auto)break;
    }
    if(s.lv===MAX)s.xp=0;
    if(s.lv>before)log(s,'境界突破，踏入'+rank(s.lv)+'！','gold');
    return s.lv-before;
  }
  function gain(s,value) {
    if(s.lv>=MAX)return;
    // One millisecond at a three-decimal rate is a millionth of one XP.
    // Integer additions avoid drift between short ticks and offline settlement.
    s.xp=s.xp+value<9e9?(Math.round(s.xp*1e6)+Math.round(value*1e6))/1e6:s.xp+value;
    ascend(s);
    if(s.queuedPills&&practiceStop(s))returnDoses(s);
  }
  function breathe(s){
    if(s.lv===MAX)return '道已圆满';
    if(atGate(s)&&ready(s))return '请在九境图中确认破境';
    if(ready(s)){ascend(s,true);return ''}
    if(s.clock<s.nextTap)return '真气流转中';
    const stop=practiceStop(s);if(stop)return stop;
    s.breaths++;s.nextTap=s.clock+breath.cooldown;
    gain(s,instant(s,breath.seconds));return '';
  }
  const baseValues=[8.5,4,48,5.5];
  // All divine items in a slot share one unrounded base. The two growth
  // steps occur at 筑基三重 and 金丹三重, regardless of the source or clears.
  function relicBase(lv,slot){
    const percent=lv<11?75:lv<20?85:95;
    // Only divine pendants gain 10% base HP. Keep the regular drop and score scales unchanged.
    const base=slot===2?baseValues[slot]*1.1:baseValues[slot];
    return base*3.4*Road.rankPower(lv)*percent/100;
  }
  // Stored values are acquisition records only. Pre-20.176 star rings
  // always recorded 49, newer ones record their attack when claimed.
  const starValues=new Set([49]);
  for(let lv=9;lv<=MAX;lv++)starValues.add(Math.round(relicBase(lv,starRelic.slot)));
  function boost(s,it,level){
    if(!it)return 0;
    const value=divine(it)?relicBase(s.lv,it.slot)
      :it.value*(1-([.69,.35,.17][it.zone]||0)*(1-.12*it.q));
    return Math.max(1,Math.round(value*Temper.factor(level??it.forge??0)));
  }
  function stats(s,equipment=s.equip) {
    return panelStats(s,equipment,bonuses(s,equipment),equipment.map(it=>boost(s,it)));
  }
  // Original stat sheet used by battle snapshots and historical comparisons.
  function panelContext(s){
    const b=Road.rankPower(s.lv);
    const attackDan=X.attackPill(s),defenseDan=X.defensePill(s);
    const pet=X.petAttack(s),x=s.paths;
    // Estimate the evolved companion's utility without applying any combat buff.
    const instinct=x.pets[x.companion];
    const utility=instinct?.evo&&instinct.lv>=20&&!instinct.wild?[.03,.065,.06,.045,.07,.075,.09,.08,.085][x.companion]:0;
    const potential=pet*.32+utility+X.training(s).combat*(x.artLv*.012+(x.style<0?0:.06+x.mastery[x.style]*.008));
    return {b,attackDan,defenseDan,potential};
  }
  function spellWeight(s,a){
    const link=resonance(s.active);
    return s.active.reduce((v,id)=>{
      const sp=spells[id],k=skillUnits(s,id,a,link)/1000,paired=inPair(s.active,id);
      const rates=spellRates(sp,k,s.sect,paired&&link?.kind==='same');
      const attack=rates.mul*(1+((sp.opening||sp.execute||0)*.5))+rates.burn*2;
      const aid=(link?.target===elementOf(sp)&&paired?link.heal:0)+(sp.guard||0)*.12+(sp.reflect||0)*.045;
      return v+(attack+.75*sp.stun*k+(rates.heal+aid)*5)/sp.cd;
    },0);
  }
  function panelAttributes(s,a,[weapon,armor,jade,ring],ctx){
    const {b,attackDan,defenseDan}=ctx;
    const atk=Math.round((22*b+weapon+ring)*(1+a.atk/100)*(s.sect===0?1.15:1)*(attackDan===1?1+X.battlePills[1].value/100:1));
    const def=Math.round((5*b+armor)*(1+a.def/100)*(defenseDan===7?1+X.battlePills[7].value/100:1));
    const hp=Math.round((175*b+jade)*(1+a.hp/100)*(s.sect===2?1.25:1));
    const crit=Math.min(100,10+Math.min(15,Math.floor(s.lv/4))+a.crit+(attackDan===6?X.battlePills[6].value:0));
    const critDmg=150+a.critDmg;
    return {atk,def,hp,crit,critDmg,bonus:a};
  }
  function panelStats(s,equipment,a,values,ctx=panelContext(s)){
    const p=panelAttributes(s,a,values,ctx);
    const {atk,def,hp,crit,critDmg}=p,total=spellWeight(s,a),{potential}=ctx;
    const offense=atk*5*(1+.5*total)*(1+crit*(critDmg-100)/10000)*(divine(equipment[0])?1.18:1);
    const defense=(def*6+hp*.4)*(divine(equipment[1])?1.25:1)*(divine(equipment[2])?1.15:1)/(s.sect===3?.92:1);
    p.power=Math.round((offense+defense)*(1+potential));return p;
  }
  const skillFactor=(s,id,a=bonuses(s),link=resonance(s.active),level=s.known[id])=>(1+Math.max(0,level-1)*.2)*
    (1+(aptitude(s,spells[id].school).bonus+a.arts)/100)*(link?.power&&inPair(s.active,id)?link.power:1);
  // Use the exact factor carried by the combat snapshot, including the
  // first-pair resonance. Damage and burning use whole percentage points.
  // Add conditional recovery before rounding healing to half points.
  const skillUnits=(s,id,a,link,level)=>Math.round(skillFactor(s,id,a,link,level)*1000);
  const artHealing=(sp,k,sect,extra=0)=>Combat.halfRate((sp.heal*k+extra)*spellHealFactor(sect));
  function spellRates(sp,k,sect,same,extra){
    return {mul:Combat.wholeRate(sp.mul*k),heal:artHealing(sp,k,sect,extra),
      burn:sp.burn?Combat.wholeRate(sp.burn*k*(same?1.2:1)):0};
  }
  function spellPreview(s,id,sect=s.sect,level=s.known[id]){
    const sp=spells[id],link=resonance(s.active);
    const k=skillUnits(s,id,bonuses(s),link,level)/1000;
    const rates=spellRates(sp,k,sect,inPair(s.active,id)&&link?.kind==='same');
    // Show the net gain so the two values on the card always add up.
    for(const key of ['rescue','leech'])if(sp[key])
      rates[key]=Combat.halfRate(artHealing(sp,k,sect,sp[key])-rates.heal);
    return rates;
  }
  function price(s,id){
    const sp=spells[id],base=s.known[id]?(100+sp.price*.45)*s.known[id]**1.9:sp.price;
    return Math.round(base*(100-aptitude(s,sp.school).discount)/100*(s.known[id] ? .5 : 1));
  }
  // Indexed by the item's current level. Keep early replacements affordable
  // and reserve the biggest expenses for the last three tribulation upgrades.
  const insightSteps=[0,1,3,9,27],insightBySlot=[1,4,16,48,128];
  // The first two techniques must still reach rank five without the library.
  function insightCost(s,id){
    const slot=spells[id].slot,known=s.known[id];
    return (slot<2?known:insightSteps[known]??0)*insightBySlot[slot];
  }
  const forgeTable=Array.from({length:Temper.cap},(_,i)=>Temper.prices(i+1));
  const forgeCosts=Object.freeze(forgeTable.map(t=>t.stones));
  const ironCosts=Object.freeze(forgeTable.map(t=>t.iron));
  const forgeRates=Object.freeze(forgeTable.map(t=>t.chance));
  const forgePity=Temper.pity;
  const forgeIron=g=>Temper.prices((g?.forge??0)+1).iron;
  const forgeChance=g=>g?.forge>=Temper.cap?0:g?.forgeFails>=forgePity?100:Temper.prices((g?.forge??0)+1).chance;
  const itemForgePrice=g=>Temper.prices((g?.forge??0)+1).stones;
  const forgePrice=(s,i)=>itemForgePrice(s.equip[i]);
  const gearById=(s,id)=>s.equip.find(g=>g?.id===id)||s.bag.find(g=>g.id===id)||s.vault.find(g=>g.id===id);
  const sellPrice=it=>[5,11,25,55,130,0][it.q]*(it.zone+1);
  function rollMods(q,rng,old=[],pins=[],star=false){
    const pool=randomAffixes.filter(k=>(!star||k!=='stones')&&!pins.some(i=>old[i][0]===k)),[count,min,max]=rolls[q],mods=[];
    for(let i=0;i<count;i++){
      if(pins.includes(i)){mods.push(old[i]);continue}
      const key=pool.splice(rand(rng,pool.length),1)[0];
      mods.push([key,Math.round((min+rand(rng,max-min+1))*affixes[key].scale)]);
    }
    return mods;
  }
  function item(s,z,boss=false,rng=Math.random){
    const slot=rand(rng,4),roll=rng();
    const q=roll<.016?4:roll<.08?3:roll<.27?2:roll<.6?1:0;
    const quality=boss?Math.max(1,q):q;
    return makeGear(s,z,slot,quality,rng);
  }
  function makeGear(s,z,slot,quality,rng){
    const value=Math.round(baseValues[slot]*zones[z].scale*(1+quality*.38)*(.96+rng()*.18));
    return {id:s.uid++,slot,zone:z,q:quality,value,mods:rollMods(quality,rng),forge:0,locked:false};
  }
  function makeRelic(s,z,slot,rng=Math.random,star=false,variant=0){
    if(variant!==0&&(variant!==1||star))throw RangeError('基础神装标记无效');
    const value=Math.round(relicBase(s.lv??0,slot));
    return {id:s.uid++,slot,zone:z,q:5,value,mods:rollMods(5,rng,[],[],star),forge:0,locked:true,
      ...(variant&&{variant})};
  }
  function huntRelic(s,i,rng=Math.random){
    const {zone,slot}=X.bossGear[i];
    return {...makeRelic(s,zone,slot,rng),hunt:i};
  }
  // A locked divine item can only move between the vault and its slot.
  // Its presence is the receipt, so swapping gear cannot reopen the reward.
  const starOwned=s=>s.vault.find(g=>g.star===true)||s.equip.find(g=>g?.star===true);
  const starReady=s=>s.lv>=9&&s.bonds?.hunts?.wins===127&&integer(s.bonds.hunts.days,1e12,starRelic.days);
  function claimStarRelic(s,rng=Math.random){
    if(starOwned(s))return '已领取'+starRelic.name+'，每人限一件';
    if(!starReady(s))return '需击败全部七宿，并累计 '+starRelic.days+' 天对首领本体造成至少一半伤害';
    const {name,zone,slot}=starRelic;
    keep(s,{...makeRelic(s,zone,slot,rng,true),star:true});s.gearCount++;
    log(s,'七宿悬赏 · '+name+'已入神藏','gold');
    return name+'已入神藏';
  }
  function relicInfo(g){
    if(!divine(g))return null;
    if(g.star===true)return starRelic;
    // Retain legacy seals in the save. The same base item now supplies the
    // name, passive and combat skill in every mode, including offline play.
    if(g.hunt!=null)return X.bossGear[g.hunt];
    return baseRelics[g.slot+(g.variant===1?slots.length:0)];
  }
  function randomBaseRelic(s,z,rng=Math.random){
    // Split each original slot interval in half. Keep the same slot, affix
    // rolls and subsequent RNG sequence for a given seed.
    const pick=rand(rng,baseRelics.length);
    return makeRelic(s,z,Math.floor(pick/2),rng,false,pick%2);
  }
  function rollRelic(s,z,boss,rng=Math.random,tier=0){
    const odds=boss?dropOdds.boss:dropOdds.mob;
    if(rng()>=tiers[tier].drop/odds)return null;
    return randomBaseRelic(s,z,rng);
  }
  const itemName=it=>divine(it)?relicInfo(it).name:
    (it.mark?Temper.marks[it.mark].mark+'·':'')+zones[it.zone].prefix+['剑','袍','玉佩','戒'][it.slot];
  // Normalize different slots and include utility rolls that do not increase combat power.
  function score(s,it){
    if(!it)return 0;
    const lines=it.mods.reduce((v,[key,n])=>v+(key==='speed'&&(it.slot===3||s.lv===MAX)?0:n/affixes[key].scale),0);
    return Math.round(100*boost(s,it)/baseValues[it.slot]+Road.rankPower(s.lv)*(lines*3+(divine(it)?150:0)+(it.attune!=null?25:0)));
  }
  function isBetter(s,a,b){
    if(!a||a===b)return false;
    if(!b)return true;
    const diff=score(s,a)-score(s,b);
    return diff>0||(diff===0&&a.q>b.q);
  }
  function keep(s,it){
    if(divine(it)){s.vault.push(it);return 0}
    if(s.bag.length<BAG){s.bag.push(it);return 0}
    // Score each item once. The newest drop loses ties and the best item
    // per slot stays protected even at capacity.
    const best=s.equip.slice(),high=best.map(g=>score(s,g)),scores=[];
    function consider(g,value){
      const i=g.slot;
      if(!best[i]||value>high[i]||value===high[i]&&g.q>best[i].q){best[i]=g;high[i]=value}
    }
    for(const g of s.bag){const value=score(s,g);scores.push(value);consider(g,value)}
    const incoming=score(s,it);consider(it,incoming);
    let index=-1,low=best[it.slot]===it?Infinity:incoming;
    for(let i=0;i<s.bag.length;i++){
      const g=s.bag[i];
      if(scores[i]<low&&g!==best[g.slot]&&!protectedGear(s,g)){index=i;low=scores[i]}
    }
    if(index<0)return sellPrice(it);
    const old=s.bag[index];s.bag[index]=it;
    return sellPrice(old);
  }
  const canSwapGear=(s,g)=>s.bag.length<BAG||!divine(g)||!s.equip[g.slot]||divine(s.equip[g.slot]);
  function equip(s,id) {
    const pool=s.vault.some(g=>g.id===id)?s.vault:s.bag;
    const i=pool.findIndex(g=>g.id===id);if(i<0)return '物品已移出行囊';
    const it=pool[i],old=s.equip[it.slot];
    if(!canSwapGear(s,it))return '请先为换下的装备腾出一格行囊';
    pool.splice(i,1);if(old)(divine(old)?s.vault:s.bag).push(old);
    s.equip[it.slot]=it;clampLife(s);return '';
  }
  function unequip(s,slot){
    const g=s.equip[slot];if(!g)return '该部位没有装备';
    if(!divine(g)&&s.bag.length>=BAG)return '行囊已满';
    (divine(g)?s.vault:s.bag).push(g);s.equip[slot]=null;clampLife(s);return '';
  }
  function toggleLock(s,id){
    const g=[...s.equip,...s.bag].find(it=>it?.id===id);
    if(!g||divine(g))return '无法更改锁定状态';
    if(g.pins?.length)return '请先解除词条锁定';
    g.locked=!g.locked;return '';
  }
  function scoreLeaders(s){
    const best=s.equip.slice();
    for(const pool of [s.bag,s.vault])for(const it of pool)if(isBetter(s,it,best[it.slot]))best[it.slot]=it;
    return best;
  }
  // Single swaps, including those in the offline report, use the same
  // equipment and displayed power as the item detail dialog.
  function gearPreview(s,item,now=displayStats(s),ctx){
    const gear=s.equip.slice();gear[item.slot]=item;
    const next=displayStats(s,gear,ctx);
    return {item,gear,now,next,delta:next.power-now.power};
  }
  const combatKeys=['atk','def','hp','crit','critDmg','arts'];
  // Weights affect traversal order only. Actual scoring always uses rateRow.
  function gearTree(list,weights,lo=0,hi=list.length){
    if(hi-lo===1)return list[lo];
    // Split on the largest weighted spread. Clustering similar pieces keeps
    // the optimistic item close to a real choice even in a full vault.
    if(hi-lo>2){
      let axis='hp',spread=0;
      for(const key of combatKeys){
        let loVal=Infinity,hiVal=-Infinity;
        for(let j=lo;j<hi;j++){
          const value=list[j].bonus[key];
          loVal=Math.min(loVal,value);hiVal=Math.max(hiVal,value);
        }
        const size=(hiVal-loVal)*weights[key];
        if(size>spread){spread=size;axis=key}
      }
      const part=list.slice(lo,hi).sort((a,b)=>a.mask-b.mask||b.bonus[axis]-a.bonus[axis]||b.peak-a.peak);
      for(let j=lo;j<hi;j++)list[j]=part[j-lo];
    }
    const mid=(lo+hi)>>1,a=gearTree(list,weights,lo,mid),b=gearTree(list,weights,mid,hi);
    const bonus={};
    for(const key of combatKeys)bonus[key]=Math.max(a.bonus[key],b.bonus[key]);
    return {size:hi-lo,bonus,main:Math.max(a.main,b.main),mask:a.mask|b.mask,fixed:a.fixed&b.fixed,
      minArts:Math.min(a.minArts,b.minArts),minCrit:Math.min(a.minCrit,b.minCrit),
      peak:Math.max(a.peak,b.peak),left:a.peak>=b.peak?a:b,right:a.peak>=b.peak?b:a};
  }
  // Never prune across signature skills or set origins. Triggered shields,
  // rescues and retaliation can make increasing arts or crit non-monotone.
  function gearOptions(s,list,i,strictArts){
    const kept=[];
    const critGuard=s.paths.companion===3&&s.paths.pets[3]?.evo;
    list.sort((a,b)=>a.mask-b.mask||b.peak-a.peak||(a.g?.id||0)-(b.g?.id||0));
    for(const node of list){
      if(node.g!==s.equip[i]&&kept.some(o=>o.mask===node.mask&&o.main>=node.main&&
        (strictArts?o.bonus.arts===node.bonus.arts:o.bonus.arts>=node.bonus.arts)&&
        (critGuard?o.bonus.crit===node.bonus.crit:o.bonus.crit>=node.bonus.crit)&&
        o.bonus.atk>=node.bonus.atk&&o.bonus.def>=node.bonus.def&&
        o.bonus.hp>=node.bonus.hp&&o.bonus.critDmg>=node.bonus.critDmg))continue;
      kept.push(node);
    }
    return gearTree(kept,{atk:1,def:.55,hp:1.8,crit:1.4,critDmg:.35,arts:s.active.length?.6:0});
  }
  // A navigation dot can stop at a feasible single swap. Without one it
  // still searches combinations, since a pair may be the only improvement.
  function gearAdvice(s,indicatorOnly=false){
    const panel=panelContext(s),ctx={...ratingContext(s),panel};
    const initialStats=displayStats(s,s.equip,ctx),initial=initialStats.power;
    const gains=new Map(),top=[null,null,null,null];
    const result={best:s.equip.slice(),gain:0,gains,top,blocked:false};
    if(!s.bag.length&&!s.vault.length)return result;
    const empty=bonuses(s,[]),groups=slots.map(()=>new Map());
    const origin=X.resonantSet(s),skills=s.equip.map(g=>relicInfo(g)?.skill);
    function choice(g,i,delta){
      const bonus=g?bonuses(s,[g]):{...empty};
      for(const key of combatKeys)bonus[key]-=empty[key];
      const mask=g&&!divine(g)?1<<g.zone:0,type=g?gearType(g):-1;
      if(!groups[i].has(type))groups[i].set(type,[]);
      groups[i].get(type).push({g,size:1,bonus,mask,fixed:mask,main:boost(s,g),peak:delta,
        minArts:bonus.arts,minCrit:bonus.crit});
    }
    for(const pool of [s.bag,s.vault])for(const g of pool){
      const i=g.slot,{delta}=gearPreview(s,g,initialStats,ctx);
      choice(g,i,delta);
      if(delta<=0)continue;
      if(!canSwapGear(s,g)){result.blocked=true;continue}
      if(indicatorOnly)return {gain:delta,partial:true};
      gains.set(g.id,delta);
      const prev=top[i],high=prev?gains.get(prev.id):0;
      if(delta>high||delta===high&&g.id<prev.id)top[i]=g;
    }
    // A signature fixes storage (ordinary or vault) and the actual divine
    // effects. Sort by single-swap gain only to get a good incumbent early.
    s.equip.forEach((g,i)=>choice(g,i,0));
    // An earlier rescue, reflected hit or thorn proc can be lost behind a
    // larger shield. Keep every arts value whenever this could matter.
    const canShield=s.active.some(id=>spells[id].school===1);
    const canRetaliate=ctx.kit.art.reflect>0||ctx.kit.style===2||
      s.active.some(id=>spells[id].reflect||spells[id].school===2);
    const strictArts=groups[2].has(3)||canShield&&canRetaliate;
    const options=groups.map((group,i)=>{
      return [...group].map(([type,list])=>({type:Math.max(0,type),tree:gearOptions(s,list,i,strictArts)}))
        .sort((a,b)=>b.tree.peak-a.tree.peak);
    });
    // A drop under evaluation occupies a temporary slot before replacing
    // a redundant item. The projected set still has the same swap capacity.
    const needed=Math.min(BAG,s.bag.length)+s.equip.filter(g=>g&&!divine(g)).length-BAG;
    const nodes=[],types=[],totals={...empty},values=[0,0,0,0];
    const style=s.paths.style;
    let origins=0;
    if(style>=0&&s.paths.mastery[style]>=6)X.schoolsBySet.forEach((k,z)=>{if(style===k)origins|=1<<z});
    let best=initial,penalty=Infinity;
    function visit(i,ordinary){
      if(ordinary+4-i<needed)return;
      if(i===4){search();return}
      for(const {type,tree} of options[i]){
        nodes[i]=tree;types[i]=type;
        visit(i+1,ordinary+Number(!!tree.mask));
      }
    }
    function search(){
      let split=-1,width=1;
      for(let i=0;i<4;i++){
        const node=nodes[i];
        if(node.size>width){width=node.size;split=i}
        values[i]=node.main;
      }
      const [a,b,c,d]=nodes;
      totals.atk=empty.atk+a.bonus.atk+b.bonus.atk+c.bonus.atk+d.bonus.atk;
      totals.def=empty.def+a.bonus.def+b.bonus.def+c.bonus.def+d.bonus.def;
      totals.hp=empty.hp+a.bonus.hp+b.bonus.hp+c.bonus.hp+d.bonus.hp;
      totals.crit=empty.crit+a.bonus.crit+b.bonus.crit+c.bonus.crit+d.bonus.crit;
      totals.critDmg=empty.critDmg+a.bonus.critDmg+b.bonus.critDmg+c.bonus.critDmg+d.bonus.critDmg;
      totals.arts=empty.arts+a.bonus.arts+b.bonus.arts+c.bonus.arts+d.bonus.arts;
      let lowArts=empty.arts+a.minArts+b.minArts+c.minArts+d.minArts;
      let lowCrit=empty.crit+a.minCrit+b.minCrit+c.minCrit+d.minCrit;
      const four=a.mask&b.mask&c.mask&d.mask,always=a.fixed&b.fixed&c.fixed&d.fixed;
      const certain=(a.fixed&b.fixed)|(c.fixed&d.fixed)|((a.fixed|b.fixed)&(c.fixed|d.fixed));
      let pairs=(a.mask&b.mask)|(c.mask&d.mask)|((a.mask|b.mask)&(c.mask|d.mask));
      while(pairs){
        const z=31-Math.clz32(pairs),bit=1<<z,[,k,v,k2,v2]=X.sets[z];
        if(k!=='speed')totals[k]+=v;
        if((four&bit)&&k2!=='speed')totals[k2]+=v2;
        if(certain&bit){if(k==='arts')lowArts+=v;if(k==='crit')lowCrit+=v}
        if(always&bit){if(k2==='arts')lowArts+=v2;if(k2==='crit')lowCrit+=v2}
        pairs^=bit;
      }
      const p=panelAttributes(s,totals,values,panel);
      const links=four&origins,link=links?31-Math.clz32(links):-1;
      if(split>=0){
        // All matching sets confer the same resonance effect for this style.
        // When only some descendants resonate, bound both possibilities.
        const minCrit=Math.min(100,10+Math.min(15,Math.floor(s.lv/4))+lowCrit+
          (panel.attackDan===6?X.battlePills[6].value:0));
        const cutoff=Math.max(best,initial+1);
        if(!(links&&possible(p,minCrit,lowArts,link,cutoff))&&
           ((always&origins)||!possible(p,minCrit,lowArts,-1,cutoff)))return;
        const parent=nodes[split];
        nodes[split]=parent.left;search();
        nodes[split]=parent.right;search();
        nodes[split]=parent;
        return;
      }
      const power=rateRow(p,ratingRow(s,ctx,types,link,totals.arts)).power;
      if(power<=initial||power<best)return;
      const gear=nodes.map(node=>node.g);
      let loss=origin>=0&&link!==origin?1:0,changes=0;
      for(let i=0;i<4;i++)if(gear[i]!==s.equip[i]){
        changes++;
        if(skills[i]&&skills[i]!==relicInfo(gear[i])?.skill)loss++;
      }
      const cost=loss*5+changes;
      if(power===best&&cost>=penalty)return;
      best=power;penalty=cost;result.best=gear;result.gain=best-initial;
    }
    // For fixed signature and arts, output and survival are affine in crit.
    // Bound each by its larger endpoint. The remaining stats are monotone.
    function possible(p,minCrit,lo,link,cutoff){
      const row=ratingRow(s,ctx,types,link,totals.arts),a=row.plain,b=row.critical;
      const c=p.crit/100,k=minCrit/100,variable=!!s.active.length&&totals.arts!==lo;
      // In the fixed rotation stronger arts cannot reduce direct damage,
      // burns, recovery or shields. For variable arts, also bound reflection
      // before shields and allow a full rescue regardless of the HP threshold.
      const u=variable?a.maxReact:a.react,v=variable?b.maxReact:b.react;
      const x=variable?a.maxLife:a.life,y=variable?b.maxLife:b.life;
      const diff=row.criticalDamage(p.critDmg)-a.damage;
      const output=p.atk*(a.damage+diff*(diff>=0?c:k))+p.hp*(u+(v-u)*(v>=u?c:k));
      const survival=p.hp*(x+(y-x)*(y>=x?c:k))+10*p.def;
      return Math.round(4*Math.cbrt(output*survival*survival))>=cutoff;
    }
    visit(0,0);
    return result;
  }
  const bestSet=s=>gearAdvice(s).best;
  function equipAll(s){
    const next=bestSet(s);
    if(displayStats(s,next).power<=displayStats(s).power)return 0;
    const changes=next.filter((g,i)=>g&&g!==s.equip[i]);
    // Exchange the whole feasible set at once. Do not partially equip a
    // set or clamp health against an intermediate, weaker loadout.
    const ids=new Set(changes.map(g=>g.id)),old=s.equip.filter((g,i)=>g&&g!==next[i]);
    s.bag=s.bag.filter(g=>!ids.has(g.id));s.vault=s.vault.filter(g=>!ids.has(g.id));
    for(const g of old)(divine(g)?s.vault:s.bag).push(g);
    s.equip=next;clampLife(s);
    return changes.length;
  }
  // Bag preferences only apply to the explicit "分解多余" preview.
  // Overflow, feeding, gifting and the furnace never inherit them.
  const defaultRecycleRules=()=>({includeMarked:false,includeForged:false});
  const validRecycleRules=r=>typeof r?.includeMarked==='boolean'&&typeof r?.includeForged==='boolean';
  const protectedGear=(s,g,rules)=>g.locked||g.firstClear||g.attune!==undefined||g.preserve||g.pins?.length||Plans.kept(s,g)||
    (g.mark&&rules?.includeMarked!==true)||((g.forge>0||g.forgeFails)&&rules?.includeForged!==true);
  function recycleList(s,rules){
    const leaders=scoreLeaders(s),{best:recommended,top}=gearAdvice(s);
    return s.bag.filter(g=>!protectedGear(s,g,rules)&&g!==leaders[g.slot]&&g!==recommended[g.slot]&&g!==top[g.slot]);
  }
  function sellItems(s,items){
    let amount=0;
    const selected=new Set(items);
    s.bag=s.bag.filter(it=>{
      if(!selected.has(it))return true;
      amount+=api.Furnace.sell(s,it);
      return false;
    });
    s.stones+=amount;return amount;
  }
  function recycle(s,ids,confirmedItem=0){
    return sellItems(s,s.bag.filter(it=>ids.includes(it.id)&&!it.locked&&!divine(it)&&
      (!it.forge||confirmedItem===it.id)&&!Plans.kept(s,it)));
  }
  function previewRecycle(s,rules=s.recycleRules,only){
    if(!validRecycleRules(rules))return null;
    const {includeMarked,includeForged}=rules,f=s.paths.furnace;
    const items=recycleList(s,rules).filter(g=>!divine(g)&&(!only||only.has(g.id)));
    const stones=items.reduce((n,g)=>n+sellPrice(g),0);
    const stamp=JSON.stringify([s.created,s.name,includeMarked,includeForged,stones,f.war,
      f.war<0?null:[f.count,f.pending,f.value],items]);
    return {rules:{includeMarked,includeForged},items,stones,stamp};
  }
  function confirmRecycle(s,quote){
    if(!quote?.items?.length)return null;
    // Re-check protection, recommendations and every quoted item. New drops
    // arriving while the player reviews the list cannot join this sale.
    const live=previewRecycle(s,quote.rules,new Set(quote.items.map(g=>g.id)));
    if(!live||live.stamp!==quote.stamp)return null;
    s.recycleRules=live.rules;
    return sellItems(s,live.items);
  }
  function forgeItem(s,id,rng=Math.random){
    return Temper.forge(s,gearById(s,id),rng);
  }
  // A transfer exchanges the complete investment. Item identity, quality, seals,
  // special skills and affixes stay with each physical item.
  const temperFields=['forge','forgeFails','forgeMemory','mark','attune','legacyAttune','legacyDao'];
  function transferTemper(to,from){
    for(const key of temperFields){
      if(from[key]===undefined)delete to[key];
      else to[key]=key==='forgeMemory'?{...from[key]}:from[key];
    }
    if(to.mark||to.attune!=null)to.locked=true;
    return to;
  }
  function inheritQuote(s,id){
    const item=gearById(s,id),old=item&&s.equip[item.slot];
    const reason=!item?'未找到这件装备':!old||item===old?'请先选择要换上的装备':
      old.forge<=item.forge?'原装备强化等级没有更高':
      !canSwapGear(s,item)?'请先为换下的装备腾出一格行囊':'';
    if(reason)return {reason,item,old};
    return {reason,old,item,up:transferTemper({...item},old),back:transferTemper({...old},item)};
  }
  function inheritEquip(s,id){
    const {reason,item,old,up,back}=inheritQuote(s,id);
    if(reason)return reason;
    transferTemper(item,up);transferTemper(old,back);
    return equip(s,id);
  }
  const forge=(s,i,rng)=>s.equip[i]?forgeItem(s,s.equip[i].id,rng):'该部位还没有装备';
  function craftQuote(s,i,count=1){
    if(!Number.isInteger(i)||!pills[i]||(count!==1&&count!==X.brewBatch))return null;
    const herbs=count*X.basicHerbs,stones=pills[i].cost*count;
    return {name:pills[i].name,herbs,stones,ready:s.paths.herbs>=herbs&&s.stones>=stones};
  }
  function craft(s,i,count=1){
    const q=craftQuote(s,i,count);
    if(!q)return '丹方或数量无效';
    if(s.paths.herbs<q.herbs)return '灵草不足，还差 '+(q.herbs-s.paths.herbs)+' 株';
    if(s.stones<q.stones)return '灵石不足，通关秘境可获得灵石';
    s.paths.herbs-=q.herbs;s.stones-=q.stones;s.pills[i]+=count;s.crafted+=count;
    api.Caravan.finish(s,2);
    X.record(s.paths,1,count);return '';
  }
  function consume(s,i,silent=false){
    if(!Number.isInteger(i)||!s.pills[i])return '丹药不足';
    if(i===0||i===2){const stop=practiceStop(s);if(stop)return stop}
    if(i===0&&s.buffs[0]>s.clock)return '聚灵丹药力尚未化开';
    if(i===1){
      const err=X.activatePill(s,1,600000);if(err)return err;
    }
    s.pills[i]--;
    if(i===0){
      gain(s,instant(s,pills[0].seconds));
      s.buffs[0]=s.clock+pills[0].cooldown;
    }else if(i===2)s.buffs[i]=Math.max(s.clock,s.buffs[i])+600000;
    if(!silent)log(s,'服用'+pills[i].name+'。','jade');
    return '';
  }
  // Only explicitly reserved pills can trigger on cooldown. Never pull from
  // future drops or the supply needed for a breakthrough.
  const doseLimit=Math.floor(CAP/pills[0].cooldown);
  function reserveDose(s){
    if(s.buffs[0]<=s.clock)return consume(s,0);
    const stop=practiceStop(s);if(stop)return stop;
    if(!s.pills[0])return '聚灵丹不足';
    if(s.queuedPills>=doseLimit)return '续服已排满一天';
    s.pills[0]--;s.queuedPills=(s.queuedPills||0)+1;return '';
  }
  function returnDoses(s){
    const count=s.queuedPills||0;
    s.pills[0]+=count;delete s.queuedPills;return count;
  }
  function advanceDose(s){
    if(practiceStop(s)){returnDoses(s);return 0}
    if(s.buffs[0]>s.clock)return 0;
    const xp=instant(s,pills[0].seconds);
    s.queuedPills--;if(!s.queuedPills)delete s.queuedPills;
    gain(s,xp);s.buffs[0]=s.clock+pills[0].cooldown;
    return xp;
  }
  function join(s,i){
    if(!Number.isInteger(i)||!schools[i])return '无此宗门';
    if(s.sect===i)return '已在此宗门';
    const cost=s.sect<0?0:300;if(s.stones<cost)return '转宗需要 300 灵石';
    s.stones-=cost;s.sect=i;api.Caravan.rejoin(s);clampLife(s);log(s,'拜入'+schools[i].name+'。','gold');return '';
  }
  function learn(s,id){
    const sp=spells[id];if(!Number.isInteger(id)||!sp)return '无此功法';
    if(s.sect!==sp.school)return '需拜入'+schools[sp.school].name;
    if(s.known[id]>=5)return '已修至圆满';
    const lock=studyLock(s,sp);if(lock)return lock;
    const cost=price(s,id);if(s.stones<cost)return '还差 '+(cost-s.stones)+' 灵石';
    const study=insightCost(s,id);
    if(s.paths.wisdom<study)return '心得不足，还差 '+(study-s.paths.wisdom)+' 份';
    s.stones-=cost;s.paths.wisdom-=study;s.known[id]++;
    if(s.known[id]===1&&s.active.length<Plans.capacity(s))s.active.push(id);
    log(s,'习得'+sp.name+'第'+digits[s.known[id]-1]+'重。','jade');
    if(s.wild&&!s.wild.seen)api.Wild.tick(s,0,-1);
    return '';
  }
  function toggleSkill(s,id,slot){
    if(!Number.isInteger(id)||!s.known[id])return '请先学习法术';
    if(slot!==undefined){
      if(!Number.isInteger(slot)||slot<0||slot>=s.active.length||s.active.includes(id))return '请选择要替换的功法';
      s.active[slot]=id;return '';
    }
    if(s.active.includes(id)){s.active=s.active.filter(k=>k!==id);return ''}
    if(s.active.length>=Plans.capacity(s))return '功法位已满，请选择替换';
    s.active.push(id);return '';
  }
  // Shortcuts use the normal active slots. They never learn, spend or edit saved plans.
  const artSets=[
    ...schoolArts.map((list,i)=>[schools[i].style,'本宗前三门，按修为开放。',list.slice(0,3).map(a=>a.id)]),
    ['长途续航','水木交替回血，适合多波秘境。',[3,9,5]],
    ['焰铠追击','先点燃，再以雷法护身，接赤焰轮引爆。',[12,6,13]],
    ['剑雨凝霜','金水交替凝聚剑影，定身后以普攻追击。',[15,21,2]],
    ['破甲速攻','飞剑起手，凤火续伤。适合限时首领。',[15,16,24]],
    ['雷盾反震','叠雷印破防，水月镜反震。适合爬塔。',[20,19,11]],
    ['护体渡劫','减伤承受重击，低血量时青帝回天救急。',[22,20,18]],
    ['烈火斩杀','火莲点燃，赤焰追击，飞仙收尾。',[14,13,16]]
  ];
  function artSet(s,i){
    if(!Number.isInteger(i)||!artSets[i])return null;
    const [name,detail,arts]=artSets[i],ids=arts.slice(0,i<schools.length&&s.lv<13?2:3);
    const missing=ids.filter(id=>!s.known[id]);
    const locked=ids.length>Plans.capacity(s)?'筑基解锁第三格':missing.length?'尚缺'+missing.length+'门':'';
    return {name,detail,ids,missing,locked};
  }
  function useArtSet(s,i){
    const set=artSet(s,i);
    if(!set||set.locked)return set?.locked||'无此搭配';
    s.active=set.ids;return '';
  }
  function swapArts(s,i){
    if(!Number.isInteger(i)||i<0||i+1>=s.active.length)return false;
    [s.active[i],s.active[i+1]]=[s.active[i+1],s.active[i]];return true;
  }
  // Only migrated characters can have paid milestones beyond the first
  // unpaid one. Never infer payouts from gear, level or the reward log.
  const missionPaid=(s,i)=>i<s.quest||!!s.questCarry?.includes(i);
  const paidCount=s=>s.quest+(s.questCarry?.length||0);
  function nextQuest(s){
    let i=s.quest+1;
    while(i<missions.length&&missionPaid(s,i))i++;
    return i;
  }
  function migrateQuests(s){
    if(!integer(s.quest,18)||s.claimedCap!==undefined&&typeof s.claimedCap!=='boolean')throw Error('旧版指引进度无效');
    const paid=missions.map(({legacy})=>legacy!==undefined&&(legacy<s.quest||legacy===16&&s.claimedCap===true));
    s.questVersion=2;
    s.quest=paid.indexOf(false);
    if(s.quest<0)s.quest=missions.length;
    const extra=paid.flatMap((done,i)=>done&&i>s.quest?[i]:[]);
    if(extra.length)s.questCarry=extra;
    delete s.claimedCap;
    // Old saves kept paid attempts and victories, but not dismissed drills.
    // The first paid attempt is debited on entry and may still be running.
    const b=s.bonds,m=b?.raid;
    const world=m?.kind===0&&m.formation===undefined;
    if(b&&(b.worldWins>0||world&&(m.status===1||m.status===2)||
      b.worldDay>=0&&(!world||m.drill||Bonds.worldCount(b)>1)))b.worldLesson=true;
  }
  function validQuests(s){
    if(s.questVersion!==2||!integer(s.quest,missions.length))return false;
    const ids=s.questCarry;
    return ids===undefined||Array.isArray(ids)&&ids.length>0&&ids.length<=18&&
      ids.every((v,i)=>integer(v,missions.length-1,s.quest+1)&&missions[v].legacy!==undefined&&(!i||v>ids[i-1]));
  }
  // Keep the credited difference in the save, including new claims. This
  // also covers switching devices when one is still running V20.72.
  function settleQuestBonus(s){
    const due=missions.reduce((sum,m,i)=>sum+(m.bonus&&missionPaid(s,i)?m.bonus:0),0);
    const credited=s.questBonus===undefined?0:s.questBonus;
    if(!integer(credited,due))throw Error('主线补发记录无效');
    if(credited===due)return;
    const amount=Math.min(due-credited,1e12-s.stones);
    if(amount>0){
      s.stones+=amount;s.questBonus=credited+amount;
      log(s,'仙途指引奖励上调，已补发 '+amount+' 灵石。','gold');
    }
  }
  function claim(s){
    const m=missions[s.quest];if(!m||!m[3](s))return 0;
    s.quest=nextQuest(s);
    if(s.questCarry){
      s.questCarry=s.questCarry.filter(i=>i>s.quest);
      if(!s.questCarry.length)delete s.questCarry;
    }
    if(m.bonus)s.questBonus=(s.questBonus||0)+m.bonus;
    s.stones+=m[4];log(s,'完成「'+m[0]+'」，灵石 +'+m[4]+'。','gold');return m[4];
  }
  function lock(s,z,tier=0,progressOnly=false){
    if(!zones[z]||!Number.isInteger(tier)||!tiers[tier])return '难度无效';
    if(!progressOnly&&s.paths?.furnace?.held.length>=BAG)return '暂存已满，请先到行囊取回暂存装备';
    if(s.lv<zones[z].lv)return rank(zones[z].lv)+'解锁';
    if(z&&!s.clears[z-1])return '先通关'+zones[z-1].name;
    if(tier&&(!s.clears[z]||s.paths.depths[z]<tier-1))return '先通关本境'+tiers[tier-1].name+'难度';
    return '';
  }
  function monsterHealth(zone,w,tier,old=false){
    const z=zone.i,boss=isBoss({z,w}),strong=elite(z,w);
    const depth=old?zone.originalMobs.indexOf(zone.mobs[w])/(zone.originalMobs.length-1):w/(zone.mobs.length-1);
    const bossHp=245+z*65+z*z*5+Math.max(0,z-4)**2*48;
    const hp=boss?bossHp:strong?115+60*depth+z*6:53+40*depth;
    const base=hp*(zone.scale*zone.difficulty)*(boss?([1.18,1.13,1.12,1.04][z]||1):1);
    return Math.round(base*tiers[tier].hp*(old?1:boss?zone.bossHealth:zone.mobHp));
  }
  function monster(z,w,tier=0,mutation=-1,legacy=false,previous=false){
    const zone=zones[z],depth=w/(zone.mobs.length-1),boss=isBoss({z,w}),strong=elite(z,w);
    const atk=boss?25:(strong?16+5*depth:12+5*depth)*zone.mobAtk;
    const def=boss?5:strong?3.5:1+2*depth;
    const scale=zone.scale*zone.difficulty,d=tiers[tier];
    const tuning=!legacy&&(strong||boss)?encounter(z,tier,previous):null;
    const hpRate=tuning?tuning[boss?0:2]/100:1,atkRate=tuning?tuning[boss?1:3]/100:1;
    return {id:zone.mobs[w],hp:Math.round(monsterHealth(zone,w,tier)*hpRate),atk:Math.round(atk*scale*d.atk*(mutation===1?1.16:1)*atkRate),
      def:Math.round(def*scale*(mutation===0?1.7:1))};
  }
  function foe(b){
    const legacy=b.rules===55;
    if(b.vow)return Road.opponent(api,b.vow,legacy,b.rules===56);
    if(b.tower)return X.guardian(b.tower,legacy,b.rules===56);
    if(!b.trial)return monster(b.z,b.w,b.tier,b.mutation,legacy,b.rules===56);
    const {scale,id}=gates[b.trial].trial;
    const [hp,atk]=legacy?[215,21]:[[570,23],[635,24],[670,25]][b.trial-6];
    return {id,hp:hp*scale,atk:atk*scale,def:4*scale};
  }
  const rewards=()=>({stones:0,xp:0,gear:0,pills:[0,0,0],recycled:0,kills:0,top:null,divine:0,cores:0});
  // Remember only entered routes. Browsing a locked tier or cancelling a
  // reservation must never change the next default for this map.
  function rememberTier(s,z,tier){
    if(tier||s.lastTiers)(s.lastTiers??=zones.map(()=>0))[z]=tier;
  }
  function lastTier(s,z){
    const tier=s.lastTiers?.[z]||0;
    return lock(s,z,tier,true)?0:tier;
  }
  function queueZone(s,z,tier=lastTier(s,z)){
    const b=s.run;
    if(!isDungeon(b))return '仅秘境历练中可预约切换';
    if(!Number.isInteger(z))return '秘境无效';
    const err=lock(s,z,tier);if(err)return err;
    if(b.z===z&&b.tier===tier)return '已在此处历练';
    b.nextZone={z,tier};
    return '';
  }
  function cancelZone(s){
    const b=s.run;
    if(!b?.nextZone)return false;
    delete b.nextZone;
    const pending=pendingResult(b);
    if(pending&&!s.repeat)finish(s,pending);
    return true;
  }
  function start(s,z,tier=0){
    if(s.run)return '尚有一场战斗未结束';
    const locked=lock(s,z,tier);if(locked)return locked;
    rememberTier(s,z,tier);
    return begin(s,z,0,0,tier);
  }
  function startTrial(s,to){
    if(s.run)return '请先结束当前战斗';
    const t=gates[to]?.trial;
    if(!t||to!==realm(s.lv)+1||!atGate(s)||!ready(s))return '需先修至本境九重，修为圆满';
    if(s.trialWon===to)return '已通过本次试炼';
    return begin(s,t.z,to);
  }
  function startTower(s){
    if(s.run)return '请先结束当前战斗';
    if(!s.clears[0])return '先通关青竹林';
    if(s.paths.floor>=X.maxFloor)return '通天塔已登顶';
    const f=s.paths.floor+1;
    return begin(s,X.towerZone(f),0,f);
  }
  function startVow(s,c){
    const chapter=Road.chapters[c];
    if(!Number.isInteger(c)||!chapter)return '无此问道试炼';
    if(s.run)return '请先结束当前战斗';
    if(Road.has(s,c,3))return '本章已圆满';
    if(s.lv<chapter.lv)return '达到'+rank(chapter.lv)+'解锁';
    if(s.road.marks[c]!==7)return '请先点亮本章三枚道印';
    return begin(s,chapter.z,0,0,0,c+1);
  }
  function begin(s,z,trial,tower=0,tier=0,vow=0){
    const place=vow?Road.chapters[vow-1].name:tower?'通天塔 · '+tower+' 层':trial?gates[trial].trial.title:zones[z].name+' · '+tiers[tier].name;
    s.result=null;
    const fighter=battleLoadout(s);
    s.run={rules:65,fighter,z,trial,tower,tier,w:trial||tower||vow?zones[z].mobs.length-1:0,turn:0,round:0,hp:fighter.stats.hp,cooldown:0,
      cd:spells.map(()=>0),between:0,elapsed:0,reward:rewards(),history:['踏入'+place+'，灵力渐起。'],wins:0};
    if(vow)s.run.vow=vow;
    if(s.duo&&isDungeon(s.run))api.Atlas?.begin(s,z);
    // A missing marker preserves a pre-update dungeon until this entire run ends.
    if(tier===3&&isDungeon(s.run))s.run.inferno={};
    s.run.enemy=foe(s.run).hp;
    log(s,'进入「'+place+'」。');return '';
  }
  function clampLife(s){if(s.run)s.run.hp=Math.min(s.run.hp,s.run.fighter?.stats.hp??stats(s).hp)}
  function line(b,str){b.history.unshift(str);if(b.history.length>5)b.history.length=5}
  // A defeat leaves the foe alive. Only a defeated boss counts as a win.
  function pendingResult(b){
    if(!b?.between)return null;
    return b.hp===0?'loss':isBoss(b)?'win':null;
  }
  const isDungeon=b=>!!b&&!b.trial&&!b.tower&&!b.vow;
  const autoDungeon=s=>s.repeat&&isDungeon(s.run);
  const battleSpeed=(s,offline=false)=>offline&&isDungeon(s.run)?1:s.speed;
  // elapsed is always measured in 1x combat milliseconds. A speed or visibility
  // change never rounds, rescales or clears the fraction of a turn already earned.
  const turnMs=1050;
  function setSpeed(s,speed){
    if(speed===1||speed===3)s.speed=speed;
  }
  function setRepeat(s,on){
    s.repeat=on;
    const pending=pendingResult(s.run);
    if(!on&&pending&&!s.run.nextZone)finish(s,pending);
  }
  function retreat(s){
    if(!isDungeon(s.run))return false;
    // A round in the retry delay has already paid out and been recorded.
    // Leaving an unfinished round never rolls loot or records a win/loss.
    finish(s,pendingResult(s.run)||'leave');
    return true;
  }
  function endRound(s,status){
    const b=s.run;
    if(isDungeon(b))Routes.record(s,b,status==='win');
    if(!autoDungeon(s)&&!b.nextZone)return finish(s,status);
    if(status==='loss')line(b,'第 '+(b.w+1)+' 关战败 · 战利品已保留');
    b.between=3;
  }
  function finish(s,status){
    const b=s.run;if(!b)return;
    s.result={status,z:b.z,w:b.w,wins:b.wins,reward:b.reward,trial:b.trial||0,tower:b.tower||0,tier:b.tier||0};
    s.run=null;
    X.applySwitch(s,b);
    if(b.vow){
      s.result.vow=b.vow;
      s.result.turn=b.turn;
      const chapter=Road.chapters[b.vow-1];
      log(s,chapter.name+(status==='win'?' · 问道成功，法术威力 +1%。':status==='leave'?' · 已撤离。':' · 试炼未过，可再次挑战。'),status==='win'?'gold':'');
      return;
    }
    if(b.tower){
      log(s,'通天塔第 '+b.tower+' 层 · '+(status==='win'?'守关者已败，首通奖励已入账':'未通过，可再次挑战。'),status==='win'?'gold':'');return;
    }
    if(b.trial){
      const title=gates[b.trial].trial.title;
      log(s,(status==='win'?'通过':status==='leave'?'退出':'未通过')+title+'。',status==='win'?'gold':'');
      return;
    }
    const txt=status==='win'?'通关':status==='loss'?'惜败于':'离开';
    log(s,txt+zones[b.z].name+' · '+tiers[b.tier||0].name+'，获得 '+b.reward.stones+' 灵石。',status==='win'?'gold':'');
  }
  // Preserve sub-unit rewards across kills, retreats and saves. Rounding per
  // monster would erase the starter XP and most low-level treasure bonuses.
  function payout(s,key,raw){
    const total=s.lootCarry[key]+raw*payoutUnits[key];
    s.lootCarry[key]=total%dungeonDivisor;
    return Math.floor(total/dungeonDivisor);
  }
  function loot(s,b,rng){
    const R=b.reward,boss=isBoss(b),z=b.z,strong=elite(z,b.w),tier=b.tier;
    const first=boss&&(!s.clears[z]||tier>s.paths.depths[z]);
    const baseStones=Math.round((boss?24:strong?12:6)*(1+z*.7)*(.9+rng()*.4)*(1+b.fighter.stones/100));
    let stone=payout(s,'stones',baseStones);
    if(s.clears[z]&&s.duo?.follower>=0)api.TravelLog.credit(s,stone);
    const xp=s.lv===MAX?0:payout(s,'xp',Math.round((boss?7:strong?3:1)*1.6**z));
    s.kills++;R.kills++;R.xp+=xp;gain(s,xp);
    let quality=-1;
    const picked=[];
    // This roll happens once per non-trial kill, even when no normal gear drops.
    const sacred=rollRelic(s,z,boss,rng,tier);
    if(sacred){
      keep(s,sacred);s.gearCount++;R.gear++;R.divine++;R.top=sacred;
      picked.push('神装「'+itemName(sacred)+'」');
      log(s,zones[z].name+'掉落极品神装「'+itemName(sacred)+'」，已入神藏。','gold');
    }
    const rate=boss?bossGearRate(tier):strong?gearRates.elite:gearRates.normal;
    if(s.kills===1||first||rng()<rate) {
      const it=item(s,z,boss,rng);
      quality=it.q;
      if(first)it.firstClear=true;
      const receipt=api.Furnace.drop(s,it);
      if(receipt&&!receipt.fed){stone+=receipt.stones;R.recycled++}
      if(receipt?.fed)picked.push('吞噬 · 器韵 +'+receipt.essence);
      s.gearCount++;R.gear++;
      if(!R.top||it.q>R.top.q||(it.q===R.top.q&&isBetter(s,it,R.top)))R.top=it;
      picked.push(qualities[it.q]+'·'+itemName(it));
    }
    if(first||rng()<(boss?pillRates.boss:pillRates.mob)){
      const p=Math.floor(rng()*3);s.pills[p]++;R.pills[p]++;picked.push(pills[p].name);
    }
    if(boss&&!s.clears[z]){
      stone+=50*(z+1);picked.push('首通奖励');
      // A bounded first-clear supply for characters who do not build an estate.
      if(z>0){
        const ore=6*(z+1),study=3*(z+1);
        s.paths.iron+=ore;s.paths.wisdom+=study;picked.push('玄铁 +'+ore,'心得 +'+study);
      }
    }
    const materials=X.drops(s,b,foe(b).id,rng,first);
    if(boss){
      s.paths.depths[z]=Math.max(tier,s.paths.depths[z]);
      if(materials){
        R.cores++;picked.push(zones[z].prefix+'精魄 +1');
        if(first)log(s,zones[z].name+' · '+tiers[tier].name+'首通，'+zones[z].prefix+'精魄 +1，现有 '+s.paths.cores[z]+' 枚。','gold');
      }
    }
    R.stones+=stone;s.stones+=stone;
    if(xp)picked.unshift('修为 +'+xp);
    if(stone)picked.unshift('灵石 +'+stone);
    if(picked.length)line(b,picked.join(' · '));
    return sacred?5:quality;
  }
  // Direct hits and thorns share one shield and phase transition.
  function wound(b,m,amount){
    const blocked=Math.min(b.ward||0,amount);
    if(blocked)b.ward-=blocked;
    b.enemy=Math.max(0,b.enemy-(amount-blocked));
    if(dungeonBoss(b)&&b.enemy&&b.enemy*2<=m.hp&&!b.rage){
      b.rage=true;line(b,'首领狂暴 · 攻击提高 '+rageBonus(b.z,b)+'%');
    }
    return blocked;
  }
  // Resolve the equipped techniques once for this turn. Burns tick on the
  // next two turns of this enemy only. A new application replaces the old one.
  const disciplines=['剑意','生息','雷印','寒气','焰印'];
  const artsHelp=['三次施剑消耗剑意，追加攻击 120% 的剑气','溢出治疗转为护盾，上限为气血的 6%。禁疗时一半法术治疗转盾，再施木法将余盾化为反击',
    '三枚雷印追加攻击 110% 的伤害并破防两回合','第一次凝寒减伤 15%，第二次碎冰追加攻击 85% 的伤害并定身',
    '三枚焰印引爆并回血 4%。赤焰轮也可提前引爆灼烧'];
  // The help panel and the combat resolver use the same pair keys.
  const duos={
    '01':['截脉','目标半血及以下追加攻击 140%，否则追加 40%'],
    '02':['藏锋','追加攻击 70%，当回合减伤 15%'],
    '03':['流光','凝聚 1 道剑影，下次普攻追加攻击力 180% 的伤害。最多 1 道，换敌清除'],
    '04':['熔甲','两回合内忽略目标 30% 防御'],
    '12':['盘根','获得气血上限 5% 的生息护盾，同类盾取较高值'],
    '13':['回春','额外回复气血上限的 5%'],
    '14':['燃尽','续燃 2 回合，每跳提高 20%，最多增至攻击的 200%。已达或超过时保留伤害。无灼烧可续时，以攻击的 20% 起算，增幅后每跳 24%'],
    '23':['感电','追加攻击 105% 的雷击'],
    '24':['焰铠','当回合减伤 20%，反震所受伤害的 75%'],
    '34':['蒸腾','目标灼烧时追加攻击 140%，否则当回合减伤 18%']
  };
  const duoKey=(a,b)=>a<b?''+a+b:''+b+a;
  const duo=(a,b)=>duos[duoKey(a,b)];
  const pickArt=(s,b)=>s.active.find(id=>b.cd[id]===0);
  // The cap applies only to growth. Never truncate an existing stronger burn.
  const boostBurn=(tick,factor,atk)=>Math.max(1,Math.round(Math.max(tick,Math.min(tick*factor,atk*2))));
  function weave(b,skill,p,art,a,same,low,current){
    const w=b.weave??={},j=skill.school;
    const note=msg=>a.notes.push(msg);
    const key=duoKey(w.last,j),combo=duos[key];
    if(combo&&(key!=='03'||!w.echo)){
      a.arts.chain=key;
      switch(key){
        case '01':art.mul+=low?1.4:.4;break;
        case '02':art.mul+=.7;a.guard*=.85;break;
        case '03':w.echo=true;break;
        case '04':w.pierce=2;break;
        case '12':art.root=true;break;
        case '13':art.heal+=.05;break;
        case '14':{
          // The previous tick may have just expired or been replaced by this fire spell.
          const tick=Math.max(art.burn,b.ember?.damage||0)||p.atk*(current ? .20 : .22);
          b.ember={damage:boostBurn(tick,1.2,p.atk),turns:2};break;
        }
        case '23':art.mul+=1.05;break;
        case '24':a.guard*=.8;a.reflect+=.75;break;
        case '34':if(art.burn){art.mul+=1.4;a.arts.hot=true}else a.guard*=.82;break;
      }
      note(combo[0]);
    }
    w.last=j;w.prev=skill.id;
    if(j===0){
      w.sword=((w.sword||0)+1)%3;
      if(!w.sword){art.mul+=1.2;a.arts.pulse=0}
      note(w.sword?'剑意 ×'+w.sword:'剑意迸发');
    }else if(j===1){
      if(w.shell){a.arts.pulse=1;art.burn+=w.shell;w.shell=0;note('生息反击')}
      art.grow=true;
    }else if(j===2){
      w.thunder=(w.thunder||0)+1;
      if(w.thunder>=(same?2:3))w.thunder=0;
      if(!w.thunder){a.arts.pulse=2;art.mul+=1.1;w.pierce=2}
      note(w.thunder?'雷印 ×'+w.thunder:'雷印破防');
    }else if(j===3){
      w.cold=w.cold?0:1;
      if(w.cold)a.guard*=.85;
      else{a.arts.pulse=3;art.mul+=same?1.95:.85;art.freeze=true}
      note(w.cold?'凝寒':'碎冰');
    }else{
      w.flame=(w.flame||0)+1;
      if(w.flame===3||skill.kindle&&art.burn){
        a.arts.pulse=4;art.mul+=.35*w.flame;art.heal+=.04;w.flame=0;note('焰印引爆');
      }else{
        if(b.ember&&w.flame>1)b.ember.damage=boostBurn(b.ember.damage,1.25,p.atk);
        note('焰印 ×'+w.flame);
      }
    }
  }
  function shield(b,p,offered,notes){
    const extra=Math.min(Math.round(p.hp*.06),Math.max(0,Math.round(offered)-(p.hp-b.hp)));
    if(extra>(b.weave.shell||0)){b.weave.shell=extra;notes.push('生息护盾 '+extra)}
  }
  function castArt(s,b,m,p,skill,support,target){
    const current=s.balance===Combat.currentBalance;
    const link=skill&&inPair(s.active,skill.id)?resonance(s.active,current?links:priorLinks):null,burn=b.ember?.damage||0;
    if(burn){
      support.notes.push('灼烧 '+burn);
      if(--b.ember.turns===0)delete b.ember;
    }
    if(s.sect===3&&!target.afterBoss)support.guard*=.92;
    if(!skill){
      // An imposed seal is not a voluntary basic attack. Keep the charge for the next one.
      if(!target.sealed&&b.weave?.echo){
        delete b.weave.echo;
        support.arts={chain:'echo'};
        support.notes.push('剑影追击');
        return {mul:1.8,heal:0,burn};
      }
      return {mul:0,heal:0,burn};
    }
    // Only report bonuses that actually applied. Never persist a rendering cue.
    const fx=support.arts={};
    const k=s.factors[skill.id]/1000,hurt=b.hp*2<p.hp;
    const linkHeal=link?.target===elementOf(skill)?link.heal:0;
    const same=link?.kind==='same',low=b.enemy*2<=m.hp;
    const extra=(hurt&&skill.rescue||0)+(burn&&skill.leech||0);
    const rates=roundedArts(s)?spellRates(skill,k,s.sect,same,extra):null;
    let mul=rates?rates.mul:skill.mul*k;
    const heal=rates?rates.heal:(skill.heal*k+extra)*spellHealFactor(s.sect);
    if(same||linkHeal)fx.link=link;
    if(linkHeal){support.guard*=1-link.guard;support.notes.push(link.name)}
    if(same&&skill.school===0&&low){mul*=1.1;support.notes.push('决胜')}
    if(link?.damage&&(target.boss||target.elite)){
      fx.link=link;mul*=link.damage;support.notes.push(link.name);
    }
    if(skill.guard)support.guard*=1-skill.guard;
    if(skill.reflect)support.reflect+=skill.reflect;
    if(skill.opening&&b.enemy*2>m.hp)mul*=1+skill.opening;
    if(skill.execute&&b.enemy*2<=m.hp)mul*=1+skill.execute;
    if(skill.kindle&&burn)mul*=1+skill.kindle;
    if(skill.burn){
      const damage=rates?p.atk*rates.burn:p.atk*skill.burn*k*(same?1.2:1);
      b.ember={damage:Math.max(1,Math.round(damage)),turns:2};
    }
    if(skill.guard||skill.reflect||skill.burn||(skill.kindle||skill.leech)&&burn||
      skill.rescue&&hurt||skill.opening&&b.enemy*2>m.hp||skill.execute&&b.enemy*2<=m.hp)
      support.notes.push(skill.flavor);
    // Resonance healing is independent of the art and sect bonuses.
    const art={mul,heal:heal+linkHeal,burn};
    weave(b,skill,p,art,support,same,low,current);
    if(same&&skill.school===1&&art.heal){
      const recovery=target.ban?0:target.reduced ? .5 : 1;
      const excess=Math.max(0,art.heal*recovery-(1-b.hp/p.hp));
      if(excess){fx.pulse=1;art.mul+=Math.min(3.4,excess*16);support.notes.push('灵刺')}
    }
    if(art.root)shield(b,p,p.hp-b.hp+.05*p.hp,support.notes);
    return art;
  }
  // All encounters freeze one build. Only the rotation, statuses and the
  // private combat random stream advance while the encounter is running.
  function battleLoadout(s){
    const {atk,def,hp,crit,critDmg,bonus}=stats(s),link=resonance(s.active);
    const factors=spells.map(sp=>skillUnits(s,sp.id,bonus,link));
    const seed=((s.created>>>0)^Math.imul(s.lv+1,0x9e3779b1)^Math.imul(s.kills+1,0x85ebca6b))>>>0;
    const relicFlags=s.equip.map(divine);
    const divinity=relicFlags.some(Boolean)?{
      types:s.equip.map(g=>divine(g)?relicInfo(g).type||1:0),actions:0,casts:0,rescued:false,
      ...(relicFlags[2]&&relicInfo(s.equip[2])===relics[2]?{jadeHeal}:{})
    }:undefined;
    return {balance:Combat.currentBalance,stats:{atk,def,hp,crit,critDmg},active:s.active.slice(),sect:s.sect,factors,seed,
      ...(divinity&&{divinity}),
      kit:X.combatKit(s),stones:bonus.stones,relics:relicFlags,partner:!!s.bonds?.partners.length,
      relicBonus:0}; // Keep the snapshot format readable by older clients.
  }
  function combatRoll(f){
    f.seed=(Math.imul(f.seed,1664525)+1013904223)>>>0;
    return f.seed/4294967296;
  }
  function partyArts(s){return {...battleLoadout(s),cd:spells.map(()=>0)}}
  function validBuild(f,turn=0,round=turn){
    // Five purchased ranks plus the free ascension rank and token could reach 26.
    if(!f||(f.balance!==undefined&&!roundedArts(f))||!integer(f.seed,4294967295)||!integer(f.sect,4,-1)||(!integer(f.relicBonus,23)&&f.relicBonus!==26)||!integer(f.stones,10000)||
      typeof f.partner!=='boolean'||!Array.isArray(f.relics)||f.relics.length!==4||
      !f.relics.every(v=>typeof v==='boolean')||!Combat.validDivinity(f.divinity,f.relics,turn)||!Array.isArray(f.active)||f.active.length>3||
      !f.active.every(i=>integer(i,spells.length-1))||new Set(f.active).size!==f.active.length||
      !vec(f.factors,spells.length,100000))return false;
    const p=f.stats,x=f.kit;
    if(!p||!integer(p.atk)||!integer(p.def)||!integer(p.hp)||!p.hp||!integer(p.crit,100)||!integer(p.critDmg)||
      !x||x.balance!==f.balance||!integer(x.style,4,-1)||!integer(x.artifact,9,-1)||!integer(x.origin,zones.length-1,-1)||
      !integer(x.companion,X.pets.length+X.wildCap-1,-1)||!Number.isFinite(x.pet)||x.pet<0||x.pet>1000||
      ![x.gold,x.grown,x.mastered,x.soul].every(v=>typeof v==='boolean'))return false;
    const w=x.wild;
    if(w&&(!integer(w.cd,spells[w.spell]?.cd||0)||!validWeave(w.weave)||
      w.ember!==undefined&&(![1,2].includes(w.ember?.turns)||!integer(w.ember.damage)||!w.ember.damage)))return false;
    const ok=(record,fields)=>!!record&&!Array.isArray(record)&&typeof record==='object'&&
      fields.every(k=>Number.isFinite(record[k]))&&Object.values(record).every(v=>Number.isFinite(v)&&v>=0&&v<=1000);
    return ok(x.passive,[['blade'],['arts'],['thorns'],['poison'],['summon','pet']][x.style]||[])&&
      ok(x.art,[])&&Combat.validTreasure(x,round);
  }
  // A mountain companion uses its own attack and one learned spell instead
  // of its normal strike. Cooldown and elemental marks belong to this build,
  // never to a live pet or one of the hero's three spell slots.
  const familiarArts={active:[],sect:-1,factors:spells.map(()=>1000)};
  const currentFamiliarArts={...familiarArts,balance:Combat.currentBalance};
  const priorFamiliarArts={...familiarArts,balance:121};
  const spellList=f=>f.balance===Combat.currentBalance?spells:roundedArts(f)?spells121:legacySpells;
  function familiarTurn(f,b,m,p,target,aid){
    const kit=f.kit,w=kit.wild;
    if(b.turn===1){delete w.weave;delete w.ember}
    if(w.cd)w.cd--;
    const strikes=b.round%2===0;
    const skill=strikes&&!w.cd&&!target.sealed?spellList(f)[w.spell]:undefined;
    if(!strikes&&!w.ember)return;
    const actor={atk:p.atk*kit.pet,hp:p.hp};
    const room={enemy:b.enemy,hp:b.hp,weave:w.weave,ember:w.ember};
    // A pre-existing shield protects the same body, regardless of its caster.
    if(b.weave?.shell)(room.weave??={}).shell=b.weave.shell;
    const fx={guard:1,reflect:0,notes:[]};
    const caster=f.balance===Combat.currentBalance?currentFamiliarArts:roundedArts(f)?priorFamiliarArts:familiarArts;
    const art=castArt(caster,room,m,actor,skill,fx,target);
    if(art.grow)shield(room,actor,target.ban?p.hp-b.hp+actor.hp*art.heal*.5:actor.hp*art.heal*(target.reduced?.5:1),fx.notes);
    if(room.weave){
      for(const key of ['shell','pierce'])if(room.weave[key]){
        (b.weave??={})[key]=room.weave[key];delete room.weave[key];
      }
      w.weave=room.weave;
    }
    if(room.ember)w.ember=room.ember;else delete w.ember;
    aid.damage+=art.burn;
    if(!strikes)return;
    if(skill)w.cd=skill.cd;
    aid.damage+=Math.round(actor.atk*(w.spell===-1?1.45:1+art.mul));
    aid.healing+=art.heal;
    aid.stun||=!!(skill?.stun||art.freeze);
    aid.guard*=fx.guard;aid.reflect+=fx.reflect;
    aid.notes.push(skill?'灵宠·'+skill.name:'协击',...fx.notes);
  }
  // Snapshot the robe before self-costs, healing or earlier actors can change
  // this round's HP. Legacy battles only carry the old four slot flags.
  function robeGuard(f,turn,openingHp,max){
    return f.divinity?Combat.robeGuard(f.divinity,turn,openingHp,max):f.relics[1] ? .8 : 1;
  }
  // A single player turn for ordinary enemies, bosses, duels and groups.
  // Targets supply defenses and conditions, never a second set of skill rules.
  function heroTurn(f,b,m,target,rng,record){
    const p=f.stats,openingHp=target.openingHp??b.hp;
    for(let j=0;j<b.cd.length;j++)if(b.cd[j])b.cd[j]--;
    const id=target.sealed||f.reserve?undefined:pickArt(f,b),skill=spellList(f)[id];
    const critical=(rng?rng():combatRoll(f))<p.crit/100;
    target.spell=id;
    // Coin tosses draw only from the battle stream, never from loot.
    if(f.kit.artifact===7&&target.flip===undefined&&(b.round-1)%f.kit.art.period===0&&
        (f.kit.art.form!==2||f.kit.echo?.face===undefined))target.flip=rng?rng():combatRoll(f);
    const aid=X.support(f,b,p,critical,target);
    if(f.kit.wild)familiarTurn(f,b,m,p,target,aid);
    const art=castArt(f,b,m,p,skill,aid,target);
    const pierced=b.weave?.pierce>0;
    if(pierced)b.weave.pierce--;
    if(art.grow){
      const amount=p.hp*art.heal;
      shield(b,p,target.ban?p.hp-b.hp+amount*.5:amount*(target.reduced ? .5 : 1),aid.notes);
    }
    // Old fights keep their recorded slot effects until their next loadout.
    const d=f.divinity;
    const direct=d?Combat.relicAttack(d,!!skill,target.boss,b.hp,p.hp,b.enemy,m.hp,aid,f.balance!==Combat.currentBalance,critical):
      target.boss&&f.relics[0]?1.35:1;
    // Only an encounter already underway before V20.78 can carry this bonus.
    if(f.relicBonus)aid.damage+=Math.round(p.atk*f.relicBonus/100);
    // Only the isolated panel benchmark supplies an observer.
    const primary=direct*(aid.direct??1);
    if(record)record(art,aid,primary);
    const defense=m.def*(pierced ? .7 : 1);
    // A fight saved before V20.174 retains its 3% recovery until it ends.
    const recovery=(d?d.types[2]===1:f.relics[2])?(d?.jadeHeal??3)/100:0;
    const {damage,heal,direct:amount}=Combat.outgoing(b,p,defense,aid,art,target.ban?'ban':'',critical,
      primary,recovery,rng?rng():combatRoll(f));
    if(f.kit.artifact===9)f.kit.echo.last=amount;
    if(skill)b.cd[id]=skill.cd;
    if(d)Combat.finishAction(d,!!skill,f.active,b.cd,aid.notes);
    return {...aid,id,critical,damage,heal,directRaw:amount,burnRaw:art.burn,extra:p.atk*art.mul+art.burn,burning:!!(b.ember||art.burn),
      guard:target.afterBoss?aid.guard:aid.guard*robeGuard(f,b.turn,openingHp,p.hp),pierced,stun:!!(skill?.stun||art.freeze||aid.stun)};
  }
  // Read passive defense on a disposable kit, without rolling or spending a
  // charge. A delayed robe shadow belongs to the hero's next action.
  function raidGuard(book,u,turn,move,rage,openingHp=u.hp){
    const kit=book.kit,copy={...kit,echo:kit.echo&&{...kit.echo}};
    if(copy.echo)delete copy.echo.robe;
    const stats={...book.stats,hp:u.max,atk:u.atk};
    const b={hp:u.hp,turn,round:turn,cd:book.cd.slice(),rage};
    const aid=X.support({...book,kit:copy},b,stats,false,{boss:true,move,frozen:true});
    const guard=aid.guard*robeGuard(book,turn,openingHp,u.max)*(book.sect===3 ? .92 : 1);
    return {guard,reflect:aid.reflect,thorns:aid.thorns};
  }
  // Adapter for the team round's saved rotation. It passes the same stats and
  // enemy conditions to heroTurn that a solo run uses.
  function raidCast(book,u,enemy,max,sealed,info={}){
    const b={hp:u.hp,enemy,cd:book.cd,ember:book.ember,weave:book.weave,turn:info.turn||1,
      round:info.turn||1,ward:info.shield||0,rage:!!info.rage};
    const target={boss:info.boss??true,elite:!!info.elite,move:!!info.move,sealed,ban:!!info.ban,reduced:!!info.reduced,
      afterBoss:!!info.afterBoss,openingHp:info.openingHp??u.hp};
    const f={...book,stats:{...book.stats,hp:u.max,atk:u.atk}};
    if(info.reduced)b.mutation=4;
    if(info.frozen&&Combat.deflect(f.kit,b.round,'freeze'))target.mirrored=true;
    else if(info.frozen){
      target.frozen=true;
      // Passive defenses remain active, without spending a skill, a cooldown or a roll.
      const aid=X.support(f,{...b,cd:b.cd.slice()},f.stats,false,target);
      const guard=target.afterBoss?aid.guard:aid.guard*robeGuard(f,b.turn,target.openingHp,u.max)*(f.sect===3 ? .92 : 1);
      return {frozen:true,guard,reflect:aid.reflect,thorns:aid.thorns,damage:0,heal:0,stun:false,critical:false,notes:[]};
    }
    if(sealed&&Combat.deflect(f.kit,b.round,'seal')){target.sealed=false;target.mirrored=true}
    const cast=heroTurn(f,b,{hp:max,def:info.def||0},target);
    if(cast.cost)u.hp=b.hp;
    book.seed=f.seed;
    if(b.ember)book.ember=b.ember;else delete book.ember;
    if(b.weave)book.weave=b.weave;
    return cast;
  }
  const counters={last:4,prev:24,sword:2,cold:1,flame:2,thunder:2,pierce:2,shell:1e12};
  function validWeave(w){
    return w===undefined||!!w&&typeof w==='object'&&!Array.isArray(w)&&
      Object.entries(w).every(([k,v])=>(k==='used'||k==='echo')?v===true:Object.hasOwn(counters,k)&&integer(v,counters[k]));
  }
  function beat(s,rng=Math.random,roll=arguments.length>1?rng:null,rival=null){
    const b=s.run;if(!b)return null;
    if(b.between){
      const pending=pendingResult(b);
      if(pending&&!s.repeat&&!b.nextZone){finish(s,pending);return null}
      if(--b.between>0)return null;
      if(pending){
        if(b.nextZone){
          // Settle the old route (including a queued artifact) before taking
          // a fresh loadout. New counters belong exclusively to the new map.
          const {z,tier}=b.nextZone;
          finish(s,pending);
          const err=start(s,z,tier);
          if(err)log(s,'未能切换秘境 · '+err);
          else{
            s.run.elapsed=b.elapsed;
            s.run.fighter.seed=b.fighter.seed;
          }
          return null;
        }
        X.applySwitch(s,b);
        delete b.revived;
        if(b.tier===3&&isDungeon(b))b.inferno={};
        const seed=b.fighter.seed;
        b.fighter=battleLoadout(s);b.fighter.seed=seed;
        if(s.duo&&isDungeon(b))api.Atlas?.begin(s,b.z);
        b.w=0;b.hp=b.fighter.stats.hp;b.round=0;b.cd.fill(0);b.cooldown=0;
      }else b.w++;
      Combat.resetDivinity(b.fighter.divinity);
      b.rules=65;b.turn=0;delete b.rage;delete b.silenced;delete b.ward;delete b.mutation;delete b.ember;delete b.weave;
      if(b.tier&&elite(b.z,b.w))b.mutation=Math.floor((roll?roll():combatRoll(b.fighter))*mutations.length);
      const m=foe(b);b.enemy=m.hp;
      line(b,'遭遇'+beasts[m.id]+(b.mutation==null?'':' · '+mutations[b.mutation][0])+'！');return null;
    }
    const infernal=!rival&&b.tier===3&&b.inferno&&isDungeon(b)&&isBoss(b);
    const m=rival||foe(b);
    // Only the opening ice shield lives outside the ordinary tactic window.
    // Always move its remainder back, even on an early lethal return.
    if(infernal&&b.z===1&&b.turn===0){
      try{return exchange(s,rng,roll,rival,b,m,true)}
      finally{
        if(b.enemy&&b.ward)b.inferno.ice=b.ward;
        delete b.ward;
      }
    }
    return exchange(s,rng,roll,rival,b,m,infernal);
  }
  function exchange(s,rng,roll,rival,b,m,infernal){
    const state=aura(b),f=b.fighter,p=f.stats;
    b.turn++;b.round++;
    b.cooldown=0;
    if(infernal&&b.z===1&&b.turn<=2)Combat.openIce(b,m.hp);
    const next=special(b,b.turn);
    const target={boss:isBoss(b),elite:elite(b.z,b.w),move:!!next,ban:state==='ban',
      reduced:b.mutation===4||b.vow===3||b.vow===9};
    const support=heroTurn(f,b,m,target,roll);
    const layer=infernal?Combat.infernoCast(b,m.hp,support):null;
    const {critical,damage,heal}=support,skill=spells[support.id];
    if(critical)X.record(s.paths,0);
    b.hp+=heal;
    const blocked=wound(b,m,damage);
    const event={damage:damage-blocked,blocked,critical,heal,skill:skill?.name||'普攻',school:skill?.school,boss:isBoss(b),incoming:0,arts:support.arts,combo:support.notes.join('·')};
    if(layer?.inferno)event.inferno=layer.inferno;
    if(support.notes.length)line(b,event.combo+(support.damage?' · 协战 +'+support.damage:''));
    event.burning=support.burning;event.shatter=!!blocked&&!b.ward;
    if(!Combat.repaid(f.kit,b.hp,p.hp,!b.enemy)){
      if(layer&&!aura(b))delete b.ward;
      b.hp=0;line(b,'借命已尽 · 未能还命');
      if(!rival)endRound(s,'loss');
      return event;
    }
    if(!b.enemy){if(!rival)event.gear=kill(s,b,m,rng);return event}
    const stun=support.stun;
    // A stopped tactic cannot summon, raise a shield or start a lasting curse.
    if(dungeonBoss(b)&&b.turn%4===0){
      if(stun)b.silenced=true;else delete b.silenced;
    }
    const move=!stun&&next;
    if(move&&!rival&&isDungeon(b)&&isBoss(b))api.Furnace.see(s,beasts[m.id]);
    const [name,,scale=1,pierce=0,burn=0,restore=0,delay=0]=move||[];
    let extraDelay=delay+Number(b.vow===5&&!!move);
    if(extraDelay&&b.cd.some(cd=>cd>0&&cd<10)&&Combat.deflect(f.kit,b.round,'delay')){
      extraDelay=0;
      const beam=Math.round(p.atk*f.kit.art.blade),taken=beam-wound(b,m,beam);
      event.damage+=taken;line(b,'照妖破障 · 镜光 −'+taken);
      if(!b.enemy){if(!rival)event.gear=kill(s,b,m,rng);return event}
    }
    if(extraDelay)for(let j=0;j<b.cd.length;j++)if(b.cd[j])b.cd[j]=Math.min(10,b.cd[j]+extraDelay);
    if(b.vow===7&&b.turn%3===0)b.enemy=Math.min(m.hp,b.enemy+Math.round(m.hp*.04));
    if(b.tower&&b.tower%4===3&&!stun)b.enemy=Math.min(m.hp,b.enemy+Math.round(m.hp*.03));
    const recovery=marshRecovery(b);
    if(recovery<1&&(b.turn===20||b.turn===32))line(b,recovery?'玄甲渐裂 · 首领回血和新护盾减半':'玄甲破碎 · 首领不再回血或补盾');
    if(restore&&recovery)b.enemy=Math.min(m.hp,b.enemy+Math.round(m.hp*restore*recovery));
    const rage=b.rage?rageBonus(b.z,b):0;
    if(layer)Combat.infernoReply(layer,b,m.hp,p.hp,m.atk*(1+rage/100),stun);
    if((!aura(b)||!recovery)&&!(layer&&b.z===1&&b.turn===1))delete b.ward;
    if(recovery&&aura(b)==='shield'&&b.turn%4===0)b.ward=Math.round(m.hp*.06*recovery);
    const power=layer?.boost?Math.round(scale*100+layer.boost)/100:scale;
    const {hit:normal,extra,reflect}=Combat.incoming(b,p,m.atk,rage,power,pierce,burn,
      event.damage,state,stun,support.guard,false,f.divinity);
    const incoming=layer?Combat.infernoHit(layer,normal,support.guard,p.hp,f.divinity):normal;
    const rawHit=Combat.treasureHit(f.kit,b.round,incoming,p.hp,!stun);
    if(rawHit<incoming)line(b,'法宝抵挡 '+(incoming-rawHit));
    const absorbed=Math.min(b.weave?.shell||0,rawHit),hit=rawHit-absorbed;
    if(absorbed){b.weave.shell-=absorbed;line(b,'生息抵挡 '+absorbed)}
    if(b.mutation===2)b.enemy=Math.min(m.hp,b.enemy+Math.round(Math.min(b.hp,hit)*.25));
    b.hp=Math.max(0,b.hp-hit);event.incoming=hit;
    const restored=Combat.rescue(f.divinity,b.hp,p.hp,hit,target.ban,target.reduced);
    if(restored){b.hp+=restored;event.heal+=restored;line(b,'长青 · 回复 '+restored+' 气血')}
    if(!b.hp&&b.trial&&!b.protected&&f.partner){
      const partner=Bonds.activePartner(s);
      if(partner)Bonds.remember(s,Bonds.featured.length+partner.id);
      b.protected=true;event.rescued=true;if(!partner)event.friendAid=true;
      b.hp=Math.ceil(p.hp*.12);line(b,(partner?'道侣':'故友')+'护法 · 留住一线生机');
    }
    if(!stun&&hit>0)X.record(s.paths,2);
    event.counter=name;event.stun=!!stun;event.guard=!!(absorbed||rawHit<incoming||hit&&support.guard<1);
    if(layer){
      const sign=Combat.infernoAfter(layer,b,hit,stun);
      if(sign)event.inferno=sign;
    }
    const clash=stun?'定身':name||'受击';
    line(b,event.skill+(critical?'暴击':'')+' −'+event.damage+(blocked?' 盾吸收 '+blocked:'')+(heal?' 回复 '+heal:'')+
      '  '+clash+(event.inferno?'·'+event.inferno.label:'')+(extra&&!stun?'·协击':'')+(reflect?'·反弹':'')+(hit?' −'+hit:''));
    if(!b.hp&&!b.revived&&f.kit.companion===6){
      b.revived=true;event.revived=true;b.hp=Math.ceil(p.hp*.35);line(b,'神凰涅槃 · 重燃生机！');
    }
    if(!b.hp){
      const replay=Combat.borrow(f.kit);
      if(replay!==undefined){
        if(f.kit.echo.owed){b.hp=1;event.rescued=true;line(b,'借命纸人 · 留住一线生机')}
        else{
          const taken=replay-wound(b,m,replay);
          event.damage+=taken;line(b,'百鬼送行 · 还击 −'+taken);
          if(!b.enemy){b.hp=1;event.rescued=true;if(!rival)event.gear=kill(s,b,m,rng);return event}
        }
      }
    }
    if(b.hp<=0){if(!rival)endRound(s,'loss')}
    else if(hit){
      const back=support.thorns+Math.round(hit*support.reflect);
      if(back){event.reflected=true;const absorbed=wound(b,m,back);line(b,'反震 −'+(back-absorbed));if(!b.enemy&&!rival)event.gear=kill(s,b,m,rng)}
    }
    if(b.vow&&s.run&&b.turn>=Road.chapters[b.vow-1].turns)finish(s,'loss');
    return event;
  }
  function kill(s,b,m,rng){
    // A hit or a counter can end the turn early.
    delete b.ward;delete b.ember;
    if(b.vow){s.road.marks[b.vow-1]|=8;b.wins=1;finish(s,'win');return}
    if(b.tower){X.conquer(s,b,rng);finish(s,'win');return}
    // A trial has no loot or auto-repeat, and never counts as a dungeon clear.
    if(b.trial){s.trialWon=b.trial;b.wins=1;finish(s,'win');return}
    if(isBoss(b))api.Furnace.see(s,beasts[m.id]);
    line(b,'击败'+beasts[m.id]+'！');const gear=loot(s,b,rng);
    const full=s.paths.furnace.held.length>=BAG;
    if(isBoss(b)){
      if(s.clears[b.z]&&(b.z===0||b.z===1))api.Caravan.finish(s,b.z===0?6:0);
      s.clears[b.z]++;b.wins++;
      if(s.duo)api.Atlas?.clear(s,b.z);
      if(!b.z&&s.clears[0]===1)log(s,'竹根下，一只灰竹鼠捡了半截枯枝，悄悄学你比划。','jade');
      if(s.clears[b.z]===1&&Bonds.meetOnClear(s,b.z)){
        const scene=Bonds.meetingAt(b.z);
        const notice=b.z?zones[b.z].name+'初遇'+Bonds.roster[scene.id].name+' · 好感 '+scene.points:
          Bonds.canRomance(s,scene.id)?'青竹林救下许青筠，她对你一见倾心。':'青竹林救下许青筠 · 好感 '+scene.points;
        log(s,notice,'gold');
      }
      endRound(s,'win');
      if(full&&s.run)finish(s,'win');
      return gear;
    }
    if(full){finish(s,'leave');return gear}
    if(elite(b.z,b.w)){
      const max=b.fighter.stats.hp,heal=Math.min(max-b.hp,Math.round(max*.15));
      if(heal>0){b.hp+=heal;line(b,'击破精英，气血回复 '+heal)}
    }
    b.between=1;return gear;
  }
  // Old clients can still send this command. Never grant an extra hit.
  function assist(){return null}
  // The caller knows whether the page was visible during the interval.
  // A short tab switch is still offline, a long foreground interval is still live.
  function advance(s,now,rng=Math.random,options) {
    return settlement(s,now,rng,options,0).next().value;
  }
  // Only the browser's long replay yields to paint progress. Keep one clock
  // and one report so the estate cap and timed effects are processed once.
  function* settlement(s,now,rng=Math.random,{offline=false}={},batch=2048) {
    if(!Number.isFinite(now)||now<=s.clock)return null;
    X.beginLegacy(s,offline);
    const hadBonds=!!s.bonds;
    const gap=now-s.clock,practice=Math.min(gap,CAP);
    // Both timestamps keep their own remaining time, including on old v3 saves.
    // Freeze the weaker effect during the full overlap, even over an offline gap.
    if(s.buffs[2]>s.clock&&s.paths.effects[0]>s.clock)
      s.buffs[2]+=Math.min(gap,s.paths.effects[0]-s.clock);
    const origin=gap>=60000?{
      uid:s.uid,power:stats(s).power,open:zones.map(z=>!lock(s,z.i)),
      depths:s.clears.map((wins,i)=>wins?s.paths.depths[i]:-1)
    }:undefined;
    const startLv=s.lv,initialStones=s.stones,kills=s.kills,gears=s.gearCount,divines=divineCount(s);
    const battle=s.run?.reward,priorXP=battle?.xp||0,priorCores=battle?.cores||0,priorStones=battle?.stones||0;
    const dungeon=isDungeon(s.run)?s.run:null,speedAtStart=battleSpeed(s,offline);
    const priorEvents=s.duo?.travel?.seq||0,priorBonus=s.duo?.travel?.paid||0;
    const trip=gap>=60000&&dungeon?api.TravelLog.snapshot(s):null;
    const priorWins=dungeon?.wins||0,priorPills=battle?.pills.reduce((a,v)=>a+v,0)||0;
    const end=s.clock+practice;
    let amount=0,event=null,dungeonTime=0,steps=0,doses=0;
    const priorRecycle=gap>=60000?{...s.paths.furnace.stats}:null;
    const x=s.paths,startMat=[x.herbs,x.iron,x.wisdom,x.fruit,s.crafted,x.sand];
    if(s.auto&&ready(s)&&!atGate(s))ascend(s);
    while(s.clock<end) {
      const speed=rate(s),b=s.run;
      let step=Math.min(end-s.clock,60000-x.rest);
      // A spring runs alongside pills. Split on both the meeting and its
      // expiry, so short online ticks and a single offline tick agree.
      const travel=s.duo?.travel;
      if(travel?.springUntil>s.clock)step=Math.min(step,travel.springUntil-s.clock);
      if(travel&&b&&dungeon&&s.clears[b.z])step=Math.min(step,travel.left[0]);
      if(s.queuedPills&&s.buffs[0]>s.clock)step=Math.min(step,s.buffs[0]-s.clock);
      if(x.effects[0]>s.clock)step=Math.min(step,x.effects[0]-s.clock);
      if(s.buffs[2]>s.clock)step=Math.min(step,s.buffs[2]-s.clock);
      // Split at the precise XP boundary so the next step uses the new rate.
      if(s.auto&&s.lv<MAX&&!atGate(s))step=Math.min(step,earnTime(need(s.lv)-s.xp,speed));
      if(b)step=Math.min(step,Math.ceil((turnMs-b.elapsed)/speedAtStart));
      s.clock+=step;
      if(s.lv<MAX){const add=step*speed/1000;amount+=add;gain(s,add)}
      if(s.queuedPills){
        const added=advanceDose(s);
        if(added){amount+=added;doses++}
      }
      X.clock(s,step);
      if(s.caravan?.active)api.Caravan.tick(s,step);
      if(s.duo?.atlas||s.duo?.follower>=0)api.Atlas?.tick(s,step);
      if(b&&dungeon){
        dungeonTime+=step;
        if(s.bonds)api.TravelLog.tick(s,step);
      }
      if(b){
        b.elapsed+=step*speedAtStart;
        if(b.elapsed>=turnMs){b.elapsed-=turnMs;event=beat(s,rng,null)}
      }
      // A journey advances in real time. A new letter only rolls in a dungeon.
      if(dungeon||s.wild)api.Wild.tick(s,step,b&&dungeon?b.z:-1);
      if(batch&&++steps%batch===0&&s.clock<end)yield 1-(end-s.clock)/practice;
    }
    s.clock=now;
    X.finishLegacy(s);
    if(s.calendarThrough!==undefined&&now>=s.calendarThrough)delete s.calendarThrough;
    if(s.bonds){
      const met=hadBonds?undefined:s.bonds.people.find(Boolean)?.met;
      Bonds.tick(s,!hadBonds&&met!==undefined?Math.max(0,end-met):practice,
        s.duo?.training&&api.Training?ms=>api.Training.tick(s,ms):undefined);
    }
    if(doses)log(s,'续服聚灵丹 ×'+doses+'。','jade');
    if(gap>=60000){
      if(offline)log(s,'离线修炼 '+Math.floor(practice/60000)+' 分钟，修为 +'+Math.floor(amount)+'。','jade');
      const materials=[x.herbs,x.iron,x.wisdom,x.fruit,s.crafted,x.sand].map((v,i)=>v-startMat[i]);
      // A settlement may cross a single reserved route boundary. Each run
      // has its own counters even if the second one also finishes offline.
      const endRun=s.run||s.result;
      const next=dungeon&&endRun?.reward!==battle?endRun:null;
      const extra=next?.reward;
      const coreDrops=zones.map(()=>0);
      if(dungeon)coreDrops[dungeon.z]=battle.cores-priorCores;
      if(next)coreDrops[next.z]+=extra.cores;
      materials.push((battle?.cores||0)-priorCores+(extra?.cores||0));
      const recycled={};
      for(const k of ['sold','fed','essence'])recycled[k]=x.furnace.stats[k]-priorRecycle[k];
      return {offline,...(recycled.sold||recycled.fed?{recycled}:{}),...(origin?{origin}:{}),delta:practice,practice,estate:practice,dungeonTime,dungeonSpeed:dungeon?speedAtStart:0,wins:(dungeon?.wins||0)-priorWins+(next?.wins||0),
        pills:(battle?.pills.reduce((a,v)=>a+v,0)||0)-priorPills+(extra?.pills.reduce((a,v)=>a+v,0)||0),
        materials,...(materials[6]&&dungeon?{coreDrops}:{}),amount:Math.floor(amount),battleXP:(battle?.xp||0)-priorXP+(extra?.xp||0),
        travelEvents:(s.duo?.travel?.seq||0)-priorEvents,travelStones:(s.duo?.travel?.paid||0)-priorBonus,
        ...(trip?{travelRecap:api.TravelLog.recap(s,trip)}:{}),
        battleStones:dungeon?battle.stones-priorStones+(extra?.stones||0):0,
        gain:s.lv-startLv,stones:s.stones-initialStones,kills:s.kills-kills,gear:s.gearCount-gears,divine:divineCount(s)-divines};
    }
    return event;
  }
  const integer=(n,top=1e12,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=top;
  function validGear(g){
    if(!g||!integer(g.id)||g.id<1||!integer(g.slot,3)||!integer(g.zone,zones.length-1)||
      !Temper.valid(g)||!integer(g.q,5)||!integer(g.value,1e7)||!g.value||typeof g.locked!=='boolean'||(divine(g)&&!g.locked))return false;
    if(g.firstClear!==undefined&&g.firstClear!==true)return false;
    if(g.legacyAttune!==undefined&&(g.legacyAttune!==true||(g.mark||0)>=3))return false;
    const [count,min,max]=rolls[g.q];
    if(!Array.isArray(g.mods)||g.mods.length!==count||!X.validGear(g)||(!g.locked&&g.pins?.length))return false;
    if(g.star&&!starValues.has(g.value))return false;
    const seen=new Set();
    for(const mod of g.mods){
      if(!Array.isArray(mod)||mod.length!==2)return false;
      const [key,value]=mod;
      if(g.star&&(key==='stones'||key==='speed'))return false;
      if(typeof key!=='string'||!Object.prototype.hasOwnProperty.call(affixes,key)||seen.has(key))return false;
      seen.add(key);
      let allowed=false;
      for(let i=min;i<=max;i++)if(value===Math.round(i*affixes[key].scale))allowed=true;
      if(!allowed)return false;
    }
    return true;
  }
  // Only V19.2 stored a second row. Never use keep() here: a full bag could
  // turn a player's old equipment into stones before they can review it.
  function mergeDivineEquip(s){
    const row=s.divineEquip;
    if(row===undefined)return;
    if(!Array.isArray(row)||row.length!==slots.length||s.equip.some(divine)||
      !row.every((g,i)=>g===null||(validGear(g)&&divine(g)&&g.slot===i)))
      throw Error('旧版神藏装备栏无效');
    let stored=0,returned=0;
    for(const [slot,relic] of row.entries()){
      if(!relic)continue;
      const old=s.equip[slot];
      if(old&&s.bag.length>=BAG){
        s.vault.push(relic);returned++;continue;
      }
      if(old){
        old.locked=true;
        s.bag.push(old);stored++;
      }
      s.equip[slot]=relic;
    }
    delete s.divineEquip;
    if(stored||returned)log(s,'装备位已合并。'+(stored?stored+' 件普通装备已锁定并放入行囊。':'')+
      (returned?'行囊已满，'+returned+' 件神装已收入神藏。':''),'gold');
  }
  const vec=(v,n,t)=>Array.isArray(v)&&v.length===n&&v.every(x=>integer(x,t));
  // Only activate a save here. A preview must keep its original time and timers.
  function syncSavedClock(s,now){
    if(s.clock<=now)return;
    const ahead=s.clock-now;
    const deadline=t=>t>s.clock?t-ahead:Math.min(t,now);
    s.nextTap=deadline(s.nextTap);
    s.buffs=s.buffs.map(deadline);
    s.paths.effects=s.paths.effects.map(deadline);
    // Daily attempts and weddings are historical. Never reset them on rollback.
    const b=s.bonds;
    if(b&&(b.day>Bonds.today(now)||b.partners.some(m=>m.wedding>now)))
      s.calendarThrough=Math.max(s.calendarThrough||0,s.clock);
    s.clock=now;
  }
  // Very old saves predate the fighter snapshot. Reconstruct it once,
  // retaining the former 160% base and the original spell and rage rules.
  function rebuildLegacy(s){
    const f=battleLoadout(s);
    delete f.balance;delete f.kit.balance;
    f.stats.critDmg+=10;
    return f;
  }
  function resumeRaid(s,m){
    if(!m||m.status)return;
    if(!m.magic?.kit&&!m.archived){
      const magic=m.magic,hero=m.team[0];
      const actor=m.rules===64?{...s,paths:{...s.paths,style:m.moves.style}}:s;
      const f={...rebuildLegacy(actor),cd:spells.map(()=>0)};
      if(magic)Object.assign(f,magic);
      else f.active=m.art>=0?[m.art]:[];
      // Older parties baked their average crit bonus into the opening attack.
      f.kit.pet=m.pet;f.kit.gold=!!m.goldPill;f.stats.crit=0;
      Object.assign(f.stats,{hp:hero.max,atk:hero.atk,def:hero.def});
      if(magic)m.magic=f;else m.archived=f;
    }
    if(m.rules!==64||m.moves.style!==4||!m.pet||m.petRestored)return;
    // Decode the old save once, including fights already resumed by V20.65.
    // Keep the original pet and pill product. Do not re-equip a live pet or
    // reapply the current pill when reconstructing the missing passive.
    const kit=m.magic.kit;
    const bonus=kit.style===4?kit.passive.pet:X.styleStats(s,4).pet;
    const base=m.pet/(1+.35*bonus);
    const full=base*(1+bonus);
    if(!Number.isFinite(full)||full>1000)throw Error('旧战斗灵宠数值无效');
    m.pet=kit.pet=full;
    m.petRestored=true;
  }
  function refundRetiredUpgrades(s){
    const b=s.bonds;
    if(!b||(!b.heroArt&&!b.heroRelic))return;
    // Ascension awarded one free rank, including to players already at five.
    const paid=Math.max(0,b.heroArt-(b.ascend===2?1:0));
    const refund=Math.min(1e14-b.medals,paid*8+(b.heroRelic?10:0));
    // Clear the purchase records in the same save as the credit. They remain
    // at zero for older readers and cannot pay out again on the next restore.
    b.heroArt=0;b.heroRelic=false;
    if(refund){
      b.medals+=refund;
      log(s,'仙盟已取消主角强化，返还 '+refund+' 枚勋章。','gold');
    }
  }
  // Both formats enter the same migration and validation path. A damaged
  // envelope never falls back to the legacy parser.
  const packSave=raw=>root.YunVault.pack(raw);
  function readSave(raw){
    const data=JSON.parse(raw);
    if(!data||typeof data!=='object'||!Object.prototype.hasOwnProperty.call(data,'yxSave'))return data;
    try{return JSON.parse(root.YunVault.open(data))}
    catch{throw Object.assign(new Error('存档校验失败'),{code:'SAVE_CHECKSUM'})}
  }
  function restore(raw){
    let s,stage='JSON';
    try{
      s=readSave(raw);
      stage='MIGRATE';const early=migrateSave(s);
      const firstOres=s.bonds?.victories&&s.bonds.ores===undefined;
      stage='VALIDATE';validateSave(s,early);
      if(firstOres){
        const names=X.bossGear.filter((_,i)=>s.bonds.ores[i]>0).map(g=>g.ore);
        log(s,'世界首领 · 已按首胜记录补发'+names.join('、')+'各 '+Bonds.firstOre+' 份。','gold');
      }
      settleQuestBonus(s);
      refundRetiredUpgrades(s);
      // Retired prepaid pet bonus. Offline replay uses the new rules from
      // the saved clock onward, so refund the unused minutes at that clock.
      if(s.paths.feast!==undefined){
        const end=s.paths.feast;
        if(!integer(end,s.clock+CAP))throw Error('旧版灵宠计时无效');
        const fruit=Math.min(1e12-s.paths.fruit,Math.ceil((end-s.clock)/60000));
        delete s.paths.feast;
        if(fruit>0){
          s.paths.fruit+=fruit;
          log(s,'灵宠协战预付时长已退还，灵果 +'+fruit+'。','jade');
        }
      }
      stage='RESUME';
      if(s.run&&!s.run.fighter)s.run.fighter=rebuildLegacy(s);
      resumeRaid(s,s.bonds?.raid);
      clampLife(s);
      return s;
    }catch(error){
      if(error.code!=='SAVE_CHECKSUM')error.code='SAVE_'+stage;
      throw error;
    }
  }
  // Transfer the selected spell without resetting any per-spell cooldown.
  // Validate the old record before dropping its condition.
  function migrateSlots(s,owner,key){
    if(owner?.reaction===undefined)return;
    const t=owner.reaction,ids=owner[key];
    if(!t||s.lv<9||!integer(t.id,spells.length-1)||!s.known?.[t.id]||!integer(t.when,3)||
      !Array.isArray(ids)||ids.length>2||ids.includes(t.id))throw Error('旧功法槽记录无效');
    ids.push(t.id);delete owner.reaction;
  }
  function migrateSave(s){
    if(s?.v===1||s?.v===2)throw Error('灵根版本不支持旧版存档');
    if(s?.v===3){
      // The old switch added same-sex stories without hiding opposite-sex ones.
      if(s.sameSexRomance!==undefined&&typeof s.sameSexRomance!=='boolean')throw Error('恋爱对象设置无效');
      if(s.romanceTarget===undefined)s.romanceTarget=s.sameSexRomance?'any':'opposite';
      delete s.sameSexRomance;
      // The first three recipes use the same grade and effect indices as V20.61.
      const x=s.paths;
      if(Array.isArray(x?.medicine)&&x.medicine.length===9&&Array.isArray(x.effects)&&x.effects.length===3){
        x.medicine.push(0,0,0,0,0,0);x.effects.push(0,0);
      }
      migrateSlots(s,s,'active');
      if(Array.isArray(s.plans))for(const p of s.plans)migrateSlots(s,p,'skills');
      migrateSlots(s,s.bonds?.raid?.magic,'active');
      if(s.run&&s.run.rules===undefined)s.run.rules=55;
    }
    // A six-zone v3 save has the old three-node routes. Preserve finished gates,
    // pending rewards, and the current foe rather than issuing a second boss kill.
    const early=s?.v===3&&vec(s.clears,6);
    if(early){
      s.clears.push(...Array(zones.length-6).fill(0));
      if(s.quest===14){s.quest=13;s.claimedCap=true}
      for(const b of [s.run,s.result])if(b){
        if(!integer(b.z,5)||!integer(b.w,2))throw Error('旧版秘境记录无效');
        if(b.w===2)b.w=zones[b.z].mobs.length-1;
      }
    }
    if(s?.v===3&&(early||s.questVersion===undefined))migrateQuests(s);
    // Match each old encounter by monster ID, including pending wins and defeats.
    if(s?.v===3&&s.routeVersion===undefined){
      if(!early)for(const b of [s.run,s.result])if(b){
        if(!integer(b.z,zones.length-1))throw Error('旧版秘境无效');
        const z=zones[b.z],tier=b.tier??0;
        if(!integer(b.w,z.originalMobs.length-1)||!integer(tier,3))throw Error('旧版秘境节点无效');
        b.w=z.mobs.indexOf(z.originalMobs[b.w]);
        if(b===s.run&&!b.trial&&!b.tower&&!b.vow&&integer(b.enemy)&&b.enemy>0){
          const before=monsterHealth(z,b.w,tier,true),after=monsterHealth(z,b.w,tier);
          b.enemy=Math.min(after,Math.max(1,Math.round(b.enemy*after/before)));
        }
      }
      s.routeVersion=2;
    }
    if(s?.routeVersion!==2)throw Error('秘境路线版本无效');
    const legacy=s?.v===3&&(!s.paths||s.paths.depths===undefined);
    if(s?.v===3&&s.paths===undefined)s.paths=X.init();
    // V11 used one toggle and a transient reaction flag. Keep the active run and loot.
    if(s?.v===3&&s.paths&&s.paths.depths===undefined&&typeof s.paths.autoGuard==='boolean'){
      s.paths.depths=zones.map(()=>0);
    }
    if(legacy&&s.run)delete s.run.interrupted;
    // V11.9 and earlier have 3 aptitudes and 9 spell IDs. Extend the same
    // save deterministically, even if there is a fight waiting to resume.
    if(s?.v===3&&vec(s.known,9,5)&&vec(s.fate?.apt,3,100)){
      const [sword,spirit,body]=s.fate.apt;
      s.fate.apt.push(Math.round((spirit+body)/2),Math.round((sword+body)/2));
      s.known.push(...Array(spells.length-9).fill(0));
      if(s.run&&vec(s.run.cd,9,10))s.run.cd.push(...Array(spells.length-9).fill(0));
      if(vec(s.paths?.rank,3,5)&&vec(s.paths?.merit,3)){
        s.paths.rank.push(0,0);s.paths.merit.push(0,0);
      }
    }
    if(s?.paths){
      delete s.paths.autoGuard;
      delete s.paths.market; // 旧版坊市额度不再使用，已成交的材料和灵石不变。
      // Retire pending choices and their prompts only. Settled rewards are already in inventory.
      if(s.paths.omen!==undefined&&Array.isArray(s.logs)){
        s.logs=s.logs.filter(l=>typeof l?.text!=='string'||!/^奇遇「.+」待抉择，可在万象中查看。$/.test(l.text));
      }
      s.paths.omen=-1; // Keep saves readable on clients through V20.112.
    }
    if(s.recycleRules===undefined)s.recycleRules=defaultRecycleRules();
    api.Furnace.migrate(s);
    X.migrateTreasures(s);
    X.migratePetTraits(s?.paths);
    X.migrateResources(s);
    if(!X.valid(s?.paths))throw Error('万象存档不完整');
    if(s.lootCarry===undefined)s.lootCarry={xp:0,stones:0,divisor:10};
    // Keep fractions from V11.12 (10), V11.13 (30) and V11.14 (60).
    const carry=s.lootCarry,unit=carry?.divisor===undefined?10:carry.divisor;
    if(![10,30,60,dungeonDivisor].includes(unit)||!['stones','xp'].every(k=>integer(carry?.[k],unit-1)))throw Error('秘境收益余数无效');
    if(unit!==dungeonDivisor){
      // Earlier saves stored wall time within a turn. Only V11.14 auto
      // dungeons ran at 1x even if the player's selected speed was 3x.
      const oldSpeed=unit===60&&autoDungeon(s)?1:s.speed;
      if(s.run&&oldSpeed===3&&integer(s.run.elapsed,turnMs/3-1))s.run.elapsed*=oldSpeed;
      const scale=dungeonDivisor/unit;
      s.lootCarry={xp:carry.xp*scale,stones:carry.stones*scale,divisor:dungeonDivisor};
    }
    // V20.189 retires the currency. Existing gear and inherited marks stay intact.
    if(s.paths && Object.hasOwn(s.paths,'runes')) delete s.paths.runes;
    // Backfill displayed core totals of an old session without paying them again.
    for(const b of [s.run,s.result])if(b?.reward&&typeof b.reward==='object'){
      const wins=b.tower||b.trial?0:b.wins;
      if(b.reward.cores===undefined)b.reward.cores=wins;
      delete b.reward.runes;
    }
    const b=s.run;
    // V19.6 killed a shield boss exactly as its two-turn ward expired.
    if(b?.ward===0&&b.enemy===0&&b.hp>0&&b.wins>0&&b.between>=1&&b.between<=3&&
       isDungeon(b)&&integer(b.z,zones.length-1)&&isBoss(b)&&tactics[b.z][2]==='shield'&&
       b.turn>=6&&b.turn%4===2)delete b.ward;
    return early;
  }
  // V20.6 kept four shared levels. Attribute each exactly once, after the
  // older two-row vault migration has decided which pieces remain equipped.
  function migrateForge(s){
    if(s.forgeVersion===4&&s.forge===undefined)return;
    if([1,2,3].includes(s.forgeVersion)&&s.forge===undefined){
      // V20.190 changes the protected levels and imposes a hard cap. Include
      // the furnace and battle previews before validating with the new rules.
      for(const items of [s.equip,s.bag,s.vault,s.divineEquip||[],s.paths.furnace.held,
        [s.run?.reward?.top,s.result?.reward?.top]]){
        if(!Array.isArray(items))throw Error('装备记录无效');
        for(const g of items)if(g)Temper.migrate(g,s.forgeVersion);
      }
      if(s.forgeVersion===3)s.forgeVersion=4;
      return;
    }
    if(s.forgeVersion!==undefined||!vec(s.forge,4,12))throw Error('强化存档无效');
    for(const items of [s.equip,s.bag,s.vault,s.divineEquip||[]]){
      if(!Array.isArray(items))throw Error('装备记录无效');
      for(const g of items)if(g){
        if(g.forge!==undefined&&g.forge!==0)throw Error('重复的强化记录');
        g.forge=0;
      }
    }
    for(const g of [s.run?.reward?.top,s.result?.reward?.top])if(g&&g.forge===undefined)g.forge=0;
  }
  function bindLegacyForge(s){
    if(s.forgeVersion!==undefined)return;
    let refund=0;
    s.forge.forEach((level,i)=>{
      if(s.equip[i]){s.equip[i].forge=level;return}
      // Empty legacy slots refund only the historical prices paid through V20.6.
      for(let n=0;n<level;n++)refund+=Math.round(40*1.65**n);
    });
    if(refund){
      s.stones+=refund;
      if(!integer(s.stones))throw Error('强化返还金额无效');
      log(s,'旧档空置装备位的强化已返还 '+refund+' 灵石。','gold');
    }
    delete s.forge;s.forgeVersion=1;
  }
  function migrateIntegratedGear(s){
    if(s.forgeVersion===4)return;
    // Preserve the V20.169 level conversion across balance changes. Using live
    // bonuses here could turn an old +12 into +14 on a delayed first import.
    const originalGrowth=[0,3,6,9,12,15,27,42,60,84,108,126,144];
    const rate=[3,3,4,6,10,12][Math.min(5,realm(s.lv))];
    const items=new Set([...s.equip,...s.bag,...s.vault,...s.paths.furnace.held,
      s.run?.reward?.top,s.result?.reward?.top]);
    for(const g of items){
      if(!g)continue;
      // Keep an earned guarantee, even for a higher target temporarily lost
      // to a downgrade. A single previous miss stays a single miss.
      if(!validGear(g)||g.forgeFails>2||Object.values(g.forgeMemory||{}).some(n=>n>2))
        throw Error('旧强化保底无效');
      if(g.forgeFails===2)g.forgeFails=Temper.pity;
      for(const goal of Object.keys(g.forgeMemory||{})){
        if(g.forgeMemory[goal]===2)g.forgeMemory[goal]=Temper.pity;
      }
      if(s.forgeVersion===2)continue;
      if(g.forge>12||g.mark>3||g.legacyAttune!==undefined||
          g.forgeMemory!==undefined||(g.forge===12&&g.forgeFails))throw Error('旧强化记录无效');
      const prior=rate*g.forge;
      while(g.forge<originalGrowth.length-1&&originalGrowth[g.forge]<prior)g.forge++;
      const earned=Temper.markAt(g.forge);
      if(earned>(g.mark||0))g.mark=earned;
      if(g.attune!=null&&(g.mark||0)<3)g.legacyAttune=true;
    }
    s.forgeVersion=4;
  }
  function validGate(s){
    const g=s.gate;
    if(g===undefined)return true; // Includes all saves predating gate rolls.
    if(!g||g.to!==realm(s.lv)+1||!gateRecipes[g.to]||s.lv%9<6||
       !integer(g.stock,1)||!integer(g.failures,gateLimit(gateRecipes[g.to][1])-1))return false;
    if(g.stock&&(!s.crafted||gateChance(gateRecipes[g.to][1],g.failures)===100))return false;
    if(!g.failures)return g.stock===1;
    // A roll can only happen at full XP. Even after multiple attempts, a
    // character must have recovered to full before paying the last loss.
    return atGate(s)&&s.xp>=need(s.lv)-gateLoss(g.to)&&(!gates[g.to].trial||s.trialWon===g.to);
  }
  function validateSave(s,early){
    migrateForge(s);
    api.Caravan.migrate(s);
    if(!api.Caravan.valid(s))throw Error('七关风云记录无效');
    if(s.duo!==undefined&&(!s.duo||typeof s.duo!=='object'||Array.isArray(s.duo)||
      (s.duo.follower!==undefined&&!integer(s.duo.follower,20,-1))||
      !api.Training?.valid(s)||!api.Atlas?.valid(s)||!api.Voyage?.valid(s)||!api.TravelLog?.valid(s)))throw Error('十境同游记录无效');
    if(s.duo){
      api.Training.migrate(s);
      api.Atlas.migrate(s);
      api.Voyage.migrate(s);
    }
    if(!Routes.valid(s,zones))throw Error('秘境战绩无效');
    if(s.lastTiers!==undefined&&!vec(s.lastTiers,zones.length,tiers.length-1))throw Error('上次秘境难度无效');
    const validNode=b=>integer(b.z,zones.length-1)&&integer(b.w,zones[b.z].mobs.length-1);
    const validLoot=r=>r&&vec(r.pills,3)&&[r.stones,r.xp,r.gear,r.recycled,r.kills,r.divine,r.cores].every(x=>integer(x))&&r.divine<=r.gear&&(!r.top||validGear(r.top));
    if(!s||s.v!==3||![null,'male','female'].includes(s.sex)||![0,6,7,8].includes(s.trialWon)||
      !s.fate||!integer(s.fate.root,roots.length-1)||!integer(s.fate.grade,grades.length-1)||
      !vec(s.fate.apt,schools.length,100)||s.fate.apt.some(v=>v<40)||Math.max(...s.fate.apt)<70||
      !Object.keys(Bonds.romanceTargets).includes(s.romanceTarget)||
      !integer(s.nextTap,1e14)||![s.auto,s.repeat,s.quiet,s.reduced].every(f=>typeof f==='boolean')||!integer(s.lv,MAX)||!integer(s.clock,1e14)||
      (s.calendarThrough!==undefined&&!integer(s.calendarThrough,1e14))||
      typeof s.name!=='string'||s.name.length>32||!Number.isFinite(s.xp)||s.xp<0||s.xp>1e14||
      !validQuests(s)||!Number.isInteger(s.sect)||!integer(s.sect+1,schools.length)||![1,3].includes(s.speed)||
      ![s.stones,s.breaths,s.uid,s.kills,s.gearCount,s.crafted].every(n=>integer(n))||
      !vec(s.pills,3)||!vec(s.clears,zones.length)||!vec(s.buffs,3,1e14)||!vec(s.known,spells.length,5)||
      !Array.isArray(s.active)||s.active.length>Plans.capacity(s)||new Set(s.active).size!==s.active.length||!s.active.every(id=>integer(id,spells.length-1)&&s.known[id])||
      !validRecycleRules(s.recycleRules)||!Array.isArray(s.bag)||s.bag.length>BAG||!s.bag.every(g=>validGear(g)&&!divine(g))||
      !Array.isArray(s.vault)||!s.vault.every(g=>validGear(g)&&divine(g))||
      !s.paths.furnace.held.every(g=>validGear(g)&&!divine(g))||
      !Array.isArray(s.equip)||s.equip.length!==4||
      !s.equip.every((g,i)=>g===null||(validGear(g)&&g.slot===i))||!Array.isArray(s.logs)||
      !s.logs.every(l=>typeof l.text==='string'&&Number.isFinite(l.time)))throw Error('存档格式不正确');
    if(!api.Wild.valid(s))throw Error('放虎归山传书记载无效');
    const relief=s.bonds?.wall?.report;
    if(relief&&relief.mob!==-1&&!api.Wild.info(relief))throw Error('守城援军记录无效');
    matchRoot(s.fate,true);
    if(s.fateOffer!==undefined){
      const f=s.fateOffer;
      if(!s.sex||!f||!integer(f.root,roots.length-1)||!integer(f.grade,grades.length-1)||
         !vec(f.apt,schools.length,100)||f.apt.some(v=>v<40)||Math.max(...f.apt)<70)throw Error('逆天改命记录无效');
      matchRoot(f,true);
      // V20.6 omitted the paid amount. Later saves can still contain its flat fee.
      if(s.fateOfferCost===undefined)s.fateOfferCost=legacyFateFee;
      if(s.fateOfferCost!==legacyFateFee&&!fateFees.includes(s.fateOfferCost))throw Error('逆天改命费用记录无效');
    }else if(s.fateOfferCost!==undefined)throw Error('逆天改命记录不完整');
    mergeDivineEquip(s);
    bindLegacyForge(s);
    migrateIntegratedGear(s);
    if(s.road===undefined||early){
      s.road=Road.init();
      const old=early?baseNeed(s.lv):oldNeed(s.lv);
      const unstarted=s.sex===null&&s.lv===0&&s.kills===0&&s.breaths===0;
      const fraction=s.lv===MAX?1:unstarted?0:Math.min(1,s.xp/old);
      // Keep both the old rank and the percentage, including fully prepared trials.
      if(s.lv<MAX&&!unstarted)s.xp=need(s.lv)*fraction+Math.max(0,s.xp-old);
    }
    if(!vec(s.road?.marks,9,15)||
       s.road.marks.some((v,i)=>v>7&&v!==15||v&&s.lv<i*9+(v===15?8:v&4?6:v&2?3:0)))throw Error('百日问道记录无效');
    Road.migrateXP(s);
    if(!validGate(s))throw Error('破境记录无效');
    if(!X.validWildBindings(s))throw Error('奇遇灵宠记录无效');
    if(!Plans.valid(s))throw Error('配装方案无效');
    const owned=[...s.equip.filter(Boolean),...s.bag,...s.vault,...s.paths.furnace.held];
    const uniqueGear=owned.filter(g=>g.hunt!==undefined).map(g=>g.hunt);
    if(new Set(uniqueGear).size!==uniqueGear.length)throw Error('首领神装记录重复');
    const stars=owned.filter(g=>g.star);
    if(stars.length>1||stars.length&&!starReady(s))throw Error('七宿神装记录无效');
    if(!stars.length&&[s.run?.fighter,s.bonds?.raid?.magic,s.bonds?.raid?.archived].some(
      f=>f?.divinity?.types?.[starRelic.slot]===starRelic.type))throw Error('星轨神通缺少七宿神装');
    if(new Set(owned.map(g=>g.id)).size!==owned.length||owned.some(g=>g.id>=s.uid))throw Error('装备序号不正确');
    if(s.run&&(![55,56,57,65].includes(s.run.rules)||
      ((s.run.rules===65||s.run.fighter!==undefined)&&(!validBuild(s.run.fighter,s.run.turn,s.run.round)||
        !s.run.fighter.active.every(id=>s.known[id])||s.run.fighter.active.length>Plans.capacity(s)))||
      !validWeave(s.run.weave)||!validNode(s.run)||!integer(s.run.between,3)||
      !vec(s.run.cd,spells.length,10)||!Array.isArray(s.run.history)||!s.run.history.every(x=>typeof x==='string')||
      (s.run.ember!==undefined&&(![1,2].includes(s.run.ember?.turns)||!integer(s.run.ember.damage)||!s.run.ember.damage))||
      ![s.run.hp,s.run.enemy,s.run.elapsed,s.run.wins,s.run.cooldown,s.run.turn,s.run.round].every(x=>integer(x))||
      (s.run.silenced!==undefined&&(s.run.silenced!==true||!dungeonBoss(s.run)||s.run.turn<4))||
      s.run.interrupted!==undefined||s.run.cooldown>oldSwordCooldown||
      (s.run.nextArtifact!==undefined&&(!integer(s.run.nextArtifact,X.treasures.length-1)||!s.paths.artOwned[s.run.nextArtifact]||s.run.nextArtifact===s.paths.artifact))||
      (s.run.revived!==undefined&&s.run.revived!==true)||
      s.run.elapsed>=turnMs||!validLoot(s.run.reward)))throw Error('战斗存档不完整');
    if(s.result&&(!['win','leave','loss'].includes(s.result.status)||!validNode(s.result)||!validLoot(s.result.reward)||!integer(s.result.wins)))throw Error('结算存档不完整');
    const onTrial=t=>atGate(s)&&t===realm(s.lv)+1&&ready(s);
    if(s.trialWon>realm(s.lv)&&!onTrial(s.trialWon)&&!(s.gate?.failures&&s.gate.to===s.trialWon))throw Error('试炼记录无效');
    for(const b of [s.run,s.result]){
      if(b){
        if(b.vow!==undefined){
          const chapter=Road.chapters[b.vow-1];
          if(!integer(b.vow,9)||!chapter||b.trial||b.tower||b.tier||!isBoss(b)||b.z!==chapter.z||
            s.lv<chapter.lv||s.road.marks[b.vow-1]!==((b===s.result&&b.status==='win')?15:7)||
            !integer(b.turn,chapter.turns)||(b===s.run&&(b.between||b.turn>=chapter.turns||b.enemy>foe(b).hp)))throw Error('问道试炼记录无效');
        }
        if(b.tier===undefined)b.tier=0;
        if(!integer(b.tier,3)||(b.tier&&(b.tower||b.trial||lock(s,b.z,b.tier,true))))throw Error('秘境难度无效');
        // A legacy run or result is the last known choice on that map.
        if(isDungeon(b))rememberTier(s,b.z,b.tier);
        if(b.nextZone!==undefined){
          const q=b.nextZone;
          if(b!==s.run||!isDungeon(b)||!integer(q?.z,zones.length-1)||!integer(q.tier,tiers.length-1)||
             lock(s,q.z,q.tier,true)||(q.z===b.z&&q.tier===b.tier))throw Error('秘境预约无效');
        }
        if(b.inferno!==undefined&&(b!==s.run||b.tier!==3||!isDungeon(b)||
           !Combat.validInferno(b,isBoss(b),foe(b).hp)))throw Error('炼狱首领状态无效');
        if(b.mutation!==undefined&&(!b.tier||!elite(b.z,b.w)||!integer(b.mutation,mutations.length-1)))throw Error('精英词条无效');
        if(b.rage!==undefined&&(!dungeonBoss(b)||b.rage!==true))throw Error('首领阶段无效');
        if(b.ward!==undefined&&(aura(b)!=='shield'||!integer(b.ward,Math.round(foe(b).hp*.06))))throw Error('护盾数值无效');
      }
      if(b&&b.tower!==undefined){
        if(!integer(b.tower,X.maxFloor))throw Error('通天塔层数无效');
        if(b.tower&&(b.trial||!isBoss(b)||b.z!==X.towerZone(b.tower)||
          b.tower!==s.paths.floor+(b===s.result&&b.status==='win'?0:1)||
          (b===s.run&&(b.between||b.enemy>foe(b).hp))))throw Error('通天塔记录无效');
      }
      if(!b||b.trial===0)continue;
      const trial=gates[b.trial]?.trial;
      if(!trial||!onTrial(b.trial)||b.z!==trial.z||!isBoss(b)||
        (b===s.run&&(b.between||b.enemy>foe(b).hp||s.trialWon===b.trial)))throw Error('试炼存档无效');
    }
    if(s.lv===MAX)s.xp=0;
    const calendar=s.calendarThrough>s.clock?{...s,clock:s.calendarThrough}:s;
    if(s.bonds!==undefined&&!Bonds?.validate(calendar))throw Error('仙缘存档无效');
    if(s.queuedPills!==undefined&&(!integer(s.queuedPills,doseLimit)||!s.queuedPills||
      s.buffs[0]<=s.clock||s.buffs[0]-s.clock>pills[0].cooldown||s.pills[0]+s.queuedPills>1e12))throw Error('聚灵丹续服记录无效');
    X.restoreBattlePills(s);
    if(!X.quarry.valid(s))throw Error('赌石坊记录无效');
    if(!X.validCollection(s))throw Error('洞府收藏记录无效');
    const m=s.bonds?.raid;
    if(m?.archived&&(m.magic||m.rules!==undefined||!validBuild(m.archived,m.turn)||
      !validWeave(m.archived.weave)||!vec(m.archived.cd,spells.length,10)))throw Error('旧战斗记录无效');
    if(m?.magic&&(((m.rules===65||m.rules===70||m.rules===74||m.rules===75||m.magic.kit!==undefined)&&!validBuild(m.magic,m.turn))||!validWeave(m.magic.weave)||!m.magic.active.every(id=>s.known[id])||
      m.magic.active.length>Plans.capacity(s)))throw Error('首领功法状态异常');
    if(m?.formation!==undefined){
      const expected=Bonds.formationStats(api,m.when,m.formation,m.rules!==56&&m.rules!==65);
      if(m.max!==expected.max||m.power!==expected.power)throw Error('变阵强度异常');
    }

  }
  function routeStats(s,z,tier){
    const log=Routes.summary(s,z,tier);
    const perHour=log.turns?log.wins*3600000/turnMs/log.turns:0;
    return {...log,perHour,cores:perHour*zones[z].bossMaterials};
  }
  function applyPlan(s,i){
    const err=Plans.apply(s,i,BAG);
    if(!err)clampLife(s);
    return err;
  }
  // A fixed sequence of health and enemy phases keeps a stronger item from
  // losing score simply because it skipped a low-health proc or an enemy turn.
  // heroTurn, incoming and rescue are also used in live combat.
  const benchmarks=[
    {rounds:2,weight:.10},{rounds:4,weight:.18,elite:true},{rounds:20,weight:.72,boss:true}
  ];
  const healthBands=[1,.84,.60,.42,.72,.54,.34,.68];
  // The panel, previews and gear search share exactly the same benchmarks.
  // Only isolated benchmark actors use this cache. No state or random numbers
  // from a live fight enter the estimate.
  const displayCache=new WeakMap();
  const gearType=g=>divine(g)?relicInfo(g).type||1:0;
  const skillCode=types=>types[0]|types[1]<<3|types[2]<<6|types[3]<<9;
  function ratingContext(s){
    const kit=X.combatKit(s);
    kit.origin=-1;
    const key=JSON.stringify([s.sect,s.active,s.active.map(id=>s.known[id]),s.fate.apt,kit]);
    let ctx=displayCache.get(s);
    if(ctx?.key!==key){
      ctx={key,kit,link:resonance(s.active),rows:new Map()};
      displayCache.set(s,ctx);
    }
    return ctx;
  }
  function ratingRow(s,ctx,types,origin,arts){
    if(!s.active.length)arts=0;
    const key=skillCode(types)+4096*(origin+1+16*arts);
    let row=ctx.rows.get(key);
    if(row)return row;
    const unit=100000,kit={...ctx.kit,origin},factors=[];
    for(const id of s.active)factors[id]=skillUnits(s,id,{arts},ctx.link);
    const strikes=[];
    // A fixed .5 roll would always choose the shield. For the coin alone,
    // sample mirrored sequences with equal weights and no game RNG.
    const samples=kit.artifact===7?2:1;
    const plain=replay(0),critical=replay(100),damage=new Map();
    // Critical damage only enters outgoing direct damage. Retain the exact
    // per-hit rounding and evaluation order for any critical multiplier.
    function criticalDamage(critDmg){
      const existing=damage.get(critDmg);if(existing!=null)return existing;
      let n=0;
      for(const hit of strikes){
        const direct=Math.max(1,Math.round(hit.base*(critDmg/100)*(.94+.12*.5)*hit.mult));
        n+=hit.weight*(hit.extra+direct)/unit/hit.rounds;
      }
      damage.set(critDmg,n);return n;
    }
    row={plain,critical,criticalDamage};
    if(ctx.rows.size>=1024)ctx.rows.clear();
    ctx.rows.set(key,row);
    return row;
    function replay(crit){
      const stats={atk:unit,def:0,hp:unit,crit,critDmg:100};
      const f={balance:Combat.currentBalance,stats,active:s.active,sect:s.sect,factors,kit,divinity:{types,jadeHeal}};
      let damage=0,react=0,life=0,maxReact=0,maxLife=0;
      for(let sample=0;sample<samples;sample++)for(const {rounds,weight:share,boss=false,elite=false} of benchmarks){
        const weight=share/samples;
        if(kit.wild)kit.wild={...ctx.kit.wild};
        delete kit.echo;
        Combat.resetDivinity(f.divinity);
        const b={cd:spells.map(()=>0)},m={hp:unit,def:0};
        const record=crit?(art,aid,mult)=>strikes.push({
          base:unit*(1+art.mul),extra:aid.damage+art.burn,mult,weight,rounds
        }):null;
        let hits=0,pressure=0,recovered=0,rescued=0;
        for(let t=1;t<=rounds;t++){
          b.turn=b.round=t;b.hp=unit*healthBands[(t-1)%healthBands.length];
          b.enemy=unit*(rounds-t+.5)/rounds;b.rage=boss&&b.enemy<unit*.35;
          const move=t%3===0,ban=boss&&t===8;
          const target={boss,elite,move,ban,reduced:elite};
          if(samples===2){
            const toss=Math.floor((t-1)/kit.art.period)%8;
            target.flip=((0b00010111>>toss)&1)^sample;
          }
          if(elite)b.mutation=4;
          const cast=heroTurn(f,b,m,target,()=>.5,record);
          damage+=weight*cast.damage/unit/rounds;
          const attack=unit*(move?.40:.16);
          const {hit}=Combat.incoming(b,stats,attack,0,1,0,0,0,'',cast.stun,cast.guard,false,f.divinity);
          const guarded=Combat.treasureHit(kit,t,hit,unit,!cast.stun);
          const absorbed=Math.min(guarded,b.weave?.shell||0),loss=guarded-absorbed;
          if(absorbed)b.weave.shell-=absorbed;
          hits+=loss+(cast.cost||0);pressure+=attack;recovered+=cast.heal;
          rescued+=Combat.rescue(f.divinity,b.hp+cast.heal-loss,unit,loss,ban,elite);
          if(hit>0)maxReact+=weight*(cast.thorns+hit*cast.reflect)/unit/rounds;
          if(loss>0)react+=weight*(cast.thorns+loss*cast.reflect)/unit/rounds;
        }
        const recovery=recovered/unit/rounds*Math.min(rounds,7);
        const guard=Math.max(.18,hits/pressure);
        life+=weight*(1+recovery+rescued/unit+(kit.companion===6?.35:0))/guard;
        maxLife+=weight*(1+recovery+(types[2]===3?.25:0)+(kit.companion===6?.35:0))/guard;
      }
      return {damage,react,life,maxReact,maxLife};
    }
  }
  function rateRow(p,row){
    const {plain,critical}=row,c=p.crit/100;
    const damage=plain.damage+(row.criticalDamage(p.critDmg)-plain.damage)*c;
    const output=p.atk*damage+p.hp*(plain.react+(critical.react-plain.react)*c);
    const survival=p.hp*(plain.life+(critical.life-plain.life)*c)+10*p.def;
    const power=Math.round(4*Math.cbrt(output*survival*survival));
    return {power,output:Math.round(output),survival:Math.round(survival)};
  }
  function displayRating(s,equipment=s.equip,p=stats(s,equipment),ctx=ratingContext(s)){
    return rateRow(p,ratingRow(s,ctx,equipment.map(gearType),X.resonantSet(s,equipment),p.bonus.arts));
  }
  function displayStats(s,equipment=s.equip,ctx){
    const p=panelAttributes(s,bonuses(s,equipment),equipment.map(it=>boost(s,it)),ctx?.panel??panelContext(s));
    p.power=displayRating(s,equipment,p,ctx).power;
    return p;
  }
  // For the map label only. Enemy stats and entrance checks do not read
  // these values. Reproduce with tests/power-calibration.cjs.
  const displayTargets=[
    [612,1080,1970,3560],[1780,3120,5860,10500],[5160,9770,18100,31500],
    [15100,26700,48200,83400],[52300,98700,175000,305000],[165000,311000,567000,1020000],
    [469000,878000,1530000,2600000],[1240000,2240000,4390000,7420000],
    [3540000,6700000,13600000,23800000],[8620000,16500000,35000000,53200000]
  ];
  const displayRecommended=(z,t=0)=>displayTargets[z][t];
  const api={inferno:Combat.inferno,displayRating,displayStats,displayRecommended,Plans,applyPlan,routeStats,MAX,CAP,ESTATE_CAP,BAG,rank,need,ready,Road,Bonds,slots,props,qualities,pills,schools,spells,spells121,legacySpells,zones,beasts,powers,missions,missionPaid,paidCount,nextQuest,realms,
    swapArts,artSet,artSets,useArtSet,disciplines,artsHelp,duo,duos,sameSchool,partyArts,raidGuard,raidCast,schoolArts,elementOf,resonance,studyLock,tiers,gearRates,pillRates,bossGearRate,mutations,tactics,aura,marshRecovery,rageBonus,recommended,
    roots,grades,affixes,relics,baseRelics,dropOdds,divine,divineCount,rollFate,reroll,refineFate,replaceFate,chooseFate,fateCost,aptitude,bonuses,score,rollRelic,randomBaseRelic,toggleLock,unequip,
    realm,atGate,gates,requirements,gateInfo,brewGate,attemptGate,breakthrough,chooseRole,startTrial,foe,isBoss,elite,nodeType,special,
    X,Temper,inheritQuote,inheritEquip,startTower,startVow,moveFor,monsterSkills,makeGear,makeRelic,huntRelic,starRelic,starOwned,starReady,claimStarRelic,relicInfo,rollMods,modCeiling,clampLife,
    fresh,restore,packSave,readSave,syncSavedClock,rate,forecast,practiceStop,instant,breath,log,gain,ascend,breathe,boost,stats,skillFactor,spellHealFactor,spellPreview,price,
    forgeCosts,ironCosts,forgeIron,insightCost,forgeRates,forgePity,forgeChance,forgePrice,itemForgePrice,gearById,forgeItem,sellPrice,item,itemName,isBetter,keep,equip,
    canSwapGear,gearPreview,gearAdvice,bestSet,equipAll,recycleList,recycle,previewRecycle,confirmRecycle,forge,craftQuote,craft,consume,doseLimit,reserveDose,returnDoses,join,learn,toggleSkill,claim,lock,monster,start,finish,beat,assist,advance,
    pendingResult,isDungeon,retreat,autoDungeon,battleSpeed,turnMs,setSpeed,setRepeat,settlement,lastTier,queueZone,cancelZone};
  X.bind(api);
  api.Caravan=(typeof module!=='undefined'&&module.exports?require('./caravan.js'):root.YunCaravan)(api);
  api.Furnace=(typeof module!=='undefined'&&module.exports?require('./furnace.js'):root.YunFurnace)(api);
  api.WildCombat=(typeof module!=='undefined'&&module.exports?require('./wild-combat.js'):root.YunWildCombat)(api);
  api.Wild=(typeof module!=='undefined'&&module.exports?require('./wild.js'):root.YunWild)(api);
  if(typeof module!=='undefined'&&module.exports){
    require('./duo-training.js');require('./duo-atlas.js');require('./duo.js');
    require('./duo-stories.js');require('./duo-events.js');
  }
  api.Training=root.YunTraining;api.Atlas=root.YunAtlas;api.Voyage=root.YunDuo;
  api.TravelStories=root.YunTravelStories;api.TravelLog=root.YunTravelLog;
  api.TravelLog?.init(api);api.Training?.init(api);api.Atlas?.init(api);
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.Yun=api;
})(globalThis);
