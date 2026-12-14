/* 云岫问仙 · 界面与本地存档 */
(() => {
'use strict';
const G=window.Yun, $=id=>document.getElementById(id);
const put=(id,v)=>{const el=$(id);if(el&&el.textContent!==String(v))el.textContent=v};
const html=(id,v)=>{const el=$(id);if(el&&el._last!==v){el.innerHTML=v;el._last=v}};
const safe=str=>String(str).replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[k]));
const n=value=>Math.floor(value).toLocaleString('en-US');
const short=x=>x<10000?n(x):x<1e8?+(x/1e4).toFixed(1)+'万':+(x/1e8).toFixed(1)+'亿';
const sum=a=>a.reduce((p,v)=>p+v,0);
const time=t=>new Date(t).toTimeString().slice(0,5);
function duration(ms){
  const secs=Math.ceil(ms/1000);
  return secs>=3600?Math.floor(secs/3600)+'小时'+Math.floor(secs%3600/60)+'分':secs>=60?Math.floor(secs/60)+'分'+secs%60+'秒':secs+'秒';
}
const ico=k=>`<svg class="ico" aria-hidden="true"><use href="#i-${k}"/></svg>`;
const icon=i=>`<i aria-hidden="true" class="sprite s${i}"></i>`;
const beast=i=>`<i aria-hidden="true" class="beast s${i}"></i>`;
const master=i=>`<i aria-hidden="true" class="master m${i}"></i>`;
const btn=(a,txt,cls='btn',id='',disabled=false)=>`<button data-a="${a}" data-id="${id}" class="${cls}" ${disabled?'disabled':''}>${txt}</button>`;
const chip=(amount)=>`<span class="price">${icon(1)}${n(amount)}</span>`;
const toggle=(a,name,on)=>`<button class="toggle" data-a="${a}" role="switch" aria-checked="${on}"><span class="switch"></span>${name}</button>`;
const KEY='yunxiu.save.v1',BACK=KEY+'.backup';
let s, lost=false, storageOK=true,paused=false,storedAt=0,view='home',tabId=-1,modal='',toastTimer,tx=0;
let recycledIds=[],selectedSlot=-1,roleChoice='male',realmTarget=0;
const el=$('popup');
try {
  let raw=localStorage.getItem(KEY);
  if(raw) {try{s=G.restore(raw)}catch{lost=true;const old=localStorage.getItem(BACK);if(old)s=G.restore(old)}}
}catch{storageOK=false}
const newPlayer=!s;
if(!s)s=G.fresh();
const offline=G.advance(s,Date.now());
function save(){
  if(paused)return;
  try {
    const raw=localStorage.getItem(KEY);
    if(raw&&Date.now()-storedAt>30000&&!lost){localStorage.setItem(BACK,raw);storedAt=Date.now()}
    lost=false;
    localStorage.setItem(KEY,JSON.stringify(s));storageOK=true;
  }catch{storageOK=false}
}
function notify(txt,tone=''){
  const dest=el.open?$('insideNote'):$('toast');
  if(!dest)return;
  if(dest!==$('toast'))$('toast').className='notice';
  dest.textContent=txt;dest.className='notice show '+tone;
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>dest.className='notice',2300);
}
let sound;
function clickFx(){
  if(s.quiet||!window.AudioContext)return;
  try{
    sound??=new AudioContext();if(sound.state==='suspended')sound.resume();
    const clip=sound.createBuffer(1,Math.floor(sound.sampleRate*.065),sound.sampleRate),wave=clip.getChannelData(0);
    for(let j=0;j<wave.length;j++)wave[j]=(Math.random()-.5)*.18*Math.exp(-j*7/wave.length);
    const source=sound.createBufferSource(),filter=sound.createBiquadFilter();
    filter.type='bandpass';filter.frequency.value=1550;filter.Q.value=1.4;
    source.buffer=clip;source.connect(filter);filter.connect(sound.destination);source.start();
  }catch{}
}
const menu=[['home','洞府',4],['zones','秘境',5],['bag','行囊',6],['sect','宗门',7],['spells','法术',15],['pills','丹房',14]];
$('nav').innerHTML=menu.map(([id,name,i])=>`<button class="navItem" id="nav-${id}" data-a="${id}">${icon(i)}<span>${name}</span><i class="dot" hidden></i></button>`).join('');
function glow(id,on){$('nav-'+id).querySelector('.dot').hidden=!on}
function popup(title,markup,key='info'){
  modal=key;
  el.dataset.page=key;
  el.innerHTML=`<div class="popTitle"><h3>${title}</h3><button aria-label="关闭" data-a="close" class="cross">${ico('close')}</button></div><div class="popbody">${markup}</div><div id="insideNote" class="notice" role="status"></div>`;
  el.setAttribute('aria-label',title);
  if(!el.open)el.showModal();el.scrollTop=0;
}
function close(){if(paused)return;if(el.open)el.close();modal=''}
function float(txt,cl=''){
  const f=document.createElement('span');f.className='gain '+cl;f.textContent=txt;
  $('float').append(f);setTimeout(()=>f.remove(),1450);
}
function drawHUD(){
  const p=G.stats(s),level=G.rank(s.lv),cap=G.need(s.lv),max=s.lv===G.MAX,full=s.xp>=cap;
  const gate=G.atGate(s),target=G.realms[G.realm(s.lv)+1];
  document.body.dataset.hero=s.sex||'male';
  put('name',s.name);put('member',G.schools[s.sect]?.name||'散修');
  put('power',short(p.power));put('stones',short(s.stones));put('pills',short(sum(s.pills)));
  $('audio').setAttribute('aria-pressed',String(!s.quiet));html('audio',ico(s.quiet?'mute':'audio'));
  put('rank',level);
  put('rate',max?'九境圆满':full?(gate?'九重圆满 · 待破境':'修为已足 · 可升重'):'自动修炼中 · +'+G.rate(s)+' 修为/秒');
  put('xp',max?'圆满':short(s.xp)+' / '+short(cap));
  const progress=max?100:Math.min(100,s.xp/cap*100);
  $('fill').style.width=progress+'%';$('cultivation').setAttribute('aria-valuenow',Math.floor(progress));
  $('auto').setAttribute('aria-checked',s.auto);$('auto').disabled=max;
  html('auto','<span class="switch"></span>自动升重');
  const wait=!full&&s.nextTap>s.clock;
  html('meditate',ico(max||gate&&full?'spark':'lotus')+(max?'境界一览':full?(gate?'突破'+target:'突破一重'):wait?'调息中':'凝神吐纳'));
  $('meditate').classList.toggle('cool',wait);
  $('meditate').disabled=wait;
  const m=G.missions[s.quest],done=m&&m[3](s);
  html('task',icon(3)+`<span><strong>${m?'仙途指引':'仙途圆满'}</strong><small class="${done?'ready':''}">${m?(done?'领取奖励 · 灵石 ×'+m[4]:m[1]):'查看成就'}</small></span>`);
  html('lines',s.logs.slice(0,3).map(l=>`<span class="${safe(l.tone)}"><time>${time(l.time)}</time>${safe(l.text)}</span>`).join(''));
  html('effects',[1,2].filter(i=>s.buffs[i]>s.clock).map(i=>btn('pills',icon(G.pills[i].icon)+duration(s.buffs[i]-s.clock),'buff')).join(''));
  const zone=s.run?.z??s.result?.z??G.zones.filter(z=>!G.lock(s,z.i)).at(-1).i;
  const creature=s.run?G.foe(s.run).id:G.zones[zone].mobs[2];
  const trial=G.gates[s.run?.trial||s.result?.trial]?.trial;
  $('hunt').classList.toggle('on',!!s.run);
  html('hunt',`<span class="rim">${beast(creature)}</span><span><strong>${trial?.title||G.zones[zone].name}</strong><small>${s.run?(trial?'试炼中':'战斗中 · '+(s.run.w+1)+'/3'):s.result?'查看战果':'秘境历练'}</small></span>`);
  glow('bag',G.bestSet(s).some((v,i)=>v!==s.equip[i]));
  glow('spells',G.spells.some(sp=>sp.school===s.sect&&!s.known[sp.id]&&s.lv>=sp.lv&&s.stones>=sp.price));
  glow('zones',!!(s.run||s.result));
  document.body.classList.toggle('reduce',!!s.reduced);
}
function openView(which){
  close();
  view=which;const isHome=view==='home';
  $('sheet').hidden=isHome;$('underlay').hidden=isHome;$('home').hidden=!isHome;
  menu.forEach(([v])=>$('nav-'+v).setAttribute('aria-current',String(view===v)));
  if(which==='bag')selectedSlot=-1;
  if(which==='spells')tabId=s.sect<0?0:s.sect;
  if(!isHome){drawSheet(true);$('sheet').scrollTop=0}
  drawHUD();
}
function panel(title,inner,extra=''){
  return `<div class="panelTitle"><span class="orn"></span><h2>${title}</h2><span class="orn mirror"></span><button aria-label="回到洞府" class="cross" data-a="home">${ico('close')}</button></div><div class="content ${extra}">${inner}</div>`;
}
function drawSheet(reset=false) {
  if(view==='home')return;
  const render={zones:adventure,bag:bag,sect:schools,spells:skills,pills:alchemy}[view];
  const pos=reset?0:$('sheet').scrollTop;
  const markup=render();
  if(reset||$('sheet')._last!==markup){
    const prev=$('sheet').contains(document.activeElement)?document.activeElement:null;
    html('sheet',markup);$('sheet').scrollTop=pos;
    if(prev)Array.from($('sheet').querySelectorAll('button')).find(b=>b.dataset.a===prev.dataset.a&&b.dataset.id===prev.dataset.id)?.focus({preventScroll:true});
  }
}
function journal(){
  return s.logs.map(l=>`<div class="entry ${safe(l.tone)}"><time>${time(l.time)}</time> ${safe(l.text)}</div>`).join('');
}
function showTask(){
  const m=G.missions[s.quest];
  if(!m)return showProfile();
  popup('仙途指引',`<div class="summary">${icon(3)}<h4>${m[0]}</h4><p>${m[1]}</p><p class="gold">奖励 ${chip(m[4])}</p></div><div class="actions">${m[3](s)?btn('claim','领取奖励','btn primary'):btn('go','前往'+menu.find(x=>x[0]===m[2])[1],'btn primary',m[2])}</div>`,'task');
}
function showRoles(){
  roleChoice=s.sex||'male';
  popup(s.sex?'切换形象':'选择角色',`
    <div class="roleChoices">
      ${[['male','男修'],['female','女修']].map(([gender,title])=>`<button data-a="pickRole" data-id="${gender}" class="roleChoice" aria-pressed="${gender===roleChoice}">
        <i class="sprite s0 ${gender}" aria-hidden="true"></i>
        <strong>${title}</strong><span class="chosenMark">${ico('check')}</span>
      </button>`).join('')}
    </div>
    <label class="nameField">道号<input id="heroName" value="${safe(s.name)}" maxlength="8" autocomplete="off"></label>
    <p class="hint">${newPlayer&&!s.sex?'两种形象属性相同，点击左上角头像可随时更换。':'切换形象会保留境界、装备、宗门和全部修行进度。'}</p>
    <div class="actions">${btn('confirmRole',s.sex?'确认更换':newPlayer?'踏入仙途':'继续修行','btn primary roleCTA')}</div>`,'roles');
}
function choosePortrait(sex){
  roleChoice=sex;
  el.querySelectorAll('.roleChoice').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===sex)));
}
function showProfile(){
  const st=G.stats(s);
  popup('道友名录',`<div class="summary"><span class="avatar">${icon(0)}</span><h4>${safe(s.name)} ${btn('rename',ico('edit')+'改名','link')}</h4><p>${G.rank(s.lv)} · ${G.schools[s.sect]?.name||'散修'}</p></div>
    <div class="facts">${[['战力',n(st.power)],['气血',n(st.hp)],['攻击',n(st.atk)],['防御',n(st.def)],['暴击率',st.crit+'%'],['击败妖兽',n(s.kills)],['通关秘境',n(sum(s.clears))+' 次'],['仙途指引',s.quest+' / '+G.missions.length]].map(([k,v])=>`<span>${k} <b>${v}</b></span>`).join('')}</div>
    <div class="actions profileLinks">${btn('roles','切换形象','btn smallbtn') }${btn('realms','九境图 · 破境条件','btn smallbtn')}</div>
    <div class="actions">${btn('bag','查看装备')}${btn('spells','查看法术','btn primary')}</div>`);
}
function offReport(e){
  popup('归山有获',`<div class="summary">${icon(4)}<h4>离线 ${duration(e.delta)}</h4><p class="jade">静修获得 ${n(e.amount)} 修为</p>${e.gain?'<p>连升 '+e.gain+' 重，现为'+G.rank(s.lv)+'</p>':''}</div>
  ${e.kills?`<div class="facts"><span>击败 <b>${n(e.kills)}</b></span><span>灵石 <b>+${n(e.stones)}</b></span><span>装备掉落 <b>${n(e.gear)} 件</b></span><span>战况 <b>${s.run?'连战中':'已结束'}</b></span></div>`:''}
  <p class="hint">每次离线最多结算 8 小时，收益已自动入账。${G.atGate(s)&&s.xp>=G.need(s.lv)?'本境修为已满，额外修为已保留，请在九境图中破境。':''}</p>
  <div class="actions">${!s.sex?btn('roles','选择角色','btn primary'):btn('close','继续修行','btn primary')}${G.atGate(s)?btn('realms','查看九境图'):''}</div>`);
}

