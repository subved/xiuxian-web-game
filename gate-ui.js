/* 九境图、破境丹与冲关结果。概率和费用均来自当前关口。 */
'use strict';
window.YunGateUI=function({G,read,btn,n,duration,popup}){
  const orbColors=['','#b27b24','#ce932b','#ba5143','#8d62ac','#358477','#427fa7','#8356a8','#bb5129'];
  const orb=q=>`<span aria-hidden="true" class="danOrb" style="--dan:${orbColors[q.to]}"></span>`;
  const trial=to=>G.gates[to].trial?.title;
  const pillLink=(label='去丹房 ›')=>btn('gatePills',label,'link');
  const nav=()=>btn('realms','九境图 ›','link');
  const cost=(s,to)=>G.requirements(s,to).filter(r=>r.cost).map(r=>
    r.kind==='elixirs'?G.pills.map(p=>p.name).join('、')+'各 '+r.goal+' 枚':
      r.kind==='pill'?G.pills[r.id].name+' ×'+r.goal:'灵石 ×'+n(r.goal)).join('、');

  // Show the unmodified choice first. A previously used pill never adds to this figure.
  function chances(q){
    if(q.chance===100)return '<div class="gateOdds guaranteed">直接突破 <b>100%</b> 本次必成，无需服丹</div>';
    return `<div class="gateOdds">
      <span>直接突破 <b>${q.chance}%</b></span>
      <span>服丹突破 <b>${q.boosted}%</b></span>
    </div>`;
  }
  function floorLine(q){
    if(q.chance===100)return '本关感悟已满';
    return '保底含本次，直接 '+q.attemptsLeft+' 次，'+
      (q.boosted===100?'服丹必成':'每次服丹 '+q.boostedAttemptsLeft+' 次');
  }
  function waiting(s,q){
    if(q.tries)return '现有修为可连续尝试 '+q.tries+' 次';
    const f=G.forecast(s);
    return '还差 '+n(Math.ceil(f.remaining))+' 修为 · 静修约 '+duration(f.wait);
  }
  const balance=s=>'当前修为 '+n(Math.floor(s.xp))+' / '+n(G.need(s.lv));
  function path(can,trialPending){
    const s=read(),q=G.gateInfo(s);
    if(!q)return '';
    const ninth=G.atGate(s);
    const note=!ninth?'修至本境九重后冲关，多余修为保留':
      !q.tries?'静修约 '+duration(G.forecast(s).wait)+' 即可补足修为':waiting(s,q);
    const status=trialPending?'须先通过试炼':!can&&q.tries?'尚需满足上方条件':'';
    return `<section class="gatePath" aria-label="本关成功率">
      ${chances(q)}
      ${q.chance<100?`<div class="gateSupply"><span>${q.pill} · ${q.stock?'已备 1 枚':'未备'}　失败 −${n(q.loss)} 修为</span>
        ${q.stock?'':pillLink()}</div>`:''}
      <p>${floorLine(q)}。${q.chance===100?'':'<span>每次失败，感悟 +'+q.insight+' 个百分点。</span>'}</p>
      <p class="gateWait">${note}${status?' · '+status:''}</p>
    </section>`;
  }

  function recipe(){
    const s=read(),q=G.gateInfo(s);
    if(!q)return '';
    if(s.lv%9<6||q.chance===100||q.stock){
      const text=q.stock?'已备 1 枚 · 服丹 '+q.boosted+'%':q.brewReason;
      return `<div class="gateRecipe compact">${orb(q)}<strong>${q.pill}</strong><span>${text}</span>${nav()}</div>`;
    }
    return `<section class="gateRecipe">
      <div class="gateFormula">${orb(q)}<div><strong>${q.pill}</strong> <small>炼制必成</small>
        <p>冲击${G.realms[q.to]} · ${q.chance}% → ${q.boosted}%</p></div>${nav()}</div>
      ${ingredients(s,q)}
      <div class="gateCraft"><span>一次备一枚，服丹成败均消耗。</span>
        ${btn('gateBrewAsk',q.brewReason||'炼制一枚','btn primary smallbtn',q.to,!!q.brewReason)}</div>
    </section>`;
  }
  function ingredients(s,q){
    const zone=G.zones[q.zone];
    const part=(name,count,goal)=>`<span class="${count<goal?'missing':''}">${name} <b>${n(count)} / ${n(goal)}</b></span>`;
    return `<div class="gateIngredients" aria-label="持有和所需材料">
      ${part('灵草',s.paths.herbs,q.herbs)}${part('灵石',s.stones,q.stones)}
      ${q.cores?part(zone.prefix+'精魄',s.paths.cores[q.zone],q.cores):''}
    </div>`;
  }
  function brewQuote(q){
    const s=read(),zone=G.zones[q.zone];
    const fee=G.requirements(s,q.to).find(r=>r.kind==='stones');
    const shortfall=fee&&fee.goal+q.stones-s.stones;
    popup('炼制破境丹',`<section class="gateSheet">
      <div class="gateFormula">${orb(q)}<div><strong>${q.pill} ×1</strong><p>仅供冲击${G.realms[q.to]}，炼制必成。</p></div></div>
      ${chances(q)}
      <p>本炉消耗灵草 ×${n(q.herbs)}、灵石 ×${n(q.stones)}${q.cores?'、'+zone.prefix+'精魄 ×'+n(q.cores):''}。</p>
      ${shortfall>0?'<p class="gateRisk">破境另需灵石 ×'+n(fee.goal)+'，炼制后还差 '+n(shortfall)+'。</p>':''}
      <p>成丹后可在九境图选择「服丹突破」。一枚只算一次，失败后药效消失。</p>
      <div class="gateActions">${btn('close','暂不炼制')}${btn('gateBrew','确认炼制','btn primary',q.to)}</div>
    </section>`,'gateBrewConfirm');
  }

  function crest(to,head,sub){
    return `<div class="gateCrest"><i aria-hidden="true" style="background-position:${to%3*50}% ${Math.floor(to/3)*50}%"></i>
      <div><h4>${head}</h4><small>${sub}</small></div></div>`;
  }
  function confirm(id){
    const s=read(),q=G.gateInfo(s);
    if(!q?.ready||q.to!==id)return false;
    const fee=cost(s,id),certain=q.chance===100;
    const summary=`第 ${q.failures+1} 次 · 基础 ${q.base}%${q.failures?' · 感悟 +'+(q.failures*q.insight)+' 个百分点':''}`;
    const dose=q.stock?btn('gateDose','服丹突破 '+q.boosted+'%','btn primary',id):'';
    popup('确认突破',`<section class="gateSheet">
      ${crest(id,G.rank(s.lv)+' → '+G.rank(q.nextLv),summary)}
      ${chances(q)}
      <p>成功扣除 ${n(G.need(s.lv))} 修为${fee?'、'+fee:''}，多余修为带入新境。</p>
      ${certain?'':`<p><span class="gateRisk">失败损失 ${n(q.loss)} 修为</span>，感悟 +${q.insight} 个百分点。${trial(id)?trial(id)+'无需重打。':''}</p>
        <p class="gateFine">${floorLine(q)}。</p>
        <div class="gateDoseNote">${orb(q)}<p>${q.pill} · ${q.stock?'已备 1 枚':'未备'}<br>服丹后无论成败均消耗一枚，药效仅限本次。</p></div>`}
      <div class="gateActions">${btn('gateDirect','直接突破 '+q.chance+'%',dose?'btn':'btn primary',id)}${dose}</div>
      <div class="gateLinks">${btn('realms','‹ 再想想','link')}${dose||certain?'':pillLink('去丹房炼制 ›')}</div>
    </section>`,'gateConfirm');
    return true;
  }

  function outcome(r,canReplay=false){
    const replay=canReplay?btn('gateReplay','回看演出','link'):'';
    const s=read(),q=G.gateInfo(s);
    const detail=`第 ${r.attempt} 次 · ${r.usePill?'服丹':'直接'}突破 · 成功率 ${r.chance}%`;
    const usage=r.refunded?'未服用'+r.pill+'，炼制材料已退还。':r.usePill?
      r.pill+'已消耗 1 枚'+(r.win?'。':'，本次药效消失。'):!r.win&&q?.stock?r.pill+'仍待用。':'';
    if(r.win){
      const caps=G.Road.limit(r.toLv),fee=cost(s,r.to);
      const advance=r.toLv>r.entryLv?'多余修为已带入，自动升至'+G.rank(r.toLv)+'。':'多余修为已带入。';
      popup('突破成功',`<section class="gateSheet">
        ${crest(r.to,G.gates[r.to].name+' · '+G.rank(r.entryLv),detail)}
        <div class="gateGain"><h4>${G.realms[r.to]}期 · 养成上限提升</h4>
          <div><span>灵宠 <b>${caps.pet} 级</b></span><span>法宝 <b>${caps.art} 阶</b></span><span>心法 <b>${caps.style} 重</b></span></div>
          ${r.to===1?'<p>已解锁第三格主动功法与世界首领。</p>':''}</div>
        <p>消耗 ${n(G.need(r.fromLv))} 修为${fee?'、'+fee:''}。${usage}</p>
        <p>${advance}本关感悟已结清。</p>
        <div class="gateActions">${btn('realms','九境图')}${btn('home','继续修炼','btn primary')}</div>
        ${replay}
      </section>`,'gateOutcome');
    }else{
      popup('突破失败',`<section class="gateSheet" data-retry="${r.to}">
        ${crest(r.to,'冲击'+G.realms[r.to]+' · 仍在'+G.rank(r.fromLv),detail)}
        <p><span class="gateRisk">修为 −${n(r.loss)}</span>　<strong>感悟 +${r.insight} 个百分点</strong></p>
        <p>${usage}${trial(r.to)?trial(r.to)+'已通过，无需重打。':'已达成的通关记录保留。'}</p>
        <div><h4>下次突破</h4>${chances(q)}<p class="gateFine">${floorLine(q)}。</p></div>
        <div><p id="gateBalance">${balance(s)}</p><p class="gateWait" id="gateWait">${waiting(s,q)}</p></div>
        <div class="gateActions">${btn('home','继续修炼','btn'+(q.ready?'':' primary'))}${btn('breakthrough','再次尝试','btn primary',r.to,!q.ready)}</div>
        <div class="gateLinks">${nav()}${replay}${q.chance===100||q.stock?'':pillLink('补炼'+q.pill+' ›')}</div>
      </section>`,'gateOutcome');
    }
  }
  // Refresh the countdown without replacing the confirmation target under the pointer.
  function tickResult(){
    const panel=document.querySelector('#popup[data-page="gateOutcome"] [data-retry]');
    if(!panel)return;
    const s=read(),q=G.gateInfo(s);
    if(q?.to!==Number(panel.dataset.retry))return;
    const line=panel.querySelector('#gateWait'),note=waiting(s,q);
    if(line.textContent!==note)line.textContent=note;
    const xp=panel.querySelector('#gateBalance'),value=balance(s);
    if(xp.textContent!==value)xp.textContent=value;
    const retry=panel.querySelector('[data-a="breakthrough"]');
    if(retry.disabled===q.ready){
      retry.disabled=!q.ready;
      panel.querySelector('[data-a="home"]').classList.toggle('primary',!q.ready);
    }
  }
  return {path,recipe,brewQuote,confirm,outcome,tickResult};
};
