'use strict';
// Read current rates and limits when opening help. No guide state enters a save.
window.YunGuide=function({G,s,dropPct,divineOdds,n},topic){
  const X=G.X;
  function forgeTable(){
    let stones=0,iron=0;
    const fees=(ore,gold)=>`<td>${n(ore)} 玄铁<br>${n(gold)} 灵石</td>`;
    const rows=G.forgeCosts.map((cost,i)=>{
      const ore=G.ironCosts[i];
      stones+=cost;iron+=ore;
      return `<tr><th scope="row">+${i+1}</th><td>${G.forgeRates[i]}%</td>${fees(ore,cost)}${fees(iron,stones)}</tr>`;
    });
    return '<table class="guideForgeCosts" aria-label="单件装备强化成功率、玄铁和灵石费用">'+
      '<thead><tr><th scope="col">升至</th><th scope="col">基础成功率</th><th scope="col">单次消耗</th><th scope="col">最低累计</th></tr></thead>'+
      '<tbody>'+rows.join('')+'</tbody></table>';
  }
  function relicTable(){
    const rows=G.relics.map((basic,slot)=>{
      const items=[basic,...X.bossGear.filter(g=>g.slot===slot)];
      return items.map(g=>`<tr><th scope="row">${g.name}<br>${g.skill}</th><td>${g.effect}</td></tr>`).join('');
    });
    return '<table class="guideBoss guideRelics" aria-label="神装与专属神通">'+
      '<thead><tr><th scope="col">神装与神通</th><th scope="col">穿戴效果</th></tr></thead>'+
      '<tbody>'+rows.join('')+'</tbody></table>';
  }
  function bossTable(){
    const B=G.Bonds;
    const rows=B.worldIds.map(id=>{
      const {name,hint}=B.signature(id);
      return `<tr><th scope="row">${B.bosses[id][0]}<br>${name}</th><td>${hint}</td></tr>`;
    });
    return '<table class="guideBoss" aria-label="世界首领杀招与锁定目标">'+
      '<thead><tr><th scope="col">首领与杀招</th><th scope="col">蓄势时锁定谁</th></tr></thead>'+
      '<tbody>'+rows.join('')+'</tbody></table>';
  }
  function giftTable(){
    const B=G.Bonds;
    const rows=B.roster.map(({id,name,fav})=>{
      const person=s.bonds?.people[id];
      // The first secret checks sent. Learning a preference via tea only updates likes.
      const sent=person&&B.bit(person.sent,fav);
      const cost=B.costName[B.giftKeys[fav]]+' ×'+B.giftCost[fav];
      return `<tr><th scope="row">${name}</th><td>${B.gifts[fav]}</td><td>${cost}</td>`+
        `<td${sent?' class="sent"':''}>${!person?'未结识':sent?'已送过':'未送过'}</td></tr>`;
    });
    return '<table class="guideGifts" aria-label="道友最喜欢的礼物和赠送记录">'+
      '<thead><tr><th scope="col">道友</th><th scope="col">最喜欢的礼物</th><th scope="col">制作材料</th><th scope="col">赠送记录</th></tr></thead>'+
      '<tbody>'+rows.join('')+'</tbody></table>';
  }
  const groups=[
    ['修行',[
      ['idle','挂机与离线收益',[
        ['离线收益',`${G.autoDungeon(s)?'当前为 '+s.speed+' 倍连战。':''}秘境在线按所选倍速战斗，切到后台或关闭页面后固定 1 倍速。洞府、秘境与静修每次离线最多结算 ${G.CAP/3600000} 小时。回到游戏后，连战恢复到所选倍速。`],
        ['此行所得','离线结算时，逐件试算本次新获得且仍持有的装备，推荐当前可换上且提升面板战力最多的一件。其他装备仍可在行囊或神藏查看。'],
        ['修为','点每秒修为可查看修速。吐纳获得 5 秒常驻静修的修为，调息 30 秒。升重会保留多余修为，自动升重不会跨越大境界。'],
        ['破境','炼气五重可学第二门功法。通关青竹林后，六重可进寒月洞。炼气九重修满后，在九境图消耗一枚聚灵丹筑基。合体、大乘、渡劫前须通过破境试炼。'],
        ['百日问道','九境共八十一重。点「百日问道」可查每重所需修为、道印和试炼目标。估算时间会计入剩余药效，打怪、服丹或吐纳可提前圆满。']
      ]],
      ['school','灵根与宗门',[
        ['灵根','品阶影响修速，五行决定天赋。同属性的资质最高。资质越高，对应功法的额外伤害和回复越高，研习与精进的花费越少。'],
        ['逆天改命','点击左上角头像，可重抽五行、品阶和五项资质。选角时免费，入道后按当前大境界收费。可从新旧两套中选一套，保留旧灵根不退费。换形象保留全部进度。'],
        ['每次所需灵石',G.realms.map((name,i)=>name+' '+n(G.fateCost({lv:i*9}))).join('、')+'。'],
        ['拜师','灵根不限制拜师，入门和首门功法免费。转宗需 300 灵石，保留已学功法、各宗身份和贡献。只有当前宗门的加成生效。'],
        ['贡献',`拜师后，精英掉落材料时给 1 贡献，首领给 2 至 11 贡献。精英材料掉率 ${dropPct(X.materialRate)}，首领掉率见各秘境路线。宗门事务中每捐 5 枚同种丹药可获 10 贡献。`],
        ['功勋阁','支持批量捐丹和兑换。默认预留下次晋升的贡献，可手动取消。每 500 贡献换 10,000 灵石，五宗共用每日 5 次，北京时间零点刷新。其他物资不限次数。']
      ]],
      ['study','功法与流派',[
        ['出招','初始两个主动位，筑基解锁第三格。每回合从左到右施放第一门冷却完毕的功法，全部冷却中时普攻。三格都可反复施放。'],
        ['装配','点 ⇄ 交换相邻功法。满格后点装配可直接替换。可跨宗装配，精进需回原宗门。前两格决定五行效果，三格都可参与连招。'],
        ['连招','十种跨宗连招双向生效。两次施法可跨普攻衔接，金水连招「流光」凝聚一道剑影，下次普攻追加攻击力 180% 的伤害，不能叠加。换敌清除剑影、印记与护盾，冷却继续。点「五行合参」查看并演示效果，点「搭配推荐」可直接装配已学齐的组合。'],
        ['精进','精进功法需要心得和灵石。本宗前两门较省心得，后三门随重数增加用量。藏经阁、秘境首领和通天塔均能获得心得。'],
        ['五行','同源威力 +5% 并激活本系专长，相生的受生方回血 3% 并减伤 12%，相克对精英和首领的法术额外直伤 +9%。点「五行合参」查看组合。灵犀谷的加成已计入本宗和跨宗功法的回复量，五行相生、装备、灵宠和法宝的回复量不变。'],
        ['心法','拜师后可运转一门心法，与装配的功法同时生效。切换保留精进进度。通关秘境或经营藏经阁可获得心得，精进至八重可领悟新效果。']
      ]]
    ]],
    ['养成',[
      ['farm','洞府与奇遇',[
        ['坊市','从万象进入，按 10 份一组出售灵草、玄铁、灵果、心得、洗髓砂。五类材料共用当日灵石额度，随境界提升，北京时间零点刷新。确认前不会扣材料。'],
        ['建造','初建只消耗灵石，后续升级还需灵草和玄铁。寒月洞起的各秘境首次通关会补给少量玄铁与心得。'],
        ['经营',`万象中的建筑每 ${X.harvestMinutes} 分钟收成一次，出产和静修都按实际时间计算。山河图需连续出战满 ${X.harvestMinutes} 分钟，收成时才有产量加成。`],
        ['奇遇',`秘境首通或反复历练时可能遇到奇事。每静修 ${X.omenMinutes} 分钟，若没有待办奇遇，也会触发一次。未选择的奇遇会保留，挂机和连战照常继续。`],
        ['收藏','称号和洞府景致只改变外观，永久保留，通天塔每周变阵时不会重置。']
      ]],
      ['alchemy','丹房与药效',[
        ['基础丹药',`从万象或顶部丹药数进入丹房。手动炼制每枚消耗 3 株灵草和对应灵石，无需丹炉，必定成功。灵草可在灵田种植，也能从秘境精英处获得。秘境各档难度首通必得一枚，重打首领的掉率为 ${dropPct(G.pillRates.boss)}。`],
        ['服用与续服','轻点服一枚，长按连续服用，松手或移开即停。聚灵丹每 5 分钟生效一枚，调息时点续服可预存，最多排 288 枚。预存丹药从库存中转出，离线也按时生效，可点取回。修为已足至渡劫九重时自动退回待服部分。'],
        ['进阶灵丹','建造丹炉后可炼制进阶灵丹。全部丹方都消耗灵草。连炼十炉会先列出总消耗，确认后逐炉判定，失败也消耗材料。下品、上品、极品分别持续 10、20、30 分钟。默认先用极品，点选品级后只服该品级，再点恢复自动。'],
        ['火候','常火按原方炼制。文火多用一半灵草，成功率提高 20 个百分点，最高 100%，成丹固定上品。武火牺牲 15 个百分点成功率，成丹后极品率提高 30 个百分点。'],
        ['丹道','累计成丹 30、150、600、2,000 枚可分别升至二、三、四、五阶。每阶提升常火和武火的极品率 2 个百分点。连炼中升阶，下一炉立即生效。'],
        ['自动炼丹','选中一种基础丹药即可开炉。每次洞府收成时先收灵草，再炼丹。每枚消耗 3 株，不耗灵石。可设灵草保留量与成丹库存目标，缺料或达到目标时暂停，离线照常生产，成丹计入丹道、任务和破境条件。手动炼丹不受自动留量限制。'],
        ...X.pillGroups.map(({name,ids})=>[name,ids.map(i=>X.battlePills[i].name+' · '+X.pillBonus(i)).join('，')+'。每类同时只能生效一种。']),
        ['换用战丹','同种续时，换用其他同类战丹时保留原药剩余时间，离线也不会消耗暂停的药效。在药效管理点「恢复」即可免费切回。破妄丹与玄甲丹金丹一重解锁，可同时生效。'],
        ['组队战斗','与秘境使用相同的丹药加成。金身丹仅保护主角，御灵丹增强出战灵宠。组队战斗按开战时的药效结算，战中换丹从下场生效。'],
        ['修炼丹','修炼丹不占战丹位置。凝元丹优先生效，清心丹剩余时间保留，随后自动接续。']
      ]],
      ['pets','灵宠与天赋',[
        ['结契','首次击败对应灵兽必得灵卵。再捕捉消耗来源秘境的 3 枚精魄，焚天神凰和太古苍龙各需 6 枚。满 5 级后进化消耗对应精魄 3 枚、150 灵石。'],
        ['培养',`每次增加 100 经验。灵宠 1 至 5 级用 1 枚灵果，之后每五级分别用 ${[6,11,16,21,26].map(X.feedCost).join('、')} 枚。灵果不够时，可用所需数量五倍的灵草。灵兽园被动培养不消耗材料。`],
        ['孵化','每次孵化有 4% 概率变异。孵出同种灵宠可以择优留下，保留等级和进化阶段。放归的一只留下 1 枚灵果。'],
        ['天赋','出战时，骁勇提高攻击，坚韧提高防御，长生提高气血，聪慧提高法术威力。变异时天赋加成翻倍。进化且满 20 级可领悟专属能力。']
      ]],
      ['treasure','法宝与器灵',[
        ['祭炼用料','除器韵与灵石外，每阶还要玄铁、前六处秘境的精魄，按秘境顺序扣除。赤焰谷至天外天的精魄还可铸造首领神装，祭炼前先核对余量。'],
        ['寻宝','五条任务同时累计，离线也算。达标后手动领取，无须交出装备、灵宠或丹药。首件自动出战，之后领取的法宝收入收藏。'],
        ['换宝','只有出战法宝生效。战斗中可预约、改选或取消，本轮通关、战败或撤退后换宝。读档与离线连战保留预约。'],
        ['祭炼',`五宝共用阶数和器韵。五阶后，完成各自的修行目标，再用 ${X.spiritCost.wisdom} 心得与 ${X.spiritCost.essence} 器韵唤醒对应器灵。换宝后保留觉醒进度。`],
        ['选宝','高暴击可选诛仙剑，续航选混元鼎，抵御首领选玄黄塔，稳定追击选万魂幡，离线静修选山河图。']
      ]]
    ]],
    ['装备',[
      ['bag','行囊与配装',[
        ['收纳',`行囊有 ${G.BAG} 个装备格。精魄、锻材、神装单独收纳，神装和普通装备共用剑、袍、佩、戒四个部位。点装备可预览换装后的战力。`],
        ['装备标记','左上角的锁防止误分解。右上角绿色「优」表示单件换上能提升面板战力，金色表示同部位提升最高。锁定的装备也会参与推荐。'],
        ['一键穿戴','行囊红点表示有能提升面板战力的搭配。一键穿戴同时比较身上、行囊和神藏的四个部位，计入套装、共鸣、神通和当前战丹。单件无提升的装备也可能成套入选。战力持平时保留原装。'],
        ['强化','新装备从 +0 开始，换装或卸下后保留强化等级。普通装备与神装同价。境界决定强化上限与每级增幅。下表列出每次强化和从 +0 升至目标等级所需的玄铁与灵石。'],
        ['保底',`每次尝试都扣全额灵石和玄铁，失败保留等级。同一件装备连败 ${G.forgePity} 次后，下次强化必成，仍按原价扣费。换装、重铸和读档保留连败次数，成功后清零。表中最低累计按从 +0 起每级一次成功计算。`],
        ['分解','满包时自动分解多余装备。批量或自动分解会保留已强化、已锁定、方案引用及各部位最高评分装备。批量分解还会保留当前推荐搭配和金色「优」装备。手动分解强化装备会失去等级，强化费用不返还。'],
        ['方案','流派配装记录四件装备、心法、灵宠和出招顺序。方案引用的装备不能分解或吞噬。换装保留战斗冷却。']
      ],forgeTable],
      ['forge','炼器与淬炼',[
        ['定向炼器','建好丹炉，选择已通关的秘境和装备部位。材料按持有量 / 所需量显示。每次消耗对应精魄 2 枚、玄铁 6 至 480 份和灵石，玄铁用量由秘境决定。仅仙品自动锁定，珍品和玄品可在行囊中手动锁定。'],
        ['词条','每件装备有 1 至 5 个随机词条。新装备不再随机生成聚气，旧聚气洗掉后无法恢复。所有戒指均无静修加成，戒指上的旧聚气只保留记录，不计修速和评分。竹影四件套和星潮两件套仍可提高修速。'],
        ['洗练与重铸',`洗练只替换未锁词条，至少留一条。凡品至神品每次洗练分别消耗 ${X.washBase.join("、")} 份洗髓砂。每锁一条，花费增加两倍基础消耗。重铸会提升一档品质，重置全部词条。`],
        ['属性淬炼',`首通青竹林、寒月洞、赤焰谷、幽冥渊，依次开放灵剑、法袍、玉佩、灵戒。可选锋锐（攻击 +6%）、坚壁（防御 +10%）、会心（暴击率 +4 个百分点）或留空。首次淬炼、更换或清除属性，凡品至神品分别消耗 ${X.attuneCosts.join('、')} 玄铁。淬炼必定成功，换装保留原属性，战斗中调整从下一场生效。`],
        ['套装','洗练或重铸会自动锁定装备。同一秘境的凡品至仙品装备可凑两件或四件套，详情见「套装一览」。']
      ]],
      ['relic','精魄与神装',[
        ['来源','每处秘境的每档难度首次通关必得 1 枚对应精魄。重打按首领掉率获得。点行囊中的「秘境精魄」可查看各境库存和用途。灵宠捕捉和进化也使用对应秘境的精魄。'],
        ['基础神装','十处秘境的妖兽、精英和首领都有机会掉落太初剑、九霄袍、长生佩或乾坤戒。百日问道的「天门问道」要求拥有任意一件基础神装或首领神装。'],
        ['首领神装','在「历练 → 世界首领」选定目标，用正式挑战攒专属锻材，同时挂机对应秘境收集精魄。前六境精魄还会用于法宝祭炼。各境精魄、各首领锻材分别计数。'],
        ['铸造',`到「万象 → 炼器坊 → 神装铸造」核对锻材、精魄和玄铁。每件需玄铁 ${n(X.bossGear[0].iron)} 至 ${n(X.bossGear[X.bossGear.length-1].iron)} 份，可从洞府灵矿、秘境精英和世界首领取得。首领神装无需首胜，集齐材料必定铸成，每种限一件。铸成后可将每 ${X.oreTrade.ore} 份同种锻材换成 ${X.oreTrade.sand} 份洗髓砂。`],
        ['套装','基础神装和首领神装均为散件，不计入两件套、四件套或流派共鸣。装备来源仍决定铭刻条件。换上神装后，剩余两件同源普通装备仍可激活两件套。'],
        ['神藏',`秘境普通难度下，${divineOdds()}。最高难度的神装掉率是普通难度的 ${G.tiers[G.tiers.length-1].drop} 倍。掉落、铸成或卸下的神装自动收入神藏。首领神装只能铸造。`],
        ['一件一神通','同一部位三选一，换下即失去该件神通。每次换敌，层数、出手和施法计数、急救次数重置。续战保留进度。'],
        ['直伤','只算佩戴者普攻和主动法术本次命中的伤害。灼烧、毒伤、反震、灵宠、道友与合击另算。多项直伤加成相加，逐月与南明同时触发时提高 90%。']
      ],relicTable]
    ]],
    ['历练',[
      ['zones','秘境与连战',[
        ['入口','点底栏「历练」直接打开秘境地图。上方可切换到「仙盟」调整阵容，或到「世界首领」试阵和挑战。'],
        ['连战',`在洞府设置中切换 1 倍和 3 倍速。每回合分别耗时 ${G.turnMs/1000} 秒和 ${G.turnMs/3000} 秒，单次掉率相同。离线固定 1 倍速，每次最多结算 ${G.CAP/3600000} 小时。`],
        ['历练提示','底栏「历练」的绿点表示正在战斗，可在秘境页点「观战」。红点表示还有战果待查看。战利品已自动入账，普通秘境战果页点「返回秘境」即可消除红点。'],
        ['中途撤退','点战斗页左上角「撤退」立即结束本次秘境，保留所得，未打完的一轮不计胜负。再次进入从第一关开始，沿用原来的连战设置。右上角「×」只回洞府，战斗仍会继续。'],
        ['重试','开启连战时，通关或战败后保留战利品，回满气血，按原难度从第一关重来。想打完本轮再停，可在洞府设置中关闭自动连战。通天塔、破境试炼和问道试炼不连战。'],
        ['敌技','点路线头像可看招式。普通妖兽首回合施法，此后每三回合一次。精英每三回合施法，击败后回复 15% 气血。首领第 2 回合起交替使用两种技能，半血狂暴。大荒泽首领第 20 回合起回血和新护盾减半，第 32 回合起不再回血或补盾。'],
        ['配装试算','模拟秘境自动战斗，不计首通奖励。']
      ]],
      ['tower','通天塔与变阵',[
        ['登塔','通关青竹林后可逐层挑战，每五层和第 81 层有强敌。每次只挑战一层，击败守关者领取首通奖励。落败可重试，不消耗材料。'],
        ['自动战斗','开战时锁定功法顺序、装备、流派、灵宠、法宝、丹药和属性。整轮自动结算，调整从下一轮生效。秘境从第一关到通关或战败算一轮。'],
        ['变阵','登顶后每周一北京时间零点轮换塔层。可反复组队尝试，记录本周成绩与最快轮数，不占世界首领次数，不影响秘境挂机。']
      ]],
      ['party','仙盟与合击',[
        ['入队','在「历练 → 仙盟」点「邀请道友」。好感达到 200 且读完传记第三章的道友可入队，条件不足时可先去拜访。同伴战斗等级最低为主角等级减六级。筑基开放世界首领，金丹开放组队游历和宗门大比。'],
        ['阵容','点队友头像可更换队友、调整功法和战术。点「前移」可调整出战顺序。组队游历和宗门大比只带前两位挚友，世界首领可带一至四位。主角功法、灵宠和法宝参与协战。游历与大比每天各一次，不占世界首领次数。'],
        ['传承','21 位道友各有三门传承。好感达到 200、400、800 时依次解锁，战前从中选一门。好感 600 激活独有被动，满 1,000 时强化专属招式。'],
        ['出招顺序','专属和传承分别冷却，每人每轮自动施放一招，专属优先。两招都未就绪时普攻。冰封或封术会推迟施法，已就绪的招式会保留。合击单独结算。'],
        ['封招配合','传承功法只在对方蓄势出招或每三轮群攻时尝试封招。每轮至多一名道友通过传承封招，可与主角、其他道友的专属封招配合。'],
        ['合击','气势满后自动合击。优先与满好感道侣合击，其次为已解锁的队友羁绊。两人成为挚友后可共叙往事，同队时触发羁绊合击。'],
        ['战术','护卫会降低输出。破盾留招保留专属到有盾或最后三轮。专属出手时，半血和濒危救援分别为气血低于 50% 和 25% 的队友提供治疗。'],
        ['培养','仙盟历练和首领挑战可得勋章、残页。选中队友后点「战术」，可提升技能、突破境界或换上锦衣。技能升级消耗残页，按当前技能重数计价。道友突破消耗勋章，按当前大境界计价。两者均分九档，每次消耗依次为 '+G.Bonds.trainingPrices.join('、')+'。']
      ]],
      ['boss','世界首领',[
        ['挑战','筑基后可从「历练 → 世界首领」或洞府的「世界首领」进入。点「切换首领」可选择碧眼妖狼王等对手。主角与 1～4 名挚友即可参战。世界首领固定为试炼，限 '+G.Bonds.worldRounds+' 轮。八位首领每日共享 '+G.Bonds.worldLimit+' 次正式挑战，可重复挑战同一位。开战即扣次，北京时间零点刷新。跨日续战不扣新一天的次数。免费试阵不扣次、不发奖，也不计入战绩。'],
        ['小队','点「调整队伍」进入仙盟，换好队友后可返回原先选中的首领。建议带满四名挚友。首领的气血、攻击和奖励不随队伍人数改变。若早早减员，可带阵修与医修，并在仙盟用勋章给道友突破。若常常超时，优先调整功法顺序和装备。'],
        ['攻势','八位首领的基础攻击均提高 25%。气血首次降至 65% 时攻击再提高 25%，降至 30% 时改为提高 50%，两档不叠加，回血也不回退。第 6 轮起另有 15% 威压加成，第 11 轮起增至 30%。'],
        ['协战','组队和单人使用相同规则。御灵的灵宠协战加成、功法额外伤害均全额生效。破防忽略 30% 防御。平时定身能封住首领一轮，蓄势时看「抗封」标记。'],
        ['天威','第 5 轮起每隔 4 轮发动天威，最后一次在第 29 轮。每轮积攒 1 点气势，满 3 点下一轮自动合击。碰上天威时自动抵消额外伤害。'],
        ['常规攻击','普通轮的单体普攻增强 10%，群攻增强 5%，先加成再扣防。天威、绝招、杀招和余招出手的轮次不加成。玄武每轮对每人的护盾反震最多为该队员气血上限的 12%。'],
        ['首领绝招','首领气血首次降至 65% 和 30% 时各蓄势一次，下轮出招。跨过两条血线时依次发动，遇天威顺延。回血、涅槃或读档不会重置。'],
        ['锁定杀招','第 8 轮轻击，第 18 轮重击。提前一轮锁定主角或道友，目标倒下不换人。遇血量绝招则跳过本次杀招。'],
        ['气血系数','重击按目标当前气血计算，单体取 30%、双人各取 20%、全队各取 10%。轻击威力减半。招式范围决定比例，队伍减员不改变比例。'],
        ['伤害结算','杀招先震散目标一半队伍护盾。重击伤害为攻击加气血部分，再扣一半防御，最多取气血上限的 35%。杀招与同轮普通直伤只取较高值，再算减伤和剩余护盾。'],
        ['蓄势抗封','每次绝招和杀招可抵挡一次封招。第一人封招会使本招伤害减半，附加效果保留。同轮第二名队员封招，或自动合击，可直接打断。主角和灵宠同轮只算一人。'],
        ['阻断后招','拦下狼啸就不会新增两次攻击强化。封住九幽魔尊的噬灵夺魄，下一轮全队仍可施法。若已被封术，待封术结束，已就绪的道友招式会自动补上。'],
        ['余招','第一道血量绝招被打断后，首领隔一轮可补一次半威力余招，无附加效果，单人即可封住。遇其他大招顺延，若第二道血量绝招已成功施放则取消。每场最多一次。'],
        ['流派应战','心法、灵宠、法宝和战丹均按开战时的状态生效，途中调整从下一场生效。'],
        ['伤害进度','累计全队打到首领本体的实际伤害，含合击、反震和持续伤害。护盾、召唤物和溢出伤害不计。回血不扣进度，最高计 100%。落败、超时照常结算，零本体伤害无奖励。'],
        ['灵石与锻材','只要打伤本体就有 1 份奖励。达到 10%、25%、50%、75%、100% 分别得 2、3、4、5、6 份，击败得 8 份，只取最高档。每份含对应锻材 1 份、灵石和玄铁。'],
        ['勋章与残页','常规勋章翻倍。狼王每打满 50% 得 1 残页，其他首领每打满 25% 得 1 残页。进度达到 10% 另加 1 页，达到 50% 改为另加 2 页。'],
        ['击败与首胜',`每次击败得凤凰翎羽 1 份。参战道友好感胜利各 +10，有效未胜各 +2。每位首领首次击败另得称号、5 勋章和 ${G.Bonds.firstOre} 份对应锻材，狼王之外另加 3 残页。`],
        ['打造示例',`打掉狼王一半气血可得 4 份碧瞳狼牙、800 灵石、4 玄铁、4 勋章和 3 残页。这样的战果打 6 次可攒齐 ${X.bossGear[0].need} 份狼牙，再备好赤焰谷的赤霄精魄 ${X.bossGear[0].cores} 枚和玄铁 ${X.bossGear[0].iron} 份，即可铸造啸月狼牙剑。`]
      ],bossTable]
    ]],
    ['仙缘',[
      ['gifts','最喜欢的礼物',[
        ['赠礼','「挚爱」和「最喜欢」指同一档礼物。在「相处 → 赠礼」中可以制作并送出。'],
        ['第一条隐事','读完第五章、完成三条支线，并送过下表中对应的礼物。品茶得知喜好或获得礼物都不算送出。']
      ],giftTable],
      ['bonds','相识与传记',[
        ['秘境初遇',G.Bonds.firstMeetings.map(m=>G.zones[m.zone].name+'·'+G.Bonds.roster[m.id].name+'（'+m.points+'）').join('、')+'。首次通关自动结识，括号内为初始好感。重刷和高难度首通不会重复增加。'],
        ['重温','离线首通先看战报，再读初遇。未读序章可在仙缘录中打开，已读可在「相处」重温。新序章中的两种回应可重选，不消耗日常次数。'],
        ['相处','其余道友达到对应境界即可结识，转宗不影响关系。各项日常每天生效一次，之后可继续闲聊。好感超过 800 的部分增长约为原来的七分之一，至少增加 1 点。'],
        ['赠礼','展开上方「最喜欢的礼物」可查每位道友的偏好和赠送记录。送出最喜欢的礼物基础好感 +30。品茶可打听喜好，饮酒可打听忌讳。结识道友后，每修行六小时另收一份时礼。'],
        ['传记','八章按顺序阅读，不限相识天数。第六章的选择影响第七章与尾声。第三章开启拾遗，第八章开启后日谈。读完第三、五、八章会增加闲聊话题。重读不重复发奖。'],
        ['支线','日常次数用完后，可在支线委托中再叙、补送礼物或再游。补做只推进委托，不重复获得日常好感和物品。补送仍消耗一份礼物。'],
        ['恋爱剧情','在可恋爱道友的传记中，好感 200、500 可读心动与试探。好感 700 并读完第七章后，可在第三段选择回应完成表白。许青筠可直接回应引路铃。表白后可读热恋，私房篇仅限成年玩家与已结缘的道侣。重读不消耗日常次数。'],
        ['好友传记','关闭同性恋爱后，同性好友的赠礼支线为「投其所好」，第一条隐事为「故人旧事」。切换形象或开关会保留完成进度，回顾不重复发奖。'],
        ['传书提醒','「仙缘」和「传书」旁的红色数字表示未读来信和新笺。打开「传书」会清除提醒，附件仍需手动领取。初遇待阅篇数在仙缘录中显示。'],
        ['传书','结识道友后每四小时来一封信。信箱上限 40 封，优先保留未收取的信件。道友每小时按资质修炼，遇到瓶颈或受伤可赠清心丹。']
      ]],
      ['partner','结缘与仙府',[
        ['恋爱对象','默认只与异性发展恋爱关系。在「洞府设置」开启「同性恋爱」后，男女道友都可结缘。切换形象后按当前性别判断。'],
        ['好友相处','关闭开关后，同性道友仍可交谈、送礼、游历、组队和读传记。原有关系、花笺和加成保留，重新开放后可继续。原有道侣提供的合击和护法在好友状态下显示为「同袍协力」和「故友护法」。'],
        ['结缘','读完第七章且好感达 700 可表白，互赠信物后，达到筑基、读完八章且好感达 800 可结缘。道侣人数不限。'],
        ['许青筠','首通青竹林救出许青筠后，初始好感 800。恋爱开放时可直接回应心意结缘。无须筑基或白玉簪，传记可日后再读。'],
        ['同修','道侣名录可切换相处对象。各自的信物、花笺、纪念日和景致分别保留。双修只取已开启者中的最高加成，上限 10%。满好感道侣组队可发动同心共命，每场破境试炼最多护法一次。'],
        ['花笺','约会可得 1 枚花笺，每七日共忆可得 2 枚并增加好感。精进信物优先消耗 2 枚花笺，不足时花费 3 勋章。每精进两级，双修加成提高 1%。'],
        ['相伴','可与道侣约会、共炼、传音。相处和仙府都能打开枕边私语，约会、传音或闲聊后也能接着读。可重选回应，不计次数，不影响好感。']
      ]]
    ],'bonds']
  ];
  const group=groups.find(([,items])=>items.some(([id])=>id===topic))||groups[0];
  const defaultTopic=([,items,preferred])=>preferred||items[0][0];
  const current=group[1].some(([id])=>id===topic)?topic:defaultTopic(group);
  const tabs=groups.map(g=>`<button data-a="guide" data-id="${defaultTopic(g)}" aria-pressed="${g===group}">${g[0]}</button>`).join('');
  const blocks=group[1].map(([id,label,rows,extra])=>
    `<details name="playGuide" data-topic="${id}"${id===current?' open':''}><summary>${label}</summary>`+
    rows.map(([title,text])=>`<p><b>${title}</b>${text}</p>`).join('')+(extra?extra():'')+'</details>').join('');
  return `<div class="guideTabs" role="group" aria-label="玩法分类">${tabs}</div><div class="guideChapters">${blocks}</div>`;
};