const realmIcon=i=>`<i aria-hidden="true" class="realmIcon" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></i>`;
const pathNames=['筑基','蜕变','超脱'];
const phaseText=['引气入体','筑立道基','凝气成丹','丹破婴生','元神显化','炼神还虚','形神合一','万法归一','九劫归真'];
function showRealms(to=Math.min(8,G.realm(s.lv)+1)){
  realmTarget=to;
  popup('九境图',`<div class="pathHead"><strong id="pathRank"></strong><small>九境各九重</small></div>
    <div id="pathMap" class="pathMap"></div>
    <div class="pathDetail" id="pathDetail"></div>`,'realms');
  drawRealms();
}
function conditionLine(r,enacted){
  const met=enacted||r.ok;
  const amount=short(r.cost?r.value:Math.min(r.value,r.goal))+' / '+n(r.goal);
  const jump={zones:'秘境',spells:s.sect<0?'拜师':'法术',bag:'行囊',pills:'丹房'}[r.page];
  let extra='';
  if(!met&&jump)extra=btn('requirement',jump+' ›','reqLink',r.page==='spells'&&s.sect<0?'sect':r.page);
  if(!enacted&&r.kind==='elixirs'){
    const counts=G.pills.map((p,i)=>`<small class="${s.pills[i]>=r.goal?'jade':'red'}">${p.name} ${Math.min(s.pills[i],r.goal)}/${r.goal}</small>`).join('');
    if(met)extra='<b>已备齐</b>';
    return `<div class="req ${met?'met':''}"><i>${met?ico('check'):''}</i><span>${r.label}</span>${extra}</div><div class="pillCheck">${counts}</div>`;
  }
  const count=enacted?'已达成':r.kind==='trial'?(r.ok?'已通过':'待挑战'):amount;
  return `<div class="req ${met?'met':''}"><i>${met?ico('check'):''}</i><span>${r.label}</span><b>${count}</b>${extra}</div>`;
}
function drawRealms(){
  const to=realmTarget,current=G.realm(s.lv),done=to<=current,gate=G.gates[to];
  const next=to===current+1,ready=next&&G.atGate(s)&&s.xp>=G.need(s.lv);
  put('pathRank',G.rank(s.lv)+' · '+(s.lv+1)+' / 81');
  html('pathMap',G.realms.map((name,i)=>`<button class="phase ${i<current?'past':i===current?'now':''}" data-a="phase" data-id="${i}" aria-pressed="${i===to}">
    ${realmIcon(i)}<span><strong>${name}期</strong><small>${i===current?'当前':i<current?'已至':i===current+1?'下一境':phaseText[i]}</small></span>
  </button>`).join(''));
  const conditions=gate?G.requirements(s,to):[];
  const trial=gate?.trial,can=ready&&conditions.every(r=>r.ok);
  const trialPending=trial&&!done&&s.trialWon!==to;
  let action='';
  if(next&&trialPending){
    if(s.run)action=btn('zones',s.run.trial?'返回试炼':'查看当前战斗','btn primary');
    else action=btn('trialInfo','挑战'+trial.title,'btn primary',to,!ready);
  }else if(next)action=btn('breakthrough','突破至'+G.realms[to]+'期','btn primary',to,!can);
  else if(current<8)action=btn('phase','查看下一境','btn',current+1);
  else action=btn('close','继续修行','btn');
  const tier=Math.floor(to/3),title=gate?gate.name:phaseText[0];
  const extra=to===8&&s.lv===G.MAX?'渡劫九重圆满，已达仙途之巅。':
    done?'已踏入'+G.realms[to]+'期。'+(to===current&&current===8?'修至渡劫九重即为圆满。':''):
    !next?'按顺序逐境突破，可提前准备所需物品。':
    can?(conditions.some(r=>r.cost)?'确认后扣除列明的消耗品，多余修为保留。':'破境不消耗物品，多余修为保留。'):
    trialPending?'九重修为满后可挑战，落败可重试，破境时再扣材料。':'小境界可自动升重，大境界需在此确认。多余修为保留。';
  html('pathDetail',`
    <div class="rite"><h4>${G.realms[to]} · ${title}</h4><small>${['下','中','上'][tier]}三境 · ${pathNames[tier]}</small></div>
    ${gate?`<div class="req ${done||ready?'met':''}"><i>${done||ready?ico('check'):''}</i><span>${G.rank(to*9-1)}修为满</span><b id="pathXp"></b></div>`:''}
    ${conditions.map(r=>conditionLine(r,done)).join('')}
    <p class="hint">${extra}</p><div class="actions">${action}</div>`);
  if(gate)put('pathXp',done||ready?'已达成':s.lv===to*9-1?n(s.xp)+' / '+n(G.need(s.lv)):'未达成');
}
function showTrial(to){
  const t=G.gates[to].trial,m=G.foe({trial:to});
  popup(t.title,`<div class="summary"><span class="rim">${beast(m.id)}</span><h4>${G.beasts[m.id]} · 法相</h4>
    <p>气血 ${n(m.hp)}　攻击 ${n(m.atk)}　防御 ${n(m.def)}</p></div>
    <div class="desc"><strong>每四回合发动「${G.powers[t.z][0]}」</strong>${G.powers[t.z][1]}。</div>
    <p class="hint">单独挑战一位守关法相，可御剑助战。胜利后回九境图破境。试炼不连战，无掉落，失败或撤离不扣材料。</p>
    <div class="actions">${btn('realms','返回') }${btn('trial','开始试炼','btn primary',to)}</div>`);
}

