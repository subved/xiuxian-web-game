'use strict';
/* 放虎归山 · 页签和确认单只留在界面。读档、离线补算后重新读取当前传书。 */
window.YunWildUI=function({G,read,panel,btn,gearIcon,beast,popup,close,notify,safe,n,travelScene}){
  const W=G.Wild,C=G.WildCombat,X=G.X,hour=3600000,perPage=8;
  const tabs=['传书','名录','小传'];
  let page=0,leaf=0,order=null,serial=0;
  const state=()=>W.read(read());
  const act=(action,text,id=0,css='btn')=>btn('wild-'+action,text,css,id);
  const name=c=>G.beasts[c.mob];
  const label=c=>c.wins>=6?W.info(c).title:c.wins>=5?W.info(c).form:name(c);
  const spells=c=>c.arts.map(id=>G.spells[id].name).join(' · ');
  const minutes=(ms,round=Math.ceil)=>{
    const t=Math.max(0,round(ms/60000));
    return (t>=60?Math.floor(t/60)+' 小时':'')+(t%60||t===0?(t>=60?' ':'')+t%60+' 分':'');
  };
  const progress=(v,max)=>`<div class="jMeter"><i style="width:${Math.min(100,v*100/max)}%"></i></div>`;
  const status=c=>c.phase==='away'?'历练中 · 余 '+minutes(c.remaining):c.phase==='lost'?'战败求援':c.wins?c.wins+' 连胜 · 等你回信':'初来传书';
  const pressed=(action,i,on,text)=>`<button data-a="wild-${action}" data-id="${i}" aria-pressed="${on}">${text}</button>`;
  const alert=()=>{const c=state().active;return !!c&&c.phase!=='away'};
  function entry(){
    const w=state(),c=w.active;
    const hint=c?name(c)+' · '+status(c):w.seen?'等待下一封传书':'青竹林 · 偷师的小妖';
    return btn('wild',`<span>${pixel(c?.mob??32)}<strong>放虎归山</strong></span><small>${hint} ›</small>`,'wEntry'+(alert()?' wNew':''));
  }
  // The final atlas only has two rows. Use the idle frame, aligned like the battle renderer.
  function pixel(id){
    const art=window.YunScenery,cell=art?.dotEnemy?.(id);
    if(!cell)return beast(id);
    const {name,cols,start}=cell,rows=cell.cols===3?1:name==='dot/m9'?2:6;
    return `<i class="wPixel" aria-hidden="true" style="background-image:url(&quot;${safe(art.sheetUrl(name))}&quot;);background-size:${cols*100}% ${rows*100}%;background-position:${start%cols*100/(cols-1)}% ${Math.floor(start/cols)*100/Math.max(1,rows-1)}%"></i>`;
  }
  function scene(c,top,headline,sub){
    const glow=c.grade===4?' wFated':c.awakened?' wAwake':'';
    return `<div class="wScene${glow}" style="${travelScene(c.z)}">
      <div><small>${top}</small><h3>${headline}</h3><span>${sub}</span></div>
      <span class="wActor">${pixel(c.mob)}</span></div>`;
  }
  const stats=unit=>`<div class="wStats">${[['气血',unit.hp],['攻击',unit.atk],['防御',unit.def]].map(([key,v])=>
    `<span>${key} <b>${n(v)}</b></span>`).join('')}</div>`;
  function traits(c){
    const info=W.info(c),t=X.traits[c.talent];
    const items=[t?t[0]+' · '+G.affixes[t[1]].label+' +'+t[2]*(c.grade>=3?2:1)+'%':'天赋未觉醒'];
    if(c.awakened)items.push(info.form+' · 暴击率 +5%');
    if(c.grade===4)items.push(info.trait+' · 暴击伤害 +20%');
    if(c.insight)items.push('参悟 · 法术威力 +'+3*c.insight+'%');
    if(c.rare)items.push('变异');
    if(c.story.some(line=>line.includes('百折不挠')))items.push('百折不挠');
    if(c.wins>=7)items.push('信物 · '+info.token);
    return items.join('　');
  }
  function scroll(c,body){
    return `<div class="wLetter"><p>${safe(body)}</p><div class="wSign">
      ${c.last?act('report','查看战报 ›',c.id,'link'):''}
      ${act('story','读小传 ›',c.id,'link')}</div></div>`;
  }
  function journey(c){
    const stops=['仙品','精魄','神装缘','淬炼','化形','出师'];
    return `<div class="wSteps" aria-label="连胜进度">${stops.map((text,i)=>
      `<span class="${c.wins>i?'past':c.wins===i?'here':''}"><i>${i+1}</i>${text}</span>`).join('')}</div>`;
  }
  function award(c,detail=false){
    const {gear:g,stones,cores}=W.reward(c),relic=G.relicInfo(g);
    const mods=g.mods.map(([k,v])=>G.affixes[k].label+' +'+v+'%').join('　');
    return `<div class="wLoot">${gearIcon(g)}<div><strong>${relic?'基础神装':G.qualities[g.q]} · ${G.itemName(g)}</strong>
      <small>灵石 ×${n(stones)}${cores?'　'+G.zones[g.zone].prefix+'精魄 ×'+n(cores):''}</small></div>
      ${detail?`<small>${G.props[g.slot]} +${n(relic?G.boost(read(),g):g.value)}　${mods}${relic?'<br>神通 · '+relic.skill+'　'+relic.effect:''}</small>`:act('loot','详情',c.id,'link')}</div>`;
  }
  const routes=['磨砺宝物','参悟天赋'];
  function course(c){
    const foes=C.routes(c);
    if(c.phase==='away'){
      const e=foes[c.route];
      return `<h4>${c.trained&&c.last&&!c.last.win?'苦修再战':'外出历练'} · ${e.name}</h4>${progress(2*hour-c.remaining,2*hour)}
        <p>再过 ${minutes(c.remaining)} 自动挑战一次。战后等你回信，不会自行放归。</p>`;
    }
    if(c.phase==='lost')return `<h4>失手于${safe(c.last.name)}</h4><p>宝物已失。亲自复仇可追回灵石与精魄，接回洞府可保住小妖。</p>
      <div class="wChoices">${c.trained?'':act('retry','苦修再战',c.id,'btn primary')}${act('revenge','亲自复仇',c.id)}
        ${act('adopt','收为灵宠',c.id)}${act('end','就此别过',c.id,'btn quiet')}</div>`;
    const bank=c.bank>=2*hour?'可立即挑战':minutes(2*hour-c.bank)+'后挑战';
    return `<div class="wSpread"><h4>放虎归山</h4><small>${bank}</small></div>
      <div class="wFork">${foes.map((e,i)=>act('route',`<small>${G.zones[e.z].name}</small>${pixel(e.id)}
        <strong>${e.name}</strong><span>${routes[i]} ›</span>`,i,'wWay')).join('')}</div>
      <small>点选对手可比较招式。战败有失宝风险。</small>
      ${c.bank>=60000?`<small>已存 ${minutes(c.bank,Math.floor)}历练，最多 4 小时。</small>`:''}`;
  }
  function active(c){
    const summary=G.zones[c.z].name+' · '+G.rank(c.lv);
    return `<div class="wColumns"><section class="wPupil">
      ${scene(c,summary,label(c),W.grades[c.grade]+'　'+status(c))}
      ${scroll(c,c.letter)}${stats(C.stats(c))}
      <div class="wLearn"><p>偷师　<b>${spells(c)}</b></p><small>${traits(c)}</small></div>
      </section><section class="wDecision">${journey(c)}
      ${award(c)}
      ${c.phase==='ready'?`<div class="wChoices">${act('take','收缴宝物',c.id)}${act('adopt','收为灵宠',c.id)}
          ${c.wins>=6?act('graduate','认其出师',c.id,'btn primary'):''}</div>`:''}
      <div class="wCourse">${course(c)}</div>
      </section></div>`;
  }
  function waiting(w){
    const s=read(),old=w.book[0],first=!w.seen;
    const c=old||{z:0,mob:32},limit=first?hour/2:4*hour,remaining=Math.max(0,limit-w.time);
    const learned=s.known.some(Boolean);
    return `<div class="wColumns"><section class="wPupil">
      ${scene(c,G.zones[c.z].name+' · '+(old?'故人':'初见'),old?label(old):'竹林来客',old?safe(old.ending):'等一封山中来信')}
      ${old?scroll(old,old.visit||old.story[old.story.length-1]||old.ending):
        '<div class="wLetter"><p>竹根下有只灰竹鼠。你收剑时，它也攥着一根青竹枝，照着你的样子比画了一下。</p></div>'}
      </section><section class="wDecision">
        <div class="wSpread"><h4>${first?'初遇灰竹鼠':'等待下一封传书'}</h4><small>${first?'初次必遇':'已遇 '+n(w.seen)+' 次'}</small></div>
        ${first?`<div class="wGoal">${s.clears[0]?'已首通青竹林':'首通青竹林'}${s.clears[0]?'✓':btn('zones','去历练 ›','link')}</div>
          <div class="wGoal">${learned?'已学主动功法':'学一门主动功法'}${learned?'✓':btn(s.sect<0?'sect':'spells',s.sect<0?'去拜师 ›':'去学习 ›','link')}</div>`:''}
        ${progress(w.time,limit)}
        <p>${first?'秘境历练满 30 分钟':w.dry===11?'下次必遇':'山中寻踪'}${remaining?'，还差 '+minutes(remaining):' · 已达成'}</p>
        ${first?'':`<small>最迟 ${minutes(48*hour-w.dry*limit-w.time)} 后相遇</small>`}
        <div class="wChoices">${btn('zones',s.run?'查看历练':'前往秘境','btn primary')}${old?act('pets','灵兽园'):''}</div>
      </section></div>`;
  }
  function catalog(w){
    const seen=new Set([w.active,...w.book].filter(Boolean).map(r=>r.mob));
    return `<div class="wSpread"><h4>山中生灵</h4><small>已录 ${seen.size} / ${W.catalog.length}</small></div>
      <div class="wAlbum">${W.catalog.map((v,i)=>act('origin',
        `${pixel(v.mob)}<span><strong>${name(v)}</strong><small>${G.zones[v.z].name} · ${seen.has(v.mob)?'已遇':'未遇'}</small></span>`,i,'wSpecies'+(seen.has(v.mob)?'':' wFaded'))).join('')}</div>`;
  }
  function book(w){
    const records=w.active?[w.active,...w.book]:w.book;
    const pages=Math.ceil(records.length/perPage);
    if(!pages)return '<p class="centertext">第一封传书抵达后，这里会记下它的故事。</p>';
    leaf=Math.min(leaf,pages-1);
    return `<div class="wSpread"><h4>山中旧事</h4><small>重逢 ${n(w.visits)} 次</small></div>
      ${records.slice(leaf*perPage,leaf*perPage+perPage).map(c=>act('story',
        `${pixel(c.mob)}<span><strong>${label(c)} · ${safe(c.ending||status(c))}</strong>
          <small>第 ${n(c.id)} 遇　${W.grades[c.grade]} · ${c.wins} 胜</small></span>${c.visit?'<b>回访</b>':''} ›`,c.id,'wRecord')).join('')}
      ${pages>1?`<div class="wPager">${btn('wild-leaf','上页','link',leaf-1,!leaf)}${leaf+1} / ${pages}${btn('wild-leaf','下页','link',leaf+1,leaf+1===pages)}</div>`:''}`;
  }
  function render(){
    const w=state();
    return panel('放虎归山',`<div class="wNav">${btn('journey','‹ 万象','link')}<div role="group" aria-label="山中传书">
      ${tabs.map((t,i)=>pressed('tab',i,i===page,t)).join('')}</div></div>
      ${page===1?catalog(w):page===2?book(w):w.active?active(w.active):waiting(w)}`,'journey wPage','wild');
  }
  const show=(title,body)=>popup(title,'<div class="wDetail">'+body+'</div>','wild');
  const done=()=>'<div class="actions">'+btn('close','收卷','btn primary')+'</div>';
  function biography(c){
    const info=W.info(c);
    show(name(c)+'小传',scene(c,G.zones[c.z].name+' · 第 '+n(c.id)+' 遇',label(c),W.grades[c.grade]+'　'+c.wins+' 胜')+
      `<p>${safe(info.origin)}</p><div class="wLearn"><b>${spells(c)}</b><small>${traits(c)}</small></div>
      <ol class="wEvents">${c.story.map(line=>'<li>'+safe(line)+'</li>').join('')}</ol>
      ${c.ending?'<h4>'+safe(c.ending)+'</h4>':''}
      ${c.wait?'<p>再到秘境历练 '+minutes(c.wait)+'，它会带弟子回山。</p>':''}
      ${c.visit?'<div class="wLetter"><strong>故人来访</strong><p>'+safe(c.visit)+'</p></div>':''}`+done());
  }
  function report(c){
    const r=c.last;
    show('山中战报',`<h4>${name(c)} · ${r.win?'战胜':'败给'}${safe(r.name)}</h4>
      <p>共 ${r.turns} 回合　我方余血 ${n(r.hp)}　对手余血 ${n(r.enemy)}</p>
      <ol class="wEvents">${r.log.map(line=>'<li>'+safe(line)+'</li>').join('')}</ol>`+done());
  }
  // The dialog confirms exactly the animal and round that were previewed.
  // In particular a stale double tap must never spend stored time twice.
  function ask(c,key,value,caption){
    order={c,phase:c.phase,wins:c.wins,key,value,token:++serial};
    return `<div class="actions">${btn('close','取消')}${act('confirm',caption,order.token,'btn primary')}</div>`;
  }
  function route(c,i){
    const foes=C.routes(c),e=foes[i];
    if(!e||c.phase!=='ready')return;
    const study=c.insight>=5?'法术威力已提升 15%，本次不再叠加。':'若胜，法术威力再提高 3%，最多提升 15%。';
    const bonus=i===0?'若胜，打磨随身宝物的词条。':study;
    const goal=c.wins===1&&c.arts.length<2?'若已学会至少两门功法，二胜领悟第二招的机会为 '+(i?80:50)+'%。':
      c.wins===2&&c.grade<4?'三胜潜力提升一档的机会为 '+(i?50:25)+'%。':'';
    const prize=['','', '三胜有 3% 机会获得基础神装，只判定一次，八件等概率。','四胜有 8% 机会变异。','五胜觉醒并化形。','六胜封王，可认其出师。','七胜获得信物「'+W.info(c).token+'」。'];
    const eta=c.bank>=2*hour?'立即挑战':minutes(2*hour-c.bank)+'后挑战';
    const opponent=stats(e)+'<p><strong>'+safe(e.skill)+'</strong>　'+safe(e.desc)+'</p>';
    show('放虎归山 · 第 '+(c.wins+1)+' 战',
      `<div class="wPick" role="group" aria-label="对手">${foes.map((v,j)=>pressed('route',j,i===j,v.name)).join('')}</div>
      ${scene({mob:e.id,z:e.z},G.zones[e.z].name+' · '+(e.boss?'首领':e.elite?'精英':'妖兽'),e.name,routes[i])}
      ${e.boss?'<details class="bossIntro"><summary>首领介绍与技能</summary>'+opponent+'</details>':opponent}
      <div class="wCompare"><strong>${name(c)}</strong> · ${spells(c)}${stats(C.stats(c))}</div>
      <p class="jade">${bonus}${goal}${prize[c.wins]||''}</p>
      <small>${eta}，只打一场。${C.limit} 回合内未胜即败，宝物可能丢失。</small>`+
      ask(c,'go',i,'确认放归'));
  }
  function adopt(c,spell){
    if(X.wildFull(read()))return show('灵兽园已满',
      `<p>已有 ${X.wildCap} 只奇遇灵宠。可先到灵兽园放归一只，传书会为你保留。</p>
       <div class="actions">${btn('close','取消')}${act('pets','前往灵兽园',0,'btn primary')}</div>`);
    const skill=G.spells[spell];
    show('收为灵宠',scene(c,G.zones[c.z].name+' · '+W.grades[c.grade],label(c),c.rare?'变异灵宠':'奇遇灵宠')+
      `<h4>选择协战招式</h4>
      <div class="wPick" role="group" aria-label="协战招式">${[...c.arts,-1].map(i=>pressed('spell',i,spell===i,i<0?'本能协击':G.spells[i].name)).join('')}</div>
      <p>${skill?G.schools[skill.school].element+' · '+skill.flavor+' · 冷却 '+skill.cd+' 回合':'使用灵宠的本能协击'}。可在灵兽园切换。</p>
      <small>会保留这段经历和学过的功法，${read().paths.companion<0?'收宠后自动出战':'不替换当前出战灵宠'}。</small>
      <p class="red">确认后本次奇遇结束，放弃宝物。</p>`+
      ask(c,'adopt',spell,'确认收宠'));
  }
  function decision(c,key){
    if(key==='take'){
      if(!G.divine(W.reward(c).gear)&&read().bag.length>=G.BAG)return show('行囊已满',award(c,true)+
        '<p>请先腾出一个装备位再来领取。传书和宝物会为你保留。</p><div class="actions">'+
        btn('close','取消')+btn('bag','前往行囊','btn primary')+'</div>');
      return show('收缴宝物',award(c,true)+'<p>领取以上宝物后，'+name(c)+'将回到山中，本次奇遇结束。</p>'+ask(c,key,0,'确认收缴'));
    }
    if(key==='graduate')return show('认其出师',`<p>送${label(c)}下山开宗立派。再历练 24 小时，它会带弟子回山，来信可在小传重读。</p>
      <p class="red">放弃收宠及本次宝物，留下出师小传。</p>`+ask(c,key,0,'认其出师'));
    if(key==='retry')return show('苦修再战',`<p>${name(c)}将苦修 2 小时，仅本次基础属性提升 16%，再战一次${safe(c.last.name)}。获胜后可以继续历练或收缴宝物。</p>
      <small>苦修仅限一次。${c.bank>=2*hour?'可用储备立即再战。':'还需 '+minutes(2*hour-c.bank)+'。'}</small>`+ask(c,key,0,'让它再战'));
    if(key==='revenge'){
      const {stones,cores,gear}=W.reward(c);
      return show('亲自复仇',`<p>用当前配置立即挑战${safe(c.last.name)}。若获胜，可追回 ${n(stones)} 灵石${cores?'和 '+n(cores)+' 枚'+G.zones[gear.zone].prefix+'精魄':''}，装备无法追回。</p>
        <p class="red">无论胜负，本次奇遇都将结束。</p>`+ask(c,key,0,'亲自复仇'));
    }
    if(key==='end')return show('就此别过','<p>放弃追讨失物，也不收它为灵宠。这段经历会留在小传里。</p>'+ask(c,key,0,'结束奇遇'));
  }
  function handle(key,id){
    const w=state(),c=w.active;
    if(key==='confirm'){
      const pending=order,el=document.getElementById('popup');
      if(!el.open||el.dataset.page!=='wild'||!pending||pending.token!==id)return;
      order=null;
      if(pending.c!==c||pending.phase!==c?.phase||pending.wins!==c.wins){
        close();return notify('传书有变，请重新确认');
      }
      const msg=W.act(read(),pending.key,pending.value);
      close();notify(msg);return;
    }
    order=null;
    if(key==='tab'||key==='leaf'){
      if(key==='tab'){page=id;leaf=0}else leaf=id;
      document.getElementById('sheet').scrollTop=0;
      return;
    }
    if(key==='story'){
      const item=c?.id===id?c:w.book.find(r=>r.id===id);
      if(item)biography(item);
      return;
    }
    if(key==='origin'){
      const v=W.catalog[id];
      if(!v)return;
      const match=[c,...w.book].find(r=>r?.mob===v.mob);
      return show(name(v),scene(v,G.zones[v.z].name,name(v),match?'已遇':'未遇')+
        `<p>${safe(v.origin)}</p><p>五胜化形 · ${v.form}<br>六胜封号 · ${v.title}</p>`+
        (match?'<div class="actions">'+act('story','读小传',match.id,'btn primary')+'</div>':done()));
    }
    if(!c)return;
    if(key==='route')return route(c,id);
    if(key==='spell'&&(id===-1||c.arts.includes(id)))return adopt(c,id);
    if(c.id!==id)return;
    if(key==='loot')return show(c.phase==='lost'?'失落的宝物':'随身宝物',award(c,true)+done());
    if(key==='report'&&c.last)return report(c);
    if(c.phase==='away')return;
    if(key==='adopt')return adopt(c,c.arts[0]);
    decision(c,key);
  }
  return {render,entry,alert,handle,reset(){page=leaf=0;order=null}};
};
