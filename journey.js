'use strict';
/* 万象 · 仅保存翻页和选中状态，持有物及结算均以当前存档为准。 */
window.YunJourney=function({G,wild,read,panel,btn,chip,icon,beast,openView,popup,close,notify,detail,duration,n,short,zoneInfo,visual}){
  const X=G.X,R=G.Road;
  let page=0,chosen=-1,artPick=-1,forgeZone=-1,forgeTab=0,hunt=-1,slot=0,targetId=0,foodIds=[];
  const x=()=>read().paths;
  const percent=v=>Math.round(10000*v)/100+'%';
  const tile=i=>`<i class="treasure s${i}" aria-hidden="true"></i>`;
  const baby=i=>`<i class="cub" aria-hidden="true" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></i>`;
  const action=(key,t,i=0,on=false,disabled=false)=>btn('x-'+key,t,'btn smallbtn'+(on?' primary':''),i,disabled);
  const go=(id,t,cls='link')=>btn('x-go',t,cls,id);
  const info=(t,msg)=>`<div class="jInfo"><strong>${t}</strong><small>${msg}</small></div>`;
  const strip=(...pairs)=>`<div class="supplies">${pairs.map(([name,value,need])=>`<span>${name} <b>${need==null?short(value):n(value)+' / '+n(need)}</b></span>`).join('')}</div>`;
  const bar=(v,m)=>`<div class="jMeter"><i style="width:${Math.min(v*100/m,100)}%"></i></div>`;
  const art=(i)=>i<0?'':tile(i);
  const row=(pic,t,msg,buttons='')=>`<div class="jRow">${pic}${info(t,msg)}<div class="jButtons">${buttons}</div></div>`;
  // Keep the old quest destinations stable. Route 4 is now a tab inside 5.
  const views=[
    ['万象',15,hub,'farm'],['洞府经营',10,farm,'farm'],['灵宠',11,pets,'pets'],['法宝',0,artifact,'treasure'],['神装铸造',8],['炼器坊',12,forge,'forge'],
    ['修行流派',4,styles,'study'],['宗门事务',14,schools,'school'],['通天塔',2,tower,'tower'],['山中奇遇',15,omen,'farm'],['坊市',7,market,'farm']
  ];
  const tabs=(key,labels,current)=>`<div class="tabs craftTabs" role="group" aria-label="${key==='pillTab'?'丹房':'炼器坊'}功能">${labels.map((label,i)=>
    `<button class="tab${i===current?' chosen':''}" data-a="${key}" data-id="${i}" aria-pressed="${i===current}">${label}</button>`).join('')}</div>`;
  const jhead=(i,txt)=>`<div class="jHead">${go(0,'‹ 万象')}<span>${txt}</span></div>`;
  const sum=a=>a.reduce((v,t)=>v+t,0);
  const alert=()=>wild?.alert()||x().omen>=0||!!x().hatch||x().eggs.some((v,i)=>v&&!x().pets[i])||X.readyTreasure(read())>=0;
  function notices(){
    const id=X.readyTreasure(read());
    return id>=0?quick(3,'寻宝任务完成 · 领取'+X.treasures[id][0]):alert()?quick(0,'万象 · 查看灵卵与奇遇'):'';
  }
  const petName=i=>G.beasts[(X.pets[i]||x().pets[i].wild).mob];
  function trainingLink(){
    const s=read(),r=X.training(s);
    return btn('x-training',G.realms[G.realm(s.lv)]+'期 · 强化每级 +'+r.forge+'% · 战斗加成生效 '+percent(r.combat),'link trainingLink');
  }
  function trainingGuide(){
    const current=Math.min(5,G.realm(read().lv));
    popup('境界与养成',`<p class="jNote">突破大境界后，已投入的强化等级和培养进度自动按新境界生效。切换秘境或难度不会改变角色加成。</p>
      <table class="tierTable trainingTable"><thead><tr><th>境界</th><th>强化每级</th><th>战斗加成比例</th></tr></thead>
      <tbody>${G.realms.slice(0,6).map((realm,i)=>{
        const r=X.training({lv:i*9});
        return `<tr ${i===current?'aria-current="true"':''}><th>${realm}${i===5?'及以上':''}</th><td>+${r.forge}%</td><td>${percent(r.combat)}</td></tr>`;
      }).join('')}</tbody></table>
      <div class="desc"><strong>装备强化</strong>按当前境界，每级提高这件装备的主属性。强化跟随装备，不会转移给换上的另一件。</div>
      <div class="desc"><strong>战斗加成比例</strong>灵宠协战伤害、法宝和流派的战斗数值按表中比例生效。各页面已计入该比例。灵宠天赋、定身、复生、冷却、静修、炼丹和洞府产出不受影响。</div>
      <div class="actions">${btn('road','百日问道')}${btn('close','知道了','btn primary')}</div>`);
  }
  function hub(){
    const s=read(),a=x(),buds=a.pets.filter(Boolean).length,ready=X.readyTreasure(s);
    const reward=ready>=0?X.treasures[ready][0]+'可领取':'';
    const artHint=reward||(a.artifact>=0?X.treasures[a.artifact][0]+' · '+a.artLv+' 阶':
      s.run?.nextArtifact!=null?'已预约出战':a.artOwned.some(Boolean)?'选择出战':'查看寻宝任务');
    const hints=['','建筑 '+sum(a.build)+' 级',a.hatch?'待选天赋':sum(a.eggs)?'待孵化 '+sum(a.eggs):'已结契 '+buds+(a.pets.length>X.pets.length?' 只':' / 9'),
      artHint,'','铸造 · 淬炼',
      a.style<0?'选择心法':X.styles[a.style][0]+' · '+a.mastery[a.style]+' 重',s.sect<0?'择师入门':X.ranks[a.rank[s.sect]],
      '已过 '+a.floor+' / 81 层',a.omen<0?'等待机缘':X.omens[a.omen][0]];
    const cue=reward||(a.hatch?'新灵宠等待抉择':sum(a.eggs)?'灵卵有了动静':a.omen>=0?'遇见'+X.omens[a.omen][0]:!s.clears[0]?'初探青竹林':a.artifact<0?artHint:'栖云峰 · 修行中');
    const jump=reward?3:a.hatch||sum(a.eggs)?2:a.omen>=0?9:!s.clears[0]?-1:a.artifact<0?3:1;
    return `<div class="jBanner"><div><small>云岫问仙　·　万象录</small><h3>${cue}</h3></div>${jump<0?btn('zones','前往秘境','jBannerBtn'):go(jump,'前往 ›','jBannerBtn')}</div>
      <div class="jEntries">
        ${btn('road',icon(3)+info('百日问道',G.realms[G.realm(s.lv)]+'篇'),'jQuick')}
        ${btn('pills',icon(14)+info('丹房','炼丹 · 服丹'),'jQuick')}
      </div>
      ${wild?.entry()||''}
      ${go(10,'<span>'+icon(1)+'坊市 · 出售余料</span><span>今日余 '+n(X.allowance(s).left)+' 灵石 ›</span>','jQuick marketEntry')}
      <div class="jGrid">${[1,2,3,5,6,7,8,9].map(id=>{
        const [title,k]=views[id],mark=id===2&&(a.hatch||sum(a.eggs))||id===9&&a.omen>=0||id===3&&(reward||X.treasures.some((_,j)=>X.canAwaken(a,j)));
        if(id===5)return btn('x-forgeTab',art(k)+info(title,hints[id]),'jTile',0);
        return go(id,art(id===3?Math.max(0,ready>=0?ready:a.artifact):k)+info(title,hints[id]),'jTile'+(mark?' waiting':''));
      }).join('')}</div>
      ${strip(['灵草',a.herbs],['玄铁',a.iron],['心得',a.wisdom],['洗髓砂',a.sand])}${btn('collection','山海藏珍 · 称号与景致 ›','link trainingLink')}${trainingLink()}`;
  }
  let sale=null;
  function market(){
    const s=read(),q=X.allowance(s);
    return jhead(10,chip(s.stones))+
      `<div class="jBox marketHead"><small>今日还可换取</small><h3>${n(q.left)} / ${n(q.limit)} 灵石</h3>
       ${bar(q.used,q.limit)}<p>${G.realms[G.realm(s.lv)]}期额度 · 北京时间零点刷新。每 10 份一组，确认后才扣除材料。</p></div>`+
      X.wares.map(([k,title,price],i)=>row(tile([5,7,9,10,12][i]),title+' · '+n(s.paths[k])+' 份',
        '10 份换 '+price+' 灵石',action('offer','出售',i,true,!X.sellable(s,i)))).join('')+
      '<p class="jNote">玄铁用于强化，心得用于精进功法。灵草、玄铁还能升级洞府，请留足所需材料。</p>';
  }
  function offer(i){
    const s=read(),max=X.sellable(s,i);
    if(!max)return notify('库存或今日额度不足');
    const [k,name,price]=X.wares[i];
    sale={i,max,day:X.allowance(s).day};
    popup('出售'+name,`<p>持有 ${n(s.paths[k])} 份 · 每 10 份换 ${price} 灵石</p>
      <div class="marketChoices">${[...new Set([1,10,100,max].filter(v=>v<=max))].map(v=>
        action('quote','出售 '+n(10*v)+' 份'+(max===v?'（最多）':'')+' · '+n(price*v)+' 灵石',v)).join('')}</div>
      <div class="actions">${btn('close','取消')}</div>`);
  }
  function farm(){
    const a=x(),s=read(),waiting=X.waitingForMap(a),[field,ore,stones,xp,study]=X.yields(a,!waiting);
    const cycle='每 '+X.harvestMinutes+' 分钟';
    const per=[cycle+' '+field+' '+(a.crop?'灵果':'灵草'),'每级 +'+X.arrayBonus+'% · 静修 +'+a.build[1]*X.arrayBonus+'%',
      cycle+' '+stones+' 灵石、'+ore+' 玄铁',a.autoPill<0?'已停炉':cycle+'最多 '+Math.ceil(a.build[3]/3)+' 枚'+G.pills[a.autoPill].name,
      '出战灵宠'+cycle+' +'+xp+' 经验',cycle+' +'+study+' 心得'];
    return jhead(1,chip(s.stones))+strip(['灵草',a.herbs],['灵果',a.fruit],['玄铁',a.iron],['心得',a.wisdom])+
      `<p class="jNote">${cycle}收成 · 下次收成 <b id="harvestClock">${duration(X.harvestIn(a))}</b></p>`+
      (waiting?'<p class="jNote">持图未满 5 分钟，本次按基础产量结算。</p>':'')+
      X.buildings.map(([name,desc],i)=>{
        const lv=a.build[i];
        let more='';
        if(i===0&&lv)more=action('sow',a.crop?'改种灵草':'改种灵果');
        if(i===1)more=btn('rates','修速明细','link');
        if(i===3&&lv)more=btn('pillTab','自动炼丹','btn smallbtn',2);
        return row(tile(i+5),name+' · '+(lv?lv+' 级':'未建'),(lv?per[i]:desc)+(X.buildSupply(lv)?' · 升级需灵草、玄铁各 '+X.buildSupply(lv):''),
          more+action('build',lv===10?'已满级':(lv?'升级':'建造')+chip(X.buildCost(lv)),i,true,lv===10));
      }).join('')+`<div class="actions farmLinks">${btn('pills','丹房','link')}${btn('x-forgeTab','炼器坊','link',0)}${go(2,'灵兽园')}${go(6,'参悟心得')}</div>`;
  }
  function buddyPic(i){
    if(x().pets[i]?.wild)return beast(x().pets[i].wild.mob);
    return x().pets[i]?.evo?beast(X.pets[i].mob):baby(i);
  }
  function traits(p){
    const [name,key,v]=X.traits[p.trait];
    return `<span class="jTrait">${p.rare?'变异 · ':''}${name}　${G.affixes[key].label} +${v*(p.rare?2:1)}%</span>
    ${strip(['资质',p.power],['成长',p.growth])}`;
  }
  function petIndex(){
    const a=x();
    if(chosen<0||chosen>=X.pets.length&&!a.pets[chosen]){
      const available=a.eggs.findIndex(Boolean);
      chosen=a.hatch?.id??(available>=0?available:Math.max(0,a.companion));
    }
    return chosen;
  }
  function mountainPet(p){
    const w=p.wild,entry=G.Wild.info(w),spell=G.spells[w.spell],lock=X.releaseLock(read(),p.id);
    const title=[G.Wild.grades[w.grade],w.awakened?entry.form:'',w.grade===4?entry.trait:'',w.wins>=6?entry.title:''].filter(Boolean);
    const tale=read().wild?.book.find(c=>c.id===w.id&&c.mob===w.mob)?.story||w.story;
    const text=line=>line.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    return `<div class="jBox petCapture"><div class="artHeading"><h4>偷师功法</h4><small>每两回合协战一次</small></div>
      <div class="actions">${[-1,...w.arts].map(id=>action('teachWild',G.spells[id]?.name||'本能协击',id,w.spell===id,w.spell===id)).join('')}</div>
      <p>${spell?spell.name+' · 冷却 '+spell.cd+' 回合。可施法时替代协击，冷却或封术时普通协击。':'本能协击 · 每次造成基础协战伤害的 145%。'}切换从下场战斗生效。</p></div>
      <div class="jBox petCapture"><div class="artHeading"><h4>${title.join(' · ')}</h4><small>第 ${w.id} 遇</small></div>
      <p>${G.zones[w.z].name}相识 · ${w.wins} 连胜</p>
      ${(tale.length?tale:[entry.origin]).map(line=>'<p>'+text(line)+'</p>').join('')}
      <div class="actions">${btn('wild','放虎归山 ›','link')}${action('askRelease','送它归山',p.id,false,!!lock)}</div>
      ${lock?'<small>'+lock+'</small>':''}</div>`;
  }
  function pets(){
    const a=x(),i=petIndex(),p=a.pets[i],w=p?.wild,d=w||X.pets[i];
    const mountain=a.pets.slice(X.pets.length).filter(Boolean).sort((l,r)=>r.wild.id-l.wild.id);
    const groups=mountain.length?'<div class="actions">'+
      action('pet','灵卵结契',a.hatch?.id??Math.max(0,a.eggs.findIndex(Boolean)),!w)+
      action('pet','奇遇灵宠 '+mountain.length+' / '+X.wildCap,mountain[0].id,!!w)+'</div>':'';
    const has=a.companion===i,cap=R.limit(read().lv).pet,paused=p&&p.lv>=cap;
    const food=p&&X.feedCost(p.lv),core=G.zones[d.z].prefix+'精魄',count=a.cores[d.z];
    const after=count-(d.capture||0),recipe=X.bossGear.findIndex(g=>g.zone===d.z);
    const casting=recipe>=0?X.bossRecipe(read(),recipe):null;
    const gap=casting&&!casting.owned?Math.max(0,casting.gear.cores-Math.max(0,after)):0;
    const others=X.pets.filter(v=>v.z===d.z&&v.id!==i).map(v=>petName(v.id));
    return jhead(2,has?'基础协战伤害 '+percent(X.petAttack(read())):a.companion<0?'尚未出战':petName(a.companion)+'出战')+
      (a.hatch?`<div class="jPrompt">待选 · ${petName(a.hatch.id)}${action('compare','对比天赋',0,true)}</div>`:'')+
      groups+`<div class="petLine">${(w?mountain:X.pets).map(({id:j,wild:v})=>btn('x-pet',buddyPic(j)+'<span>'+petName(j)+'</span>'+(v?'<small>第 '+v.id+' 遇</small>':'')+(a.eggs[j]?'<b>'+a.eggs[j]+'</b>':a.companion===j?'<b>战</b>':''),'petPick'+(i===j?' picked':'')+(!a.pets[j]&&!a.eggs[j]?' ghost':''),j)).join('')}</div>
      <div class="petMain"><div class="petPicture">${buddyPic(i)}</div><div><h3>${petName(i)} ${p?'<small>'+(p.evo?'成兽':'幼兽')+' · '+p.lv+' 级</small>':''}</h3>
        <p>${w?'协战 · '+(G.spells[w.spell]?.name||'本能协击'):d.skill+' · '+d.desc}</p><p class="jade">${p?.evo&&p.lv>=20?"已领悟":"进化且满 20 级"} · ${w?'同心 · 协战威力提升 15%':X.instincts[i]}</p>${p?traits(p):'<small>首次击败该兽必得一枚灵卵。</small>'}</div></div>
      ${p?`<div class="petTrain">${bar(p.xp,X.petNeed(p))}<small>${paused?p.lv===30?'已满级':'达到本境上限 · 暂停培养':'经验 '+p.xp+' / '+X.petNeed(p)+' · 每次 '+food+' 灵果或 '+5*food+' 灵草，优先用灵果'}</small>
        <div class="actions">${action('deploy',has?'休息':'出战',i,!has)}${action('feed',paused?'本境已满':a.fruit>=food?'灵果培养 +100':'灵草培养 +100',i,true,paused||!X.canFeed(a,p))}
          ${p.evo?'':action('evolve','进化',i,false,p.lv<5||count<3||read().stones<150)}</div>
        ${p.evo?'':'<p class="hint">满 5 级，用 3 枚'+core+'与 150 灵石进化，协战威力提升 60%。</p>'}</div>`:''}
      ${strip(...(w?[]:[['灵卵',a.eggs[i]]]),[core,count],['灵果',a.fruit],['灵草',a.herbs])}
      ${p&&read().lv>=12?'<p class="jNote">灵果也能炼制御灵丹，满级灵宠仍可受益。'+btn('pillTab','前往丹房 ›','link',1)+'</p>':''}
      `+(w?mountainPet(p):`<div class="jBox petCapture"><div class="artHeading"><h4>捕捉灵卵</h4>${btn('zone',G.zones[d.z].name+' · 第 '+(G.zones[d.z].mobs.indexOf(d.mob)+1)+' 关 ›','link',d.z)}</div>
        <p>${core} ${n(count)} 枚 · ${after>=0?'捕捉后剩 '+n(after)+' 枚':'还差 '+n(-after)+' 枚'}</p>
        ${others.length?'<small>与'+others.join('、')+'共用'+core+'。</small>':''}
        ${gap?'<small>按捕捉后余额计算，铸造'+casting.gear.name+'还需 '+n(gap)+' 枚'+core+'。</small>':''}
        ${p&&!p.evo&&p.lv>=5&&count>=3&&after>=0&&after<3?'<small class="red">捕捉后精魄将不足以进化，请优先进化。</small>':''}
        <div class="actions">${action('capture','捕捉 · '+d.capture+' 枚精魄',i,false,after<0)}${action('hatch','孵化灵卵',i,true,!a.eggs[i]||!!a.hatch)}</div>
        <small>首通必得精魄，重刷首领掉率 ${percent(G.zones[d.z].bossMaterials)}。</small>
      </div>`);
  }
  function compare(){
    const h=x().hatch;if(!h)return;
    popup(petName(h.id)+' · 择灵',`<p>等级和进化阶段会保留，放归的一只留下灵果 ×1。</p>
      <div class="desc"><strong>原灵宠</strong>${traits(x().pets[h.id])}</div>
      <div class="desc"><strong>新孵化</strong>${traits(h)}</div>
      <div class="actions">${action('adopt','保留原天赋',0)}${action('adopt','改用新天赋',1,true)}</div>`,'pickPet');
  }
  function artStatus(){
    const a=x(),id=a.artifact;
    if(page===1||page===0)return String(id);
    if(page!==3)return '';
    const amount=id<0?0:Math.min(a.deeds[id],id===3?1000:X.deeds[id][1]);
    return [id,amount,read().run?.nextArtifact].join('/');
  }
  function questLink(s,g){
    if(g.done)return '<span class="artDone">已完成</span>';
    switch(g.kind){
      case 'clear':return s.run?btn('adventure','看战斗','link'):btn('zone','去秘境','link',g.k);
      case 'forge':return s.equip[g.k]?btn('detail','去强化','link',s.equip[g.k].id):btn('bag','去穿戴','link');
      case 'kiln':case 'home':return go(1,'去经营');
      case 'craft':return btn('pills','去炼丹','link');
      case 'tower':return go(8,'去登塔');
      case 'pets':return go(2,'去孵化');
    }
  }
  function questCard(s,id,q){
    const first=!s.paths.artOwned.some(Boolean);
    const claim=first?(s.run?'领取并预约':'领取并出战'):'领取法宝';
    const count=q.goals.filter(g=>g.done).length;
    return `<section class="jBox artQuest">
      <div class="artHeading"><h4>${q.name}</h4><small>${q.ready?'任务完成':'任务进度 '+count+' / '+q.goals.length}</small></div>
      <p>${q.story}</p>
      ${q.goals.map(g=>`<div class="artStep"><div>
        <div class="artGoal"><span>${g.label}</span><b>${g.value} / ${g.target}</b></div>${bar(g.value,g.target)}
      </div>${questLink(s,g)}</div>`).join('')}
      <div class="artPrize"><span>奖励 · <strong>${X.treasures[id][0]}</strong></span>
        ${q.ready?action('claimTreasure',claim,id,true):'<small>达标后在此领取</small>'}</div>
    </section>`;
  }
  function artifact(){
    const supply=X.temperQuote(x());
    const s=read(),a=x(),active=a.artifact,pending=s.run?.nextArtifact;
    const i=artPick>=0?artPick:active>=0?active:0;
    const equipped=i===active,queued=i===pending,owned=a.artOwned[i];
    const quests=X.treasures.map((_,j)=>X.treasureQuest(s,j));
    const [name,,spirit]=X.treasures[i],l=a.artLv,cap=R.limit(s.lv).art;
    const v=X.artifactStats(s,i),awake=a.spirits[i];
    const [task,goal,unit]=X.deeds[i],progress=Math.min(goal,a.deeds[i]);
    const role=['暴击追击','炼丹续航','减伤反震','兽魂协战','静修护体'];
    const effect=[
      ()=>`暴击率 +${v.crit}%，暴击追加相当于攻击 ${percent(v.blade)} 的剑气伤害。`,
      ()=>`每四回合回复 ${percent(v.heal)} 气血。炼丹与炼器成功率 +${v.craft}%，最高 100%。`,
      ()=>`受到的攻击伤害降低 ${percent(v.guard)}。${v.reflect?'反震所受伤害的 '+percent(v.reflect)+'。':''}`,
      ()=>`每 ${v.period} 回合追加攻击的 ${percent(v.strike)}。秘境掉落材料时收魂，已有 ${n(a.deeds[3])} 点，最多计入 1,000 点。`,
      ()=>`静修 +${v.speed}%，每个敌人的偶数回合减伤 ${percent(v.ward)}。持图满 5 分钟后灵田、玄铁产量 ×${v.harvest}。`
    ][i]();
    const tabs=X.treasures.map(([t],j)=>{
      const state=quests[j].ready?'可领':!a.artOwned[j]?'待寻':j===active?'出战':pending===j?'预约':a.spirits[j]?'已醒':X.canAwaken(a,j)?'可醒':'已得';
      const cls=quests[j].ready?'canClaim':!a.artOwned[j]?'toFind':active===j?'isActive':'';
      return `<button data-a="x-previewArt" data-id="${j}" aria-pressed="${i===j}" class="artTab ${cls}">${tile(j)}<strong>${t}</strong><small>${state}</small></button>`;
    }).join('');
    const switchBtn=queued?action('cancelSwap','取消预约',i):equipped?'<b class="artOn">当前出战</b>':
      action('bind',s.run?pending!=null?'改约此宝':'预约换宝':active<0?'启用法宝':'切换出战',i,true);
    const status=pending!=null?`本轮结束换为<strong>${X.treasures[pending][0]}</strong>`:
      s.run?'本轮结束后换宝':active<0?'选择已获得的法宝':'切换免费 · 仅出战法宝生效';
    const detail=`<div class="artStage artTone${i}"><div class="artHalo">${tile(i)}</div><div>
       <small>${role[i]} · ${l?l+' 阶':'一阶'}${!owned||!l?'预览':''}</small><h3>${name}</h3><p>${effect}</p>
       </div></div>
       ${owned?`<div class="artSwitch"><span>${status}</span>${switchBtn}</div>`:questCard(s,i,quests[i])}`;
    const head=jhead(3,'器韵 '+n(a.essence))+
      `<div class="artHead"><span>${active<0?'寻宝任务':'出战 · '+X.treasures[active][0]}</span><span>已得 ${a.artOwned.filter(Boolean).length} / 5　器灵 ${X.spiritCount(a)} / 5</span></div>
      <div class="artTabs">${tabs}</div>${detail}
      ${s.run?`<div class="artReturn">${pending!=null&&!queued?action('cancelSwap','取消预约',pending):''}${btn('adventure','返回战斗','link')}</div>`:''}`;
    if(!owned)return head;
    const soul=`<div class="jBox artSoul"><div class="artHeading"><h4>${spirit.split(' · ')[0]}</h4><small>${awake?'已唤醒':progress===goal?'修行完成':'出战时积累'}</small></div>
      <p>${spirit.split(' · ')[1]}${i===1?' '+percent(X.cauldronGuard(s)):''}。</p>
      ${awake?'<small>换宝后保留，出战时生效。</small>':`
      <div class="artGoal"><span>${task}</span><b>${progress} / ${goal} ${unit}</b></div>${bar(progress,goal)}
      <small>法宝五阶 · 心得 ${X.spiritCost.wisdom} · 器韵 ${X.spiritCost.essence}</small>
      ${equipped?action('awaken','唤醒器灵',i,true,!X.canAwaken(a,i)):''}`}</div>`;
    const shared=`<div class="jBox artForge"><div class="artHeading"><h4>五宝共炼</h4><small>${l?'共 '+l+' 阶 · 本境上限 '+cap+' 阶':'启用后从一阶开始'}</small></div>
      ${!l?'<small>首次启用免费。</small>':
        l>=cap?'<p>'+(l===10?'十阶圆满':'已达本境上限，器韵会保留')+'。</p>':
        `<div class="artGoal"><span>升至 ${l+1} 阶</span><b>器韵 ${X.artNeed(l)} · 灵石 ${l*100}</b></div>${bar(a.essence,X.artNeed(l))}
        <p class="jNote">玄铁 ${n(a.iron)} / ${n(supply.iron)} · 前六境精魄共 ${supply.need} 枚。${supply.parts.map((v,i)=>v?G.zones[i].prefix+' ×'+v:'').filter(Boolean).join('、')}${supply.left?' · 还缺 '+supply.left+' 枚':''}</p>`}
      ${l?`<div class="actions">${X.needsEssence(a)?action('consumeGear','吞噬装备'):'<small>器韵已足够唤醒全部器灵</small>'}${l<cap?action('temper','祭炼一阶',0,true,a.essence<X.artNeed(l)||s.stones<l*100||a.iron<supply.iron||!!supply.left):''}</div>`:''}
      </div>`;
    return head+`${strip(['心得',a.wisdom],['灵石',s.stones])}
      <div class="artTraining">${soul}${shared}</div>`;
  }
  function consumeGear(){
    const items=X.feedable(read());
    if(!items.length)return notify('没有多余装备，前往秘境获取');
    foodIds=items.map(g=>g.id);
    popup('吞噬装备',`<p>吞噬行囊中 ${items.length} 件多余装备，获得 ${n(items.reduce((v,g)=>v+X.foodValue(g),0))} 器韵。</p><p class="hint">保留已强化、锁定、配装方案引用、各部位评分最高的装备及神装。吞噬后无法找回。</p>
       <div class="actions">${btn('close','取消')}${action('confirmFood','确认吞噬',0,true)}</div>`);
  }
  const forgeSections=[['定向炼器',smith],['神装铸造',hunting],['装备淬炼',tuning],['套装一览',outfits]];
  function forge(){
    const head=forgeTab===1?`<div class="jHead huntLinks">${go(0,'‹ 万象')}${btn('cores','材料明细 ›','link')}${btn('vault','我的神藏 ›','link')}</div>`:jhead(5,chip(read().stones));
    return head+tabs('x-forgeTab',forgeSections.map(([title])=>title),forgeTab)+forgeSections[forgeTab][1]();
  }
  function smith(){
    const a=x(),s=read(),f=forgeZone<0?s.clears.reduce((k,v,i)=>v?i:k,0):forgeZone;
    const zone=G.zones[f],price=(f+1)*80,iron=X.smithIron[f],full=s.bag.length>=G.BAG;
    const need=!a.build[3]?'请先在洞府建造丹炉':!s.clears[f]?'通关'+zone.name+'后可炼制该境装备':full?'行囊已满，请先腾出一个空位':'';
    const help=!a.build[3]?go(1,'前往建造'):!s.clears[f]?btn('zone','前往秘境','link',f):btn('bag','整理行囊','link');
    return (need?`<div class="jPrompt">${need}${help}</div>`:'')+
      `<div class="jBox smithBox">
        <h4>选择秘境</h4><div class="jChoices forgeZones">${G.zones.map((z,j)=>action('zoneSelect',z.name,j,f===j,!s.clears[j])).join('')}</div>
        <h4>选择部位</h4><div class="jChoices forgeSlots">${G.slots.map((k,j)=>action('slot',icon(8+j)+k,j,j===slot)).join('')}</div>
        <div class="craftPreview">${icon(8+slot)}${info(G.itemName({zone:f,slot}),'珍品至仙品 · 仅仙品自动锁定')}<strong>${a.build[3]?'成功率 '+X.success(a)+'%':'未建丹炉'}</strong></div>
        ${strip([zone.prefix+'精魄',a.cores[f],2],['玄铁',a.iron,iron],['灵石',s.stones,price])}
        <p class="jNote">炼器失败会损耗材料。</p>
        <div class="actions">${btn('bag','查看行囊')}${action('smith','炼制'+G.slots[slot],f*4+slot,true,!!need||a.cores[f]<2||a.iron<iron||s.stones<price)}</div></div>`;
  }
  const relicHead=g=>`<div class="legendHead">${tile([0,2,11,13][g.slot])}
    ${info(g.name+' · '+g.skill,G.slots[g.slot]+' · '+g.effect)}</div>`;
  function bossItems(){
    const s=read();
    return X.bossGear.map((gear,i)=>{
      const {boss,ore,owned}=X.bossRecipe(s,i);
      return `<section class="jBox huntEntry">${relicHead(gear)}
        <div class="legendFoot"><span>${G.Bonds.bosses[boss][0]} · ${owned?'已铸成':gear.ore+' '+n(ore)+' / '+gear.need}</span>
        ${btn('x-bossRecipe','查看配方 ›','link',i)}</div></section>`;
    }).join('');
  }
  function hunting(){
    const s=read();
    const {gear,boss,lv,zone,core,count,ore,owned,ready,reason}=X.bossRecipe(s,hunt);
    const trade=X.oreTrade,iron=s.paths.iron,source=G.Bonds.bosses[boss][0];
    const shared=zone.i<6?'法宝祭炼也会消耗前六境精魄。':'';
    const row=(label,stock,cost,link)=>`<div class="huntCost">
      <div><strong>${label}</strong>${link}</div><div>${bar(stock,cost)}</div>
      <div><b>${n(stock)} / ${n(cost)}</b><small class="${stock<cost?'shortage':'jade'}">${stock<cost?'还差 '+n(cost-stock):'铸后余 '+n(stock-cost)}</small></div></div>`;
    const toBoss=btn('y-hunt',source+' ›','link',hunt,s.lv<lv);
    const toZone=btn('zone',zone.name+' ›','link',zone.i);
    const choices=X.bossGear.map((g,i)=>{
      const r=X.bossRecipe(s,i);
      return `<button data-a="x-bossRecipe" data-id="${i}" aria-pressed="${i===hunt}">${g.name}
        <small>${r.owned?'已铸成':r.ready?'可铸造':s.lv<r.lv?G.rank(r.lv):Math.min(r.ore,g.need)+'/'+g.need}</small></button>`;
    }).join('');
    return `<div class="coreSummary">首领神装 · 精魄总计 <b>${n(sum(s.paths.cores))}</b> 枚 · 玄铁 <b>${n(iron)}</b> 份</div>
      <div class="huntPick" role="group" aria-label="选择首领神装">${choices}</div>
      <section class="jBox huntRecipe" data-hunt="${hunt}">${relicHead(gear)}
      <small class="sharedCore">首领散件 · 不计入套装 · 铭刻看${zone.name}通关难度</small>
      ${owned?`<div class="legendFoot"><strong class="jade">已铸成 · 强化 +${owned.forge}</strong>
        ${btn('detail','查看装备','btn primary smallbtn',owned.id)}</div>
        <div class="legendNumbers"><strong>${gear.ore} ×${n(ore)}</strong>${toBoss}</div>
        <small>每 ${trade.ore} 份同种锻材可换 ${trade.sand} 份洗髓砂。现有洗髓砂 ${n(s.paths.sand)} 份。</small>
        <div class="actions">${action('oreTrade','兑换 '+trade.sand+' 洗髓砂',hunt,false,ore<trade.ore)}${toZone}</div>`:
        row(gear.ore,ore,gear.need,toBoss)+row(core,count,gear.cores,toZone)+row('玄铁',iron,gear.iron,go(1,'洞府经营 ›'))+
        `<div class="legendFoot"><span class="${ready?'jade':'shortage'}">${ready?'必成 · 限一件':s.lv<lv?reason:'材料不足'}</span>
          ${action('huntForge','铸造'+gear.name,hunt,true,!ready)}</div>
        <small class="sharedCore">${shared}每种限铸一件，必成，自动锁定并收入神藏。</small>`}
      </section>`;
  }
  function setInfo(g){
    const a=read(),cnt=X.setCounts(a.equip)[g.zone],[name,k,v,k2,v2]=X.sets[g.zone];
    const set=G.divine(g)?`<strong>${g.hunt!=null?'首领':'基础'}散件 · 不计入套装</strong><span>铭刻依据${G.zones[g.zone].name}通关难度</span>
      ${g.hunt!=null?btn('x-bossRecipe','配方与兑换 ›','link',g.hunt):''}`:
      `<strong>${name}套装 · 已穿戴 ${cnt}/4</strong>
      <span class="${cnt>=2?'jade':''}">两件 · ${G.affixes[k].label} +${v}%</span>
      <span class="${cnt>=4?'jade':''}">四件 · ${G.affixes[k2].label} +${v2}%</span>
      <span>四件共鸣 · ${X.setGift(g.zone)}</span>`;
    return `<div class="jSet">${set}
      ${g.attune!=null?'<b>淬炼 · '+X.attuneText(g.attune)+'</b>':''}
      ${g.mark?'<b>'+G.tiers[g.mark].mark+' · 主属性 +'+G.tiers[g.mark].bonus+'%</b>':''}
      ${action('tune','洗练、铭刻与属性选择',g.id)}</div>`;
  }
  function inscription(g){
    const a=x(),lvl=g.mark||0,next=G.tiers[lvl+1],can=a.depths[g.zone]>lvl;
    return `<div class="jBox">
      <h4>灵纹 · ${lvl?G.tiers[lvl].mark+'　主属性 +'+G.tiers[lvl].bonus+'%':'未铭刻'}</h4>
      ${next?`<small>持有灵纹石 ${n(a.runes)} 枚。铭刻${next.mark}后主属性加成提升至 ${next.bonus}%，保留原词条和淬炼属性。</small>
      <div class="actions">${can?action('inscribe','铭刻'+next.mark+' · '+next.cost+' 灵纹石',0,true,a.runes<next.cost):
        btn('mode','通关'+G.zones[g.zone].name+' · '+next.name+'后解锁','link',g.zone*4+lvl+1)}</div>`:'<small>天纹已成，灵纹达到最高阶。</small>'}
      </div>`;
  }
  function loadTarget(){
    const s=read();return [...s.equip,...s.bag,...s.vault].find(v=>v?.id===targetId);
  }
  function attunePanel(s,g){
    const iron=s.paths.iron,cost=X.attuneCosts[g.q];
    const head=`<div class="artHeading"><h4>属性淬炼</h4><b>玄铁 ${n(iron)}</b></div>`;
    if(!X.canAttune(s,g))return `<div class="jBox tuneBox">${head}
      <p>首通${G.zones[g.slot].name}后开放${G.slots[g.slot]}的属性选择。</p>${btn('zone','查看秘境 ›','link',g.slot)}</div>`;
    const choices=X.attunements.map(([,,,name],id)=>{
      const q=X.attuneQuote(s,g,id),effect=X.attuneEffect(id);
      return `<div class="tuneRow${q.current?' selected':''}"><div><strong>${name}</strong><span>${effect}</span></div>
        ${action('attune',q.current?'已生效':'淬炼 · '+q.cost+' 玄铁',id,false,!!q.reason)}</div>`;
    }).join('');
    return `<div class="jBox tuneBox">${head}
      <div class="tuneStatus">当前属性　${X.attuneText(g.attune)}</div>
      <div class="tuneChoices" role="group" aria-label="淬炼属性">${choices}</div>
      ${g.attune==null?'':btn('x-attune','清除属性 · '+cost+' 玄铁','link tuneClear',3,iron<cost)}
      ${iron<cost?'<small class="red">玄铁不足，还差 '+n(cost-iron)+' 份。</small>':''}
      <small>必定成功，属性随装备保留。下场战斗生效。</small></div>`;
  }
  let attuneOrder=null;
  function askAttune(id){
    const s=read(),g=loadTarget();
    if(!g)return notify('装备已移出行囊');
    const {cost,reason}=X.attuneQuote(s,g,id);
    if(reason)return notify(reason);
    const clear=id===3;
    popup(clear?'确认清除属性':'确认属性淬炼',`<section class="attuneOrder">
      <h4 class="q${g.q}">${G.qualities[g.q]} · ${G.itemName(g)}</h4>
      <div class="attuneChange"><div><span>当前</span><b>${X.attuneText(g.attune)}</b></div>
        <div><span>${clear?'清除后':'淬炼后'}</span><b>${X.attuneText(id)}</b></div></div>
      <p>消耗 <strong>${cost} 玄铁</strong></p><p id="attuneBalance" aria-live="polite"></p>
      <small>${clear?'清除后不返还材料，再次淬炼仍需消耗玄铁。':'必定成功，保留装备原有词条、灵纹和强化等级。'}战斗中调整从下一场生效。</small>
      <div class="actions">${btn('close','取消')}${action('confirmAttune',clear?'确认清除':'确认淬炼',id,true)}</div></section>`,'attune');
    attuneOrder={g,id,cost,from:g.attune,balance:document.getElementById('attuneBalance')};
    refreshAttune();
  }
  function refreshAttune(){
    if(!attuneOrder?.balance.isConnected)return;
    const {balance,cost}=attuneOrder,iron=x().iron;
    balance.textContent='现有 '+n(iron)+'，'+(iron>=cost?'剩余 '+n(iron-cost)+' 玄铁':'还差 '+n(cost-iron)+' 玄铁');
  }
  function confirmAttune(id){
    const order=attuneOrder;
    if(!order?.balance.isConnected||!document.getElementById('popup').open)return;
    attuneOrder=null;close();
    const g=loadTarget();
    if(id!==order.id||g!==order.g||g.attune!==order.from||X.attuneCosts[g.q]!==order.cost)
      return notify('装备已变化，请重新选择属性');
    const s=read(),msg=X.gearAction(s,g,'attune',id);
    G.clampLife(s);notify(msg);
  }
  function tuning(){
    const a=x(),s=read(),g=loadTarget();
    const list=s.equip.map((it,i)=>it?action('tune',G.slots[i],it.id,g===it):'').join('');
    const base=strip(['洗髓砂',a.sand],['玄铁',a.iron],['灵纹石',a.runes]);
    if(!g&&!list){
      const haveGear=s.bag.length||s.vault.length;
      return base+`<div class="jBox"><h4>${haveGear?'选择一件装备':'尚无可淬炼的装备'}</h4>
        <p>${haveGear?'在行囊中点开装备详情，选择「洗练、铭刻与属性选择」。':'从秘境获得装备后，可在此洗练、铭刻和选择属性。'}</p>
        <div class="actions">${haveGear?btn('bag','打开行囊','btn primary'):btn('zones','前往秘境','btn primary')}</div></div>`;
    }
    const choices=`<div class="jChoices">${list}${btn('bag','行囊选装备','link')}</div>`;
    if(!g)return base+choices;
    const pin=g.pins||[],cost=(g.q+1)*10;
    return base+choices+`<div class="jBox"><h4 class="q${g.q}">${G.qualities[g.q]} · ${G.itemName(g)}　${G.props[g.slot]} +${n(G.boost(s,g))}</h4>
      ${g.mods.map(([k,v],i)=>`<div class="jMod"><b>${G.affixes[k].name}</b><span>${g.slot===3&&k==='speed'?'旧词条 · 不生效':G.affixes[k].label+' +'+v+'%'}</span>${action('pin',pin.includes(i)?'已锁定':'锁词条',i,pin.includes(i),g.mods.length===1)}</div>`).join('')}
      <small>洗练替换未锁词条，重铸重置全部词条。</small>
      <div class="actions">${action('askWash','洗练 · '+X.washCost(g)+' 砂',0,true)}
      ${g.q<4?action('askForge','重铸 · '+cost+' 铁 '+cost*20+' 灵石'):''}</div></div>
      ${inscription(g)}
      ${attunePanel(s,g)}
      <div class="actions">${btn('detail',G.divine(g)?'查看神通与详情':'查看套装与详情','btn',g.id)}</div>`;
  }
  function outfits(){
    const s=read(),counts=X.setCounts(s.equip);
    return `<div class="jPrompt">同一秘境 · 仅凡品至仙品计入套装${btn('bag','更换装备','link')}</div>
      <div class="setList">${X.sets.map(([name,k,v,k2,v2],z)=>{
        const count=counts[z];
        return `<section class="jBox${count>=2?' setActive':''}">
          <h4>${name}套装 <small>已穿戴 ${count}/4</small></h4>
          <p class="${count>=2?'jade':''}">两件 · ${G.affixes[k].label} +${v}%${count>=2?'　已激活':''}</p>
          <p class="${count===4?'jade':''}">四件 · ${G.affixes[k2].label} +${v2}%${count===4?'　已激活':''}</p>
          <div>${btn('zone',G.zones[z].name,'link',z)}${s.clears[z]?action('setForge','定向炼器',z):'<small>尚未通关</small>'}</div>
        </section>`;
      }).join('')}</div>`;
  }
  function schools(){
    const a=x(),s=read(),j=s.sect;
    if(j<0)return jhead(7,'散修')+`<div class="jBox"><h4>尚未拜师</h4><p>拜入宗门后，击败精英或首领可积攒贡献。</p>${btn('sect','前往拜师','btn primary')}</div>`;
    const r=a.rank[j],next=r+1,school=G.schools[j];
    return jhead(7,'贡献 '+n(a.merit[j]))+`<div class="jFeature"><i class="master m${j} elderFace" aria-hidden="true"></i><div><h3>${school.name} · ${X.ranks[r]}</h3>
      <p>${school.element}系 · ${school.perk}</p><small>身份加成 · 攻击与静修 +${r*3}%</small></div></div>
      <div class="jBox sectLegacy"><div class="artHeading"><h4>宗门传承</h4>${btn('spells','研习功法','link')}</div>
      ${G.schoolArts[j].filter(sp=>sp.rank).map(sp=>`<p><b>${sp.name}</b><span>${s.known[sp.id]?'已学至第 '+s.known[sp.id]+' 重':G.studyLock(s,sp)?G.rank(sp.lv)+' · '+X.ranks[sp.rank]:'已解锁'}</span></p>`).join('')}</div>
      <div class="jBox"><div class="jRanks">${X.ranks.map((name,i)=>'<span class="'+(i<=r?'earned':'')+'">'+name+'</span>').join('')}</div>
      ${r===5?'<p>你已执掌宗门。</p>':bar(a.merit[j],X.rankCost[next])+`<p>晋升${X.ranks[next]}需 ${G.rank(X.rankLevel[next])}，消耗 ${X.rankCost[next]} 贡献。</p>${action('promote','晋升',0,true)}`}</div>
      <h4 class="jSection">捐献丹药</h4><small>每组 5 枚同种丹药，换取 10 贡献。</small>
      <div class="jChoices">${G.pills.map((p,i)=>action('donate',p.name+' ×'+n(s.pills[i]),i,false,s.pills[i]<5)).join('')}</div>
      <h4 class="jSection">功勋阁</h4><p class="jNote">可批量兑换，默认预留下次晋升所需贡献。各宗的灵石限购次数共用，北京时间零点刷新。</p>
      ${[3,4,2,1,0].map(i=>{
        const q=X.sectQuote(s,'exchange',i,false);
        return row(q.limit?icon(1):tile([5,7,10,0,12][i]),q.name+' ×'+n(q.amount),'每组 '+q.cost+' 贡献'+(q.limit?' · 今日余 '+q.left+'/'+q.limit+' 次':''),
          action('exchange',q.left===0?'今日已兑完':'兑换',i,!!q.limit,!q.max));
      }).join('')}`;
  }
  // Use a separate quote for each dialog. Preview and payment use the same limits.
  let sectOrder=null;
  function orderDialog(kind,id){
    const s=read(),q=X.sectQuote(s,kind,id);
    if(!q)return;
    const order=sectOrder={s,school:s.sect,kind,id,day:q.day,reserve:true};
    const title=q.donate?'捐献'+q.name:'兑换'+q.name;
    const cap=q.limit?'今日余 '+q.left+'/'+q.limit+' 次':q.donate?'持有 '+n(q.stock)+' 枚':'';
    const preset=(v,t)=>action('orderSize',t||String(v),v);
    popup(title,`<section class="sectOrder">
      <div class="artHeading"><strong>${G.schools[s.sect].name}</strong><b>贡献 ${n(q.balance)}</b></div>
      <p class="orderRate"><span>${q.donate?'每组 5 枚'+q.name+'换 10 贡献':'每组 '+q.cost+' 贡献换 '+n(q.amount)+' '+q.name}</span>${cap?'<span>'+cap+'</span>':''}</p>
      ${q.keep?`<label class="keepMerit"><input id="keepMerit" type="checkbox" checked>预留晋升${X.ranks[s.paths.rank[s.sect]+1]}的 ${n(q.keep)} 贡献</label>`:''}
      <div class="orderControls"><label for="orderLots">组数</label><input type="number" id="orderLots" min="1" value="1" step="1" inputmode="numeric">
        ${preset(1)}${q.limit?preset(0,'今日可兑'):preset(10)+preset(100)+preset(0,'最大')}</div>
      <div class="orderPreview" aria-live="polite"></div><div class="actions">${btn('close','取消')}${action('orderPay',q.donate?'确认捐献':'确认兑换',0,true)}</div></section>`,'sectOrder');
    const form=document.querySelector('.sectOrder'),input=form.querySelector('#orderLots'),keep=form.querySelector('#keepMerit');
    const preview=()=>{
      order.reserve=!keep||keep.checked;
      const now=X.sectQuote(s,kind,id,order.reserve),v=Number(input.value);
      const valid=Number.isSafeInteger(v)&&v>0&&v<=now.max;
      input.max=String(now.max);
      const all=form.querySelector('[data-a="x-orderSize"][data-id="0"]');
      if(q.limit)all.textContent='最多 '+now.max+' 组';
      else all.title='最多 '+n(now.max)+' 组';
      form.querySelector('[data-a="x-orderPay"]').disabled=!valid;
      for(const pick of form.querySelectorAll('[data-a="x-orderSize"]'))pick.disabled=!now.max||Number(pick.dataset.id)>now.max;
      form.querySelector('.orderPreview').textContent=valid?
        (q.donate?'捐出 '+n(v*q.cost)+' 枚'+q.name+'，获得 '+n(v*q.amount)+' 贡献，结余 '+n(now.balance+v*q.amount)+' 贡献。':
        '消耗 '+n(v*q.cost)+' 贡献，获得 '+n(v*q.amount)+' '+q.name+'，结余 '+n(now.balance-v*q.cost)+' 贡献。'):
        now.max?'请输入 1 至 '+n(now.max)+' 的整数组数。':
        now.keep&&now.balance-now.keep<now.cost?'预留晋升贡献后余额不足，可取消预留。':'当前没有可用额度。';
    };
    order.input=input;order.preview=preview;
    input.addEventListener('input',preview);
    if(keep){keep.checked=true;keep.addEventListener('change',preview)}
    preview();
  }
  function confirmOrder(){
    const order=sectOrder,s=read();
    if(!order||!order.input.isConnected||!document.getElementById('popup').open)return;
    const {school,day,kind,id,input,reserve}=order;
    sectOrder=null;close();
    if(s!==order.s||school!==s.sect||G.Bonds.today(s.clock)!==day)return notify('宗门或日期已变，请重新选择数量');
    notify(X.sectTrade(s,kind,id,Number(input.value),reserve));
  }
  function styleText(s,id){
    const v=X.styleStats(s,id);
    switch(id){
      case 0:return `暴击率 +${v.crit}%，每三回合追加攻击的 ${percent(v.blade)}`;
      case 1:return `法术威力 +${v.arts}%，每四回合法术冷却缩短一回合`;
      case 2:return `气血 +${v.hp}%${v.atk?'，攻击 +'+v.atk+'%':''}，受击时反震气血上限的 ${percent(v.thorns)}`;
      case 3:return `每回合叠一层毒，每层造成攻击的 ${percent(v.poison)}，至多五层，换敌重置`;
      case 4:return `灵宠协战 +${percent(v.pet)}，每两回合召灵追加攻击的 ${percent(v.summon)}`;
    }
  }
  function styles(){
    const a=x(),s=read();
    return jhead(6,'心得 '+n(a.wisdom))+
      (s.sect<0?btn('sect','先去拜师','btn primary'):'')+
      X.styles.map(([name,move],i)=>{
        const l=a.mastery[i],on=a.style===i,capped=l>=R.limit(s.lv).style;
        return row(tile([0,4,2,5,3][i]),name+' · '+move+' '+l+' 重',styleText(s,i)+' · 契合'+X.sets.filter((_,z)=>X.schoolsBySet[z]===i).map(v=>v[0]).join('、')+'套装 · '+(l>=8?'已领悟':'八重领悟')+'「'+X.insight[i]+'」',
          action('style',on?'运转中':'运转',i,on,on||s.sect<0)+action('study',capped?'本境已满':'精进 · '+X.learnCost(l),i,false,capped||s.sect<0));
      }).join('')+`<div class="actions">${btn('spells','装配功法','btn')}${go(1,'建藏经阁 ›')}</div>`;
  }
  function prize(f){
    const r=X.towerReward(f);
    return strip(['灵石',r.stones],['心得',r.wisdom],['玄铁',r.iron],['洗髓砂',r.sand]);
  }
  function tower(){
    const a=x(),s=read(),f=a.floor+1;
    const heading=jhead(8,'已过 '+a.floor+' / 81 层')+bar(a.floor,81);
    if(f>81){
      const b=s.bonds,book=b?.towerBook,m=b?.raid;
      const allies=G.Bonds.roster.filter(r=>book?.allies&(1<<r.id)).length;
      const team=b?.party.map(i=>G.Bonds.roster[i].name).join('、')||'尚未组队';
      return heading+'<div class="jFeature">'+tile(2)+info('登临绝顶 · 每周变阵','周一零点轮换 · 可反复挑战')+'</div>'+
        row(tile(6),'并肩道友 · '+allies+' / 20',team,btn('y-towerTeam','调整队伍','btn smallbtn'))+
        (m?btn('y-returnFight','返回'+G.Bonds.nameOf(m)+(m.status?'战报':'战斗'),'btn primary'):'')+
        G.Bonds.formationInfo(s).map((v,i)=>'<div class="jBox"><h4>第 '+v.floor+' 层 · '+v.name+'　限 '+v.cap+' 轮</h4>'+
          '<p class="jNote">'+v.hint+'</p><p>本周 '+(v.turns?v.turns+' 轮':'未通关')+' · 最快 '+(v.best?v.best+' 轮':'—')+
          ((book?.flawless&(1<<i))?' · 全员无伤亡达成':'')+'</p>'+
          btn('y-formation',v.turns?'再战':'入阵','btn smallbtn primary',i,!!m)+'</div>').join('')+
        btn('collection','称号与洞府景致 ›','link');
    }
    const m=X.guardian(f),[name,text]=G.monsterSkills[m.id];
    return heading+`<div class="towerCover">${beast(m.id)}<div><small>通天塔　·　第 ${f} 层</small><h3>${G.beasts[m.id]}</h3><p>${X.towerMods[(f-1)%4]}</p></div></div>
      ${strip(['气血',m.hp],['攻击',m.atk],['防御',m.def])}
      <div class="jBox"><h4>${name}</h4><p>每三回合发动，${text}。</p></div>
      <h4 class="jSection">首通奖励</h4>${prize(f)}
      <div class="actions">${s.run?btn('adventure','查看当前战斗','btn primary'):s.clears[0]?action('tower','挑战第 '+f+' 层',0,true):btn('zones','先通关青竹林','btn primary')}</div>`;
  }
  function result(r){
    const f=r.tower,win=r.status==='win';
    return panel(win?'登塔成功':r.status==='leave'?'已退出通天塔':'守关失利',`<div class="summary"><span class="rim">${beast(X.guardian(f).id)}</span>
      <h4>通天塔 · 第 ${f} 层</h4><p>${win?f===81?'登临绝顶，奖励已入账。':'首通奖励已入账。':'保留当前层数，整备后可继续挑战。'}</p></div>
      ${win?prize(f):''}<div class="actions">${btn('worldmap','返回秘境') }${go(8,'通天塔','btn')}${win&&f===81?'':action('tower',win?'挑战下层':'重新挑战',0,true)}</div>`,'outcome');
  }
  function omen(){
    const a=x(),e=X.omens[a.omen];
    return jhead(9,e?'有缘相逢':'静待机缘')+`<div class="jBanner story"><div><small>栖云峰　·　山行记</small><h3>${e?e[0]:'山静云深'}</h3></div>${tile(15)}</div>
    <div class="jBox"><p>${e?e[1]:'暂无奇遇，可去秘境历练或继续静修。'}</p>
    ${e?`<div class="storyBtns">${action('omen',e[2],0,true)}${action('omen',e[3],1)}${go(0,'留下标记 · 稍后再来','btn quiet')}</div>`:btn('zones','前往历练','btn primary')}</div>`;
  }
  function render(){
    const [title,,renderPage,topic]=views[page];
    return panel(title,renderPage(),'journey',page===5&&forgeTab===1?'relic':topic);
  }
  function jump(id,tab=2,recipe=-1){
    // The relic guide and 百日问道 use 4 for casting and 5 for inscriptions.
    page=id===4?5:id;
    if(page===2)chosen=arguments.length>1&&x().pets[tab]?.wild?tab:-1;
    if(page===3){
      const ready=X.readyTreasure(read());
      artPick=ready>=0?ready:read().run?.nextArtifact??(x().artifact>=0?x().artifact:Math.max(0,x().artOwned.indexOf(true)));
    }
    if(page===5){
      forgeTab=id===4?1:tab;
      if(forgeTab===1){
        // Pick once on entry. A harvest or the forge action must not switch
        // the selected recipe underneath the player.
        const s=read();
        hunt=X.bossGear[recipe]?recipe:X.bossGear.findIndex((_,i)=>X.bossRecipe(s,i).ready);
        if(hunt<0)hunt=Math.max(0,X.bossGear.findIndex((_,i)=>{
          const r=X.bossRecipe(s,i);
          return !r.owned&&s.lv>=r.lv;
        }));
      }
      if(forgeTab===2&&!loadTarget())targetId=read().equip.find(Boolean)?.id||0;
    }
    openView('journey');
  }
  function quick(id,label){
    return go(id,`<span>${tile(views[id][1])}${label}</span><span>›</span>`,'jQuick');
  }
  function showMonster(code){
    const tier=Math.floor(code/200),z=Math.floor(code%200/20),w=code%20,b={z,w,tier};
    const m=G.foe(b),[name,desc]=G.moveFor(b),unit=G.nodeType(z,w);
    const timing=G.isBoss(b)?'从第 2 回合起，每四回合':G.elite(z,w)?'每三回合':'首回合及之后每三回合';
    popup('妖兽图鉴',`<div class="summary"><span class="rim">${beast(m.id)}</span>
      <h4>${G.beasts[m.id]} · ${unit}</h4><p>${G.zones[z].name} · ${G.tiers[tier].name} · 第 ${w+1} 关</p></div>
      ${strip(['气血',m.hp],['攻击',m.atk],['防御',m.def])}
      <div class="desc"><strong>${name}</strong>${timing}施放，${desc}。</div>
      ${G.isBoss(b)?`<div class="desc"><strong>${G.tactics[z][0]}</strong>每四回合施放，${G.tactics[z][1]}。</div>
      <div class="desc"><strong>狂暴</strong>气血降至一半时，攻击提高 ${G.rageBonus(z)}%，持续至战斗结束。定身可阻止当回合出招。</div>`:''}
      ${tier&&G.elite(z,w)?'<div class="desc"><strong>随机特性</strong>入场时随机获得 '+G.mutations.map(m=>m[0]).join('、')+' 中的一种。上方属性为基础值。</div>':''}
      ${X.pets.some(p=>p.mob===m.id&&p.z===z)?'<p class="jade">可结契 · 首次击败必得灵卵。</p>':''}
      <div class="actions">${btn('mode','返回路线','btn primary',z*4+tier)}</div>`);
  }
  function handle(key,i){
    const s=read(),a=x();
    if(key==='go')return jump(i);
    if(key==='donate'||key==='exchange')return orderDialog(key,i);
    if(key==='orderSize'){
      if(!sectOrder?.input.isConnected)return;
      const {kind,id,reserve,input,preview}=sectOrder;
      input.value=String(i||X.sectQuote(s,kind,id,reserve).max);
      preview();return;
    }
    if(key==='orderPay')return confirmOrder();
    if(key==='offer')return offer(i);
    if(key==='quote'&&sale&&i>0&&i<=sale.max){
      const [k,name,price]=X.wares[sale.i];
      sale.lots=i;
      return popup('确认出售',`<div class="jBox"><h4>${name} × ${n(10*i)}</h4><p>可得 ${chip(price*i)} 灵石，剩余 ${n(s.paths[k]-10*i)} 份${name}。</p></div>
        <div class="actions">${btn('close','取消')}${action('trade','确认出售',i,true)}</div>`);
    }
    if(key==='trade'){
      const order=sale;sale=null;close();
      if(!order||order.lots!==i||order.day!==X.allowance(s).day)return notify('请重新选择出售数量');
      const msg=X.trade(s,order.i,i);
      return notify(msg||'出售成功 · 灵石 +'+n(i*X.wares[order.i][2]));
    }
    if(key==='training')return trainingGuide();
    if(key==='monster')return showMonster(i);
    if(key==='tower'){
      const err=G.startTower(s);
      if(err)return notify(err);
      openView('zones');return;
    }
    if(key==='slot'){slot=i;return}
    if(key==='zoneSelect'){forgeZone=i;return}
    if(key==='pet'){chosen=i;return}
    if(key==='teachWild')return notify(X.teachWild(s,chosen,i));
    if(key==='askRelease'){
      const reason=X.releaseLock(s,i);
      if(reason||i!==chosen)return notify(reason||'请重新选择灵宠');
      const pet=a.pets[i];
      return popup('送它归山',`<p>要送第 ${pet.wild.id} 次遇见的${petName(i)}回山吗？</p>
        <p class="red">它将永久离开灵兽园，当前 ${pet.lv} 级的培养进度和投入的材料无法找回。</p>
        <div class="actions">${btn('close','让它留下','btn primary')}${action('releaseWild','确认放归',pet.wild.id)}</div>`);
    }
    if(key==='releaseWild'){
      const error=X.releaseWild(s,chosen,i);close();
      if(!error)chosen=a.pets.find(p=>p?.wild)?.id??-1;
      return notify(error||'山路虽远，有缘再会。');
    }
    if(key==='compare')return compare();
    if(key==='bossRecipe'&&X.bossGear[i])return jump(5,1,i);
    if(key==='forgeTab')return jump(5,i);
    if(key==='setForge'){forgeZone=i;return jump(5,0)}
    if(key==='previewArt'){artPick=i;return}
    if(key==='consumeGear')return consumeGear();
    if(key==='tune'){targetId=i;return jump(5)}
    if(key==='attune')return askAttune(i);
    if(key==='confirmAttune')return confirmAttune(i);
    if(key==='askWash'||key==='askForge'){
      const g=loadTarget();if(!g)return notify('装备已移出行囊');
      const wash=key==='askWash';
      const losesSpeed=g.mods.some(([k],j)=>k==='speed'&&(!wash||!g.pins?.includes(j)));
      return popup(wash?'确认洗练':'确认重铸',`<p>${G.itemName(g)} · ${wash?'消耗 '+X.washCost(g)+' 份洗髓砂，未锁定的词条将重新抽取。':'消耗 '+10*(1+g.q)+' 玄铁与 '+200*(1+g.q)+' 灵石，品质升一档，原词条全部重置。'}</p>
        ${losesSpeed?'<p class="red">本次操作会移除旧版「聚气」词条，之后无法再洗出。</p>':''}
        <div class="actions">${btn('close','取消')}${action(wash?'wash':'reforge','确认',0,true)}</div>`);
    }
    let msg;
    if(['pin','wash','reforge','inscribe'].includes(key))msg=X.gearAction(s,loadTarget(),key,i);
    else if(key==='confirmFood')msg=X.devour(s,foodIds);
    else msg=X.act(s,key,i);
    G.clampLife(s);close();
    visual?.(key,i,msg,key==='wash'?loadTarget():null);
    if(key==='hatch'&&a.hatch)return compare();
    notify(msg);
  }
  return {render,alert,jump,artStatus,handle,refreshAttune,quick,notices,setInfo,result,bossItems,buddyPic,petName,trainingLink,tabs,inForge:()=>page===5,reset(){sale=sectOrder=attuneOrder=null;page=0;artPick=-1;chosen=-1;forgeZone=-1;targetId=0}};
};