function adventure(){
  if(s.run)return battle();
  if(s.result)return resultPanel();
  return panel('秘境历练',`<div class="bar"><span class="gold">${ico('sword')} 战力 ${n(G.stats(s).power)}</span>${toggle('repeat','自动连战',s.repeat)}</div>
    <div class="zones">${G.zones.map(z=>{
      const lock=G.lock(s,z.i),b=z.mobs[2];
      return `<button class="zone ${lock?'locked':''}" style="--color:${z.color}" data-a="zone" data-id="${z.i}">
      ${beast(b)}<span class="ztext"><strong>${z.name}</strong><small>${lock?ico('lock')+lock:s.clears[z.i]?'通关 '+n(s.clears[z.i])+' 次':'可挑战'}</small></span></button>`;
    }).join('')}</div><p class="hint">每处秘境有三场战斗。击败首领必得装备和丹药，首通另有灵石。</p>`,'map');
}
function zoneInfo(i){
  const z=G.zones[i],locked=G.lock(s,i);
  popup(z.name,`<div class="foes">${z.mobs.map((a,j)=>`<div>${beast(a)}<small>${j===2?'首领 · ':''}${G.beasts[a]}</small></div>`).join('')}</div>
  <p class="centertext">${z.desc}</p><p class="hint">首领每四回合施放「${G.powers[i][0]}」，${G.powers[i][1]}。</p><div class="bar"><span>建议战力 <b class="gold">${n(z.scale*210)}</b></span><span>当前 <b class="jade">${n(G.stats(s).power)}</b></span></div>
  <div class="lootLine">${icon(8)}${icon(9)}${icon(10)}${icon(11)}${icon(2)}${icon(1)}</div>
  <p class="hint">可获得${z.prefix}装备、三种丹药和灵石。${!s.clears[i]?'首次通关额外获得 '+50*(1+i)+' 灵石。':''}落败也能保留已得物品。</p>
  <div class="actions">${locked?btn('close',locked,'btn quiet'):btn('start','进入秘境','btn primary',i)}</div>`,'zone');
}
function hpbar(now,max){
  return `<div class="health"><i style="width:${Math.max(0,Math.min(100,now/max*100))}%"></i></div><span class="life">${n(now)} / ${n(max)}</span>`;
}
function battle(){
  const b=s.run,z=G.zones[b.z],m=G.foe(b),p=G.stats(s),r=b.reward,trial=G.gates[b.trial]?.trial;
  const skills=s.active.map(id=>G.spells[id].name).join(' · ');
  return panel(trial?.title||z.name,`<div class="bar"><span class="gold">${trial?'破境试炼':(b.w===2?'首领':'遭遇')+' · '+(b.w+1)+' / 3'}</span><span>${trial?'目标 · '+G.realms[b.trial]+'期':'已通关 '+n(b.wins)+' 次'}</span>${btn('speed',s.speed+' 倍速','btn smallbtn')}</div>
    <div class="arena" style="--color:${z.color}">
      <div class="unit" id="playerUnit"><div class="rim">${icon(0)}</div><strong>${safe(s.name)}</strong>${hpbar(b.hp,p.hp)}</div>
      <div class="clash">${icon(5)}<small>第 ${b.turn+1} 回合</small></div>
      <div class="unit enemy" id="foeUnit"><div class="rim">${beast(m.id)}</div><strong>${G.beasts[m.id]}</strong>${hpbar(b.enemy,m.hp)}</div>
    </div>
    <div class="fightMsg">${b.between?(b.w===2?'已通关，即将再次进入':'妖兽已败，前往下一场'):b.w===2&&b.turn%4===3?'<span class="red">蓄力 · '+G.powers[b.z][0]+'，'+G.powers[b.z][1]+'</span>':skills?'自动施法 · '+skills:'自动战斗中 · 拜入宗门可习得法术'}</div>
    <div class="battleLog">${b.history.slice(0,3).map(t=>'<p>'+safe(t)+'</p>').join('')}</div>
    ${trial?'':`<div class="haul">${chip(r.stones)}<span>${icon(9)}${r.gear}</span><span>${icon(2)}${sum(r.pills)}</span></div>`}
    <div class="bar combatBtns ${trial?'trialBtns':''}">${btn('leave','撤离','btn quiet')}${btn('assist',b.cooldown?'冷却 '+b.cooldown+' 回合':'御剑助战','btn primary','',!!(b.between||b.cooldown))}${trial?'':toggle('repeat','连战',s.repeat)}</div>
    <p class="hint">${trial?'胜利后可回九境图继续破境。试炼不会消耗破境材料。':'切换页面后仍会作战。连战会自动重进，直至落败或撤离。'}</p>`,'fight');
}
function resultPanel(){
  const {status,z,wins,reward:r,trial}=s.result;
  if(trial){
    const won=status==='win';
    return panel(won?'试炼通过':status==='leave'?'已退出试炼':'试炼未过',`
      <div class="summary"><span class="rim">${beast(G.zones[z].mobs[2])}</span><h4>${G.gates[trial].trial.title}</h4>
        <p>${won?'法相已破，胜绩已记入九境图。':'破境材料已保留。可精进法术或服用赤阳丹再战。'}</p></div>
      <div class="actions">${btn('worldmap','返回秘境')}${won?btn('realms','前往破境','btn primary'):btn('trial','再次试炼','btn primary',trial)}</div>`,'outcome');
  }
  const title={win:'秘境通关',loss:'惜败归来',leave:'平安归山'}[status]||'历练结束';
  return panel(title,`<div class="summary"><span class="rim">${beast(G.zones[z].mobs[2])}</span><h4>${G.zones[z].name} · 击败 ${n(r.kills)} 只妖兽</h4>
    <span class="jade">${wins?'成功通关 '+n(wins)+' 次 · ':''}战利品已存入行囊</span></div>
    <div class="lootGrid">${[[1,'灵石',r.stones],[9,'装备',r.gear],...G.pills.map((p,i)=>[p.icon,p.name,r.pills[i]]),[4,'修为',r.xp]].filter(x=>x[2]).map(([i,t,v])=>`<div>${icon(i)}<span>${t}</span><b>+${n(v)}</b></div>`).join('')}</div>
    ${r.top?`<p class="centertext q${r.top.q}">本次最佳掉落 · ${G.qualities[r.top.q]}${G.itemName(r.top)}</p>`:''}
    ${r.recycled?'<p class="hint">背包已满，自动分解了 '+r.recycled+' 件多余装备，所得灵石计入总数。</p>':''}
    ${status==='loss'?'<p class="hint">强化已有装备或服用赤阳丹，能提升下一次挑战的胜算。</p>':''}
    <div class="actions">${btn('worldmap','返回秘境')}${btn('resultBag','整理行囊')}${btn('start','再次挑战','btn primary',z)}</div>`,'outcome');
}
function schools(){
  return panel('仙门择师',`<div class="sectGrid">${G.schools.map((c,i)=>`<article class="school ${s.sect===i?'current':''}">
    ${master(i)}<div class="schoolText"><h3>${c.name}</h3><p>${c.motto}</p>
    <p class="jade">${c.skill} · ${c.perk}</p>
    ${btn('school',s.sect===i?'本门法术':s.sect<0?'拜入宗门':'转入此宗',s.sect===i?'btn primary':'btn',i)}</div></article>`).join('')}</div>
    <p class="hint">首次拜师免费。转宗需 300 灵石，保留已学法术，但只有当前宗门的加成生效。</p>`,'schools');
}
function schoolDetail(i){
  const c=G.schools[i];
  if(s.sect===i)return openView('spells');
  popup(c.name,`<div class="summary">${icon(c.icon)}<h4>${c.perk}</h4></div>
    ${G.spells.filter(sp=>sp.school===i).map(sp=>`<div class="desc"><strong>${sp.name}</strong><small>${spellText(sp)}</small></div>`).join('')}
    <p class="hint">${s.sect<0?'首次入门无需灵石，首门法术免费学习。':'转宗将花费 300 灵石，之前学过的法术仍可使用。'}</p>
    <div class="actions">${btn('join',s.sect<0?'确认拜师':'确认转宗','btn primary',i)}</div>`);
}
function spellText(sp){
  const f=G.skillFactor(s,sp.id);
  return `冷却 ${sp.cd} 回合，造成 ${Math.round(100+100*sp.mul*f)}% 攻击伤害${sp.heal?'，回复 '+Math.round(sp.heal*f*100)+'% 气血':''}${sp.stun?'，定身 1 回合':''}`;
}
function skills(){
  return panel('法术研习',`<div class="tabs">${G.schools.map((v,i)=>btn('tab',v.name,'tab '+(i===tabId?'chosen':''),i)).join('')}</div>
    <div class="activeSkills"><span>自动施放</span>${[0,1].map(j=>{const id=s.active[j];return id!=null?btn('skill',G.spells[id].name+' '+ico('close'),'slot',id):'<span class="emptySlot">空位</span>'}).join('')}</div>
    <div class="spellList">${G.spells.filter(sp=>sp.school===tabId).map(sp=>{
      const id=sp.id,v=s.known[id],active=s.active.includes(id),can=s.lv>=sp.lv;
      const unlock=!can?G.rank(sp.lv)+'解锁':v===5?'已圆满':G.price(s,id)===0?'免费学习':(v?'精进':'学习')+chip(G.price(s,id));
      return `<div class="spell"><div class="token t${tabId}">${icon([[8,5,15],[13,10,2],[11,3,12]][tabId][id%3])}</div><div class="spdesc"><h4>${sp.name} <small>${v?'第'+'一二三四五'[v-1]+'重':'未学'}</small></h4><p>${spellText(sp)}</p></div>
       <div class="spBtns">${v?btn('skill',active?'卸下':'装配','btn smallbtn',id):''}${s.sect===tabId?btn('learn',unlock,'btn smallbtn primary',id,!can||v===5):!v?btn('school',s.sect<0?'前往拜师':'转宗学习','btn smallbtn',tabId):''}</div></div>`;
    }).join('')}</div>
    <p class="hint">最多装配两门。每回合自动施放首个就绪法术，法术精进可提升伤害及回复量。</p>`,'study');
}
function alchemy(){
  return panel('丹房',`<div class="bar"><span>丹药 <b class="gold">${n(sum(s.pills))}</b> 枚</span>${chip(s.stones)}</div>
    ${G.pills.map((p,i)=>`<div class="spell pill"><div class="token">${icon(p.icon)}</div><div class="spdesc"><h4>${p.name} <small>× ${n(s.pills[i])}</small></h4><p>${p.desc}</p>
    <small class="jade" id="pill-info-${i}">${pillStatus(i)}</small></div>
    <div class="spBtns">${btn('craft','炼制'+chip(p.cost),'btn smallbtn',i)}${btn('use','服用','btn primary smallbtn',i,!s.pills[i]||(i===0&&s.lv===G.MAX))}</div></div>`).join('')}
    <p class="hint">以灵石炼丹，必定成功。秘境首领也会随机掉落一枚丹药。</p>`,'alchemy');
}
function pillStatus(i){
  if(i===0)return s.lv===G.MAX?'境界已圆满':'本次修为 +'+n(Math.round(120*G.rate(s)));
  return s.buffs[i]>s.clock?'剩余 '+duration(s.buffs[i]-s.clock):'';
}


