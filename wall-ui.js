/* 剑气长城 · The battle and its rewards are committed once in Bonds.
   Live playback and replays only read the saved sequence. They never fight again. */
'use strict';
window.YunWallUI=function({G,read,btn,notify,safe,n,save,fxPrefs,thumb,team,hub,resume,refresh,active}){
  const B=G.Bonds,weeks=B.siegeWeeks,camps=B.siegeMissions,bosses=B.siegeBosses;
  const ranks=['未守住首攻','撑过首攻','守至天明','守城斩帅'];
  const feats=['夺鼓后让冲城兽倒戈并守住长城','只派一人，夺营后守住长城','以 1～10 点城防斩帅','全员留守，守住长城'];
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
      w.locked||(w.best?'本周最佳 · '+ranks[w.best]:'本周尚未守成');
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
    return `<details class="wcBook"><summary>长城刻字　${marks.filter(Boolean).length} / 4</summary>
      ${feats.map((line,i)=>{
        const m=marks[i];
        return `<div class="wcSeal ${m?'inked':''}"><b>${B.wallMarks[i]}</b>
          <div>${line}${m?`<small>${weeks[m.w]} · 余 ${m.wall} 城防<br>${names(m.team)}${m.out.length?' · '+names(m.out)+'夺'+camps[m.aim]:' · 同守城头'}</small>`:''}</div></div>`;
      }).join('')}
      <small>两种战况都斩帅，可得称号「长城守剑人」 · ${(w.wins&1)+(w.wins>>1&1)} / 2</small>
    </details>`;
  }
  function rules(w){
    return `<details class="wcBook"><summary>守城规则与每周奖励</summary>
      <p>长城初始城防 100，每只漏过的小妖扣 6。第 6 轮妖帅出战，第 7、10 轮仍存活时各震城 8 点。城防耗尽立即失守。撑完 12 轮或提前斩帅即可取胜。</p>
      <p>守军可在清兵后拦截冲城兽。奇兵从侧翼进攻一座敌营，夺营当轮即可调转兵器，下一轮回城。第 8 轮末未夺下便撤回。两营只能选一处，另一处始终归敌。</p>
      <p>每截杀一只妖兵亮一柄阵剑。十剑齐明后，在妖帅现身且我方兵器停火的首个回合，万剑齐发。每战一次。</p>
      <p>第 5 轮由${safe(w.aid)||'巡关剑士'}截住前锋。出师妖王可率弟子援战，不占出战位。合击双方需在同一战场，护盾与治疗仅作用于队员。</p>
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
  function setup(w){
    const p=read().bonds.party,ready=!w.locked&&p.length>0;
    const title=weeks[w.w],weekly=w.best?'本周 · '+ranks[w.best]:'每周轮换';
    const headline=w.w?'剑雨扣 25 城防，冲城兽每头扣 5':'冲城兽每头扣 10 城防，剑雨扣 10';
    const record=w.report?act('report','上次战报 ›'):'';
    let options='';
    if(ready){
      const sortie=w.out.length;
      const people=p.map(i=>{
        const away=w.out.includes(i);
        return choice('move',i,away,thumb(i)+'<b>'+name(i)+'</b><small>'+(away?'◆ 奇袭':'留守')+'</small>');
      }).join('');
      const targets=camps.map((m,i)=>choice('aim',i,!!sortie&&w.aim===i,`<b>${m}</b>
        <small>${i?'剑雨反扫妖军':'冲城兽掉头撞帅'}<br>第 ${i?'4、8、12':'3、6、9'} 轮</small>`,'',!sortie)).join('');
      options=`<div class="wcLine"><b>点头像分兵 · ${sortie} / 2</b>${act('team','调整阵容 ›')}</div>
        <div class="wcCrew" role="group" aria-label="奇袭队员">${people}</div>
        <div class="wcLine"><b>${sortie?'奇袭目标':'全员留守'}</b>${act('reset','恢复推荐')}</div>
        <div class="wcCamps" role="group" aria-label="奇袭目标">${targets}</div>`;
    }
    const hint=w.block||(!w.out.length?'两处敌营都会进攻。撑过 12 轮或斩帅。':'主角守门，奇兵最迟第 9 轮归队。撑过 12 轮或斩帅。');
    const action=w.locked?'':!p.length?act('team','邀请道友','yBtn main'):w.block?act('resume','返回当前组队战','yBtn main'):act('start','出阵 · 全程自动','yBtn main');
    return `<div class="wcSetup">${banner(title,bosses[w.w]+'　·　'+weekly,headline)}
      ${options}<p class="wcHint">${safe(hint)}</p>
      <div class="wcActions">${action}</div>
      <div class="wcLine"><small>免费重试 · 每周只补差额</small>${record}</div>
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
  function gauge(label,v,caption=''){
    return `<div><span>${label}<b>${caption||v}</b></span><i><i style="width:${v}%"></i></i></div>`;
  }
  function field(r,f){
    const defs=[-1,...f.onDuty].map((id,j)=>{
      const hp=f.life[id<0?0:1+r.team.indexOf(id)];
      return `<span class="wcFighter wcAlly wcSlot${j} ${hp===0?'fallen':''}" style="--wcLag:${j*60}ms">
        ${sprite(id,true)}<i class="wcLife"><i style="width:${hp}%"></i></i></span>`;
    }).join('');
    const leader=f.strike?`<span class="wcFighter wcBoss">${sprite(r.w?47:43,false)}</span>`:'';
    const beasts=f.beast?times(3,j=>`<span class="wcFighter wcBoar ${f.flag==='beast'?'turnback':j<f.stopped?'stopped':''}" style="--wcPos:${j}">
      ${sprite(34,false)}</span>`):'';
    const troop=times(Math.min(5,f.mobs),j=>`<span class="wcFighter wcFoe ${j<f.cut?'defeated':'ram'}" style="--wcPos:${j}">
      ${sprite(r.w?46:0,false)}</span>`);
    const ally=f.flag==='rescue'?times(3,j=>`<span class="wcFighter wcVisitor ${r.mob>=0?'animal':''}" style="--wcPos:${j}">
      ${r.mob>=0?sprite(r.mob,false):sprite(-1,true)}</span>`):'';
    return `<div class="wcGround" aria-hidden="true">${leader+troop+defs+beasts+ally}</div>`;
  }
  function effects(f,prefs){
    if(prefs.reduced||prefs.eco||prefs.quality===0)return '';
    const rain=f.flag==='swords'||f.flag==='rain';
    let effect=rain?`<div class="wcSwordRain">${times(prefs.quality===2?20:11,j=>
      `<i style="left:${30+j*7%61}%;animation-delay:${j*137%420}ms"></i>`)}</div>`:'';
    if(f.attack)effect+=`<div class="wcDamage">−${n(f.attack)}</div>`;
    if(f.take)effect+=`<div class="wcDamage wcLoss">−${f.take}</div>`;
    return effect;
  }
  function frame(r,k){
    const f=r.frames[k],prefs=fxPrefs();
    const muted=prefs.reduced||prefs.eco||prefs.quality===0;
    const camp=!r.out.length?'全员守城':camps[r.aim]+' · '+
      (f.moved?f.reinforced?'已合兵':'已撤回':f.reinforced?'已夺营':'守将余 '+f.raidHP+'%');
    const charge=f.spent?'剑阵已发':f.blades===10?'十剑待发':'剑气 '+f.blades+' / 10';
    const event=f.events.map(safe).join('　');
    return `<div class="wcGauge ${f.wall<=30?'wcRisk':''}">
        ${gauge('城防',f.wall)}${gauge(bosses[r.w],f.hp,f.strike?f.hp+'%':'未至')}</div>
      <div class="wcStage ${muted?'wcStill':''} ${!muted&&prefs.shake&&f.take?'wcHit':''}">
        ${scenery()}<div class="wcTags"><span>第 ${f.t} / 12 轮</span><span>${camp}</span></div>
        <strong class="wcAlert">${safe(f.subject)}</strong>
        ${field(r,f)}${effects(f,prefs)}
      </div>
      <div class="wcSwords">${times(10,j=>`<i class="${j<f.blades?'lit':''}"></i>`)}<span>${charge}</span></div>
      <div class="wcBrief"><strong>${safe(f.subject)}</strong>${event}</div>
      <small>${r.out.length?names(r.out)+' · '+(f.moved?'已归队':f.reinforced?'夺营成功':'奇袭'+camps[r.aim]):'全员留守正门'}</small>`;
  }
  function playback(r,k){
    frameIndex=k;
    const replay=replayTime!==null;
    return `<div class="wcLive"><div id="wcFrame">${frame(r,k)}</div>
      <div class="wcLine"><small>${replay?'重看战局 · 不重复结算':'全程自动 · 离开后继续'}</small>
        ${act('skip',replay?'返回战报 ›':'跳过演出 ›')}</div></div>`;
  }
  function advice(r){
    if(r.rank===3)return r.capture?'第 '+r.capture+' 轮夺下'+camps[r.aim]+'，全军合力斩帅。':'长城仍在，妖帅已伏诛。';
    if(r.rank===2)return '天已破晓。换上更擅长集火的道友，争取在天亮前斩帅。';
    if(!r.out.length)return '敌军两营都在进攻。可派一两位道友去夺'+camps[r.w]+'。';
    if(!r.capture)return '奇兵未能夺营。'+(r.out.length===1?'可增派一名道友。':'试试让奇兵集火守将。');
    if(r.aim!==r.w)return '改夺'+camps[r.w]+'，拦下这周最伤城门的攻势。';
    return r.breach?'城门前有漏兵。试试把留守道友的战术改为先清小怪。':'保住留守队伍，争取更早斩帅。';
  }
  function tacticLog(g){
    // Respect today's relationship visibility without rewriting the archived fight.
    const label=B.comboName({pair:-2,team:g.onDuty.map(id=>({id}))},read());
    return g.tactic.map(line=>safe(line.replace(/(?:同心共命|同袍协力)发动/,label+'发动'))).join('　');
  }
  function report(w){
    const r=w.report,f=r.frames[r.frames.length-1];
    const gain=(r.stored??r.gain).map((v,i)=>v?resources[i]+' +'+v:'').filter(Boolean).join('　');
    const prize=gain?`<b>${ranks[r.rank]} · 本次获得</b>${gain}`:
      r.stored?'仓库已满。':r.rank===0?'撑过第 4 轮即可获得首档奖励。':'本周已领同档或更高档，未重复发放。';
    const review=`<details class="wcBook"><summary>逐轮战报 · ${r.kills} 只截杀，${r.breach} 只漏过</summary>${r.frames.map(g=>
      `<div class="wcLog"><b>第 ${g.t} 轮　${safe(g.subject)}</b><small>城防 ${g.wall}${g.strike?'　妖帅 '+g.hp+'%':''}</small>
      <p>${g.events.map(safe).join('　')}</p>${g.tactic.length?`<small>${tacticLog(g)}</small>`:''}</div>`).join('')}</details>`;
    const earned=r.earned.length?`<div class="wcSeal inked">长城新刻${r.earned.map(id=>`<b>${B.wallMarks[id]}</b>`).join('')}</div>`:'';
    return `<div class="wcReport">
      ${banner(r.rank>=2?ranks[r.rank]:'城门失守',weeks[r.w]+' · 第 '+f.t+' 轮',
        r.out.length?names(r.out)+' · 奇袭'+camps[r.aim]:'全员守正门')}
      <div class="wcMetrics">
        <span><b>${f.wall}</b>剩余城防</span><span><b>${r.kills}</b>截杀妖兵</span>
        <span><b>${f.strike?f.hp+'%':'未至'}</b>妖帅余血</span>
      </div>
      <p class="wcHint">${advice(r)}</p>
      <div class="wcGain">${prize}${r.stored&&gain?'<small>部分物资已达上限</small>':''}</div>
      <div class="wcActions">${act('replay','重看战局','yBtn')}${act('prepare','调整布阵','yBtn main')}</div>
      ${earned}${history(w)}${review}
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
    case 'reset':ok=B.wallReset(s);break;
    case 'move':{
      if(!p.includes(id))return;
      const out=w.out.includes(id)?w.out.filter(i=>i!==id):[...w.out.slice(-1),id];
      ok=B.wallPlan(s,w.aim,out);break;
    }
    case 'aim':ok=B.wallPlan(s,id,w.out);break;
    case 'start':
      if(w.block)return notify(w.block);
      ok=B.wallStart(G,s,w.aim,w.out);reset=true;break;
    default:return;
    }
    if(!ok)notify('战况已变化，请重新布阵');
    else persist();
    refresh(reset);
  }
  return {render,handle,pulse,leave,status,scenery};
};
