/* 云岫问仙 · 界面与本地存档 */
(() => {
'use strict';
const G=window.Yun, $=id=>document.getElementById(id);
const put=(id,v)=>{const el=$(id);if(el&&el.textContent!==String(v))el.textContent=v};
const html=(id,v)=>{const el=$(id);if(el&&el._last!==v){el.innerHTML=v;el._last=v}};
const safe=str=>String(str).replace(/[<>&"']/g,k=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'}[k]));
const n=value=>Math.floor(value).toLocaleString('en-US');
// Only the label changes unit. XP and ETA still use the engine's precise rate.
function paceText(rate,delta=false){
  const perMinute=Math.abs(rate)*60;
  const small=delta&&perMinute<1;
  const amount=small?perMinute*10:perMinute;
  const rounded=Math.round(amount+1e-8);
  const sign=delta?(rate<0?'−':'+'):'';
  if(small)return '每分钟'+(rate<0?'减少':'增加')+'不足 1，10 分钟约'+sign+n(rounded);
  return (Math.abs(rounded-amount)>1e-8?'约':'')+sign+n(rounded)+'/分钟';
}
const short=x=>x<10000?n(x):x<1e8?+(x/1e4).toFixed(1)+'万':+(x/1e8).toFixed(1)+'亿';
const sum=a=>a.reduce((p,v)=>p+v,0);
const time=t=>new Date(t).toTimeString().slice(0,5);
function duration(ms){
  const secs=Math.ceil(ms/1000);
  return secs>=3600?Math.floor(secs/3600)+'小时'+Math.floor(secs%3600/60)+'分':secs>=60?Math.floor(secs/60)+'分'+secs%60+'秒':secs+'秒';
}
function shortTime(ms,round=Math.ceil){
  if(ms<=0)return '已满';
  const minutes=round(ms/60000);
  if(minutes>=60)return Math.floor(minutes/60)+'小时'+(minutes%60?minutes%60+'分':'');
  if(ms<=1000)return '1秒内';
  const seconds=round(ms/1000);
  return (seconds>=60?Math.floor(seconds/60)+'分':'')+(seconds%60?seconds%60+'秒':'');
}
const ico=k=>`<svg class="ico" aria-hidden="true"><use href="#i-${k}"/></svg>`;
const icon=i=>`<i aria-hidden="true" class="sprite s${i}"></i>`;
const beast=i=>`<i aria-hidden="true" class="beast ${['','ancient','wild','beyond','thicket','celestials','tempest'][Math.floor(i/16)]} s${i%16}"></i>`;
// Only routes and the home shortcut use the per-zone sheet. Other screens
// (and unbuilt copies) keep resolving portraits by their original IDs.
const routeBadge=(i,z)=>{
  const k=document.documentElement?.dataset.sheets?z.mobs.indexOf(i):-1;
  return k<0?beast(i):`<i aria-hidden="true" class="beast" data-route="${z.i}" style="--mx:${k%4*100/3}%;--my:${Math.floor(k/4)*100/3}%"></i>`;
};
const master=i=>`<i aria-hidden="true" class="master m${i}"></i>`;
const btn=(a,txt,cls='btn',id='',disabled=false)=>`<button data-a="${a}" data-id="${id}" class="${cls}" ${disabled?'disabled':''}>${txt}</button>`;
const chip=(amount)=>`<span class="price">${icon(1)}${n(amount)}</span>`;
const toggle=(a,name,on)=>`<button class="toggle" data-a="${a}" role="switch" aria-checked="${on}"><span class="switch"></span>${name}</button>`;
// The trial can read the live character once. Its writes, backups and
// cross-tab ownership checks always use a separate key, even if WebGL fails.
const testing=document.documentElement?.dataset.edition==='pixi';
const LIVE='yunxiu.save.v3',KEY=testing?'yunxiu.pixi.save.v3':LIVE,BACK=KEY+'.backup';
let origin='独立试玩存档';
let s, cloud, social, lost=false, storageOK=true,paused=false,storedAt=0,view='home',tabId=-1,modal='',toastTimer,tx=0;
// Transient selection only. The equipped heart and all five ranks live in paths.
let heartOpen=false,heartPreview=-1;
let bagPage=0,recycleOrder,selectedSlot=-1,roleChoice='male',previewSex='',realmTarget=0,chapter=0,pillTab=0;
const el=$('popup');
let blocked=false,problem='',badPrimary=null,badBackup=null;
const damaged=KEY+'.damaged';
function preservePrimary(){
  if(badPrimary===null)return;
  try{localStorage.setItem(damaged,badPrimary)}catch{/* The original stays available in this session. */}
}
function recoverSlots(){
  const raw=localStorage.getItem(KEY),old=localStorage.getItem(BACK);
  if(raw!==null){
    try{return G.restore(raw)}catch(err){badPrimary=raw;problem=err.code;lost=true}
  }
  if(old!==null){
    lost=true;
    try{const restored=G.restore(old);preservePrimary();return restored}catch(err){badBackup=old;problem=problem||err.code}
  }
  blocked=lost;
}
// A cached reload can deliver the outgoing document's storage events after
// the new listener is installed. The read below already includes those writes.
const boot=window.YunBoot;
boot?.mark('launch');
const saveReadStarted=window.performance?.now()??0;
try {
  s=recoverSlots();
  if(testing&&!s&&!blocked){
    origin='全新试玩角色';
    for(const k of [LIVE,LIVE+'.backup']){
      const candidate=localStorage.getItem(k);
      if(!candidate)continue;
      try{
        const copy=G.restore(candidate);
        if(copy.sex){s=copy;origin='已复制正式版角色';break}
      }catch{/* Never alter or recover the official slot from the trial. */}
    }
  }
}catch{storageOK=false;blocked=true;problem='SAVE_STORAGE'}
if(!s)s=G.fresh();
boot?.mark('restored');
// A visibility change ends the interval that started in the previous state.
let away=document.hidden;
const replayQueue=[];
// Commit a replay only when complete. Closing this tab leaves the previous save intact.
let abortReplay;
// Attach the pre-settlement display value only to the UI copy. The worker
// and the live settlement keep their original report and all saved fields.
function displayReport(report,before){
  return report?.origin&&before!=null?{...report,origin:{...report.origin,power:before}}:report;
}
function replayDungeon(now,offline){
  let copy=JSON.parse(JSON.stringify(s)),index=0,report,stopWorker,timer,finished=false;
  replayQueue.push({now,offline});
  const before=G.displayStats(s).power;
  const dialog=$('settling'),meter=$('replayProgress'),name=G.zones[copy.run.z].name;
  function progress(fraction){
    meter.value=Math.floor(fraction*100);
    put('replayLabel',name+' · '+meter.value+'%');
  }
  function cleanup(){
    finished=true;clearTimeout(timer);stopWorker?.();abortReplay=null;
    replayQueue.length=0;dialog.close();
  }
  abortReplay=cleanup;
  dialog.showModal();
  // A tab switch during a replay appends another interval. Never apply elapsed
  // visible time at the offline rate or round away a partial combat turn.
  function accept(summary){
    if(finished||paused)return;
    if(summary?.offline&&report?.offline){
      for(const key of ['delta','practice','estate','dungeonTime','wins','pills','amount','battleXP',
        'battleStones','travelStones','travelEvents','gain','stones','kills','gear','divine'])report[key]+=summary[key];
      if(summary.travelRecap)report.travelRecap=G.TravelLog.combine(report.travelRecap,summary.travelRecap);
      summary.materials.forEach((value,i)=>report.materials[i]+=value);
      if(summary.coreDrops){
        report.coreDrops??=G.zones.map(()=>0);
        summary.coreDrops.forEach((amount,z)=>report.coreDrops[z]+=amount);
      }
      if(summary.recycled){
        if(!report.recycled)report.recycled={sold:0,fed:0,essence:0};
        for(const k of ['sold','fed','essence'])report.recycled[k]+=summary.recycled[k];
      }
    }else if(!report||summary?.offline)report=summary;
    index++;
    if(index<replayQueue.length){timer=setTimeout(next,0);return}
    const prior=s.run;
    s=copy;cleanup();save();syncRoute(prior);drawHUD();drawSheet();
    boot?.mark('interactive');
    if(report?.offline&&!el.open)offReport(displayReport(report,before));
    else notify('秘境结算完成 · 击败 '+n(report?.kills||0)+' 只妖兽');
  }
  function next(){
    if(finished||paused)return;
    const interval=replayQueue[index];
    function local(){
      if(finished||paused)return;
      dialog.dataset.engine='local';
      const steps=G.settlement(copy,interval.now,Math.random,interval,512);
      function pump(){
        if(finished||paused)return;
        const until=performance.now()+8;
        let result;
        do{result=steps.next()}while(!result.done&&performance.now()<until);
        if(result.done){accept(result.value);return}
        progress(result.value);timer=setTimeout(pump,0);
      }
      timer=setTimeout(pump,0);
    }
    if(interval.now-copy.clock>=1800000&&G.autoDungeon(copy)&&window.YunRuntime?.startReplay){
      progress(0);dialog.dataset.engine='worker';
      stopWorker=window.YunRuntime.startReplay({state:copy,...interval},progress,result=>{
        if(finished||paused)return;
        copy=result.state;accept(result.report);
      },local);
      if(stopWorker)return;
    }
    local();
  }
  progress(0);timer=setTimeout(next,0);
}
$('settling').addEventListener('cancel',e=>e.preventDefault());
function advanceClock(offline=away,now=Date.now()){
  if(!s.sex){s.clock=now;return null}
  if(G.autoDungeon(s)&&now-s.clock>=1800000){
    replayDungeon(now,offline);return null;
  }
  const before=now-s.clock>=60000?G.displayStats(s).power:null;
  return displayReport(G.advance(s,now,Math.random,{offline}),before);
}
// Reconcile only the save that actually becomes active (local, imported or
// cloud). Checking a backup or previewing an import must never grant contacts.
function resumeClock(){
  const now=Date.now();
  G.syncSavedClock(s,now);
  if(s.sex)G.Bonds.catchUpMeetings(s);
  return advanceClock(true,now);
}
// In the hosted build the real character editor can run before the larger
// presentation bundle. A single state, dialog and roll survive that handoff.
const staged=document.currentScript?.hasAttribute('data-launch');
let mounting=!!staged,pendingAction;
// Remember only the last successful write. Failed checkpoints must be retried.
let lastPlain,lastStored,migrated=false;
function backupCopy(raw){
  if(raw===lastStored)return raw;
  // The first backup keeps the exact pre-migration character. Validate it
  // before touching a good backup, even if another tab has just written it.
  G.restore(raw);
  return JSON.parse(raw).yxSave===1?raw:G.packSave(raw);
}
function migrateBackup(key){
  try{
    const raw=localStorage.getItem(key);
    if(raw&&JSON.parse(raw).yxSave!==1)localStorage.setItem(key,backupCopy(raw));
  }catch{/* Leave unreadable or unwritable old backups intact for recovery. */}
}
function save(importing=false){
  if(blocked||paused||replayQueue.length)return false;
  try {
    const raw=localStorage.getItem(KEY),plain=JSON.stringify(s);
    if(!importing&&raw===lastStored&&plain===lastPlain&&!lost){storageOK=true;return true}
    const payload=G.packSave(plain);
    if(raw&&!lost&&(importing||!storedAt||Date.now()-storedAt>30000)){
      localStorage.setItem(BACK,backupCopy(raw));storedAt=Date.now();
    }
    localStorage.setItem(KEY,payload);
    lastStored=payload;lastPlain=plain;lost=false;storageOK=true;
    if(!migrated){
      migrated=true;
      migrateBackup(BACK);
      if(!testing)migrateBackup(KEY+'.beforeCloud');
    }
  }catch{storageOK=false}
  if(storageOK&&!importing)cloud?.saved();
  return storageOK;
}
function notify(txt,tone='',heading='',durationMs=2300){
  const dest=el.open?$('insideNote'):$('toast');
  if(!dest)return;
  if(dest!==$('toast'))$('toast').className='notice';
  dest.textContent=txt;dest.className='notice show '+tone;
  if(heading){
    const title=document.createElement('strong');title.textContent=heading;dest.prepend(title);
  }
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>{
    dest.className='notice';
    if(heading)dest.textContent='';
  },durationMs);
}
// Keep update reminders entirely local to this page. They never save, change
// scenes, download bundles, or invoke a navigation (even on the player's behalf).
let availableRelease='',announcedRelease='',releaseTimer;
function releaseHint(){
  if(!availableRelease)return '';
  const advice=storageOK?'电脑按 F5，手机用浏览器菜单刷新。可继续游玩，稍后再刷新。':
    '本机存档异常，请先导出备份，暂勿刷新。';
  return '<p class="releaseHint"><strong>发现新版本 V'+safe(availableRelease)+'</strong>'+advice+'</p>';
}
function releaseChanged(version){
  availableRelease=version;
  const settings=$('settingsButton');
  settings.querySelector('.dot').hidden=!version;
  settings.setAttribute('aria-label','设置与存档'+(version?'，发现新版本 V'+version:''));
  // Only replace an existing hint, so a check cannot move a control under a tap.
  const hint=el.querySelector('.releaseHint');
  if(hint)hint.outerHTML=releaseHint();
  clearTimeout(releaseTimer);
  hideRelease();
  remindRelease();
}
function hideRelease(){
  const note=$('releaseNotice');
  note.classList.remove('show');
  note.textContent='';
}
function remindRelease(){
  if(!availableRelease||announcedRelease===availableRelease||document.hidden||!s.sex||!storageOK||
    paused||blocked||replayQueue.length||cloud?.busy||el.open||$('rite')?.open||$('linePanel')?.open)return;
  // Combat never delays the reminder. Keep its text and timeout separate from loot notices.
  announcedRelease=availableRelease;
  const note=$('releaseNotice'),title=document.createElement('strong');
  title.textContent='发现新版本 V'+availableRelease;
  note.textContent=window.matchMedia?.('(pointer: coarse)')?.matches?'浏览器菜单可刷新':'可按 F5 刷新';
  note.prepend(title);
  note.classList.add('show');
  releaseTimer=setTimeout(hideRelease,8500);
}
// The real attempt and the free preview use the same read-only result card.
function forgeNotice(data){
  if(FX?.forgeSequence?.(data,area=>forgeMessage(data,area)))return;
  forgeMessage(data);
}
function forgeMessage({success,picture,caption,name,level,pity,misses,stat,oldValue,newValue,seal,attempt,gain},area){
  const full=success&&level===G.Temper.cap;
  const limit=success&&!full&&(!!seal||level>=12&&G.Temper.down(level)===level);
  const ready=!success&&misses===G.forgePity;
  const tone=(success?'forgeHit':'forgeMiss')+(ready?' forgeReady':'')+(pity?' forgePity':'')+
    (full?' forgePerfect':limit?' forgeLimit':'');
  const heading=success?(pity?'保底成功':'强化成功'):'强化失败';
  if(area){
    area.className='temperMessage '+tone;
    const text=document.createElement('strong');
    text.textContent=heading;
    area.append(text,caption);
  }else notify(caption,tone,heading,full?2600:success&&!limit&&!pity?1550:2080);
  const note=area||$('insideNote');
  if(!note)return;
  const title=note.querySelector('strong');
  if(success){
    const row=document.createElement('span'),target=document.createElement('b');
    row.className='forgeRank';
    row.textContent=name+' +'+(level-1)+' → ';
    target.textContent='+'+level;row.append(target);
    title.after(row);
    if(stat){
      const delta=document.createElement('span');delta.className='forgeGain';
      delta.textContent='本件'+stat+' '+n(oldValue)+' → '+n(newValue)+
        (newValue>oldValue?'（+'+n(newValue-oldValue)+'）':'（取整后不变）');
      row.after(delta);
    }
    if(limit||full){
      const badge=document.createElement('span');badge.className='forgeSeal';
      badge.textContent=full?'强化满级 · +'+level:seal?'灵纹突破 · '+seal:'强化 +'+level+' · 失败保级';
      title.before(badge);
    }
  }else if(misses){
    const row=document.createElement('span');row.className='forgeProgress';
    for(let i=0;i<G.forgePity;i++){
      const mark=document.createElement('i');mark.setAttribute('aria-hidden','true');
      if(i<misses)mark.className='lit';row.append(mark);
    }
    const goal=attempt&&attempt!==level+1?'再冲 +'+attempt:'下次';
    const label=document.createElement('span');
    label.textContent=ready?goal+'必成 · 仍需材料':'冲 +'+(attempt||level+1)+' 失败 '+misses+'/'+G.forgePity+' · 再失败 '+(G.forgePity-misses)+' 次触发保底';
    row.append(label);
    title.after(row);
  }
  if(area&&gain>0){
    const tag=document.createElement('span');tag.className='forgePower';
    tag.textContent='战力 +'+n(gain);note.append(tag);
  }
  FX?.forgeResult(picture,success,{pity,ready,full,limit,staged:!!area});
}
const R=G.Road,X=G.X;
let J,W,FX,Y,menu,pages,dan,jadeAlbum,gateUI;
let gateOrder=null,gateFilm=null,gateReview=null;
// This device preference is independent of the character and cloud save.
const navKey=KEY+'.expandedNav',extraTabs=new Set(['bonds','sect','spells']);
let expandedNav=false,marked='home';
function layoutNav(){
  document.body.classList.toggle('simpleNav',!expandedNav);
  for(const [id] of menu)$('nav-'+id).hidden=!expandedNav&&extraTabs.has(id);
  // Move 万象 after 行囊 in the five-tab layout, including keyboard order.
  const nav=$('nav'),journey=$('nav-journey');
  if(expandedNav)nav.insertBefore(journey,$('nav-bonds')||$('nav-bag'));
  else nav.append(journey);
  highlightNav(marked);
}
function highlightNav(section){
  marked=section;
  const current=!expandedNav&&extraTabs.has(section)?'journey':section;
  for(const [id] of menu)$('nav-'+id).setAttribute('aria-current',String(current===id));
}
function canStudy(){
  return G.spells.some(sp=>sp.school===s.sect&&!s.known[sp.id]&&!G.studyLock(s,sp)&&s.stones>=G.price(s,sp.id));
}
let atlas,atlasLoading,atlasHost,atlasTarget=-1,atlasBack='bonds',atlasTrail;
function loadAtlas(){
  if(atlasLoading)return atlasLoading;
  const urls=document.querySelector('meta[name=atlas]').content.split(/\s+/);
  const skin=urls.pop();
  const base=document.documentElement.dataset.edition==='pixi'?'../':'';
  atlasLoading=Promise.all(urls.map(src=>new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=base+src;
    script.onload=resolve;
    script.onerror=()=>{script.remove();reject(new Error('山河图资源加载失败'))};
    document.head.appendChild(script);
  }))).then(()=>{
    if(!window.YunWorldMap||!window.YunAtlasData)throw new Error('山河图尚未就绪');
    return {skin:base+skin,base};
  }).catch(e=>{atlasLoading=null;throw e});
  return atlasLoading;
}
function leaveAtlas(){
  atlas?.destroy();
  atlas=null;atlasHost=null;
  const sheet=$('sheet');
  sheet._last=null;sheet.replaceChildren();sheet.classList.remove('atlasSheet');
}
function drawAtlas(){
  if(atlasHost){atlas?.sync();return}
  const sheet=$('sheet');
  sheet.classList.add('atlasSheet');
  const back=btn(atlasBack,atlasBack==='home'?'‹ 洞府':atlasBack==='journey'?'‹ 万象':'‹ 仙缘','partyBack');
  html('sheet',panel('山河图','<div id="atlasRoot"><p class="atlasWait">正在展开山河图…</p></div>','atlasBody','atlas','',back));
  const host=atlasHost=$('atlasRoot');
  loadAtlas().then(({skin,base})=>{
    if(view!=='atlas'||atlasHost!==host)return;
    const prefs=FX?.fxPrefs?.()||{};
    atlas=window.YunWorldMap.mount(host,{G,lowMotion:!!(s.reduced||prefs.reduced||prefs.eco||prefs.quality===0),read:()=>s,person:i=>Y.atlasPerson(i),skin,base,
      focus:atlasTarget,restore:atlasTrail?.state});
  }).catch(err=>{
    if(view!=='atlas'||atlasHost!==host)return;
    console.error(err);
    const box=document.createElement('div');box.id='atlasRoot';
    box.innerHTML='<div class="atlasWait">山河图加载失败，请重试。 '+btn('atlasRetry','重新加载','btn')+'</div>';
    host.replaceWith(box);atlasHost=box;
  });
}
function mountViews(){
  const fxPrefs=()=>FX?.fxPrefs?.()??{reduced:!!s.reduced,eco:false,quality:1,skip:true,particles:.75,shake:false};
  const cultivate=event=>FX?.cultivate?.(event);
  jadeAlbum=window.YunStoneCollection?.create({G,read:()=>s,btn,n,popup,notify,save,fxPrefs,visual:(...args)=>FX?.journey(...args)});
  W=window.YunWildUI?.({G,read:()=>s,panel,btn,gearIcon,beast,popup,close,notify,safe,n,short,duration,travelScene});
  J=window.YunJourney({G,fxPrefs,loadAtlas,save,person:i=>Y?.atlasPerson(i),redraw:()=>{if(view==='journey'){drawHUD();drawSheet()}},wild:W,read:()=>s,shortcuts:()=>({social:!!Y,players:!!social,mail:Y?.unread()||0,study:canStudy()}),panel,btn,chip,icon,beast,openView,popup,close,notify,detail,duration,n,short,zoneInfo,visual:(...args)=>FX?.journey(...args)});
  gateUI=window.YunGateUI?.({G,read:()=>s,btn,n,duration,popup});
  dan=window.YunAlchemy({G,gateUI,safeGateAction,fxPrefs,cultivate,read:()=>s,tab:()=>pillTab,tabs:J.tabs,btn,chip,panel,n,put,duration,total:pillCount,paceHint,notify,popup,close,
    confirming:()=>modal==='danBatch'&&el.open,reward:id=>FX?.reward('craft',id),visual:(...args)=>FX?.journey(...args),
    active:()=>view==='pills'&&!document.hidden&&!paused&&!blocked&&!mounting&&!replayQueue.length&&!el.open&&!$('rite')?.open,
    prepare:update,promote:announce,flush(){drawHUD();drawSheet();save()}});
  FX=window.YunPresentation?.create({get:()=>({state:s,view,modal,paused,world:view==='bonds'?Y?.watchingWorld():null,wall:view==='bonds'&&Y?.watchingWall(),duo:view==='bonds'&&Y?.watchingDuo?.()}),btn,icon,gearIcon,pet:i=>J.buddyPic(i),popup,notify,forgeNotice,toggle,close,G});
  social=window.YunSocial?.create({G,read:()=>s,auth:cloud?.social,popup,close,btn,safe,notify,save,
    visible:()=>modal==='players'&&el.open&&!paused,wallPending:()=>Y?.wallPending(),
    refresh:()=>{drawHUD();drawSheet()}});
  Y=window.YunFriends?.create({G,fxPrefs,cultivate,read:()=>s,viewKey:()=>view,travelPanel,travelScene,markSection,allyNeeds,btn,popup,close,notify,safe,n,openView,save,
    onAllyRite:(...args)=>FX?.allyRite?.(...args),
    wallAudio:(...args)=>FX?.wallAudio?.(...args),
    syncSound:()=>FX?.mix(),
    onWorldRound:(...args)=>FX?.worldRound(...args),
    key:KEY,returnTower:()=>J.jump(8),active:()=>view==='bonds'&&!paused&&!replayQueue.length&&!document.hidden&&!el.open});
  menu=[['home','洞府',4],['zones','历练',5],...(Y?[['party','组队',0]]:[]),['journey','万象',3],...(Y?[['bonds','仙缘',0]]:[]),['bag','行囊',6],['sect','宗门',7],['spells','功法',15]];
  try{expandedNav=localStorage.getItem(navKey)==='1'}catch{}
  // Tasks can link directly to a page even when its parent owns the navigation tab.
  pages=new Map(menu.map(([id,title])=>[id,{title,section:id}]));
  // Keep 'zones' for the existing battle canvas, replays and result shortcuts.
  $('atlasHome').hidden=!Y;
  if(Y)pages.set('atlas',{title:'山河图',section:'bonds'});
  pages.set('travel',{title:'历练',section:'zones'});
  if(W)pages.set('wild',{title:'放虎归山',section:'journey'});
  pages.set('pills',{title:'丹房',section:'journey'});
  $('nav').innerHTML=menu.map(([id,name,i])=>`<button class="navItem" id="nav-${id}" data-a="${id}">${icon(i)}<span>${name}</span><i class="dot" hidden></i></button>`).join('');
  layoutNav();
}
function glow(id,on){$('nav-'+id).querySelector('.dot').hidden=!on}
function popup(title,markup,key='info'){
  gateReview=null;
  jadeAlbum?.stop();
  FX?.cancelForge?.();
  dan?.cancel();
  if(modal==='roles')window.YunArrival?.stop();
  modal=key;
  el.dataset.page=key;
  el.innerHTML=`<div class="popTitle"><h3>${title}</h3><button aria-label="关闭" data-a="close" class="cross">${ico('close')}</button></div><div class="popbody">${markup}</div><div id="insideNote" class="notice" role="status"></div>`;
  el.setAttribute('aria-label',title);
  if(!el.open)el.showModal();el.scrollTop=0;
}
function clearModal(){
  jadeAlbum?.stop();
  FX?.cancelForge?.();
  gateOrder=gateReview=null;
  traitOrder=recycleOrder=inheritOrder=null;
  if(modal==='chronicle'&&el.querySelector('.yHeartScene'))el.innerHTML='';
  modal='';
}
function close(){
  if(paused||(!s.sex&&modal==='roles'))return;
  if(blocked)return recovery();
  if(!s.sex&&(modal==='cloud'||modal==='import')){showRoles();return}
  if(modal==='roles'&&!mounting)window.YunArrival?.stop();
  if(el.open)el.close();
  clearModal();
}
function float(txt,cl=''){
  const f=document.createElement('span');f.className='gain '+cl;f.textContent=txt;
  $('float').append(f);setTimeout(()=>f.remove(),1450);
}
function nextRankHint(gate){
  const wait=G.forecast(s).wait;
  const next=gate||!s.auto?'圆满':'升重';
  return (wait<=1000?'即将':'约'+shortTime(wait))+next;
}
// Cache only until the next drop, character change, timed combat effect or edit.
let gearHint;
function equipmentAdvice(indicatorOnly=false){
  const x=s.paths,pet=x.pets[x.companion];
  const key=[s.uid,s.lv,s.sect,s.bag.length,s.vault.length,X.attackPill(s),X.defensePill(s),
    x.companion,pet?.lv,pet?.evo,pet?.wild?.spell,x.artifact,x.artLv,x.style,x.artifact===3?Math.min(1000,x.deeds[3]):0,
    x.spirits[x.artifact],x.relicBook.forms[x.artifact],...x.relicBook.shadows,
    x.mastery[x.style],...s.active.map(id=>id*10+s.known[id])].join('/');
  if(gearHint?.owner!==s||gearHint.key!==key)gearHint={owner:s,key};
  if(!gearHint.advice||(!indicatorOnly&&gearHint.advice.partial)){
    gearHint.advice=G.gearAdvice(s,indicatorOnly);
  }
  return gearHint.advice;
}
function canUpgrade(){return equipmentAdvice(view!=='bag').gain>0}
function logText(l){
  // Older saves could record a confession in the forest victory log.
  return safe(l.text==='青竹林救下许青筠，她对你一见倾心。'&&!G.Bonds.canRomance(s,G.Bonds.bambooId)?'青竹林救下许青筠 · 好感 800':l.text);
}
function doseClock(ms){
  const sec=Math.ceil(ms/1000),min=Math.floor(sec/60),hours=Math.floor(min/60);
  const two=n=>String(n).padStart(2,'0');
  const days=Math.floor(hours/24);
  if(days>=100)return days>999?'999天+':days+'天';
  if(days)return days+'天'+hours%24+'时';
  if(hours)return hours+'时'+two(min%60)+'分';
  return two(min)+':'+two(sec%60);
}
function drawDoses(max){
  const doses=[];
  for(const group of X.pillGroups){
    const id=X.activePill(s,group);
    if(id<0)continue;
    const end=id===1?s.buffs[1]:s.paths.effects[id-3];
    doses.push({id,name:X.battlePills[id].name,kind:group===X.pillGroups[0]?'attack':'defense',left:end-s.clock});
  }
  const essence=s.paths.effects[0]>s.clock;
  if(!max&&(essence||s.buffs[2]>s.clock)){
    const end=essence?s.paths.effects[0]:s.buffs[2];
    doses.push({id:essence?3:2,name:essence?X.medicines[0][0]:G.pills[2].name,kind:'practice',left:end-s.clock});
  }
  // Keep the touch targets and keyboard focus stable while the timers tick.
  html('effects',doses.map(({id,name,kind})=>{
    const practice=kind==='practice';
    return `<button class="buff${practice?'':' battleDose'}" data-a="${practice?'rates':'battleDoses'}" data-kind="${kind}" id="dose-${id}"><b>${name.slice(0,-1)}<span>丹</span></b><span id="doseTime-${id}"></span></button>`;
  }).join(''));
  $('effects').classList.toggle('full',doses.length===3);
  for(const {id,name,kind,left} of doses){
    const button=$('dose-'+id),label=name+' · 剩余'+duration(left)+' · '+(kind==='practice'?'修速明细':'药效管理');
    if(button.title!==label){
      button.title=label;
      button.setAttribute('aria-label',label);
      put('doseTime-'+id,doseClock(left));
    }
  }
}
// Count interrupted training only. Having spare medals is optional and
// belongs on the companion card, never in the navigation alert.
function allyNeeds(){
  const b=s.bonds;
  return b?b.party.reduce((n,i)=>{
    const p=b.people[i];
    return n+Number(p.need===2||p.need===1&&p.lv<G.MAX);
  },0):0;
}
function drawHUD(){
  // Keep the pre-roll HUD until the ritual reveals its saved result.
  if(gateFilm)return;
  const p=G.displayStats(s),level=G.rank(s.lv),cap=G.need(s.lv),max=s.lv===G.MAX,full=G.ready(s);
  const gate=G.atGate(s),target=G.realms[G.realm(s.lv)+1];
  const progress=max?100:Math.min(100,s.xp/cap*100);
  put('xpPct',Math.floor(progress)+'%');
  put('rankEta',max?'已满级':full?(s.xp-cap>=1?'结余 '+short(s.xp-cap):'已圆满'):nextRankHint(gate));
  document.body.dataset.hero=s.sex||previewSex||'pending';
  $('person').classList.toggle('starLord',s.collection?.title===8);
  put('name',s.name);put('member',X.names[s.collection?.title]?.[0]||G.schools[s.sect]?.name||'散修');
  const scene=String(s.collection?.view??-1);
  window.YunStoneCollection?.home(s);
  if(document.body.dataset.garden!==scene)document.body.dataset.garden=scene;
  if(modal==='fateChoice'||modal==='fateRoll')syncFateBalance();
  put('power',short(p.power));put('stones',short(s.stones-(view==='journey'?J?.hiddenPayout?.()||0:0)));put('pills',short(pillCount()));
  $('audio').setAttribute('aria-pressed',String(!s.quiet));html('audio',ico(s.quiet?'mute':'audio'));
  put('rank',level);
  const pending=gate&&full?G.requirements(s,G.realm(s.lv)+1).find(r=>!r.ok):null;
  const nextStep=pending?pending.label+(pending.kind==='trial'||pending.kind==='elixirs'?'':' '+pending.value+'/'+pending.goal):'九重圆满 · 可破境';
  put('rate',(max?'九境圆满':full?(gate?nextStep:'修为圆满 · 可升重'):'静修 '+paceText(G.rate(s)))+'  ›');
  $('rate').title=gate&&full?'查看破境条件':'查看修炼速度明细';
  const fmt=cap<100000?n:short,earned=fmt(Math.min(cap,s.xp)),required=fmt(cap);
  put('xp',max?'圆满':!full&&earned===required?'还差 '+n(Math.ceil(cap-s.xp)):earned+' / '+required);
  $('fill').style.width=progress+'%';$('cultivation').setAttribute('aria-valuenow',Math.floor(progress));
  $('auto').setAttribute('aria-checked',s.auto);$('auto').disabled=max;
  html('auto','<span class="switch"></span>自动升重');
  const wait=!full&&!max&&s.nextTap>s.clock;
  html('meditate',ico(max||gate&&full?'spark':'lotus')+(max?'境界一览':full?(gate?'突破'+target:'突破一重'):wait?'调息 '+Math.ceil((s.nextTap-s.clock)/1000)+' 秒':'凝神吐纳'));
  $('meditate').classList.toggle('cool',wait);
  $('meditate').disabled=wait;
  const m=G.missions[s.quest],done=m&&m[3](s);
  const firstGoal=max?'查看指引':full?(gate?'查看破境条件':'先突破一重'):'点「凝神吐纳」';
  const goal=!m?'修行手册':done?'领取 '+m[4]+' 灵石':s.quest===0?firstGoal:m[1];
  html('task',icon(3)+`<span><strong>${m?'仙途指引':'仙途圆满'}</strong><small class="${done?'ready':''}">${goal} ›</small></span>`);
  if(expandedNav)html('lines',s.logs.slice(0,3).map(l=>`<span class="${safe(l.tone)}"><time>${time(l.time)}</time>${logText(l)}</span>`).join(''));
  drawDoses(max);
  const zone=s.run?.z??s.result?.z??G.zones.reduce((i,z)=>G.lock(s,z.i)?i:z.i,0);
  const tower=s.run?.tower||s.result?.tower;
  const vow=s.run?.vow||s.result?.vow;
  const creature=s.run?G.foe(s.run).id:tower?X.guardian(tower).id:s.result?.trial?G.gates[s.result.trial].trial.id:G.zones[zone].boss;
  const trial=G.gates[s.run?.trial||s.result?.trial]?.trial;
  $('hunt').hidden=!s.sex||(!s.run&&!s.result&&!expandedNav);
  $('hunt').classList.toggle('on',!!s.run);
  const huntProgress=s.run?(s.repeat?s.speed+' 倍连战':'单轮历练')+' · '+(s.run.w+1)+'/'+G.zones[zone].mobs.length:'';
  html('hunt',`<span class="rim">${routeBadge(creature,G.zones[zone])}</span><span><strong>${vow?'问道试炼':tower?'通天塔':trial?.title||G.zones[zone].name}</strong><small>${s.run?(vow?R.chapters[vow-1].name:tower?'第 '+tower+' 层':trial?'试炼中':huntProgress):s.result?'查看战果':'秘境历练'}</small></span>`);
  const mail=Y?.unread()||0;
  // Passive mail and optional skill upgrades are labelled inside 万象.
  glow('journey',J.alert());
  if(Y){
    const boss=Y.worldHome(),link=$('worldHome');
    link.hidden=!boss;
    if(boss){
      const count=boss.left+'/'+G.Bonds.worldLimit;
      const title='世界首领 · 今日剩余 '+count+' 次'+(boss.status?' · '+boss.status:boss.left?'':' · 可免费试阵');
      put('worldState',boss.status||count);
      link.classList.toggle('spent',!boss.left&&!boss.status);
      if(link.title!==title){link.title=title;link.setAttribute('aria-label',title)}
    }
    const unread=mail,mark=$('nav-bonds').querySelector('.dot');
    mark.hidden=!unread;
    if(mark.textContent!==String(unread))mark.textContent=unread;
    html('bondHome',Y.home());$('bondHome').hidden=!$('bondHome').innerHTML;
  }
  glow('bag',canUpgrade());
  glow('spells',false);
  glow('zones',!!(s.run||s.result));
  if(Y){
    const waiting=allyNeeds(),party=$('nav-party'),m=s.bonds?.raid;
    const pending=m&&m.kind!==3||Y.wallPending();
    const relic=s.bonds&&G.starReady(s)&&!G.starOwned(s);
    const label='组队'+(waiting?'，仙盟有 '+waiting+' 位队友待相助':'')+
      (pending?'，有战斗或战报待查看':'')+(relic?'，七宿神装可领':'');
    glow('party',!!(waiting||pending||relic));
    party.classList.toggle('allyPending',!!waiting);
    if(party.title!==label){party.title=label;party.setAttribute('aria-label',label)}
  }
  $('nav-zones').classList.toggle('running',!!s.run);
  document.body.classList.toggle('reduce',!!s.reduced);
  FX?.mix();
}
function markSection(section,travel){
  $('sheet').classList.toggle('travelSheet',travel);
  $('underlay').classList.toggle('travelShade',travel);
  highlightNav(section);
}
function openView(which,sub=0){
  if(which==='party')return Y?.handle('page',9);
  if(which==='zones'&&!s.run&&!s.result)which='travel';
  dan?.cancel();
  close();
  if(view==='atlas')leaveAtlas();
  if(view==='journey'&&which!=='journey')J?.leaveStone?.();
  if(which==='home'||atlasTrail?.role!==s)atlasTrail=null;
  if(view==='bonds'&&which!=='bonds')Y?.leave(true);
  $('sheet').classList.toggle('bondSheet',which==='bonds');
  if(which==='travel'&&view!=='travel'){
    showRoutes=false;
    chapter=Number((s.run?.z??s.result?.z??(G.lock(s,6)?0:6))>=6);
  }
  view=which;const isHome=view==='home';
  if((which==='zones'||which==='travel')&&!s.result){
    // Only one destination is available before the first clear.
    const opening=!s.run&&!s.clears[0]&&!G.lock(s,0);
    FX?.warm(s.run?.z??(opening?0:undefined),s.run?G.foe(s.run).id:opening?G.zones[0].mobs[0]:undefined);
  }
  $('sheet').hidden=isHome;$('underlay').hidden=isHome;$('home').hidden=!isHome;
  if(which!=='bonds')markSection(pages.get(view).section,view==='travel');
  if(which==='bag'){selectedSlot=-1;bagPage=0}
  if(which==='pills')pillTab=sub;
  if(which==='spells'){
    tabId=s.sect<0?0:s.sect;
    heartOpen=sub==='heart';heartPreview=-1;
  }
  if(!isHome){drawSheet(true);$('sheet').scrollTop=0}
  if(which==='spells'&&heartOpen)revealHeart();
  drawHUD();
}
function panel(title,inner,extra='',topic='',left='',back=''){
  if(atlasTrail?.role===s&&view!=='atlas'&&!left&&view!=='zones'&&view!=='travel'){
    back=btn('atlasResume','‹ 山河图','partyBack atlasReturn');
  }
  const help=topic?`<button class="panelHelp" data-a="guide" data-id="${topic==='index'?'':topic}" aria-label="${title}玩法介绍">${ico('log')}玩法</button>`:left;
  return `<div class="panelTitle${back?' hasPartyBack':''}">${back}${help}<span class="orn"></span><h2>${title}</h2><span class="orn mirror"></span><button aria-label="回到洞府" class="cross" data-a="home">${ico('close')}</button></div><div class="content ${extra}">${inner}</div>`;
}
// The map, party lobby and social album have independent destinations.
const socialTabs=[['album','仙缘录',0],['mail','传书',1],['estate','仙府',2]];
const travelTitles={duo:'历练',zones:'历练',party:'组队',team:'仙盟',wall:'剑气长城',boss:'世界首领',hunt:'七宿悬赏'};
function travelPanel(key,body,topic,unread=0,arena=false,extra={}){
  const social=socialTabs.some(([id])=>id===key),title=social?'仙缘':extra.title||travelTitles[key];
  const tabs=social?'<nav class="travelTabs" aria-label="仙缘">'+socialTabs.map(([id,label,page])=>{
    const badge=id==='mail'&&unread?`<span class="mailCount">${unread}</span>`:'';
    return `<button data-a="y-page" data-id="${page}" aria-pressed="${id===key}">${label}${badge}</button>`;
  }).join('')+'</nav>':'';
  const back=extra.back??(social||key==='zones'||key==='party'?'':btn('party','‹ 组队','partyBack'));
  return panel(title,`${tabs}<div class="travelBody travel-${arena?'arena':key} ${key==='zones'?'map':'yUI'}">${body}</div>`,'travelWindow',topic,'',back);
}
function drawSheet(reset=false,inferno) {
  if(view==='pills'&&dan.holding())return;
  if(view==='home')return;
  if(view==='atlas')return drawAtlas();
  if(view==='bonds')return Y.draw(reset);
  if(view==='zones'&&s.run){
    battle(reset,inferno);FX?.encounter();return;
  }
  const render={wild:W?.render,journey:J.render,zones:resultPanel,travel:adventure,bag:bag,sect:schools,spells:skills,pills:dan.render}[view];
  const scroller=()=>$('sheet').querySelector('.travelBody')||$('sheet');
  const pos=reset?0:scroller().scrollTop;
  const markup=render();
  if(reset||$('sheet')._last!==markup){
    const prev=$('sheet').contains(document.activeElement)?document.activeElement:null;
    const pair=view==='spells'&&$('sheet').querySelector('.miniSeal')?.dataset.id;
    // Timed drops can refresh a panel while the player is reading it.
    const folds=reset?[]:Array.from($('sheet').querySelectorAll('details[data-fold][open]'),d=>d.dataset.fold);
    html('sheet',markup);
    if(folds.length)for(const d of $('sheet').querySelectorAll('details[data-fold]')){
      if(folds.includes(d.dataset.fold))d.setAttribute('open','');
    }
    scroller().scrollTop=pos;
    if(view==='spells')showSchoolSeal(reset||pair!==$('sheet').querySelector('.miniSeal')?.dataset.id);
    if(view==='journey'){
      J.paintStone?.();
      const belt=$('sheet').querySelector('.petLine'),pick=belt?.querySelector('.picked');
      if(pick)belt.scrollLeft+=pick.getBoundingClientRect().left-belt.getBoundingClientRect().left-(belt.clientWidth-pick.offsetWidth)/2;
    }
    if(prev){
      let next=Array.from($('sheet').querySelectorAll('button')).find(b=>b.dataset.a===prev.dataset.a&&b.dataset.id===prev.dataset.id);
      if(next?.disabled&&next.closest('.heartActions'))next=$('sheet').querySelector('.heartCards [aria-pressed=true]');
      next?.focus({preventScroll:true});
    }
  }
  if(view==='travel')updateTravelStep();
  if(view==='zones')FX?.encounter();
}
function journal(){
  return s.logs.map(l=>`<div class="entry ${safe(l.tone)}"><time>${time(l.time)}</time> ${logText(l)}</div>`).join('');
}
const taskTabs=['入门','养成','历练','仙缘'];
let taskGroup=0,taskReturn=null;
const tasks=()=>window.YunTasks({G,s,btn,icon,n});
function showTask(back=null){
  popup('仙途指引',`<section id="questFocus" class="questFocus" aria-live="polite"></section>
    <div class="lessonHeading">${btn('log','修行纪事','link')}${btn('guide','全部玩法 ›','link')}</div>
    <details id="handbook"${back?.book||!G.missions[s.quest]?' open':''}><summary>修行手册</summary>
    <div class="guideTabs lessonTabs" role="group" aria-label="修行手册分类">${taskTabs.map((t,i)=>
      `<button data-a="taskTab" data-id="${i}" aria-pressed="${taskGroup===i}">${t}</button>`).join('')}</div>
    <div id="taskLessons" class="guideChapters"></div></details>`,'task');
  drawTask(true);
  if(back){
    const items=el.querySelectorAll('#taskLessons details');
    items.forEach((it,i)=>it.toggleAttribute('open',back.open.includes(i)));
    el.scrollTop=back.scroll;
  }
}
// Keep expanded entries, focus and scroll intact during automatic battles.
function drawTask(reset=false){
  const book=tasks(),entries=book.handbook(taskGroup);
  html('questFocus',book.focus());
  if(reset)$('taskLessons').innerHTML=entries.map(({label},i)=>
    `<details name="taskLessons"${i===0?' open':''}><summary>${label}<small id="lessonState${i}"></small></summary><div id="lessonBody${i}"></div></details>`).join('');
  entries.forEach(({progress,body},i)=>{
    put('lessonState'+i,progress);
    html('lessonBody'+i,body);
  });
}
function rememberTask(){
  taskReturn={book:$('handbook').hasAttribute('open'),scroll:el.scrollTop,open:Array.from(el.querySelectorAll('#taskLessons details'),(it,i)=>it.hasAttribute('open')?i:-1)};
}
function taskBackButton(){
  el.querySelector('.popTitle').insertAdjacentHTML('afterbegin',btn('taskBack','‹ 指引','panelHelp'));
}
function taskList(){
  rememberTask();
  popup('主线一览',`<p class="questOrder">已领 ${G.paidCount(s)} / ${G.missions.length} 项 · 按顺序领取，已领的任务会自动跳过。</p>${tasks().outline()}`,'taskList');
  taskBackButton();
  el.querySelector('[aria-current="step"]')?.scrollIntoView?.({block:'center'});
}
function taskTab(i){
  if(modal!=='task'||!taskTabs[i]||taskGroup===i)return;
  taskGroup=i;
  el.querySelectorAll('[data-a="taskTab"]').forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.id)===i)));
  drawTask(true);
}
const sigil=(i,alt=false)=>`<i class="sigil${alt?' relicAlt':''}" aria-hidden="true" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></i>`;
const relicIcon=r=>sigil(5+r.slot,r.type===6);
const gearIcon=g=>G.divine(g)?relicIcon(G.relicInfo(g)):icon(8+g.slot);
const elementOrder=G.roots.map(root=>G.schools.findIndex(school=>school.element===root.name));
function fatePanel(picking=false,f=s.fate,preview=false,previous=null){
  const root=G.roots[f.root],grade=G.grades[f.grade];
  const high=f.apt.indexOf(Math.max(...f.apt));
  const apt=elementOrder.map(i=>{
    const value=f.apt[i],delta=previous?value-previous.apt[i]:0;
    const change=previous?`<em class="fateDiff ${delta>0?'jade':delta<0?'red':''}">${delta>0?'+'+delta:delta<0?'−'+(-delta):'持平'}</em>`:'';
    return `<div class="apt apt${i}${i===high?' rootPeak':''}"><span>${G.schools[i].skill}</span><b>${value}</b><i style="--ratio:${value}%"></i>${change}</div>`;
  }).join('');
  return `<div class="birth${previous?' fateDraft':''}" data-grade="${f.grade}">
    <div class="birthTop">${sigil(f.root)}
      <div><h4>${root.name}灵根 <span class="originGrade grade${f.grade}">${grade.name}</span></h4>
      <small><span>修炼 +${grade.speed}%</span> · <span>${G.affixes[root.key].label} +${root.value}%</span></small></div>
      ${preview?'':picking?btn('reroll','免费重测','btn smallbtn'):btn('aptInfo','详情','link')}</div>
    ${picking?'<details class="birthMore"><summary>功法资质<small>推荐 · '+G.schools[high].name+'</small></summary>':'<div class="aptTitle"><strong>功法资质</strong><small>推荐 · '+G.schools[high].name+'</small></div>'}
    <div class="aptList">${apt}</div>${picking?'<p class="hint">本属性资质最高。入道后可花灵石逆天改命。</p></details>':''}
  </div>`;
}
// A read-only flourish on the new card. Closing, choosing or rerolling replaces
// its DOM immediately. Reopening an existing offer never runs this path.
const seenFates=new Set();
const fateCues=[
  {ms:300,free:'select',reveal:'ink'},
  {ms:500,free:'ink',reveal:'dew'},
  {ms:800,free:'dew',reveal:'level'},
  {ms:1500,free:'gem',reveal:'gem'}
];
function fateEffect(kind,f){
  if(document.hidden)return;
  const prefs=FX?.fxPrefs?.()||{},tier=fateCues[f.grade],offer=kind==='offer';
  const reduced=s.reduced||prefs.reduced||window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const brief=prefs.eco||prefs.quality===0||(prefs.skip&&seenFates.has(f.grade));
  const ms=offer?(brief?240:tier.ms):kind==='free'?200:kind==='take'?520:310;
  if(!s.quiet){
    const cue={free:tier.free,take:'seal',keep:'close',offer:tier.reveal}[kind];
    FX?.cultivate?.(offer&&!reduced&&!brief?{cue:'wind',second:cue,delay:ms/2500}:{cue});
  }
  if(reduced)return;
  const card=el.querySelector(offer?'.fateDraft':'.birth');
  if(!card)return;
  card.dataset.fateFx=kind;
  card.style.setProperty('--fateTime',ms+'ms');
  if(offer&&!brief){
    seenFates.add(f.grade);
    const points=elementOrder.map((i,j)=>`<i class="el${i}" style="transform:rotate(${j*72}deg)"></i>`).join('');
    card.querySelector('.sigil').insertAdjacentHTML('beforeend',`<span aria-hidden="true" class="fateWheel">${points}</span>`);
    if(f.grade>=2)card.classList.add(f.grade===3?'fateHeaven':'fateEarth');
  }else if(kind==='take'){
    el.querySelector('.summary .avatar')?.insertAdjacentHTML('beforeend',`<span class="fateSeal" aria-hidden="true">${sigil(f.root)}</span>`);
  }
}
function rerollFate(){
  const host=$('birthRoll');
  if(!host||G.reroll(s))return;
  const focused=host.contains(document.activeElement);
  const more=host.querySelector('details[open]');
  host.innerHTML=fatePanel(true);
  if(more)host.querySelector('details').setAttribute('open','');
  if(focused)host.querySelector('[data-a=reroll]').focus({preventScroll:true});
  fateEffect('free',s.fate);
}
function fateAction(){
  return btn('refine',s.fateOffer?'逆天改命 · 查看结果':'逆天改命 · '+n(G.fateCost(s))+' 灵石','btn smallbtn');
}
// A session total is local to this dialog. Only the last paid offer belongs
// to the save, including its original price if the player has since advanced.
let fateCount=0,fateSpent=0,lastFateConfirm;
// Only the first payment and a heaven override change the meaning of the
// tapped position. Ignore a double-tap there, never throttle repeat rolls.
function duplicateFateTap(evt,action){
  if(!evt.detail)return false;
  const last=lastFateConfirm;
  if(action==='fateRoll'||action==='fateOverride'){
    lastFateConfirm={time:evt.timeStamp,x:evt.clientX,y:evt.clientY};
    return false;
  }
  if(!last||evt.timeStamp-last.time>260)return false;
  return Math.hypot(evt.clientX-last.x,evt.clientY-last.y)<20;
}
function refineDialog(){
  const cost=G.fateCost(s);
  if(s.fateOffer){
    popup('逆天改命',
      '<h4 class="fateCurrent">当前灵根<small>剩余 <b id="fateBalance">'+n(s.stones)+'</b> 灵石</small></h4>'+fatePanel(false,s.fate,true)+
      '<h4 class="fateHeading">候选灵根 <small>尚未生效</small></h4>'+
      '<div id="fateNext" aria-live="polite" aria-atomic="true"></div>'+
      '<div class="fateFooter"><div id="fateReceipt"></div><div id="fateControls"></div></div>','fateChoice');
    drawFateOffer();
  }else{
    popup('逆天改命',fatePanel(false,s.fate,true)+
      '<p class="hint">可连续重测五行、品阶和资质，品阶可能降低。换用后才生效，费用不退。</p>'+
      '<div class="fateQuote"><span>'+G.realms[G.realm(s.lv)]+'期每次 <b>'+n(cost)+' 灵石</b></span>'+
      '<span>当前持有 <b><span id="fateBalance">'+n(s.stones)+'</span> 灵石</b></span></div><div class="actions">'+btn('profile','返回')+
      btn('fateRoll',s.stones<cost?'灵石不足':'确认花费 '+n(cost)+' 灵石','btn primary',cost,s.stones<cost)+'</div>','fateRoll');
  }
}
function drawFateOffer(){
  $('insideNote').classList.remove('show');
  $('fateNext').innerHTML=fatePanel(false,s.fateOffer,true,s.fate);
  put('fateReceipt',fateCount?'本轮 '+n(fateCount)+' 次 · 已扣除 '+n(fateSpent)+' 灵石':'上次已扣除 '+n(s.fateOfferCost)+' 灵石');
  drawFateControls();
}
function drawFateControls(warn=false){
  const cost=G.fateCost(s),poor=s.stones<cost;
  const controls=$('fateControls');
  // Keep the destructive confirmation away from the repeat button, so that
  // tapping the same spot twice can only cancel this warning.
  controls.innerHTML=warn?
    '<p class="red" role="alert">再测会放弃天阶候选，确定继续吗？</p><div class="fateActions">'+
      btn('fateOverride','放弃天阶再测<small>'+n(cost)+' 灵石</small>','btn fateDiscard',cost,poor)+
      btn('fateCancel','取消','btn primary')+'</div>':
    '<p>再测将覆盖候选，关闭可暂存。</p><div class="fateActions">'+
      btn('fateKeep','保留原有','btn quiet')+btn('fateTake','换用候选')+
      btn('fateAgain',(poor?'灵石不足':'再测一次')+'<small>'+n(cost)+' 灵石</small>','btn primary',cost,poor)+'</div>';
}
// The character can earn stones while the comparison stays open. Never
// silently authorise a higher price than the one on the pressed button.
function syncFateBalance(){
  const amount=n(s.stones);
  if($('fateBalance')?.textContent===amount)return;
  put('fateBalance',amount);
  const cost=G.fateCost(s),poor=s.stones<cost;
  if(modal==='fateRoll'){
    const roll=el.querySelector('[data-a=fateRoll]');
    if(roll.disabled!==poor&&+roll.dataset.id===cost)refineDialog();
  }else{
    const again=el.querySelector('[data-a=fateAgain]');
    if(again&&again.disabled!==poor&&+again.dataset.id===cost)drawFateControls();
  }
}
function rollFateOffer(action,price,target){
  const first=action==='fateRoll',override=action==='fateOverride';
  if(!el.contains(target)||modal!==(first?'fateRoll':'fateChoice'))return;
  if(price!==G.fateCost(s)){
    refineDialog();notify('境界已变化，请确认新的灵石费用');return;
  }
  const previous=s.fateOffer,paid=s.fateOfferCost,balance=s.stones;
  if(first ? previous : !previous)return;
  if(previous?.grade===3&&!override){
    drawFateControls(true);
    el.querySelector('[data-a=fateCancel]').focus({preventScroll:true});
    return;
  }
  const error=first?G.refineFate(s):G.replaceFate(s);
  if(error){notify(error);return}
  if(!save()){
    s.stones=balance;
    if(previous){s.fateOffer=previous;s.fateOfferCost=paid}
    else{delete s.fateOffer;delete s.fateOfferCost}
    notify('存档写入失败，未扣除灵石');return;
  }
  fateCount++;fateSpent+=s.fateOfferCost;
  if(first)refineDialog();else drawFateOffer();
  fateEffect('offer',s.fateOffer);
  el.querySelector('[data-a=fateAgain]').focus({preventScroll:true});
}
function aptitudeInfo(){
  popup('灵根与资质',`<p>五行决定战斗天赋。灵根品阶提供静修加成，${G.grades.map(g=>g.name+' +'+g.speed+'%').join('、')}。灵根不限制拜师，功法资质影响法术和研习花费。</p>
    ${elementOrder.map(i=>{
      const school=G.schools[i],a=G.aptitude(s,i);
      return `<div class="desc"><strong>${school.name} · ${school.skill} ${a.value}/100</strong><small>法术威力 +${a.bonus}% · 学习与精进花费 −${a.discount}%</small></div>`;
    }).join('')}
    <p class="hint">资质跟随法术所属宗门，影响额外伤害与回复。转宗和切换角色形象都会保留资质。</p>
    <div class="actions">${fateAction()}${btn('profile','返回属性')}${btn('spells','查看功法','btn primary')}</div>`);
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
    ${!s.sex?`<div id="birthRoll" aria-live="polite">${fatePanel(true)}</div>`:''}
    ${s.sex?'<p class="hint">保留修行和仙缘进度。'+(s.romanceTarget==='any'?'':'恋爱剧情随性别切换。')+'</p>':''}
    ${testing&&!s.sex?'<p class="trialCopy">独立试玩存档 · 不影响正式版角色</p>':''}
    <div class="actions">${s.sex?'':testing?btn('trial-new','3 倍试战','btn'):'<button class="link" id="introSound" data-a="fx-listen">聆听入山曲</button>'}${btn('confirmRole',s.sex?'确认更换':'踏入仙途','btn primary roleCTA')}</div>
    ${!s.sex&&!testing?'<div class="yunRestore">'+(cloud?btn('cloud-open','读取云端存档','link'):'')+btn('import','导入本机存档','link')+(window.YunLines?btn('lines','切换线路','link'):'')+'</div>':''}`,'roles');
  if(!s.sex){
    el.querySelector('.cross').hidden=true;
    if(!testing&&window.YunInstall){
      el.querySelector('.popTitle').insertAdjacentHTML('afterbegin',btn('installApp','安装到桌面','panelHelp'));
      if(window.YunInstall.standalone())
        el.querySelector('.yunRestore').insertAdjacentHTML('beforebegin','<p class="hint">已有角色？请先读取云端存档或导入原浏览器的存档。</p>');
    }
  }
}
function choosePortrait(sex){
  roleChoice=sex;
  if(!s.sex)document.body.dataset.hero=previewSex=sex;
  el.querySelectorAll('.roleChoice').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===sex)));
}
function collection(){
  const fromProfile=modal==='profile'||modal==='profileCollection';
  const back=fromProfile?btn('profile','返回名录'):btn('close','返回通天塔');
  const box=s.collection||{title:-1,view:-1,owned:0};
  const counts=X.names.filter(t=>t[2](s)).length;
  const titles=X.names.map(([name,goal,has],i)=>
    '<div class="keepsake"><span><b>'+name+'</b><small>'+goal+'</small></span>'+
    btn('wearTitle',box.title===i?'摘下':has(s)?'佩戴':'未获','btn smallbtn'+(has(s)?' primary':''),i,!has(s))+'</div>').join('');
  const decor=X.scenery.map(([name,text,cost],i)=>{
    const owned=box.owned&(1<<i),locked=i===3&&!X.names[3][2](s);
    return '<div class="keepsake"><span><b>'+name+'</b><small>'+text+'</small></span>'+
      btn('previewDecor',box.view===i?'收起':owned?'布置':locked?'未获':cost?cost/10000+' 万灵石':'领取','btn smallbtn',i,locked)+'</div>';
  }).join('');
  const stones=s.paths.quarry?.collection?btn('jade-Open','珍石雅藏 ›','link'):'';
  popup('山海藏珍','<p class="jNote">仅改变外观 · 永久保留</p>'+stones+'<h4>洞府景致 · '+short(s.stones)+' 灵石</h4>'+decor+'<h4>称号 · '+counts+' / '+X.names.length+'</h4>'+titles+back,fromProfile?'profileCollection':'collection');
}
function showProfile(){
  const st=G.displayStats(s);
  popup('道友名录',`<div class="summary"><span class="avatar">${icon(0)}</span><h4>${safe(s.name)} ${btn('rename',ico('edit')+'改名','link')}</h4><p>${G.rank(s.lv)} · ${G.schools[s.sect]?.name||'散修'}</p></div>
    ${fatePanel()}<div class="actions">${fateAction()}</div>
    ${btn('collection','山海藏珍 · 称号与景致 ›','link')}${J.trainingLink()}
    <div class="facts">${[['战力',n(st.power)],['气血',n(st.hp)],['攻击',n(st.atk)],['防御',n(st.def)],['暴击率',st.crit+'%'],['暴击伤害',st.critDmg+'%'],['击败妖兽',n(s.kills)],['神装',G.divineCount(s)+' 件'],['通关秘境',n(sum(s.clears))+' 次'],['仙途指引',G.paidCount(s)+' / '+G.missions.length]].map(([k,v])=>`<span>${k} <b>${v}</b></span>`).join('')}</div>
    <div class="actions profileLinks">${btn('roles','切换形象','btn smallbtn') }${btn('rates','修速明细','btn smallbtn')}${btn('realms','九境图','btn smallbtn')}</div>
    <div class="actions">${btn('bag','查看装备')}${btn('spells','查看功法','btn primary')}</div>`,'profile');
}
const signedPower=diff=>(diff>0?'+':'')+n(diff);
function setChanges(gear,afterState=s){
  const before=X.setCounts(s.equip),after=X.setCounts(gear),effects=[];
  const oldResonance=X.resonantSet(s),newResonance=X.resonantSet(afterState,gear);
  X.sets.forEach(([name,key,v,key2,v2],z)=>{
    for(const [threshold,stat,value] of [[2,key,v],[4,key2,v2]]){
      if((before[z]>=threshold)===(after[z]>=threshold))continue;
      effects.push((after[z]>=threshold?'激活':'失去')+name+threshold+'件（'+G.affixes[stat].label+' +'+value+'%）');
    }
  });
  if(oldResonance!==newResonance){
    if(oldResonance>=0)effects.push('失去'+X.sets[oldResonance][0]+'四件共鸣');
    if(newResonance>=0)effects.push('激活'+X.sets[newResonance][0]+'四件共鸣');
  }
  return effects;
}
function loadoutChanges(gear){
  const effects=setChanges(gear);
  for(const [i,g] of gear.entries()){
    const old=G.relicInfo(s.equip[i]),incoming=G.relicInfo(g);
    if(old&&old.skill!==incoming?.skill)effects.push('失去「'+old.skill+'」');
    if(incoming&&incoming.skill!==old?.skill)effects.push('获得「'+incoming.skill+'」');
  }
  return effects;
}
function comparison({gear,now,next}){
  const effects=[];
  for(const [k,name] of [['power','战力'],['atk','攻击'],['def','防御'],['hp','气血']]){
    const diff=next[k]-now[k];
    if(diff)effects.push(name+(diff>0?' +':' ')+n(diff));
  }
  effects.push(...loadoutChanges(gear));
  return effects.join(' · ')||'面板持平，可对比词条';
}
function headline(e){
  const a=e.origin;if(!a)return '';
  const current=G.displayStats(s),gain=current.power-a.power;
  // Compare one swap at a time against the same post-settlement character.
  let best;
  for(const pool of [s.vault,s.bag])for(const g of pool){
    if(g.id<a.uid||!G.canSwapGear(s,g))continue;
    const preview=G.gearPreview(s,g,current);
    if(preview.delta<=0)continue;
    if(!best||preview.delta>best.delta||preview.delta===best.delta&&g.id<best.item.id)best=preview;
  }
  const news=G.zones.flatMap(({name,i})=>[
    !a.open[i]&&!G.lock(s,i)?name+'已开放':'',
    s.clears[i]&&s.paths.depths[i]>a.depths[i]?name+' · '+G.tiers[s.paths.depths[i]].name+'首通':''
  ]).filter(Boolean);
  if(gain)news.unshift('本次战力变化　'+(gain>0?'+':'')+n(gain)+'（含临时增益变化）');
  if(!best)return news.map(text=>'<p class="jNote">'+text+'</p>').join('');
  const g=best.item;
  return '<div class="rewardLead"><small>此行所得</small><strong>'+G.qualities[g.q]+' · '+G.itemName(g)+'</strong>'+
    '<small>换上后　'+comparison(best)+'</small>'+
    news.map(text=>'<small>'+text+'</small>').join('')+
    '<div class="actions">'+btn('detail','对比装备','btn smallbtn',g.id)+
    btn('close',s.run?'继续挂机':'继续修行','btn smallbtn primary')+'</div></div>';
}
// Only show gains from this settlement. Archive links read the original
// encounter or action track, never resimulate a battle or repeat its rewards.
function tripReport(e){
  const trip=e.travelRecap,rows=[];
  if(trip){
    const findings=[];
    trip.maps.forEach((mask,z)=>{
      if(!mask)return;
      const book=G.Atlas.book[z];
      if(mask&16)rows.push('<p><b>首胜</b>'+book.boss+' · '+G.zones[z].name+'</p>');
      for(let k=0;k<4;k++)if(mask>>k&1)findings.push(book.rare[k]);
    });
    if(findings.length)rows.push('<p><b>新发现</b>'+findings.join('、')+'</p>');
    trip.acts.forEach((bits,id)=>{
      if(!bits)return;
      const story=G.TravelLog.story(s,id);
      if(!story)return;
      const titles=[0,1,2].filter(i=>bits>>i&1).map(variant=>G.TravelStories.describe({...story,variant}).title);
      rows.push(btn('y-tripStory','<b>新故事</b>'+G.Bonds.roster[id].name+' · '+safe(titles.at(-1))+(titles.length>1?' 等 '+titles.length+' 幕':'')+' ›','tripStory',id));
    });
    const extra=[trip.iron?'玄铁 +'+trip.iron:'',trip.herbs?'灵草 +'+trip.herbs:'',trip.springs?'灵脉复苏 ×'+trip.springs:''].filter(Boolean);
    if(extra.length)rows.push('<p><b>奇遇</b>'+extra.join('　')+'</p>');
    const record=trip.serial&&G.Voyage.records(s).find(r=>r.serial===trip.serial);
    if(record){
      const title=G.Voyage.label(record.o)||(record.o.mode==='hidden'?G.Atlas.book[record.o.z].boss:'双人远征');
      rows.push(btn('y-highlights','<span>'+title+' · '+G.zones[record.o.z].name+'</span><strong>观看精彩战斗 ›</strong>','tripFilm',record.serial));
    }
  }
  if(e.divine)rows.unshift(btn('vault','<b>神装</b>离线获得极品神装 ×'+e.divine+' · 查看神藏 ›','tripStory'));
  if(e.travelEvents)rows.push(btn('y-duo','历练奇遇 ×'+e.travelEvents+(e.travelStones?' · 灵石 +'+n(e.travelStones):'')+' · 查看战报 ›','tripNotes',3));
  return rows.length?'<section class="tripHighlights"><h4>此行见闻</h4>'+rows.join('')+'</section>':'';
}
function offReport(e){
  const source=G.zones[s.run?.z??s.result?.z];
  const cores=e.coreDrops||G.zones.map(z=>z===source?e.materials?.[6]||0:0);
  const coreNames=G.zones.filter(z=>cores[z.i]);
  const meeting=G.Bonds.firstMeetings.find(m=>s.bonds?.people[m.id]?.arrival===G.Bonds.pendingArrival);
  const canEnterFoundation=s.lv===8&&G.ready(s)&&G.requirements(s,1).every(r=>r.ok);
  const breakdown=e.dungeonTime||e.materials?.some(Boolean)||e.recycled;
  popup('归山有获',`${headline(e)}<div class="summary">${icon(4)}<h4>离线静修 ${shortTime(e.practice,Math.floor)}</h4><p class="jade">静修 +${n(e.amount)} 修为${e.battleXP?' · 秘境 +'+n(e.battleXP)+' 修为':''}</p>${e.gain?'<p>连升 '+e.gain+' 重，现为'+G.rank(s.lv)+'</p>':''}</div>
  ${e.dungeonTime?`<p class="centertext">秘境离线 ${shortTime(e.dungeonTime,Math.floor)} · ${e.dungeonSpeed} 倍速 · ${s.run?(s.repeat?'连战中':'战斗中'):'已结束'}</p>`:''}
  ${e.dungeonTime||e.stones?`<div class="facts">
    <span>灵石合计 <b>+${n(e.stones)}</b></span>
    ${e.dungeonTime?`<span>通关 <b>${n(e.wins)} 次</b></span><span>装备 <b>+${n(e.gear)}</b></span><span>掉落丹药 <b>+${n(e.pills)}</b></span>`:''}
    ${!breakdown?'<span>洞府 <b>'+shortTime(e.estate,Math.floor)+'</b></span>':''}</div>`:''}
  ${tripReport(e)}
  ${breakdown?`<details class="moreInfo awayDetails"><summary>收益明细与材料</summary>
    <div class="facts"><span>洞府 <b>${shortTime(e.estate,Math.floor)}</b></span>
    ${e.dungeonTime?`<span>击败 <b>${n(e.kills)}</b></span><span>秘境灵石 <b>+${n(e.battleStones)}</b></span><span>洞府灵石 <b>+${n(e.stones-e.battleStones-(e.travelStones||0))}</b></span>`:''}</div>
  ${e.materials?.some(Boolean)?'<div class="supplies">'+e.materials.slice(0,6).map((v,i)=>v?'<span>'+['灵草','玄铁','心得','灵果','炼丹','洗髓砂'][i]+' '+(v>0?'+':'')+n(v)+'</span>':'').join('')+
    coreNames.map(z=>'<span>'+z.prefix+'精魄 +'+n(cores[z.i])+'</span>').join('')+'</div>':''}
  ${e.recycled?`<div class="supplies"><span>自动回收 ${n(e.recycled.sold)} 件</span><span>吞噬 ${n(e.recycled.fed)} 件</span><span>器韵 +${n(e.recycled.essence)}</span></div>`:''}
  </details>`:''}
  ${s.paths.furnace.held.length?btn('go','暂存装备 '+n(s.paths.furnace.held.length)+' 件 · 查看行囊 ›','legendNotice','bag'):''}
  ${coreNames.length?btn('cores',(coreNames.length===1?coreNames[0].prefix+'精魄 · 现有 '+n(s.paths.cores[coreNames[0].i])+' 枚':'各境精魄')+' · 查看用途 ›','legendNotice'):''}
  ${J.notices()}
  ${meeting?btn('y-intro','初遇'+G.Bonds.roster[meeting.id].name+' · '+meeting.title+' ›','legendNotice',meeting.id):''}
  ${Y?.unread()?btn('y-mail','仙缘 · 查收飞剑传书','legendNotice'):''}
  ${canEnterFoundation?'<p class="hint">筑基条件已齐。成功时消耗一枚聚灵丹。'+(G.gateInfo(s).chance===100?'本次直接突破必成，无需筑基丹。':'使用筑基丹可提高本次成功率。')+'</p>':G.atGate(s)&&G.ready(s)?'<p class="hint">请在九境图中查看破境条件。</p>':''}
  <div class="actions">${!s.sex?btn('roles','选择角色','btn primary'):btn('close',e.travelEvents&&s.run?'继续历练':'继续修行',canEnterFoundation?'btn':'btn primary')}${canEnterFoundation?btn('realms','突破筑基','btn primary'):G.atGate(s)?btn('realms','查看九境图'):''}</div>`,'offline');
  FX?.offline(e);
}

const realmIcon=i=>`<i aria-hidden="true" class="realmIcon" style="background-position:${i%3*50}% ${Math.floor(i/3)*50}%"></i>`;
const pathNames=['筑基','蜕变','超脱'];
const phaseText=['引气入体','筑立道基','凝气成丹','丹破婴生','元神显化','炼神还虚','形神合一','万法归一','九劫归真'];
function showRealms(to=Math.min(8,G.realm(s.lv)+1)){
  realmTarget=to;
  popup('九境图',`<div class="pathHead"><strong id="pathRank"></strong>${btn('fx-gallery','破境回顾','link')}${btn('road','百日问道 ›','link')}</div>
    <div id="pathMap" class="pathMap"></div>
    <div class="pathDetail" id="pathDetail"></div>`,'realms');
  drawRealms();
}
// A failed local checkpoint must not strand an already charged dose or reveal an
// unsaved outcome. Keep the old role object alive for existing screen callbacks.
function safeGateAction(action){
  if(blocked||paused||replayQueue.length||gateFilm)return '进度同步中，请稍后再试';
  const before=JSON.stringify(s);
  const err=action();
  if(err)return err;
  if(save())return '';
  const previous=JSON.parse(before);
  for(const key of Object.keys(s))if(!(key in previous))delete s[key];
  Object.assign(s,previous);
  return '本机存档写入失败，本次未结算。请检查存储空间。';
}
function cancelGate(){
  gateOrder=gateFilm=gateReview=null;
  FX?.cancelGate?.();
}
function tryGate(to,usePill,target){
  const order=gateOrder;
  if(!order||order.owner!==s||order.to!==to||modal!=='gateConfirm'||!el.open||!el.contains(target))return;
  gateOrder=null;
  let result;
  const err=safeGateAction(()=>{
    result=G.attemptGate(s,to,usePill,Math.random,order.attempt);
    return result.error;
  });
  if(err){showRealms(to);notify(err);return}
  gateFilm=order;
  openView('home');
  function reveal(){
    if(gateFilm!==order)return;
    gateFilm=null;
    if(s===order.owner&&!paused&&!blocked){
      drawHUD();
      const canReplay=!!FX?.gateSequence&&!FX.fxPrefs?.().reduced&&!s.reduced;
      gateUI.outcome(result,canReplay);
      if(canReplay)gateReview={owner:s,result};
    }
  }
  try{
    if(!FX?.gateSequence?.(result,reveal))reveal();
  }catch{
    // A missing renderer, for example after a WebView context loss, is cosmetic.
    FX?.cancelGate?.();
    reveal();
  }
}
function conditionLine(r,enacted){
  const met=enacted||r.ok;
  const amount=short(r.cost?r.value:Math.min(r.value,r.goal))+' / '+n(r.goal);
  const jump={zones:'秘境',spells:s.sect<0?'拜师':'功法',bag:'行囊',pills:'丹房'}[r.page];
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
  const next=to===current+1,ready=next&&G.atGate(s)&&G.ready(s);
  const enough=done||s.lv===to*9-1&&s.xp>=G.need(s.lv);
  put('pathRank',G.rank(s.lv)+' · '+(s.lv+1)+' / 81');
  html('pathMap',G.realms.map((name,i)=>`<button class="phase ${i<current?'past':i===current?'now':''}" data-a="phase" data-id="${i}" aria-pressed="${i===to}">
    ${realmIcon(i)}<span><strong>${name}期</strong><small>${i===current?'当前':i<current?'已至':i===current+1?'下一境':phaseText[i]}</small></span>
  </button>`).join(''));
  const conditions=gate?G.requirements(s,to):[];
  const trial=gate?.trial,can=ready&&conditions.every(r=>r.ok);
  const trialPending=trial&&!done&&s.trialWon!==to;
  let action='';
  if(next&&trialPending){
    if(s.run)action=btn('adventure',s.run.trial?'返回试炼':'查看当前战斗','btn primary');
    else action=btn('trialInfo','挑战'+trial.title,'btn primary',to,!ready);
  }else if(next)action=btn('breakthrough','突破至'+G.realms[to]+'期','btn primary',to,!can);
  else if(current<8)action=btn('phase','查看下一境','btn',current+1);
  else action=btn('close','继续修行','btn');
  const tier=Math.floor(to/3),title=gate?gate.name:phaseText[0];
  const extra=to===8&&s.lv===G.MAX?'渡劫九重圆满，已达仙途之巅。':
    done?'已踏入'+G.realms[to]+'期。'+(to===current&&current===8?'修至渡劫九重即为圆满。':''):
    '按顺序逐境突破，可提前准备所需物品。';
  html('pathDetail',`
    <div class="rite"><h4>${G.realms[to]} · ${title}</h4><small>${['下','中','上'][tier]}三境 · ${pathNames[tier]}</small></div>
    ${gate?`<div class="req ${enough?'met':''}"><i>${enough?ico('check'):''}</i><span>${G.rank(to*9-1)}修为满</span><b id="pathXp"></b></div>`:''}
    ${conditions.map(r=>conditionLine(r,done)).join('')}
    ${next?gateUI.path(can,trialPending):'<p class="hint">'+extra+'</p>'}<div class="actions">${action}</div>`);
  if(gate)put('pathXp',enough?'已达成':s.lv===to*9-1?'还差 '+n(Math.ceil(G.need(s.lv)-s.xp)):'未达成');
}
let roadPage=0,roadOrigin='';
function showRoad(c=G.realm(s.lv)){
  roadPage=c;
  if(modal!=='roadHelp')roadOrigin=modal;
  const back=roadOrigin==='training'?btn('x-training','返回境界与养成','link'):
    roadOrigin==='rates'?btn('rates','返回修速明细','link'):'';
  popup('百日问道',`<div class="roadTop"><div><strong id="roadTotal"></strong><small id="roadNext"></small></div>${btn('roadHelp','修行说明','link')}</div>
    <div class="roadNav" id="roadNav"></div><div id="roadBody"></div>${back}`,'road');
  drawRoad();
}
function rankSchedule(c){
  const start=c*9,last=c===8;
  const rows=Array.from({length:9},(_,i)=>{
    const lv=start+i;
    const status=lv<s.lv?'已突破':lv>s.lv?'未到达':lv===G.MAX?'已满级':G.ready(s)?'已圆满':'修炼中';
    return `<tr${s.lv===lv?' aria-current="step"':''}><th scope="row">${G.rank(lv).slice(2)}</th><td>${lv===G.MAX?'—':n(G.need(lv))}</td><td>${R.rankPercent(lv)}%</td><td>${lv===G.MAX?'—':n(R.baseMinute(lv))}</td><td>${status}</td></tr>`;
  });
  const hint=last?'渡劫八重修为圆满，即可升至九重满级。':
    `九重修为圆满且满足破境条件后，可在九境图中手动突破至${G.realms[c+1]}期。多余修为留到下一重。`;
  return `<details class="rankSchedule"><summary>九重修为明细</summary>
    <table class="tierTable"><thead><tr><th>${G.realms[c]}</th><th>所需修为</th><th>三围</th><th>静修/分</th><th>进度</th></tr></thead><tbody>${rows.join('')}</tbody></table>
    <p class="jNote">攻防气血按本境一重的基础值计算。升至四重加 15 个百分点，七、九重各加 25，其余各加 10。静修为每分钟基础修为。${hint}</p></details>`;
}
function drawRoad(){
  const c=roadPage,ch=R.chapters[c],max=s.lv===G.MAX;
  const seals=s.road.marks.reduce((v,mask)=>v+mask.toString(2).replace(/0/g,'').length,0);
  put('roadTotal',G.rank(s.lv)+' · 道印 '+seals+' / 36');
  const {wait,remaining}=G.forecast(s);
  put('roadNext',max?'渡劫九重已圆满':wait?'还差 '+n(Math.ceil(remaining))+' · 静修约 '+shortTime(wait):G.atGate(s)?'修为圆满 · 可查看破境条件':'修为圆满 · 可升重');
  html('roadNav',G.realms.map((name,i)=>{
    const done=s.road.marks[i]===15;
    const claimable=[0,1,2].some(j=>{const t=R.goal(G,s,i,j);return !t.done&&t.ready});
    return `<button data-a="roadPage" data-id="${i}" aria-pressed="${i===c}" class="${claimable?'lit':''}">
      ${realmIcon(i)}<span>${name}<small>${done?'已圆满':G.realm(s.lv)===i?'当前':G.realm(s.lv)>i?'已突破':'未到达'}</small></span></button>`;
  }).join(''));
  const m=R.opponent(G,c+1),won=R.has(s,c,3),can=s.lv>=ch.lv&&s.road.marks[c]===7;
  const caps=R.limit(c*9);
  const goals=ch.tasks.map((_,j)=>{
    const t=R.goal(G,s,c,j);
    const action=t.done?'<span class="litSeal">'+ico('check')+' 已点亮</span>':
      t.ready?btn('claimSeal','点亮','btn smallbtn primary',3*c+j):
      s.lv<t.lv?'<small>'+G.rank(t.lv)+'开启</small>':
      typeof t.page==='number'?btn('x-go','前往 ›','link',t.page):btn('requirement','前往 ›','link',t.page);
    return `<div class="roadTask"><div><strong>${t.label}</strong><small>${R.rewards[j][0]} +1%${t.done?'':'　'+t.value+' / '+t.target}</small></div>${action}</div>`;
  }).join('');
  const expanded=$('roadBody').querySelector('details[open]');
  html('roadBody',`<div class="roadTitle"><strong>${ch.name}</strong><span>${G.rank(ch.lv)}开试炼</span></div>
    <div class="roadCaps" aria-label="${c===8?'渡劫初期上限':'本境上限'}">
      <span>灵宠<b>${caps.pet} 级</b></span>
      <span>法宝<b>${caps.art} 阶</b></span><span>心法<b>${caps.style} 重</b></span>
    </div>
    ${c===8?'<small class="roadFinal">五重灵宠 29 级，七重法宝十阶，八重灵宠 30 级、心法十重。</small>':''}
    ${rankSchedule(c)}
    ${goals}
    ${c===3&&!R.has(s,3,1)?'<small class="roadFinal">穿戴两件灵纹装备。将两件装备分别强化至 +5 即可获得玄纹。</small>':''}
    ${c===8&&!R.has(s,8,0)?'<small class="roadFinal">秘境掉落的基础神装和炼器坊铸造的首领神装都能点亮此印，穿戴或收入神藏均可。</small>':''}
    <div class="roadFoe">${beast(m.id)}<div><strong>${G.beasts[m.id]} · ${ch.rule}</strong>
    <small>${ch.desc}。限 ${ch.turns} 回合，首胜法术威力 +1%。</small></div></div>
    <div class="actions">${btn('realms',roadOrigin==='realms'?'返回九境图':'九境图')}${won?'<span class="litSeal">'+ico('check')+' 本章圆满</span>':s.run?btn('adventure','查看战斗','btn primary'):
    btn('vow',can?'问道试炼':s.lv<ch.lv?G.rank(ch.lv)+'开启':'需点亮三印','btn primary',c,!can)}</div>`);
  if(expanded&&!expanded.isConnected)$('roadBody').querySelector('.rankSchedule').open=true;
}
function roadHelp(){
  popup('修行说明',`<div class="desc"><strong>修为与升重</strong>静修、打怪、吐纳和丹药都能增加修为。修为满即可升重，多余修为继续累积。开启自动升重可连升数重，跨越大境界需在九境图中手动确认。</div>
    <div class="desc"><strong>问道九章</strong>展开各章的「九重修为明细」可查看每重所需修为。主界面时间按静修估算，打怪、吐纳或服丹都能提前圆满。</div>
    <div class="desc"><strong>道印与试炼</strong>每境一、四、七重各开放一个目标，完成后点击点亮，永久提升属性。九重集齐本章三印，即可单独挑战守关者。可以回头补做，不影响破境。试炼不连战，无秘境掉落。</div>
    <div class="desc"><strong>本重进度</strong>${G.rank(s.lv)} · ${s.lv===G.MAX?'已圆满':'修为 '+n(s.xp)+' / '+n(G.need(s.lv))}。</div>
    <div class="actions">${btn('rates','修速明细') }${btn('roadBack','返回问道','btn primary',roadPage)}</div>`,'roadHelp');
}
function showTrial(to){
  const t=G.gates[to].trial,m=G.foe({trial:to});
  popup(t.title,`<div class="summary"><span class="rim">${beast(m.id)}</span><h4>${G.beasts[m.id]} · 法相</h4>
    <p>气血 ${n(m.hp)}　攻击 ${n(m.atk)}　防御 ${n(m.def)}</p></div>
    <div class="desc"><strong>每四回合发动「${t.move[0]}」</strong>${t.move[1]}。</div>
    <p class="hint">开战后自动挑战守关法相。胜利后回九境图破境。试炼不连战，无掉落，失败不扣材料。</p>
    <div class="actions">${btn('realms','返回') }${btn('trial','开始试炼','btn primary',to)}</div>`);
}

// Production builds already load one scene per zone. Source and trial builds
// keep using the corresponding cell of the two-column landscape atlas.
function travelScene(zone){
  const pack=document.documentElement?.dataset.sheets;
  const name=pack?pack+'/scene-'+zone:'realmscapes';
  const url=window.YunScenery?.sheetUrl?.(name)??(testing?'../':'')+'art/'+name+'.webp?v=v14.3';
  // CSS variables resolve against the consumer stylesheet, which lives under
  // /pack in production. Anchor scenery to the same base as the battle loader.
  const src=document.baseURI&&window.URL?new window.URL(url,document.baseURI).href:url;
  return `--travel-scene:url(&quot;${safe(src)}&quot;);--tx:${pack?50:zone%2*100}%;--ty:${pack?50:Math.floor(zone/2)*25}%;--ts:${pack?'cover':'200% 500%'}`;
}
function updateTravelStep(){
  const run=s.run||s.result;
  if(run&&G.isDungeon(run))put('travelStep','第 '+(run.w+1)+' / '+G.zones[run.z].mobs.length+' 关');
}
const nextRoute=q=>G.zones[q.z].name+' · '+G.tiers[q.tier].name;
function syncRoute(before){
  if(!before||before===s.run||before.z===s.run?.z&&before.tier===s.run.tier)return false;
  if(view==='travel'&&before.nextZone&&s.run)chapter=Number(s.run.z>=6);
  // A route sheet can stay open over the final hit, or over a long replay.
  if(modal==='zone'){
    const id=Number(el.querySelector('.tierTabs [aria-pressed=true]')?.dataset.id);
    if(Number.isInteger(id)){
      const top=el.scrollTop;
      zoneInfo(Math.floor(id/4),id%4);el.scrollTop=top;
    }
  }
  return true;
}
function travelRun(){
  const b=s.run||s.result;
  if(!b)return '';
  const dest=b.nextZone;
  const dungeon=G.isDungeon(b);
  const title=b.vow?'问道试炼':b.tower?'通天塔':b.trial?G.gates[b.trial].trial.title:G.zones[b.z].name;
  const detail=dungeon?G.tiers[b.tier].name+'　·　<span id="travelStep"></span>':
    b.vow?R.chapters[b.vow-1].name:b.tower?'第 '+b.tower+' 层':'破境试炼';
  const status=s.run?(G.autoDungeon(s)?'连战中':'战斗中')+'　·　'+s.speed+' 倍速':
    b.status==='win'?'挑战成功':b.status==='leave'?'已撤退':'挑战结束';
  return `<button data-a="adventure" class="travelRun${s.run?' live':''}" style="${travelScene(b.z)}">
    <span><span class="runState">${status}</span><strong>${title}</strong>${detail}</span>
    <span class="watchRun">${s.run?'<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3"/></svg>观战':'查看战果'}</span></button>
    ${dest?'<div class="routeNext"><span>本轮后前往 <b>'+nextRoute(dest)+'</b></span>'+btn('cancelZone','取消','link')+'</div>':''}`;
}
function fellowBar(){
  const L=G.TravelLog,{id,z,unread,active,next}=L.status(s);
  const last=unread&&L.events(s)[0],friend=id>=0?G.Bonds.roster[id].name:'';
  const act=id>=0?(L.story(s,id)?.variant??-1)+1:0;
  const hint=last?safe(G.TravelStories.describe(last).title):active?'约 '+Math.ceil(next/60000)+' 分钟后有奇遇':
    id>=0&&act<3?G.zones[G.TravelStories.home(id)].name+' · 故事 '+act+'/3':
    z>=0&&!s.clears[z]?'首通后重游可遇奇遇':id>=0?'重游秘境，自动同行':s.bonds?.people.some(Boolean)?'选一位道友同行':'结识后可一路同行';
  return '<div class="fellowBar">'+btn('y-duo','<strong>'+(friend?friend+'随行':'邀请随行')+' ›</strong><small>'+hint+'</small>','fellowPick',0)+
    (unread?btn('y-duo','战报<i>'+unread+'</i>','link',3):'')+'</div>'+
    '<details class="moreInfo" data-fold="journeys"><summary>沿途见闻</summary><div class="actions">'+btn('y-duo','地方志','link',2)+
    (unread?'':btn('y-duo','战报','link',3))+'</div></details>';
}
let showRoutes=false;
function adventure(){
  // Large cards use a two-row sheet per chapter. Keep the small route
  // portraits separate so that one 50px badge never pulls a cover sheet.
  const first=!showRoutes&&!chapter&&!s.clears[0]&&!s.run&&!s.result&&!G.lock(s,0);
  const maps=chapter?G.zones.slice(6):G.zones.slice(0,6);
  const columns=maps.length/2,home=G.TravelStories.home(G.Atlas.follow(s));
  return travelPanel('zones',`<div class="bar mapTools">
    <span>${ico('sword')}战力 <strong>${n(G.displayStats(s).power)}</strong></span>
    ${toggle('repeat','自动连战',s.repeat)}</div>
    ${travelRun()}${first?'':fellowBar()}
    ${!s.clears[0]&&!s.active.length?`<div class="jPrompt">首门功法免费${s.sect<0?btn('sect','去拜师 ›','link'):btn('spells','去学功法','link')}</div>`:''}
    <div class="mapTabs" role="group" aria-label="秘境分区"${first?' hidden':''}>${['山海六境','上古四境'].map((label,j)=>`<button data-a="chapter" data-id="${j}" aria-pressed="${j===chapter}">${label}${home>=0&&j!==chapter&&Number(home>=6)===j?'<small>心愿地</small>':''}</button>`).join('')}</div>
    <div class="zones${first?' firstTrail':''}${chapter?' ancientMaps':''}${s.run||s.result?' withRun':''}">${maps.map((z,index)=>{
      const lock=G.lock(s,z.i),current=G.isDungeon(s.run)&&z.i===s.run.z;
      const q=G.Atlas.survey(s,z.i),queued=s.run?.nextZone?.z===z.i;
      const progress=s.clears[z.i]?G.tiers[s.paths.depths[z.i]].name+'已通':'可挑战';
      const secret=q.reward?'隐首待领':q.claimed?'隐首已胜':q.ready?'隐首现身':'';
      return `<button${first&&index?' hidden':''} class="zone${lock?' locked':''}${current?' currentRun':''}${queued?' routeQueued':''}" data-a="zone" data-id="${z.i}">
      <i aria-hidden="true" class="beast zoneCover" style="--x:${index%columns*100/(columns-1)}%;--y:${index<columns?0:100}%"></i>
      <span class="steps">${lock?z.mobs.length+' 关':q.sky+(q.fast?'<b>双倍</b>':'')}</span>
      ${current?'<span class="runMark">当前</span>':queued?'<span class="runMark">下站</span>':''}
      ${first&&!index?'<span class="trailCTA">查看秘境 ›</span>':''}
      <span class="ztext"><strong>${z.name}${z.i===home?'<em>心愿地</em>':''}</strong>
      <small>${lock?ico('lock')+lock:progress+(secret?'<b>'+secret+'</b>':'')}</small></span></button>`;
    }).join('')}</div>
    ${first?btn('allRoutes','查看全部秘境 ›','link allRoutes')+'<details class="moreInfo" data-fold="travel"><summary>随行、战报与图鉴</summary>'+fellowBar():''}
    <div class="mapDrop">${btn('x-go','通天塔 · '+s.paths.floor+' / 81','link',8)}${btn('tierGuide','难度与奖励','link')}${btn('relicGuide','神装图鉴','link')}</div>${first?'</details>':''}`,'zones');
}
function tierGuide(){
  popup('难度与奖励',`<p class="jNote">通关解锁下一档，破境只需通过普通难度。每关都有机会额外掉落基础神装。难度越高，敌人越强，首领装备与基础神装越容易掉落。</p>
    <table class="tierTable"><thead><tr><th>难度</th><th>解锁条件</th><th>精英特性</th></tr></thead>
    <tbody>${G.tiers.map((d,i)=>`<tr><th>${d.name}</th><td>${i?'通关'+G.tiers[i-1].name:'解锁秘境'}</td><td>${i?'随机一种':'无'}</td></tr>`).join('')}</tbody></table>
    <div class="desc"><strong>首杀与首通</strong>角色首次击杀必得装备。每处秘境每档难度首次通关必得装备、丹药和材料。</div>
    <div class="desc"><strong>重复挑战</strong>连战时，通关或战败都会按原难度从第一关重来。装备、丹药和基础神装分别判定。击杀所得灵石和修为不足 1 点的部分会攒到下次。</div>
    <div class="desc"><strong>材料与装备</strong>精英有机会掉落灵草和玄铁。首领有机会掉落精魄、洗髓砂和心得。各档掉落的装备均无初始灵纹，强化至 +5 获得玄纹。</div>
    <details class="bossIntro"><summary>精英特性</summary>困难及以上的精英每次登场随机获得一种特性。${G.mutations.map(([name,desc])=>'<p>'+name+' · '+desc+'</p>').join('')}</details>
    <div class="actions">${btn('close','返回秘境','btn primary')}</div>`);
}
function zoneInfo(i,tier=s.run?.nextZone?.z===i?s.run.nextZone.tier:G.lastTier(s,i)){
  const z=G.zones[i],locked=G.lock(s,i,tier),len=z.mobs.length,d=G.tiers[tier],goal=G.displayRecommended(i,tier);
  const inferno=tier===3&&G.inferno?.[i];
  const meeting=G.Bonds.meetingAt(i);
  // A settled dungeon is still available from the map's result banner.
  const pending=s.run||((view==='atlas'||view==='travel'&&!G.isDungeon(s.result))&&s.result);
  const selectable=G.isDungeon(s.run)&&(s.run.z!==i||s.run.tier!==tier);
  const queued=s.run?.nextZone?.z===i&&s.run.nextZone.tier===tier;
  const q=G.Atlas.survey(s,i),person=G.Atlas.follow(s);
  const wish=G.TravelStories.home(person)===i?G.Bonds.roster[person].name+'的心愿地':'';
  const sight=q.reward?'隐首首胜待领':q.claimed?'隐首已胜':q.ready?'隐首可挑战':q.pct?'稀有 '+q.rare+'/4':'';
  const routeNote=[q.sky,q.fast?'双倍寻踪':'',wish,sight].filter(Boolean).join(' · ');
  if(!locked&&!pending)FX?.warm(i,z.mobs[0],true);
  const cols=len>12?5:4;
  const power=G.displayStats(s).power,shown=s.clears[i]&&s.paths.depths[i]>=tier;
  const pets=X.pets.filter(p=>p.z===i).map(p=>G.beasts[p.mob]).join('、');
  popup(z.name,`<div class="tierTabs" role="group" aria-label="秘境难度">${G.tiers.map((t,j)=>{
      const lock=G.lock(s,i,j);
      return `<button data-a="mode" data-id="${i*4+j}" aria-pressed="${j===tier}" class="tier${j}">${lock?ico('lock'):''}${t.name}</button>`;
    }).join('')}</div>
    ${!G.lock(s,i)||wish?'<div class="routeNote">'+routeNote+'</div>':''}
    <div class="bar routeHeading"><span>${len} 关 · ${z.elites.length} 精英</span><span>建议战力 <b class="gold">${short(goal)}</b></span></div>
    ${s.clears[i]?btn('y-zoneBook',z.name+'地方志 ›','link',i):''}
    <details class="moreInfo routeList"><summary>关卡与妖兽招式</summary>
    <ol class="route" aria-label="点头像查看妖兽招式" style="--cols:${cols}">${z.mobs.map((a,j)=>{
      const type=G.nodeType(i,j);
      return `<li class="${j===len-1?'boss':G.elite(i,j)?'elite':''}">
        <button data-a="x-monster" data-id="${tier*200+i*20+j}"><span>${routeBadge(a,z)}<b>${j+1}</b></span><small>${G.beasts[a]}</small>${type==='妖兽'?'':'<strong>'+type+'</strong>'}</button></li>`;
    }).join('')}</ol>
    ${shown?'':'<p class="routeTip">点头像看招式</p>'}</details>
    <details class="bossIntro tactic"><summary>首领介绍与技能</summary>
      <strong>${G.beasts[z.boss]} · 半血狂暴</strong>
      <p>第 2 回合「${G.powers[i][0]}」${G.powers[i][1]}。</p>
      <p>第 4 回合「${G.tactics[i][0]}」${G.tactics[i][1]}。</p>
      <p>此后每两回合交替施放。${tier?'精英有随机特性。':''}${i===9?'进首领战时保留功法冷却，开战前可到「功法」调序。':''}</p>
      ${inferno?`<p><b>炼狱 · ${inferno[0]}</b>　${inferno[1]}</p>`:''}
    </details>
    <div class="routeRewards"><strong>${shown?'首领可能掉落':'首通必得'} · 装备 · 丹药</strong>
      <p>${shown?'有机会获得':'首通获得'}${z.prefix}精魄 1 枚${tier||shown?'':'，另赠 '+50*(i+1)+' 灵石'}。${pets?pets+'可结契。':''}</p>
      ${meeting&&!s.clears[i]&&!s.bonds?.people[meeting.id]?'<p class="jade">首通结识 · '+G.Bonds.roster[meeting.id].name+'　初始好感 '+meeting.points+'</p>':''}
      <p>${btn('cores','持有'+z.prefix+'精魄 '+n(s.paths.cores[i])+' 枚 · 查看用途 ›','link')}</p></div>
    <div class="actions routeAction">${locked?`<span>${ico('lock')}${locked}</span>`:selectable?
      (queued?btn('cancelZone','取消预约','btn'):btn('queueZone',s.run.nextZone?'更改预约':'本轮后切换','btn primary',i*4+tier)):pending?
      btn('adventure',s.run?'前往当前战斗':'查看上次战果','btn primary'):
      `<span class="${power<goal?'red':'jade'}">战力 ${short(power)}</span>`+btn('start','进入'+d.name+'秘境 · '+(s.repeat?'连战 ':'单轮 ')+s.speed+' 倍','btn primary',i*4+tier)}</div>`,'zone');
}
function progressTrack(b,z){
  return `<ol class="track" aria-label="秘境路线">${z.mobs.map((mob,j)=>{
    const title=G.nodeType(b.z,j)+' · '+G.beasts[mob];
    return `<li class="${j===z.mobs.length-1?'boss':G.elite(b.z,j)?'elite':''}" title="${title}" aria-label="第 ${j+1} 关 ${title}"><span>${j+1}</span></li>`;
  }).join('')}</ol>`;
}
function markRoute(track,b){
  const step=b.w+(b.between&&!b.enemy?1:0);
  const key=step+'-'+b.w;
  if(track.dataset.step===key)return;
  track.dataset.step=key;
  Array.from(track.children).forEach((li,i)=>{
    const done=i<step,here=i===b.w&&!done;
    if(li.classList.contains('done')!==done){
      li.classList.toggle('done',done);
      if(done)li.firstChild.innerHTML=ico('check');else li.firstChild.textContent=i+1;
    }
    li.classList.toggle('here',here);
    if(here)li.setAttribute('aria-current','step');else li.removeAttribute('aria-current');
  });
}
const hpbar=id=>`<div class="health"><i id="${id}Bar"></i></div><span class="life" id="${id}Life"></span>`;
function life(id,value,max){
  const node=$(id+'Life'),key=value+'/'+max;
  if(node.dataset.hp===key)return;
  node.dataset.hp=key;
  $(id+'Bar').style.width=Math.max(0,Math.min(100,value/max*100))+'%';
  node.title=n(value)+' / '+n(max);node.textContent=short(value)+' / '+short(max);
}
// Keep the next attainable action visible while the player watches the fight.
function openingGuide(){
  if(s.lv>=12)return;
  const gate=G.atGate(s),ready=G.ready(s);
  let eta=ready?'可升重':nextRankHint(gate);
  let action=btn('road','百日问道','link');
  if(gate&&ready){
    const eligible=G.requirements(s,1).every(r=>r.ok);
    eta=eligible?'破境条件已齐':s.clears[0]?'还缺聚灵丹':'需通关青竹林';
    action=btn('realms',eligible?'突破筑基':'查看条件','link');
  }else if(ready&&!s.auto)action=btn('tap','立即升重','link');
  else if(s.sect<0)action=btn('sect','拜师学艺','link');
  else if(!s.known[G.schoolArts[s.sect][0].id])action=btn('spells','免费学功法','link');
  else if(s.lv>=4&&!s.known[G.schoolArts[s.sect][1].id])action=btn('spells','第二门功法','link');
  else if(canUpgrade())action=btn('best','一键穿戴','link');
  else if(s.lv<9)action=btn('realms','筑基条件','link');
  $('openingGuide').classList.toggle('ripe',gate&&ready);
  put('guideRank',G.rank(s.lv));put('guideTime',eta);html('guideAction',action);
}
// If the presentation script itself failed, crop the same idle sprite in CSS.
function battleFigure(mob){
  if(FX)return FX.face;
  const hero=mob==null,asset=hero?(s.sex==='female'?'sword-peach':'sword-jade'):'legends'+(mob>>2);
  const url=(testing?'../':'')+'art/'+asset+'.webp?v='+(hero?'v14.4':'v14.5');
  return `<i aria-hidden="true" style="width:100%;height:100%;background:url(${url}) ${hero?0:mob%4*100/3}% top / 400% auto no-repeat"></i>`;
}
// Per-view reactions stay out of the save and all battle/loot random streams.
// Keep the cooldown when switching tabs or when the same dungeon repeats.
const remarks=new WeakMap();
function battleRemark(arena,b,id,warning,lost){
  const now=performance.now(),found=(s.duo?.atlas?.maps[b.z]?.found||0)&15;
  let q=remarks.get(b);
  const entry=!q||q.id!==id||q.z!==b.z;
  if(entry){
    q={id,z:b.z,found,last:now,until:0,next:0,again:{}};
    remarks.set(b,q);
  }
  // Only announce a discovery seen live. Offline highlights belong to the recap.
  const discovery=now-q.last<4000&&!!(found&~q.found);
  q.last=now;q.found=found;
  if(away||document.hidden||el.open||lost)q.until=0;
  else if(discovery||now>=q.next){
    const cue=discovery?'hunt':b.between?(G.isBoss(b)?'win':''):
      b.hp*10<=b.fighter.stats.hp*3?'low':G.elite(b.z,b.w)&&!b.turn?'elite':
      entry?'entry':warning?'alert':'';
    if(cue&&now>=(q.again[cue]||0)){
      q.line=G.TravelStories.line(id,cue,b.z);
      q.until=now+3500;q.next=now+18000;q.again[cue]=now+90000;
    }
  }
  const show=now<q.until&&!b.weave?.echo;
  if(show)put('battleWords',q.line);
  arena.classList.toggle('speaking',show);
}
function battle(reset,inferno){
  const b=s.run,z=G.zones[b.z],m=G.foe(b),p=b.fighter.stats,r=b.reward,trial=G.gates[b.trial]?.trial;
  const vow=R.chapters[b.vow-1];
  const boss=G.isBoss(b),warning=!b.between&&G.special(b),single=!G.isDungeon(b);
  const state=G.aura(b),mut=G.mutations[b.mutation];
  const tags=[
    boss&&b.inferno&&inferno?.z===b.z?inferno.label:'',
    b.ember&&!b.between?'灼烧 · '+b.ember.turns+' 回合':'',b.rage?'狂暴 +'+G.rageBonus(b.z,b)+'%':'',(b.ward||b.inferno?.ice)?'护盾 '+short(b.ward||b.inferno.ice):'',
    state==='ban'?'禁疗':state==='reflect'?'反弹':state==='summon'?G.beasts[G.tactics[b.z][3]]+'协击':'',
    G.marshRecovery(b)<1?(G.marshRecovery(b)?'首领回血与新盾减半':'首领无法回血与补盾'):'',
    mut?mut[0]+' · '+mut[1]:''
  ].filter(Boolean).join('　');
  const pet=b.fighter.kit.companion;
  const title=vow?vow.name+' · 问道':b.tower?'通天塔 · '+b.tower+' 层':trial?.title||z.name+' · '+G.tiers[b.tier].name;
  const name=vow?'问道试炼':b.tower?'守关者':trial?'破境试炼':G.nodeType(b.z,b.w)+' · '+(b.w+1)+' / '+z.mobs.length;
  const right=vow?'回合 '+b.turn+' / '+vow.turns:b.tower?X.towerMods[(b.tower-1)%4].split(' · ')[0]:trial?'目标 · '+G.realms[b.trial]+'期':'已通关 '+n(b.wins)+' 次';
  const lost=G.pendingResult(b)==='loss';
  const hint=b.nextZone&&G.pendingResult(b)?(lost?'已退守':'已通关')+' · 即将前往'+nextRoute(b.nextZone):
    lost?'即将回满气血，从第 1 关重新挑战':b.between?(boss?'已通关，即将再次进入':G.elite(b.z,b.w)?'精英已败 · 气血回复 15%':'妖兽已败，前往下一场'):
    warning?'蓄力 · '+warning[0]+'，'+warning[1]:
    '敌技 · '+G.moveFor(b)[0]+'　'+(b.fighter.active.map(id=>G.spells[id].name).join(' · ')||'普攻');
  // The sheet owns the layout. Keep both canvases, input focus and scroll
  // across turns, kills, boss arrivals and automatic route restarts.
  const follower=single?-1:G.Atlas.follow(s);
  const key=[b.z,b.tier,b.tower,b.trial,b.vow,pet,s.lv<12,follower].join('/');
  const sheet=$('sheet');
  if(reset||!$('liveArena')||$('liveArena').dataset.room!==key){
    const top=reset?0:sheet.scrollTop;
    sheet._last=null;
    sheet.innerHTML=panel(title,`<div class="bar"><span class="gold" id="fightNode"></span><span id="fightGoal"></span><small id="fightSpeed" class="jade"></small></div>
      ${!single&&s.lv<12?'<div id="openingGuide" class="openingGuide"><strong id="guideRank"></strong><span id="guideTime"></span><span id="guideAction"></span></div>':''}
      ${single?'':progressTrack(b,z)}
      <div id="liveArena" data-room="${key}" class="arena" style="--color:${z.color}"${follower<0?'':` data-follower="${follower}" data-face="${Y.iconKey(follower)}"`}>
        ${follower<0?'':`<span class="battleFollower"><small>随行</small>${G.Bonds.roster[follower].name}</span>
          <span class="battleQuote"><b>${G.Bonds.roster[follower].name}</b><span id="battleWords"></span></span>`}
        ${FX?.arena(z.i)||''}
        <div class="unit" id="playerUnit"><div class="rim">${battleFigure()}</div>${pet>=0?'<div class="battlePet" data-pet="'+pet+'"'+(b.fighter.kit.wild?' data-wild="'+b.fighter.kit.wild.mob+'"':'')+' title="'+J.petName(pet)+'">'+J.buddyPic(pet)+'</div>':''}<strong id="fighterName"></strong>${hpbar('player')}</div>
        <div class="clash">${icon(5)}<small id="turnName"></small></div>
        <div class="unit enemy" id="foeUnit"><div class="rim" id="foePic"></div><div class="battlePet enemyPet" id="foeAlly" hidden></div><strong id="foeName"></strong>${hpbar('enemy')}</div>
      </div>
      ${!single||vow?'<div id="fightEffect" class="foeEffect"></div>':''}
      <div id="fightHint" class="fightMsg"></div>
      <div class="battleLog"><p id="log0"></p><p id="log1"></p><p id="log2"></p></div>
      ${single?'':`<div class="haul"><span class="price">${icon(1)}<span id="haulStones"></span></span><span>${icon(9)}<span id="haulGear"></span></span><span>${icon(2)}<span id="haulPills"></span></span><button class="link haulCore" data-a="cores" id="haulCores"></button></div>`}
      <div class="autoBattle"><b id="battleMode"></b></div>
      <div class="jGuard${vow?' vowGuard':''}"><small id="fightRule"></small></div>`,'fight','',
      single?'':btn('leave','撤退','panelHelp retreatBtn'));
    sheet.scrollTop=top;
  }
  put('fightNode',name);put('fightGoal',right);put('fightSpeed',single?s.speed+' 倍速':'在线 '+s.speed+' 倍');
  if(!single){
    openingGuide();markRoute(sheet.querySelector('.track'),b);
    put('haulStones',n(r.stones));put('haulGear',r.gear);put('haulPills',sum(r.pills));put('haulCores',r.cores?'精魄 +'+n(r.cores):'精魄');

  }
  const arena=$('liveArena');
  if(follower>=0)battleRemark(arena,b,follower,warning,lost);
  const spring=!single&&s.duo?.travel?.springUntil>s.clock;
  arena.classList.toggle('spring',spring);
  if(arena.dataset.mob!==String(m.id))arena.dataset.mob=m.id;
  arena.classList.toggle('danger',!!warning);arena.classList.toggle('boss',boss);
  arena.classList.toggle('elite',!single&&!boss&&G.elite(b.z,b.w));
  if(!boss||b.turn>0){
    arena.classList.remove('enterBoss');
    const intro=arena.querySelector('.foeIntro');if(intro&&!intro.hidden)intro.hidden=true;
  }
  put('fighterName',s.name);put('foeName',G.beasts[m.id]);html('foePic',battleFigure(m.id));
  const ally=!b.between&&state==='summon';
  const helper=$('foeAlly');helper.hidden=!ally;
  if(ally&&helper.dataset.helper!==String(G.tactics[b.z][3])){
    helper.dataset.helper=G.tactics[b.z][3];html('foeAlly',beast(G.tactics[b.z][3]));
  }
  life('player',b.hp,p.hp);life('enemy',b.enemy,m.hp);
  put('turnName',lost?'本轮战败':b.between?'已击败':'第 '+(b.turn+1)+' 回合'+(b.weave?.echo?' · 剑影待发':''));
  if(!single||vow){
    $('fightEffect').classList.toggle('triggered',!!(!b.between&&tags));
    put('fightEffect',!b.between&&tags?tags:spring&&!boss?'灵脉复苏 · 静修 +10% · '+duration(s.duo.travel.springUntil-s.clock):boss?'半血狂暴 · 每两回合施法':z.desc);
  }
  $('fightHint').classList.toggle('charging',!!warning);put('fightHint',hint);
  for(let i=0;i<3;i++){
    const entry=b.history[i]||'';
    put('log'+i,entry.startsWith('道侣护法')&&!G.Bonds.activePartner(s)?entry.replace('道侣护法','故友护法'):entry);
  }
  put('battleMode',single?'自动战斗':b.nextZone?'本轮后前往 '+nextRoute(b.nextZone):s.repeat?'自动连战':'本轮结束后停止');
  const aid=X.pets[pet]?.skill||G.spells[b.fighter.kit.wild?.spell]?.name||'本能协击';
  put('fightRule',vow?vow.rule+' · '+vow.desc:b.tower?X.towerMods[(b.tower-1)%4]:trial?'试炼不消耗破境材料。':pet>=0?J.petName(pet)+' · '+aid:'');
}
function resultPanel(){
  const {status,z,w,wins,reward:r,trial,tier}=s.result;
  if(s.result.vow){
    const i=s.result.vow-1,chapter=R.chapters[i],won=status==='win';
    const reason=status==='leave'?'已撤离':s.result.turn>=chapter.turns?'已到回合上限':'气血耗尽';
    return panel(won?'问道成功':'问道试炼',`<div class="summary"><span class="rim">${beast(G.zones[z].boss)}</span><h4>${chapter.name} · ${G.beasts[G.zones[z].boss]}</h4>
      <p>${won?'章印已成，法术威力永久 +1%。':reason+'。保留已点亮的道印，可重新挑战。'}</p></div>
      <div class="desc"><strong>${chapter.rule} · 用时 ${s.result.turn} / ${chapter.turns} 回合</strong>${chapter.desc}。</div>
      <div class="actions">${btn('roadBack','百日问道','btn',i)}${won?btn('worldmap','返回秘境','btn primary'):btn('vow','再次试炼','btn primary',i)}</div>`,'outcome');
  }
  if(s.result.tower)return J.result(s.result);
  if(trial){
    const won=status==='win';
    return panel(won?'试炼通过':status==='leave'?'已退出试炼':'试炼未过',`
      <div class="summary"><span class="rim">${beast(G.gates[trial].trial.id)}</span><h4>${G.gates[trial].trial.title}</h4>
        <p>${won?'法相已破，胜绩已记入九境图。':'破境材料已保留。可精进法术或服用赤阳丹再战。'}</p></div>
      <div class="actions">${btn('worldmap','返回秘境')}${won?btn('realms','前往破境','btn primary'):btn('trial','再次试炼','btn primary',trial)}</div>`,'outcome');
  }
  const title={win:'秘境通关',loss:'惜败归来',leave:'平安归山'}[status]||'历练结束';
  const foe=G.zones[z].mobs[w];
  return panel(title,`<div class="summary"><span class="rim">${beast(foe)}</span><h4>${G.zones[z].name} · ${G.tiers[tier].name} · 击败 ${n(r.kills)} 只</h4>
    ${status==='win'?'':`<span>第 ${w+1} / ${G.zones[z].mobs.length} 关 · ${G.beasts[foe]}</span>`}
    <span class="jade">${wins?'成功通关 '+n(wins)+' 次 · ':''}战利品已存入行囊</span>
    ${status==='leave'?'<p>已撤退，本轮未计胜负。再次挑战将从第一关开始。</p>':''}</div>
    <div class="lootGrid">${[[1,'灵石',r.stones],[9,'装备',r.gear],...G.pills.map((p,i)=>[p.icon,p.name,r.pills[i]]),[4,'修为',r.xp]].filter(x=>x[2]).map(([i,t,v])=>`<div>${icon(i)}<span>${t}</span><b>+${n(v)}</b></div>`).join('')}</div>
    ${r.divine?btn('vault','极品神装 · '+G.itemName(r.top)+'　查看神藏 ›','legendNotice'):r.top?`<p class="centertext q${r.top.q}">本次最佳掉落 · ${G.qualities[r.top.q]}${G.itemName(r.top)} · ${r.top.mods.length} 词条</p>`:''}
    ${r.cores?'<p class="centertext">'+btn('cores',G.zones[z].prefix+'精魄 +'+n(r.cores)+' · 持有 '+n(s.paths.cores[z])+' 枚 ›','link')+'</p>':''}
    ${J.notices()}
    ${r.recycled?'<p class="hint">自动分解了 '+r.recycled+' 件多余装备，已结算的灵石计入总数。</p>':''}
    ${s.paths.furnace.held.length?btn('bag','保护暂存 '+n(s.paths.furnace.held.length)+' 件 · 前往取回 ›','legendNotice'):''}
    ${status==='loss'&&(s.lv<12||s.sect<0)?`<p class="hint">${s.sect<0?'先拜入宗门，免费学会第一门法术。':'先把战利品穿上，也可以服用赤阳丹提高攻击。'}${tier?'也可先降低难度，收集更好的装备。':''}</p>`:''}
    <div class="tierReturn">${btn('mode',wins&&tier<3?'挑战'+G.tiers[tier+1].name+'难度':'更换难度','link',z*4+(wins&&tier<3?tier+1:tier))}</div>
    <div class="actions">${btn('worldmap','返回秘境')}${status==='loss'&&s.sect<0?btn('sect','拜入宗门'):btn('resultBag','整理行囊')}${btn('start','再次挑战','btn primary',z*4+tier)}</div>`,'outcome');
}
function elementBadge(i){
  return `<span class="element el${i}">${G.schools[i].element}</span>`;
}
function artIcon(sp){
  return `<i class="techIcon" aria-hidden="true" style="--col:${sp.slot*25}%;--row:${[0,25,50,74,100][sp.school]}%"></i>`;
}
function sectTerritory(){
  if(!s.clears[0])return '';
  const c=G.Caravan,v=c.view(s),j=s.sect;
  const title=j<0?'七关风云':c.facilities[j]+' · '+(v.tiers[j]?v.tiers[j]+' 级':'待建');
  const status=s.caravan?.active?'运送中':c.available(s)?'可派车':'已送达';
  const note=j<0?status:(v.peaks[j]?'三关鼎盛':v.counts[j]+'/3 关')+' · '+status;
  const tally=j<0?'':c.sides.flatMap((ids,k)=>{
    if(!ids.includes(j))return [];
    const flag=v.flags.find(o=>o.gate===k);
    const cl=flag&&c.school(flag)===j?'own':flag?.signed===j?'joint':'';
    return ['<i class="'+cl+'" title="'+c.gates[k]+'"></i>'];
  }).join('');
  return btn('x-go','<span><b>'+title+'</b><small>'+note+'</small></span>'+
    '<span class="seatLights" aria-hidden="true">'+tally+'</span><span>五宗经营 ›</span>','sectRealm'+(v.peaks[j]?' summit':''),11);
}
function schools(){
  const suggested=s.fate.apt.indexOf(Math.max(...s.fate.apt));
  const top=s.sect<0?suggested:s.sect;
  const intro=s.sect<0?'首门功法免费':G.schools[s.sect].name+' · '+X.ranks[s.paths.rank[s.sect]]+' · 贡献 '+n(s.paths.merit[s.sect]);
  const next=s.sect<0?-1:s.paths.rank[s.sect]+1;
  const card=i=>{
    const c=G.schools[i],current=s.sect===i;
    return `<article class="school ${current?'current':''}">
        ${master(i)}<div class="schoolText"><h3>${elementBadge(i)}${c.name}</h3>
        <p class="schoolStyle">${c.style}</p><p class="jade">${c.perk}</p>
        <p class="schoolApt">${c.skill}资质 ${s.fate.apt[i]}${s.sect<0?(i===top?' · 推荐':''):' · 已学 '+G.schoolArts[i].filter(sp=>s.known[sp.id]).length+'/5'}</p>
        ${btn('school',current?'本门功法':s.sect<0?'查看师承':'查看与转宗',current?'btn primary':'btn',i)}</div></article>`;
  };
  const others=G.schools.map((_,i)=>i===top?'':card(i)).join('');
  return panel('仙门择师',`<div class="sectTop"><span>${intro}</span>
    ${s.sect<0?btn('elements','五行合参','link'):btn('x-go','宗门事务','link',7)}</div>
    ${next>0&&next<X.ranks.length?`<div class="sectGoal">晋升${X.ranks[next]} · ${G.rank(X.rankLevel[next])} · ${n(X.rankCost[next])} 贡献</div>`:''}
    ${sectTerritory()}
    ${s.sect<0?'<div class="sectGrid">'+card(top)+others+'</div>':
      '<div class="homeSchool">'+card(top)+'</div><details class="moreInfo" data-fold="transfer"><summary>其他宗门与转宗</summary>'+
      '<p class="hint">转宗需 300 灵石，仅当前宗门加成生效。</p><div class="sectGrid">'+others+'</div></details>'}`,'schools','school');
}
function artRequirement(sp){
  return (sp.lv?G.rank(sp.lv):'入门免费')+(sp.rank?' · '+X.ranks[sp.rank]:'');
}
function schoolDetail(i){
  const c=G.schools[i];
  if(s.sect===i)return openView('spells');
  const art=sp=>`<div class="catalogArt">${artIcon(sp)}<div>
    <h4>${sp.name}<small>${artRequirement(sp)}</small></h4><p>${spellText(sp,i)}</p></div></div>`;
  popup(c.name,`<div class="schoolIntro">${master(i)}<div><h4>${elementBadge(i)}${c.style}</h4><p>${c.motto}</p><strong>${c.perk}</strong></div></div>${aptLine(i)}
    <p class="hint">${G.Caravan.facilities[i]} · ${G.Caravan.sides.flatMap((p,k)=>p.includes(i)?[G.Caravan.gates[k]]:[]).join('、')}</p>
    ${i===1?'<p class="hint">下方已计入灵犀谷回复加成。</p>':''}
    <div class="catalog">${art(G.schoolArts[i][0])}
      <details class="moreInfo"><summary>后续功法与条件</summary>${G.schoolArts[i].slice(1).map(art).join('')}</details></div>
    <p class="hint">${s.sect<0?'拜师与首门功法均免费。':'转宗需 300 灵石。已学功法、各宗贡献和身份都会保留。'}</p>
    <div class="actions schoolActions">${btn('close','返回') }${btn('join',s.sect<0?'确认拜师':'确认转宗','btn primary',i)}</div>`,'lineage');
}
const asPct=x=>+(x*100).toFixed(1)+'%';
function spellText(sp,sect=s.sect){
  const fx=G.spellPreview(s,sp.id,sect);
  const parts=['冷却 '+sp.cd+' 回合','伤害为攻击的 '+asPct(1+fx.mul)];
  if(sp.heal)parts.push('回复 '+asPct(fx.heal)+' 气血');
  if(sp.stun)parts.push('定身 1 回合');
  if(sp.guard)parts.push('本回合受击减伤 '+asPct(sp.guard));
  if(sp.reflect)parts.push('本回合反震所受伤害的 '+asPct(sp.reflect));
  if(sp.opening)parts.push('敌方高于半血时，额外伤害提高 '+asPct(sp.opening));
  if(sp.execute)parts.push('敌方半血及以下时，额外伤害提高 '+asPct(sp.execute));
  if(sp.rescue)parts.push('自身不足半血时再回复 '+asPct(fx.rescue));
  if(sp.burn)parts.push('灼烧随后 2 回合，每回合造成攻击的 '+asPct(fx.burn)+' 伤害');
  if(sp.kindle)parts.push('对灼烧中的敌人，额外伤害提高 '+asPct(sp.kindle));
  if(sp.leech)parts.push('对灼烧中的敌人再回复 '+asPct(fx.leech)+' 气血');
  return parts.join('，')+'。';
}
function spellBrief(sp){
  const fx=G.spellPreview(s,sp.id,s.sect);
  const traits=[];
  if(sp.heal||sp.leech)traits.push('回复');
  if(sp.guard)traits.push('减伤');
  if(sp.reflect)traits.push('反震');
  if(sp.stun)traits.push('定身');
  if(sp.burn)traits.push('灼烧');
  if(sp.kindle)traits.push('引燃');
  return ['伤害 '+asPct(1+fx.mul),'冷却 '+sp.cd+' 轮',...traits].map(t=>'<span>'+t+'</span>').join('');
}
function nextSpellText(sp,rank){
  const now=G.spellPreview(s,sp.id,s.sect,rank);
  const fx=G.spellPreview(s,sp.id,s.sect,rank+1);
  const change=key=>{
    const points=+((fx[key]-now[key])*100).toFixed(1);
    return points?'（+'+points+' 个百分点）':'（本重不变）';
  };
  const parts=['下一重伤害 '+asPct(1+fx.mul)+change('mul')];
  if(sp.heal)parts.push('回复 '+asPct(fx.heal)+change('heal'));
  if(sp.burn)parts.push('每回合灼烧 '+asPct(fx.burn)+change('burn'));
  return parts.join(' · ');
}
function aptLine(i){
  const a=G.aptitude(s,i);
  return `<div class="aptLine"><strong>${G.schools[i].skill}资质 ${a.value}</strong><small>法术威力 +${a.bonus}% · 学习与精进 −${a.discount}% 灵石</small></div>`;
}
function chainsOf(ids){
  const schools=[...new Set(ids.map(i=>G.spells[i].school))];
  return schools.flatMap((a,i)=>schools.slice(i+1).map(b=>G.duo(a,b))).filter(Boolean);
}
function linkSummary(ids){
  return [G.resonance(ids)?.name,...chainsOf(ids).map(pair=>pair[0])].filter(Boolean).join(' · ');
}
// Only the visible scroll owns a frame callback. A new selection replaces it.
let finishSeal;
function playSeal(host,row,animate=true){
  const canvas=host.querySelector('canvas'),paint=window.YunElements?.paintSeal;
  if(!paint||!canvas?.getContext||!canvas.clientWidth)return;
  const g=canvas.getContext('2d');if(!g)return;
  const mini=host.classList.contains('miniSeal'),caption=host.querySelector('.sealCaption');
  const prefs=FX?.fxPrefs?.()||{},low=prefs.eco||prefs.quality===0;
  const reduced=s.reduced||prefs.reduced,ratio=Math.min(low?1:2,window.devicePixelRatio||1);
  const w=canvas.clientWidth,h=canvas.clientHeight;
  canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);
  g.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
  const draw=(t,follow=false)=>{
    if(caption&&row.legends&&caption.textContent!==row.legends[Number(follow)])caption.textContent=row.legends[Number(follow)];
    g.clearRect(0,0,w,h);
    paint(g,follow?row.follow:row.arts,t,w,h,low||mini);
  };
  if(!animate||reduced||document.hidden||paused||!window.requestAnimationFrame||mini&&el.open){
    draw(.6);return;
  }
  finishSeal?.();
  let sealFrame;
  finishSeal=()=>{
    window.cancelAnimationFrame(sealFrame);
    if(canvas.isConnected)draw(.6);
    finishSeal=null;
  };
  const step=1000/(low?15:Math.min(60,prefs.fps||30)),duration=mini?1150:row.follow?1450:1780;
  let start,last=-Infinity;
  function frame(now){
    if(!host.isConnected||!canvas.isConnected){finishSeal=null;return}
    if(paused||document.hidden||s.reduced||(mini?view!=='spells'||el.open:modal!=='artBook'||!el.open)){
      finishSeal();return;
    }
    start??=now;
    const progress=(now-start)/duration,follow=!!row.follow&&progress>=1;
    const t=Math.min(1,progress-Number(follow));
    if(now-last>=step-1||t===1){draw(t,follow);last=now}
    if(t<1)sealFrame=window.requestAnimationFrame(frame);else finishSeal=null;
  }
  sealFrame=window.requestAnimationFrame(frame);
}
function sealMark(from,to){
  const disc=i=>`<i class="sealDisc sealTone${i}">${G.schools[i].element}</i>`;
  return `<canvas aria-hidden="true"></canvas>${disc(from)}${disc(to)}`;
}
function showSchoolSeal(fresh){
  const host=$('sheet').querySelector('.miniSeal');
  if(host){
    const row=window.YunElements?.catalog(G).get(+host.dataset.id);
    if(row)playSeal(host,row,fresh);
  }
}
function selectSeal(id,animate=true){
  const box=$('phaseBook'),row=window.YunElements?.catalog(G).get(id);
  if(!row||!box||modal!=='artBook'||!el.open)return;
  const stage=box.querySelector('.sealStage');
  stage.dataset.id=row.id;
  stage.innerHTML=sealMark(row.from,row.to)+(row.legends?'<small class="sealCaption">'+row.legends[0]+'</small>':'');
  const reduced=s.reduced||FX?.fxPrefs?.().reduced;
  for(const b of box.querySelectorAll('[data-a=sealPick]')){
    const active=+b.dataset.id===row.id;
    b.setAttribute('aria-pressed',active);
    if(active)put('sealStatus',b.classList.contains('inKit')?(row.arts.link?'已生效':'可用'):'');
  }
  put('sealName',row.title);put('sealEffect',row.effect);
  for(const b of box.querySelectorAll('.sealControls button')){
    b.dataset.id=row.id;b.hidden=!!reduced;
  }
  playSeal(stage,row,animate);
}
function phaseBook(link,selected){
  const book=window.YunElements?.catalog(G);if(!book)return '';
  function option(row){
    const {id,name,from,to,arts}=row,chain=arts.chain;
    const enabled=chain?selected.includes(G.duos[chain]):link?.from===from&&link.to===to;
    const pair=G.schools[from].element+G.schools[to].element;
    const title=chain?name+'<small>'+pair+'</small>':from===to?G.schools[from].element+'行':name;
    return `<button data-a="sealPick" data-id="${id}" class="el${from}${enabled?' inKit':''}" aria-label="${row.title}${enabled?chain?'，可用':'，已生效':''}">${title}</button>`;
  }
  const rows=['同源','相生','相克'].map((name,i)=>`<div class="sealRow" role="group" aria-label="${name}"><b>${name}</b>${book.groups[i+1].map(option).join('')}</div>`).join('');
  return `<div id="phaseBook">
    <div class="sealStage" aria-hidden="true"></div>
    <div class="sealInfo"><div class="sealControls"><h4 id="sealName"></h4><small id="sealStatus"></small>
      ${btn('sealPickAgain','重播','link')}${FX?btn('fx-elements','实战演示','btn smallbtn'):''}</div>
      <p id="sealEffect" aria-live="polite"></p></div>
    ${rows}
    <div class="sealChainTitle"><b>跨宗连招</b><small>三格 · ${selected.length} 种可用</small></div>
    <div class="sealChains" role="group" aria-label="跨宗连招">${book.groups[0].map(option).join('')}</div>
  </div>`;
}
function elementHelp(id){
  const selected=chainsOf(s.active),link=G.resonance(s.active);
  const rows=Object.entries(G.duos).sort((a,b)=>Number(selected.includes(b[1]))-Number(selected.includes(a[1])));
  const book=phaseBook(link,selected);
  popup('五行合参',`${book}<details class="phaseRules"${book?'':' open'}><summary>五行规则与全部效果</summary>
    <div class="phaseRow">${[0,3,1,4,2].map(i=>`<span>${elementBadge(i)}${G.schools[i].name}</span>`).join('')}</div>
    <h4>前两格 · 五行加成</h4>
    <div class="desc"><strong>同源</strong>同系两门功法威力提高 5%，已计入面板。另有各系专长。</div>
    ${G.sameSchool.map((effect,i)=>`<div class="artsRule">${elementBadge(i)}<span>${effect}</span></div>`).join('')}
    <div class="desc"><strong>相生</strong>金生水、水生木、木生火、火生土、土生金。受生一方施法时回复气血上限的 3%，当回合减伤 12%。</div>
    <div class="desc"><strong>相克</strong>金克木、木克土、土克水、水克火、火克金。${G.resonance([0,3]).effect}，仅限前两格，灼烧不计。</div>
    <h4>三格连招 · ${selected.length} 种可用</h4>
    <p class="jNote">对同一敌人先后施放两系功法即可触发，顺序不限，普攻不打断。换敌清除剑影、印记与护盾，冷却保留。</p>
    ${rows.map(([key,pair])=>`<div class="artsRule${selected.includes(pair)?' enabledArt':''}">
      <b>${key.split('').map(i=>G.schools[i].element).join('')}<br>${pair[0]}</b><span>${pair[1]}</span></div>`).join('')}
    <div class="desc"><strong>功法规则</strong>所有战斗共用同一套效果。定身使对手本回合无法出手，破防忽略目标 30% 防御。木行同源的溢出治疗可转为灵刺，最多追加攻击的 340%。</div>
    </details><div class="actions">${btn('close','返回')}${btn('artSets','搭配推荐','btn primary')}</div>`,'artBook');
  if(book)selectSeal(window.YunElements.catalog(G).get(id)?.id??(link?10*link.from+link.to:0));
}
function artSets(){
  const school=G.schools[tabId]?tabId:Math.max(0,s.sect);
  const rows=G.artSets.map((_,i)=>({...G.artSet(s,i),i})).filter(v=>v.i===school||v.i>=G.schools.length);
  rows.sort((a,b)=>a.missing.length-b.missing.length);
  popup('搭配推荐',`<p class="jNote">已学齐的搭配排在前面。装配只换功法，无需转宗或花费灵石，已保存的配装方案不变。</p>
    ${rows.map(({name,detail,ids,missing,locked,i})=>{
      const chosen=ids.length===s.active.length&&ids.every((id,k)=>s.active[k]===id);
      return `<div class="artSet${chosen?' chosenArt':''}"><div class="setHead"><strong>${name}</strong>
        ${btn('useArtSet',chosen?'已装配':locked||'一键装配','btn smallbtn'+(chosen||locked?'':' primary'),i,chosen||!!locked)}</div>
        <div class="setArts">${ids.map(id=>{
          const sp=G.spells[id];
          return `<span>${artIcon(sp)}${sp.name}${missing.includes(id)?'<small>'+G.schools[sp.school].name+' · 未学</small>':''}</span>`;
        }).join('')}</div><b>${linkSummary(ids)}</b><p>${detail}</p></div>`;
    }).join('')}<div class="actions">${btn('close','返回')}${btn('elements','五行合参','btn primary')}</div>`,'artBook');
}
function chooseReplacement(id){
  popup('装配'+G.spells[id].name,`<p>选择替换位置，下方显示替换后的五行与连招。</p>
    <div class="artChoices">${s.active.map((old,j)=>{
      const sp=G.spells[old],next=s.active.slice();next[j]=id;
      return btn('replaceArt',artIcon(sp)+'<span>第'+(j+1)+'格 · '+sp.name+'<small>'+linkSummary(next)+'</small></span>','btn',id*3+j);
    }).join('')}</div><div class="actions">${btn('close','取消')}</div>`);
}
function revealHeart(){
  const sheet=$('sheet'),box=sheet.querySelector('.heartPanel');
  if(!box)return;
  const bounds=box.getBoundingClientRect(),top=sheet.querySelector('.panelTitle').getBoundingClientRect().bottom+8;
  if(bounds.top<top||bounds.bottom>sheet.getBoundingClientRect().bottom-8)sheet.scrollTop+=bounds.top-top;
}
function skills(){
  const link=G.resonance(s.active),current=s.sect===tabId,school=G.schools[tabId];
  const chains=chainsOf(s.active);
  const enabled=Object.entries(G.duos).filter(([,pair])=>chains.includes(pair));
  const first=s.sect<0,arts=G.schoolArts[tabId];
  const spellCard=sp=>{
      const id=sp.id,v=s.known[id],active=s.active.includes(id),lock=G.studyLock(s,sp),price=G.price(s,id);
      const unlock=lock||(v===5?'已圆满':!price?'免费学习':(v?'精进':'学习')+chip(price));
      const note=s.active.length===1&&!active?G.resonance([s.active[0],id]).name:'';
      return `<div class="spell${active?' equippedArt':''}">${artIcon(sp)}<div class="spdesc">
        <h4>${sp.name}<small>${v?'第'+'一二三四五'[v-1]+'重':'未学'}${note?' · '+note:''}</small></h4>
        <details class="skillMore" data-fold="art-${id}">
          <summary>${!v&&lock?'招式详情':'<span class="spellBrief">'+spellBrief(sp)+'</span>'}</summary>
          <p>${spellText(sp)}</p>${btn('fx-spell','演示','btn smallbtn',id)}
          ${current&&v&&v<5?'<small class="artReq">'+nextSpellText(sp,v)+'</small>':''}
        </details>
        ${current&&v&&v<5?'<small>精进需心得 '+G.insightCost(s,id)+' · 持有 '+n(s.paths.wisdom)+'</small>':''}${sp.rank&&!v?`<small class="artReq">传承条件 · ${artRequirement(sp)}</small>`:''}</div>
        <div class="spBtns">${v?btn('skill',active?'卸下':'装配','btn smallbtn',id):''}${current?btn('learn',unlock,'btn smallbtn primary',id,!!lock||v===5):''}</div></div>`;
  };
  const accessible=sp=>s.known[sp.id]||current&&!G.studyLock(s,sp);
  const shown=arts.filter(accessible),rest=arts.filter(sp=>!accessible(sp));
  return panel('功法',`${first?'<div class="jPrompt">拜师后可免费学习首门功法'+btn('sect','去拜师 ›','btn primary')+'</div><details class="moreInfo" data-fold="slots"><summary>查看招式与搭配</summary>':''}
    <div class="castPanel">
      <div class="castCaption"><span>从左到右自动施放</span>${btn('artSets','搭配推荐','link')}</div>
      <div class="activeSkills">${Array.from({length:G.Plans.capacity(s)},(_,j)=>{
        const id=s.active[j],sp=G.spells[id];
        const swap=j?`<button data-a="swapOrder" data-id="${j-1}" class="swapArts" aria-label="交换第${j}、${j+1}格" ${sp?'':'disabled'}>⇄</button>`:'';
        const slot=sp?`<button data-a="skill" data-id="${id}" class="slot" aria-label="卸下${sp.name}">${artIcon(sp)}${sp.name}${ico('close')}</button>`:
          '<span class="emptySlot">空位</span>';
        return swap+slot;
      }).join('')}</div>
      <div class="castLink">${link?`<button class="miniSeal" data-a="elements" data-id="${10*link.from+link.to}" aria-label="演示${link.name}">${sealMark(link.from,link.to)}</button>
        <span>前两格 · <b>${link.name}</b></span>`:'<span>装配两门触发五行</span>'}${btn('elements','五行合参','link')}</div>
      ${link?'<div class="castEffect">'+link.effect+'</div>':''}
      ${chains.length?`<div class="comboHint">连招${enabled.map(([key,pair])=>btn('elements',pair[0]+' ›','comboPick',100+Number(key))).join('')}</div>`:''}
    </div>
    ${first?'':J.heartPanel(heartOpen,heartPreview)}
    <details class="moreInfo" data-fold="schools"><summary>${school.name} · 其他宗门</summary>
    <div class="tabs">${G.schools.map((v,i)=>btn('tab',v.name,'tab '+(i===tabId?'chosen':''),i)).join('')}</div></details>
    <div class="studyNav"><span>${elementBadge(tabId)}${school.style} · ${current?X.ranks[s.paths.rank[tabId]]:s.sect<0?'尚未拜师':'他宗功法'}</span>
      ${current?btn('x-go','宗门事务','link',7):btn('school',s.sect<0?'前往拜师':'查看与转宗','link',tabId)}</div>
    <details class="moreInfo" data-fold="study-${tabId}"><summary>资质与${G.disciplines[tabId]}</summary>
    ${aptLine(tabId)}
    <p class="jNote schoolLaw"><strong>${G.disciplines[tabId]}</strong>　${G.artsHelp[tabId]}。</p></details>
    <div class="spellList">${shown.map(spellCard).join('')}</div>
    ${rest.length?`<details class="moreInfo" data-fold="locked-${tabId}"><summary>${current?'尚未解锁':'未学功法'} · ${rest.length}</summary><div class="spellList">${rest.map(spellCard).join('')}</div></details>`:''}
    ${first?'</details>':''}
    ${s.sect===1?'<p class="hint">已计入灵犀谷回复加成。</p>':''}`,'study','study');
}
function showRates(){
  popup('修速明细',`<div id="practiceBody"></div>
    <div class="actions">${btn('road','百日问道') }${view==='pills'?btn('close','返回丹房','btn primary'):btn('pills','前往丹房','btn primary')}</div>`,'rates');
  drawRates();
}
function paceHint(f){
  if(s.lv===G.MAX)return '境界已满，不再积累修为';
  if(R.enough(s))return '修为已够升至渡劫九重，可省下丹药';
  if(!f.wait)return G.atGate(s)?'修为已满，可查看破境条件':'修为圆满，可升重';
  return '还差 '+n(Math.ceil(f.remaining))+' 修为，提升静修速度可提前圆满';
}
function growthHint(){
  if(s.lv>=G.MAX)return '';
  // Compare equipped stats at the same instant. Do not consume a dose,
  // clear a gate, spend XP or change the current battle's frozen loadout.
  const lv=s.lv+1,after={...s,lv},base=G.stats(s),next=G.stats(after);
  const stats=['atk','def','hp'].map((key,i)=>['攻击','防御','气血'][i]+' '+n(base[key])+' → '+n(next[key]));
  const step=G.atGate(s)?'突破后以新境为基准':'基础攻防气血 +'+(R.rankPercent(lv)-R.rankPercent(s.lv))+' 个百分点';
  const pace=lv===G.MAX?'圆满后停止静修':'静修 '+paceText(G.rate(after));
  return '<h4>升至'+G.rank(lv)+' · '+step+'</h4><small class="paceNote">'+stats.join('　')+'<br>'+pace+' · 按当前配装和药效估算</small>';
}
function drawRates(){
  const f=G.forecast(s),max=s.lv===G.MAX;
  const reserve=s.queuedPills?'<div class="rateRow"><span>聚灵丹 · 待服 '+s.queuedPills+' 枚</span><b>下次 '+duration(s.buffs[0]-s.clock)+'</b></div>':'';
  const dose=reserve+(f.spring?'<div class="rateRow"><span>灵脉复苏 · 生效中 '+duration(f.spring)+'</span><b>+10%</b></div>':'')+f.queue.map(([name,bonus,ms],i)=>`<div class="rateRow"><span>${name} · ${i?'待生效':'生效中'} ${duration(ms)}</span><b>+${bonus}%</b></div>`).join('');
  html('practiceBody',`<div class="paceBox">
      <small>${max?'九境圆满':G.rank(s.lv)+' · 当前静修'}</small>
      <strong>${max?'渡劫九重':paceText(f.current)}</strong>
      <span>${paceHint(f)}</span></div>
    ${max?'<p class="hint">旧装备的聚气词条已保留，满级后不计入评分。洗练未锁定的聚气或重铸装备会永久移除该词条。</p>':`
      <div class="paceTimes"><span>本重所需<b>${n(G.need(s.lv))}</b></span><span>${f.remaining?'当前修为':'结余修为'}<b>${n(f.remaining?s.xp:s.xp-G.need(s.lv))}</b></span></div>
      <div class="rateRow total"><strong>本重圆满</strong><b>${f.wait?'约 '+shortTime(f.wait):'已圆满'}</b></div>
      <small class="paceNote">按当前配装估算，计入现有药效和待服聚灵丹，未计战斗和破境材料。</small>
      ${growthHint()}
      <h4>常驻加成 · +${f.pct}%</h4>
      <div class="rateRow"><span>境界基础</span><b>${paceText(R.baseRate(s.lv))}</b></div>
      ${f.sources.map(([name,v])=>`<div class="rateRow"><span>${name}</span><b>+${v}%</b></div>`).join('')}
      <div class="rateRow total"><strong>常驻静修</strong><b>${paceText(f.permanent)}</b></div>
      <h4>${f.spring?'限时加成':'限时丹药'}</h4>${dose||'<small class="paceNote">暂无静修药效</small>'}
      ${dose?`<small class="paceNote">${f.saved?'剩余药效预计让本重提前 '+shortTime(f.saved)+' 圆满。':'剩余药效无法提前本重圆满。'}</small>`:''}
      <small class="paceNote">静修加成按境界基础相加。凝元丹优先生效，清心丹随后接续。吐纳和聚灵丹按常驻速度结算。</small>`}`);
}
// Inventory and effects stay in their original save slots. Only the display combines them.
const pillCount=()=>sum(s.pills)+sum(s.paths.medicine)+(s.gate?.stock||0);

function openVault(){
  openView('bag');selectedSlot=4;drawSheet(true);$('sheet').scrollTop=0;
}
const relicTotal=G.baseRelics.length+X.bossGear.length+1;
function relicGuide(preview){
  const owned=new Map();
  for(const g of [...s.equip,...s.vault]){
    const r=G.relicInfo(g);
    if(r)owned.set(r,(owned.get(r)||0)+1);
  }
  const pairs=G.slots.map((name,slot)=>{
    const rows=G.baseRelics.filter(r=>r.slot===slot).map(r=>{
      const count=owned.get(r),worn=G.relicInfo(s.equip[slot])===r;
      const status=worn?'已穿戴':count?'持有 ×'+count:'未获得';
      return `<div class="relicRow">${relicIcon(r)}<div><h4>${r.name} <small>${r.skill}</small></h4><small>${r.effect}</small></div>
        ${btn('demo','试演 ›<small>'+status+'</small>','link',G.baseRelics.indexOf(r))}</div>`;
    });
    return `<section class="relicPair" aria-label="${name}">${rows.join('')}</section>`;
  });
  const star=G.starRelic,h=s.bonds?.hunts;
  const status=G.starOwned(s)?'已领取':G.starReady(s)?'可领取':Math.min(star.days,h?.days||0)+' / '+star.days+' 天';
  popup('神装图鉴',`<div class="bar"><strong class="gold">神藏收集 · ${owned.size} / ${relicTotal}</strong>${btn('vault','查看神藏 ›','link')}</div>
    <p class="relicIntro">神装有五条高阶词条和一种专属神通，均为散件。同部位基础属性只看主角境界和重数，强化另算。换下后神通失效，装备回到神藏并永久锁定。</p>
    <div class="relicJump">${['基础八件','首领八件','七宿一件'].map((v,j)=>btn('relicJump',v,'btn smallbtn',j)).join('')}</div>
    <h4 class="jSection relicAnchor">基础神装 · 秘境掉落</h4>
    <p class="relicIntro">每次掉落基础神装，随机获得一件，每件各占 1/${G.baseRelics.length}，可重复。同部位任选一件穿戴。</p>
    <div class="relics">${pairs.join('')}</div>
    <div class="dropOdds"><strong>秘境 · 独立额外掉落</strong><small>难度越高，基础神装越容易掉落。同一难度下，首领比普通妖兽和精英更容易掉落神装。在线、离线概率相同，破境试炼与通天塔不掉落。</small></div>
    <h4 class="jSection relicAnchor">首领神装 · 专属锻材铸造</h4>
    <p class="relicIntro">挑战世界首领收集锻材，再备齐对应精魄与玄铁。每种限铸一件，强化可获灵纹，不计入秘境套装。</p>${J.quick(4,'炼器坊 · 神装铸造')}${J.bossItems()}
    <h4 class="jSection relicAnchor">七宿神装 · 七宿悬赏</h4>
    <p class="relicIntro">击败全部七宿，累计 ${star.days} 天对当日首领本体造成至少 50% 伤害，即可在七宿图鉴免费领取一件。仅有战斗词条，强化可获灵纹。</p>
    <div class="relicRow">${sigil(star.slot+5)}<div><h4>${star.name} <small>${star.skill}</small></h4><small>${star.effect}</small></div>
      ${btn('y-starHunt','去悬赏 ›<small>'+status+'</small>','link')}</div>
    <div class="actions">${btn('close','返回')}${btn('vault','我的神藏','btn primary')}</div>`,'legend');
  if(preview)el.querySelector(`[data-a="demo"][data-id="${preview}"]`)?.scrollIntoView?.({block:'center'});
}
function demonstrate(i){
  const relic=G.baseRelics[i];
  if(!relic)return;
  popup(relic.name+' · '+relic.skill,`<div class="arena demo">${relicIcon(relic)}</div>
    <p class="centertext">${relic.effect}</p>
    <div class="actions">${btn('relicGuide','返回图鉴','btn',i)}${btn('demo','再次试演','btn primary',i)}</div>`,'demo');
  if(s.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches)notify('已关闭动态效果');
  else window.YunFX.play(el.querySelector('.demo'),{preview:relic.slot,...FX?.speedOptions()});
}
// A retained legacy mark controls the frame even below its current unlock level.
function gearLight(g){
  const mark=g.mark||0,level=g.forge||0;
  const rim=`data-mark="${mark}"`;
  if(!level)return rim;
  const glow=1+G.Temper.markAt(level);
  return `${rim} data-forge="${level}" data-glow="${glow}"`;
}
const runeTrail='<canvas class="runeTrail" aria-hidden="true"></canvas>';
const gearTrail=(g,worn)=>worn&&g.mark?runeTrail:'';
function showGear(it,worn=false){
  const i=it.slot,relic=G.relicInfo(it),advice=equipmentAdvice();
  const delta=worn?0:advice.gains.get(it.id),best=advice.top[i]===it;
  const label=delta?(best?'同部位单件提升最高':'单件提升')+'，战力 '+signedPower(delta):'';
  const preview=it.mods.map(([key])=>i===3&&key==='speed'?'聚气已停用':G.affixes[key].name).slice(0,2).join(' · ');
  const hint=relic?relic.skill+' · '+(it.mark?G.Temper.marks[it.mark].mark:'五词条'):preview+(it.mods.length>2?' 等':'');
  const name=G.itemName(it),level=it.forge?` <span class="gearLevel">+${it.forge}</span>`:'';
  return `<button data-a="detail" data-id="${it.id}" class="gear q${it.q}" ${gearLight(it)}><span class="token">${gearIcon(it)}</span>
    <span class="itemName"><strong>${name}${level}</strong>
    <small class="gearAmount">${G.props[i]} +${short(G.boost(s,it))}</small><small class="itemMods">${worn?(relic?relic.skill:G.qualities[it.q]+' · '+it.mods.length+'条'):hint}</small></span>
    ${it.locked?`<span class="gearLock" aria-label="已锁定">${ico('lock')}</span>`:''}
    ${delta?`<i class="upgrade${best?' topPick':''}" title="${label}" aria-label="${label}">优</i>`:''}${gearTrail(it,worn)}</button>`;
}
function forgeDrop(previous){
  const lower=[];
  s.equip.forEach((g,i)=>{
    if(g&&previous[i]?.forge>g.forge)lower.push(G.slots[i]+' +'+previous[i].forge+' → +'+g.forge);
  });
  return lower.length?' · '+lower.join('、')+'，原装备保留强化':'';
}
function plans(){
  const current=G.displayStats(s).power;
  const rows=Array.from({length:3},(_,i)=>{
    const p=s.plans?.[i],preview=G.Plans.preview(s,i,G.BAG);
    let info='尚未保存';
    if(p){
      const st=p.style<0?'未运转心法':X.styles[p.style][0]+'心法 · '+s.paths.mastery[p.style]+' 重';
      const planned={...s,active:p.skills,paths:{...s.paths,style:p.style,companion:p.pet}};
      const stat=preview.error||'预估战力 '+n(G.displayStats(planned,preview.equip).power);
      info=[st,p.pet<0?'无灵宠':J.petName(p.pet),(p.skills.map(id=>G.spells[id].name).join('、')||'普攻'),stat].join(' · ');
      if(!preview.error){
        info+='<br>'+preview.equip.map(g=>g?G.itemName(g)+' +'+g.forge:'空').join(' / ');
        const effects=setChanges(preview.equip,planned);
        if(effects.length)info+='<br>'+effects.join(' · ');
      }
    }
    return '<div class="desc"><strong>方案 '+(i+1)+'</strong><p>'+info+'</p><div class="actions">'+
      btn('savePlan',p?'覆盖':'存入当前','btn smallbtn',i)+
      (p?btn('clearPlan','移除','btn smallbtn',i)+btn('applyPlan','穿戴方案','btn primary smallbtn',i,!!preview.error):'')+'</div></div>';
  });
  popup('流派配装', '<p class="hint">当前战力 '+n(current)+' · 方案装备受保护，换装保留冷却。</p>'+rows.join('')+btn('close','返回行囊','btn'));
}
function coreInventory(ore=false){
  const rows=ore?X.bossGear.map((g,i)=>{
    const r=X.bossRecipe(s,i);
    const goal=r.owned?'已铸成':r.ore>=g.need?'锻材已齐':'还差 '+(g.need-r.ore)+' 份';
    return `<div class="coreRow"><div><strong>${g.ore}</strong><small>${G.Bonds.bosses[r.boss][0]}</small><small>${g.name}</small></div>
      <div><b>${n(r.ore)} 份</b><small>${goal}</small></div>${btn('x-bossRecipe',r.owned?'去兑换':'看配方','btn smallbtn',i)}</div>`;
  }).join(''):G.zones.map((z,i)=>{
    const count=s.paths.cores[i];
    const pets=X.pets.filter(d=>d.z===i).map(d=>G.beasts[d.mob]);
    const use=(pets.length?'<small>捕捉、进化 · '+pets.join('、')+'</small>':'')+(i<6?'<small>可用于祭炼法宝</small>':'')+
      (i>=2?'<small>可铸'+X.bossGear[i-2].name+'</small>':'');
    return '<div class="coreRow"><div><strong>'+z.prefix+'精魄</strong><small>'+z.name+'</small>'+use+'</div><b>'+n(count)+' 枚</b>'+
      (s.clears[i]?btn('x-setForge','去炼器','btn smallbtn',i):btn('zone','去首通','link',i,!!G.lock(s,i)))+'</div>';
  }).join('');
  const tabs='<div class="tabs supplyTabs" role="group" aria-label="材料分类">'+
    ['秘境精魄','首领锻材'].map((label,i)=>btn('cores',label,'tab'+(i===Number(ore)?' chosen':''),i)).join('')+'</div>';
  const hint=ore?'正式挑战只要伤到本体就有锻材。铸成后，每 '+X.oreTrade.ore+' 份同种锻材可换 '+X.oreTrade.sand+' 份洗髓砂。':
    '每档首通必得 1 枚，重刷首领也有机会获得。捕捉灵宠需 3 或 6 枚，进化需 3 枚，定向炼器需 2 枚，首领神装需 '+X.bossGear[0].cores+' 至 '+X.bossGear[X.bossGear.length-1].cores+' 枚。';
  popup('炼器材料',tabs+'<p class="hint">'+hint+'</p><div class="coreLedger">'+rows+'</div><div class="actions">'+btn('close','关闭')+btn('x-forgeTab','神装铸造','btn primary',1)+'</div>',ore?'ores':'cores');
}
function gearSummary(){
  const {best,gain,blocked}=equipmentAdvice();
  if(!gain)return blocked?'<p class="jNote">行囊已满，腾出空位后可换上更强的神装。</p>':'';
  const count=best.filter((g,i)=>s.equip[i]!==g).length;
  const effects=loadoutChanges(best);
  return `<div class="gearAdvice"><div><strong>推荐换 ${count} 件 · 战力 ${signedPower(gain)}</strong>${btn('gearPlan','查看搭配 ›','link')}</div>
    ${effects.length?'<small>'+effects.join(' · ')+'</small>':''}</div>`;
}
function gearPlan(){
  const {best,gain}=equipmentAdvice();
  if(!gain)return notify('当前没有能提升战力的搭配');
  const item=g=>g?G.itemName(g)+' +'+g.forge:'空位';
  const rows=best.map((g,i)=>g===s.equip[i]?'':`<div class="desc"><strong>${G.slots[i]} · ${G.qualities[g.q]}</strong>
    ${item(s.equip[i])} → ${item(g)}${g.attune==null?'':' · '+X.attuneText(g.attune,g)}</div>`).join('');
  const now=G.displayStats(s),next=G.displayStats(s,best);
  popup('推荐搭配','<p class="jade">整套战力 '+n(now.power)+' → '+n(next.power)+'</p>'+rows+
    '<p class="jade">'+comparison({gear:best,now,next})+'</p>'+
    '<p class="jNote">一键穿戴选择当前能穿上的最高面板战力组合。「优」只看单件，金色代表同部位提升最高。已计入当前战丹，药效结束后推荐可能变化。</p>'+
    '<div class="actions">'+btn('close','返回行囊')+btn('best','一键穿戴','btn primary')+'</div>','gearPlan');
}
function washEntry(gear,label){
  return btn('x-tune',ico('spark')+label+'<span aria-hidden="true">›</span>','btn washEntry',gear?.id||0);
}
function bag(){
  const p=G.stats(s),vault=selectedSlot===4;
  const list=(vault?s.vault.slice():[...s.vault,...s.bag].filter(it=>selectedSlot===-1||it.slot===selectedSlot));
  const scores=new Map(list.map(g=>[g.id,G.score(s,g)]));
  list.sort((a,b)=>Number(G.divine(b))-Number(G.divine(a))||scores.get(b.id)-scores.get(a.id)||b.id-a.id);
  const count=Math.ceil(list.length/30);
  bagPage=Math.max(0,Math.min(count-1,bagPage));
  const pager=count<2?'':'<div class="actions">'+btn('bagPage','上一页','btn smallbtn',bagPage-1,!bagPage)+
    '<small>'+ (bagPage+1)+' / '+count+'　共 '+list.length+' 件</small>'+btn('bagPage','下一页','btn smallbtn',bagPage+1,bagPage===count-1)+'</div>';
  const furnace=s.paths.furnace;
  const autoVisible=furnace.mode||furnace.count||furnace.held.length||furnace.war>=0;
  const empty=!s.bag.length&&!s.vault.length&&!G.divineCount(s)&&!s.equip.some(Boolean)&&selectedSlot<0;
  const title=vault?'神藏 · '+G.divineCount(s)+' 件':'装备 '+s.bag.length+' / '+G.BAG;
  const worn=s.equip.find(Boolean);
  const washGear=(selectedSlot<0?worn:s.equip[selectedSlot])||list[bagPage*30]||worn||s.bag[0]||s.vault[0];
  return panel('乾坤行囊',`<div class="bar gearStats">
      <div><b class="gold">已穿戴</b><small>攻击 ${short(p.atk)}　防御 ${short(p.def)}　气血 ${short(p.hp)}</small></div>
      ${washEntry(washGear,'装备洗练')}
    </div>
    <div class="gears worn" aria-label="已穿戴装备">${s.equip.map((it,i)=>it?showGear(it,true):`<button class="gear empty" data-a="filter" data-id="${i}"><span class="token">${icon(i+8)}</span><span>${G.slots[i]}</span></button>`).join('')}</div>
    <div class="bar wrap inventoryActions"><b class="gold">${title}</b>${empty?'':'<div class="actions">'+(vault?'':btn('recycle','分解多余','btn smallbtn'))+btn('best','一键穿戴','btn smallbtn primary')+'</div>'}</div>
    ${vault?'':(autoVisible?J.autoEntry(s):'')+J.heldEntry(s)}
    ${gearSummary()}
    <details class="moreInfo packTools" data-fold="gear"><summary>${!autoVisible&&!vault?'自动回收 · ':''}材料与配装</summary>
    ${!autoVisible&&!vault?J.autoEntry(s):''}
    <div class="bar gearLinks">${btn('cores','秘境精魄 · '+short(sum(s.paths.cores))+' ›','link')}${btn('cores','首领锻材 ›','link',1)}${btn('plans','流派配装 ›','link')}</div>
    <div class="bar"><small>${X.styles[s.paths.style]?.[0]||'未运转心法'} · ${X.setCounts(s.equip).map((v,i)=>v>=2?X.sets[i][0]+v+'件':'').filter(Boolean).join('、')||'散件'}</small></div>
    </details>
    ${empty?btn('filter','神藏 ›','link vaultLink',4):'<div class="tabs">'+['全部',...G.slots,'神藏'].map((x,i)=>btn('filter',x,'tab '+(selectedSlot===i-1?'chosen':''),i-1)).join('')+'</div>'}
    ${vault?`<button class="vaultBanner" data-a="relicGuide">${sigil(5)}<span><strong>极品神装图鉴</strong><small>${relicTotal} 种专属神通 · 查看来源与配方</small></span>›</button>`:''}
    ${list.length?`${pager}<div class="gears">${list.slice(bagPage*30,bagPage*30+30).map(it=>showGear(it)).join('')}</div>${pager}`:`<div class="noitems">${vault?sigil(8):icon(6)}<p>${vault?(G.divineCount(s)?'已获得的神装均已穿戴':'尚未获得神装'):s.bag.length?'该分类暂无装备':'行囊中还没有装备'}</p>${btn('zones','前往秘境','btn')}</div>`}
    ${!vault&&s.bag.length>=G.BAG?'<p class="hint">行囊已满。多余装备按规则处理，无法放入的装备暂存，暂存满后暂停秘境。</p>':''}`,'inventory',vault?'relic':'bag');
}
function savedPity(g,includeNext=false){
  const record={...g.forgeMemory};
  if(includeNext&&g.forgeFails)record[g.forge+1]=g.forgeFails;
  return Object.entries(record).map(([goal,count])=>'+'+goal+' '+(count===G.forgePity?'必成':count+'/'+G.forgePity)).join('、');
}
function forgeStock(q){
  const gap=q.reason?'<span class="red">'+q.reason+'</span>':'';
  return '持有 '+n(s.stones)+' 灵石 · <b id="forgeIron">'+n(s.paths.iron)+'</b> 玄铁'+(gap?'<br>'+gap:'');
}
function forgeOdds(g,q,next){
  if(q.max)return `<div id="forgeOdds" class="forgeOdds guaranteed"><strong>强化 +${g.forge}</strong><b>已满级</b></div>`;
  const unlock=G.Temper.marks[q.nextMark],memory=savedPity(g);
  const progress=q.fails===G.forgePity?'本次保底':q.chance===100?'必成':'保底 '+q.fails+'/'+G.forgePity;
  const risk=q.down<g.forge?'<b class="red">失败降至 +'+q.down+'</b>':'失败不降级';
  const value=G.boost(s,next),same=value===G.boost(s,g);
  return `<div id="forgeOdds" class="forgeOdds${q.fails===G.forgePity?' guaranteed':''}">
      <strong>升至 +${q.target} · 成功率 ${q.chance}%</strong><b>${progress}</b>
      <small>${G.props[g.slot]} +${n(G.boost(s,g))} → +${n(value)}${same?'（取整后不变）':''}${q.chance<100?'<br>'+risk+'，全额扣除灵石与玄铁。同一目标累计失败 '+G.forgePity+' 次后必成。':''}</small>
      ${memory?'<small>保底已保留 · '+memory+'</small>':''}
      ${q.nextMark>q.mark?'<strong class="forgeUnlock">强化成功自动获得'+unlock.mark+'</strong>':''}
      <button data-a="forge" data-id="${g.id}" class="btn primary">强化${chip(q.stones)} · 玄铁 ${n(q.iron)}</button>
      <small id="forgeStock">${forgeStock(q)}</small>
    </div>`;
}
function forgePanel(g){
  const T=G.Temper,q=T.quote(s,g),next=q.max?g:{...g,forge:q.target,mark:q.nextMark};
  const mark=T.marks[g.mark||0],eligible=X.canAttune(s,g);
  const trait=g.attune==null?'未选属性':X.attuneText(g.attune,g);
  const gain=g.attune!=null&&X.attuneEffect(g.attune,next)!==X.attuneEffect(g.attune,g)?' → '+X.attuneEffect(g.attune,next):'';
  return `<section class="gearForge" data-id="${g.id}">
    ${forgeOdds(g,q,next)}
    <div class="forgeTrait"><div><strong>${mark.mark||'灵纹'}</strong>
      <small>${eligible?trait+gain:'强化 +'+T.marks[1].level+' 解锁'+T.marks[1].mark+'与可选属性'}</small></div>
      ${eligible?btn('forgeTraits',g.attune==null?'选择属性':'切换属性','btn',g.id):''}
    </div></section>`;
}
let traitOrder=null;
function forgeTraits(id,pick){
  const g=G.gearById(s,id);
  traitOrder=null;
  if(!g||!X.canAttune(s,g))return notify('请先强化获得灵纹');
  const choices=[...X.attunements,null].map((_,i)=>{
    const q=X.attuneQuote(s,g,i);
    return btn('pickTrait',X.attuneText(i,g)+(q.current?' · 当前':i===3?' · 免费':''),'btn'+(q.current?' active':'')+(pick===i?' selected':''),i,q.current);
  }).join('');
  const cost=X.attunePrices[g.q];
  popup('属性淬炼',`<p>${G.itemName(g)} +${g.forge}${g.mark&&G.divine(g)?' · '+G.Temper.marks[g.mark].mark:''}</p>
    <p class="jNote">选择或更换属性消耗 ${cost} 玄铁，清空免费。${g.legacyAttune?'旧装备属性至少按天纹计算。':''}</p>
    <div class="traitChoices" data-id="${id}">${choices}</div>
    <p class="traitStock" id="traitStock"></p>
    <div class="actions">${btn('detail','返回装备','btn',id)}${btn('applyTrait',pick===3?'确认清空':'确认淬炼','btn primary',id,true)}</div>`,'forgeTraits');
  traitOrder={g,pick,cost,from:g.attune,mark:g.mark};
  traitStock();
}
function traitStock(){
  if(!traitOrder)return;
  const {g,pick}=traitOrder,iron=s.paths.iron;
  const q=pick==null?null:X.attuneQuote(s,g,pick);
  put('traitStock','持有 '+n(iron)+' 玄铁'+(!q?'':q.reason?' · '+q.reason:' → 剩余 '+n(iron-q.cost)+' 玄铁'));
  const submit=el.querySelector('[data-a=applyTrait]');
  if(submit)submit.disabled=!q||!!q.reason;
}
// Keep the exact pair in the confirmation. A replacement or a changed item needs a fresh preview.
let inheritOrder=null;
function inheritPreview(id){
  const {reason,item,old,up,back}=G.inheritQuote(s,id);
  if(reason)return notify(reason);
  const row=(title,from,to)=>{
    const memory=savedPity(to,true);
    return `<div class="inheritPiece"><b>${title} · ${G.qualities[to.q]} · ${G.itemName(to)}</b>
      <strong>+${from.forge} → +${to.forge}</strong>
      <small>${G.Temper.marks[to.mark||0].mark||'无纹'} · ${X.attuneText(to.attune,to)}${memory?' · 保底 '+memory:''}</small></div>`;
  };
  inheritOrder={item,old,stamp:JSON.stringify([item,old])};
  popup('继承并穿戴',`<p class="jNote">两件装备互换强化等级、灵纹、所选属性和各级保底。品质和词条不变。保留原锁定，获得灵纹或属性时自动锁定。</p>
    ${row('穿戴',item,up)}${row('卸下',old,back)}
    <p class="jNote">换装后 · ${comparison(G.gearPreview(s,up))}</p>
    <div class="actions">${btn('detail','返回','btn',id)}${btn('inheritEquip','确认继承并穿戴','btn primary',id)}</div>`,'inheritPreview');
}
function detail(id){
  const g=G.gearById(s,id);
  if(!g){close();notify('装备已分解');return}
  const i=g.slot,old=s.equip[i],worn=old===g,myth=G.relicInfo(g);
  const source=g.star?'七宿悬赏 · 图鉴奖励':g.hunt!=null?G.Bonds.bosses[G.Bonds.worldIds[g.hunt]][0]+' · 锻材铸造':
    G.zones[g.zone].name+(g.seal!=null?' · 旧版装备，暂按基础神装生效':'掉落');
  const preview=G.gearPreview(s,g),{gear,delta}=preview;
  const change=G.rate(s,gear)-G.rate(s);
  const score=G.score(s,g),level=g.forge;
  const tags=g.mods.map(([key,v])=>{
    const a=G.affixes[key];
    if(i===3&&key==='speed')return `<div class="inactiveMod"><strong>${a.name}</strong><span>戒指已停用此词条</span><s>+${v}%</s></div>`;
    return `<div><strong>${a.name}</strong><span>${a.label}${key==='speed'&&s.lv===G.MAX?'（满级）':''}</span><b>+${v}%</b></div>`;
  }).join('');
  const inherit=old&&old.forge>level;
  const actions=worn?btn('unequip','卸下','btn',i)
    :!g.locked&&!G.Plans.kept(s,g)?btn('oneRecycle','分解'+chip(G.sellPrice(g)),'btn',id):'';
  const wear=btn('equip',inherit?'直接穿戴':'穿戴',inherit?'btn':'btn primary',id)+
    (inherit?btn('inheritPreview','继承 +'+old.forge+' 并穿戴','btn primary',id):'');
  popup(myth?'极品神装':G.slots[i]+'详情',`<div class="gearTitle q${g.q}" ${gearLight(g)}><span class="token">${gearIcon(g)}${gearTrail(g,worn)}</span>
    <div><h4>${G.qualities[g.q]} · ${G.itemName(g)}</h4>
    <small>${worn?'已穿戴 · ':''}强化 +${level} · 评分 ${n(score)}${myth?' · 神藏 · '+source:worn?'':' · '+G.zones[g.zone].name}</small></div>
    ${myth?'':btn('lockGear',ico('lock')+(g.locked?'解锁':'锁定'),'link',id)}</div>
    <div class="gearMain"><strong>${G.props[i]} +${n(G.boost(s,g))}</strong>
      ${myth?`<small>${G.rank(s.lv)} · 基础${G.props[i]} +${n(G.boost(s,g,0))}</small>`:''}
      ${worn?`<small>强化 +${G.Temper.bonus(level)}%</small>`:`<small>换装战力 <b class="${delta>=0?'jade':'red'}">${delta>0?'+':''}${n(delta)}</b>${change?' · 修为 '+paceText(change,true):''}</small>`}</div>
    ${worn?'':'<div class="actions gearSwap">'+wear+'</div>'}
    ${forgePanel(g)}
    ${myth?`<div class="divineSkill"><strong>神通 · ${myth.skill}</strong><p>${myth.effect}</p><small>面板战力不能完全反映神通效果。卸下后收入神藏，神通随之失效。</small></div>`:''}
    <div class="bar washPreview">
      <div><strong>装备词条</strong><small>需 ${X.washCost(g)} 洗髓砂</small></div>
      ${washEntry(g,'洗练词条')}
    </div>
    <div class="mods">${tags}</div>
    ${g.mods.some(([k])=>k==='speed')?'<p class="jNote">聚气为旧版词条，洗掉后无法再获得。</p>':''}
    ${worn?'':'<p class="jNote">换装后 · '+comparison(preview)+'</p>'}${J.setInfo(g)}
    ${old&&!worn?`<div class="compareGear">当前 · ${G.itemName(old)} +${old.forge}　评分 ${n(G.score(s,old))}<br>${old.mods.map(([k,v])=>i===3&&k==='speed'?'聚气已停用':G.affixes[k].label+' +'+v+'%').join('　')}</div>`:''}
    ${inherit?'<p class="jNote">直接穿戴，'+G.slots[i]+'强化从 +'+old.forge+' 变为 +'+level+'。旧装备保留强化，破境条件按穿戴中的装备计算。</p>':''}
    ${level&&!worn&&!myth?'<p class="hint">可在行囊「分解多余」选择是否分解强化装备。自动回收和法宝吞噬始终保留强化装备。</p>':''}
    ${G.Plans.kept(s,g)?'<p class="hint">此装备已存入配装方案，移除方案后可分解。</p>':''}
    ${!myth&&g.locked?'<p class="hint">已锁定，满包和分解操作都会保留。</p>':''}
    ${actions?'<div class="actions">'+actions+'</div>':''}`,'item');
}
function confirmOneRecycle(id){
  const g=s.bag.find(it=>it.id===id&&!it.locked&&!G.Plans.kept(s,it));
  if(!g)return notify('未找到可分解的装备');
  recycleOrder={owner:s,item:g,stamp:JSON.stringify(g)};
  popup('确认分解',`<p>分解${G.itemName(g)}，${s.paths.furnace.war<0?'返还':'原价'} ${chip(G.sellPrice(g))}。</p>${J.warNote(s)}
    <p class="hint">${g.forge?'此件已强化至 +'+g.forge+'，分解将失去强化等级，强化花费不返还。':''}分解后无法找回。</p>
    <div class="actions">${btn('close','取消')}${btn('confirmRecycle','确认分解','btn primary',id)}</div>`,'singleRecycle');
}
const recycleFlags=[['includeMarked','灵纹装备'],['includeForged','强化装备']];
function showRecycle(rules=s.recycleRules){
  const quote=G.previewRecycle(s,rules),{items,stones}=quote;
  recycleOrder={owner:s,quote};
  const marked=items.filter(g=>g.mark),forged=items.filter(g=>g.forge||g.forgeFails);
  const flags=recycleFlags.map(([key,label],i)=>
    `<button data-a="recycleRule" data-id="${i}" aria-label="分解${label}" aria-pressed="${rules[key]}"><b>${label}</b><span>${rules[key]?'分解':'保留'}</span></button>`).join('');
  const warning=forged.length?`<p class="jNote forgeLoss">含强化装备 ${forged.length} 件，最高 +${Math.max(...forged.map(g=>g.forge))}。强化等级和失败记录将清除，不返还灵石、玄铁。</p>`:'';
  const rows=items.slice().sort((a,b)=>b.forge-a.forge||(b.mark||0)-(a.mark||0)).map(g=>
    `<p>${G.qualities[g.q]} · ${G.itemName(g)}${g.forge?' · 强化 +'+g.forge:''}${g.forgeFails?'（失败 '+g.forgeFails+' 次）':''}　${G.props[g.slot]} +${n(G.boost(s,g))}</p>`).join('');
  popup('分解多余',`<div class="bulkHeader"><b>行囊分解设置</b>${btn('saveRecycleRules','仅保存设置','link')}</div>
    <div class="ruleFlags" role="group" aria-label="分解多余装备">${flags}</div>
    <p class="jNote">两项都选「分解」才会处理同时带灵纹和强化的装备。此设置与自动回收独立。</p>
    <div class="desc" aria-live="polite"><strong>将分解 ${items.length} 件 · 保留 ${s.bag.length-items.length} 件</strong>
      ${items.length?`灵纹 ${marked.length} 件 · 强化 ${forged.length} 件<br>${s.paths.furnace.war<0?'预计获得':'分解原价'} ${chip(stones)}`:'暂无符合当前设置的多余装备。'}</div>
    ${warning}${J.warNote(s)}
    ${rows?`<details class="studyHelp"><summary>查看分解明细 · ${items.length} 件</summary>${rows}</details>`:''}
    <p class="hint">保留已穿戴、首通、锁定、已选灵纹属性、配装引用、神装、推荐搭配、金色「优」和各部位最高评分装备。</p>
    <p class="jNote">确认后记住本次设置。已分解的装备无法找回。</p>
    <div class="actions">${btn('close','取消')}${btn('confirmRecycle','确认分解'+(items.length?' '+items.length+' 件':''),'btn primary',0,!items.length)}</div>`,'bulkRecycle');
}
function validRecycleAction(target){
  return el.open&&el.contains(target)&&recycleOrder?.owner===s&&
    modal===(recycleOrder.quote?'bulkRecycle':'singleRecycle');
}
function trialReport(){
  if(!testing||!window.YunTrial)return;
  const {note,error,rows,roleSource}=window.YunTrial.report();
  popup('试玩报告',`<p class="trialCopy">${safe(roleSource)} · 进度与正式版分开保存</p>
    ${error?'<p class="glNote">'+safe(error)+'</p>':''}
    ${rows.map(text=>'<div class="trialResult">'+safe(text)+'</div>').join('')}
    <p class="jNote">${safe(note)} 数据只保留在本页。</p>
    <div class="actions">${btn('trial-copy','复制结果')}${btn('trial-clear','清空统计')}</div>
    <div class="actions">${btn('fx-graphic','画质设置')}${btn('trial-start',s.run?'返回战斗':'青竹林 3 倍试战','btn primary')}</div>`,'trial');
}
function originalSave(){
  if(badPrimary!==null)return badPrimary;
  try{return localStorage.getItem(damaged)}catch{return null}
}
function loadReport(){
  if(!boot)return;
  const t=boot.read();
  const row=(label,value)=>Number.isFinite(value)?'<div class="rule"><span>'+label+'</span><b>'+value+' ms</b></div>':'';
  const cache=t.measured?'<div class="rule"><span>首屏缓存命中</span><b>'+t.cached+' / '+t.measured+'</b></div>'+
    '<div class="rule"><span>首屏资源传输</span><b>'+(t.bytes/1024).toFixed(1)+' KiB</b></div>':'';
  popup('本次加载',`<p class="hint">以下时间从打开页面算起，部分阶段会同时进行。</p>
    ${row('首页首字节',t.firstByte)}${row('首页接收完成',t.html)}${row('主程序开始',t.launch)}
    ${row('选角可操作',t.editor)}${row('界面脚本就绪',t.client)}${row('界面挂载完成',t.mounted)}
    ${row('启动完成（含离线结算）',t.interactive)}
    ${row('其中，读取或新建存档耗时',t.restored-t.launch)}${cache}
    <p class="hint">缓存仅统计浏览器提供大小的启动脚本、样式和预载图。数据只在本页显示。</p>
    <div class="actions">${btn('settings','返回设置')}${btn('close','知道了','btn primary')}</div>`,'loadReport');
}
function releaseNotes(){
  const [current,...history]=window.YunGuide.releases;
  const [version,title,...changes]=current;
  const notes=lines=>'<ul>'+lines.map(line=>'<li>'+safe(line)+'</li>').join('')+'</ul>';
  popup('版本更新',`${releaseHint()}<div class="releaseRange">
    <label for="releaseFrom">上次游玩版本</label>
    <select id="releaseFrom"><option value="">查看全部</option>${history.map(([v])=>
      `<option value="${safe(v)}">V${safe(v)}</option>`
    ).join('')}</select>
    </div>
    <section class="releaseNow">
    <div><span>V${safe(version)}</span><small>当前版本</small></div>
    <h4>${safe(title)}</h4>${notes(changes)}
    </section><h4 class="releasePast" aria-live="polite">历次更新</h4>
    <div class="releaseHistory">${history.map(([v,name,...lines])=>
      `<details><summary><span>V${safe(v)}</span>${safe(name)}</summary>${notes(lines)}</details>`
    ).join('')}</div>`,'releaseNotes');
  el.querySelector('.popTitle').insertAdjacentHTML('afterbegin',btn('settings','‹ 设置','panelHelp'));
  // Compare by release order. For example, V20.9 and V20.90 are distinct builds.
  const from=$('releaseFrom');
  from.addEventListener('change',()=>{
    const at=history.findIndex(([v])=>v===from.value);
    el.querySelector('.releasePast').textContent=at<0?'历次更新':
      at===0?'上次游玩后仅更新了本版':`V${from.value} 之后的其他 ${at} 次更新`;
    el.querySelectorAll('.releaseHistory details').forEach((row,i)=>{
      row.hidden=at>=0&&i>=at;
      row.toggleAttribute('open',i<at);
    });
  });
  el.querySelector('[data-a=settings]').focus({preventScroll:true});
}
function supportAuthor(){
  const code=(testing?'../':'')+'art/author-alipay.webp';
  popup('支持作者',`<div class="authorNote">
      <p>我是作者 SubwayXX。若你喜欢这款游戏，可以自愿捐助，支持我本人。</p>
      <div class="supportTerms">《云岫问仙》是免费的游戏作品。<strong>捐助不会在游戏里带来任何东西。</strong></div>
      <div class="supportScan">
        <div class="supportCode"><img src="${code}" alt="作者的支付宝收款码，收款人 Subway(**威)" width="1024" height="1536"></div>
        <p>用支付宝扫一扫，或保存后从相册识别。</p>
        <a class="btn" href="${code}" download="云岫问仙-作者支付宝收款码.webp">保存收款码</a>
      </div>
      <p class="supportThanks">${ico('lotus')}谢谢你来云岫山中走这一程。</p>
    </div>`,'supportAuthor');
  el.querySelector('.popTitle').insertAdjacentHTML('afterbegin',btn('settings','‹ 设置','panelHelp'));
  el.querySelector('[data-a=settings]').focus({preventScroll:true});
  const scan=el.querySelector('.supportScan');
  scan.querySelector('img').addEventListener('error',()=>{
    scan.innerHTML='<p role="status">收款码加载失败，请检查网络后重试。</p>'+btn('supportAuthor','重新加载');
  },{once:true});
}
function settings(){
  const returning=modal==='releaseNotes'||modal==='supportAuthor'?modal:null;
  const latest=window.YunGuide?.releases?.[0];
  const choices=Object.entries(G.Bonds.romanceTargets).map(([value,label])=>
    `<button data-a="romanceTarget" data-id="${value}" aria-pressed="${s.romanceTarget===value}">${label}</button>`
  ).join('');
  popup('洞府设置',`<div class="avHead"><small>${testing?'PixiJS 试玩 · ':''}V${document.documentElement.dataset.version}</small><strong>声画与观想</strong></div>
    ${testing?'<div class="rule"><span>独立试玩存档</span>'+btn('trial-report','查看试玩报告','link')+'</div>':''}
    <div class="avMenu">${btn('fx-sound',ico(s.quiet?'mute':'audio')+'音乐与音效','avCell') }${btn('fx-graphic',ico('cog')+'画质与省电','avCell')}
    ${btn('fx-show',ico('sword')+'演武观景','avCell') }${btn('fx-gallery',ico('lotus')+'破境回顾','avCell')}</div>
    ${releaseHint()}
    ${latest?btn('releaseNotes','<strong>版本更新</strong><span>'+safe(latest[1])+'</span>','releaseLink'):''}
    ${btn('supportAuthor','<strong>支持作者</strong><span>自愿捐助 · 无游戏内奖励</span>','releaseLink supportLink')}
    ${!testing&&window.YunInstall?'<div class="rule installRule"><span>'+ico('lotus')+'桌面快捷方式</span>'+btn('installApp','安装到桌面','btn smallbtn')+'</div>':''}
    ${window.YunLines?'<div class="rule"><span>网络线路</span>'+btn('lines','切换线路','btn smallbtn')+'</div>':''}
    <div class="rule"><span>底栏布局</span>${toggle('navMode','显示八项',expandedNav)}</div>
    ${boot?'<div class="rule"><span>启动与缓存</span>'+btn('loadReport','本次加载','btn smallbtn')+'</div>':''}
    <div class="rule"><span>修为圆满时</span>${toggle('auto','自动升重',s.auto)}</div>
    <div class="rule"><span>秘境通关或战败后</span>${toggle('repeat','自动连战',s.repeat)}</div>
    <div class="rule"><span>在线战斗倍速</span>${btn('speed',s.speed+' 倍速','btn smallbtn')}</div>
    <div class="rule"><span>角色形象 · ${s.sex==='female'?'女修':'男修'}</span>${btn('roles','切换形象','btn smallbtn')}</div>
    <div class="rule romanceRule"><span id="romanceLabel">恋爱对象</span>
      <div class="romanceChoices" role="group" aria-labelledby="romanceLabel" aria-describedby="romanceHelp">${choices}</div>
      <small id="romanceHelp">以当前形象为准。其他道友按好友相处，已有关系和加成保留。</small>
    </div>
    ${cloud?'<div class="rule"><span>Google 账号与存档</span>'+btn('cloud-open',cloud.status(),'btn smallbtn')+'</div>':''}
    <p class="hint">${storageOK?'进度自动保存在当前浏览器。':'当前环境不能保存进度，请及时导出存档。'} 换设备或清理浏览器前请先备份。</p>
    <details class="moreInfo"><summary>存档说明</summary>新存档会混淆并校验。旧存档自动转换，换设备无需密码。</details>
    ${originalSave()!==null?btn('raw-main','导出上次未通过校验的原档','link'):''}
    <div class="actions">${btn('export','导出存档')}${btn('import','导入存档')}${btn('guide','玩法介绍')}</div>
    <footer class="creator">Creator  <strong>SubwayXX</strong></footer>`,'settings');
  if(returning)el.querySelector('[data-a='+returning+']')?.focus();
}
function guide(topic,reading=!!topic){
  const switching=el.open&&modal==='guide';
  if(modal==='task')rememberTask();
  else if(!switching)taskReturn=null;
  const directory=btn('guideIndex','‹ 目录','panelHelp',topic);
  const actions=reading?btn('close','返回游戏','btn primary'):btn('realms','查看九境图');
  popup('玩法介绍',window.YunGuide({G,s,n},topic,reading)+
    `<div class="actions">${taskReturn&&reading?btn('guideIndex','玩法目录','btn',topic):''}${actions}</div>`,'guide');
  if(taskReturn)taskBackButton();
  else if(reading)el.querySelector('.popTitle').insertAdjacentHTML('afterbegin',directory);
  if(switching){
    const focus=reading?'.guideChapters summary':'.guideTabs [aria-pressed="true"]';
    el.querySelector(focus)?.focus({preventScroll:true});
  }
}
let pending=null;
function recovery(){
  popup('存档保护',`<p>本机进度读取失败（${problem==='SAVE_CHECKSUM'?'存档校验未通过':safe(problem)}）。已暂停自动保存，主档和备份均保留。建议先导出原文件，再导入可用存档或恢复云端历史。</p>
    <div class="actions">${badPrimary!==null?btn('raw-main','导出原主档'):''}${badBackup!==null?btn('raw-back','导出原备份'):''}</div>
    <div class="actions">${btn('import','导入存档','btn primary')}${cloud?btn('cloud-open','云端与历史'):''}${btn('resume','重新读取')}</div>
    ${btn('new-save','新建角色','link')}`,'recovery');
  el.querySelector('.cross').hidden=true;
}
function exportSave(raw,label=''){
  if(raw===undefined){save();raw=G.packSave(JSON.stringify(s))}
  const link=document.createElement('a');
  const url=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
  link.href=url;link.download=(testing?'云岫问仙-试玩-':'云岫问仙-')+label+new Date().toISOString().slice(0,10)+'.json';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),8000);
}
function importSave(){
  popup('导入存档',`<p class="hint">请选择灵根版本导出的 JSON 存档。支持新版混淆存档和旧版明文存档，校验通过并确认后才会替换当前进度。</p><input id="file" type="file" accept=".json,application/json"><div id="compare"></div>`,'import');
  pending=null;
  const input=$('file'),compare=$('compare');
  let selection=0;
  input.onchange=async e=>{
    const current=++selection;
    const active=()=>current===selection&&modal==='import'&&input===$('file')&&el.open;
    pending=null;compare.innerHTML='';const f=e.target.files?.[0];if(!f||f.size>4*1024*1024){notify('请选择正确的存档');return}
    try{
      const raw=await f.text();
      if(!active())return;
      pending=G.restore(raw);
      compare.innerHTML=`<div class="desc"><strong>${safe(pending.name)} · ${G.rank(pending.lv)}</strong><p>灵石 ${n(pending.stones)}　累计通关 ${n(sum(pending.clears))} 次</p><small>导入会覆盖当前进度。</small></div><div class="actions">${btn('close','取消')}${btn('acceptImport','确认导入','btn primary')}</div>`;
    }catch(err){if(active())notify(err.code==='SAVE_CHECKSUM'?'存档校验失败，已保留当前进度':err.message==='灵根版本不支持旧版存档'?err.message:'文件无效，已保留当前进度')}
  };
}
function feedback(err,text){
  if(err){notify(err);return false}
  close();if(text)notify(text);return true;
}
// Mention the locked loadout only when the player actually changes it.
function loadoutMessage(text){
  const raid=s.bonds?.raid;
  return s.run||(raid&&!raid.status)?text+' · 下场战斗生效':text;
}
function act(a,id,target){
  if(!browse.has(a))gearHint=null;
  if(a.startsWith('jade-'))return jadeAlbum?.handle(a.slice(5),id);
  if(a==='player-open')return social?.handle('open',Y?.formationBoss()??G.Bonds.worldIds[0]);
  if(a.startsWith('player-'))return social?.handle(a.slice(7),id,target);
  if(a.startsWith('cloud-'))return cloud?.handle(a.slice(6),id);
  if(a.startsWith('y-'))return Y?.handle(a.slice(2),id,target);
  if(a==='atlasResume'&&atlasTrail?.role===s){
    atlasTarget=-1;
    return openView('atlas');
  }
  if(a==='atlas'||a==='atlasRetry'){
    if(!Y)return;
    if(a==='atlas'){
      atlasTrail=null;
      atlasBack=view==='home'||view==='journey'?view:'bonds';
      atlasTarget=target.dataset.id!==''&&target.dataset.id!=null&&Number.isInteger(id)?id:-1;
    }
    return openView('atlas');
  }
  if(a==='bonds')Y?.start();
  if(a==='zones')return openView('travel');
  if(a.startsWith('fx-'))return FX?.action(a.slice(3),id);
  if(a==='journey')J.reset();
  if(a==='wild')W?.reset();
  if(a==='wild-pets'){
    close();
    const latest=s.wild?.book[0]?.id;
    return J.jump(2,latest?s.paths.pets.findIndex(p=>p?.wild?.id===latest):-1);
  }
  if(a.startsWith('wild-'))return W?.handle(a.slice(5),id);
  if(view==='pills'&&dan.handle(a,id,target))return;
  if(a.startsWith('x-'))return J.handle(a.slice(2),id,target);
  if(pages.has(a)){openView(a);return}
  switch(a){
    case 'pillTab':openView('pills',id);break;
    case 'battleDoses':openView('pills',3);break;
    case 'go':openView(target.dataset.id);if(s.quest===0)notify('点按下方「凝神吐纳」加速修炼');break;
    case 'close':close();break;
    case 'settings':settings();break;
    case 'navMode':
      expandedNav=!expandedNav;
      try{localStorage.setItem(navKey,expandedNav?'1':'0')}catch{notify('本次切换仅在当前页面生效')}
      layoutNav();drawHUD();target.setAttribute('aria-checked',String(expandedNav));break;
    case 'releaseNotes':if(modal==='settings')releaseNotes();break;
    case 'supportAuthor':if(modal==='settings'||modal==='supportAuthor')supportAuthor();break;
    case 'loadReport':loadReport();break;
    case 'guide':guide(target.dataset.id);break;
    case 'guideIndex':guide(target.dataset.id,false);break;
    case 'profile':showProfile();break;
    case 'collection':collection();break;
    case 'previewDecor':{
      const [name,text,cost]=X.scenery[id];
      if(cost&&!(s.collection?.owned&(1<<id))){
        popup(name,'<p>'+text+'，一次购入后可随时切换。花费 '+n(cost)+' 灵石，余下 '+n(Math.max(0,s.stones-cost))+' 灵石。</p><div class="actions">'+btn('collection','返回')+btn('buyDecor',s.stones<cost?'灵石不足':'确认购买','btn primary',id,s.stones<cost)+'</div>',modal);
        break;
      }
      const error=X.dress(s,'view',id);if(error)notify(error);else collection();break;
    }
    case 'buyDecor':case 'wearTitle':{
      const error=X.dress(s,a==='buyDecor'?'view':'title',id);
      if(error)notify(error);else collection();break;
    }
    case 'aptInfo':aptitudeInfo();break;
    case 'refine':fateCount=fateSpent=0;lastFateConfirm=null;refineDialog();break;
    case 'fateRoll':case 'fateAgain':case 'fateOverride':rollFateOffer(a,id,target);break;
    case 'fateCancel':
      if(modal==='fateChoice'&&el.contains(target)){
        drawFateControls();
        el.querySelector('[data-a=fateAgain]').focus({preventScroll:true});
      }
      break;
    case 'fateTake':case 'fateKeep':{
      if(modal!=='fateChoice'||!el.contains(target))break;
      const error=G.chooseFate(s,a==='fateTake');
      if(error)notify(error);else{
        showProfile();fateEffect(a==='fateTake'?'take':'keep',s.fate);
        notify(a==='fateTake'?'新灵根已生效':'已保留原灵根');
      }
      break;
    }
    case 'reroll':rerollFate();break;
    case 'roles':showRoles();break;
    case 'pickRole':choosePortrait(target.dataset.id);break;
    case 'trial-report':trialReport();break;
    case 'trial-clear':if(testing){window.YunTrial?.reset();trialReport()}break;
    case 'trial-copy':{
      if(!testing||!window.YunTrial)break;
      const text=window.YunTrial.report().text;
      const fallback=()=>popup('长按复制',`<textarea readonly rows="8" style="width:100%;user-select:text">${safe(text)}</textarea>${btn('trial-report','返回报告','btn primary')}`,'trial');
      if(navigator.clipboard?.writeText)navigator.clipboard.writeText(text).then(()=>notify('已复制测试结果'),fallback);
      else fallback();
      break;
    }
    case 'trial-start':case 'trial-new':{
      if(!testing)break;
      if(!s.sex){
        const err=G.chooseRole(s,roleChoice,$('heroName').value);
        if(err){notify(err);break}
      }
      if(!s.run){
        const err=G.start(s,0);
        if(err){notify(err);break}
        G.setSpeed(s,3);G.setRepeat(s,true);
      }
      openView('zones');break;
    }
    case 'confirmRole':{
      const err=G.chooseRole(s,roleChoice,$('heroName').value);
      if(err){notify(err);break}
      close();break;
    }
    case 'realms':showRealms();break;
    case 'road':showRoad();break;
    case 'rates':if(target===$('rate')&&G.atGate(s)&&G.ready(s))showRealms();else showRates();break;
    case 'roadPage':roadPage=id;drawRoad();break;
    case 'roadHelp':roadHelp();break;
    case 'roadBack':showRoad(id);break;
    case 'claimSeal':{
      const err=R.claim(G,s,id);if(!err)FX?.reward('seal');drawRoad();notify(err||'道印已点亮 · '+R.rewards[id%3][0]+' +1%');break
    }
    case 'vow':if(feedback(G.startVow(s,id)))openView('zones');break;
    case 'phase':realmTarget=id;drawRealms();break;
    case 'requirement':{
      const page=target.dataset.id;
      openView(page==='zones'?'travel':page);break;
    }
    case 'trialInfo':showTrial(id);break;
    case 'trial':if(feedback(G.startTrial(s,id)))openView('zones');break;
    case 'gatePills':openView('pills',0);break;
    case 'gateReplay':{
      const review=gateReview;
      if(!review||review.owner!==s||modal!=='gateOutcome'||!el.open||!el.contains(target))break;
      // The receipt is ephemeral. Replaying it never enters the transaction.
      gateFilm=review;
      const done=()=>{if(gateFilm===review){gateFilm=null;drawHUD()}};
      try{if(!FX.gateSequence(review.result,done,true))done()}
      catch{FX.cancelGate?.();done()}
      break;
    }
    case 'breakthrough':{
      if(!el.open||!el.contains(target)||!['realms','gateOutcome'].includes(modal))break;
      const info=G.gateInfo(s);
      if(!info?.ready||info.to!==id||!gateUI.confirm(id))break;
      gateOrder={owner:s,to:id,attempt:info.failures+1};
      FX?.gateWarm?.(id);
      break;
    }
    case 'gateDirect':case 'gateDose':
      tryGate(id,a==='gateDose',target);break;
    case 'log':popup('修行纪事',journal());break;
    case 'rename':
      popup('更改道号',`<input id="newName" aria-label="道号" maxlength="8" value="${safe(s.name)}"><p class="hint">最多八个字。</p><div class="actions">${btn('renameOK','确认','btn primary')}</div>`,'rename');$('newName').select();break;
    case 'renameOK':{
      const val=$('newName').value.trim();if(!val){notify('请输入道号');break}
      s.name=val;showProfile();break;
    }
    case 'stones':
      popup('灵石',`<div class="summary">${icon(1)}<h4>${n(s.stones)} 枚</h4></div><p>击败妖兽、完成指引、分解装备或在万象的坊市出售材料可得灵石，可用于强化装备、炼丹与精进法术。</p><div class="actions">${btn('task','仙途指引')}${btn('zones','前往秘境','btn primary')}</div>`);break;
    case 'audio':s.quiet=!s.quiet;if(modal==='sound')FX?.soundPanel();else notify(s.quiet?'已静音':'已开启声音');break;
    case 'reduce':s.reduced=!s.reduced;FX?.options();break;
    case 'speed':
      G.setSpeed(s,s.speed===1?3:1);
      if(modal==='settings')settings();
      else if(G.autoDungeon(s))notify('在线连战 '+s.speed+' 倍，离线固定 1 倍');
      break;
    case 'auto':s.auto=!s.auto;G.ascend(s);if(modal==='settings')settings();else notify(s.auto?'小境界自动升重，大境界手动突破':'修为圆满后，可手动升重');break;
    case 'romanceTarget':{
      const choice=target.dataset.id;
      if(modal!=='settings'||!Object.keys(G.Bonds.romanceTargets).includes(choice))break;
      s.romanceTarget=choice;
      el.querySelectorAll('[data-a=romanceTarget]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.id===choice)));
      break;
    }
    case 'repeat':
      G.setRepeat(s,!s.repeat);
      if(modal==='settings')settings();
      else notify(s.repeat?'在线连战 '+s.speed+' 倍，离线固定 1 倍':s.run?.nextZone?'切换秘境后只挑战一轮':s.run?'本轮结束后停止连战':'已关闭自动连战');
      break;
    case 'raw-main':exportSave(originalSave(),'原主档-');break;
    case 'raw-back':exportSave(badBackup,'原备份-');break;
    case 'new-save':
      popup('确认重新开始', '<p>新进度会覆盖原有存档。请先导出原文件。</p><div class="actions">'+btn('close','取消')+btn('confirm-new','确认覆盖并新建')+'</div>','reset');break;
    case 'confirm-new':
      if(blocked&&modal==='reset'){
        s=G.fresh();blocked=false;cloud?.unlink();
        if(!save()){blocked=true;recovery();notify('无法写入，请先导出原档');break}
        showRoles();
      }break;
    case 'export':exportSave();break;
    case 'import':importSave();break;
    case 'acceptImport':if(pending){
      cancelGate();
      const before=s,wasBlocked=blocked;
      s=pending;blocked=false;
      if(!save(true)){
        blocked=wasBlocked;s=before;notify('导入失败，未能保存');break;
      }
      cloud?.unlink();pending=null;
      const report=resumeClock();
      openView('home');
      if(!s.sex)showRoles();
      else if(report?.offline)offReport(report);
      else if(!replayQueue.length)notify('进度已恢复');
    }break;
    case 'task':showTask();break;
    case 'taskTab':taskTab(id);break;
    case 'taskList':taskList();break;
    case 'taskBack':showTask(taskReturn);break;
    case 'claim':{
      if(modal!=='task'||id!==s.quest)break;
      const gold=G.claim(s);
      if(gold){showTask();FX?.reward('claim',gold);notify('领取灵石 ×'+gold)}
      break;
    }
    case 'tap':{
      if(s.lv===G.MAX||G.atGate(s)&&G.ready(s)){showRealms();break}
      const prev=s.breaths,amount=G.instant(s,G.breath.seconds),error=G.breathe(s);
      if(!error&&s.breaths>prev){
        FX?.reward('tap');float('修为 +'+n(amount));
        if(!s.reduced){const ring=document.createElement('i');ring.className='ripple';$('float').append(ring);setTimeout(()=>ring.remove(),1100)}
      }break
    }
    case 'adventure':openView('zones');break;
    case 'zone':zoneInfo(id);break;
    case 'queueZone':{
      const err=G.queueZone(s,Math.floor(id/4),id%4);
      if(!err)feedback('',s.repeat?'本轮结束后自动切换':'切换后只挑战一轮');
      else notify(err);
      break;
    }
    case 'cancelZone':
      if(G.cancelZone(s))feedback('','已取消预约');
      break;
    case 'leave':
      if(view==='zones'&&!el.open&&G.retreat(s)){
        $('sheet').scrollTop=0;
        if(s.result.status!=='leave')notify('已停止连战，保留本轮战果');
      }
      break;
    case 'mode':zoneInfo(Math.floor(id/4),id%4);break;
    case 'tierGuide':tierGuide();break;
    case 'allRoutes':showRoutes=true;drawSheet(true);break;
    case 'chapter':chapter=id;drawSheet(true);break;
    case 'worldmap':s.result=null;openView('zones');break;
    case 'resultBag':s.result=null;openView('bag');break;
    case 'start':if(feedback(G.start(s,Math.floor(id/4),id%4)))openView('zones');break;
    case 'school':schoolDetail(id);break;
    case 'join':if(feedback(G.join(s,id),'拜入'+G.schools[id].name))openView('spells');break;
    case 'tab':tabId=id;$('sheet').querySelector('[data-fold=schools]')?.removeAttribute('open');break;
    case 'heartToggle':
      heartOpen=!heartOpen;heartPreview=-1;
      drawSheet();
      if(heartOpen)revealHeart();
      else $('sheet').scrollTop=0;
      break;
    case 'heartPreview':
      if(heartOpen&&X.styles[id]){heartPreview=id;drawSheet()}
      break;
    case 'elements':elementHelp(target.dataset.id===''?-1:id);break;
    case 'sealPick':case 'sealPickAgain':selectSeal(id);break;
    case 'artSets':artSets();break;
    case 'useArtSet':{
      const err=G.useArtSet(s,id);
      if(!err)close();
      feedback(err,loadoutMessage('已装配'+(G.artSets[id]?.[0]||'')));break;
    }
    case 'replaceArt':{
      const err=G.toggleSkill(s,Math.floor(id/3),id%3);close();feedback(err,loadoutMessage('已替换第'+(id%3+1)+'格'));break;
    }
    case 'swapOrder':if(G.swapArts(s,id))notify(loadoutMessage('已交换第'+(id+1)+'、'+(id+2)+'格'));break;
    case 'learn':{
      const lvl=s.known[id];const err=G.learn(s,id);
      if(!err)FX?.reward('learn',id);
      feedback(err,lvl?'功法已精进 · '+G.spells[id].name+' '+lvl+' → '+s.known[id]+' 重'+(s.known[id]===5?' · 圆满':''):
        s.active.includes(id)?loadoutMessage('功法已学会并自动装配'):'已学会，点装配可替换功法');break
    }
    case 'skill':
      if(s.known[id]&&!s.active.includes(id)&&s.active.length===G.Plans.capacity(s))chooseReplacement(id);
      else feedback(G.toggleSkill(s,id),loadoutMessage(s.active.includes(id)?'已装配':'已卸下'));
      break;
    case 'plans':plans();break;
    case 'savePlan':case 'clearPlan':
      if(!s.plans?.[id]){G.Plans.save(s,id);plans();break}
      popup('确认'+(a==='clearPlan'?'移除':'覆盖')+'方案 '+(id+1),'<p>原方案中的装备会保留，未被其他方案引用的装备解除方案保护。</p><div class="actions">'+btn('plans','取消')+btn(a==='clearPlan'?'erasePlan':'writePlan','确认','btn primary',id)+'</div>');break;
    case 'erasePlan':G.Plans.clear(s,id);plans();break;
    case 'writePlan':G.Plans.save(s,id);plans();break;
    case 'applyPlan':{
      const previous=s.equip.slice(),err=G.applyPlan(s,id);
      feedback(err,loadoutMessage('已穿戴方案 '+(id+1)+forgeDrop(previous)));break;
    }
    case 'filter':selectedSlot=id;bagPage=0;break;
    case 'bagPage':bagPage=id;$('sheet').scrollTop=0;break;
    case 'vault':openVault();break;
    case 'relicGuide':relicGuide(target.dataset.id);break;
    case 'relicJump':el.querySelectorAll('.relicAnchor')[id]?.scrollIntoView?.({block:'start'});break;
    case 'demo':demonstrate(id);break;
    case 'lockGear':{
      const err=G.toggleLock(s,id);
      if(err)notify(err);else detail(id);
      break;
    }
    case 'gearPlan':return gearPlan();
    case 'best':{
      if(modal==='gearPlan')close();
      const previous=s.equip.slice(),before=G.displayStats(s).power,k=G.equipAll(s);
      if(k)notify(loadoutMessage('已更换 '+k+' 件 · 战力 '+signedPower(G.displayStats(s).power-before)+forgeDrop(previous)));
      else notify(equipmentAdvice().blocked?'请先腾出行囊位置，再穿戴神装':'当前没有能提升战力的搭配');
      break;
    }
    case 'equip':{
      const previous=s.equip.slice(),err=G.equip(s,id);
      feedback(err,loadoutMessage('装备已穿戴'+forgeDrop(previous)));break;
    }
    case 'unequip':feedback(G.unequip(s,id),loadoutMessage('已卸下装备'));break;
    case 'detail':detail(id);break;
    case 'inheritPreview':inheritPreview(id);break;
    case 'inheritEquip':{
      if(modal!=='inheritPreview'||!el.open||!el.contains(target))break;
      const {item,old,reason}=G.inheritQuote(s,id);
      if(reason||item!==inheritOrder?.item||old!==inheritOrder?.old||JSON.stringify([item,old])!==inheritOrder.stamp){
        close();notify(reason||'装备已变化，请重新预览');break;
      }
      feedback(G.inheritEquip(s,id),loadoutMessage('已继承并穿戴'));break;
    }
    case 'forgeTraits':forgeTraits(id);break;
    case 'pickTrait':
    case 'applyTrait':{
      if(modal!=='forgeTraits'||!el.open||!el.contains(target)||!traitOrder)break;
      const {g,pick,cost,from,mark}=traitOrder;
      if(G.gearById(s,g.id)!==g||X.attunePrices[g.q]!==cost||g.mark!==mark||g.attune!==from){
        close();notify('装备已变化，请重新选择');break;
      }
      if(a==='pickTrait'){forgeTraits(g.id,id);break}
      if(g.id!==id||pick==null)break;
      const q=X.attuneQuote(s,g,pick);
      if(q.reason){notify(q.reason);break}
      traitOrder=null;
      const msg=X.gearAction(s,g,'attune',pick);
      G.clampLife(s);detail(g.id);notify(loadoutMessage(msg));
      FX?.journey('gearFeedback',pick,{kind:pick===3?'clear':'attune'});break;
    }
    case 'forge':{
      if(modal!=='item'||!el.open||!el.contains(target))break;
      const g=G.gearById(s,id);
      if(!g){close();notify('未找到装备');break}
      const q=G.Temper.quote(s,g),before=s.stones,ore=s.paths.iron;
      if(q.max){notify(q.reason);break}
      const oldName=G.itemName(g),oldPower=G.displayStats(s).power,oldValue=G.boost(s,g),err=G.forgeItem(s,id);
      if(err&&s.stones===before){notify(err);break}
      const fee='消耗 '+n(before-s.stones)+' 灵石、'+n(ore-s.paths.iron)+' 玄铁';
      const offset=el.scrollTop;
      detail(id);el.scrollTop=offset;
      // A visual interruption must never leave a pending roll.
      save();
      forgeNotice({oldName,slot:g.slot,gain:G.displayStats(s).power-oldPower,success:!err,picture:gearIcon(g),name:G.itemName(g),level:g.forge,pity:q.fails===G.forgePity,
        attempt:q.target,misses:q.fails+1,stat:G.props[g.slot],oldValue,newValue:G.boost(s,g),
        seal:!err&&q.nextMark>q.mark?G.Temper.marks[q.nextMark].mark:'',
        caption:err?(g.forge<q.target-1?'降至':'保留')+' +'+g.forge+' · '+fee:fee});
      break;
    }
    case 'cores':coreInventory(id===1);break;
    case 'recycle':showRecycle();break;
    case 'oneRecycle':confirmOneRecycle(id);break;
    case 'recycleRule':{
      if(!validRecycleAction(target)||!recycleOrder.quote||!recycleFlags[id])break;
      const {rules}=recycleOrder.quote,[key]=recycleFlags[id];
      showRecycle({...rules,[key]:!rules[key]});
      el.querySelector('[data-a="recycleRule"][data-id="'+id+'"]').focus?.({preventScroll:true});
      break;
    }
    case 'saveRecycleRules':
      if(!validRecycleAction(target)||!recycleOrder.quote)break;
      s.recycleRules=recycleOrder.quote.rules;
      close();notify('已保存分解设置，未分解装备');break;
    case 'confirmRecycle':{
      if(!validRecycleAction(target))break;
      const {quote,item,stamp}=recycleOrder;
      let income;
      if(quote){
        if(id!==0)break;
        income=G.confirmRecycle(s,quote);
        if(income===null){
          showRecycle(quote.rules);notify('装备已变化，请核对新清单');break;
        }
      }else{
        if(item.id!==id||!s.bag.includes(item)||JSON.stringify(item)!==stamp||item.locked||G.Plans.kept(s,item)){
          close();notify('装备已变化，请重新选择');break;
        }
        income=G.recycle(s,[id],id);
      }
      if(income)FX?.reward('recycle');
      close();
      notify(income?'分解获得 '+income+' 灵石':'已入战帖炉，满炉后结算灵石');
      break;
    }
  }
}


function impact(ev,before){
  if(!(ev?.damage||ev?.blocked||ev?.inferno)||view!=='zones'||el.open)return;
  const scene=$('sheet').querySelector('.arena,.outcome .summary');
  FX?.combat(scene,ev,G.divineCount(s)>before);
}
function announce(from){
  if(s.lv<=from)return;
  if(el.open)return;
  const str='突破至'+G.rank(s.lv);
  let unlock='';
  if(from<9&&s.lv>=9)unlock='筑基成功 · 解锁第三格主动功法与世界首领，灵宠可升至 '+R.limit(9).pet+' 级';
  else if(from<5&&s.lv>=5)unlock=s.clears[0]?'寒月洞已开启':'通关青竹林后可进寒月洞';
  else if(from<4&&s.lv>=4)unlock=s.sect<0?'拜师后可学第二门功法':'可研习'+G.schoolArts[s.sect][1].name;
  if(view==='home'&&(!FX||s.reduced))float(str,'breakthrough');
  if(unlock||view!=='home')notify((view==='home'?'':str+(unlock?' · ':''))+unlock,unlock?'milestoneNotice':'');
}
function announceGod(before){
  if(G.divineCount(s)<=before)return;
  const it=s.vault[s.vault.length-1];
  if(!it)return;FX?.reward('divine',it);
  const duplicate=[...s.equip,...s.vault].some(g=>g!==it&&G.relicInfo(g)===G.relicInfo(it));
  notify((duplicate?'再获神装 · ':'初获神装 · ')+G.itemName(it)+'已收入神藏','mythNotice');
}
function announceFestival(previous){
  const added=(s.caravan?.stars||0)&~previous;
  if(!added||document.hidden)return;
  const i=G.schools.findIndex((_,j)=>added&(1<<j));
  if(i>=0)notify('盛会已开，可在五宗经营回顾。','mythNotice sectNotice','三关鼎盛 · '+G.schools[i].name,4100);
}
function update(offline=away){
  if(paused||replayQueue.length)return;
  const pre=FX&&s.lv>=72&&s.lv<G.MAX?FX.before():{lv:s.lv};
  const routeBefore=s.run,old=s.lv,was=!!s.run,gear=s.uid,boss=sum(s.clears),loot=sum(s.pills),minute=s.paths.minutes;
  const crafting=view==='pills'||(view==='journey'&&J.inForge());
  const kills=s.kills,artifact=s.paths.artifact,hadEnough=R.enough(s),queued=s.queuedPills;
  const artState=view==='journey'?J.artStatus():null;
  const letter=s.wild?.active?.phase;
  const clock=s.clock,elapsed=s.run?.elapsed,iron=s.paths.iron,crystals=s.stones,oldHint=gearHint,order=s.caravan?.active,stars=s.caravan?.stars||0;
  // Only a foreground hourly tick can produce a live training effect. Never
  // replay a backlog of level-ups on login, during a fight or over a dialog.
  const now=Date.now(),b=s.bonds;
  const training=Y&&b?.party.length&&!offline&&!document.hidden&&!el.open&&!b.raid&&
    (view==='home'||view==='travel'||view==='bonds')&&b.elapsed+now-clock>=G.Bonds.timeSlice
    ? b.party.map(i=>[i,b.people[i].lv]):null;
  const beforeTrip=s.duo?.travel?.seq||0;
  const gods=G.divineCount(s),ev=advanceClock(offline,now);
  if(replayQueue.length)return;
  // Compute every clock boundary, repaint only after a full beat or visible change.
  if(view==='bonds')Y?.pulse();
  const beat=was&&elapsed+(s.clock-clock)*G.battleSpeed(s,offline)>=G.turnMs;
  const second=Math.floor(s.clock/1000)!==Math.floor(clock/1000);
  if(offline||beat||second||s.lv!==old||minute!==s.paths.minutes||was!==!!s.run||ev)drawHUD();
  const craftChange=crafting&&(kills!==s.kills||artifact!==s.paths.artifact||hadEnough!==R.enough(s));
  const newDay=(view==='journey'||view==='atlas'||view==='sect')&&G.Bonds.today(clock)!==G.Bonds.today(s.clock);
  const stoneUpdate=view==='journey'&&J.atStone?.()&&(crystals!==s.stones||offline);
  const newGear=view==='bag'&&oldHint!==gearHint;
  if(modal==='gearPlan'&&oldHint!==gearHint){
    if(canUpgrade())gearPlan();else close();
  }
  const metAlongWay=beforeTrip!==(s.duo?.travel?.seq||0);
  if(metAlongWay&&!gateFilm&&!offline&&!ev?.offline&&!document.hidden&&!el.open&&view!=='bonds'){
    const notes=G.TravelLog.events(s).filter(e=>e.seq>beforeTrip);
    const film=notes.find(e=>e.serial&&e.kind!=='voyage')||notes.find(e=>e.serial);
    if(film&&view==='zones'&&G.isDungeon(s.run)&&!s.reduced&&!FX?.fxPrefs?.().reduced&&now-clock<5000){
      save();
      Y?.handle('onRoad',film.serial);
    }else if(notes.length){
      const note=notes[0];
      notify(G.TravelStories.describe(note).title+(note.kind==='spring'?' · 静修 +10%（10 分钟）':' · 已记入历练战报'));
    }
  }
  const routeChanged=syncRoute(routeBefore);
  if(stoneUpdate||routeChanged||metAlongWay||(order&&!s.caravan?.active)||letter!==s.wild?.active?.phase||newGear||newDay||queued!==s.queuedPills||craftChange||(artState!==null&&artState!==J.artStatus())||(view==='zones'&&(beat||was&&second&&s.lv<12))||minute!==s.paths.minutes||s.lv!==old||s.uid!==gear||sum(s.clears)!==boss||sum(s.pills)!==loot||was!==!!s.run){
    // Only the turn being shown gets a cue. Reopening a fight or catching up must not replay it.
    drawSheet(false,!offline&&!document.hidden&&!el.open?ev?.inferno:null);
  }
  if(view==='travel'&&s.run&&(beat||second))updateTravelStep();
  if(view==='journey')put('harvestClock',duration(X.harvestIn(s.paths)));
  if(view==='pills')dan.tick();
  if(modal==='forgeTraits'&&iron!==s.paths.iron)traitStock();
  if(modal==='item'&&(iron!==s.paths.iron||crystals!==s.stones)&&$('forgeStock')){
    const g=G.gearById(s,Number(el.querySelector('.gearForge')?.dataset.id));
    if(g)html('forgeStock',forgeStock(G.Temper.quote(s,g)));
  }
  if((modal==='cores'||modal==='legend')&&(boss!==sum(s.clears)||gods!==G.divineCount(s))){
    const offset=el.scrollTop;
    if(modal==='legend')relicGuide();else coreInventory();
    el.scrollTop=offset;
  }
  if(modal==='task'&&(s.lv!==old||was!==!!s.run||boss!==sum(s.clears)||queued!==s.queuedPills||
    minute!==s.paths.minutes||gear!==s.uid||second)){
    drawTask();
  }
  if(modal==='realms')drawRealms();
  if(modal==='gateOutcome')gateUI.tickResult();
  if(modal==='road')drawRoad();
  if(modal==='rates')drawRates();
  if(ev?.offline&&!el.open&&!gateFilm)offReport(ev);else if(!gateFilm&&!offline&&!document.hidden){FX?.advance(pre);announce(old);impact(ev,gods)}
  if(was&&!s.run&&view!=='zones'&&!el.open)notify((s.result?.vow?'问道试炼':s.result?.tower?'通天塔':s.result?.trial?'破境试炼':'秘境历练')+'结束，可查看战果');
  if(!offline&&!ev?.offline)announceGod(gods);
  if(training&&!gateFilm&&!ev?.offline&&s.lv===old&&!el.open&&!$('toast').classList.contains('show')){
    const advanced=training.filter(([i,lv])=>b.people[i].lv>lv);
    if(advanced.length){
      const [i,lv]=advanced[0];
      Y?.showAllyBreakthrough(i,lv,b.people[i].lv,advanced.length===1?'修行有成':'共 '+advanced.length+' 人突破');
    }
  }
  if(order&&!s.caravan?.active)announceFestival(stars);
  if(routeChanged||(order&&!s.caravan?.active)||Date.now()-tx>=3000||was!==!!s.run||s.uid!==gear||boss!==sum(s.clears)||s.lv!==old){tx=Date.now();save()}
}
// Time, loot and lifecycle checkpoints live in update/save. Only pure UI commands
// may omit the second write. New actions are persistent by default.
const browse=new Set(('jade-Open jade-Back jade-Focus jade-Ask jade-Titles jade-Play atlas atlasRetry atlasResume recycle recycleRule oneRecycle home zones allRoutes travel adventure party journey bag spells pills sect close guide guideIndex task taskTab taskList taskBack settings navMode releaseNotes supportAuthor loadReport profile aptInfo refine fateCancel realms road rates fx-forgeWin fx-forgeFail fx-forgeReady fx-forgeFull '+
  'gatePills gateReplay breakthrough gateBrewAsk heartToggle heartPreview pillTab battleDoses askCraft x-askBrew forgeTraits pickTrait inheritPreview x-exchange x-donate x-orderSize x-stoneFee filter collection plans cores zone bagPage detail gearPlan vault relicGuide relicJump mode import export raw-main raw-back new-save '+
  'sealPick sealPickAgain fx-elements fx-artReplay fx-artSection fx-artPick '+
  'y-gallery y-enlarge y-browse y-whispers y-whisper y-whisperReply y-heart y-heartEnter y-heartChoice y-heartAgain y-read y-extra y-archive y-tab y-close y-intro y-introReply '+
  'y-compareDrill y-probeAlly y-probePlan y-probeMode y-filter y-choose y-shop y-links y-hero y-fast y-report y-worldList y-pickWorld y-rewardList y-focusMember y-swapMember y-starView y-starRewards y-starBook').split(' '));
// A second tap can land on a newly drawn choice, or spend another egg.
let lastChoiceTap;
function duplicateChoiceTap(evt){
  if(!evt.detail)return false;
  if(lastChoiceTap&&evt.timeStamp-lastChoiceTap.time<300&&Math.hypot(evt.clientX-lastChoiceTap.x,evt.clientY-lastChoiceTap.y)<22)return true;
  lastChoiceTap={time:evt.timeStamp,x:evt.clientX,y:evt.clientY};
  return false;
}
document.addEventListener('click',evt=>{
  if(gateFilm||FX?.forging?.()||dan?.suppress(evt)||replayQueue.length)return;
  if(evt.target===el){const r=el.getBoundingClientRect();if(evt.clientX<r.left||evt.clientX>r.right||evt.clientY<r.top||evt.clientY>r.bottom){FX?.cancelCue?.();close()}return}
  const origin=view==='atlas'&&evt.target===atlasHost?evt.composedPath()[0]:evt.target;
  const b=origin.closest?.('button[data-a]');if(!b||b.disabled)return;
  if(blocked&&!el.contains(b))return;
  if(b.dataset.a.startsWith('fate')&&duplicateFateTap(evt,b.dataset.a))return;
  if(['breakthrough','gateDirect','gateDose','gateBrewAsk','gateBrew','forge','inheritPreview','inheritEquip','forgeTraits','pickTrait','applyTrait','jade-Ask','jade-Buy','jade-Show','x-stoneBuy','x-stoneCut','x-stoneCover','x-stoneSell','x-stoneSkip','x-petWash','x-petAgain','x-adopt','x-discardRare','x-compare'].includes(b.dataset.a)&&duplicateChoiceTap(evt))return;
  if(b.dataset.a==='resume'){location.reload();return}
  if(b.dataset.a==='lines'){window.YunLines?.open();return}
  if(b.dataset.a==='installApp'){window.YunInstall?.open();return}
  if(paused)return;
  if(mounting){
    if(modal!=='roles'||!el.contains(b))return;
    if(b.dataset.a==='pickRole')choosePortrait(b.dataset.id);
    else if(b.dataset.a==='reroll')rerollFate();
    else if(!pendingAction){
      pendingAction=b;notify('正在准备洞府…');
      if(b.dataset.a==='confirmRole')document.body.dataset.hero=previewSex=roleChoice;
    }
    return;
  }
  update();if(replayQueue.length||b.disabled)return;
  if(b.closest('#nav')||view==='atlas'&&b.closest('.panelTitle'))atlasTrail=null;
  else if(view==='atlas'&&evt.target===atlasHost&&atlas&&!['atlasRetry','guide'].includes(b.dataset.a))
    atlasTrail={role:s,state:atlas.snapshot()};
  const shipment=s.caravan?.active,stars=s.caravan?.stars||0;
  const from=s.lv,gods=G.divineCount(s),pre=FX?.before(b.dataset.a);act(b.dataset.a,Number(b.dataset.id),b);
  if(b.dataset.a==='x-huntForge'||b.dataset.a==='y-claimStar'||b.dataset.a.startsWith('wild-'))announceGod(gods);
  // The gate has committed and owns its one result dialog, including the no-motion path.
  if(['gateDirect','gateDose','gateReplay'].includes(b.dataset.a))return;
  if(b.dataset.a!=='acceptImport'){FX?.advance(pre);announce(from)}
  if(!browse.has(b.dataset.a)&&!b.dataset.a.startsWith('player-')){drawHUD();drawSheet();save()}
  else if(['filter','bagPage','y-filter','y-tab','y-fast','x-stoneFee'].includes(b.dataset.a))drawSheet();
  if((shipment&&!s.caravan?.active||b.dataset.a==='join')&&b.dataset.a!=='acceptImport')announceFestival(stars);
  FX?.click(b.dataset.a,pre);
});
el.addEventListener('cancel',evt=>{
  FX?.cancelCue?.();
  if(blocked){evt.preventDefault();recovery();return}
  if(!s.sex&&(modal==='cloud'||modal==='import')){evt.preventDefault();showRoles();return}
  if(paused||(!s.sex&&modal==='roles'))evt.preventDefault();
  else clearModal();
});
document.addEventListener('keydown',e=>{
  if(replayQueue.length)return;
  if($('rite')?.open)return;
  if(view==='atlas'&&atlas?.finding())return;
  if(e.key==='Escape'&&!el.open&&view!=='home')openView('home');
  if(e.repeat&&(e.key==='Enter'||e.key===' ')&&(['gateConfirm','gateOutcome','gateBrewConfirm','fateChoice','fateRoll'].includes(modal))){e.preventDefault();return}
  if(e.key==='Enter'&&modal==='rename')el.querySelector('[data-a=renameOK]').click();
  if(e.key==='Enter'&&e.target.id==='heroName'&&modal==='roles')el.querySelector('[data-a=confirmRole]').click();
});
function suspend(){
  if(paused)return;paused=true;cancelGate();dan?.cancel();abortReplay?.();FX?.pause();
  popup('存档已在其他页面打开','<p>此页面已暂停，避免覆盖另一页的修行进度。</p><div class="actions">'+btn('resume','读取最新进度','btn primary')+'</div>');
  el.querySelector('.cross').hidden=true;
}
window.addEventListener('storage',e=>{
  if(e.key!==KEY||!e.newValue)return;
  if(e.timeStamp>0&&e.timeStamp<saveReadStarted)return;
  suspend();
});
document.addEventListener('visibilitychange',()=>{
  const offline=away;
  away=document.hidden;
  if(away)finishSeal?.();
  if(view==='journey'&&J?.atStone?.()){
    if(away){J.leaveStone(false);drawSheet()}
    else J.paintStone();
  }
  if(mounting)return;
  if(replayQueue.length){replayQueue.push({now:Date.now(),offline});return}
  update(offline);save();
});
window.addEventListener('pagehide',()=>{if(!mounting&&!paused&&!replayQueue.length&&!document.hidden){advanceClock();save()}});
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()});
const recovered=lost;
if(!testing&&window.location?.protocol!=='file:'){
  cloud=window.YunCloud?.create({G,key:KEY,read:()=>s,popup,btn,safe,notify,
    ready:()=>!mounting&&!paused&&!replayQueue.length,
    canSave:()=>!blocked&&!paused&&storageOK&&!lost,
    paint(label,description,warn){
      const badge=$('onlineState');
      badge.hidden=false;badge.textContent=label;badge.title=description;
      badge.dataset.state=warn?'提醒':label;
      if(modal==='settings'){
        const control=el.querySelector('[data-a="cloud-open"]');
        if(control)control.textContent=description;
      }
    },
    visible:()=>modal==='cloud'&&el.open&&!paused,
    apply(copy){
      cancelGate();
      blocked=false;s=copy;gearHint=null;pending=null;storedAt=Date.now();lost=false;
      close();const report=resumeClock();
      openView('home');save();
      if(report?.offline)offReport(report);
      else if(!replayQueue.length)notify('进度已恢复');
    }
  });
}
function encounter(){
  if(!Y||!s.bonds||blocked||paused||replayQueue.length||document.hidden||el.open||$('rite')?.open)return;
  if(s.bonds.bambooPending){Y.bamboo();delete s.bonds.bambooPending;save();return}
  Y.showArrival();
}
function primeHome(){
  // The starting route is shared by either choice. Its map and shortcut
  // share the same image URL. Avoid competing for bandwidth on weak networks.
  const folder=document.documentElement?.dataset.sheets;
  if(!folder||testing||!window.YunScenery?.canPrefetch())return;
  const badge=new Image();
  badge.fetchPriority='low';
  badge.src='art/'+folder+'/route-0.webp';
  // Let a quick switch to the other portrait win before requesting the vista.
  setTimeout(()=>{
    if(!paused&&window.YunScenery?.canPrefetch()&&!s.sex&&modal==='roles'&&!previewSex)
      document.body.dataset.hero=previewSex=roleChoice;
  },650);
}
function begin(){
  if(paused)return;
  if(staged&&(!window.YunGateUI||!window.YunAlchemy||!window.YunJourney||!window.YunFriends||!window.YunPresentation||
    !window.YunSound||!document.querySelector('link[data-skin]')?.sheet)){
    if(el.open)el.close();
    delete document.body.dataset.hero;
    window.YunArrival?.stop();
    $('arrivalTitle').textContent='资源载入失败';
    $('arrival').querySelector('button').style.animation='none';
    return;
  }
  const editing=modal==='roles'&&el.open;
  boot?.mark('client');
  const onLoad=resumeClock();
  mountViews();mounting=false;
  delete document.body.dataset.starting;
  if(testing)window.YunTrial?.start(origin);
  openView(testing&&s.run?'zones':'home');FX?.start();save();
  const warning=!storageOK?'无法使用浏览器存储，请在设置中导出存档。':recovered?'上次存档损坏，已尝试载入备份。':'';
  if(blocked)recovery();
  else if(!s.sex){
    if(!editing)showRoles();
    if(staged&&!pendingAction&&!lost)primeHome();
    if(warning)el.querySelector('.hint').append(' '+warning);
  }else if(warning)popup('存档提示','<p>'+warning+'</p>'+btn('close','确定','btn'));
  else if(onLoad?.offline)offReport(onLoad);
  // A rotated backup may predate the last successful cloud revision.
  if(recovered&&!blocked)cloud?.unlink();
  cloud?.start();
  window.YunArrival?.started();
  if(!replayQueue.length)boot?.mark('interactive');
  encounter();
  if(!testing&&window.YunReleaseReminder){
    window.addEventListener('load',()=>window.YunReleaseReminder({
      version:document.documentElement.dataset.version,onChange:releaseChanged
    }),{once:true});
  }
  setInterval(()=>{if(!document.hidden){update();encounter();remindRelease()}},180);
  if(pendingAction?.isConnected&&editing&&!blocked){
    $('insideNote').className='notice';
    pendingAction.click();
  }
  pendingAction=null;
}
if(staged){
  if(!s.sex&&!blocked&&!lost&&!testing){
    document.body.dataset.starting='yes';
    document.body.dataset.hero='pending';
    showRoles();
    window.YunArrival?.editor(el);
  }
  document.addEventListener('DOMContentLoaded',begin,{once:true});
}else begin();
})();
