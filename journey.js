'use strict';
/* 万象 · 仅保存翻页和选中状态，持有物及结算均以当前存档为准。 */
// The original sheet still supplies general-purpose workshop tiles. Artifact
// slots above 3 use their own atlas, including the replacement for slot 4.
window.YunRelicArt=(id,shape=false)=>'<i aria-hidden="true" class="treasure relicSeal relic'+id+
  (id<4?' s'+id:' relicNew')+(shape?' shaped':'')+'"></i>';
window.YunJourney=function({G,wild,preferenceKey,read,loadAtlas,shortcuts=()=>({}),panel,btn,chip,icon,beast,openView,popup,close,notify,detail,duration,n,short,zoneInfo,visual,fxPrefs}){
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
  const row=(pic,t,msg,buttons='')=>`<div class="jRow">${pic}${info(t,msg)}<div class="jButtons">${buttons}</div></div>`;
  // Keep the old quest destinations stable. 4 is a tab inside 5, 6 opens the skills panel. 9 is retired.
  const views=[
    ['万象',15,hub,'index'],['洞府经营',10,farm,'farm'],['灵宠',11,pets,'pets'],['法宝',0,artifact,'treasure'],['神装铸造',8],['炼器坊',12,forge,'forge'],
    ['主修心法',4],['宗门事务',14,schools,'school'],['通天塔',2,tower,'tower'],null,['坊市',7,market,'market'],['五宗经营',14,governHall,'court']
  ];
  const tabs=(key,labels,current,offset=0)=>`<div class="tabs craftTabs" role="group" aria-label="${key==='pillTab'?'丹房':'炼器坊'}功能">${labels.map((label,index)=>{
    const i=index+offset;
    return `<button class="tab${i===current?' chosen':''}" data-a="${key}" data-id="${i}" aria-pressed="${i===current}">${label}</button>`;
  }).join('')}</div>`;
  const jhead=(i,txt)=>`<div class="jHead">${go(0,'‹ 万象')}<span>${txt}</span></div>`;
  const sum=a=>a.reduce((v,t)=>v+t,0);
  // A repeat egg alone needs no decision. An unresolved hatch blocks all other hatches.
  const newEgg=a=>a.eggs.findIndex((amount,i)=>amount&&!a.pets[i]);
  function pending(){
    const s=read(),a=s.paths;
    return {hatch:a.hatch?.id??-1,egg:newEgg(a),ready:X.readyTreasure(s),letter:wild?.alert()?s.wild.active:null};
  }
  function alert(){
    const {hatch,ready,letter}=pending();
    return hatch>=0||ready>=0||!!letter;
  }
  function notices(){
    const {hatch,ready,letter}=pending();
    const pet=hatch>=0?quick(2,'灵宠 · '+petName(hatch)+'待选天赋'):'';
    const treasure=ready>=0?quick(3,'寻宝任务完成 · 领取'+X.treasures[ready][0]):'';
    const pupil=letter?btn('wild','放虎归山 · '+G.beasts[letter.mob]+(letter.phase==='lost'?'战败求援':letter.wins?'等你回信':'来信了')+' ›','legendNotice'):'';
    return pupil+pet+treasure;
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
      <div class="desc"><strong>战斗加成比例</strong>灵宠基础协战按表中比例折算。心法和法宝按各境成长表生效，预览会分别列出突破和精进的收益。灵宠天赋、定身、复生、冷却、静修、炼丹和洞府产出不受影响。</div>
      <div class="actions">${btn('road','百日问道')}${btn('profile','返回名录','btn primary')}</div>`,'training');
  }
  // Device preference only. Keep the hub expanded on return without touching a save.
  let more=false;
  try{more=localStorage.getItem(preferenceKey)==='1'}catch{}
  function hub(){
    const s=read(),a=s.paths,{hatch,egg,ready}=pending(),eggs=sum(a.eggs);
    const {social,mail,study}=shortcuts();
    const petHint=hatch>=0?'待选天赋':egg>=0?'可孵化':eggs?'灵卵 × '+n(eggs):'';
    const artHint=ready>=0?'可领取':s.run?.nextArtifact!=null?'已预约':'';
    const portal=(id,image,name,hint)=>btn(id,image+'<strong>'+name+'</strong>'+(hint?'<small>'+hint+'</small>':''),'portal');
    const card=(i,image,hint='',waiting=!!hint)=>go(i,image+info(views[i][0],hint),'jTile'+(waiting?' waiting':''));
    const cleared=!!s.clears[0],pupil=wild?.alert();
    const daily=card(1,tile(10))+btn('pills',icon(14)+info('丹房',''),'jTile')+card(2,tile(11),petHint,hatch>=0);
    const hint=more?'':ready>=0?'法宝可领':!cleared&&hatch>=0?'待选天赋':'';
    return `<div class="hubTop" role="group" aria-label="常用功能">
      ${social?portal('bonds',icon(0),'仙缘',mail?'有传书':'访道友'):''}
      ${portal('sect',icon(7),'宗门',s.sect<0?'去拜师':'看师门')}
      ${portal('spells',icon(15),'功法',study?'可学习':'配招式')}
    </div>
    ${cleared?'<div class="jGrid hubMain">'+daily+'</div>':''}
    ${pupil?wild.entry():''}
    <button data-a="x-more" class="hubMore" aria-controls="moreWays" aria-expanded="${more}">更多玩法${hint?'<small>'+hint+'</small>':''}</button>
    <div id="moreWays"${more?'':' hidden'}>
    <div class="jGrid hubExtra">
      ${cleared?'':daily}
      ${card(3,picture(ready>=0?ready:Math.max(0,a.artifact)),artHint,ready>=0)}
      ${btn('x-forgeTab',tile(12)+info('炼器坊',''),'jTile',0)}
      ${card(8,tile(2))}
    </div>
    ${pupil?'':wild?.entry()||''}
    ${go(10,'<span>'+icon(1)+'坊市 · 出售余料</span><span>今日余 '+n(X.allowance(s).left)+' 灵石 ›</span>','jQuick marketEntry')}
    ${btn('atlas','<span>'+icon(5)+'山河图</span><span>寻人 · 搜索 ›</span>','jQuick atlasEntry')}
    ${strip(['灵草',a.herbs],['玄铁',a.iron],['心得',a.wisdom],['洗髓砂',a.sand])}</div>`;
  }
  let sale=null;
  function market(){
    const s=read(),q=X.allowance(s);
    return jhead(10,chip(s.stones))+
      `<div class="jBox marketHead"><small>今日还可换取</small><h3>${n(q.left)} / ${n(q.limit)} 灵石</h3>
       ${bar(q.used,q.limit)}<p>${G.realms[G.realm(s.lv)]}期 · 零点刷新</p></div>`+
      X.wares.map(([k,title,price],i)=>row(tile([5,7,9,10,12][i]),title+' · '+n(s.paths[k])+' 份',
        '10 份换 '+price+' 灵石',action('offer','出售',i,true,!X.sellable(s,i)))).join('');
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
  let farmFocus=-1;
  function farm(){
    const a=x(),s=read(),[field,ore,stones,xp,study]=X.yields(a);
    const cycle='每 '+X.harvestMinutes+' 分钟',kiln=X.nextFurnaceLevel(a.build[3]);
    const per=[field+' '+(a.crop?'灵果':'灵草'),'每级 +'+X.arrayBonus+'% · 静修 +'+a.build[1]*X.arrayBonus+'%',
      stones+' 灵石、'+ore+' 玄铁','最多 '+X.furnaceCapacity(a.build[3])+' 枚'+(a.autoPill<0?' · 已停炉':G.pills[a.autoPill].name),
      '出战灵宠 +'+xp+' 经验','+'+study+' 心得'];
    const can=i=>a.build[i]<10&&s.stones>=X.buildCost(a.build[i])&&
      Math.min(a.herbs,a.iron)>=X.buildSupply(a.build[i]);
    const ids=X.buildings.map((_,i)=>i);
    const main=ids.filter(i=>can(i)||i===farmFocus),other=ids.filter(i=>!main.includes(i));
    if(farmFocus>=0)main.sort((a,b)=>Number(b===farmFocus)-Number(a===farmFocus));
    const rows=items=>items.map(i=>{
        const [name,desc]=X.buildings[i];
        const lv=a.build[i];
        let more='';
        if(i===0&&lv)more=action('sow',a.crop?'改种灵草':'改种灵果');
        if(i===1)more=btn('rates','修速明细','link');
        if(i===3&&lv)more=btn('pillTab','自动炼丹','btn smallbtn',2);
        const gain=i===3&&kiln?' · '+kiln+' 级每次最多 '+X.furnaceCapacity(kiln)+' 枚':'';
        return row(tile(i+5),name+' · '+(lv?lv+' 级':'未建'),(lv?per[i]:i===3?'自动炼丹':desc)+gain+(X.buildSupply(lv)?' · 升级需灵草、玄铁各 '+X.buildSupply(lv):''),
          more+action('build',lv===10?'已满级':(lv?'升级':'建造')+chip(X.buildCost(lv)),i,true,lv===10));
      }).join('');
    return jhead(1,chip(s.stones)+go(10,'出售余料 ›','link'))+strip(['灵草',a.herbs],['灵果',a.fruit],['玄铁',a.iron],['心得',a.wisdom])+
      `<p class="jNote">${cycle}收成 · 下次 <b id="harvestClock">${duration(X.harvestIn(a))}</b></p>`+
      rows(main)+(other.length?`<details class="moreInfo" data-fold="buildings"${main.length?'':' open'}><summary>${main.length?'其余建筑':'全部建筑'} · ${other.length}</summary>${rows(other)}</details>`:'')+
      `<div class="actions farmLinks">${btn('pills','丹房','link')}${btn('x-forgeTab','炼器坊','link',0)}${go(2,'灵兽园')}${go(6,'主修心法')}</div>`;
  }
  function buddyPic(i){
    if(x().pets[i]?.wild)return beast(x().pets[i].wild.mob);
    const image=x().pets[i]?.evo?beast(X.pets[i].mob):baby(i);
    const dye=G.Atlas?.petStyle(read(),i);
    if(!dye)return image;
    return image.includes('style="')?image.replace('style="','style="'+dye+';'):image.replace('<i ','<i style="'+dye+'" ');
  }
  function traits(p){
    const [name,key,v]=X.traits[p.trait];
    return `<span class="jTrait">${p.rare?'变异 · ':''}${name}　${G.affixes[key].label} +${v*(p.rare?2:1)}%</span>
    ${strip(['资质',p.power],['成长',p.growth])}`;
  }
  function petIndex(){
    const a=x();
    if(chosen<0||chosen>=X.pets.length&&!a.pets[chosen]){
      const fresh=newEgg(a),available=a.companion>=0?a.companion:fresh>=0?fresh:a.eggs.findIndex(Boolean);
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
  const petPercent=v=>'约 '+Math.round(v*200+1e-8)/2+'%';
  // Include the pet's own attack trait even when comparing an unselected hatchling.
  function petAttackStat(s,p){
    const pets=s.paths.pets.slice();
    pets[p.id]=p;
    return G.stats({...s,paths:{...s.paths,pets,companion:p.id}}).atk;
  }
  const petDiff=(a,b)=>b===a?'持平':(b>a?'+':'−')+n(Math.abs(b-a));
  function petGrowth(s,p){
    const fed=X.feedPreview(s,p),atk=petAttackStat(s,p);
    const cur=X.petAttack(s,p),next=X.petAttack(s,{...p,lv:p.lv+1});
    const hit=rate=>Math.round(atk*rate),now=hit(cur),future=hit(next),actual=hit(X.petAttack(s,fed));
    const xp=fed.lv===30?'满级':'经验 '+fed.xp+' / '+X.petNeed(fed);
    const bond=p.wild&&p.evo&&p.lv===19?'，含同心 +15%':'';
    const line=(v)=>n(now)+' → '+n(v)+'（'+petDiff(now,v)+'）';
    return '<div class="jNote"><b>培养一次 → '+fed.lv+' 级 · '+xp+'</b>'+
      (fed.lv===p.lv?'，伤害不变':fed.lv>p.lv+1?'，协战 '+line(actual):'')+
      '<br>基础协战 · '+petPercent(cur)+' → 下级 '+petPercent(next)+bond+
      '<br>按出战攻击 '+n(atk)+'，下级伤害 '+line(future)+'</div>';
  }
  function washPrice(i){
    const a=x(),cost=X.petWashCost(a,i),z=X.pets[i].z;
    const item=cost?G.zones[z].prefix+'精魄':'灵卵',stock=cost?a.cores[z]:a.eggs[i];
    return {cost,item,stock,price:(cost||1)+' '+item,left:stock-(cost||1)};
  }
  function washButton(i,q,again=false){
    const label=again?'保留原宠再洗':'洗练';
    return `<button class="btn smallbtn${again?'':' primary'}" data-a="x-${again?'petAgain':'petWash'}" data-id="${i}" data-cost="${q.cost}"${q.left<0?' disabled':''}>${label} · ${q.price}</button>`;
  }
  function washBar(i){
    const a=x(),pending=a.hatch;
    if(pending)return pending.id===i?
      `<div class="petWash"><strong>洗练结果待选</strong>${action('compare','对比天赋',0,true)}</div>`:'';
    const q=washPrice(i),p=a.pets[i];
    const warning=q.left<0?'还差 '+n(-q.left)+' 枚':q.cost&&!p.evo&&p.lv>=5&&q.stock>=3&&q.left<3?
      '洗后不足以进化':'';
    return `<div class="petWash"><div><strong>${q.item} × ${n(q.stock)}</strong><small${warning?' class="red"':''}>${warning||'变异概率 '+percent(X.petMutation)}</small></div>${washButton(i,q)}</div>`;
  }
  function petAgain(h){
    if(h.rare)return '<div class="petAgain"><strong>变异 · 天赋加成翻倍</strong></div>';
    const q=washPrice(h.id);
    return `<div class="petAgain">${q.left<0?'再洗还差 '+n(-q.left)+' 枚'+q.item:
      washButton(h.id,q,true)+'<small>现有 '+n(q.stock)+' 枚</small>'}</div>`;
  }
  function pets(){
    const a=x(),i=petIndex(),p=a.pets[i],w=p?.wild,d=w||X.pets[i];
    const mountain=a.pets.slice(X.pets.length).filter(Boolean).sort((l,r)=>r.wild.id-l.wild.id);
    const groups=mountain.length?'<div class="actions">'+
      action('pet','灵卵结契',a.hatch?.id??Math.max(0,a.eggs.findIndex(Boolean)),!w)+
      action('pet','奇遇灵宠 '+mountain.length+' / '+X.wildCap,mountain[0].id,!!w)+'</div>':'';
    const fresh=newEgg(a),has=a.companion===i,cap=R.limit(read().lv).pet,paused=p&&p.lv>=cap;
    const food=p&&X.feedCost(p.lv),core=G.zones[d.z].prefix+'精魄',count=a.cores[d.z];
    const after=count-(d.capture||0),recipe=X.bossGear.findIndex(g=>g.zone===d.z);
    const casting=recipe>=0?X.bossRecipe(read(),recipe):null;
    const gap=casting&&!casting.owned?Math.max(0,casting.gear.cores-Math.max(0,after)):0;
    const others=X.pets.filter(v=>v.z===d.z&&v.id!==i).map(v=>petName(v.id));
    const skills=!p?'':`<p>${w?'协战 · '+(G.spells[w.spell]?.name||'本能协击'):d.skill+' · '+d.desc}</p><p class="jade">${p?.evo&&p.lv>=20?"已领悟":"进化且满 20 级"} · ${w?'同心 · 协战威力提升 15%':X.instincts[i]}</p>`;
    return jhead(2,has?'基础协战伤害 '+petPercent(X.petAttack(read())):a.companion<0?'尚未出战':petName(a.companion)+'出战')+
      (a.hatch&&a.hatch.id!==i?`<div class="jPrompt">待选 · ${petName(a.hatch.id)}${action('compare','对比天赋',0,true)}</div>`:'')+
      (has&&!a.hatch&&fresh>=0?`<div class="jPrompt">${petName(fresh)} · 可孵化${btn('x-pet','看灵卵 ›','link',fresh)}</div>`:'')+
      groups+`<div class="petLine">${(w?mountain:X.pets).map(({id:j,wild:v})=>btn('x-pet',buddyPic(j)+'<span>'+petName(j)+'</span>'+(v?'<small>第 '+v.id+' 遇</small>':'')+(a.eggs[j]?'<b>'+a.eggs[j]+'</b>':a.companion===j?'<b>战</b>':''),'petPick'+(i===j?' picked':'')+(!a.pets[j]&&!a.eggs[j]?' ghost':''),j)).join('')}</div>
      <div class="petMain${p&&!w?' petOwned':''}"><div class="petPicture">${buddyPic(i)}</div><div><h3>${petName(i)} ${p?'<small>'+(p.evo?'成兽':'幼兽')+' · '+p.lv+' 级</small>':''}</h3>
        ${p?(w?skills:'')+traits(p):'<p>'+d.skill+' · '+d.desc+'</p><small>首次击败必得灵卵</small>'}</div></div>
      ${p&&!w?`<details class="petSource petSkills"><summary>协战 · ${d.skill}<small>${p.evo&&p.lv>=20?'已领悟':'待领悟'} · ${X.instincts[i].split(' · ')[0]}</small></summary>${skills}</details>`:''}
      ${p?`<div class="petTrain">${bar(p.xp,X.petNeed(p))}<small>${paused?p.lv===30?'已满级':'达到本境上限 · 暂停培养':'经验 '+p.xp+' / '+X.petNeed(p)+' · 每次 '+food+' 灵果或 '+5*food+' 灵草，优先用灵果'}</small>
        ${!paused?petGrowth(read(),p):''}
        <div class="actions">${action('deploy',has?'休息':'出战',i,!has)}${action('feed',paused?'本境已满':(a.fruit>=food?'灵果':'灵草')+'培养 +'+X.feedXP,i,true,paused||!X.canFeed(a,p))}
          ${p.evo?'':action('evolve','进化',i,false,p.lv<5||count<3||read().stones<150)}</div>
        ${p.evo?'':'<p class="hint">5 级进化 · '+core+' ×3 · 150 灵石 · 协战 +60%</p>'}</div>`:''}
      ${p||a.pets.some(Boolean)?`<details class="moreInfo petAdvanced" data-fold="pet-${i}"${a.hatch&&i===a.hatch.id?' open':''}>
        <summary>进阶 · ${p&&!w?'洗练与择灵、':''}灵宠巡查</summary>${p&&!w?washBar(i):''}
        ${btn('y-patrol','闲宠巡查 ›','link')}</details>`:''}
      ${strip(...(w||p?[]:[['灵卵',a.eggs[i]]]),[core,count],['灵果',a.fruit],['灵草',a.herbs])}
      ${p&&read().lv>=12?'<p class="jNote">'+btn('pillTab','炼制御灵丹 ›','link',1)+'</p>':''}
      `+(w?mountainPet(p):`${p?'<details class="petSource"><summary>捕捉灵卵 · '+G.zones[d.z].name+'</summary>':''}<div class="jBox petCapture"><div class="artHeading"><h4>捕捉灵卵</h4>${btn('zone',G.zones[d.z].name+' · 第 '+(G.zones[d.z].mobs.indexOf(d.mob)+1)+' 关 ›','link',d.z)}</div>
        <p>${core} ${n(count)} 枚 · ${after>=0?'捕捉后剩 '+n(after)+' 枚':'还差 '+n(-after)+' 枚'}</p>
        ${others.length?'<small>与'+others.join('、')+'共用'+core+'。</small>':''}
        ${gap?'<small>按捕捉后余额计算，铸造'+casting.gear.name+'还需 '+n(gap)+' 枚'+core+'。</small>':''}
        ${p&&!p.evo&&p.lv>=5&&count>=3&&after>=0&&after<3?'<small class="red">捕捉后精魄将不足以进化，请优先进化。</small>':''}
        <div class="actions">${action('capture','捕捉 · '+d.capture+' 枚精魄',i,false,after<0)}${p?'':action('hatch','孵化灵卵',i,true,!a.eggs[i]||!!a.hatch)}</div>
      </div>${p?'</details>':''}`);
  }
  function compare(fresh=false){
    const h=x().hatch;if(!h)return;
    const old=x().pets[h.id],losesRare=old.rare&&!h.rare,prefs=fxPrefs?.()||{};
    const animate=fresh&&!document.hidden&&!read().reduced&&!prefs.reduced;
    const motion=animate?' data-motion="'+(prefs.eco||prefs.quality===0?'brief':'full')+'"':'';
    const delta=d=>`<span class="petDelta" data-change="${d>0?'up':d<0?'down':'same'}">${d>0?'↑'+d:d<0?'↓'+(-d):'持平'}</span>`;
    function choice(p,i){
      const [name,key,v]=X.traits[p.trait];
      const stat=(label,k)=>`<div class="petStat">${label}<b>${p[k]}</b>${i?delta(p[k]-old[k]):''}</div>`;
      return `<section class="petChoice" data-pick="${i}"${p.rare?' data-rare':''}>
        <h4>${i?'新灵宠':'原灵宠'}<span>${p.rare?'变异':'普通'}</span></h4>
        <strong>${name}</strong>${G.affixes[key].label} +${v*(p.rare?2:1)}%
        ${stat('资质','power')}${stat('成长','growth')}
      </section>`;
    }
    const s=read(),cap=R.limit(s.lv).pet;
    const damage=[old,{...h,lv:old.lv,xp:old.xp,evo:old.evo}].map(p=>{
      const atk=petAttackStat(s,p);
      return lv=>Math.round(atk*X.petAttack(s,{...p,lv}));
    });
    const compareHit=lv=>{
      const [left,right]=damage.map(f=>f(lv));
      return '<div>'+lv+' 级 · '+n(left)+' → <b>'+n(right)+'</b>（'+petDiff(left,right)+'）</div>';
    };
    popup(petName(h.id)+' · 灵宠洗练',`<div class="petDuel"${motion}${h.rare?' data-rare':''}>
      <div class="petAura" aria-hidden="true"><i class="petHalo"></i>${buddyPic(h.id)}</div>
      <div class="petPair">${choice(old,0)}${choice(h,1)}</div>
      <div class="petForecast">基础协战 · 原宠 → 新宠${compareHit(old.lv)}${cap>old.lv?compareHit(cap):''}</div>
      <p>保留等级、经验和进化，放归得 1 枚灵果</p>
      ${losesRare?'<strong class="petCaution">换用普通灵宠将失去变异加成</strong>':''}
      <div class="petPair">${action('adopt','保留原灵宠',0,losesRare)}${action('adopt','换用新灵宠',1,!losesRare)}</div>
      ${petAgain(h)}
    </div>`,'pickPet');
  }
  const F=G.Furnace;
  let bookTab=0,sourcePick=0,bagOrigin=false,order=null;
  const nameOf=id=>X.treasures[id][0];
  const picture=(i,shape=x().relicBook.skins[i])=>window.YunRelicArt(i,shape);
  const modeNames=['已暂停','灵石优先','补足器韵'];
  const jumpBook=(tab,id=artPick)=>{
    page=3;bookTab=tab;
    if(id>=0&&X.treasures[id])artPick=id;
    if(artPick<0)artPick=Math.max(0,x().artifact);
    openView('journey');
  };
  const toBook=(tab,label)=>btn('x-bookTab',label,'link',tab);
  function artStatus(){
    const a=x(),id=a.artifact;
    if(page===1||page===0)return String(id);
    if(page!==3)return '';
    const f=a.furnace;
    return [id,Math.min(a.deeds[3],1000),read().run?.nextArtifact,f.rounds,f.count,
      f.stats.fed,f.held.length,f.seen.join(''),a.essence,a.wisdom].join('/');
  }
  function questLink(s,g){
    if(g.done)return '<span class="artDone">已完成</span>';
    switch(g.kind){
      case 'clear':return s.run?btn('adventure','看战斗','link'):btn('zone','去秘境','link',g.k);
      case 'forge':return s.equip[g.k]?btn('detail','去强化','link',s.equip[g.k].id):btn('bag','去穿戴','link');
      case 'kiln':return btn('x-kiln','去丹炉','link');
      case 'home':return go(1,'去经营');
      case 'craft':return btn('pills','去炼丹','link');
      case 'tower':return go(8,'去登塔');
      case 'pets':return go(2,'去孵化');
      case 'arts':return btn('spells','去学功法','link');
      case 'realm':case 'trial':return btn('realms','看境界','link');
      case 'dragon':return btn('y-pickWorld','去挑战','link',1);
      case 'slots':case 'rounds':case 'trained':return toBook(3,'回收炉');
      default:return '';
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
      <div class="artPrize"><span>奖励 · <strong>${nameOf(id)}</strong></span>
        ${q.ready?action('claimTreasure',claim,id,true):'<small>达标后在此领取</small>'}</div>
    </section>`;
  }
  // Predict on copies. Crossing a realm and spending resources are two distinct gains.
  function trainingPreview(s,key,l,at){
    const cache=new Map();
    function stats(lv,level){
      const k=lv*11+level;
      if(!cache.has(k))cache.set(k,at(lv,level));
      return cache.get(k);
    }
    const unlock=(lv,level)=>level<R.limit(lv)[key]?lv:R.unlock(lv,key,level);
    const lv=unlock(s.lv,l),current=stats(s.lv,l);
    const split=lv!=null&&G.realm(lv)!==G.realm(s.lv);
    const stages=[current];
    if(split)stages.push(stats(lv,l));
    if(lv!=null)stages.push(stats(lv,l+1));
    const mid=stages[stages.length-2],next=stages.at(-1);
    // A secondary effect can have the same rounded value for several ranks.
    // Find the first reachable gain, including a breakthrough at the same rank.
    function later(read,fmt){
      let rank=l+1,level=lv;
      for(;rank<10;rank++){
        const gate=unlock(level,rank);
        if(gate==null)break;
        if(gate>level&&read(stats(gate,rank))!==read(next))
          return G.rank(gate)+' '+fmt(read(stats(gate,rank)));
        const value=read(stats(gate,rank+1));
        if(value!==read(next))return (gate===s.lv?'':G.rank(gate)+' · ')+
          (key==='style'?heartRank(rank+1):rank+1+' 阶')+' '+fmt(value);
        level=gate;
      }
      return '';
    }
    function line(read,fmt=percent,hint=true){
      const changed=read(current)!==read(next);
      const future=hint&&lv!=null&&read(mid)===read(next)?later(read,fmt):'';
      return (changed?stages.map(v=>fmt(read(v))).join(' → '):fmt(read(current)))+
        (future?'（'+future+'）':'');
    }
    return {current,line,split,lv};
  }
  function soulGain(s,form){
    const count=Math.min(s.paths.deeds[3],1000);
    const strike=souls=>{
      const deeds=s.paths.deeds.slice();deeds[3]=souls;
      return X.artifactPreview({...s,paths:{...s.paths,deeds}},3,form).strike;
    };
    let msg='每 10 魂，原式基础追击 +1 个百分点。本式零魂 '+percent(strike(0))+'，当前 '+percent(strike(count))+'。';
    if(count>=1000)return msg+'兽魂已满。';
    const current=strike(count),next=(Math.floor(count/10)+1)*10;
    let target=next;
    while(target<1000&&strike(target)===current)target+=10;
    if(strike(target)===current)return msg+'本境追击已达上限。';
    return msg+(next<target?next+' 魂不变，':'')+n(target)+' 魂升至 '+percent(strike(target))+'。';
  }
  function effect(s,i,form,preview=false){
    const a=s.paths;
    const growth=preview&&trainingPreview(s,'art',a.artLv||1,(lv,artLv)=>
      X.artifactPreview({...s,lv,paths:{...a,artLv}},i,form));
    const v=growth?growth.current:X.artifactPreview(s,i,form);
    const pair=(read,fmt=percent,hint=true)=>growth?growth.line(read,fmt,hint):fmt(read(v));
    const p=key=>pair(o=>o[key],percent,!['cost','cap','shelter','reflect'].includes(key));
    const points=key=>pair(o=>o[key],n=>n+'%');
    switch(i){
      case 0:return '暴击率 +'+points('crit')+'，'+(form===1?
        '首道剑气 '+p('blade')+'，后续 '+p('later')+'，换敌重置。':form===2?
        '每 3 次暴击追加攻击力 '+p('blade')+' 的剑气，换敌清空。':'暴击追加攻击力 '+p('blade')+' 的剑气。');
      case 1:return ['每 4 回合回复 '+p('heal')+' 气血。','每 4 回合获得 '+p('heal')+' 护盾，持续 2 回合。','气血低于 40% 时回复 '+p('heal')+'，冷却 6 回合。'][form]+(v.shelter?'回合初不足半血减伤 '+p('shelter')+'。':'')+'丹器成功率 +'+points('craft')+'。';
      case 2:return '常驻减伤 '+p('guard')+'。'+(v.reflect?'反震 '+p('reflect')+' 伤害。':'')+(v.cold?'每个敌人首次直击额外减伤 '+p('cold')+'。':v.block?'受伤达最大气血 30% 时格挡 '+p('block')+'，上限 '+p('cap')+' 最大气血，冷却 4 回合。':'');
      case 3:return '每 '+v.period+' 回合召灵，'+['追击 '+p('strike'),'先潜伏，再追击 '+p('strike'),'追击两道，各 '+p('strike')+'，下次轮空'][form]+'。兽魂 '+n(Math.min(a.deeds[3],1000))+' / 1,000。'+(a.deeds[3]>=1000&&a.spirits[3]?'召灵当回合减伤 18%。':'');
      case 4:return ['功法全在冷却时，普攻回合减伤 '+p('guard')+'，最长冷却减 1 回合，缩短效果 4 回合一次。','功法全在冷却时，普攻蓄星。下次主动功法主攻直伤 +'+p('fire')+'，最多一颗。','每施放 3 次功法，减伤 '+p('guard')+'，其余功法中最长冷却减 1 回合。'][form];
      case 5:return ['每 4 回合循环，第 2、4 回合依次触发。','每 4 回合同时触发两格器影。','每 4 回合循环，第 1、3 回合依次触发。'][form]+[v.a,v.b].map((slot,j)=>
        ['剑追击 ','袍减伤 ','佩回血 ','戒下次主攻直伤 +'][slot]+pair(o=>o.shadows[j])).join('，')+'。';
      case 6:return '气血高于 40% 时消耗 '+p('cost')+' 最大气血，功法主攻直伤 +'+p('fire')+'。每 3 回合至多一次，第三次返还半数消耗。';
      case 7:return (v.period===1?'每回合':'奇数回合')+'掷钱，追击 '+p('blade')+' 或获得 '+p('shield')+' 气血护盾。'+(form===2?'锁定首面，每第三次补半效另一面。':'连续三次同面时双发。');
      case 8:return '每出手 3 次追加 '+p('blade')+' 镜光。'+(form===2?'受控后出手补双倍镜光。':'挡'+(form?'冰封':'冰封、封术或延长冷却')+'并补镜光，冷却 '+v.period+' 回合。');
      case 9:return '濒死借命，每场一次。'+['下次主攻直伤 +'+p('fire')+'，须击杀。','立即重现上次主攻直伤的 '+p('repeat')+'，须击杀。','固定效果 · 主攻直伤减半，须击杀或将气血回复至 20%。'][form];
    }
  }
  function shadows(a){
    const names=['剑','袍','佩','戒'];
    return `<div class="jBox shadowSet"><h4>千机匣 · 器影</h4>${a.relicBook.shadows.map((selected,j)=>
      `<div class="echoRow" role="group" aria-label="第${j+1}格器影"><b>第${j+1}格</b>${names.map((name,k)=>`<button data-a="x-shadow" data-id="${j*4+k}" aria-pressed="${k===selected}">${icon(8+k)}${name}</button>`).join('')}</div>`).join('')}
      <small>重复时第二格按 75% 生效，第二件袍多护 1 回合。</small></div>`;
  }
  function bookForms(s,i){
    const a=s.paths,owned=a.artOwned[i],form=a.relicBook.forms[i];
    const level=a.artLv||1,lv=level<R.limit(s.lv).art?s.lv:R.unlock(s.lv,'art',level);
    const notice=lv!=null&&lv>s.lv?G.rank(lv)+'可升阶。'+(G.realm(lv)>G.realm(s.lv)?'依次为当前 → 突破同阶 → 再升阶。':''):'';
    const rows=X.forms[i].map(([title],k)=>{
      const known=F.known(s,i,k),active=owned&&form===k;
      const idx=k?F.list.findIndex(r=>r.forms.some(v=>v.id===i&&v.form===k)):-1;
      const pick=!known?btn('x-sourceOf',F.list[idx].name+' ›','link',idx):
        !owned?'<small>领取后可用</small>':active?'<b class="artOn">已选</b>':action('form','选用',3*i+k);
      return `<div class="formLine"><div><strong>${title}</strong><small>${k?known?'已学':'夺法':'原式'}</small>
        <p>${effect(s,i,k,true)}</p></div>${pick}</div>`;
    }).join('');
    return `<div class="jBox artForms"><div class="artHeading"><h4>招式 · 三选一</h4><small>${level} 阶${lv!=null?' → '+(level+1)+' 阶':''} · ${a.spirits[i]?'已认主':'未认主'}</small></div>
      ${notice?'<small>'+notice+'</small>':''}${rows}
      <small>免费换式 · 下轮生效</small>
      <details class="studyHelp"><summary>十阶认主示例</summary>${X.forms[i].map(([title,desc])=>`<p><b>${title}</b>　${desc}</p>`).join('')}</details></div>`;
  }
  function spiritPanel(s,id){
    const a=s.paths,b=a.relicBook,c=X.spiritCount(a),awake=a.spirits[id],passed=b.passed[id];
    const [name,desc]=X.treasures[id][2].split(' · '),[shape,chant]=X.skins[id];
    let detail,cta;
    if(awake){
      detail=b.skins[id]?shape+' · '+chant:'化形仅改变外观与出场演出。';
      cta=action('showShape',b.skins[id]?'观赏化形':'预览化形',id);
    }else{
      const fee=X.spiritCost(a);
      detail='第 '+(c+1)+' 位认主 · '+n(fee.essence)+' 器韵、'+n(fee.wisdom)+' 心得';
      cta=passed?action('askAwaken','唤醒器灵',id,true,!X.canAwaken(a,id)):action('askHeart','免费问心',id,true);
      if(c>=a.artLv)cta=toBook(1,'祭炼增名额 ›')+cta;
      else if(passed&&!X.canAwaken(a,id))detail+=' · 材料不足';
    }
    return `<section class="jBox artSoul"><div class="artHeading"><h4>${name} · ${awake?'已认主':passed?'问心已过':'问心试演'}</h4><small>名额 ${c} / ${a.artLv}</small></div>
      <p>${desc}</p><div class="soulCost"><small>${detail}</small><div class="jButtons">${cta}</div></div></section>`;
  }
  function closestQuest(s){
    // Among currently available tasks, compare the average fraction completed.
    const candidates=X.order.map(id=>({id,goals:X.treasureQuest(s,id).goals}))
      .filter(q=>q.goals.every(g=>g.kind!=='realm'||g.done));
    const score=q=>q.goals.reduce((total,g)=>total+Math.min(1,g.value/g.target),0)/q.goals.length;
    return candidates.sort((a,b)=>score(b)-score(a))[0]?.id??0;
  }
  function nextOffering(s){
    const a=s.paths,l=a.artLv;
    if(!l||l>=R.limit(s.lv).art)return l===10?'已达十阶':'已达本境上限';
    const q=X.temperQuote(a);
    const missing=[['器韵',X.artNeed(l)-a.essence],['灵石',l*100-s.stones],['玄铁',q.iron-a.iron],['精魄',q.left]]
      .filter(([,qty])=>qty>0).map(([label,qty])=>label+' '+n(qty));
    return missing.length?'下阶还缺 '+missing.join(' · '):'可祭炼至 '+(l+1)+' 阶';
  }
  function folio(s){
    const a=s.paths,id=artPick,active=a.artifact,pending=s.run?.nextArtifact,form=a.relicBook.forms[id];
    const equipped=id===active,queued=id===pending,owned=a.artOwned[id];
    const quests=X.treasures.map((_,j)=>X.treasureQuest(s,j));
    const roles=['暴击追击','炼丹续航','减伤反震','兽魂协战','功法轮转','器影组合','以血换伤','攻防随机','镜光破控','借命反杀'];
    const tiles=X.order.map(j=>{
      const state=quests[j].ready?'可领':!a.artOwned[j]?'待寻':j===active?'出战':pending===j?'预约':a.spirits[j]?'已醒':X.canAwaken(a,j)?'可醒':'已得';
      const cls=quests[j].ready?'canClaim':!a.artOwned[j]?'toFind':active===j?'isActive':'';
      return `<button data-a="x-previewArt" data-id="${j}" aria-pressed="${id===j}" class="artTab ${cls}">${picture(j)}<strong>${nameOf(j)}</strong><small>${state}</small></button>`;
    }).join('');
    const switchBtn=queued?action('cancelSwap','取消预约',id):equipped?'<b class="artOn">当前出战</b>':
      action('bind',s.run?pending!=null?'改约此宝':'预约换宝':active<0?'启用法宝':'切换出战',id,true);
    const status=pending!=null?`本轮结束换为<strong>${nameOf(pending)}</strong>`:
      s.run?'本轮结束后换宝':active<0?'选择已获得的法宝':'切换免费 · 仅出战法宝生效';
    return `<div class="artHead"><span>${active<0?'寻宝任务':'出战 · '+nameOf(active)}</span><span>已得 ${a.artOwned.filter(Boolean).length} / 10　器灵 ${X.spiritCount(a)} / 10</span></div>
      <details class="moreInfo" data-fold="relics"><summary>九境十宝 · ${quests.some(q=>q.ready)?'有法宝可领':'查看全部'}</summary>
        <div class="artTabs" role="group" aria-label="九境十宝">${tiles}</div></details>
      <div class="artStage artTone${id}"><div class="artHalo">${picture(id)}</div><div>
        <small>${roles[id]} · ${a.artLv||1} 阶${owned?'':'预览'}</small><h3>${nameOf(id)}<em>${X.forms[id][form][0]}</em></h3>
        <p>${effect(s,id,form)}</p>${id===3?'<small>'+soulGain(s,form)+'</small>':''}</div></div>
      ${owned?`<div class="artSwitch"><span>${status}</span>${switchBtn}</div>`:questCard(s,id,quests[id])}
      ${s.run?`<div class="artReturn">${pending!=null&&!queued?action('cancelSwap','取消预约',pending):''}${btn('adventure','返回战斗','link')}</div>`:''}
      ${owned?`<div class="artSwitch"><span>${nextOffering(s)}</span>${toBook(1,'祭炼 ›')}</div>
        <details class="moreInfo" data-fold="spirit-${id}"><summary>器灵与招式</summary>${spiritPanel(s,id)}${id===5?shadows(a):''}${bookForms(s,id)}</details>`:
        '<details class="moreInfo" data-fold="forms-'+id+'"><summary>招式预览</summary>'+bookForms(s,id)+'</details>'}`;
  }
  function cultivation(s){
    const a=s.paths,l=a.artLv,cap=R.limit(s.lv).art,supply=X.temperQuote(a),count=X.spiritCount(a),need=X.artNeed(l);
    const supplyText=supply.parts.map((v,i)=>v?G.zones[i].prefix+' ×'+v:'').filter(Boolean).join('、');
    const reached=l>=cap;
    const train=`<div class="artHeading"><h4>十宝共炼</h4><small>本境上限 ${cap} 阶</small></div>`+
      (!l?'<p>领取第一件法宝，即入一阶。</p>'+toBook(0,'去寻宝 ›'):
        reached?'<p>'+(l===10?'已达十阶，每位器灵均可认主。':'已达本境上限。突破境界后可继续祭炼。')+'</p>':
        `<div class="artGoal"><span>${l} 阶 → ${l+1} 阶</span><b>器韵 ${n(a.essence)} / ${n(need)}</b></div>${bar(a.essence,need)}
        <p>灵石 ${n(s.stones)} / ${n(l*100)}　玄铁 ${n(a.iron)} / ${n(supply.iron)}</p>
        <p>从前六境扣除精魄 ${supply.need} 枚${supply.left?'，还缺 '+supply.left+' 枚':''}。</p><small>${supplyText}</small>`);
    const forge=l&&!reached?action('temper','祭炼一阶',0,true,a.essence<need||s.stones<l*100||a.iron<supply.iron||!!supply.left):'';
    return `<div class="jBox artForge">${train}<div class="actions">${l&&X.needsEssence(a)?action('consumeGear','吞噬装备'):''}${forge}</div></div>
      <div class="jPrompt">每升一阶多一个认主名额。${btn('cores','精魄明细 ›','link')}</div>
      <div class="jBox spiritRoll"><div class="artHeading"><h4>器灵认主 · ${count} / ${l}</h4><small>化形 ${a.relicBook.skins.filter(Boolean).length} / 10</small></div>
      ${count<10?`<small>下一位需 ${n(X.spiritCost(a).essence)} 器韵和 ${n(X.spiritCost(a).wisdom)} 心得。</small>`:''}
      ${X.order.map(id=>btn('x-findArt',picture(id)+`<span>${nameOf(id)}</span><small>${X.treasures[id][2].split(' · ')[0]}</small>
        <b>${!a.artOwned[id]?'寻宝':a.relicBook.skins[id]?'已化形':a.spirits[id]?'已认主':a.relicBook.passed[id]?'已问心':'问心'} ›</b>`,'spiritRow',id)).join('')}</div>`;
  }
  const sourceRoute=r=>r.world!=null?btn('y-pickWorld','世界首领 ›','link',r.world):btn('zone',G.zones[r.z].name+' ›','link',r.z);
  function studyBook(s){
    const a=x(),f=a.furnace,i=sourcePick,r=F.list[i],known=f.learn[i];
    const entries=F.list.map((source,j)=>{
      const mark=f.learn[j]===3?'已集齐':f.learn[j]?'已得一式':f.war>=0&&f.war>>1===j?'战帖中':f.seen[j]?'已记录':'未遇';
      return `<button data-a="x-source" data-id="${j}" aria-pressed="${i===j}"><b>${source.name}</b><small>${mark}</small></button>`;
    }).join('');
    const fee=known?'另一式免器韵、心得':n(r.cost)+' 器韵 · 24 心得';
    const choices=r.forms.map(({id,form,code,name})=>{
      const q=F.quote(s,code),w=F.quote(s,code,true),learned=F.known(s,id,form);
      const select=a.artOwned[id]?'查看法宝 ›':'寻宝 ›';
      const pay=`<div class="jButtons">${action('studyAsk',known?'补习此式':'稳妥研究',code,true,!!q.reason)}
          ${!known?action('warAsk','接战帖',code,false,!!w.reason):''}</div>`;
      const reason=q.reason&&w.reason&&q.reason!=='已学会这道夺法'?q.reason:'';
      return `<section class="jBox studyForm"><div class="artHeading">${picture(id)}<h4>${nameOf(id)} · ${name}</h4>${btn('x-findArt',select,'link',id)}</div>
        <p>${effect(s,id,form)}</p>
        <div class="soulCost"><small>${learned?'已学会':reason||(!q.reason?'消耗一次研究机会':'可接战帖')}</small>
        ${learned?a.artOwned[id]?(a.relicBook.forms[id]===form?'<b class="artOn">已选</b>':action('form','选用此式',id*3+form,true)):'领取后可用':pay}</div></section>`;
    }).join('');
    return `<div class="jPrompt"><span>研究机会 ${f.credits} 次 · 战帖 ${F.tickets(s)} / 3</span>${toBook(3,'回收炉 ›')}</div>
      <div class="echoSources" role="group" aria-label="敌招来源">${entries}</div>
      <div class="artHeading"><h4>${r.name} · ${known===3?'双式齐得':f.seen[i]?'已记录':'未相遇'}</h4>${sourceRoute(r)}</div>
      <p class="jNote">${!f.seen[i]?'见过敌人出招或将其击败，即可记录。':''}${known===3?'两式均可在所对应法宝中选用。':fee+'。'}下列效果按当前境界、阶位和认主状态展示。</p>
      ${choices}
      <details class="studyHelp"><summary>研究与战帖有何区别？</summary>
      <p>每完成一炉普通回收获得一次研究机会。先选一式，另一式可再用一次机会免费补习。</p>
      <p>首次研究也可手动接战帖，预留下一个完整回收炉。胜得双式和 150% 分解款，败得预选一式和 75% 分解款。每天恢复一张，最多三张。</p></details>`;
  }
  const maskText=f=>G.qualities.slice(0,4).filter((_,i)=>f.mask&(1<<i)).join('、');
  const ruleSummary=f=>(f.mode&&f.includeMarked?'回收':'保留')+'灵纹装备 · 保留强化装备';
  function autoEntry(s){
    const f=s.paths.furnace;
    return btn('x-furnace',`<span>${tile(8)}<strong>自动回收</strong> · ${modeNames[f.mode]}</span><small>${f.war>=0?'战帖':'回收炉'} ${f.count} / ${F.size(s)} ›</small>`,'jQuick furnaceEntry');
  }
  function warNote(s){
    const f=s.paths.furnace;
    return f.war<0?'':`<p class="jNote">已接${F.list[f.war>>1].name}战帖。${f.pending?'当前炉仍按原价结算，下一整炉':'此炉'}暂存分解款，战胜得 150%，失败得 75%。</p>`;
  }
  function heldEntry(s){
    const f=s.paths.furnace,m=f.held.length;
    return !m?'':`<div class="jPrompt heldEntry"><span>保护暂存 ${m} / ${G.BAG}<small>${m===G.BAG?'暂存已满，取回后可再入秘境。':'按掉落顺序取回，满额暂停秘境。'}</small></span>
      ${s.bag.length<G.BAG?action('takeHeld','取回 '+Math.min(G.BAG-s.bag.length,m)+' 件',0,true):btn('bag','先整理行囊 ›','link')}</div>`;
  }
  function furnacePanel(s){
    const a=s.paths,f=a.furnace,has=a.artOwned.some(Boolean),stats=f.stats;
    const r=f.war<0?null:F.list[f.war>>1],war=r&&!f.pending,goal=F.size(s);
    const slots=f.slots.map((v,k)=>`<span class="${v?'lit':''}">${icon(8+k)}${G.slots[k]}${v?' ✓':' −'}</span>`).join('');
    const notice=f.mode===2?'器韵 '+n(a.essence)+' / '+n(f.target)+' · '+(a.essence>=f.target?'已转收灵石':'正在补足器韵'):
      f.mode?'新掉落按普通分解价换灵石。':'新掉落进入行囊，满时仍会分解多余装备。';
    const log=f.last;
    return heldEntry(s)+`<div class="jBox autoBox"><div class="artHeading"><h4>自动回收 · ${modeNames[f.mode]}</h4>${action('configure','设置规则',0,true)}</div>
      <p>${notice}</p><small>品质 · ${maskText(f)}　${f.mode?'在线与离线均生效':'已保留筛选条件'}</small>
      <small class="ruleSummary">${ruleSummary(f)}</small>
      <div class="autoRecord"><span>自动分解 <b>${n(stats.sold)}</b> 件<small>原价 ${n(stats.stones)} 灵石</small></span>
      <span>自动吞噬 <b>${n(stats.fed)}</b> 件<small>获得 ${n(stats.essence)} 器韵</small></span></div>
      <div class="artHeading"><small>含满包分解，开启时重计</small>${btn('x-previewBag','预览已有装备 ›','link')}</div></div>
      <div class="jBox furnaceCard"><div class="artHeading">${tile(8)}<div class="jInfo"><strong>第 ${n(f.rounds+1)} 炉 · ${war?'战帖':'普通回收'}</strong>
        <small>${has?'本炉还需 '+(goal-f.count)+' 件':'领取第一件法宝后累计'}</small></div>${f.count} / ${goal}</div>
        ${bar(f.count,goal)}<div class="slotMarks">${slots}</div>
        <small>${f.rounds<3?'前三炉各 12 件。剑、袍、佩、戒都入炉过，金丹可领千机匣。':'化神前每炉 40 件，化神起每炉 60 件。升境时当前炉仍按原要求完成。'}</small>
        ${r?`<div class="warNote"><strong>${f.pending?'下一整炉迎战':'本炉迎战'} · ${r.name}</strong><p>预选「${r.forms[f.war%2].name}」　暂存 ${n(f.value)} 灵石</p>${warNote(s)}</div>`:
          '<p class="jNote">每满一炉获得一次研究机会。吞噬只得器韵，不入炉。</p>'}
        <div class="artHeading"><b>可研究 ${n(f.credits)} 次 · 战帖 ${F.tickets(s)} / 3</b>${toBook(2,'去夺法 ›')}</div></div>
      ${log?`<div class="jPrompt"><span>${log.name} · ${log.win?'战胜':'惜败'}　+${n(log.stones)} 灵石</span>${btn('x-warLog','战报 ›','link')}</div>`:''}
      <div class="actions">${btn('bag','整理行囊','btn smallbtn')}${action('teachAsk',f.trained?'已完成教学':'免费教学炉',0,false,!has||f.trained)}</div>`;
  }
  function artifact(){
    const s=read(),a=s.paths;
    const nav=`<div class="tabs craftTabs bookTabs" role="group" aria-label="法宝功能">${['法宝谱','祭炼','夺法','回收炉'].map((label,j)=>
      `<button data-a="x-bookTab" data-id="${j}" aria-pressed="${j===bookTab}" class="tab${j===bookTab?' chosen':''}">${label}</button>`).join('')}</div>`;
    const tools=bookTab===0?`<details data-fold="art-tools" class="moreInfo"><summary>祭炼、夺法与回收炉</summary>${nav}</details>`:nav;
    return `<div class="jHead relicTop">${bagOrigin?btn('bag','‹ 行囊','link'):go(0,'‹ 万象')}<span>器韵 ${n(a.essence)} · 心得 ${n(a.wisdom)}</span></div>`+tools+
      [folio,cultivation,studyBook,furnacePanel][bookTab](s);
  }
  // Spending and irreversible choices require a live dialog, matched to the
  // same character. The furnace also checks the quoted costs and gear IDs.
  function askOrder(title,body,label,callback){
    popup(title,`<section id="relicOrder">${body}<div class="actions">${btn('close','取消')}${action('relicOK',label,0,true)}</div></section>`,'relicOrder');
    order={node:document.getElementById('relicOrder'),owner:read(),callback};
  }
  function confirmOrderBook(){
    const q=order;
    if(!q||!q.node.isConnected||q.owner!==read()||!document.getElementById('popup').open)return;
    order=null;
    q.callback();
  }
  function spend(key,id){
    const msg=X.act(read(),key,id);
    close();visual?.(key,id,msg);notify(msg);
  }
  function askAwaken(i){
    const a=x(),fee=X.spiritCost(a),num=X.spiritCount(a)+1;
    askOrder(nameOf(i)+' · 唤醒器灵',`<p>认主将占用第 ${num} 个名额，切换出战法宝后仍保留。</p>
      <div class="desc"><strong>${X.treasures[i][2]}</strong>消耗 ${n(fee.essence)} 器韵和 ${n(fee.wisdom)} 心得。</div>
      <p>认主后剩余 ${n(a.essence-fee.essence)} 器韵、${n(a.wisdom-fee.wisdom)} 心得。</p>`,'确认认主',()=>{
        if(X.spiritCount(x())+1!==num){close();return notify('名额已变化，请重新确认')}
        spend('awaken',i);
      });
  }
  function showShape(i){
    const a=x(),owned=a.relicBook.skins[i],[name,chant]=X.skins[i];
    const body=`<div class="shapePreview">${picture(i,true)}<h4>${name}</h4><p>${chant}</p></div>
      <p class="jNote">${nameOf(i)}器灵化形 · 改变外观与出场演出，不增加战斗属性。</p>`;
    if(owned)return popup(name+' · 化形',body+`<div class="actions">${btn('close','收起','btn primary')}</div>`);
    const price=`<p>解锁消耗 ${n(X.shapeCost)} 器韵，当前持有 ${n(a.essence)}。</p>`;
    if(a.essence<X.shapeCost)return popup(name+' · 预览',body+price+toBook(3,'前往回收炉 ›'));
    askOrder(name+' · 预览',body+price,'确认化形',()=>spend('shape',i));
  }
  function askHeart(i){
    const q=X.questions[i];
    popup('问心 · '+q.title,`<div class="artHeading">${picture(i)}<p>${q.question}</p></div>
      <p class="jNote">借用十阶认主器灵试演，无需学会招式。选错可免费重试。</p>
      <div class="heartChoices">${q.options.map((name,j)=>{
        const desc=X.forms[i].find(v=>v[0]===name)?.[1]||'';
        return btn('x-inquire',`<b>${j?'乙':'甲'} · ${name}</b><small>${desc}</small>`,'heartOption',i*2+j);
      }).join('')}</div>`,'askHeart');
  }
  function answerHeart(code){
    const id=code>>1,q=X.questions[id];
    if(!q||!document.getElementById('popup').open||artPick!==id)return;
    const msg=X.act(read(),'inquire',code),ok=x().relicBook.passed[id];
    popup(ok?'问心通过':'试演未过',`<div class="desc"><strong>${q.title} · ${q.options[q.answer]}</strong>${q.explain}</div>
      <p class="jNote">${ok?'问心进度已保留，认主时才消耗材料与名额。':'未扣材料，可再演一次。'}</p>
      <div class="actions">${btn('close','返回法宝谱')}${ok?(X.canAwaken(x(),id)?action('askAwaken','唤醒器灵',id,true):toBook(1,'祭炼 ›')):action('askHeart','再试一次',id,true)}</div>`);
    visual?.('inquire',code,msg);
  }
  function furnaceAction(key,arg){
    const msg=F.act(read(),key,arg);
    close();notify(msg);
  }
  function askStudy(code,war){
    const s=read(),q=F.quote(s,code,war);
    if(q.reason)return notify(q.reason);
    const {choice:c}=q,e=war?F.opponent(s,code):null;
    const cost=q.cost?n(q.cost)+' 器韵、'+q.wisdom+' 心得':'不再扣除器韵和心得';
    const price=`<div class="desc"><strong>${nameOf(c.id)} · ${c.name}</strong>${cost}，另用${war?'一张战帖':'一次研究机会'}。</div>`;
    const text=war?`<p>${e.name}　气血 ${n(e.hp)} · 攻击 ${n(e.atk)} · 防御 ${n(e.def)}</p>
      <p class="jNote">${e.skill}。${e.desc}。</p>
      <p>确认后立即扣费，预留下一个完整回收炉。满炉时按当时的角色配置自动应战，限 30 回合。</p>
      <p class="jNote">胜得两式及 150% 分解款，失败或超时得预选一式及 75% 分解款。已结算的旧炉不可追加战帖。</p>`:
      `<p>${effect(s,c.id,c.form)}</p><p class="jNote">${q.cost?'另一次研究可补习另一式，无须再付器韵与心得。':'对应法宝未领取时，已学招式仍保留。'}</p>`;
    askOrder(q.source.name+' · '+(war?'接战帖':'夺法'),price+text,war?'确认接帖':'确认研究',()=>furnaceAction(war?'war':'study',q));
  }
  function warLog(){
    const r=x().furnace.last;
    if(!r)return;
    const esc=line=>line.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
    popup(r.name+' · '+(r.win?'双式齐得':'保留预选式'),`<h4>${r.turns} 回合 · 结算 ${n(r.stones)} 灵石</h4>
      ${r.log.map(line=>'<p class="jNote">'+esc(line)+'</p>').join('')}<div class="actions">${btn('close','收起','btn primary')}</div>`);
  }
  function configure(){
    const s=read(),a=s.paths,f=a.furnace,has=a.artOwned.some(Boolean);
    const draft={mode:f.mode,mask:f.mask,target:f.target,includeMarked:f.includeMarked,stamp:F.stamp(s)};
    const options=[['暂停处理','保留筛选条件。行囊满时仍有溢出分解保护。'],['灵石优先','新掉落自动分解，累计回收件数与器影。'],
      ['补足器韵',has?'先吞噬，库存达标后改为回收灵石。':'领取第一件法宝后可开启。']];
    const panel=`<div class="autoModes" role="group" aria-label="处理方式">${options.map(([name,text],j)=>
      `<button data-a="x-ruleMode" data-id="${j}" ${j===2&&!has?'disabled':''}><b>${name}</b><small>${text}</small></button>`).join('')}</div>
      <div id="ruleBudget"><label for="ruleAmount">器韵目标库存</label>
        <input id="ruleAmount" type="text" inputmode="numeric" maxlength="10" value="${f.target}">
        ${btn('x-ruleNext','下一项 · '+n(F.target(s)),'link')}
        <small>已有 ${n(a.essence)}。最后一件完整吞噬，库存可能略超目标。</small></div>
      <h4>允许处理的品质</h4>
      <div class="ruleMask" role="group" aria-label="装备品质">${G.qualities.slice(0,4).map((name,j)=>
        `<button data-a="x-ruleBit" data-id="${j}">${name}</button>`).join('')}</div>
      <div class="ruleFlags autoMark"><button id="autoMark" data-a="x-ruleFlag" data-id="0" aria-label="回收灵纹装备"><b>灵纹装备</b><span></span></button></div>
      <p class="jNote" id="ruleHint"></p>
      <p class="jNote">只自动处理新掉落，已有装备须预览确认。保留仙品及以上、首通、穿戴、锁定、强化、淬炼、锁词条、定向保留、配装引用、推荐和各部位最佳装备。</p>`;
    askOrder('自动回收',panel,'保存规则',()=>{
      const value=field.value.trim();
      if(draft.mode===2&&(!/^[1-9]\d{0,9}$/.test(value)||Number(value)>1e9)){
        order=prompt;return notify('请填写 1 至 10 亿之间的整数');
      }
      if(!draft.mask){order=prompt;return notify('请至少选择一种品质')}
      if(draft.mode===2)draft.target=Number(value);
      furnaceAction('config',draft);
    });
    const prompt=order,field=document.getElementById('ruleAmount');
    function update(){
      for(const b of prompt.node.querySelectorAll('button[data-a="x-ruleMode"]'))
        b.setAttribute('aria-pressed',String(Number(b.dataset.id)===draft.mode));
      for(const b of prompt.node.querySelectorAll('button[data-a="x-ruleBit"]'))
        b.setAttribute('aria-pressed',String(!!(draft.mask&(1<<Number(b.dataset.id)))));
      const mark=document.getElementById('autoMark');
      mark.setAttribute('aria-pressed',String(draft.includeMarked));
      mark.querySelector('span').textContent=draft.includeMarked?'回收':'保留';
      document.getElementById('ruleHint').textContent=(draft.mode?'':'暂停时只保存设置。')+
        '新掉落的装备均为 +0。要处理强化装备，请到行囊「分解多余」。';
      document.getElementById('ruleBudget').hidden=draft.mode!==2;
    }
    prompt.edit=(key,i)=>{
      if(key==='ruleMode')draft.mode=i;
      if(key==='ruleBit')draft.mask^=1<<i;
      if(key==='ruleFlag'&&i===0)draft.includeMarked=!draft.includeMarked;
      if(key==='ruleNext')field.value=String(F.target(read()));
      update();
    };
    update();
  }
  function previewBag(){
    const s=read(),f=s.paths.furnace,p=F.preview(s);
    const hint=`<p>${maskText(f)} · ${f.mode===2?'补至 '+n(f.target)+' 器韵后分解':'分解换灵石'}</p><p class="jNote">${ruleSummary(f)}</p>`;
    if(!p.ids.length)return popup('预览已有装备',hint+'<p class="jNote">暂无符合规则的闲置装备。保护中的装备已排除。</p>'+action('configure','调整规则'));
    const rows=(ids,verb)=>ids.length?`<details class="studyHelp"><summary>${verb} ${ids.length} 件 · 查看明细</summary>${ids.map(id=>{
      const g=G.gearById(s,id);
      return `<p>${G.qualities[g.q]} · ${G.itemName(g)}　${G.props[g.slot]} +${n(G.boost(s,g))}</p>`;
    }).join('')}</details>`:'';
    askOrder('预览已有装备',hint+`<div class="desc"><strong>拟处理 ${p.ids.length} 件${p.markedIds.length?'（含灵纹 '+p.markedIds.length+' 件）':''} · 保留 ${s.bag.length-p.ids.length} 件</strong>
      分解原价 ${n(p.stones)} 灵石　吞噬 +${n(p.essence)} 器韵</div>${warNote(s)}
      ${rows(p.soldIds,'分解')}${rows(p.fedIds,'吞噬')}<p class="jNote">每件仅结算一次。处理后无法找回。</p>`,'确认处理',()=>furnaceAction('apply',p));
  }
  function teachAsk(){
    askOrder('免费教学炉',`<div class="artHeading">${tile(8)}<p>借用剑、袍、佩、戒各 3 件，试着点燃一炉。</p></div>
      <div class="desc"><strong>第 1 步 · 选择去向</strong>分解得灵石并累计入炉。吞噬只得器韵。</div>
      <div class="desc"><strong>第 2 步 · 满炉夺法</strong>前三炉每炉回收 12 件，满炉后获得研究机会。遇见敌招后可选一式研究。</div>
      <p class="jNote">本次使用演示材料，不消耗行囊装备，不发放灵石或研究机会。</p>`,'演示收炉',()=>furnaceAction('teach'));
  }
  function consumeGear(){
    const items=X.feedable(read());
    if(!items.length)return notify('没有多余装备，前往秘境获取');
    foodIds=items.map(g=>g.id);
    popup('吞噬装备',`<p>吞噬行囊中 ${items.length} 件多余装备，获得 ${n(items.reduce((v,g)=>v+X.foodValue(g),0))} 器韵。</p><p class="hint">保留首通、强化或有失败记录、已锁定、带灵纹、淬炼、配装引用、推荐、各部位评分最高的装备及神装。吞噬后无法找回。</p>
       <div class="actions">${btn('close','取消')}${action('confirmFood','确认吞噬',0,true)}</div>`);
  }
  const forgeSections=[['定向炼器',smith],['神装铸造',hunting],['装备淬炼',tuning],['套装一览',outfits]];
  function forge(){
    const head=forgeTab===1?`<div class="jHead huntLinks">${go(0,'‹ 万象')}${btn('cores','材料明细 ›','link')}${btn('vault','我的神藏 ›','link')}</div>`:jhead(5,chip(read().stones));
    const main=tabs('x-forgeTab',forgeSections.slice(0,2).map(([title])=>title),forgeTab);
    const extra=tabs('x-forgeTab',forgeSections.slice(2).map(([title])=>title),forgeTab,2);
    return head+main+`<details class="moreInfo" data-fold="workshop"${forgeTab>=2?' open':''}><summary>装备进阶与套装</summary>${extra}</details>`+
      forgeSections[forgeTab][1]();
  }
  // The game redraws the sheet after handle(). Keep the last result readable,
  // but light up only the newly rendered element, never a timer-driven redraw.
  let receipt=null,lastRoll=null,receiptId=0,modOrder=null;
  function workshopResult(data){
    const prefs=fxPrefs?.()||{},repeat=prefs.skip&&receipt?.kind===data.kind;
    receipt={...data,seq:++receiptId};
    if(data.previous)lastRoll=receipt;
    visual?.('gearFeedback',0,data);
    if(prefs.reduced||read().reduced||document.hidden)return;
    const current=receipt;
    Promise.resolve().then(()=>{
      if(receipt!==current||document.hidden)return;
      const el=document.querySelector('#sheet [data-workshop="'+current.seq+'"]');
      if(!el)return;
      el.dataset.motion=prefs.eco||prefs.quality===0||(repeat&&!current.rare)?'brief':'full';
    });
  }
  const stamp=r=>r?'data-workshop="'+r.seq+'" data-result="'+r.kind+'"'+(r.rare?' data-rare="1"':''):'';
  const summary=r=>r?`<div class="workshopSummary" role="status"><strong>${r.title}</strong><span>${r.extra}</span></div>`:'';
  function smith(){
    const a=x(),s=read(),f=forgeZone<0?s.clears.reduce((k,v,i)=>v?i:k,0):forgeZone;
    const r=receipt?.recipe===f*4+slot?receipt:null;
    const made=r?.gearId&&G.gearById(s,r.gearId);
    const name=made?btn('detail',r.title+' ›','link',made.id):r?.title;
    const zone=G.zones[f],price=(f+1)*80,iron=X.smithIron[f],full=s.bag.length>=G.BAG;
    const need=!a.build[3]?'请先在洞府建造丹炉':!s.clears[f]?'通关'+zone.name+'后可炼制该境装备':full?'行囊已满，请先腾出一个空位':'';
    const help=!a.build[3]?go(1,'前往建造'):!s.clears[f]?btn('zone','前往秘境','link',f):btn('bag','整理行囊','link');
    return (need?`<div class="jPrompt">${need}${help}</div>`:'')+
      `<div class="jBox smithBox" ${stamp(r)}>
        <h4>选择秘境</h4><div class="jChoices forgeZones">${G.zones.map((z,j)=>action('zoneSelect',z.name,j,f===j,!s.clears[j])).join('')}</div>
        <h4>选择部位</h4><div class="jChoices forgeSlots">${G.slots.map((k,j)=>action('slot',icon(8+j)+k,j,j===slot)).join('')}</div>
        <div class="craftPreview" role="status">${icon(8+slot)}${r?info(name,r.extra):info(G.itemName({zone:f,slot}),'珍品至仙品 · 仅仙品自动锁定')}<strong>${a.build[3]?'成功率 '+X.success(a)+'%':'未建丹炉'}</strong></div>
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
    const set=G.divine(g)?`<strong>${g.star?'七宿':g.hunt!=null?'首领':'基础'}散件 · 不计入套装</strong><span>铭刻依据${G.zones[g.zone].name}通关难度</span>
      ${g.hunt!=null?btn('x-bossRecipe','配方与兑换 ›','link',g.hunt):''}`:
      `<strong>${name}套装 · 已穿戴 ${cnt}/4</strong>
      <span class="${cnt>=2?'jade':''}">两件 · ${G.affixes[k].label} +${v}%</span>
      <span class="${cnt>=4?'jade':''}">四件 · ${G.affixes[k2].label} +${v2}%</span>
      <span>四件共鸣 · ${X.setGift(g.zone)}</span>`;
    return `<details class="moreInfo gearAdvanced"><summary>进阶 · 洗练、重铸与淬炼</summary><div class="jSet">${set}
      ${g.attune!=null?'<b>淬炼 · '+X.attuneText(g.attune)+'</b>':''}
      ${g.mark?'<b>'+G.tiers[g.mark].mark+' · 主属性 +'+G.tiers[g.mark].bonus+'%</b>':''}
      ${action('tune','洗练、重铸与淬炼',g.id)}${action('forgeTab','套装一览',3)}</div></details>`;
  }
  function inscription(g){
    const a=x(),lvl=g.mark||0,next=G.tiers[lvl+1],can=a.depths[g.zone]>lvl;
    const r=receipt?.gearId===g.id&&receipt.kind==='inscribe'?receipt:null;
    const trace='<svg viewBox="0 0 28 28" aria-hidden="true"><path pathLength="1" d="M14 1H27V27H1V1H14"/></svg>';
    const seals=G.tiers.slice(1).map(({mark},i)=>`<b class="${i<lvl?'engraved':''}${i===lvl-1?' latest':''}"><span>${mark[0]}</span>${i===lvl-1?trace:''}</b>`).join('');
    return `<div class="jBox runeBox" ${stamp(r)}>
      <div class="runeTitle"><h4>灵纹 · ${lvl?G.tiers[lvl].mark+'　主属性 +'+G.tiers[lvl].bonus+'%':'未铭刻'}</h4>
        <div class="runePath" aria-hidden="true">${seals}</div></div>
      ${next?`<small>持有灵纹石 ${n(a.runes)} 枚。铭刻${next.mark}后主属性加成提升至 ${next.bonus}%，保留原词条和淬炼属性。</small>
      <div class="actions">${can?action('inscribe','铭刻'+next.mark+' · '+next.cost+' 灵纹石',0,true,a.runes<next.cost):
        btn('mode','通关'+G.zones[g.zone].name+' · '+next.name+'后解锁','link',g.zone*4+lvl+1)}</div>`:'<small>天纹已成，灵纹达到最高阶。</small>'}
      ${summary(r)}</div>`;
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
    const r=receipt?.gearId===g.id&&['attune','clear'].includes(receipt.kind)?receipt:null;
    return `<div class="jBox tuneBox" ${stamp(r)}>${head}
      ${r?summary(r):'<div class="tuneStatus">当前属性　'+X.attuneText(g.attune)+'</div>'}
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
    settleWorkshop('attune',id);
  }
  // The caller confirms costs before settlement. Read the actual change rather
  // than treating a translated alert or an unchanged random roll as an error.
  function settleWorkshop(key,i){
    const s=read(),a=s.paths,smith=key==='smith',g=smith?null:loadTarget();
    const old=g&&{q:g.q,mark:g.mark||0,attune:g.attune,boost:G.boost(s,g),mods:new Map(g.mods),pin:!!g.pins?.includes(i)};
    const uid=s.uid,iron=a.iron,stones=s.stones,sand=a.sand,runes=a.runes;
    const zone=smith?Math.floor(i/4):null,cores=smith?a.cores[zone]:0;
    const msg=smith?X.act(s,key,i):X.gearAction(s,g,key,i);
    G.clampLife(s);close();
    const fail=()=>{receipt=null;notify(msg)};
    if(smith){
      if(iron===a.iron)return fail();
      const made=G.gearById(s,uid),rare=made?.q===4;
      const cost=(iron-a.iron)+' 玄铁 · '+n(stones-s.stones)+' 灵石';
      workshopResult(made?
        {kind:'smith',recipe:i,gearId:made.id,rare,cue:rare?'gem':'forge',
          title:'炼器成功 · '+G.qualities[made.q]+G.itemName(made),
          extra:G.props[made.slot]+' +'+n(G.boost(s,made))+' · 已入行囊'+(made.locked?' · 已锁定':'')}:
        {kind:'misfire',recipe:i,cue:'forgeFail',title:G.itemName({slot:i%4,zone})+' · 炉火失控',
          extra:'损耗 '+(cores-a.cores[zone])+' 精魄 · '+cost});
      return;
    }
    if(!g)return fail();
    const result={kind:key,gearId:g.id},main=()=>G.props[g.slot]+' +'+n(old.boost)+' → +'+n(G.boost(s,g));
    if(key==='pin'){
      const pin=!!g.pins?.includes(i);
      if(old.pin===pin)return fail();
      workshopResult({...result,kind:pin?'pin':'unpin',line:i,cue:pin?'select':'close',
        title:pin?'词条锁定':'词条解封',extra:G.affixes[g.mods[i][0]].name});
      notify(msg);
    }else if(key==='attune'){
      if(old.attune===g.attune)return fail();
      const clear=g.attune==null;
      workshopResult({...result,kind:clear?'clear':'attune',cue:clear?'wind':'dew',
        title:clear?'已清除属性':'属性淬炼',extra:X.attuneText(old.attune)+' → '+X.attuneText(g.attune)+' · 消耗 '+(iron-a.iron)+' 玄铁'});
    }else if(key==='inscribe'){
      if(!g.mark||old.mark===g.mark)return fail();
      const tier=G.tiers[g.mark],rare=g.mark===G.tiers.length-1;
      workshopResult({...result,cue:rare?'gem':'ink',rare,title:'铭刻'+tier.mark+' · 已锁定',
        extra:'主属性加成 +'+G.tiers[old.mark].bonus+'% → +'+tier.bonus+'% · '+main()+' · 消耗 '+(runes-a.runes)+' 灵纹石'});
    }else{
      const wash=key==='wash';
      if(wash?sand===a.sand:old.q===g.q)return fail();
      // A reroll can move a line. Compare by affix key, not array index.
      const gone=[...old.mods].filter(([k])=>!g.mods.some(([key])=>key===k));
      const maxed=g.mods.filter(([k,v],idx)=>!g.pins?.includes(idx)&&old.mods.get(k)!==v&&v===G.modCeiling(g.q,k));
      const rare=!!maxed.length||(!wash&&g.q===4);
      const lost=gone.length?' · 移除 '+gone.map(([k,v])=>G.affixes[k].name+' +'+v+'%').join('、'):'';
      const title=wash?'洗练完成':'重铸 · '+G.qualities[old.q]+' → '+G.qualities[g.q];
      const extra=wash?'消耗 '+(sand-a.sand)+' 洗髓砂':main()+' · 词条重抽 '+old.mods.size+' → '+g.mods.length+
        ' 条 · 保留强化 +'+g.forge+(g.mark?'、'+G.tiers[g.mark].mark:'')+' · 消耗 '+(iron-a.iron)+' 玄铁、'+n(stones-s.stones)+' 灵石';
      workshopResult({...result,previous:old.mods,protectedRows:g.pins?.slice()||[],rare,cue:rare?'gem':wash?'dew':'forgeWin',
        title:title+(maxed.length?' · '+maxed.length+' 条新满值':''),extra:extra+' · 装备已锁定'+lost});
    }
  }
  function modRow(g,k,v,i,r){
    const pin=!!g.pins?.includes(i),roll=lastRoll?.gearId===g.id?lastRoll:null;
    const fixed=roll?.protectedRows.includes(i),previous=roll?.previous.get(k);
    const state=fixed?'fixed':!roll?'':previous==null?'new':previous===v?'same':v>previous?'up':'down';
    const full=k!=='speed'&&v===G.modCeiling(g.q,k);
    const diff=state==='new'?'新增':state==='same'?'持平':state==='down'||state==='up'?
      '原 +'+previous+'% · '+(v>previous?'↑':'↓')+Math.abs(v-previous)+' 个百分点':'';
    const effect=k==='speed'&&g.slot===3?'旧词条 · 不生效':G.affixes[k].label+' +'+v+'%';
    return `<div class="jMod" data-change="${state}" ${pin?'data-locked':''} ${r?.line===i?'data-pin-change':''} style="--row:${i}">
      <b>${G.affixes[k].name}</b><span>${effect}${full?'<em class="modMax">满值</em>':''}${diff?'<small>'+diff+'</small>':''}</span>
      ${action('pin',pin?'已锁定':'锁词条',i,pin,g.mods.length===1)}</div>`;
  }
  function tuning(){
    const a=x(),s=read(),g=loadTarget();
    const list=s.equip.map((it,i)=>it?action('tune',G.slots[i],it.id,g===it):'').join('');
    const base=strip(['洗髓砂',a.sand],['玄铁',a.iron],['灵纹石',a.runes]);
    if(!g&&!list){
      const haveGear=s.bag.length||s.vault.length;
      return base+`<div class="jBox"><h4>${haveGear?'选择一件装备':'尚无可淬炼的装备'}</h4>
        <p>${haveGear?'在行囊中点开装备详情，展开「进阶」。':'从秘境获得装备后，可在此洗练、铭刻和选择属性。'}</p>
        <div class="actions">${haveGear?btn('bag','打开行囊','btn primary'):btn('zones','前往秘境','btn primary')}</div></div>`;
    }
    const choices=`<div class="jChoices">${list}${btn('bag','行囊选装备','link')}</div>`;
    if(!g)return base+choices;
    const cost=(g.q+1)*10,roll=lastRoll?.gearId===g.id?lastRoll:null;
    const r=receipt?.gearId===g.id&&['pin','unpin','wash','reforge'].includes(receipt.kind)?receipt:null;
    return base+choices+`<div class="jBox modBox" ${stamp(r)}><h4 class="q${g.q}">${G.qualities[g.q]} · ${G.itemName(g)}　${G.props[g.slot]} +${n(G.boost(s,g))}</h4>
      ${g.mods.map(([k,v],i)=>modRow(g,k,v,i,r)).join('')}
      <small>洗练替换未锁词条，重铸重置全部词条。</small>
      <div class="actions">${action('askWash','洗练 · '+X.washCost(g)+' 砂',0,true)}
      ${g.q<4?action('askForge','重铸 · '+cost+' 铁 '+cost*20+' 灵石'):''}</div>${summary(roll)}</div>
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
  // Mountain halls only keep transient UI selections. Caravan owns all changes and settlement.
  const C=G.Caravan;
  const towns=['望津镇','青篁坞','砺石城','海陵港','栖云村','栖云峰'];
  const feasts=[
    ['风铃剑会','照雪关运来的剑胚在悬剑峡合炉。鹤梁桥上，老剑匠把头一柄钝剑交给了踮脚看火的孩子。孩子举剑试风，满廊铜铃齐声作答。'],
    ['百草春宴','听潮渡的药船靠岸时，百草津已摆好长桌。鹤梁桥的乡亲把第一张药方抄在义诊堂门后，落款密密麻麻，都是当年救回来的名字。'],
    ['百工点名','熔金隘送来新铸的铜牌，回雁驿的工册也晒干了。秦岳在悬剑峡唱名，石匠第一次听见自己的全名。他摸了摸刻刀，缓缓应了一声“到”。'],
    ['双灯归航','听潮渡和照雪关的灯影接成一线。回雁驿送来最后一封报平安的信。旧船归港，甲板上那盏冰封十年的船灯被人轻轻捧起，重新点亮。'],
    ['铜雀传书','百草津的药纸耐火，熔金隘的铜翅耐风。铜雀越过回雁驿，带回第一封没被炉火燎过的信。村口的孩子们认出了祖父的笔迹。']
  ];
  // 只在玩家确认时使用当前周名额。预览与改选均不创建经营记录。
  let dispatchQuote=null;
  const nearGates=j=>C.sides.flatMap((p,k)=>p.includes(j)?[k]:[]);
  const hallStatus=(v,j)=>C.facilities[j]+' · '+['待建','一级','二级','三级'][v.tiers[j]];
  const convoyLeft=a=>Math.max(1,(a.minutes??90)-Math.floor(a.ms/C.minute));
  function courtEntry(s){
    if(!s.clears[0])return '';
    const a=s.caravan?.active,status=a?C.gates[a.gate]+'在途':C.available(s)?'本周可派车':'本周已派车';
    return go(11,'<span>五宗经营</span><span>'+status+' ›</span>','jQuick courtEntry');
  }
  function occupied(v,j){
    const own=v.flags.filter(f=>C.sides[f.gate].includes(j)&&C.school(f)===j).map(f=>f.gate);
    // A legacy joint banner can count for at most one of the three gates.
    const old=v.flags.find(f=>f.signed===j);
    if(old&&own.length<v.counts[j])own.push(old.gate);
    return own;
  }
  function realmStatus(v,j){
    const count=v.counts[j];
    if(v.peaks[j])return '三关鼎盛';
    if(v.tiers[j]<2&&v.rank<3)return '山门升至二级、晋升执事后可争鼎盛';
    if(v.rank<3)return '晋升执事后可争鼎盛';
    if(v.tiers[j]<2)return '山门升至二级后可争鼎盛';
    return '再占 '+(3-count)+' 关即可达成三关鼎盛';
  }
  function courtHome(v,j){
    const near=nearGates(j),own=occupied(v,j),tier=v.tiers[j],points=v.points[j],goal=[2,4,8,8][tier];
    const progress=tier===3?'已满级':points>=goal?'再走一处邻关升级':'营造 '+points+'/'+goal;
    return `<section class="courtBanner${v.peaks[j]?' feast':''}">
      <small>${G.schools[j].name} · ${X.ranks[v.rank]}</small><h3>${hallStatus(v,j)}</h3>
      <small>${progress}${v.markets[j]?'　'+towns[j]+'开市':''}</small>
      ${v.stars&1<<j?btn('x-courtFeast','重温盛会 ›','',j):''}</section>
      <section class="jBox"><div class="courtLine"><h4>势力范围</h4><b>${v.counts[j]}/3 关</b></div>
      <div class="courtRoads">${near.map(k=>`<div${own.includes(k)?' class="held"':''}><strong>${C.gates[k]}</strong><small>${own.includes(k)?'已占领':'未占领'}</small></div>`).join('')}</div>
      <small>${realmStatus(v,j)}</small></section>`;
  }
  function courtTrade(s){
    if(!s.clears[0])return '<div class="jNote">首通青竹林后开放派车。</div>';
    const a=s.caravan?.active;
    if(a)return `<section class="jBox"><div class="courtLine"><b>${C.gates[a.gate]} · 在途</b>${btn('x-courtTransit',a.ms>=C.clue?'沿途线索 ›':'详情 ›','link')}</div>
      ${bar(Math.floor(a.ms/C.minute),a.minutes??90)}<small>约 ${convoyLeft(a)} 分钟后自动送达</small></section>`;
    if(C.available(s))return btn('x-courtDispatch','派遣商队','btn primary courtDispatch');
    const last=C.recent(s);
    return `<div class="jBox courtLine"><b>${C.gates[last.gate]} · 已送达</b><small>周一可再次派车</small></div>`;
  }
  function governHall(){
    const s=read(),v=C.view(s),j=v.home;
    const visit=G.schools.map((o,i)=>`<div class="courtLine">
      <span>${o.name} · ${hallStatus(v,i)}</span>${v.markets[i]?btn('x-courtService',towns[i]+' ›','link',i):'<small>营造 '+v.points[i]+'/8</small>'}
      </div>`).join('');
    return `<div class="court"><div class="jHead">${go(7,'‹ 宗门事务')}${btn('x-courtArchive','七关旧闻 ›','link')}</div>
      ${j<0?'<section class="courtBanner"><small>散修 · 五宗共建</small><h3>七关风云</h3><small>已建地标 '+v.style.filter(r=>r>=0).length+'/7</small></section>':courtHome(v,j)}
      ${courtTrade(s)}
      ${j<0?'<section class="jBox courtVisit">'+visit+'</section>':'<details class="moreInfo courtVisit" data-fold="courtVisit"><summary>各宗营造</summary>'+visit+'</details>'}
      </div>`;
  }
  function courtDispatch(choice){
    const s=read(),v=C.view(s),j=v.home;
    if(!C.available(s))return;
    const q=C.simple(s,choice);
    if(!q)return;
    const {gate,order,after,goods}=q,stamp=C.week(s);
    const code=choice??gate;
    const names=[...new Set(C.pair(order))].map(i=>G.schools[i].name).join('、');
    const lost=j<0?[]:occupied(v,j).filter(k=>!occupied(after,j).includes(k));
    const warning=lost.length?'交付后将失去'+lost.map(k=>C.gates[k]).join('、')+(v.peaks[j]&&!after.peaks[j]?'，鼎盛纪念保留':''):'';
    const choices=C.gates.map((name,k)=>action('courtPick',name,k,k===code)).join('');
    const extra=C.simple(s,7)?action('courtPick','寻访旧闻',7,code===7):'';
    popup('派遣商队',`<section class="courtQuote">
      <div class="courtBanner"><small>${choice==null?'本周推荐':code===7?'寻访旧闻':'本周去处'} · 每周限一次</small><h3>${C.gates[gate]}</h3><small>${names} · ${order.minutes??90} 分钟</small></div>
      ${q.reason?'<p class="jNote">'+q.reason+'</p>':''}
      <p>可得 ${C.manifest(goods)}</p>
      ${warning?'<p class="courtLoss">'+warning+'</p>':''}
      <details class="moreInfo"><summary>改选关口</summary><div class="courtPick">${choices}${extra}</div></details>
      <div class="actions">${btn('close','取消')}${action('courtConfirm','确认派车',code,true)}</div></section>`,'courtDispatch');
    dispatchQuote={s,stamp,code,gate,route:q.route,box:document.querySelector('#popup .courtQuote')};
  }
  function confirmDispatch(i,target){
    const q=dispatchQuote,s=read();
    if(!q||q.code!==i||!q.box.contains(target)||!document.getElementById('popup').open)return;
    dispatchQuote=null;
    const current=C.simple(s,i);
    close();
    if(q.s!==s||!current||q.gate!==current.gate||q.route!==current.route||!C.dispatch(s,i,q.stamp))
      return notify('委托已变，请重新查看');
    notify('商队已出发，抵达后自动结算');
  }
  function courtFestival(i){
    const v=C.view(read());
    if(!(v.stars&1<<i))return;
    const [name,story]=feasts[i];
    popup('三关鼎盛 · '+name,`<div class="courtBanner feast"><small>${G.schools[i].name} · ${towns[i]}</small><h3>${name}</h3><small>${nearGates(i).map(k=>C.gates[k]).join('　')}</small></div>
      <p class="courtStory">${story}</p><div class="actions">${btn('close','收卷','btn primary')}</div>`);
  }
  // Keep the stories off the initial bundle. A delayed download must never reopen a closed dialog.
  async function courtBook(travel){
    const s=read(),title=travel?'商队在途':'七关旧闻';
    if(travel&&!s.caravan?.active)return;
    if(window.YunAtlasData)return readBook();
    popup(title,'<p id="courtLoading">正在展开卷册…</p>');
    const loading=document.getElementById('courtLoading'),stillHere=()=>loading.isConnected&&document.getElementById('popup').open&&read()===s;
    try{await loadAtlas()}
    catch{
      if(stillHere())popup(title,'<p>卷册加载失败。</p>'+btn(travel?'x-courtTransit':'x-courtArchive','重试','btn primary'));
      return;
    }
    if(stillHere())readBook();
    function readBook(){
      const D=window.YunAtlasData,a=s.caravan?.active;
      if(!travel)return popup(title,courtArchive(s,D),'courtArchive');
      if(!a)return popup(title,'<p>商队已送达。</p>');
      const clue=a.ms<C.clue?'出发 30 分钟后收到线索。':'沿途线索　'+D.witness[a.gate][3];
      popup(title,`<div class="courtBanner"><small>约 ${convoyLeft(a)} 分钟后送达</small><h3>${C.gates[a.gate]}</h3>
        <small>${C.manifest(C.cargo(a))}</small></div><p class="courtStory">${clue}</p>
        <p>提前交付　${D.tales[a.borrow??a.gate].goal}</p>`);
    }
  }
  function courtArchive(s,D){
    const {ends=0,links=0,stars=0}=s.caravan||{},roster=G.Bonds.roster;
    const known=i=>!!s.bonds?.people[i];
    const count=bits=>bits.toString(2).split('1').length-1;
    function anon(str,t){
      for(const p of roster)if(!known(p.id))str=str.replaceAll(p.name,p.id===t?.i?'一位来客':p.id===t?.j?'同行之人':'驿站的客人');
      return str;
    }
    const leaf=(name,text)=>`<details class="moreInfo"><summary>${name}</summary>${text}</details>`;
    const letters=C.links.map((name,i)=>links&1<<i?leaf('来信 · '+name,'<p>'+anon(D.letters[i])+'</p>'):'').join('');
    const memories=feasts.map(([name,text],i)=>stars&1<<i?leaf('盛会 · '+name,'<p>'+text+'</p>'):'').join('');
    const chapters=D.tales.map((t,gate)=>{
      const [person,note,,sub]=D.witness[gate];
      const letter=known(person)?roster[person].name+'捎信　'+note:'驿卒捎信　'+sub;
      const stories=[];
      const ways=C.routes(gate)+(gate===6?D.oldWays.length-1:0);
      for(let route=0;route<ways;route++){
        const o={gate,route};
        if(!(ends&1<<C.index(o)))continue;
        const [name,,story]=D.way(o);
        stories.push(`<h4>${route>=6?'旧约 · ':''}${name}</h4><p>${anon(story,t)}</p>`);
      }
      return stories.length?leaf(C.gates[gate]+' · '+t.title,'<p>'+anon(t.intro,t)+'</p>'+stories.join('')+'<p class="jNote">'+letter+'</p>'):'';
    });
    return `<div class="courtBook"><p>结局 ${count(ends&0xffffff)}/24　来信 ${count(links)}/6${ends>>>24?'　旧约 '+count(ends>>>24):''}</p>
      ${!ends?'<p class="jNote">首趟商队送达后收录旧闻。</p>':''}
      ${memories}${chapters.join('')}${letters}</div>`;
  }
  let serviceId=-1;
  function courtService(s,j,courtRecipe=-1){
    const title=['剑廊 · 功法研习','义诊堂 · 丹方备草','百工坊 · 神装备料','双灯塔 · 今日海讯','铜雀坊 · 洗练估价'][j];
    if(!C.view(s).markets[j])return;
    serviceId=j;
    let details='',links='';
    if(j===0){
      details=G.schoolArts[j].map(sp=>`<div class="courtLine"><b>${sp.name}</b><span>${s.known[sp.id]?'已学 '+s.known[sp.id]+' 重':G.studyLock(s,sp)?G.rank(sp.lv)+' · '+X.ranks[sp.rank]:j===s.sect?'可研习':'拜师后研习'}</span></div>`).join('');
      links=btn('spells','研习功法 ›','link');
    }else if(j===1){
      const book=[...G.pills.slice(0,3).map((_,i)=>G.craftQuote(s,i)),...X.medicines.map((_,i)=>X.brewQuote(s,i))];
      const selected=courtRecipe<0?0:courtRecipe,q=book[selected],stock=s.paths.herbs;
      details=`<div class="courtPick">${book.map((p,i)=>action('courtRecipe',p.name,i,i===selected)).join('')}</div>炼一枚${q.name}需 ${q.herbs} 灵草，现有 ${n(stock)}，${q.herbs>stock?'缺 '+n(q.herbs-stock)+' 份':'备草充足'}。`;
      links=btn('pills','前往丹房 ›','link');
    }else if(j===2){
      const book=X.bossGear.map((_,i)=>X.bossRecipe(s,i));
      const selected=courtRecipe<0?Math.max(0,book.findIndex(r=>!r.owned&&s.lv>=r.lv)):courtRecipe;
      const {gear,core,count,ore,owned}=book[selected];
      const cost=[[gear.ore,gear.need-ore],[core,gear.cores-count],['玄铁',gear.iron-s.paths.iron]].filter(([,q])=>q>0);
      details=`<div class="courtPick">${book.map(({gear},i)=>action('courtRecipe',gear.name,i,i===selected)).join('')}</div>${gear.name} · ${owned?'已铸成':cost.length?'还缺 '+cost.map(([name,q])=>name+' ×'+n(q)).join('、'):'材料已齐'}`;
      links=btn('x-courtForge','查看配方 ›','link',selected)+btn('y-page','剑气长城 ›','link',10);
    }else if(j===3){
      const B=G.Bonds;
      details='世界首领余 '+B.worldRemaining(s)+'/'+B.worldLimit+' 次 · 今日星位 '+B.stars[B.huntId(B.bossDay(s))].name;
      links=btn('y-world','世界首领 ›','link',0)+btn('y-starHunt','七宿悬赏 ›','link',8);
    }else{
      details='现有洗髓砂 '+n(s.paths.sand)+' 份。'+(s.equip.some(Boolean)?s.equip.map((g,i)=>g?`<div class="courtLine"><b>${G.slots[i]}</b><span>不锁词条 ${X.washCost({...g,pins:[]})} · 当前 ${X.washCost(g)} 砂</span></div>`:'').join(''):'穿戴装备后可比较锁词条前后的消耗。');
      links=btn('x-forgeTab','装备淬炼 ›','link',2);
    }
    popup(title,`${details}<div class="courtLine">${links}</div>`);
  }
  function schools(){
    const a=x(),s=read(),j=s.sect;
    if(j<0)return jhead(7,'散修')+`<div class="jBox"><h4>尚未拜师</h4><p>拜入宗门后，击败精英或首领可积攒贡献。</p>${btn('sect','前往拜师','btn primary')}</div>`+courtEntry(s);
    const r=a.rank[j],next=r+1,school=G.schools[j];
    return `<div class="jHead">${btn('sect','‹ 宗门','link')}<span>贡献 ${n(a.merit[j])}</span></div>`+`<div class="jFeature"><i class="master m${j} elderFace" aria-hidden="true"></i><div><h3>${school.name} · ${X.ranks[r]}</h3>
      <p>${school.element}系 · ${school.perk}</p><small>身份加成 · 攻击与静修 +${r*3}%</small></div></div>
      ${courtEntry(s)}
      <div class="jBox"><div class="jRanks">${X.ranks.map((name,i)=>'<span class="'+(i<=r?'earned':'')+'">'+name+'</span>').join('')}</div>
      ${r===5?'<p>你已执掌宗门。</p>':bar(a.merit[j],X.rankCost[next])+`<p>晋升${X.ranks[next]}需 ${G.rank(X.rankLevel[next])}，消耗 ${X.rankCost[next]} 贡献。</p>${action('promote','晋升',0,true)}`}</div>
      <div class="jBox sectLegacy"><div class="artHeading"><h4>宗门传承</h4>${btn('spells','研习功法','link')}</div>
      ${G.schoolArts[j].filter(sp=>sp.rank).map(sp=>`<p><b>${sp.name}</b><span>${s.known[sp.id]?'已学至第 '+s.known[sp.id]+' 重':G.studyLock(s,sp)?G.rank(sp.lv)+' · '+X.ranks[sp.rank]:'已解锁'}</span></p>`).join('')}</div>
      <h4 class="jSection">捐献丹药</h4><small>每组 5 枚同种丹药，换取 10 贡献。</small>
      <div class="jChoices">${G.pills.map((p,i)=>action('donate',p.name+' ×'+n(s.pills[i]),i,false,s.pills[i]<5)).join('')}</div>
      <h4 class="jSection">功勋阁</h4>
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
      case 4:return `协战 +${percent(v.pet)}，每两回合召灵（攻击 ${percent(v.summon)}）`;
    }
  }
  const heartRank=l=>'零一二三四五六七八九十'[l]+'重';
  const heartNames=['暴击剑气','法术增威','气血反震','持续叠毒','灵宠协战'];
  const heartFields={crit:'暴击率',blade:'剑气',arts:'法术威力',hp:'气血',thorns:'反震',atk:'攻击',poison:'每层毒伤',summon:'召灵',pet:'协战'};
  const heartValue=(k,v)=>['crit','arts','hp','atk'].includes(k)?'+'+v+'%':(k==='pet'?'+':'')+percent(v);
  function heartGain(s,i,l){
    if(l>=10)return '心法已圆满';
    const growth=trainingPreview(s,'style',l,(lv,level)=>{
      const mastery=s.paths.mastery.slice();
      mastery[i]=level;
      return X.styleStats({...s,lv,paths:{...s.paths,mastery}},i);
    });
    const head=growth.lv>s.lv?G.rank(growth.lv)+'可升至'+heartRank(l+1):'升至'+heartRank(l+1);
    const gain=[];
    for(const k of Object.keys(heartFields)){
      if(growth.current[k]==null||k==='atk'&&!growth.current.atk&&l<7)continue;
      const value=growth.line(v=>v[k],n=>heartValue(k,n));
      if(value!==heartValue(k,growth.current[k]))gain.push('<span>'+heartFields[k]+' '+value+'</span>');
    }
    return head+(growth.split?' · 当前 → 突破同重 → 再精进<br>':' · ')+gain.join('，');
  }
  function heartSet(s,i,l){
    const counts=X.setCounts(s.equip),z=counts.indexOf(4);
    if(z>=0){
      const name=X.sets[z][0],need=X.schoolsBySet[z],gift=X.setGift(z).split(' · ').pop();
      const live=X.resonantSet(s)===z;
      if(live&&need!==i)return '切换将失去'+name+'共鸣 · '+gift;
      if(need!==i)return name+'四件需运转六重'+X.styles[need][0]+'才能共鸣';
      const status=live?'已共鸣':l>=6?'运转后共鸣':s.paths.style===i?'六重可共鸣':'运转六重可共鸣';
      return name+'四件 · '+status+' · '+gift;
    }
    const pieces=counts.map((k,j)=>k&&X.schoolsBySet[j]===i?X.sets[j][0]+' '+k+'/4':'').filter(Boolean);
    if(pieces.length)return pieces.join('、')+' · 集齐四件并运转六重心法可共鸣';
    return s.equip.some(G.divine)?'神装不参与四件共鸣':'';
  }
  function heartPanel(open,preview=-1){
    const s=read(),a=s.paths,id=a.style;
    if(s.sect<0)return `<section class="heartPanel"><button class="heartHead" data-a="sect"><strong>主修心法</strong><span>先去拜师 ›</span></button></section>`;
    const active=id<0?'尚未运转':X.styles[id][0]+' · '+X.styles[id][1]+' '+heartRank(a.mastery[id]);
    const head=`<button data-a="heartToggle" aria-expanded="${open}" class="heartHead">
      <strong>主修心法</strong><span>${active}</span><b>${open?'收起 ▴':id<0?'选择 ▾':'更换 ▾'}</b></button>`;
    if(!open)return `<section class="heartPanel">${head}</section>`;
    const i=X.styles[preview]?preview:Math.max(0,id),[name,move]=X.styles[i],l=a.mastery[i],on=id===i;
    const cost=X.learnCost(l),capped=l>=R.limit(s.lv).style,poor=a.wisdom<cost;
    const cards=X.styles.map(([label],j)=>`<button data-a="heartPreview" data-id="${j}" aria-pressed="${i===j}"${j===id?' aria-current="true"':''}>
      ${tile([0,4,2,5,3][j])}<b>${label}</b><small>${heartNames[j]}</small></button>`).join('');
    const resonance=heartSet(s,i,l),pet=i===4&&a.companion<0;
    const study=l>=10?'已圆满':capped?'本境已满':'精进 · '+n(cost)+' 心得';
    return `<section class="heartPanel">${head}
      <div class="heartCards" role="group" aria-label="预览心法">${cards}</div>
      <div class="heartDetail" aria-live="polite">
        <div class="heartTitle"><strong>${name} · ${move} ${heartRank(l)}</strong><span>${on?'运转中':'仅预览'}</span></div>
        <div>${styleText(s,i)}。</div>
        ${pet?'<div class="heartWarn">灵宠未出战，协战无加成，仍可召灵。</div>':''}
        <div class="heartGain">${heartGain(s,i,l)}</div>
        ${resonance?'<div class="heartSet">'+resonance+'</div>':''}
        <div class="heartInsight">${l>=8?'已领悟':'八重领悟'} · ${X.insight[i]}</div>
      </div>
      <div class="heartBalance">心得 ${n(a.wisdom)}${poor&&!capped?'<span class="heartWarn">还差 '+n(cost-a.wisdom)+' 心得</span>':on?'':'<span>精进不会切换主修</span>'}</div>
      <div class="heartActions">${action('style',on?'运转中':'免费运转',i,!on,on)}${action('study',study,i,false,capped||poor)}</div>
    </section>`;
  }
  function prize(f){
    const r=X.towerReward(f);
    return strip(['灵石',r.stones],['心得',r.wisdom],['玄铁',r.iron],['洗髓砂',r.sand]);
  }
  function tower(){
    const a=x(),s=read(),f=a.floor+1;
    const heading=jhead(8,'已过 '+a.floor+' / 81 层')+bar(a.floor,81);
    if(f>81){
      const b=s.bonds,book=b?.towerBook,m=b?.raid,wall=b?.wall?.report;
      const pending=wall&&!wall.seen;
      const floors=G.Bonds.formationInfo(s);
      const records=floors.map((v,i)=>v.best||(book?.flawless&(1<<i))?
        '<p>'+v.name+' · 最快 '+(v.best?v.best+' 轮':'—')+
        ((book?.flawless&(1<<i))?' · 全员无伤亡达成':'')+'</p>':'').join('');
      const allies=G.Bonds.roster.filter(r=>book?.allies&(1<<r.id)).length;
      const team=b?.party.map(i=>G.Bonds.roster[i].name).join('、')||'尚未组队';
      return heading+'<div class="jFeature">'+tile(2)+info('登临绝顶 · 每周变阵','周一零点轮换 · 可反复挑战')+'</div>'+
        row(tile(6),'并肩道友 · '+allies+' / 20',team,btn('y-towerTeam','调整队伍','btn smallbtn'))+
        (m?btn('y-returnFight','返回'+G.Bonds.nameOf(m)+(m.status?'战报':'战斗'),'btn primary'):
          pending?btn('y-page','返回剑气长城','btn primary',10):'')+
        floors.map((v,i)=>'<div class="jBox"><h4>第 '+v.floor+' 层 · '+v.name+'　限 '+v.cap+' 轮</h4>'+
          '<p class="jNote">'+v.hint+'</p><p>本周 '+(v.turns?v.turns+' 轮':'未通关')+'</p>'+
          btn('y-formation',v.turns?'再战':'入阵','btn smallbtn primary',i,!!m||pending)+'</div>').join('')+
        (records?'<details class="bossIntro"><summary>历史战绩</summary>'+records+'</details>':'')+
        btn('collection','称号与洞府景致 ›','link');
    }
    const m=X.guardian(f),[name,text]=G.monsterSkills[m.id];
    return heading+`<div class="towerCover">${beast(m.id)}<div><small>通天塔　·　第 ${f} 层</small><h3>${G.beasts[m.id]}</h3><p>${X.towerMods[(f-1)%4]}</p></div></div>
      <details class="bossIntro"><summary>守关者详情</summary>
        ${strip(['气血',m.hp],['攻击',m.atk],['防御',m.def])}
        <div class="jBox"><h4>${name}</h4><p>每三回合发动，${text}。</p></div>
      </details>
      <h4 class="jSection">首通奖励</h4>${prize(f)}
      <div class="actions">${s.run?btn('adventure','查看当前战斗','btn primary'):s.clears[0]?action('tower','挑战第 '+f+' 层',0,true):btn('zones','先通关青竹林','btn primary')}</div>`;
  }
  function result(r){
    const f=r.tower,win=r.status==='win';
    return panel(win?'登塔成功':r.status==='leave'?'已退出通天塔':'守关失利',`<div class="summary"><span class="rim">${beast(X.guardian(f).id)}</span>
      <h4>通天塔 · 第 ${f} 层</h4><p>${win?f===81?'登临绝顶，奖励已入账。':'首通奖励已入账。':'保留当前层数，整备后可继续挑战。'}</p></div>
      ${win?prize(f):''}<div class="actions">${btn('worldmap','返回秘境') }${go(8,'通天塔','btn')}${win&&f===81?'':action('tower',win?'挑战下层':'重新挑战',0,true)}</div>`,'outcome');
  }
  function render(){
    const [title,,renderPage,topic]=views[page];
    return panel(title,renderPage(),'journey',page===5&&forgeTab===1?'relic':topic);
  }
  function jump(id,tab=2,recipe=-1){
    receipt=lastRoll=modOrder=null;
    farmFocus=id===1&&[0,3].includes(tab)?tab:-1;
    if(id===6)return openView('spells','heart');
    // The relic guide and 百日问道 use 4 for casting and 5 for inscriptions.
    page=id===4?5:id;
    if(!views[page]?.[2])page=0;
    dispatchQuote=null;
    if(page===2)chosen=arguments.length>1&&x().pets[tab]?.wild?tab:-1;
    if(page===3){
      bookTab=0;bagOrigin=false;sourcePick=0;
      const ready=X.readyTreasure(read());
      const active=x().artifact;
      artPick=tab===-1&&ready>=0?ready:active>=0?active:ready>=0?ready:
        x().artOwned.some(Boolean)?x().artOwned.indexOf(true):closestQuest(read());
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
    const inferno=tier===3&&G.isBoss(b)&&G.inferno?.[z];
    const m=G.foe(b),[name,desc]=G.moveFor(b),unit=G.nodeType(z,w);
    const timing=G.isBoss(b)?'从第 2 回合起，每四回合':G.elite(z,w)?'每三回合':'首回合及之后每三回合';
    popup('妖兽图鉴',`<div class="summary"><span class="rim">${beast(m.id)}</span>
      <h4>${G.beasts[m.id]} · ${unit}</h4><p>${G.zones[z].name} · ${G.tiers[tier].name} · 第 ${w+1} 关</p></div>
      ${strip(['气血',m.hp],['攻击',m.atk],['防御',m.def])}
      <div class="desc"><strong>${name}</strong>${timing}施放，${desc}。</div>
      ${G.isBoss(b)?`<div class="desc"><strong>${G.tactics[z][0]}</strong>每四回合施放，${G.tactics[z][1]}。</div>
      <div class="desc"><strong>狂暴</strong>气血降至一半时，攻击提高 ${G.rageBonus(z)}%，持续至战斗结束。定身可阻止当回合出招。</div>`:''}
      ${inferno?`<div class="desc"><strong>炼狱 · ${inferno[0]}</strong>${inferno[1]}</div>`:''}
      ${tier&&G.elite(z,w)?'<div class="desc"><strong>随机特性</strong>入场时随机获得 '+G.mutations.map(m=>m[0]).join('、')+' 中的一种。上方属性为基础值。</div>':''}
      ${X.pets.some(p=>p.mob===m.id&&p.z===z)?'<p class="jade">可结契 · 首次击败必得灵卵。</p>':''}
      <div class="actions">${btn('mode','返回路线','btn primary',z*4+tier)}</div>`);
  }
  function handle(key,i,target){
    const s=read(),a=x();
    if(key==='more'){
      more=!more;
      try{localStorage.setItem(preferenceKey,more?'1':'0')}catch{}
      return;
    }
    if(key==='kiln')return jump(1,3);
    if(key==='returnPet'){page=2;return openView('journey')}
    if(key==='go'&&i===3&&target?.closest('.jQuick'))return jump(3,-1);
    if(key==='go'&&i===1&&target?.closest('.alchemy'))return jump(1,target.classList.contains('danField')?0:3);
    if(key==='go')return jump(i);
    if(page===11){
      if(key==='courtDispatch')return courtDispatch();
      if(key==='courtPick')return courtDispatch(i);
      if(key==='courtConfirm')return confirmDispatch(i,target);
      if(key==='courtArchive'||key==='courtTransit')return courtBook(key==='courtTransit');
      if(key==='courtFeast')return courtFestival(i);
      if(key==='courtService')return courtService(s,i);
      if(key==='courtRecipe')return courtService(s,serviceId,i);
      if(key==='courtForge')return jump(4,1,i);
    }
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
    if(key==='slot'){receipt=null;slot=i;return}
    if(key==='zoneSelect'){receipt=null;forgeZone=i;return}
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
    if(key==='compare'&&a.hatch){chosen=a.hatch.id;return compare()}
    if(key==='petWash'||key==='petAgain'){
      const again=key==='petAgain',before=a.hatch,dialog=document.getElementById('popup');
      if(page!==2||chosen!==i||X.petWashCost(a,i)===null)return;
      if(again?(!dialog.open||dialog.dataset.page!=='pickPet'||before?.id!==i||before.rare):(dialog.open||before))return;
      // Never silently switch a button priced in eggs to spending cores.
      if(String(X.petWashCost(a,i))!==target?.dataset.cost){
        if(again)compare();
        return notify('材料已变化，请核对本次消耗');
      }
      const msg=X.act(s,key,i);
      if(a.hatch===before)return notify(msg);
      compare(true);
      return visual?.(key,i,msg);
    }
    if(key==='adopt'||key==='discardRare'){
      const h=a.hatch,dialog=document.getElementById('popup'),confirm=key==='discardRare';
      if(!h||!dialog.open||dialog.dataset.page!==(confirm?'discardRare':'pickPet')||!(i===0||i===1))return;
      if(a.fruit>=1e12)return notify('灵果已满，请先使用灵果');
      const old=a.pets[h.id],losesRare=i?old.rare&&!h.rare:h.rare&&!old.rare;
      if(losesRare&&!confirm){
        const rare=i?old:h;
        return popup('放弃变异灵宠？',`<div class="desc"><strong>${petName(h.id)} · ${i?'原灵宠':'新灵宠'}</strong>${traits(rare)}</div>
          <p>放归后只保留普通灵宠，无法找回这只变异灵宠。</p>
          <div class="actions">${action('compare','返回对比',0,true)}${action('discardRare','确认放归变异',i)}</div>`,'discardRare');
      }
      if(confirm&&!losesRare)return;
      key='adopt';
    }
    if(key==='bossRecipe'&&X.bossGear[i])return jump(5,1,i);
    if(key==='forgeTab')return jump(5,i);
    if(key==='setForge'){forgeZone=i;return jump(5,0)}
    if(key==='furnace'){bagOrigin=true;return jumpBook(3,a.artifact)}
    if(key==='bookTab')return jumpBook(i);
    if(key==='findArt')return jumpBook(0,i);
    if(key==='sourceOf'){sourcePick=i;return jumpBook(2)}
    if(key==='source'){sourcePick=i;return}
    if(key==='askHeart')return askHeart(i);
    if(key==='inquire')return answerHeart(i);
    if(key==='askAwaken')return askAwaken(i);
    if(key==='showShape')return showShape(i);
    if(key==='relicOK')return confirmOrderBook();
    if(key==='configure')return configure();
    if(['ruleMode','ruleBit','ruleFlag','ruleNext'].includes(key))return order?.edit?.(key,i);
    if(key==='previewBag')return previewBag();
    if(key==='takeHeld')return furnaceAction('take');
    if(key==='teachAsk')return teachAsk();
    if(key==='warLog')return warLog();
    if(key==='studyAsk'||key==='warAsk')return askStudy(i,key==='warAsk');
    if(key==='shape'||key==='awaken')return; // Paid actions require the confirmation above.
    if(key==='previewArt'){if(X.treasures[i])artPick=i;target?.closest('details')?.removeAttribute('open');return}
    if(key==='consumeGear')return consumeGear();
    if(key==='tune'){targetId=i;return jump(5)}
    if(key==='attune')return askAttune(i);
    if(key==='confirmAttune')return confirmAttune(i);
    if(key==='askWash'||key==='askForge'){
      const g=loadTarget();if(!g)return notify('装备已移出行囊');
      const wash=key==='askWash';
      const losesSpeed=g.mods.some(([k],j)=>k==='speed'&&(!wash||!g.pins?.includes(j)));
      modOrder={g,key:wash?'wash':'reforge'};
      return popup(wash?'确认洗练':'确认重铸',`<p>${G.itemName(g)} · ${wash?'消耗 '+X.washCost(g)+' 份洗髓砂，未锁定的词条将重新抽取。':'消耗 '+10*(1+g.q)+' 玄铁与 '+200*(1+g.q)+' 灵石，品质升一档，原词条全部重置。'}</p>
        ${losesSpeed?'<p class="red">本次操作会移除旧版「聚气」词条，之后无法再洗出。</p>':''}
        <div class="actions">${btn('close','取消')}${action(modOrder.key,'确认',0,true)}</div>`,'modifyGear');
    }
    if(key==='wash'||key==='reforge'){
      const order=modOrder,dialog=document.getElementById('popup');
      modOrder=null;
      if(!dialog.open||dialog.dataset.page!=='modifyGear'||order?.key!==key||order.g!==loadTarget())return;
      return settleWorkshop(key,i);
    }
    if(['pin','inscribe','smith'].includes(key))return settleWorkshop(key,i);
    const msg=key==='confirmFood'?X.devour(s,foodIds):X.act(s,key,i);
    G.clampLife(s);close();
    visual?.(key,i,msg);
    if(key==='hatch'&&a.hatch)return compare();
    notify(msg);
  }
  return {render,alert,jump,autoEntry,heldEntry,warNote,artStatus,handle,refreshAttune,quick,notices,setInfo,result,bossItems,buddyPic,petName,trainingLink,tabs,heartPanel,inForge:()=>page===5,reset(){receipt=lastRoll=modOrder=order=sale=sectOrder=attuneOrder=dispatchQuote=null;bagOrigin=false;page=0;artPick=-1;chosen=-1;forgeZone=-1;targetId=0}};
};
