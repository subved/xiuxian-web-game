/* 丹房 · 配方、火候、服用与自动炼丹。数值和结算由 world / paths 统一提供。 */
'use strict';
window.YunAlchemy=function({G,gateUI,safeGateAction,read,tab,tabs,btn,chip,panel,n,put,duration,total,paceHint,notify,popup,close,confirming,reward,visual,active,prepare,flush,promote,cultivate,fxPrefs}){
  const X=G.X,$=id=>document.getElementById(id);
  const labels=['基础丹药','进阶灵丹','自动炼丹','药效管理'];
  const grades=X.grades,choices=X.medicines.map(()=>-1);
  const names=[...G.pills.map(p=>p.name),...X.medicines.map(p=>p[0])];
  const colors=['#cf7b32','#ae3d2c','#288072','#6851a4','#bc8524','#437396','#a84271','#39705b'];
  const pill=i=>`<span aria-hidden="true" class="danOrb" style="--dan:${colors[i]}"></span>`;
  const rateLink=()=>`<button class="paceLink" data-a="rates"><span id="pillHint">${paceHint(G.forecast(read()))}</span><b>修速明细 ›</b></button>`;
  const tips='<div class="doseTip">长按连服</div>';
  let pending=null,gateOrder=null,hold=null,swallow=false;
  // A receipt belongs to the open character and recipe, never the saved game.
  const batches=new WeakMap();
  function motion(){
    const prefs=fxPrefs?.();
    return !document.hidden&&!read().reduced&&!prefs?.reduced&&!prefs?.eco;
  }
  function render(){
    const s=read(),a=s.paths;
    return panel('丹房',`<div class="jHead">${btn('journey','‹ 万象','link')}<span>共 <b id="danCount">${n(total())}</b> 枚</span>
      ${btn('x-go','灵草 '+n(a.herbs)+' ›','link danField',1)}${chip(s.stones)}</div>
      ${tabs('pillTab',labels,tab())}
      ${[basic,advanced,automatic,effects][tab()]()}`,'alchemy','alchemy');
  }
  function stock(i){
    const s=read();
    if(i<3)return {count:s.pills[i],id:i};
    const k=i-3,items=s.paths.medicine.slice(k*3,k*3+3);
    const grade=choices[k]===-1?[2,1,0].find(g=>items[g]>0):choices[k];
    return {count:items[0]+items[1]+items[2],grade,items,id:k*3+(grade??0)};
  }
  const held=i=>read().paths.pausedPills?.[i]||0;
  function replaced(i){
    const group=X.pillGroup(i);
    if(!group)return '';
    const prev=X.activePill(read(),group);
    return prev!==i&&prev>=0?names[prev]:'';
  }
  function status(i){
    const s=read(),a=s.paths;
    if(held(i))return '已暂停 · '+duration(held(i));
    const left=(i<3?s.buffs[i]:a.effects[i-3])-s.clock;
    if(left<=0){
      if((i===0||i===2||i===3)&&G.practiceStop(s))return '修为已足';
      if(i===0)return s.pills[0]?'可服用':'暂无库存';
      if(replaced(i)&&available(i))return '换用将暂停'+replaced(i)+'，保留剩余时长';
      return '未生效';
    }
    if(i===0)return '调息中 · '+duration(left)+(s.queuedPills?' · 待服 '+s.queuedPills+' 枚':'');
    if(i===2&&a.effects[0]>s.clock)return '等待凝元丹结束 · 保留 '+duration(left);
    return '生效中 · '+duration(left);
  }
  function available(i){
    const s=read(),v=stock(i);
    if(i<3)return v.count>0&&(i===1||!G.practiceStop(s))&&!(i===0&&s.queuedPills>=G.doseLimit);
    return !!v.items[v.grade]&&!X.medicineStop(s,i-3);
  }
  function doseLabel(i){
    const s=read(),v=stock(i);
    if((i===0||i===2||i===3)&&G.practiceStop(s))return '修为已足';
    if(i===0&&s.queuedPills>=G.doseLimit)return '已排满';
    if(i===0&&s.buffs[0]>s.clock)return '续服';
    if(i>=3&&v.grade==null)return '暂无灵丹';
    if(replaced(i)&&available(i))return i<3?'换用':'换'+grades[v.grade];
    return i<3?'服用':'服'+grades[v.grade];
  }
  function doseButton(i){
    if(held(i))return `<button data-a="resumeDan" data-id="${i}" class="btn smallbtn doseBtn danResume" aria-label="恢复${names[i]}，不消耗丹药">恢复</button>`;
    const v=stock(i);
    return `<button class="btn smallbtn primary doseBtn" data-dose="${i}" data-a="${i<3?'use':'x-drink'}" data-id="${v.id}" aria-label="${names[i]} · ${doseLabel(i)}" ${available(i)?'':'disabled'}>${doseLabel(i)}</button>`;
  }
  function queued(){
    const q=read().queuedPills;
    return q?btn('takeBack','取回待服的 '+q+' 枚','link takeBack'):'';
  }
  function gradeLine(i,v){
    const k=i-3;
    return `<div class="gradeLine" role="group" aria-label="${names[i]}服用品质，再点取消指定">`+v.items.map((count,g)=>
      `<button data-a="danGrade" data-id="${k*3+g}" aria-pressed="${choices[k]===g}">${grades[g]} <b id="grade-${k}-${g}">${n(count)}</b></button>`).join(' · ')+'</div>';
  }
  function materials(q){
    const s=read();
    return [['灵草',s.paths.herbs,q.herbs],['灵石',s.stones,q.stones],['玄铁',s.paths.iron,q.iron],
      ['灵果',s.paths.fruit,q.fruit],['心得',s.paths.wisdom,q.wisdom]].filter(row=>row[2]);
  }
  function recipe(i){
    const s=read(),basic=i<3,k=basic?i:i-3,v=stock(i);
    const book=basic?G.pills[k]:X.medicines[k];
    const quote=basic?G.craftQuote:X.brewQuote,q=quote(s,k),batch=quote(s,k,X.brewBatch);
    const lock=basic?'':s.lv<book[2]?G.rank(book[2])+'解锁':!s.paths.build[3]?'未建丹炉':'';
    const cost=materials(q).map(([t,own,need])=>own>=need?t+' '+n(need):`<b class="red">${t} ${n(need)}（缺${n(need-own)}）</b>`).join(' · ');
    const desc=i===0?'即时修为 +<span id="instantGain">'+n(G.instant(s,book.seconds))+'</span> · 调息 5 分钟':
      basic?book.desc:book[1];
    const group=X.pillGroup(i);
    const tag=group?`<span class="danKind ${group===X.pillGroups[0]?'attack':'defense'}">${group.name}</span>`:'';
    return `<section class="danRecipe">
      <div class="danTitle">${pill(i)}<div><h4>${names[i]} <small>× <span id="danStock-${i}">${n(v.count)}</span></small>${tag}</h4>
        <p>${desc}</p></div></div>
      ${basic?'':`<details class="moreInfo" data-fold="grade-${i}"><summary>服用品级 · ${choices[k]===-1?'优先极品':grades[choices[k]]}</summary>${gradeLine(i,v)}</details>`}
      <div class="danCost">每炉需${cost}</div>
      <div class="danStatus"><span id="danStatus-${i}">${status(i)}</span>${i===0?queued():''}</div>
      <div class="danActions">${btn(basic?'craft':'x-brew',lock||'炼一炉','btn smallbtn',k,!q.ready)}
        ${lock?'':btn(basic?'askCraft':'x-askBrew','连炼'+X.brewBatch+'炉','btn smallbtn',k,!batch.ready)}${doseButton(i)}</div>
      ${batches.get(s)?.[i]||''}
    </section>`;
  }
  function activeNames(){
    const s=read(),a=s.paths;
    const practice=a.effects[0]>s.clock?3:s.buffs[2]>s.clock?2:-1;
    return [...X.pillGroups.map(group=>X.activePill(s,group)),practice].map((id,i)=>
      ['攻','守','修'][i]+' · '+(id<0?'—':names[id])).join('　');
  }
  function basic(){
    return (gateUI?.recipe()||'')+`<button id="danActive" data-a="pillTab" data-id="3" aria-label="当前药效，点开管理">${activeNames()}</button>
      <div class="danNotice"><span>基础丹必成 · 无需丹炉</span>${btn('x-go','去灵田 ›','link danField',1)}</div>`+
      tips+`<div class="danGrid">${[0,1,2].map(recipe).join('')}</div>`+rateLink();
  }
  function kiln(){
    const a=read().paths,level=a.build[3];
    return `<div class="danNotice"><span>${level?'丹炉 '+level+' 级':'进阶与自动炼丹需要丹炉'}</span>${btn('x-go',level?'洞府经营 ›':'前往建造 ›','link',1)}</div>`;
  }
  function furnace(){
    const s=read(),a=s.paths,{tier,bonus,start,next}=X.alchemyRank(s),fire=a.fire||0;
    const {chance,quality}=X.brewOdds(s);
    const desc=['按原方投料','灵草多用五成，成丹必为上品','降低成功率，提高极品率'][fire];
    return `<div class="danMaster"><i class="treasure s1" aria-hidden="true"></i><div>
      <div class="danLevel"><strong>丹道${'一二三四五'[tier]}阶</strong><span>${next?'再炼成 '+n(next-s.crafted)+' 枚升阶':'已圆满 · 共成丹 '+n(s.crafted)+' 枚'}</span></div>
      <div class="jMeter"><i style="width:${next?100*(s.crafted-start)/(next-start):100}%"></i></div>
      <div class="danLevel"><small>常、武火极品率 +${bonus}%</small>${a.build[3]?btn('x-go','丹炉 '+a.build[3]+' 级 ›','link',1):''}</div></div></div>
      ${a.build[3]?'':kiln()}
      <details class="moreInfo" data-fold="heat"><summary>${X.fires[fire]} · 成功率 ${chance}% · 失败耗材</summary>
      <div class="danHeat">
        <div class="danOptions" role="group" aria-label="进阶灵丹火候">${X.fires.map((name,id)=>`<button data-a="x-fire" data-id="${id}" aria-pressed="${fire===id}">${name}</button>`).join('')}</div>
        <p>${desc} · 开炉失败会损耗材料</p>
        ${a.build[3]?`<div class="danOdds"><b>成功率 ${chance}%</b><span>成丹后</span>${grades.map((t,i)=>t+' '+quality[i]+'%').join(' · ')}</div>`:''}
      </div></details>`;
  }
  function advanced(){
    const a=read().paths;
    return furnace()+`<div class="danMaterials">玄铁 ${n(a.iron)} · 灵果 ${n(a.fruit)} · 心得 ${n(a.wisdom)}</div>

      <div class="danGrid">${X.medicines.map((_,i)=>recipe(i+3)).join('')}</div>`;
  }
  function setting(label,action,values,current,unit,zero){
    return `<div class="danSetting"><strong>${label}</strong><div class="danOptions" role="group" aria-label="${label}">${values.map((v,i)=>
      `<button data-a="x-${action}" data-id="${i}" aria-pressed="${v===(current||0)}">${v?v+unit:zero}</button>`).join('')}</div></div>`;
  }
  function automatic(){
    const s=read(),a=s.paths,level=a.build[3],on=level&&a.autoPill>=0;
    const capacity=X.furnaceCapacity(level),upgrade=X.nextFurnaceLevel(level),harvest=a.crop?0:X.yields(a)[0];
    const next=X.autoYield(s,a.herbs+harvest);
    const status=!level?'尚未建造':!on?'已停炉':a.pillTarget&&a.pillTarget<=s.pills[a.autoPill]?'库存已足':!next?'等待灵草':'炼制中';
    return kiln()+`<div class="jBox kilnPanel">
      <div class="craftPreview"><i class="treasure s1" aria-hidden="true"></i><div class="jInfo"><strong>${on?names[a.autoPill]:'自动炼丹'}</strong>
        <small>每枚 ${X.basicHerbs} 株灵草 · 不耗灵石</small></div><strong>${status}</strong></div>
      ${level?`<div class="supplies"><span>每 ${X.harvestMinutes} 分钟最多 <b>${capacity}</b> 枚</span>${on?`<span>下次预计 <b>${next}</b> 枚</span><span>距收成 <b id="harvestClock">${duration(X.harvestIn(a))}</b></span>`:''}</div>`:''}
      <p class="danGuide">${upgrade?upgrade+' 级每次最多 '+X.furnaceCapacity(upgrade)+' 枚。':'已达最高档。'}</p>
      <div class="kilnOptions" role="group" aria-label="选择自动丹方">${G.pills.map((p,i)=>
        `<button data-a="x-autoBrew" data-id="${i+1}" aria-pressed="${a.autoPill===i}" ${level?'':'disabled'}>
        ${pill(i)}<strong>${p.name}</strong><small>持有 ${n(s.pills[i])} 枚</small></button>`).join('')}</div>
      <details class="moreInfo" data-fold="kiln"><summary>留草 ${a.herbReserve||0} 株 · 库存${a.pillTarget?'补至 '+a.pillTarget+' 枚':'不限'}</summary>
      ${setting('至少保留灵草','herbReserve',X.reserves,a.herbReserve,'株','不留')}
      ${setting('成丹库存补至','pillTarget',X.targets,a.pillTarget,'枚','不限')}</details>
      <div class="actions">${btn('x-autoBrew','停炉','btn smallbtn',0,!on)}</div>
      </div><p class="danGuide">选方即开炉 · 离线可炼</p>`;
  }
  function effectRow(i){
    const v=stock(i),battle=X.battlePills[i];
    const info=battle?`<small class="danStat">${X.pillBonus(i)}</small>`:'';
    return `<div class="pillEffect" data-pill="${i}" data-state="${rowState(i)}">${pill(i)}
      <div><strong>${names[i]}</strong><small> × <span id="danStock-${i}">${n(v.count)}</span></small>${info}
        <div id="effect-info-${i}">${status(i)}</div>${i===0?queued():''}</div>${doseButton(i)}</div>`;
  }
  function rowState(i){
    const group=X.pillGroup(i);
    return !group?'':held(i)?'paused':X.activePill(read(),group)===i?'active':'';
  }
  function effects(){
    const battle=X.pillGroups.map(({name,ids})=>
      `<section class="danGroup"><h4>${name}<small>${ids.length===3?'三选一':'二选一'}</small></h4>
        <div class="effectList">${ids.map(effectRow).join('')}</div></section>`).join('');
    return `<p class="danGuide">换药暂停同类药效 · 免费恢复</p>
      ${battle}<section class="danGroup"><h4>修炼丹</h4>
      <div class="effectList">${[0,2,3].map(effectRow).join('')}</div></section>`+tips+rateLink();
  }

  function quoteBatch(i){
    const s=read(),basic=i<3,count=X.brewBatch;
    const q=basic?G.craftQuote(s,i,count):X.brewQuote(s,i-3,count);
    if(!q?.ready)return notify('丹方材料不足');
    pending={i,fire:s.paths.fire||0};
    const rules=basic?'基础丹必成。':`${X.fires[pending.fire]} · 每炉成功率 ${X.brewOdds(s).chance}%，各炉独立判定。失败也消耗该炉材料。`;
    popup('连炼'+count+'炉 · '+q.name,`<p>${rules}</p>
      <div class="jBox"><h4>本次合计消耗</h4>${materials(q).map(([name,v,c])=>'<p>'+name+' ×'+n(c)+' · 余 '+n(v-c)+'</p>').join('')}</div>
      <div class="actions">${btn('close','取消')}${btn(basic?'craftTen':'x-brewTen','确认开炉','btn primary',basic?i:i-3)}</div>`,'danBatch');
  }
  function showBatch(i,before,q){
    const s=read(),after=stock(i),made=after.count-before.count,failed=X.brewBatch-made;
    // Group by actual inventory deltas. These are totals, not the order of rolls.
    const counts=after.items?.map((v,g)=>v-before.items[g]);
    const groups=counts?counts.map((v,g)=>[grades[g],v,'g'+g]):[['基础丹',made,'base']];
    const beads=[...groups,['失败',failed,'lost']].map(([,count,kind])=>
      ('<i class="'+kind+'">'+(kind==='lost'?'×':'')+'</i>').repeat(count)).join('');
    const details=counts?groups.map(([name,count,kind])=>'<span class="'+kind+'">'+name+' '+count+'</span>').join(''):'';
    const loss=!failed?'':materials(q).map(([name,,cost])=>name+' −'+n(cost*failed/X.brewBatch)).join(' · ');
    const title='成丹 '+made+' 枚 · 失败 '+failed+' 炉';
    const html=`<div class="danReceipt${!made?' burnt':''}" id="danReceipt-${i}" role="status">
      <div class="danTotals"><span>上次十炉</span><b>${title}</b></div>
      <div class="danBeads" aria-hidden="true">${beads}</div>
      ${details?'<div class="danGrades">'+details+'</div>':''}
      ${loss?'<small>失败损耗　'+loss+'</small>':''}</div>`;
    if(!batches.has(s))batches.set(s,[]);
    batches.get(s)[i]=html;
    cultivate?.(made?{cue:'bubbles',volume:.4,second:counts?.[2]?'dew':undefined,delay:.21}:{cue:'miss'});
    // The game redraws the sheet at the end of this click. Animate just this
    // insertion, not later refreshes from passive harvest or combat.
    Promise.resolve().then(()=>{
      if(!active()||s!==read())return;
      const receipt=$('danReceipt-'+i);
      if(!receipt)return;
      if(motion())receipt.classList.add('danFresh');
      if(receipt.getBoundingClientRect().bottom>$('sheet').getBoundingClientRect().bottom)
        notify('成丹 '+made+(counts?.[2]?' · 极品 '+counts[2]:'')+' · 失败 '+failed,'danBrief');
    });
  }
  function make(i,ten){
    const s=read(),count=ten?X.brewBatch:1;
    if(ten){
      const order=pending;pending=null;
      if(!confirming()||order?.i!==i||order.fire!==(s.paths.fire||0))return notify('请重新选择丹方');
      close();
    }
    const before=ten?stock(i):null;
    if(i<3){
      const error=G.craft(s,i,count);
      if(error)return notify(error);
      if(ten){
        G.log(s,'炼成'+names[i]+' ×'+count+'。','jade');
        return showBatch(i,before);
      }
      reward(i);
      notify('炼成'+names[i]+' ×'+count);
    }else{
      const q=ten?X.brewQuote(s,i-3,count):null;
      const message=X.act(s,ten?'brewTen':'brew',i-3);
      if(ten){
        if(!q?.ready)return notify(message);
        G.log(s,names[i]+' · '+X.fires[s.paths.fire||0]+'十炉 · '+message,'jade');
        return showBatch(i,before,q);
      }
      visual('brew',i-3,message);notify(message);
    }
  }
  function take(i,many=false){
    const s=read(),v=stock(i);
    if(!available(i))return '已停止服用';
    if(i>=3)return X.drink(s,v.id);
    if(i===0&&s.buffs[0]>s.clock)return G.reserveDose(s);
    return G.consume(s,i,many);
  }
  function once(i){
    const s=read(),v=stock(i),queued=i===0&&s.buffs[0]>s.clock;
    const prior=replaced(i),error=take(i);
    if(error)return notify(error);
    if(i===0&&queued)return notify('待续服 '+s.queuedPills+' 枚聚灵丹，每 5 分钟一枚');
    if(i===2&&s.paths.effects[0]>s.clock)return notify('清心丹已保留，凝元丹结束后生效');
    const message=i<3?'服用'+names[i]:names[i]+'生效，时长 +'+(v.grade+1)*10+' 分钟';
    if(i>=3)visual('drink',v.id,message);
    notify(message+(prior?' · '+prior+'已暂停':''));
  }
  function handle(action,id,target){
    switch(action){
      case 'gateBrewAsk':{
        if(!active()||tab()!==0||$('popup').open||!$('sheet').contains(target))break;
        const owner=read(),q=G.gateInfo(owner);
        if(q?.to!==id||q.brewReason)break;
        gateUI.brewQuote(q);
        gateOrder={owner,q,button:$('popup').querySelector('[data-a="gateBrew"]')};
        break;
      }
      case 'gateBrew':{
        const dlg=$('popup'),order=gateOrder;
        if(!order||order.owner!==read()||order.button!==target||order.q.to!==id||
          !dlg.open||dlg.dataset.page!=='gateBrewConfirm'||!dlg.contains(target))break;
        gateOrder=null;
        const error=safeGateAction(()=>G.brewGate(order.owner,id));
        close();
        if(error){notify(error);break}
        cultivate?.({cue:'bubbles',second:'dew',delay:.21});
        notify('炼成'+order.q.pill+' ×1 · 在九境图中选择服丹突破');
        break;
      }
      case 'craft':make(id,false);break;
      case 'askCraft':quoteBatch(id);break;
      case 'craftTen':make(id,true);break;
      case 'x-brew':make(id+3,false);break;
      case 'x-askBrew':quoteBatch(id+3);break;
      case 'x-brewTen':make(id+3,true);break;
      case 'danGrade':{
        const k=Math.floor(id/3),g=id%3;
        choices[k]=choices[k]===g?-1:g;
        notify(names[k+3]+(choices[k]===-1?' · 自动先用极品':' · 只服'+grades[g]));break;
      }
      case 'resumeDan':{
        const prev=replaced(id),error=X.activatePill(read(),id);
        if(error)return notify(error);
        notify('已恢复'+names[id]+(prev?' · '+prev+'已暂停':''));
        break;
      }
      case 'takeBack':notify('已取回聚灵丹 ×'+G.returnDoses(read()));break;
      case 'use':once(id);break;
      case 'x-drink':once(3+Math.floor(id/3));break;
      default:return false;
    }
    return true;
  }
  function tick(){
    const s=read();
    if(tab()===2){put('harvestClock',duration(X.harvestIn(s.paths)));return}
    if(tab()!==1)put('pillHint',paceHint(G.forecast(s)));
    if(tab()===0)put('danActive',activeNames());
    if(tab()===0)put('instantGain',n(G.instant(s,G.pills[0].seconds)));
    for(const b of $('sheet').querySelectorAll('[data-dose]')){
      const i=+b.dataset.dose;
      put((tab()===3?'effect-info-':'danStatus-')+i,status(i));
      if(tab()===3&&X.battlePills[i]){
        const row=b.closest('.pillEffect'),state=rowState(i);
        if(row.dataset.state!==state)row.dataset.state=state;
      }
      if(hold?.button===b)continue;
      b.disabled=!available(i);
      const label=doseLabel(i);
      if(label!==b.textContent){
        b.textContent=label;b.setAttribute('aria-label',names[i]+' · '+label);
      }
    }
  }
  // Keep the pressed button mounted while combat, harvest and effect timers run.
  // A quick tap follows the normal click path. Only a real repeat owns its click.
  function finish(cancel=false){
    const h=hold;if(!h)return;
    clearTimeout(h.timer);hold=null;
    if(cancel||h.used)swallow=true;
    h.button.classList.remove('pressing');
    if(h.used){
      const text=h.i===0?'聚灵丹 · 本次 '+h.used+' 枚，待服 '+(read().queuedPills||0)+' 枚':
        names[h.i]+' ×'+h.used+' · '+status(h.i)+(h.prior?' · '+h.prior+'已暂停':'');
      G.log(read(),text,'jade');
      if(active()){
        if(!cancel&&h.used>1)cultivate?.({cue:'ink',volume:.42});
        notify(text,'danTaken');
      }
      flush();
    }
  }
  function repeat(h){
    if(h!==hold)return;
    if(!active()||!h.button.isConnected)return finish(true);
    prepare();
    if(hold!==h||!active()||!available(h.i))return finish(true);
    const s=read(),before=s.lv;
    if(!h.used)h.prior=replaced(h.i);
    if(take(h.i,true))return finish(true);
    h.used++;
    if(h.used===1){
      cultivate?.({cue:'dew'});
      if(motion())h.button.closest('.danRecipe,.pillEffect')?.querySelector('.danOrb')?.classList.add('danSip');
    }
    const v=stock(h.i);
    h.button.classList.add('pressing');
    h.button.textContent='× '+h.used;
    put('danStock-'+h.i,n(v.count));
    put('danCount',n(total()));
    if(v.items)v.items.forEach((value,g)=>put('grade-'+(h.i-3)+'-'+g,n(value)));
    put((tab()===3?'effect-info-':'danStatus-')+h.i,status(h.i));
    if(before!==s.lv)promote(before);
    if(!active())return finish(true);
    if(!available(h.i))return finish();
    h.timer=setTimeout(()=>repeat(h),h.used<5?190:105);
  }
  document.addEventListener('pointerdown',e=>{
    if(hold){finish(true);return}
    swallow=false;
    const button=e.target.closest?.('button[data-dose]');
    if(!button||button.disabled||e.button!==0||e.isPrimary===false||!active())return;
    const h=hold={button,i:+button.dataset.dose,id:e.pointerId,x:e.clientX,y:e.clientY,used:0};
    if(e.isTrusted)button.setPointerCapture?.(e.pointerId);
    h.timer=setTimeout(()=>repeat(h),380);
  });
  document.addEventListener('pointermove',e=>{
    if(!hold||e.pointerId!==hold.id)return;
    const r=hold.button.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom||
       (!hold.used&&Math.hypot(e.clientX-hold.x,e.clientY-hold.y)>12))finish(true);
  });
  for(const type of ['pointerup','pointercancel','lostpointercapture']){
    document.addEventListener(type,e=>{if(hold?.id===e.pointerId)finish(type!=='pointerup')});
  }
  const cancel=()=>finish(true);
  document.addEventListener('contextmenu',e=>{if(e.target.closest?.('button[data-dose]'))e.preventDefault()});
  document.addEventListener('visibilitychange',cancel);
  $('sheet').addEventListener('scroll',cancel);
  window.addEventListener('blur',cancel);
  window.addEventListener('pagehide',cancel);
  function suppress(e){
    if(!swallow||!e.detail||!e.target.closest?.('#sheet'))return false;
    swallow=false;return true;
  }
  return {render,handle,tick,holding:()=>!!hold,cancel,suppress};
};
