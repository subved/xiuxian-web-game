/* 临川城 · 赌石坊. Only the pending stone and the ledger belong to the save. */
'use strict';
window.YunStoneHouse=function({G,read,save,fxPrefs,loadAtlas,redraw,visual,btn,n,popup,close,notify,person}){
  const Q=G.X.quarry,art=window.YunStoneArt;
  const action=(key,label,id=0,cls='btn',disabled=false)=>btn('x-stone'+key,label,cls,id,disabled);
  const signed=x=>(x>0?'+':'')+n(x);
  let kind=1,size=0,order,last,film,raf,owner,revision=0;
  const nextSize=()=>(size+1)%Q.multipliers.length;
  const flight=[];
  const host=()=>document.getElementById('stoneShop');
  function stop(leave=true){
    if(raf!=null)cancelAnimationFrame(raf);
    if(film)visual?.('stoneStop');
    for(const el of flight)el.remove();
    flight.length=0;
    raf=null;film=null;if(leave)order=null;
  }
  function enter(){
    stop();owner=read();last=null;
    const pending=owner.paths.quarry?.pending;
    kind=pending?.kind??1;size=0;
    slot=pending?.slot??Math.max(0,Q.table(owner,kind).checked);
    // Atlas data stays lazy. A missing map cannot prevent settlement.
    const ticket=++revision;
    if(!window.YunAtlasData)loadAtlas?.().then(()=>{
      if(ticket===revision&&owner===read()&&host()&&!film)redraw();
    }).catch(()=>{});
  }
  const letters='甲乙丙丁';
  // Presentation only. Group the final probability, never individual weights.
  const chance=x=>x>0?`<em class="stoneChance">${x>=50?'大':x>=25?'中':x>=5?'小':'微'}</em>`:'';
  function candidates(m){
    const names=Q.roles.filter((_,i)=>m.odds[i]>0);
    return names.length===Q.roles.length?'待辨':names.join('或');
  }
  let slot=0;
  function guest(s,p,r,table){
    return window.YunStoneCollection?.guest?.({G,person,s,p,last,r,table})||'';
  }
  function quoteDetails(type,weights,cost){
    return `<div class="oreQuotes"><div><span>开窗成色</span><span>概率</span><span>坊主报价</span></div>
      ${type.grades.map((g,i)=>`<div><span>${g.title}</span>${chance(weights[i])}<b>${n(cost*g.quote/100)}</b></div>`).join('')}</div>`;
  }
  function select(q,t){
    if(!q.realm)return '<p class="stoneHint">筑基期开放 · 金丹期可选混沌石</p>'+btn('x-go','返回坊市','btn stoneBuy',10);
    const v=t.slots[slot],locked=t.checked>=0;
    const types=Q.types.map((item,i)=>`<button data-a="x-stonePick" data-id="${i}" aria-pressed="${kind===i}" ${q.realm<item.unlock?'disabled':''}>
      ${item.name}<small>${q.realm<item.unlock?'金丹开放':item.risk+' · '+item.grades[2].win/100+'倍'}</small></button>`).join('');
    const samples=t.slots.map((m,i)=>`<button class="orePick" data-a="x-stoneSlot" data-id="${i}" aria-pressed="${slot===i}">
      <b>${letters[i]}${t.checked===i?'<em>已鉴</em>':''}</b><canvas width="192" height="168" data-sample="${i}" data-skin="${m.skin}" aria-hidden="true"></canvas>
      <span>${m.skinName||'素皮'}</span><small${m.role>=0?' class="certain"':''}>${candidates(m)}</small></button>`).join('');
    const multiple=Q.multipliers[size],next=Q.multipliers[nextSize()];
    const ask=q.reason?q.reason.replace(/^灵石不足，/,''):letters[slot]+'石开窗';
    const stats=[['盈利',v.profit],v.empty?['切空',v.empty]:['亏损',v.partial],[Q.types[kind].grades[2].win/100+'倍',v.peak]];
    return `<div class="stoneTypes">${types}</div>
      <div class="oreClues"><div><b>${t.mineName} · ${t.layoutName}</b><small>一厚底　两平料　一星胎</small></div>${t.rule}</div>
      <div class="oreRack">${samples}</div>
      ${locked?`<div class="oreRead" role="status">${t.feedback}</div>`:''}
      <div class="oreOdds oreRates" aria-live="polite" aria-atomic="true"><small>取芯概率</small>
        ${stats.map(([title,num])=>`<span>${title}${chance(num)}</span>`).join('')}
      </div>
      <div class="oreActions">
        <button class="btn stoneFee" data-a="x-stoneFee" aria-label="开窗倍率 ${multiple} 倍，点击切换至 ${next} 倍">
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M3 10a9 9 0 0 1 16-4l2 2m0-5v5h-5M21 14a9 9 0 0 1-16 4l-2-2m0 5v-5h5"/>
          </svg>${multiple}×</button>
        ${!locked?action('Inspect',t.toolName+'<small>免费</small>',slot,'btn stoneCheck'):''}
        ${action('Ask',ask+'<small>'+n(q.cost)+' 灵石</small>',0,'btn primary stoneBuy',!!q.reason)}
      </div>`;
  }
  function recap(s,p){
    if(p.v!==2)return '';
    const t=Q.table(s,p.kind,p);
    return `<div class="stoneRecap"><div>${t.mineName} · ${t.layoutName}</div>
      <div>${t.slots.map((v,i)=>`<span class="${i===p.slot?'picked':''}">${letters[i]} · ${Q.roles[v.role]}</span>`).join('')}</div></div>`;
  }
  function decisions(s,p){
    const g=Q.grade(p),seq=s.paths.quarry.count,price=r=>n(Q.amount(p,r));
    const card=(code,label,spec)=>{
      const refund=code==='Cut'?g.refund||0:0;
      const payout=(rate,prob)=>`<span>${price(rate)}${chance(prob)}</span>`;
      return action(code,`<b>${label}</b>${payout(spec.win,g.chance)}
        ${refund?payout(100,refund):''}
        ${payout(spec.loss,100-g.chance-refund)}`,seq,'stoneOption');
    };
    return `<div class="stoneValue"><strong>${g.title}</strong><small>已付 ${n(p.cost)} 灵石</small></div>
      <div class="stoneChoices">
        ${action('Sell',`<b>直接出售</b><strong>${price(g.quote)}</strong><span>坊主报价</span>`,seq,'stoneOption sell')}
        ${g.cover?card('Cover','封本取芯',g.cover):''}${card('Cut','全石取芯',g)}
      </div><p class="stoneHint">取芯免费。数字为到账灵石，右侧为概率。</p>${recap(s,p)}`;
  }
  function result(s,p,rate){
    const paid=Q.amount(p,rate),delta=paid-p.cost;
    return `<div class="stoneReceipt${delta>0?' stoneProfit':''}" role="status">
      <h4>${p.mode===0&&delta<=0?'银货两讫':art.outcome(rate)} · ${rate/100}倍</h4>
      <strong class="${delta<0?'red':'jade'}">净收益 ${signed(delta)} 灵石</strong>
      <small>已付 ${n(p.cost)}　到账 ${n(paid)}　${Q.modes[p.mode]}</small></div>
      ${recap(s,p)}${action('Next','返回石台',0,'btn stoneBuy')}`;
  }
  function render(){
    const s=read(),q=Q.quote(s,kind,size,slot),p=q.pending||last,r=last?Q.rate(last,last.mode):0;
    const show=film?.show,t=!show&&!p&&q.realm?Q.table(s,kind):null;
    const label=show?({inspect:Q.tools[show.p.tool],open:'第一刀 · 开窗',sell:'坊主收购',cut:'第二刀 · 取芯'})[show.type]:p?Q.grade(p).title:Q.types[kind].name;
    const controls=show?`<div class="stoneBusy" role="status"><b>${label}</b>${action('Skip','跳过 ›',0,'btn smallbtn')}</div>`:
      last?result(s,last,r):p?decisions(s,p):select(q,t);
    const stage=show||p?`<div class="stoneStage${show?' playing':''}"><canvas id="stoneCanvas" width="832" height="450" role="img" aria-label="${label}"></canvas>
          <span>${show?.type==='inspect'?letters[show.p.slot]+'石':Q.types[p.kind].name}</span>
          ${show?'<i class="stoneMeter"></i>':''}</div>`:'';
    return `<section id="stoneShop">
      <div class="jHead">${btn('x-go','‹ 坊市','link',10)}${btn('jade-Open','珍石雅藏','link',0,!!show)}${action('Book','履历 ›',0,'link',!!show)}</div>
      <div class="${stage?'stoneLayout':'oreTable'}">${stage}<div class="stoneControls">${controls}</div></div>
      ${show?'':guest(s,p,r,t)}
    </section>`;
  }
  function book(){
    const s=read(),h=s.paths.quarry,p=h?.pending;
    const total=h?h.spent-(p?.cost||0):0,paid=h?.paid||0;
    const rows=h?.recent.map(z=>{
      const r=Q.rate(z,z.mode),net=Q.amount(z,r)-z.cost;
      return `<p><span>${Q.types[z.kind].name} · ${Q.modes[z.mode]}<small>本金 ${n(z.cost)} · ${r/100}倍</small></span><b class="${net<0?'red':'jade'}">${signed(net)}</b></p>`;
    }).join('');
    const totals=[['已结算',(h?.count||0)-(p?1:0)+' 块'],['累计投入',n(total)],['累计到账',n(paid)],['实际盈亏',signed(paid-total)],['单次最高净赚',n(h?.top||0)],['最高回报',(h?.best||0)/100+'倍']];
    popup('赌石履历',`<div class="stoneLedger">${totals.map(([k,v])=>`<p>${k}<b>${v}</b></p>`).join('')}
      ${p?`<small>另有 ${Q.types[p.kind].name} ${n(p.cost)} 灵石待结算。</small>`:''}
      ${rows?'<h4>最近开石</h4>'+rows:''}</div>`,'stoneBook');
  }
  function start(p,type,r=0){
    stop();
    if(fxPrefs().reduced||document.hidden||typeof requestAnimationFrame!=='function')return;
    film={show:art.scene(p,type,r),began:performance.now(),cue:0};
  }
  function handle(key,i){
    const s=read(),q=Q.quote(s,kind,size,slot);
    if(s!==owner)return;
    if(film){if(key==='Skip')stop();return}
    if(key==='Book')return book();
    if(key==='Next'&&last){last=null;size=0;slot=0;return}
    if(last)return;
    if(q.pending){
      const mode=['Sell','Cover','Cut'].indexOf(key);
      if(mode<0)return;
      const error=Q.finish(s,i,mode,save);
      if(error)return notify(error);
      last=s.paths.quarry.recent[0];start(last,mode?'cut':'sell',Q.rate(last,mode));return;
    }
    if(key==='Slot'&&Number.isInteger(i)&&i>=0&&i<4){slot=i;return}
    if(key==='Pick'&&Q.types[i]?.unlock<=q.realm){kind=i;return}
    if(key==='Fee'){size=nextSize();order=null;return}
    if(key==='Inspect'&&i===slot){
      const error=Q.inspect(s,slot,save);
      if(error)return notify(error);
      const t=Q.table(s,kind),{skin,role}=t.slots[slot];
      start({kind,slot,skin,role,tool:t.tool},'inspect');return;
    }
    if(key==='Ask'){
      if(q.reason)return notify(q.reason);
      order={q,kind,size,slot};
      const type=Q.types[kind];
      return popup('确认开石',`<div class="stoneLedger oreOrder"><h4>${letters[slot]} · ${type.name}　<span>${Q.multipliers[size]}倍 · ${n(q.cost)} 灵石</span></h4>
        <small>持有 ${n(s.stones)} · 扣费后剩余 ${n(s.stones-q.cost)}</small>
        ${quoteDetails(type,q.weights,q.cost)}</div>
        <p class="hint">开窗可出售或取芯。${kind?'全石取芯可能切空。':'青纹石至少返还一半本金。'}</p>
        <div class="actions">${btn('close','取消')}${action('Buy','确认开石',0,'btn primary')}</div>`,'stoneOrder');
    }
    if(key==='Buy'){
      const dialog=document.getElementById('popup'),o=order;
      order=null;
      if(!o||!dialog.open||dialog.dataset.page!=='stoneOrder'||o.kind!==kind||o.size!==size||o.slot!==slot)return;
      const error=Q.buy(s,kind,size,o.q,Math.random,save);
      close();if(error)return notify(error);
      start(s.paths.quarry.pending,'open');
    }
  }
  function collect(canvas,tier){
    const wallet=document.getElementById('stones');
    if(!wallet?.animate)return;
    const a=canvas.getBoundingClientRect(),b=wallet.getBoundingClientRect();
    if(!b.width)return;
    for(let i=0;i<4+tier*2;i++){
      const shard=document.createElement('i');
      shard.className='stoneFlight'+(tier>=3&&i%2?' golden':'');shard.setAttribute('aria-hidden','true');
      const x=a.x+a.width*.5,y=a.y+a.height*.5;
      document.body.append(shard);flight.push(shard);
      const move=(x,y,r,z)=>`translate(${x}px,${y}px) rotate(${r}deg) scale(${z})`;
      shard.animate([{transform:move(x,y,0,.45),opacity:0},
        {transform:move(x+(i%2?1:-1)*(.24+.14*Math.cos(i*2.4))*a.width,y-18-i*3,145,1),opacity:1,offset:.29},
        {transform:move(b.x-5,b.y,340,.45),opacity:.8}],
        {delay:i*14,duration:510,easing:'ease-in',fill:'both'}).onfinish=()=>shard.remove();
    }
  }
  function paint(){
    if(raf!=null)cancelAnimationFrame(raf);
    raf=null;
    const root=host(),canvas=document.getElementById('stoneCanvas');
    if(!root)return;
    const opts=fxPrefs();
    if(!canvas){
      for(const el of root.querySelectorAll('[data-sample]')){
        const g=el.getContext?.('2d');
        if(g)art.frame(g,art.scene({kind,slot:+el.dataset.sample,skin:+el.dataset.skin},'mini'),0,opts);
      }
      return;
    }
    if(film)document.getElementById('sheet').scrollTop=0;
    const ctx=canvas.getContext?.('2d');
    if(!ctx){
      if(film){stop();redraw()}
      return;
    }
    const meter=root.querySelector('.stoneMeter');
    const p=read().paths.quarry?.pending;
    const scene=film?.show||(last?art.scene(last,last.mode?'cut':'sell',Q.rate(last,last.mode)):
      art.scene(p||{kind},p?'offer':'idle'));
    let drawn=-Infinity;
    function run(now){
      if(!canvas.isConnected||owner!==read())return;
      const ms=film?now-film.began:last?scene.duration:opts.reduced?0:now%360000;
      if(film&&(document.hidden||opts.reduced||ms>=scene.duration)){
        stop();redraw();return;
      }
      if(film){
        if(!film.flew&&scene.tier&&ms>scene.duration-735&&!opts.eco){
          film.flew=true;collect(canvas,scene.tier);
        }
        if(scene.tier&&ms>=scene.hit&&!film.bloom){
          film.bloom=true;
          canvas.parentElement.classList.add(scene.tier>=3?'stoneSun':'stoneJade');
        }
        film.cue=art.queueCues(scene,film.cue,ms,visual);
        meter.style.transform='scaleX('+Math.max(0,ms/scene.duration)+')';
      }
      if(now-drawn>=1000/(film?opts.eco?20:opts.fps||30:18)-1){
        art.frame(ctx,scene,ms,opts);drawn=now;
      }
      if(film||(!last&&!opts.eco&&!opts.reduced&&!document.hidden))raf=requestAnimationFrame(run);
    }
    run(performance.now());
  }
  // Settlement is durable before the reveal. Hold only the HUD delta.
  const hiddenPayout=()=>film&&last?Q.amount(last,film.show.rate):0;
  return {enter,render,handle,paint,stop,hiddenPayout};
};
