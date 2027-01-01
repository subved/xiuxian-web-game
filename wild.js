/* 放虎归山 · 秘境寻踪、单次委托、师徒往来。 */
(function(root){
'use strict';
function create(G){
  const hour=3600000,first=hour/2,interval=4*hour,trip=2*hour,capacity=4*hour;
  const grades=['初开灵智','天资聪颖','百年奇才','天生妖王','天命之妖'];
  const catalog=[
    [0,'灰竹鼠','竹山剑王','负剑竹衣','竹影','它用牙在竹竿上刻下每一招，最下面那道浅痕是你的起手式。','三颗松果','竹林的小徒弟都学会了用木枝挑落叶。'],
    [0,'黑鬃山猪','黑风大圣','披甲山君','破阵','它总爱拱翻山阶。直到有一日，你看见阶下埋着旧猎夹。','一方旧蹄印','它把山阶一块块铺平，领着小猪送迷路的药农回家。'],
    [1,'霜蚕','寒月天蚕','冰绡仙子','凝霜','月下有一根丝横过断崖。它沿着那根丝，一遍遍练你的步法。','一卷月白冰绡','它织了一座银桥，弟子们踏着月光从桥上走来。'],
    [2,'地火蜥','赤焰龙君','鳞火蛟','衔焰','火山口的石壁上，有一排小小的爪印，每一步都跟你一般长。','一枚绯红鳞片','它把第一簇不熄的火交给了山下的铁匠。'],
    [3,'鬼面蛛','千面蛛后','织梦客','照魂','它在蛛网上挂满木头面具。最中间那张总是笑着，眉眼像你。','一副笑脸面具','小徒弟把迷阵织成一盏灯，照亮了幽冥渊的归路。'],
    [4,'守阶石猿','齐天妖王','金睛行者','擎天','你走过的每一级石阶，它都守过。你停下来时，它也跟着打坐。','一截石棍','它请弟子在最后一级阶上空出一个位置，给当年领路的人。'],
    [5,'风眼灵貂','御风真君','踏云灵使','驭风','它把你的衣角误认作一片云，从此学着逆风而行。','一枚风铃','天外天多了一条新航路，风铃每响一次，便有一只幼貂平安抵达。'],
    [6,'芦花水獭','沧溟水君','芦衣渡客','听潮','你渡沼时失手落水的东西，它一样样捞起，整齐摆在岸边。','一只芦苇船','它带着一船弟子来访，人人怀里都抱着一块磨圆的石头。'],
    [7,'灯笼乌贼','深海邪尊','引星夜使','燃星','你曾循着一盏灯游出暗礁。如今那盏灯追上来，要跟你学艺。','一颗夜光珠','它用一海的灯排出你的招式，照得整座渔港彻夜如昼。'],
    [8,'月宫玉兔','广寒仙君','捣药仙子','邀月','它把药杵当作短剑练。每到满月，桂树下便多一圈药香。','一包桂花糖','它开了间小药铺，教弟子的第一课是给伤者留一盏灯。'],
    [9,'雷火金蟾','吞雷大圣','紫霄雷使','藏雷','它蹲在最后一道雷下，两腮鼓得滚圆，怕雷声惊醒你。','半枚焦黑铜钱','第一批能独自接雷的弟子下山了，它偷偷把避雷符缝进每只行囊。']
  ].map(([z,name,title,form,trait,origin,token,visit])=>({
    z,name,mob:G.beasts.indexOf(name),title,form,trait:'天眷·'+trait,origin,token,visit
  }));
  const info=c=>catalog.find(v=>v.mob===c.mob);
  const init=()=>({time:0,dry:0,seen:0,active:null,book:[],visits:0});
  const read=s=>s.wild||init();
  // Separate streams keep dungeon rolls unchanged. Reopening a letter also
  // preserves the next opponent, the item and the single three-win roll.
  function stream(seed,salt){
    let n=(seed^Math.imul(salt,0x9e3779b1))>>>0;
    return ()=>{
      n=(n+0x6D2B79F5)>>>0;
      let x=Math.imul(n^(n>>>15),n|1);
      x^=x+Math.imul(x^(x>>>7),x|61);
      return ((x^(x>>>14))>>>0)/4294967296;
    };
  }
  const choose=(list,rng)=>list[Math.floor(rng()*list.length)];
  const known=s=>G.spells.filter(sp=>s.known[sp.id]).map(sp=>sp.id);
  const artNames=c=>c.arts.map(id=>G.spells[id].name).join('、');
  const potential=p=>p<.50?0:p<.8?1:p<.95?2:p<.99?3:4;
  const gift=c=>Math.floor(stream(c.seed,4)()*G.X.traits.length);
  const room=c=>c.grade===0?1:c.grade<3?2:3;
  function learn(c,ids,limit,rng){
    const choices=ids.filter(id=>!c.arts.includes(id));
    while(c.arts.length<limit&&choices.length){
      const i=Math.floor(rng()*choices.length);
      c.arts.push(choices.splice(i,1)[0]);
    }
  }
  function memory(c,line){
    if(c.story.length===24)c.story.splice(1,1);
    c.story.push(line);
  }
  function arrive(s,w,z){
    const id=++w.seen,seed=1+Math.floor(stream(s.created||0,id*17+5)()*0xfffffffe);
    const rng=stream(seed,1),grade=potential(rng());
    const animal=id===1?catalog[0]:choose(catalog.filter(b=>b.z===z),rng);
    const c=w.active={id,mob:animal.mob,z:animal.z,lv:s.lv,seed,grade,arts:[],wins:0,
      talent:grade>=2?gift({seed}):-1,awakened:false,rare:false,trained:0,insight:0,
      phase:'ready',route:-1,bank:0,remaining:0,story:[],letter:'',last:null};
    // Removing every spell from the hotbar should not strand the tutorial.
    const equipped=s.active.length?s.active:known(s);
    if(id===1)c.arts.push(equipped[0]);
    learn(c,equipped,room(c),rng);
    c.letter=id===1?'还记得竹根下的灰竹鼠吗？它捡了根竹枝，使出你的「'+G.spells[c.arts[0]].name+'」，把苍鬃狼王赶出了竹林。它在山门下等着，想叫你一声师父。　——许青筠':
      animal.origin+' 它偷偷学会了「'+artNames(c)+'」，如今托人送来了一份拜师礼。';
    memory(c,G.zones[c.z].name+'初遇 · 偷学了'+artNames(c)+'。');
    if(grade===4)memory(c,'天命之妖 · '+animal.trait+'。'+animal.origin);
    w.time=0;w.dry=0;
    G.log(s,'放虎归山 · '+animal.name+'偷学了'+artNames(c)+'，去万象查看传书。','gold');
  }

  function reward(c){
    const rng=stream(c.seed,6),relic=c.wins>=3&&stream(c.seed,7)()<.03;
    const tmp={uid:1},q=c.wins||c.id===1?4:3;
    // An existing letter must still award the exact item it previewed.
    const gear=!relic?G.makeGear(tmp,c.z,Math.floor(rng()*4),q,rng)
      :c.relicPool===8?G.randomBaseRelic(tmp,c.z,rng):G.makeRelic(tmp,c.z,Math.floor(rng()*4),rng);
    // Improve the same affixes, keeping to each quality's legal roll range.
    const cap=relic?16:q===4?10:8;
    const lifts=Math.max(0,c.wins-c.insight)+(c.wins>=2?2:0)+(c.wins>=4?2:0);
    for(let k=0;k<lifts;k++){
      const next=gear.mods.findIndex((_,i)=>{
        const [key,v]=gear.mods[(i+k)%gear.mods.length];
        return v<Math.round(cap*G.affixes[key].scale);
      });
      if(next<0)break;
      const mod=gear.mods[(next+k)%gear.mods.length],scale=G.affixes[mod[0]].scale;
      for(let roll=cap-4;roll<=cap;roll++){
        const v=Math.round(roll*scale);
        if(v>mod[1]){mod[1]=v;break}
      }
    }
    return {gear,stones:(20+Math.min(6,c.wins)*25)*(c.z+1),cores:c.wins<2?0:c.wins<4?1:2};
  }
  function grow(s,c){
    const {wins:n,route,seed}=c,animal=info(c),changes=[];
    const rng=stream(seed,9+n),before=c.arts.length;
    if(route===1)c.insight=Math.min(5,c.insight+1);
    if(n===2&&rng()<(route?.8:.5))learn(c,known(s),2,rng);
    if(n===3&&c.grade<4&&rng()<(route?.5:.25)){
      c.grade++;
      changes.push('突破至'+grades[c.grade]);
      if(c.grade>=2&&c.talent<0)c.talent=gift(c);
    }
    // A high-potential animal met before the hero learned enough skills
    // keeps its capacity and can fill it as the hero learns new spells.
    learn(c,s.active,room(c),rng);
    if(before<c.arts.length)changes.push('领悟'+c.arts.slice(before).map(id=>G.spells[id].name).join('、'));
    if((n===4||n===5)&&!c.rare&&stream(seed,8)()<(n===4?.08:.15)){
      c.rare=true;changes.push('灵脉变异，结契后天赋翻倍');
    }
    if(n===5){
      c.awakened=true;if(c.talent<0)c.talent=gift(c);
      changes.push('化身'+animal.form+'，觉醒'+G.X.traits[c.talent][0]);
    }
    if(n===6)changes.push('得封「'+animal.title+'」，可以出师');
    if(n===7)changes.push('留下一件信物 · '+animal.token);
    // Lock the pool on the actual third win, even for a pre-update pupil.
    // Already revealed rewards keep their original pool through later wins.
    if(n===3){
      c.relicPool=8;
      if(reward(c).gear.q===5)changes.push('寻得基础神装');
    }
    return changes.join('，');
  }
  function fight(s,c){
    const animal=info(c),foe=G.WildCombat.routes(c)[c.route];
    const retry=c.trained===1&&c.last?.win===false;
    const result=G.WildCombat.duel(c,foe,null,retry);
    c.last={...result,name:foe.name};
    c.remaining=0;
    if(!result.win){
      c.phase='lost';
      c.letter='师父，'+foe.name+'拦住了我。'+(retry?'我又试了一次，还是没能过去。':'我走了三十里，才想起你说过，回山的路不用认，听铃就好。')+' 能不能让许姑娘摇一摇？';
      memory(c,(retry?'苦修再战':'第 '+(c.wins+1)+' 战')+' · 惜败于'+foe.name+'。');
    }else{
      c.phase='ready';c.wins++;
      const change=grow(s,c);
      const news=[
        '我用「'+G.spells[c.arts[0]].name+'」赢了！师父，原来这一招也可以用来保护别人。',
        '路上有人问我师承何处。我报了你的名字，这回没结巴。',
        '山下的孩子托我教他们两招。我照着你教我的样子，先让他们站稳。',
        '今天下了场大雨。我把行囊藏在怀里，一样东西也没淋湿。',
        '水面上有个陌生的影子。试了试你的起手式，我才认出那是自己。',
        '师父，弟子可以自立山门了。开山那天，想请你坐在头一把交椅上。',
        '还记得我们第一次见面吗？随信附上'+animal.token+'。'
      ];
      c.letter=(retry?'这一次，我自己讨回了公道。':'')+(news[c.wins-1]||animal.visit)+(change?'　'+change+'。':'');
      memory(c,(retry?'百折不挠 · ':'')+c.wins+' 胜 · 击败'+foe.name+(change?'，'+change:'')+'。');
    }
    G.log(s,'放虎归山 · '+animal.name+(result.win?'取得 '+c.wins+' 连胜':'战败求援')+'，传书已到。',result.win?'gold':'jade');
  }
  function visit(s,w,dt){
    if(!w.visiting)return;
    for(const row of w.book){
      if(!row.wait)continue;
      row.wait=Math.max(0,row.wait-dt);
      if(!row.wait){
        const a=info(row);
        row.visit='师父，弟子带着门人回山了。'+a.visit+' 他们学的第一招，还是你当年教我的「'+G.spells[row.arts[0]].name+'」。';
        w.visits++;w.visiting--;
        G.log(s,'故人归山 · '+a.title+'带弟子来访，回信已收入放虎归山小传。','gold');
      }
    }
  }
  function tick(s,dt,z){
    if(!s.sex||(!s.wild&&z<0))return;
    const w=s.wild||(s.wild=init()),c=w.active;
    if(z>=0&&w.visiting)visit(s,w,dt);
    if(c){
      if(c.phase==='away'){
        const used=Math.min(dt,c.remaining);c.remaining-=used;dt-=used;
        if(c.remaining)return;
        fight(s,c);
      }
      // A battle is never authorised by the clock. Only store time that
      // elapsed after an actual result, capped at two future departures.
      if(c.last&&c.bank<capacity)c.bank=Math.min(capacity,c.bank+dt);
      return;
    }
    if(!w.seen){
      if(z>=0)w.time=Math.min(first,w.time+dt);
      if(w.time===first&&s.clears[0]&&s.known.some(Boolean))arrive(s,w,0);
      return;
    }
    if(z<0)return;
    w.time+=dt;
    while(w.time>=interval){
      w.time-=interval;
      if(w.dry===11||stream(s.created||0,0x410000+w.seen*12+w.dry)()<.15){
        arrive(s,w,z);return;
      }
      w.dry++;
    }
  }
  function dispatch(s,c,route){
    G.Caravan.finish(s,1);
    const amount=Math.min(trip,c.bank);
    c.phase='away';c.route=route;c.bank-=amount;c.remaining=trip-amount;
    if(c.remaining)return info(c).name+'已启程，战后将传书回山。';
    fight(s,c);
    return c.phase==='lost'?'战败求援 · 请查看传书':info(c).name+'取得 '+c.wins+' 连胜！';
  }
  function close(s,c,ending,message){
    const w=s.wild,{id,mob,z,lv,grade,arts,wins,rare,awakened,talent,story}=c;
    const wait=ending==='开山立派'?24*hour:0;
    memory(c,message);
    w.book.unshift({id,mob,z,lv,grade,arts,wins,rare,awakened,talent,story,ending,visit:'',wait});
    // Keep the latest eight letters and one best biography per species. A
    // record awaiting a return visit must survive until the letter comes.
    const best=new Map();
    for(const row of w.book){
      const old=best.get(row.mob);
      if(!old||row.wins>old.wins||row.wins===old.wins&&row.visit&&!old.visit)best.set(row.mob,row);
    }
    w.book=w.book.filter((r,i)=>i<8||best.get(r.mob)===r||r.wait);
    w.visiting=w.book.filter(r=>r.wait).length;
    w.active=null;
    G.Caravan.finish(s,1);
    G.log(s,'放虎归山 · '+info(c).name+' · '+message,'gold');
    return message;
  }
  function materials(s,c,prize){
    s.stones+=prize.stones;
    s.paths.cores[c.z]+=prize.cores;
    return '灵石 ×'+prize.stones+(prize.cores?'、'+G.zones[c.z].prefix+'精魄 ×'+prize.cores:'');
  }
  function collect(s,c){
    const r=reward(c),g=r.gear;
    if(!G.divine(g)&&s.bag.length>=G.BAG)return '请先在行囊腾出一个装备位，宝物会为你保留';
    g.id=s.uid++;
    G.keep(s,g);s.gearCount++;
    return close(s,c,'携宝归山','收下'+G.itemName(g)+'、'+materials(s,c,r)+'。');
  }
  function act(s,key,id=0){
    const c=s.wild?.active;
    if(!c||c.phase==='away')return '尚无待回复的传书';
    const animal=info(c);
    if(key==='adopt'){
      if(id!==-1&&!c.arts.includes(id))return '请选择它学过的招式';
      const slot=G.X.adoptWild(s,{...c,spell:id},stream(c.seed,101));
      if(slot<0)return '灵兽园已满，请先安置奇遇灵宠';
      G.clampLife(s);
      return close(s,c,'结契相伴',animal.name+'已入灵兽园，旧日所学与记忆一并保留。');
    }
    if(c.phase==='ready'){
      if(key==='go'&&(id===0||id===1))return dispatch(s,c,id);
      if(key==='take')return collect(s,c);
      if(key==='graduate'&&c.wins>=6)return close(s,c,'开山立派',animal.title+'拜别师门。再历练 24 小时，它将带弟子回山。');
    }
    if(c.phase==='lost'){
      if(key==='retry'&&!c.trained){
        c.trained=1;return dispatch(s,c,c.route);
      }
      if(key==='revenge'){
        const foe=G.WildCombat.routes(c)[c.route],battle=G.WildCombat.duel(c,foe,s);
        const news='师徒复仇 · 与'+foe.name+'交手 '+battle.turns+' 回合，';
        if(battle.win)return close(s,c,'讨回公道',news+'夺回'+materials(s,c,reward(c))+'。');
        return close(s,c,'败走归山',news+'未能追回失物。');
      }
      if(key==='end')return close(s,c,'就此别过','解下行囊，送它回到'+G.zones[c.z].name+'。');
    }
    return '这封传书已变，请重新选择';
  }

  const int=(n,max=1e12,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
  const text=(s,max=180)=>typeof s==='string'&&s.length<=max;
  const lines=(a,n)=>Array.isArray(a)&&a.length<=n&&a.every(v=>text(v));
  function character(s,c){
    return c&&int(c.id,s.wild.seen,1)&&int(c.mob,G.beasts.length-1)&&int(c.z,G.zones.length-1)&&
      info(c)?.z===c.z&&int(c.lv,G.MAX)&&int(c.grade,4)&&int(c.wins)&&int(c.talent,3,-1)&&
      typeof c.rare==='boolean'&&(!c.rare||c.wins>=4)&&c.awakened===(c.wins>=5)&&
      ((c.grade>=2||c.awakened)===(c.talent>=0))&&
      Array.isArray(c.arts)&&int(c.arts.length,3,1)&&new Set(c.arts).size===c.arts.length&&
      c.arts.every(i=>int(i,G.spells.length-1)&&s.known[i])&&lines(c.story,24);
  }
  function valid(s){
    const w=s.wild;
    if(w===undefined)return true;
    if(!w||!int(w.seen)||!int(w.dry,11)||!int(w.time,w.seen?interval-1:first)||!int(w.visits,w.seen)||
       !Array.isArray(w.book)||w.book.length>24||(!w.seen&&w.dry))return false;
    const c=w.active;
    let previous=w.seen+(c?0:1),visiting=0;
    for(const row of w.book){
      if(!character(s,row)||row.id>=previous||!text(row.ending,30)||!text(row.visit)||
         !int(row.wait,24*hour)||(row.wait&&(row.visit||row.wins<6)))return false;
      if(row.wait)visiting++;
      previous=row.id;
    }
    if(visiting!==(w.visiting??0))return false;
    if(c===null)return true;
    if(!character(s,c)||c.id!==w.seen||w.dry||w.time||!int(c.seed,0xffffffff,1)||
      (c.relicPool!==undefined&&(c.wins<3||c.relicPool!==8))||
      !int(c.trained,1)||!int(c.insight,Math.min(c.wins,5))||!int(c.route,1,-1)||
      !int(c.bank,capacity)||!int(c.remaining,trip)||!text(c.letter,360)||
      !['ready','away','lost'].includes(c.phase)||(c.phase==='away')!==(c.remaining>0)||
      (c.phase==='away'&&c.bank)||(c.route<0&&(c.phase!=='ready'||c.last)))return false;
    const r=c.last;
    if(r===null)return !c.wins&&!c.trained&&!c.bank&&c.phase!=='lost';
    return r&&typeof r.win==='boolean'&&r.win===(r.enemy===0)&&int(r.turns,30,1)&&
      int(r.hp)&&int(r.enemy)&&text(r.name,30)&&lines(r.log,5)&&
      (c.phase!=='lost'||!r.win)&&(c.phase!=='ready'||r.win)&&(!r.win||c.wins>0);
  }
  return {read,catalog,info,grades,init,tick,valid,reward,act};
}
if(typeof module!=='undefined'&&module.exports)module.exports=create;
else root.YunWild=create;
})(globalThis);
