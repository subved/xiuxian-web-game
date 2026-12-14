/* 云岫问仙 · 时钟、战斗和物品。这里不依赖 DOM，在线和离线共用同一套规则。 */
(function (root) {
  'use strict';
  const realms = ['炼气','筑基','金丹','元婴','化神','炼虚','合体','大乘','渡劫'];
  const digits = '一二三四五六七八九';
  // The saved level is zero-based. There is no extra rank beyond 渡劫九重.
  const MAX = realms.length * 9 - 1, CAP = 8 * 3600 * 1000, BAG = 48;
  const realm = n => Math.floor(n/9);
  const rank = n => realms[realm(n)] + digits[n%9] + '重';
  const atGate = s => s.lv<MAX && s.lv%9===8;
  const pacing = [5,4.5,4,3.5,3.2,3,2.8,2.65,2.5];
  const baseNeed = n => Math.round(20 * 1.165**Math.min(44,n) * 1.095**Math.max(n-44,0)) * 5;
  const need = n => n>=MAX ? 0 : Math.round(baseNeed(n)*pacing[realm(n)]);
  const slots = ['灵剑','法袍','玉佩','灵戒'];
  const props = ['攻击','防御','气血','攻击'];
  const qualities = ['凡品','良品','珍品','玄品','仙品','神品'];
  const roots = [
    {name:'金',key:'crit',value:6},
    {name:'木',key:'hp',value:15},
    {name:'水',key:'arts',value:15},
    {name:'火',key:'atk',value:10},
    {name:'土',key:'def',value:20}
  ];
  const grades = [
    {name:'黄阶',speed:10},{name:'玄阶',speed:20},{name:'地阶',speed:35},{name:'天阶',speed:50}
  ];
  const affixes = {
    atk:{name:'锋锐',label:'攻击',scale:1},
    def:{name:'磐石',label:'防御',scale:1.5},
    hp:{name:'长生',label:'气血',scale:1.5},
    crit:{name:'会心',label:'暴击率',scale:.5},
    critDmg:{name:'破势',label:'暴击伤害',scale:2},
    arts:{name:'通玄',label:'法术威力',scale:1.5},
    speed:{name:'聚气',label:'修炼速度',scale:1},
    stones:{name:'寻宝',label:'妖兽灵石',scale:2}
  };
  const rolls = [[1,1,2],[1,3,4],[2,4,6],[3,5,8],[4,7,10],[5,12,16]];
  const relics = [
    {name:'太初剑',skill:'诛邪',effect:'对首领与试炼法相伤害 +35%'},
    {name:'九霄袍',skill:'御虚',effect:'受到的伤害 −20%'},
    {name:'长生佩',skill:'归元',effect:'每回合回复最大气血的 3%'},
    {name:'乾坤戒',skill:'纳灵',effect:'修炼速度 +45%'}
  ];
  const dropOdds={mob:10000,boss:1000};
  const divine=it=>it?.q===5;
  const divineCount=s=>s.vault.length+s.equip.filter(divine).length;
  const rand=(rng,size)=>Math.floor(rng()*size);
  function rollFate(rng){
    const root=rand(rng,roots.length),p=rng();
    const grade=p<.03?3:p<.18?2:p<.50?1:0;
    const apt=Array.from({length:3},()=>40+rand(rng,61));
    if(Math.max(...apt)<70)apt[rand(rng,3)]=70+rand(rng,31);
    return {root,grade,apt};
  }
  function reroll(s,rng=Math.random){
    if(s.sex!==null)return '踏入仙途后无法重测';
    s.fate=rollFate(rng);return '';
  }
  function aptitude(s,school){
    const value=s.fate.apt[school];
    return {value,bonus:Math.floor(value/2),discount:Math.floor(value/4)};
  }
  function bonuses(s,equipment=s.equip){
    const root=roots[s.fate.root];
    const a={atk:0,def:0,hp:0,crit:0,critDmg:0,arts:0,speed:grades[s.fate.grade].speed,stones:0};
    a[root.key]+=root.value;
    for(const g of equipment)if(g)for(const [key,val] of g.mods)a[key]+=val;
    if(divine(equipment[3]))a.speed+=45;
    return a;
  }
  const pills = [
    {name:'聚灵丹', icon:2, cost:65, seconds:60, cooldown:90000, desc:'立即获得 60 秒静修的修为。药力需 90 秒化开，期间可照常破境。'},
    {name:'赤阳丹', icon:12, cost:95, desc:'攻击提高 40%，持续 10 分钟。重复服用延长时间。'},
    {name:'清心丹', icon:13, cost:110, desc:'修炼速度提高 100%，持续 10 分钟。重复服用延长时间。'}
  ];
  const schools = [
    { name:'青云剑宗', motto:'一剑乘风，万里青云。', perk:'攻击 +15%', icon:8, skill:'剑修' },
    { name:'灵犀谷', motto:'草木有灵，生息不绝。', perk:'修炼速度 +25%', icon:10, skill:'灵修' },
    { name:'玄天门', motto:'引雷入体，山海为盾。', perk:'气血 +25%', icon:11, skill:'体修' }
  ];
  // extra = additional attack multiplier, heal = fraction of max HP.
  const spells = [
    ['流云剑诀',3,1.5,0,0,'飞剑追击'],
    ['万剑归宗',5,3.5,0,0,'剑阵齐发'],
    ['斩月式',7,5,.08,0,'斩月回生'],
    ['回春术',3,.65,.12,0,'灵叶回春'],
    ['缠藤咒',5,1.65,0,1,'藤蔓束缚'],
    ['枯木逢春',6,2.6,.25,0,'万木复苏'],
    ['惊雷诀',4,1.9,0,0,'雷霆落下'],
    ['玄武印',5,1.25,.06,1,'玄武镇压'],
    ['九霄雷狱',7,3.8,0,1,'天雷降世']
  ].map(([name,cd,mul,heal,stun,flavor],id)=>({
    id,name,cd,mul,heal,stun,flavor,school:Math.floor(id/3),lv:[0,4,13][id%3],price:[0,160,850][id%3]
  }));
const beasts = [
    '青岚狼','碧鳞蛇','九尾灵狐','夜翼蝠','玄冰蝎','啸月白虎','噬焰鸦','熔岩巨灵',
    '赤炎牛王','幽魂使','紫睛魔猿','九幽蛟龙','镇门金狮','金雷麒麟','焚天神凰','太古苍龙',
    '瘴云蟾','铁甲鳄','枯骨灵鹿','镇泽玄武','逐星鲨','赤甲蟹将','噬魂海妖','吞星巨鲲',
    '金翎鹏','六牙白象','赤发夜叉','不动明王','紫电豹','霜羽雷鸮','三首狱犬','灭世雷龙'
  ];
  // Elite positions are one-based like the route shown to the player. Only the last node is a boss.
  const zones = [
    ['青竹林',0,'青竹','竹海深处，狐火引路。',[0,1,0,3,1,2],[3],1,1,'#8ddfb4'],
    ['寒月洞',5,'霜华','月光落在冰封的洞口。',[3,4,0,3,4,5],[3,5],2.6,1,'#9fdbff'],
    ['赤焰谷',12,'赤霄','熔岩翻涌，业火不熄。',[6,7,4,6,3,7,8],[3,6],6.1,1.12,'#ffa679'],
    ['幽冥渊',21,'幽冥','幽雷响起，深渊苏醒。',[9,10,3,1,9,10,11],[3,6],15,1.28,'#d7b0ff'],
    ['凌霄殿',31,'凌霄','金阙云开，神凰振羽。',[12,13,6,12,7,6,13,14],[3,7],39,1.5,'#ffce78'],
    ['天外天',41,'太虚','苍龙盘踞，天门之外还有天。',[13,14,12,9,13,12,14,15],[3,7],98,1.72,'#ffe8a4'],
    ['大荒泽',50,'沧溟','瘴雾漫过枯林，玄武背负古碑浮出水泽。',[16,17,18,1,16,17,10,18,19],[3,6,8],230,1.94,'#90e0bc'],
    ['葬星海',59,'星澜','星河倒悬入海，巨鲲一息吞尽千星。',[20,21,22,17,21,20,9,22,23],[3,6,8],540,2.16,'#a4c8ff'],
    ['浮屠天宫',68,'梵天','钟鸣九霄，金身法相镇守最后一重天门。',[24,25,26,12,24,25,13,24,26,27],[3,6,9],1250,2.4,'#ffd28b'],
    ['太初雷狱',76,'劫天','万雷归一，雷龙在劫云中睁开双眼。',[28,29,30,13,29,28,26,30,29,28,30,31],[3,6,8,11],2600,2.75,'#d6b2ff']
  ].map(([name,lv,prefix,desc,mobs,elites,scale,difficulty,color],i)=>({
    i,name,lv,prefix,desc,mobs,elites,scale,difficulty,color,boss:mobs.at(-1),
    power:Math.round(scale*difficulty*[340,380,410,450,500,570,670,775,900,1150][i])
  }));
  // Name, description, attack multiplier, fraction of defense pierced, extra max HP damage, self healing.
  const powers=[
    ['狐火','造成 165% 伤害',1.65],
    ['霜牙','造成 145% 伤害，忽略一半防御',1.45,.5],
    ['浴火','造成 150% 伤害，回复自身 8% 气血',1.5,0,0,.08],
    ['蚀魂','额外扣除你 6% 的最大气血',1,0,.06],
    ['凰焰','造成双倍伤害',2],
    ['逆鳞','造成 180% 伤害，忽略一半防御',1.8,.5],
    ['玄甲回潮','造成 160% 伤害，回复自身 12% 气血',1.6,0,0,.12],
    ['星海鲸吞','造成 150% 伤害，额外扣除你 10% 的最大气血',1.5,0,.1],
    ['明王破障','无视防御，造成 180% 伤害',1.8,1],
    ['万雷归墟','造成双倍伤害，无视一半防御，额外扣血 12%',2,.5,.12]
  ];
  const elitePower=['重击','造成 150% 伤害',1.5];
  const isBoss=b=>b.w===zones[b.z].mobs.length-1;
  const elite=(z,w)=>zones[z].elites.includes(w+1);
  const nodeType=(z,w)=>isBoss({z,w})?'首领':elite(z,w)?'精英':'妖兽';
  // The telegraph and the actual attack share the same timing, including in trials.
  function special(b,turn=b.turn+1){
    if(isBoss(b))return turn%4===0?powers[b.z]:null;
    return elite(b.z,b.w)&&turn%3===0?elitePower:null;
  }
  const missions = [
    ['凝神吐纳','在洞府凝神吐纳一次','home',s=>s.breaths>0||s.lv>=8,30],
    ['初探秘境','通关一次青竹林','zones',s=>s.clears[0]>0,60],
    ['灵宝加身','穿戴任意一件装备','bag',s=>s.equip.some(Boolean),60],
    ['拜入仙门','加入一个宗门','sect',s=>s.sect>=0,100],
    ['初习仙术','学会并装配一门法术','spells',s=>s.active.length>0,100],
    ['炉火初燃','在丹房炼制一枚丹药','pills',s=>s.crafted>0,150],
    ['寒月试炼','通关寒月洞','zones',s=>s.clears[1]>0,260],
    ['筑就道基','突破至筑基期','home',s=>s.lv>=9,400],
    ['烈焰淬身','通关赤焰谷','zones',s=>s.clears[2]>0,600],
    ['金丹大道','突破至金丹期','home',s=>s.lv>=18,1000],
    ['踏破幽冥','通关幽冥渊','zones',s=>s.clears[3]>0,1500],
    ['凌霄之巅','通关凌霄殿','zones',s=>s.clears[4]>0,2200],
    ['苍龙问道','通关天外天','zones',s=>s.clears[5]>0,5000],
    ['雾锁大荒','通关大荒泽','zones',s=>s.clears[6]>0,6000],
    ['星河归海','通关葬星海','zones',s=>s.clears[7]>0,8000],
    ['天宫问心','通关浮屠天宫','zones',s=>s.clears[8]>0,9000],
    ['渡劫圆满','修至渡劫九重','home',s=>s.lv===MAX,10000],
    ['万雷归寂','通关太初雷狱','zones',s=>s.clears[9]>0,20000]
  ];
  // Indexed by the destination realm. Conditions without a cost are milestones.
  const gates = [
    null,
    {name:'洗髓筑基', rules:[['zone',1,0],['pill',1,0]]},
    {name:'三花聚顶', rules:[['zone',1,1],['craft',3],['stones',200]]},
    {name:'碎丹成婴', rules:[['zone',3,2],['skills',2,1],['pill',3,2]]},
    {name:'元神出窍', rules:[['zone',3,3],['skills',1,3],['stones',1000]]},
    {name:'炼神还虚', rules:[['zone',5,4],['forge',8],['pill',5,2]]},
    {name:'神形合一', rules:[['zone',1,6],['temper',4,3],['trial',1]],
      trial:{title:'归一心劫',z:3,scale:210}},
    {name:'万法归一', rules:[['zone',1,7],['skills',2,5],['stones',5000],['trial',1]],
      trial:{title:'涅槃火劫',z:4,scale:500}},
    {name:'引雷淬体', rules:[['zone',1,8],['temper',4,5],['elixirs',9],['trial',1]],
      trial:{title:'九霄雷劫',z:5,scale:1120}}
  ];
  // The requirements panel and the transaction below use the same counts.
  function requirements(s,to){
    return gates[to].rules.map(([kind,goal,id])=>{
      let value,label,page,cost=false;
      switch(kind){
        case 'zone': value=s.clears[id];label='通关'+zones[id].name;page='zones';break;
        case 'craft': value=s.crafted;label='累计炼丹';page='pills';break;
        case 'skills': value=s.known.filter(l=>l>=id).length;label=id===1?'已学法术':'法术达到'+digits[id-1]+'重';page='spells';break;
        case 'forge': value=s.forge.reduce((a,b)=>a+b,0);label='部位强化总等级';page='bag';break;
        case 'temper': value=s.forge.filter(l=>l>=id).length;label='部位强化至 +'+id;page='bag';break;
        case 'stones': value=s.stones;label='消耗灵石';cost=true;page='zones';break;
        case 'pill': value=s.pills[id];label='消耗'+pills[id].name;cost=true;page='pills';break;
        case 'elixirs': value=Math.min(...s.pills);label='消耗三种丹药各 '+goal+' 枚';cost=true;page='pills';break;
        case 'trial': value=Number(s.trialWon===to||s.lv>=to*9);label='通过'+gates[to].trial.title;page='trial';break;
        default: throw Error('未知破境条件');
      }
      return {kind,id,goal,value,label,page,cost,ok:value>=goal};
    });
  }
  function breakthrough(s,to){
    if(s.lv===MAX)return '渡劫九重已圆满';
    if(!atGate(s)||to!==realm(s.lv)+1)return '需先修至当前境界九重';
    if(s.xp<need(s.lv))return '修为尚未圆满';
    const list=requirements(s,to);
    if(list.some(v=>!v.ok))return '尚未满足全部破境条件';
    for(const r of list){
      if(r.kind==='pill')s.pills[r.id]-=r.goal;
      if(r.kind==='elixirs')s.pills=s.pills.map(count=>count-r.goal);
      if(r.kind==='stones')s.stones-=r.goal;
    }
    s.xp-=need(s.lv);
    s.lv++;
    if(s.result?.trial===to)s.result=null;
    log(s,gates[to].name+'，突破至'+rank(s.lv)+'！','gold');
    ascend(s);
    return '';
  }
  function chooseRole(s,sex,name=s.name){
    if(!['male','female'].includes(sex))return '请选择角色';
    if(typeof name!=='string'||!name.trim()||name.trim().length>8)return '道号需为 1 至 8 个字';
    s.sex=sex;s.name=name.trim();return '';
  }
  function fresh(now=Date.now(),rng=Math.random) {
    const s={v:3,sex:null,fate:rollFate(rng),vault:[],trialWon:0,name:'云归客',lv:0,xp:18,stones:120,sect:-1,clock:now,created:now,
      auto:true,repeat:false,speed:1,quiet:false,reduced:false,
      breaths:0,nextTap:0,crafted:0,quest:0,kills:0,uid:1,gearCount:0,
      pills:[2,1,1],buffs:[0,0,0],clears:zones.map(()=>0),equip:slots.map(()=>null),
      forge:slots.map(()=>0),bag:[],known:spells.map(()=>0),active:[],logs:[],run:null,result:null};
    log(s,'晨钟初响，踏上问仙之途。');
    log(s,'获赠灵石 ×120、丹药 ×4。','gold');
    log(s,'已在栖云峰开始自动修炼。','jade');
    return s;
  }
  function log(s,text,tone=''){
    s.logs.unshift({time:s.clock,text,tone}); if(s.logs.length>55)s.logs.length=55;
  }

  const rate=(s,equipment=s.equip)=>Math.round((2+s.lv*.22)*(1+realm(s.lv)*.42)*(1+bonuses(s,equipment).speed/100)*(s.sect===1?1.25:1)*(s.buffs[2]>s.clock?2:1)*10)/10;
  function ascend(s,manual=false) {
    if(!s.auto&&!manual)return 0;
    const before=s.lv;
    while(s.lv<MAX && !atGate(s) && s.xp>=need(s.lv)) {
      s.xp-=need(s.lv++);
      if(!s.auto)break;
    }
    if(s.lv===MAX)s.xp=0;
    if(s.lv>before)log(s,'境界突破，踏入'+rank(s.lv)+'！','gold');
    return s.lv-before;
  }
  function gain(s,value) {
    if(s.lv>=MAX)return;
    s.xp+=value;
    ascend(s);
  }
  function breathe(s){
    if(s.lv===MAX)return '道已圆满';
    if(atGate(s)&&s.xp>=need(s.lv))return '请在九境图中确认破境';
    if(s.xp>=need(s.lv)){ascend(s,true);return ''}
    if(s.clock<s.nextTap)return '真气流转中';
    s.breaths++;s.nextTap=s.clock+1250;
    gain(s,Math.round(rate(s)*5));return '';
  }
  const baseValues=[8.5,4,48,5.5];
  function boost(s,it){
    if(!it)return 0;
    // Early divine finds remain usable as the player outgrows the original zone.
    const value=divine(it)?Math.max(it.value,baseValues[it.slot]*3.4*1.099**s.lv):it.value;
    return Math.round(value*(1+.12*s.forge[it.slot]));
  }
  function stats(s,equipment=s.equip) {
    const b=1.099**s.lv;
    const a=bonuses(s,equipment);
    const [weapon,armor,jade,ring]=equipment.map(it=>boost(s,it));
    const atk=Math.round((22*b+weapon+ring)*(1+a.atk/100)*(s.sect===0?1.15:1)*(s.buffs[1]>s.clock?1.4:1));
    const def=Math.round((5*b+armor)*(1+a.def/100));
    const hp=Math.round((175*b+jade)*(1+a.hp/100)*(s.sect===2?1.25:1));
    const crit=10+Math.min(15,Math.floor(s.lv/4))+a.crit;
    const critDmg=160+a.critDmg;
    const total=s.active.reduce((p,id)=>p+(spells[id].mul+.75*spells[id].stun+spells[id].heal*5)*skillFactor(s,id,a)/spells[id].cd,0);
    const offense=atk*5*(1+.5*total)*(1+crit*(critDmg-100)/10000)*(divine(equipment[0])?1.18:1);
    const defense=(def*6+hp*.4)*(divine(equipment[1])?1.25:1)*(divine(equipment[2])?1.15:1);
    return {atk,def,hp,crit,critDmg,bonus:a,power:Math.round(offense+defense)};
  }
  const skillFactor=(s,id,a=bonuses(s))=>(1+Math.max(0,s.known[id]-1)*.2)*(1+(aptitude(s,spells[id].school).bonus+a.arts)/100);
  function price(s,id){
    const sp=spells[id],base=s.known[id]?(100+sp.price*.45)*s.known[id]**1.9:sp.price;
    return Math.round(base*(100-aptitude(s,sp.school).discount)/100);
  }
  const forgePrice=(s,i)=>Math.round(40*1.65**s.forge[i]);
  const sellPrice=it=>[5,11,25,55,130,0][it.q]*(it.zone+1);
  function rollMods(q,rng){
    const pool=Object.keys(affixes),[count,min,max]=rolls[q],mods=[];
    for(let i=0;i<count;i++){
      const key=pool.splice(rand(rng,pool.length),1)[0];
      mods.push([key,Math.round((min+rand(rng,max-min+1))*affixes[key].scale)]);
    }
    return mods;
  }
  function item(s,z,boss=false,rng=Math.random){
    const slot=rand(rng,4),roll=rng();
    const q=roll<.016?4:roll<.08?3:roll<.27?2:roll<.6?1:0;
    const quality=boss?Math.max(1,q):q;
    const value=Math.round(baseValues[slot]*zones[z].scale*(1+quality*.38)*(.96+rng()*.18));
    return {id:s.uid++,slot,zone:z,q:quality,value,mods:rollMods(quality,rng),locked:false};
  }
  function rollRelic(s,z,boss,rng=Math.random){
    const odds=boss?dropOdds.boss:dropOdds.mob;
    if(rng()>=1/odds)return null;
    const slot=rand(rng,4),value=Math.round(baseValues[slot]*zones[z].scale*3.4);
    return {id:s.uid++,slot,zone:z,q:5,value,mods:rollMods(5,rng),locked:true};
  }
  const itemName=it=>divine(it)?relics[it.slot].name:zones[it.zone].prefix+['剑','袍','玉佩','戒'][it.slot];
  // Normalize different slots and include utility rolls that do not increase combat power.
  function score(s,it){
    if(!it)return 0;
    const lines=it.mods.reduce((v,[key,n])=>v+n/affixes[key].scale,0);
    return Math.round(100*boost(s,it)/baseValues[it.slot]+1.099**s.lv*(lines*3+(divine(it)?150:0)));
  }
  function isBetter(s,a,b){
    if(!a||a===b)return false;
    if(!b)return true;
    const diff=score(s,a)-score(s,b);
    return diff>0||(diff===0&&a.q>b.q);
  }
  function keep(s,it){
    if(divine(it)){s.vault.push(it);return 0}
    if(s.bag.length<BAG){s.bag.push(it);return 0}
    // Compare the incoming drop too, so a better roll may replace the previous best.
    const best=s.equip.slice();
    for(const g of s.bag)if(isBetter(s,g,best[g.slot]))best[g.slot]=g;
    if(isBetter(s,it,best[it.slot]))best[it.slot]=it;
    let excess=best[it.slot]===it?null:it;
    for(const g of s.bag){
      if(!g.locked&&g!==best[g.slot]&&(!excess||score(s,g)<score(s,excess)))excess=g;
    }
    if(!excess||excess===it)return sellPrice(it);
    s.bag[s.bag.indexOf(excess)]=it;
    return sellPrice(excess);
  }
  function equip(s,id) {
    const pool=s.vault.some(g=>g.id===id)?s.vault:s.bag;
    const i=pool.findIndex(g=>g.id===id);if(i<0)return '物品已移出行囊';
    const it=pool[i],old=s.equip[it.slot];
    if(divine(it)&&old&&!divine(old)&&s.bag.length>=BAG)return '请先为换下的装备腾出一格行囊';
    pool.splice(i,1);if(old)(divine(old)?s.vault:s.bag).push(old);
    s.equip[it.slot]=it;clampLife(s);return '';
  }
  function unequip(s,slot){
    const g=s.equip[slot];if(!g)return '该部位没有装备';
    if(!divine(g)&&s.bag.length>=BAG)return '行囊已满';
    (divine(g)?s.vault:s.bag).push(g);s.equip[slot]=null;clampLife(s);return '';
  }
  function toggleLock(s,id){
    const g=[...s.equip,...s.bag].find(it=>it?.id===id);
    if(!g||divine(g))return '无法更改锁定状态';
    g.locked=!g.locked;return '';
  }
  function bestSet(s){
    const best=s.equip.slice();
    for(const pool of [s.bag,s.vault])for(const it of pool)if(isBetter(s,it,best[it.slot]))best[it.slot]=it;
    return best;
  }
  function equipAll(s){
    const list=bestSet(s).filter(g=>g&&s.equip[g.slot]!==g);
    list.sort((a,b)=>Number(divine(a))-Number(divine(b)));
    return list.filter(g=>!equip(s,g.id)).length;
  }
  function recycleList(s){const best=bestSet(s);return s.bag.filter(it=>!it.locked&&it!==best[it.slot])}
  function recycle(s,ids){
    let amount=0;s.bag=s.bag.filter(it=>{if(it.locked||divine(it)||!ids.includes(it.id))return true;amount+=sellPrice(it);return false});
    s.stones+=amount;return amount;
  }
  function forge(s,i){
    if(!s.equip[i])return '该部位还没有装备';
    if(s.forge[i]>=12)return '强化已达上限';
    const cost=forgePrice(s,i);if(s.stones<cost)return '灵石不足，试试秘境历练';
    s.stones-=cost;s.forge[i]++;return '';
  }
  function craft(s,i){
    if(s.stones<pills[i].cost)return '灵石不足，通关秘境可获得灵石';
    s.stones-=pills[i].cost;s.pills[i]++;s.crafted++;return '';
  }
  function consume(s,i){
    if(!s.pills[i])return '丹药不足';
    if(i===0&&s.lv===MAX)return '渡劫九重已圆满';
    if(i===0&&s.buffs[0]>s.clock)return '聚灵丹药力尚未化开';
    s.pills[i]--;
    if(i===0){
      gain(s,Math.round(pills[0].seconds*rate(s)));
      s.buffs[0]=s.clock+pills[0].cooldown;
    }else s.buffs[i]=Math.max(s.clock,s.buffs[i])+600000;
    log(s,'服用'+pills[i].name+'。','jade');return '';
  }
  function join(s,i){
    if(!schools[i]||s.sect===i)return '已在此宗门';
    const cost=s.sect<0?0:300;if(s.stones<cost)return '转宗需要 300 灵石';
    s.stones-=cost;s.sect=i;clampLife(s);log(s,'拜入'+schools[i].name+'。','gold');return '';
  }
  function learn(s,id){
    const sp=spells[id];if(s.sect!==sp.school)return '需拜入'+schools[sp.school].name;
    if(s.known[id]>=5)return '已修至圆满';
    if(s.lv<sp.lv)return '达到'+rank(sp.lv)+'后可学';
    const cost=price(s,id);if(s.stones<cost)return '还差 '+(cost-s.stones)+' 灵石';
    s.stones-=cost;s.known[id]++;
    if(s.known[id]===1&&s.active.length<2)s.active.push(id);
    log(s,'习得'+sp.name+'第'+digits[s.known[id]-1]+'重。','jade');return '';
  }
  function toggleSkill(s,id){
    if(!s.known[id])return '请先学习法术';
    if(s.active.includes(id)){s.active=s.active.filter(k=>k!==id);return ''}
    if(s.active.length>=2)return '只能装配两门法术，请先卸下一门';
    s.active.push(id);return '';
  }
  function claim(s){
    const m=missions[s.quest];if(!m||!m[3](s))return 0;
    s.quest++;
    if(s.claimedCap&&missions[s.quest]?.[0]==='渡劫圆满')s.quest++;
    s.stones+=m[4];log(s,'完成「'+m[0]+'」，灵石 +'+m[4]+'。','gold');return m[4];
  }
  function lock(s,z){
    if(s.lv<zones[z].lv)return rank(zones[z].lv)+'解锁';
    if(z&&!s.clears[z-1])return '先通关'+zones[z-1].name;return '';
  }
  function monster(z,w){
    const zone=zones[z],depth=w/(zone.mobs.length-1),boss=isBoss({z,w}),strong=elite(z,w);
    const bossHp=245+z*65+z*z*5+Math.max(0,z-4)**2*48;
    const hp=boss?bossHp:strong?115+60*depth+z*6:53+40*depth;
    const atk=boss?25:strong?16+5*depth:12+5*depth;
    const def=boss?5:strong?3.5:1+2*depth;
    const scale=zone.scale*zone.difficulty;
    return {id:zone.mobs[w],hp:Math.round(hp*scale),atk:Math.round(atk*scale),def:Math.round(def*scale)};
  }
  function foe(b){
    if(!b.trial)return monster(b.z,b.w);
    const {scale,z}=gates[b.trial].trial;
    return {id:zones[z].boss,hp:215*scale,atk:21*scale,def:4*scale};
  }
  const rewards=()=>({stones:0,xp:0,gear:0,pills:[0,0,0],recycled:0,kills:0,top:null,divine:0});
  function start(s,z){
    if(s.run)return '尚有一场战斗未结束';
    if(!zones[z]||lock(s,z))return '秘境尚未开放';
    return begin(s,z,0);
  }
  function startTrial(s,to){
    if(s.run)return '请先结束当前战斗';
    const t=gates[to]?.trial;
    if(!t||to!==realm(s.lv)+1||!atGate(s)||s.xp<need(s.lv))return '需先修至本境九重圆满';
    if(s.trialWon===to)return '已通过本次试炼';
    return begin(s,t.z,to);
  }
  function begin(s,z,trial){
    const place=trial?gates[trial].trial.title:zones[z].name;
    s.result=null;
    s.run={z,trial,w:trial?zones[z].mobs.length-1:0,turn:0,round:0,hp:stats(s).hp,cooldown:0,
      cd:spells.map(()=>0),between:0,elapsed:0,reward:rewards(),history:['踏入'+place+'，灵力渐起。'],wins:0};
    s.run.enemy=foe(s.run).hp;
    log(s,'进入「'+place+'」。');return '';
  }
  function clampLife(s){if(s.run)s.run.hp=Math.min(s.run.hp,stats(s).hp)}
  function line(b,str){b.history.unshift(str);if(b.history.length>5)b.history.length=5}
  function finish(s,status){
    const b=s.run;if(!b)return;
    s.result={status,z:b.z,w:b.w,wins:b.wins,reward:b.reward,trial:b.trial||0};
    s.run=null;
    if(b.trial){
      const title=gates[b.trial].trial.title;
      log(s,(status==='win'?'通过':status==='leave'?'退出':'未通过')+title+'。',status==='win'?'gold':'');
      return;
    }
    const txt=status==='win'?'通关':status==='loss'?'惜败于':'离开';
    log(s,txt+zones[b.z].name+'，获得 '+b.reward.stones+' 灵石。',status==='win'?'gold':'');
  }
  function loot(s,b,rng){
    const R=b.reward,boss=isBoss(b),z=b.z,strong=elite(z,b.w);
    let stone=Math.round((boss?24:strong?12:6)*(1+z*.7)*(.9+rng()*.4)*(1+bonuses(s).stones/100));
    const xp=s.lv===MAX?0:Math.round((boss?7:strong?3:1)*1.6**z);
    s.kills++;R.kills++;R.xp+=xp;gain(s,xp);
    const picked=[];
    // This roll happens once per non-trial kill, even when no normal gear drops.
    const sacred=rollRelic(s,z,boss,rng);
    if(sacred){
      keep(s,sacred);s.gearCount++;R.gear++;R.divine++;R.top=sacred;
      picked.push('神装「'+itemName(sacred)+'」');
      log(s,zones[z].name+'掉落极品神装「'+itemName(sacred)+'」，已入神藏。','gold');
    }
    if(boss||s.kills===1||rng()<(strong ? .48 : .24)) {
      const it=item(s,z,boss,rng),value=keep(s,it);
      if(value){stone+=value;R.recycled++}
      s.gearCount++;R.gear++;
      if(!R.top||it.q>R.top.q||(it.q===R.top.q&&isBetter(s,it,R.top)))R.top=it;
      picked.push(qualities[it.q]+'·'+itemName(it));
    }
    if(boss||rng()<.16){
      const p=Math.floor(rng()*3);s.pills[p]++;R.pills[p]++;picked.push(pills[p].name);
    }
    if(boss&&!s.clears[z]){stone+=50*(z+1);picked.push('首通奖励')}
    R.stones+=stone;s.stones+=stone;
    line(b,'灵石 +'+stone+(picked.length?' · '+picked.join(' · '):''));
  }
  const bossFactor=(s,b)=>isBoss(b)&&divine(s.equip[0])?1.35:1;
  function beat(s,rng=Math.random){
    const b=s.run;if(!b)return null;
    if(b.between){
      if(--b.between>0)return null;
      if(isBoss(b)){
        if(!s.repeat){finish(s,'win');return null}
        b.w=0;b.hp=stats(s).hp;b.round=0;b.cd.fill(0);b.cooldown=0;
      }else b.w++;
      b.turn=0;b.enemy=monster(b.z,b.w).hp;delete b.interrupted;
      line(b,'遭遇'+beasts[monster(b.z,b.w).id]+'！');return null;
    }
    const m=foe(b),p=stats(s);b.turn++;b.round++;
    b.cooldown=Math.max(0,b.cooldown-1);
    for(let j=0;j<b.cd.length;j++)if(b.cd[j])b.cd[j]--;
    const cast=s.active.find(id=>b.cd[id]===0);
    const skill=spells[cast],critical=rng()<p.crit/100;
    const factor=skill?skillFactor(s,cast,p.bonus):0;
    const damage=Math.max(1,Math.round((p.atk*(1+(skill?skill.mul*factor:0))*(critical?p.critDmg/100:1)*(.94+.12*rng())-m.def)*bossFactor(s,b)));
    const recovery=(skill?skill.heal*factor:0)+(divine(s.equip[2]) ? .03 : 0);
    const heal=Math.min(Math.max(0,p.hp-b.hp),Math.round(recovery*p.hp));
    b.hp+=heal;
    if(skill)b.cd[cast]=skill.cd;
    b.enemy=Math.max(0,b.enemy-damage);
    const event={damage,critical,heal,skill:skill?.name||'普攻',school:skill?.school,boss:isBoss(b),incoming:0};
    if(!b.enemy){kill(s,b,m,rng);return event}
    const stun=skill?.stun||b.interrupted;delete b.interrupted;
    const move=!stun&&special(b,b.turn);
    const [name,,scale=1,pierce=0,burn=0,restore=0]=move||[];
    if(restore)b.enemy=Math.min(m.hp,b.enemy+Math.round(m.hp*restore));
    const incoming=Math.max(1,Math.round(m.atk*scale-p.def*(1-pierce)))+Math.round(p.hp*burn);
    const hit=stun?0:Math.max(1,Math.round(incoming*(divine(s.equip[1]) ? .8 : 1)));
    b.hp=Math.max(0,b.hp-hit);event.incoming=hit;
    event.counter=name;
    line(b,event.skill+(critical?'暴击':'')+' −'+damage+(heal?'  回复 '+heal:'')+(stun?'  定身':'  '+(name||'受击')+' −'+hit));
    if(b.hp<=0)finish(s,'loss');
    return event;
  }
  function kill(s,b,m,rng){
    // A trial has no loot or auto-repeat, and never counts as a dungeon clear.
    if(b.trial){s.trialWon=b.trial;b.wins=1;finish(s,'win');return}
    line(b,'击败'+beasts[m.id]+'！');loot(s,b,rng);
    if(isBoss(b)){s.clears[b.z]++;b.wins++;if(!s.repeat){finish(s,'win');return}}
    if(elite(b.z,b.w)){
      const max=stats(s).hp,heal=Math.min(max-b.hp,Math.round(max*.15));
      if(heal>0){b.hp+=heal;line(b,'击破精英，气血回复 '+heal)}
    }
    b.between=isBoss(b)?3:1;
  }
  function assist(s,rng=Math.random) {
    const b=s.run;if(!b||b.between||b.cooldown)return null;
    b.cooldown=4;
    const damage=Math.round(stats(s).atk*1.85*bossFactor(s,b)),move=special(b);
    b.enemy=Math.max(0,b.enemy-damage);
    if(move&&b.enemy)b.interrupted=true;
    line(b,(b.interrupted?'打断「'+move[0]+'」':'御剑助战')+' −'+damage);
    if(!b.enemy)kill(s,b,foe(b),rng);
    return {damage,skill:b.interrupted?'御剑打断':'御剑',school:0,boss:isBoss(b),critical:false,heal:0,incoming:0};
  }
  // Split at a timed effect, level boundary or battle tick, so a long sleep
  // never earns the full duration of a short buff. Share fractional progress.
  function advance(s,now,rng=Math.random) {
    if(!Number.isFinite(now)||now<=s.clock)return null;
    const gap=now-s.clock,delta=Math.min(gap,CAP);
    const startLv=s.lv,initialStones=s.stones,kills=s.kills,gears=s.gearCount,divines=divineCount(s);
    let amount=0,event=null,end=s.clock+delta;
    while(s.clock<end) {
      const speed=rate(s), b=s.run, period=1050/s.speed;
      let step=end-s.clock;
      if(s.buffs[2]>s.clock)step=Math.min(step,s.buffs[2]-s.clock);
      // A major gate banks all excess XP. No substep is needed until manual confirmation.
      if(s.auto&&s.lv<MAX&&!atGate(s))step=Math.min(step,Math.max(1,Math.ceil((need(s.lv)-s.xp)*1000/speed)));
      if(b)step=Math.min(step,Math.max(1,period-b.elapsed));
      s.clock+=step;
      if(s.lv<MAX){const add=step*speed/1000;amount+=add;gain(s,add)}
      if(b){b.elapsed+=step;if(b.elapsed>=period){b.elapsed-=period;event=beat(s,rng)}}
    }
    s.clock=now;
    if(gap>=60000){
      log(s,'离线修炼 '+Math.floor(delta/60000)+' 分钟，修为 +'+Math.floor(amount)+'。','jade');
      return {offline:true,delta,amount:Math.floor(amount),gain:s.lv-startLv,stones:s.stones-initialStones,kills:s.kills-kills,gear:s.gearCount-gears,divine:divineCount(s)-divines};
    }
    return event;
  }
  const integer=(n,top=1e12)=>Number.isSafeInteger(n)&&n>=0&&n<=top;
  function validGear(g){
    if(!g||!integer(g.id)||g.id<1||!integer(g.slot,3)||!integer(g.zone,zones.length-1)||
      !integer(g.q,5)||!integer(g.value,1e7)||!g.value||typeof g.locked!=='boolean'||(divine(g)&&!g.locked))return false;
    const [count,min,max]=rolls[g.q];
    if(!Array.isArray(g.mods)||g.mods.length!==count)return false;
    const seen=new Set();
    for(const mod of g.mods){
      if(!Array.isArray(mod)||mod.length!==2)return false;
      const [key,value]=mod;
      if(typeof key!=='string'||!Object.hasOwn(affixes,key)||seen.has(key))return false;
      seen.add(key);
      let allowed=false;
      for(let i=min;i<=max;i++)if(value===Math.round(i*affixes[key].scale))allowed=true;
      if(!allowed)return false;
    }
    return true;
  }
  function restore(raw){
    const s=JSON.parse(raw);
    if(s?.v===1||s?.v===2)throw Error('灵根版本不支持旧版存档');
    const vec=(v,n,t)=>Array.isArray(v)&&v.length===n&&v.every(x=>integer(x,t));
    // A six-zone v3 save has the old three-node routes. Preserve finished gates,
    // pending rewards, and the current foe rather than issuing a second boss kill.
    if(s?.v===3&&vec(s.clears,6)){
      s.clears.push(...Array(zones.length-6).fill(0));
      if(integer(s.lv,MAX-1)&&Number.isFinite(s.xp)&&s.xp>=0){
        const old=baseNeed(s.lv);
        s.xp=s.xp>=old?need(s.lv)+(s.xp-old):need(s.lv)*(s.xp/old);
      }
      if(s.quest===14){s.quest=13;s.claimedCap=true}
      for(const b of [s.run,s.result])if(b){
        if(!integer(b.z,5)||!integer(b.w,2))throw Error('旧版秘境记录无效');
        if(b.w===2)b.w=zones[b.z].mobs.length-1;
      }
    }
    const validNode=b=>integer(b.z,zones.length-1)&&integer(b.w,zones[b.z].mobs.length-1);
    const validLoot=r=>r&&vec(r.pills,3)&&[r.stones,r.xp,r.gear,r.recycled,r.kills,r.divine].every(x=>integer(x))&&r.divine<=r.gear&&(!r.top||validGear(r.top));
    if(!s||s.v!==3||![null,'male','female'].includes(s.sex)||![0,6,7,8].includes(s.trialWon)||
      !s.fate||!integer(s.fate.root,roots.length-1)||!integer(s.fate.grade,grades.length-1)||
      !vec(s.fate.apt,3,100)||s.fate.apt.some(v=>v<40)||Math.max(...s.fate.apt)<70||
      !integer(s.nextTap,1e14)||![s.auto,s.repeat,s.quiet,s.reduced].every(f=>typeof f==='boolean')||!integer(s.lv,MAX)||!integer(s.clock,1e14)||s.clock>Date.now()+300000||
      typeof s.name!=='string'||s.name.length>32||!Number.isFinite(s.xp)||s.xp<0||s.xp>1e14||
      !integer(s.quest,missions.length)||!integer(s.sect+1,3)||![1,3].includes(s.speed)||
      ![s.stones,s.breaths,s.uid,s.kills,s.gearCount,s.crafted].every(n=>integer(n))||
      !vec(s.pills,3)||!vec(s.clears,zones.length)||!vec(s.buffs,3,1e14)||!vec(s.forge,4,12)||!vec(s.known,9,5)||
      !Array.isArray(s.active)||s.active.length>2||new Set(s.active).size!==s.active.length||!s.active.every(id=>integer(id,8)&&s.known[id])||
      !Array.isArray(s.bag)||s.bag.length>BAG||!s.bag.every(g=>validGear(g)&&!divine(g))||
      !Array.isArray(s.vault)||!s.vault.every(g=>validGear(g)&&divine(g))||
      !Array.isArray(s.equip)||s.equip.length!==4||
      !s.equip.every((g,i)=>g===null||(validGear(g)&&g.slot===i))||!Array.isArray(s.logs)||
      !s.logs.every(l=>typeof l.text==='string'&&Number.isFinite(l.time)))throw Error('存档格式不正确');
    const owned=[...s.equip.filter(Boolean),...s.bag,...s.vault];
    if(new Set(owned.map(g=>g.id)).size!==owned.length||owned.some(g=>g.id>=s.uid))throw Error('装备序号不正确');
    if(s.run&&(!validNode(s.run)||!integer(s.run.between,3)||
      !vec(s.run.cd,9,10)||!Array.isArray(s.run.history)||!s.run.history.every(x=>typeof x==='string')||
      ![s.run.hp,s.run.enemy,s.run.elapsed,s.run.wins,s.run.cooldown,s.run.turn,s.run.round].every(x=>integer(x))||
      (s.run.interrupted!==undefined&&(s.run.interrupted!==true||!special(s.run)||s.run.between||!s.run.cooldown))||
      s.run.elapsed>=1050||!validLoot(s.run.reward)))throw Error('战斗存档不完整');
    if(s.result&&(!['win','leave','loss'].includes(s.result.status)||!validNode(s.result)||!validLoot(s.result.reward)||!integer(s.result.wins)))throw Error('结算存档不完整');
    const onTrial=t=>atGate(s)&&t===realm(s.lv)+1&&s.xp>=need(s.lv);
    if(s.trialWon>realm(s.lv)&&!onTrial(s.trialWon))throw Error('试炼记录无效');
    for(const b of [s.run,s.result]){
      if(!b||b.trial===0)continue;
      const trial=gates[b.trial]?.trial;
      if(!trial||!onTrial(b.trial)||b.z!==trial.z||!isBoss(b)||
        (b===s.run&&(b.between||b.enemy>foe(b).hp||s.trialWon===b.trial)))throw Error('试炼存档无效');
    }
    if(s.lv===MAX)s.xp=0;
    return s;
  }
  const api={MAX,CAP,BAG,rank,need,slots,props,qualities,pills,schools,spells,zones,beasts,powers,missions,realms,
    roots,grades,affixes,relics,dropOdds,divine,divineCount,rollFate,reroll,aptitude,bonuses,score,rollRelic,toggleLock,unequip,
    realm,atGate,gates,requirements,breakthrough,chooseRole,startTrial,foe,isBoss,elite,nodeType,special,
    fresh,restore,rate,log,gain,ascend,breathe,boost,stats,skillFactor,price,forgePrice,sellPrice,item,itemName,isBetter,keep,equip,
    bestSet,equipAll,recycleList,recycle,forge,craft,consume,join,learn,toggleSkill,claim,lock,monster,start,finish,beat,assist,advance};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.Yun=api;
})(globalThis);
