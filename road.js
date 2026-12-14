/* 云岫问仙 · 百日问道。以实际结算的修行时长推进，不看登录天数。 */
(function(root){
'use strict';
const day=86400000;
// The last Qi step takes 5h and the first Golden Core step takes 13h20.
// The nine intervening steps total 84h, so Golden Core opens on day 4.
const qiSeconds=[30,90,180,600,1500,3000,7200,12600,18000];
const foundationMinutes=Array.from({length:9},(_,i)=>360+50*i);
// Minutes per promotion, including the final gate of each realm.
// 渡劫九重 is the cap, leaving just eight promotions in the last row.
const laterMinutes=[
  [ 800, 840, 880, 930, 970,1010,1040,1070,1100], // 金丹 6d
  [1130,1160,1190,1220,1270,1310,1360,1410,1470], // 元婴 8d
  [1530,1590,1650,1700,1760,1820,1880,1930,1980], // 化神 11d
  [2030,2080,2130,2190,2240,2290,2350,2400,2450], // 炼虚 14d
  [2510,2560,2610,2670,2720,2770,2830,2880,2930], // 合体 17d
  [2990,3040,3090,3150,3200,3250,3310,3360,3410], // 大乘 20d
  [3460,3510,3550,3590,3620,3660,3690,3720]       // 渡劫 20d
];
const baseRate=lv=>(2+lv*.22)*(1+Math.floor(lv/9)*.42)*.25;
const at=[0],xp=[];
for(let lv=0;lv<80;lv++){
  const r=Math.floor(lv/9);
  const ms=r===0?qiSeconds[lv]*1000:r===1?foundationMinutes[lv-9]*60000:
    laterMinutes[r-2][lv%9]*60000;
  at.push(at[lv]+ms);
  // Interpolate 200% to 260% across all 62 late promotions. This also
  // smooths the XP-limited wait for players whose cycles are already full.
  const factor=lv===0?2:r===0?1.09:r===1?(109+9*(lv-8))/100:2+.6*(lv-18)/61;
  xp.push(Math.round(ms/1000*baseRate(lv)*factor));
}
const ends=Array.from({length:9},(_,i)=>at[Math.min((i+1)*9,80)]);
const days=ends.map((end,i)=>(end-(ends[i-1]||0))/day);
xp.push(0);
const need=lv=>xp[lv];
const remaining=xp.slice();
for(let i=79;i>=0;i--)remaining[i]+=remaining[i+1];
const enough=s=>s.xp>=remaining[s.lv];
const left=s=>s.lv===80?0:Math.max(0,at[s.lv+1]-s.road.time);
const ready=s=>s.lv<80&&!left(s)&&s.xp>=xp[s.lv];
const realmProgress=s=>s.lv===80?1:Math.max(0,Math.min(1,(s.road.time-at[s.lv])/(at[s.lv+1]-at[s.lv])));
const init=()=>({time:0,marks:Array(9).fill(0),pace:4});
// Freeze the V11.18 thresholds for converting both V11.18 and older saves.
const v18At=at.slice(0,19);
for(let lv=18;lv<80;lv++){
  const r=Math.floor(lv/9);
  v18At.push(v18At[lv]+[5,8,11,15,17,19,21][r-2]*day/(r===8?8:9));
}
function v18Need(lv){
  const r=Math.floor(lv/9);
  const costTime=r===5?14*day/9:v18At[lv+1]-v18At[lv];
  return Math.round(costTime/1000*baseRate(lv)*(1.8+r*.1));
}
// Map the banked time segment, even if the player is waiting at an
// earlier manual gate. Shorter schedules never take away earned hours.
function convertTime(s,from,to){
  const time=s.road.time;
  let i=s.lv;
  if(time<from[i]||time>=from[from.length-1])return;
  while(time>=from[i+1])i++;
  const fraction=(time-from[i])/(from[i+1]-from[i]);
  s.road.time=Math.max(time,to[i]+Math.floor(fraction*(to[i+1]-to[i])));
}
function convertXP(s,prior){
  const increase=xp[s.lv]-prior;
  if(increase>0)s.xp=Math.min(1e14,s.xp+Math.min(1,s.xp/prior)*increase);
}
// V11.17 used 3h–5h steps, then 5, 9 and 12 days for the next
// three realms. Both schedules meet again at the start of 炼虚 (day 28).
const priorAt=at.slice(0,10);
for(let lv=9;lv<45;lv++){
  const duration=lv<18?(180+15*(lv-9))*60000:[5,9,12][Math.floor(lv/9)-2]*day/9;
  priorAt.push(priorAt[lv]+duration);
}
const priorFoundationXP=[20600,23550,29656,37803,47204,52425,57913,63667,69689];
// A v11.16 save can already have passed the new character's next
// milestone. Keep earned ranks, completion fractions and banked surplus.
function migrateOpening(s){
  const road=s.road;
  if(road.pace===2)return;
  if(road.pace!==undefined)throw Error('周天版本无效');
  const i=s.lv;
  if(i>0&&i<18){
    const durations=[30,45,75,120,150,180,240,300,360,
      ...[8,12,40,115,240,410,550,700,780].map(m=>m*60)];
    const start=durations.slice(0,i).reduce((a,b)=>a+b)*1000;
    if(road.time>=start){
      const earned=Math.min(1,(road.time-start)/(durations[i]*1000));
      road.time=Math.max(road.time,priorAt[i]+Math.floor(earned*(priorAt[i+1]-priorAt[i])));
      const prior=[30,31,57,100,135,174,249,332,423,916,1449,5649,19322,47204,84291,102956,107229,111503][i];
      const target=i<9?xp[i]:priorFoundationXP[i-9];
      if(target>prior&&s.xp<target)s.xp+=Math.min(s.xp/prior,1)*(target-prior);
    }
  }
  road.pace=2;
}
function migratePace(s){
  const road=s.road;
  if(road.pace===4)return;
  if(road.pace!==3){
    migrateOpening(s);
    if(s.lv>=9&&s.lv<45)convertTime(s,priorAt,v18At);
    if(s.lv>=9&&s.lv<18)convertXP(s,priorFoundationXP[s.lv-9]);
  }
  if(s.lv>=18&&s.lv<80){
    convertTime(s,v18At,at);
    convertXP(s,v18Need(s.lv));
  }
  road.pace=4;
}
const limits=[
  [2,5,1,1],[3,8,2,2],[4,12,3,3],[5,16,4,4],[6,20,5,5],
  [7,23,6,6],[8,25,7,7],[9,27,8,8],[10,28,9,9]
].map(([forge,pet,art,style])=>({forge,pet,art,style}));
function limit(lv){
  if(lv<76)return limits[Math.floor(lv/9)];
  return {forge:lv===80?12:11,pet:lv>=79?30:29,art:lv>=78?10:9,style:lv>=79?10:9};
}
function unlock(lv,key,current=limit(lv)[key]){
  for(let i=lv+1;i<=80;i++)if(limit(i)[key]>current)return i;
  return null;
}
// Three tasks per chapter. Progress is derived from real achievements or
// equipped items until claimed. Claims remain earned even after a gear swap.
const total=a=>a.reduce((n,v)=>n+v,0);
const pets=s=>s.paths.pets.filter(Boolean);
const peak=(a,k)=>Math.max(0,...a.map(v=>v[k]));
const clear=(z,t=0,count=1)=>[t?'tier':'zone',z,t||count];
const tower=n=>['tower',0,n];
const forge=n=>['forge',n,4];
const chapters=[
  ['初入云山',0,14, '疾风','每三回合攻击提高 30%', [clear(0),['homes',0,3],forge(1)]],
  ['赤谷炼心',2,14, '余烬','每三回合灼去 3% 气血上限', [clear(1,1),['evo',0,1],tower(10)]],
  ['幽冥照胆',3,13, '截脉','全程治疗效果减半', [['art',0,3],clear(2,1),['spells',3,2]]],
  ['云阙试锋',4,13, '裂甲','敌方攻击额外忽略 30% 防御', [['style',4,1],['mark',1,2],tower(28)]],
  ['雷池悟法',5,12, '惊雷','敌方施法会额外延迟法术一回合', [['awake',0,1],clear(3,2),forge(6)]],
  ['大荒镇岳',6,12, '磐石','前三回合自动攻击伤害降低 35%', [['style',6,2],clear(5,1),tower(46)]],
  ['星海听潮',7,12, '归潮','每三回合敌方回复 4% 气血上限', [['pet',0,25],clear(4,2),clear(6,0,10)]],
  ['青丘破妄',8,11, '镜心','暴击伤害倍率最高为 130%', [forge(9),tower(65),clear(7,1)]],
  ['天门问道',9,12, '劫雷','每三回合灼去 6% 气血上限，同时治疗减半', [['relic',0,1],clear(8,1),clear(9,0,10)]]
].map(([name,z,turns,rule,desc,tasks],i)=>({name,z,turns,rule,desc,tasks,lv:9*i+8}));
const rewards=[['气血','hp'],['防御','def'],['攻击','atk'],['法术威力','arts']];
const has=(s,chapter,index)=>!!(s.road.marks[chapter]&(1<<index));
function bonus(s,a){
  for(const mask of s.road.marks){
    if(mask&1)a.hp++;
    if(mask&2)a.def++;
    if(mask&4)a.atk++;
    if(mask&8)a.arts++;
  }
}
function goal(G,s,c,j){
  const chapter=chapters[c],lv=c*9+3*j;
  const [kind,k,n]=chapter.tasks[j],x=s.paths;
  let label,page,value;
  switch(kind){
    case 'zone': label='通关'+G.zones[k].name;value=s.clears[k];page='zones';break;
    case 'tier': label=G.zones[k].name+' · '+G.tiers[n].name;value=x.depths[k];page='zones';break;
    case 'tower': label='通天塔层数';value=x.floor;page=8;break;
    case 'homes': label='洞府建筑总等级';value=total(x.build);page=1;break;
    case 'forge': label='部位强化至 +'+k;value=s.forge.filter(v=>v>=k).length;page='bag';break;
    case 'pet': label='最高灵宠等级';value=peak(pets(s),'lv');page=2;break;
    case 'evo': label='进化一只灵宠';value=pets(s).filter(p=>p.evo).length;page=2;break;
    case 'art': label='法宝阶数';value=x.artLv;page=3;break;
    case 'awake': label='唤醒任一器灵';value=G.X.spiritCount(x);page=3;break;
    case 'spells': label='法术达 '+k+' 重';value=s.known.filter(v=>v>=k).length;page='spells';break;
    case 'style': label='心法达 '+k+' 重';value=x.mastery.filter(v=>v>=k).length;page=6;break;
    case 'mark': label='穿戴灵纹装备';value=s.equip.filter(g=>g?.mark>=k).length;page=5;break;
    case 'relic': label='拥有上古专属神装';value=[...s.equip,...s.vault].filter(g=>g?.seal!=null).length;page=4;break;
  }
  const target=kind==='tier'?1:n;
  if(kind==='tier')value=+(value>=n);
  return {lv,label,page,target,value:Math.min(value,target),done:has(s,c,j),ready:s.lv>=lv&&value>=target};
}
function claim(G,s,id){
  const c=Math.floor(id/3),j=id%3;
  if(!Number.isInteger(id)||id<0||!chapters[c])return '无此历练';
  const t=goal(G,s,c,j);
  if(t.done)return '道印已点亮';
  if(!t.ready)return '尚未达成历练目标';
  s.road.marks[c]|=1<<j;
  G.log(s,chapters[c].name+' · '+t.label+'，'+rewards[j][0]+' +1%。','gold');
  return '';
}
function opponent(G,id){
  const chapter=chapters[id-1],z=chapter.z,base=G.monster(z,G.zones[z].mobs.length-1);
  const k=1.099**chapter.lv;
  return {id:base.id,hp:Math.round(k*[740,2204,3360,4214,4708,5120,8470,9700,46800][id-1]),
    atk:Math.round(k*[27,47,59,69,76,78,108,121,280][id-1]),def:Math.round(k*(4+id))};
}
const api={at,days,ends,day,baseRate,need,enough,ready,left,realmProgress,init,migratePace,limit,unlock,chapters,rewards,has,bonus,goal,claim,opponent};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.YunRoad=api;
})(globalThis);
