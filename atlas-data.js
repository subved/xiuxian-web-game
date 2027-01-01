/* 山河图 · 仙缘行程。仅依赖绝对时间，切换线路、读档和离线不重置人物位置。 */
(function(root){
  'use strict';

  const sites={};
  function site(id,name,x,y,type,area,txt,act,extra){
    sites[id]={id,name,x,y,type,site:area,txt,act,...extra};
  }

  // 1536 × 1024 原画坐标。城镇、山门、要道和十境入口。
  site('v','栖云村',498,500,'hamlet','白鹭江 · 南岸','林凡常在老槐树下等船。卖药人说，北边有一座城，沿江走到那里，天下事总能打听到一半。','白鹭江渡口 · 林凡故里');
  site('w','砺石城',342,405,'city','石陉道 · 矿城','进城的人鞋底带着红泥，出城的车上压着青石。西去的修城匠和北上的铸剑师都在这里换骡。','玄铁集市 · 西关石料');
  site('m','临川城',733,414,'city','白鹭江 · 河港','三条商路在此换船。天机阁收传闻，万宝阁收货单。去东海的人要先问清，船是驶往海陵，还是往南下听潮渡。','坊市 · 万宝阁与天机阁');
  site('t','望津镇',646,275,'town','北麓 · 茶马镇','从北边雪岭下来，这是第一家能喝到热茶的客栈。天晴时，可以望见东边几座废弃的观星台。','歇脚 · 查访山路');
  site('p','海陵港',1080,337,'port','江口以北 · 海港','商船从北湾出海，沿岛链去沧澜宫。港中有位老舵师，肯带人绕过南边礁群，代价是捎上一封信。','商船往来 · 列岛航线');
  site('b','霜帆埠',1150,118,'port','北湾 · 季节港','背阴处的浮冰要等到晌午才化。照雪关的矿砂由此装船，送到寒汐列岛。','雪岭运矿 · 北航线');
  site('q','栖云峰',820,595,'peak','江南 · 五宗盟地','山上盟碑只记关名，不记宗门。五宗议事才上山，寻常人赶集走的是北岸临川城。','五宗盟碑 · 栖云山路');
  site('a','青篁坞',701,710,'hamlet','竹溪 · 采药村','药篓摆在竹廊外，许青筠的青铃却挂在另一个岔口。从这里往南，过溪就是青竹林。','采药 · 仙缘旧事');
  site('u','观星台',951,155,'ruin','北原 · 仙庭遗迹','空台朝向极北，三层石阶只剩一层。风里偶尔传来玉磬声，山下的人都说这里还连着天外。','遗迹 · 飞霞台');
  site('i','雾隐屿',1451,81,'isle','寒汐列岛 · 外岛','岛上没有城郭，只有一座半沉的观星石。望星崖临海的一面，刻着司命当年记录的星位。','望星崖 · 观星石');
  site('f','沉舟礁',1205,528,'isle','外海 · 暗礁','退潮时，礁石间露出几十根桅杆。先遣船在这里留下一盏长明灯，给后来人辨认去往海眼的方向。','旧船桅 · 海上明灯');
  site('h','归墟海眼',1360,835,'eye','东海尽头 · 归墟','绕过沉舟礁，海面会忽然静下来。敖玄说，海水深处藏着一条向天上流的河。','归墟 · 龙族故地');
  site('wall','剑气长城',85,307,'wall','西境 · 七关防线','城外是无人的风蚀高原。砺石城的最后一支车队常沿悬剑峡而来。守城七关独立结算，五宗都能驰援。','金丹一重 · 首通赤焰谷');

  site('s0','青云剑宗',365,175,'sect','白锋岭 · 北麓','宗门藏在雪线下的双峰之间。剑胚从西陉来，淬剑的寒泉从照雪关来，渡江的药师则走鹤梁桥。','天工剑庐 · 修复栈道，护送剑胚',{school:0,people:['沈清霜','顾长歌'],motto:'一剑乘风，万里青云。',element:'金',color:'#375260',facility:'天工剑庐'});
  site('s1','灵犀谷',537,829,'sect','竹溪 · 隐谷','药田沿着竹溪一片片散开。灵犀谷离赤霄殿很近，送往北方的药材却要经过多座桥驿。','百草圃 · 培育药苗，护送药师',{school:1,people:['苏晚棠','江蓠'],motto:'草木有灵，生息不绝。',element:'木',color:'#2c7658',facility:'百草圃'});
  site('s2','玄天门',203,485,'sect','镇岳山 · 西陉','背靠绝壁的石堡扼住谷口。铁车在砺石城换道，北去修长城，南去补炉道。','天工堡 · 巡视关隘，修补城墙',{school:2,people:['叶红绫','秦岳'],motto:'引雷入体，山海为盾。',element:'土',color:'#916132',facility:'天工堡'});
  site('s3','沧澜宫',1317,270,'sect','寒汐列岛 · 海上山门','立在两道潮流交汇处的水宫。出海可走霜帆埠和海陵港两条航线，宫中弟子也常沿河口往来送药。','观潮台 · 绘潮汐图，接引失舟',{school:3,people:['洛凝月','谢听澜'],motto:'潮来月满，冰封万川。',element:'水',color:'#27667f',facility:'观潮台'});
  site('s4','赤霄殿',384,697,'sect','丹霞山 · 地火口','丹坊沿熔岩冷却后的地缝而建。药农翻一重山就能抵达，运矿车却得走西边的隘口。','地火炉 · 调度炉火，运送丹药',{school:4,people:['姬如焰','陆离'],motto:'一念燃灯，万里燎原。',element:'火',color:'#aa3f28',facility:'地火炉'});

  site('g0','照雪关',542,116,'gate','北岭 · 冰港矿道','关在山上，供货的商船却在北湾。青云保矿道，沧澜护霜帆埠，隔着半个北原也要谈这批铁的去向。','青云剑宗 · 沧澜宫',{sides:[0,3]});
  site('g1','听潮渡',952,504,'gate','白鹭江口 · 换船处','大船到此换成浅底药舟。傍晚潮水一涨，去海陵港的船便沿北汊溯行。','沧澜宫 · 灵犀谷',{sides:[3,1]});
  site('g2','百草津',546,677,'gate','竹溪上游 · 药桥','药谷与地火炉之间最近的渡口。药车错过晨雾后的第一班筏子，就只能绕去回雁驿。','灵犀谷 · 赤霄殿',{sides:[1,4]});
  site('g3','熔金隘',231,596,'gate','石陉道 · 炉关','隘口只有一辆车宽。西山的铁、丹坊的炭，都得从这里过。','赤霄殿 · 玄天门',{sides:[4,2]});
  site('g4','悬剑峡',217,291,'gate','西北 · 悬索栈道','一头是砺石城，一头是雪山剑庐。西支栈道通往长城，守关人不会拦下驰援的弟子。','玄天门 · 青云剑宗',{sides:[2,0]});
  site('g5','鹤梁桥',457,328,'gate','白鹭江上游 · 石拱桥','北岸的青云剑宗和南边的药商合修了这座桥。去年秋天，最后一只白鹤飞走前，把一枚玉简丢在了桥墩下。','青云剑宗 · 灵犀谷',{sides:[0,1]});
  site('g6','回雁驿',679,586,'gate','南岸 · 三宗要津','西来矿车、东行粮船与南下炉队在这里换马。灵犀谷的药棚仍接济过客，堤岸、航道和火仓则交由三宗经营。','玄天门 · 沧澜宫 · 赤霄殿',{sides:[2,3,4]});

  site('z0','青竹林',686,860,'zone','青篁坞南溪','许青筠的引路铃藏在溪畔。','炼气一重 · 初入仙途',{via:'a',num:1,meet:['许青筠'],rank:'炼气一重',approach:'Q760 777'});
  site('z1','寒月洞',117,101,'zone','冰镜湖','月影落进冰下，寒潭中藏着一枝梅花。','炼气六重 · 首通青竹林',{via:'s0',num:2,meet:['慕容雪'],rank:'炼气六重',approach:'C294 80 220 142'});
  site('z2','赤焰谷',231,744,'zone','旧炉道','循烧向山里的火痕，追到熄灭的炉心。','筑基四重 · 首通寒月洞',{via:'s4',num:3,meet:[],rank:'筑基四重',approach:'C332 713 337 752'});
  site('z3','幽冥渊',74,423,'zone','鬼门石窟','宁无心在鬼门石窟尽头引魂过桥。','金丹四重 · 首通赤焰谷',{via:'s2',num:4,meet:['宁无心'],rank:'金丹四重',approach:'Q106 503'});
  site('z4','凌霄殿',700,92,'zone','叩天阶','石阶尽头是太虚仙庭留下的旧关。','元婴五重 · 首通幽冥渊',{via:'g0',num:5,meet:[],rank:'元婴五重',approach:'Q606 50'});
  site('z5','天外天',1010,54,'zone','飞霞台','赤霞升起时，云阶接通仙庭。云梦瑶留着一张旧图。','化神六重 · 首通凌霄殿',{via:'u',num:6,meet:['云梦瑶'],rank:'化神六重',approach:'Q1004 124'});
  site('z6','大荒泽',891,916,'zone','云梦泽','苇荡里藏着一座石门，敖玄循水声找到了来路。','炼虚六重 · 首通天外天',{via:'a',num:7,meet:['敖玄'],rank:'炼虚六重',approach:'C786 766 815 904'});
  site('z7','葬星海',1457,206,'zone','望星崖','循岛外天河入海，司命在岸边清点归客。','合体六重 · 首通大荒泽',{via:'i',num:8,meet:['司命'],rank:'合体六重',approach:'Q1519 153'});
  site('z8','青丘天宫',1082,770,'zone','九灯汀','循白九璃的灯影走过九灯汀，镜后是独立的青丘。','大乘六重 · 首通葬星海',{via:'q',num:9,meet:['白九璃'],rank:'大乘六重',approach:'C932 696 970 614'});
  site('z9','太初雷狱',315,895,'zone','落雷峰','竹海南尽，群峰上空常有雷光穿云。越过落雷峰，可达渡劫之地。','渡劫五重 · 首通青丘天宫',{via:'s1',num:10,meet:[],rank:'渡劫五重',approach:'C447 803 430 923'});

  // 双向道路共用同一条曲线。秘境支路由入口的 via 与 approach 描述。
  const edges=[];
  function road(a,b,type,curve){
    edges.push({a,b,type,d:'M'+sites[a].x+' '+sites[a].y+' '+curve+' '+sites[b].x+' '+sites[b].y});
  }
  road('wall','g4','land','C112 267 188 326');
  road('g4','s0','land','C234 244 322 238');
  road('g4','w','land','C229 364 334 321');
  road('w','s2','land','Q278 474');
  road('s2','g3','land','C203 533 149 546');
  road('g3','s4','land','C247 638 349 624');
  road('g3','v','land','C332 601 434 554');
  road('w','v','land','Q386 395 441 447 T');
  road('s0','g0','land','C420 199 482 130');
  road('s0','g5','land','C428 206 370 236 441 263 Q469 282');
  road('g5','t','land','C515 291 566 333');
  road('g5','w','land','C416 352 392 384');
  road('g5','v','land','C456 403 542 411');
  road('g0','t','land','C521 194 658 171');
  road('t','u','land','C714 166 795 237 838 182 Q869 148');
  road('u','b','land','C1000 126 1096 156');
  road('t','m','land','C714 317 607 358');
  road('u','p','land','C1106 177 982 246');
  road('p','m','land','C1017 331 1037 425 927 409 Q852 365');
  road('m','g1','river','C810 489 849 434 908 475 Q935 489');
  road('p','g1','river','C1075 418 1000 392 975 438 Q948 476');
  road('m','v','river','C696 523 673 461 621 463 S538 449');
  road('v','g6','land','Q565 506 580 546 T');
  road('g6','m','land','C670 510 799 526');
  road('g6','q','land','C738 554 752 611');
  road('g6','g2','land','C635 642 594 624');
  road('g6','a','land','Q630 656');
  road('g1','q','land','Q900 579');
  road('q','a','land','C791 666 723 623');
  road('g2','s4','land','Q453 646');
  road('g2','s1','land','C496 746 574 754');
  road('g2','a','land','Q645 666');
  road('s1','a','land','C600 809 667 796');
  road('b','s3','sea','C1250 89 1248 258');
  road('p','s3','sea','C1182 382 1289 357');
  road('s3','i','sea','C1360 237 1462 196');
  road('p','f','sea','C1112 457 1196 430');
  road('g1','f','sea','C995 576 1095 568 1142 532 Q1163 527');
  road('f','h','sea','C1333 549 1471 707');

  const epoch='2026-01-01T06:00:00+08:00';
  const epochMs=Date.parse(epoch);
  const periodSeconds=12*3600,restSeconds=11*3600;
  const periodMs=periodSeconds*1000,restMs=restSeconds*1000;

  // 各自的起始站和错峰顺序固定。沿途可折返，同一站往返所做的事也可以不同。
  const characters=[];
  function person(id,name,sect,title,book,goal,first,phase,stops){
    const offsetSeconds=first*periodSeconds+Math.round(phase*periodSeconds/21);
    const itinerary=stops.map(([place,action])=>({place,action}));
    characters.push({id,name,sect,title,book,goal,offsetSeconds,itinerary});
  }
  person(0,'沈清霜','青云剑宗','大师姐','剑心有雪','查清师父断剑之谜',2,0,[
    ['s0','整理断剑残片'],['z1','在冰镜湖畔试剑'],
    ['s0','翻阅师父的剑谱'],['g0','查访运剑的旧商队'],
    ['z4','追寻石阶上的剑痕'],['g0','将拓片封入剑匣']
  ]);
  person(1,'顾长歌','青云剑宗','剑痴','人间一剑','找回失散的戏班',0,8,[
    ['s0','陪师弟练剑'],['g4','替戏班探查栈道'],
    ['w','向茶馆打听旧戏班'],['v','在槐树下给孩子演剑'],
    ['g5','认桥上戏旗的纹样']
  ]);
  person(2,'苏晚棠','灵犀谷','医修','谷雨回春','找出山村沉睡病的源头',4,16,[
    ['s1','煎制醒神汤'],['a','问诊采药人'],
    ['z0','采竹露配药'],['a','替病人分装药包'],
    ['g6','查问过路病患'],['v','为熟睡的村民把脉'],
    ['g6','记录山村病案'],['g2','给药舟交接药箱']
  ]);
  person(3,'江蓠','灵犀谷','丹师','药有三分','替蒙冤的毒师正名',6,3,[
    ['s1','对照药草图谱'],['g2','验一批送往丹坊的鲜药'],
    ['s4','核查旧丹方的剂量'],['g2','等候药农送来样本'],
    ['a','打听旧日毒师的下落'],['z6','辨认泽畔的毒苇'],
    ['a','封存药样']
  ]);
  person(4,'叶红绫','玄天门','武修','一桥两岸','让封桥两岸重归往来',4,11,[
    ['s2','试新铸的桥索'],['w','向石匠借绞盘'],
    ['g5','查验裂开的桥墩'],['v','送行人平安过河'],
    ['g3','催运桥梁铁件']
  ]);
  person(5,'秦岳','玄天门','真传弟子','山门无名','为失踪的守关人立碑',1,19,[
    ['s2','抄录守关人的名册'],['w','取回刻碑用的青石'],
    ['g4','修补山道护栏'],['wall','寻访退下来的老兵'],
    ['g4','在崖壁核对旧刻名'],['w','托匠人在碑上补字']
  ]);
  person(6,'洛凝月','沧澜宫','圣女','冰下旧音','唤醒冰河下的钟声',0,6,[
    ['s3','侧耳辨听潮钟'],['b','取回北湾的冰样'],
    ['u','比对旧日星位'],['t','向茶商打听冰河'],
    ['g0','追查雪岭钟声'],['t','记下钟声时辰'],
    ['u','在台前校准钟律'],['b','静候北湾回潮']
  ]);
  person(7,'谢听澜','沧澜宫','阵师','百川归处','重画被抹去的水路',3,14,[
    ['s3','核对航海图'],['p','询问渔户失落的航道'],
    ['g1','在水门边测量水位'],['f','寻找礁石上的旧标'],
    ['p','把新海图交给舵师']
  ]);
  person(8,'姬如焰','赤霄殿','少主','余烬生花','找回赤霄殿的圣火',1,1,[
    ['s4','查看炉心的余火'],['z2','寻找圣火留下的火纹'],
    ['s4','送回一盏火种'],['g3','检查熔岩走向'],
    ['v','替村民点燃窑炉'],['g6','问驿卒借耐火陶罐'],
    ['g2','为药车烘干木轮']
  ]);
  person(9,'陆离','赤霄殿','炼器师','凡铁成器','铸一件不伤人的神器',5,9,[
    ['s4','拆看旧炉膛'],['g3','挑耐火石'],
    ['s2','请教石堡机关'],['w','试制不伤手的农具'],
    ['v','给稻农修水车'],['g3','带上样品回炉']
  ]);
  person(10,'白九璃','青丘','狐族公主','渡口狐灯','化解人狐百年误会',0,17,[
    ['z8','整理青丘旧信'],['q','在石阶下挂狐灯'],
    ['g1','给迷航的船点灯'],['m','拜访渡口的说书人'],
    ['g6','给驿卒捎一封信'],['q','在盟碑下等青丘来客']
  ]);
  person(11,'宁无心','幽冥教','圣女','百盏无名灯','替魔门亡者讨回姓名',1,4,[
    ['z3','给无名亡者添灯油'],['s2','比对旧宗卷的姓氏'],
    ['w','寻访刻碑人'],['g4','照亮崖边的旧路'],
    ['wall','读无名守军的残碑'],['g4','收起风中将熄的灯'],
    ['w','递送新抄的名单'],['s2','向门中执事求证']
  ]);
  person(12,'花知意','万宝阁','掌柜','无价之物','夺回父亲留下的旧账册',4,12,[
    ['m','对照父亲的旧账页'],['p','查找二十年前的货号'],
    ['g1','向船主讨一张旧票'],['m','盘点万宝阁新货'],
    ['v','登门付清去年谷款'],['g5','查看桥头货栈的印记'],
    ['t','问茶商一桩陈年旧账']
  ]);
  person(13,'云梦瑶','太虚仙庭','失忆仙人','云外之梦','找回被封存的仙庭记忆',3,20,[
    ['z5','追寻梦里的仙庭钟声'],['u','辨认残缺的星纹'],
    ['t','听旅人讲北原旧事'],['g0','追寻云上的来客'],
    ['z4','试着唤回守门人的名字'],['g0','记下熟悉的石阶数'],
    ['t','画下记忆里的宫殿'],['u','守候飞霞照上石台']
  ]);
  person(14,'慕容雪','慕容氏','世家传人','雪落故园','重开慕容家的门庭',4,7,[
    ['z1','采湖畔旧园的寒梅'],['s0','查阅慕容氏旧帖'],
    ['g5','寻访旧府的木匠'],['t','寄出重开门庭的请帖'],
    ['g0','为归客探看雪路'],['s0','归还借阅的家谱']
  ]);
  person(15,'墨无涯','幽冥教','少主','弃旗之人','找出边城开门的叛徒',5,15,[
    ['z3','追查旧关令的去向'],['s2','核验当年换防令'],
    ['w','比对开城者的行踪'],['g4','查看断索上的刀痕'],
    ['wall','寻找边城密道'],['g4','复核巡更的时辰'],
    ['w','追问当年的驿马去处'],['s2','翻查门房记录']
  ]);
  person(16,'萧无尘','江湖','云游散修','空舟寻师','寻访失踪多年的摆渡师父',0,2,[
    ['v','在老渡口等一叶空舟'],['m','打听老师父的旧船'],
    ['g1','向渡工学一支船歌'],['f','查找当年的系船桩'],
    ['p','寻访退隐的老舵师'],['m','帮船家补好木桨']
  ]);
  person(17,'司命','天机阁','观星使','星轨之外','改写星盘预示的灾劫',7,10,[
    ['u','校正观星盘'],['b','看北海星落的方向'],
    ['s3','借阅旧潮汐表'],['i','在望星崖布置星尺'],
    ['z7','描下偏离轨迹的星辰'],['i','守候最后一颗晨星'],
    ['s3','把星历交给观潮弟子'],['p','为远航船队推算晴夜']
  ]);
  person(18,'敖玄','归墟','龙族遗裔','海眼归潮','让枯竭的龙脉重现潮汐',6,18,[
    ['h','探寻海眼中的龙脉'],['f','查验海底的断裂处'],
    ['g1','沿江口追寻潮流'],['q','听山腹中的水声'],
    ['a','询问苇荡的水位'],['z6','疏通泽底的泉眼'],
    ['a','观察溪水回流'],['q','查看山泉水色'],
    ['g1','等江潮回转'],['f','检查潮汐刻痕']
  ]);
  person(19,'林凡','栖云村','散修','一粟问天','让凡土种出灵稻',3,5,[
    ['v','照料新种的灵稻'],['g6','给过路人送米饼'],
    ['a','向药农请教育苗'],['s1','请人辨认稻叶的病斑'],
    ['g2','取回晒干的稻种'],['g6','给驿马添一把稻草']
  ]);
  person(20,'许青筠','青篁坞','引路使','竹里有归人','为每一个迷途的人画出归路',6,13,[
    ['a','校对手绘的引路图'],['z0','在岔路口挂青铃'],
    ['a','送迷路的小药童回家'],['s1','给采药人分发路签'],
    ['z9','记录雷雨时的避险路'],['s1','补画山谷小径'],
    ['a','试走新标出的溪路'],['g6','捎来一张新的山道图']
  ]);

  // 每段 11 小时停留、1 小时在途。用整数毫秒决定站点和状态，倒计时才向上取整。
  function atTime(p,ms=Date.now()){
    const elapsed=ms-epochMs+p.offsetSeconds*1000;
    const slot=Math.floor(elapsed/periodMs),within=elapsed-slot*periodMs;
    const n=p.itinerary.length,i=((slot%n)+n)%n;
    const current=p.itinerary[i],next=p.itinerary[(i+1)%n];
    const going=within>=restMs;
    return {
      id:p.id,p,i,here:current.place,to:next.place,action:current.action,next:next.action,going,
      progress:going?(within-restMs)/(periodMs-restMs):0,
      remain:Math.ceil(((going?periodMs:restMs)-within)/1000)
    };
  }

  // Only read existing counters. Visiting the map must never seed a ledger, collect or spend.
  function outings(G,s){
    const B=G.Bonds,X=G.X,A=G.Atlas,day=B.bossDay(s);
    const party=s.bonds?.party??[],raid=s.bonds?.raid,family=B.raidFor(raid)?.family;
    const battle=raid?.status?'查看战报':'继续战斗';
    const hunt=s.bonds?.hunts?.day===day?s.bonds.hunts:null;
    const star=B.stars[family==='star'?raid.target:B.huntId(day)].name;
    const wall=B.wallInfo(s,G),gate=B.wallGates[wall.gate];
    const wild=G.Wild.read(s).active;
    const entries=[];
    const add=(place,name,hint,action,id=0,group='百业')=>entries.push({place,name,hint,action,id,group});
    const hall='历练';
    add('q','仙盟组队','出战 '+(party.length+1)+' / '+B.raidFormat.max+' 人','y-page',3,hall);
    add('h','世界首领',family==='world'?battle:s.lv<B.bossLevel(B.worldIds[0])?'筑基期开启':
      '今日剩 '+B.worldRemaining(s)+' / '+B.worldLimit+' 次','y-world',0,hall);
    add('u','七宿悬赏',star+' · '+(family==='star'?battle:s.lv<9?'筑基期开启':
      hunt?.best>=.5?'宝匣已领':hunt?.best?'最高 '+Math.floor(hunt.best*100)+'%':'今日未战'),'y-starHunt',8,hall);
    add('wall','剑气长城',wall.running?'守城中 · 第 '+(wall.step+1)+' 轮':wall.pending?'查看战报':
      wall.locked||gate+' · '+(wall.moon?'本周已守成':'本周待守'),'y-page',10,hall);
    add('t','通天塔',s.paths.floor===X.maxFloor?'已登顶':'已过 '+s.paths.floor+' / '+X.maxFloor+' 层','x-go',8,hall);
    add(wild?'z'+wild.z:'z0','放虎归山',wild?G.beasts[wild.mob]+' · '+
      (wild.phase==='lost'?'战败求援':wild.phase==='away'?'外出历练':'等待回信'):'查看妖兽传书','wild',0,hall);
    add('v','洞府经营','建筑共 '+s.paths.build.reduce((a,v)=>a+v,0)+' 级','x-go',1);
    add('m','坊市','今日还可换 '+X.allowance(s).left+' 灵石','x-go',10);
    const rocks=X.quarry.status(s);
    add('m','赌石坊',rocks.pending?'继续开石':rocks.realm?'听石辨脉':'筑基期开放','x-go',12);
    add('w','炼器坊','玄铁 '+s.paths.iron,'x-forgeTab',0);
    add('a','丹房','灵草 '+s.paths.herbs,'pills');
    add('b','法宝',X.readyTreasure(s)>=0?'有法宝待领取':'寻宝与培养','x-go',3);
    add('f','灵宠','已结契 '+s.paths.pets.filter(Boolean).length+' 只','x-go',2);
    for(const [i,c] of G.schools.entries()){
      const current=s.sect===i;
      const notes=current?X.ranks[s.paths.rank[i]]+' · 贡献 '+s.paths.merit[i]:
        c.skill+'资质 '+s.fate.apt[i]+' · 已学 '+G.schoolArts[i].filter(sp=>s.known[sp.id]).length+'/5';
      add('s'+i,current?'本门功法':s.sect<0?'查看师承':'查看与转宗',notes,'school',i,'仙门');
      if(current)add('s'+i,'宗门事务',notes,'x-go',7,'本门');
    }
    const zones=G.zones.map((zone,i)=>{
      const info=A.survey(s,i),cleared=!!s.clears[i],lock=G.lock(s,i,0);
      const letter=wild?.z===i&&wild.phase!=='away';
      const tag=info.reward?'待领':letter?'传书':!cleared&&!lock?'未通':info.fast?'双倍':
        info.event?'异象':info.ready&&!info.claimed?'隐首':'';
      const pets=X.pets.filter(p=>p.z===i).map(p=>G.beasts[p.mob]);
      return {...info,tag,pets,cleared,lock,letter,
        active:!!s.run&&G.isDungeon(s.run)&&s.run.z===i,place:'z'+i};
    });
    return {entries,zones};
  }

  // Keep stories and old relay letters out of the opening bundle and worker.
  const tales=[
    {"i":0,"j":13,"title":"冰下第二声","intro":"雪水灌入矿道，守关人听见冰层下传来两声剑鸣。沈清霜认出了第一声，云梦瑶却说，第二声是有人在叩门。","goal":"重游寒月洞并通关",ways:[
      ["送剑胚", "把旧铁送往剑庐。", "青云在雪线上架起索车。沈清霜辨出师父打过的剑记，却没能带走冰下的门环。", 4, "谁收了没有落款的剑胚"],
      ["保冰港", "先凿开通向霜帆埠的水道。", "冰船捞起一枚无舌铜铃。洛凝月来信说，铃响的那一刻，埠头所有缆绳都松了。", 1, "一船不肯靠岸的钟声"],
      ["听回音", "两岸各留一人，隔冰对敲。", "雪夜添了两盏对望的灯。云梦瑶把回声记成一行曲谱，留给南下的戏班。", 5, "玉简里的第三折"]
    ]},
    {"i":7,"j":16,"title":"空船夜归","intro":"一条空船挂着早已停用的师门灯号。谢听澜认出旧航线，萧无尘认出师父系缆绳的手法。潮水只够再走一趟。","goal":"回复放虎归山的传书",ways:[
      ["引船出海", "让沧澜领航，追查逆流。", "渡口升起蓝灯，船底的盐印连成了半张北航图。药箱晚一日到港，药师已托人报平安。", 0, "北航图上缺掉的港口"],
      ["先渡药师", "把最后一班船让给药队。", "渡头搭起避雨棚。病人带来的半片旧船票，背面写着摆渡人的乳名。", 2, "认票不认人的药铺"],
      ["分灯引渡", "一盏灯留岸，一盏灯随船。", "两岸的灯隔水相望。萧无尘没等到师父，却学会了师父从未教过的回港暗号。", 6, "驿墙上新画的船灯"]
    ]},
    {"i":2,"j":3,"title":"醒来的那一村","intro":"同一帖药，河东的孩子醒了，河西的药师却睡着了。苏晚棠要逆溪寻源，江蓠要查昨夜送来的两包炉灰。","goal":"成功炼成丹药",ways:[
      ["上游取样", "药船先送灵犀谷的人上山。", "溪边立起辨草木牌。苏晚棠发现孩子们喝的水都来自废驿旁的一口井。", 6, "井绳上系着谁的药牌"],
      ["封炉验灰", "请赤霄殿重烧当夜的炉灰。", "赤色封条贴上炉房。江蓠验出两包灰只差一种矿砂，药方上的罪名有了转机。", 3, "来自西山的第三只药罐"],
      ["留两张方", "一半药材救人，一半留给复验。", "津头多了一张摆满小碗的长桌。两个孩子把自己醒来的时辰写在碗底。", 5, "桥两头的时辰为何不同"]
    ]},
    {"i":4,"j":9,"title":"一炉两用","intro":"独轮车只剩一副铁轴。叶红绫接到了补城墙的急单，陆离带着一张不曾杀过人的机关图。雨要下了。","goal":"成功打造装备",ways:[
      ["保炉火", "将车轴改成地火炉的转轮。", "隘口亮起连夜不灭的炉灯。陆离铸出一只能把炉灰筛净的铜雀，铜雀衔回一截药签。", 2, "炉灰里没有烧尽的字"],
      ["先护城", "把铁轴送往天工堡卷扬石料。", "山口架起吊索。叶红绫发现每块送到长城的石砖，都刻着同一个失踪匠人的名字。", 4, "没人来领的一份工钱"],
      ["架索道", "两宗各出一队，先把绳索架起来。", "铁轴变成公用绞盘。两岸第一次可以互送半成品，陆离把图纸钉在了过路人伸手够得到的地方。", 6, "绞盘图上多出来的半圈"]
    ]},
    {"i":5,"j":11,"title":"无名碑","intro":"长城外运来一车残碑。秦岳想给失踪的守关人立碑，宁无心却在碑背认出了被刮去的魔门姓名。今夜，栈道只能承受两趟车。","goal":"完成正式守城，胜负均可",ways:[
      ["先筑城", "两车石料都送往玄天门。", "峡口竖起点名碑。新兵报到时会念出七个旧名字。背面的刻痕被拓在布上，暂由秦岳保管。", 3, "石碑为何出自同一座炉"],
      ["护送拓本", "由青云弟子护送两车碑文过峡。", "栈道边挂起风铃。顾长歌从拓本上认出一行戏班暗号，宁无心第一次主动问起那支旧曲。", 5, "戏班当夜替谁报了名"],
      ["两面留名", "石料交守军，拓本交剑宗。", "两面碑立在峡口。白日照见守关人，月下照见另一列名字。第二天，有人偷偷放了一双新鞋。", 6, "寄鞋的人只留下一个姓"]
    ]},
    {"i":1,"j":12,"title":"桥下第三折","intro":"桥墩下的玉简里压着一张戏单，背面是三年前的药材账。顾长歌想把残戏唱完，花知意认出了父亲的落款。","goal":"随行触发一次正式远征",ways:[
      ["修剑索", "先接通北岸索道，送戏班过去。", "白鹤重新停在桥索上。唱到第三折时，台下有人把一枚旧关印留在了凳子上。", 0, "押送剑胚的无名戏子"],
      ["查药账", "请灵犀谷逐户核对收药人。", "南岸挂出旧账。花知意第一次看见，那笔亏空签了整整一村人的手印。", 2, "当年那船药到底给了谁"],
      ["搭戏台", "桥两头各搭半座戏台。", "两岸观众终于把同一出戏听完。顾长歌发现结尾的船歌还少一行。", 1, "摆渡人接唱的最后一句"]
    ]},
    {"i":19,"j":20,"title":"一间干仓","intro":"暴雨淹到门槛。林凡守着下一季的稻种，许青筠从药棚背来一卷湿透的路引。堤边有船，屋后有炉，两车该往哪里去？","goal":"重游青竹林并通关",ways:[
      ["先固堤", "请玄天门先护仓墙，把种粮送上房梁。", "驿站外多了半圈石堤。水退后，林凡在石缝中发现一枚刻字的旧钉。", 3, "修堤的钉子来自哪座炉"],
      ["开水运", "请沧澜宫沿旧河槽开一条粮道。", "许青筠把路引铺在船头，朱笔一弯，岸上失踪的那班脚夫竟在隔水的树梢上。末船回来时，船尾挂着一盏旧灯。", 1, "末船的灯号与空船相同"],
      ["筑火仓", "请赤霄殿垫高仓底，埋入三道暖烟管。", "林凡一把把试干湿。待到谷壳松响，墙缝里却飘出一丝药香。炉底有张揉皱的方子，末行写着一个村名。", 2, "药方随哪袋谷种进了火仓"],
      ["拆门作筏", "玄天门卸下仓门作筏，沧澜宫领人渡河。", "一筏接种粮，一筏接乡亲。清点时多出一扇仓门，门后画着北岸戏班渡河的水路。许青筠认出，那是失踪班主的笔迹。", 5, "班主为何把渡口画在桥下"],
      ["引火入堤", "玄天门砌空心砖，赤霄殿沿堤引入炉火。", "水面一缕缕升起白雾。许青筠把湿路引贴上热砖，纸背竟印出一排窑工的姓名，其中一人的名字在城门前也出现过。", 4, "纸背的名字该刻在碑的哪一面"],
      ["载炉夜渡", "沧澜宫备平底船，赤霄殿在船头安一只小炉。", "林凡给过河的人一人分了一捧热米。最后上船的老者没吃，往火里添了一枚永远烧不完的灯芯。", 3, "炉中灯芯为何不灭"]
    ]}
  ];
  const oldWays=[tales[6].ways[0],
    ["先引路", "借灵犀谷药棚晾路引，循图接回药队。", "沿路挂起防水油纸。许青筠画的最后一条路，恰好绕过了藏着病源的水井。", 2, "被重新画过的井边小路"],
    ["拆门作筏", "门板载种，路引贴在筏头。", "路旁系上八个草结。村民循结回家，最小的孩子把第九个系在去北岸的桥上。", 5, "那只草结是谁教的"]
  ];
  const way=o=>o.gate===6&&o.route>=6?oldWays[o.route-5]:tales[o.gate].ways[o.route];
  const letters=[
'剑庐把两地的残铁并在一处，铸出一排大小不同的风铃。顾长歌说，把最小的那只留在山口，走散的孩子一听就知道往哪儿走。',
'苏晚棠带回两封病历。原来两位从不相识的病人都在暴雨之夜，替别人守过同一座药棚。谷口新添一间常年亮灯的义诊堂。',
'秦岳循着炉号找到一处小窑。失踪的石匠还活着，这些年一直替无人认领的守军刻碑。他把凿子交给你，说「头一回，有人来问我的名字。」天工堡添了一张空着的工案。',
'洛凝月把冰下的钟声和渡船的灯号合在一起。两处关口从此知道，北湾落雪的时候，南边要留一盏灯给最后一班船。',
'陆离和江蓠把两处关口收来的炉灰撒进同一炉火。灰里浮出药方的暗记，先前无人作证的一笔旧案终于有了第二个证人。',
'四份交接簿摆上栖云峰，最末一格一直空着。两地的车夫提议，往后先让驿站掌柜在这里落款。五宗第一次把山下人请进了议事堂。'
  ];
  // The other seven witnesses write independently of the two travellers.
  const conversations=[
    ['你听见了吗？第一声是剑胚遇冷。','可我敲了三下，冰下也回了三下。'],
    ['这盏灯灭了十年，怎么偏在今夜亮起来？','看看船尾的结。师父从不把绳头留在外边。'],
    ['河东的孩子已经醒了，我去上游看水。','先别倒掉炉灰。两家的灰里都有金星。'],
    ['这根轴送去长城，明早就能吊起城砖。','若肯借我一晚，明早它能吊起两块。'],
    ['这七个名字，我想刻在进城就能看见的地方。','那背面的呢？他们也是死在这里的。'],
    ['这出戏我会唱，唯独不记得第三折。','第三折在背面。我爹拿它记了三年的药账。'],
    ['稻种受了潮，明春整村就得挨饿。','路引要是湿了，今晚就有人回不了家。']
  ];
  const witness=[
    [6,'我在冰港又听了一遍。第二声停了半拍，像在等人回答。','冰面下的铁环被人擦亮了半边。','两声剑鸣之间，冰下还有第三道白痕。'],
    [18,'退潮时我看清了，锚绳绕了两圈。那是教徒弟认路的结。','船尾有人用炭画了一道回潮线。','灯影向岸边拐了一下，水下还有船。'],
    [8,'我让人把药炉一座座熄了。最后一把灰，怎么吹都不凉。','河西送来两只药碗，右边那只尚有余温。','同一双手写的两张方子，最后一味却不同。'],
    [10,'山里的狐狸说，绳索底下有人叫木匠的名字。','轮轴内侧刻着两排细小的齿痕。','匠人记号被油烟盖住了，清洗后仍可辨。'],
    [15,'城门簿上只有六个人，今夜巡城的脚印却有七双。','残碑背面还有刻痕。军中名册里找不到这一行。','石缝里夹着一张旧鞋样，针脚和守军的不同。'],
    [14,'你看账页上的朱印。那是我家祖母在桥南办义学时用的。','桥梁下的旧印泥被雨水化开了。','有人把第三折最后一行改成了渡口的船号。'],
    [17,'我拿星盘照过这张路引。山洪到来前，已有一人沿此路逆行。','干仓门上留着一行用谷壳拼成的箭头。','驿卒说大水来时，路引上又多了一笔。']
  ];
  // Test the exact intersection of rest intervals. Short encounters leave a
  // letter for 72 hours after departure, even across a reload or an offline gap.
  function encounter(s,k,now=s.clock){
    const {i,j}=tales[k],gate='g'+k;
    if(!s.bonds?.people[i]||!s.bonds?.people[j])return 'anonymous';
    const stops=id=>{
      const p=characters[id],t=now-epochMs+p.offsetSeconds*1000;
      const last=Math.floor(t/periodMs),n=p.itinerary.length,spans=[];
      for(let slot=last;slot>=last-6;slot--){
        if(p.itinerary[(slot%n+n)%n].place!==gate)continue;
        const start=slot*periodMs-t;
        spans.push([start,start+restMs]);
      }
      return spans;
    };
    const one=stops(i),two=stops(j);
    for(const a of one)for(const b of two){
      const end=Math.min(a[1],b[1]);
      if(Math.max(a[0],b[0])<end&&end>-72*3600000)return end>0?'here':'letter';
    }
    return 'relay';
  }
  function rumor(G,s,zones){
    const slot=Math.floor((s.clock+2*3600000)/43200000),i=slot%6;
    let result;
    const moon=s.bonds?.wall?.moon;
    const day=G.Bonds.bossDay(s),wild=G.Wild.read(s).active;
    const fast=zones.find(z=>z.fast&&z.cleared);
    const hunt=s.bonds?.hunts;
    switch(i){
      case 0:result=['西陲妖潮','wall',moon?.week===G.Caravan.week(s)?
        (moon.rank>=2?'守军守住了缺口，石砖下有枚旧名牌。':'烽烟未消，撤下来的哨兵捎回一幅地形图。'):'峡西传来三声鼓响，守军托人捎来一份急报。'];break;
      case 1:result=['地脉回春',fast?.place||'g2',fast?sites[fast.place].name+'的草木向东倾斜，此时寻踪可得双倍进度。':'津头药师晒出一册草图，尚无适合双倍寻踪的条目。'];break;
      case 2:result=['古府现世','g5',s.duo?.voyages?.serial?'旧行卷里掉出残谱，桥下竟有人接唱。':'桥墩下露出一角旧戏单，账册里还藏着半句。'];break;
      case 3:result=['海眼退潮','h',G.Bonds.worldRemaining(s)<G.Bonds.worldLimit?'浪头退下，战船舷边的旧伤露了出来。':'摆渡人的航海志里夹着一张残锚拓片。'];break;
      case 4:result=['星图错位','u',G.Bonds.stars[G.Bonds.huntId(day)].name+(hunt?.day===day&&hunt.best?'已在星图留下印记，剑鸣与星位遥相呼应。':'当值。观星台的星官在旧图上圈出一处冰裂。')];break;
      case 5:result=['失路归山',wild?'z'+wild.z:'g6',wild?G.beasts[wild.mob]+'从'+sites['z'+wild.z].name+'出发，驿站记下了它的足迹。':'路引被雨打湿，驿卒请你辨认失物册里的稻穗。'];break;
    }
    return {title:result[0],place:result[1],text:result[2],next:slot%2?'06:00':'18:00'};
  }
  function recommend(C,s,view){
    const active=s.caravan?.active,last=C.recent(s),i=view.home,p=view.policies[i];
    if(active)return {gate:active.gate,route:active.route,reason:'两车已启程'};
    const gate=last?way(last)[3]:4,local=C.sides[gate].indexOf(i);
    if(!p||p.wish<0&&p.chief<0)return {gate,route:local>=0?local:gate===6?3:2,reason:last?way(last)[4]:'西陲来信，悬剑峡急需两车物资'};
    const scout=p.chief>=0&&p.chief%2===1;
    let best=null;
    for(const [k,t] of tales.entries())for(let r=0;r<t.ways.length;r++){
      const o={gate:k,route:r},lead=C.school(o)===i;
      if(p.wish>=0&&(k!==p.wish||!lead))continue;
      const after=C.preview(s,k,r).after,unseen=!(s.caravan?.ends&(1<<C.index(o)));
      const score=(scout&&unseen?200:0)+100*after.peaks[i]+50*after.markets[i]+
        12*after.counts[i]+5*after.tiers[i]+3*lead+2*unseen+Number(view.style[k]<0);
      if(best&&score<=best.score)continue;
      const reason=(p.wish>=0?'本门立愿':characters[p.chief].name+(scout?'荐访新事':'荐护商路'))+' · '+
        (after.peaks[i]?'三关鼎盛':after.tiers[i]>view.tiers[i]?C.facilities[i]+'可晋级':
        after.markets[i]?sites[C.hubs[i]].name+'可开市':unseen?'可收录新结局':'本门可据 '+after.counts[i]+' 关');
      best={...o,score,reason};
    }
    return best;
  }
  function dispatches(G,s,zones){
    const C=G.Caravan,active=s.caravan?.active,last=C.recent(s),view=C.view(s);
    const news=rumor(G,s,zones);
    const meet=tales.map((t,k)=>encounter(s,k));
    return {...recommend(C,s,view),view,news,meet,week:C.week(s),allowed:C.available(s),ends:s.caravan?.ends||0,
      minutes:active?Math.floor(active.ms/C.minute):-1,last:last?.gate,order:active&&C.index(active)};
  }

  const travel={epoch,periodSeconds,restSeconds,characters};
  const api={world:'云岫界',size:[1536,1024],sites,edges,travel,atTime,outings,tales,way,oldWays,letters,conversations,witness,rumor,encounter,dispatches};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.YunAtlasData=api;
})(globalThis);
