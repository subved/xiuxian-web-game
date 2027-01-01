/* Generated from src/bonds.ts by npm run build. */
var YunBuild = (function(exports) {
  "use strict";
  var _a;
  const currentBalance = 128;
  const usesGrowthTable = (v) => v === 121 || v === currentBalance;
  const roundedArtsVersion = (v) => v === 117 || usesGrowthTable(v);
  const gifts = ["月华兰", "朱果", "清心丹", "桃花酿", "悟道茶", "白玉簪", "残缺剑谱", "溪山图", "凤凰翎羽", "寒玉", "千年灵芝", "星砂"];
  const roles = ["剑修", "体修", "医修", "法修", "阵修", "毒修", "御灵", "魔修"];
  const strategies = ["集火首领", "先清小怪", "护卫主角", "护卫危者", "半血救援", "破盾留招", "濒危援救"];
  const places = ["竹海听雨", "寒潭泛舟", "灯市夜游", "踏雪寻梅", "观星台", "百草渡"];
  const motions = ["闭关参悟", "寻访故人", "采药归来", "宗门论剑", "外出历练", "洞府小憩", "在渡口候你", "炼丹开炉"];
  const moods = ["澄明", "欢欣", "牵挂", "振奋"];
  const levels = [0, 10, 50, 100, 200, 350, 500, 700, 800, 1e3];
  const titles = ["陌路", "相识", "熟识", "道友", "挚友", "知己", "倾心", "情投意合", "道侣", "生死相依"];
  const needs = [0, 50, 100, 200, 350, 500, 700, 800];
  const day = 864e5;
  const today = (ms) => Math.floor((ms + 288e5) / day);
  const links = [
    [0, 1, "同门竞剑", "双剑归宗", "两道剑气追击", "演武场上只剩一柄木剑。两人各执半截，背靠背接下了山外的剑雨。"],
    [2, 3, "医毒同源", "生死轮回", "全队回春并施毒", "白瓷盏里，两味相克的药竟救活了枯死的兰草。江蓠悄悄记下了方子。"],
    [6, 8, "冰火故交", "冰火两仪", "破盾并削弱敌人", "洛凝月把冰灯交还旧友。姬如焰用最小的一缕火，点亮了十年前的灯芯。"],
    [10, 11, "妖魔旧约", "魅影迷魂", "封住首领一击", "狐影与魔影同入梦境，终于替当年被困的人找齐了回家的路。"],
    [4, 5, "同门守关", "山河作盾", "全队获得护盾", "一人守桥，一人守城。天亮时两边的人都走到了彼此面前。"],
    [7, 17, "推演星河", "周天星阵", "破盾并削弱敌人", "两张图纸叠在一起，漫天星轨竟是河道的倒影。"],
    [9, 14, "失传铸艺", "雪炉迸火", "两道剑气追击", "炉底最后的冰铁开了一朵梅。失传的铸印重新落在匠人手里。"],
    [12, 19, "市井之交", "万家灯火", "全队回春并施毒", "第一袋灵稻卖出了价钱。掌柜在账上记下的却是村民的名字。"],
    [13, 18, "旧日仙庭", "浮生蜃景", "封住首领一击", "龙宫的珠光落进云梦。两人看见仙庭沉没前最后一场雪。"],
    [15, 16, "正邪故人", "归途同舟", "全队获得护盾", "两人卸下旧旗，在一条小船上护着最后一批流民渡了江。"],
    [0, 11, "正魔宿敌", "褪雪见月", "两道剑气追击", "沈清霜在魔门剑匣上认出师门暗记。宁无心第一次把后背交给了她。"],
    [2, 10, "救命之恩", "青囊白尾", "全队回春并施毒", "白狐从药篓里探出头，吐出一枚谷中失传的药种。"],
    [5, 9, "生死之交", "铁壁重铸", "全队获得护盾", "盾背的裂口刚好嵌入半枚铁符。他们终于找到当年失落的神炉。"]
  ];
  const linkKinds = [0, 1, 2, 3, 4, 2, 0, 1, 3, 4, 0, 1, 4];
  const data = [
    // Name, identity, sect, temperament, spiritual root, role, appearance level, favourite, liked, disliked, aptitude, skill, token, volume, goal, greeting, friend, intimate, spouse.
    ["沈清霜", "大师姐", "青云剑宗", "清冷自持", "金", 0, 0, 6, 4, 3, 96, "霜华一线", "半枚雪珏", "剑心有雪", "查清师父断剑之谜", "想学剑？先听清竹叶落地的声音。", "今日练剑，总觉得少了一个人。", "那把旧剑我已能放下。可你，放不下。", "剑收好了。今日陪我下山走走？"],
    ["顾长歌", "剑痴", "青云剑宗", "洒脱好胜", "金", 0, 1, 3, 6, 5, 91, "醉里挑灯", "旧酒葫芦", "人间一剑", "找回失散的戏班", "切磋一招？输的请喝酒。", "一人练剑只听得见风，你在才有回音。", "下回唱到相逢，我想请你坐第一排。", "葫芦里装了两盏的量，正好。"],
    ["苏晚棠", "医修", "灵犀谷", "温柔坚定", "木", 2, 0, 10, 0, 8, 95, "春回百脉", "绣兰香囊", "谷雨回春", "找出山村沉睡病的源头", "手给我。伤口结了痂，也要换药。", "药圃新开了花，特地留了一朵给你。", "我总劝人早些休息，自己却常常等你到月上。", "药炉我来看着，你再多睡一会儿。"],
    ["江蓠", "丹师", "灵犀谷", "机敏多谋", "木", 5, 4, 11, 10, 3, 93, "蚀骨青藤", "双口瓷瓶", "药有三分", "替蒙冤的毒师正名", "这盏茶没毒。你怎么反倒不敢喝了？", "同你说话，倒省了猜心的功夫。", "我藏了许多解药，唯独缺一味解相思。", "早饭在桌上，放心，没拿你试新方。"],
    ["叶红绫", "武修", "玄天门", "明快仗义", "土", 1, 2, 3, 1, 7, 86, "赤练回锋", "红绫护腕", "一桥两岸", "让封桥两岸重归往来", "来，替我数着，这一拳能打响几面鼓？", "有你盯着身后，我只管往前。", "这条红绫够长，能系住两个人。", "醒了？咱俩比比谁先跑到山顶！"],
    ["秦岳", "真传弟子", "玄天门", "沉稳重诺", "土", 1, 5, 9, 4, 5, 92, "镇关玄壁", "刻名铜牌", "山门无名", "为失踪的守关人立碑", "山路陡，走我身后。", "你记得他们的名字，我很高兴。", "守了这么多年关，头一回想早些回家。", "门闩我落好了。今夜谁都不必值守。"],
    ["洛凝月", "圣女", "沧澜宫", "寡言清醒", "水", 3, 5, 9, 0, 8, 99, "月落冰封", "冰心铃", "冰下旧音", "唤醒冰河下的钟声", "冰面会记住脚步，别踩裂纹。", "听，是冰下的鱼在撞月亮。", "若这湖年年都冻，你还来么？", "我把窗开了半扇，想同你看初雪。"],
    ["谢听澜", "阵师", "沧澜宫", "儒雅周全", "水", 4, 8, 7, 4, 3, 94, "潮汐八阵", "纸舟", "百川归处", "重画被抹去的水路", "阵眼未必在正中。且看水往哪里流。", "纸舟送走了，咱们沿江走走？", "我的图上缺一座桥，通往你住的地方。", "潮水退了，正好和你去拾贝。"],
    ["姬如焰", "少主", "赤霄殿", "骄傲热烈", "火", 3, 0, 8, 3, 9, 98, "凤火燎原", "不熄火种", "余烬生花", "找回赤霄殿的圣火", "离远点，我可不负责烧坏的衣裳。", "火候差一点，陪我再试一次。", "你来了，我的火就不乱跑了。", "今晚的灯留给你点，我等着看。"],
    ["陆离", "炼器师", "赤霄殿", "不拘小节", "火", 0, 8, 11, 8, 0, 88, "千锤破甲", "星铁小锤", "凡铁成器", "铸一件不伤人的神器", "别碰那块铁，看着黑，烫着呢。", "这把小锤轻巧，留着给你敲核桃。", "炉火灭了，你倒还站在这里。", "院里的风铃修好了，你听。"],
    ["白九璃", "狐族公主", "青丘", "俏皮重情", "木", 6, 0, 3, 1, 6, 96, "九尾惑心", "桃核扣", "渡口狐灯", "化解人狐百年误会", "尾巴不许数！先说说你带了什么点心。", "我藏了两颗桃，分你大的。", "人间的约定，过了一百年也作数吗？", "枕头下那条尾巴？那是给你暖手的。"],
    ["宁无心", "圣女", "幽冥教", "孤僻敏锐", "暗", 7, 12, 0, 7, 2, 97, "断魂夜雨", "半扇鬼面", "百盏无名灯", "替魔门亡者讨回姓名", "认得这身衣服，还敢靠近？", "我点灯时，想请你替我挡一挡风。", "只有你问过，我怕不怕黑。", "这一盏只照我们回家的路。"],
    ["花知意", "掌柜", "万宝阁", "圆融细心", "金", 4, 2, 5, 7, 6, 87, "千金散尽", "缺角算盘", "无价之物", "夺回父亲留下的旧账册", "买卖先放一边，尝尝今日新茶。", "旁人记我赚了多少，你记得我何时关门。", "这笔账，我想同你算一辈子。", "门外已挂了歇业的牌子，走吧。"],
    ["云梦瑶", "失忆仙人", "太虚仙庭", "空灵执着", "水", 2, 18, 7, 0, 11, 100, "一梦回生", "无字玉简", "云外之梦", "找回被封存的仙庭记忆", "我见过你么？也许在很久以后。", "我把今天写下来了，明日仍会记得你。", "若只能留一个梦，我想留下此刻。", "醒来第一眼就看见你，比梦还好。"],
    ["慕容雪", "世家传人", "慕容氏", "坚韧内敛", "金", 0, 9, 6, 5, 3, 90, "梅影分光", "梅纹印", "雪落故园", "重开慕容家的门庭", "这宅子多年没人住，积灰重，见谅。", "旧院的梅花开了，给你折了一枝。", "空了这么久的屋子，终于有了等候的人。", "冬衣做好了，过来让我看看袖长。"],
    ["墨无涯", "少主", "幽冥教", "冷峻克制", "暗", 7, 18, 4, 9, 0, 96, "血月孤城", "黑玉棋子", "弃旗之人", "找出边城开门的叛徒", "两军阵前，你站哪一边？", "我已撤了暗哨，不必绕路来。", "旗可以再换，同行之人我只认你。", "城头风大，换我替你拢好披风。"],
    ["萧无尘", "云游散修", "江湖", "豁达念旧", "木", 6, 0, 3, 4, 5, 81, "山风逐影", "青竹笛", "空舟寻师", "寻访失踪多年的摆渡师父", "顺路么？搭我的船不收钱。", "又到渡头了，给你留了个靠窗的座。", "走遍了山水，忽然想在一处停一停。", "船系好了，明早一起去看日出。"],
    ["司命", "观星使", "天机阁", "缜密疏朗", "星", 4, 27, 11, 7, 1, 99, "移星换斗", "缺齿星盘", "星轨之外", "改写星盘预示的灾劫", "你的命星不在这张图上。奇怪。", "有些事算不准，倒也挺好。", "今夜我不问星，只问你。", "我把明日空出来了，不管星象如何。"],
    ["敖玄", "龙族遗裔", "归墟", "骄矜守信", "水", 1, 36, 9, 8, 2, 99, "龙鳞镇海", "逆鳞", "海眼归潮", "让枯竭的龙脉重现潮汐", "水里没有路标。跟紧我。", "你若想看海，随时唤我的名。", "龙族只赠一次逆鳞，你愿意收下吗？", "听，今夜海潮也来贺我们。"],
    ["林凡", "散修", "栖云村", "朴实坚毅", "五行", 6, 0, 1, 10, 11, 63, "草木皆兵", "一穗灵稻", "一粟问天", "让凡土种出灵稻", "这田埂窄，小心脚下。", "我也能御风了！先送你一程。", "我没什么宝物，明年的第一穗稻留给你。", "粥熬好了，趁热喝吧。"],
    ["许青筠", "引路使", "青篁坞", "明快坦率", "木", 4, 0, 7, 4, 6, 92, "翠铃护阵", "一对引路铃", "竹里有归人", "为每一个迷途的人画出归路", "你循着铃声来的？我还以为，再没有人能听见了。", "山里有条近道，我只领你走。", "从你握住我手的那一刻起，我就盼着与你走得远些。", "今日不必辨方向。牵住我，无论走到哪儿都算回家。"]
  ];
  const bambooId = 20;
  const firstMeetings = [
    { zone: 0, id: bambooId, points: 800, title: "林深闻铃", clue: "循着铃声，救下被困的引路使。" },
    { zone: 1, id: 14, points: 120, title: "冰中寄梅", clue: "寒潭深处，封着一枝不该在此时开的梅花。" },
    { zone: 3, id: 11, points: 200, title: "一灯过桥", clue: "鬼将身后，有人独自守着一盏不肯过桥的灯。" },
    { zone: 5, id: 13, points: 240, title: "请替我记住", clue: "云阶上的姑娘，已向你问了三遍同一个问题。" },
    { zone: 6, id: 18, points: 300, title: "泽底听潮", clue: "玄武退去，泽底传来一阵敲门声。" },
    { zone: 7, id: 17, points: 260, title: "星盘少一人", clue: "观星使算尽归舟，岸边却还多着一双湿鞋。" },
    { zone: 8, id: 10, points: 350, title: "第九盏灯", clue: "天宫的镜子里，藏着一条通往人间渡口的路。" }
  ];
  const meetingFor = (id) => firstMeetings.find((m) => m.id === id);
  const meetingAt = (zone) => firstMeetings.find((m) => m.zone === zone);
  const roster = data.map(([name, title2, sect, temper, root, role, lv, fav, like, hate, apt, skill, token, book2, goal, ...lines2], id) => ({
    id,
    name,
    title: title2,
    sect,
    temper,
    root,
    role,
    lv,
    fav,
    like,
    hate,
    apt,
    skill,
    token,
    book: book2,
    goal,
    lines: lines2,
    female: [0, 2, 4, 6, 8, 10, 11, 12, 13, 14, bambooId].includes(id),
    age: [27, 26, 24, 30, 24, 37, 32, 29, 25, 28, 136, 33, 31, 816, 24, 36, 39, 82, 240, 23, 20][id],
    alias: ["照雪", "醉剑", "晚晴", "青瓶", "飞绫", "守岳", "寒池", "听潮", "丹霞", "星冶", "桃隐", "照夜", "金缕", "浮梦", "疏梅", "玄烬", "孤帆", "观辰", "澄海", "稻香", "翠铃"][id]
  }));
  const R = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    bambooId,
    day,
    firstMeetings,
    gifts,
    levels,
    linkKinds,
    links,
    meetingAt,
    meetingFor,
    moods,
    motions,
    needs,
    places,
    roles,
    roster,
    strategies,
    titles,
    today
  }, Symbol.toStringTag, { value: "Module" }));
  const oldTrials = [6, 15, 24];
  const previousFury = [35, 40, 45];
  const oldFury = [20, 25, 30];
  const trials = [6, 11, 15, 20, 24, 28];
  const fury = [20, 15, 25, 20, 30, 25];
  const signatureBreak = (m) => {
    var _a2, _b;
    return m.kind === 0 && ((_b = (_a2 = m.legend) == null ? void 0 : _a2.omens) == null ? void 0 : _b.version) === 135;
  };
  const modernBreak = (m) => {
    var _a2, _b;
    return signatureBreak(m) || m.kind === 0 && ((_b = (_a2 = m.legend) == null ? void 0 : _a2.omens) == null ? void 0 : _b.version) === 133;
  };
  const trialsFor = (m) => signatureBreak(m) ? trials : oldTrials;
  function rateAt(turn2, m) {
    var _a2, _b;
    if (!m || signatureBreak(m)) return (_a2 = fury[trials.findIndex((t) => t === turn2)]) != null ? _a2 : 0;
    return (_b = (modernBreak(m) ? oldFury : previousFury)[oldTrials.findIndex((t) => t === turn2)]) != null ? _b : 0;
  }
  const specs = {
    8: { name: "血月狼潮", goals: [["heals", 2], ["wards", 2]], advice: "试试带医修，或让一人护卫危者。" },
    0: { name: "万藤绞杀", goals: [["clear", 1], ["casts", 4]], advice: "分派道友先清小怪，或带冷却较短的功法。" },
    1: { name: "冰海倾覆", goals: [["hits", 4], ["casts", 3]], advice: "重视解冻和连续出手，医修治疗也能解冻。" },
    2: { name: "焚天火雨", goals: [["stop", 1], ["damage", 15]], advice: "试试定身功法，或集中输出压低本体气血。" },
    3: { name: "九幽摄魂", goals: [["heals", 3], ["stop", 1]], advice: "尝试医修与回复功法，或用封招截断攻势。" },
    4: { name: "玄岳崩天", goals: [["clear", 1], ["casts", 4]], advice: "让输出道友破盾留招，或增加施法频率。" },
    5: { name: "岁月洪流", goals: [["casts", 5], ["wards", 2]], advice: "试试阵修群盾或护卫危者，留意冻结造成的空档。" },
    6: { name: "混沌灭世", goals: [["mixed", 2], ["damage", 15]], advice: "搭配不同冷却的功法，兼顾普攻和施法，或集中爆发。" }
  };
  const breakName = (m) => m.target === 0 && !modernBreak(m) ? "万木穿心" : specs[m.target].name;
  const emptyProgress = () => ({ heals: 0, wards: 0, casts: 0, hits: 0, basics: 0, damage: 0, stop: 0, clear: 0 });
  function startWatch(m) {
    var _a2;
    const o = (_a2 = m.legend) == null ? void 0 : _a2.omens;
    if (o && m.kind === 0 && trialsFor(m).some((t) => m.turn === t - 2)) o.progress = emptyProgress();
  }
  function finishWatch(m, history, before, stop) {
    var _a2, _b;
    const p = (_b = (_a2 = m.legend) == null ? void 0 : _a2.omens) == null ? void 0 : _b.progress;
    if (!p || m.kind !== 0 || !trialsFor(m).some((t) => m.turn === t - 1 || m.turn === t - 2)) return;
    p.heals += m.team.filter((u, i) => u.healed > history[i].healed).length;
    p.wards += m.team.filter((u) => u.hp && u.guard > 0).length;
    p.stop += Number(stop);
    p.damage += m.teamDamage - before;
    p.clear = Number(m.target === 0 ? !m.minions : !m.shield);
  }
  function observeAction(m, cast, body) {
    var _a2, _b;
    const p = (_b = (_a2 = m.legend) == null ? void 0 : _a2.omens) == null ? void 0 : _b.progress;
    if (!p || trialsFor(m).some((t) => t === m.turn)) return;
    if (cast) p.casts++;
    if (body > 0) {
      p.hits++;
      if (!cast) p.basics++;
    }
  }
  const labels = {
    heals: "有效治疗",
    wards: "轮末持盾",
    casts: "施法",
    hits: "本体命中",
    damage: "本体伤害",
    stop: "封招",
    clear: "",
    mixed: "普攻命中、施法各"
  };
  function goalText(id, [k, n], value) {
    if (k === "clear") return (id === 0 ? "末轮无树根" : "末轮无盾") + (value === void 0 ? "" : value ? " ✓" : " ×");
    return labels[k] + (value === void 0 ? " " + n : value + "/" + n) + (k === "damage" ? "%" : k === "wards" || k === "heals" ? "人次" : k === "stop" ? "轮" : "次");
  }
  function progressValue(m, p, [k]) {
    if (k === "damage") return Math.floor(100 * p.damage / m.max);
    return k === "mixed" ? Math.min(p.casts, p.basics) : p[k];
  }
  function decideBreak(m, stop) {
    var _a2;
    const o = (_a2 = m.legend) == null ? void 0 : _a2.omens, idx = trialsFor(m).findIndex((t) => t === m.turn);
    if (!(o == null ? void 0 : o.progress) || m.kind !== 0 || idx < 0) return;
    const { goals } = specs[m.target];
    const a = progressValue(m, o.progress, goals[0]), b = progressValue(m, o.progress, goals[1]);
    const via = a >= goals[0][1] ? 1 : b >= goals[1][1] ? 2 : modernBreak(m) ? 0 : stop ? 3 : m.combo ? 4 : 0;
    const result = { round: m.turn, via, broken: via !== 0, lost: 0, a, b };
    o.records.push(result);
    delete o.progress;
    return result;
  }
  function observeLoss(m, u, lost, source) {
    var _a2, _b, _c;
    const o = (_a2 = m.legend) == null ? void 0 : _a2.omens;
    if (!o || !lost) return;
    const mark = { round: m.turn, slot: m.team.indexOf(u), lost, source };
    if (lost > ((_c = (_b = o.peak) == null ? void 0 : _b.lost) != null ? _c : 0)) o.peak = mark;
    if (!u.hp && !o.fall) o.fall = mark;
  }
  function omenView(m) {
    var _a2;
    const o = (_a2 = m.legend) == null ? void 0 : _a2.omens;
    if (!o) return {};
    return { omens: { ...o, records: o.records.slice(), ...o.progress && { progress: { ...o.progress } } } };
  }
  const num$1 = (n, limit, min = 0) => Number.isSafeInteger(n) && n >= min && n <= limit;
  function fields(o, keys) {
    return !!o && typeof o === "object" && !Array.isArray(o) && Object.keys(o).every((k) => keys.split(" ").includes(k));
  }
  function validOmens(m) {
    var _a2, _b;
    const o = (_a2 = m.legend) == null ? void 0 : _a2.omens;
    if (o === void 0) return true;
    const schedule = trialsFor(m);
    if (!fields(o, "version halfDue records progress peak fall miss") || !m.legend || m.rules !== 75 || m.formation !== void 0 || ![0, 4].includes(m.kind) || !Array.isArray(o.records) || o.records.length > (m.kind === 4 ? 0 : schedule.length)) return false;
    if (o.version !== void 0 && (!modernBreak(m) || m.legend.half === void 0)) return false;
    if (o.halfDue !== void 0 && (!modernBreak(m) || m.legend.half !== 0 || !num$1(o.halfDue, m.turn, 1) || m.turn - o.halfDue > 2 || ((_b = m.teamDamage) != null ? _b : 0) * 2 < m.max)) return false;
    const p = o.progress, last2 = m.team.length - 1;
    if (p !== void 0) {
      if (m.kind !== 0 || !fields(p, Object.keys(emptyProgress()).join(" ")) || !schedule.some((t) => m.turn === t - 1 || m.turn === t - 2 || m.status && m.turn === t) || ![p.heals, p.wards, p.casts, p.hits, p.basics].every((n) => num$1(n, 2 * m.team.length)) || p.basics > p.hits || !num$1(p.stop, 2) || !num$1(p.clear, 1) || !num$1(p.damage, m.teamDamage)) return false;
    }
    if (m.kind === 0 && schedule.some((t) => m.turn === t - 1 || m.turn === t - 2) && !p) return false;
    const h = o.miss;
    for (const x of [o.peak, o.fall]) if (x !== void 0 && (!fields(x, "round slot lost source") || !num$1(x.round, m.turn, 1) || !num$1(x.slot, last2) || !num$1(x.lost, m.team[x.slot].max, 1) || !num$1(x.source, 6))) return false;
    if (o.fall && (!o.peak || o.fall.lost > o.peak.lost)) return false;
    if (h !== void 0 && (m.kind !== 4 || !fields(h, "round phase aux stack slot value late down") || !num$1(h.round, m.turn, 1) || h.round % 3 !== 0 || !num$1(h.phase, 2) || !num$1(h.aux, 15) || !num$1(h.stack, 3) || !num$1(h.slot, last2, -1) || !num$1(h.value, 1e14) || typeof h.late !== "boolean" || typeof h.down !== "boolean")) return false;
    if (m.kind === 0 && o.records.length !== schedule.filter((t) => t <= m.turn).length && !(m.status && p && schedule.some((t) => t === m.turn) && o.records.length === schedule.filter((t) => t < m.turn).length)) return false;
    return o.records.every((r, i) => {
      if (!fields(r, "round via broken lost a b targets amount") || !validEffect(m, r) || r.round !== schedule[i] || r.round > m.turn || !num$1(r.via, modernBreak(m) ? 2 : 4) || r.broken !== (r.via !== 0) || !num$1(r.lost, r.broken ? 0 : m.team.reduce((n, u) => n + u.max, 0)) || !num$1(r.a, 1600) || !num$1(r.b, 1600)) return false;
      const [a, b] = specs[m.target].goals;
      return r.a >= a[1] ? r.via === 1 : r.b >= b[1] ? r.via === 2 : r.via === 0 || r.via >= 3;
    });
  }
  const effects = {
    8: "气血比例最低者额外受伤 10%",
    0: "树皇回复自身气血上限的 2%",
    1: "冰封未冻结的累计输出最高者一次，治疗可解",
    2: "先烧去每人剩余队伍护盾的 50%",
    3: "累计治疗最高者额外受伤 10%",
    4: "获得 5% 气血盾，弃甲后全队额外受伤 5%",
    5: "取消本轮结束时的 1 点气势",
    6: "攻击最高的两人各额外受伤 5%"
  };
  const specialText = (id) => {
    var _a2;
    return (_a2 = effects[id]) != null ? _a2 : "";
  };
  function topSlots(m, count, score, thawed = false) {
    return m.team.map((_, i) => i).filter((i) => m.team[i].hp && (!thawed || !m.team[i].frozen)).sort((i, j) => score(m.team[j]) - score(m.team[i]) || i - j).slice(0, count);
  }
  function prepareBreakArt(m, r) {
    switch (m.target) {
      case 8:
        r.targets = topSlots(m, 1, (u) => -u.hp / u.max);
        break;
      case 0:
        r.amount = Math.min(m.max - m.hp, Math.round(m.max * 0.02));
        m.hp += r.amount;
        break;
      case 2:
        r.amount = 0;
        for (const u of m.team) if (u.hp) {
          const burn = Math.round(u.guard * 0.5);
          u.guard -= burn;
          r.amount += burn;
        }
        break;
      case 3:
        r.targets = topSlots(m, 1, (u) => u.healed);
        break;
      case 4:
        r.amount = m.legend.phase ? 0 : Math.round(m.max * 0.05);
        m.shield += r.amount;
        break;
      case 6:
        r.targets = topSlots(m, 2, (u) => u.atk);
        break;
    }
  }
  function extraPercent(m, r, slot) {
    var _a2;
    if (m.target === 4 && r.amount === 0) return 5;
    return ((_a2 = r.targets) == null ? void 0 : _a2.includes(slot)) ? m.target === 6 ? 5 : 10 : 0;
  }
  function freezeSurvivor(m, r) {
    r.targets = topSlots(m, 1, (u) => u.dealt, true);
    if (r.targets.length) m.team[r.targets[0]].frozen = 1;
  }
  function effectText(m, r) {
    var _a2;
    if (r.broken || !signatureBreak(m)) return "";
    const names2 = (_a2 = r.targets) == null ? void 0 : _a2.map((i) => m.team[i].id < 0 ? "主角" : roster[m.team[i].id].name).join("、");
    switch (m.target) {
      case 8:
        return "追猎" + names2 + " · 额外 10%";
      case 0:
        return "树皇回复 " + r.amount + " 气血";
      case 1:
        return names2 ? "冰封" + names2 + "一次" : "无可冰封目标";
      case 2:
        return "烧去队伍护盾 " + r.amount;
      case 3:
        return "摄魂" + names2 + " · 额外 10%";
      case 4:
        return r.amount ? "玄武获得 " + r.amount + " 护盾" : "弃甲 · 全队额外 5%";
      case 5:
        return "本轮气势不增长";
      case 6:
        return "劫雷点名" + names2 + " · 额外 5%";
      default:
        return "";
    }
  }
  function validEffect(m, r) {
    const { targets: targets2, amount } = r;
    const empty = targets2 === void 0 && amount === void 0;
    if (!signatureBreak(m) || r.broken) return empty;
    switch (m.target) {
      case 0:
        return targets2 === void 0 && num$1(amount, Math.round(m.max * 0.02));
      case 2:
        return targets2 === void 0 && num$1(amount, m.team.length * 5e13);
      case 4:
        return targets2 === void 0 && (amount === 0 || amount === Math.round(m.max * 0.05));
      case 5:
        return empty;
      default:
        return amount === void 0 && Array.isArray(targets2) && targets2.length <= (m.target === 6 ? 2 : 1) && (m.target === 1 || targets2.length > 0) && new Set(targets2).size === targets2.length && targets2.every((i) => num$1(i, m.team.length - 1));
    }
  }
  const raidFormat = Object.freeze({ rules: 75, min: 2, max: 5, rounds: 30 });
  const romanceTargets = { opposite: "异性", same: "同性", any: "任意" };
  const giftKeys = ["herbs", "fruit", "pill", "stones", "herbs", "iron", "wisdom", "stones", "iron", "iron", "herbs", "wisdom"];
  const giftCost = [2, 1, 1, 30, 3, 3, 3, 50, 6, 4, 5, 4];
  const costName = { herbs: "灵草", fruit: "灵果", pill: "清心丹", stones: "灵石", iron: "玄铁", wisdom: "心得" };
  const bit = (n, i) => !!(n & 1 << i);
  function contact(s, i) {
    return {
      met: s.clock,
      points: 20,
      chapter: 0,
      choices: 0,
      side: 0,
      hidden: 0,
      likes: 0,
      sent: 0,
      acts: 0,
      visits: 0,
      talks: 0,
      travels: 0,
      age: 0,
      lv: Math.min(80, Math.max(s.lv, roster[i].lv) + i % 4),
      train: 0,
      skill: 1,
      mood: 0,
      where: 0,
      need: 0,
      partnerDays: 0,
      ending: 0,
      confess: false,
      token: false,
      gear: 0,
      style: 0
    };
  }
  const pendingArrival = 1, archivedArrival = 2;
  function legacyBalance(m) {
    var _a2;
    const book2 = (_a2 = m == null ? void 0 : m.magic) != null ? _a2 : m == null ? void 0 : m.archived;
    return !!book2 && book2.balance === void 0;
  }
  const legacyParty = (m) => {
    var _a2, _b;
    return !!m && !usesGrowthTable((_b = (_a2 = m.magic) != null ? _a2 : m.archived) == null ? void 0 : _b.balance);
  };
  function legacyOptional(m) {
    var _a2;
    const book2 = (_a2 = m == null ? void 0 : m.magic) != null ? _a2 : m == null ? void 0 : m.archived;
    return !!book2 && book2.balance !== currentBalance;
  }
  function create(s) {
    return {
      version: 2,
      day: today(s.clock),
      hours: 0,
      elapsed: 0,
      serial: 0,
      people: roster.map(() => null),
      gifts: roster.slice(0, 12).map(() => 1),
      mail: [],
      partner: -1,
      partners: [],
      party: [],
      strategy: roster.map(() => 0),
      joints: 0,
      worldDay: -1,
      expDay: -1,
      leagueDay: -1,
      raid: null,
      victories: 0,
      ores: Array(8).fill(0),
      medals: 0,
      shards: 0,
      gear: 0,
      heroArt: 0,
      heroRelic: false,
      leagueWins: 0,
      visited: 0,
      chosen: -1,
      ascend: 0,
      flying: 0,
      worldWins: 0
    };
  }
  const bonds = (s) => {
    var _a2;
    return (_a2 = s.bonds) != null ? _a2 : s.bonds = create(s);
  };
  const marriage = (b, i = b.partner) => b.partners.find((m) => m.id === i);
  function canRomance(s, i) {
    const npc = roster[i];
    if (!npc || s.sex !== "male" && s.sex !== "female") return false;
    const same = npc.female === (s.sex === "female");
    return s.romanceTarget === "any" || s.romanceTarget === (same ? "same" : "opposite");
  }
  const visiblePartners = (s) => {
    var _a2, _b;
    return (_b = (_a2 = s.bonds) == null ? void 0 : _a2.partners.filter((m) => canRomance(s, m.id))) != null ? _b : [];
  };
  function activePartner(s, i) {
    const b = s.bonds;
    if (!b) return;
    if (i !== void 0) return canRomance(s, i) ? marriage(b, i) : void 0;
    return canRomance(s, b.partner) ? marriage(b) : b.partners.find((m) => canRomance(s, m.id));
  }
  function selectPartner(s, i) {
    if (!activePartner(s, i)) return false;
    s.bonds.partner = i;
    return true;
  }
  const pledgeBonus = (m) => Math.min(10, 3 + Math.floor(m.pledge / 2));
  const canRecall = (s, m) => Math.floor((today(s.clock) - today(m.wedding)) / 7) > m.decor;
  const timeSlice = day / 24;
  function change(p, n) {
    const old = p.points;
    if (n > 0 && old + n > 800) {
      const full = Math.max(0, 800 - old);
      n = full + Math.max(1, Math.round((n - full) / 7));
    }
    return Math.max(10, Math.min(1e3, old + n)) - old;
  }
  function add(p, n) {
    const delta2 = change(p, n);
    p.points += delta2;
    return delta2;
  }
  function grade(p, lover) {
    if (!p) return 0;
    if (lover) return p.points >= 1e3 ? 9 : 8;
    return Math.min(7, p.chapter + 1, [10, 50, 100, 200, 350, 500, 700].filter((x) => p.points >= x).length);
  }
  function bonus(s) {
    let best = 0;
    if (s.bonds) {
      for (const m of s.bonds.partners) if (m.dual) best = Math.max(best, pledgeBonus(m));
    }
    return best;
  }
  function teamLevel(s, i) {
    return bonds(s).people[i].lv;
  }
  const bossDay = (s) => {
    var _a2, _b;
    return Math.max(today(s.clock), (_b = (_a2 = s.bonds) == null ? void 0 : _a2.day) != null ? _b : -1);
  };
  const worldLimit = 3;
  const worldCount = (b) => {
    var _a2;
    return b.worldDay < 0 ? 0 : (_a2 = b.worldUsed) != null ? _a2 : 1;
  };
  function worldRemaining(s) {
    const b = s.bonds;
    return worldLimit - (b && b.worldDay === bossDay(s) ? worldCount(b) : 0);
  }
  function letter(b, from, kind, stamp, gift) {
    if (b.mail.length >= 40) {
      const old = b.mail.findIndex((m) => m.claimed);
      if (old < 0) return;
      b.mail.splice(old, 1);
    }
    b.mail.unshift({ id: ++b.serial, from, kind, stamp, gift, claimed: false });
  }
  function tick(s, ms, afterSlice) {
    const b = s.bonds;
    if (!b) return;
    const date = today(s.clock);
    if (date > b.day) {
      for (const p of b.people) if (p) p.acts = 0;
      b.day = date;
    }
    const previous = b.elapsed;
    b.elapsed += ms;
    const elapsed = Math.floor(b.elapsed / timeSlice);
    b.elapsed %= timeSlice;
    if (!elapsed) {
      if (ms) afterSlice == null ? void 0 : afterSlice(ms);
      return;
    }
    const members = b.people.flatMap((p, i) => p ? [i] : []);
    for (let step = elapsed - 1; step >= 0; step--) {
      const t = ++b.hours, stamp = s.clock - b.elapsed - step * timeSlice;
      const known = members.filter((i) => b.people[i].met <= stamp);
      const duration = step === elapsed - 1 ? timeSlice - previous : timeSlice;
      if (!known.length) {
        afterSlice == null ? void 0 : afterSlice(duration);
        continue;
      }
      if (duration > 1) afterSlice == null ? void 0 : afterSlice(duration - 1);
      for (const i of known) {
        const p = b.people[i];
        p.age++;
        if (t % 3 === 0) {
          p.where = (t / 3 + i * 3) % 8;
          p.mood = (Math.floor(t / 3) + i) % 4;
        }
        if (!p.need && p.lv < 80) {
          p.train += roster[i].apt;
          const next2 = 900 + Math.floor(p.lv / 9) * 310;
          if (p.train >= next2) {
            p.train -= next2;
            if (p.lv % 9 === 8) {
              p.need = 1;
              letter(b, i, 3, stamp, 2);
            } else p.lv++;
          }
        }
        if (p.age % 24 === 0 && marriage(b, i)) p.partnerDays++;
      }
      if (t % 4 === 0) {
        const i = known[(t / 4 - 1) % known.length], p = b.people[i];
        const kind = (Math.floor((t / 4 - 1) / known.length) + i) % 8;
        if (kind === 4 && !p.need) p.need = 2;
        letter(b, i, kind === 3 ? 0 : kind, stamp, (i + t / 4) % 12);
      }
      if (t % 6 === 0) b.gifts[(t / 6 - 1) % 12]++;
      afterSlice == null ? void 0 : afterSlice(Math.min(duration, 1));
    }
    if (b.elapsed) afterSlice == null ? void 0 : afterSlice(b.elapsed);
  }
  function canMeet(s, i) {
    const n = roster[i], scene = meetingFor(i);
    return !!n && !!s.sex && (scene ? !!s.clears[scene.zone] : s.lv >= n.lv);
  }
  function meet(s, i) {
    var _a2, _b;
    const b = bonds(s), n = roster[i];
    if (!n || b.people[i] || !canMeet(s, i)) return false;
    const p = contact(s, i);
    p.points = (_b = (_a2 = meetingFor(i)) == null ? void 0 : _a2.points) != null ? _b : p.points;
    if (i === bambooId) p.mood = 1;
    b.people[i] = p;
    b.chosen = i;
    letter(b, i, 0, s.clock, n.like);
    return true;
  }
  function meetOnClear(s, zone, catchUp = false) {
    var _a2, _b, _c;
    const scene = meetingAt(zone);
    if (!scene || !s.sex || !s.clears[zone] || ((_a2 = s.bonds) == null ? void 0 : _a2.people[scene.id])) return false;
    const prior = (_c = (_b = s.bonds) == null ? void 0 : _b.chosen) != null ? _c : -1;
    if (!meet(s, scene.id)) return false;
    const b = bonds(s);
    if (scene.id === bambooId) b.bambooPending = true;
    else b.people[scene.id].arrival = catchUp ? archivedArrival : pendingArrival;
    if (prior !== -1) b.chosen = prior;
    return true;
  }
  const rescue$1 = (s) => meetOnClear(s, 0);
  function catchUpMeetings(s) {
    for (const scene of firstMeetings) meetOnClear(s, scene.zone, true);
  }
  function activeLinks(s, i, j) {
    return [i, j].every((k) => {
      const p = bonds(s).people[k];
      return p && p.points >= 200 && p.chapter >= 3;
    });
  }
  function available(s, i) {
    const cost = giftKeys[i];
    return cost === "stones" ? s.stones : cost === "pill" ? s.pills[2] : s.paths[cost];
  }
  function craft(s, i) {
    const b = bonds(s), cost = giftKeys[i], count = giftCost[i];
    if (!cost || !count || available(s, i) < count) return false;
    if (cost === "stones") s.stones -= count;
    else if (cost === "pill") s.pills[2] -= count;
    else s.paths[cost] -= count;
    b.gifts[i]++;
    return true;
  }
  function receive$1(s, id) {
    const b = bonds(s), m = b.mail.find((m2) => m2.id === id);
    if (!m || m.claimed) return false;
    m.claimed = true;
    b.gifts[m.gift]++;
    return true;
  }
  function giftValue(i, g) {
    const a = roster[i];
    return g === a.fav ? 30 : g === a.like ? 15 : g === a.hate ? -3 : 5;
  }
  function give(s, i, g) {
    const b = bonds(s), p = b.people[i];
    if (!p || bit(p.acts, 1) || !b.gifts[g]) return null;
    b.gifts[g]--;
    p.acts |= 2;
    p.likes |= 1 << g;
    p.sent |= 1 << g;
    const amount = giftValue(i, g);
    p.mood = amount < 0 ? 2 : 1;
    return add(p, amount);
  }
  const M = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    activeLinks,
    activePartner,
    add,
    archivedArrival,
    available,
    bit,
    bonds,
    bonus,
    bossDay,
    canMeet,
    canRecall,
    canRomance,
    catchUpMeetings,
    change,
    contact,
    costName,
    craft,
    create,
    giftCost,
    giftKeys,
    giftValue,
    give,
    grade,
    legacyBalance,
    legacyOptional,
    legacyParty,
    letter,
    marriage,
    meet,
    meetOnClear,
    pendingArrival,
    pledgeBonus,
    receive: receive$1,
    rescue: rescue$1,
    romanceTargets,
    selectPartner,
    teamLevel,
    tick,
    timeSlice,
    visiblePartners,
    worldCount,
    worldLimit,
    worldRemaining
  }, Symbol.toStringTag, { value: "Module" }));
  const formations = [
    { name: "玄壁阵", boss: 4, cap: 12, hint: "每三轮重铸护盾，破盾策略能提高伤害。" },
    { name: "照心阵", boss: 2, cap: 10, hint: "每次攻击反震，单次最多损失自身气血的 6%。带上护卫与医修。" },
    { name: "逆潮阵", boss: 6, cap: 8, hint: "每三轮消耗气势并回血。定身能阻止回涌。" }
  ];
  const week = (day2) => Math.floor((day2 + 3) / 7);
  const floorFor = (day2, k) => 70 + 4 * k + (week(day2) + k) % 4;
  function formationInfo(s) {
    var _a2;
    const date = bossDay(s), book2 = (_a2 = s.bonds) == null ? void 0 : _a2.towerBook;
    return formations.map((entry, i) => ({
      ...entry,
      floor: floorFor(date, i),
      turns: (book2 == null ? void 0 : book2.week) === week(date) ? book2.times[i] : 0,
      best: (book2 == null ? void 0 : book2.best[i]) || 0
    }));
  }
  function formationStats(G, day2, k, legacy = false) {
    const guard = G.X.guardian(floorFor(day2, k), true);
    const weights = legacy ? [3.05, 5.04, 4.725] : [4.1, 6.1, 5.8];
    return { max: Math.round(guard.hp * weights[k]), power: Math.round(guard.atk * (legacy ? 0.78 : 0.91)) };
  }
  function prepare(G, m, k) {
    const def = formations[k], stats = formationStats(G, m.when, k);
    m.formation = k;
    m.cap = def.cap;
    m.max = m.hp = stats.max;
    m.power = stats.power;
    if (k === 0) m.shield = Math.round(m.max * 0.14);
  }
  function finishFormation(b, m) {
    var _a2;
    const k = m.formation, stamp = week(m.when);
    if (m.status !== 1) return;
    const book2 = (_a2 = b.towerBook) != null ? _a2 : b.towerBook = { week: stamp, times: [0, 0, 0], best: [0, 0, 0], flawless: 0, allies: 0 };
    if (book2.week < stamp) {
      book2.week = stamp;
      book2.times.fill(0);
    }
    if (book2.week === stamp) book2.times[k] = Math.min(book2.times[k] || m.cap, m.turn);
    book2.best[k] = Math.min(book2.best[k] || m.cap, m.turn);
    if (!m.team.some((u) => u.hp === 0 || u.revived)) book2.flawless |= 1 << k;
    for (const u of m.team) if (u.id >= 0) book2.allies |= 1 << u.id;
  }
  const byRole = [110, 85, 95, 125, 115, 108, 103, 106];
  const byBoss = [96, 98, 105, 99, 90, 108, 100, 0, 97];
  const initiative = (id) => id < 0 ? 100 : byRole[roster[id].role];
  const bossInitiative = (target) => byBoss[target];
  function orderBySpeed(speed, ids) {
    const seats = ids.map((id, slot) => ({ slot, speed: initiative(id) }));
    seats.push({ slot: -1, speed });
    return seats.sort((a, b) => b.speed - a.speed || (a.slot < 0 ? ids.length : a.slot) - (b.slot < 0 ? ids.length : b.slot));
  }
  const ordered = (m) => {
    var _a2;
    return m.rules === 75 && ((_a2 = m.bossState) == null ? void 0 : _a2.initiative) === true;
  };
  const stars$1 = [
    { name: "心月狐", speed: 105, move: "双月镜", hint: "首领行动前、后各有一名队员出手命中本体。", advice: "剑修先手破前镜，主角后手破后镜。" },
    { name: "角木蛟", speed: 102, move: "逆鳞甲", hint: "打碎上一轮末生成的护盾，盾量为首领气血上限的 1.5%。", advice: "为输出道友设置「破盾留招」，有盾时再放专属。" },
    { name: "亢金龙", speed: 108, move: "雷印", hint: "锁定累计输出最高者。打断雷击，或让目标存活且本击扣血不超过自身上限的 15%。", advice: "可用封招打断，也可提前叠盾，保护被点名的输出。" },
    { name: "房日兔", speed: 113, move: "踏日", hint: "在它行动前，至少一名队员出手命中本体，截断奔月。", advice: "阵修 115、法修 125 都有机会抢先。" },
    { name: "氐土貉", speed: 91, move: "遁地", hint: "上一轮末出现两道地影，本轮结束前全部清除。", advice: "将高输出道友改为「先清小怪」，其余人继续集火。" },
    { name: "尾火虎", speed: 97, move: "灼心", hint: "火浪命中时有护盾吸收伤害，或本轮火浪后有队员获得有效治疗。", advice: "医修身法 95，能在虎击之后救援。提前套盾也可破招。" },
    { name: "箕水豹", speed: 103, move: "潜渊", hint: "本轮有中毒或灼烧的持续伤害打到本体，水下真身便会显形。", advice: "江蓠可施毒，姬如焰可点燃。主角也可携带灼烧功法。" }
  ];
  const huntRounds = raidFormat.rounds;
  const oldHuntRounds = 12;
  const vitality$1 = [98e3, 235e3, 645e3, 192e4, 51e5, 135e5, 37e6, 105e6];
  const attack = [200, 530, 1280, 3060, 7350, 18300, 45e3, 115e3];
  function huntStats(realm, id, cap = huntRounds) {
    const old = cap === oldHuntRounds, base = attack[realm - 1];
    const scale = id === 1 ? 0.94 : id === 4 ? 0.99 : 1;
    return {
      hp: Math.round(vitality$1[realm - 1] * (old ? 1 : 2.5) * scale),
      power: Math.round(base * (old ? 1 : 1.4)),
      def: Math.round(base * 0.72)
    };
  }
  const huntTrial = (turn2, cap = huntRounds) => turn2 > 0 && turn2 < cap && turn2 % 3 === 0;
  const huntRage = (m) => legacyBalance(m) ? 50 : 55;
  const huntPressure = (turn2, hp = 1, max = 1, m) => (turn2 >= 21 ? 50 : turn2 >= 11 ? 25 : 0) + (hp * 2 <= max ? huntRage(m) : 0);
  const huntPunish = (m, turn2) => {
    var _a2;
    return m.cap === huntRounds && m.kind === 4 && huntTrial(turn2 - 1, m.cap) && !((_a2 = m.hunt) == null ? void 0 : _a2.exposed);
  };
  function huntMove(m, turn2) {
    if (huntTrial(turn2, m.cap)) return m.legend ? starTell(m).name : stars$1[m.target].move;
    if (m.cap === huntRounds && turn2 === m.cap) return "七曜天陨";
    return huntPunish(m, turn2) ? "追击" : "";
  }
  const huntHint = (m) => m.legend ? starTell(m).hint : m.target === 1 ? "打碎上一轮末生成的护盾，盾量为首领气血上限的 " + (m.cap === oldHuntRounds ? 4 : armorRate(m) / 10) + "%。" : stars$1[m.target].hint;
  const priorities = ["身法最快", "防御最高", "攻击最高", "累计治疗最高", "身法最慢", "气血上限最高", "累计伤害最高"];
  function huntVariant(day2, id) {
    return week(day2) % 2 ? "无护卫拦截时，普攻优先追击" + priorities[id] + "的队员。" : "";
  }
  function huntTarget(m, live, fallback) {
    if (m.kind !== 4 || !huntVariant(m.when, m.target) || m.turn % 3 === 0) return fallback;
    function score(u) {
      switch (m.target) {
        case 0:
          return initiative(u.id);
        case 1:
          return u.def;
        case 2:
          return u.atk;
        case 3:
          return u.healed;
        case 4:
          return -initiative(u.id);
        case 5:
          return u.max;
        default:
          return u.dealt;
      }
    }
    return live.reduce((a, b) => score(a) >= score(b) ? a : b);
  }
  const armorRates = (m) => legacyBalance(m) ? [16, 22, 28] : [15, 20, 30];
  const armorRate = (m) => {
    var _a2, _b;
    return armorRates(m)[(_b = (_a2 = m.legend) == null ? void 0 : _a2.stack) != null ? _b : 0];
  };
  const lightningBonus = (m) => legacyParty(m) ? 32 : 30;
  const reboundPercent = (m) => legacyBalance(m) ? 1.2 : 1;
  const shield = (m) => Math.round(m.max * (m.cap === oldHuntRounds ? 0.04 : armorRate(m) / 1e3));
  const shadow = (m) => Math.round(m.max * (m.cap === oldHuntRounds ? 35e-4 : 15e-4));
  const shades = (m) => {
    var _a2, _b;
    return [2, 3, 1][(_b = (_a2 = m.legend) == null ? void 0 : _a2.phase) != null ? _b : 0];
  };
  const leader = (m) => m.team.indexOf(m.team.filter((u) => u.hp > 0).reduce((a, b) => a.dealt >= b.dealt ? a : b));
  const guide = [
    "先后手各命中一次。破镜后依次改为前后都用招式、都用普攻。失手回双月镜。",
    "",
    // See starGuide for the encounter's shield tiers.
    "锁定输出最高者，打断或存活且本击损血不超 15% 即破。每轮蓄一珠，打断雷印可减一珠。",
    "首招要抢先命中。截住后须抢先施招，失手后改在它身后用招式追击。",
    "先清两道地影。下次地影模仿本次破招轮命中本体的招式次数，最少一道、最多三道。只有一道时也可三次招式命中本体逼出。",
    "护盾吸收或火浪后有效治疗。挡住后改考治疗，救回后改考护盾，失手回灼心。",
    "首招靠毒或灼烧显形。深潜时近三轮中两轮持续伤害，且本轮后手招式命中。失手后可用两招命中破浮痕，直到持续伤害再把它逼入深潜。"
  ];
  function starGuide(id, m) {
    var _a2;
    if (id === 1) {
      const [first, second, third] = armorRates(m).map((v) => v / 10);
      return "轮末前破盾。连续击碎时，盾量从气血上限的 " + first + "% 升至 " + second + "%、" + third + "%。失手后回到 " + first + "%。";
    }
    if (id === 2) return guide[id] + "满三珠后改放天劫，威力 +" + lightningBonus(m) + "%，全队无损或打断才破。打断天劫可反噬首领 " + reboundPercent(m) + "% 气血。";
    return (_a2 = guide[id]) != null ? _a2 : "";
  }
  function validStarLegend(m) {
    var _a2, _b;
    const v = m.legend;
    if (!v || m.kind !== 4 || m.cap !== huntRounds || v.kind !== 10 + m.target || v.aux !== 0 || !Number.isInteger(v.stack) || v.stack < 0 || !Number.isInteger(v.phase) || v.phase < 0 || Object.keys(v).some((k) => !["kind", "stack", "phase", "aux", "half", "omens"].includes(k))) return false;
    if (m.turn < 3 && v.phase) return false;
    switch (m.target) {
      case 0:
      case 3:
      case 4:
      case 5:
        return v.phase <= 2 && !v.stack;
      case 1:
        return !v.phase && v.stack <= Math.min(2, (_b = (_a2 = m.hunt) == null ? void 0 : _a2.breaks) != null ? _b : 0);
      case 2:
        return !v.phase && v.stack <= Math.min(3, m.turn);
      case 6:
        return v.phase <= 2 && v.stack <= Math.min(2, m.turn % 3);
      default:
        return false;
    }
  }
  const lightning = (m) => {
    var _a2;
    return m.target === 2 && m.kind === 4 && ((_a2 = m.legend) == null ? void 0 : _a2.stack) === 3;
  };
  const starStrike = (m) => lightning(m) && huntTrial(m.turn, m.cap) ? (100 + lightningBonus(m)) / 100 : 1;
  const starRebound = (m) => {
    var _a2;
    return lightning(m) && ((_a2 = m.hunt) == null ? void 0 : _a2.mark) !== void 0 ? Math.min(m.hp, Math.round(m.max * (reboundPercent(m) / 100))) : 0;
  };
  function starTell(m) {
    var _a2;
    const { phase: p = 0, stack = 0, aux = 0 } = (_a2 = m.legend) != null ? _a2 : {};
    const hot = huntTrial(m.turn + 1, m.cap);
    function tell(name, hint, value) {
      return { name, hint, value, hot };
    }
    switch (m.target) {
      case 0: {
        const need = ["命中", "施招命中", "普攻命中"][p];
        const mask = [15, 5, 10][p];
        return tell(
          ["双月镜", "术镜", "凡镜"][p],
          "首领出手前、后各" + need + "本体一次。",
          "前镜" + (aux & mask & 3 ? "已破" : "未破") + " · 后镜" + (aux & mask & 12 ? "已破" : "未破")
        );
      }
      case 1:
        return tell(
          "逆鳞甲",
          "本轮结束前击碎护盾，溢出伤害贯穿本体。",
          "鳞甲 " + armorRate(m) / 10 + "%" + (m.shield ? " · 余盾 " + m.shield : "")
        );
      case 2:
        return tell(
          lightning(m) ? "万雷天劫" : "雷印",
          lightning(m) ? "雷击增强 " + lightningBonus(m) + "%。全队本击无损，或打断反噬首领 " + reboundPercent(m) + "% 气血。" : "锁定输出最高者。打断或让目标存活且本击损血不超 15%。",
          "雷珠 " + stack + " / 3"
        );
      case 3:
        return tell(["踏日", "逐日", "折返"][p], [
          "先于房日兔出手命中本体。",
          "先于房日兔以招式命中本体。",
          "在房日兔出手后以招式命中本体。"
        ][p], aux ? "截住" : "身法 113 · " + (p === 2 ? "追身" : "抢先"));
      case 4:
        return tell(
          ["遁地", "三影阵", "孤影"][p],
          p === 2 ? "清除孤影或三次招式命中本体。" : "本轮结束前清除所有地影。",
          "地影 ×" + shades(m) + (p === 2 ? " · 招式 " + aux + "/3" : "")
        );
      case 5:
        return tell(["灼心", "余烬", "怒扑"][p], [
          "护盾吸收火浪伤害，或火浪后有效治疗。",
          "火浪后必须有有效治疗。",
          "护盾必须实际吸收火浪伤害。"
        ][p], ["盾或治疗", "等候救援", "护盾抵挡"][p]);
      default:
        return tell(["潜渊", "深潜", "浮痕"][p], [
          "本轮毒或灼烧命中本体。",
          "近三轮至少两轮毒或灼烧命中，且本轮在它出手后以招式命中。",
          "本轮毒或灼烧命中，或两次招式命中本体。"
        ][p], p === 1 ? "水痕 " + Math.min(2, stack + aux) + " / 2" : p === 2 ? "水痕或两招" : "毒或灼烧");
    }
  }
  function validHuntFight(m) {
    var _a2;
    const h = m.hunt;
    if (m.kind !== 4) return h === void 0;
    if (!h || !Number.isInteger(m.target) || !stars$1[m.target] || !Number.isInteger(h.realm) || h.realm < 1 || h.realm > 8 || !Number.isInteger(h.breaks) || h.breaks < 0 || h.breaks > Math.min(m.cap / 3 - 1, Math.floor(m.turn / 3)) || Object.keys(h).some((key) => !["realm", "breaks", "exposed", "mark"].includes(key))) return false;
    if (!Array.isArray(m.team) || m.team.length < 2 || m.team.some((u) => !u) || m.team.reduce((n, u) => n + u.dealt, 0) !== m.teamDamage) return false;
    if (m.cap !== huntRounds && m.cap !== oldHuntRounds) return false;
    const { hp, power } = huntStats(h.realm, m.target, m.cap);
    if (m.max !== hp || m.power !== power || m.rules !== 75 || m.teamDamage !== hp - m.hp || m.moves !== void 0 || m.difficulty !== void 0 || m.drill !== void 0 || m.tally !== void 0 || m.phase !== 0 || m.bleed !== void 0 || m.formation !== void 0 || ((_a2 = m.bossState) == null ? void 0 : _a2.initiative) !== true || Object.keys(m.bossState).some((key) => key !== "initiative")) return false;
    const warning = !m.status && huntTrial(m.turn + 1, m.cap);
    if (h.exposed !== void 0 && (h.exposed !== true || !huntTrial(m.turn, m.cap) || !h.breaks || m.status)) return false;
    if (!m.status && huntTrial(m.turn, m.cap) && h.breaks === m.turn / 3 && !h.exposed) return false;
    if (m.legend !== void 0 && !validStarLegend(m)) return false;
    if (m.shield !== (warning && m.target === 1 ? shield(m) : 0) || m.minions !== (warning && m.target === 4 ? shades(m) * shadow(m) : 0)) return false;
    return warning && m.target === 2 ? m.team.some((u) => u.hp > 0) && h.mark === leader(m) : h.mark === void 0;
  }
  function starHit(m, check2, late, cast, dealt) {
    var _a2, _b;
    const v = m.legend;
    if (!v || !dealt) return;
    if (cast) check2.casts = ((_a2 = check2.casts) != null ? _a2 : 0) + 1;
    if (late && cast) check2.lateCast = true;
    if (m.target === 0) v.aux |= (late ? 4 : 1) * (cast ? 1 : 2);
    if (m.target === 3 && (!v.phase ? !late : cast && late === (v.phase === 2))) v.aux = 1;
    if (m.target === 4 && v.phase === 2) v.aux = Math.min(3, (_b = check2.casts) != null ? _b : 0);
  }
  const huntCheck = (m) => m.kind === 4 && huntTrial(m.turn, m.cap) ? {} : void 0;
  function ongoingHeroDamage(m) {
    var _a2, _b, _c;
    const kit = (_a2 = m.magic) == null ? void 0 : _a2.kit;
    return !!(((_b = m.magic) == null ? void 0 : _b.ember) || ((_c = kit == null ? void 0 : kit.wild) == null ? void 0 : _c.ember) || (kit == null ? void 0 : kit.style) === 3);
  }
  const healing = (m) => m.team.reduce((sum, u) => sum + u.healed, 0);
  function passed(m, check2) {
    var _a2, _b;
    const v = m.legend, p = (_a2 = v == null ? void 0 : v.phase) != null ? _a2 : 0;
    if (v) switch (m.target) {
      case 0:
        return p === 1 ? (v.aux & 5) === 5 : p === 2 ? (v.aux & 10) === 10 : !!(check2.early && check2.late);
      case 2:
        if (lightning(m)) return check2.stopped || check2.thunder !== void 0 && !check2.wounded;
        break;
      case 3:
        return !!v.aux;
      case 4:
        return !m.minions || p === 2 && v.aux === 3;
      case 5:
        return !!(p !== 1 && check2.shielded || p !== 2 && check2.healing !== void 0 && healing(m) > check2.healing);
      case 6:
        return p === 1 ? v.stack + (check2.dot ? 1 : 0) >= 2 && check2.lateCast : !!check2.dot || p === 2 && ((_b = check2.casts) != null ? _b : 0) >= 2;
    }
    switch (m.target) {
      case 0:
        return check2.early && check2.late;
      case 1:
        return !m.shield;
      case 2: {
        const marked = m.team[m.hunt.mark];
        return check2.stopped || check2.thunder !== void 0 && !check2.downed && marked.hp > 0 && check2.thunder * 100 <= marked.max * 15;
      }
      case 3:
        return check2.early;
      case 4:
        return !m.minions;
      case 5:
        return check2.shielded || check2.healing !== void 0 && healing(m) > check2.healing;
      case 6:
        return check2.dot;
    }
  }
  function settlePattern(m, check2, success) {
    var _a2;
    const v = m.legend;
    switch (m.target) {
      case 0:
        v.phase = success ? (v.phase + 1) % 3 : 0;
        break;
      case 1:
        v.stack = success ? Math.min(2, v.stack + 1) : 0;
        break;
      case 2:
        v.stack = lightning(m) ? 0 : check2.stopped ? Math.max(0, v.stack - 1) : Math.min(3, v.stack + 1);
        break;
      case 3:
        v.phase = success ? 1 : 2;
        break;
      case 4: {
        const casts = (_a2 = check2.casts) != null ? _a2 : 0;
        v.phase = casts <= 1 ? 2 : casts === 2 ? 0 : 1;
        break;
      }
      case 5:
        v.phase = !success ? 0 : v.phase === 1 || !check2.shielded ? 2 : 1;
        break;
      case 6:
        v.phase = success && (v.phase !== 2 || check2.dot) ? 1 : 2;
        v.stack = 0;
        break;
    }
    v.aux = 0;
  }
  function endHuntRound(m, check2, finished, log) {
    var _a2, _b, _c;
    const h = m.hunt, v = m.legend, name = v ? starTell(m).name : stars$1[m.target].move;
    delete h.exposed;
    if (v && !check2 && m.target === 6) {
      v.stack = m.turn % 3 ? Math.min(2, v.stack + v.aux) : 0;
      v.aux = 0;
    }
    if (v && !check2 && m.target === 2 && !finished && m.turn < 27 && v.stack < 3) {
      if (++v.stack === 3) log("三雷齐聚 · 下次雷印化为万雷天劫");
    }
    if (check2) {
      const success = !!passed(m, check2);
      if (!success && (v == null ? void 0 : v.omens)) {
        v.omens.miss = {
          round: m.turn,
          phase: v.phase,
          aux: v.aux,
          stack: v.stack,
          slot: (_a2 = h.mark) != null ? _a2 : -1,
          value: m.target === 1 ? m.shield : m.target === 4 ? m.minions : m.target === 6 ? Number(!!check2.dot) : (_b = check2.thunder) != null ? _b : 0,
          late: !!check2.lateCast,
          down: !!check2.downed
        };
      }
      if (success) {
        h.breaks++;
        if (!finished) h.exposed = true;
      }
      const target = h.mark === void 0 ? void 0 : m.team[h.mark];
      let detail = target && check2.thunder !== void 0 ? " · 本击损血 " + check2.thunder + "/" + target.max : "";
      if (v) {
        if (m.target === 0 || m.target === 3) detail += " · " + starTell(m).value;
        if (m.target === 1 && m.shield) detail += " · 余盾 " + m.shield;
        if (m.target === 4) {
          if (m.minions) detail += success ? " · 连招逼出孤影" : " · 地影残血 " + m.minions;
          if (!finished && m.turn < 27) detail += " · 下次地影 ×" + Math.max(1, Math.min(3, (_c = check2.casts) != null ? _c : 0));
        }
        if (m.target === 5 && success) detail += check2.shielded && v.phase !== 1 ? " · 护盾吸收" : " · 火后救援";
        if (m.target === 6) detail += v.phase === 1 ? " · 水痕 " + Math.min(2, v.stack + Number(!!check2.dot)) + "/2" + (check2.lateCast ? "" : " · 缺后手招式") : check2.dot ? " · 持续伤害" : success ? " · 连招显形" : "";
        settlePattern(m, check2, success);
      }
      log(name + (check2.stopped ? " · 封招" : "") + detail + (success ? " · 破招成功" + (finished ? "" : "，下轮首领承伤 +25%") : " · 未破招" + (finished || m.cap === oldHuntRounds ? "" : "，下轮追击")));
      delete h.mark;
      m.shield = 0;
      m.minions = 0;
    } else if (huntTrial(m.turn + 1, m.cap) && !finished) {
      let text2 = name + "蓄势";
      if (m.target === 1) {
        m.shield = shield(m);
        text2 += " · 护盾 " + m.shield;
      } else if (m.target === 2) {
        h.mark = leader(m);
        const u = m.team[h.mark];
        text2 += " · 锁定" + (u.id < 0 ? "主角" : roster[u.id].name);
      } else if (m.target === 4) {
        m.minions = shades(m) * shadow(m);
        text2 += " · " + ["", "一道", "两道", "三道"][shades(m)] + "地影，各 " + shadow(m) + " 气血";
      }
      log(text2);
    }
  }
  const member = (m, i) => m.team[i].id < 0 ? "主角" : roster[m.team[i].id].name;
  const introLine = (id) => specs[id].goals.map((g) => goalText(id, g)).join(" 或 ");
  function breakIntro(id) {
    const s = specs[id];
    if (!s) return "";
    const schedule = trials.map((t) => '<span style="display:inline-block">第 ' + t + " 轮 " + rateAt(t) + "%</span>").join("　");
    return '<details class="yBreakBook"><summary><b>破招 · ' + s.name + "</b>　" + introLine(id) + "</summary><p>每次出招前两轮满足任一条件，即可免除本次专属技能，不增加伤害。常规攻击照常结算。</p><p>未破时，首领在常规攻击后施放「" + s.name + "」。" + specialText(id) + "。伤害均按各人气血上限计算。</p><p><b>出招轮次 · 全队基础伤害</b><br>" + schedule + "</p><p>护盾与减伤有效。出招当轮的合击、封招无法拦下专属技能。</p><p>" + explain(id) + " " + s.advice + "</p></details>";
  }
  function explain(id) {
    if (id === 8 || id === 3) return "每轮每位实际回过气血的施术者计一次，满血空疗不计。" + (id === 8 ? "轮末每位有队伍护盾的存活队员计一次。" : "");
    if (id === 0 || id === 4) return "仅检查落招前一轮结束时的" + (id === 0 ? "树根" : "护盾") + "。施法按主角功法与道友专属、传承实际出手计。";
    if (id === 5) return "轮末每位有队伍护盾的存活队员计一次。施法按功法、专属和传承计。";
    if (id === 2) return "本体伤害按首领气血上限计算，回血不抵消已打伤害。抗封不算封招成功。";
    return "每人每轮直接打伤本体最多计一次命中。合击、反震与持续扣血不单算命中或施法。" + (id === 6 ? "伤害看两轮打掉的本体气血总量，按气血上限计算。" : "");
  }
  const lossLabel = (m) => modernBreak(m) ? "全队追加损血 " : "全队本击损血 ";
  function resultText(m, r) {
    if (!r.broken) return "未破 · " + lossLabel(m) + r.lost;
    if (signatureBreak(m)) return "已破招 · 免除本次专属技能";
    if (modernBreak(m)) return "已破招 · 免除本次追加重击";
    return ["", "第一条件达成", "第二条件达成", "成功封招", "自动合击"][r.via] + " · 已破招";
  }
  function values(m, r) {
    return specs[m.target].goals.map((g, i) => goalText(m.target, g, i ? r.b : r.a)).join("，");
  }
  function breakLive(m, inProgress = false) {
    var _a2;
    const o = (_a2 = m.legend) == null ? void 0 : _a2.omens;
    if (!o || m.kind !== 0 || m.status) return "";
    const id = m.target, s = specs[id], r = o.records[o.records.length - 1];
    if (r && r.round === m.turn) return '<span class="yBreakCue" data-safe="' + r.broken + '"><b>' + breakName(m) + "</b>　" + resultText(m, r) + (signatureBreak(m) && !r.broken ? "<br>" + effectText(m, r) : "") + "</span>";
    const at = trialsFor(m).find((t) => t >= m.turn && t <= m.turn + 3);
    if (!at) return "";
    const p = o.progress, finalized = at === m.turn || at === m.turn + 1 && !inProgress;
    const row = s.goals.map((g) => p && g[0] === "mixed" ? "普攻命中 " + p.basics + "/2、施法 " + p.casts + "/2" : goalText(id, g, p && (g[0] !== "clear" || finalized) ? progressValue(m, p, g) : void 0));
    const ready = p && s.goals.some((g) => (g[0] !== "clear" || finalized) && progressValue(m, p, g) >= g[1]);
    const rate2 = rateAt(at, m) + "%";
    if (signatureBreak(m)) {
      const hint2 = ready ? "已达标" : (finalized ? "未达标" : "未破") + " · 全队 " + rate2;
      return '<span class="yBreakCue" data-safe="' + !!ready + '"><b>第 ' + at + " 轮 · " + breakName(m) + "</b>　" + hint2 + "<br>" + row.join(" 或 ") + (ready ? "" : "<br>" + specialText(id)) + "</span>";
    }
    const hint = modernBreak(m) ? ready ? "已达标" : (finalized ? "未达标" : "未破时") + "追加 " + rate2 : ready ? "已达标" : finalized ? "待拦截" : "未破全队 " + rate2;
    return '<span class="yBreakCue" data-safe="' + !!ready + '"><b>第 ' + at + " 轮 · " + breakName(m) + "</b>　" + hint + "<br>" + row.join(" 或 ") + "</span>";
  }
  function starMiss(m) {
    var _a2, _b;
    const h = (_b = (_a2 = m.legend) == null ? void 0 : _a2.omens) == null ? void 0 : _b.miss;
    if (!h) return "";
    const view = { ...m, legend: { ...m.legend, phase: h.phase, aux: h.aux, stack: h.stack } };
    const { name, hint, value } = starTell(view);
    let reason = hint;
    if (m.target === 0) reason = value + "。" + hint;
    if (m.target === 1) reason = "余盾 " + h.value + "。可让输出道友破盾留招。";
    if (m.target === 2 && h.slot >= 0) {
      const marked = member(m, h.slot), max = m.team[h.slot].max;
      reason = h.stack === 3 ? "全队本击有人损血。" + hint : marked + "被点名，损血 " + h.value + " / " + max + (h.down ? "，当场倒下。" : "。") + "打断或保住目标，损血不超过 " + Math.floor(max * 0.15) + "。";
    }
    if (m.target === 4) reason = "地影剩 " + h.value + " 气血。" + (h.phase === 2 ? "招式命中 " + h.aux + "/3。" : "") + "试试先清小怪。";
    if (m.target === 5) reason = ["火浪未被盾吸收，火后也没有有效治疗。", "火浪后缺少有效治疗，提前治疗不计。", "火浪没有被护盾吸收，需提前套盾。"][h.phase];
    if (m.target === 6 && h.phase === 1) reason = "持续伤害 " + Math.min(2, h.stack + h.value) + "/2 轮，后手招式" + (h.late ? "已命中。" : "未命中。");
    return "第 " + h.round + " 轮「" + name + "」未破。" + reason;
  }
  const sources = ["首领攻击", "半血绝招", "未破重击", "星宿招式", "天威轮", "蓄势招式", "群攻"];
  const sourceName = (m, i) => i === 2 && signatureBreak(m) ? "「" + breakName(m) + "」" : sources[i];
  function firstDown(m) {
    var _a2, _b;
    const p = (_b = (_a2 = m.legend) == null ? void 0 : _a2.omens) == null ? void 0 : _b.fall;
    if (!p) return "";
    return "第 " + p.round + " 轮，" + member(m, p.slot) + "被" + sourceName(m, p.source) + "击倒。";
  }
  function hardest(m) {
    var _a2, _b;
    const p = (_b = (_a2 = m.legend) == null ? void 0 : _a2.omens) == null ? void 0 : _b.peak;
    if (!p) return "";
    const src = sourceName(m, p.source);
    return "第 " + p.round + " 轮" + src + "，" + member(m, p.slot) + "损失 " + p.lost + " 气血。";
  }
  function breakSummary(m) {
    var _a2, _b;
    const o = (_a2 = m.legend) == null ? void 0 : _a2.omens;
    if (!o) return "";
    if (m.kind === 4 && o.miss) return starMiss(m);
    const miss = o.records.filter((r) => !r.broken).sort((a, b) => b.lost - a.lost)[0];
    if (miss) return "第 " + miss.round + " 轮「" + breakName(m) + "」未破。" + values(m, miss) + "。" + lossLabel(m) + miss.lost + "。" + (signatureBreak(m) ? effectText(m, miss) + "。" : "");
    if (m.status !== 1 && m.hp > 0 && m.team.some((u) => u.hp) && m.turn === m.cap) return "达到回合上限，首领还剩 " + m.hp + " 气血。试试提高本体输出。";
    if (o.records.length) return "已化解全部 " + o.records.length + (signatureBreak(m) ? " 次「" + breakName(m) + "」。" : " 次重击。") + (firstDown(m) || hardest(m));
    if (o.fall) return firstDown(m);
    if ((_b = m.hunt) == null ? void 0 : _b.breaks) return "成功破招 " + m.hunt.breaks + " 次。" + hardest(m);
    return hardest(m) || (m.status === 1 ? "首领未能施展" + (signatureBreak(m) ? "专属技能" : "重击") + "便已落败。" : "本场尚未遇到破招判定。");
  }
  function breakReport(m) {
    var _a2;
    const o = (_a2 = m.legend) == null ? void 0 : _a2.omens;
    if (!o || !m.status) return "";
    const summary = breakSummary(m), big = hardest(m), fall = firstDown(m), broken = o.records.filter((r) => r.broken).length;
    const bad = !!o.miss || broken < o.records.length;
    const skill = signatureBreak(m) ? "「" + breakName(m) + "」" : "";
    const detail = o.records.map((r) => "<p><b>第 " + r.round + " 轮" + skill + "　" + resultText(m, r) + "</b><br>" + values(m, r) + (skill && !r.broken ? "<br>" + effectText(m, r) : "") + "</p>").join("");
    const tip = bad && m.kind === 0 ? specs[m.target].advice : !bad && o.fall && m.status !== 1 ? o.fall.source === 4 ? "可调整队伍的护盾与回复，撑过天威。" : "可对比护卫危者与半血救援。" : "";
    const outcome = m.status === 1 ? "击败首领" : m.team.every((u) => !u.hp) ? "全队倒下" : m.turn >= m.cap ? "回合耗尽" : "战斗结束";
    return '<div class="yReview" data-miss="' + bad + '"><strong>战局复盘 · ' + outcome + (m.kind === 4 ? "　破招 " + m.hunt.breaks + " 次" : o.records.length ? "　破招 " + broken + "/" + o.records.length : "") + "</strong><p>" + summary + (fall && !summary.includes(fall) ? "首位倒下 · " + fall : "") + tip + "</p>" + (big && !summary.includes(big) ? "<p>单人最大损血　" + big + "</p>" : "") + (detail ? "<details><summary>逐次查看破招</summary>" + detail + "</details>" : "") + "</div>";
  }
  const duoPrefs = [[2, 1, 3], [5, 6, 8], [11, 10, 12], [13, 15, 16], [17, 20, 18], [22, 23, 21], [25, 26, 27], [29, 30, 32]];
  const family = (id) => id > 32 ? id - 33 : id - 1 >> 2;
  const duoCards = [
    ["无", ""],
    ["剑心通明", "普攻直伤提高50%。"],
    ["先声夺人", "每人首次普攻追击300%，自身加10%盾。"],
    ["三叠浪", "全队第3、6、9次普攻追击150%。"],
    ["断流", "敌气血不足30%时，普攻直伤提高80%。"],
    ["并肩", "同轮双施法，主角追击100%。首次气势+1，两人各加10%盾。"],
    ["一唱一和", "一人普攻、一人施法，道友追击150%。"],
    ["剑出同门", "首次合击，两人各加15%盾。"],
    ["余音", "前两次合击，主角各追击150%。"],
    ["同生共死", "一人获得原生盾，另一人获得该盾量的50%。"],
    ["碎盾回击", "每轮我方首次破盾，失盾者追击100%。"],
    ["结阵", "每场开战时各加10%盾。"],
    ["留一线", "首次受击后气血不足30%且存活，受击者加15%盾。"],
    ["甘露", "每场胜利后两人各回血10%。"],
    ["分泉", "首次有效治疗，另一人回复实际治疗量的50%。"],
    ["雨歇", "第4轮开始时低血者回血20%。"],
    ["草木回青", "每人首次受击后气血不足40%且存活，回血10%。"],
    ["余烬", "首次命中后连续四轮末造成主角攻击75%的灼烧。"],
    ["万毒归宗", "灼烧、毒伤提高50%。"],
    ["双生藤", "同轮既有灼烧又有毒伤，道友追击150%。"],
    ["借火", "前两次造成持续伤害，各为低血者回血10%。"],
    ["背水一战", "自身气血不足30%，普攻或主动招式直伤提高100%。"],
    ["浴火重生", "第7轮起，原复生未救回时以30%气血复生。整趟一次。"],
    ["临危不退", "首次受击后气血不足50%且存活者，下轮减伤30%。"],
    ["破釜", "一人气血不足40%，另一人普攻追击200%，每场一次。"],
    ["灵兽共鸣", "灵宠基础协战伤害提高100%。"],
    ["护主", "前两次协战，低血者加10%盾，另一人加5%盾。"],
    ["衔药", "首次协战后各回血10%。"],
    ["逐影", "第二次协战，主角追击300%。"],
    ["裂甲", "首面敌盾消去75%，两人各加15%盾。"],
    ["破阵追击", "打破敌盾时道友追击400%，每场一次。追击不连锁。"],
    ["听雷", "第3轮全队减伤20%。"],
    ["以守为攻", "每轮首次承受敌方直伤且存活，受击者追击80%。"],
    ["万剑同归", "每人前两次普攻各追击150%。"],
    ["日月交辉", "前两次同轮双施法，各追击150%。"],
    ["万竹同荫", "第1、3轮各加15%盾。"],
    ["春归", "第2、4轮各回血15%。"],
    ["赤焰长明", "前六轮末造成道友攻击80%的灼烧。"],
    ["孤城灯火", "首次致命伤前，受击者加25%盾，另一人加10%盾。"],
    ["万灵来朝", "前三次协战，主角各追击150%。"],
    ["开天", "消去首面敌盾。第4轮末仍未遇盾，主角改为追击250%。"]
  ].map(([name, desc]) => ({ name, desc }));
  const duoBosses = [
    ["断桥猿王", "第2轮末未各自普攻，猿王得20%盾。第4轮末有余盾则追击前位150%。"],
    ["霜潭镜主", "第2、4轮末分别加10%、15%镜盾，第5轮末余盾超过5%则两人各受20%霜击。"],
    ["赤炉金乌", "第4、8轮未受灼烧或毒伤则回血10%。双焰毒连烧三轮可引地火。"],
    ["夜河摆渡人", "第3轮末标记低血者，第4至6轮未获有效治疗则受25%伤害。"],
    ["天门执戟使", "开场25%盾，第2、9轮末有余盾则追击后位150%。"],
    ["逐日云鲸", "第3、4轮均未双施法，接下来的三轮减伤30%。第8轮各受10%天风。"],
    ["镇潮蛟", "第3轮各受20%潮击，第6轮未受灼烧或毒伤则回血15%。"],
    ["沉星鲲影", "第2、5轮前后位先后受15%伤害。两次都未保住护盾，第7轮追击低血者150%。"],
    ["十灯幻主", "第3轮需双施法或曾协战且仍有护盾，否则敌得20%盾。第6轮余盾未破则回血10%。"],
    ["雷狱鼓王", "第3、6、9轮各受10%、15%、20%雷击。前一轮双施法可抵消5个百分点。"]
  ].map(([name, desc]) => ({ name, desc }));
  const voyageKind = 8;
  const voyageTargets = duoBosses.map(({ name }, id) => Object.freeze({
    family: "duo",
    kind: voyageKind,
    id,
    name,
    order: "speed",
    speed: 100,
    cap: 15,
    planBit: 0,
    tab: "duo",
    page: 11,
    title: "历练战报"
  }));
  const hiddenNames = ["守溪山魈", "镜下寒螭", "藏薪石傀", "抹名判官", "镇阶金猊", "吞笺云兽", "翻潮鼍王", "沉舟星魇", "窃火面狐", "劫炉雷夔"];
  const hazards = ["洪峰", "逆风", "石闸"];
  const finalHp = [13, 8, 10, 11, 10.5, 12, 12, 11, 11, 10], finalAtk = [5.5, 3.5, 4.5, 5, 5.5, 7, 8, 8, 9, 9];
  const earlyHp = [5, 4, 4, 3.5, 3.5, 3.5, 3.5, 3, 3, 3], earlyAtk = [4, 3, 3, 3, 3.5, 4, 4.5, 4.5, 4.5, 4.5];
  const stages = {
    1: [40, 60, 70, 8],
    3: [50, 60, 70, 8],
    4: [80, 80, 85, 8],
    5: [100, 85, 90, 10],
    7: [90, 80, 90, 8]
  };
  const detours = {
    hunt: [[220, 145, 90, 8]],
    surge: [[130, 135, 85, 7], [165, 150, 90, 7], [210, 165, 95, 8]],
    grotto: [[140, 115, 85, 8], [280, 155, 95, 10]],
    mutant: [[180, 150, 90, 8], [340, 200, 100, 12]]
  };
  const rareSpots = [
    [0, 1, 9, 3],
    [4, 9, 0, 3],
    [4, 3, 8, 9],
    [0, 3, 9, 5],
    [0, 5, 7, 9],
    [3, 9, 11, 5],
    [3, 2, 5, 10],
    [3, 7, 11, 10],
    [3, 5, 13, 10],
    [6, 10, 11, 1]
  ];
  function detourEnemy(G, z, kind, n, variant2) {
    const zone = G.zones[z];
    if (kind === "hunt") return { mob: zone.mobs[rareSpots[z][variant2]], name: G.Atlas.book[z].rare[variant2] };
    const elite = zone.mobs[zone.elites[(n - 1 + variant2) % zone.elites.length]];
    if (kind === "surge") {
      const mob = n === 3 ? zone.boss : elite;
      return { mob, name: ["先锋", "破阵", "领群"][n - 1] + " · " + G.beasts[mob] };
    }
    if (kind === "grotto") return n === 1 ? { mob: elite, name: "洞门 · " + G.beasts[elite] } : { mob: zone.boss, name: "灵泉守卫 · " + G.beasts[zone.boss] };
    return { mob: zone.boss, name: (n === 1 ? "裂甲" : "异变") + " · " + G.beasts[zone.boss] };
  }
  const hpScale = [1, 1.13, 1.28, 1.45], atkScale = [1, 1.04, 1.1, 1.17];
  const bossHpScale = [1, 1.25, 1.6, 2.05], bossAtkScale = [1, 1.08, 1.2, 1.36];
  const detourHp = [1, 1, 1, 0.95, 0.91, 0.86, 0.8, 0.77, 0.73, 0.7], detourAtk = [1, 1, 1, 0.97, 0.94, 0.92, 0.89, 0.87, 0.84, 0.81];
  const routeByMap = [
    [260, 210, 600, 240],
    [260, 190, 450, 190],
    [235, 180, 450, 200],
    [200, 170, 450, 200],
    [160, 160, 330, 190],
    [150, 155, 330, 190],
    [125, 150, 300, 190],
    [120, 150, 290, 190],
    [120, 150, 290, 190],
    [110, 150, 260, 190]
  ];
  const routeByTier = [[100, 100, 100, 100], [125, 115, 150, 130], [165, 140, 215, 175]];
  const detourByTier = {
    hunt: [[100, 100], [130, 115], [210, 165], [500, 290]],
    surge: [[100, 100], [125, 115], [200, 165], [540, 400]],
    grotto: [[100, 100], [135, 120], [215, 185], [620, 600]],
    mutant: [[100, 100], [130, 120], [190, 165], [630, 450]]
  };
  function detourScale(kind, z, node, tier) {
    if (tier === 3) {
      if (kind === "surge" && node === 2) return [495, 285];
      if (kind === "mutant" && z === 9) return [630, 725];
    }
    return detourByTier[kind][tier];
  }
  function duoStats(base, z, node, risk, mode, tier = 0, kind) {
    const final = node === 10;
    const [health2, attack2, defense, cap] = kind ? detours[kind][node - 1] : mode === "solo" || mode === "hidden" ? [mode === "solo" ? 100 : 200, 100, 100, 15] : final ? [100, 100, 100, 15] : mode === "escort" ? stages[[0, 1, 4, 5][node]] : stages[node === 3 && risk ? 4 : node];
    let hp, power;
    if (base.rules === 154 && kind) {
      const [life, force2] = detourScale(kind, z, node, tier);
      hp = Math.round(base.hp * health2 * (life / 100 * detourHp[z]) / 100);
      power = Math.round(base.atk * attack2 * (force2 / 100 * detourAtk[z]) / 100);
    } else if (base.rules === 154 && mode === "expedition" && tier < 3) {
      const map = routeByMap[z], scale = routeByTier[tier], i = final ? 2 : 0;
      hp = Math.round(base.hp * health2 * map[i] * scale[i] / 1e6);
      power = Math.round(base.atk * attack2 * map[i + 1] * scale[i + 1] / 1e6);
    } else {
      const early = mode === "expedition" && !kind && !final;
      const hpFactor = (final ? bossHpScale : hpScale)[tier] * (kind ? detourHp[z] : 1);
      const atkFactor = (final ? bossAtkScale : atkScale)[tier] * (kind ? detourAtk[z] : 1);
      hp = Math.round(base.hp * Math.round(health2 * (final ? finalHp[z] : early ? earlyHp[z] : 1)) * hpFactor / 100);
      power = Math.round(base.atk * Math.round(attack2 * (final ? finalAtk[z] : early ? earlyAtk[z] : 1)) * atkFactor / 100);
    }
    return { hp, max: hp, power, def: Math.round(base.def * defense / 100), cap };
  }
  const bosses = [
    ["上古树皇", "召唤树卫，树卫存活时每回合回复气血", "枯木逢春", "青枝引"],
    ["深海魔蛟", "每三回合封冻一人，医修能提前解冻", "玄海冰牢", "沧海潮"],
    ["焚天朱雀", "全队持续灼烧，首次濒危时涅槃回血", "赤羽涅槃", "朱雀羽"],
    ["九幽魔尊", "每三回合吸取气血，封锁下一轮的术法", "噬灵夺魄", "幽冥引"],
    ["太古玄武", "定期凝盾，护盾存在时反震攻击者", "山河反震", "玄甲印"],
    ["烛九阴", "每四轮逆转时序，消去合击气势并封冻两人", "回溯天轮", "流光轮"],
    ["混沌天龙", "气血降至 70% 和 35% 时狂暴，末阶段全体雷击", "万雷陨世", "雷龙珠"],
    ["镇岳金狮", "金狮镇守，破阵后可得演武勋章", "金狮长啸", "狮心令"],
    ["碧眼妖狼王", "狼啸蓄势，撕咬流血，第三轮群狼突袭", "群狼突袭", "苍林驭狼"]
  ];
  function comboName(m, s) {
    var _a2, _b, _c;
    if (m.pair !== -2) return (_b = (_a2 = links[m.pair]) == null ? void 0 : _a2[3]) != null ? _b : "同道合击";
    if (s && !((_c = s.bonds) == null ? void 0 : _c.partners.some(({ id }) => canRomance(s, id) && s.bonds.people[id].points >= 1e3 && (m.team ? m.team.some((u) => u.id === id) : s.bonds.party.includes(id))))) return "同袍协力";
    return "同心共命";
  }
  const siegeKinds = { wave: 5, commander: 6, camp: 7 };
  const siegeMissions = ["驭兽鼓", "悬剑台"];
  const siegeBosses = ["赤鬃熊王", "阴司鬼将"];
  const waves = [3, 3, 2, 2, 3, 1, 3, 2, 1, 1, 0, 0];
  const defending = { family: "siege", tab: "wall", title: "剑气长城", page: 10, planBit: 0, cap: waves.length, order: "formation" };
  function targets(role, names2) {
    return names2.map((name, id) => Object.freeze({ ...defending, role, kind: siegeKinds[role], id, name }));
  }
  const siegeTargets = [
    ...targets("wave", ["攻城妖兵"]),
    ...targets("camp", siegeMissions),
    ...targets("commander", siegeBosses)
  ];
  const worldIds = [8, 0, 1, 2, 3, 4, 5, 6];
  const victoryId = (id) => id === 8 ? 7 : id;
  const bossLevel = (id) => id === 8 ? 9 : 18 + id * 9;
  const force = [58, 64, 63, 74, 77, 84, 94, 0, 44];
  const attackRaise = [8, 12, 12, 12, 4, 10, 20, 0, 8];
  const previousWorldPower = (id) => Math.round(1.099 ** bossLevel(id) * force[id]);
  const v64WorldPower = (id) => Math.round(previousWorldPower(id) * (1 + attackRaise[id] / 100));
  const v65WorldPower = (id) => id === 6 ? Math.round(1.099 ** bossLevel(id) * 209) : v64WorldPower(id);
  const v74WorldPower = (id) => Math.round(v65WorldPower(id) * 115 / 100);
  const worldPower = (id) => Math.round(v74WorldPower(id) * 1.25);
  const worldDefense = (id) => Math.round(v74WorldPower(id) * 0.9);
  const stageRaise = (reached, m) => reached >= 2 ? legacyBalance(m) ? 50 : 55 : reached === 1 ? 25 : 0;
  const firstOre = 8;
  const rewardSteps = [0, 10, 25, 50, 75, 100];
  const stoneRates = [200, 400, 700, 1100, 1600, 2400, 3600, 5e3];
  function worldLoot(id, damage, max, won = false, first = false) {
    const index = worldIds.indexOf(id);
    const dealt = Math.min(damage, max);
    if (index < 0 || !(dealt > 0)) return { index, units: 0, ore: 0, stones: 0, iron: 0, medals: 0, shards: 0, feathers: 0, affinity: 0, first: false };
    const units = won ? 8 : rewardSteps.filter((n) => dealt * 100 >= n * max).length;
    const bonus2 = won && first, wolf = id === 8;
    return {
      index,
      units,
      ore: units + (bonus2 ? firstOre : 0),
      stones: units * stoneRates[index],
      iron: units * (index + 1),
      medals: 2 * (1 + Math.floor(dealt * (wolf ? 2 : 4 * (id + 1)) / max)) + (bonus2 ? 5 : 0),
      shards: Math.floor(dealt * (wolf ? 2 : 4) / max) + (units >= 4 ? 2 : units >= 2 ? 1 : 0) + (bonus2 && !wolf ? 3 : 0),
      feathers: won ? 1 : 0,
      affinity: won ? 10 : 2,
      first: bonus2
    };
  }
  const healthScale = [1, 3, 4];
  const trialLevel = 1;
  const fortitude = [2.1, 3.4, 3.9, 5.7, 5.1, 7.25, 9.8, 0, 2.45];
  function previousWorldHP(id) {
    const base = Math.round(1.099 ** bossLevel(id) * (id === 8 ? 1180 : 1580 + id * 75));
    return Math.round(base * healthScale[trialLevel] * fortitude[id]);
  }
  const vitality = [3.1, 4.4, 3.65, 4.1, 3.7, 4.5, 4.1, 1, 2.4];
  const v65WorldHP = (id) => Math.round(previousWorldHP(id) * vitality[id]);
  const worldRounds = raidFormat.rounds;
  const healthPercent = [180, 190, 205, 195, 125, 195, 190, 100, 220];
  const worldHP = (id) => Math.round(v65WorldHP(id) * healthPercent[id] / 100);
  const turtle = (m) => legacyParty(m) ? { rage: 122, base: 128, shield: 42 } : { rage: 120, base: 130, shield: 40 };
  const timeBonus = (m) => legacyParty(m) ? 14 : 15;
  const rootRates = [0, 1, 1.5, 2.5];
  const rootPercent = (m, n) => legacyBalance(m) ? n * 8 / 10 : rootRates[n];
  const soulPercent = (m) => legacyBalance(m) ? 1.8 : 2;
  const howlBonus = (m) => legacyOptional(m) ? 18 : 20;
  const rootStrike = (m) => legacyOptional(m) ? 26 : 25;
  const rootExposure = (m) => legacyOptional(m) ? 12 : 10;
  const descriptions = {
    1: "魔蛟每三轮冰封。凝冰后攻击本体累计六击可免当轮寒潮冰封，施法计两击。",
    2: "半血后出手燃一羽，封招、打断或抵消天威熄一羽。两成血涅槃，每羽回血 10%。",
    4: "每四轮凝聚相当于气血上限 15% 的护盾。落山前破盾可使玄武失衡，气血降至 30% 时弃甲猛攻。",
    5: "每四轮冻结两人并偷走气势，两次行动内打断可夺回，否则加重一击。",
    6: "气血降至 70% 和 35% 时唤出阴阳双鳞。天龙第二次出手前，普攻和招式各命中一次可压制龙息。"
  };
  function worldGuide(id, m) {
    var _a2;
    if (id === 8) return "狼啸后两次攻击威力 +" + howlBonus(m) + "%。撕咬、扑杀后追猎伤者。下次出手前有效治疗或留盾可挡追猎。";
    if (id === 0) return "每四轮生出三条树根，" + (legacyBalance(m) ? "每条每轮回复 0.8%" : "剩 1 / 2 / 3 根时每轮合计回复 " + rootRates.slice(1).join("% / ") + "%") + " 气血。有树根时，每次出手对全队额外造成攻击的 " + rootStrike(m) + "% 伤害。道友「先清小怪」可逐条断根，清光后本体多受 " + rootExposure(m) + "% 伤害。";
    if (id === 3) return "三轮一次引魂，亡魂归位回复 " + soulPercent(m) + "% 气血。两次行动内封招、打断绝招或抵消天威可驱散。三成血进入幽冥领域，双方损血。";
    if (id === 4) {
      const { rage, base, shield: shield2 } = turtle(m);
      return descriptions[id] + "落山威力为 " + base + "% 加上 " + shield2 + "% × 余盾比例，弃甲后威力为 " + rage + "%。";
    }
    if (id === 5) return descriptions[id] + "时轮崩解每点气势提高 " + timeBonus(m) + "% 威力。";
    return (_a2 = descriptions[id]) != null ? _a2 : "";
  }
  const title$1 = (name, hint, value, hot = false) => ({ name, hint, value, hot });
  const unitName = (u) => u.id < 0 ? "主角" : roster[u.id].name;
  function worldTell(m) {
    var _a2;
    const l = m.legend;
    if (!l || m.kind !== 0) return title$1("", "", "");
    const n = l.stack;
    switch (m.target) {
      case 8:
        return n ? title$1("血迹追猎", "下次扑击前治疗或留盾", unitName(m.team[n - 1]), true) : title$1("狼群围猎", "撕咬后护住伤者", ((_a2 = m.bossState) == null ? void 0 : _a2.howl) ? "狼啸 " + m.bossState.howl + " 次" : "寻踪");
      case 0:
        return n ? title$1("盘根汲灵", "每轮合计回复 " + rootPercent(m, n) + "% 气血", n + "/3 根", n === 1) : l.phase ? title$1("根脉断绝", "本体承伤提高 " + rootExposure(m) + "%", "已断根") : title$1("根脉复苏", "优先清怪可以断根", "待生根");
      case 1:
        return l.phase ? title$1("凝冰", n === 6 ? "本次寒潮不再冰封" : "招式计两击，六击破冰", n + "/6 击", true) : title$1("玄海寒潮", "凝冰后连击可破冰", "第 " + (Math.floor(m.turn / 3) + 1) * 3 + " 轮");
      case 2:
        return l.phase === 2 ? title$1(n ? "浴火重生" : "涅槃失败", "涅槃只触发一次", "回复 " + n * 10 + "%") : l.phase ? title$1("三羽涅槃", "打断或抵消天威可熄羽", n + "/3 羽 · 回 " + n * 10 + "%", n === 3 || m.hp * 4 <= m.max) : title$1("三羽涅槃", "半血开始聚火", "未燃");
      case 3:
        return l.phase ? title$1("幽冥领域", "魔尊出手时双方损血", "决战", true) : n ? title$1("亡魂归途", "封招、打断或抵消天威", n + " 次后回魂", true) : title$1("噬灵夺魄", "每三轮引来亡魂", "未引魂");
      case 4:
        return l.phase ? title$1("弃甲狂攻", "不再凝盾，攻击全体", "狂暴", true) : n ? title$1(n === 3 ? "落山在即" : "负山蓄力", m.shield ? "落山前破盾可止重击" : "已破盾，落山时失衡", 4 - n + " 轮后落山", n === 3) : title$1("玄甲列阵", "凝盾后蓄力三轮", "待凝盾");
      case 5:
        return n ? title$1("窃取光阴", "打断可夺回气势 " + n, l.aux + " 次后释放", true) : title$1("回溯天轮", "每四轮偷走合击气势", "第 " + (Math.floor(m.turn / 4) + 1) * 4 + " 轮");
      case 6:
        return l.aux ? title$1("阴阳双鳞", ["待普攻和招式", "还需招式", "还需普攻", "双鳞已破"][n], l.aux + " 次后吐息", n !== 3) : title$1("混沌龙息", "变相时唤出阴阳双鳞", ["七成血变相", "三成半血变相", "万雷齐发"][l.phase]);
      default:
        return title$1("", "", "");
    }
  }
  function validWorldLegend(m) {
    var _a2, _b;
    const l = m.legend;
    if (!l || l.kind !== m.target || m.kind !== 0 || m.rules !== 75 || m.formation !== void 0 || !m.moves || !((_a2 = m.bossState) == null ? void 0 : _a2.initiative) || Array.isArray(l) || Object.keys(l).some((k) => !["kind", "stack", "phase", "aux", "half", "omens"].includes(k))) return false;
    const { stack: n, phase: p, aux: a } = l;
    if (![n, p, a].every((i) => Number.isSafeInteger(i) && i >= 0) || !m.turn && (n || p || a)) return false;
    switch (m.target) {
      case 8:
        return n <= m.team.length && !p && !a && (!n || ((_b = m.bleed) == null ? void 0 : _b.slot) === n - 1);
      case 0:
        return p <= 1 && !a && n <= 3 && (!n || p === 1 && n === roots(m));
      case 1:
        return p <= 1 && !a && n <= 6 && (p === 1 ? !!m.status || m.turn % 3 === 2 : n === 0);
      case 2:
        return p <= 2 && !a && n <= 3 && (!n || p > 0) && (p === 2 ? m.phase === 1 : m.phase === 0);
      case 3:
        return p <= 1 && !a && n <= 2 && (!p || !n);
      case 4:
        return p <= 1 && !a && n <= 3 && (!n || !p && (!!m.status || n === m.turn % 4));
      case 5:
        return !p && n <= 3 && a <= 2 && !!n === !!a;
      case 6:
        return p <= 2 && n <= 3 && a <= 2 && (!a ? !n : p > 0);
      default:
        return false;
    }
  }
  const rootHp = (m) => Math.round(m.max * 0.015);
  const roots = (m) => Math.min(3, Math.ceil(m.minions / rootHp(m)));
  function syncRoots(m, log) {
    const l = m.legend, count = roots(m);
    if (l.stack === count) return;
    l.phase = 1;
    log(count ? (l.stack < count ? "根脉复苏" : "斩断树根") + " · 余 " + count + " 根" : "根脉断绝 · 树皇承伤 +" + rootExposure(m) + "%");
    l.stack = count;
  }
  function worldHit(m, log) {
    const l = m.legend;
    switch (m.target) {
      case 0:
        syncRoots(m, log);
        break;
      case 2:
        if (l.phase === 0 && m.hp * 2 <= m.max) {
          l.phase = 1;
          log("三羽涅槃 · 打断可熄羽");
        }
        if (l.phase === 1 && m.hp * 5 <= m.max) {
          l.phase = 2;
          m.phase = 1;
          m.hp += Math.round(m.max * l.stack / 10);
          log(l.stack ? "朱雀涅槃 · " + l.stack + " 羽，回复 " + l.stack * 10 + "%" : "涅槃失败 · 火羽尽灭");
        }
        break;
      case 3:
        if (!l.phase && m.hp * 10 <= m.max * 3) {
          l.phase = 1;
          l.stack = 0;
          log("幽冥领域 · 引魂中止，出手时双方损血");
        }
        break;
      case 4:
        if (!l.phase && m.hp * 10 <= m.max * 3) {
          l.phase = 1;
          l.stack = 0;
          m.shield = 0;
          log("弃甲狂攻 · 玄武转攻全体");
        }
        break;
      case 6: {
        const p = m.hp * 100 <= m.max * 35 ? 2 : m.hp * 10 <= m.max * 7 ? 1 : 0;
        if (p > l.phase) {
          l.phase = p;
          l.stack = 0;
          l.aux = 2;
          log("阴阳双鳞 · 普攻与招式各命中一次可破");
        }
        break;
      }
    }
  }
  function worldContact(m, cast, log) {
    const l = m.legend;
    if (m.target === 1 && l.phase && l.stack < 6) {
      l.stack = Math.min(6, l.stack + (cast ? 2 : 1));
      if (l.stack === 6) log("凝冰破碎 · 本次寒潮不再冰封");
    }
    if (m.target === 6 && l.aux && l.stack < 3) {
      l.stack |= cast ? 2 : 1;
      if (l.stack === 3) log("阴阳双鳞已破 · 龙息受制");
    }
  }
  function liftMark(m, target, log) {
    const l = m.legend;
    if (l.stack && m.team[l.stack - 1] === target) {
      l.stack = 0;
      log("血迹已消 · " + unitName(target) + " 避开追猎");
    }
  }
  function prepareWorld(m, stopped, blocked, reserved, log) {
    const l = m.legend, t = m.turn;
    const effect = { scale: 1 };
    switch (m.target) {
      case 8:
        if (l.stack) {
          const v = m.team[l.stack - 1];
          if (v.hp && !stopped && !v.guard) {
            effect.stalking = l.stack - 1;
            log("血迹追猎 · " + unitName(v) + " 额外受创");
          } else log("追猎落空 · " + unitName(v));
          l.stack = 0;
        }
        break;
      case 0:
        if (!stopped) {
          if (t % 4 === 1) m.minions = 3 * rootHp(m);
          syncRoots(m, log);
          if (l.stack) {
            const heal2 = legacyBalance(m) ? m.max * 8e-3 * l.stack : m.max * rootPercent(m, l.stack) / 100;
            m.hp = Math.min(m.max, m.hp + Math.round(heal2));
          }
        }
        break;
      case 1:
        if (t % 3 === 2 && !stopped) {
          l.phase = 1;
          l.stack = 0;
          log("玄海凝冰 · 六击可破");
        }
        if (t % 3 === 0) {
          effect.frost = l.stack < 6;
          if (!effect.frost) effect.scale = 0.9;
          l.phase = 0;
          l.stack = 0;
        }
        break;
      case 2:
        if (l.phase === 1) {
          const old = l.stack;
          l.stack = Math.min(3, Math.max(0, old + (blocked ? -1 : 1)));
          if (l.stack !== old) log((blocked ? "熄灭火羽" : "点燃火羽") + " · " + l.stack + "/3");
        }
        break;
      case 3:
        if (l.phase) {
          effect.realm = true;
          break;
        }
        if (l.stack) {
          if (blocked) {
            l.stack = 0;
            log("魂散 · 亡魂未能归位");
          } else if (!--l.stack) {
            const percent2 = soulPercent(m);
            m.hp = Math.min(m.max, m.hp + Math.round(m.max * (percent2 / 100)));
            log("亡魂归位 · 回复 " + percent2 + "% 气血");
          }
        }
        if (!stopped && t % 3 === 0) {
          l.stack = 2;
          log("引魂 · 两次行动后回复气血");
        }
        break;
      case 4:
        if (l.phase) {
          effect.all = true;
          effect.scale = turtle(m).rage / 100;
          effect.name = "弃甲狂攻";
          break;
        }
        l.stack = t % 4;
        if (t % 4 === 1 && !stopped) {
          m.shield = Math.round(m.max * 0.15);
          effect.name = "负山凝甲";
          log("负山凝甲 · 三轮后落山");
        }
        if (t % 4 === 2 && !reserved) {
          effect.stagger = true;
          effect.name = "负山蓄势";
          if (!stopped) log("负山蓄势 · 本轮不攻击");
        }
        if (t % 4 === 0) {
          if (m.shield) {
            const { base, shield: shield2 } = turtle(m);
            effect.all = true;
            effect.scale = base / 100 + shield2 / 100 * Math.min(1, m.shield / Math.round(m.max * 0.15));
            effect.name = "山岳倾覆";
            if (!stopped) log("山岳倾覆 · 余盾 " + m.shield + "，撞击全队");
          } else {
            effect.stagger = !reserved;
            effect.scale = 0;
            effect.name = "破甲失衡";
            if (!stopped) log("破甲失衡 · 落山中止" + (reserved ? "，原绝招照常判定" : ""));
          }
        }
        break;
      case 5:
        if (l.stack) {
          if (blocked) {
            const prior = m.charge;
            m.charge = Math.min(3, m.charge + l.stack);
            log("夺回光阴 · 气势 +" + (m.charge - prior));
            l.aux = l.stack = 0;
          } else if (!--l.aux) {
            effect.scale = 1 + timeBonus(m) / 100 * l.stack;
            effect.name = "时轮崩解";
            log("时轮崩解 · 消耗气势 " + l.stack + " 加重一击");
            l.stack = 0;
          }
        }
        if (t % 4 === 0 && !stopped && m.charge) {
          l.stack = m.charge;
          l.aux = 2;
          log("窃取光阴 · 夺走 " + l.stack + " 点气势，两次行动内可夺回");
        }
        break;
      case 6:
        if (l.aux && !--l.aux) {
          if (l.stack === 3 || blocked) {
            log("龙息消散 · " + (l.stack === 3 ? "双鳞尽碎" : "招式被打断"));
            effect.scale = 0.8;
          } else {
            effect.name = "双鳞吐息";
            effect.all = true;
            effect.scale = 1.2;
            log("双鳞吐息 · 鳞片未破，冲击全队");
          }
          l.stack = 0;
        }
        break;
    }
    return effect;
  }
  const world$1 = {
    family: "world",
    order: "speed",
    cap: raidFormat.rounds,
    kind: 0,
    tab: "boss",
    page: 4,
    title: "万界会猎",
    planBit: 1,
    guide: worldGuide,
    tell: worldTell,
    pressure: (m) => m.rules === void 0 ? 0 : m.turn >= 11 ? 30 : m.turn >= 6 ? 15 : 0,
    openRound(m) {
      startWatch(m);
      return void 0;
    },
    contact(m, cast, dealt, _late, _dot, _check, log) {
      observeAction(m, cast, dealt);
      if (dealt && m.legend) worldContact(m, cast, log);
    },
    afterActions(m, history, before, stop, log) {
      var _a2;
      if (!((_a2 = m.legend) == null ? void 0 : _a2.omens)) return;
      finishWatch(m, history, before, stop);
      const t = m.turn;
      if (trialsFor(m).some((r) => r === t + 3) && m.hp && m.team.some((u) => u.hp))
        log(breakName(m) + "蓄势 · 第 " + (t + 1) + " 至 " + (t + 2) + " 轮破招，第 " + (t + 3) + " 轮未破" + (signatureBreak(m) ? "发动专属技能" : "全队重击"));
    }
  };
  const star = {
    family: "star",
    order: "speed",
    cap: raidFormat.rounds,
    kind: 4,
    tab: "hunt",
    page: 8,
    title: "七宿悬赏",
    planBit: 2,
    guide: starGuide,
    tell: starTell,
    pressure: (m) => m.cap === huntRounds ? huntPressure(m.turn, m.hp, m.max, m) : 0,
    openRound(m, log) {
      if (m.cap === huntRounds && (m.turn === 11 || m.turn === 21)) log("星宿怒意 · 轮次增攻 +" + huntPressure(m.turn) + "%");
      return huntCheck(m);
    },
    contact(m, cast, dealt, late, dot, check2) {
      if (!dealt) return;
      if (dot && m.target === 6 && m.legend) m.legend.aux = 1;
      if (!check2) return;
      starHit(m, check2, late, cast, dealt);
      if (late) check2.late = true;
      else check2.early = true;
      if (dot) check2.dot = true;
    },
    closeRound: endHuntRound
  };
  const raidRoster = Object.freeze([
    ...worldIds.map((id) => {
      const stats = Object.freeze({ hp: worldHP(id), power: worldPower(id), def: worldDefense(id) });
      return Object.freeze({ ...world$1, id, name: bosses[id][0], speed: bossInitiative(id), legendId: id, stats: () => stats });
    }),
    ...stars$1.map((entry, id) => Object.freeze({
      ...star,
      id,
      name: entry.name,
      speed: entry.speed,
      legendId: 10 + id,
      stats: (realm, cap) => huntStats(realm, id, cap)
    })),
    ...siegeTargets,
    ...voyageTargets
  ]);
  const registry = /* @__PURE__ */ new Map();
  for (const boss of raidRoster) {
    const group = (_a = registry.get(boss.kind)) != null ? _a : { planBit: boss.planBit, byId: /* @__PURE__ */ new Map() };
    if (group.byId.has(boss.id) || group.planBit !== boss.planBit) throw new Error("多人首领编号或布阵配置冲突");
    group.byId.set(boss.id, boss);
    registry.set(boss.kind, group);
  }
  const raidBoss = (kind, id) => {
    var _a2;
    return (_a2 = registry.get(kind)) == null ? void 0 : _a2.byId.get(id);
  };
  const raidPlanBit = (kind) => {
    var _a2, _b;
    return (_b = (_a2 = registry.get(kind)) == null ? void 0 : _a2.planBit) != null ? _b : 0;
  };
  const raidFor = (m) => m && m.formation === void 0 ? raidBoss(m.kind, m.target) : void 0;
  function singleRaid(m) {
    const target = raidFor(m);
    return (target == null ? void 0 : target.family) === "siege" || (target == null ? void 0 : target.family) === "duo" ? void 0 : target;
  }
  const raidStage = (m) => !!raidFor(m) && ((m == null ? void 0 : m.rules) === 74 || (m == null ? void 0 : m.rules) === raidFormat.rules);
  function raidOrder(kind, id, ids) {
    const boss = raidBoss(kind, id);
    if (!boss) return [];
    if (boss.order === "speed") return orderBySpeed(boss.speed, ids);
    return [...ids.map((id2, slot) => ({ slot, speed: initiative(id2) })), { slot: -1, speed: 0 }];
  }
  function raidTimeline(steps, index = 0) {
    return {
      get index() {
        return index;
      },
      get current() {
        return steps[index];
      },
      get last() {
        return index === steps.length - 1;
      },
      seek(to = index + 1) {
        index = to;
        return steps[index];
      }
    };
  }
  const worldOrder = (id, ids) => raidOrder(world$1.kind, id, ids);
  const huntOrder = (id, ids) => raidOrder(star.kind, id, ids);
  function usesBossPlan(s, kind) {
    var _a2, _b;
    return !!(((_b = (_a2 = s.bonds) == null ? void 0 : _a2.autoPlans) != null ? _b : 0) & raidPlanBit(kind));
  }
  function setBossPlan(s, kind, enabled) {
    var _a2;
    const bit2 = raidPlanBit(kind);
    if (!bit2 || typeof enabled !== "boolean") return false;
    const b = bonds(s), old = (_a2 = b.autoPlans) != null ? _a2 : 0;
    const next2 = enabled ? old | bit2 : old & ~bit2;
    if (next2) b.autoPlans = next2;
    else delete b.autoPlans;
    return true;
  }
  const focus = 0, clearAdds = 1, protectWeak = 3, saveForShield = 5;
  const defensiveRoles = [1, 2, 4], breakerRoles = [0, 7, 6, 3], clearerRoles = [0, 3, 7, 6];
  function recommendation(s, kind, id) {
    var _a2;
    const party = (_a2 = s.bonds) == null ? void 0 : _a2.party;
    if (!(party == null ? void 0 : party.length) || !Number.isInteger(id) || !usesBossPlan(s, kind)) return;
    const boss = raidBoss(kind, id);
    if (!boss || boss.family === "siege") return;
    const { speed } = boss;
    const first = (i) => initiative(i) >= speed;
    const role = (i) => roster[i].role;
    const pick = (roles2) => {
      for (const r of roles2) {
        const found = party.find((i) => role(i) === r);
        if (found !== void 0) return found;
      }
      return party[0];
    };
    const all = (plan2, reason) => ({ plans: party.map(() => plan2), reason });
    const specialist = (i, plan2, reason) => ({
      plans: party.map((member2) => i === member2 ? plan2 : focus),
      reason: roster[i].name + "「" + strategies[plan2] + "」" + (first(i) ? "先手" : "后手") + "。" + reason
    });
    const defend2 = (reason) => {
      var _a3;
      const guard = (_a3 = party.find((i) => first(i) && defensiveRoles.includes(role(i)))) != null ? _a3 : pick(defensiveRoles);
      return specialist(guard, protectWeak, reason);
    };
    if (boss.family === "star") {
      switch (id) {
        case 0:
        case 3: {
          const lead = party.find(first);
          if (lead === void 0) return all(focus, "全队集火。首次破招缺少先手，可换入法修或阵修。");
          return all(focus, roster[lead].name + "能先于首领行动。" + (id === 0 ? "集火破镜，首领出手前后都需命中本体。" : "集火抢先命中，折返时改看后手招式。"));
        }
        case 1:
          return specialist(pick(breakerRoles), saveForShield, "逆鳞甲须在当轮击碎，有盾时再出专属。");
        case 2:
          return defend2("雷印追击累计输出最高者，护危只看剩余气血比例，留意点名与封招。");
        case 4:
          return specialist(pick(clearerRoles), clearAdds, "优先清掉地影，地影清空后转攻本体。");
        case 5:
          return defend2("用盾接火浪，余烬还需在火浪后有效治疗。");
        case 6:
          return all(focus, "集火本体，潜渊时需用中毒或灼烧逼出真身。");
      }
      return;
    }
    switch (id) {
      case 8:
        return defend2("狼王追猎伤者，扑击前的治疗或余盾可挡追猎。");
      case 0:
        return party.length === 4 ? all(clearAdds, "全体道友优先断根，清光后本体承伤提高。") : specialist(pick(clearerRoles), clearAdds, "树根会回血，分一人断根，无根时照常攻击树皇。");
      case 1:
        return all(focus, "集火破冰，凝冰后施法命中计两击。");
      case 2:
        return all(focus, "集火朱雀，封招或打断可熄羽，减少涅槃回复。");
      case 3:
        return all(focus, "集火魔尊，封招或打断可驱散亡魂。");
      case 4:
        return specialist(pick(breakerRoles), saveForShield, "落山前破盾可使玄武失衡，有盾时再出专属。");
      case 5:
        return defend2("刹那千年优先锁定气血比例最低的两人，先照应危者。");
      case 6:
        return all(focus, "集火天龙，双鳞出现后靠普攻和招式分别命中压制龙息。");
    }
  }
  function bossPlans(s, kind, id) {
    var _a2, _b, _c;
    const b = s.bonds;
    return (_c = (_b = (_a2 = recommendation(s, kind, id)) == null ? void 0 : _a2.plans) != null ? _b : b == null ? void 0 : b.party.map((i) => b.strategy[i])) != null ? _c : [];
  }
  function bossPlanReason(s, kind, id) {
    var _a2, _b;
    return (_b = (_a2 = recommendation(s, kind, id)) == null ? void 0 : _a2.reason) != null ? _b : "";
  }
  const variant = (m) => m.when !== void 0 && week(m.when) % 2 === 1;
  const starLimitTurn = (_id) => 4;
  const brokenScale = 1, followed = 32, eligible = 30;
  const mirrorWidth = 5, mirrorSlots = 31;
  function cleared(m, v) {
    const { score: s, aux: a } = m.oath;
    switch (m.target) {
      case 0:
        return v ? !!a : s === 15;
      case 1:
        return !!(a & (brokenScale | followed)) || s === (v ? 100 : 1);
      case 2:
        return !!a || s === 3;
      case 3:
        return v ? s === 2 || a === 3 : !!a;
      case 4:
        return !!s;
      case 5:
        return v ? !!a : a === 1 && s === 2;
      case 6:
        return !!a || s === (v ? 2 : 3);
      default:
        return false;
    }
  }
  function validStarOath(m) {
    const o = m.oath;
    if (!o) return true;
    const { score: s, aux: a } = o, v = variant(m);
    if (cleared(m, v) !== (o.phase === 2 && !o.race)) return false;
    const elapsed = m.turn - o.start;
    const trial = Math.floor((o.start + Math.min(2, elapsed)) / 3) > Math.floor(o.start / 3);
    switch (m.target) {
      case 0: {
        if (!v) return s <= 15 && !a;
        const basic = s & mirrorSlots, cast = s >> mirrorWidth;
        return !(basic & cast) && !((basic | cast) >> m.team.length) && (!a || elapsed >= 2 && !(a & a - 1) && !!(s & a));
      }
      case 1: {
        if (!v) return a <= Number(trial) && s <= 1 && (!s || m.team.some((u) => initiative(u.id) >= stars$1[1].speed));
        if (s > 100 || a > 63 || a & brokenScale && !trial) return false;
        const slots = a & eligible;
        if (a & followed && (!slots || elapsed < 2)) return false;
        if (slots >> m.team.length) return false;
        return m.team.every((u, i) => !(slots & 1 << i) || initiative(u.id) < stars$1[1].speed);
      }
      case 2:
        return s <= (v ? 0 : 3) && a <= 1 && !(a && s === 3);
      case 3:
        return v ? a <= 3 && s <= 2 && !(a === 3 && s === 2) : s <= 3 && (!a || a <= 2 && elapsed >= 2 && !!(s & a));
      case 4:
        return s <= 2 && a >> m.team.length === 0 && (s !== 1 || trial) && (s !== 2 || !!a && elapsed >= 2);
      case 5:
        return v ? s === 0 && a <= 3 : a <= 1 && s <= 2;
      case 6:
        return a <= (v ? 2 : 1) && s <= (v ? 2 : 3);
      default:
        return false;
    }
  }
  const deadlines = [2, 4, 4, 7, 3, 9, 10, 0, 2];
  const worldLimitTurn = (id) => {
    var _a2;
    return (_a2 = deadlines[id]) != null ? _a2 : 0;
  };
  function validWorldOath(m) {
    const o = m.oath;
    if (!o) return true;
    const { score: s, aux: a } = o;
    const success = o.phase === 2 && !o.race;
    switch (m.target) {
      case 2:
        return !a && s === Number(success);
      case 0:
        return s <= 3 && a <= 2 && (s === 3 || a === 2) === success;
      case 8:
      case 1:
        return !a && s <= 2 && s === 2 === success;
      case 3:
        return !a && s <= 3 && s === 3 === success;
      case 4:
        return !a && s <= 10 && s === 10 === success;
      case 5:
        return s <= 3 && a <= 2 && a <= m.turn - o.start && (s === 3 || a === 2) === success;
      case 6:
        return a <= 15 && s <= 3 && s === [1, 2, 4, 8].filter((bit2) => a & bit2).length && s === 3 === success;
      default:
        return false;
    }
  }
  const openingLimit = (kind, id) => kind === 4 ? starLimitTurn() : worldLimitTurn(id);
  function validOath(m) {
    const o = m.oath;
    if (o === void 0) return true;
    if (!m.legend || !o || typeof o !== "object" || Array.isArray(o) || Object.keys(o).some((k) => !["phase", "start", "score", "aux", "race"].includes(k)) || [o.phase, o.start, o.score, o.aux].some((n) => !Number.isSafeInteger(n) || n < 0 || n > 65535) || o.phase > 3 || o.race !== void 0 && o.race !== true) return false;
    if (m.kind === 0 && !validWorldOath(m)) return false;
    if (m.kind === 4 && !validStarOath(m)) return false;
    if (!o.phase) return !(o.start || o.score || o.aux || o.race);
    if (!o.start || o.start > m.turn || o.start > openingLimit(m.kind, m.target)) return false;
    const elapsed = m.turn - o.start;
    if (o.race && (o.phase !== 2 || elapsed > 2 || m.hp || m.status !== 1)) return false;
    if (o.phase === 1) return m.hp > 0 && (!elapsed ? !o.score && !o.aux && m.hp * 2 <= m.max : true) && (m.status === 2 ? elapsed <= 2 && !m.team.some((u) => u.hp) : !m.status && elapsed < 2);
    if (o.phase === 3) return elapsed === 2 && m.status === 2 && m.hp > 0 && m.team.some((u) => u.hp) && !m.first;
    return elapsed >= 1;
  }
  const ranks = {
    wounded: ["气血比例最低", (u) => -u.hp / u.max],
    healthy: ["气血比例最高", (u) => u.hp / u.max],
    fast: ["身法最高", (u) => initiative(u.id)],
    slow: ["身法最低", (u) => -initiative(u.id)],
    sturdy: ["气血上限最高", (u) => u.max],
    armored: ["防御最高", (u) => u.def],
    exposed: ["护盾最少", (u) => -u.guard]
  };
  const move$1 = (name, percent2, rank, count = 1, splash = 0) => ({ name, percent: percent2, rank, count, splash });
  const world = [
    move$1("万木穿心", 14),
    move$1("寒渊冰刺", 18, "slow", 2),
    move$1("焚天劫火", 16),
    move$1("黄泉引魂", 22, "healthy", 1, 7),
    move$1("裂岳天崩", 25, "armored", 1, 6),
    move$1("刹那千锋", 19, "fast", 2),
    move$1("四象雷劫", 17),
    void 0,
    move$1("血月狼袭", 18, "wounded")
  ];
  const stars = [
    move$1("镜月双刃", 17, "healthy", 2),
    move$1("逆鳞飞刃", 19, "exposed", 2),
    move$1("金雷贯顶", 24, "sturdy", 1, 6),
    move$1("逐日流矢", 23, "fast", 1, 7),
    move$1("地裂三重", 15, "slow", 3),
    move$1("余火焚骨", 15),
    move$1("逆流潜袭", 18, "wounded", 1, 8)
  ];
  function quantize(a) {
    return a && { ...a, percent: Math.round(a.percent / 5) * 5 };
  }
  const worldMoves = world.map(quantize), starMoves = stars.map(quantize);
  const treeBurst = { ...worldMoves[0], name: "穿林棘雨" };
  const legacyTreeBurst = { ...world[0], name: treeBurst.name };
  function halfMove(kind, id, m) {
    const old = legacyBalance(m);
    if (kind === 0 && id === 0 && (!m || modernBreak(m))) return old ? legacyTreeBurst : treeBurst;
    return kind === 0 ? (old ? world : worldMoves)[id] : kind === 4 ? (old ? stars : starMoves)[id] : void 0;
  }
  function halfGuide(kind, id, m) {
    const a = halfMove(kind, id, m);
    if (!a) return "";
    const target = a.rank ? ranks[a.rank][0] + "的 " + a.count + " 人" : "全队";
    const queued = kind === 0 && (!m || modernBreak(m));
    return "半血 · " + a.name + "　首次降至 50% 或以下且仍存活时，" + (queued ? "" : "立即") + "额外攻击" + target + "一次，伤害为目标气血上限的 " + a.percent + "%" + (a.splash ? "，其余人受 " + a.splash + "%" : "") + "。可用护盾或减伤抵挡，无法封招。" + (queued ? "遇固定大招或已预告的绝招、余招，顺延至下一空档。最后一轮不再顺延。" : "");
  }
  function halfTargets(m) {
    const { rank, count, percent: percent2, splash } = halfMove(m.kind, m.target, m);
    const live = m.team.map((u, slot) => ({ slot, u })).filter(({ u }) => u.hp > 0);
    if (rank) {
      const score = ranks[rank][1];
      live.sort((a, b) => score(b.u) - score(a.u) || a.slot - b.slot);
    }
    return live.slice(0, rank && !splash ? count : live.length).map(({ u, slot }, i) => ({ u, slot, percent: !rank || i < count ? percent2 : splash }));
  }
  function bossTell(m) {
    var _a2;
    if (m.legend) return (_a2 = singleRaid(m)) == null ? void 0 : _a2.tell(m);
  }
  function bossGuide(kind, id, m) {
    var _a2, _b;
    return (_b = (_a2 = singleRaid({ kind, target: id })) == null ? void 0 : _a2.guide(id, m)) != null ? _b : "";
  }
  function validLegend(m) {
    var _a2, _b;
    const a = m.legend;
    if (a === void 0) return true;
    const boss = singleRaid(m);
    if (!a || typeof a !== "object" || Array.isArray(a) || m.rules !== raidFormat.rules || !boss || !((_a2 = m.bossState) == null ? void 0 : _a2.initiative) || m.cap !== raidFormat.rounds || a.kind !== boss.legendId || Object.keys(a).length !== (a.half === void 0 ? 4 : 5) + (a.omens ? 1 : 0)) return false;
    if (a.half !== void 0 && (m.oath !== void 0 || !Number.isSafeInteger(a.half) || a.half < 0 || a.half > m.turn || a.half > 0 && ((_b = m.teamDamage) != null ? _b : 0) * 2 < m.max)) return false;
    const counters = [a.stack, a.phase, a.aux];
    if (counters.some((n) => !Number.isSafeInteger(n) || n < 0 || !m.turn && n !== 0)) return false;
    return boss.family === "star" || validWorldLegend(m);
  }
  const wholeRate = (value) => Math.round(value * 100 + 1e-8) / 100;
  const halfRate = (value) => Math.round(value * 200 + 1e-8) / 200;
  const percent = (rate2, old = false) => typeof rate2 === "number" ? rate2 : rate2[old ? 0 : 1];
  function talent(spells, signatureCd, passive, when, test, bonus2, mastery) {
    return { spells, signatureCd, passive, when, test, bonus: bonus2, mastery };
  }
  const talents = [
    talent([15, 1, 16], 3, "雪照锋芒", "敌方气血过半时", (m) => m.hp * 2 > m.max, { damage: 12 }, { damage: 20 }),
    talent([1, 0, 2], 3, "酒酣剑意", "每逢合击轮", (m) => m.combo, { damage: 25 }, { damage: [16, 15], heal: 2 }),
    talent([3, 17, 18], 3, "悬壶", "出手时有队员气血不足一半", (_m, _u, v) => v.hp * 2 < v.max, { heal: 5 }, { heal: 6, guard: 4 }),
    talent([4, 5, 17], 4, "百草入骨", "敌方中毒时", (m) => m.poison > 0, { damage: 10 }, { damage: [18, 20], heal: 3 }),
    talent([6, 7, 20], 3, "红绫卸劲", "自身气血不足一半时", (_m, u) => u.hp * 2 < u.max, { protect: 12 }, { reflect: 35 }),
    talent([19, 8, 20], 3, "石心", "自身有盾时", (_m, u) => u.guard > 0, { protect: 8 }, { guard: 6 }),
    talent([10, 11, 21], 3, "寒月", "每逢常规群攻轮", (m) => m.turn % 3 === 0, { damage: [18, 20] }, { damage: [16, 15], protect: 8 }),
    talent([9, 11, 22], 3, "回潮", "施放传承时", (_m, _u, _v, k) => k === 2, { guard: 5 }, { guard: 4, heal: 3 }),
    talent([13, 14, 24], 4, "浴火", "敌方正被灼烧时", (m) => burning(m), { damage: 10 }, { damage: 20 }),
    talent([12, 23, 14], 3, "熔金", "敌方有盾时", (m) => m.shield > 0, { damage: [24, 25] }, { damage: [17, 15], guard: 3 }),
    talent(
      [[15, "灵狐幻影"], [17, "青丘灵露"], [16, "九尾追魂"]],
      3,
      "摄心",
      "敌方虚弱时",
      (m) => m.weaken > 0,
      { damage: 10 },
      { damage: [18, 20] }
    ),
    talent(
      [[0, "幽冥刺"], [11, "夜雨照魂"], [16, "百灯送夜"]],
      3,
      "灯下无影",
      "自身气血不足一半时",
      (_m, u) => u.hp * 2 < u.max,
      { damage: 15 },
      { damage: [12, 10], heal: 4 }
    ),
    talent(
      [[19, "聚宝灵阵"], [1, "万宝齐发"], [17, "金玉护心"]],
      3,
      "珠联",
      "自身有盾时",
      (_m, u) => u.guard > 0,
      { damage: [8, 10] },
      { guard: 5 }
    ),
    talent(
      [[3, "仙露甘霖"], [11, "梦回水镜"], [18, "太虚续命"]],
      3,
      "回梦",
      "队中有人已复生时",
      (m) => m.team.some((v) => v.revived && v.hp > 0),
      { heal: 4 },
      { guard: 8 }
    ),
    talent(
      [[15, "寒梅剑诀"], [2, "疏影横斜"], [16, "踏雪寻梅"]],
      3,
      "傲雪",
      "敌方气血不高于一半时",
      (m) => m.hp * 2 <= m.max,
      { damage: [13, 15] },
      { damage: [22, 20] }
    ),
    talent(
      [[12, "血煞诀"], [23, "饮血归元"], [20, "孤城反照"]],
      3,
      "孤城",
      "有队员倒下时",
      (m) => m.team.some((v) => !v.hp),
      { protect: 14 },
      { heal: 5, protect: 12 }
    ),
    talent(
      [[15, "御风诀"], [4, "青笛引藤"], [16, "乘风千里"]],
      3,
      "踏风",
      "自身气血过半时",
      (_m, u) => u.hp * 2 > u.max,
      { damage: [9, 10] },
      { damage: [14, 15], protect: 10 }
    ),
    talent(
      [[6, "星辰引"], [11, "斗转星移"], [8, "天河坠星"]],
      3,
      "星盘",
      "每逢合击轮",
      (m) => m.combo,
      { guard: 5 },
      { guard: 3, protect: 15 }
    ),
    talent(
      [[9, "龙息诀"], [20, "逆鳞震海"], [22, "归墟怒潮"]],
      3,
      "逆鳞",
      "自身气血不足一半时",
      (_m, u) => u.hp * 2 < u.max,
      { reflect: [22, 20] },
      { protect: 18 }
    ),
    talent(
      [[3, "五行诀"], [6, "春雷动"], [14, "山火连营"]],
      3,
      "生生不息",
      "普通攻击时",
      (_m, _u, _v, k) => k === 0,
      { heal: 3 },
      { damage: [12, 10], guard: 4 }
    ),
    talent(
      [[3, "青竹灵息"], [17, "灵篁护心"], [4, "缚影青藤"]],
      3,
      "竹露",
      "出手时气血比例最低者无盾",
      (_m, _u, v) => !v.guard,
      { heal: 3 },
      { guard: 4, heal: 3 }
    )
  ];
  const signaturePercent = (role) => role === 0 ? 215 : role === 7 ? 280 : 155;
  const signatures$1 = [
    "以剑气重创敌方",
    "为保护目标加盾，盾量为自身气血上限的 24%",
    "复生一名未复生过的队员，若无需复生则为危者回复 31% 气血",
    "尝试封招",
    "给全队每人附加自身气血上限 9% 的护盾",
    "使敌方中毒三轮",
    "驱灵追加攻击",
    "耗自身气血上限的 7% 发动重击，至少留 1 点气血"
  ];
  function signatureText(id) {
    const role = roster[id].role;
    const description2 = id === 8 ? "使敌方灼烧三轮" : signatures$1[role];
    const power = "造成攻击的 " + signaturePercent(role) + "% 伤害";
    const effect = role === 0 ? power : role === 7 ? description2 + "，" + power : description2;
    return effect + (id === 9 || id === 10 ? "，使敌方虚弱两轮" : "");
  }
  const rate = 0.75;
  const hitRate = (value) => wholeRate(value * rate);
  const aidRate = (value) => halfRate(value * rate);
  function description(sp) {
    const pct2 = (n) => Math.round(n * 1e4) / 100 + "%";
    const extra = (v) => pct2(aidRate(sp.heal + v) - aidRate(sp.heal));
    const parts = ["追加攻击的 " + pct2(hitRate(sp.mul)) + " 伤害"];
    if (sp.opening) parts.push("敌方气血过半时追加伤害提高 " + pct2(sp.opening));
    if (sp.execute) parts.push("敌方半血及以下时追加伤害提高 " + pct2(sp.execute));
    if (sp.burn) parts.push("灼烧两轮，每轮造成攻击的 " + pct2(hitRate(sp.burn)) + " 伤害");
    if (sp.kindle) parts.push("对灼烧目标的追加伤害提高 " + pct2(sp.kindle));
    if (sp.heal) parts.push("为气血比例最低的队员回复施术者气血上限的 " + pct2(aidRate(sp.heal)));
    if (sp.rescue) parts.push("目标不足半血时额外回复施术者气血上限的 " + extra(sp.rescue));
    if (sp.leech) parts.push("命中灼烧目标时额外回复施术者气血上限的 " + extra(sp.leech));
    if (sp.guard) parts.push("敌方下次行动时自身减伤 " + pct2(aidRate(sp.guard)));
    if (sp.reflect) parts.push("敌方下次行动时反震所受伤害的 " + pct2(hitRate(sp.reflect)));
    if (sp.stun) parts.push("每三轮的群攻或蓄势时可封招，全队传承每轮限一人封招");
    return parts.join("，");
  }
  function bonusText(b) {
    const parts = [];
    if (b.damage) parts.push("本次直伤提高 " + percent(b.damage) + "%");
    if (b.heal) parts.push("为危者回复自身气血上限的 " + b.heal + "%");
    if (b.guard) parts.push("为保护目标加盾，盾量为自身气血上限的 " + b.guard + "%");
    if (b.protect) parts.push("敌方下次行动时自身减伤 " + b.protect + "%");
    if (b.reflect) parts.push("敌方下次行动时反震所受伤害的 " + percent(b.reflect) + "%");
    return parts.join("，");
  }
  function openingDelay(id) {
    return 2 - id % 3;
  }
  function companionCast(G, id, choice = 0) {
    const t = talents[id], variant2 = t.spells[choice];
    const spell = typeof variant2 === "number" ? variant2 : variant2[0], sp = G.spells[spell];
    return { name: typeof variant2 === "number" ? sp.name : variant2[1], spell, cd: sp.cd, signatureCd: t.signatureCd };
  }
  function companionInfo(G, id, choice = 0) {
    const t = talents[id], cast = companionCast(G, id, choice);
    return {
      ...cast,
      readyOn: openingDelay(id) + 1,
      text: description(G.spells[cast.spell]),
      signatureText: signatureText(id),
      passive: t.passive,
      passiveText: t.when + "，" + bonusText(t.bonus),
      mastery: bonusText(t.mastery)
    };
  }
  function burning(m) {
    var _a2;
    return !!(m.burn || ((_a2 = m.magic) == null ? void 0 : _a2.ember) || m.team.some((v) => {
      var _a3;
      return v.hp > 0 && ((_a3 = v.arts) == null ? void 0 : _a3.ember);
    }));
  }
  function companionEffect(G, m, u, low, kind, choice, points) {
    var _a2, _b, _c, _d, _e, _f, _g, _h, _i;
    const t = talents[u.id], arts = u.arts, ember = arts.ember, old = legacyOptional(m);
    const e = { mul: 1, heal: 0, guard: 0, stun: false, reflect: 0, protect: 0, burn: (_a2 = ember == null ? void 0 : ember.damage) != null ? _a2 : 0 };
    if (ember && !--ember.turns) delete arts.ember;
    if (kind === 2) {
      const prior = legacyBalance(m), spells = (_b = prior ? G.legacySpells : old ? G.spells121 : G.spells) != null ? _b : G.spells;
      const variant2 = t.spells[choice], sp = spells[typeof variant2 === "number" ? variant2 : variant2[0]];
      const hot = (sp.kindle || sp.leech) && (ember || burning(m));
      const bonus2 = m.hp * 2 > m.max ? sp.opening : sp.execute;
      const heal2 = sp.heal + (low.hp * 2 < low.max ? (_c = sp.rescue) != null ? _c : 0 : 0) + (hot ? (_d = sp.leech) != null ? _d : 0 : 0);
      e.mul += (prior ? sp.mul * rate : hitRate(sp.mul)) * (1 + (bonus2 != null ? bonus2 : 0)) * (1 + (hot ? (_e = sp.kindle) != null ? _e : 0 : 0));
      e.heal = prior ? u.max * rate * heal2 : u.max * aidRate(heal2);
      e.stun = !!sp.stun;
      e.protect = prior ? ((_f = sp.guard) != null ? _f : 0) * rate : aidRate((_g = sp.guard) != null ? _g : 0);
      e.reflect = prior ? ((_h = sp.reflect) != null ? _h : 0) * rate : hitRate((_i = sp.reflect) != null ? _i : 0);
      if (sp.burn) {
        const burn = prior ? u.atk * sp.burn * rate : u.atk * hitRate(sp.burn);
        arts.ember = { damage: Math.max(1, Math.round(burn)), turns: 2 };
      }
    }
    function add2(b) {
      if (b.damage) e.mul *= 1 + percent(b.damage, old) / 100;
      if (b.guard) e.guard += u.max * b.guard / 100;
      if (b.heal) e.heal += u.max * b.heal / 100;
      if (b.protect) e.protect += b.protect / 100;
      if (b.reflect) e.reflect += percent(b.reflect, old) / 100;
    }
    if (points >= 600 && t.test(m, u, low, kind)) add2(t.bonus);
    if (points >= 1e3 && kind === 1) add2(t.mastery);
    return e;
  }
  const featured = [5, 12, 7];
  const totalLetters = featured.length + roster.length;
  function author(index) {
    var _a2;
    return (_a2 = featured[index]) != null ? _a2 : index - featured.length;
  }
  function canReadMemory(s, index) {
    return Number.isInteger(index) && index >= 0 && index < totalLetters && (index < featured.length || canRomance(s, author(index)));
  }
  function remember(s, index) {
    var _a2;
    const b = s.bonds;
    if (!b || !canReadMemory(s, index) || !b.people[author(index)]) return;
    if (index >= featured.length && !activePartner(s, author(index))) return;
    const book2 = (_a2 = b.memories) != null ? _a2 : b.memories = Array(totalLetters).fill(0);
    if (!book2[index]) book2[index] = 1;
  }
  function recallWin(s, m) {
    if (m.status !== 1 || m.drill || m.kind === 3) return;
    for (const ally of m.team.slice(1)) {
      const index = featured.indexOf(ally.id);
      if (index >= 0 && m.kind === 0) remember(s, index);
      if (m.kind === 0) remember(s, featured.length + ally.id);
    }
  }
  function respond(s, index, answer) {
    var _a2;
    const b = s.bonds;
    if (!canReadMemory(s, index) || ((_a2 = b == null ? void 0 : b.memories) == null ? void 0 : _a2[index]) !== 1 || ![0, 1].includes(answer)) return false;
    b.memories[index] = 2 + answer;
    return true;
  }
  function followUp(s, id) {
    var _a2;
    const next2 = [];
    const book2 = (_a2 = s.bonds) == null ? void 0 : _a2.memories;
    book2 == null ? void 0 : book2.forEach((state, index) => {
      if (canReadMemory(s, index) && author(index) === id && (state === 2 || state === 3)) {
        book2[index] = state + 2;
        next2.push(index);
      }
    });
    return next2;
  }
  const Letters = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    author,
    canReadMemory,
    featured,
    followUp,
    recallWin,
    remember,
    respond,
    totalLetters
  }, Symbol.toStringTag, { value: "Module" }));
  const huntWeekly = { medals: 28, shards: 28, wisdom: 21, gifts: 7 };
  const huntId = (day2) => (day2 + 3 + week(day2) * 2) % 7;
  const realmOf = (s) => Math.max(1, Math.min(8, Math.floor(s.lv / 9)));
  function allowed$1(b, choice) {
    return Number.isInteger(choice) && choice >= 0 && choice <= 9 && (choice < 2 || bit(b.victories, victoryId(worldIds[choice - 2])));
  }
  function book$1(s) {
    var _a2, _b, _c, _d, _e;
    const b = bonds(s), day2 = bossDay(s), h = b.hunts;
    if ((h == null ? void 0 : h.day) === day2) return h;
    return {
      day: day2,
      realm: realmOf(s),
      best: 0,
      choice: h && allowed$1(b, h.choice) ? h.choice : 0,
      weekDays: h && week(h.day) === week(day2) ? h.weekDays : 0,
      days: (_a2 = h == null ? void 0 : h.days) != null ? _a2 : 0,
      wins: (_b = h == null ? void 0 : h.wins) != null ? _b : 0,
      times: (_c = h == null ? void 0 : h.times) != null ? _c : Array(7).fill(0),
      peaks: (_d = h == null ? void 0 : h.peaks) != null ? _d : Array(7).fill(0),
      flawless: (_e = h == null ? void 0 : h.flawless) != null ? _e : 0
    };
  }
  function huntInfo(s) {
    const h = book$1(s);
    return { ...h, id: huntId(h.day), box: h.best >= 0.5, weekly: h.weekDays >= 5 };
  }
  function pickHunt(s, choice) {
    const b = bonds(s), h = book$1(s);
    if (s.lv < 9 || b.raid || h.best >= 0.5 || !allowed$1(b, choice)) return false;
    h.choice = choice;
    b.hunts = h;
    return true;
  }
  function openHunt(s) {
    const h = book$1(s);
    bonds(s).hunts = h;
    return { realm: h.realm, breaks: 0 };
  }
  function huntLoot(realm, progress2, choice = 0) {
    const tier = progress2 >= 1 ? 5 : progress2 >= 0.75 ? 4 : progress2 >= 0.5 ? 3 : progress2 >= 0.25 ? 2 : progress2 > 0 ? 1 : 0;
    const medals = [0, 1, 2, 4, 5, 6][tier], box = tier >= 3, ore = box && choice >= 2 ? 1 : 0;
    return {
      stones: (medals + (box && choice === 0 ? 2 : 0)) * stoneRates[realm - 1],
      medals,
      shards: Math.max(0, tier - 1),
      iron: box && choice === 1 ? 8 * realm : 0,
      ore,
      index: ore ? choice - 2 : -1
    };
  }
  const amounts = ["stones", "medals", "shards", "iron", "ore"];
  function settleHunt(s, m) {
    const b = bonds(s), h = b.hunts, id = m.target, damage = m.max - m.hp;
    const best = Math.max(h.best, damage / m.max), box = h.best < 0.5 && best >= 0.5;
    const before = huntLoot(h.realm, h.best, h.choice), gain = huntLoot(h.realm, best, h.choice);
    for (const k of amounts) gain[k] -= before[k];
    if (!gain.ore) gain.index = -1;
    const weekly = box && h.weekDays === 4, record = damage > h.peaks[id];
    m.huntPrize = { ...gain, box, weekly, record };
    s.stones += gain.stones;
    s.paths.iron += gain.iron;
    b.medals += gain.medals;
    b.shards += gain.shards;
    if (gain.ore) b.ores[gain.index] += gain.ore;
    if (weekly) {
      b.medals += huntWeekly.medals;
      b.shards += huntWeekly.shards;
      s.paths.wisdom += huntWeekly.wisdom;
      for (let i = 0; i < huntWeekly.gifts; i++) b.gifts[(week(m.when) + i) % b.gifts.length]++;
    }
    if (box) {
      h.days++;
      h.weekDays++;
    }
    h.best = best;
    if (record) h.peaks[id] = damage;
    if (m.status === 1) {
      h.wins |= 1 << id;
      h.times[id] = Math.min(h.times[id] || m.cap, m.turn);
      if (!m.phoenix && m.team.every((u) => u.hp > 0 && !u.revived)) h.flawless |= 1 << id;
    }
  }
  const nat = (n, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  function validHunts(s, b) {
    const h = b.hunts;
    if (h === void 0) return true;
    if (!h || s.lv < 9 || !nat(h.day, b.day) || !nat(h.realm, realmOf(s)) || !h.realm || !allowed$1(b, h.choice) || !Number.isFinite(h.best) || h.best < 0 || h.best > 1 || !nat(h.weekDays, (h.day + 3) % 7 + 1) || !nat(h.days, h.day + 1) || h.days < h.weekDays || h.best >= 0.5 && !h.weekDays || !nat(h.wins, 127) || !nat(h.flawless, 127) || h.flawless & ~h.wins || !Array.isArray(h.times) || h.times.length !== 7 || !Array.isArray(h.peaks) || h.peaks.length !== 7) return false;
    return h.times.every((t, i) => nat(t, huntRounds) && !!t === bit(h.wins, i) && nat(h.peaks[i]) && (!t || h.peaks[i] > 0)) && h.times.filter(Boolean).length <= h.days;
  }
  function validHuntResult(m, b) {
    var _a2, _b;
    const h = b.hunts, p = m.huntPrize;
    if (!h || h.day !== m.when || h.realm !== ((_a2 = m.hunt) == null ? void 0 : _a2.realm) || m.target !== huntId(h.day) || m.first || m.earned || !m.auto || m.team.length < 2 || m.teamDamage !== m.team.reduce((sum, u) => sum + u.dealt, 0)) return false;
    if (!m.status) return p === void 0 && m.turn < m.cap && m.hp > 0 && m.team.some((u) => u.hp > 0);
    if (!p || !m.turn || m.status !== (m.hp ? 2 : 1) || m.hp && m.turn < m.cap && m.team.some((u) => u.hp > 0) && ((_b = m.oath) == null ? void 0 : _b.phase) !== 3 || h.best < m.teamDamage / m.max || h.peaks[m.target] < m.teamDamage || !m.hp && !bit(h.wins, m.target)) return false;
    const limit = huntLoot(h.realm, h.best, h.choice);
    return amounts.every((k) => nat(p[k], limit[k])) && p.index === (p.ore ? limit.index : -1) && typeof p.record === "boolean" && typeof p.box === "boolean" && typeof p.weekly === "boolean" && (!p.box || m.teamDamage * 2 >= m.max) && (!p.weekly || p.box && h.weekDays === 5);
  }
  function robeHit(d, amount, max) {
    const robe = d == null ? void 0 : d.types[1];
    if (robe !== 2 && robe !== 3) return amount;
    const first = Math.min(amount, max / 5);
    return robe === 2 ? amount - first * 0.3 : first * 0.9 + (amount - first) * 0.5;
  }
  function rescue(d, hp, max, lost, ban = false, reduced = false) {
    if (!d || d.types[2] !== 3 || d.rescued || !lost || hp <= 0 || hp * 5 > max * 2 || ban) return 0;
    d.rescued = true;
    return Math.min(max - hp, Math.round(max * (reduced ? 0.125 : 0.25)));
  }
  function treasureHit(x, r, n, max, direct, beforeHero = false) {
    var _a2, _b;
    if (!x || n <= 0) return n;
    const a = x.art;
    if (x.artifact === 2 && a.form) {
      const e2 = (_a2 = x.echo) != null ? _a2 : x.echo = {};
      if (a.form === 1 && direct && !e2.first) {
        e2.first = true;
        n -= Math.round(n * a.cold);
      } else if (a.form === 2 && n >= max * 0.3 && r >= ((_b = e2.next) != null ? _b : 0)) {
        n -= Math.round(Math.min(n * a.block, max * a.cap));
        e2.next = r + 4;
      }
    }
    const e = x.echo;
    if ((e == null ? void 0 : e.shell) && r - (beforeHero ? 1 : 0) < e.until) {
      const blocked = Math.min(e.shell, n);
      e.shell -= blocked;
      n -= blocked;
    }
    return n;
  }
  function borrow(x) {
    var _a2, _b, _c;
    if (!x || x.artifact !== 9 || ((_a2 = x.echo) == null ? void 0 : _a2.spent)) return;
    const e = (_b = x.echo) != null ? _b : x.echo = {};
    e.spent = true;
    if (x.art.form === 1) return Math.round(((_c = e.last) != null ? _c : 0) * x.art.repeat);
    e.owed = true;
    return 0;
  }
  function repaid(x, hp, max, won) {
    var _a2;
    if (!((_a2 = x == null ? void 0 : x.echo) == null ? void 0 : _a2.owed)) return true;
    delete x.echo.owed;
    return won || x.art.form === 2 && hp * 5 >= max;
  }
  const thresholds = [65, 30];
  function move(name, hint, aim, effect, power, health2) {
    return { name, hint, aim, effect, power, health: health2 };
  }
  const patterns = {
    8: [
      move("逐影扑杀", "扑向血量比例最低者，撕开伤口，流血两轮", "weak", "bleed", 1.25, 0.12),
      move("群狼噬月", "群狼围攻全队，流血者额外受创", "all", "hunt", 0.85, 0.11)
    ],
    0: [
      move("盘根结阵", "树根横扫全队，召来树卫", "all", "roots", 0.75, 0.065),
      move("万木穿心", "树刺贯穿全队，树卫存活时威力提高", "all", "forest", 1.05, 0.14)
    ],
    1: [
      move("深海冰牢", "重击累计输出最高者，冰封一轮", "leader", "freeze", 1.25, 0.14),
      move("寒潮覆海", "冰潮席卷全队，半血以下更危险", "all", "chill", 1.15, 0.18)
    ],
    2: [
      move("朱羽焚心", "火羽齐射累计输出最高者，穿透一半防御", "leader", "sear", 1.55, 0.16),
      move("赤炎焚天", "火雨灼烧全队，气血至少过半者额外受创", "all", "fire", 1.25, 0.18)
    ],
    3: [
      move("幽冥破印", "击碎输出最高者的护盾，再发动重击", "leader", "dispel", 1.7, 0.2),
      move("万魂归渊", "汲取全队气血，最多回复自身 1% 气血", "all", "drain", 1.2, 0.17)
    ],
    4: [
      move("玄甲列阵", "震击全队，补盾至自身气血上限的 5%", "all", "shell", 0.6, 0.06),
      move("负岳崩山", "撞击血量比例最低者，玄武有盾时威力提高", "weak", "crush", 1.35, 0.17)
    ],
    5: [
      move("日蚀夺势", "冲击全队，本轮无法积攒合击气势", "all", "delay", 1, 0.13),
      move("岁月封尘", "重创输出最高者，冰封一轮", "leader", "eclipse", 1.65, 0.22)
    ],
    6: [
      move("惊雷锁魄", "雷击输出最高者，穿透一半防御", "leader", "thunder", 2.2, 0.3),
      move("灭世龙息", "龙息横扫全队，半血以下追加一道劫雷", "all", "breath", 2, 0.31)
    ]
  };
  function moveHint(move2, phase) {
    if (phase === void 0) return move2.hint;
    switch (move2.effect) {
      case "roots":
        return "树根横扫全队，补生树根";
      case "forest":
        return "树刺贯穿全队，尚有树根时威力提高";
      case "shell":
        return phase ? "弃甲后震击全队，不再补盾" : "震击全队，未弃甲时补盾至气血上限的 5%";
      case "crush":
        return phase ? "撞击气血比例最低者，弃甲后无护盾增幅" : move2.hint;
      case "drain":
        return "汲取全队气血，幽冥领域中不再回血";
      default:
        return move2.hint;
    }
  }
  const bossMoves = (id, current = false) => {
    const pair = patterns[id];
    return current ? pair == null ? void 0 : pair.map((move2) => ({ ...move2, hint: moveHint(move2, 0) })) : pair;
  };
  function markHealth(m) {
    const q = m.moves;
    if (!q) return;
    while (q.reached < thresholds.length && m.hp * 100 <= m.max * thresholds[q.reached]) q.reached++;
  }
  function chargedMove(m) {
    const q = m.moves;
    return q && !m.status && m.hp > 0 && q.used < q.reached ? patterns[m.target][q.used] : void 0;
  }
  function aimAt(move2, live) {
    if (move2.aim === "weak") return live.reduce((a, b) => a.hp / a.max <= b.hp / b.max ? a : b);
    return live.reduce((a, b) => a.dealt >= b.dealt ? a : b);
  }
  function moveHit(m, move2, v, power) {
    const effect = move2.effect, low = v.hp * 2 < v.max;
    const heavy = effect === "forest" && m.minions > 0 || effect === "crush" && m.shield > 0 || (effect === "chill" || effect === "breath") && low || effect === "fire" && !low || effect === "hunt" && m.bleed && m.team[m.bleed.slot] === v;
    const armor = effect === "sear" || effect === "thunder" ? 0.5 : 1;
    return Math.max(0, power * move2.power + v.max * move2.health - v.def * armor) * (heavy ? 1.5 : 1);
  }
  function applyMove(m, move2, target, total) {
    var _a2, _b;
    switch (move2.effect) {
      case "roots":
        m.minions = Math.max(m.minions, Math.round(m.max * 0.025));
        break;
      case "shell":
        if (!((_a2 = m.legend) == null ? void 0 : _a2.phase)) m.shield = Math.max(m.shield, Math.round(m.max * 0.05));
        break;
      case "bleed":
        if (target.hp) m.bleed = { slot: m.team.indexOf(target), turns: 2 };
        break;
      case "freeze":
      case "eclipse":
        if (target.hp) target.frozen = 1;
        break;
      case "drain":
        if (!((_b = m.legend) == null ? void 0 : _b.phase)) m.hp = Math.min(m.max, m.hp + Math.min(total, Math.round(m.max * 0.01)));
        break;
    }
  }
  const surgeAt = (m, t = m.turn + 1) => !!m.difficulty && t >= 5 && t % 4 === 1;
  const strikeAt = (t) => t === 8 || t === 18;
  const fixedSpecial = (m, t) => modernBreak(m) && (surgeAt(m, t) || strikeAt(t) || trialsFor(m).some((round2) => round2 === t));
  const percentages = { single: 30, pair: 20, all: 10 };
  function strike(name, scope, hint) {
    return { name, scope, hint, percent: percentages[scope] };
  }
  const strikes = {
    8: strike("裂月噬心", "single", "护盾最高，同值时优先气血比例低者"),
    0: strike("万根锁魂", "pair", "当前气血最高的两人"),
    1: strike("冰棺沉渊", "pair", "累计输出最高的两人"),
    2: strike("赤羽坠日", "all", "全体存活队员"),
    3: strike("冥王夺魄", "single", "治疗量最高，同值时优先气血比例低者"),
    4: strike("镇岳沉碑", "single", "优先体修，再选防御最高者"),
    5: strike("刹那千年", "pair", "气血比例最低的两人"),
    6: strike("九霄劫雷", "all", "全体存活队员")
  };
  const signature = (id) => strikes[id];
  const fraction = (u) => u.hp / u.max;
  function compare(id, a, b) {
    switch (id) {
      case 8:
        return b.guard - a.guard || fraction(a) - fraction(b);
      case 0:
        return b.hp - a.hp;
      case 1:
        return b.dealt - a.dealt;
      case 3:
        return b.healed - a.healed || fraction(a) - fraction(b);
      case 4:
        return Number(b.role === 1) - Number(a.role === 1) || b.def - a.def;
      case 5:
        return fraction(a) - fraction(b);
      default:
        return 0;
    }
  }
  const livingSlots = (m) => m.team.map((_, i) => i).filter((i) => m.team[i].hp > 0);
  function selectTargets(m) {
    const spec = signature(m.target);
    if (!spec) return [];
    const slots = livingSlots(m);
    if (spec.scope === "all") return slots;
    slots.sort((a, b) => compare(m.target, m.team[a], m.team[b]) || a - b);
    return slots.slice(0, spec.scope === "single" ? 1 : 2);
  }
  function preview(m) {
    var _a2, _b, _c, _d, _e;
    const q = m.moves, t = m.turn + 1;
    if (m.rules !== 74 && m.rules !== 75 || !q || m.status || !m.hp || t > m.cap || surgeAt(m, t)) return;
    const original = chargedMove(m);
    const fixed = fixedSpecial(m, t);
    if (strikeAt(t) && (!original || fixed)) {
      const spec = signature(m.target);
      if (!spec) return;
      return {
        kind: "strike",
        index: t === 8 ? 0 : 1,
        name: spec.name,
        hint: spec.hint,
        all: spec.scope === "all",
        targets: (_b = (_a2 = q.lock) == null ? void 0 : _a2.slice()) != null ? _b : selectTargets(m),
        percent: spec.percent * (t === 8 ? 0.5 : 1),
        resist: true
      };
    }
    if (fixed || ((_d = (_c = m.legend) == null ? void 0 : _c.omens) == null ? void 0 : _d.halfDue)) return;
    if (!original && (!q.echo || q.echo.due > t)) return;
    const index = original ? q.used : q.echo.index, move2 = original != null ? original : bossMoves(m.target)[index];
    const all = move2.aim === "all";
    return {
      kind: original ? "health" : "echo",
      index,
      name: move2.name,
      all,
      targets: all ? livingSlots(m) : [],
      percent: 0,
      hint: original ? moveHint(move2, (_e = m.legend) == null ? void 0 : _e.phase) : "半威力余招，可封招打断，无附加效果",
      resist: !!original
    };
  }
  function impact(m, cue, blocked, resisted) {
    var _a2, _b, _c;
    const q = m.moves;
    let targets2;
    if (cue.kind === "strike") {
      targets2 = cue.targets.filter((i) => m.team[i].hp > 0);
      if (blocked) q.strikeBroken = ((_a2 = q.strikeBroken) != null ? _a2 : 0) + 1;
      else if (targets2.length) q.strikeCast = ((_b = q.strikeCast) != null ? _b : 0) + 1;
    } else {
      const move2 = bossMoves(m.target)[cue.index];
      targets2 = cue.all ? livingSlots(m) : [m.team.indexOf(aimAt(move2, m.team.filter((u) => u.hp > 0)))];
      if (cue.kind === "echo") {
        delete q.echo;
        q.echoResult = blocked ? "blocked" : "cast";
      } else if (!blocked) delete q.echo;
      else if (cue.index === 0 && m.turn + 2 <= m.cap) q.echo = { index: cue.index, due: m.turn + 2 };
    }
    if (resisted) q.resisted = ((_c = q.resisted) != null ? _c : 0) + 1;
    return { ...cue, targets: targets2, blocked, resisted, empty: !targets2.length };
  }
  function strikeDamage(cue, u, power) {
    const factor = cue.index === 0 ? 0.5 : 1;
    const rate2 = cue.percent / (100 * factor);
    const hit2 = Math.max(0, power + u.hp * rate2 - u.def * 0.5);
    return Math.min(u.max * 0.35, hit2) * factor * (cue.resisted ? 0.5 : 1);
  }
  const guardTactic = { damage: 90, shield: 70 };
  const write = (m, msg) => {
    m.logs.unshift("第 " + m.turn + " 轮 · " + msg);
    if (m.logs.length > 48) m.logs.pop();
  };
  const alive = (m) => m.team.filter((u) => u.hp > 0);
  const expeditionScene = /* @__PURE__ */ Symbol("expedition");
  const health = (u) => u.hp / u.max;
  const user = (u) => u.id < 0 ? "你" : roster[u.id].name;
  function heal(m, who, u, n, thaw = true) {
    var _a2;
    const amount = Math.min(u.max - u.hp, Math.round(n));
    who.healed += amount;
    u.hp += amount;
    if (amount) (_a2 = m[expeditionScene]) == null ? void 0 : _a2.onHeal(u, amount);
    if (amount && m.kind === 0 && m.target === 8 && m.legend) liftMark(m, u, (msg) => write(m, msg));
    if (thaw) u.frozen = 0;
  }
  function hurt(m, u, n) {
    var _a2, _b;
    const amount = Math.max(0, Math.round(n)), blocked = Math.min(u.guard, amount);
    u.guard -= blocked;
    const hit2 = Math.min(u.hp, amount - blocked);
    u.hp -= hit2;
    u.taken += hit2;
    if (u.id < 0) {
      const restored = rescue((_b = (_a2 = m.magic) != null ? _a2 : m.archived) == null ? void 0 : _b.divinity, u.hp, u.max, hit2);
      if (restored) {
        u.hp += restored;
        u.healed += restored;
        write(m, "长青 · 回复 " + restored + " 气血");
      }
    }
    return hit2;
  }
  function rescueHero(m, u, history) {
    var _a2, _b, _c;
    if (u.hp || u.id >= 0) return;
    const kit = (_b = (_a2 = m.magic) != null ? _a2 : m.archived) == null ? void 0 : _b.kit;
    if (!m.phoenix && (kit == null ? void 0 : kit.companion) === 6) {
      m.phoenix = true;
      u.hp = Math.ceil(u.max * 0.35);
      write(m, "神凰涅槃 · 重燃生机");
      return;
    }
    if (!m.hp) return;
    const replay = borrow(kit);
    if (replay === void 0) return;
    u.hp = 1;
    if ((_c = kit == null ? void 0 : kit.echo) == null ? void 0 : _c.owed) write(m, "借命纸人 · 留住一线生机");
    else {
      write(m, "百鬼送行 · 还击 " + replay);
      hit(m, u, replay, history, false, true);
      u.hp = m.hp ? 0 : 1;
    }
  }
  function loseHealth(m, d, history) {
    var _a2, _b;
    const above = m.hp * 2 > m.max;
    m.hp -= d;
    if (above && m.hp * 2 <= m.max) {
      if (((_a2 = m.legend) == null ? void 0 : _a2.half) === 0) history.crossed = true;
      if (((_b = history.boss) == null ? void 0 : _b.family) === "star" && m.cap === huntRounds && m.hp > 0) write(m, "半血狂怒 · 首领额外增攻 " + huntRage(m) + "%");
    }
  }
  function hit(m, u, n, history, swarm = false, replay = false) {
    var _a2, _b, _c, _d, _e, _f, _g, _h, _i;
    const shieldBefore = m.shield;
    if (m[expeditionScene]) n *= m[expeditionScene].taken;
    const world2 = ((_a2 = history.boss) == null ? void 0 : _a2.family) === "world";
    const bare = world2 && m.target === 0 && ((_b = m.legend) == null ? void 0 : _b.phase) && !m.minions;
    let d = Math.round(((_c = m.hunt) == null ? void 0 : _c.exposed) ? n * 1.25 : bare ? n * ((100 + rootExposure(m)) / 100) : n);
    if (swarm && m.minions > 0) {
      const a = Math.min(d, m.minions);
      m.minions -= a;
      if (m.teamDamage === void 0 || history.siege) u.dealt += a;
      d -= a;
      (_d = m.onWaveHit) == null ? void 0 : _d.call(m, u.id, a);
    }
    if (m.shield > 0) {
      const shield2 = Math.min(d, m.shield);
      m.shield -= shield2;
      d -= shield2;
      if (m.teamDamage === void 0) u.dealt += shield2;
      if (world2 && m.target === 4) {
        let recoil = Math.round(shield2 * (m.moves ? 0.13 : 0.18));
        if (m.rules === 74 || m.rules === 75) {
          const spent = history[m.team.indexOf(u)];
          recoil = Math.min(recoil, Math.round(u.max * 0.12) - spent.recoil);
          spent.recoil += recoil;
        }
        hurt(m, u, recoil);
      }
    }
    d = Math.min(m.hp, d);
    loseHealth(m, d, history);
    u.dealt += d;
    if (((_e = history.siege) == null ? void 0 : _e.role) === "wave") (_f = m.onWaveHit) == null ? void 0 : _f.call(m, u.id, d);
    if (m.moves) markHealth(m);
    if (m.teamDamage !== void 0) m.teamDamage += d;
    if (m.formation === 1 && d) hurt(m, u, Math.min(u.max * 0.06, d * 0.12));
    if (m.legend && world2) worldHit(m, (msg) => write(m, msg));
    else if (world2 && m.target === 2 && m.phase === 0 && m.hp <= m.max * 0.2) {
      m.phase = 1;
      m.hp += Math.round(m.max * 0.3);
      write(m, "朱雀涅槃，重燃三成气血");
    }
    if (world2 && m.target === 6) m.phase = m.hp <= m.max * 0.35 ? 2 : m.hp <= m.max * 0.7 ? 1 : 0;
    const damage = Math.min(m.max, (_g = m.teamDamage) != null ? _g : m.max - m.hp);
    if (((_h = history.boss) == null ? void 0 : _h.family) !== "star") m.earned = Math.max(m.earned, Math.floor(damage * (m.kind === 0 && m.target === 8 ? 2 : 4) / m.max));
    if (!replay && !u.hp && u.id < 0) rescueHero(m, u, history);
    if (shieldBefore && !m.shield && m.hp) (_i = m[expeditionScene]) == null ? void 0 : _i.shatter();
    return d;
  }
  function snapshot(m, target) {
    const team = m.team.map((u) => ({
      hp: u.hp,
      damage: u.dealt,
      taken: u.taken,
      healed: u.healed,
      guard: u.guard,
      revived: u.revived,
      cast: false,
      hit: false,
      burstHit: false,
      recoil: 0,
      reflect: 0,
      protect: 0,
      skill: 0,
      spell: void 0,
      name: void 0
    }));
    const siege = (target == null ? void 0 : target.family) === "siege" ? target : void 0;
    return Object.assign(team, { crossed: false, siege, boss: (target == null ? void 0 : target.family) === "siege" || (target == null ? void 0 : target.family) === "duo" ? void 0 : target });
  }
  function companionTurn(G, m, u, entry, blocked, support) {
    const hold = u.plan === 5 && !m.shield && m.turn < m.cap - 2;
    const arts = u.arts;
    if (!arts) {
      if (!blocked && !hold && ((m.turn + u.id + 1) % 3 === 1 || support || u.plan === 5 && m.shield > 0)) entry.skill = 1;
    } else {
      const { cd, counts, choice, favor } = arts;
      if (!blocked) {
        if (!hold && !cd[0]) entry.skill = 1;
        else if (favor >= 200 && !cd[1]) entry.skill = 2;
      }
      if (cd[0]) cd[0]--;
      if (cd[1]) cd[1]--;
      if (entry.skill) {
        const info = companionCast(G, u.id, choice), slot = entry.skill === 1 ? 0 : 1;
        cd[slot] = (slot === 0 ? info.signatureCd : info.cd) - 1;
        counts[slot]++;
        if (slot === 1) {
          entry.spell = info.spell;
          entry.name = info.name;
        }
      }
    }
    if (entry.skill === 1) entry.name = roster[u.id].skill;
    entry.cast = entry.skill !== 0;
    return entry.skill === 1;
  }
  function actionView(m) {
    return {
      hp: m.hp,
      phase: m.phase,
      shield: m.shield,
      minions: m.minions,
      teamDamage: m.teamDamage,
      charge: m.charge,
      logs: m.logs.slice(),
      moves: m.moves && { ...m.moves },
      bossState: { ...m.bossState },
      ...m.legend && { legend: { ...m.legend, ...omenView(m) } },
      ...m.hunt && { hunt: { ...m.hunt } },
      cd: m.magic.cd.slice(),
      team: m.team.map((u) => ({
        ...u,
        arts: u.arts && { ...u.arts, counts: u.arts.counts.slice(), cd: [...u.arts.cd] }
      }))
    };
  }
  function recordActions(m, history) {
    let before = actionView(m);
    function frame(kind, slot, cast, stopped = false, technique, chargeMove, legendName, burstSlot) {
      var _a2;
      const view = actionView(m), boss = kind === "boss";
      const actors = m.team.map((u, i) => {
        var _a3;
        const old = before.team[i], entry = history[i], owner = kind === "ally" && i === slot;
        const taken = u.taken - old.taken;
        return {
          id: u.id,
          role: u.role,
          hp: u.hp,
          cast: owner && entry.cast,
          ...owner && u.id >= 0 && { skill: entry.skill, spell: entry.spell, name: entry.name },
          damage: u.dealt - old.dealt,
          taken,
          hit: kind === "heavy" ? old.hp > 0 : kind === "burst" ? entry.burstHit : boss && (m[expeditionScene] ? !!(m[expeditionScene].targets & 1 << i) : entry.hit),
          heal: Math.max(0, u.hp + taken + (owner ? (_a3 = cast == null ? void 0 : cast.cost) != null ? _a3 : 0 : 0) - old.hp),
          healed: u.healed - old.healed,
          shield: u.guard > old.guard,
          fall: old.hp > 0 && !u.hp,
          revive: !old.revived && u.revived
        };
      });
      const result = {
        turn: m.turn,
        kind,
        slot,
        before,
        view,
        actors,
        stopped,
        technique,
        chargeMove,
        ...legendName && { legendName },
        shieldLoss: Math.max(0, before.shield - view.shield),
        minionLoss: Math.max(0, before.minions - view.minions),
        focus: Math.max(0, slot),
        reply: burstSlot != null ? burstSlot : boss ? m.event - 1 : -1,
        combo: kind === "combo",
        art: (_a2 = cast == null ? void 0 : cast.id) != null ? _a2 : -1,
        arts: cast == null ? void 0 : cast.arts,
        damage: view.teamDamage - before.teamDamage,
        defeated: !m.hp,
        rebirth: m.target === 2 && !before.phase && m.phase === 1 && (!m.legend || m.legend.stack > 0)
      };
      before = view;
      return result;
    }
    const steps = [];
    function station(scene) {
      var _a2;
      const targets2 = scene.targets;
      if (!targets2 && before.hp === m.hp && before.shield === m.shield && m.team.every((u, i) => u.hp === before.team[i].hp && u.guard === before.team[i].guard)) return;
      const log = m.logs.length > before.logs.length ? (_a2 = m.logs[0]) == null ? void 0 : _a2.split(" · ")[0] : "";
      const name = scene.impact || log || (m.team.some((u, i) => u.hp > before.team[i].hp) ? "回复" : "护盾");
      steps.push(frame(targets2 ? "boss" : "status", -1, void 0, false, void 0, void 0, name, targets2 ? targets2 & 1 ? 0 : 1 : -1));
    }
    return { steps, station, add: (...args) => steps.push(frame(...args)) };
  }
  function receive(m, v, t, strike2, direct, beforeHero, extra = 0, check2) {
    var _a2, _b, _c, _d, _e, _f, _g;
    const divinity = v.id < 0 ? (_b = (_a2 = m.magic) != null ? _a2 : m.archived) == null ? void 0 : _b.divinity : void 0;
    strike2 = robeHit(divinity, strike2, v.max);
    const book2 = (_c = m.magic) != null ? _c : m.archived;
    if (v.id < 0 && (book2 == null ? void 0 : book2.kit) && [1, 2, 7].includes(book2.kit.artifact)) {
      const raw = Math.round(strike2 + (m.combo ? 0 : extra));
      const shell = (_e = (_d = book2.kit.echo) == null ? void 0 : _d.shell) != null ? _e : 0;
      const remaining = treasureHit(book2.kit, t, raw, v.max, direct, beforeHero);
      if (check2 && shell > ((_g = (_f = book2.kit.echo) == null ? void 0 : _f.shell) != null ? _g : 0)) check2.shielded = true;
      if (remaining < raw) write(m, "法宝抵挡 " + (raw - remaining));
      strike2 = remaining - (m.combo ? 0 : extra);
    }
    const w = book2 == null ? void 0 : book2.weave;
    if (v.id < 0 && (w == null ? void 0 : w.shell) && strike2 > 0) {
      const blocked = Math.min(w.shell, Math.round(strike2));
      w.shell -= blocked;
      strike2 = Math.max(0, strike2 - blocked);
      if (check2 && blocked) check2.shielded = true;
    }
    if (m.combo && extra && m.tally) {
      const damage = (n) => Math.min(v.hp, Math.max(0, Math.round(n) - v.guard));
      m.tally.blocked += damage(strike2 + extra) - damage(strike2);
    }
    if (check2 && v.guard > 0 && Math.round(strike2) > 0) check2.shielded = true;
    if (m[expeditionScene]) strike2 = m[expeditionScene].covered(v, strike2);
    return hurt(m, v, strike2 + (m.combo ? 0 : extra));
  }
  function actInOrder(G, s, m, z, t, history, cue, armed, check2, frames) {
    var _a2, _b, _c, _d, _e, _f, _g, _h, _i;
    const sorted = ordered(m), q = m.moves, boss = history.boss;
    const duo = m[expeditionScene];
    const specialAttack = duo ? duo.warn : t % 3 === 0 || surgeAt(m, t) || !!cue;
    function grant(u, n) {
      const amount = Math.round(n);
      if (duo) duo.native(u, amount);
      else u.guard += amount;
    }
    let afterBoss = false;
    let aura = 0, protector, cast;
    let stop = false, resisted, heritageSeal = false;
    function seal(u) {
      var _a3;
      if (afterBoss) {
        u.response = { ...(_a3 = u.response) != null ? _a3 : { guard: 1, reflect: 0, thorns: 0 }, seal: true };
        return;
      }
      if ((cue == null ? void 0 : cue.resist) && !m.combo && !resisted) {
        resisted = u;
        return;
      }
      if (u !== resisted) {
        stop = true;
        u.control++;
      }
    }
    const modern = modernBreak(m), omens = (_a2 = m.legend) == null ? void 0 : _a2.omens;
    function interrupt() {
      var _a3, _b2, _c2, _d2;
      if (((_a3 = m.legend) == null ? void 0 : _a3.half) !== 0 || !history.crossed && !(omens == null ? void 0 : omens.halfDue) || !m.hp || !alive(m).length) return;
      if (modern && t < m.cap && (fixedSpecial(m, t) || cue)) {
        if (!omens.halfDue) {
          omens.halfDue = t;
          write(m, "半血绝招 · 避开本轮大招，顺延至下个空档");
        }
        return;
      }
      if (omens == null ? void 0 : omens.halfDue) delete omens.halfDue;
      m.legend.half = t;
      const targets2 = halfTargets(m), name = halfMove(m.kind, m.target, m).name;
      const losses = [], counters = [];
      for (const { u, slot, percent: percent2 } of targets2) {
        const entry = history[slot];
        entry.burstHit = true;
        const response = u.response;
        let guard = (_b2 = response == null ? void 0 : response.guard) != null ? _b2 : 1 - entry.protect, reflect = (_c2 = response == null ? void 0 : response.reflect) != null ? _c2 : entry.reflect, thorns = 0;
        if (u.id < 0) {
          if (cast && !afterBoss) {
            ({ guard, reflect, thorns } = cast);
          } else {
            const passive = G.raidGuard(m.magic, u, t, true, m.phase > 0, entry.hp);
            guard *= passive.guard;
            reflect = (_d2 = response == null ? void 0 : response.reflect) != null ? _d2 : passive.reflect;
            thorns = passive.thorns;
          }
        }
        const raw = u.max * percent2 / 100 * guard * (1 - aura) * (m.weaken ? 0.77 : 1) * (m.ward ? 0.96 : 1);
        const lost = receive(m, u, t, raw, true, !cast);
        losses.push(user(u) + (lost ? " −" + lost : " 格挡"));
        if (lost) {
          const back = thorns + Math.round(lost * reflect);
          if (back) counters.push([u, back]);
          if (!u.hp && u.id < 0) rescueHero(m, u, history);
          observeLoss(m, u, lost, 1);
        }
      }
      write(m, "半血绝招 · " + name + " · " + losses.join("、"));
      for (const [u, n] of counters) {
        if (!m.hp) break;
        hit(m, u, n, history);
        write(m, user(u) + " · 反震 " + n);
      }
      frames == null ? void 0 : frames.add("burst", -1, void 0, false, void 0, void 0, name, targets2[0].slot);
    }
    if ((omens == null ? void 0 : omens.halfDue) && !fixedSpecial(m, t)) interrupt();
    const allies = alive(m), prior = legacyParty(m);
    const ids = m.team.map((u) => u.id);
    const order = sorted || history.siege ? raidOrder(m.kind, m.target, ids) : void 0;
    const slots = order ? order.filter((a) => duo || sorted || a.slot >= 0).map((a) => a.slot) : m.team.map((_, i) => i);
    for (const u of allies) if ((_b = u.response) == null ? void 0 : _b.seal) seal(u);
    if (m.combo && m.hp && allies.length) {
      const lead = allies[0], type = m.pair === -2 ? 5 : (_c = linkKinds[m.pair]) != null ? _c : -1;
      m.charge = 0;
      const before = lead.dealt;
      hit(m, lead, allies.reduce((v, u) => v + u.atk, 0) * (type === 0 ? 2 : type === -1 ? 0.65 : prior ? 1.14 : 1.15), history, true);
      duo == null ? void 0 : duo.combo();
      if (m.tally) {
        m.tally.uses++;
        m.tally.damage += lead.dealt - before;
      }
      if (type === 1 || type === 5) for (const u of allies) heal(m, lead, u, 0.22 * u.max);
      if (type === 1) m.poison = 3;
      if (type === 2) {
        m.shield = 0;
        m.weaken = 3;
      }
      if (type === 3) {
        stop = true;
        lead.control++;
      }
      if (type === 4 || type === 5) for (const u of allies) grant(u, u.max * 0.25);
      write(m, comboName(m, s) + "发动");
      frames == null ? void 0 : frames.add("combo", -2);
      interrupt();
    }
    let technique, chargeMove;
    function enemyTurn() {
      var _a3, _b2;
      if (!m.hp || !alive(m).length) return;
      const hero = m.team[0];
      let defense = cast;
      if (sorted) {
        for (const [i, u] of m.team.entries()) {
          const previous = u.response;
          delete u.response;
          if (!u.hp) continue;
          if (u.role === 1 && !u.frozen) protector = u;
          if (!i && !cast) {
            const passive = G.raidGuard(m.magic, hero, t, specialAttack, m.phase > 0, history[i].hp);
            defense = previous ? { guard: passive.guard * previous.guard, reflect: previous.reflect, thorns: passive.thorns } : passive;
          } else if (previous) {
            history[i].protect = 1 - previous.guard;
            history[i].reflect = previous.reflect;
          }
        }
      }
      if (duo) {
        duo.targets = 0;
        duo.impact = "";
        duo.attack(defense, stop, aura);
        frames == null ? void 0 : frames.add("boss", -1, void 0, stop, void 0, void 0, stop ? "封招" : duo.impact || "普攻", stop ? -1 : duo.targets & 1 ? 0 : 1);
        afterBoss = true;
        return;
      }
      const blocked = stop || m.combo;
      if (cue) {
        chargeMove = impact(m, cue, blocked, !!resisted);
        if (resisted) write(m, user(resisted) + "的封招被抵挡" + (blocked ? "" : " · 本次招式伤害减半"));
        if (blocked) {
          const reason = m.combo ? "合击" : resisted ? "双人封招" : "封招";
          write(m, reason + "打断 · " + (cue.kind === "echo" ? "余招 " : "") + cue.name);
        }
      }
      if (q && armed) {
        q.used++;
        technique = { index: q.used - 1, name: armed.name, blocked, all: armed.aim === "all" };
        if (blocked) {
          q.broken++;
          if (!cue) write(m, (stop ? "封招" : "合击") + "打断 · " + armed.name);
        }
      }
      const move2 = (cue == null ? void 0 : cue.kind) === "echo" ? bossMoves(z)[cue.index] : armed;
      const surge = surgeAt(m, t);
      const verdict = modern ? void 0 : decideBreak(m, stop);
      const failed = verdict && !verdict.broken;
      const pattern = z >= 0 && m.legend ? prepareWorld(
        m,
        stop,
        stop || !!(chargeMove == null ? void 0 : chargeMove.blocked) || surge && m.combo,
        !!cue || surge || !!failed,
        (msg) => write(m, msg)
      ) : void 0;
      if ((pattern == null ? void 0 : pattern.stagger) && !stop && (t === 6 || t === 11)) write(m, "首领威压 · 攻击提高 " + (t === 6 ? 15 : 30) + "%");
      if (!stop && !(pattern == null ? void 0 : pattern.stagger)) retaliate(m, z, t, aura, protector, history, defense, m.combo ? void 0 : move2, chargeMove, check2, pattern, verdict);
      else if (check2) {
        check2.stopped = true;
        const recoil = starRebound(m);
        if (recoil) {
          hit(m, m.team[m.hunt.mark], recoil, history);
          write(m, "万雷反噬 · " + recoil);
        }
      }
      if (verdict) {
        const reason = ["", "第一条件", "第二条件", "封招", "合击"][verdict.via];
        write(m, breakName(m) + (failed ? " · 未破招，全队重击 · 本击损血 " + verdict.lost : " · 破招成功 · " + reason));
      }
      afterBoss = true;
      frames == null ? void 0 : frames.add("boss", -1, void 0, stop, technique, chargeMove, failed ? breakName(m) : stop ? void 0 : pattern == null ? void 0 : pattern.name);
      if (modern && m.hp && alive(m).length) {
        const record = decideBreak(m, stop);
        if (record == null ? void 0 : record.broken) {
          write(m, breakName(m) + " · 破招成功 · 第" + (record.via === 1 ? "一" : "二") + "条件 · 免除本次" + (signatureBreak(m) ? "专属技能" : "追加重击"));
        } else if (record) {
          const first2 = m.team.findIndex((u) => u.hp > 0);
          const guard = defense && !specialAttack && signatureBreak(m) ? { ...defense, guard: defense.guard * G.X.petMoveGuard(m.magic.kit) } : defense;
          extraBlow(m, record, history, aura, guard);
          frames == null ? void 0 : frames.add("heavy", -1, void 0, false, void 0, void 0, breakName(m), (_b2 = (_a3 = record.targets) == null ? void 0 : _a3[0]) != null ? _b2 : first2);
        }
      }
      interrupt();
    }
    const special = z === 3 && (m.bossState ? !!m.bossState.silence : t % 3 === 1 && t > 1);
    if (special && m.bossState) {
      delete m.bossState.silence;
      write(m, "噬灵夺魄 · 本轮全队术法被封");
    }
    for (const slot of slots) {
      if (!m.hp || !alive(m).length || (duo == null ? void 0 : duo.fallen())) break;
      if (slot < 0) {
        enemyTurn();
        continue;
      }
      const u = m.team[slot], entry = history[slot];
      if (!u.hp || !entry.hp || sorted && u.revived && !entry.revived) continue;
      const frozen = !!u.frozen;
      if (frozen) u.frozen--;
      let dmg, ongoing = false, burn = 0;
      const book2 = (_d = m.magic) != null ? _d : m.archived;
      const debt = u.id < 0 && ((_f = (_e = book2.kit) == null ? void 0 : _e.echo) == null ? void 0 : _f.owed);
      if (u.id < 0) {
        if (m.target === 6 && (check2 || m.legend && (boss == null ? void 0 : boss.family) === "star")) ongoing = ongoingHeroDamage(m);
        cast = G.raidCast(book2, u, m.hp, m.max, special, {
          turn: t,
          openingHp: entry.hp,
          frozen,
          afterBoss,
          shield: m.shield,
          rage: m.phase > 0,
          def: duo ? duo.def : boss && m.rules === raidFormat.rules ? boss.stats((_h = (_g = m.hunt) == null ? void 0 : _g.realm) != null ? _h : 0, m.cap).def : Math.round(m.power * 0.9),
          boss: m.kind !== 3 && ((_i = history.siege) == null ? void 0 : _i.role) !== "wave",
          elite: false,
          move: specialAttack || !sorted && !!chargedMove(m)
        });
        if (afterBoss && u.hp) u.response = { guard: cast.guard, reflect: cast.reflect, thorns: cast.thorns };
        if (cast.frozen) {
          frames == null ? void 0 : frames.add("frozen", slot);
          continue;
        }
        entry.cast = cast.id !== void 0;
        if (u.arts && cast.id !== void 0) {
          const slot2 = book2.active.indexOf(cast.id);
          if (slot2 >= 0) u.arts.counts[slot2]++;
        }
        if (cast.heal) heal(m, u, u, cast.heal);
        if (cast.stun) seal(u);
        const title2 = cast.id === void 0 ? "普攻" : G.spells[cast.id].name;
        if (cast.id !== void 0 || cast.notes.length) write(m, "主角 · " + title2 + (cast.critical ? "暴击" : "") + " " + cast.notes.join(" · "));
        dmg = cast.damage;
      } else {
        const living = alive(m);
        const low = living.reduce((a, b) => health(a) <= health(b) ? a : b);
        const hero = m.team[0], guard = u.plan === 2 && hero.id < 0 && hero.hp ? hero : low;
        const support = u.plan === 4 && health(low) < 0.5 || u.plan === 6 && health(low) < 0.25;
        const signature2 = companionTurn(G, m, u, entry, special || frozen || !!(duo == null ? void 0 : duo.reserve), support);
        if (frozen) {
          frames == null ? void 0 : frames.add("frozen", slot);
          continue;
        }
        const effect = u.arts && companionEffect(G, m, u, low, entry.skill, u.arts.choice, u.arts.favor);
        dmg = u.atk * (signature2 ? prior ? 1.55 : signaturePercent(u.role) / 100 : 1);
        if (u.plan === 2 || u.plan === 3) {
          grant(guard, u.def * (guardTactic.shield / 100));
          dmg *= legacyOptional(m) ? 0.92 : guardTactic.damage / 100;
        }
        if (support && signature2) {
          heal(m, u, low, low.max * (u.plan === 6 ? 0.29 : 0.14));
          dmg *= 0.65;
        }
        if (u.role === 1) {
          protector = u;
          if (signature2) grant(guard, u.max * 0.24);
        }
        if (u.role === 2 && !special) {
          const dead = m.team.find((v) => !v.hp && !v.revived);
          if (dead && signature2) {
            dead.revived = true;
            heal(m, u, dead, dead.max * 0.33);
            write(m, user(u) + "起死回生");
          } else heal(m, u, low, low.max * (signature2 ? 0.31 : 0.075));
        }
        if (u.role === 4) {
          aura = 0.15;
          if (signature2) for (const v of living) grant(v, v.max * 0.09);
        }
        if (signature2) {
          if (u.role === 0) {
            if (prior) dmg *= 1.38;
            if (u.id === 9) m.weaken = 2;
          }
          if (u.role === 3) {
            if (u.id === 8) m.burn = 3;
            else seal(u);
          }
          if (u.role === 5) m.poison = 3;
          if (u.role === 6) {
            dmg += u.atk * 0.8;
            if (u.id === 10) m.weaken = 2;
          }
          if (u.role === 7) {
            hurt(m, u, Math.min(u.hp - 1, u.max * 0.07));
            if (prior) dmg *= 1.8;
          }
          if (u.plan === 5 && m.shield) dmg *= 2;
        }
        if (effect) {
          entry.reflect = effect.reflect;
          entry.protect = effect.protect;
          if (afterBoss && (effect.reflect || effect.protect))
            u.response = { guard: 1 - effect.protect, reflect: effect.reflect, thorns: 0 };
          dmg = dmg * effect.mul + effect.burn;
          burn = effect.burn;
          ongoing = burn > 0;
          if (effect.heal > 0) heal(m, u, low, effect.heal, u.role === 2);
          if (effect.guard > 0) grant(guard, effect.guard);
          if (effect.stun && (t % 3 === 0 || cue) && !heritageSeal) {
            seal(u);
            heritageSeal = true;
          }
        }
        if (entry.cast) write(m, user(u) + " · " + entry.name);
      }
      if (duo) dmg = duo.modify(slot, entry.cast, dmg, cast, burn);
      const dealt = hit(m, u, dmg * (1 + aura + (m.weaken ? 0.2 : 0)), history, u.plan === 1);
      duo == null ? void 0 : duo.after(slot, entry.cast, cast, dealt);
      boss == null ? void 0 : boss.contact(m, entry.cast, dealt, afterBoss, ongoing, check2, (msg) => write(m, msg));
      if (debt && !repaid(book2.kit, u.hp, u.max, !m.hp)) {
        u.hp = 0;
        write(m, "借命已尽 · 未能还命");
      }
      frames == null ? void 0 : frames.add("ally", slot, u.id < 0 ? cast : void 0);
      interrupt();
    }
    const first = alive(m)[0];
    if (m.hp && first && !(duo == null ? void 0 : duo.fallen()) && (m.poison || m.burn)) {
      duo == null ? void 0 : duo.dot(!!m.burn, !!m.poison);
      const dealt = hit(m, first, ((duo == null ? void 0 : duo.has(18)) ? 1.5 : 1) * m.max * ((m.poison ? 0.015 : 0) + (m.burn ? 0.018 : 0)), history);
      if (dealt && (boss == null ? void 0 : boss.family) === "star" && m.target === 6 && m.legend) m.legend.aux = 1;
      if (check2 && dealt) check2.dot = true;
      if (m.poison) m.poison--;
      if (m.burn) m.burn--;
      frames == null ? void 0 : frames.add("status", -3);
      interrupt();
    }
    if (!sorted) enemyTurn();
    return { stop, cast, technique, chargeMove };
  }
  function extraBlow(m, record, history, aura, defense) {
    const t = m.turn, base = rateAt(t, m), art = signatureBreak(m);
    if (art) prepareBreakArt(m, record);
    const counters = [];
    for (const [slot, u] of m.team.entries()) {
      if (!u.hp) continue;
      const entry = history[slot], hero = u.id < 0, guard = hero && defense ? defense.guard : 1 - entry.protect;
      const early = hero && history.boss.speed > initiative(u.id);
      const rate2 = (base + (art ? extraPercent(m, record, slot) : 0)) / 100 * (m.weaken ? 0.77 : 1) * (1 - aura) * (m.ward ? 0.96 : 1);
      const lost = receive(m, u, t, u.max * rate2 * guard, true, early);
      entry.hit = true;
      record.lost += lost;
      if (!lost) continue;
      const back = hero && defense ? defense.thorns + Math.round(lost * defense.reflect) : Math.round(lost * entry.reflect);
      if (back) counters.push([u, back]);
      if (hero && !u.hp) rescueHero(m, u, history);
      observeLoss(m, u, lost, 2);
    }
    if (art && m.target === 1) freezeSurvivor(m, record);
    write(m, breakName(m) + " · 未破招，" + (art ? "发动专属技能 · " + effectText(m, record) : "全队追加重击") + " · 追加损血 " + record.lost);
    for (const [u, n] of counters) {
      if (!m.hp) break;
      hit(m, u, n, history);
      write(m, user(u) + " · 反震 " + n);
    }
  }
  function retaliate(m, z, t, aura, protector, history, cast, move2, action, check2, pattern, verdict) {
    var _a2, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k;
    const live = alive(m), strong = t % 3 === 0;
    const hunt = ((_a2 = history.boss) == null ? void 0 : _a2.family) === "star" && m.cap === huntRounds;
    const pressure = (_c = (_b = history.boss) == null ? void 0 : _b.pressure(m)) != null ? _c : 0;
    if (!hunt && pressure && (t === 6 || t === 11)) write(m, "首领威压 · 攻击提高 " + pressure + "%");
    if (z === 0 && !pattern) {
      if (t % 4 === 1) m.minions = Math.round(m.max * 0.045);
      if (m.minions) m.hp = Math.min(m.max, m.hp + Math.round(m.max * 0.024));
    }
    if (z === 4 && !pattern && t % 3 === 1) m.shield = Math.round(m.max * 0.1);
    if (z === 1 && strong && (pattern == null ? void 0 : pattern.frost) !== false || z === 5 && t % 4 === 0) {
      live[t % live.length].frozen = 1;
      if (z === 5) {
        m.charge = 0;
        live[(t + 1) % live.length].frozen = 1;
      }
    }
    const surge = surgeAt(m, t), all = strong || m.phase === 2 || surge || !!(pattern == null ? void 0 : pattern.all);
    const ordinary2 = (m.rules === 74 || m.rules === 75) && m.moves && !action && !surge;
    const punish = hunt && huntPunish(m, t), finale = hunt && t === m.cap;
    const scale = punish || finale ? 1.5 : ordinary2 ? (all ? 1.05 : 1.1) * ((_d = pattern == null ? void 0 : pattern.scale) != null ? _d : 1) : pattern ? pattern.scale : starStrike(m);
    const strikeCue = (action == null ? void 0 : action.kind) === "strike" && !action.blocked ? action : void 0;
    const echo = (action == null ? void 0 : action.kind) === "echo";
    const mark = (_e = m.hunt) == null ? void 0 : _e.mark;
    const target = mark !== void 0 ? m.team[mark] : (protector == null ? void 0 : protector.hp) ? protector : huntTarget(m, live, live[t % live.length]);
    if (check2 && m.target === 5) check2.healing = healing(m);
    const marked = move2 ? aimAt(move2, live) : target;
    m.event = ((_f = strikeCue == null ? void 0 : strikeCue.targets[0]) != null ? _f : m.team.indexOf(marked)) + 1;
    const losses = [], others = [];
    let total = 0, back = 0;
    const counters = [];
    const howl = z === 8 && t % 3 === 1, bite = z === 8 && t % 3 === 2;
    const state = m.bossState;
    const furious = z === 8 && (state ? !!state.howl : !howl);
    if (furious && (state == null ? void 0 : state.howl)) {
      state.howl--;
      if (!state.howl) delete state.howl;
    }
    if (howl) {
      if (state) state.howl = 2;
      write(m, "狼啸 · 接下来两次攻击威力 +" + howlBonus(m) + "%");
    }
    if (bite) {
      m.bleed = { slot: m.team.indexOf(target), turns: 2 };
      if (m.legend) m.legend.stack = m.bleed.slot + 1;
      write(m, "撕咬 · " + user(target) + "流血两轮");
    }
    const attack2 = m.rules === 75 && m.moves ? m.power * (1 + stageRaise(m.moves.reached, m) / 100) : m.power;
    for (const v of live) {
      const power = attack2 * (1 + pressure / 100) * (1 + m.phase * 0.18) * (m.weaken ? 0.77 : 1) * (1 - aura) * (m.ward ? 0.96 : 1) * (furious ? (100 + howlBonus(m)) / 100 : 1);
      const slot = m.team.indexOf(v);
      let direct = scale && (all || target === v) ? Math.max(1, power * (all ? 0.84 : 1.22) * scale - v.def) : 0;
      if (mark === slot) direct = Math.max(direct, power * 1.25 * scale - v.def, v.max * 0.19 * power * scale / attack2);
      const selected = strikeCue == null ? void 0 : strikeCue.targets.includes(slot);
      if (strikeCue && selected) {
        v.guard = Math.round(v.guard * 0.5);
        direct = Math.max(direct, strikeDamage(strikeCue, v, power));
      }
      const struck = !!move2 && (move2.aim === "all" || v === marked);
      history[slot].hit = !!scale && (all || target === v) || struck || !!selected || (pattern == null ? void 0 : pattern.stalking) === slot;
      if (!echo && struck && move2.effect === "dispel") {
        v.guard = 0;
        const book2 = (_g = m.magic) != null ? _g : m.archived;
        if (v.id < 0) {
          if (book2 == null ? void 0 : book2.weave) delete book2.weave.shell;
          if ((_i = (_h = book2 == null ? void 0 : book2.kit) == null ? void 0 : _h.echo) == null ? void 0 : _i.shell) book2.kit.echo.shell = 0;
        }
      }
      const specialHit = struck ? moveHit(m, move2, v, power) * (echo || (action == null ? void 0 : action.resisted) ? 0.5 : 1) : 0;
      const mitigation = v.id < 0 && cast ? cast.guard : 1 - history[slot].protect;
      const divinity = v.id < 0 ? (_k = (_j = m.magic) != null ? _j : m.archived) == null ? void 0 : _k.divinity : void 0;
      const extra = surge ? Math.round(robeHit(divinity, v.max * (m.difficulty === 2 ? 0.23 : 0.15) * mitigation, v.max)) : 0;
      const bleed = m.bleed && m.team[m.bleed.slot] === v ? v.max * 0.035 : 0;
      const hazard = ((pattern == null ? void 0 : pattern.realm) ? v.max * 0.02 : 0) + ((pattern == null ? void 0 : pattern.stalking) === slot ? v.max * 0.045 : 0);
      let strike2 = (direct + specialHit + bleed + hazard + (z === 2 ? v.max * 0.035 : 0) + (z >= 0 && m.minions ? attack2 * (rootStrike(m) / 100) : 0)) * mitigation;
      if (verdict && !verdict.broken) {
        const heavy = v.max * rateAt(t, m) / 100 * (m.weaken ? 0.77 : 1) * (1 - aura) * (m.ward ? 0.96 : 1);
        strike2 = Math.max(strike2, heavy * mitigation);
        history[slot].hit = true;
      }
      const beforeHero = v.id < 0 && ordered(m) && history.boss.speed > initiative(v.id);
      const lost = receive(m, v, t, strike2, history[slot].hit, beforeHero, extra, check2);
      if (verdict && !verdict.broken) verdict.lost += lost;
      if (check2 && lost && m.target === 2) check2.wounded = true;
      if (check2 && mark === slot) {
        check2.thunder = lost;
        if (!v.hp) check2.downed = true;
      }
      const reflected = Math.round(lost * history[slot].reflect);
      if (v.id >= 0 && reflected) counters.push([v, reflected]);
      if (action && !action.blocked && history[slot].hit) {
        const label2 = user(v) + (lost ? " −" + lost : " 未损血");
        if (struck || selected) losses.push(label2);
        else others.push(label2);
      }
      total += lost;
      if (v.id < 0) {
        if (cast && lost) back = cast.thorns + Math.round(lost * cast.reflect);
        if (!v.hp) rescueHero(m, v, history);
      }
      observeLoss(m, v, lost, verdict && !verdict.broken ? 2 : check2 ? 3 : surge && !m.combo ? 4 : action && !action.blocked && (struck || selected) ? 5 : strong ? 6 : 0);
    }
    if (m.bleed && !--m.bleed.turns) delete m.bleed;
    if (back) {
      hit(m, m.team[0], back, history);
      write(m, "主角 · 反震 " + back);
    }
    for (const [u, n] of counters) {
      if (!m.hp) break;
      hit(m, u, n, history);
      write(m, user(u) + " · 反震 " + n);
    }
    if (surge) write(m, m.combo ? "合击抵消天威" : "天威降临 · 全队受创");
    if (z === 3 && strong && m.hp) {
      if (!pattern) m.hp = Math.min(m.max, m.hp + total);
      if (state) {
        state.silence = true;
        write(m, "噬灵夺魄 · 下一轮全队封术");
      }
    }
    if (move2 && m.hp && !echo) {
      applyMove(m, move2, marked, total);
      if (m.legend && move2.effect === "roots") syncRoots(m, (msg) => write(m, msg));
      if (m.legend && move2.effect === "bleed" && marked.hp) m.legend.stack = m.team.indexOf(marked) + 1;
    }
    if ((pattern == null ? void 0 : pattern.realm) && m.hp) {
      const loss = Math.min(m.hp - 1, Math.round(m.max * 0.01));
      loseHealth(m, loss, history);
      write(m, "幽冥领域 · 魔尊损血 " + loss + "，全队承受额外伤害");
    }
    if (action && !action.blocked) {
      if (others.length) write(m, (all ? "同轮群攻" : "同轮普攻") + " · " + others.join("、"));
      const label2 = echo ? "余招" : strikeCue ? "杀招" : "绝招";
      write(m, label2 + " · " + action.name + " · " + (action.empty ? "目标已倒下，未命中" : losses.join("、")));
    } else if (move2) {
      write(m, move2.name + " · " + (move2.aim === "all" ? "全队" : user(marked)) + " · 本轮伤害 " + total);
    }
    if (check2) write(m, huntMove(m, t) + " · 伤害 " + total);
    if (punish) write(m, "追击 · " + user(target) + " · 伤害 " + total);
    if (finale) write(m, "七曜天陨 · 全队损血 " + total);
    if (strong && z >= 0) write(m, bosses[z][2] + (action ? " · 本轮合计损血 " : " · 伤害 ") + total);
  }
  function resolveRound(G, s, m, capture = false) {
    var _a2, _b, _c, _d, _e, _f, _g, _h, _i, _j;
    const duo = m[expeditionScene], cue = duo ? void 0 : preview(m);
    const target = raidFor(m), boss = (target == null ? void 0 : target.family) === "siege" || (target == null ? void 0 : target.family) === "duo" ? void 0 : target;
    const log = (msg) => write(m, msg);
    const t = ++m.turn, z = (boss == null ? void 0 : boss.family) === "world" ? boss.id : -1;
    if (m.formation === 0 && t > 1 && t % 3 === 1) {
      m.shield = Math.round(m.max * 0.14);
      write(m, "玄壁重铸");
    }
    const check2 = boss == null ? void 0 : boss.openRound(m, log);
    const start = m.hp, phase = m.phase, history = snapshot(m, target);
    m.combo = (!duo || m.team.length > 1) && m.charge >= 3;
    m.event = 0;
    const q = m.moves, armed = modernBreak(m) ? (cue == null ? void 0 : cue.kind) === "health" ? chargedMove(m) : void 0 : surgeAt(m, t) ? void 0 : chargedMove(m);
    if (q == null ? void 0 : q.lock) delete q.lock;
    const prior = (_a2 = q == null ? void 0 : q.reached) != null ? _a2 : 0;
    const before = m.teamDamage;
    const frames = capture && target && m.rules === raidFormat.rules ? recordActions(m, history) : void 0;
    if (duo) {
      duo.beforeTurn(t, history);
      frames == null ? void 0 : frames.station(duo);
    }
    const { stop, cast, technique, chargeMove } = duo && (!m.hp || duo.fallen()) ? { stop: false, cast: void 0, technique: void 0, chargeMove: void 0 } : actInOrder(G, s, m, z, t, history, cue, armed, check2, frames);
    if (duo) {
      duo.afterTurn(t);
      frames == null ? void 0 : frames.station(duo);
    }
    if (before !== void 0) (_b = boss == null ? void 0 : boss.afterActions) == null ? void 0 : _b.call(boss, m, history, before, stop, log);
    const last2 = frames == null ? void 0 : frames.steps[frames.steps.length - 1];
    if (last2 && (boss == null ? void 0 : boss.afterActions) && ((_c = m.legend) == null ? void 0 : _c.omens)) last2.view = actionView(m);
    if (z >= 0 && !m.drill && (!m.hp || ((_d = m.legend) == null ? void 0 : _d.half) === t || !stop && (t % 3 === 0 || z === 5 && t % 4 === 0 || armed && !m.combo || cue && !m.combo)))
      (_e = G.Furnace) == null ? void 0 : _e.see(s, bosses[z][0]);
    const deltas = m.team.map((u, i) => u.dealt - history[i].damage);
    m.focus = deltas.reduce((best, v, i) => v > deltas[best] ? i : best, 0);
    if (m.formation === 2 && m.hp && t % 3 === 0 && !stop) {
      m.hp = Math.min(m.max, m.hp + Math.round(m.max * 0.05));
      m.charge = Math.max(0, m.charge - 1);
      write(m, "逆潮回涌 · 回复 5%，气势 −1");
    }
    if (m.weaken) m.weaken--;
    const stolen = signatureBreak(m) && z === 5 && m.legend.omens.records.some((r) => r.round === t && !r.broken);
    if (!stolen && ((armed == null ? void 0 : armed.effect) !== "delay" || !technique || technique.blocked)) m.charge = Math.min(3, m.charge + 1);
    if (!duo) write(m, (stop ? "封招成功 · " : "") + "敌方气血 " + (m.hp > start ? "+" : "−") + Math.abs(start - m.hp));
    const finished = !m.hp || (duo ? duo.fallen() : !alive(m).length) || t >= m.cap;
    (_f = boss == null ? void 0 : boss.closeRound) == null ? void 0 : _f.call(boss, m, check2, finished, log);
    if (last2 && (boss == null ? void 0 : boss.closeRound)) last2.view = actionView(m);
    if (q && q.reached > prior && !finished) {
      if (m.rules === 75) write(m, "首领攻势 · 攻击提高至基础的 " + (100 + stageRaise(q.reached, m)) + "%");
      for (let i = prior; i < q.reached; i++) write(m, "气血降至 " + thresholds[i] + "% · " + bossMoves(z)[i].name + "蓄势");
    }
    if (q && (m.rules === 74 || m.rules === 75)) {
      if (finished) delete q.echo;
      else if (t === 7 || t === 17 || q.echo || modernBreak(m)) {
        const next2 = preview(m);
        if ((next2 == null ? void 0 : next2.kind) === "strike") {
          q.lock = next2.targets;
          const names2 = next2.targets.map((i) => user(m.team[i])).join("、");
          write(m, next2.name + "蓄势 · 锁定" + names2 + " · 当前气血 " + next2.percent + "% · 抗封 1 次");
        } else if (modernBreak(m) && ((_h = (_g = m.legend) == null ? void 0 : _g.omens) == null ? void 0 : _h.halfDue) && !fixedSpecial(m, t + 1)) {
          write(m, "下轮发动半血绝招 · " + halfMove(m.kind, z, m).name);
        } else if ((next2 == null ? void 0 : next2.kind) === "health" && modernBreak(m) && q.reached === prior) {
          write(m, "下轮发动血线绝招 · " + next2.name);
        } else if ((next2 == null ? void 0 : next2.kind) === "echo") write(m, next2.name + "余招蓄势 · 半威力，可打断");
      }
    }
    if (last2 && z >= 0 && ((_i = m.legend) == null ? void 0 : _i.half)) last2.view = actionView(m);
    const actors = m.team.map((u, i) => {
      var _a3;
      const prev = history[i], taken = u.taken - prev.taken;
      return {
        id: u.id,
        role: u.role,
        hp: u.hp,
        cast: prev.cast,
        ...u.id >= 0 && u.arts && { skill: prev.skill, spell: prev.spell, name: prev.name },
        damage: deltas[i],
        taken,
        hit: prev.hit || prev.burstHit,
        heal: Math.max(0, u.hp + taken + (u.id < 0 ? (_a3 = cast == null ? void 0 : cast.cost) != null ? _a3 : 0 : 0) - prev.hp),
        healed: u.healed - prev.healed,
        shield: u.guard > prev.guard,
        fall: prev.hp > 0 && !u.hp,
        revive: !prev.revived && u.revived
      };
    });
    return {
      turn: t,
      technique,
      ...chargeMove && { chargeMove },
      combo: m.combo,
      focus: m.focus,
      reply: m.event - 1,
      actors,
      stopped: stop,
      art: (_j = cast == null ? void 0 : cast.id) != null ? _j : m.magic ? -1 : m.art,
      arts: cast == null ? void 0 : cast.arts,
      damage: before === void 0 ? Math.max(0, start - m.hp) : m.teamDamage - before,
      defeated: !m.hp,
      rebirth: z === 2 && phase === 0 && m.phase === 1 && (!m.legend || m.legend.stack > 0),
      ...frames && { steps: frames.steps },
      finished
    };
  }
  const activities$1 = {
    world: {
      omenVersion: 135,
      lock(s, id, drill) {
        if (!drill && !worldRemaining(s)) return "今日世界首领次数已用完";
        return s.lv < bossLevel(id) ? "需达到对应境界" : "";
      },
      enter(G, s, m, boss, drill) {
        var _a2;
        m.difficulty = trialLevel;
        m.drill = drill;
        m.tally = { uses: 0, damage: 0, blocked: 0 };
        if (!drill) {
          const b = bonds(s);
          b.worldUsed = worldLimit - worldRemaining(s) + 1;
          b.worldDay = m.when;
          (_a2 = G.Furnace) == null ? void 0 : _a2.challenge(s, boss.name);
        }
        return { moves: { reached: 0, used: 0, broken: 0 } };
      },
      pay: settleWorld
    },
    star: {
      lock(s, id, drill) {
        if (s.lv < 9) return "筑基期开放";
        return drill || id !== huntId(bossDay(s)) ? "仅可挑战今日星宿" : "";
      },
      enter(_G, s) {
        return { hunt: openHunt(s) };
      },
      pay: settleHunt
    }
  };
  function raidLock(s, boss, drill) {
    return activities$1[boss.family].lock(s, boss.id, drill) || (bonds(s).party.length < raidFormat.min - 1 ? "至少邀请一名挚友上阵" : "");
  }
  function createMatch(s, kind, target, team, magic, pair = -1, ward = 0) {
    var _a2, _b, _c;
    const art = (_a2 = s.active[0]) != null ? _a2 : -1;
    return {
      rules: 65,
      magic,
      kind,
      target,
      when: bossDay(s),
      turn: 0,
      cap: 10,
      team,
      hp: 0,
      max: 0,
      power: 0,
      shield: 0,
      minions: 0,
      poison: 0,
      burn: 0,
      charge: 0,
      weaken: 0,
      phase: 0,
      logs: [],
      status: 0,
      earned: 0,
      first: false,
      auto: true,
      focus: 0,
      tactic: 0,
      pair,
      pet: (_c = (_b = magic.kit) == null ? void 0 : _b.pet) != null ? _c : 0,
      artifact: s.paths.artifact,
      combo: false,
      art,
      mastery: art < 0 ? 0 : s.known[art],
      ward,
      event: 0
    };
  }
  function openRaid(G, s, m, boss, drill = false) {
    var _a2, _b;
    m.rules = raidFormat.rules;
    m.cap = boss.cap;
    if (boss.family === "duo") {
      m.teamDamage = 0;
      m.bossState = { initiative: true };
      m.drill = true;
      return;
    }
    if (boss.family === "siege") {
      m.teamDamage = 0;
      return;
    }
    const activity = activities$1[boss.family], counters = activity.enter(G, s, m, boss, drill);
    m.teamDamage = 0;
    Object.assign(m, counters);
    m.bossState = { initiative: true };
    const omens = activity.omenVersion ? { version: activity.omenVersion, records: [] } : { records: [] };
    m.legend = { kind: boss.legendId, stack: 0, phase: 0, aux: 0, half: 0, omens };
    const stats = boss.stats((_b = (_a2 = m.hunt) == null ? void 0 : _a2.realm) != null ? _b : 0, m.cap);
    m.hp = m.max = stats.hp;
    m.power = stats.power;
  }
  function advanceRaid(G, s, lead, battle) {
    var _a2;
    if (lead.status || lead.turn >= lead.cap) return false;
    do {
      const t = lead.turn + 1;
      const exchange = (front) => {
        var _a3;
        if (front.turn >= t) throw new Error("同一战线不能在一轮内重复行动");
        front.turn = t - 1;
        if (battle.objective && !front.team.some((u) => u.hp > 0)) {
          front.turn = t;
          return;
        }
        if (front.teamDamage === void 0 && raidFor(front)) front.teamDamage = damageTotal(front);
        return resolveRound(G, s, front, (_a3 = battle.capture) != null ? _a3 : !!battle.publish);
      };
      const event = battle.objective ? void 0 : exchange(lead);
      const finished = battle.objective ? battle.objective(t, exchange) : event.finished;
      if (lead.turn !== t) throw new Error("多人战斗缺少主战线回合");
      if (finished || t === lead.cap) battle.settle();
      else if (battle.objective) continue;
      if (event) (_a2 = battle.publish) == null ? void 0 : _a2.call(battle, event);
      if (!finished && battle.drain && t < lead.cap) continue;
      return true;
    } while (true);
  }
  const damageTotal = (m) => {
    var _a2, _b;
    return (_b = m.teamDamage) != null ? _b : Math.max((_a2 = m.peak) != null ? _a2 : 0, m.max - m.hp, Math.ceil(m.max * m.earned / 4));
  };
  const progress = (m) => Math.min(1, damageTotal(m) / m.max);
  function raidLoot(m, first = m.first) {
    return worldLoot(m.target, damageTotal(m), m.max, m.status === 1, first);
  }
  function prize(m) {
    var _a2, _b, _c;
    if (m.drill) return 0;
    if (((_a2 = raidFor(m)) == null ? void 0 : _a2.family) === "star") return (_c = (_b = m.huntPrize) == null ? void 0 : _b.medals) != null ? _c : 0;
    if (m.kind !== 0) return 1 + m.earned;
    if (m.rules === 75) return raidLoot(m).medals;
    if (m.teamDamage === void 0 && m.peak === void 0 && m.status) return 1 + m.earned * (1 + m.target) + (m.first ? 5 : 0);
    const count = m.target === 8 ? 2 : 4 * (m.target + 1);
    const total = damageTotal(m);
    return total > 0 ? 1 + Math.floor(Math.min(total, m.max) * count / m.max) + (m.first ? 5 : 0) : 0;
  }
  function settleWorld(s, m) {
    var _a2;
    const b = bonds(s), win = m.status === 1;
    b.worldLesson = true;
    m.earned = Math.floor((m.target === 8 ? 2 : 4) * Math.min(m.max, m.teamDamage) / m.max);
    if (m.drill || !m.teamDamage) return;
    recallWin(s, m);
    if (win && m.target === 8) b.wolfBest = Math.min(b.wolfBest || m.cap, m.turn);
    else if (win && m.difficulty) {
      const times = (_a2 = b.honors) != null ? _a2 : b.honors = Array(14).fill(0);
      const id = 7 * (m.difficulty - 1) + m.target;
      times[id] = Math.min(times[id] || m.cap, m.turn);
    }
    if (win) {
      m.first = !bit(b.victories, victoryId(m.target));
      b.victories |= 1 << victoryId(m.target);
      b.worldWins++;
      b.gifts[8]++;
      if (m.rules !== 75 && m.first) {
        if (m.target !== 8) b.shards += 3;
        b.ores[worldIds.indexOf(m.target)] += firstOre;
      }
    }
    if (m.rules === 75) {
      const loot = raidLoot(m);
      b.ores[loot.index] += loot.ore;
      s.stones += loot.stones;
      s.paths.iron += loot.iron;
      b.medals += loot.medals;
      b.shards += loot.shards;
    } else {
      b.medals += prize(m);
      b.shards += m.earned;
    }
    for (const u of m.team.slice(1)) add(b.people[u.id], win ? 10 : 2);
  }
  function settleRaid(s, m, boss) {
    m.teamDamage = damageTotal(m);
    activities$1[boss.family].pay(s, m);
  }
  const companionUnlock = [200, 400, 800];
  function companionChoice(p) {
    var _a2;
    const choice = (_a2 = p.choice) != null ? _a2 : 0;
    return p.points >= companionUnlock[choice] ? choice : 0;
  }
  function chooseCompanion(s, id, choice) {
    var _a2;
    const p = (_a2 = s.bonds) == null ? void 0 : _a2.people[id];
    if (!Number.isInteger(id) || !p || !Number.isInteger(choice) || choice < 0 || choice >= companionUnlock.length || p.points < companionUnlock[choice]) return false;
    p.choice = choice;
    return true;
  }
  function join(s, i) {
    const b = bonds(s), p = b.people[i];
    if (b.party.includes(i)) {
      b.party = b.party.filter((j) => j !== i);
      return true;
    }
    if (!p || p.chapter < 3 || p.points < 200 || b.party.length >= raidFormat.max - 1) return false;
    b.party.push(i);
    return true;
  }
  const difficultyNames = ["普通", "试炼", "绝境"];
  function lock$1(s, kind, id, drill = false) {
    var _a2;
    const b = bonds(s);
    if (((_a2 = b.wall) == null ? void 0 : _a2.report) && !b.wall.report.seen) return "请先到组队查看守城战报";
    if (b.raid) return "请先完成当前战斗并查看战报";
    if (kind === 3) {
      const p = b.people[id];
      return !p || p.points < 100 ? "成为道友后开放" : bit(p.acts, 7) ? "今日已切磋" : "";
    }
    const boss = raidBoss(kind, id);
    if ((boss == null ? void 0 : boss.family) === "duo") return "请前往历练邀请道友随行";
    if ((boss == null ? void 0 : boss.family) === "siege") return "请从剑气长城布阵守关";
    if (boss) return raidLock(s, boss, drill);
    if (kind === 1 || kind === 2) return "该历练已结束";
    return kind === 0 ? "未知首领" : kind === 4 ? "仅可挑战今日星宿" : "未知试炼";
  }
  function combo(s, ids, withHero = true) {
    const b = bonds(s);
    const linked = links.findIndex(([a, c], k) => bit(b.joints, k) && ids.includes(a) && ids.includes(c));
    return withHero && b.partners.some((m) => ids.includes(m.id) && b.people[m.id].points >= 1e3) ? -2 : linked;
  }
  const attackSteps = [
    [24, 30, 55, 70],
    [17, 25, 45, 45],
    [15, 20, 40, 40],
    [14, 20, 30, 40],
    [13, 20, 30, 35],
    [14, 15, 25, 35],
    [13, 15, 30, 30],
    [13, 15, 25, 30],
    [13, 15, 25, 30]
  ];
  function attackBase(G, lv) {
    const rank = lv % 9 + 1, first = lv - rank + 1;
    const [step, four, seven, nine] = attackSteps[first / 9];
    let percent2 = 100;
    for (let i = 2; i <= rank; i++) percent2 += i === 4 ? four : i === 7 ? seven : i === 9 ? nine : step;
    return (26 + 2.5 * first) * G.Road.rankPower(first) * percent2 / 100;
  }
  function companionStats(G, id, p) {
    const r = roster[id], power = G.Road.rankPower(p.lv);
    const aptitude = Math.round(r.apt / 5), favor = Math.round(p.points / 40), gear = p.gear * 4, skill = p.skill * 4;
    const percent2 = 85 + aptitude + favor + gear + skill, scale = percent2 / 100;
    return {
      aptitude,
      favor,
      gear,
      skill,
      percent: percent2,
      nextFavor: favor < 25 ? favor * 40 + 20 : null,
      hp: Math.round((r.role === 1 ? 340 : 210) * power * scale),
      atk: Math.round(attackBase(G, p.lv) * scale),
      def: Math.round(7 * power * scale)
    };
  }
  function prepareParty(G, s, ids, plans) {
    const b = bonds(s);
    const magic = G.partyArts(s), st = magic.stats;
    function unit(id, hp, atk, def, role, plan2, p) {
      var _a2;
      const max = Math.round(hp);
      return {
        id,
        hp: max,
        max,
        atk: Math.round(atk),
        def: Math.round(def),
        role,
        plan: plan2,
        skill: (_a2 = p == null ? void 0 : p.skill) != null ? _a2 : 1,
        arts: p ? { choice: companionChoice(p), favor: p.points, cd: [openingDelay(id), 0], counts: [0, 0] } : { choice: 0, favor: 0, cd: [0, 0], counts: [0, 0, 0] },
        dealt: 0,
        taken: 0,
        healed: 0,
        control: 0,
        guard: 0,
        revived: false,
        frozen: 0
      };
    }
    const team = [unit(-1, st.hp, st.atk, st.def, 0, 0)];
    for (const [slot, i] of ids.entries()) {
      const p = b.people[i], { hp, atk, def } = companionStats(G, i, p);
      team.push(unit(i, hp, atk, def, roster[i].role, plans[slot], p));
    }
    return { team, magic };
  }
  function begin(G, s, kind, target, legacyLevel = 0, drill = false, formation) {
    var _a2, _b;
    const boss = singleRaid({ kind, target, formation });
    const b = bonds(s);
    if (formation !== void 0) {
      if (!Number.isInteger(formation) || ((_a2 = formations[formation]) == null ? void 0 : _a2.boss) !== target || s.paths.floor !== 81 || b.raid || ((_b = b.wall) == null ? void 0 : _b.report) && !b.wall.report.seen || !b.party.length || !drill || legacyLevel !== 0 || kind !== 0) return false;
    } else if (!Number.isInteger(legacyLevel) || !healthScale[legacyLevel] || typeof drill !== "boolean" || (boss == null ? void 0 : boss.family) !== "world" && legacyLevel || kind === 3 && drill || lock$1(s, kind, target, drill)) return false;
    const ids = kind === 3 ? [] : b.party.slice(0, raidFormat.max - 1);
    const plans = boss ? bossPlans(s, kind, target) : ids.map((i) => b.strategy[i]);
    const { team, magic } = prepareParty(G, s, ids, plans);
    const ward = b.partners.reduce((v, m2) => ids.includes(m2.id) ? Math.max(v, m2.pledge + 1) : v, 0);
    const m = createMatch(s, kind, target, team, magic, combo(s, ids), ward);
    if (boss) openRaid(G, s, m, boss, drill);
    else if (formation !== void 0) {
      m.difficulty = 0;
      m.drill = true;
      m.tally = { uses: 0, damage: 0, blocked: 0 };
      prepare(G, m, formation);
    } else {
      const p = b.people[target], lv = Math.min(80, Math.max(p.lv, s.lv - 6));
      const base = 1.099 ** lv, realm = Math.floor(lv / 9);
      m.max = m.hp = Math.round(base * (660 + realm * 1280));
      m.power = Math.round(base * (28 + realm * 6));
      p.acts |= 1 << 7;
    }
    b.raid = m;
    return true;
  }
  const nameOf = (m) => {
    var _a2, _b;
    return (_b = (_a2 = raidFor(m)) == null ? void 0 : _a2.name) != null ? _b : m.formation !== void 0 ? formations[m.formation].name : m.kind === 3 ? roster[m.target].name : m.kind === 2 ? "镇岳金狮 · 宗门大比" : m.kind === 1 ? "镇岳金狮 · 试剑台" : bosses[m.target][0];
  };
  function settle(s, m) {
    const b = bonds(s);
    if (m.status) return;
    const win = !m.hp;
    m.status = win ? 1 : 2;
    const boss = singleRaid(m);
    if (boss) return settleRaid(s, m, boss);
    if (m.formation !== void 0) return finishFormation(b, m);
    if (m.drill) return;
    if (m.kind === 3) {
      m.earned = add(b.people[m.target], win ? 6 : 3);
      return;
    }
    if (win && m.kind === 2) {
      b.leagueWins++;
      s.paths.wisdom += 3;
    }
    if (win && m.kind === 1) b.gifts[(m.when + 1) % 12]++;
    b.medals += prize(m);
    b.shards += m.earned;
    for (const u of m.team.slice(1)) add(b.people[u.id], win ? 10 : 2);
  }
  function turn(G, s, legacyManual = false, publish) {
    var _a2;
    const b = bonds(s), m = b.raid;
    const family2 = (_a2 = raidFor(m)) == null ? void 0 : _a2.family;
    if (!m || legacyManual || family2 === "siege" || family2 === "duo") return false;
    return advanceRaid(G, s, m, { publish, settle: () => settle(s, m) });
  }
  function plan(s, i, k) {
    const b = bonds(s);
    if (!b.party.includes(i) || !strategies[k]) return false;
    b.strategy[i] = k;
    return true;
  }
  const P = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    begin,
    bossInitiative,
    bossLevel,
    bossMoves,
    bossPlans,
    bosses,
    chargedMove,
    chooseCompanion,
    combo,
    comboName,
    companionChoice,
    companionStats,
    companionUnlock,
    damageTotal,
    difficultyNames,
    endHuntRound,
    firstOre,
    floorFor,
    formationInfo,
    formationStats,
    formations,
    healing,
    healthScale,
    huntCheck,
    huntHint,
    huntId,
    huntInfo,
    huntLoot,
    huntMove,
    huntOrder,
    huntPressure,
    huntPunish,
    huntRage,
    huntRounds,
    huntStats,
    huntTarget,
    huntTrial,
    huntVariant,
    huntWeekly,
    initiative,
    join,
    lock: lock$1,
    nameOf,
    oldHuntRounds,
    ongoingHeroDamage,
    orderBySpeed,
    ordered,
    pickHunt,
    plan,
    prepareParty,
    preview,
    previousWorldHP,
    previousWorldPower,
    prize,
    progress,
    raidBoss,
    raidFor,
    raidFormat,
    raidLoot,
    raidOrder,
    raidRoster,
    raidStage,
    raidTimeline,
    rewardSteps,
    setBossPlan,
    signature,
    singleRaid,
    stageRaise,
    starGuide,
    starHit,
    starRebound,
    starStrike,
    starTell,
    stars: stars$1,
    stoneRates,
    surgeAt,
    thresholds,
    trialLevel,
    turn,
    usesBossPlan,
    v64WorldPower,
    v65WorldHP,
    v65WorldPower,
    v74WorldPower,
    validHuntFight,
    validHuntResult,
    validHunts,
    validStarLegend,
    victoryId,
    week,
    worldDefense,
    worldHP,
    worldIds,
    worldLoot,
    worldOrder,
    worldPower,
    worldRounds
  }, Symbol.toStringTag, { value: "Module" }));
  const { round } = Math;
  const frac = (v) => v.hp / v.max;
  const label = (v) => v.id < 0 ? "主角" : roster[v.id].name;
  const escorts = [0, 1, 3, 8, 11, 14, 15, 16, 19];
  const warns = [[4], [5], [], [6], [2, 9], [8], [3], [2, 5, 7], [], [3, 6, 9]];
  const signatures = ["崩桥碎石", "寒镜映霜", "赤炉飞焰", "逆渡夜河", "天门落戟", "云海翻涌", "泽底惊潮", "陨星沉海", "百灯齐燃", "天雷贯鼓"];
  class DuoScene {
    constructor(r, n, a, magic, pair, log) {
      var _a2, _b, _c, _d, _e;
      this.r = r;
      this.n = n;
      this.a = a;
      this.used = /* @__PURE__ */ new Set();
      this.spring = /* @__PURE__ */ new Set();
      this.warn = false;
      this.reserve = false;
      this.taken = 1;
      this.aura = 0;
      this.basic = false;
      this.follow = false;
      this.cover = 0;
      this.normal = 0;
      this.dual = 0;
      this.chords = 0;
      this.pets = 0;
      this.dots = 0;
      this.chain = 0;
      this.crack = 0;
      this.rip = false;
      this.counter = false;
      this.fire = false;
      this.tox = false;
      this.gate = false;
      this.miss = false;
      this.prev = false;
      this.cured = false;
      this.cloud = false;
      this.earlyShield = false;
      this.earlyHeal = false;
      this.heroCast = false;
      this.mirrorCasts = 0;
      this.unsealedAt = 0;
      this.impact = "";
      this.targets = 0;
      this.hits = a.map(() => 0);
      this.z = r.z;
      this.h = a[0];
      this.b = (_a2 = a[1]) != null ? _a2 : this.h;
      this.expedition = r.mode === "expedition" && !r.detour;
      const base = duoStats(r.frozen.base, r.z, n, r.risk, r.mode, r.tier, r.detour);
      this.def = base.def;
      const match = createMatch(r.s, voyageKind, r.z, a, magic, pair);
      openRaid(r.G, r.s, match, raidBoss(voyageKind, r.z));
      this.m = Object.assign(match, base, { [expeditionScene]: this, logs: log.reverse(), artifact: (_c = (_b = magic.kit) == null ? void 0 : _b.artifact) != null ? _c : -1, art: -1, mastery: 0 });
      this.hist = snapshot(this.m, void 0);
      this.firePair = r.cards.filter((v) => family(v) === 4).length >= 2;
      this.petPair = r.cards.filter((v) => family(v) === 6).length >= 2;
      this.name = r.detour ? detourEnemy(r.G, r.z, r.detour, n, (_d = r.o.variant) != null ? _d : 0).name : this.expedition ? { 1: "观潮前哨", 3: r.risk ? "险滩夺弩" : "浅滩渡河", 5: "拦路将", 7: "断索 · " + hazards[r.haz], 10: duoBosses[r.z].name }[n] : r.mode === "escort" ? n === 1 ? r.o.id === 20 ? "拦桥猿" : r.o.id === 11 ? "噬墨灯" : "逐星鳐" : ["逆水", "守渡", "送灯"][(_e = r.o.route) != null ? _e : 0] + " · " + (n === 2 ? "夜航" : "归渡") : hiddenNames[r.z];
    }
    log(s) {
      this.m.logs.unshift(s);
    }
    all(f) {
      for (const v of this.a) if (v.hp > 0) f(v);
    }
    fallen() {
      return this.a.some((v) => v.hp <= 0);
    }
    low() {
      return frac(this.h) <= frac(this.b) ? this.h : this.b;
    }
    other(v) {
      return v === this.h ? this.b : this.h;
    }
    has(id) {
      return this.r.cards.includes(id);
    }
    once(key) {
      if (this.used.has(key)) return false;
      this.used.add(key);
      return true;
    }
    extra(u, k, skill) {
      if (!this.m.hp || !u.hp || this.follow) return;
      const start = this.m.hp + this.m.shield;
      this.follow = true;
      hit(this.m, u, Math.max(1, u.atk * k - this.def), this.hist);
      this.follow = false;
      this.log(skill + " · " + label(u) + "追击 " + (start - this.m.hp - this.m.shield));
    }
    native(v, x) {
      v.guard += x;
      if (v === this.h && x && this.m.turn <= 2) this.earlyShield = true;
      if (this.has(9)) this.other(v).guard += round(x / 2);
    }
    guard(v, k) {
      v.guard += round(v.max * k);
    }
    heal(v, k) {
      if (v.hp) heal(this.m, v, v, k * v.max, false);
    }
    onHeal(v, x) {
      if (v === this.marked && this.m.turn >= 4) this.cured = true;
      if (this.m.turn <= 2) this.earlyHeal = true;
      if (this.has(14) && this.other(v).hp && this.once(14)) heal(this.m, v, this.other(v), x / 2, false);
    }
    covered(v, n) {
      const { r, h, b } = this, need = round(n) - v.guard;
      if (this.expedition && v === h && this.basic && escorts.includes(b.id) && this.cover < 2 && b.hp > round(b.max * 0.4) && need > 0 && h.hp - need <= round(h.max * 0.5)) {
        this.cover++;
        const fee = round(b.max * 0.1), block = Math.min(round(n), round(h.max * 0.2));
        b.hp -= fee;
        this.log("掠阵 · " + label(b) + "消耗 " + fee + "，为主角格挡 " + block);
        return Math.max(0, n - block);
      }
      if (this.expedition && v === b && !r.returned && need >= v.hp && h.hp > round(h.max * 0.2)) {
        r.returned = true;
        const fee = round(h.max * 0.2);
        h.hp -= fee;
        this.log("回护 · 主角付出 " + fee + "，为" + label(b) + "挡下 " + need);
        return v.guard;
      }
      if (round(n) >= v.hp + v.guard && this.has(38) && this.once(38)) {
        this.log("孤城灯火");
        this.guard(v, 0.25);
        this.guard(this.other(v), 0.1);
      }
      return n;
    }
    shatter() {
      if (this.follow) return;
      if (this.has(30) && this.once(30)) this.extra(this.b, 4, "破阵追击");
    }
    shield(k) {
      if (!this.gate) {
        this.gate = true;
        if (this.has(40) && this.once(40)) {
          k = 0;
          this.log("开天 · 消去首盾");
        }
        if (this.has(29)) {
          k *= 0.25;
          this.all((v) => this.guard(v, 0.15));
          this.log("裂甲 · 双人得盾");
        }
      }
      const value = round(this.m.max * k);
      this.m.shield += value;
      this.log("敌方加盾 " + value);
    }
    combo() {
      this.chords++;
      if (this.chords === 1 && this.has(7)) this.all((v) => this.guard(v, 0.15));
      if (this.chords <= 2 && this.has(8)) this.extra(this.h, 1.5, "余音");
    }
    attack(def, stop, aura) {
      this.defense = def;
      this.aura = aura;
      if (stop) {
        this.log("封招 · 敌方未能出手");
        return;
      }
      const { m, r, n } = this, t = m.turn;
      if (r.detour === "hunt" && t % 3 === 2) {
        switch (r.o.variant) {
          case 0:
            this.strike(this.low(), 1.2, false, "穿林突袭");
            break;
          case 1:
            this.strike(this.b, 1.3, false, "掠影");
            break;
          case 2:
            this.wave(0.065, "震地");
            break;
          default:
            this.strike(this.h, 1.5, false, "裂牙");
        }
      } else if (r.detour === "surge" && t === 2) {
        if (n === 3) this.wave(0.09, "群妖齐啸");
        else this.strike(n === 1 ? this.h : this.b, 1.25, false, n === 1 ? "冲阵" : "绕袭");
      } else if (r.detour === "grotto" && n === 2 && t % 3 === 0) this.wave(0.08, "泉涌");
      else if (r.detour === "mutant" && n === 2 && t % 3 === 1 || this.unsealedAt && t === this.unsealedAt + 1) {
        const move2 = signatures[r.z];
        if (r.z % 3 === 0) this.wave(0.1, move2);
        else if (r.z % 3 === 1) this.strike(this.low(), 1.28, false, move2);
        else this.all((v) => this.strike(v, 0.95, false, move2));
      } else if (this.expedition && r.tier >= 1 && n === 5 && t === 2) this.strike(this.h, 1.15, false, "精英 · 破阵");
      else if (this.expedition && r.tier >= 2 && n === 10 && t === 3) this.strike(this.b, 1.15, false, "合围 · 断援");
      else this.strike(this.h, 1, false, "普攻", true);
    }
    strike(v, k, fixed, text2, basic = false) {
      var _a2, _b, _c, _d, _e, _f, _g;
      const { m, h, r } = this, t = m.turn;
      if (!v.hp || !m.hp) return;
      this.impact = text2;
      this.targets |= 1 << this.a.indexOf(v);
      const block = v === h ? (_b = (_a2 = this.defense) == null ? void 0 : _a2.guard) != null ? _b : 1 : 1 - this.hist[1].protect;
      const reduction = (t === 3 && this.has(31) ? 0.2 : 0) + (((_c = this.reduced) == null ? void 0 : _c.v) === v && this.reduced.t === t ? 0.3 : 0);
      const base = fixed ? k * v.max : Math.max(1, m.power * k * (m.weaken ? 0.77 : 1) * (1 - this.aura) - v.def);
      this.basic = basic;
      const shield2 = v.guard, loss = receive(m, v, t, base * block * (1 - reduction), !fixed, false);
      this.basic = false;
      this.log(text2 + " · " + label(v) + (loss ? " −" + loss : " 格挡"));
      if (!v.hp && v === h) rescueHero(m, v, this.hist);
      if (!v.hp && this.has(22) && !r.saved && t >= 7) {
        r.saved = true;
        v.hp = round(0.3 * v.max);
        this.log("浴火重生 · " + label(v));
      }
      if (!v.hp) return;
      if (shield2 > 0 && !v.guard && this.has(10) && !this.rip) {
        this.rip = true;
        this.extra(v, 1, "碎盾回击");
      }
      if (loss) {
        if (this.has(12) && frac(v) < 0.3 && this.once(12)) this.guard(v, 0.15);
        if (this.has(16) && frac(v) < 0.4 && !this.spring.has(v)) {
          this.spring.add(v);
          this.heal(v, 0.1);
        }
        if (this.has(23) && frac(v) < 0.5 && this.once(23)) this.reduced = { v, t: t + 1 };
        if (!fixed && m.hp) {
          const back = v === h ? ((_e = (_d = this.defense) == null ? void 0 : _d.thorns) != null ? _e : 0) + round(loss * ((_g = (_f = this.defense) == null ? void 0 : _f.reflect) != null ? _g : 0)) : round(loss * this.hist[1].reflect);
          if (back) hit(m, v, back, this.hist);
        }
        if (!fixed && this.has(32) && !this.counter) {
          this.counter = true;
          this.extra(v, 0.8, "以守为攻");
        }
      }
    }
    dot(fire, tox) {
      this.fire || (this.fire = fire);
      this.tox || (this.tox = tox);
      if (++this.dots <= 2 && this.has(20)) this.heal(this.low(), 0.1);
    }
    modify(i, cast, damage, c, burn) {
      var _a2, _b, _c, _d;
      let x = 0;
      if (!cast) {
        if (this.has(1)) x += 0.5;
        if (this.has(4) && this.m.hp < this.m.max * 0.3) x += 0.8;
      }
      if (this.has(21) && frac(this.a[i]) < 0.3) x++;
      const fire = i ? burn : (_a2 = c == null ? void 0 : c.burnRaw) != null ? _a2 : 0, poison = i ? 0 : (_b = c == null ? void 0 : c.toxin) != null ? _b : 0;
      const direct = i ? damage - fire : (_c = c == null ? void 0 : c.directRaw) != null ? _c : 0;
      if (fire || poison) {
        this.dot(fire > 0, poison > 0);
        if (this.has(18)) damage += (fire + poison) * 0.5;
      }
      if (!i && this.has(25)) damage += (_d = c == null ? void 0 : c.petRaw) != null ? _d : 0;
      return damage + x * direct;
    }
    after(i, cast, c, dealt) {
      const v = this.a[i];
      if (!cast && (i || !(c == null ? void 0 : c.notes.length))) this.log(label(v) + " · 普攻" + (!i && (c == null ? void 0 : c.critical) ? "暴击" : "") + " " + dealt);
      if (cast) {
        if (!i) {
          this.heroCast = true;
          if (this.m.turn > 3) this.mirrorCasts++;
        }
      } else {
        this.normal++;
        this.hits[i]++;
        if (this.has(2) && this.hits[i] === 1) {
          this.guard(v, 0.1);
          this.extra(v, 3, "先声夺人");
        }
        if (this.has(3) && [3, 6, 9].includes(this.normal)) this.extra(v, 1.5, "三叠浪");
        if (this.has(33) && this.hits[i] <= 2) this.extra(v, 1.5, "万剑同归");
        if (this.has(24) && frac(this.other(v)) < 0.4 && this.once(24)) this.extra(v, 2, "破釜");
      }
      if (i || !(c == null ? void 0 : c.petRaw)) return;
      this.pets++;
      if (this.petPair) {
        this.r.relay = true;
        if (this.n === 10 && this.pets === 1) {
          this.guard(this.low(), 0.05);
          this.log("御灵护渡 · 协战护住低血者");
          if (this.z === 8) this.all((u) => this.guard(u, 0.1));
        }
        if (this.n === 10 && this.pets === 2) {
          if (this.z === 8) {
            this.extra(this.b, 1, "青丘护渡");
            this.all((u) => this.heal(u, 0.1));
            this.log("青丘护渡 · 各回10%气血");
          } else this.extra(this.h, 1, "御灵护渡");
        }
      }
      if (this.has(26) && this.pets <= 2) {
        this.guard(this.low(), 0.1);
        this.guard(this.other(this.low()), 0.05);
      }
      if (this.has(27) && this.pets === 1) this.all((u) => this.heal(u, 0.1));
      if (this.has(28) && this.pets === 2) this.extra(this.h, 3, "逐影");
      if (this.has(39) && this.pets <= 3) this.extra(this.h, 1.5, "万灵来朝");
    }
    wave(k, text2) {
      this.all((v) => this.strike(v, k, true, text2));
    }
    recover(k) {
      const m = this.m, amount = Math.min(m.max - m.hp, round(m.max * k));
      if (!amount) return;
      m.hp += amount;
      this.log("敌方回复 " + amount);
    }
    open() {
      const { r, n } = this;
      if (r.detour) {
        if (r.detour === "hunt") this.log("寻踪 · " + this.name + "现身");
        if (r.detour === "surge") {
          this.log("妖兽暴动 · 第" + n + "波");
          this.shield(0.1);
        }
        if (r.detour === "grotto" && n === 2) {
          this.log("过泉 · 各回复20%气血");
          this.all((v) => this.heal(v, 0.2));
        }
        if (r.detour === "mutant") {
          if (n === 1) this.shield(0.15);
          else this.log("真形显露 · " + signatures[r.z]);
        }
        return;
      }
      if (!this.expedition) {
        if (r.mode !== "escort" && r.z === 4) this.shield(0.2);
        return;
      }
      if (r.tier >= 1 && n === 3) {
        this.log("精英 · 铁甲");
        this.shield(0.12);
      }
      if (r.tier >= 2 && n === 5) this.log("精英 · 连弩，第二轮前未破盾将齐射");
      if (r.tier >= 2 && n === 10) this.log("合围 · 第三轮断援");
      if (r.tier === 3 && n === 10) this.log("炼狱 · 半血显露真形");
      if (n === 7 && !r.risk) {
        this.all((v) => this.guard(v, 0.1));
        this.log("护船盾 · 各得10%盾");
      }
      if (this.has(11)) this.all((v) => this.guard(v, 0.1));
      if (n === 7 && r.haz === 2) this.shield(0.4);
      if (n === 5 || n === 10 && r.z === 4) this.shield(0.25);
      if (n === 10 && r.risk) this.all((v) => this.extra(v, r.haz === 2 ? 6.5 : 4.5, "夺弩齐射"));
      if (n === 7 && this.petPair && r.relay) {
        this.guard(this.low(), 0.1);
        this.log("御灵护渡 · 断索前架盾");
      }
    }
    beforeTurn(t, history) {
      this.impact = "";
      this.targets = 0;
      if (t === 1) this.open();
      this.rip = this.counter = this.fire = this.tox = false;
      if (!this.m.hp) return;
      const { n, r, m } = this;
      this.warn = n === 10 && (warns[this.z].includes(t) || r.tier >= 2 && t === 3 || !!this.unsealedAt && t === this.unsealedAt + 1) || n === 5 && r.tier >= 1 && t === 2 || r.detour === "hunt" && t % 3 === 2 || r.detour === "surge" && t === 2 || r.detour === "grotto" && n === 2 && t % 3 === 0 || r.detour === "mutant" && n === 2 && t % 3 === 1;
      this.reserve = n === 10 && r.hold === t;
      if (this.reserve) this.log("留招 · 本轮双人普攻");
      m.magic.reserve = this.reserve;
      this.taken = this.cloud && t <= 7 ? 0.7 : !r.detour && !this.expedition && r.mode !== "escort" && this.z === 5 && t >= 9 && t <= 11 ? 0.8 : 1;
      this.defense = void 0;
      this.aura = 0;
      if (t === 4 && this.has(15)) this.heal(this.low(), 0.2);
      if ((t === 1 || t === 3) && this.has(35)) {
        this.all((v) => this.guard(v, 0.15));
        this.log("万竹同荫");
      }
      if ((t === 2 || t === 4) && this.has(36)) {
        this.all((v) => this.heal(v, 0.15));
        this.log("春归");
      }
      this.hist = Object.assign(history, snapshot(m, void 0));
      if (!this.expedition) return;
      if (n === 3 && t === 1 && r.risk) this.wave(0.3, "险滩浪击");
      if (n !== 7) return;
      if (t === 1 && r.rope) this.strike(this.h, r.rope / 100, true, "断索");
      if (this.fallen() || !m.hp) return;
      if (r.haz === 0 && t <= 2) this.wave(0.3, "洪峰");
      if (r.haz === 1 && t === 2) this.wave(0.5, "逆风");
      if (r.haz === 2 && t === 1) this.wave(0.2, "石闸");
      if (r.haz === 0 && t === 1 && r.risk) this.shield(0.2);
    }
    shortTurn(t) {
      const { n, r, z, m, h } = this;
      if (r.mode === "escort") {
        if (n === 1) {
          if (r.o.id === 20 && t === 4) this.shield(0.15);
          if (r.o.id === 11 && t === 4 && !this.fire && !this.tox) this.recover(0.1);
          if (r.o.id === 17 && t === 3) this.wave(0.1, "浪击");
        } else if (r.o.route === 0 && n === 3 && t === 3) this.wave(0.2, "洪峰");
        else if (r.o.route === 1) {
          if (n === 2 && t === 3) this.wave(0.15, "浪击");
          if (n === 3 && t === 4) this.shield(0.2);
        } else if (r.o.route === 2 && n === 2 && (t === 3 || t === 6)) this.wave(0.1, "灯火");
        return;
      }
      switch (z) {
        case 0:
          if (t === 4 && this.hits[0] < 2) this.shield(0.15);
          if (r.mode === "hidden" && t === 6) this.wave(0.2, "山魈捶地");
          break;
        case 1:
          if (t === 3) this.shield(0.15);
          if (m.shield && this.mirrorCasts >= 2) {
            m.shield = 0;
            this.log("双咒破镜");
          }
          break;
        case 2:
          if (t === 6 && !this.fire && !this.tox) this.recover(0.1);
          break;
        case 3:
          if (t === 5 && !this.earlyHeal) this.strike(h, 0.15, true, "抹名");
          break;
        case 4:
          if (t === 5 && m.shield) this.strike(h, 1, false, "金猊追击");
          break;
        case 5:
          if (t === 8) this.log("吞笺 · 随后三轮减伤20%");
          break;
        case 6:
          if (t === 4 || t === 8) this.strike(h, 0.1, true, "潮水");
          break;
        case 7:
          if (t === 6 && (!this.hits[0] || !this.heroCast)) this.recover(0.1);
          break;
        case 8:
          if (t <= 2 && h.guard) this.earlyShield = true;
          if (t === 5 && !this.earlyShield) this.strike(h, 1.2, false, "窃火");
          break;
        case 9:
          if ([3, 6, 9].includes(t)) this.strike(h, t / 60, true, "雷击");
          break;
      }
    }
    finalTurn(t, both) {
      const { m, h, b, z } = this;
      if (this.has(40) && !this.gate && t === 4 && this.once(40)) this.extra(h, 2.5, "开天");
      if (this.firePair) {
        this.chain = this.fire || this.tox ? this.chain + 1 : 0;
        if (this.chain >= 3 && this.once(41)) this.extra(h, z === 2 ? 6.5 : 1.5, z === 2 ? "地火引燃" : "焰毒蓄火");
      }
      if (!m.hp) return;
      switch (z) {
        case 0:
          if (t === 2 && !this.hits.every(Boolean)) this.shield(0.2);
          if (t === 4 && m.shield) this.strike(h, 1.5, false, "断桥追击");
          break;
        case 1:
          if (t === 2 || t === 4) {
            this.log("霜潭镜盾");
            this.shield(t === 2 ? 0.1 : 0.15);
          }
          if (t === 5) {
            if (m.shield > round(0.05 * m.max)) this.wave(0.2, "霜击");
            else this.log("镜盾已弱 · 避开霜击");
          }
          break;
        case 2:
          if ((t === 4 || t === 8) && !this.fire && !this.tox) this.recover(0.1);
          break;
        case 3:
          if (t === 3) {
            this.marked = this.low();
            this.log("夜河印 · " + label(this.marked));
          }
          if (t === 6 && this.marked && !this.cured) this.strike(this.marked, 0.25, true, "夜河渡厄");
          break;
        case 4:
          if ((t === 2 || t === 9) && m.shield) this.strike(b, 1.5, false, "执戟追击");
          break;
        case 5:
          if (t === 4 && !both && !this.prev) {
            this.cloud = true;
            this.log("云幕 · 随后三轮减伤30%");
          }
          if (t === 8) this.wave(0.1, "天风");
          break;
        case 6:
          if (t === 3) this.wave(0.2, "镇潮");
          if (t === 6 && !this.fire && !this.tox) this.recover(0.15);
          break;
        case 7:
          if (t === 2 || t === 5) {
            const v = t === 2 ? h : b, shield2 = v.guard;
            this.strike(v, 0.15, true, "沉星");
            if (!shield2 || !v.guard) this.crack++;
          }
          if (t === 7 && this.crack === 2) this.strike(this.low(), 1.5, false, "鲲影追击");
          break;
        case 8:
          if (t === 3 && !both && !(this.pets && this.a.some((v) => v.guard))) this.shield(0.2);
          if (t === 6 && m.shield) this.recover(0.1);
          break;
        case 9:
          if ([3, 6, 9].includes(t)) this.wave((1 + t / 3 - (this.prev ? 1 : 0)) * 0.05, "雷鼓");
          break;
      }
      this.prev = both;
    }
    end(t) {
      const { m, r, n, h, b } = this;
      if (r.detour) return;
      if (!this.expedition) {
        this.shortTurn(t);
        return;
      }
      const both = this.hist.every((x) => x.cast);
      if (both) {
        this.dual++;
        if (this.has(5)) {
          this.extra(h, 1, "并肩");
          if (this.dual === 1) {
            m.charge = Math.min(3, m.charge + 1);
            this.all((v) => this.guard(v, 0.1));
          }
        }
        if (this.dual <= 2 && this.has(34)) this.all((v) => this.extra(v, 1.5, "日月交辉"));
      }
      if (this.has(6) && this.hist[0].cast !== this.hist[1].cast) this.extra(b, 1.5, "一唱一和");
      if (this.has(17) && t <= 4 && m.hp) {
        this.dot(true, false);
        hit(m, h, h.atk * (this.has(18) ? 1.5 : 1) * 0.75, this.hist);
        this.log("余烬 · 灼烧");
      }
      if (this.has(37) && t <= 6 && m.hp) {
        this.dot(true, false);
        hit(m, b, b.atk * (this.has(18) ? 1.2 : 0.8), this.hist);
        this.log("赤焰长明");
      }
      if (this.has(19) && this.fire && this.tox) this.extra(b, 1.5, "双生藤");
      if (!m.hp) return;
      if (n === 3 && t === 1 && m.hp > round(m.max * 0.3)) {
        r.chase = true;
        this.log("追旗已挂 · 拦路将首轮末将有援箭");
      }
      if (n === 5 && t === 1 && r.chase) this.strike(h, 0.25, true, "追兵箭");
      if (n === 5 && t === 2 && m.hp > round(m.max * 0.3) && !this.fire && !this.tox) {
        this.miss = true;
        this.wave(0.25, "失票冲击");
        this.log("断索伤害提高10个百分点");
      }
      if (n === 7 && r.haz === 2 && t === 2 && m.shield) this.wave(0.35, "石闸反震");
      if (n === 5 && r.tier >= 2 && t === 2 && m.shield) this.wave(0.07, "连弩齐射");
      if (n === 10) {
        this.finalTurn(t, both);
        if (r.tier === 3 && !this.unsealedAt && m.hp > 0 && m.hp * 2 <= m.max && !this.fallen() && t < m.cap) {
          this.unsealedAt = t;
          this.shield(0.06);
          this.log("真形显露 · 下轮发动" + signatures[r.z]);
        }
      }
    }
    finish(win) {
      const { r, m, n } = this;
      r.turn = m.turn;
      if (!win) {
        r.stop = n;
        r.why = !this.h.hp ? "主角倒下" : !this.b.hp ? "道友倒下" : "超过回合上限";
        this.log(r.why);
        return;
      }
      if (this.has(13)) {
        this.all((v) => this.heal(v, 0.1));
        this.log("甘露 · 各回10%气血");
      }
      if (!this.expedition) return;
      if (n === 1) {
        r.tickets = 2;
        this.log("得到2票 · 第七站" + hazards[r.haz]);
      }
      if (n === 3 && r.risk) {
        r.tickets++;
        this.log("夺弩成功 · 得到1票");
      }
      if (n === 5 && !this.miss) {
        r.tickets++;
        r.bonus = true;
        this.log("拦路将试炼通过 · 得到1票");
      }
      if (n === 7) r.low7 = frac(this.low());
    }
    afterTurn(t) {
      this.impact = "";
      this.targets = 0;
      if (this.m.hp && !this.fallen()) this.end(t);
    }
    fight() {
      const { r, m, n } = this;
      advanceRaid(r.G, r.s, m, {
        drain: true,
        capture: !!r.rounds,
        settle: () => {
          const won = !this.fallen() && !m.hp;
          m.status = won ? 1 : 2;
          this.finish(won);
        },
        publish: (event) => {
          if (r.rounds) r.rounds[r.frames.length] = event;
          r.hp = this.a.map((v) => v.hp);
          r.frame(n, this.unsealedAt ? "真形 · " + this.name : this.name, m.logs.splice(0).reverse(), [], m, this.hist.map((x) => x.cast));
        }
      });
    }
  }
  const defaultHeal = [30, 30, 60, 60, 40, 40, 50, 50], defaultRisk = [60, 60, 80, 80, 70, 70, 70, 70];
  const ordinary = Array.from({ length: 32 }, (_, i) => i + 1);
  const title = (n) => duoCards[n].name;
  const copy = (x) => JSON.parse(JSON.stringify(x));
  function stream(z, seed, n) {
    let a = seed * 20173 + z * 220021 + n * 1800923 + 47 >>> 0;
    return () => {
      a = a + 1831565813 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function duoSnapshot(G, s, o) {
    var _a2, _b, _c, _d, _e;
    if (!s.bonds) s = { ...s };
    const { id, z } = o, ids = o.mode === "solo" ? [] : [id];
    const plan2 = (_c = (_b = o.plan) != null ? _b : (_a2 = s.bonds) == null ? void 0 : _a2.strategy[id]) != null ? _c : 0;
    const plans = [plan2];
    if (o.mode === "hidden" && o.guest != null && o.guest !== id && ((_d = s.bonds) == null ? void 0 : _d.people[o.guest])) {
      ids.push(o.guest);
      plans.push((_e = s.bonds.strategy[o.guest]) != null ? _e : 0);
    }
    const { team, magic } = prepareParty(G, s, ids, plans);
    const { hp, atk, def } = G.monster(z, G.zones[z].mobs.length - 1, 0);
    return { team, magic, base: { hp, atk, def, ...(!o.mode || o.mode === "expedition") && { rules: 154 } }, pair: combo(s, ids) };
  }
  class DuoRun {
    constructor(G, s, o, rounds) {
      var _a2, _b, _c, _d, _e, _f, _g, _h, _i;
      this.G = G;
      this.s = s;
      this.o = o;
      this.rounds = rounds;
      this.frames = [];
      this.cards = [];
      this.risk = false;
      this.bonus = false;
      this.chase = false;
      this.tied = false;
      this.forgone = 0;
      this.low7 = 1;
      this.returned = false;
      this.saved = false;
      this.relay = false;
      this.promised = false;
      this.tickets = 0;
      this.turn = 0;
      this.stop = 0;
      this.why = "";
      this.score = (id) => {
        var _a3;
        const rank = this.prefs.indexOf(id), kind = family(id);
        return rank >= 0 ? 100 - rank : kind === this.d ? 50 : kind === ((_a3 = this.o.sub) != null ? _a3 : this.d ^ 1) ? 40 : 10;
      };
      this.higher = (a, b2) => this.score(b2) - this.score(a) || a - b2;
      this.mode = (_a2 = o.mode) != null ? _a2 : "expedition";
      this.tier = this.mode === "expedition" && o.tier && [1, 2, 3].includes(o.tier) ? o.tier : 0;
      if (this.mode === "expedition" && o.encounter && o.encounter !== "trio") this.detour = o.encounter;
      this.z = o.z;
      this.seed = o.seed >>> 0;
      this.d = (_b = o.main) != null ? _b : 0;
      this.frozen = (_c = o.snapshot) != null ? _c : duoSnapshot(G, s, o);
      this.promises = ((_d = o.promises) != null ? _d : []).filter((p) => p === 0 || p === 1);
      this.max = this.frozen.team.map((u) => u.max);
      this.hp = this.max.slice();
      this.haz = Math.floor(this.gen(7)() * 3);
      this.prefs = (_e = o.prefs) != null ? _e : duoPrefs[this.d];
      this.branch = ((_f = o.rank) != null ? _f : 0) >= 4 && o.branch != null && o.branch >= 0 ? o.branch : this.d;
      this.hold = (_g = o.hold) != null ? _g : o.z === 1 && [5, 6].includes(this.d) ? 4 : o.z === 0 && this.d === 0 || [5, 8].includes(o.z) && this.d === 1 ? 2 : 0;
      const { magic, team } = this.frozen, b = team[1];
      this.poison = ((_h = magic.kit) == null ? void 0 : _h.style) === 3 || (b == null ? void 0 : b.role) === 5;
      this.flame = (b == null ? void 0 : b.id) === 8 || magic.active.some((j) => {
        var _a3;
        return (_a3 = G.spells[j]) == null ? void 0 : _a3.burn;
      }) || !!(b && ((_i = G.spells[companionCast(G, b.id, b.arts.choice).spell]) == null ? void 0 : _i.burn));
    }
    min() {
      return Math.min(...this.hp.map((v, i) => v / this.max[i]));
    }
    get rope() {
      return Math.max(0, (this.z < 5 ? 15 : 30) + (this.bonus ? 0 : 10) - (this.tied ? 10 : 0));
    }
    gen(n) {
      return stream(this.z, this.seed, n);
    }
    frame(node, name, log, options2 = [], m, casts = []) {
      var _a2, _b, _c, _d, _e;
      this.frames.push({
        node,
        name,
        log,
        options: options2,
        turn: (_a2 = m == null ? void 0 : m.turn) != null ? _a2 : 0,
        hp: this.hp.slice(),
        max: this.max.slice(),
        guard: (_b = m == null ? void 0 : m.team.map((v) => v.guard)) != null ? _b : this.max.map(() => 0),
        enemy: (_c = m == null ? void 0 : m.hp) != null ? _c : 0,
        total: (_d = m == null ? void 0 : m.max) != null ? _d : 0,
        shield: (_e = m == null ? void 0 : m.shield) != null ? _e : 0,
        tickets: this.tickets,
        cards: this.cards.slice(),
        chase: this.chase && node <= 5,
        rope: node < 5 || node === 5 && (m == null ? void 0 : m.hp) ? this.z < 5 ? 15 : 30 : this.rope,
        cd: m ? m.team.map((u, i) => i ? u.arts.cd.slice() : m.magic.active.map((id) => m.magic.cd[id])) : [],
        casts,
        combo: !!(m == null ? void 0 : m.combo)
      });
    }
    heal(k) {
      this.hp = this.hp.map((v, i) => Math.min(this.max[i], v + Math.round(this.max[i] * k)));
      return "二人各回复" + Math.round(k * 100) + "%气血";
    }
    choices(n, count) {
      var _a2, _b, _c;
      const { o, cards } = this, rng = this.gen(n), opts = [];
      const fire = this.flame || cards.includes(17), pet = ((_b = (_a2 = this.frozen.magic.kit) == null ? void 0 : _a2.companion) != null ? _b : -1) >= 0;
      const pool = ordinary.filter((id) => !cards.includes(id) && (pet || family(id) !== 6) && (id !== 19 || this.poison && fire) && (![18, 20].includes(id) || this.poison || fire));
      const draw = (kind, top = false) => {
        const row = pool.filter((id2) => kind === void 0 || family(id2) === kind);
        if (!row.length) return;
        const id = top ? row.sort(this.higher)[0] : row[Math.floor(rng() * row.length)];
        opts.push(id);
        pool.splice(pool.indexOf(id), 1);
      };
      if (n === 2) {
        draw(this.d);
        if (((_c = o.rank) != null ? _c : 0) >= 4 && !opts.some((id) => family(id) === this.branch)) draw(this.branch);
      }
      if (n === 6 && count === 1) draw(void 0, true);
      while (opts.length < count && pool.length) draw();
      return opts;
    }
    draft(n, count, log) {
      var _a2;
      const { cards: c, o } = this, opts = this.choices(n, count);
      c.sort(this.higher);
      if (n === 9 && ((_a2 = o.rank) != null ? _a2 : 0) >= 5) {
        let idx = -1;
        for (let i = c.length - 1; i >= 0; i--) {
          const v = c[i];
          if (family(v) === this.branch && (o.force || !this.prefs.includes(v))) {
            idx = i;
            break;
          }
        }
        if (o.force && this.branch === 6 && c.filter((v) => family(v) === 6).length >= 2 && c.includes(25)) idx = c.indexOf(25);
        if (idx >= 0) {
          const awake = 33 + this.branch;
          log.push("神兵觉醒 · " + title(c[idx]) + "换为" + title(awake));
          c[idx] = awake;
          return opts;
        }
      }
      const id = opts.slice().sort(this.higher)[0], last2 = c[2];
      if (!id || last2 && this.score(id) <= this.score(last2)) {
        log.push("保留原有机缘");
        return opts;
      }
      if (last2 === 17 && !this.flame && [...c.slice(0, 2), id].some((v) => v === 19 || !this.poison && [18, 20].includes(v))) {
        log.push("保留余烬，维持毒火来源");
        return opts;
      }
      if (last2) c[2] = id;
      else c.push(id);
      log.push((last2 ? "换下" + title(last2) + "，" : "") + "取得" + title(id));
      return opts;
    }
    // Route and shops use only information already revealed at this station.
    prepare(n) {
      var _a2, _b;
      const { o, d, haz } = this, log = [], line = ((_a2 = o.heal) != null ? _a2 : defaultHeal[d]) / 100;
      let opts = [], name = "";
      if (n === 2) {
        name = "取牌";
        this.risk = o.path === "risk" || o.path !== "safe" && this.min() >= ((_b = o.risk) != null ? _b : defaultRisk[d]) / 100 && (haz === 2 || haz === 1 && ([2, 3, 4, 6].includes(d) || this.z === 4));
        log.push("前路有" + hazards[haz] + "，" + (this.risk ? "闯险滩夺弩" : "走浅滩留盾"));
        opts = this.draft(n, 3, log);
      } else if (n === 4) {
        name = "药泉";
        if (this.min() <= line) log.push(this.heal(0.3));
        else opts = this.draft(n, 3, log);
        if (this.chase) log.push("追旗未甩脱，下一战首轮末敌方未倒将射出25%箭伤");
      } else if (n === 6) {
        name = "渡口商人";
        this.tied = this.min() <= 0.55 && (!this.bonus || haz !== 2) || this.risk && haz === 1 && this.hp[1] <= Math.round(this.max[1] * 0.6);
        const paid = this.tickets >= 3;
        const compare2 = paid && o.snapshot && o.skipSupplyInReplay;
        if (!o.light && !compare2 && (this.tied || this.min() <= line)) {
          const lost = paid ? this.choices(n, 1)[0] : void 0;
          this.tickets -= 2;
          log.push("花2票" + (this.tied ? "买带绳补给，断索减10个百分点" : "购买补给") + "，" + this.heal(0.3));
          if (lost) {
            if (this.tied) this.forgone = lost;
            log.push("放弃指定机缘 · " + title(lost));
          }
        } else if (!o.light) {
          this.tied = false;
          const before = this.cards.slice().sort(this.higher).join();
          opts = this.draft(n, paid ? 1 : 2, log);
          if (before !== this.cards.join()) {
            this.tickets -= paid ? 3 : 1;
            log.unshift(paid ? "花3票指定机缘" : "花1票二选一");
          }
        } else {
          this.tied = false;
          log.push("轻舟 · 不花船票");
        }
        log.push("前位将受" + this.rope + "%断索，随后是" + hazards[haz]);
      } else if (n === 8) {
        name = "夜宿";
        if (this.min() <= 0.65) {
          log.push("休整 · " + this.heal(0.2));
          opts = this.choices(n, 2);
        } else opts = this.draft(n, 2, log);
      } else {
        name = "护送整备";
        opts = this.draft(n, 3, log);
        if (!o.light && this.low7 <= 0.2 && this.tickets > 0) {
          this.tickets--;
          log.push("险渡余票 · 花1票" + this.heal(0.1));
        }
        if (this.hold) log.push("第" + this.hold + "轮预留主动招式");
      }
      this.frame(n, name, log, opts);
    }
    promise(node, b, log) {
      if (this.promised || node === 1) return;
      for (const p of this.promises) {
        if (p === 0 && b.plan !== 2 && this.hp[0] <= this.max[0] * 0.3) {
          b.plan = 2;
          log.push("临行约定 · 你先护我");
        } else if (p === 1 && b.plan !== 0 && this.turn >= 6) {
          b.plan = 0;
          log.push("临行约定 · 一起抢攻");
        } else continue;
        this.promised = true;
        break;
      }
    }
    run() {
      const nodes = this.detour ? detours[this.detour].map((_, i) => i + 1) : this.mode === "expedition" ? [1, 3, 5, 7, 10] : this.mode === "escort" ? [1, 2, 3] : [1];
      for (const n of nodes) {
        const { team, magic, pair } = copy(this.frozen), log = [];
        if (team[1]) {
          if (this.o.plan != null) team[1].plan = this.o.plan;
          this.promise(n, team[1], log);
        }
        team.forEach((u, i) => u.hp = this.hp[i]);
        magic.seed = this.gen(n + 50)() * 2147483646 | 0;
        new DuoScene(this, n, team, magic, pair, log).fight();
        if (this.stop) break;
        if (this.mode === "expedition" && !this.detour && n !== 10) {
          this.prepare(n + 1);
          if (n === 7) this.prepare(9);
        }
      }
      if (!this.promised && this.promises.length) this.frames[this.frames.length - 1].log.push("临行约定 · 沿用原计划，未触发改动");
      return {
        win: !this.stop,
        why: this.why,
        stop: this.stop,
        cards: this.cards,
        risk: this.risk,
        haz: this.haz,
        turn: this.turn,
        frames: this.frames,
        seed: this.seed,
        returned: this.returned,
        bonus: this.bonus,
        tied: this.tied,
        forgone: this.forgone
      };
    }
  }
  function duoRun(G, s, o, rounds) {
    return new DuoRun(G, s, o, rounds).run();
  }
  const Duo = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    DuoRun,
    detourEnemy,
    duoBosses,
    duoCards,
    duoPrefs,
    duoRun,
    duoSnapshot,
    voyageKind
  }, Symbol.toStringTag, { value: "Module" }));
  const siegeWeeks = ["百兽叩关", "悬剑压城"];
  const siegeMoon = { bonus: 200, second: 4, turns: [6, 9] };
  const passBudgets = [
    // Commander HP before blood moon, bombardment per remaining camp.
    [245, 825],
    [255, 905],
    [295, 1020],
    [310, 1210],
    [315, 1225],
    [325, 1270],
    [275, 1215]
  ];
  function siegeStats(G, realm) {
    const lv = realm * 9, base = G.Road.rankPower(lv);
    const force2 = (26 + 2.5 * lv) * base;
    const near = (x, n) => Math.round(x / n) * n;
    const tier = realm - 2, [boss, cannon] = passBudgets[tier];
    const hp = near(force2 * boss, 100), camp = near(force2 * 30, 50);
    const weapon = (n, step = 0) => near(base * (n + tier * step), 5);
    return {
      hp: hp * (100 + siegeMoon.bonus) / 100,
      camp,
      secondCamp: camp * siegeMoon.second,
      foot: near(force2 * 12, 10),
      ram: near(force2 * 18, 10),
      power: weapon(140),
      guard: weapon(70),
      leak: weapon(120, 48),
      beast: [weapon(312, 136), weapon(224, 80)],
      rain: [weapon(320, 80), weapon(632, 152)],
      moon: weapon(cannon),
      roar: weapon(320, 32),
      patrol: Math.round(force2)
    };
  }
  function fortification(home, blade) {
    const hp = home.reduce((n, u) => n + u.max, 0), def = home.reduce((n, u) => n + u.def, 0);
    return { wallMax: Math.round(hp * (blade === 6 ? 1.1 : 1)), armor: Math.round(def * (blade === 1 ? 1.2 : 1)) };
  }
  function siegeDefense(G, s, out, blade = -1) {
    const b = s.bonds, { team } = prepareParty(G, s, b.party, b.party.map((i) => b.strategy[i]));
    return fortification(team.filter((u) => !out.includes(u.id)), blade);
  }
  const pct$1 = (hp, max) => Math.ceil(hp * 100 / max);
  const names = (ids) => ids.map((id) => roster[id].name).join("、");
  function defend(s, m, exchange, tactic, where) {
    const living = m.team.filter((u) => u.hp > 0).map((u) => u.id);
    if (!living.length) {
      exchange(m);
      return;
    }
    const hero = living.includes(-1);
    m.pair = combo(s, living, hero);
    m.ward = hero ? s.bonds.partners.reduce((n, v) => living.includes(v.id) ? Math.max(n, v.pledge + 1) : n, 0) : 0;
    if (living.length < 2) m.charge = 0;
    m.logs.length = 0;
    const result = exchange(m);
    for (const line of m.logs.slice().reverse()) {
      const skill = line.replace(/^第 \d+ 轮 · /, "");
      if (!skill.startsWith("敌方气血")) tactic.push(where + " · " + skill);
    }
    for (const a of result.actors) {
      if (a.fall) tactic.push(where + " · " + (a.id < 0 ? "主角" : roster[a.id].name) + "倒下");
    }
  }
  function runSiege(G, s, plan2, commit) {
    var _a2;
    const { realm, w, aim, out, aid: aid2, chain, array = 0, blade = -1 } = plan2, b = s.bonds, stats = siegeStats(G, realm);
    const { team, magic } = prepareParty(G, s, b.party, b.party.map((i) => b.strategy[i]));
    const camp = siegeMissions[aim], other = siegeMissions[1 - aim], boss = siegeBosses[w];
    const home = team.filter((u) => !out.includes(u.id)), away = team.filter((u) => out.includes(u.id));
    team[0].plan = (_a2 = plan2.heroPlan) != null ? _a2 : 1;
    const { wallMax, armor } = fortification(home, blade);
    const raidAttack = away.reduce((n, u) => n + u.atk, 0);
    const credit = new Map(team.map((u) => [u.id, 0]));
    const support = { damage: 0, kills: 0, blocked: 0 };
    function front(kind, id, units, book2, hp) {
      const target = raidBoss(kind, id);
      const m = createMatch(s, kind, id, units, book2);
      openRaid(G, s, m, target);
      m.max = m.hp = hp;
      m.power = stats.guard;
      return m;
    }
    const gate = front(siegeKinds.wave, 0, home, magic, stats.hp);
    let rear = front(siegeKinds.camp, aim, away, { ...magic }, stats.camp);
    const frames = [];
    const losses = [0, 0, 0, 0, 0];
    let capture = 0, second = 0, back = 0, wallHP = wallMax, commander = stats.hp, kills = 0, breach = 0, blades = blade === 3 ? 3 : 0;
    function objective(t, exchange) {
      const events = [], tactic = [];
      const strike2 = t >= 6, beast = t <= 9 && t % 3 === 0, rain = t % 4 === 0;
      const next2 = !!chain && !!capture && !second && t <= 8;
      let flag = "", subject = t === 1 ? "妖潮压境" : strike2 ? "城下鏖战" : "坚守关口";
      if (t === 1) events.push(away.length ? names(out) + "绕道奇袭" + camp + "。" : "全员守关，迎击两座敌营。");
      if (away.length && !back) {
        if (t > 8 || capture && !next2) {
          back = t;
          gate.team = team;
          const survivors = away.filter((u) => u.hp).map((u) => u.id);
          subject = survivors.length ? "奇兵回城" : "迎回伤员";
          events.push(survivors.length ? names(survivors) + "已归队。" : "奇兵倒下，城卫将伤员接回。");
          if ([4, 5].every((id) => team.some((u) => u.id === id && u.hp)))
            events.push("秦岳轻叩门闩，叶红绫喊道「给回来的人让条道！」");
        } else {
          if (next2 && t === capture + 1) {
            const charge = rear.charge;
            rear = front(siegeKinds.camp, 1 - aim, away, rear.magic, stats.secondCamp);
            rear.charge = charge;
            events.push("奇兵转攻" + other + "。");
          }
          defend(s, rear, exchange, tactic, "敌后");
          if (!rear.hp) {
            if (next2) second = t;
            else capture = t;
            flag = "turn";
            subject = next2 ? "连破两营" : camp + "易主";
            const order = next2 ? "，两营易主，下一轮归队。" : chain && t < 8 ? "，下一轮转攻" + other + "。" : "，下一轮归队。";
            events.push(names(out) + "夺下" + (next2 ? other : camp) + order);
          } else if (t === 8) events.push(next2 ? other + "未破，保住" + camp + "，下一轮撤回。" : "奇袭未成，下一轮撤回。");
        }
      }
      const reversed = !!second ? beast || rain : !!capture && (aim === 0 ? beast : rain);
      const mobs = waves[t - 1], rams = beast && !reversed ? 3 : 0;
      const pool = mobs * stats.foot + rams * stats.ram;
      if (t === 6) {
        events.push(boss + "亲临城下。");
        subject = "妖帅临阵";
      }
      if (!strike2 || t === 6) {
        gate.poison = gate.burn = gate.weaken = 0;
        delete magic.ember;
      }
      if (t === 6) {
        gate.kind = siegeKinds.commander;
        gate.target = w;
        gate.teamDamage = 0;
      }
      gate.power = strike2 ? stats.power : stats.guard;
      gate.max = strike2 ? stats.hp : pool;
      gate.hp = strike2 ? commander : pool;
      gate.minions = strike2 ? pool : 0;
      let wave = pool, cut = 0, stopped = 0;
      function intercept(id, n) {
        const dealt = Math.min(wave, n);
        wave -= dealt;
        const foot = Math.min(mobs, Math.floor((pool - wave) / stats.foot));
        const beasts = Math.max(0, Math.floor((pool - wave - mobs * stats.foot) / stats.ram));
        const count = foot + beasts - cut - stopped;
        if (count) {
          if (id === -2) support.kills += count;
          else credit.set(id, credit.get(id) + count);
          kills += count;
          blades = Math.min(20, blades + count);
          cut = foot;
          stopped = beasts;
        }
        return dealt;
      }
      gate.onWaveHit = intercept;
      defend(s, gate, exchange, tactic, "城头");
      const before = commander;
      if (strike2) commander = gate.hp;
      function strikeBoss(n) {
        const value = Math.min(n, commander);
        commander -= value;
        return value;
      }
      let cast = -1, aidDamage = 0, counter = 0, swordDamage = 0, blocked = 0;
      if (t === 5) {
        const teacher = !!aid2 && aid2 !== "巡关剑士";
        flag = "rescue";
        subject = teacher ? "「师父，这一回换我守你。」" : "暗道援军";
        aidDamage = intercept(-2, 6 * (teacher && plan2.aidPower ? plan2.aidPower : stats.patrol));
        const help = teacher ? aid2 + "带着弟子" : "巡关剑士";
        events.push(help + "从暗道杀出，" + (aidDamage ? "截击妖兵，造成 " + aidDamage + " 伤害。" : "城外已无残兵。"));
      }
      if (reversed) {
        flag = beast ? "beast" : "rain";
        subject = beast ? "鼓声倒转 · 以妖破妖" : "剑雨倒卷";
        const force2 = Math.round((beast ? raidAttack * 3 + stats.ram : raidAttack * 4) * (blade === 2 ? 1.2 : 1));
        counter = intercept(-2, force2);
        if (strike2) counter += strikeBoss(force2 - counter);
        const text2 = beast ? "三头冲城兽掉头撞向妖军" : "悬剑台调转剑锋";
        events.push(text2 + (counter ? "，造成 " + counter + " 伤害。" : "，前锋已溃。"));
      }
      const defenders = gate.team.filter((u) => u.hp);
      const attack2 = defenders.reduce((n, u) => n + u.atk, 0);
      const lead = team[0].hp ? team[0].atk : 0;
      function spend2(cost2) {
        blades -= cost2 - (blade === 7 ? 1 : 0);
        cast = array;
      }
      if (array === 2 && blades >= 5 && wave && attack2) {
        spend2(5);
        swordDamage = intercept(-2, Math.round(attack2 * 2 * (blade === 5 ? 1.2 : 1)));
        if (!flag) subject = "剑气长河";
        events.push("剑气长河横扫残兵，造成 " + swordDamage + " 伤害。");
      }
      if (array === 0 && blades >= 10 && strike2 && commander && attack2) {
        spend2(10);
        swordDamage = strikeBoss(Math.round((attack2 * 5 + lead * 10) * (blade === 0 ? 1.15 : 1)));
        if (!flag) {
          flag = "swords";
          subject = "剑气长城 · 万剑归宗";
        }
        events.push("十柄阵剑齐鸣，万千剑影直取妖帅，造成 " + swordDamage + " 伤害。");
      }
      support.damage += counter + aidDamage + swordDamage;
      const leaked = mobs - cut;
      breach += leaked;
      const volley = commander && siegeMoon.turns.some((turn2) => turn2 === t) ? second ? 0 : capture ? 1 : 2 : 0;
      const shake = commander && (t === 7 || t === 10);
      const cost = (n) => Math.max(1, n - armor);
      const incoming = [
        leaked * cost(stats.leak),
        (rams - stopped) * cost(stats.beast[w]),
        rain && !reversed ? cost(stats.rain[w]) : 0,
        volley * cost(stats.moon),
        shake ? cost(stats.roar) : 0
      ];
      let shield2 = 0;
      if (array === 1 && blades >= 5 && incoming.some((n) => n > 0) && defenders.length) {
        spend2(5);
        const { wallMax: hp, armor: def } = fortification(defenders, -1);
        shield2 = Math.round((hp * 0.2 + def) * (blade === 4 ? 1.2 : 1));
        if (!flag) subject = "天地剑幕";
      }
      const prior = pct$1(wallHP, wallMax);
      const loss = incoming.map((n, i) => {
        const absorbed = Math.min(shield2, n);
        blocked += absorbed;
        shield2 -= absorbed;
        const old = pct$1(wallHP, wallMax);
        wallHP = Math.max(0, wallHP - n + absorbed);
        const d = old - pct$1(wallHP, wallMax);
        losses[i] = losses[i] + d;
        return d;
      });
      const hurt2 = (i) => loss[i] ? "，城防 −" + loss[i] + "%" : "";
      if (blocked) {
        support.blocked += blocked;
        events.push("天地剑幕拦下 " + blocked + " 点城防伤害。");
      }
      if (mobs) events.push("截杀 " + cut + " 只妖兵" + (leaked ? "，漏过 " + leaked + " 只" + hurt2(0) : "") + "。");
      if (!reversed && (beast || rain)) {
        if (!flag && cast < 0) subject = beast ? stopped < 3 ? "冲城兽撞门" : "三兽尽伏" : "敌阵剑雨";
        events.push((beast ? "截住 " + stopped + " 头冲城兽" + hurt2(1) : "敌方剑雨落下" + hurt2(2)) + "。");
      }
      if (commander && siegeMoon.turns.some((turn2) => turn2 === t)) {
        events.push(volley ? "血月围城 · " + volley + " 座敌营轰城" + hurt2(3) + "。" : "血月围城 · 两营已破，敌军无炮可发。");
      }
      if (shake) events.push("妖帅震城" + hurt2(4) + "。");
      const wall = pct$1(wallHP, wallMax), take = prior - wall;
      if (!wall) events.push("城门失守。");
      else if (!commander) events.push("妖帅伏诛，妖军溃散！");
      else if (t === waves.length) events.push("东方既白，妖军退去。");
      frames.push({
        t,
        wall,
        hp: pct$1(commander, stats.hp),
        blades,
        spent: cast >= 0,
        cut,
        leaked,
        stopped,
        take,
        flag,
        subject,
        events,
        mobs,
        onDuty: gate.team.slice(1).map((u) => u.id),
        raidHP: pct$1(rear.hp, rear.max),
        next: next2,
        reinforced: !!capture,
        moved: !!back,
        strike: strike2,
        tactic: tactic.slice(0, 20),
        life: team.map((u) => pct$1(u.hp, u.max)),
        attack: before - commander,
        beast,
        wallHP,
        cast,
        blocked,
        counter,
        swordDamage,
        aidDamage,
        volley
      });
      return !wallHP || !commander;
    }
    return advanceRaid(G, s, gate, { objective, settle() {
      const rank = wallHP ? commander ? 2 : 3 : frames.length > 4 ? 1 : 0;
      const contributions = team.map((u) => ({ id: u.id, damage: u.dealt, kills: credit.get(u.id), taken: u.taken, healed: u.healed }));
      commit({ frames, rank, kills, breach, capture, second, back, losses, wallMax, armor, contributions, support });
    } });
  }
  const wallMarks = ["回马", "孤骑", "寸土", "同袍", "破阵", "血月"];
  const wallLoot = [[0, 0, 0, 0], [120, 80, 2, 2], [240, 140, 4, 4], [300, 180, 5, 5]];
  const wallFrameMs = 1600;
  const legacyFrameMs = 1100;
  const rules = 130;
  const bloodMoonRules = 127;
  const wallGates = ["玉门关", "雁门关", "剑门关", "镇妖关", "龙骸关", "天堑关", "斩仙关"];
  const wallLevels = Object.freeze([24, 34, 44, 53, 62, 71, 80]);
  const wallForge = Object.freeze([5, 8, 9, 11, 12, 16, 18]);
  const wallArrays = ["万剑归宗", "天地剑幕", "剑气长河"];
  const wallBlades = [
    { name: "斩妖", desc: "万剑归宗伤害 +15%" },
    { name: "镇山", desc: "城甲 +20%" },
    { name: "归鸿", desc: "夺营反击伤害 +20%" },
    { name: "流萤", desc: "开战多 3 剑" },
    { name: "寒江", desc: "天地剑幕拦截量 +20%" },
    { name: "焚天", desc: "剑气长河伤害 +20%" },
    { name: "长明", desc: "城防耐久上限 +10%" },
    { name: "问天", desc: "每次发动剑阵后返还 1 剑" }
  ];
  const fruitCaps = [300, 400, 500, 600, 700, 800, 1e3];
  const lastGate = wallGates.length - 1, allGates = (1 << wallGates.length) - 1;
  const wallFirstKill = 50;
  function wallPrize(gate, rank) {
    const prize2 = [...wallLoot[rank]];
    if (rank >= 2) prize2[0] = fruitCaps[gate] * (rank === 2 ? 4 : 5) / 5;
    return prize2;
  }
  const marksFor = (j) => wallMarks.map((_, i) => {
    var _a2;
    return (_a2 = j == null ? void 0 : j.marks[i]) != null ? _a2 : null;
  });
  const book = (b) => {
    var _a2;
    return (_a2 = b.wall) != null ? _a2 : b.wall = { marks: marksFor(), wins: 0 };
  };
  const pending = (r) => !!r && !r.seen;
  const numberIn = (n, max, min = 0) => Number.isSafeInteger(n) && n >= min && n <= max;
  const validOrder = (team, aim, out) => numberIn(aim, 1) && Array.isArray(out) && out.length <= 2 && new Set(out).size === out.length && out.every((id) => team.includes(id));
  const options = (x) => (x.chain === void 0 || typeof x.chain === "boolean" && (!x.chain || x.out.length > 0)) && (x.hard === void 0 || typeof x.hard === "boolean");
  const lock = (s) => s.lv < 18 ? "金丹一重开放" : !s.clears[2] ? "首通赤焰谷后开放" : "";
  function relief(s, G, stamp) {
    var _a2, _b, _c, _d, _e;
    const past = (_c = (_b = (_a2 = s.wild) == null ? void 0 : _a2.book) == null ? void 0 : _b.filter((m) => m.ending === "开山立派")) != null ? _c : [];
    const row = past.length ? past[stamp % past.length] : void 0;
    const aid2 = row && ((_e = (_d = G == null ? void 0 : G.Wild) == null ? void 0 : _d.info(row)) == null ? void 0 : _e.title);
    if (!row || !G || !aid2) return { mob: -1, aid: "" };
    const pct2 = 100 + row.grade * 10 + Math.min(10, row.wins) * 5 + (row.awakened ? 20 : 0);
    return { mob: row.mob, aid: aid2, aidPower: Math.round((26 + 2.5 * row.lv) * G.Road.rankPower(row.lv) * pct2 / 100) };
  }
  function recommended(ids, w) {
    const attackers = ids.filter((id) => [0, 3, 5, 7].includes(roster[id].role));
    return { aim: w, out: [...attackers, ...ids.filter((id) => !attackers.includes(id))].slice(0, Math.min(2, Math.max(1, ids.length - 1))) };
  }
  const validRoute = (r, cleared2, slain) => !!r && numberIn(r.gate, Math.min(lastGate, cleared2)) && numberIn(r.array, wallArrays.length - 1) && numberIn(r.heroPlan, 1) && (numberIn(r.blade, cleared2 - 1, -1) || r.blade === 7 && slain === allGates);
  function wallRoute(s, gate, array, blade, heroPlan) {
    var _a2, _b, _c, _d, _e;
    const b = s.bonds, route = { gate, array, blade, heroPlan };
    if (!b || lock(s) || pending((_a2 = b.wall) == null ? void 0 : _a2.report) || !validRoute(route, (_c = (_b = b.wall) == null ? void 0 : _b.cleared) != null ? _c : 0, (_e = (_d = b.wall) == null ? void 0 : _d.slain) != null ? _e : 0)) return false;
    book(b).route = route;
    return true;
  }
  function weekPrize(r) {
    const prize2 = wallPrize(0, Math.max(r.prior, r.rank));
    if (r.rules === rules) prize2[0] = Math.max(r.priorFruit, wallPrize(r.gate, r.rank)[0]);
    return prize2;
  }
  function wallInfo(s, G) {
    var _a2, _b, _c, _d, _e, _f, _g, _h, _i, _j, _k, _l;
    const b = s.bonds, j = b == null ? void 0 : b.wall, r = j == null ? void 0 : j.report, stamp = week(bossDay(s)), w = stamp % 2;
    const team = (_a2 = b == null ? void 0 : b.party) != null ? _a2 : [], old = j == null ? void 0 : j.order;
    const order = old && validOrder(team, old.aim, old.out) ? old : recommended(team, w);
    const same = (r == null ? void 0 : r.week) === stamp, best = same ? Math.max(r.prior, r.rank) : 0;
    const moon = ((_b = j == null ? void 0 : j.moon) == null ? void 0 : _b.week) === stamp ? j.moon : null;
    const cleared2 = (_c = j == null ? void 0 : j.cleared) != null ? _c : 0, slain = (_d = j == null ? void 0 : j.slain) != null ? _d : 0, open = Math.min(lastGate, cleared2);
    const route = (_e = j == null ? void 0 : j.route) != null ? _e : { gate: open, array: 0, blade: -1, heroPlan: 1 };
    const weekLoot = same ? weekPrize(r) : wallPrize(0, 0);
    const gateBest = moon && moon.rank >= 2 ? (_f = moon.gate) != null ? _f : -1 : -1;
    const frameMs = r && r.rules === void 0 ? legacyFrameMs : wallFrameMs;
    const elapsed = !r || s.clock < r.started ? Infinity : Math.floor((s.clock - r.started) / frameMs);
    const locked = lock(s), busy = pending(r);
    return {
      week: stamp,
      w,
      realm: route.gate + 2,
      ...route,
      open,
      cleared: cleared2,
      slain,
      weekLoot,
      gateBest,
      aim: order.aim,
      out: order.out.slice(),
      best,
      wins: (_g = j == null ? void 0 : j.wins) != null ? _g : 0,
      marks: marksFor(j),
      report: r != null ? r : null,
      chain: !!order.chain,
      hard: true,
      moon,
      moonWins: (_h = j == null ? void 0 : j.moonWins) != null ? _h : 0,
      frameMs,
      chainWins: (_j = (_i = j == null ? void 0 : j.chainWins) != null ? _i : j == null ? void 0 : j.moonWins) != null ? _j : 0,
      plans: ((_l = (_k = j == null ? void 0 : j.plans) != null ? _k : b == null ? void 0 : b.strategy) != null ? _l : roster.map(() => 0)).slice(),
      ...relief(s, G, stamp),
      locked,
      block: locked || ((b == null ? void 0 : b.raid) ? "请先查看当前组队战报" : busy ? "请先查看守城战报" : !team.length ? "至少邀请一名挚友上阵" : ""),
      pending: busy,
      running: busy && elapsed < r.frames.length,
      step: r ? Math.min(r.frames.length - 1, elapsed) : 0
    };
  }
  function allowed(b, aim, out, chain) {
    return b.party.length > 0 && validOrder(b.party, aim, out) && typeof chain === "boolean" && (!chain || out.length > 0);
  }
  function wallPlan(s, aim, out, chain = false) {
    var _a2;
    const b = s.bonds;
    if (!b || lock(s) || pending((_a2 = b.wall) == null ? void 0 : _a2.report) || !allowed(b, aim, out, chain)) return false;
    book(b).order = { aim, out: out.slice(), chain };
    return true;
  }
  function wallReset(s) {
    var _a2;
    const b = s.bonds;
    if (!b || lock(s) || pending((_a2 = b.wall) == null ? void 0 : _a2.report)) return false;
    if (b.wall) delete b.wall.order;
    return true;
  }
  function wallStrategy(s, id, plan2) {
    var _a2, _b;
    const b = s.bonds;
    if (!b || lock(s) || pending((_a2 = b.wall) == null ? void 0 : _a2.report) || !b.party.includes(id) || !numberIn(plan2, strategies.length - 1)) return false;
    const j = book(b);
    ((_b = j.plans) != null ? _b : j.plans = b.strategy.slice())[id] = plan2;
    return true;
  }
  function awards(r, out, hard = false, version) {
    const end = r.frames[r.frames.length - 1];
    return [r.frames.some((f) => f.flag === "beast"), out.length === 1 && !!r.capture, r.rank === 3 && end.wall <= 10, !out.length, !!r.second, hard && r.rank === 3].flatMap((won, i) => won && (i === 3 && (version != null ? version : 0) >= bloodMoonRules ? end.t > 8 || r.rank === 3 : r.rank >= 2) ? [i] : []);
  }
  function delta(rank, prior) {
    return wallLoot[Math.max(prior, rank)].map((v, i) => v - wallLoot[prior][i]);
  }
  function better(a, b) {
    var _a2, _b;
    if (a.rank >= 2 && b.rank >= 2 && a.gate !== b.gate) return ((_a2 = a.gate) != null ? _a2 : -1) > ((_b = b.gate) != null ? _b : -1);
    if (a.rank !== b.rank) return a.rank > b.rank;
    if (a.turn !== b.turn) return a.rank === 3 ? a.turn < b.turn : a.turn > b.turn;
    if (a.hp !== b.hp) return a.hp < b.hp;
    return a.wall > b.wall;
  }
  function wallStart(G, s, aim, out, chain = false) {
    const b = s.bonds, info = wallInfo(s, G);
    if (!b || info.block || !allowed(b, aim, out, chain)) return false;
    const { w, realm, aid: aid2, aidPower, plans, gate, array, blade, heroPlan, cleared: cleared2, slain } = info;
    if (!validRoute(info, cleared2, slain)) return false;
    const lineup = { gate, week: info.week, w, team: b.party.slice(), out: out.slice(), aim, chain, hard: true, rules };
    return runSiege(
      G,
      { ...s, bonds: { ...b, strategy: plans } },
      { w, realm, aim, out: lineup.out, aid: aid2, aidPower, chain, array, blade, heroPlan },
      (result) => {
        var _a2;
        settleWall(s, b, info, lineup, result);
        (_a2 = G.Caravan) == null ? void 0 : _a2.finish(s, 4);
      }
    );
  }
  function settleWall(s, b, info, lineup, result) {
    var _a2;
    const { w, realm, aid: aid2, mob, plans, best: prior, gate, array, blade, heroPlan, cleared: cleared2, slain } = info;
    const { aim, out, chain } = lineup;
    const first = gate === cleared2 && result.rank >= 2;
    const bonus2 = result.rank === 3 && !(slain & 1 << gate) ? wallFirstKill : 0;
    const newBlades = first ? [gate] : [];
    const j = book(b);
    j.route = { gate, array, blade, heroPlan };
    j.cleared = cleared2 + Number(first);
    j.slain = slain | (result.rank === 3 ? 1 << gate : 0);
    if (j.slain === allGates && slain !== allGates) newBlades.push(7);
    const priorFruit = info.weekLoot[0];
    const gain = wallPrize(gate, result.rank).map((v, i) => Math.max(0, v - info.weekLoot[i]));
    gain[0] += bonus2;
    j.marks = marksFor(j);
    const earned = awards(result, out, true, rules).filter((i) => !j.marks[i]);
    const { wall, hp, t: turn2 } = result.frames[result.frames.length - 1];
    const score = { gate, week: info.week, rank: result.rank, wall, hp, turn: turn2 };
    if (!info.moon || better(score, info.moon)) j.moon = score;
    j.chainWins = info.chainWins;
    if (result.rank === 3) {
      j.wins |= 1 << w;
      j.moonWins = ((_a2 = j.moonWins) != null ? _a2 : 0) | 1 << w;
      if (result.second) j.chainWins |= 1 << w;
    }
    tick(s, 0);
    j.order = { aim, out: out.slice(), chain };
    j.plans = plans;
    for (const i of earned) j.marks[i] = { ...lineup, wall };
    j.report = { ...lineup, ...result, gate, array, blade, heroPlan, first, bonus: bonus2, newBlades, priorFruit, realm, aid: aid2, mob, prior, gain, earned, started: s.clock, seen: false };
    const room = [1e12 - s.paths.fruit, 1e12 - s.paths.herbs, 1e14 - b.medals, 1e14 - b.shards];
    const stored = gain.map((v, i) => Math.min(v, room[i]));
    if (!equal(stored, gain)) j.report.stored = stored;
    s.paths.fruit += stored[0];
    s.paths.herbs += stored[1];
    b.medals += stored[2];
    b.shards += stored[3];
  }
  function wallFinish(s) {
    var _a2, _b;
    const r = (_b = (_a2 = s.bonds) == null ? void 0 : _a2.wall) == null ? void 0 : _b.report;
    if (!r || r.seen) return false;
    r.seen = true;
    return true;
  }
  const text$1 = (v) => typeof v === "string" && v.length <= 240;
  const lines = (v) => Array.isArray(v) && v.length <= 20 && v.every(text$1);
  const pct = (v) => numberIn(v, 100);
  const equal = (a, b) => Array.isArray(a) && a.length === b.length && a.every((v, i) => v === b[i]);
  function validCampaign(j, r) {
    const { cleared: cleared2, slain } = j, gate = r.gate;
    if (cleared2 === void 0 || slain === void 0 || !numberIn(cleared2, 7) || !numberIn(slain, (1 << cleared2) - 1) || !validRoute(r, cleared2, slain) || !numberIn(r.rank, 3) || !numberIn(r.prior, 3) || !numberIn(r.wallMax, 1e14, 1) || !numberIn(r.armor, 1e14) || typeof r.first !== "boolean" || r.first && (gate + 1 !== cleared2 || r.rank < 2) || r.rank >= 2 && gate >= cleared2 || r.rank === 3 && !(slain & 1 << gate) || r.bonus !== 0 && (r.bonus !== wallFirstKill || r.rank !== 3) || r.first && r.rank === 3 && !r.bonus) return false;
    const blades = r.first ? [gate] : [];
    if (r.bonus && slain === allGates) blades.push(7);
    if (!r.newBlades || !equal(r.newBlades, blades)) return false;
    const prev = wallPrize(0, r.prior);
    if (!numberIn(r.priorFruit, 1e3, prev[0]) || r.priorFruit !== prev[0] && (r.prior < 2 || !fruitCaps.some((cap, i) => i < cleared2 && (cap * 4 / 5 === r.priorFruit || r.prior === 3 && cap === r.priorFruit)))) return false;
    prev[0] = r.priorFruit;
    const earned = wallPrize(gate, r.rank).map((v, i) => Math.max(0, v - prev[i]));
    earned[0] += r.bonus;
    if (!equal(r.gain, earned)) return false;
    const m = j.moon;
    if (!m || m.gate !== void 0 && !numberIn(m.gate, m.rank >= 2 ? cleared2 - 1 : Math.min(lastGate, cleared2))) return false;
    const c = r.contributions, a = r.support;
    return Array.isArray(c) && c.length === r.team.length + 1 && c.every((v, i) => v && v.id === (i ? r.team[i - 1] : -1) && [v.damage, v.taken, v.healed].every((n) => numberIn(n, 1e14)) && numberIn(v.kills, 500)) && !!a && numberIn(a.damage, 1e14) && numberIn(a.kills, 500) && numberIn(a.blocked, 1e14) && c.reduce((sum, x) => sum + x.kills, a.kills) === r.kills;
  }
  function validWall(s, b) {
    var _a2, _b, _c, _d, _e, _f, _g, _h, _i;
    const j = b.wall;
    if (j === void 0) return true;
    const maxWeek = week(b.day);
    const vec2 = (a, max) => Array.isArray(a) && a.length <= max && new Set(a).size === a.length && a.every((id) => numberIn(id, roster.length - 1) && !!b.people[id]);
    const validLine = (x) => {
      var _a3;
      return !!x && numberIn(x.week, maxWeek) && x.w === x.week % 2 && vec2(x.team, 4) && x.team.length > 0 && validOrder(x.team, x.aim, x.out) && options(x) && (x.rules === rules ? numberIn(x.gate, Math.min(lastGate, (_a3 = j.cleared) != null ? _a3 : 0)) : x.gate === void 0) && (x.rules === void 0 || (x.rules === rules || x.rules === bloodMoonRules) && x.hard === true && typeof x.chain === "boolean");
    };
    if (!j || lock(s) || !numberIn(j.wins, 3) || !Array.isArray(j.marks) || j.marks.length !== 4 && j.marks.length !== wallMarks.length || j.moonWins !== void 0 && (!numberIn(j.moonWins, 3) || !!(j.moonWins & ~j.wins) || !!j.moonWins !== !!j.marks[5]) || j.chainWins !== void 0 && (!numberIn(j.chainWins, 3) || !!(j.chainWins & ~((_a2 = j.moonWins) != null ? _a2 : 0))) || !j.marks.every((mark, i) => {
      var _a3, _b2;
      return mark === null || validLine(mark) && numberIn(mark.wall, i === 2 ? 10 : 100, i === 3 && ((_a3 = mark.rules) != null ? _a3 : 0) >= bloodMoonRules ? 0 : 1) && (i !== 0 || (mark.aim === 0 || mark.chain) && mark.out.length > 0) && (i !== 1 || mark.out.length === 1) && (i !== 3 || !mark.out.length) && (i !== 4 || mark.chain) && (i !== 5 || mark.hard && !!(((_b2 = j.moonWins) != null ? _b2 : 0) & 1 << mark.w));
    }) || j.order !== void 0 && (!j.order || !numberIn(j.order.aim, 1) || !vec2(j.order.out, 2) || !options(j.order)) || j.plans !== void 0 && (!Array.isArray(j.plans) || j.plans.length !== roster.length || !j.plans.every((v) => numberIn(v, strategies.length - 1)))) return false;
    const r = j.report;
    if (j.route !== void 0 && !validRoute(j.route, (_b = j.cleared) != null ? _b : 0, (_c = j.slain) != null ? _c : 0)) return false;
    if ((r == null ? void 0 : r.rules) !== rules && (j.cleared !== void 0 || j.slain !== void 0)) return false;
    if (r === void 0) return !j.wins && !j.moon && !((_d = j.order) == null ? void 0 : _d.hard) && j.chainWins === void 0 && j.marks.every((v) => v === null);
    if (!validLine(r)) return false;
    const campaign = r.rules === rules, current = campaign || r.rules === bloodMoonRules, m = j.moon;
    const best = Math.max(r.prior, r.rank);
    if (campaign) {
      if (!validCampaign(j, r)) return false;
    } else if ((m == null ? void 0 : m.gate) !== void 0) return false;
    if (current) {
      if (j.chainWins === void 0 || j.marks.length !== wallMarks.length || ((_e = j.order) == null ? void 0 : _e.hard) !== void 0 || !m || r.second === void 0 || r.losses === void 0 || r.rank === 3 && r.second && !(j.chainWins & 1 << r.w)) return false;
    } else if (j.chainWins !== void 0 || r.hard && (r.prior !== 3 || !m) || ((_f = j.order) == null ? void 0 : _f.hard) && best !== 3) return false;
    if (m !== void 0 && (!m || m.week !== r.week || !numberIn(m.rank, 3) || !numberIn(m.turn, 12, 1) || !pct(m.hp) || !pct(m.wall) || m.wall === 0 !== m.rank < 2 || m.rank === 3 && (m.hp !== 0 || !(((_g = j.moonWins) != null ? _g : 0) & 1 << r.w)) || m.rank === 2 && (m.turn !== 12 || !m.hp) || m.rank > best || !current && best !== 3)) return false;
    if (typeof r.seen !== "boolean" || !r.seen && b.raid || !(campaign ? r.realm === r.gate + 2 : numberIn(r.realm, Math.floor(s.lv / 9), 2)) || !numberIn(r.started, 1e14) || !numberIn(r.prior, 3) || !numberIn(r.rank, 3) || !numberIn((_h = r.second) != null ? _h : 0, 8) || r.second && (!r.chain || !r.capture || r.second <= r.capture) || !campaign && !equal(r.gain, delta(r.rank, r.prior)) || !text$1(r.aid) || !numberIn(r.mob, 1e6, -1) || r.mob === -1 !== !r.aid || r.stored !== void 0 && (!Array.isArray(r.stored) || r.stored.length !== 4 || !r.stored.every((v, i) => numberIn(v, r.gain[i]))) || !numberIn(r.kills, 500) || !numberIn(r.breach, 500) || !numberIn(r.capture, 8) || !numberIn(r.back, 9) || !Array.isArray(r.frames) || r.frames.length < 1 || r.frames.length > 12 || !Array.isArray(r.earned) || r.earned.length > wallMarks.length || new Set(r.earned).size !== r.earned.length || best === 3 && !(j.wins & 1 << r.w)) return false;
    const limit = r.frames.length;
    if (r.capture > limit || r.second > limit || !r.out.length && (r.capture || r.back)) return false;
    const returnTurn = (r.chain ? r.second : r.capture) || 8;
    if (r.back !== (r.out.length && returnTurn < limit ? returnTurn + 1 : 0)) return false;
    let wall = 100, hp = r.wallMax;
    for (const [k, f] of r.frames.entries()) {
      if (!f || !wall || f.t !== k + 1 || !pct(f.wall) || !pct(f.hp) || !pct(f.raidHP) || !numberIn(f.blades, campaign ? 20 : 10) || ![f.cut, f.leaked, f.stopped, f.take, f.mobs].every((n) => numberIn(n, 500)) || !numberIn(f.attack, 1e14) || !["", "turn", "rescue", "beast", "rain", "swords"].includes(f.flag) || !text$1(f.subject) || !lines(f.events) || !lines(f.tactic) || !Array.isArray(f.life) || f.life.length !== r.team.length + 1 || !f.life.every(pct) || !vec2(f.onDuty, 4) || f.onDuty.some((id) => !r.team.includes(id)) || ![f.spent, f.reinforced, f.moved, f.strike, f.beast].every((v) => typeof v === "boolean") || f.reinforced !== !!(r.capture && f.t >= r.capture) || f.moved !== !!(r.back && f.t >= r.back) || current && typeof f.next !== "boolean" || ((_i = f.next) != null ? _i : false) !== !!(r.chain && r.capture && f.t > r.capture && f.t <= returnTurn) || f.wall !== Math.max(0, wall - f.take)) return false;
      if (campaign) {
        if (!numberIn(f.wallHP, hp) || Math.ceil(100 * f.wallHP / r.wallMax) !== f.wall || !numberIn(f.cast, 2, -1) || f.cast >= 0 && f.cast !== r.array || f.spent !== f.cast >= 0 || ![f.blocked, f.counter, f.swordDamage, f.aidDamage].every((v) => numberIn(v, 1e14)) || !numberIn(f.volley, 2)) return false;
        hp = f.wallHP;
      }
      wall = f.wall;
    }
    if (campaign && (r.frames.reduce((sum, f) => sum + f.counter + f.aidDamage + f.swordDamage, 0) !== r.support.damage || r.frames.reduce((sum, f) => sum + f.blocked, 0) !== r.support.blocked || r.frames.reduce((sum, f) => sum + f.cut + f.stopped, 0) !== r.kills)) return false;
    const end = r.frames[r.frames.length - 1];
    const rank = wall > 0 ? end.hp === 0 ? 3 : 2 : end.t > 4 ? 1 : 0;
    if (r.losses !== void 0 && (!Array.isArray(r.losses) || r.losses.length !== 5 || !r.losses.every(pct) || r.losses.reduce((n, v) => n + v, 0) !== 100 - wall)) return false;
    if (r.hard && m && better({ gate: r.gate, week: r.week, rank, turn: end.t, hp: end.hp, wall }, m)) return false;
    return r.rank === rank && (rank !== 2 || end.t === 12) && r.earned.every((i) => {
      var _a3;
      return numberIn(i, wallMarks.length - 1) && ((_a3 = j.marks[i]) == null ? void 0 : _a3.week) === r.week && awards(r, r.out, r.hard, r.rules).includes(i);
    });
  }
  const Wall = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    siegeBosses,
    siegeDefense,
    siegeKinds,
    siegeMissions,
    siegeMoon,
    siegeStats,
    siegeWeeks,
    validWall,
    wallArrays,
    wallBlades,
    wallFinish,
    wallFirstKill,
    wallForge,
    wallFrameMs,
    wallGates,
    wallInfo,
    wallLevels,
    wallLoot,
    wallMarks,
    wallPlan,
    wallPrize,
    wallReset,
    wallRoute,
    wallStart,
    wallStrategy
  }, Symbol.toStringTag, { value: "Module" }));
  const text = [
    "竹林初见·一线剑光截住狼爪。女子把你扶起，袖口却落下一片不合时节的雪。|一剑之约·她以竹枝代剑，只出七招。第八招来时，竹枝竟在掌心结了冰。|寒月旧伤·月圆夜，你在寒潭旁找到她。她终于摊开右手，掌纹里横着半截剑痕。|断剑残篇·你们拼起师父留下的残谱。最后一页写着「斩情」，墨下却另有一行小字。|雪夜问心·「师父当年为救我折剑。若从此谁也不记得，他还算活过吗？」她问。|无情剑道·长老送来忘情水。饮下就能拔出旧伤里的剑意，代价是忘记最牵挂的人。|覆水·她倒掉半瓶药，剩下的泼在剑谱上。水痕渐干，纸上显出「斩惧，非斩情」。|此生同道·第八剑终于落下。寒冰化成满林春雨，她把竹枝递给你，请你接着写第九招。|陪她去问长老|和她重演断剑那一夜|长老在堂上承认，宗门误读了师父的剑谱。|你替她接住落剑，师父留在剑中的最后一念含笑而散。|旧剑柄下藏着一封信。「清霜，春天到了，就去看看花。」",
    "河上酒客·一个酒葫芦顺水漂来，岸上青年追了三里，只问你可曾听见里面的锣声。|空台·他在荒台耍了套花剑，台下只有一只黄狗。谢幕时却认认真真鞠了三躬。|失散·洪水冲走了他的戏班。十年来，他每到一处就演同一出戏。|错音·一名老船夫听到半折，忍不住纠正他的步子。那是戏班失踪的鼓师。|旧戏单·鼓师交出一张通缉戏班的告示。戏中贪官的后人仍在搜他们。|封台·山门催他回去争首席，山下的戏台明日却要拆掉。|借剑·他把佩剑当作醒木，开场那一响，观众中有七个人同时接上了唱词。|人间有戏·班主老了，认不清他的脸，却一把拧住他迈错的脚。长歌笑着掉了泪。|请剑宗出面保住戏台|带戏班登船巡演|首席之试改在山脚，台下坐满了来听戏的弟子。|锣声顺流而下，两岸村落都记住了这条船。|他在新戏单上给你留了个角色，写的是「归人」。",
    "药篓·一只白狐撞翻药篓。你俯身捡药时，发现每一束都系着病人的名签。|睡村·村中十七户长睡不起，窗台上都放着苏晚棠配的安神香。|停香·香停了一夜，病人却在梦中喊渴。她把医案摊到天明。|同梦·你们一起入梦，看见干涸的古井下压着一段发白的树根。|借寿·古树借村民的梦续命。她认出那是自己小时候救活的第一株病苗。|回春之价·拔根能救人，古树守护的整片药田却会死去。她背着药箱站在井边。|换土·你们把新芽捧进手心，割断伸向村庄的根。天快亮时，第一扇窗开了。|谷雨·村民把荒地分成十七块种药。她第一次在医案最后，认真写下了自己的名字。|从山上引来活水|为古树移接新根|山泉涌入井底，新芽在石缝中醒了。|古树在新土停留，根下再没人做噩梦。|名签背面写着每个人爱吃的东西。你的那张已经写满了。",
    "青瓶·江蓠让你猜两只瓷瓶中哪只是毒药。揭开封口，里面竟是同一眼泉水。|药市·摊主听见他师父的名字，立刻收起一排空瓶。|黑方·旧案卷称毒师一夜害死百人，名单上却有你今早见过的摊主。|假死·当年瘟疫封城，师父用药让幸存者假死出城。|遗命·幸存者大都换了姓名，一旦翻案，他们的家人也会被追查。|空堂·审案的铜钟响了三次，无人肯出庭。江蓠把两只瓶子放上案头。|验泉·你们当堂煮水，水汽碰上旧城墙灰，立刻凝出毒晶。|余味·冤案平反，药堂前挂起无名匾。第一碗新汤很苦，他却说这回总算尝到甜。|隐去幸存者姓名|请摊主易容作证|卷末只留下了一百枚不同的指印。|摊主隔帘道出当年事，江蓠朝帘子深深一揖。|两只青瓶底部拼在一起，是师父刻的一句「医者先护人」。",
    "擂鼓·红绫一拳震响河两岸的战鼓。桥头的守卫立刻拦住了她。|断桥·两村因争夺矿脉封桥，伤者只能绕行七日求医。|绳结·她系起一条渡绳。次日绳断，绳头却留着玄天门的结法。|师令·师兄承认断绳，桥下的矿洞随时会塌。他曾亲眼看见父亲坠下去。|下探·你们沿石壁到底，发现两村都在挖同一根承重石柱。|震谷·地震袭来，绳索只够救出一边的矿工。她将红绫解了下来。|并力·两岸鼓点终于合拍，红绫托住最后一块山岩，你牵着众人过河。|新桥·新桥落成，她在桥头挂了一面小鼓。此后响起的都是迎客声。|让两村共拉一条绳|用护体真气托起石柱|绳上留下了两村人同样的血印。|两岸矿工自愿停采，留石柱作界碑。|红绫缝过十一次，每一针都是过桥的人亲手补的。",
    "空甲·关楼里摆着十副没人穿的甲。秦岳每天照例替他们点名。|旧牌·供给簿上写着十一人，磨掉的最后一行还有浅浅刻痕。|守夜·风吹过箭孔，城下传来求开门的旧日口令。|归人·一个跛脚老人递来半块铜牌，说他的同袍都死在门外。|迟令·当年闭关的手令晚到了半个时辰，抄令的人正是秦岳。|自陈·他写好请罪状，却在老人说出最后一句话时停了笔。|活口·正是那半个时辰，守军多救出了三百个孩子。老人把名单交给了他。|碑后·十人的名字刻在碑前，碑后留给活着的人。秦岳终于卸下了肩甲。|把完整军令送回宗门|请幸存者亲手写碑文|宗门改了旧例，危急时可先救人。|碑文有三百种字迹，没有一句责备。|第十一副甲是为下一个接班人准备的，内侧刻了平安二字。",
    "湖声·月下冰层传出三声钟响，凝月的发梢同时结起白霜。|冰纹·冰纹组成故友的名字。她用手轻轻抹去，又在掌心写了一遍。|火信·赤霄殿寄来一封烧焦的信，信里只有一截灯芯。|沉钟·钟下封着十年前失控的火灵，也封着两宗决裂的真相。|背约·当年她独自封湖，留下姬如焰背负失约的骂名。|薄冰·如今封印将破。再封十年，她会失去最后的听觉。|共鸣·你们将灯芯放进钟内。火苗跳了一下，整湖冰层应声而开。|春汛·第一条鱼跃出水面时，她听见有人在岸上喊自己的小名。|请故友来点灯|替她把旧信补完|两位故友约好，每年开湖都要一起听钟。|信抵赤霄，第二日湖上就漂来了满船暖灯。|冰封前最后的钟声，是她偷偷录下的故友笑声。",
    "纸舟·谢听澜的纸舟偏偏向山上漂。他请你替他看住逆流的水。|空白·宗门的水脉图上，一整个村子被涂成空白。|寻址·顺着风声走进山坳，脚下竟有炊烟升起。|倒阵·村子被藏进倒悬的河里，村民以为天生就该这样生活。|堤外·揭开阵法可救干旱的下游，却会让村子从半空坠落。|七桥·他用尽阵旗，仍差最后一处落脚点。|舟渡·你把第一只纸舟放回水面。村里的孩子们学着折了数百只。|归川·河水复归故道，水图上重新出现了村名，旁边多了一座纸桥。|用纸舟接住村庄|引支流缓降阵眼|每家的屋梁上都多了一只小纸船。|下游稻田赶上了当年最后一场插秧。|他第一次画错的水路图上，早有这座桥。",
    "余焰·姬如焰追着一点火星跑了半座山，最后从你袖口捧出一只小红鸟。|焦园·圣火熄灭的那夜，殿后百花尽毁，只剩这只鸟活着。|疑犯·守灯人跪在阶前，坚称亲眼见她提着空灯走出殿门。|火种·她承认取了圣火。那夜山下大雪，百户人家正等着炉火。|幼凤·小鸟每长一根羽毛，就有一户人家的炉火熄灭。|归焰·殿主要她把幼凤丢进炉中重燃圣火。她一时握不住灯。|百家火·你们走遍山下人家，每户借一粒火星，空灯一点点亮了。|生花·小鸟在焰中展开尾羽。焦土上，百年前绝种的赤莲开了第一朵。|带幼凤回到祭台|让它先飞过村庄|殿主亲手把守灯的钥匙交还给她。|家家窗下都开出一朵小小的赤莲。|小鸟认得你袖口的味道，年年都带一枚新羽回来。",
    "哑铃·陆离请你敲响大小七只铃。最后一只裂了，里面藏着一枚种子。|遗炉·师父留下一炉能切断山脉的星铁，还留了一张犁铧图。|竞价·各宗争买星铁，田里的老人只拿得出一袋谷子。|坏土·你们到田里一看，地面被旧战的剑气烧成了石板。|失手·第一把犁折在土中。陆离在断面上看见自己的旧铸印。|还债·烧坏土地的剑正是他少年时的得意之作。|回炉·他召回旧剑，熔入炉火。星铁化开时响起了迟来的第七声铃。|春耕·新犁翻出第一块软土，他把那枚种子种了进去。|公开铸图请百匠相助|用买剑的定金赎回旧剑|从此每一座村子都能自己打犁。|剑主们送来旧剑，请他一并熔成农具。|他把第一个收成打成米，先送去了师父坟前。",
    "借灯·雨夜渡口，一位白发姑娘问你借灯。她身后却有九道影子。|追狐·猎户认定是狐狸叼走了孩子。她带你在芦苇里找到一双干净的小鞋。|旧债·百年前，人族曾在此许诺为渡水的狐族留灯，后来却撤了渡船。|水镜·你们照见水下有座倒悬的小镇。孩子正被百年前的灯火引着走。|断尾·九璃说，烧去一条尾巴就能照亮归路。她说得轻松，手却在发抖。|无灯之夜·狐族长老封了渡口，猎户举着火把从山路赶来。|引渡·你将第一盆灯推向河心，河面上亮起两行交错的脚印。|两岸春·孩子抱着小狐狸上了岸。下一个雨夜，渡口第一次有人狐共同守灯。|请猎户把火分给狐族|沿古渡口寻找沉船|猎户和狐族交换了名字，约好轮值。|旧船重新浮起，船尾刻着九璃儿时的爪印。|九道影子里有一道总落后半步，原来是在等你的影子。",
    "空面·宁无心摘下面具，请你认一认灯上的名字。灯纸上却空无一字。|旧庙·她说每熄一盏灯，就少一个人记得庙里供着谁。|封册·旧战后，胜者把败者的名字从生死簿上刮掉，装订成了一本白书。|墨痕·你们用月光照书，第一页竟是宁无心自己。|借名·她用亡者的名字活到今天。归还姓名，自己也许会消失。|百灯灭·夜雨冲进庙门，黑暗中她请你喊她一声。|点名·你唤出她的道号，门外的百姓跟着念出了亲人的名字。|长明·旧庙换了牌匾。宁无心提着最后一盏灯，为自己选了新的生辰。|把白书带到市集|替她在庙里守灯|讲故事的人从此每年都会念这本书。|灯纸上补全了守灯人的笔迹。|那张空面具背面，刻着她第一次选给自己的姓。",
    "算盘·花知意在闹市摆了一张空桌，专收卖不出去的东西。|旧账·有人拿来一本残账，第一行是她父亲欠下的万两黄金。|驼铃·你们沿商路追上最后一支驼队。领队说，这债他也有一份。|零价·当年的粮食全以零价卖出，买主如今都成了一方巨贾。|追债·商会要没收万宝阁，她却拿到了可以讨回千倍利息的契纸。|开仓·今年又逢大旱。门前排队的人里有当年的债主，也有挨饿的孩子。|落珠·她拨了最后一颗算盘珠，打开粮仓，留下了一本新账。|余款·来年商路重开。万宝阁收到一百车粮，还有一袋歪歪扭扭的谢字。|请旧商队共同担保|用旧契换今年的运粮船|会馆里多了一个永远不收费的席位。|第一艘船装满粮食，船名叫无价。|算盘缺的那一角，恰好配得上父亲藏在账里的木片。",
    "误认·云梦瑶在云阶尽头接住你，笑着说你迟到了三千年。|忘字·她醒来就忘事，只能把心愿刻在不会留下字迹的玉简上。|梦湖·湖中每一朵白莲，都是一个凡人托付给她的梦。|仙官·旧日仙官告诉你，守梦人每记住一个梦，就要忘掉一个自己。|最后一梦·她唯独忘不掉仙庭覆灭的钟声。那是她亲手敲响的警钟。|抉择·若再敲一次钟，梦会归还世人，仙庭也将从她心底消失。|归还·钟声里，千万朵白莲升向山下。她紧握玉简，第一次写出了字。|明日·第二天清早，她站在云阶上，准确地喊出了你的道号。|将梦写成故事|陪她记住一个普通清晨|凡间有了第一本云梦志，每页都有人续写。|玉简上只写了四个字，今日天晴。|她记得的三千年，其实是云阶上等你时落下的三千滴露水。",
    "荒宅·慕容雪持一把旧钥匙，开了整条街上唯一没人敢进的门。|空谱·宗祠中没有牌位，族谱上全是陌生姓氏。|雪中客·城外的老木匠见她行了家礼，随即又改口称她东家。|改姓·大火那年，家主把仆役和族人一同写进名册，分散送走。|印鉴·旧地契需要所有继承人画押，名册里却还有七个找不到的人。|无主·城主催她独领家产。她捏着印章，望着祠前空地。|开祠·七位陌生人冒雪赶来，袖口都绣着相同的梅枝。|新门·慕容家重开大门。匾下另有一块小牌，写着来者皆可读书。|沿老木匠的记号寻人|把梅纹印拓在告示上|失散的家人各自带来了一样手艺。|散在天南地北的人都寄回了家书。|庭前老梅下埋着一个木盒，盒里有她儿时的乳名。",
    "残旗·墨无涯在城头焚毁自己的旗。他说，城里还有个叛徒。|开门令·城门在大军到来前自行敞开，令牌盖着少主的血印。|追骑·你们沿车辙追到江边，发现所谓敌军全是逃难的百姓。|替身·代他守城的影卫承认盗印，只为打开一道生门。|军法·教中要拿影卫祭旗。墨无涯在军法上看见了父亲的亲笔批注。|两罪·少主若认下开门令便要失去继承权。影卫已在刑台上跪定。|倒戈·墨无涯折断令箭，当众认下那道命令，卸甲走进人群。|边市·没有旗帜的城里开了第一间茶铺。曾经的少主在门口替人添水。|护送影卫渡江|带百姓入城作证|那叶扁舟后来成了边市第一条商路。|军法里多了一条新的开门令。|烧剩的旗角裹着一颗糖，是当年逃难的孩子塞给他的。",
    "雨渡·萧无尘吹了三遍短笛，一条空船逆水靠岸。|空蓑衣·船尾挂着师父的旧蓑衣，内袋有一封没送出的信。|收信人·信上那位老太太说，摆渡人十年前就死了。|第七渡·一路问到第七个渡口，竟有七座不同的衣冠冢。|接力·风灾那年，七位摆渡人轮流穿同一件蓑衣救人。|笛声·半夜江心响起第四遍笛声，空船朝漩涡中驶去。|归岸·漩涡散开，老人在孤岛上修船。他说，总要有人把救生船补好。|传灯·无尘给七只小船系上灯，吹了一段以前怎么也学不会的送别调。|把老人接到渡头|留下来帮他修船|老人把船桨交到了徒弟手里。|七个渡口都有了一条永远靠岸的空船。|旧蓑衣里还藏着一张学徒契，落款是七个手印。",
    "孤星·司命把一颗星从盘面抹去，天上却多了一点光。|历书·同一天写了两遍，一页是庙会，一页是天火。|观星人·守台弟子说，预言最早出自司命十年后的笔迹。|旧轮·你们拆开星盘，里面塞着上百封内容不同的求救信。|逆算·每当他试图救城，星盘就重置这一天，只有你能记住。|焚书·司命停下推算，第一次走下观星台。庙会的灯已经亮了。|离轨·人群沿着你们画的星路退到山外，天火落进空城。|次日·历书空白的下一页出现了日期。司命睡了个没有预言的好觉。|把天象告诉全城|用灯会引众人出城|人们学会了读星，观星台向所有人开放。|那夜的灯河从山脚一直流到天亮。|盘里最后一封信是他写给自己的，只有一句「也救救你」。",
    "退潮·龙宫外的珊瑚已干成白骨。敖玄却在沙上听见了潮声。|逆鳞·一片遗落的龙鳞指向海眼深处，那里封着最后一颗定海珠。|珠中城·珠中有一座小城，住着当年被海啸吞没的人。|借水·每次龙脉复苏，珠中之城就要少一口井。|龙诏·先祖留下的诏书命他碎珠复海。他沉默着游了很久。|两海·你在珠面发现潮纹。珠里珠外的潮汐恰好相反。|开眼·敖玄以逆鳞为闸，第一次让两股海水在月下交汇。|归潮·海面升起一列灯船。城里的人划着小舟，来看三百年后的日出。|教城民按潮开闸|与他一起引流入海|珠中城有了第一批凡人守潮使。|龙宫的石碑上并列刻下了两枚掌印。|一只幼龙从白珊瑚里探头，怯生生喊了声兄长。",
    "种子·林凡把仅有的五粒灵种埋进了凡土。路过的修士都笑他。|不发芽·春天过去，灵田绿了，他的地里只长出几株野草。|野草·你们拔起一株，根上竟缠着五色灵气。|笨法子·村人教他将五种草轮流种下，贫瘠的土一点点有了生机。|地契·宗门看中了这块地，愿用一个内门名额换走全部种子。|霜夜·第一穗稻将熟时，半山都下了霜。林凡只会最简单的引火术。|微光·村民把家中的灶灰撒满田埂。天亮时，稻穗仍在风中摇动。|留种·他把收成分成几十袋，每袋只有五粒。明年，山下家家都有灵田。|请宗门立约共种|留下种子自己开垦|宗门第一次在山下开办了农学堂。|陡坡一层层开出梯田，收成留给了村里。|第一粒发芽的种子，是他偷偷放在你脚印里的那一颗。",
    "青绳结·脱困时你手上留了一道红痕。青筠给你敷药，忽然说少画了一笔。她指的是你来时的那条路。|走倒的溪水·青筠带你去找图上的白石桥。桥早被冲走了，水上的竹叶却逆流而上，一片接着一片。|第三个脚印·两双鞋印之间，多了一行小小的赤足印。你们跟到一间荒茶棚，灶膛里还有余温。|十七盏灯·天黑前，十七盏灯从山腰升起。青筠照旧图数过三回，那片山坡明明只住着十六户人家。|空屋里的饭·多出的一盏挂在废弃的引路铺。桌上两副碗筷，饭是热的，给引路使的那一碗压着一枚旧铜钱。|渡口两端·涨水淹了归路。村民们守在两岸，等青筠决定先修好传声的铃阵，还是循旧渡架起一座竹桥。|山中第一声·天色将明，雾里响起那熟悉的三短一长。引路铺的门开了，一个白发老妇赤脚站在门口。|落笔处·一卷新图晾在屋檐下。青筠提笔在图尾空了许久，最后把你拉到身边，郑重请你添上一个地名。|先接通两岸铃阵|先架起渡口竹桥|此后竹海里每逢雾起，两岸便此起彼伏地响起报平安的铃声。青筠总能听出，哪一声是你。|竹桥的第七块踏板踩上去会吱呀作响。多少年过去，青筠也舍不得换，她说那声音最像你推门回来。|图背还有一条极细的线，从她第一次见你的地方绕了足足半座山，才到你家门前。旁边写着「舍不得走快」。"
  ];
  const stories = text.map((x) => x.split("|"));
  const interludes = [
    "竹枝上并排留着两道指痕。清霜把手贴上去，另一道恰好落在你掌下。|她用包礼物的纸拓下半枚雪珏。两次拓印相合，像一片完整的雪花。|送茶的老人认出残谱，说写第八招的人用的是左手。清霜低头看了看自己的右手。|「我用左手练了一夜，才明白师父右手早已握不住剑。那年我还怨他不肯教我。」",
    "看台下有只黄狗，嘴里一直叼着半张旧戏票。长歌给它补上了另一半。|他取出葫芦里藏的小纸人，捏起嗓子，让纸人替自己道谢。|你们挨家挨户问鼓师的下落，走到渡头时，一只旧鼓从船舱里滚了出来。|「那晚台下只有你和黄狗。我第一次不着急唱完最后一折。」",
    "窗边的安神香都烧尽了，井沿却还飘着香气。她把两处的灰分开收进纸袋。|她把礼物放进药篓，又取出来，笑道「这一份，容我自己留着。」|你们轮流守井。黎明时，最靠近古井的病人伸手指向了井底。|「我替十七户人家写了十七份药方。昨夜梦见你问我，晚棠的那一份呢？」",
    "药摊下的碎瓷拼出一枚指印。江蓠按了按，掌纹竟和旧案卷上的证人相同。|他洗净双口瓶，把礼签塞进一侧。「这样一眼就知道哪边是甜的了。」|城外的老人提起当年逃疫的路线，手指却始终绕过城墙脚下的一口泉。|「师父说这双手能熬药，也能写冤状。我想用它们救他最后一次。」",
    "两岸的鼓声总慢半拍。红绫让你先起拍，自己来回跑，教会了两边同一个调子。|她在护腕内缝了一只小口袋。「贴在这里，出拳时就知道有人在等我。」|你们从山背绕行，发现对岸早已备好了新桥板，只差一根引绳。|「断绳那夜，我以为师兄胆小。现在才懂，他听了多少年落石声。」",
    "你替秦岳念过名册。念到最后，他照旧多等了一息，像在等谁答到。|他把礼签夹在铜牌中间。两块铜牌碰在一起，夜里终于不再叮当作响。|跛脚老人指了条当年走过的山路。路旁石缝中夹着一只小小的布鞋。|「每次点名多等一息，是留给当年的我。今夜我想自己答一声，到。」",
    "她带你伏到冰面上。第三声钟响过后，冰下传来比耳语更轻的一声笑。|她摘下冰心铃，让它在你掌中慢慢回温。铃身浮出一枚小小的火纹。|湖畔旧屋里还晾着两双手套，一双绣着霜花，一双绣着红莲。|「十年里我写了三百封信。每一封开头都是，如焰，湖面结冰了。」",
    "他在空白水图上滴了一滴茶，茶水沿着看不见的笔迹流入山里。|他用外面的包纸折了一条船。船背画着两个人，船头只写了一个家字。|你们在山脚找到一块倒立的路碑。谢听澜把图倒过来，笑出了声。|「小时候我怕水，娘就折了只船，说只管跟着它。如今该我给别人折船了。」",
    "焦土中有一小圈没被烧坏的草。小红鸟叼来两根，郑重地铺在你袖口。|她收起礼物，怕小鸟吃醋，悄悄把礼结系在了它的脚上。|你们沿山路问了三户人家，三家的炉灰里都藏着一粒滚烫的红砂。|「雪夜提灯下山时，我也怕过。可第一扇门一开，有人问我冷不冷。」",
    "陆离把裂铃贴在耳边，听了半晌才说，里面的种子还活着。|他给小锤包了层布，轻轻敲平礼盒上的凹痕，半天不肯拆。|田边的老农拿来半截折犁。陆离蹲在泥里，照着断口画了一下午。|「小时候师父问我要铸什么。我说天下第一。今日想改成，人人用得上。」",
    "一串小小的爪印绕过鞋子，在雨里折回去三次。九璃说，那只狐狸也在找孩子。|她趁你没留神，把一枚桃核扣悄悄缝到了你袖口。|老艄公取出一盏旧灯，提梁被什么磨得雪亮。九璃用尾巴一卷，刚好合适。|「百年前我在这里等了一夜。你借我灯时，我还以为那一夜终于过完了。」",
    "庙柱上有一排浅浅的身高刻痕。宁无心伸手比了比，最矮的一道还不到她腰间。|她把礼签翻过来，练习写自己的名字。最后一遍，她没有再把名字抹去。|你们在旧庙后找到了刻字匠。老人闭着眼，也能写出白书里消失的姓氏。|「我记得母亲喊我吃饭的声音，却一直想不起她喊的那两个字。你愿替我取个小名吗？」",
    "她手指一弹，算盘上少了一珠。沿桌缝找去，你们摸到一张夹层里的收条。|她提笔要记账，落笔却写下「今日有人记得我喜欢什么」。|驼队伙计认出了账册上的墨。那年买不起墨，账房用的是救济粮熬出的米汤。|「爹爹说，记不清一笔账，就去问问还有谁记得那顿饭。」",
    "你陪她在石阶上坐到日落。起身时，她忘了你的名字，却记得你怕冷。|她没把礼物刻进玉简，只在腕上打了个结。「明早摸到它，我就来找你。」|梦湖边有一朵合不上的白莲。你轻声唤她，那朵花忽然往岸边靠了靠。|「倘若明天我又问你是谁，能不能从石阶上那个黄昏讲起？」",
    "你们擦去门环上的锈，铜面浮出七个小小的姓氏，都和族谱上的名字对得上。|她在礼纸上试盖梅纹印。缺掉的一角，恰好落成飘出窗外的花瓣。|老木匠指着门槛背面，那里还刻着大火当晚最后一辆车的去处。|「我从前盼着满堂的人都姓慕容。如今只盼着，过年能坐满一张桌。」",
    "门轴完好无损。墨无涯把血印的拓片对着日光，看出了印角被磨去的半点。|他把黑玉棋子推过河界。「这局你先走。我想看看，换条路会如何。」|江边摆渡人拿出一排欠条。影卫替每个过江的人都付过了船资。|「那一晚我也想开门。若我早一刻下令，他便不必替我做这个叛徒。」",
    "旧蓑衣里掉出七枚铜钱。萧无尘把它们排成一列，恰是七处渡口的位置。|他吹了半支送客调，忽然改口。「你还没走，先学迎客的吧。」|第七处渡口的船娘一听笛声，伸手递来半张桨叶，断口正合船上的旧桨。|「师父从没收过我的船钱。第一回我自己摆渡，才知道他都替我付给了谁。」",
    "你在第二张同日历书上画了只猫。次日翻开第一页，它竟从纸角探出了脑袋。|他把礼物放到星盘旁。仪针第一次离开北方，稳稳指向了你的座位。|每封求救信都提到天亮前的梆声。你们走遍全城，只有一座更楼没有影子。|「我算过一万种明日。今天你画那只猫的时候，是第一万零一种。」",
    "他请你把耳朵贴在沙上。微弱的浪声中，竟有人在叫卖新鲜的桃子。|他拿逆鳞轻触礼物。鳞上的潮纹分成两道，一道向海，一道朝你。|你们沿海眼绕行，拾到一只写着井号的木桶。桶里盛的竟是淡水。|「先祖教我数海潮，从没教我数井。今天是城里第三十一口，我记下了。」",
    "他小心翻开田土。五颗瘪掉的种子旁，各有一根野草把根伸了过去。|林凡腾出家里唯一的瓷罐装礼物，原来的种子揣进怀里，一路捂到了地头。|你们把五块田的土捏成团，晒干后，只有轮种过的那块一掰就松开了。|「我娘看不懂灵根图，倒一眼认出了那五种草。她问我，仙人也跟咱们学种田吗？」",
    "她找来两片大小相同的竹叶，分别放入溪心与岸边。贴岸那片打了个转，果真又回到了你脚边。|青筠写了张小笺系在礼物上，落款处画了两枚并排的小铃。她说以后搬家也不会认错这一箱。|第三次路过茶棚，你们终于等到送油的老樵夫。他挑的两桶灯油，一桶给村子，一桶却留在了空屋里。|竹简上的第一句写得很用力。「你来救我之前，我已经把求救的铃摇到手心发疼。可你来了，我倒不想撒手了。」"
  ].map((line) => line.split("|"));
  const activities = ["交谈", "赠礼", "论道", "品茶", "饮酒", "游历", "请教", "切磋", "约会", "共炼", "传音", "委托", "赠装"];
  const limits = [0, 0, 100, 0, 50, 100, 100, 100, 500, 800, 800, 50, 200];
  const gains = [5, 0, 7, 4, 4, 14, 3, 5, 12, 5, 4, 17, 10];
  const chapters = ["壹", "贰", "叁", "肆", "伍", "陆", "柒", "捌"];
  const toName = (s) => s.split("·")[0];
  function next(s, p) {
    const c = p.chapter;
    if (c >= 8) return "全卷已完结";
    if (p.points < needs[c]) return "好感达到 " + needs[c];
    if (c === 3 && !p.travels) return "先一同游历一次";
    if (c === 4 && !p.side) return "先完成任一支线";
    if (c === 6 && p.side !== 7) return "先完成三条支线";
    return "";
  }
  function chapter(s, i, c, choice) {
    const b = bonds(s), p = b.people[i];
    if (!p || c !== p.chapter || next(s, p) || ![0, 1].includes(choice)) return false;
    p.chapter++;
    if (choice) p.choices |= 1 << c;
    p.mood = choice ? 3 : 1;
    add(p, c === 7 ? 60 : 35);
    if (c === 7) p.ending |= 1;
    b.gifts[roster[i].like]++;
    return true;
  }
  function sideGoals(p, i) {
    const r = roster[i], v = stories[i], lines2 = interludes[i];
    return [
      [toName(v[1]) + " · 寻访", "交谈 " + Math.min(2, p.talks) + " / 2 次", p.talks >= 2, lines2[0]],
      [r.token + " · 寄意", "赠送过" + gifts[r.like] + "或" + gifts[r.fav], bit(p.sent, r.like) || bit(p.sent, r.fav), lines2[1]],
      [toName(v[3]) + " · 同行", "一起游历 " + Math.min(3, p.travels) + " / 3 次", p.travels >= 3, lines2[2]]
    ];
  }
  function side(s, i, k) {
    var _a2;
    const b = bonds(s), p = b.people[i];
    if (!p || !((_a2 = sideGoals(p, i)[k]) == null ? void 0 : _a2[2]) || p.chapter < k + 2 || bit(p.side, k)) return false;
    p.side |= 1 << k;
    add(p, 20);
    b.gifts[roster[i].fav]++;
    return true;
  }
  function secret(s, i, k) {
    const b = bonds(s), p = b.people[i], key = roster[i];
    if (!p || bit(p.hidden, k)) return false;
    if (k === 0 && p.chapter >= 5 && p.side === 7 && bit(p.sent, key.fav)) {
      p.hidden |= 1;
      add(p, 25);
      b.shards += 2;
      return true;
    }
    if (k === 1 && p.chapter === 8 && p.points === 1e3 && bit(p.hidden, 0)) {
      p.hidden |= 2;
      p.ending |= 4;
      p.skill = Math.min(10, p.skill + 1);
      return true;
    }
    return false;
  }
  function relationTitle(s, i) {
    var _a2, _b;
    const p = (_b = (_a2 = s.bonds) == null ? void 0 : _a2.people[i]) != null ? _b : null;
    const r = grade(p, !!activePartner(s, i));
    if (i === bambooId && p && p.points >= 800 && r < 8) return canRomance(s, i) ? "倾心" : "知己";
    if (r >= 6 && !canRomance(s, i)) return r === 7 ? "生死之交" : "莫逆之交";
    return titles[r];
  }
  const friendNews = [
    "扫竹林时找到了师父的旧笔记。你可认得这枚印章？",
    "新戏正缺一位挑错的行家。敢不敢坐头排？",
    "药圃里的兰花开了，正好给新来的学徒认一认。",
    "药市上有桩奇事，我说给你听，你来猜个究竟。",
    "桥修好以后，咱们办场两岸的擂台赛吧！",
    "关楼换班了。今夜的名册，劳烦你再帮我核一遍。",
    "冰下的红鱼浮上来透气了。开湖就在这几天。",
    "纸舟在下游打了个转，那里八成还有一道暗渠。",
    "今天小火又替人点了三家灶，总算没烧糊饭。",
    "铺子里来了个新学徒，头一天就会给账本画花边了。",
    "渡口的桃子熟了。把篮子带上，咱们去帮船家收桃！",
    "庙后新立了一排石碑，刻的都是找回来的名字。",
    "今日市集开得早，替我瞧瞧米铺的价钱。",
    "我把云阶编上了号。今天走到哪里，我一查就知道。",
    "学堂新收了几个学生，人人都想给老梅树画张像。",
    "北门通车了，茶铺的长凳也添了两条。",
    "船家们在重排渡船的班次，过江前记得看看告示。",
    "昨日的推演差了半刻。一起找找是哪里算错了？",
    "归墟今日开市，城里的孩子头一回见着海鱼了。",
    "田边那五株草又冒了新芽。我画了张图，你也来瞧瞧。",
    "茶棚旁多了块指路牌。往后起雾，商队也认得这条路了。"
  ];
  function ordinaryLetter(s, i) {
    return canRomance(s, i) ? roster[i].lines[1] : friendNews[i];
  }
  const confidants = [
    "明日来试第九招吧。那一式的名字，该由咱们两个一起定。",
    "你往台下一坐，我就知道，今儿有个敢挑我错音的行家。",
    "药圃那块空地归你试种。咱们说好，谁先收成谁请客。",
    "上回那桩疑案，我想再听听你的看法。茶泡好了。",
    "背后就交给你了。过桥时咱们再比一回脚程！",
    "点名时我多留了一块铜牌。你也是守过这座城的人。",
    "湖面结了新冰。还记得咱们辨钟声的法子吗？",
    "新绘的水图先给你校一遍。挑得出错，渡口那碗面我请。",
    "小火肯听你的，劳烦这位大功臣把它从厨房领出来！",
    "新炉开工，第一声铃留给老朋友敲。",
    "渡口的狐狸都认得你啦。报我的名字，船钱照旧得交！",
    "灯上的字旁人未必肯认。你来读，我放心。",
    "账本上那笔人情还没算清。算了，咱们合伙再做一桩。",
    "我在玉简上写了四个字，你看，故友来访。",
    "学堂缺个敢给我挑错的先生。你可不能推辞。",
    "明日开城门，替我看看新贴的告示。字可还认得？",
    "船桨交给你，我偷个懒。江上能让我放心打盹的人可不多。",
    "我重排了星盘。若再漏算了谁，还得请你提个醒。",
    "归墟的门向你敞着。咱们一同扛过潮，这点规矩自然免了。",
    "今年第一把稻种给你留着。等收成了，咱们再比谁的谷穗长。",
    "往后你若在山里迷了路，就吹三短一长。我认得你的哨声。"
  ];
  function relationText(s, i) {
    var _a2;
    const b = bonds(s), p = b.people[i], n = roster[i];
    if (!canRomance(s, i)) {
      const rank = grade(p, false);
      if (rank >= 6 || i === bambooId) return (_a2 = confidants[i]) != null ? _a2 : n.lines[1];
      return rank >= 3 ? friendNews[i] : n.lines[0];
    }
    const r = grade(p, !!marriage(b, i));
    if (i === bambooId && p.points >= 800 && r < 8) return n.lines[2];
    return n.lines[r >= 8 ? 3 : r >= 6 ? 2 : r >= 3 ? 1 : 0];
  }
  function talk(s, i) {
    const b = bonds(s), p = b.people[i], n = roster[i];
    const hour = Math.floor((s.clock + 288e5) % day / (day / 24));
    const around = links.find(([a, c], k) => (a === i || c === i) && bit(b.joints, k));
    const context = [
      canRomance(s, i) ? hour < 6 || hour > 18 ? "灯还亮着，进来坐坐吧。" : "趁着天光正好，我们出去走走。" : hour < 6 || hour > 18 ? "夜巡的队伍刚回来，有几桩新鲜事。" : "天光正好，去看看山下的集市吧。",
      s.sect === Math.floor(i / 2) && i < 10 ? "方才师门还在问你的近况。" : "今日有人从" + n.sect + "送来一封信。",
      "上回说过的「" + n.goal + "」，我又有了些眉目。",
      "这几日常梦见" + toName(stories[i][Math.max(0, p.chapter - 1)]) + "那一幕。",
      around ? "上回同你一齐使的「" + around[3] + "」，还记得么？" : "你若得闲，带一份" + gifts[n.like] + "来就好。",
      s.clears[0] ? "听说你闯过了青竹林，可曾受伤？" : "青竹林里的狼群怕火，进山要小心。"
    ];
    return context[(p.talks + hour + i) % context.length] + " " + relationText(s, i);
  }
  const travelLines = ["雨停时，你们用竹叶盛了最后一滴雨。", "船行到月影正中，你们谁也没有再划桨。", "你们猜中了同一盏灯的谜底。", "踏雪的脚印绕了一圈，又在梅树下相遇。", "你们为星空里最暗的一颗星取了名字。", "渡船误了时辰，你们在岸上编了一对草环。"];
  const friendTravel = [
    "你们循着竹林里的雨声，找到了山泉的源头。",
    "船家指给你们看，寒潭里有一群通体透明的小鱼。",
    "你们各猜中三道灯谜，摊主加出的那道却谁也没猜出来。",
    "循着雪地里的爪印，你们在老梅树下发现了一窝松鼠。",
    "你们对着星图校准方位，替观星台补上了一处漏标。",
    "渡船晚了半个时辰，你们帮采药人把草药按产地分了筐。"
  ];
  const travelText = (s, i, place) => (canRomance(s, i) ? travelLines : friendTravel)[place];
  const sideActivities = [0, 1, 5];
  function continueSide(s, i, k, choice = 0) {
    const b = bonds(s), p = b.people[i], action = sideActivities[k];
    if (!p || action === void 0 || !bit(p.acts, action) || p.chapter < k + 2 || bit(p.side, k) || sideGoals(p, i)[k][2]) return null;
    if (k === 0) {
      p.talks++;
      return talk(s, i);
    }
    if (k === 1) {
      const r = roster[i];
      if (choice !== r.fav && choice !== r.like || !b.gifts[choice]) return null;
      b.gifts[choice]--;
      p.sent |= 1 << choice;
      p.likes |= 1 << choice;
      return "已送出" + gifts[choice] + "，可回传记完成「" + (canRomance(s, i) ? "寄意" : "投其所好") + "」。";
    }
    if (!Number.isInteger(choice) || !travelLines[choice]) return null;
    p.travels++;
    p.visits |= 1 << choice;
    b.visited |= 1 << choice;
    return travelText(s, i, choice);
  }
  function act(s, i, k, place = 0) {
    if (k >= 8 && k <= 10 && !canRomance(s, i)) return null;
    const b = bonds(s), p = b.people[i], r = roster[i];
    if (!p || !r || !activities[k] || k === 1 || !places[place] || k === 8 && p.chapter < 5) return null;
    if (k === 0 && bit(p.acts, 0)) return talk(s, i);
    const spouse = marriage(b, i);
    if (bit(p.acts, k) || p.points < limits[k] || [9, 10].includes(k) && !spouse) return null;
    if (k === 11 && s.paths.herbs < 2) return null;
    if (k === 9 && !s.paths.herbs) return null;
    if (k === 7 || k === 12) return null;
    p.acts |= 1 << k;
    let msg = "";
    if (k === 0) {
      p.talks++;
      msg = talk(s, i);
    }
    if (k === 2 || k === 6) {
      s.paths.wisdom++;
      p.train += 150;
      msg = (k === 2 ? "互证道法" : "请教「" + r.skill + "」") + "，心得 +1。";
    }
    if (k === 3) {
      msg = "清茶入盏。「若要挑一样心头好，我选" + gifts[r.fav] + "。」";
      p.likes |= 1 << r.fav;
    }
    if (k === 4) {
      msg = "说起「" + toName(stories[i][1]) + "」，话匣子打开了。「唯独" + gifts[r.hate] + "，我实在喜欢不来。」";
      p.likes |= 1 << r.hate;
    }
    if (k === 5 || k === 8) {
      p.travels++;
      p.visits |= 1 << place;
      b.visited |= 1 << place;
      const g = (place + i + p.travels) % 12;
      b.gifts[g]++;
      msg = travelText(s, i, place) + " 获得" + gifts[g] + "。";
      if (k === 8 && spouse) spouse.petals++;
    }
    if (k === 9) {
      s.paths.herbs--;
      const count = 1 + Number((b.day + i) % 4 === 0);
      s.pills[2] += count;
      s.crafted += count;
      msg = "合炉炼成清心丹 ×" + count + "。";
    }
    if (k === 10) msg = r.lines[3];
    if (k === 11) {
      s.paths.herbs -= 2;
      b.gifts[r.like]++;
      msg = "交付灵草 ×2，收到回礼「" + gifts[r.like] + "」。";
    }
    const delta2 = add(p, gains[k] + (p.mood === 1 && k === 0 ? 1 : 0));
    p.mood = 1;
    return msg + (delta2 ? " 好感 +" + delta2 : "");
  }
  function aid(s, i) {
    const b = bonds(s), p = b.people[i];
    if (!(p == null ? void 0 : p.need) || s.pills[2] < 1) return false;
    if (p.need === 1) {
      p.lv = Math.min(80, p.lv + 1);
      letter(b, i, 8, s.clock, roster[i].fav);
    }
    p.need = 0;
    p.mood = 1;
    s.pills[2]--;
    add(p, 30);
    return true;
  }
  function vow(s, i, step) {
    var _a2, _b;
    if (!canRomance(s, i)) return false;
    const b = bonds(s), p = b.people[i];
    if (!p || !Number.isInteger(i)) return false;
    const spouse = marriage(b, i);
    if (step === 3) {
      if (!spouse) return false;
      p.points = Math.max(350, p.points - 150);
      p.confess = p.token = false;
      p.partnerDays = 0;
      b.partners.splice(b.partners.indexOf(spouse), 1);
      if (b.partner === i) b.partner = (_b = (_a2 = b.partners[0]) == null ? void 0 : _a2.id) != null ? _b : -1;
      return true;
    }
    const bamboo = i === bambooId && !!s.clears[0];
    if (bamboo) {
      if (spouse || step !== 2 || p.points < 800) return false;
      p.confess = true;
      p.token = true;
      delete b.bambooPending;
    } else if (spouse || p.points < 700 || p.chapter < 7) return false;
    if (step === 0 && !p.confess) {
      p.confess = true;
      return true;
    }
    if (step === 1 && p.confess && !p.token && b.gifts[5] > 0) {
      b.gifts[5]--;
      p.token = true;
      add(p, 30);
      return true;
    }
    if (step === 2 && (bamboo || s.lv >= 9 && p.chapter === 8) && p.token && p.confess && p.points >= 800) {
      b.partners.push({ id: i, wedding: s.clock, dual: true, home: 0, pledge: 0, decor: 0, petals: 0 });
      b.partner = i;
      p.partnerDays = 0;
      p.ending |= 2;
      p.mood = 1;
      if (!bamboo) letter(b, i, 9, s.clock, 5);
      return true;
    }
    return false;
  }
  function joint(s, k) {
    const b = bonds(s), l = links[k];
    if (!l || bit(b.joints, k) || !activeLinks(s, l[0], l[1])) return false;
    b.joints |= 1 << k;
    add(b.people[l[0]], 15);
    add(b.people[l[1]], 15);
    b.shards += 2;
    return true;
  }
  function household(s, k, i) {
    const m = activePartner(s, i);
    if (!m) return false;
    const b = bonds(s);
    if (k === 0) {
      m.dual = !m.dual;
      return true;
    }
    if (k >= 1 && k <= 3) {
      m.home = k - 1;
      return true;
    }
    if (k === 4 && m.pledge < 14 && (m.petals >= 2 || b.medals >= 3)) {
      if (m.petals >= 2) m.petals -= 2;
      else b.medals -= 3;
      m.pledge++;
      return true;
    }
    if (k === 5 && canRecall(s, m)) {
      m.decor = Math.floor((today(s.clock) - today(m.wedding)) / 7);
      m.petals += 2;
      add(b.people[m.id], 25);
      return true;
    }
    return false;
  }
  function flyingPartner(b) {
    var _a2, _b;
    const ready = (i) => {
      var _a3, _b2;
      return ((_a3 = b.people[i]) == null ? void 0 : _a3.chapter) === 8 && ((_b2 = b.people[i]) == null ? void 0 : _b2.points) === 1e3;
    };
    if (ready(b.partner)) return b.partner;
    return (_b = (_a2 = b.partners.find((m) => ready(m.id))) == null ? void 0 : _a2.id) != null ? _b : b.people.findIndex((_, i) => ready(i));
  }
  function ascend(s) {
    const b = bonds(s);
    if (s.lv < 80 || !b.victories) return false;
    const friend = flyingPartner(b);
    if (friend < 0) return false;
    if (!b.ascend) {
      b.ascend = 1;
      b.flying = friend;
      return true;
    }
    if (b.ascend === 1 && bit(b.victories, 6)) {
      b.ascend = 2;
      return true;
    }
    return false;
  }
  const C = /* @__PURE__ */ Object.freeze(/* @__PURE__ */ Object.defineProperty({
    __proto__: null,
    act,
    activities,
    aid,
    ascend,
    chapter,
    chapters,
    continueSide,
    flyingPartner,
    household,
    joint,
    limits,
    next,
    ordinaryLetter,
    relationText,
    relationTitle,
    secret,
    side,
    sideActivities,
    sideGoals,
    talk,
    toName,
    vow
  }, Symbol.toStringTag, { value: "Module" }));
  const last = roster.length - 1;
  const num = (v, max = 1e14, min = 0) => Number.isSafeInteger(v) && v >= min && v <= max;
  const vec = (v, length, max = 1e12) => Array.isArray(v) && v.length === length && v.every((n) => num(n, max));
  const unique = (ids) => new Set(ids).size === ids.length;
  const check = (o) => !!o && Object.values(o).every((x) => typeof x === "boolean" || num(x));
  function archivedHP(m) {
    var _a2;
    const base = Math.round(1.099 ** bossLevel(m.target) * (m.target === 8 ? 1180 : 1580 + m.target * 75));
    const scale = m.magic ? (_a2 = [100, 100, 75, 85, 95, 100][m.team.length]) != null ? _a2 : 100 : 100;
    return Math.round(base * healthScale[m.difficulty] * scale / 100);
  }
  function validCharges(m, q) {
    var _a2, _b, _c;
    const { lock: lock2, echo, echoResult, resisted, strikeCast, strikeBroken } = q;
    if (m.rules !== 74 && m.rules !== 75) return [lock2, echo, echoResult, resisted, strikeCast, strikeBroken].every((v) => v === void 0);
    const live = !m.status && m.hp > 0 && m.team.some((u) => u.hp > 0);
    const modern = modernBreak(m);
    const due = (_b = (_a2 = m.legend) == null ? void 0 : _a2.omens) == null ? void 0 : _b.halfDue;
    if (due !== void 0) {
      if (live && !fixedSpecial(m, due) && !q.used) return false;
      for (let t = due + 1; t <= m.turn; t++) if (!fixedSpecial(m, t)) return false;
    }
    if (((_c = m.legend) == null ? void 0 : _c.half) && fixedSpecial(m, m.legend.half)) return false;
    if (live && strikeAt(m.turn + 1) && (modern || q.used === q.reached)) {
      const slots = selectTargets(m);
      if (!Array.isArray(lock2) || lock2.length !== slots.length || slots.some((slot, i) => lock2[i] !== slot)) return false;
    } else if (lock2 !== void 0) return false;
    const strikes2 = Number(m.turn >= 8) + Number(m.turn >= 18);
    if (strikeCast !== void 0 && !num(strikeCast, strikes2) || strikeBroken !== void 0 && !num(strikeBroken, strikes2 - (strikeCast != null ? strikeCast : 0)) || resisted !== void 0 && !num(resisted, q.used + strikes2)) return false;
    if (echoResult !== void 0 && (!q.broken || m.turn < 4 || echoResult !== "cast" && echoResult !== "blocked")) return false;
    if (echo !== void 0) {
      const reserved = (t) => {
        var _a3;
        return modern ? fixedSpecial(m, t) || ((_a3 = m.legend) == null ? void 0 : _a3.half) === t : surgeAt(m, t);
      };
      if (!live || !echo || echo.index !== 0 || echoResult !== void 0 || !q.broken || q.used !== q.broken || !num(echo.due, Math.min(m.cap, m.turn + 2), 4) || reserved(echo.due - 2)) return false;
      let remaining = q.used - 1;
      for (let t = echo.due; t <= m.turn; t++)
        if (!reserved(t) && !strikeAt(t) && --remaining < 0) return false;
    } else if (live && m.turn + 2 <= m.cap && q.broken && q.used === q.broken && echoResult === void 0) return false;
    return true;
  }
  const maxHeroReflect = 1.25 + 1.25 + 0.75 + 0.22;
  function validArts(m) {
    var _a2, _b, _c, _d;
    const state = m.bossState, boss = singleRaid(m);
    for (const u of m.team) {
      const r = u.response;
      if (r !== void 0 && (!r || !ordered(m) || !m.turn || !boss || initiative(u.id) >= boss.speed || !Number.isFinite(r.guard) || r.guard < 0 || r.guard > 1 || !Number.isFinite(r.reflect) || r.reflect < 0 || r.reflect > (u.id < 0 ? maxHeroReflect : 3) || !num(r.thorns, u.id < 0 ? u.max : 0) || r.seal !== void 0 && r.seal !== true)) return false;
    }
    if (m.team[0].arts === void 0) return state === void 0 && m.team.every((u) => u.arts === void 0);
    if ((boss == null ? void 0 : boss.family) === "world") {
      if (!state || typeof state !== "object" || Array.isArray(state) || Object.keys(state).some((key) => key !== "silence" && key !== "howl" && key !== "initiative") || state.initiative !== void 0 && state.initiative !== true || state.silence !== void 0 && (m.target !== 3 || typeof state.silence !== "boolean") || state.howl !== void 0 && (m.target !== 8 || !num(state.howl, 2))) return false;
    } else if (!boss && state !== void 0) return false;
    const slots = (_d = (_c = (_b = (_a2 = m.magic) != null ? _a2 : m.archived) == null ? void 0 : _b.active) == null ? void 0 : _c.length) != null ? _d : 0;
    return m.team.every((u) => {
      const a = u.arts, hero = u.id === -1;
      if (!a || !vec(a.counts, hero ? 3 : 2, m.turn) || a.counts.reduce((n, v) => n + v, 0) > m.turn || !vec(a.cd, 2, hero ? 0 : 7) || a.cd[0] > 4) return false;
      if (hero) return a.favor === 0 && a.choice === 0 && a.ember === void 0 && a.counts.every((v, i) => !v || i < slots);
      if (a.ember !== void 0 && (!a.ember || !a.counts[1] || !num(a.ember.turns, 2, 1) || !num(a.ember.damage, Math.max(1, u.atk), 1))) return false;
      return num(a.favor, 1e3, 10) && num(a.choice, companionUnlock.length - 1) && (a.choice === 0 || a.favor >= companionUnlock[a.choice]);
    });
  }
  function validFight(m, b) {
    var _a2, _b, _c, _d, _e;
    const form = m == null ? void 0 : m.formation;
    const boss = singleRaid(m), hunt = (boss == null ? void 0 : boss.family) === "star", world2 = (boss == null ? void 0 : boss.family) === "world";
    const current = (m == null ? void 0 : m.rules) === raidFormat.rules;
    const currentWorld = world2 && (current || m.rules === 70 || m.rules === 74);
    if (current && !boss || currentWorld && !m.status && m.turn >= raidFormat.rounds) return false;
    if (form !== void 0 && (m.kind !== 0 || !num(form, 2) || !m.drill || m.difficulty !== 0 || m.target !== formations[form].boss)) return false;
    const cap = form !== void 0 ? formations[form].cap : hunt && m.cap === oldHuntRounds ? oldHuntRounds : currentWorld || current ? raidFormat.rounds : world2 ? 15 : 10;
    if (!m || !boss && form === void 0 && (!num(m.kind, 3, 1) || !num(m.target, m.kind === 3 ? last : 7)) || !num(m.status, 3) || !num(m.turn, m.cap) || m.cap !== cap || !num(m.when, b.day) || m.kind === 0 && !m.drill && m.when !== b.worldDay || m.kind === 3 && !b.people[m.target] || !num(m.max) || !m.max || !num(m.hp, m.max) || !num(m.earned, m.kind === 3 ? 6 : 4) || !num(m.event, 5) || !num(m.charge, 3) || !num(m.pair, links.length - 1, -2) || !num(m.art, 24, -1) || !num(m.artifact, 9, -1) || !Number.isFinite(m.pet) || m.pet < 0 || m.pet > 1e3 || !Array.isArray(m.team) || !m.team.length || m.team.length > raidFormat.max || ((_a2 = m.team[0]) == null ? void 0 : _a2.id) !== -1 || !num(m.focus, m.team.length - 1) || !Array.isArray(m.logs) || m.logs.length > 48 || m.logs.some((x) => typeof x !== "string" || x.length > 160)) return false;
    if (m.goldPill !== void 0 && m.goldPill !== true) return false;
    if (m.petRestored !== void 0 && (m.petRestored !== true || m.rules !== 64 || ((_b = m.moves) == null ? void 0 : _b.style) !== 4 || !((_c = m.magic) == null ? void 0 : _c.kit) || m.pet !== m.magic.kit.pet)) return false;
    if (m.teamDamage !== void 0 && (!boss || !num(m.teamDamage, 16 * m.max))) return false;
    if (m.bleed !== void 0 && (m.kind !== 0 || m.target !== 8 || !m.bleed || !num(m.bleed.slot, m.team.length - 1) || !num(m.bleed.turns, 2, 1))) return false;
    if (m.kind === 0 && m.target === 8 && (!m.magic || m.earned > 2)) return false;
    if (m.magic !== void 0) {
      const a = m.magic;
      if (boss) {
        if (m.team.length < raidFormat.min || m.teamDamage !== m.team.reduce((sum, u) => {
          var _a3;
          return sum + ((_a3 = u == null ? void 0 : u.dealt) != null ? _a3 : 0);
        }, 0)) return false;
        if (world2 && (m.difficulty !== trialLevel || typeof m.drill !== "boolean")) return false;
      } else if (m.rules !== 56 && m.rules !== 65) return false;
      if (!a || a.balance !== void 0 && !roundedArtsVersion(a.balance) || a.balance !== ((_d = a.kit) == null ? void 0 : _d.balance) || !num(a.sect, 4, -1) || !Array.isArray(a.active) || a.active.length > 3 || !a.active.every((i) => num(i, 24)) || !unique(a.active) || !vec(a.cd, 25, 10) || !vec(a.factors, 25, 1e5) || a.ember !== void 0 && (!a.ember || !num(a.ember.turns, 2, 1) || !num(a.ember.damage, 1e12, 1))) return false;
    }
    if (m.rules !== void 0 && (m.rules !== 56 && m.rules !== 64 && m.rules !== 65 && !currentWorld && !current || !m.magic)) return false;
    if (m.phoenix !== void 0 && m.phoenix !== true) return false;
    if ((m.rules === 65 || currentWorld || current) && !((_e = m.magic) == null ? void 0 : _e.kit)) return false;
    if (currentWorld || m.rules === 64 || m.rules === 65 && world2) {
      const q = m.moves;
      if (!world2 || !q || !num(q.reached, 2) || !num(q.used, q.reached) || q.used > m.turn || !num(q.broken, q.used)) return false;
      if (m.rules === 64 && (!num(q.style, 4, -1) || !Number.isFinite(q.potency) || q.potency < 0 || q.potency > (q.style === 0 ? 1.56 : q.style === 2 ? 0.096 : q.style === 3 ? 0.34 : 0))) return false;
    } else if (m.moves !== void 0) return false;
    if (m.peak !== void 0 && (!world2 || !num(m.peak, m.max))) return false;
    if (m.drill !== void 0 || m.difficulty !== void 0 || m.tally !== void 0) {
      if (m.kind !== 0 || typeof m.drill !== "boolean" || !num(m.difficulty, 2) || !m.tally || !num(m.tally.uses, m.turn) || !num(m.tally.damage) || !num(m.tally.blocked)) return false;
      if (form === void 0) {
        if (currentWorld) {
          if (m.max !== worldHP(m.target) || m.power !== (m.rules === 75 ? worldPower : v74WorldPower)(m.target)) return false;
        } else if (m.rules === 56 || m.rules === 64 || m.rules === 65) {
          const power = m.rules === 56 ? previousWorldPower(m.target) : m.rules === 64 ? v64WorldPower(m.target) : v65WorldPower(m.target);
          const hp = m.rules === 65 ? v65WorldHP(m.target) : previousWorldHP(m.target);
          if (m.max !== hp || m.power !== power) return false;
        } else if (m.max !== archivedHP(m)) return false;
      }
    }
    for (const k of ["combo", "auto", "first"]) if (typeof m[k] !== "boolean") return false;
    if (![m.power, m.shield, m.minions, m.poison, m.burn, m.phase, m.weaken, m.mastery, m.tactic, m.ward].every((n) => num(n))) return false;
    return m.team.every((u) => u && num(u.id, last, -1) && (u.id === -1 || b.people[u.id]) && num(u.hp, u.max) && num(u.max) && u.max > 0 && num(u.plan, 6) && num(u.role, 7) && typeof u.revived === "boolean" && [u.atk, u.def, u.skill, u.dealt, u.taken, u.healed, u.control, u.guard, u.frozen].every((n) => num(n))) && unique(m.team.map((u) => u.id)) && (hunt ? validHuntFight(m) && validHuntResult(m, b) : m.hunt === void 0 && m.huntPrize === void 0) && validLegend(m) && validOmens(m) && validOath(m) && validArts(m) && (!m.moves || validCharges(m, m.moves));
  }
  function validatePartners(b, clock) {
    const valid = (m) => num(m.wedding, clock) && typeof m.dual === "boolean" && num(m.home, 2) && num(m.pledge, 14) && num(m.decor) && num(m.petals);
    if (b.version === 1) {
      const old = b;
      const { wedding, dual, home, pledge, decor, petals } = old;
      const marriage2 = { id: b.partner, wedding, dual, home, pledge, decor, petals };
      if (b.partners !== void 0 || !valid(marriage2)) return false;
      b.partners = b.partner < 0 ? [] : [marriage2];
      for (const key of ["wedding", "dual", "home", "pledge", "decor", "petals"]) Reflect.deleteProperty(old, key);
      b.version = 2;
    }
    if (b.version !== 2 || !Array.isArray(b.partners) || b.partners.length > b.people.length) return false;
    const ids = /* @__PURE__ */ new Set();
    for (const m of b.partners) {
      if (!m || !num(m.id, b.people.length - 1) || ids.has(m.id) || !valid(m)) return false;
      const p = b.people[m.id];
      if (!(p == null ? void 0 : p.token) || !p.confess || m.id !== bambooId && p.chapter !== 8) return false;
      ids.add(m.id);
    }
    return ids.size ? ids.has(b.partner) : b.partner === -1;
  }
  function validate(s) {
    var _a2, _b, _c;
    const b = s.bonds;
    if (b === void 0) return true;
    if (Array.isArray(b == null ? void 0 : b.people) && Array.isArray(b.strategy) && b.people.length === 20 && b.strategy.length === 20) {
      b.people.push(null);
      b.strategy.push(0);
      if (Array.isArray(b.memories) && b.memories.length === totalLetters - 1) b.memories.push(0);
    }
    const book2 = b == null ? void 0 : b.towerBook;
    if (book2 !== void 0 && (s.paths.floor !== 81 || !book2 || !num(book2.week, week(b.day)) || !vec(book2.times, 3, 12) || !vec(book2.best, 3, 12) || !num(book2.flawless, 7) || !num(book2.allies, 2 ** roster.length - 1) || book2.best.some((v, i) => v > formations[i].cap || book2.times[i] > formations[i].cap || book2.times[i] && (!v || v > book2.times[i])))) return false;
    if (((_a2 = b == null ? void 0 : b.raid) == null ? void 0 : _a2.formation) !== void 0 && s.paths.floor !== 81) return false;
    if ((b == null ? void 0 : b.wolfBest) !== void 0 && !num(b.wolfBest, worldRounds, 1)) return false;
    if ((b == null ? void 0 : b.autoPlans) !== void 0 && !num(b.autoPlans, 3, 1)) return false;
    if ((b == null ? void 0 : b.worldLesson) !== void 0 && b.worldLesson !== true) return false;
    if ((b == null ? void 0 : b.worldUsed) !== void 0 && (b.worldDay < 0 || !num(b.worldUsed, worldLimit, 1))) return false;
    if ((b == null ? void 0 : b.seen) !== void 0 && (!b.seen || !num(b.seen.mail, b.serial) || !num(b.seen.letters, 2 ** totalLetters - 1) || !num(b.seen.arrivals, 2 ** roster.length - 1))) return false;
    if ((b == null ? void 0 : b.honors) !== void 0 && !vec(b.honors, 14, worldRounds)) return false;
    if (!b || !num(b.day, today(s.clock)) || !num(b.elapsed, timeSlice - 1) || !num(b.partner, roster.length - 1, -1) || !num(b.chosen, last, -1) || !num(b.flying, last) || !num(b.ascend, 2) || !num(b.joints, 8191) || !num(b.victories, 255) || ![b.worldDay, b.expDay, b.leagueDay].every((d) => num(d, b.day, -1)) || ![b.hours, b.serial, b.medals, b.shards, b.gear, b.leagueWins, b.visited, b.worldWins].every((n) => num(n)) || !num(b.heroArt, b.ascend === 2 ? 6 : 5) || typeof b.heroRelic !== "boolean" || !vec(b.gifts, 12) || !vec(b.strategy, roster.length, 6) || !Array.isArray(b.people) || b.people.length !== roster.length || !Array.isArray(b.party) || b.party.length > 4 || !unique(b.party) || b.party.some((i) => !num(i, last) || !b.people[i]) || !validHunts(s, b) || !validWall(s, b) || !validatePartners(b, s.clock) || b.ascend && !b.people[b.flying]) return false;
    if (b.ores === void 0) b.ores = worldIds.map((id) => bit(b.victories, victoryId(id)) ? firstOre : 0);
    if (!vec(b.ores, worldIds.length)) return false;
    if (b.people[bambooId] && !s.clears[0] || b.bambooPending !== void 0 && (b.bambooPending !== true || !b.people[bambooId] || marriage(b, bambooId))) return false;
    for (const [id, p] of b.people.entries()) {
      if (p === null) continue;
      if ((p == null ? void 0 : p.arrival) !== void 0) {
        const scene = meetingFor(id);
        if (!scene || id === bambooId || !s.clears[scene.zone] || p.arrival !== pendingArrival && p.arrival !== archivedArrival) return false;
      }
      if (p && p.sent === void 0) p.sent = 0;
      if (!check(p) || !Object.keys(contact(s, 0)).every((key) => Object.hasOwnProperty.call(p, key)) || !num(p.lv, 80) || !num(p.chapter, 8) || !num(p.points, 1e3, 10) || !num(p.mood, 3) || !num(p.where, 7) || !num(p.need, 2) || !num(p.side, 7) || !num(p.hidden, 3) || !num(p.skill, 10, 1) || !num(p.gear, 10) || !num(p.style, 2) || p.choice !== void 0 && !num(p.choice, companionUnlock.length - 1) || typeof p.confess !== "boolean" || typeof p.token !== "boolean") return false;
    }
    if (b.memories !== void 0 && (!vec(b.memories, totalLetters, 5) || b.memories.some((state, i) => state && !b.people[author(i)]))) return false;
    const valid = Array.isArray(b.mail) && b.mail.length <= 40 && b.mail.every((m) => m && num(m.from, last) && b.people[m.from] && num(m.kind, 9) && num(m.id, b.serial) && num(m.gift, 11) && num(m.stamp) && typeof m.claimed === "boolean" && (m.visited === void 0 || m.kind === 2 && m.visited === true)) && unique(b.mail.map((m) => m.id)) && (b.raid === null || validFight(b.raid, b));
    const raid = b.raid;
    if (valid && raid && !raid.status && ((_c = (_b = raid.legend) == null ? void 0 : _b.omens) == null ? void 0 : _c.version) === 133 && raid.legend.omens.records.some((r) => r.broken && r.round === raid.turn)) {
      const prefix = "第 " + raid.turn + " 轮 · ";
      raid.logs = raid.logs.map((l) => l.startsWith(prefix) && l.includes("破招成功") ? l.replace(" · 下轮首领承伤 +20%", " · 免除本次追加重击") : l);
    }
    if (valid && (raid == null ? void 0 : raid.oath) && !raid.status) {
      if (!raid.oath.phase && raid.hp * 2 > raid.max) raid.legend.half = 0;
      if (raid.oath.phase === 1) raid.logs = raid.logs.filter((l) => !l.includes(" · 速攻 · "));
      delete raid.oath;
    }
    return valid;
  }
  function reconcile(s, used, count = 1) {
    var _a2;
    if (!num(used, bossDay(s)) || !num(count, worldLimit, 1)) return;
    const b = bonds(s);
    if (used < b.worldDay || used === b.worldDay && count <= worldCount(b)) return;
    if (used > b.day) tick(s, 0);
    if (((_a2 = b.raid) == null ? void 0 : _a2.kind) === 0 && !b.raid.drill) b.raid = null;
    b.worldDay = used;
    b.worldUsed = count;
  }
  const trainingPrices = Object.freeze([3, 5, 8, 12, 18, 25, 35, 50, 70]);
  const skillPrice = (skill) => {
    var _a2;
    return (_a2 = trainingPrices[skill - 1]) != null ? _a2 : 0;
  };
  const levelPrice = (lv) => {
    var _a2;
    return lv >= 80 ? 0 : (_a2 = trainingPrices[Math.floor(lv / 9)]) != null ? _a2 : 0;
  };
  function spend(s, k, i) {
    const b = bonds(s), p = b.people[i];
    if (k === 0 && p) {
      const cost = skillPrice(p.skill);
      if (!cost || b.shards < cost) return false;
      b.shards -= cost;
      p.skill++;
      return true;
    }
    if (k === 1 && p) {
      const cost = levelPrice(p.lv);
      if (!cost || b.medals < cost) return false;
      b.medals -= cost;
      p.lv++;
      p.need = 0;
      return true;
    }
    if (k === 2 && b.medals >= 2 && gifts[i]) {
      b.medals -= 2;
      b.gifts[i]++;
      return true;
    }
    if (k === 5 && p && b.medals >= 6 && !p.style) {
      b.medals -= 6;
      p.style = 1;
      return true;
    }
    return false;
  }
  function giftEquipment(p, q) {
    return { gear: Math.min(10, p.gear + (q >= 3 ? 2 : 1)), points: p.points + change(p, 10) };
  }
  function equip(s, i, id, available2) {
    const p = bonds(s).people[i], item = s.bag.find((o) => o.id === id);
    if (!p || p.points < 200 || p.gear >= 10 || bit(p.acts, 12) || !item || item.locked || item.forge || item.q >= 5 || !available2.some((x) => x.id === id)) return false;
    Object.assign(p, giftEquipment(p, item.q));
    s.bag.splice(s.bag.indexOf(item), 1);
    p.acts |= 1 << 12;
    return true;
  }
  Object.assign(globalThis, { YunBonds: {
    ...Duo,
    ...R,
    ...M,
    ...C,
    ...P,
    ...Wall,
    ...Letters,
    stories,
    interludes,
    validate,
    reconcile,
    trainingPrices,
    skillPrice,
    levelPrice,
    spend,
    equip,
    giftEquipment,
    bossPlanReason,
    breakIntro,
    breakLive,
    breakReport,
    breakSummary,
    fixedSpecial,
    trials,
    signatureBreak,
    modernBreak,
    specialText,
    effectText,
    guardTactic,
    companionInfo,
    companionEffect,
    bossGuide,
    bossTell,
    halfGuide,
    halfMove
  } });
  exports.equip = equip;
  exports.giftEquipment = giftEquipment;
  exports.reconcile = reconcile;
  exports.spend = spend;
  Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
  return exports;
})({});
