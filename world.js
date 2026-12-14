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
  const need = n => n>=MAX ? 0 : Math.round(20 * 1.165**Math.min(44,n) * 1.095**Math.max(n-44,0)) * 5;
  const slots = ['灵剑','法袍','玉佩','灵戒'];
  const props = ['攻击','防御','气血','攻击'];
  const qualities = ['凡品','良品','珍品','玄品','仙品'];
  const pills = [
    {name:'聚灵丹', icon:2, cost:65, desc:'立即获得当前静修速度下 120 秒的修为。'},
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
  const beasts = ['青岚狼','碧鳞蛇','九尾灵狐','夜翼蝠','玄冰蝎','啸月白虎','噬焰鸦','熔岩巨灵','赤炎牛王','幽魂使','紫睛魔猿','九幽蛟龙','镇门金狮','金雷麒麟','焚天神凰','太古苍龙'];
  const zones = [
    ['青竹林',0,'青竹','竹海深处，狐火引路。',[0,1,2],1,'#8ddfb4'],
    ['寒月洞',5,'霜华','月光落在冰封的洞口。',[3,4,5],2.6,'#9fdbff'],
    ['赤焰谷',12,'赤霄','熔岩翻涌，业火不熄。',[6,7,8],6.1,'#ffa679'],
    ['幽冥渊',21,'幽冥','幽雷响起，深渊苏醒。',[9,10,11],15,'#d7b0ff'],
    ['凌霄殿',31,'凌霄','金阙云开，神凰振羽。',[12,13,14],39,'#ffce78'],
    ['天外天',41,'太虚','苍龙盘踞，尽头即仙门。',[13,14,15],98,'#ffe8a4']
  ].map(([name,lv,prefix,desc,mobs,scale,color],i)=>({i,name,lv,prefix,desc,mobs,scale,color}));
  const powers=[
    ['狐火','造成 165% 伤害'],
    ['霜牙','造成 145% 伤害，忽略一半防御'],
    ['浴火','造成 150% 伤害，回复自身 8% 气血'],
    ['蚀魂','额外扣除你 6% 的最大气血'],
    ['凰焰','造成双倍伤害'],
    ['逆鳞','造成 180% 伤害，忽略一半防御']
  ];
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
    ['渡劫圆满','修至渡劫九重','home',s=>s.lv===MAX,10000]
  ];
  // Indexed by the destination realm. Conditions without a cost are milestones.
  const gates = [
    null,
    {name:'洗髓筑基', rules:[['zone',1,0],['pill',1,0]]},
    {name:'三花聚顶', rules:[['zone',1,1],['craft',3],['stones',200]]},
    {name:'碎丹成婴', rules:[['zone',3,2],['skills',2,1],['pill',3,2]]},
    {name:'元神出窍', rules:[['zone',3,3],['skills',1,3],['stones',1000]]},
    {name:'炼神还虚', rules:[['zone',5,4],['forge',8],['pill',5,2]]},
    {name:'神形合一', rules:[['zone',1,5],['temper',4,3],['trial',1]],
      trial:{title:'归一心劫',z:3,scale:210}},
    {name:'万法归一', rules:[['skills',2,5],['stones',5000],['trial',1]],
      trial:{title:'涅槃火劫',z:4,scale:500}},
    {name:'引雷淬体', rules:[['temper',4,5],['elixirs',9],['trial',1]],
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
  function fresh(now=Date.now()) {
    const s={v:2,sex:null,trialWon:0,name:'云归客',lv:0,xp:18,stones:120,sect:-1,clock:now,created:now,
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

  const rate=s=>Math.round((2+s.lv*.22)*(1+Math.floor(s.lv/9)*.42)*(s.sect===1?1.25:1)*(s.buffs[2]>s.clock?2:1)*10)/10;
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
  const boost=(s,it)=>it?Math.round(it.value*(1+.12*s.forge[it.slot])):0;
  function stats(s) {
    const b=1.099**s.lv;
    const [weapon,armor,jade,ring]=s.equip.map(it=>boost(s,it));
    const atk=Math.round((22*b+weapon+ring)*(s.sect===0?1.15:1)*(s.buffs[1]>s.clock?1.4:1));
    const def=Math.round(5*b+armor);
    const hp=Math.round((175*b+jade)*(s.sect===2?1.25:1));
    const crit=10+Math.min(15,Math.floor(s.lv/4));
    const total=s.active.reduce((p,id)=>p+(spells[id].mul+.75*spells[id].stun+spells[id].heal*5)*skillFactor(s,id)/spells[id].cd,0);
    return {atk,def,hp,crit,power:Math.round(atk*5*(1+.5*total)+def*6+hp*.4)};
  }
  const skillFactor=(s,id)=>1+Math.max(0,s.known[id]-1)*.2;
  function price(s,id){return !s.known[id]?spells[id].price:Math.round((100+spells[id].price*.45)*s.known[id]**1.9)}
  const forgePrice=(s,i)=>Math.round(40*1.65**s.forge[i]);
  const sellPrice=it=>[5,11,25,55,130][it.q]*(it.zone+1);
  function item(s,z,boss=false,rng=Math.random){
    const slot=Math.floor(rng()*4),roll=rng();
    const q=roll<.016?4:roll<.08?3:roll<.27?2:roll<.6?1:0;
    const quality=boss?Math.max(1,q):q;
    const value=Math.round([8.5,4,48,5.5][slot]*zones[z].scale*(1+quality*.38)*(.96+rng()*.18));
    return {id:s.uid++,slot,zone:z,q:quality,value};
  }
  const itemName=it=>zones[it.zone].prefix+['剑','袍','玉佩','戒'][it.slot];
  const isBetter=(a,b)=>!!a&&(!b||a.value>b.value||(a.value===b.value&&a.q>b.q));
  function keep(s,it){
    if(s.bag.length<BAG){s.bag.push(it);return 0}
    // Full bag: keep the strongest option for each equipment type, even for a first drop.
    const best=s.equip.slice();
    for(const g of s.bag)if(isBetter(g,best[g.slot]))best[g.slot]=g;
    let excess=it;
    for(const g of s.bag)if(g!==best[g.slot] && sellPrice(g)<sellPrice(excess))excess=g;
    if(isBetter(it,best[it.slot]) && excess===it)excess=s.bag.find(g=>g!==best[g.slot]);
    if(excess!==it)s.bag[s.bag.indexOf(excess)]=it;
    return sellPrice(excess);
  }
  function equip(s,id) {
    const i=s.bag.findIndex(g=>g.id===id);if(i<0)return '物品已移出行囊';
    const it=s.bag.splice(i,1)[0],old=s.equip[it.slot];if(old)s.bag.push(old);
    s.equip[it.slot]=it;clampLife(s);return '';
  }
  function bestSet(s){
    const best=s.equip.slice();for(const it of s.bag)if(isBetter(it,best[it.slot]))best[it.slot]=it;
    return best;
  }
  function equipAll(s){
    const list=bestSet(s).filter(it=>it&&s.bag.includes(it));
    list.forEach(it=>equip(s,it.id));return list.length;
  }
  function recycleList(s){const best=bestSet(s);return s.bag.filter(it=>it!==best[it.slot])}
  function recycle(s,ids){
    let amount=0;s.bag=s.bag.filter(it=>{if(!ids.includes(it.id))return true;amount+=sellPrice(it);return false});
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
    s.pills[i]--;if(i===0)gain(s,Math.round(120*rate(s)));
    else s.buffs[i]=Math.max(s.clock,s.buffs[i])+600000;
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
    s.quest++;s.stones+=m[4];log(s,'完成「'+m[0]+'」，灵石 +'+m[4]+'。','gold');return m[4];
  }
  function lock(s,z){
    if(s.lv<zones[z].lv)return rank(zones[z].lv)+'解锁';
    if(z&&!s.clears[z-1])return '先通关'+zones[z-1].name;return '';
  }
  function monster(z,w){
    const scale=zones[z].scale;
    return {id:zones[z].mobs[w],hp:Math.round([49,73,130][w]*scale),atk:Math.round([12,15,20][w]*scale),def:Math.round([1,2,4][w]*scale)};
  }
  function foe(b){
    if(!b.trial)return monster(b.z,b.w);
    const {scale,z}=gates[b.trial].trial;
    return {id:zones[z].mobs[2],hp:215*scale,atk:21*scale,def:4*scale};
  }
  const rewards=()=>({stones:0,xp:0,gear:0,pills:[0,0,0],recycled:0,kills:0,top:null});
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
    s.run={z,trial,w:trial?2:0,turn:0,round:0,hp:stats(s).hp,cooldown:0,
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
    const R=b.reward, boss=b.w===2,z=b.z;
    let stone=Math.round((boss?24:6)*(1+z*.7)*(.9+rng()*.4));
    const xp=s.lv===MAX?0:Math.round((boss?13:3)*1.75**z);
    s.kills++;R.kills++;R.xp+=xp;gain(s,xp);
    const picked=[];
    if(boss||s.kills===1||rng()<.24) {
      const it=item(s,z,boss,rng),value=keep(s,it);
      if(value){stone+=value;R.recycled++}
      s.gearCount++;R.gear++;if(!R.top||it.q>R.top.q)R.top=it;
      picked.push(itemName(it));
    }
    if(boss||rng()<.16){
      const p=Math.floor(rng()*3);s.pills[p]++;R.pills[p]++;picked.push(pills[p].name);
    }
    if(boss&&!s.clears[z]){stone+=50*(z+1);picked.push('首通奖励')}
    R.stones+=stone;s.stones+=stone;
    line(b,'灵石 +'+stone+(picked.length?' · '+picked.join(' · '):''));
  }
  function beat(s,rng=Math.random){
    const b=s.run;if(!b)return null;
    if(b.between){
      if(--b.between>0)return null;
      if(b.w===2){
        if(!s.repeat){finish(s,'win');return null}
        b.w=0;b.hp=stats(s).hp;b.round=0;b.cd.fill(0);b.cooldown=0;
      }else b.w++;
      b.turn=0;b.enemy=monster(b.z,b.w).hp;
      line(b,'遭遇'+beasts[monster(b.z,b.w).id]+'！');return null;
    }
    const m=foe(b),p=stats(s);b.turn++;b.round++;
    b.cooldown=Math.max(0,b.cooldown-1);
    for(let j=0;j<b.cd.length;j++)if(b.cd[j])b.cd[j]--;
    const cast=s.active.find(id=>b.cd[id]===0);
    const skill=spells[cast],critical=rng()<p.crit/100;
    const factor=skill?skillFactor(s,cast):0;
    const damage=Math.max(1,Math.round(p.atk*(1+(skill?skill.mul*factor:0))*(critical?1.6:1)*(.94+.12*rng())-m.def));
    const heal=skill?Math.round(skill.heal*factor*p.hp):0;
    if(skill){b.cd[cast]=skill.cd;b.hp=Math.min(p.hp,b.hp+heal)}
    b.enemy=Math.max(0,b.enemy-damage);
    const event={damage,critical,heal,skill:skill?.name||'普攻',incoming:0};
    if(!b.enemy){kill(s,b,m,rng);return event}
    const rage=b.w===2&&b.turn%4===0;
    const stun=skill?.stun;
    const bossPower=rage&&!stun;
    const scale=bossPower?[1.65,1.45,1.50,1,2,1.8][b.z]:1;
    const defense=bossPower&&(b.z===1||b.z===5)?p.def*.5:p.def;
    if(bossPower&&b.z===2)b.enemy=Math.min(m.hp,b.enemy+Math.round(m.hp*.08));
    const hit=stun?0:Math.max(1,Math.round(m.atk*scale-defense))+(bossPower&&b.z===3?Math.round(p.hp*.06):0);
    b.hp=Math.max(0,b.hp-hit);event.incoming=hit;
    line(b,event.skill+(critical?'暴击':'')+' −'+damage+(heal?'  回复 '+heal:'')+(stun?'  定身':'  '+(bossPower?powers[b.z][0]:'受击')+' −'+hit));
    if(b.hp<=0)finish(s,'loss');
    return event;
  }
  function kill(s,b,m,rng){
    // A trial has no loot or auto-repeat, and never counts as a dungeon clear.
    if(b.trial){s.trialWon=b.trial;b.wins=1;finish(s,'win');return}
    line(b,'击败'+beasts[m.id]+'！');loot(s,b,rng);
    if(b.w===2){s.clears[b.z]++;b.wins++;if(!s.repeat){finish(s,'win');return}}
    b.between=b.w===2?3:1;
  }
  function assist(s,rng=Math.random) {
    const b=s.run;if(!b||b.between||b.cooldown)return null;
    b.cooldown=4;
    const damage=Math.round(stats(s).atk*1.85);
    b.enemy=Math.max(0,b.enemy-damage);line(b,'御剑助战 −'+damage);
    if(!b.enemy)kill(s,b,foe(b),rng);
    return {damage,skill:'御剑',critical:false,heal:0,incoming:0};
  }
  // Split at a timed effect, level boundary or battle tick, so a long sleep
  // never earns the full duration of a short buff. Share fractional progress.
  function advance(s,now,rng=Math.random) {
    if(!Number.isFinite(now)||now<=s.clock)return null;
    const gap=now-s.clock,delta=Math.min(gap,CAP);
    const startLv=s.lv,initialStones=s.stones,kills=s.kills,gears=s.gearCount;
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
      return {offline:true,delta,amount:Math.floor(amount),gain:s.lv-startLv,stones:s.stones-initialStones,kills:s.kills-kills,gear:s.gearCount-gears};
    }
    return event;
  }
  const integer=(n,top=1e12)=>Number.isSafeInteger(n)&&n>=0&&n<=top;
  function restore(raw){
    const s=JSON.parse(raw);
    if(s?.v===1){
      if(!integer(s.lv,54))throw Error('旧存档境界无效');
      // Old levels 45..53 were already 渡劫, level 54 was the former cap.
      if(s.lv>=45)s.lv=Math.min(MAX,s.lv+27);
      s.v=2;s.sex=null;s.trialWon=0;
      if(s.run)s.run.trial=0;
      if(s.result)s.result.trial=0;
    }
    const vec=(v,n,t)=>Array.isArray(v)&&v.length===n&&v.every(x=>integer(x,t));
    const gear=g=>g&&integer(g.id)&&integer(g.slot,3)&&integer(g.zone,5)&&integer(g.q,4)&&integer(g.value,1e7);
    const validLoot=r=>r&&vec(r.pills,3)&&[r.stones,r.xp,r.gear,r.recycled,r.kills].every(x=>integer(x))&&(!r.top||gear(r.top));
    if(!s||s.v!==2||![null,'male','female'].includes(s.sex)||![0,6,7,8].includes(s.trialWon)||
      !integer(s.nextTap,1e14)||![s.auto,s.repeat,s.quiet,s.reduced].every(f=>typeof f==='boolean')||!integer(s.lv,MAX)||!integer(s.clock,1e14)||s.clock>Date.now()+300000||
      typeof s.name!=='string'||s.name.length>32||!Number.isFinite(s.xp)||s.xp<0||s.xp>1e14||
      !integer(s.quest,missions.length)||!integer(s.sect+1,3)||![1,3].includes(s.speed)||
      ![s.stones,s.breaths,s.uid,s.kills,s.gearCount,s.crafted].every(n=>integer(n))||
      !vec(s.pills,3)||!vec(s.clears,6)||!vec(s.buffs,3,1e14)||!vec(s.forge,4,12)||!vec(s.known,9,5)||
      !Array.isArray(s.active)||s.active.length>2||new Set(s.active).size!==s.active.length||!s.active.every(id=>integer(id,8)&&s.known[id])||
      !Array.isArray(s.bag)||s.bag.length>BAG||!s.bag.every(gear)||!Array.isArray(s.equip)||s.equip.length!==4||
      !s.equip.every((g,i)=>g===null||(gear(g)&&g.slot===i))||!Array.isArray(s.logs)||
      !s.logs.every(l=>typeof l.text==='string'&&Number.isFinite(l.time)))throw Error('存档格式不正确');
    if(new Set([...s.equip.filter(Boolean),...s.bag].map(g=>g.id)).size!==s.bag.length+s.equip.filter(Boolean).length||
       [...s.bag,...s.equip.filter(Boolean)].some(g=>g.id>=s.uid))throw Error('装备序号不正确');
    if(s.run&&(!integer(s.run.z,5)||!integer(s.run.w,2)||!integer(s.run.between,3)||
      !vec(s.run.cd,9,10)||!Array.isArray(s.run.history)||!s.run.history.every(x=>typeof x==='string')||
      ![s.run.hp,s.run.enemy,s.run.elapsed,s.run.wins,s.run.cooldown,s.run.turn,s.run.round].every(x=>integer(x))||
      s.run.elapsed>=1050||!validLoot(s.run.reward)))throw Error('战斗存档不完整');
    if(s.result&&(!['win','leave','loss'].includes(s.result.status)||!integer(s.result.z,5)||!validLoot(s.result.reward)||!integer(s.result.wins)))throw Error('结算存档不完整');
    const onTrial=t=>atGate(s)&&t===realm(s.lv)+1&&s.xp>=need(s.lv);
    if(s.trialWon>realm(s.lv)&&!onTrial(s.trialWon))throw Error('试炼记录无效');
    for(const b of [s.run,s.result]){
      if(!b||b.trial===0)continue;
      const trial=gates[b.trial]?.trial;
      if(!trial||!onTrial(b.trial)||b.z!==trial.z||b.w!==2||
        (b===s.run&&(b.between||b.enemy>foe(b).hp||s.trialWon===b.trial)))throw Error('试炼存档无效');
    }
    if(s.lv===MAX)s.xp=0;
    return s;
  }
  const api={MAX,CAP,BAG,rank,need,slots,props,qualities,pills,schools,spells,zones,beasts,powers,missions,realms,
    realm,atGate,gates,requirements,breakthrough,chooseRole,startTrial,foe,
    fresh,restore,rate,log,gain,ascend,breathe,boost,stats,skillFactor,price,forgePrice,sellPrice,item,itemName,isBetter,keep,equip,
    bestSet,equipAll,recycleList,recycle,forge,craft,consume,join,learn,toggleSkill,claim,lock,monster,start,finish,beat,assist,advance};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else root.Yun=api;
})(globalThis);
