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
  site('g6','回雁驿',679,586,'gate','南岸 · 车马驿','西来矿车与南下药队都在这里换马。偏偏雨季里，驿站仅剩一间不漏水的库房。','玄天门 · 灵犀谷',{sides:[2,1]});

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
    const B=G.Bonds,X=G.X,A=G.Atlas,V=G.Voyage,day=B.bossDay(s);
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
    add('p','十境同游',s.clears[1]?'已开 '+G.zones.filter((_,i)=>V.knownZone(s,i)).length+' 境':'首通寒月洞开启','y-duo',0,hall);
    add('t','通天塔',s.paths.floor===X.maxFloor?'已登顶':'已过 '+s.paths.floor+' / '+X.maxFloor+' 层','x-go',8,hall);
    add(wild?'z'+wild.z:'z0','放虎归山',wild?G.beasts[wild.mob]+' · '+
      (wild.phase==='lost'?'战败求援':wild.phase==='away'?'外出历练':'等待回信'):'查看妖兽传书','wild',0,hall);
    add('v','洞府经营','建筑共 '+s.paths.build.reduce((a,v)=>a+v,0)+' 级','x-go',1);
    add('m','坊市','今日还可换 '+X.allowance(s).left+' 灵石','x-go',10);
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
      return {...info,tag,pets,duo:V.knownZone(s,i),cleared,lock,letter,
        active:!!s.run&&G.isDungeon(s.run)&&s.run.z===i,place:'z'+i};
    });
    return {entries,zones};
  }

  const travel={epoch,periodSeconds,restSeconds,characters};
  const api={world:'云岫界',size:[1536,1024],sites,edges,travel,atTime,outings};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.YunAtlasData=api;
})(globalThis);
