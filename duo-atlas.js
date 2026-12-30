/* 十境地方志。寻踪按真实时间累积，所有判定独立于战斗和掉落随机序列。 */
(function(root){
'use strict';
let G;
const init=game=>{G=game};
const minute=60000,hour=60*minute,day=24*hour;
const names=['青竹林','寒月洞','赤焰谷','幽冥渊','凌霄殿','天外天','大荒泽','葬星海','青丘天宫','太初雷狱'];
const book=[
 ['晴光 细雨 白雾','衔绳灰竹鼠 卷叶翠刀螳 踏水青岚狼 缠枝碧鳞蛇','空竹篓 溪上断绳 第八个绳结','守溪山魈','第 4 轮末主角普攻命中不足两次，山魈得 15% 盾。双人第 6 轮末各受 20% 浪击。','苍鬃狼王 · 竹露','竹篓里一粒谷子都没有，底下却暖烘烘的。|绳断在溪心，叶尖两道刀口齐得像剪子裁过。|最后一个结上有两排小牙印。它也想替谁留条路。'],
 ['薄雪 月华 冰雾','携梅雪影貂 抱冰玄甲蟹 吐银霜蚕 映月猞猁','冰面梅影 缺了一格 旧枝报春','镜下寒螭','第 3 轮末得 15% 镜盾。主角随后两次施法也能消镜。','寒潭蟒 · 梅雪','倒影里开着梅花。抬头却只见一段枯枝。|冰窗缺了一格，底下两行蟹足印横着爬开。|合上冰窗，第一朵花绽在屋里。'],
 ['烈日 火雨 灰霭','燎羽火雉 守灶炭尾豺 衔炭熔火龟 负炉赤炎牛','反向焦痕 山村冷灶 掌印余温','藏薪石傀','第 6 轮末身上没有持续伤害时回复 10%。','赤鬃熊王 · 炉心','火痕从山外往里烧，尽头落了根长羽。|灶凉了三年。豺尾扫过，灰里忽然透出一点红。|老匠的掌印贴在炉壁上，隔了这么久依然温热。'],
 ['冥火 冷雨 魂雾','倒行引魂灯 噙墨冥渡鸦 执简白骨校尉 寻字白面夜枭','灯下无影 空白名册 灯背有名','抹名判官','第 5 轮末主角受 15% 伤害，前两轮有有效治疗则免除。','仙府访客 · 引魂灯','灯倒着走，好让身后的人跟上。|名册空空如也，树上却一声鸦啼，落下一滴墨。|翻过灯罩，故人的名字从薄纸背面一笔笔亮起来。'],
 ['天晴 金霞 山岚','听更铜翎鹤 负碑守阶猿 回望云鬃鹿 藏影铜镜','两行靴印 空缺的碑 无名石阶','镇阶金猊','开场得 20% 盾，第 5 轮末盾未破则追加一次普攻。','啸月白虎 · 铜霞','靴印停在关前。鹤鸣三声，换岗时候到了。|石碑背后五指凿得很深，猿毛还嵌在里面。|最后一阶没有刻字，守关人却总在这里站一会儿。'],
 ['晴空 流霞 云潮','寄笺流霞仙鹭 守约御风獒 挽云扶摇翼蛇 拾字风眼貂','空白信笺 昨天的字 明日再问','吞笺云兽','第 8 轮末起减伤 20%，持续 3 轮。','仙府访客 · 流霞仙鹭','仙鹭送来一页白纸，折角沾着云。|信纸吹远，獒犬叼了回来。摊开来看，竟是昨天的笔迹。|你写下明天的天气，把它交给等在窗外的翅膀。'],
 ['清风 潮雨 泽雾','捧盏芦花獭 引潮枯骨鹿 留声苍苔螺 绕壶泽雾蚺','逆流茶叶 第三把椅子 归墟第一壶茶','翻潮鼍王','第 4、8 轮末潮水各对主角造成 10% 伤害。','镇泽玄武 · 新苔','茶叶逆流而上。水獭正捧着一只空盏。|第三把椅子空着。桌下分成两瓣的蹄印还滴着水。|壶里水声初沸，远处海潮也响了起来。'],
 ['星明 星雨 暗潮','引舟星砂鳐 点灯乌贼 负锚珊瑚蛟 听桨吞月狼','漂来的铜钱 少一颗星 欠下的船钱','沉舟星魇','第 6 轮末主角若缺普攻或主动施法，敌方回复 10%。','仙府投影 · 星砂鳐','一尾星鳐浮上海面，翼上托着一枚铜钱。|水底一颗星熄了，只留下几缕散开的墨。|艄公摇头，指了指空座。船钱是给下一位的。'],
 ['花晴 狐火 香雾','引香桃花蝶 捧灯玉兔 系铃三尾幻狐 剪烛赤金飞鸾','九尾九灯 隔岸微光 第十盏灯','窃火面狐','第 5 轮末主角前两轮未持盾，追加 120% 普攻。','九尾灵狐 · 灯雪、焚天神凰 · 暮绯','一尾一灯，蝶影在九盏灯里来回穿梭。|对岸还有一点微光，举灯的长耳朵忽然动了动。|两岸的风把灯芯吹到一起。第十盏灯亮了。'],
 ['朗空 电雨 劫云','听雷金蟾 削铁紫霄螳皇 抱钟劫云魔像 报晓霜羽雷鸮','先响的铃 裂开的模 雷声入铸','劫炉雷夔','第 3、6、9 轮末主角依次受 5%、10%、15% 雷击。','太古苍龙 · 霆青、灭世雷龙 · 玄金','雷还没响，金蟾已经仰头。铃铛也跟着一颤。|模子断成两半，铁屑间留着一截紫色刃足。|匠人把最后一声雷铸进铃里。山下的人终于有空收衣了。']
].map(([sky,rare,events,boss,rule,gift,story])=>({sky:sky.split(' '),rare:rare.split(' '),events:events.split(' '),boss,rule,gift,story:story.split('|')}));
const roads=[[0,8],[2,9],[1,6],[4,5],[3,7]];
const wonders=['万萤过境','双焰同明','天门开霁','星潮倒灌','狐火引雷'];
const arts=['引路','辨相','守候','观天','分路','拾遗'];
const artHelp=['发现稀有时额外辨认对应异相一次','同一异相落空三次时额外判定一次','指定一只未见稀有，第三次判定必出，每境限一只','无加速时每满一小时补 20 分钟','每满一小时给另一条线索补 20 分钟','发现异相后给下条线索补 30 分钟'];
const oath=['你先护我','一起抢攻'];
const oathHelp=['主角气血不高于 30%，下一战护卫主角','上战至少六轮，下一战集火'];
const routes=['逆水','守渡','送灯'],decor=['竹鼠住过的篓子','摆渡人的木凳','渡客簿'];
const escort=[
 [20,0,0,2,'桥上的第八个绳结，松了','青筠把旧绳塞进你手心。最后一个结歪歪扭扭，留着两道小牙印。「它想把船拴住，等后面那一个。」','沿旧桥找第四串脚印','给迟来的留个位置'],
 [11,3,1,3,'纸灯背后挤着十七个名字','宁无心把手拢到灯后。最前一个叫阿禾，最后一个才是你。「给每个人留了回家的灯，怎么偏偏把点灯的人落下了？」','守到最后一人上船','从阿禾家问起'],
 [17,7,2,1,'算不平的一枚铜钱','司命拿秤称了称，恰好一枚。账上却记着十七次过河。「别笑。连你今晚会从哪只脚迈上船，我都算得出。」你索性两脚一并跳了上去。','逐家核对船钱','收起星盘去听动静']
];
const endings=[
 ['最后上船的，是一窝竹鼠','旧桥下那串脚印通向一个窝。最小的一只眼睛还没睁开。浪打上桥时，你一手护着竹篓，另一只手险些松开绳子。身后有人反扣住你的手腕。','竹鼠伸出头，吐出半片铜牌。另一半正好嵌在小窝门前。拼在一起，是一只小船。'],
 ['有人来取那双旧鞋了','雾散时，水里走上来一位赤脚的老人。他一直站在齐腰深的水里，替人扶稳跳板。','「撑了半辈子船，头一回有人叫我上去坐。」年轻时他背过河的孩子，替下一位渡客付了钱。这回轮到他。到了对岸，他手里的茶还是满的。'],
 ['这笔钱，已经花了十七回','阿禾记得那回没收船钱。来年收成好，她就拿一袋稻谷托人再送个孩子过河。孩子长大，修了船篷。裁缝补了蓑衣，木匠钉好了跳板。','「问你收船钱的人，是前一个渡客。你付的那份，归下一个人。」她递过一本薄册子，最后一页还空着。']
];
const aftermath=[
 '和我到凌霄殿走一趟，试试断剑能不能劈开金盾。','末了那一剑，写你力挽狂澜，还是写我吓得把酒洒了？','药圃开花了。那孩子画了张画，想亲手交给你。',
 '再烧一炉灰给他们看看。这张方子救过人的。','两岸各抬半块桥板，这一次我们走到对岸去。','换我来接岗。你把时辰刻在旧关门边。',
 '窗外两种回声，你听见哪一种？窗前还缺一只冰铃。','把这两张水道图叠在一起，挑一处新码头吧。','村里的第一场夜戏要开台了。来看看火光照出了谁。',
 '从山口再走一程。听不见铃声的第一户人家，我再给他挂一只。','这回换我藏起来。猜猜我在哪盏灯后？','我收到一盏写着活人名字的灯。去渡口问问？',
 '账上有一笔无名进项。原来有人先替我们付了回程的灯钱。','明天要是忘了今天的事，你写一句话给我，好不好？','第一堂课的字帖带来了，和学生们一起抄一遍窗外的景色吧。',
 '这一次从暗道的另一头进。空城那步棋，你就看得清了。','回来的路上有两种笛声。师父肯定躲在第二条船上。','一枚钱，十七趟船。这笔旧账得请你来一起算。',
 '潮水送来第四只杯子。找找那个落了座却不肯喝茶的人吧。','头一茬稻谷熟了。我在田埂边给竹鼠留了一小块。','回桥边数数脚印吧。下一班船要多一窝小乘客了。'
];
const bounded=(n,max,lo=0)=>Number.isSafeInteger(n)&&n>=lo&&n<=max;
const marked=(mask,k)=>!!(mask&(1<<k));
function count(mask){let n=0;for(let v=mask>>>0;v;v&=v-1)n++;return n}
const met=(s,id)=>bounded(id,20)&&!!s.bonds?.people?.[id];
const fit=(s,id)=>met(s,id)&&s.bonds.people[id].points>=200&&s.bonds.people[id].chapter>=3;
const follow=s=>met(s,s.duo?.follower)?s.duo.follower:-1;
const wish=(s,i)=>!!s.duo?.atlas?.people?.[i]?.choice;
const taught=i=>root.YunTraining?.wishes?.[i];
const createMap=()=>({found:0,mins:Array(10).fill(0),miss:Array(9).fill(0),watch:-1,focus:-1,
  seen:false,duo:false,claim:0,extra:0,split:0,sky:0,scene:0});
const createPerson=()=>({walk:0,visit:0,close:0,choice:0,vows:[],time:[],invitation:0});
function atlas(s){
  s.duo??={};
  return s.duo.atlas??={maps:names.map(createMap),people:Array.from({length:21},createPerson),lesson:false,borrow:-1,
    road:-1,pets:[],scout:0,active:-1,draft:-1,view:0,escorted:0,read:0,decor:-1,clothes:0,news:[]};
}
function valid(s){
  const a=s.duo?.atlas;if(a===undefined)return true;
  const vec=(v,n,max)=>Array.isArray(v)&&v.length===n&&v.every(x=>bounded(x,max));
  const list=(v,n,max)=>Array.isArray(v)&&v.length<=n&&v.every(x=>bounded(x,max))&&new Set(v).size===v.length;
  return !!a&&Array.isArray(a.maps)&&a.maps.length===10&&a.maps.every(m=>m&&bounded(m.found,511)&&
    vec(m.mins,10,120)&&vec(m.miss,9,10)&&bounded(m.watch,3,-1)&&bounded(m.focus,9,-1)&&
    typeof m.seen==='boolean'&&typeof m.duo==='boolean'&&bounded(m.claim,2)&&(!m.claim||m.duo)&&
    bounded(m.extra,minute-1)&&bounded(m.split,59)&&bounded(m.sky,59)&&bounded(m.scene,2))&&
    Array.isArray(a.people)&&a.people.length===21&&a.people.every(p=>p&&bounded(p.walk,1023)&&bounded(p.visit,1023)&&
      bounded(p.close,1023)&&bounded(p.choice,2)&&list(p.vows,2,2)&&Array.isArray(p.time)&&p.time.length<=10&&
      p.time.every(t=>t===null||bounded(t,30*minute))&&bounded(p.invitation,2))&&
    typeof a.lesson==='boolean'&&bounded(a.borrow,5,-1)&&bounded(a.road,4,-1)&&list(a.pets,3,1023)&&
    bounded(a.scout,minute-1)&&bounded(a.active,20,-1)&&bounded(a.draft,9,-1)&&bounded(a.view,1023)&&
    bounded(a.escorted,7)&&bounded(a.read,7)&&bounded(a.decor,2,-1)&&bounded(a.clothes,511)&&
    (a.visitor===undefined||[3,5,7].includes(a.visitor))&&
    Array.isArray(a.news)&&a.news.length<=8&&a.news.every(v=>Array.isArray(v)&&v.length===3&&bounded(v[0],9)&&bounded(v[1],14)&&bounded(v[2],1e14));
}
function migrate(s){
  // Previous saves may still have the retired third vow. Keep the order of
  // the remaining vows, along with each map's separate victory and claim flags.
  for(const p of s.duo?.atlas?.people||[]){
    if(p.vows.includes(2))p.vows=p.vows.filter(v=>v!==2);
  }
}
function news(s,z,id,when=s.clock){
  const a=atlas(s);a.news.unshift([z,id,when]);if(a.news.length>8)a.news.pop();
}
const rare=m=>count(m.found&15);
const stories=m=>Number(rare(m)>=1)+Number(rare(m)>=2)+Number(rare(m)===4);
function progress(s,z){
  if(!bounded(z,9)||!s.clears[z])return 0;
  const m=s.duo?.atlas?.maps[z];if(!m)return 20;
  return 20+5*(count(m.found)+stories(m))+10*Number(rare(m)===4)+10*Number(m.seen);
}
const level=p=>count(p.visit)===10?4:count(p.visit)>=3&&p.close?3:p.choice?2:count(p.walk)>=2?1:0;
const promises=(s,i)=>{
  const p=s.duo?.atlas?.people[i];return p?.choice?p.vows.slice(0,level(p)>=3?2:1):[];
};
function weather(z,t){
  const now=t+8*hour,d=Math.floor(now/day),w=(d+4)%7,h=Math.floor(now/hour)%24;
  // Each Wed/Sat consumes a single slot from the five public phenomena.
  const k=(Math.floor((d+4)/7)*2+Number(w===6))%5;
  const show=(w===3||w===6)&&Math.floor(z/2)===k;
  return {at:t+minute,sky:(Math.floor(h/2)+z+d)%3,h,night:h>=18||h<6,event:show?wonders[k]:''};
}
const fast=(sky,k)=>k>0&&k<9&&(!!sky.event||(k===8?sky.night:sky.sky===Math.min(k%4,2)));
const limit=(m,k)=>k===0?30:k===9?120:60;
function available(m,k){
  if(k===9)return !m.seen&&rare(m)===4;
  if(!bounded(k,8)||marked(m.found,k))return false;
  if(k===0)return true;
  if(k<4)return marked(m.found,0);
  return k===8?rare(m)===4:marked(m.found,k-4);
}
function target(m,sky,avoid=-1,second=-1){
  const free=k=>k!==avoid&&k!==second&&available(m,k);
  if(free(m.focus))return m.focus;
  if(free(m.watch))return m.watch;
  for(const set of [[0,1,2,3],[4,5,6,7,8],[9]]){
    const next=set.find(k=>free(k)&&fast(sky,k))??set.find(free);
    if(next!==undefined)return next;
  }
  return -1;
}
// Per-entry rolls let an interrupted journey and a single offline settlement agree.
function roll(s,z,k,n){
  let h=(s.created^Math.imul(z*128+k*11+n+1,0x9e3779b9))>>>0;
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return ((h^(h>>>16))>>>0)/4294967296;
}
function hasSkill(s,art){return taught(follow(s))?.skill===arts[art]||s.duo.atlas.borrow===art}
function find(s,z,k,by,when){
  const a=atlas(s),m=a.maps[z];
  if(k===9)m.seen=true;else m.found|=1<<k;
  if(k===m.focus)m.focus=-1;
  m.mins[k]=0;
  if(by>=0){
    const p=a.people[by];p.visit|=1<<z;p.time[z]=0;
    if(k===9)p.close|=1<<z;
  }
  news(s,z,k,when);
}
// A hunt shares the atlas entries with timed searches, including a chosen
// target. Repeat hunts after all four discoveries are read-only.
function hunt(s,z,id,seed,when=s.clock){
  if(!bounded(z,9)||!s.clears[z]||!met(s,id)||follow(s)!==id||!Number.isSafeInteger(seed)||!bounded(when,1e14))return -1;
  const m=atlas(s).maps[z],open=[0,1,2,3].filter(k=>available(m,k));
  if(!open.length)return seed&3;
  const k=[m.focus,m.watch].find(n=>open.includes(n))??open[(seed>>>0)%open.length];
  find(s,z,k,id,when);
  return k;
}
function search(s,z,k,amount,by,sky,extra=false){
  const m=s.duo.atlas.maps[z],boost=!extra&&by>=0&&k>0&&k<9;
  if(!available(m,k))return;
  const need=limit(m,k);
  m.mins[k]+=amount;
  if(m.mins[k]<need)return;
  m.mins[k]-=need;
  if(k===0||k===9){find(s,z,k,by,sky.at);return}
  const cap=k<4?(m.watch===k?3:5):10;
  if(m.miss[k]+1<cap&&roll(s,z,k,m.miss[k])>=(k<4?.2:.1)){
    m.miss[k]++;
    if(boost&&k>=4&&m.miss[k]===3&&hasSkill(s,1))search(s,z,k,60,by,sky,true);
    return;
  }
  const remaining=m.mins[k];
  find(s,z,k,by,sky.at);
  if(boost&&k<4&&hasSkill(s,0))search(s,z,k+4,60,by,sky,true);
  if(remaining||boost&&k>=4&&hasSkill(s,5)){
    const next=target(m,sky);
    if(next>0&&next<9)search(s,z,next,remaining+Number(boost&&k>=4&&hasSkill(s,5))*30,by,sky,true);
  }
}
function work(s,z,by,t,avoid=-1){
  const a=s.duo.atlas,m=a.maps[z],sky=weather(z,t),k=target(m,sky,avoid);
  if(k<0)return -1;
  const dual=fast(sky,k);
  const other=target(m,sky,k,avoid);
  search(s,z,k,dual?2:1,by,sky);
  if(by>=0&&k>0&&k<9){
    if(!dual&&hasSkill(s,3)&&++m.sky===60){
      m.sky=0;
      const active=target(m,sky,avoid);
      if(active>0&&active<9)search(s,z,active,20,by,sky,true);
    }
    if(hasSkill(s,4)&&++m.split===60){
      m.split=0;
      if(other>0&&other<9)search(s,z,other,20,by,sky,true);
    }
  }
  return k;
}
function begin(s,z){
  const i=follow(s);
  if(i<0&&!s.duo?.atlas)return;
  const a=atlas(s);a.active=i;a.draft=s.clears[z]?z:-1;
}
function clear(s,z){
  const i=follow(s),a=s.duo?.atlas;
  if(!a||i<0||a.active!==i||a.draft!==z||!s.clears[z])return;
  const p=a.people[i],m=a.maps[z];
  p.walk|=1<<z;
  if(!a.lesson){
    a.lesson=true;
    if(!marked(m.found,0))find(s,z,0,i);
    if(!marked(m.found,4))find(s,z,4,i);
  }
  a.active=-1;
}
const idle=(s,i)=>!!s.paths?.pets?.[i]&&i!==s.paths.companion;
function petTask(s,z,t,road=s.duo.atlas.road){
  const a=s.duo.atlas;
  if(!roads[road])return null;
  for(const r of roads[road]){
    if(!s.clears[r])continue;
    const m=a.maps[r],sky=weather(r,t),avoid=r===z?target(m,sky):-1;
    if(target(m,sky,avoid)>=0)return {r,avoid};
  }
  return null;
}
function tick(s,ms){
  if(!Number.isFinite(ms)||ms<=0)return;
  const a=s.duo?.atlas;if(!a)return;
  const run=s.run,z=run&&!run.trial&&!run.tower&&!run.vow&&s.clears[run.z]?run.z:-1;
  if(z<0&&a.road<0)return;
  const i=follow(s),m=a.maps[z],p=a.people[i],pet=a.road>=0;
  ms=Math.min(day,Math.floor(ms));
  if(m&&p&&!marked(p.visit,z)){
    p.time[z]=Math.min(30*minute,(p.time[z]||0)+ms);
    if(p.time[z]>=30*minute){p.visit|=1<<z;p.time[z]=0}
  }
  // The hot path does no per-map scan. Process due minutes in clock order.
  if(m&&m.extra+ms<minute&&(!pet||a.scout+ms<minute)){
    m.extra+=ms;if(pet)a.scout+=ms;return;
  }
  let t=s.clock-ms;
  while(ms>0&&(m||a.road>=0)){
    const step=Math.min(ms,m?minute-m.extra:minute,a.road>=0?minute-a.scout:minute);
    ms-=step;t+=step;
    // Choose both paths before awarding either discovery. New targets become
    // eligible in the next minute, never retroactively for the other scout.
    const due=a.road>=0&&(a.scout+=step)>=minute;
    const job=due&&petTask(s,z,t-minute);
    if(m&&(m.extra+=step)>=minute){m.extra=0;work(s,z,i,t-minute)}
    if(due){
      a.scout=0;
      a.pets=a.pets.filter(j=>idle(s,j));
      if(!job||!a.pets.length){
        // If only the hero’s current line remains, wait for a different lead.
        if(!a.pets.length||!roads[a.road].some(j=>s.clears[j]&&progress(s,j)<100)){
          a.road=-1;a.pets=[];
        }
        continue;
      }
      work(s,job.r,-1,t-minute,job.avoid);
      if(a.pets.length===3)a.view|=1<<job.r;
    }
  }
}
// A story reading is separate from a paid victory. A player may return for
// the two-way award after changing pages, without repeating the battle.
function open(s,z,mode,id,route,trial=false){
  if(!bounded(z,9)||!s.clears[z]||!s.duo?.atlas)return false;
  const a=s.duo.atlas,m=a.maps[z];
  if(mode==='escort'){
    const role=escort.find(x=>x[0]===id);
    return !!(role&&role[1]===z&&fit(s,id)&&rare(m)===4&&a.people[id].invitation&&
      (route===role[2]||route===(role[2]+1)%3));
  }
  return (mode==='solo'||mode==='hidden'&&fit(s,id))&&rare(m)>=(trial?1:4);
}
function settle(s,o,result){
  const z=o.zone??o.z,i=o.buddy??o.id,{mode,route}=o;
  if(o.trial||o.drill||!result?.win||!open(s,z,mode,i,route,false))return '';
  const a=atlas(s),m=a.maps[z];
  if(mode==='escort'){
    const known=marked(a.escorted,route);
    a.escorted|=1<<route;a.read|=1<<route;
    if(!known){a.decor=route;news(s,z,12+route)}
    return known?'故地重逢 · '+routes[route]:'仙府新陈设 · '+decor[route];
  }
  if(!m.seen){find(s,z,9,-1)}
  if(mode==='solo')return '已收录'+book[z].boss+(m.duo?'。':'，双人正式首胜可领勋章或专属残页 ×3。');
  a.people[i].close|=1<<z;a.people[i].visit|=1<<z;a.people[i].time[z]=0;
  if(m.duo)return '故地重逢 · '+book[z].boss;
  m.duo=true;news(s,z,10);
  return book[z].boss+' · 双人首胜，前往地方志领取勋章或专属残页 ×3。';
}
function claim(s,z,option){
  const m=s.duo?.atlas?.maps[z],b=s.bonds;
  if(!m?.duo||m.claim||!b||!bounded(option,1))return false;
  const key=option?'shards':'medals';
  if(!bounded(b[key],1e14-3))return false;
  b[key]+=3;m.claim=option+1;return true;
}
function canWish(s,i){
  const p=s.duo?.atlas?.people[i],w=taught(i);
  return !!(w&&met(s,i)&&p&&!p.choice&&count(p.walk)>=2&&
    (s.clears[w.zone]?marked(p.visit,w.zone):p.visit!==0));
}
function grantWish(s,i,n){
  if(!bounded(n,1)||!canWish(s,i))return false;
  const p=s.duo.atlas.people[i];p.choice=n+1;
  root.YunTraining?.complete(s,i,'wish');
  return true;
}
const progressNames=['初识','默契','授艺','知己','十境同行'];
const roster=s=>G.Bonds.roster.filter(v=>met(s,v.id));
const title=i=>G.Bonds.roster[i]?.name||'未邀请';
const newView=()=>({tab:0,z:-1,id:-1,story:-1,ending:-1,guess:-1,confirm:-1});
const sessions=new WeakMap();
function session(s){
  if(!sessions.has(s))sessions.set(s,newView());
  return sessions.get(s);
}
function buddy(s){
  const i=follow(s);if(fit(s,i))return i;
  return s.bonds?.people?.findIndex((_,id)=>fit(s,id))??-1;
}
const tabs=['寻踪','随行','闲宠','渡客','珍藏'];
const present=(t)=>String(t).padStart(2,'0');
const tag=k=>k===9?'隐首观察':k===8?'首领异相':k>=4?'异相':'稀有';
function label(z,k){
  if(k===9)return book[z].boss;
  if(k===8)return G.beasts[G.zones[z].boss]+' · 异相';
  if(k===10)return book[z].boss+' · 双人首胜';
  if(k>=12)return decor[k-12];
  return book[z].rare[k%4]+(k>=4?' · 异相':'');
}
function nextHint(m,z,t){
  const sky=weather(z,t),k=target(m,sky);
  if(k<0)return '全境已收录';
  return tag(k)+' '+m.mins[k]+' / '+limit(m,k)+' 分钟'+(fast(sky,k)?' · 双倍':'');
}
// Read-only outlook for 山河图. Do not create a ledger or move the reader's cursor.
function survey(s,z){
  if(!bounded(z,9))return null;
  const m=s.duo?.atlas?.maps[z]??createMap(),pct=progress(s,z),sky=weather(z,s.clock);
  const k=pct?target(m,sky):-1;
  return {pct,sky:book[z].sky[sky.sky],event:sky.event,boss:book[z].boss,rare:rare(m),
    ready:rare(m)===4,claimed:!!m.claim,reward:m.duo&&!m.claim,
    fast:k>=0&&fast(sky,k),hint:pct?nextHint(m,z,s.clock):'首通后重游可寻踪'};
}
function drawer(name,body,key=name){
  return '<details class="duoFold duoMore" data-fold="atlas-'+key+'"><summary>'+name+'</summary><div>'+body+'</div></details>';
}
function mapList(s,c){
  const a=atlas(s),i=follow(s),{act,card,row,tip,heading,bar,thumb}=c;
  const complete=names.filter((_,z)=>progress(s,z)===100).length;
  const gifts=names.findIndex((_,z)=>a.maps[z].duo&&!a.maps[z].claim);
  const event=names.findIndex((_,z)=>weather(z,s.clock).event);
  const candidate=i<0?roster(s).find(x=>!s.duo.training?.queue.includes(x.id)):null;
  const companion=i>=0?row(thumb(i)+title(i)+' · '+taught(i).skill,'随行中 · 本人暂停独立历练',act('tab','管理',1)):
    candidate?row(thumb(candidate.id)+title(candidate.id),taught(candidate.id).skill+' · 普通秘境随行',act('join','邀请随行',candidate.id,'main')):
      row('邀一位道友随行','随行期间暂停本人的独立历练。',act('tab','选人',1,'main'));
  return card(companion+
    (s.run&&!s.run.tower&&!s.run.trial&&!s.run.vow?row('正在历练 · '+names[s.run.z],s.clears[s.run.z]?nextHint(a.maps[s.run.z],s.run.z,s.clock):'首次通关后可寻踪',act('map','查看',s.run.z)):'')+
    (gifts<0?'':row('双人首胜待领取',names[gifts]+' · 勋章或残页 ×3',act('map','去领取',gifts,'main'))))+
    (a.lesson?'':tip('首次随行重游整轮，解锁稀有、异相与奇遇。'))+
    heading(complete===10?'十境长卷 · 圆满':'选择秘境','<b>圆满 '+complete+' / 10</b>')+
    (event<0?'':tip('今日异象 · '+wonders[event/2]+'　'+names[event]+'、'+names[event+1]+' 全天加速。'))+
    '<div class="daGrid">'+names.map((name,z)=>{
      const m=a.maps[z],pct=progress(s,z);
      const status=!pct?'待首通':m.duo&&!m.claim?'待领取':m.duo?'已首胜':rare(m)===4?'可挑战':pct+'%';
      return act('map','<span><strong>'+name+'</strong><b>'+status+'</b></span>'+bar(pct),z,pct===100?'daMap daFull':'daMap');
    }).join('')+'</div>'+
    (a.news.length?drawer('近日见闻',a.news.slice(0,4).map(([z,k])=>row(label(z,k),names[z],act('map','翻阅',z,'soft'))).join('')):'')+
    drawer('寻踪规则',tip('在底栏「历练」重游已通关秘境，按实际时间自动寻踪，不受倍速影响。闲宠可另巡一路。集齐四只稀有后可挑战隐首，观察满 120 分钟也能完成收录。'));
}
function schedule(s,z,c){
  const {tip}=c,t=s.clock,m=book[z],sky=weather(z,t),start=Math.floor(t/(2*hour))*2*hour;
  const slots=Array.from({length:12},(_,i)=>{
    const w=weather(z,start+i*2*hour);
    return '<span>'+present(w.h)+' 时　'+m.sky[w.sky]+(w.event?' ✦':'')+'</span>';
  });
  return drawer('今日 '+m.sky[sky.sky]+' · 查看二十四小时预报',
    '<div class="daWeather">'+slots.join('')+'</div>'+
    tip('北京时间每两小时变化。四种足迹与对应异相依次偏好'+[...m.sky,m.sky[2]].join('、')+'。原首领异相在 18 时至次日 6 时加速。')+
    tip('每周三、六相邻两境轮换异象，✦ 表示全天加速。天候或异象相符时按双倍累计，不叠加。首只、首邀与观察按真实时间。'),'weather');
}
function mapDetail(s,v,c){
  const {act,heading,tip,card,row,bar,tray}=c,z=v.z,b=book[z],a=atlas(s),m=a.maps[z],i=buddy(s);
  const pct=progress(s,z),sky=weather(z,s.clock),k=target(m,sky),ready=rare(m)===4,now=rare(m);
  const head=heading(names[z]+' · '+pct+'%',act('back','十境一览'))+bar(pct)+
    (pct?tip('稀有 '+now+'/4　异相 '+count(m.found>>4)+'/5　奇遇 '+stories(m)+'/3'+(m.seen?'　隐首已录':'')):
      tip('首通本境后记录路线，重复挑战任意难度均可寻踪。'));
  const hasGuard=hasSkill(s,2)&&m.watch===-1;
  const branches=Array.from({length:10},(_,j)=>{
    const active=j===k,done=j===9?m.seen:marked(m.found,j),live=available(m,j)&&pct;
    const shown=done||j>=8||active&&a.pets.length>=2&&roads[a.road]?.includes(z);
    const name=shown?label(z,j):tag(j)+' · '+['一','二','三','四'][j%4];
    let detail=done?'已收录':!live?j===9||j===8?'集齐四只稀有':j>=4?'先发现对应稀有':'先寻到首只稀有':
      (m.watch===j?'守候 · ':'')+m.mins[j]+' / '+limit(m,j)+' 分钟'+(fast(sky,j)?' · 双倍':'')+
      (j===9||j===0?'':' · 判定 '+m.miss[j]+'/'+(j<4?m.watch===j?3:5:10));
    const ops=live?(hasGuard&&j>0&&j<4?act('watch','守候',j):'')+
      act('target',j===m.focus?'取消指定':active?'优先中':'先追',j,j===m.focus?'main':'',active&&m.focus!==j):'';
    return row(name,detail,ops?tray(ops):'');
  }).join('');
  const story=b.events.map((name,j)=>{
    if(stories(m)<=j)return j===stories(m)?tip('下一段在发现第 '+[1,2,4][j]+' 只稀有后解锁。'):'';
    const options=j===0?tray(['给小兽留一条路','留下一只竹篓'].map((text,index)=>act('scene',text,index,m.scene===index+1?'main':'',!!m.scene)).join('')):'';
    if(j===1&&v.guess<0)return row(name,b.story[j])+tip('这段足迹是谁留下的？猜错也能看答案。')+
      tray([0,1,2].map(x=>{const n=(x+z)%3;return act('guess',b.rare[n],n)}).join(''));
    return row(name,b.story[j]+(j===1?(v.guess===1?' 猜中了，':' 留下足迹的是')+b.rare[1]+'。':''))+(z===0?options:'');
  }).join('');
  const first=m.duo&&!m.claim,probe=now>0;
  const challenge=heading('隐首 · '+b.boss)+tip(b.rule)+
    (m.duo?'':tip(ready?'单人胜利可收录，双人首胜可领勋章或专属残页 ×3。':probe?'已发现稀有，可免费试打。收齐四只开启正式挑战。':'发现首只稀有后可试打。'))+
    (first?(v.confirm<0?tip('双人首胜，任选一份奖励。')+tray(act('pick','勋章 ×3',0)+act('pick','专属残页 ×3',1)):tip('每境只能选一次，领取后不能换。')+
      tray(act('take','确认领取'+(v.confirm?'残页':'勋章')+' ×3',v.confirm,'main')+act('cancel','晚些再选'))):
      m.claim?tip('双人首胜 · 已领'+(m.claim===1?'勋章':'专属残页')+' ×3'):'')+
    (probe?tray(ready?act('boss','单人挑战',2)+act('boss','双人挑战',3,'main',i<0):
      act('boss','单人试招',0)+act('boss','双人试招',1,'main',i<0))+
      (i<0?tip('双人需一名好感 200 且已读传记第三章的道友。'):''):'');
  const hint=pct?card(row(k<0?'所有线索已收录':'重游本境自动寻踪',nextHint(m,z,s.clock))):'';
  return head+(ready?card(challenge)+hint:hint+(probe?card(challenge):drawer('隐首挑战',challenge)))+
    (pct?drawer('足迹、异相与观察',tip('首只 30 分钟。其余稀有每 60 有效分钟判定一次，20% 出现，第 5 次必出。异相为 10%，第 10 次必出。守候一经指定不可改。')+branches)+schedule(s,z,c):'')+
    drawer('旧地奇遇 · '+stories(m)+' / 3',story+row('风物 · '+b.gift,pct>=75?'已入珍藏':'探索至 75% 解锁',act('tab','珍藏',4)),'story');

}
const learned=(s,k)=>atlas(s).people.some((p,i)=>p.choice&&taught(i)?.skill===arts[k]);
function personPage(s,v,c){
  const {act,card,row,tray,tip,heading,thumb}=c,a=atlas(s),f=follow(s),people=roster(s);
  if(!people.length)return card(heading('山中等故人')+tip('首通青竹林救下许青筠，或在仙缘中结识道友。'));
  const i=met(s,v.id)?v.id:f<0?people[0].id:f,p=a.people[i],w=taught(i);
  v.id=i;
  const stage=level(p),key=arts.indexOf(w.skill),selected=a.borrow;
  const assign=id=>act('join',f===id?'结束随行':'邀其随行',id,f===id?'':'main');
  const notice=(s.duo.training?.queue||[]).includes(i)?'已在独行名单，随行时会暂时跳过。':'随行可在普通秘境自动寻踪、邂逅奇遇，仙盟阵容不变。';
  const walked=names.filter((_,j)=>marked(p.walk,j)),visited=names.filter((_,j)=>marked(p.visit,j));
  const wReady=canWish(s,i),done=w.choices[p.choice-1];
  const help=p.choice?'已习得'+w.skill+'。换人后仍能带上这一门本事。':
    walked.length<2?'先与本人在两个不同秘境各走完一轮，开启心愿。':
      !wReady?'与本人在'+(s.clears[w.zone]?names[w.zone]:'已通关地图')+'发现新条目，或共同复访 30 分钟。':'替他作一个选择，记下这次心愿。';
  const loan=arts.map((art,j)=>learned(s,j)?act('borrow',(selected===j?'卸下 · ':'')+art,j,selected===j?'sel':''):'').join('');
  const allowed=stage>=3?2:1;
  const route=escort.findIndex(r=>r[0]===i);
  const history=row('同游 '+visited.length+' / 10 境','走完一轮 · '+(walked.join('、')||'暂无')+'<br>一同重游 · '+(visited.join('、')||'暂无'));
  return drawer('选择道友 · '+(f<0?'暂无随行':title(f)+'随行'),
    tray(people.map(x=>act('person',x.name,x.id,i===x.id?'sel':'')).join('')),'people')+
    card(row(thumb(i)+title(i)+' · '+progressNames[stage],w.skill+' · '+artHelp[key],assign(i))+
      tip(i===f?'随行中'+(selected<0?'':' · 所学 '+arts[selected])+'，本人暂停独立历练。':notice)+
      heading(names[w.zone]+' · '+w.wish)+tip(done?'当时的选择 · '+done+'。'+help:help)+
      (wReady?tray(w.choices.map((x,n)=>act('wish',x,n,'main')).join('')):'')+
      tray(act('map','看心愿地',w.zone)+act('learn','查看神兵',i)))+
    drawer('同行足迹 · '+visited.length+' / 10 境',history+tip('三境重游并有一次双人隐首胜利或共同观察，即可成为知己。十境重游点亮卷尾。')+
      (stage===4?row('卷尾 · 十境同行',title(i)+'把这十页纸叠成一只小船。你问下一程往哪儿走，答话却是「第一回见面的地方」。'):''))+
    (loan?drawer('带上一门所学',tray(loan)+tip(selected<0?'同门本事不会叠加。':artHelp[selected]+'。同门本事不会叠加。')):'')+
    (p.choice?drawer('临行约定 · '+p.vows.length+' / '+allowed,
      tip('护送与自动远征从第二战起，按先后顺序判断。每趟至多兑现一条，未改变现状不算使用。再点一次撤下。')+
      oath.map((name,n)=>row(name,oathHelp[n],act('vow',p.vows.includes(n)?'第 '+(p.vows.indexOf(n)+1)+' 条':'添上',n,p.vows.includes(n)?'sel':'',!p.vows.includes(n)&&p.vows.length>=allowed))).join(''),'vows'):'')+
    drawer('邀约簿 · '+title(i),
      (p.invitation?tip('「'+aftermath[i]+'」')+tip(i===1?(p.invitation===1?'台上挂起一幅长长的剑影。':'酒壶挪开，桌上还留着那圈酒渍。'):
        '回信 · '+(p.invitation===1?'下回一道去。':'我来领路。'))+(route>=0?act('story','赴约 · 下一位渡客',route,'main'):''):
        tip(p.choice?'心愿已了。'+title(i)+'又托人捎来一封信。':'从一段口述往事开始。没有过往战报也能听，不补写战绩。')+
        tip('「'+aftermath[i]+'」')+tray(act('invite',i===1?'力挽狂澜':'一道去',0)+act('invite',i===1?'酒洒一地':'我来领路',1))));
}
function patrol(s,z){
  const a=atlas(s);
  if(a.road>=0)return null;
  const pets=a.pets.length?a.pets.slice():s.paths.pets.map((_,j)=>j).filter(j=>idle(s,j)).slice(0,3);
  if(!pets.length||!pets.every(j=>idle(s,j)))return null;
  const road=roads.findIndex((_,j)=>petTask(s,z,s.clock,j));
  return road<0?null:{road,pets};
}
function petPage(s,c){
  const {act,card,row,tray,tip,heading}=c,a=atlas(s),run=s.run;
  const z=run&&!run.trial&&!run.vow&&!run.tower?run.z:-1,available=s.paths.pets.map((x,i)=>idle(s,i)?i:-1).filter(i=>i>=0);
  const present=petTask(s,z,s.clock),pick=patrol(s,z);
  const petName=j=>G.beasts[(G.X.pets[j]||s.paths.pets[j].wild).mob];
  const route=j=>roads[j].map(k=>names[k]).join(' · ');
  const team=a.road>=0?a.pets:pick?.pets??a.pets;
  const title=a.road>=0?'巡查中 · '+(present?names[present.r]:'即将归队'):pick?route(pick.road):'闲宠探路';
  return card(heading(title,'<b>'+team.length+' / 3</b>')+
    (available.length?tip(team.map(petName).join('、')||'暂无可查线索。'):tip('尚无空闲灵宠，先在灵宠页孵化或换下协战灵宠。'))+
    (present?tip('正在巡查　'+nextHint(a.maps[present.r],present.r,s.clock)):'')+
    (present&&a.pets.length>=2?tip('灵宠传讯 · '+label(present.r,target(a.maps[present.r],weather(present.r,s.clock),present.avoid))):'')+
    (pick?tray(act('patrol','一键巡查',pick.road,'main')):a.road>=0?tray(act('recall','召回 · 保留进度')):''))+
    (available.length?drawer('自选灵宠与路线 · 已选 '+a.pets.length+' / 3',
      tip('选好灵宠再点路线出发。第二只提前揭名，第三只带回风物。跳过未通关秘境与主角正追的线索。')+
      tray(available.map(j=>act('pet',petName(j),j,a.pets.includes(j)?'sel':'',!a.pets.includes(j)&&a.pets.length>=3)).join(''))+
      roads.map(([x,y],j)=>{
        const mark=[x,y].some(n=>s.clears[n]&&progress(s,n)<100);
        return row(route(j),mark?'探索 '+progress(s,x)+'% / '+progress(s,y)+'%':'暂无可查线索',
          act('road',a.road===j?'巡查中':'出发',j,a.road===j?'sel':'',!mark||!a.pets.length||a.road===j));
      }).join(''),'pets'):'')+
    tip('正式协战会自动召回该灵宠。其余闲宠仍可按原路继续。离线最多寻踪 24 小时。');
}
function cover(c,z,title,sub){
  return c.travelScene?'<div class="travelRun daCover" style="'+c.travelScene(z)+'"><small>'+sub+'</small><strong>'+title+'</strong></div>':c.heading(title);
}
function passage(s,v,c){
  const {act,card,row,tray,tip,heading,thumb}=c,a=atlas(s),k=v.ending,role=escort[v.story];
  const endingsRead=count(a.read),formal=count(a.escorted);
  if(!role||!met(s,role[0]))return cover(c,3,'下一位渡客','一诺千里 · 三战护送')+
    card(heading('空船上挂着你的名字')+tip('跳板边搁着一双旧鞋，岸边没有艄公。船头挂着一枚旧铜钱，钱眼里穿了根磨起毛的青绳。灯背写着你的名字，墨还没干。')+
      escort.map(([i,z],n)=>row(thumb(i)+title(i),met(s,i)?['去找脚印','去看灯背','去查旧账'][n]:'首通'+names[z]+'结识',act('story','同行 ›',n,'',!met(s,i)))).join(''))+
    drawer('归途 · 见闻 '+endingsRead+' / 3　护送 '+formal+' / 3',
      routes.map((x,j)=>row(x,marked(a.read,j)?endings[j][0]:'留一个空座，等有缘人',marked(a.escorted,j)?'<b>已护送</b>':'')).join('')+
      (endingsRead===3?tip('船头，又空出一个位置。老人坐在仙府渡口捧着热茶，竹鼠伏在凳脚边，爪子按着册上新写的名字。下一位渡客，正是今天陪你出门的人。'):'')+
      tip('结识即可阅读见闻。正式护送三场各八轮，气血跨场保留，胜利后留下陈设。'));
  const [i,z,start,,name,text]=role,p=a.people[i],unlocked=rare(a.maps[z])===4;
  if(k>=0&&marked(a.read,k))return cover(c,z,routes[k],title(i)+' · 归途')+
    card(heading(endings[k][0])+tip(endings[k][1])+tip(endings[k][2])+
      tip(i===20?(k===0?'青筠在桥桩上又补了一个绳结。':'青筠把跳板扎牢了才开船。'):i===11?(k===1?'宁无心替老人擦净脚上的泥。':'宁无心把空页仔细展平。'):k===2?'司命另记了一笔，账目一栏只写「算我一份」。':'司命把星盘倒扣，给小鼠遮雨。')+
      tray(act('again','换条归途')+act('tab','回到渡口',3))+
      (open(s,z,'escort',i,k)?tray(act('guard','正式护送 · '+routes[k],k,'main')):tip('见闻已收录，无需战斗。')));
  const lead=i===20?(p.choice===1?'青筠一眼认出旧桥桩。':'青筠从竹篓夹层取出一片叶子。'):i===11?(p.choice===2?'她认出了门楣上的记号。':'夜渡人特意留步，为你引路。'):
    (p.choice===1?'当年的获救者已经替你留下船钱。':'账册上，你当年留下的船钱已经走过十七户人家。');
  return cover(c,z,title(i),'下一位渡客 · 同行')+card(heading(name)+tip(text)+(p.choice?tip(lead):'')+
    heading('临行前，挑一条路')+
    [0,1].map(n=>{
      const r=(start+n)%3;
      const danger=['末战第三轮，二人各受 20% 洪峰。','次战第三轮各受 15% 浪击，末战第四轮敌得 20% 盾。','次战第三、六轮，二人各受 10% 灯火。'][r];
      return row(routes[r]+' · '+role[n+6],danger)+tray(act('read',marked(a.read,r)?'重读见闻':'只看见闻',r)+
        act('guard',marked(a.escorted,r)?'再护送':'三战护送',r,'main',!open(s,z,'escort',i,r)));
    }).join('')+
    (!p.invitation?tip('听一段旧事，接下邀约后可以正式护送。')+act('listen','听'+title(i)+'提起',i):tip('「'+aftermath[i]+'」'))+
    (!unlocked?row('先开启双人隐首',names[z]+' · 稀有 '+rare(a.maps[z])+'/4',act('map','看足迹',z)):'')+
    (!fit(s,i)?tip('正式上阵需好感 200 并读完传记第三章。'):'')+tray(act('tab','换人',3)));
}
const dyes=[52,282,11,18,53,161,312,210,63];
const petStyle=(s,j)=>bounded(j,8)&&marked(s.duo?.atlas?.clothes,j)?'filter:hue-rotate('+dyes[j]+'deg) saturate(1.3) brightness(1.08)':'';
function decoration(a){
  if(a.decor===0)return '廊下的竹篓微微一歪，小竹鼠伸出头等一粒新稻。';
  if(a.decor===1)return '渡口新添了一张木凳，凳边那双旧鞋摆得整整齐齐。';
  if(a.decor===2)return '渡客簿摊在案头，昨天还空着的那一页，多出一笔船资。';
  if(a.maps[0].scene)return a.maps[0].scene===1?'石阶旁留出一条兽道，雨后常有小小的脚印。':'檐下的竹篓里多了一窝灰竹鼠。';
  return '';
}
function estate(s){
  const a=s.duo?.atlas;if(!a)return '';
  const guests={
    3:'引魂灯浮在门边，照着回来的路。',
    5:'流霞仙鹭从窗外飞过，在案上落下一片白羽。',
    7:'星砂鳐的倒影徐徐游过天井，鳍尖洒下一串微光。'
  };
  const visit=progress(s,a.visitor)>=75?guests[a.visitor]:'';
  return [decoration(a),visit].filter(Boolean).join(' ');
}
function collection(s,c){
  const {act,card,row,tray,tip,heading}=c,a=atlas(s);
  return card(heading('渡口陈设')+tip(estate(s)||'三战护送成功后，可在仙府放置一件纪念。')+
    (a.escorted?tray(decor.map((x,j)=>marked(a.escorted,j)?act('decor',x,j,a.decor===j?'sel':''):'').join('')):act('tab','读下一位渡客',3)))+
    drawer('衣橱与风物',tip('每境 25% 点亮剪影，50% 收录题签，75% 开放异色或访客，圆满后留景。未持有灵宠也能先解锁衣橱。')+
      names.map((name,z)=>{
        const q=progress(s,z),m=book[z],gift=q>=75?G.X.pets.filter(x=>x.z===z):[];
        return row(q>=50?name+' · '+m.events[2]:name,
          (q>=75?m.gift:q>=25?'已录剪影 · '+m.boss:'尚待探寻')+(marked(a.view,z)?'<br>风物 · '+m.sky[1]+'中，'+m.rare[0]+'在前方探路。':'')+
          (q===100?'<br>留景题名 · '+m.events[2]+'的见证者':''),
          [3,5,7].includes(z)&&q>=75?act('guest',a.visitor===z?'送别':'请入仙府',z,a.visitor===z?'sel':''):gift.length?tray(gift.map(x=>act('dye',(marked(a.clothes,x.id)?'卸下':'穿戴')+' · '+G.beasts[x.mob],x.id,marked(a.clothes,x.id)?'sel':'')).join('')):'')+
          (q===100?cover(c,z,m.events[2],name+' · 留景'):'');
      }).join(''));
}
function render(s,c){
  if(!G&&c.G)init(c.G);
  atlas(s);
  const v=session(s);
  const menu='<div class="daTabs duoSub">'+tabs.map((x,i)=>c.act('tab',x,i,v.tab===i?'sel':'')).join('')+'</div>';
  const content=v.tab===1?personPage(s,v,c):v.tab===2?petPage(s,c):v.tab===3?passage(s,v,c):
    v.tab===4?collection(s,c):v.z<0?mapList(s,c):mapDetail(s,v,c);
  return '<section class="daAtlas">'+menu+content+'</section>';
}
function handle(s,action,id,c={}){
  if(!Number.isSafeInteger(id))return false;
  const a=atlas(s),v=session(s),z=v.z,m=a.maps[z],i=v.id,p=a.people[i],role=escort[v.story];
  const notice=x=>c.notify?.(x);
  const reset=(tab,values)=>Object.assign(v,newView(),{tab},values);
  switch(action){
    case 'tab':if(!bounded(id,4))return false;reset(id);break;
    case 'map':if(!bounded(id,9))return false;reset(0,{z:id});break;
    case 'back':reset(0);break;
    case 'person':if(!met(s,id))return false;reset(1,{id});break;
    case 'join':
      if(!met(s,id))return false;
      s.duo.follower=follow(s)===id?-1:id;
      a.active=-1;
      if(s.run&&!s.run.w&&!s.run.turn&&!s.run.between&&!s.run.trial&&!s.run.vow&&!s.run.tower)begin(s,s.run.z);
      if(follow(s)<0)notice('已结束随行，名单内可继续独行。');
      else if(c.notify){
        const reply=G.TravelStories.line(id,'invite',undefined,!!G.Bonds.activePartner(s,id));
        notice(title(id)+'随行 · 「'+reply+'」');
      }
      break;
    case 'learn':
      if(!met(s,id))return false;
      c.go?.('training',{buddy:id});break;
    case 'wish':
      if(!grantWish(s,i,id))return false;
      notice(title(i)+'传授了「'+taught(i).skill+'」。');break;
    case 'borrow':
      if(!bounded(id,5)||!learned(s,id))return false;
      a.borrow=a.borrow===id?-1:id;break;
    case 'vow':
      if(!p?.choice||!bounded(id,oath.length-1))return false;
      if(p.vows.includes(id))p.vows=p.vows.filter(x=>x!==id);
      else if(p.vows.length<(level(p)>=3?2:1))p.vows.push(id);
      else return false;
      break;
    case 'target':
      if(!m||!s.clears[z]||!available(m,id))return false;
      m.focus=m.focus===id?-1:id;break;
    case 'watch':
      if(!m||!s.clears[z]||!bounded(id,3,1)||!available(m,id)||m.watch>=0||!hasSkill(s,2))return false;
      m.watch=id;m.focus=id;break;
    case 'scene':
      if(z!==0||!rare(m)||m.scene||!bounded(id,1))return false;
      m.scene=id+1;notice('仙府多了一处竹鼠的住处。');break;
    case 'guess':
      if(!m||rare(m)<2||!bounded(id,2)||v.guess>=0)return false;
      v.guess=id;break;
    case 'boss':{
      if(!bounded(id,3))return false;
      const mode=id%2?'hidden':'solo',who=id%2?buddy(s):-1,trial=id<2;
      if(!open(s,z,mode,who,0,trial))return false;
      c.go?.('run',{zone:z,buddy:who,mode,route:0,trial});break;
    }
    case 'pick':
      if(!m?.duo||m.claim||!bounded(id,1))return false;
      v.confirm=id;break;
    case 'cancel':v.confirm=-1;break;
    case 'take':
      if(id!==v.confirm||!claim(s,z,id))return false;
      v.confirm=-1;notice((id?'专属残页':'勋章')+' ×3 已入账。');break;
    case 'patrol':{
      const run=s.run,z=run&&!run.trial&&!run.vow&&!run.tower?run.z:-1;
      const pick=patrol(s,z);
      if(!pick||pick.road!==id)return false;
      a.pets=pick.pets;a.road=id;break;
    }
    case 'pet':
      if(!idle(s,id))return false;
      if(a.pets.includes(id))a.pets=a.pets.filter(j=>j!==id);
      else if(a.pets.length<3)a.pets.push(id);
      else return false;
      if(!a.pets.length)a.road=-1;
      break;
    case 'road':
      if(!roads[id]||!roads[id].some(j=>s.clears[j]&&progress(s,j)<100)||!a.pets.some(j=>idle(s,j)))return false;
      a.road=id;break;
    case 'recall':a.pets=[];a.road=-1;break;
    case 'invite':
      if(!met(s,i)||p.invitation||!bounded(id,1))return false;
      p.invitation=id+1;break;
    case 'story':
      if(!escort[id]||!met(s,escort[id][0]))return false;
      reset(3,{story:id});break;
    case 'listen':
      if(!role||id!==role[0]||!met(s,id)||a.people[id].invitation)return false;
      a.people[id].invitation=1;break;
    case 'read':
      if(!role||!met(s,role[0])||(id!==role[2]&&id!==(role[2]+1)%3))return false;
      a.read|=1<<id;v.ending=id;break;
    case 'again':v.ending=-1;break;
    case 'guard':
      if(!role||!open(s,role[1],'escort',role[0],id))return false;
      c.go?.('run',{mode:'escort',zone:role[1],buddy:role[0],route:id,trial:false});break;
    case 'decor':
      if(!bounded(id,2)||!marked(a.escorted,id))return false;
      a.decor=a.decor===id?-1:id;break;
    case 'guest':
      if(![3,5,7].includes(id)||progress(s,id)<75)return false;
      if(a.visitor===id)delete a.visitor;else a.visitor=id;
      break;
    case 'dye':
      if(!bounded(id,8)||progress(s,G.X.pets[id].z)<75)return false;
      a.clothes^=1<<id;notice(marked(a.clothes,id)?'已选异色，前往灵宠页查看。':'已换回原色。');break;
    default:return false;
  }
  return true;
}
const api={init,begin,clear,tick,hunt,migrate,valid,validate:valid,render,handle,book,follow,wish,open,settle,progress,
  promises,weather,survey,claim,estate,petStyle};
root.YunAtlas=api;
if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