// The main quest is the only reward ledger. All other hints are read-only
// projections of the current character, including old saves and offline gains.
window.YunTasks=function({G,s,btn,icon,n}){
  const {X,Bonds:B,Road:R}=G,x=s.paths,b=s.bonds,m=G.missions[s.quest];
  const count=items=>items.filter(Boolean).length;
  const total=items=>items.reduce((a,v)=>a+v,0);
  const title=G.rank(s.lv),realm=G.realm(s.lv),school=G.schools[s.sect];
  const best=s.fate.apt.indexOf(Math.max(...s.fate.apt));
  const first=school&&G.schoolArts[s.sect][0];
  const teacher=`你的${G.schools[best].skill}资质最高，可先看${G.schools[best].name}的师承。首次拜师免费，五宗任选。`;
  const learn=!school?teacher:s.known[first.id]?'在已学的功法旁点「装配」。靠左的功法会优先施放。':
    `在「功法」找到${school.name}的「${first.name}」，点「免费学习」。有空位时会自动装配。`;
  const q=G.craftQuote(s,0);
  const brew=`在丹房的「基础丹药」里，点聚灵丹下的「炼一炉」。需要 ${q.herbs} 株灵草和 ${q.stones} 灵石，无需丹炉。`;
  const link=(a,label,id='')=>[a,label,id];
  const render=(action,cls='btn')=>btn(action[0],action[1],cls,action[2]);
  const explain=id=>link('guide','玩法详解',id);
  const run=G.isDungeon(s.run),battle=link('adventure','查看战斗');
  const gate=link('realms','查看九境图'),road=link('road','百日问道');
  const sect=link('sect','前往宗门'),arts=link('spells','前往功法');
  const bag=link('bag','前往行囊'),farm=link('x-go','洞府经营',1);
  const zone=i=>s.run?battle:link('zone','前往'+G.zones[i].name,i);
  function dungeonHint(i){
    const z=G.zones[i],lock=G.lock(s,i),target=zone(i);
    if(lock){
      if(s.lv<z.lv)return [`当前${title}，${z.name}在${lock}。`+
        (realm<G.realm(z.lv)?'先在九境图查看下一境所需材料。':'可在百日问道查看逐重修为和道印。'),realm<G.realm(z.lv)?gate:road];
      return [lock+'，再来挑战'+z.name+'。',zone(i-1)];
    }
    if(s.run&&!run)return ['先等当前战斗结束，再从秘境地图进入'+z.name+'。',battle];
    if(run&&s.run.z!==i)return [`你正在${G.zones[s.run.z].name}历练。想换秘境，可点战斗页左上角「撤退」，已得物品会保留。`,battle];
    if(!s.active.length){
      const tip=!school?'建议先去「宗门」拜师，免费学一门功法再战。':learn;
      return [tip+(run?'新配置从下一轮生效。':'全程自动战斗。'),target,school?arts:sect];
    }
    if(i===0)return [`击败第 ${z.mobs.length} 关的${G.beasts[z.boss]}即可通关。首杀妖兽必得装备，打不过可先去行囊一键穿戴。`,target,bag];
    const recent=G.routeStats(s,i,0);
    const intro=recent.top>=2?`普通难度有 ${recent.top} 次败在第 ${recent.stuck} 关，点路线中的头像可看招式。`:
      `普通难度即可。${G.beasts[z.boss]}第 4 回合会用「${G.tactics[i][0]}」。`;
    const tips=[
      '', '护盾挡伤，试试精进攻击功法，或战前服赤阳丹。',
      '留意禁疗，别只靠回血。筑基后能装第三门功法。',
      '召来的白骨校尉会追击两回合，先强化法袍和玉佩。',
      '白虎会反弹伤害，可带回复功法，或运转体修心法提高气血。',
      '雷印会封住治疗，可在下一轮前服用防御丹。',
      '第 20 回合起首领回血和新盾减半，第 32 回合起都停止。',
      '首领会召唤逐星鲨，战前可搭配防御丹和回复功法。',
      '首领能延长冷却并反弹伤害，可先试算配装，再调整功法顺序。',
      '雷龙会封住治疗，进入首领战时功法冷却延续。先试算普通难度。'
    ];
    return [intro+tips[i],target,explain('zones')];
  }
  function promotion(){
    if(realm===G.realms.length-1)return [`当前${title}。在百日问道查看剩余修为，升至渡劫九重即达满级。`,road];
    const next=realm+1,missing=G.requirements(s,next).filter(r=>!r.ok);
    const rank=G.rank(next*9-1),dest=G.realms[next];
    const need=missing.map(r=>{
      const left=r.goal-r.value;
      if(r.kind==='pill')return '备齐'+G.pills[r.id].name+'（还缺 '+left+' 枚）';
      if(r.kind==='stones')return '攒够灵石（还缺 '+n(left)+' 枚）';
      if(r.kind==='craft')return '再炼 '+left+' 枚丹药';
      if(r.kind==='zone')return r.label+' '+left+' 次';
      if(r.kind==='elixirs')return '备齐三种基础丹药各 '+r.goal+' 枚';
      return r.kind==='trial'?r.label:r.label+'（'+r.value+'/'+r.goal+'）';
    });
    const tip=G.atGate(s)&&G.ready(s)?rank+'修为已满。':`当前${title}，先修满${rank}。`;
    const prepare=missing.find(r=>r.page!=='trial');
    const helper=prepare?{pills:link('pills','前往丹房'),zones:link('zones','前往秘境'),bag,spells:school?arts:sect}[prepare.page]:road;
    return [tip+(need.length?'还需'+need.join('、')+'。':'材料与历练条件已齐。')+`在九境图手动突破至${dest}。`,gate,helper];
  }
  function nextStep(){
    switch(m[2]){
      case 'home':
        if(s.quest===0)return [G.ready(s)?'先在洞府升重，再点「凝神吐纳」。':'在洞府下方点「凝神吐纳」，立刻获得 '+G.breath.seconds+' 秒静修的修为。完成后回这里领灵石。',link('go','前往洞府','home'),explain('idle')];
        return promotion();
      case 'zones':return dungeonHint(m[5]);
      case 'bag':return s.bag.length||s.vault.length?
        ['在行囊点「一键穿戴」，或选一件装备单独穿上。强化等级跟着装备走，换装前可先看战力变化。',bag,explain('bag')]:
        ['再去青竹林击败妖兽获得装备。打开行囊，点「一键穿戴」。',zone(0),bag];
      case 'sect':return [teacher+'点「查看师承」后确认拜师。',sect,explain('school')];
      case 'spells':return [learn,school?arts:sect,explain('study')];
      case 'estate':{
        const cost=X.buildCost(0);
        return [`从「万象」进入洞府经营，任选一处点「建造」。初建需 ${cost} 灵石。推荐先建灵田，每 ${X.harvestMinutes} 分钟收获灵草，留给下一步炼丹。`,farm,explain('farm')];
      }
      case 'pet':{
        const egg=x.eggs.findIndex(Boolean);
        if(egg<0)return ['首次击败可结契的灵兽会得到灵卵。去青竹林找苍鬃狼王，或在灵宠页查看其他灵兽的出没地点。',zone(0),link('x-go','查看灵宠',2)];
        return [`在灵宠页选中${G.beasts[X.pets[egg].mob]}，点「孵化灵卵」。首只灵宠会自动出战，之后可用灵果或灵草培养。`,link('x-go','前往灵宠',2),explain('pets')];
      }
      case 'enhance':{
        const g=s.equip.find(Boolean)||s.bag[0]||s.vault[0];
        if(!g)return ['击败秘境妖兽获取装备，再从行囊打开装备详情。',zone(0),bag];
        const cost=G.itemForgePrice(g),iron=G.forgeIron(g);
        return [`在装备详情点「强化」。升至 +1 需要 ${cost} 灵石、${iron} 份玄铁，成功率 ${G.forgeChance(g)}%。${x.iron<iron?'玄铁不足，可在洞府建灵矿。':'强化只跟随这件装备，换装后等级仍保留。'}`,
          link('detail','查看'+G.slots[g.slot],g.id),x.iron<iron?farm:bag];
      }
      case 'style':
        return !school?[teacher,sect,explain('school')]:['进入万象的「修行流派」，任选一门心法点「运转」。剑修提升暴击，体修增加气血。切换免费，心法可与主动功法同时生效。',link('x-go','修行流派',6),explain('study')];
      case 'seal':
        return [`在百日问道的炼气篇「${R.chapters[0].name}」，找到「${R.goal(G,s,0,0).label}」并点「点亮」，永久提高气血 1%。其他章节的道印也算。`,link('roadBack','前往炼气篇',0),explain('idle')];
      case 'pair':{
        if(!school)return [teacher,sect,explain('school')];
        const sp=G.schoolArts[s.sect][1],available=G.spells.find(v=>s.known[v.id]&&!s.active.includes(v.id));
        const hint=available?`在${G.schools[available.school].name}找到已学的「${available.name}」，点「装配」。`:
          s.lv<sp.lv?`当前${title}，修至${G.rank(sp.lv)}可学「${sp.name}」。`:
          `在${school.name}学习「${sp.name}」，需 ${G.price(s,sp.id)} 灵石。`;
        return [hint+`已装配 ${s.active.length} / 2 门。前两格决定五行效果，同宗功法也可搭配。`,arts,!available&&s.lv<sp.lv?road:explain('study')];
      }
      case 'story':{
        const id=b?.people[B.bambooId]?B.bambooId:b?.people.findIndex(Boolean)??-1;
        if(id<0)return ['从仙缘录中任选一位可结识的道友，打开传记第一章。读完后点「记入传记」。',link('bonds','前往仙缘'),explain('bonds')];
        return [`打开${B.roster[id].name}的《${B.roster[id].book}》，点第一章「开启」，读完后点「记入传记」。读其他道友的第一章也可以。`,link('y-introBook','前往传记',id),explain('bonds')];
      }
      case 'tower':{
        const tower=link('x-go','前往通天塔',8);
        if(s.run)return [run?'登塔与秘境共用战斗场地。回战斗页点左上角「撤退」可立即停下，已有掉落会保留。再从万象进入通天塔。':'等当前战斗结束，再从万象进入通天塔。',battle,tower];
        return ['从万象进入通天塔，点「挑战第 1 层」。每次挑战一层，获胜可得心得、玄铁与洗髓砂，失败不消耗材料。',tower,explain('tower')];
      }
      case 'party':{
        const ready=b?.people.findIndex(p=>p?.chapter>=3&&p.points>=200)??-1;
        const team=link('y-page','前往仙盟',3);
        if(ready>=0)return [`${B.roster[ready].name}已符合条件。在「历练 → 仙盟」点「邀请道友」，任选一位挚友加入队伍。世界首领只需一位队友即可开战。`,team,explain('party')];
        const id=b?.people[B.bambooId]?B.bambooId:b?.people.findIndex(Boolean)??-1;
        if(id<0)return ['先在仙缘录结识道友。好感达到 200 并读完第三章，再到「历练 → 仙盟」邀请入队。',link('bonds','前往仙缘'),team];
        const person=b.people[id],personName=B.roster[id].name;
        const read=person.chapter<3&&!B.next(s,person);
        return [`同一位道友好感达到 200 并读完第三章后可入队。${personName}好感 ${person.points}，已读 ${person.chapter} 章。${read?'可接着读传记。':'先通过交谈或赠礼增加好感。'}`,read?link('y-introBook','继续阅读',id):link('y-profile','前往相处',id),team];
      }
      case 'boss':{
        const firstBoss=B.worldIds[0],required=B.bossLevel(firstBoss);
        if(s.lv<required)return [`到${G.rank(required)}后，带一名挚友即可免费试阵。`,gate,explain('boss')];
        if(b?.raid)return ['已有一场组队战斗。先回去续战或查看战报，再开始新的试阵。',link('y-returnFight','返回组队战'),explain('boss')];
        if(!b?.party.length)return ['先在「历练 → 仙盟」邀请一位挚友入队，再到「世界首领」点「免费试阵」。',link('y-page','前往仙盟',3),explain('party')];
        return [`点「切换首领」选${B.bosses[firstBoss][0]}，点「免费试阵」再点「开始试阵」。胜负都算，试阵不扣每日次数。正式挑战也算，开战会消耗 1 次。`,link('y-world','世界首领'),explain('boss')];
      }
      case 'promotion':{
        if(!school)return [teacher,sect,explain('school')];
        const need=X.rankCost[1],earned=x.merit[s.sect];
        const hint=earned<need?'重刷秘境，精英和首领掉落材料时可得贡献。也可捐 5 枚同种丹药换 10 贡献。':'在「宗门事务」点「晋升」，可提高攻击与静修速度。';
        return [`${school.name}贡献 ${n(earned)}，${G.rank(X.rankLevel[1])}起可花 ${need} 贡献晋升内门。`+hint,link('x-go','宗门事务',7),explain('school')];
      }
      case 'treasure':{
        const ready=X.readyTreasure(s),to=link('x-go','前往法宝',3);
        if(ready>=0){
          const job=X.treasureQuest(s,ready),when=job.goals.some(g=>g.kind==='forge')?'换装前先':'现在可';
          return [`「${job.name}」已完成。${when}去法宝页领取${X.treasures[ready][0]}。首件自动出战，战斗中会先预约。`,to,explain('treasure')];
        }
        const path=X.treasureQuest(s,0),[clear,sword]=path.goals;
        const missing=clear.done?'穿上强化至 +1 或更高的灵剑，换装前先领法宝。':`还需通关青竹林 ${clear.target-clear.value} 次。`;
        return [`可先做「${path.name}」。${missing}青竹林 ${clear.value}/${clear.target} 次，灵剑${sword.done?'已达标':'未达标'}。五件法宝任选一件，达标后手动领取。`,to,clear.done?bag:zone(0)];
      }
      case 'pills':return [brew+(x.herbs<q.herbs?'灵草不足，可在洞府经营中建灵田。':''),link('go','前往丹房','pills'),x.herbs<q.herbs?farm:explain('alchemy')];
    }
  }
  function focus(){
    const done=m&&m[3](s),next=G.missions[G.nextQuest(s)];
    const [hint,action,more]=!m?
      ['主线奖励已全部领取。还可收集道印、挑战每周变阵，或在仙缘中读完道友传记。',road,link('profile','查看成就')]:
      done?[next?'领取后继续「'+next[0]+'」 · '+next[1]+'。':'最后一步已达成，记得领取灵石。',link('claim','领取奖励',s.quest)]:
      nextStep();
    const index=Math.min(s.quest+1,G.missions.length);
    const progress=s.questCarry?'已领 '+G.paidCount(s):'主线 '+index;
    return `<div class="questTop">${btn('taskList',progress+' / '+G.missions.length+'　总览 ›','questIndex')}
      ${m?' <span>奖励 '+icon(1)+' '+n(m[4])+' 灵石</span>':'<span>全部完成</span>'}</div>
      <div class="questName">${icon(3)}<div><h4>${m?m[0]:'仙途圆满'}</h4><span>${done?'已达成 · ':''}${m?m[1]:title}</span></div></div>
      <p>${hint}</p><div class="questActions">${more?render(more):''}${render(action,'btn primary')}</div>`;
  }
  function relicLesson(){
    const id=Math.max(0,realm-1),r=X.bossRecipe(s,id);
    const goal=r.owned?`已铸成${r.gear.name}。每 ${X.oreTrade.ore} 份多余的${r.gear.ore}可换 ${X.oreTrade.sand} 份洗髓砂。`:
      `${r.gear.name}需要${B.bosses[r.boss][0]}的${r.gear.ore} ${n(r.ore)}/${r.gear.need}、${r.zone.name}的${r.core} ${n(r.count)}/${r.gear.cores}、玄铁 ${n(x.iron)}/${n(r.gear.iron)}。`;
    return ['精魄与神装',`神装 ${n(G.divineCount(s))} 件`,goal+'每处秘境每档难度首通必得一枚精魄。'+
      (s.lv<r.lv?`${G.rank(r.lv)}开启首领挑战。`:'正式战打伤首领就能攒锻材。'),link('x-bossRecipe','查看配方',id),'relic'];
  }
  function lessons(group){
    const pills=link('pills','前往丹房'),friends=link('bonds','前往仙缘');
    const people=b?.people.filter(Boolean)||[],party=b?.party.length||0;
    const bossOpen=s.lv>=B.bossLevel(B.worldIds[0]);
    const treasure=X.readyTreasure(s),equipped=count(s.equip);
    const seals=total(s.road.marks.map(mask=>mask.toString(2).replace(/0/g,'').length));
    // Title, current progress, what to do, destination and corresponding handbook entry.
    switch(group){
      case 0:return [
        ['拜师与第一门功法',school?school.name:'尚未拜师',
          school?learn:teacher+'点「查看师承」确认拜师，再到功法页免费学习。',school?arts:sect,school?'study':'school'],
        ['吐纳、升重与破境',title,
          '静修会持续积累修为。开启自动升重后，修满九重仍要在九境图手动破境。筑基前记得留一枚聚灵丹。',gate,'idle'],
        ['秘境挂机与撤退',run?G.zones[s.run.z].name:s.repeat?'连战 '+s.speed+' 倍':'单轮 '+s.speed+' 倍',
          `点「历练」进入秘境，从青竹林开始，全程自动战斗。右上角「×」回洞府继续打，左上角「撤退」立即停，已有掉落保留。想打完再停，在洞府设置关闭自动连战。切到后台按 1 倍结算，最多 ${G.CAP/3600000} 小时。`,s.run?battle:link('zones','前往秘境'),'zones'],
        ['换装与强化',`已穿 ${equipped} / ${G.slots.length} 件`,
          `先一键穿戴，再点装备强化。本境可强化至 +${R.limit(s.lv).forge}。换装不继承原装备的强化，锁定可防止误分解。`,bag,'bag'],
        ['炼丹与服丹',`炼成 ${n(s.crafted)} 枚`,
          brew+'聚灵丹补修为，清心丹加快静修，赤阳丹提高攻击。',pills,'alchemy'],
        ['换设备与备份','洞府设置',
          '本机进度跟随浏览器和网址。换设备或清理数据前，先在原网址导出存档或上传云端。想换线路，直接在设置中切换即可。',link('settings','洞府设置')]
      ];
      case 1:return [
        ['建造洞府',`已建 ${count(x.build)} / ${X.buildings.length} 处`,
          `先建灵田收灵草，灵矿出玄铁和灵石，聚灵阵提高修速。每 ${X.harvestMinutes} 分钟收成一次。建好丹炉后，可在丹房设置自动炼丹。`,farm,'farm'],
        ['孵化灵宠',total(x.eggs)?`灵卵 ${n(total(x.eggs))} 枚`:`已孵化 ${count(x.pets)} 种`,
          '首次击败苍鬃狼王可得灵卵。到万象的「灵宠」孵化，确认出战后用灵果培养，灵草也可代替。',link('x-go','查看灵宠',2),'pets'],
        ['寻宝与祭炼',treasure>=0?X.treasures[treasure][0]+'可领':`已得 ${count(x.artOwned)} / ${X.treasures.length} 件`,
          '通关青竹林三次，穿上强化至 +1 或以上的灵剑，可去领取诛仙剑。五件法宝的任务同时累计，达标后手动领取。',link('x-go','查看法宝',3),'treasure'],
        ['运转心法',x.style<0?'尚未运转':X.styles[x.style][0]+'心法',
          '拜师后在「修行流派」选一门心法运转。想提高气血可试体修，依靠灵宠协战可试御灵。切换保留精进进度。',school?link('x-go','修行流派',6):sect,'study'],
        ['功法顺序与连招',`装配 ${s.active.length} / ${G.Plans.capacity(s)} 门`,
          '每回合从左往右选第一门已冷却的功法。用 ⇄ 调序，前两格决定五行效果。点「搭配推荐」查看已学齐的组合。',school?arts:sect,'study'],
        ['宗门贡献与晋升',school?`贡献 ${n(x.merit[s.sect])}`:'尚未拜师',
          '拜师后，秘境精英和首领掉落材料时可获得贡献。也可捐丹，或用贡献兑换玄铁、心得等。部分功法需要先晋升宗门身份。',school?link('x-go','宗门事务',7):sect,'school'],
        ['灵石不够用',`持有 ${n(s.stones)} 灵石`,
          '先领主线奖励，再去坊市按十份一组出售余料。灵草要留给炼丹，玄铁要留给强化。也可在行囊分解多余装备。',link('x-go','前往坊市',10),'farm']
      ];
      case 2:return [
        ['卡在秘境怎么办',`已通 ${count(s.clears)} / ${G.zones.length} 境`,
          '在秘境路线点头像看招式，先用当前配装试算。常败于小怪时先穿齐装备，遇到首领再按招式调整功法和战丹。开战后改动下一轮生效。',s.run?battle:link('zones','前往秘境'),'zones'],
        ['点亮道印',`${seals} / ${R.chapters.length*4} 枚`,
          '在百日问道点亮已达成的道印。每章三印齐全且达到对应境界九重后，可挑战问道试炼。首胜永久提升法术威力。',road,'idle'],
        ['通天塔与每周变阵',s.clears[0]?`已过 ${x.floor} / ${X.maxFloor} 层`:'通关青竹林开启',
          '通关青竹林后，从万象逐层登塔，获取心得、玄铁等奖励。登顶后可组队挑战每周变阵，失败可以再试。',s.clears[0]?link('x-go','前往通天塔',8):zone(0),'tower'],
        ['定向炼器与淬炼',x.build[3]?'丹炉 '+x.build[3]+' 级':'尚未建丹炉',
          '缺某个部位时，建好丹炉，用已通关秘境的精魄定向炼器。失败会损耗材料。已有装备可在淬炼页洗练、铭刻和选择淬炼属性。',x.build[3]?link('x-forgeTab','定向炼器',0):farm,'forge'],
        ['山中奇遇',x.omen<0?'等待机缘':'有待办奇遇',
          `秘境历练可能触发奇遇。没有待办奇遇时，每静修 ${X.omenMinutes} 分钟也会遇到一次。可以先看两种选择，稍后再决定，连战照常继续。`,link('x-go','查看奇遇',9),'farm'],
        relicLesson(),
        ['邀请挚友组队',`队友 ${party} / 4 人`,
          '同一位道友的好感达到 200 并读完第三章，就能在「历练 → 仙盟」邀请入队。金丹后可带前两位队友游历，拜师后还可参加宗门大比。',link('y-page','前往仙盟',3),'party'],
        ['世界首领与试阵',bossOpen?`今日余 ${B.worldRemaining(s)} / ${B.worldLimit} 次`:'筑基开启',
          `筑基后先免费试阵，尽量带满四位挚友。第 8、18 轮的杀招可由两名队员同轮封招或合击打断。正式战限 ${B.worldRounds} 轮，${B.worldIds.length} 位首领每天共用 ${B.worldLimit} 次，开战即扣次。打伤本体就有锻材，攒齐后到炼器坊铸造首领神装。`,bossOpen?link('y-world','世界首领'):gate,'boss']
      ];
      case 3:return [
        ['结识道友与赠礼',`结识 ${people.length} / ${B.roster.length} 人`,
          '首通青竹林会遇见许青筠。进入仙缘录，选中道友后交谈、赠礼或游历。下方玩法详解可查每个人最喜欢的礼物和制作材料。',friends,'gifts'],
        ['传记与传书',`信箱 ${b?.mail.length||0} 封`,
          '在传记页按顺序阅读。满足好感与本章条件后可接着读，无须等到第二天。打开「传书」会清除未读提醒，附件仍需手动领取。',link('y-mail','查收传书'),'bonds'],
        ['结缘与仙府',`已结缘 ${B.visiblePartners(s).length} 人`,
          '一般需筑基、好感达到 800、读完八章、表白并互赠信物。'+(B.canRomance(s,B.bambooId)?'救出许青筠后可直接回应心意。':'')+'结缘后可去仙府相伴、约会。',link('y-page','前往仙府',2),'partner']
      ];
    }
  }
  function outline(){
    return '<ol class="questList">'+G.missions.map(([name,goal,,test,gold,z],i)=>{
      const paid=G.missionPaid(s,i),active=i===s.quest;
      const status=paid?'已领取':active?(test(s)?'待领取':'进行中'):test(s)?'已达成':'待开启';
      const note=z==null?'':G.rank(G.zones[z].lv)+' · '+G.zones[z].mobs.length+' 关';
      return `<li${active?' aria-current="step"':''}><span>${i+1}</span><div><b>${name}</b><small>${goal}${note?'<br>'+note:''}</small></div><span>${status}<small>${n(gold)} 灵石</small></span></li>`;
    }).join('')+'</ol>';
  }
  function handbook(group){
    return lessons(group).map(([label,progress,hint,to,topic])=>({
      label,progress,
      body:`<p>${hint}</p><div class="lessonActions">${topic?render(explain(topic),'link'):''}${render(to,'btn smallbtn')}</div>`
    }));
  }
  return {focus,handbook,outline};
};