function showGear(it,worn=false){
  const i=it.slot,isUp=G.isBetter(it,s.equip[i]);
  return `<button data-a="detail" data-id="${it.id}" class="gear q${it.q}"><span class="token">${icon(8+i)}</span>
  <span class="itemName"><strong>${G.itemName(it)}${worn&&s.forge[i]?' +'+s.forge[i]:''}</strong>
  <small>${G.props[i]} +${n(G.boost(s,it))}</small></span>
    ${!worn&&isUp?'<i class="upgrade">优</i>':''}</button>`;
}
function bag(){
  const p=G.stats(s);
  const list=s.bag.filter(it=>selectedSlot===-1||it.slot===selectedSlot).sort((a,b)=>b.zone-a.zone||b.q-a.q||b.value-a.value);
  return panel('乾坤行囊',`<div class="bar"><b class="gold">已穿戴</b><small>攻击 ${short(p.atk)}　防御 ${short(p.def)}　气血 ${short(p.hp)}</small></div>
    <div class="gears worn">${s.equip.map((it,i)=>it?showGear(it,true):`<button class="gear empty" data-a="filter" data-id="${i}"><span class="token">${icon(i+8)}</span><span>${G.slots[i]}</span></button>`).join('')}</div>
    <div class="bar wrap"><b>装备 ${s.bag.length} / ${G.BAG}</b><div class="actions">${btn('recycle','分解多余','btn smallbtn')}${btn('best','一键穿戴','btn smallbtn primary')}</div></div>
    <div class="tabs">${['全部',...G.slots].map((x,i)=>btn('filter',x,'tab '+(selectedSlot===i-1?'chosen':''),i-1)).join('')}</div>
    ${list.length?`<div class="gears">${list.map(it=>showGear(it)).join('')}</div>`:`<div class="noitems">${icon(6)}<p>${s.bag.length?'该分类暂无装备':'行囊中还没有装备'}</p>${btn('zones','前往秘境','btn')}</div>`}
    <p class="hint">点击已穿戴装备可强化部位，换装保留强化。满包后保留各部位最强装备，多余掉落自动分解。</p>`,'inventory');
}
function detail(id){
  const g=[...s.equip,...s.bag].find(v=>v?.id===id);if(!g){close();notify('装备已分解');return}
  const i=g.slot,old=s.equip[i],worn=old===g,diff=G.boost(s,g)-G.boost(s,old);
  popup(G.slots[i]+'详情',`<div class="summary q${g.q}">${icon(i+8)}<h4>${G.qualities[g.q]} · ${G.itemName(g)}</h4><p>${G.props[i]} +${G.boost(s,g)}
    ${!worn?`<span class="${diff>=0?'jade':'red'}">（${diff>0?'+':''}${diff}）</span>`:' · 已穿戴'}</p></div>
    <div class="desc"><p>来自${G.zones[g.zone].name} · ${G.slots[i]}强化 +${s.forge[i]} / 12</p>
    <small>${worn?'每次强化增加 12% 基础属性，换装后继续生效。':old?'当前穿戴 '+G.itemName(old)+'，'+G.props[i]+' +'+G.boost(s,old):'此部位尚未装备。'}</small></div>
    <div class="actions">${worn?btn('unequip','卸下','btn',i)+btn('forge',s.forge[i]>=12?'强化已满':'强化'+chip(G.forgePrice(s,i)),'btn primary',i,s.forge[i]>=12):btn('oneRecycle','分解'+chip(G.sellPrice(g)),'btn',id)+btn('equip','穿戴','btn primary',id)}</div>`,'item');
}
function confirmRecycle(id){
  const list=id?s.bag.filter(g=>g.id===id):G.recycleList(s);
  if(!list.length){notify('暂无多余装备');return}
  recycledIds=list.map(g=>g.id);
  popup('确认分解',`<p>${id?'分解'+G.itemName(list[0]):'保留已穿戴装备及每个部位的最强装备，分解其余 '+list.length+' 件装备'}，返还 ${chip(list.reduce((p,g)=>p+G.sellPrice(g),0))}。</p><p class="hint">分解后无法找回。</p><div class="actions">${btn('close','取消')}${btn('confirmRecycle','确认分解','btn primary')}</div>`);
}
function settings(){
  popup('洞府设置',`<div class="rule"><span>界面音效</span>${toggle('audio',s.quiet?'关':'开',!s.quiet)}</div>
    <div class="rule"><span>飘叶与灵光</span>${toggle('reduce',s.reduced?'关':'开',!s.reduced)}</div>
    <div class="rule"><span>小境界修为满时</span>${toggle('auto','自动升重',s.auto)}</div>
    <div class="rule"><span>秘境通关后</span>${toggle('repeat','自动连战',s.repeat)}</div>
    <div class="rule"><span>战斗速度</span>${btn('speed',s.speed+' 倍速','btn smallbtn')}</div>
    <div class="rule"><span>角色形象 · ${s.sex==='female'?'女修':'男修'}</span>${btn('roles','切换形象','btn smallbtn')}</div>
    <p class="hint">${storageOK?'进度自动保存在当前浏览器。离线修炼与连战每次最多结算 8 小时。':'当前环境不能保存进度，请及时导出存档。'} 换设备或清理浏览器前请先备份。</p>
    <div class="actions">${btn('export','导出存档')}${btn('import','导入存档')}${btn('guide','玩法说明')}</div>`,'settings');
}
function guide(){
  popup('问仙小记',`<div class="desc"><strong>洞府修炼</strong><p>凝神吐纳能额外获得 5 秒修为。小境界可自动升重。点击左上角头像可以改名、切换男女形象，两者共用存档与属性。</p></div>
    <div class="desc"><strong>秘境历练</strong><p>连续迎战两只妖兽和一位首领。每隔四回合可御剑助战。连战模式会在通关后回满气血再出发，落败不扣物品。</p></div>
    <div class="desc"><strong>修行准备</strong><p>穿戴高属性装备，消耗灵石强化部位。丹房可炼丹、服丹。拜师可学本门法术，每次自动施放首个就绪法术。</p></div>
    <div class="desc"><strong>九境破关</strong><p>从炼气一重修至渡劫九重，共八十一重。每逢九重，修为满后仍会积累。进入九境图，满足条件后手动破境。合体、大乘、渡劫各有一场试炼，通过后再确认破境。</p></div>
    <div class="actions">${btn('realms','查看九境图') }${btn('close','知道了','btn primary')}</div>`);
}
let pending=null;
function exportSave(){
  save();const link=document.createElement('a');
  const url=URL.createObjectURL(new Blob([JSON.stringify(s)],{type:'application/json'}));
  link.href=url;link.download='云岫问仙-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),8000);
}
function importSave(){
  popup('导入存档',`<p class="hint">选择之前导出的 JSON 文件。确认导入前不会覆盖当前进度。</p><input id="file" type="file" accept=".json,application/json"><div id="compare"></div>`,'import');
  $('file').onchange=async e=>{
    pending=null;const f=e.target.files?.[0];if(!f||f.size>200000){notify('请选择正确的存档');return}
    try{
      pending=G.restore(await f.text());
      $('compare').innerHTML=`<div class="desc"><strong>${safe(pending.name)} · ${G.rank(pending.lv)}</strong><p>灵石 ${n(pending.stones)}　累计通关 ${n(sum(pending.clears))} 次</p><small>导入会覆盖当前进度。</small></div><div class="actions">${btn('close','取消')}${btn('acceptImport','确认导入','btn primary')}</div>`;
    }catch{notify('文件无效，已保留当前进度')}
  };
}
function feedback(err,text){
  if(err){notify(err);return false}
  close();if(text)notify(text);return true;
}
function act(a,id,target){
  if(menu.some(([v])=>v===a)){openView(a);return}
  switch(a){
    case 'go':openView(target.dataset.id);if(s.quest===0)notify('点按下方「凝神吐纳」加速修炼');break;
    case 'close':close();break;
    case 'settings':settings();break;
    case 'guide':guide();break;
    case 'profile':showProfile();break;
    case 'roles':showRoles();break;
    case 'pickRole':choosePortrait(target.dataset.id);break;
    case 'confirmRole':{
      const err=G.chooseRole(s,roleChoice,$('heroName').value);
      if(err){notify(err);break}
      close();break;
    }
    case 'realms':showRealms();break;
    case 'phase':realmTarget=id;drawRealms();break;
    case 'requirement':{
      const page=target.dataset.id;
      if(page==='zones'&&!s.run)s.result=null;
      openView(page);break;
    }
    case 'trialInfo':showTrial(id);break;
    case 'trial':if(feedback(G.startTrial(s,id)))openView('zones');break;
    case 'breakthrough':{
      const err=G.breakthrough(s,id);
      if(err){drawRealms();notify(err);break}
      openView('home');break;
    }
    case 'log':popup('修行纪事',journal());break;
    case 'rename':
      popup('更改道号',`<input id="newName" aria-label="道号" maxlength="8" value="${safe(s.name)}"><p class="hint">最多八个字。</p><div class="actions">${btn('renameOK','确认','btn primary')}</div>`,'rename');$('newName').select();break;
    case 'renameOK':{
      const val=$('newName').value.trim();if(!val){notify('请输入道号');break}
      s.name=val;showProfile();break;
    }
    case 'stones':
      popup('灵石',`<div class="summary">${icon(1)}<h4>${n(s.stones)} 枚</h4></div><p>击败妖兽、完成仙途指引及分解装备可得灵石，可用于强化装备、炼丹与精进法术。</p><div class="actions">${btn('task','仙途指引')}${btn('zones','前往秘境','btn primary')}</div>`);break;
    case 'audio':s.quiet=!s.quiet;if(modal==='settings')settings();else notify(s.quiet?'已关闭音效':'已开启音效');break;
    case 'reduce':s.reduced=!s.reduced;settings();break;
    case 'speed':s.speed=s.speed===1?3:1;if(s.run)s.run.elapsed=0;if(modal==='settings')settings();break;
    case 'auto':s.auto=!s.auto;G.ascend(s);if(modal==='settings')settings();else notify(s.auto?'小境界自动升重，大境界手动突破':'修为满后，可手动升重');break;
    case 'repeat':s.repeat=!s.repeat;if(modal==='settings')settings();else notify(s.repeat?'通关后将自动重新挑战':'通关后将结束历练');break;
    case 'export':exportSave();break;
    case 'import':importSave();break;
    case 'acceptImport':if(pending){s=pending;pending=null;G.advance(s,Date.now());openView('home');if(!s.sex)showRoles();else notify('进度已恢复')}break;
    case 'task':showTask();break;
    case 'claim':{
      const gold=G.claim(s);if(gold){close();notify('领取灵石 ×'+gold)}break
    }
    case 'tap':{
      if(s.lv===G.MAX||G.atGate(s)&&s.xp>=G.need(s.lv)){showRealms();break}
      const prev=s.breaths,amount=Math.round(G.rate(s)*5),error=G.breathe(s);
      if(!error&&s.breaths>prev){
        float('修为 +'+n(amount));
        if(!s.reduced){const ring=document.createElement('i');ring.className='ripple';$('float').append(ring);setTimeout(()=>ring.remove(),1100)}
      }break
    }
    case 'adventure':openView('zones');break;
    case 'zone':zoneInfo(id);break;
    case 'worldmap':s.result=null;openView('zones');break;
    case 'resultBag':s.result=null;openView('bag');break;
    case 'start':if(feedback(G.start(s,id)))openView('zones');break;
    case 'assist':{
      const ev=G.assist(s);drawSheet();impact(ev);break
    }
    case 'leave':G.finish(s,'leave');break;
    case 'school':schoolDetail(id);break;
    case 'join':if(feedback(G.join(s,id),'拜入'+G.schools[id].name))openView('spells');break;
    case 'tab':tabId=id;break;
    case 'learn':{
      const lvl=s.known[id];const err=G.learn(s,id);
      feedback(err,lvl?'法术已精进':s.active.includes(id)?'法术已学会并自动装配':'已学会，卸下其他法术后可装配');break
    }
    case 'skill':feedback(G.toggleSkill(s,id),s.active.includes(id)?'已装配':'已卸下');break;
    case 'craft':feedback(G.craft(s,id),'炼成'+G.pills[id].name+' ×1');break;
    case 'use':feedback(G.consume(s,id),'服用'+G.pills[id].name);break;
    case 'filter':selectedSlot=id;break;
    case 'best':{const k=G.equipAll(s);notify(k?'已更换 '+k+' 件装备':'当前没有更好的装备');break}
    case 'equip':feedback(G.equip(s,id),'装备已穿戴');break;
    case 'unequip':if(s.bag.length>=G.BAG){notify('行囊已满');break}
      if(s.equip[id]){s.bag.push(s.equip[id]);s.equip[id]=null;G.clampLife(s)}close();break;
    case 'detail':detail(id);break;
    case 'forge':{
      const err=G.forge(s,id);if(!err){detail(s.equip[id].id);notify('强化成功')}else notify(err);break
    }
    case 'recycle':confirmRecycle();break;
    case 'oneRecycle':confirmRecycle(id);break;
    case 'confirmRecycle':{const income=G.recycle(s,recycledIds);recycledIds=[];close();notify('分解获得 '+income+' 灵石');break}
  }
}


