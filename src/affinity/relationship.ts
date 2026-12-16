import {activeLinks,activePartner,add,bit,bonds,canRecall,canRomance,grade,letter,marriage,type Character,type Friend} from './model';
import {bambooId,day,gifts,links,needs,places,roster,titles,today} from './roster';
import {interludes,stories} from './stories';

export const activities=['交谈','赠礼','论道','品茶','饮酒','游历','请教','切磋','约会','共炼','传音','委托','赠装'];
export const limits=[0,0,100,0,50,100,100,100,500,800,800,50,200];
const gains=[5,0,7,4,4,14,3,5,12,5,4,17,10];
export const chapters=['壹','贰','叁','肆','伍','陆','柒','捌'];
export const toName=(s:string)=>s.split('·')[0];
export function next(s:Character,p:Friend){
  const c=p.chapter;
  if(c>=8)return '全卷已完结';
  if(p.points<needs[c]!)return '好感达到 '+needs[c]!;
  if(c===3&&!p.travels)return '先一同游历一次';
  if(c===4&&!p.side)return '先完成任一支线';
  if(c===6&&p.side!==7)return '先完成三条支线';
  return '';
}
export function chapter(s:Character,i:number,c:number,choice:number){
  const b=bonds(s),p=b.people[i];
  if(!p||c!==p.chapter||next(s,p)||![0,1].includes(choice))return false;
  p.chapter++;if(choice)p.choices|=1<<c;
  p.mood=choice?3:1;add(p,c===7?60:35);
  if(c===7)p.ending|=1;
  b.gifts[roster[i]!.like]!++;
  return true;
}
export function sideGoals(p:Friend,i:number){
  const r=roster[i]!,v=stories[i]!,lines=interludes[i]!;
  return [
    [toName(v[1]!)+' · 寻访','交谈 '+Math.min(2,p.talks)+' / 2 次',p.talks>=2,lines[0]!],
    [r.token+' · 寄意','赠送过'+gifts[r.like]+'或'+gifts[r.fav],bit(p.sent,r.like)||bit(p.sent,r.fav),lines[1]!],
    [toName(v[3]!)+' · 同行','一起游历 '+Math.min(3,p.travels)+' / 3 次',p.travels>=3,lines[2]!]
  ] as const;
}
export function side(s:Character,i:number,k:number){
  const b=bonds(s),p=b.people[i];
  if(!p||!sideGoals(p,i)[k]?.[2]||p.chapter<k+2||bit(p.side,k))return false;
  p.side|=1<<k;add(p,20);b.gifts[roster[i]!.fav]!++;
  return true;
}
export function secret(s:Character,i:number,k:number){
  const b=bonds(s),p=b.people[i],key=roster[i]!;
  if(!p||bit(p.hidden,k))return false;
  if(k===0&&p.chapter>=5&&p.side===7&&bit(p.sent,key.fav)){
    p.hidden|=1;add(p,25);b.shards+=2;return true;
  }
  if(k===1&&p.chapter===8&&p.points===1000&&bit(p.hidden,0)){
    p.hidden|=2;p.ending|=4;p.skill=Math.min(10,p.skill+1);return true;
  }
  return false;
}
export function relationTitle(s:Character,i:number){
  const p=s.bonds?.people[i]??null;
  const r=grade(p,!!activePartner(s,i));
  if(i===bambooId&&p&&p.points>=800&&r<8)return canRomance(s,i)?'倾心':'知己';
  if(r>=6&&!canRomance(s,i))return r===7?'生死之交':'莫逆之交';
  return titles[r];
}
// These also serve as ordinary letters while the optional reader loads.
const friendNews=[
  '扫竹林时找到了师父的旧笔记。你可认得这枚印章？','新戏正缺一位挑错的行家。敢不敢坐头排？',
  '药圃里的兰花开了，正好给新来的学徒认一认。','药市上有桩奇事，我说给你听，你来猜个究竟。',
  '桥修好以后，咱们办场两岸的擂台赛吧！','关楼换班了。今夜的名册，劳烦你再帮我核一遍。',
  '冰下的红鱼浮上来透气了。开湖就在这几天。','纸舟在下游打了个转，那里八成还有一道暗渠。',
  '今天小火又替人点了三家灶，总算没烧糊饭。','铺子里来了个新学徒，头一天就会给账本画花边了。',
  '渡口的桃子熟了。把篮子带上，咱们去帮船家收桃！','庙后新立了一排石碑，刻的都是找回来的名字。',
  '今日市集开得早，替我瞧瞧米铺的价钱。','我把云阶编上了号。今天走到哪里，我一查就知道。',
  '学堂新收了几个学生，人人都想给老梅树画张像。','北门通车了，茶铺的长凳也添了两条。',
  '船家们在重排渡船的班次，过江前记得看看告示。','昨日的推演差了半刻。一起找找是哪里算错了？',
  '归墟今日开市，城里的孩子头一回见着海鱼了。','田边那五株草又冒了新芽。我画了张图，你也来瞧瞧。',
  '茶棚旁多了块指路牌。往后起雾，商队也认得这条路了。'
];
export function ordinaryLetter(s:Character,i:number){
  return canRomance(s,i)?roster[i]!.lines[1]!:friendNews[i]!;
}
// High affinity still gets a personal line on the friendship route.
const confidants=[
  '明日来试第九招吧。那一式的名字，该由咱们两个一起定。','你往台下一坐，我就知道，今儿有个敢挑我错音的行家。',
  '药圃那块空地归你试种。咱们说好，谁先收成谁请客。','上回那桩疑案，我想再听听你的看法。茶泡好了。',
  '背后就交给你了。过桥时咱们再比一回脚程！','点名时我多留了一块铜牌。你也是守过这座城的人。',
  '湖面结了新冰。还记得咱们辨钟声的法子吗？','新绘的水图先给你校一遍。挑得出错，渡口那碗面我请。',
  '小火肯听你的，劳烦这位大功臣把它从厨房领出来！','新炉开工，第一声铃留给老朋友敲。',
  '渡口的狐狸都认得你啦。报我的名字，船钱照旧得交！','灯上的字旁人未必肯认。你来读，我放心。',
  '账本上那笔人情还没算清。算了，咱们合伙再做一桩。','我在玉简上写了四个字，你看，故友来访。',
  '学堂缺个敢给我挑错的先生。你可不能推辞。','明日开城门，替我看看新贴的告示。字可还认得？',
  '船桨交给你，我偷个懒。江上能让我放心打盹的人可不多。','我重排了星盘。若再漏算了谁，还得请你提个醒。',
  '归墟的门向你敞着。咱们一同扛过潮，这点规矩自然免了。','今年第一把稻种给你留着。等收成了，咱们再比谁的谷穗长。',
  '往后你若在山里迷了路，就吹三短一长。我认得你的哨声。'
];
export function relationText(s:Character,i:number){
  const b=bonds(s),p=b.people[i]!,n=roster[i]!;
  if(!canRomance(s,i)){
    const rank=grade(p,false);
    if(rank>=6||i===bambooId)return confidants[i]??n.lines[1]!;
    return rank>=3?friendNews[i]!:n.lines[0]!;
  }
  const r=grade(p,!!marriage(b,i));
  if(i===bambooId&&p.points>=800&&r<8)return n.lines[2]!;
  return n.lines[r>=8?3:r>=6?2:r>=3?1:0]!;
}
export function talk(s:Character,i:number){
  const b=bonds(s),p=b.people[i]!,n=roster[i]!;
  const hour=Math.floor((s.clock+28800000)%day/(day/24));
  const around=links.find(([a,c],k)=>(a===i||c===i)&&bit(b.joints,k));
  const context=[
    canRomance(s,i)?(hour<6||hour>18?'灯还亮着，进来坐坐吧。':'趁着天光正好，我们出去走走。'):
      (hour<6||hour>18?'夜巡的队伍刚回来，有几桩新鲜事。':'天光正好，去看看山下的集市吧。'),
    s.sect===Math.floor(i/2)&&i<10?'方才师门还在问你的近况。':'今日有人从'+n.sect+'送来一封信。',
    '上回说过的「'+n.goal+'」，我又有了些眉目。',
    '这几日常梦见'+toName(stories[i]![Math.max(0,p.chapter-1)]!)+'那一幕。',
    around?'上回同你一齐使的「'+around[3]+'」，还记得么？':'你若得闲，带一份'+gifts[n.like]+'来就好。',
    s.clears[0]?'听说你闯过了青竹林，可曾受伤？':'青竹林里的狼群怕火，进山要小心。'
  ];
  return context[(p.talks+hour+i)%context.length]+' '+relationText(s,i);
}
const travelLines=['雨停时，你们用竹叶盛了最后一滴雨。','船行到月影正中，你们谁也没有再划桨。','你们猜中了同一盏灯的谜底。','踏雪的脚印绕了一圈，又在梅树下相遇。','你们为星空里最暗的一颗星取了名字。','渡船误了时辰，你们在岸上编了一对草环。'];
const friendTravel=[
  '你们循着竹林里的雨声，找到了山泉的源头。','船家指给你们看，寒潭里有一群通体透明的小鱼。',
  '你们各猜中三道灯谜，摊主加出的那道却谁也没猜出来。','循着雪地里的爪印，你们在老梅树下发现了一窝松鼠。',
  '你们对着星图校准方位，替观星台补上了一处漏标。','渡船晚了半个时辰，你们帮采药人把草药按产地分了筐。'
];
const travelText=(s:Character,i:number,place:number)=>(canRomance(s,i)?travelLines:friendTravel)[place]!;
// After the ordinary interaction is spent, a remaining story objective can
// advance immediately. This path cannot grant daily loot, affinity or petals.
export const sideActivities=[0,1,5] as const;
export function continueSide(s:Character,i:number,k:number,choice=0){
  const b=bonds(s),p=b.people[i],action=sideActivities[k];
  if(!p||action===undefined||!bit(p.acts,action)||p.chapter<k+2||bit(p.side,k)||sideGoals(p,i)[k]![2])return null;
  if(k===0){p.talks++;return talk(s,i)}
  if(k===1){
    const r=roster[i]!;
    if((choice!==r.fav&&choice!==r.like)||!b.gifts[choice])return null;
    b.gifts[choice]!--;p.sent|=1<<choice;p.likes|=1<<choice;
    return '已送出'+gifts[choice]+'，可回传记完成「'+(canRomance(s,i)?'寄意':'投其所好')+'」。';
  }
  if(!Number.isInteger(choice)||!travelLines[choice])return null;
  p.travels++;p.visits|=1<<choice;b.visited|=1<<choice;
  return travelText(s,i,choice);
}
export function act(s:Character,i:number,k:number,place=0){
  if(k>=8&&k<=10&&!canRomance(s,i))return null;
  const b=bonds(s),p=b.people[i],r=roster[i];
  if(!p||!r||!activities[k]||k===1||!places[place]||k===8&&p.chapter<5)return null;
  if(k===0&&bit(p.acts,0))return talk(s,i);
  const spouse=marriage(b,i);
  if(bit(p.acts,k)||p.points<limits[k]!||([9,10].includes(k)&&!spouse))return null;
  if(k===11&&s.paths.herbs<2)return null;
  if(k===9&&!s.paths.herbs)return null;
  if(k===7||k===12)return null; // Separate duel and equipment transactions.
  p.acts|=1<<k;
  let msg='';
  if(k===0){p.talks++;msg=talk(s,i)}
  if(k===2||k===6){s.paths.wisdom++;p.train+=150;msg=(k===2?'互证道法':'请教「'+r.skill+'」')+'，心得 +1。'}
  if(k===3){msg='清茶入盏。「若要挑一样心头好，我选'+gifts[r.fav]+'。」';p.likes|=1<<r.fav}
  if(k===4){msg='说起「'+toName(stories[i]![1]!)+'」，话匣子打开了。「唯独'+gifts[r.hate]+'，我实在喜欢不来。」';p.likes|=1<<r.hate}
  if(k===5||k===8){
    p.travels++;p.visits|=1<<place;b.visited|=1<<place;
    const g=(place+i+p.travels)%12;b.gifts[g]!++;
    msg=travelText(s,i,place)+' 获得'+gifts[g]+'。';
    if(k===8&&spouse)spouse.petals++;
  }
  if(k===9){s.paths.herbs--;const count=1+Number((b.day+i)%4===0);s.pills[2]!+=count;s.crafted+=count;msg='合炉炼成清心丹 ×'+count+'。'}
  if(k===10)msg=r.lines[3]!;
  if(k===11){s.paths.herbs-=2;b.gifts[r.like]!++;msg='交付灵草 ×2，收到回礼「'+gifts[r.like]+'」。'}
  const delta=add(p,gains[k]!+(p.mood===1&&k===0?1:0));p.mood=1;
  return msg+(delta?' 好感 +'+delta:'');
}
export function aid(s:Character,i:number){
  const b=bonds(s),p=b.people[i];
  if(!p?.need||s.pills[2]!<1)return false;
  if(p.need===1){p.lv=Math.min(80,p.lv+1);letter(b,i,8,s.clock,roster[i]!.fav)}
  p.need=0;p.mood=1;s.pills[2]!--;add(p,30);
  return true;
}
export function vow(s:Character,i:number,step:number){
  if(!canRomance(s,i))return false;
  const b=bonds(s),p=b.people[i];
  if(!p||!Number.isInteger(i))return false;
  const spouse=marriage(b,i);
  if(step===3){
    if(!spouse)return false;
    p.points=Math.max(350,p.points-150);p.confess=p.token=false;
    p.partnerDays=0;
    b.partners.splice(b.partners.indexOf(spouse),1);
    if(b.partner===i)b.partner=b.partners[0]?.id??-1;
    return true;
  }
  // Her paired bells are a separate invitation. No chapter rewards, other
  // partners' tokens or ordinary proposal requirements are consumed here.
  const bamboo=i===bambooId&&!!s.clears[0];
  if(bamboo){
    if(spouse||step!==2||p.points<800)return false;
    p.confess=true;p.token=true;
    delete b.bambooPending;
  }else if(spouse||p.points<700||p.chapter<7)return false;
  if(step===0&&!p.confess){p.confess=true;return true}
  if(step===1&&p.confess&&!p.token&&b.gifts[5]!>0){
    b.gifts[5]!--;p.token=true;add(p,30);return true;
  }
  if(step===2&&(bamboo||s.lv>=9&&p.chapter===8)&&p.token&&p.confess&&p.points>=800){
    b.partners.push({id:i,wedding:s.clock,dual:true,home:0,pledge:0,decor:0,petals:0});
    b.partner=i;p.partnerDays=0;p.ending|=2;p.mood=1;
    if(!bamboo)letter(b,i,9,s.clock,5);return true;
  }
  return false;
}
export function joint(s:Character,k:number){
  const b=bonds(s),l=links[k];
  if(!l||bit(b.joints,k)||!activeLinks(s,l[0],l[1]))return false;
  b.joints|=1<<k;add(b.people[l[0]]!,15);add(b.people[l[1]]!,15);b.shards+=2;
  return true;
}
export function household(s:Character,k:number,i?:number){
  const m=activePartner(s,i);
  if(!m)return false;
  const b=bonds(s);
  if(k===0){m.dual=!m.dual;return true}
  if(k>=1&&k<=3){m.home=k-1;return true}
  if(k===4&&m.pledge<14&&(m.petals>=2||b.medals>=3)){
    if(m.petals>=2)m.petals-=2;else b.medals-=3;
    m.pledge++;return true;
  }
  if(k===5&&canRecall(s,m)){
    m.decor=Math.floor((today(s.clock)-today(m.wedding))/7);
    m.petals+=2;add(b.people[m.id]!,25);return true;
  }
  return false;
}
export function flyingPartner(b:ReturnType<typeof bonds>){
  const ready=(i:number)=>b.people[i]?.chapter===8&&b.people[i]?.points===1000;
  if(ready(b.partner))return b.partner;
  return b.partners.find(m=>ready(m.id))?.id??b.people.findIndex((_,i)=>ready(i));
}
export function ascend(s:Character){
  const b=bonds(s);
  if(s.lv<80||!b.victories)return false;
  const friend=flyingPartner(b);
  if(friend<0)return false;
  if(!b.ascend){b.ascend=1;b.flying=friend;return true}
  if(b.ascend===1&&bit(b.victories,6)){b.ascend=2;b.heroArt++;return true}
  return false;
}
