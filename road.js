/* 云岫问仙 · 百日问道。所有角色共用逐重修为表。 */
(function(root){
'use strict';
const day=86400000;
const originalRate=lv=>(2+lv*.22)*(1+Math.floor(lv/9)*.42)*.25;
// Level is zero-based. Keep the previous first-rank anchor at every
// breakthrough. All stat sources use the same unrounded coefficient.
const rankPercents=[100,110,120,135,145,155,180,190,215];
const rankPercent=lv=>rankPercents[lv%9];
const rankPower=lv=>1.099**(lv-lv%9)*rankPercent(lv)/100;
// Base XP per minute. Only convert to seconds at the settlement boundary.
const practice=[[30,3],[87,9],[223,8],[364,10],[538,12],[746,14],[988,16],[1264,18],[1576,19]];
function baseMinute(lv){
  if(lv===80)return 0;
  const [start,step]=practice[Math.floor(lv/9)];
  return start+step*(lv%9)+(lv>=4&&lv<9?2:0);
}
const baseRate=lv=>baseMinute(lv)/60;
// V20.46 cuts the cost of the next step from 炼气四重 through 化神.
// Keep banked XP in the same units. Automatic promotion stops at each gate.
// One row per realm. The final rank is the cap. See tests/xp-curve.cjs.
const xp=[
  39,63,139,318,942,1950,4920,9180,13920,
  29612,37566,46748,57263,69222,82736,97922,114901,133796,
  224665,249173,275286,306344,335976,367356,396715,427553,459904,
  637476,678380,720849,764905,823543,877987,941461,1007522,1083581,
  1375065,1468468,1565201,1655564,1758817,1865513,1975690,2078617,2184575,
  2943103,3082070,3224632,3386279,3536439,3690280,3864274,4025892,4191277,
  4973517,5173004,5377050,5606691,5820364,6038709,6283967,6512170,6745158,
  7878122,8188140,8505891,8859590,9193683,9535786,9915948,10274968,10642276,
  12139483,12508750,12848384,13193506,13506838,13862475,14185259,14512528,0,
  0
];
const need=lv=>xp[lv];
const remaining=xp.slice();
for(let i=79;i>=0;i--)remaining[i]+=remaining[i+1];
const enough=s=>s.xp>=remaining[s.lv];
const ready=s=>s.lv<80&&s.xp>=need(s.lv);
const init=()=>({marks:Array(9).fill(0),xpVersion:1});

// Historical costs only. Import the earned percentage once, then carry
// surplus XP in original units. Elapsed time never awards or blocks XP.
const previous=[
  30,54,120,435,1177,2534,6514,12155,18443,
  36012,46582,58898,73086,89274,107587,128153,151097,176546,
  263194,287964,313944,344858,373446,403288,430263,458230,487201,
  635241,673330,712692,753339,808010,858197,916835,977582,1047588,
  1328304,1417383,1509540,1595423,1693594,1794936,1899480,1996911,2097117,
  2544920,2667341,2793063,2935519,3068226,3204326,3358139,3501415,3648177,
  4330337,4505349,4684424,4885895,5073553,5265379,5480774,5681400,5886300,
  6845707,7085147,7329488,7602905,7857583,8117278,8407431,8677706,8953117,
  10218006,10534271,10825851,11122313,11392221,11698056,11976416,12258796,
];
const beforeFoundation=[20600,23550,29656,37803,47204,52425,57913,63667,69689];
const beforeOpening=[30,31,57,100,135,174,249,332,423,916,1449,5649,19322,47204,84291,102956,107229,111503];
function priorNeed(lv,pace){
  if(pace===4)return previous[lv];
  if(lv<18){
    if(pace===undefined)return beforeOpening[lv];
    return pace===2&&lv>=9?beforeFoundation[lv-9]:previous[lv];
  }
  const r=Math.floor(lv/9),minutes=[800,1280,1760,2240,2720,3040,3780][r-2];
  return Math.round(minutes*60*originalRate(lv)*(1.8+r*.1));
}
function migrateXP(s){
  const old=s.road;
  if(old.xpVersion===1){
    if(old.pace!==undefined||old.time!==undefined)throw Error('百日问道记录无效');
    return;
  }
  if(old.xpVersion!==undefined||![undefined,2,3,4].includes(old.pace))throw Error('百日问道存档版本无效');
  if(!Number.isSafeInteger(old.time)||old.time<0||old.time>100*day)throw Error('百日问道记录无效');
  if(s.lv<80&&!(s.sex===null&&s.lv===0&&s.kills===0&&s.breaths===0)){
    const prior=priorNeed(s.lv,old.pace),cost=need(s.lv);
    const scaled=s.xp>=prior?cost+(s.xp-prior):cost*(s.xp/prior);
    s.xp=Math.min(1e14,Math.max(s.xp,Math.round(scaled*1e6)/1e6));
  }
  s.road={marks:old.marks,xpVersion:1};
}
// forge is the reference progression for simulations, never an upgrade limit.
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
    case 'forge': label='穿戴装备强化至 +'+k;value=s.equip.filter(g=>g?.forge>=k).length;page='bag';break;
    case 'pet': label='最高灵宠等级';value=peak(pets(s),'lv');page=2;break;
    case 'evo': label='进化一只灵宠';value=pets(s).filter(p=>p.evo).length;page=2;break;
    case 'art': label='法宝阶数';value=x.artLv;page=3;break;
    case 'awake': label='唤醒任一器灵';value=G.X.spiritCount(x);page=3;break;
    case 'spells': label='法术达 '+k+' 重';value=s.known.filter(v=>v>=k).length;page='spells';break;
    case 'style': label='心法达 '+k+' 重';value=x.mastery.filter(v=>v>=k).length;page=6;break;
    case 'mark': label='穿戴灵纹装备';value=s.equip.filter(g=>g?.mark>=k).length;page='bag';break;
    case 'relic': label='拥有任意一件神装';value=G.divineCount(s);page=4;break;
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
function opponent(G,id,legacy=false,previous=false){
  const chapter=chapters[id-1],z=chapter.z,base=G.monster(z,G.zones[z].mobs.length-1);
  const k=1.099**chapter.lv;
  const health=legacy?[740,2204,3360,4214,4708,5120,8470,9700,46800]:[740,2400,4180,6450,8360,11200,17500,22200,49300];
  const attack=legacy?[27,47,59,69,76,78,108,121,280]:[27,49,63,78,89,95,134,155,290];
  if(!legacy&&!previous&&id===9){health[8]=51200;attack[8]=266}
  return {id:base.id,hp:Math.round(k*health[id-1]),atk:Math.round(k*attack[id-1]),def:Math.round(k*(4+id))};
}
const api={day,baseRate,baseMinute,rankPower,rankPercent,need,enough,ready,init,migrateXP,limit,unlock,chapters,rewards,has,bonus,goal,claim,opponent};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else root.YunRoad=api;
})(globalThis);