function impact(ev){
  if(!ev?.damage||view!=='zones'||!s.run||s.reduced)return;
  for(const [id,num] of [['foeUnit',ev.damage],['playerUnit',ev.incoming]]){
    if(!num)continue;
    const unit=$(id);if(!unit)continue;
    const f=document.createElement('b');f.className='hit';f.textContent=(id==='foeUnit'&&ev.critical?'暴击 ':'')+'−'+n(num);
    unit.append(f);setTimeout(()=>f.remove(),750);
    if(id==='foeUnit'){
      const slash=document.createElement('i');slash.className='slice';
      if(ev.skill!=='普攻')slash.classList.add('cast');
      unit.append(slash);setTimeout(()=>slash.remove(),490);
    }
    unit.querySelector('.rim').animate([{transform:'translateX(0)'},{transform:'translateX(6px)',filter:'brightness(1.6)'},{transform:'translateX(0)'}],{duration:245});
  }
}
function announce(from){
  if(s.lv<=from)return;
  const str='突破至'+G.rank(s.lv);
  if(view==='home'&&!el.open)float(str,'breakthrough');else if(!el.open)notify(str);
}
function update(){
  if(paused)return;
  const old=s.lv,was=!!s.run,gear=s.uid,boss=sum(s.clears),loot=sum(s.pills);
  const ev=G.advance(s,Date.now());
  drawHUD();
  if((view==='zones'&&(was||s.run))||s.lv!==old||s.uid!==gear||sum(s.clears)!==boss||sum(s.pills)!==loot||was!==!!s.run)drawSheet();
  if(view==='pills')G.pills.forEach((_,i)=>put('pill-info-'+i,pillStatus(i)));
  if(modal==='task'&&G.missions[s.quest]?.[3](s)&&!el.querySelector('[data-a="claim"]'))showTask();
  if(modal==='realms')drawRealms();
  if(ev?.offline&&!el.open)offReport(ev);else {announce(old);impact(ev)}
  if(was&&!s.run&&view!=='zones'&&!el.open)notify((s.result?.trial?'破境试炼':'秘境历练')+'结束，可查看战果');
  if(Date.now()-tx>=3000||was!==!!s.run||s.uid!==gear){tx=Date.now();save()}
}
document.addEventListener('click',evt=>{
  if(evt.target===el){const r=el.getBoundingClientRect();if(evt.clientX<r.left||evt.clientX>r.right||evt.clientY<r.top||evt.clientY>r.bottom)close();return}
  const b=evt.target.closest('button[data-a]');if(!b||b.disabled)return;
  if(b.dataset.a==='resume'){location.reload();return}
  if(paused)return;
  update();if(b.disabled||!b.isConnected&&b.dataset.a==='assist'&&!s.run)return;
  const from=s.lv;act(b.dataset.a,Number(b.dataset.id),b);
  clickFx();announce(from);drawHUD();drawSheet();save();
});
el.addEventListener('cancel',evt=>{if(paused)evt.preventDefault();else modal=''});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!el.open&&view!=='home')openView('home');
  if(e.key==='Enter'&&modal==='rename')el.querySelector('[data-a=renameOK]').click();
  if(e.key==='Enter'&&e.target.id==='heroName'&&modal==='roles')el.querySelector('[data-a=confirmRole]').click();
});
function suspend(){
  if(paused)return;paused=true;
  popup('存档已在其他页面打开','<p>此页面已暂停，避免覆盖另一页的修行进度。</p><div class="actions">'+btn('resume','读取最新进度','btn primary')+'</div>');
  el.querySelector('.cross').hidden=true;
}
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue)suspend()});
document.addEventListener('visibilitychange',()=>{update();save()});
window.addEventListener('pagehide',()=>{if(!paused&&!document.hidden){G.advance(s,Date.now());save()}});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
function scenery(){
  const canvas=$('wind'),ctx=canvas.getContext('2d');if(!ctx)return;
  let W,H,dpr,clock=0,prev=0,parts=[];
  function fit(){
    W=canvas.clientWidth;H=canvas.clientHeight;dpr=Math.min(2,devicePixelRatio||1);
    canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
    parts=Array.from({length:Math.min(44,Math.max(22,W/34))},(_,i)=>({x:Math.random()*W,y:Math.random()*H,r:i%6?Math.random()*1.25+.4:3+Math.random()*4,phase:Math.random()*7,leaf:i%6===0,s:Math.random()+.4}));
  }
  const prefer=matchMedia('(prefers-reduced-motion: reduce)');
  function step(now){
    requestAnimationFrame(step);if(now-prev<34)return;
    const dt=Math.min(100,now-prev)/1000;prev=now;
    if(s.reduced||prefer.matches||view!=='home'||document.hidden){
      if(clock)ctx.clearRect(0,0,W,H);clock=0;return;
    }
    clock+=dt;ctx.clearRect(0,0,W,H);
    for(const p of parts){
      const a=clock*p.s+p.phase;
      if(p.leaf){
        p.x=(p.x+dt*(18+20*p.s)+W)%W;p.y=(p.y+dt*(16+6*Math.cos(a))+H)%H;
        ctx.save();ctx.translate(p.x,p.y+Math.sin(a*.8)*17);ctx.rotate(a*.7);
        ctx.scale(p.r,p.r*(.3+.7*Math.sin(a)));ctx.globalAlpha=.72;
        ctx.fillStyle=p.r>5?'#914332':'#bd6742';
        ctx.beginPath();ctx.moveTo(-1,0);
        for(const [x,y] of [[-.36,-.14],[-.52,-.64],[-.08,-.4],[.2,-.86],[.33,-.27],[1,0],[.31,.22],[.22,.7],[-.08,.4],[-.48,.54],[-.36,.14]])ctx.lineTo(x,y);
        ctx.fill();ctx.restore();
      }else{
        p.y=(p.y-dt*19*p.s+H)%H;
        ctx.save();ctx.globalAlpha=.42+.27*Math.sin(a*1.7);ctx.fillStyle='#f2f1d9';ctx.beginPath();ctx.arc(p.x+Math.sin(a)*12,p.y,p.r,0,Math.PI*2);ctx.fill();ctx.restore();
      }
    }
  }
  fit();window.addEventListener('resize',fit);requestAnimationFrame(step);
}
const recovered=lost;
openView('home');scenery();save();
if(recovered||!storageOK)popup('存档提示','<p>'+(recovered?'上次存档损坏，已尝试载入备份。':'无法使用浏览器存储，请在设置中导出存档。')+'</p>'+btn('close','确定','btn'));
else if(offline)offReport(offline);
else if(!s.sex)showRoles();
setInterval(()=>{if(!document.hidden)update()},180);
})();
