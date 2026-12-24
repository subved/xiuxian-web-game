/* 剑气长城 · The battle and its rewards are committed once in Bonds.
   Live playback and replays only read the saved sequence. They never fight again. */
'use strict';
window.YunWallUI=function({G,read,btn,notify,safe,n,save,fxPrefs,thumb,team,hub,resume,refresh,active}){
  const B=G.Bonds,weeks=B.siegeWeeks,camps=B.siegeMissions,bosses=B.siegeBosses;
  const ranks=['未守住首攻','撑过首攻','守至天明','守城斩帅'];
  const feats=['夺鼓后让冲城兽倒戈并守住长城','只派一人，夺营后守住长城','以 1～10 点城防斩帅','全员留守，守住长城','连破两营并守住长城','血月围城中守城斩帅'];
  const resources=['灵果','灵草','勋章','残页'];
  const act=(k,text,cls='wcLink',id=0,disabled=false)=>btn('y-wall-'+k,text,cls,id,disabled);
  const choice=(k,id,on,text,cls='',disabled=false)=>
    `<button class="${cls}" data-a="y-wall-${k}" data-id="${id}" aria-pressed="${on}" ${disabled?'disabled':''}>${text}</button>`;
  const name=i=>B.roster[i].name,names=ids=>ids.map(name).join('、');
  const times=(count,fn)=>Array.from({length:count},(_,i)=>fn(i)).join('');
  let tactic=-1,reportOpen=false,replayTime=null,frameIndex=-1,policyOpen=false;
  const info=()=>B.wallInfo(read(),G);
  function status(){
    const w=info(),state=w.running?'live':w.pending?'report':undefined;
    const subtitle=state==='live'?'守城中 · 第 '+(w.step+1)+' 轮':state?'查看战报':
      w.locked||(w.moon?.rank===3?'血月斩帅 · 第 '+w.moon.turn+' 轮':w.best===3?'已斩帅 · 血月围城已开':w.best?'本周最佳 · '+ranks[w.best]:'本周尚未守成');
    return {weekName:weeks[w.w],state,subtitle};
  }

  // One scalable silhouette for the hall, deployment card, battlements and report.
  function scenery(){
    return `<span class="wcLand" aria-hidden="true">
      <svg viewBox="0 0 600 180" preserveAspectRatio="none" fill="#214450">
        <path fill="#9baea0" opacity=".44" d="M0 122L80 90L130 100L176 36L196 70L219 63L253 111L288 91L302 96L337 48L379 100L416 78L430 95L462 65L484 97L538 62L561 89L602 34V180H0Z"/>
        <path fill="#507174" d="M0 99L63 63L116 111L184 97L197 104L265 41L281 52L321 114L356 66L383 103L397 93L432 114L493 69L519 117L548 86L564 93L606 63V180H0Z"/>
        <path d="M0 115L54 83L177 119L223 91L269 129L304 95L342 126L401 81L460 146L519 107L546 119L600 63V180H0Z"/>
        <path d="M-3 167L95 134L156 158L254 117L326 145L399 128L477 128L540 153L602 111V180H-3Z" fill="#142e38"/>
        <path d="M-3 167L95 134L156 158L254 117L326 145L399 128L477 128L540 153L602 111" stroke="#142e38" stroke-width="13" stroke-dasharray="10 5" fill="none"/>
        <path d="M-3 167L95 134L156 158L254 117L326 145L399 128L477 128L540 153L602 111" stroke="#cfab6c" stroke-width="2" fill="none"/>
        <path d="M230 152L390 146M364 155L561 173" stroke="#fac786" stroke-width="2" stroke-dasharray="2 21 3 4 2 7"/>
      </svg>
      <svg class="wcTower" viewBox="0 0 180 180" fill="#142d36">
        <path d="M86 75V12" stroke="#142b36" stroke-width="3"/>
        <path d="M85 12Q71 5 49 19Q62 20 53 32Q76 18 85 26Z" fill="#a2473b"/>
        <path d="M56 96L51 176H128L123 96ZM67 63V99H112V63Z" stroke="#a99764" stroke-width="2"/>
        <path d="M56 115H125L130 180H50Z" fill="#36525a"/>
        <path d="M75 180V156A15 15 0 0 1 105 156V180" stroke="#9e895f" stroke-width="4"/>
        <path d="M74 75H106M65 105H115" stroke="#ffd991" stroke-width="8" stroke-dasharray="3 5"/>
        <path d="M48 63Q75 59 90 40Q105 59 132 63L121 68H59ZM30 93Q68 88 90 72Q111 88 150 93L139 99H41Z" stroke="#ddbf80" stroke-width="1.5"/>
        <path d="M55 114H125M54 122H126" stroke="#c29a62" stroke-width="2"/>
        <path d="M-3 161L43 174L70 164L117 172L189 161V180H-3Z"/>
      </svg>
      <i class="wcSkySwords">${times(7,i=>`<i style="--wcTilt:${(i-3)*10}deg"></i>`)}</i>
    </span>`;
  }
  function banner(title,tag,note){
    return `<div class="wcBanner">${scenery()}<small>${tag}</small><strong>${title}</strong><span>${note}</span></div>`;
  }
  function history(w){
    const marks=w.marks;
    return `<details class="wcBook"><summary>长城刻字　${marks.filter(Boolean).length} / ${feats.length}</summary>
      ${feats.map((line,i)=>{
        const m=marks[i];
        return `<div class="wcSeal ${m?'inked':''}"><b>${B.wallMarks[i]}</b>
          <div>${line}${m?`<small>${weeks[m.w]} · 余 ${m.wall} 城防<br>${names(m.team)}${m.out.length?' · '+names(m.out)+'首攻'+camps[m.aim]:' · 同守城头'}</small>`:''}</div></div>`;
      }).join('')}
      <small>两种战况都斩帅，可得称号「长城守剑人」 · ${(w.wins&1)+(w.wins>>1&1)} / 2</small><br>
      <small>两种战况都在血月下斩帅，可得「赤月剑魁」 · ${(w.moonWins&1)+(w.moonWins>>1&1)} / 2</small>
    </details>`;
  }
  function rules(w){
    return `<details class="wcBook"><summary>守城规则与每周奖励</summary>
      <p>长城初始城防 100，每只漏过的小妖扣 6。第 6 轮妖帅出战，第 7、10 轮仍存活时各震城 8 点。城防耗尽立即失守。撑完 12 轮或提前斩帅即可取胜。</p>
      <p>守军可在清兵后拦截冲城兽。夺营当轮即可调转兵器。选「夺营即返」，奇兵次轮归队。选「连破两营」，奇兵带着伤势和技能冷却转攻另一营，破两营后次轮归队。最迟第 9 轮归队，已夺营地仍为我方所用。</p>
      <p>每截杀一只妖兵亮一柄阵剑。十剑齐明后，在妖帅现身且我方兵器停火的首个回合，万剑齐发。每战一次。</p>
      <p>第 5 轮由${safe(w.aid)||'巡关剑士'}截住前锋。出师妖王可率弟子援战，不占出战位。合击双方需在同一战场，护盾与治疗仅作用于队员。</p>
      <p>本周普通守城斩帅后开放「血月围城」。妖帅气血为普通的 ${1+B.siegeMoon.bonus/100} 倍，首营不变，次营守将气血为首营的 ${B.siegeMoon.second} 倍。第 ${B.siegeMoon.turns.join('、')} 轮妖帅仍在场时，每座未夺营地额外扣 ${B.siegeMoon.loss} 城防。先判夺营和斩帅，再判轰城。</p>
      <p>血月只计本周最佳、刻字和称号，优先看战果，再比斩帅用时和剩余城防。不额外发材料。</p>
      <table><thead><tr><th>周最佳</th>${resources.map(x=>'<th>'+x+'</th>').join('')}</tr></thead>
      <tbody>${ranks.slice(1).map((k,i)=>`<tr><td>${k}</td>${B.wallLoot[i+1].map(v=>'<td>'+v+'</td>').join('')}</tr>`).join('')}</tbody></table>
      <small>撑过第 4 轮即获首档。每周首次出战锁定大境界，免费重试，只补发最高档差额。</small>
    </details>`;
  }
  function policies(w,party){
    if(!party.includes(tactic))tactic=party[0];
    return `<details class="wcBook wcPolicy" ${policyOpen?'open':''}><summary>队友战术 · 仅守城生效</summary>
      <div class="wcPolicies" role="group" aria-label="查看队友战术">${party.map(i=>
        choice('member',i,tactic===i,name(i)+'<small>'+B.strategies[w.plans[i]]+'</small>')).join('')}</div>
      <div class="wcPlans" role="group" aria-label="${name(tactic)}的战术">${B.strategies.map((text,i)=>
        choice('strategy',tactic*10+i,w.plans[tactic]===i,text)).join('')}</div>
    </details>`;
  }
  const moonScore=m=>!m?'本周尚未挑战':m.rank===3?'第 '+m.turn+' 轮斩帅 · 余 '+m.wall+' 城防':
    m.rank===2?'守至天明 · 妖帅余 '+m.hp+'%':'第 '+m.turn+' 轮失守';
  function routeHint(w){
    if(w.block)return w.block;
    if(!w.out.length)return w.hard?'两营齐射额外扣 '+(B.siegeMoon.loss*2)+' 城防，建议夺营。':'全员留守，需同时应对兽群和剑雨。';
    const first=camps[w.aim];
    if(w.chain)return '先夺'+first+'，再攻'+camps[1-w.aim]+'。'+(w.hard?'次营守将气血 ×'+B.siegeMoon.second+'。':'最迟第 9 轮回城。');
    return '夺下'+first+'后次轮回城。'+(w.hard?camps[1-w.aim]+'仍会轰城。':'撑完 12 轮或斩帅。');
  }
  function setup(w){
    const p=read().bonds.party,ready=!w.locked&&p.length>0;
    const title=weeks[w.w],weekly=w.best?'本周 · '+ranks[w.best]:'每周轮换';
    const headline=w.w?'剑雨扣 25 城防，冲城兽每头扣 5':'冲城兽每头扣 10 城防，剑雨扣 10';
    const modes=ready&&w.best===3?`<div class="wcMode" role="group" aria-label="守城难度">
      ${choice('mode',0,!w.hard,'普通守城')}${choice('mode',1,w.hard,'血月围城')}</div>`:'';
    const moonRule='第 '+B.siegeMoon.turns.join('、')+' 轮，每座敌营额外扣 '+B.siegeMoon.loss+' 城防';
    const reward=w.hard?'本周最佳 · '+moonScore(w.moon):w.best===3?'本周奖励已领满':'本周还可领 '+(B.wallLoot[3][0]-B.wallLoot[w.best][0])+' 灵果';
    const record=w.report?act('report','上次战报 ›'):'';
    let options='';
    if(ready){
      const sortie=w.out.length;
      const people=p.map(i=>{
        const away=w.out.includes(i);
        return choice('move',i,away,thumb(i)+'<b>'+name(i)+'</b><small>'+(away?'◆ 奇袭':'留守')+'</small>');
      }).join('');
      const targets=camps.map((m,i)=>choice('aim',i,!!sortie&&w.aim===i,`<b>${m}${w.chain?'<em>'+(i===w.aim?'先':'后')+'</em>':''}</b>
        <small><span>${i?'剑雨反扫妖军':'冲城兽掉头撞帅'}<br></span>第 ${i?'4、8、12':'3、6、9'} 轮</small>`,'',!sortie)).join('');
      options=`<div class="wcLine"><b>点头像分兵 · ${sortie} / 2</b>${act('team','调整阵容 ›')}</div>
        <div class="wcCrew" role="group" aria-label="奇袭队员">${people}</div>
        <div class="wcLine"><b>${sortie?'奇袭目标':'全员留守'}</b>${act('reset','恢复推荐')}</div>
        <div class="wcCamps" role="group" aria-label="奇袭目标">${targets}</div>
        <div class="wcRoute" role="group" aria-label="夺营后的行动">
          ${choice('chain',0,!w.chain,'夺营即返','',!sortie)}${choice('chain',1,w.chain,'连破两营','',!sortie)}
        </div>`;
    }
    const action=w.locked?'':!p.length?act('team','邀请道友','yBtn main'):w.block?act('resume','返回当前组队战','yBtn main'):
      act('start',w.hard?'血月出阵 · 全程自动':'出阵 · 全程自动','yBtn main');
    return `<div class="wcSetup ${modes?'wcUnlocked':''} ${w.hard?'wcNight':''}">
      ${banner(w.hard?'血月围城':title,bosses[w.w]+'　·　'+(w.hard?title+' · 气血 ×'+(1+B.siegeMoon.bonus/100):weekly),w.hard?moonRule:headline)}
      ${modes}${options}<p class="wcHint">${routeHint(w)}</p>
      <div class="wcActions">${action}</div>
      <div class="wcLine"><small>${w.locked?'':w.hard?reward:'免费重试 · '+reward}</small>${record}</div>
      ${ready?policies(w,p):''}${history(w)}${rules(w)}</div>`;
  }

  // Read the exact atlas coordinates used by the main fight and the estate.
  function sprite(i,actor){
    const art=window.YunScenery;
    const cell=actor?art?.dotActor?.(i<0?Number(read().sex==='female'):i+2):art?.dotEnemy?.(i);
    if(!cell)return `<span>${actor?(i<0?'主角':name(i)):G.beasts[i]}</span>`;
    const {cols,name:key}=cell;
    const rows=actor?cell.rows:cols===3?1:key==='dot/m9'?2:6;
    const row=actor?cell.row:Math.floor(cell.start/cols),col=actor?0:cell.start%cols;
    return `<i class="wcDot" style="background-image:url(&quot;${safe(art.sheetUrl(key))}&quot;);background-size:${cols*100}% ${rows*100}%;--wcX:${100*col/(cols-1)}%;--wcY:${100*row/Math.max(1,rows-1)}%;--wcStep:${100/(cols-1)}%"></i>`;
  }
  function gauge(label,v,was,caption=''){
    return `<div><span>${label}<b>${caption||v}</b></span><i style="--wcBefore:${was}%"><i style="width:${v}%"></i></i></div>`;
  }
  // A replay knows the outcome, but each flag may change only on its actual turn.
  function fronts(r,f){
    const active=f.next?1-r.aim:r.aim;
    const taken=[0,1].map(i=>i===r.aim?r.capture:r.second);
    const owned=i=>taken[i]>0&&taken[i]<=f.t;
    const tags=camps.map((camp,i)=>{
      const win=owned(i),fighting=r.out.length&&!f.moved&&i===active;
      const state=win?'held':fighting?'sieging':'';
      const note=win?'已夺':fighting?f.raidHP+'%':'敌占';
      return `<span class="wcPost ${state} ${taken[i]===f.t?'turned':''}" style="--wcLeft:${f.raidHP}%">${camp} ${note}</span>`;
    }).join('');
    const order=!r.out.length?'全员留守正门':names(r.out)+' · '+(f.moved?'已归队':
      owned(active)?(r.second===f.t?'两营尽破':'夺下'+camps[active]):(f.next?'转攻':'奇袭')+camps[active]);
    return {tags,order,count:owned(0)+owned(1)};
  }
  function field(r,f){
    const defs=[-1,...f.onDuty].map((id,j)=>{
      const hp=f.life[id<0?0:1+r.team.indexOf(id)];
      return `<span class="wcFighter wcAlly wcSlot${j} ${hp===0?'fallen':''}" style="--wcLag:${j*60}ms">
        ${sprite(id,true)}<i class="wcLife"><i style="width:${hp}%"></i></i></span>`;
    }).join('');
    const leader=f.strike?`<span class="wcFighter wcBoss ${f.attack?'':'unhurt'}">${sprite(r.w?47:43,false)}</span>`:'';
    const beasts=f.beast?times(3,j=>`<span class="wcFighter wcBoar ${f.flag==='beast'?'turnback':j<f.stopped?'stopped':''}" style="--wcPos:${j}">
      ${sprite(34,false)}</span>`):'';
    const troop=times(Math.min(5,f.mobs),j=>`<span class="wcFighter wcFoe ${j<f.cut?'defeated':'ram'}" style="--wcPos:${j}">
      ${sprite(r.w?46:0,false)}</span>`);
    const ally=f.flag==='rescue'?(r.mob>=0?times(3,j=>`<span class="wcFighter wcVisitor animal" style="--wcPos:${j}">
      ${sprite(r.mob,false)}</span>`):`<span class="wcFighter wcVisitor wcSentry" style="--wcPos:1">${sprite(-1,true)}</span>`):'';
    return `<div class="wcGround" aria-hidden="true">${leader+troop+defs+beasts+ally}</div>`;
  }
  function effects(f,prefs,moon){
    if(prefs.reduced||prefs.eco||prefs.quality===0)return '';
    let effect='';
    if(f.flag==='swords'){
      effect=`<div class="wcSwordRain wcUnison">${times(10,j=>
        `<i style="--wcAngle:${(j-4.5)*6}deg;animation-delay:${Math.abs(j-4.5)*35}ms"></i>`)}</div><i class="wcBurst"></i>`;
    }else if(f.t%4===0){
      const rain=f.flag==='rain';
      effect=`<div class="wcSwordRain ${rain?'':'wcEnemyRain'}">${times(prefs.quality===2?16:9,j=>
        `<i style="left:${31+j*7%54}%;animation-delay:${j*137%400}ms"></i>`)}</div>`;
    }
    if(f.flag==='rescue')effect+='<i class="wcBurst wcAid"></i>';
    if(moon)effect+='<i class="wcBurst wcBlast"></i>';
    if(f.attack)effect+=`<div class="wcDamage">−${n(f.attack)}</div>`;
    if(f.take)effect+=`<div class="wcDamage wcLoss">−${f.take}</div>`;
    return effect;
  }
  function frame(r,k){
    const f=r.frames[k],prefs=fxPrefs(),prior=r.frames[k-1];
    const muted=prefs.reduced||prefs.eco||prefs.quality===0;
    const {tags,order,count}=fronts(r,f);
    const warn=r.hard&&B.siegeMoon.turns.includes(f.t+1)&&count<2&&f.wall&&f.hp;
    const moon=r.hard&&f.events.find(v=>v.includes('血月'));
    const charge=f.spent?'剑阵已发':f.blades===10?'十剑待发':'剑气 '+f.blades+' / 10';
    const hits=f.attack?'妖帅 −'+n(f.attack):'截杀 '+(f.cut+f.stopped)+' 只';
    const details=moon||f.events.filter(v=>!v.startsWith('截杀 ')).join('　')||
      (f.mobs?f.events.join('　'):'妖帅剩余气血 '+f.hp+'%。');
    const alert=warn?'下轮血月 · 每座敌营轰城 '+B.siegeMoon.loss:order;
    return `<div class="wcGauge ${f.wall<=30?'wcRisk':''} ${muted?'wcStill':''}">
        ${gauge('城防',f.wall,prior?.wall??100)}${gauge(bosses[r.w],f.hp,prior?.hp??100,f.strike?f.hp+'%':'未至')}</div>
      <div class="wcStage ${muted?'wcStill':''} ${r.hard?'wcBlood':''} ${!muted&&prefs.shake&&f.take?'wcHit':''}">
        ${scenery()}<div class="wcTags"><span>${r.hard?'血月':'第'} ${f.t} / 12 轮</span>${tags}</div>
        <strong class="wcAlert">${safe(f.subject)}</strong>
        ${field(r,f)}${effects(f,prefs,moon&&count<2)}
      </div>
      <div class="wcSwords ${f.spent?'spent':''}">${times(10,j=>`<i class="${j<f.blades?'lit':''} ${!muted&&j>=(prior?.blades??0)?'new':''}"></i>`)}<span>${charge}</span></div>
      <div class="wcBrief ${moon&&count<2?'wcScorch':''}">
        <strong><span>${hits}</span>${f.leaked?'<span>漏兵 '+f.leaked+'</span>':''}<span>${f.take?'城防 −'+f.take:'城防无损'}</span></strong>
        <div>${safe(details)}</div></div>
      <small class="${warn?'wcOmen':''}">${alert}</small>`;
  }
  function playback(r,k){
    frameIndex=k;
    const replay=replayTime!==null;
    return `<div class="wcLive"><div id="wcFrame">${frame(r,k)}</div>
      <div class="wcLine"><small>${replay?'重看战局 · 不重复结算':'全程自动 · 离开后继续'}</small>
        ${act('skip',replay?'返回战报 ›':'跳过演出 ›')}</div></div>`;
  }
  const threats=['漏兵','冲城兽','剑雨','血月轰城','妖帅震城'];
  function reportPath(r){
    const order=[];
    if(r.capture)order.push([r.capture,'夺'+camps[r.aim]]);
    if(r.second)order.push([r.second,'夺'+camps[1-r.aim]]);
    const swords=r.frames.find(f=>f.flag==='swords');
    if(swords)order.push([swords.t,'万剑归宗']);
    const end=r.frames[r.frames.length-1];
    order.push([end.t,r.rank===3?'斩帅':r.rank===2?'天明':'失守']);
    return `<div class="wcPath">${order.sort((a,b)=>a[0]-b[0]).map(([t,label])=>
      `<span><i>第 ${t} 轮</i>${label}</span>`).join('')}</div>`;
  }
  function advice(r){
    const end=r.frames[r.frames.length-1];
    if(r.rank===3){
      if(r.hard)return '血月斩帅。试试更早斩帅，或保住更多城防。';
      return r.second?'两营尽破，妖军的兵器都转向了妖帅。':'守城斩帅。每周首次斩帅后可挑战血月围城。';
    }
    if(!end.hp)return '斩帅当轮城门也被攻破。先保住城防，至少剩 1 点才算守成。';
    if(r.chain&&r.capture&&!r.second&&r.back)return '转攻'+camps[1-r.aim]+'未成。试试「夺营即返」，让奇兵早些回城'+(r.rank===2?'集火妖帅。':'拦敌。');
    if(r.rank===2)return '天明时妖帅还剩 '+end.hp+'% 气血。'+(r.chain?'可让奇兵早些回城集火。':'试试让留守道友优先集火妖帅。');
    if(r.out.length&&!r.capture)return '守将还剩 '+end.raidHP+'% 气血。'+(r.out.length===1?'可增派一名道友。':'试试派一对有合击的道友出城。');
    const main=r.losses?.indexOf(Math.max(...r.losses));
    if(main===0)return '漏过 '+r.breach+' 只妖兵。试试让留守道友先清小怪。';
    if(main===3)return r.capture?'血月轰城损失最大。试试连破两营，或加快斩帅。':'两处敌营都在轰城，先派人攻下'+camps[r.w]+'。';
    if(main===1||main===2){
      const i=main-1;
      return threats[main]+'造成的损失最大。'+(r.out.length&&r.aim===i?'试试派两位擅长进攻的道友抢先夺营。':'下次优先夺'+camps[i]+'。');
    }
    return !r.out.length?'可派一两位道友去夺'+camps[r.w]+'。':'妖帅第 7、10 轮震城。试试让更多道友集火妖帅。';
  }
  function recap(r){
    const hits=(r.losses??[]).map((v,i)=>v?threats[i]+' −'+v:'').filter(Boolean);
    return `<div class="wcHint">${hits.length?'<div class="wcCosts">'+hits.join('　')+'</div>':''}${advice(r)}</div>`;
  }
  function tacticLog(g){
    // Respect today's relationship visibility without rewriting the archived fight.
    const label=B.comboName({pair:-2,team:g.onDuty.map(id=>({id}))},read());
    return g.tactic.map(line=>safe(line.replace(/(?:同心共命|同袍协力)发动/,label+'发动'))).join('　');
  }
  function report(w){
    const r=w.report,f=r.frames[r.frames.length-1];
    const gain=(r.stored??r.gain).map((v,i)=>v?resources[i]+' +'+v:'').filter(Boolean).join('　');
    const prize=r.hard?(r.week===w.week?'<b>血月 · 本周最佳</b>'+moonScore(w.moon):'往期战报 · 血月围城')+'<small>挑战只记战绩，普通守城奖励已领满。</small>':gain?`<b>${ranks[r.rank]} · 本次获得</b>${gain}`:
      r.stored?'仓库已满。':r.rank===0?'撑过第 4 轮即可获得首档奖励。':'本周已领同档或更高档，未重复发放。';
    const review=`<details class="wcBook"><summary>逐轮战报 · ${r.kills} 只截杀，${r.breach} 只漏过</summary>${r.frames.map(g=>
      `<div class="wcLog"><b>第 ${g.t} 轮　${safe(g.subject)}</b><small>城防 ${g.wall}${g.strike?'　妖帅 '+g.hp+'%':''}</small>
      <p>${g.events.map(safe).join('　')}</p>${g.tactic.length?`<small>${tacticLog(g)}</small>`:''}</div>`).join('')}</details>`;
    const earned=r.earned.length?`<div class="wcSeal inked">长城新刻${r.earned.map(id=>`<b>${B.wallMarks[id]}</b>`).join('')}</div>`:'';
    const moonLink=!r.hard&&w.best===3&&r.week===w.week&&!w.block?act('mode','血月备战','yBtn wcMoonBtn',1):'';
    return `<div class="wcReport ${r.hard?'wcNight':''}">
      ${banner(r.rank>=2?ranks[r.rank]:'城门失守',(r.hard?'血月 · ':'')+weeks[r.w]+' · 第 '+f.t+' 轮',
        r.out.length?names(r.out)+(r.chain?' · 首攻':' · 奇袭')+camps[r.aim]:'全员守正门')}
      <div class="wcMetrics">
        <span><b>${f.wall}</b>剩余城防</span><span><b>${r.kills}</b>截杀妖兵</span>
        <span><b>${f.strike?f.hp+'%':'未至'}</b>妖帅余血</span>
      </div>
      ${reportPath(r)}${recap(r)}
      <div class="wcGain">${prize}${r.stored&&gain?'<small>部分物资已达上限</small>':''}</div>
      <div class="wcActions wcAfter">${act('replay','重看战局','yBtn')}${moonLink}${act('prepare','调整布阵','yBtn main')}</div>
      ${earned}${review}${history(w)}
    </div>`;
  }
  const replayStep=()=>Math.floor((read().clock-replayTime)/1100);
  function persist(){
    if(!save())notify('本机写档失败，请先导出备份，暂勿刷新');
  }
  function render(){
    const w=info(),r=w.report;
    if(!r){reportOpen=false;replayTime=null}
    if(w.running)return playback(r,w.step);
    if(replayTime!==null){
      const k=replayStep();
      if(k>=0&&k<r.frames.length)return playback(r,k);
      replayTime=null;
    }
    if(w.pending){
      reportOpen=true;
      if(active()&&B.wallFinish(read()))persist();
    }
    frameIndex=-1;
    return reportOpen?report(w):setup(w);
  }
  // Replace just the stage on every round. The skip target stays under the finger.
  function pulse(){
    if(!active())return false;
    if(frameIndex<0)return false;
    const w=info(),k=replayTime===null?w.step:replayStep();
    const node=document.getElementById('wcFrame');
    if(!node||!w.report||k<0||k>=w.report.frames.length||replayTime===null&&!w.running){
      refresh(true);return true;
    }
    if(k!==frameIndex){
      node.innerHTML=frame(w.report,k);frameIndex=k;
    }
    return true;
  }
  function leave(){
    tactic=-1;reportOpen=policyOpen=false;replayTime=null;frameIndex=-1;
  }
  function handle(k,id,target){
    if(!active()||target?.isConnected===false)return;
    const s=read(),w=info(),p=s.bonds.party;
    let ok=true,reset=false;
    if(k==='skip'){
      if(replayTime===null&&w.pending){if(B.wallFinish(s))persist()}
      replayTime=null;reportOpen=!!w.report;refresh(true);return;
    }
    if(w.pending||replayTime!==null)return;
    policyOpen=!!target?.closest?.('.wcPolicy');
    switch(k){
    case 'team':return team();
    case 'resume':return s.bonds.raid?resume():hub();
    case 'report':if(w.report)reportOpen=true;return refresh(true);
    case 'prepare':reportOpen=false;return refresh(true);
    case 'replay':if(!w.report)return;replayTime=s.clock;return refresh(true);
    case 'member':if(p.includes(id))tactic=id;return refresh();
    case 'strategy':
      if(tactic!==Math.floor(id/10)||!p.includes(tactic))return;
      ok=B.wallStrategy(s,tactic,id%10);break;
    case 'mode':
      if(id!==0&&id!==1||id===1&&w.best!==3)return;
      ok=B.wallPlan(s,w.aim,w.out,w.chain,id===1);
      if(ok&&reportOpen){reportOpen=false;reset=true}
      break;
    case 'chain':
      if(!w.out.length||id!==0&&id!==1)return;
      ok=B.wallPlan(s,w.aim,w.out,id===1,w.hard);break;
    case 'reset':{
      const hard=w.hard;
      ok=B.wallReset(s);
      if(ok&&hard){const auto=info();ok=B.wallPlan(s,auto.aim,auto.out,false,true)}
      break;
    }
    case 'move':{
      if(!p.includes(id))return;
      const out=w.out.includes(id)?w.out.filter(i=>i!==id):[...w.out.slice(-1),id];
      ok=B.wallPlan(s,w.aim,out,w.chain&&!!out.length,w.hard);break;
    }
    case 'aim':ok=B.wallPlan(s,id,w.out,w.chain,w.hard);break;
    case 'start':
      if(w.block)return notify(w.block);
      ok=B.wallStart(G,s,w.aim,w.out,w.chain,w.hard);reset=true;break;
    default:return;
    }
    if(!ok)notify('战况已变化，请重新布阵');
    else persist();
    refresh(reset);
  }
  return {render,handle,pulse,leave,status,scenery};
};
