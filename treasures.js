/* 云岫问仙 · 九境十宝。战斗只读取已选招式的快照，问心、认主与化形均在战外完成。 */
(function(root){
'use strict';
function create(){
  let G;
  // IDs 0..4 have appeared in player saves since V11. Preserve all indices,
  // including the retired scroll's slot. Display order is independent of IDs.
  const treasures=[
    ['诛仙剑','暴击时追加剑气','剑灵 · 强化剑气，十阶认主后剑气达到攻击的 120%'],
    ['混元鼎','每四回合回复气血，提高炼丹与炼器成功率','丹灵 · 回合开始时气血不足一半，获得减伤'],
    ['玄黄塔','常驻减伤，抵御重击','塔灵 · 反震部分受击伤害'],
    ['万魂幡','收集兽魂，每三回合召灵出击','幡灵 · 每两回合召灵，千魂后召灵当回合减伤 18%'],
    ['天机盘','随功法冷却轮转，在普攻空档护身','衡星 · 加强护身与蓄力，掌握出招时机'],
    ['千机匣','剑、袍、佩、戒四种器影，任选两件依次显现','机巧 · 增强两格器影的效果'],
    ['焚心灯','以自身气血强化主动功法','丹焰 · 增强点灯时的主攻直伤'],
    ['落宝金钱','掷钱定阴阳，追击或获得护盾','双生 · 强化阳面追击和阴面护盾'],
    ['照妖镜','以镜光反制冰封、封术与冷却延长','照夜 · 增强镜光追击'],
    ['借命纸人','借一息生机，抓住最后出手机会','归魂 · 增强借命后的反击']
  ];
  const skins=[
    ['霁月剑仙','云开一线，万剑听令。'],['青莲药师','青莲照水，金丹初成。'],
    ['镇岳天王','八面风雷，止于我前。'],['夜渡引魂使','长幡过水，万魂归舟。'],
    ['星河司辰','星移一格，胜负易位。'],['玲珑匠师','方寸匣中，自有千军。'],
    ['赤羽灯使','借我心火，照破长夜。'],['两仪仙官','一掷之间，阴阳易势。'],
    ['月魄镜仙','镜中月满，百魅无形。'],['还阳纸仙','一纸替身，再借一息。']
  ];
  // Always label these descriptions as fully awakened at the cap. The live
  // panel separately reads tier, realm and current percentages from combat.
  const forms=[
    [['剑气','暴击率 +13 个百分点，暴击追加 120% 攻击力的剑气。'],
     ['先声','每个敌人首道剑气造成攻击的 216%，此后为 84%。'],
     ['三雷归一','每 3 次暴击合出一道攻击力 432% 的剑气，换敌清空。']],
    [['归元','每 4 回合回复 14% 最大气血。回合初不足半血，当回合减伤 15%。'],
     ['凝露','每 4 回合获得最大气血 14% 的护盾，持续 2 回合，不叠加。'],
     ['余烬','改为气血低于 40% 时回复 21% 最大气血，冷却 6 回合。']],
    [['镇岳','常驻减伤 15%，反震实受伤害的 22%。'],
     ['寒甲','常驻减伤 7.5%，每个敌人首次直接攻击额外减伤 25%。'],
     ['收雷入塔','放弃反震。单次受伤达到最大气血 30% 时格挡 40%，格挡上限 18% 最大气血，冷却 4 回合。']],
    [['引魂','每 2 回合召灵追击，基础追击为攻击的 130%，每满 10 魂加 1 个百分点，最高 230%。千魂后召灵回合减伤 18%。'],
     ['群猎','首次潜伏，第二次追击为攻击的 299% 至 529%，循环往复。潜伏也保留魂衣。'],
     ['借明日','一次召灵打出两道追击，每道为攻击的 111% 至 196%，下次轮空，循环往复。']],
    [['周天','主动功法全在冷却时，正常普攻当回合减伤 18%。剩余冷却最长的一门缩短 1 回合，每 4 回合最多缩短一次。'],
     ['焚星','同样的普攻空档改为蓄星，最多一颗。下次主动功法消耗星火，主攻直伤 +70%，放弃护身与缩短冷却。'],
     ['逆刻','每施放 3 次主动功法，当回合减伤 30%，其余功法中剩余冷却最长的一门缩短 1 回合。']],
    [['机变','每个敌人按 4 回合循环，第 2、4 回合依次触发两格。重复时第二格按 75% 生效。'],
     ['百器夜行','每 4 回合同时触发两格，效力各 115%。'],
     ['幻影先行','第 1、3 回合依次触发，效力各 85%。']],
    [['燃心','消耗 4% 最大气血，该次功法主攻直伤 +55%。血量高于 40% 才点灯，每 3 回合最多一次。每点灯 3 次返还当次消耗的一半，受减疗影响。'],
     ['焚爪引火','改为消耗 2% 最大气血，该次功法主攻直伤 +30%。'],
     ['夺魄','改为消耗 8% 最大气血，该次功法主攻直伤 +80%。']],
    [['阴阳','奇数回合掷钱。阳面追击 120% 攻击力，阴面获得 8% 最大气血护盾 2 回合。连续三次同面则双发，重新计数。'],
     ['流火散钱','每回合掷钱。追击 60% 或单回合护盾 4%。'],
     ['寒潭封钱','锁定首面，追击 145% 或护盾 10%，每第三次补半效另一面，不计三连。']],
    [['照影','每出手 3 次追加 90% 攻击力的镜光。挡冰封、封术或冷却延长并补一道镜光，冷却 6 回合。'],
     ['封冰照影','仅抵消冰封，冷却缩短到 4 回合。'],
     ['幻心','放弃抵消，受控后下次出手补双倍镜光，不叠加。']],
    [['借命','其他救命手段耗尽后，致命伤保留 1 点气血，每场一次。下次主攻直伤 +30%，出手结束前须击杀。'],
     ['百鬼送行','立即重现上次主攻直伤的 120%，未击杀即倒下。'],
     ['以血还命','主攻直伤减半。除击杀外，出手结束前回到 20% 气血也可还命。']]
  ];
  const questions=[
    ['万剑初鸣','三只竹妖各只能挨一剑，每剑必暴击。哪一式能让每只竹妖都吃到强化剑气？',['三雷归一','先声'],1,'先声换敌时重新生效，首道剑气为攻击的 216%。三雷归一换敌会失去已攒的暴击。'],
    ['满月凝露','你气血已满，下一回合强敌才出手。此时丹鼎将要回复气血，如何把这次回复留到下一回合？',['凝露','归元'],0,'凝露可把会溢出的回复转为最大气血 14% 的护盾，持续两回合。'],
    ['落雷压顶','最大气血一万，敌人第六次出手，经常驻减伤后还将造成四千伤害。哪一式能以反震换取额外格挡？',['寒甲','收雷入塔'],1,'受伤达到三成，格挡四成即一千六百点。寒甲仅在敌人首次直击时额外减伤。'],
    ['幽渡','下一次召灵是本场第一次，追兵只差一击便倒下，再等两回合却必败。选哪一式？',['借明日','群猎'],0,'借明日能立即打出两道追击。群猎第一次召灵会潜伏。'],
    ['星沉之前','你有 5,200 气血，三门功法都在冷却，只能普攻。敌人将造成 6,000 点伤害，哪一式能让你等到下一回合？',['焚星','周天'],1,'周天减伤 18%，实受 4,920 点，余 280 点。焚星来不及反击。'],
    ['匣开一线','每遇新敌只能撑过第一回合，想让第一格剑影立即追击，该选哪一式？',['幻影先行','百器夜行'],0,'幻影先行在第一回合就能唤出器影。百器夜行要等到第四回合。'],
    ['一灯如豆','最大气血一万，现有四千一百。这是第一次点灯，要让点灯后气血至少剩三千八百，如何选？',['夺魄','焚爪引火'],1,'焚爪引火消耗两百点，剩三千九百。夺魄消耗八百点。'],
    ['双面钱','已连续两次掷出阳面，想让第三次也为阳面时同时获得护盾，该用哪一式？',['阴阳','寒潭封钱'],0,'阴阳连出三次同面时双发，本次护盾为全效。寒潭封钱只补半效。'],
    ['寒潭镜','敌人只会冰封，每隔四回合施放一次。该用哪一式持续挡住冰封？',['封冰照影','幻心'],0,'封冰照影冷却四回合。幻心保留了受控后的反击，但无法抵消控制。'],
    ['还魂一息','借命后的一击杀不掉强敌，却能让你回到四分之一气血。哪一式可以还命？',['借命','以血还命'],1,'以血还命允许气血回到两成时还命，原式必须在下一次出手结束前击杀。']
  ].map(([title,question,options,answer,explain])=>({title,question,options,answer,explain}));
  const quests=[
    ['竹林试剑','竹海深处，一缕剑气正与你的灵剑共鸣。',0,[['clear',0,3],['forge',0,1]]],
    ['寒潭炼火','取寒潭之水温养炉火，炼出一炉清气。',0,[['clear',1,1],['kiln',3,2],['craft',0,12]]],
    ['十层镇岳','身披淬炼法袍，登上十层，取回镇塔金印。',1,[['tower',0,10],['forge',1,3]]],
    ['幽冥引魂','请灵宠辨认归路，引幽冥渊的游魂入幡。',4,[['clear',3,5],['pets',0,3]]],
    ['凌霄观星','将三门功法的运转次序刻上凌霄殿的星盘。',3,[['clear',4,1],['arts',0,3]]],
    ['四器归匣','剑袍佩戒各留一道器影，重铸失传的千机匣。',2,[['rounds',0,3],['slots',0,4]]],
    ['赤火入灯','引赤焰谷一缕不灭的火，炼成一盏心灯。',5,[['clear',2,1],['kiln',3,3]]],
    ['两仪同归','渡过心劫，借匠人的教学炉窥见阴阳。',6,[['trial',6,1],['trained',0,1]]],
    ['深海照影','入海寻蛟，再登高塔，以镜光辨识妖形。',7,[['dragon',0,1],['tower',0,48]]],
    ['一纸渡劫','雷劫尽处，拾起一张未曾烧尽的纸人。',8,[['trial',8,1]]]
  ];
  const order=[0,1,2,5,4,3,6,7,8,9];
  function treasureQuest(s,id){
    const x=s.paths,f=x.furnace,[name,story,realm,steps]=quests[id];
    const inherited=!!x.relicBook.legacy[id];
    const goals=[];
    function goal(kind,k,target,label,value){
      goals.push({kind,k,target,label,value:Math.min(target,value),done:value>=target});
    }
    if(inherited)goal('legacy',0,1,'旧版寻宝任务已达成',1);
    else{
      if(realm)goal('realm',realm,1,'修至'+G.realms[realm],Number(G.realm(s.lv)>=realm));
      for(const [kind,k,n] of steps){
        switch(kind){
          case 'clear':goal(kind,k,n,'通关'+G.zones[k].name,s.clears[k]);break;
          case 'forge':goal(kind,k,n,'穿戴'+G.slots[k]+'强化至 +'+n,s.equip[k]?.forge||0);break;
          case 'kiln':goal(kind,k,n,'丹炉等级',x.build[k]);break;
          case 'craft':goal(kind,k,n,'累计炼丹（枚）',s.crafted);break;
          case 'tower':goal(kind,k,n,'通天塔通过层数',x.floor);break;
          case 'pets':goal(kind,k,n,'孵化不同种类的灵宠',x.pets.slice(0,9).filter(Boolean).length);break;
          case 'arts':goal(kind,k,n,'学会主动功法',s.known.filter(Boolean).length);break;
          case 'slots':goal(kind,k,n,'入炉部位（剑、袍、佩、戒）',f.slots.filter(Boolean).length);break;
          case 'rounds':goal(kind,k,n,'完成普通回收炉',f.rounds);break;
          case 'trained':goal(kind,k,n,'完成免费教学炉',+f.trained);break;
          case 'dragon':goal(kind,k,n,'正式挑战深海魔蛟',+f.dragon);break;
          case 'trial':goal(kind,k,n,'通过'+G.gates[k].trial.title,+(s.trialWon===k||s.lv>=k*9));break;
        }
      }
    }
    return {name,story,goals,ready:!x.artOwned[id]&&goals.every(g=>g.done)};
  }
  const readyTreasure=s=>order.find(i=>!s.paths.artOwned[i]&&treasureQuest(s,i).ready)??-1;
  function claimTreasure(s,id){
    const x=s.paths;
    if(!treasures[id])return '法宝不存在';
    if(x.artOwned[id])return '已领取此法宝';
    const q=treasureQuest(s,id);
    if(!q.ready)return '请先完成「'+q.name+'」';
    const first=!x.artOwned.some(Boolean);
    x.artOwned[id]=true;
    if(!x.artLv)x.artLv=1;
    const name=treasures[id][0];
    G.log(s,'完成「'+q.name+'」，获得法宝「'+name+'」。','gold');
    if(first){
      switchTreasure(s,id);
      return '获得'+name+(s.run?' · 已预约出战':' · 已出战');
    }
    return '获得法宝 · '+name;
  }
  const count=treasures.length;
  const flags=()=>treasures.map(()=>false);
  const zeros=()=>treasures.map(()=>0);
  const int=(n,m=1e12,lo=0)=>Number.isSafeInteger(n)&&n>=lo&&n<=m;
  const vector=(a,n,fn)=>Array.isArray(a)&&a.length===n&&a.every(fn);
  const bool=v=>typeof v==='boolean';
  const book=()=>({forms:zeros(),shadows:[0,1],passed:flags(),skins:flags(),legacy:flags()});
  const init=()=>({artOwned:flags(),spirits:flags(),deeds:zeros(),mapHold:0,relicBook:book()});
  const legacyGoals=[100,30,200,300,12];
  const spiritCount=x=>x.spirits.filter(Boolean).length;
  const awakening=[40,80,180,300,600,1000,1600,2200,3000,4000];
  const temper=[0,25,100,275,600,1500,2500,5000,8000,12000,0];
  const artNeed=l=>temper[l]??0;
  const shapeCost=10000;
  function spiritCost(x){
    const n=spiritCount(x);
    return {essence:awakening[n]??0,wisdom:n<count?Math.min(n+1,5)*24:0};
  }
  function nextEssence(x){
    if(spiritCount(x)<x.artLv&&x.artOwned.some((v,i)=>v&&!x.spirits[i]))return spiritCost(x).essence;
    if(artNeed(x.artLv))return artNeed(x.artLv);
    if(spiritCount(x)<count)return spiritCost(x).essence;
    const goal=G.Furnace.list.find((r,i)=>!x.furnace.learn[i]&&x.furnace.seen[i]);
    return goal?.cost||shapeCost;
  }
  function needsEssence(x){
    if(!x.artLv)return false;
    const rest=a=>a.reduce((n,v)=>n+v,0);
    const required=rest(temper.slice(x.artLv))+rest(awakening.slice(spiritCount(x)))+
      G.Furnace.list.reduce((n,r,i)=>n+(x.furnace.learn[i]?0:r.cost),0)+
      x.relicBook.skins.filter(v=>!v).length*shapeCost;
    return x.essence<required;
  }
  function canAwaken(x,id){
    const cost=spiritCost(x);
    return int(id,count-1)&&x.artOwned[id]&&!x.spirits[id]&&x.relicBook.passed[id]&&spiritCount(x)<x.artLv&&
      x.wisdom>=cost.wisdom&&x.essence>=cost.essence;
  }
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
  function act(s,key,i){
    const x=s.paths,b=x.relicBook;
    if(!int(i,100))return '操作无效';
    const queued=!!s.run||!!(s.bonds?.raid&&!s.bonds.raid.status);
    const next=queued?' · 下轮生效':'';
    switch(key){
      case 'claimTreasure':return claimTreasure(s,i);
      case 'bind':return switchTreasure(s,i);
      case 'cancelSwap':
        if(s.run?.nextArtifact!==i)return '该预约已结束';
        delete s.run.nextArtifact;return '已取消换宝';
      case 'inquire':{
        const id=i>>1,q=questions[id];
        if(!x.artOwned[id]||!q)return '请先领取法宝';
        if(b.passed[id])return '已通过问心';
        if(i%2!==q.answer)return '试演未过 · 可免费重试';
        b.passed[id]=true;
        return '问心通过 · '+q.title;
      }
      case 'awaken':{
        if(!x.artOwned[i])return '请先领取法宝';
        if(x.spirits[i])return '器灵已经苏醒';
        if(!b.passed[i])return '请先通过问心试演';
        if(spiritCount(x)>=x.artLv)return '认主名额已满，祭炼升阶可增加名额';
        const cost=spiritCost(x);
        if(!canAwaken(x,i))return '认主还需备齐 '+cost.wisdom+' 心得与 '+cost.essence+' 器韵';
        x.wisdom-=cost.wisdom;x.essence-=cost.essence;x.spirits[i]=true;
        G.log(s,treasures[i][0]+'器灵苏醒！','gold');
        return '器灵苏醒 · '+treasures[i][0]+next;
      }
      case 'shape':
        if(!x.spirits[i])return '请先唤醒器灵';
        if(b.skins[i])return '已解锁化形';
        if(x.essence<shapeCost)return '化形需 '+shapeCost+' 器韵';
        x.essence-=shapeCost;b.skins[i]=true;
        G.log(s,'器灵化形 · '+skins[i][0]+'，'+skins[i][1],'gold');
        return '器灵化形 · '+skins[i][0];
      case 'form':{
        const id=Math.floor(i/3),form=i%3;
        if(!x.artOwned[id])return '请先领取法宝';
        if(!G.Furnace.knownX(x,id,form))return '请先在回收炉研究此招';
        b.forms[id]=form;
        return treasures[id][0]+' · '+forms[id][form][0]+next;
      }
      case 'shadow':
        if(!x.artOwned[5]||i>7)return '请先领取千机匣并选择器影';
        b.shadows[i>>2]=i%4;
        return '器影已换为'+G.slots[i%4]+next;
      default:return '操作无效';
    }
  }
  function legacyAchievements(s){
    const x=s.paths,b=x.relicBook;
    for(let i=0;i<5;i++){
      if(x.artOwned[i]){
        if(x.spirits[i]||x.deeds[i]>=legacyGoals[i])b.passed[i]=true;
        continue;
      }
      // Preserve every pending V20.91 claim, including the previous estate quest.
      const ready=i===4?s.clears[4]>=1&&x.build.reduce((a,b)=>a+b,0)>=30:
        treasureQuest(s,i).goals.every(g=>g.kind==='realm'||g.done);
      if(ready)b.legacy[i]=true;
    }
  }
  function migrateTreasures(s){
    const x=s?.paths,queued=s?.run?.nextArtifact;
    if(!x)return;
    if(x.artOwned===undefined){
      if(x.spirits===undefined&&x.deeds===undefined&&x.mapHold===undefined){
        if(!int(x.artifact,4,-1)||!bool(x.awake)||!int(x.souls)||
          (x.awake&&(x.artifact<0||x.artLv<5)))throw Error('旧法宝记录无效');
        x.spirits=Array.from({length:5},(_,i)=>i===x.artifact&&x.awake);
        x.deeds=[0,0,0,x.souls,0];
        x.mapHold=x.artifact===4?G.X.harvestMinutes*60000:0;
        delete x.awake;delete x.souls;
      }
      x.artOwned=x.spirits.map((v,i)=>i===x.artifact||i===queued||v===true||x.deeds[i]>0);
    }
    if(x.artOwned?.length!==5||x.relicBook!==undefined)return;
    if(!vector(x.artOwned,5,bool)||!vector(x.spirits,5,bool)||!vector(x.deeds,5,n=>int(n))||
      !int(x.artifact,4,-1)||(queued!=null&&!int(queued,4))||
      !int(x.mapHold,G.X.harvestMinutes*60000)||(x.mapHold&&x.artifact!==4)||
      x.spirits.some(Boolean)&&x.artLv<5)throw Error('五宝记录无效');
    for(const [key,empty] of [['artOwned',false],['spirits',false],['deeds',0]])
      x[key].push(...Array(count-5).fill(empty));
    if(x.artOwned.some(Boolean)&&!x.artLv)x.artLv=1;
    x.relicBook=book();
    x.relicBook.pending=true;
    legacyAchievements(s);
  }
  // Only this first offline interval may use an old scroll. A WeakSet keeps
  // its production bonus out of saves, UI previews and future replays.
  const previous=new WeakSet();
  function begin(s,offline){
    const x=s.paths;
    if(x.relicBook.pending&&offline)previous.add(x);
  }
  function finish(s){
    const x=s.paths;
    if(!x.relicBook.pending)return;
    if(previous.delete(x))legacyAchievements(s);
    x.mapHold=0;
    delete x.relicBook.pending;
  }
  function valid(x){
    const b=x.relicBook;
    return b&&int(x.artifact,count-1,-1)&&int(x.artLv,10)&&x.awake===undefined&&x.souls===undefined&&
      vector(x.artOwned,count,bool)&&(x.artifact<0||x.artOwned[x.artifact])&&
      (x.artLv>0?x.artOwned.some(Boolean):x.artifact<0)&&
      vector(x.spirits,count,(v,i)=>bool(v)&&(!v||x.artOwned[i]))&&spiritCount(x)<=x.artLv&&
      vector(x.deeds,count,(n,i)=>int(n)&&(!n||x.artOwned[i]))&&
      (b.pending===undefined||b.pending===true)&&
      int(x.mapHold,G.X.harvestMinutes*60000)&&(!x.mapHold||b.pending&&x.artifact===4)&&
      vector(b.passed,count,(v,i)=>bool(v)&&(!v||x.artOwned[i]))&&
      vector(b.legacy,count,(v,i)=>bool(v)&&(!v||i<5))&&
      vector(b.skins,count,(v,i)=>bool(v)&&(!v||x.spirits[i]))&&
      vector(b.shadows,2,n=>int(n,3))&&
      vector(b.forms,count,(v,i)=>int(v,2)&&(!v||x.artOwned[i]&&G.Furnace.knownX(x,i,v)));
  }
  return {bind:api=>G=api,init,act,valid,begin,finish,legacyMap:x=>previous.has(x)&&x.artifact===4,
    api:{treasures,questions,forms,skins,shapeCost,order,treasureQuest,readyTreasure,artNeed,spiritCost,
      nextEssence,spiritCount,needsEssence,canAwaken,migrateTreasures,applySwitch}};
}
if(typeof module!=='undefined'&&module.exports)module.exports=create;
else root.YunTreasures=create;
})(globalThis);
