/* 十境同游 · 道友行记。Only the shared real-time clock advances an expedition.
   Numbers in the save refer to stable IDs, never to rendered prose or HTML. */
(function(root){
'use strict';
const hour=3600000, slot=4*hour, day=24*hour;
const owners='沈清霜 顾长歌 苏晚棠 江蓠 叶红绫 秦岳 洛凝月 谢听澜 姬如焰 陆离 白九璃 宁无心 花知意 云梦瑶 慕容雪 墨无涯 萧无尘 司命 敖玄 林凡 许青筠'.split(' ');
const zones='青竹林 寒月洞 赤焰谷 幽冥渊 凌霄殿 天外天 大荒泽 葬星海 青丘天宫 太初雷狱'.split(' ');
const schools='剑势 合鸣 守护 回春 焰毒 背水 御灵 破阵'.split(' ');
const awakens='万剑同归 日月交辉 万竹同荫 春归 赤焰长明 孤城灯火 万灵来朝 开天'.split(' ');
const stages='残器 显形 见锋 识主 择道 觉醒'.split(' ');
const wishes=[
  ['霜华断剑',0,7,4,'辨相','比对断剑与阶痕','留拓影','补残字','旧剑合锋，一线开云。'],
  ['醉灯长剑',1,0,5,'引路','听风中锣点','敲一声开场','挂上戏旗','双剑在灯下谢幕。'],
  ['百脉兰针',3,2,0,'守候','找到醒来的孩子','种下药草','开药圃','银针连起一朵兰花。'],
  ['两仪青藤鼎',4,3,2,'辨相','以两种炉灰验方','留证','替旧人申冤','青藤破鼎，一枯一荣。'],
  ['飞虹双环',2,5,6,'分路','两岸都在等第一块桥板','接起断索','请两岸合铺桥板','双环牵绫横跨水面。'],
  ['山门镇关盾',2,7,4,'守候','点一遍旧名','给末位补牌','为末位留座','铜牌逐块拼成城门。'],
  ['冰河鸣钟',7,2,1,'观天','冰心铃沉入潭底','静候','吹笛应答','冰裂之下浮现巨钟。'],
  ['百川阵图',2,3,9,'分路','两只纸舟分流','标出浅滩','标出听铃处','水路在阵中逐条点亮。'],
  ['赤霄凤羽',4,5,2,'拾遗','炭火只剩一捧','分入各家灶下','留作村口一炉','余烬成凤，归入扇面。'],
  ['太初造化锤',7,0,9,'拾遗','把铸剑的铜熔成风铃','挂在山口','系上行囊','一锤落下，万铃齐震。'],
  ['九尾琉璃珠',6,7,8,'引路','辨出第十盏灯','装作迷路','去接人','九道狐影点亮渡口。'],
  ['百魂幽灯',5,3,3,'辨相','灯背拓出旧名','留在渡口','送回旧宅','雨丝倒挂，灯上浮名。'],
  ['万金如意算盘',2,1,8,'拾遗','查清灯油钱','旧账落笔','新账开篇','缺角补齐，楼阁浮金。'],
  ['太虚回梦简',3,5,5,'观天','写给明日的自己','寄回仙府','留在云阶','梦境合拢，玉简生字。'],
  ['梅影分光剑',1,0,1,'守候','冰窗边有人温书','补上梅枝','替学童点灯','一剑分出七枝寒梅。'],
  ['孤城黑玉棋',5,7,3,'辨相','棋盘下藏着旧地图','复盘当夜的一手','循暗道寻脚印','孤城拔地，旧旗重开。'],
  ['渡风青竹笛',6,3,7,'引路','新船工把船摇出了港','追一缕笛声','教他一段摆渡调','万片竹叶聚成渡舟。'],
  ['缺月星盘',1,2,7,'观天','归船靠岸时余下一枚铜钱','补一盏舷灯','替下位渡客垫船钱','缺齿归位，星河旋转。'],
  ['归墟逆鳞戟',7,5,6,'分路','潮客又回来喝茶','留第三把椅子','顺水送茶','退潮成龙，逆鳞披甲。'],
  ['五谷穗杖',0,6,0,'守候','掌心只余半穗稻','留给小兽','种在兽道两旁','稻浪铺满金色梯田。'],
  ['青篁引路铃',2,3,0,'引路','发现第八个结','架一座低桥','编一只竹篓','三短一长，竹海引路。']
].map(([name,a,b,zone,skill,wish,x,y,fx])=>({name,branches:[a,b],zone,skill,wish,choices:[x,y],fx}));
const directions=['闭关苦修','四方寻宝','游历天下','挑战强敌','寻访机缘'];
const letterNames=['不带密函','静室函','百工函','故友函','探敌函','岔路函'];
const letterTips=['第八站照常二选一。','第八站保留一张回春系候选。','第八站指定神兵分支的一张普通机缘。未择道时取主系。','第八站休整由两人各回 20% 提至 40%。','出发前预览第七站险情与第八站两张候选。','出发前查看同境另一张地图，择一启程。'];
const pairNotes=[
  [0,1,'那道拓下的剑影，今晚被我排进了戏里。','木剑上的一笔，竟和旧师门的剑痕吻合。'],
  [6,8,'炉灰里压着一片雪。原来冰心铃的余响，也能走到赤焰谷。','那捧微火在冰下照出了一整条回家的路。'],
  [19,12,'灯油钱已经付过了，掌柜说用一袋新稻抵的。','稻穗边挂着块小木牌，上面写着「来年也给过路人留半穗」。']
];
let G,questionBank;
const bank=()=>questionBank||root.YunQuestions;
const init=g=>{G=g};
const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;
const known=(s,i)=>valid(i,owners.length)&&!!s.bonds?.people?.[i];
const met=s=>owners.map((_,i)=>i).filter(i=>known(s,i));
const hurt=(s,i)=>s.bonds.people[i].need===2;
const blank=()=>({queue:[],cursor:0,elapsed:0,time:0,total:0,whole:false,week:false,people:[],seals:0,authors:[],notes:[],links:[],attempts:[]});
const blankPerson=()=>({step:0,count:0,dir:0,active:0,proof:false,miss:0,seen:0,replies:0,done:0,line:0});
function read(s){return s.duo?.training}
function data(s){
  const d=s.duo||(s.duo={});
  return d.training||(d.training=blank());
}
function record(b,i){return b.people[i]||(b.people[i]=blankPerson())}
function letters(s){
  const mask=read(s)?.seals||0;
  return [1,2,3,4,5].filter(k=>mask&(1<<k));
}
function weapon(s,i){
  if(!valid(i,wishes.length))return null;
  const item=wishes[i],p=read(s)?.people?.[i],gear=s.bonds?.people?.[i]?.gear||0;
  const stage=gear<1?0:gear<3?1:gear<5||!p?.count?2:gear<7||!p.wish?3:gear<10||!p.win?4:5;
  return {...item,gear,stage,branch:stage>=4?item.branches[p.line===1?1:0]:-1};
}
function complete(s,i,kind){
  if(!known(s,i)||!['wish','win'].includes(kind))return false;
  const b=data(s),p=record(b,i);
  if(p[kind])return false;
  p[kind]=true;
  if(kind==='wish')pairNotes.forEach(([x,y],j)=>{
    if((i===x&&b.people[y]?.wish)||(i===y&&b.people[x]?.wish))b.links.push(j*2+Number(i===x));
  });
  return true;
}
// This RNG has its own persisted stream. Viewing a letter or switching tabs
// never advances it and a replay worker draws exactly the same encounters.
function roll(s,b){
  b.seed=(Math.imul(1664525,b.seed??s.created??1)+1013904223)>>>0;
  return b.seed/4294967296;
}
const events=[
 ['纸上春秋','我把翻旧的那页功法铺在灯下，发现页角还有一朵小花。','替它补一笔','让它留白','花下多了两笔小小的署名。','留白处正好映出窗外的新月。'],
 ['无字铸谱','旧谱只剩一道压痕。墨擦上去，也许能认出兵器前主的印。','印在封底','拓成书签','旧印守住了书里最后一页。','从此翻到哪儿，旧人就跟到哪儿。'],
 ['桥头茶约','两封信约在同一日喝茶，一封说去东岸，一封说去西岸。','约在桥心','各带半壶','桥上多了一张能坐三人的小凳。','两壶倒在一起，倒像又回到了山里。'],
 ['灯下复盘','我把战局摆在棋盘上。若让前位少挨一招，后位该何时出手？','借盾挡下','留一手抢攻','把盾往前挪了半格，棋子都还站着。','这次我把最好的那步棋留到了过河以后。'],
 ['一页旧图','图上有条被擦掉的岔道，尽头只画着一双脚印。','圈出岔口','描深脚印','有人在圈边添了一座小小的茶棚。','脚印往回走，正好停在我们门口。'],
 ['雨后石阶','一场大雨冲开了石缝，里面藏着一枚被人磨平的旧钱。','留给过路人','压在石阶下','天亮后，铜钱换成了一小捆干柴。','后来下了好些场雨，那一级石阶再也不晃了。'],
 ['隔岸传声','我在灯背听见三短一长，和青筠教你的引路铃一个调子。','回一声平安','请她敲灯柄','远处有盏灯跟着晃了晃。','铜柄一响，岸边的雾慢慢散开。'],
 ['灯油已付','前日查过的那本账上，灯油钱被人悄悄抹掉了。','去找付钱的人','留给下一位渡客','掌柜从账页里抖出一颗谷粒。','夜里，最后一盏灯又亮了起来。'],
 ['妖王来信','旧日出师的故人递来拜帖，问能不能带两个小徒弟来旁听。','聊聊切磋','请它讲课','它在信里画了一张空擂台，等你添上招式。','两名小徒弟坐得笔直，连尾巴都收了起来。']
];
function encounter(s,b,p,i,reading){
  const pool=[p.active];
  if(!reading){
    pool.push(5);
    if(i===11&&b.people[20]?.wish)pool.push(6);
    if(i===12&&p.wish)pool.push(7);
  }
  if(s.wild?.book?.some(v=>v.ending==='开山立派'&&v.wins>=6))pool.push(8);
  const unseen=pool.filter(k=>!(p.seen&(1<<k)));
  if(!unseen.length)return -1;
  if(p.miss<4&&roll(s,b)>=.2){p.miss++;return -1}
  const k=unseen[Math.floor(roll(s,b)*unseen.length)];
  p.miss=0;p.seen|=1<<k;
  return k;
}
function waitLeft(b,p,time=b.time){
  return p?.since===undefined?0:Math.max(0,(b.week?7:1)*day-(time-p.since));
}
function next(s,b,time=b.time){
  const free=i=>known(s,i)&&s.duo?.follower!==i;
  const healthy=b.queue.some(i=>free(i)&&!hurt(s,i));
  for(let k=0;k<b.queue.length;k++){
    const i=b.queue[(b.cursor+k)%b.queue.length];
    if(free(i)&&(!healthy||!hurt(s,i)||!waitLeft(b,b.people[i],time)))return i;
  }
  return -1;
}
function station(s,b,i){
  const p=record(b,i),reading=hurt(s,i);
  if(!p.step)p.active=p.dir;
  let step=p.step+1,event=-1;
  if(step===3&&reading&&!p.proof){
    p.proof=true;
    step=0;
  }else if(step===3){
    p.count++;b.total++;p.done|=1<<p.active;b.seals|=1<<(p.active+1);
    if(b.total%5===0)illustrate(s,b,i);
    p.step=0;p.proof=false;
  }else{
    if(step===2)event=encounter(s,b,p,i,reading);
    p.step=step;
  }
  const other=p.active===2?met(s).filter(j=>j!==i):[];
  const guest=other.length?other[(p.count-Number(step===3))%other.length]:-1;
  b.notes.unshift([i,p.active,step,s.bonds.people[i].need,event,guest,s.bonds.people[i].lv]);
  if(b.notes.length>12)b.notes.pop();
  b.cursor=(b.queue.indexOf(i)+Number(!b.whole||step===3))%b.queue.length;
}
function tick(s,ms){
  const b=read(s);
  if(!b?.queue?.length||!(ms>0)||!Number.isFinite(ms)||!(b.elapsed>=0&&b.elapsed<slot))return;
  ms=Math.min(ms,day);
  // Injury is assigned by the existing companion clock first. A prior wound
  // with no date (old save or newly added companion) can read immediately.
  const effective=b.queue.some(i=>known(s,i)&&s.duo.follower!==i);
  for(const i of b.queue){
    if(!known(s,i))continue;
    const p=record(b,i);
    if(!hurt(s,i))delete p.since;
    else if(p.since===undefined)p.since=p.healthy?b.time+(effective?ms:0):b.time-7*day;
    p.healthy=!hurt(s,i);
  }
  if(!effective)return;
  while(ms>0){
    const advance=Math.min(ms,slot-b.elapsed);
    b.elapsed+=advance;b.time+=advance;ms-=advance;
    if(b.elapsed>=slot){
      const i=next(s,b);b.elapsed=0;
      if(i!==-1)station(s,b,i);
    }
  }
}
function validate(s){
  const b=read(s);
  if(b===undefined)return true;
  const count=n=>Number.isSafeInteger(n)&&n>=0;
  const list=(x,n)=>Array.isArray(x)&&x.length<=n;
  const flag=x=>x===undefined||typeof x==='boolean';
  if(!b||!list(b.queue,3)||new Set(b.queue).size!==b.queue.length||!b.queue.every(i=>known(s,i))||
     !valid(b.cursor,b.queue.length||1)||!Number.isFinite(b.elapsed)||b.elapsed<0||b.elapsed>=slot||
     !Number.isFinite(b.time)||b.time<0||!count(b.total)||!valid(b.seals,64)||!flag(b.whole)||!flag(b.week)||
     (b.seed!==undefined&&!valid(b.seed,4294967296))||!list(b.people,21)||!list(b.notes,12)||
     !list(b.authors,80)||!list(b.attempts,80)||!list(b.links,3)||!b.links.every(n=>valid(n,6))||
     !b.authors.every(i=>known(s,i))||!b.attempts.every(v=>v==null||valid(v,4))||
     b.authors.length!==Math.min(80,Math.floor(b.total/5))||!b.queue.every(i=>b.people[i]))return false;
  if(b.extra!==undefined&&(!list(b.extra,80)||!b.extra.every((n,t)=>n==null||valid(n,limits[t]))))return false;
  if(b.prompt!==undefined&&!valid(b.prompt,b.authors.length))return false;
  if(b.hung!==undefined&&(!valid(b.hung,20)||(b.hung+1)*4>b.authors.length))return false;
  if(b.portrait!==undefined&&(!known(s,b.portrait)||!(b.people[b.portrait]?.count>=30)))return false;
  let sum=0,marks=0;
  for(let i=0;i<b.people.length;i++){
    const p=b.people[i];
    if(p==null)continue;
    if(!known(s,i)||!count(p.count)||!valid(p.step,3)||!valid(p.dir,5)||!valid(p.active,5)||
      !valid(p.done,32)||!valid(p.miss,5)||!valid(p.seen,1<<events.length)||!valid(p.replies,1<<(events.length*2))||
      !valid(p.line,2)||![p.wish,p.win,p.healthy,p.proof].every(flag)||(p.proof&&p.step!==2)||
      (p.since!==undefined&&(!Number.isFinite(p.since)||p.since>b.time||p.since< -7*day)))return false;
    sum+=p.count;marks|=p.done<<1;
  }
  return sum===b.total&&marks===b.seals&&b.notes.every(v=>Array.isArray(v)&&v.length===7&&known(s,v[0])&&
    valid(v[1],5)&&valid(v[2],4)&&valid(v[3],3)&&valid(v[4]+1,events.length+1)&&
    (v[5]===-1||known(s,v[5]))&&valid(v[6],81));
}
function toggle(s,i){
  if(!known(s,i))return false;
  const b=data(s),old=b.queue.indexOf(i);
  if(old>=0){
    b.queue.splice(old,1);
    if(old<b.cursor)b.cursor--;
    if(b.cursor>=b.queue.length)b.cursor=0;
    return true;
  }
  if(b.queue.length>=3)return false;
  const p=record(b,i);
  p.healthy=!hurt(s,i);
  if(p.healthy)delete p.since;
  else if(p.since===undefined)p.since=b.time-7*day;
  b.queue.push(i);
  return true;
}
function setDirection(s,i,d){
  if(!known(s,i)||!valid(d,5))return false;
  record(data(s),i).dir=d;return true;
}
function choose(s,i,line){
  if(!known(s,i)||!valid(line,2)||weapon(s,i).stage<4)return false;
  record(data(s),i).line=line;return true;
}
const theme=[[0,2],[1,3],[4,6],[5,7]];
const chapters=['剑与盾','合拍与回春','余烬与灵兽','背水与破阵'];
const picture=k=>zones[Math.floor(k/2)]+' · '+(k%2?'险滩':'浅滩');
function opened(s,z){
  const g=G||root.Yun;
  return z===0||!!s.clears?.[z]||!!(g?.zones?.[z]&&s.lv>=g.zones[z].lv&&s.clears?.[z-1]);
}
function illustrated(s,b){
  return b.authors.filter((_,t)=>opened(s,Math.floor(t/8))).length;
}
// Only this 80-entry count table is needed in the settlement worker. If
// another map is still closed, keep its signature and offer a new sample
// from the least-seen unlocked topic. Opening a map never takes samples away.
const limits=[33,22,21,48,45,24,37,59,36,42,42,45,52,40,57,71,37,32,44,35,42,34,45,40,23,14,19,26,24,23,25,25,21,16,29,42,27,32,34,43,18,38,13,18,29,34,21,26,15,11,13,19,25,15,16,17,22,29,22,33,28,20,27,31,23,39,37,33,23,33,40,23,14,15,19,34,16,18,24,25];
function illustrate(s,b,i){
  const t=b.authors.length;
  if(t<80){
    b.authors.push(i);
    if(opened(s,t>>3)){b.prompt=t;return}
  }
  const extra=b.extra||(b.extra=[]);
  let choice=-1,min=Infinity;
  for(let k=0;k<b.authors.length;k++){
    if(!opened(s,k>>3))continue;
    const n=extra[k]||0;
    if(n+1<limits[k]&&n<min){choice=k;min=n}
  }
  if(choice>=0){extra[choice]=min+1;b.prompt=choice}
}
function samples(b,t){
  if(!valid(t,b.authors.length))return 0;
  return Math.min(1+(b.extra?.[t]||0),bank()?.count(t)||0);
}
const selected=(b,drawn)=>valid(current,drawn)?current:valid(b.prompt,drawn)?b.prompt:drawn-1;
const cardNames='· 剑心通明 先声夺人 三叠浪 断流 并肩 一唱一和 剑出同门 余音 同生共死 碎盾回击 结阵 留一线 甘露 分泉 雨歇 草木回青 余烬 万毒归宗 双生藤 借火 背水一战 浴火重生 临危不退 破釜 灵兽共鸣 护主 衔药 逐影 裂甲 破阵追击 听雷 以守为攻'.split(' ');
const cautions=[
  '到第二轮末，两个人都要用过普攻，否则猿王会多一面盾。','两道镜盾先后升起。抢掉第一面，也要留好破第二面的招。',
  '第四、第八轮各查一次毒火，第三轮的爆发挡不住下轮回血。','留意第三轮被标记者，第四至六轮要让他真正回到气血。',
  '第二轮仍有盾，后位最容易被追击。','第三、四轮能不能同轮施法，关系到随后三轮的减伤。',
  '第三轮须二人接浪。第六轮再看毒火能不能留下。','第二、五轮挨打后能不能留盾，会改变第七轮的追击。',
  '第三轮双施法，或灵宠已经协战并留有余盾，都能免去敌盾。','第三、六、九轮有雷劫，上一轮若双施法就能少受些伤。'
];
const eta=ms=>{
  const m=Math.ceil(ms/60000);
  return (m>=60?Math.floor(m/60)+' 小时':'')+(m%60?m%60+' 分钟':'')||'即刻';
};
const noteText=([i,d,t,need,k,guest,lv])=>{
  const w=wishes[i];
  if(!t)return '纸上还留着两处墨点。我再花一站校卷，下回就能寄出了。';
  if(t===3)return '已寄回'+letterNames[d+1]+'。'+(need===2?'伤势未愈，下一卷我仍可卧读。':letterTips[d+1]);
  if(t===2&&k>=0)return events[k][1];
  const person=guest>=0?owners[guest]:'故友';
  if(need===2)return [
    ['我把功法摊在榻前，重读了从前最怕的那页。','睡前凭记忆又演了一遍招，漏了一式，已经补上。'],
    ['手边旧铸谱上，认出了'+w.name+'的轮廓。','匣底那行小字，我拿窗纸拓下来了。'],
    ['写信问'+person+'，旧渡口的茶棚还在不在。','信纸里夹了两片茶叶，泡开才看清小小的字。'],
    ['伤没好，先把上次的招式画在纸上。','棋子代我守住桥头。我又试了一遍出招的顺序。'],
    ['我把旧地图铺在榻前。','两条水路都标好了，待伤好再走走。']
  ][d][t-1];
  if(d===3&&need===1)return '眼下境界有碍，我在远处把敌招次序记了下来。';
  return [
    [lv>=80?'境界已满，我来试招。':need===1?'遇上瓶颈，我先梳理心法。':'在松下找到了适合练功的清静处。','原先总是少一口气的那一招，今夜又演了三回。'],
    ['在'+zones[w.zone]+'的旧图里，看到了'+w.name+'的刻记。','找到了当年刻字的旧匣。上面写着「'+w.wish+'」。'],
    ['我去找'+person+'喝茶，问了旧渡口的事。','一个说该走浅滩，一个想去险滩。改日一起走吧。'],
    ['我记下了'+zones[w.zone]+'的险招。',cautions[w.zone]],
    ['小渡旁有两排脚印，一排深，一排浅。','我把两条路都描在了纸上，连水浅处也圈出来了。']
  ][d][t-1];
};
const tabs=['轮值','神兵','来信','绘卷'];
let tab=0,focusId=-1,editor=-1,current=-1,variant=0,answer=0,scope;
function session(s){
  if(scope===s)return;
  scope=s;tab=0;focusId=editor=current=-1;variant=answer=0;
}
function focus(s,i){
  session(s);
  if(!valid(i,owners.length))return false;
  tab=1;focusId=i;return true;
}
function status(s,b,i){
  if(s.duo?.follower===i)return '随行中 · 暂停';
  if(!hurt(s,i))return s.bonds.people[i].need===1?'瓶颈 · 试敌改观招':'可独行';
  const p=b.people[i],left=waitLeft(b,p);
  if(left&&b.queue.some(j=>known(s,j)&&j!==s.duo?.follower&&!hurt(s,j)))return '负伤 · 替班余 '+eta(left);
  return '负伤 · '+(p?.proof?'下站交卷':p?.step===2?'下站校卷':'仙府卧读');
}
const drawer=(key,name,body)=>'<details class="duoFold duoMore" data-fold="training-'+key+'"><summary>'+name+'</summary><div>'+body+'</div></details>';
// Preview and execution use the same eligible roster. Never replace a player pick.
function vacancies(s,b){
  return met(s).filter(i=>!b.queue.includes(i)&&i!==s.duo?.follower)
    .sort((i,j)=>Number(hurt(s,i))-Number(hurt(s,j))||s.bonds.people[j].points-s.bonds.people[i].points)
    .slice(0,3-b.queue.length);
}
function schedule(s,b,c){
  const {act,card,heading,bar,tip,row,tray,thumb}=c,all=met(s),first=next(s,b);
  const extra=vacancies(s,b),ready=b.queue.length<3;
  const lead=first<0?(b.queue.length?'随行中 · 暂停轮值':'安排独立历练'):'下一站 · '+owners[first];
  let html=card(heading(lead,'<b>'+b.total+' 卷</b>')+
    (first<0?'':bar(b.elapsed/slot*100)+tip('还需 '+eta(slot-b.elapsed)+' · '+status(s,b,first)))+
    b.queue.map(i=>{
      const p=b.people[i],d=p.step?p.active:p.dir;
      const work=i===s.duo?.follower?'随行暂停':(hurt(s,i)?'负伤 · ':'')+directions[d];
      const line=work+' · '+p.step+'/3 站 · '+p.count+' 卷';
      return row(thumb(i)+owners[i],line+(p.step&&p.dir!==p.active?'<br>下趟 · '+directions[p.dir]:''),
        act('edit',editor===i?'收起':'调整',i,editor===i?'sel':''))+
        (editor===i?heading(p.step?'下趟去处':'本趟去处')+
          tray(directions.map((x,d)=>act('direction',x,d,d===p.dir?'sel':'')).join(''))+
          tip(letterNames[p.dir+1]+' · '+letterTips[p.dir+1])+
          tray(act('first','下站优先',i,'',b.queue.length===1)+act('weapon','看神兵',i)+act('remove','撤下',i,'warn')):'');
    }).join('')+
    (!b.queue.length?tip('最多三人轮流走，每四小时一站。每人走满三站，寄回一封密函。'):'')+
    (extra.length?row(extra.map(i=>owners[i]).join('、'),b.queue.length?'只补空位，保留现有安排':'优先安排健康、好感高的道友',
      act('fill',b.queue.length?'补齐空位':'一键安排',0,'main')):'')+
    (!all.length?tip('先去仙缘结识一位道友。首通青竹林可救下许青筠。'):''));
  if(ready&&all.some(i=>!b.queue.includes(i)))html+=drawer('add','手动添加 · '+b.queue.length+' / 3',
    tray(all.filter(i=>!b.queue.includes(i)).map(i=>act('add',owners[i]+(s.duo?.follower===i?' · 随行暂停':''),i)).join('')));
  if(b.notes.length){
    const n=b.notes[0];
    html+=card(row(thumb(n[0])+owners[n[0]]+' · '+(n[2]===3?'成卷':n[2]?'第 '+n[2]+' 站':'校卷'),noteText(n),act('tab','读信',2)));
  }
  return html+drawer('rules','轮值设置 · '+(b.whole?'整趟轮换':'逐站轮换'),
    tray(act('mode','逐站轮换',0,b.whole?'':'sel')+act('mode','整趟轮换',1,b.whole?'sel':''))+
    tray(act('wait','替班一天',0,b.week?'':'sel')+act('wait','等七日再卧读',1,b.week?'sel':''))+
    tip('有人新伤，健康道友先替班 '+(b.week?168:24)+' 个有效小时。无人可替时立即卧读。带伤交卷前多用一站校卷，每卷只校一次。')+
    tip('离线每次最多 24 小时。随行时暂停独行，撤下保留本人进度。无需消耗丹药，也不会自动疗伤。'));
}
function arms(s,b,c){
  const {act,card,heading,bar,tip,row,tray,thumb}=c;
  const i=focusId>=0?focusId:b.queue[0]??met(s)[0]??20;
  const w=weapon(s,i),p=b.people[i]||blankPerson(),metNow=known(s,i);
  const lines=w.branches.map((f,j)=>act('branch',schools[f]+' · '+awakens[f],i*2+j,w.branch===f?'sel':'',w.stage<4)).join('');
  const finished=directions.filter((_,k)=>p.done&(1<<k));
  const evidence=[
    [w.gear>=1,'装备 1 级'],[w.gear>=3,'装备 3 级'],
    [w.gear>=5&&p.count,'装备 5 级 · '+(p.count?'来历已记':'本人独行成卷')],
    [w.gear>=7&&p.wish,'装备 7 级 · '+(p.wish?'心愿已了':'完成个人心愿')],
    [w.gear>=10&&p.win,'装备 10 级 · '+(p.win?'远征已胜':'与本人通关十站正式远征')]
  ];
  const milestone=[10,30,60].map((n,k)=>(p.count>=n?'已得':'满 '+n+' 卷')+' · '+['亲笔署名','仙府留影','神兵陈列光效'][k]);
  const y=thumb(i);
  const catalog=drawer('weapons','选择道友 · '+owners[i],tray(owners.map((name,j)=>act('weapon',name,j,i===j?'sel':known(s,j)?'':'soft')).join('')));
  const nextStage=evidence[w.stage];
  return catalog+card(row(y+owners[i]+' · '+w.name,(metNow?'装备 '+w.gear+' 级 · '+p.count+' 卷':'尚未结识 · 神兵预览')+'<br>'+w.fx,'<b>'+stages[w.stage]+'</b>')+
    bar(w.stage*20)+
    (nextStage?tip('下一阶 · '+stages[w.stage+1]+'　'+nextStage[1]):'')+
    (w.stage>=4?tray(lines):'')+
    (metNow?tray(act('atlas','查看心愿',i)+act('preset','同行远征',i)):'')+
    tip(zones[w.zone]+' · '+w.skill+'　'+w.wish+'，'+w.choices.join('或')+'。'))+
    drawer('stages','神兵事迹 · '+w.stage+' / 5 阶',
      tip('四阶可免费择道，第二站保留一张分支候选。五阶可在第九站换入同系觉醒。')+(w.stage<4?tray(lines):'')+
      evidence.map(([ok,text],j)=>row((ok?'✓ ':'')+stages[j+1],text)).join('')+
      tip('沿用仙缘赠装，好感 200 后每天每人可收一件。凡、良、珍升 1 级，玄、仙升 2 级，最高 10 级。赠出会消耗装备。'))+
    (metNow?drawer('story','个人行记 · '+finished.length+' / 5 路',
      tip(finished.join(' · ')||'独立历练成卷后，在这里记下来历。')+
      (finished.length>=3?tip('「我也有办法。若在'+zones[w.zone]+'问不到路，不如先去'+w.choices[0]+'。」'):'')+
      (finished.length===5?tip('五路皆通 · '+owners[i]+'在仙府展卷，为你指认旧路。'):'')+
      tip(milestone.join('<br>'))+
      (p.count>=10?'<p style="font:italic 1.1rem var(--serif);text-align:right;color:#973e2d">'+owners[i]+'　亲笔</p>':'')+
      (p.count>=30?tray(act('portrait',b.portrait===i?'收起留影':'留影置于仙府',i)):'')+
      (b.portrait===i?estate(s,c):'')):'');
}
function mail(s,b,c){
  const {act,card,heading,tip,row,tray,thumb}=c;
  const seals=letters(s);
  const messages=[];
  b.people.forEach((p,i)=>{
    if(!p?.seen)return;
    events.forEach(([title,question,a,d,x,y],k)=>{
      if(!(p.seen&(1<<k)))return;
      const r=p.replies>>(k*2)&3;
      const id=i*100+k*2;
      messages.push([r,card(row(thumb(i)+owners[i]+' · '+title,question)+
        (r?tip('旧回信 · '+(r===1?a:d)+'<br>'+ (r===1?x:y)):
          tray(act('reply',a,id)+act('reply',d,id+1))))]);
    });
  });
  const links=b.links.map(v=>{
    const [i,j,a,d]=pairNotes[v>>1];
    return row(owners[i]+' · '+owners[j],v%2?d:a);
  }).join('');
  const lettersView=directions.map((x,k)=>{
    const j=k+1,earned=seals.includes(j);
    return row(letterNames[j]+' · '+x,letterTips[j],earned?act('carry','带上',j,'main'):'<small>未获得</small>');
  }).join('');
  const replay=b.notes.map(v=>{
    const [i,d,t,need,k]=v;
    return row(owners[i]+' · '+(need===2?'卧读':directions[d])+' · '+['校卷','初见','取舍','成卷'][t],
      (k>=0?events[k][0]+' · ':'')+noteText(v));
  }).join('');
  const pending=messages.filter(([r])=>!r),sent=messages.filter(([r])=>r);
  const incoming=pending.length?heading('待回信 · '+pending.length+' 封')+pending[0][1]:
    tip(messages.length?'来信已回完。':'第二站有机会收到新故事，连续四次落空后，下次有合适故事必定遇见。');
  return incoming+(pending.length>1?drawer('waiting','其他来信',pending.slice(1).map(x=>x[1]).join('')):'')+
    (c.bridgeLetter?.(s)||'')+
    drawer('letters','携带密函 · '+seals.length+' / 5',tip('首次成卷后永久可用。全队可带一封，写信人无需上阵。')+lettersView+tray(act('tab','去轮值',0)))+
    (sent.length?drawer('past','旧回信 · '+sent.length+' 封',sent.map(x=>x[1]).join('')):'')+
    (links?drawer('links','山中故人',links):'')+
    drawer('notes','近期见闻',replay||tip('第一站有了见闻，道友就会寄信回来。'));

}
function estate(s,c={}){
  const b=read(s);
  if(!b)return '';
  const i=b.portrait,h=b.hung;
  let html='';
  if(valid(h,20)&&opened(s,h>>1)){
    const authors=[...new Set(b.authors.slice(h*4,h*4+4))].map(j=>owners[j]).join('、');
    html='<div style="'+scenery(h,c)+'"><b style="font:600 1.23rem var(--serif)">'+picture(h)+'</b><br>共绘 · '+authors+'</div>';
  }
  if(known(s,i)&&b.people[i]?.count>=30){
    const p=b.people[i],w=weapon(s,i);
    const mark=p.count>=60&&w.stage>=1?'background:linear-gradient(90deg,#fff3ca,#fffef6);box-shadow:inset 0 0 12px #ecb53c6e;':'';
    const display=w.stage===5||mark?'　'+w.name:'';
    const actor=p.done===31?'摊开五卷行记，指了指窗外的归路。':'在案前留下了亲笔题签。';
    html+='<div class="yPaper" style="display:flex;gap:12px;align-items:center;'+mark+'">'+(c.thumb?.(i)||'')+
      '<span><b>'+owners[i]+display+'</b><small>'+p.count+' 卷 · '+actor+'</small></span></div>';
  }
  return html;
}
function scenery(k,c){
  const z=Math.floor(k/2),pack=root.document?.documentElement?.dataset?.sheets;
  const road=k%2?'#6d30135c':'#13565430';
  const style='border-radius:9px;color:#fff4d1;padding:22px 15px;text-shadow:0 1px 4px #172b30';
  if(c?.travelScene)return c.travelScene(z)+';background:linear-gradient(135deg,'+road+',#102421a8),var(--travel-scene) var(--tx) var(--ty)/var(--ts);'+style;
  const asset=pack?pack+'/scene-'+z:'realmscapes';
  const url=root.YunScenery?.sheetUrl?.(asset)||'art/'+asset+'.webp';
  const position=pack?'center / cover':(z%2*100)+'% '+(Math.floor(z/2)*25)+'% / 200% 500%';
  return 'background:linear-gradient(135deg,'+road+',#102421a8),url('+url+') '+position+';'+style;
}
function quiz(s,b,c,t){
  const {act,card,heading,tip,row,tray}=c;
  const n=samples(b,t);
  if(!n)return tip('战题暂时未载入，绘卷进度照常保留。');
  const q=bank().get(t,current<0?n-1:variant<n?variant:0),pair=theme[t%4],z=t>>3;
  const style=['剑修','法修','体修','毒修','御灵'][q.style];
  const hazard=['洪峰','逆风','石闸'][q.hazard];
  const text=(r,k)=>{
    const before=r.hero<0?'未到终战':'终战入场 · 主角 '+r.hero+'% / 道友 '+r.friend+'%';
    const label=(k?'乙':'甲')+' · '+schools[pair[k]];
    const cards=r.cards.map(id=>cardNames[id]).join('、');
    const result=r.stop?'第 '+r.stop+' 站'+(r.turn?'第 '+r.turn+' 轮':'')+['','超时','主角倒下','道友倒下'][r.reason]:'终战第 '+r.turn+' 轮获胜';
    return row(label,before+'<br>'+cards+(answer?'<br><b>'+result+'</b>':''));
  };
  const win=q.a.stop?1:0;
  const show=answer?tip((answer===3?'揭晓':answer===win+1?'猜中了':'再看这两行战报')+' · '+schools[pair[win]]+' 带两人回来了。'+cautions[z])+
    tray(act('retry','重选',t)+(n>1?act('sample','另一局',t):'')):
    tray(act('solve','选甲',1)+act('solve','选乙',2)+act('solve','揭晓',3,'soft'));
  return card(heading('两策战题 · '+chapters[t%4],'<b>旧局 '+q.seed+'</b>')+
    tip(owners[b.authors[t]]+'寄来一场旧局。'+style+'与'+owners[q.buddy]+'遇上'+hazard+'，谁能让两个人都回来？')+
    text(q.a,0)+text(q.b,1)+show+tip('固定试阵样本 · 可随时重看。猜错或略过都不影响收集。'));
}
function album(s,b,c){
  const {act,card,heading,tip,tray,bar}=c;
  const drawn=illustrated(s,b),scenes=Math.floor(drawn/4),waiting=b.authors.length-drawn;
  const main=card(heading('共绘十境','<b>'+b.total+' 卷</b>')+bar((b.total%5)*20)+
    tip(drawn+' / 80 段 · '+scenes+' / 20 景'+(waiting?' · '+waiting+' 段待开图补画':'')+'<br>再得 '+(5-b.total%5)+' 卷'+(drawn<80?'添一段，四段成景。':'添一局旧战例。')));
  if(!drawn)return main+card(heading('第一景 · 青竹林浅滩')+tip('每满五卷，由交来这一卷的道友落款。每段附一道往年战题，愿意时再猜。'));
  const t=selected(b,drawn),k=t>>2,filled=Math.min(4,drawn-k*4);
  const art='<div style="'+scenery(k,c)+'"><b style="font:600 1.25rem var(--serif)">'+picture(k)+'</b><br>第 '+(t%4+1)+' 段 · '+owners[b.authors[t]]+' 落款</div>';
  return main+art+(filled===4?tray(act('hang',b.hung===k?'收起画卷':'挂在仙府',k)):'')+tray(chapters.slice(0,filled).map((name,j)=>act('page',name,k*4+j,t%4===j?'sel':'')).join(''))+
    quiz(s,b,c,t)+drawer('album','画卷目录',tray(Array.from({length:Math.ceil(drawn/4)},(_,j)=>
      act('page',picture(j),j*4,k===j?'sel':'')).join('')));
}
function render(s,c){
  session(s);
  const b=read(s)||blank();
  return '<div class="duoSub">'+tabs.map((x,k)=>c.act('tab',x,k,k===tab?'sel':'')).join('')+'</div>'+
    [schedule,arms,mail,album][tab](s,b,c);
}
function handle(s,action,id,c={}){
  session(s);
  const b=read(s)||blank();
  if(!Number.isInteger(id))return false;
  switch(action){
    case 'tab':
      if(!valid(id,4))return false;
      tab=id;editor=-1;return true;
    case 'fill':{
      const ids=vacancies(s,b);
      if(!ids.length)return false;
      for(const i of ids)toggle(s,i);
      editor=-1;return true;
    }
    case 'add':
      if(b.queue.includes(id)||!toggle(s,id))return false;
      editor=id;return true;
    case 'remove':
      if(!b.queue.includes(id)||!toggle(s,id))return false;
      editor=-1;return true;
    case 'edit':
      if(!b.queue.includes(id))return false;
      editor=editor===id?-1:id;return true;
    case 'first':
      if(!b.queue.includes(id))return false;
      b.cursor=b.queue.indexOf(id);return true;
    case 'mode':
      if(!valid(id,2))return false;
      data(s).whole=!!id;return true;
    case 'wait':
      if(!valid(id,2))return false;
      data(s).week=!!id;return true;
    case 'direction':return b.queue.includes(editor)&&setDirection(s,editor,id);
    case 'weapon':return focus(s,id);
    case 'branch':return choose(s,Math.floor(id/2),id%2);
    case 'atlas':c.go?.('atlas',{buddy:id,zone:wishes[id]?.zone});return true;
    case 'preset':
      if(!known(s,id))return false;
      c.go?.('run',{buddy:id,mode:'expedition'});return true;
    case 'carry':
      if(!letters(s).includes(id))return false;
      c.go?.('run',{letter:id,challenge:0,mode:'expedition'});return true;
    case 'reply':{
      const i=Math.floor(id/100),k=Math.floor((id%100)/2),p=b.people[i];
      if(!valid(k,events.length)||!p||!(p.seen&(1<<k))||((p.replies>>(k*2))&3))return false;
      p.replies|=(1+id%2)<<(k*2);return true;
    }
    case 'hang':
      if(!valid(id,20)||(id+1)*4>illustrated(s,b))return false;
      if(b.hung===id)delete b.hung;else b.hung=id;
      return true;
    case 'portrait':
      if(!known(s,id)||!(b.people[id]?.count>=30))return false;
      if(b.portrait===id)delete b.portrait;else b.portrait=id;
      return true;
    case 'page':
      if(!valid(id,illustrated(s,b)))return false;
      current=id;answer=variant=0;return true;
    case 'sample':case 'retry':
      if(!valid(id,illustrated(s,b))||!samples(b,id))return false;
      current=id;answer=0;
      if(action==='sample')variant=(variant+1)%samples(b,id);
      return true;
    case 'solve':{
      const n=illustrated(s,b),t=selected(b,n);
      if(!samples(b,t)||!valid(id-1,3)||answer)return false;
      if(current<0)variant=samples(b,t)-1;
      current=t;answer=id;b.attempts[t]=id;return true;
    }
    default:return false;
  }
}
const api={init,questions:bank=>{questionBank=bank},estate,tick,validate,valid:validate,render,handle,focus,wishes,weapon,complete,letterNames,letterTips,letters,
  toggle,setDirection,choose,illustrated:s=>illustrated(s,read(s)||blank())};
root.YunTraining=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
