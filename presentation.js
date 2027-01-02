/* Presentation dispatch. Device preferences have their own key and cannot
 * invalidate a character save. Previews never start or step an encounter. */
(function(root){
'use strict';
const trial=typeof document!=='undefined'&&document.documentElement?.dataset.edition==='pixi';
const standardPrefs='yunxiu.senses.v12',prefs=trial?'yunxiu.pixi.senses.v1':standardPrefs;
const defaults={driver:'pixi',portraits:false,dots:true,music:47,dungeonMusic:40,ambient:30,battle:56,ui:58,ding:68,weather:'auto',quality:1,fps:30,shake:true,eco:false,preset:-1,autoEco:true,sleep:true,skip:true};
const mixer=[['music','背景音乐'],['dungeonMusic','秘境配乐'],['ambient','环境声'],['battle','战斗音效'],['ui','操作音效'],['ding','升级领奖']];
const choices={driver:['pixi','native'],weather:['auto','clear','mist','rain','snow'],quality:[0,1,2],preset:[-1,0,1,2,3],fps:[30,60]};
function settings(raw){
  const result={...defaults};
  for(const [k,v] of Object.entries(defaults)){
    const x=raw?.[k];
    if(choices[k]){if(choices[k].includes(x))result[k]=x}
    else if(typeof v==='boolean'){if(typeof x==='boolean')result[k]=x}
    else if(Number.isInteger(x)&&x>=0&&x<=100)result[k]=x;
  }
  if(result.portraits)result.dots=false;
  // Keep the old device's choices when upgrading an existing V12 profile.
  if(raw&&raw.preset===undefined&&(raw.quality!==undefined||raw.eco===true))
    result.preset=result.eco?0:result.quality+1;
  if(raw&&raw.ding===undefined&&raw.ui===0)result.ding=0;
  if(!raw)result.fps=60;
  return result;
}
function create({get,btn,icon,gearIcon,pet,popup,notify,forgeNotice,toggle,close,G}){
  const $=id=>document.getElementById(id),audio=root.YunSound.create();
  const samples=root.YunSound.cues;
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  let o=settings();try{
    const raw=localStorage.getItem(prefs)??(trial?localStorage.getItem(standardPrefs):null);
    o=settings(JSON.parse(raw));
  }catch{}
  if(!trial&&o.driver==='native')root.YunBattle?.select(o.driver);
  const device=root.YunRuntime.createQuality(navigator,()=>performance.now());
  let lastProfile,combined;
  function effective(){
    const current=device.current(root.YunBattle?.scenes?.current()?.bench&&o.autoEco?{...o,autoEco:false}:o);
    if(lastProfile!==current){lastProfile=current;combined={...o,...current}}
    return combined;
  }
  const read=()=>{
    const state=get();
    return {...state,settings:effective(),reduced:state.state.reduced||motion.matches};
  };
  const rites=root.YunRites.create({read,sound:audio,icon,pet});
  const fxPrefs=()=>{const {reduced,settings}=read();return {...settings,reduced}};
  const cancelCue=()=>rites.cancelCue?.();
  const pause=()=>{cancelCue();audio.pause()};
  let scene,preview='',selectedSkill=1,selectedZone=0,lastWorld=null,lastBoss=null,lastPet='',lastArt='',lastMix='',timer,first=0;
  const speedOptions=()=>effective();
  const playback=[.5,1,3];
  let previewMob=G.zones[0].boss,pace=1;
  const panel=(title,content,id)=>popup(title,content,id);
  const face='<i class="summonLight" aria-hidden="true"></i>';
  function warm(zone,mob,routeChosen=false){
    const {state:s,paused}=get();
    if(paused||!s.sex||!root.YunScenery?.canPrefetch())return;
    root.YunScenery.warm(s.sex==='female',o.portraits,zone,mob,o.dots);
    if(routeChosen&&o.driver==='pixi')root.YunBattle?.prefetch?.();
  }
  // Presentation-only. One entrance per frozen battle loadout, even when
  // the player browses another panel and returns mid-encounter.
  const arrived=new WeakSet();
  function entrance(host,kit){
    if(!kit?.skin||arrived.has(kit)||!host)return;
    arrived.add(kit);
    const [name,chant]=G.X.skins[kit.artifact];
    const badge=document.createElement('span');
    badge.className='relicArrival';
    badge.setAttribute('aria-hidden','true');
    badge.innerHTML=root.YunRelicArt(kit.artifact,true)+'<span><b>'+name+'</b>'+chant+'</span>';
    host.append(badge);setTimeout(()=>badge.remove(),1700);
  }
  function mix(){
    const {state:s,view,modal,reduced,paused,settings:active,world,wall,duo}=read();
    const b=s.run,boss=!!b&&G.isBoss(b);
    if(modal!=='sound')preview='';
    const weather=root.YunScenery.weatherAt(o.weather,Date.now());
    const key=[reduced,active.idle,active.tier,active.fps,weather,view].join();
    if(key!==lastMix){
      lastMix=key;const d=document.body.dataset;
      d.motion=reduced?'off':active.eco?'eco':['low','medium','high'][active.quality];
      d.weather=weather;d.view=view;d.fps=active.fps;
      d.quality=active.name;d.idle=active.idle?'yes':'no';
    }
    if(modal==='graphics'){
      const estimate=$('deviceAdvice'),text='设备建议 · '+active.recommended;
      if(estimate&&estimate.textContent!==text)estimate.textContent=text;
      const info=$('qualityStatus'),status=summary(active);
      if(info&&info.textContent!==status)info.textContent=status;
    }
    const title=modal==='showcase';
    const model=title?{...s,run:{z:selectedZone}}:s;
    const raid=!title&&world;
    audio.sync({state:model,view:title?'zones':raid?'world':duo?'duo':wall?'wall':view,modal,showcase:title,boss:!title&&boss,weather,settings:active,paused,preview,cinema:rites.active()});
    if(view==='bonds'&&!modal&&!paused&&!reduced&&!active.eco&&!document.hidden){
      const raid=s.bonds?.raid;
      if(raid&&!raid.status&&!raid.turn)entrance($('allianceStage'),raid.magic?.kit);
    }
    if(raid!==lastWorld){
      lastWorld=raid;
      if(raid&&!raid.turn&&!paused&&!s.quiet&&!document.hidden)audio.hit('roar','battle',.65,0,1.5);
    }
    const id=audio.info();
    if(modal==='roles'&&$('introSound'))$('introSound').textContent=!s.quiet&&id.state==='running'?'关闭声音':'聆听入山曲';
    if(modal==='sound'){
      const status=$('soundStatus'),curr=root.YunSound.scenes[id.playing];
      const msg=id.miss?'当前设备未启用声音':s.quiet?'已静音':!o.music?'背景音乐已关闭':id.dungeonMuted?'秘境配乐已关闭':curr?curr.name+' · '+curr.title+(id.reduceMix?' · 轻听':''):'点击曲目试听';
      if(status&&status.textContent!==msg)status.textContent=msg;
    }
    if(view==='home'){
      const a=s.paths.artifact,p=s.paths.companion;
      const k=p+':'+(s.paths.pets[p]?.evo||false);
      if(lastPet!==k){
        lastPet=k;$('spiritPet').hidden=p<0;$('spiritPet').innerHTML=p<0?'':pet(p);
      }
      const skin=s.paths.relicBook?.skins[a],artKey=a+':'+!!skin;
      if(lastArt!==artKey){
        lastArt=artKey;$('spiritArt').hidden=a<0;$('spiritArt').innerHTML=a<0?'':root.YunRelicArt(a,skin);
      }
    }
  }
  // Called after the encounter DOM is installed, including a fresh boss
  // on an auto-repeat route. A HUD draw can still refer to the old room.
  function encounter(){
    const {state:s,view,modal,reduced,paused,settings}=read(),b=s.run;
    if(view==='zones'&&b?.fighter?.kit.skin&&!b.round&&!modal&&!paused&&!reduced&&!settings.eco&&!document.hidden)
      entrance($('liveArena'),b.fighter.kit);
    if(!b||!G.isBoss(b)||view!=='zones'){lastBoss=null;return}
    if(modal||!document.querySelector('#sheet .arena'))return;
    if(lastBoss!==b&&!b.between&&b.turn===0&&!document.hidden&&!paused){
      lastBoss=b;
      if(!reduced){
        const arena=document.querySelector('#sheet .arena');
        const label=arena?.querySelector('.foeIntro');
        if(label){
          label.hidden=false;label.textContent='首领现身 · '+G.beasts[G.foe(b).id];
          arena.classList.add('enterBoss');
        }
      }
      audio.hit('roar','battle',.78,0,2);
    }
  }
  function store(){lastProfile=null;try{localStorage.setItem(prefs,JSON.stringify(o))}catch{notify('此浏览器无法记住影音偏好')}mix()}
  function start(){
    scene=root.YunScenery.start(read,device.sample);
    const wake=()=>{
      const asleep=document.body.dataset.idle==='yes';
      device.input();if(asleep)mix();
    };
    for(const event of ['pointerdown','keydown','wheel','touchstart','input'])
      document.addEventListener(event,wake,{capture:true,passive:true});
    const activate=e=>{
      const {state,paused}=get();
      if(!paused&&e.target?.id!=='introSound')audio.interact(state.quiet);
    };
    document.addEventListener('pointerdown',activate,{passive:true});
    document.addEventListener('keydown',activate);
    document.addEventListener('change',e=>{
      if(e.target.id!=='sparringPartner'||get().modal!=='showcase')return;
      const mob=Number(e.target.value);
      if(G.zones[selectedZone].mobs.includes(mob)){previewMob=mob;showcase()}
    });
    document.addEventListener('input',e=>{
      const k=e.target.dataset.volume;
      if(!mixer.some(([name])=>name===k))return;
      o[k]=Number(e.target.value);$('val-'+k).textContent=o[k]+'%';store();
      if(k==='ding')audio.hit('gold','ding',.77,0,.27);
      if(k==='ui'||k==='battle')audio.hit(k==='ui'?'tap':'strike',k,.67,0,.2);
    });
    document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else{wake();mix()}});
    root.addEventListener('pagehide',pause);
    mix();
  }
  function soundPanel(){
    const s=get().state;
    panel('松风听音',`<div class="avBanner"><b id="soundStatus">随境而奏</b>${toggle('audio',s.quiet?'静音':'有声',!s.quiet)}</div>
      <div class="avLabel"><strong>提示音试听</strong></div>
      <div class="dingSamples">${samples.map(([label,,pic],i)=>btn('fx-ding',icon(pic)+label,'',i)).join('')}</div>
      <div class="forgeSamples">${btn('fx-forgeWin','预演强化成功','')}${btn('fx-forgeFail','预演强化失败','')}
        ${btn('fx-forgeReady','预演下次必成','')}${btn('fx-forgeFull','预演道纹突破','')}</div>
      <div class="mixer">${mixer.map(([k,v])=>`<label>${v}<input aria-label="${v}" type="range" min="0" max="100" value="${o[k]}" data-volume="${k}"><output id="val-${k}">${o[k]}%</output></label>`).join('')}</div>
      <p class="jNote">秘境配乐只调节秘境探索和秘境首领。世界首领跟随背景音乐音量，招式与合击跟随战斗音效音量。</p>
      <div class="rule"><span>10 分钟无操作后降低音量</span>${toggle('fx-sleep',o.sleep?'开':'关',o.sleep)}</div>
      <div class="avLabel"><strong>曲目试听</strong>${btn('fx-source','随场景切换','link')}</div>
      <div class="tracks">${Object.values(root.YunSound.scenes).map(({name,title},i)=>btn('fx-track',`<b>${name}</b><small>${title}</small>`,Object.keys(root.YunSound.scenes)[i]===preview?'selected':'',i)).join('')}</div>
      <p class="jNote">据 J. A. Van Aalst《Chinese Music》（1884 年版，第 19、27 至 30、44 页）选段改编。琴、筝、箫、扬琴、弦乐与鼓在本机合奏。离开此页将恢复场景音乐。</p>
      <div class="actions">${btn('settings','返回设置','btn primary')}</div>`,'sound');
    mix();
  }
  function summary(active){
    if(motion.matches||get().state.reduced)return '已减少动态效果';
    return (active.idle?'挂机省电':(o.preset===-1?'自动 · ':'')+active.name)+'　'+active.fps+' 帧上限';
  }
  function battleLook(){
    const mode=o.dots?2:o.portraits?1:0;
    const hint=['全身动作 · 原画招式','头像特写 · 保留技能特效','点阵人物 · 山水原景'][mode];
    return '<div class="avLabel"><strong>战斗形象</strong><small>'+hint+'</small></div>'+
      '<div class="avSelect battleLook" role="group" aria-label="战斗形象">'+['全身动作','圆形头像','精致点阵'].map((name,i)=>
        '<button data-a="fx-look" data-id="'+i+'" aria-pressed="'+(mode===i)+'" class="'+(mode===i?'selected':'')+'">'+name+'</button>').join('')+'</div>';
  }
  function options(){
    const s=get().state;
    const selector=(k,labels)=>`<div class="avSelect">${labels.map((v,i)=>btn('fx-'+k,v,o[k]===choices[k][i]?'selected':'',i)).join('')}</div>`;
    const switcher=(k,text)=>`<div class="rule"><span>${text}</span>${toggle('fx-'+k,o[k]?'开':'关',o[k])}</div>`;
    const modes=['自动','省电','流畅','高清','极致'];
    const status=effective();
    const link=trial?btn('trial-report','查看试玩报告','labLink'):document.documentElement.dataset.lab==='on'?
      '<a class="labLink" href="./lab/index.html">测试本机战斗帧率 ›</a>':'';
    panel('画质与省电',`<div class="qualityLine"><strong id="qualityStatus">${summary(status)}</strong><small id="deviceAdvice">设备建议 · ${status.recommended}</small></div>
      <div class="avSelect profiles">${modes.map((name,i)=>`<button data-a="fx-preset" data-id="${i}" aria-pressed="${o.preset===i-1}" class="${o.preset===i-1?'selected':''}">${name}</button>`).join('')}</div>
      ${root.YunBattle?.profile?'<div class="avLabel"><strong>战斗实测</strong>'+btn('y-report','五人试阵与报告 ›','labLink')+'</div>':''}
      <p class="jNote">省电 15 帧，流畅 30 帧，高清与极致最高 60 帧。高分屏可选极致，看清更多衣纹细节。自动模式会在持续掉帧时降低画质。</p>
      ${battleLook()}
      ${!trial&&root.YunBattle?`<div class="avLabel"><strong>战斗渲染</strong><small id="battleDriver">${root.YunBattle.status()}</small></div>
      <div class="avSelect drivers">${['PixiJS','Canvas'].map((name,i)=>btn('fx-engine',name,root.YunBattle.active()===(i?'native':'pixi')?'selected':'',i)).join('')}</div>`:''}
      ${switcher('autoEco','5 分钟无操作自动省电')}
      <div class="rule"><span>动态效果</span>${toggle('reduce',s.reduced?'关':'开',!s.reduced)}</div>
      ${o.preset===-1||o.preset>=2?`<div class="avLabel"><strong>最高帧率</strong>${selector('fps',['30 帧','60 帧'])}</div>`:''}
      <div class="avLabel"><strong>洞府天气</strong></div>${selector('weather',['随时辰','晴','雾','雨','雪'])}
      ${switcher('shake','高清以上 · 战斗震屏与装备强化轻震') }${switcher('skip','自动简化重复演出')}
      <p class="jNote">${motion.matches?'当前设备偏好减少动态效果，已采用静态显示。':''}触碰屏幕即可退出自动省电。画质不影响连战倍速和收益。切到后台后，秘境按 1 倍速结算。</p>${link}
      <div class="actions">${btn('settings','返回设置')}${btn('home','查看洞府','btn primary')}</div>`,'graphics');
  }
  function gallery(){
    const s=get().state;
    panel('九境观想',`<div class="avBanner"><b>破境回顾</b><span>${G.rank(s.lv)}</span></div>
      <div class="tracks ritesList">${root.YunRites.names.map((name,i)=>btn('fx-rite',`<b>${name.split(' · ')[0]}</b><small>${name.split(' · ')[1]} · ${s.lv>=Math.min(80,(i+1)*9)?'回顾':'预演'}</small>`,'',i)).join('')}</div>
      <p class="jNote">预演只展示画面与声音，不消耗材料，也不会改变修行进度。</p>
      <div class="actions">${btn('settings','返回设置')}${btn('fx-show','演武观景','btn primary')}</div>`,'gallery');
  }

  function arena(z){return `<canvas class="skyline" data-zone="${z}" aria-hidden="true"></canvas><span class="foeIntro" hidden></span>`}
  // Browse the same immutable relations and chain descriptions as the resolver.
  // The only state here is the selected card. Never advance a real encounter.
  let categories,section=0,choice=0;
  let book;
  function showArts(id){
    book??=root.YunElements.catalog(G);
    categories=book.groups;
    const link=G.resonance(get().state.active??[]);
    const start=book.get(id)||book.get(link?10*link.from+link.to:0);
    const z=G.zones[0];
    panel('五行合参 · 特效演示',`<div class="artGallery">
      <div class="arena previewArena boss" data-mob="${z.boss}" style="--color:${z.color}">${arena(z.i)}
        <div class="unit"><div class="rim">${face}</div><strong>我方</strong></div>
        <div class="unit enemy"><div class="rim">${face}</div><strong>${G.beasts[z.boss]}</strong></div>
      </div>
      <div class="avLabel"><strong id="artName"></strong>${btn('fx-artReplay','再演一次','btn primary smallbtn','',read().reduced)}</div>
      <p id="artText" aria-live="polite"></p>
      <div class="avSelect artKinds" role="group" aria-label="效果类型">
        ${['跨宗连招','同源','相生','相克'].map((v,i)=>btn('fx-artSection',v,'',i)).join('')}
      </div>
      <div class="artPicks" role="group" aria-label="选择效果"></div>
      <p class="jNote">${read().reduced?'动态效果已关闭。':'选择招式即可观看演示。'}不消耗资源，不影响出战功法。</p>
      <div class="actions">${btn('elements','返回五行合参')}${btn('close','完成','btn primary')}</div></div>`,'showcase');
    pickSection(start.section,start.index);
  }
  function pickSection(index,id=0){
    const list=document.querySelector('#popup .artPicks');
    if(!list||!categories?.[index])return;
    section=index;
    for(const b of document.querySelectorAll('#popup .artKinds button')){
      const active=+b.dataset.id===section;
      b.classList.toggle('selected',active);b.setAttribute('aria-pressed',active);
    }
    list.innerHTML=categories[section].map(({name,arts},i)=>{
      const split=arts.link?.kind==='same';
      return btn('fx-artPick',split?'<b>'+name.slice(0,2)+'</b>同源':name,split?'samePick':'',i);
    }).join('');
    playArt(id);
  }
  function playArt(id){
    const host=document.querySelector('#popup .artGallery .previewArena');
    const row=categories?.[section]?.[id];
    if(!host||!row||get().modal!=='showcase')return;
    choice=id;clearTimeout(timer);
    $('artName').textContent=row.title;$('artText').textContent=row.effect;
    document.querySelector('#popup .artGallery [data-a=elements]').dataset.id=row.id;
    for(const b of document.querySelectorAll('#popup .artPicks button')){
      const active=+b.dataset.id===choice;
      b.classList.toggle('selected',active);b.setAttribute('aria-pressed',active);
    }
    const mob=G.zones[0].boss,until=performance.now()+2400;
    function ready(){
      if(!host.isConnected||get().modal!=='showcase'||read().reduced)return;
      if(!root.YunScenery.ready(mob,get().state.sex==='female',false,o.portraits,o.dots)&&performance.now()<until){
        timer=setTimeout(ready,80);return;
      }
      root.YunFX.play(host,{event:{...row,skill:'普攻',previewing:true,artsOnly:true},...speedOptions(),shake:false});
    }
    ready();
  }
  function showcase(){
    const z=G.zones[selectedZone],sp=G.spells[selectedSkill];
    const choices=(items,k,j)=>items.map(x=>btn('fx-'+k,x.name,x.id===j?'selected':'',x.id)).join('');
    const map=G.zones.map((z,i)=>({id:i,name:z.name}));
    const groups=G.schools.map((v,i)=>({id:i,name:v.name}));
    const opponents=[...new Set(z.mobs)].map(m=>`<option value="${m}"${m===previewMob?' selected':''}>${G.beasts[m]}${m===z.boss?' · 首领':''}</option>`).join('');
    const rank=previewMob===z.boss?' boss':G.elite(z.i,z.mobs.indexOf(previewMob))?' elite':'';
    panel('演武观景',`<div class="arena previewArena${rank}" data-mob="${previewMob}" style="--color:${z.color}">${arena(z.i)}
      <div class="unit"><div class="rim">${face}</div><strong>${sp.name}</strong></div>
      <div class="unit enemy"><div class="rim">${face}</div><strong>${G.beasts[previewMob]}</strong></div></div>
      <div class="avLabel"><strong>${G.schools[sp.school].name} · ${sp.name}</strong>${btn('fx-replay','再演一次','btn primary smallbtn')}</div>
      ${battleLook()}
      <div class="sparControls">
        <select aria-label="演武对手" id="sparringPartner">${opponents}</select>
        <div class="avSelect paceSelect" role="group" aria-label="演武速度">${playback.map((n,i)=>`<button data-a="fx-pace" data-id="${i}" class="${pace===i?'selected':''}" aria-pressed="${pace===i}">${n} 倍</button>`).join('')}</div>
      </div>
      <div class="avSelect schoolPick">${choices(groups,'school',sp.school)}</div>
      <div class="spellPick">${choices(G.schoolArts[sp.school],'spell',sp.id)}</div>
      <div class="avLabel"><strong>十大秘境</strong><small>${z.name}</small></div>
      <div class="avMaps">${choices(map,'zone',selectedZone)}</div>
      <p class="jNote">${read().reduced?'动态效果已关闭。':sp.stun?'本招定身，对手无法反击。':'选择对手和速度可重播对练。'}不会参与真实战斗或产生收益。</p>
      <div class="actions">${btn('fx-gallery','九境观想')}${btn('close','完成','btn primary')}</div>`,'showcase');
    clearTimeout(timer);
    const deadline=performance.now()+2400;
    // Give the selected opponent time to decode before showing a one-off preview.
    const view=document.querySelector('#popup .previewArena');
    const startWhenReady=()=>{
      if(get().modal!=='showcase'||!view?.isConnected)return;
      if(root.YunScenery.ready(previewMob,get().state.sex==='female',read().reduced,o.portraits,o.dots)||performance.now()>=deadline)playSkill();
      else timer=setTimeout(startWhenReady,80);
    };
    timer=setTimeout(startWhenReady,160);
  }
  function playSkill(){
    const sp=G.spells[selectedSkill],host=document.querySelector('#popup .previewArena');
    if(get().modal!=='showcase'||!host)return;
    const speed=playback[pace];
    const ev={skill:sp.name,school:sp.school,incoming:sp.stun?0:25,guard:sp.guard,stun:sp.stun,burning:sp.burn,reflected:sp.reflect,heal:sp.heal>0?20:0,damage:120,previewing:true};
    if(!read().reduced)root.YunFX.play(host,{event:ev,speed,...speedOptions()});
    audio.combat(ev,speed,{guard:sp.guard,stun:sp.stun});
  }
  function action(k,id){
    const s=get().state;
    if(k==='listen'){
      s.quiet=$('introSound').textContent==='关闭声音';
      audio.interact(s.quiet);mix();
      $('introSound').textContent=s.quiet?'聆听入山曲':'关闭声音';
      return;
    }
    if(k==='sound')return soundPanel();
    if(['forgeWin','forgeFail','forgeReady','forgeFull'].includes(k)){
      const seal=k==='forgeFull'?G.Temper.marks.at(-1):null,success=!!seal||k==='forgeWin';
      const level=seal?.level??6;
      return forgeNotice({success,slot:0,attempt:success?level:level+1,picture:icon(8),name:'灵剑',level,seal:seal?.mark,pity:!!seal,
        misses:k==='forgeReady'?G.forgePity:1,
        caption:(s.quiet||!o.ui?'静音预演':'效果预演')+' · 不消耗材料，不改变保底'});
    }
    if(k==='ding'){
      if(s.quiet||!o.ding)return notify(s.quiet?'请先解除静音':'请调高升级领奖音量');
      audio.interact(false);
      if(audio.info().miss)return notify('当前设备未启用声音');
      if(samples[id])audio.hit(samples[id][1],'ding',.77);
      return;
    }
    if(k==='engine'&&!trial){
      o.driver=id?'native':'pixi';root.YunBattle?.select(o.driver);store();return options();
    }
    if(k==='look'){
      o.portraits=id===1;o.dots=id===2;store();
      return get().modal==='showcase'?showcase():options();
    }
    if(k==='elements')return showArts(id);
    if(k==='artSection')return pickSection(id);
    if(k==='artPick')return playArt(id);
    if(k==='artReplay')return playArt(choice);
    if(k==='graphic')return options();
    if(k==='gallery')return gallery();
    if(k==='rite')return rites.rite(id,'',true);
    if(k==='track'||k==='source'){
      preview=k==='source'?'':Object.keys(root.YunSound.scenes)[id];
      if(k==='track'&&(s.quiet||!o.music)){preview='';return notify(s.quiet?'请先解除静音再试听':'请先调高背景音乐音量')}
      return soundPanel();
    }
    if(k==='pace'&&playback[id]){pace=id;return showcase()}
    if(k==='replay'){clearTimeout(timer);return playSkill()}
    if(k==='spell'||k==='school'||k==='zone'||k==='show'){
      if(k==='spell')selectedSkill=id;
      if(k==='zone'){selectedZone=id;previewMob=G.zones[id].boss}
      if(k==='school')selectedSkill=G.schoolArts[id][0].id;
      return showcase();
    }
    if(k==='preset'){
      o.preset=choices.preset[id];device.reset();
      o.eco=o.preset===0;
      o.quality=o.preset<0?1:Math.max(0,o.preset-1);
      o.fps=o.preset===0||o.preset===1?30:60;
    }else if(choices[k])o[k]=choices[k][id];
    else if(typeof o[k]==='boolean')o[k]=!o[k];
    store();
    if(k==='sleep')soundPanel();else options();
  }
  function wallAudio(action,r,k){
    const {state,paused,view,modal}=get();
    if(action==='stop'||view!=='bonds'||modal||paused||state.quiet||document.hidden)return audio.wallAudio?.('stop');
    // The first frame may be drawn before the HUD has mixed the new view.
    if(action==='prepare'||k===0)mix();
    if(action==='prepare')return audio.wallAudio?.('prepare');
    const f=r?.frames[k],prior=r?.frames[k-1];
    if(!f||state.bonds?.wall?.report!==r)return;
    const events=[],claim=r.capture===f.t||r.second===f.t,aid=f.flag==='rescue';
    const moon=f.volley??(r.hard&&f.hp&&G.Bonds.siegeMoon.turns.includes(f.t)&&!(r.second&&r.second<=f.t));
    // Same contacts as the visible stage, including archived replays.
    if(claim)events.push(['capture',.22,.95]);
    if(aid)events.push(['rescue',.27,.89]);
    const guards=prior?.life;
    if(!guards||guards[0]||f.onDuty.some(id=>guards[1+r.team.indexOf(id)]))
      events.push(['slash',.32,claim||aid ? .46 : .78]);
    if(f.beast)events.push(['beast',.41,f.flag==='beast' ? .68 : .46]);
    if(f.t%4===0)events.push(['rain',.41,.92]);
    if(f.cut||f.stopped||f.attack)events.push(['clash',.50,f.attack ? .88 : .69]);
    if(f.cast===0||f.flag==='swords')events.push(['swords',1,.91]);
    if(f.cast===1)events.push(['capture',.67,.50],['clash',1,.68]);
    if(f.cast===2)events.push(['slash',.59,.63],['rain',.73,.55]);
    if(f.counter)events.push(['clash',.98,.48]);
    const damage=f.wallHP===undefined?f.take:(prior?.wallHP??r.wallMax)-f.wallHP;
    if(moon)events.push(['moon',1.03,f.blocked ? .35 : .54]);
    else if(damage)events.push(['gate',1.03,.69]);
    if(r.gate!==undefined&&k===r.frames.length-1&&f.wall)
      events.push(['capture',1.22,.73]);
    return audio.wallAudio?.('round',f,events);
  }
  function worldRound(m,ev,fast,armed){
    const {state,paused,view,duo}=get();
    const voyage=duo&&m.kind===G.Bonds.voyageKind;
    if(paused||document.hidden||state.quiet||view!=='bonds'||!voyage&&state.bonds?.raid!==m)return;
    const seconds=(ev.duration??root.YunMotion.partyDuration(fast))/1000;
    const caster=ev.actors?.[ev.slot],spell=voyage&&caster?.skill===2?caster.spell:ev.art;
    audio.worldCombat(ev,{fast,seconds,school:G.spells[spell]?.school,target:m.target,voyage,
      surge:!voyage&&(!ev.kind||ev.kind==='boss')&&G.Bonds.surgeAt(m,ev.turn),armed,won:voyage?m.won:m.status===1});
    if(ev.finished)mix();
  }
  function combat(host,ev,drop){
    const {state:s,reduced}=read(),b=s.run;
    const loss=s.result?.status==='loss'||G.pendingResult(b)==='loss';
    const defeated=!loss&&(!!b?.between&&!b?.enemy||!b&&s.result?.status==='win');
    const speed=G.battleSpeed(s),gear=drop?5:ev.gear??-1;
    const info={defeated,loss,gear,charge:host?.classList.contains('danger'),guard:ev.guard,stun:ev.stun,reflected:ev.reflected};
    if(!reduced)root.YunFX.play(host,{event:ev,equipped:s.equip.map(G.divine),speed,drop,...speedOptions(),...info});
    audio.combat(ev,speed,info);
    if(gear===4){
      const latest=s.bag.find(it=>it.id===s.uid-1&&it.q===4);
      rites.notice('goldDrop','仙品降世',icon(9),latest?G.itemName(latest)+' · 已入行囊':'');
    }
    if(ev.boss&&defeated&&(!o.skip||Date.now()-first>90000)){
      first=Date.now();if(gear<4)rites.notice('victory','首领已败',icon(5));
    }
  }
  // Issue navigation feedback on the accepted click, before building a
  // new sheet. Pointer-down can turn into a scroll and should stay silent.
  const buttonVolume=.5;
  function navigation(k){
    if(/^(close|y-close|y-quit|roadBack|leave|unequip)$/.test(k))return 'close';
    if(/^(home|bag|journey|bonds|spells|zones|party|sect|pills|go|tab|chapter|guide|bagPage|y-page|y-world|y-starHunt|y-wall-team|y-tab|x-go|x-forgeTab)$/.test(k))return 'page';
    if(/^(profile|settings|aptInfo|refine|detail|filter|x-(training|monster|slot|zoneSelect|pet|compare|setForge|previewArt|consumeGear|tune|askWash|askForge))$/.test(k))return 'tap';
  }
  function before(k){
    if(k){
      cancelCue();
      document.querySelectorAll('.powerUp').forEach(tag=>tag.remove());
      document.getElementById('rewardBloom')?.remove();
    }
    const cue=k&&navigation(k);
    const sounded=!!cue&&audio.hit(cue,'ui',buttonVolume);
    const s=get().state,p=G.displayStats(s);
    const worn=/^(equip|best|applyPlan)$/.test(k)?s.equip.map(g=>g?.id):null;
    return {lv:s.lv,power:p.power,atk:p.atk,hp:p.hp,def:p.def,sounded,worn};
  }
  function advance(pre,summary=false){
    if(rites.gating?.())return;
    const s=get().state;
    if(s.lv<=pre.lv)return;
    const to=G.realm(s.lv);
    if(s.lv===G.MAX||to>G.realm(pre.lv)){
      const p=G.displayStats(s),base=pre.hp===undefined?G.displayStats({...s,lv:pre.lv}):pre;
      const delta=p.power-base.power;
      rites.rite(s.lv===G.MAX?8:to-1,'战力 '+(delta>=0?'+':'')+delta+'　气血 +'+(p.hp-base.hp)+'　攻击 +'+(p.atk-base.atk)+'　防御 +'+(p.def-base.def));
    }else if(!summary){
      audio.hit('level','ding',.77);
      if(!pre.power)rites.power(G.displayStats(s).power-G.displayStats({...s,lv:pre.lv}).power);
      rites.pulse($('cultivation'));
      rites.notice('rankRise','踏入'+G.rank(s.lv),icon(4),s.lv-pre.lv>1?'连升 '+(s.lv-pre.lv)+' 重':'修为圆满');
    }
  }
  function click(k,pre){
    const {state:s}=get();
    audio.interact(s.quiet);mix();
    if(rites.gating?.())return;
    if(k==='acceptImport'||k==='importOK'||k==='restore'||k==='confirmRole')return;
    // Successful actions already played their own cue. A second tap
    // transient would mask the contact of the bell, especially on phones.
    const own=/^(claim|claimSeal|learn|forge|craft|craftTen|y-spend|confirmRecycle|breakthrough|fateRoll|fateAgain|fateOverride|fateTake|fateKeep|reroll|fx-ding|fx-forgeWin|fx-forgeFail|fx-forgeReady|fx-forgeFull|fx-rite|fx-track|fx-listen|fx-source)$/;
    const changes=pre?.worn?s.equip.flatMap((g,i)=>g&&g.id!==pre.worn[i]?[i]:[]):[];
    if(changes.length){
      const {reduced,settings}=read();
      rites.cultivate?.({cue:'ironKnock',volume:.56});
      if(!reduced){
        const slots=document.querySelectorAll('#sheet .worn .gear');
        changes.forEach((i,n)=>slots[i]?.animate?.([
          {transform:'scale(.95)',boxShadow:'inset 0 0 0 1px #d6c080'},
          {transform:'scale(1.02)',boxShadow:'inset 0 0 18px #e7b34999',offset:.42},
          {transform:'none',boxShadow:'inset 0 0 0 #e7b34900'}
        ],{duration:settings.eco?150:370,delay:settings.eco?0:n*50}));
        if(k==='best')$('power')?.animate?.([{color:'#97ffd0',scale:'1.2'},{color:'#fff0bc',scale:'1'}],{duration:400});
      }
    }
    const nav=navigation(k);
    if(!changes.length&&!pre?.sounded&&(nav||!k.startsWith('x-'))&&!own.test(k)&&pre?.lv===s.lv){
      const special={tap:'recover',use:'dew',join:'ink',start:'wind',trial:'bolt',vow:'bolt'}[k];
      const select=/^(equip|best|skill|repeat|speed|auto|romanceTarget)$/.test(k);
      audio.hit(special||nav||(select?'select':'tap'),'ui',special ? .36 : buttonVolume);
    }
    if(pre){
      const gain=G.displayStats(s).power-pre.power;
      if(k==='forge'&&gain>0){
        const result=document.querySelector('#insideNote.forgeHit');
        if(result){
          const power=document.createElement('span');power.className='forgePower';
          power.textContent='战力 +'+gain.toLocaleString('en-US');result.append(' ',power);
        }
      }else if(k!=='best'&&k!=='reroll'){
        // One-click gear changes already include the exact gain in the swap notice.
        rites.power(gain);
      }
    }
  }
  function claimCoins(){
    const {settings,reduced}=read(),focus=$('questFocus'),wallet=$('stones');
    if(reduced||!focus||!wallet||document.hidden)return;
    const host=$('popup');
    host.querySelector('.claimCoins')?.remove();
    if(!host.open)return;
    const box=focus.getBoundingClientRect(),target=wallet.getBoundingClientRect();
    const left=box.left+box.width*.55,top=box.top+Math.min(box.height*.54,96);
    const layer=document.createElement('div');
    layer.className='claimCoins';layer.setAttribute('aria-hidden','true');
    layer.style.left=left+'px';layer.style.top=top+'px';host.append(layer);
    const dx=target.left+target.width/2-left,dy=target.top+target.height/2-top;
    for(let j=0;j<(settings.eco?1:5);j++){
      const bit=document.createElement('span');bit.innerHTML=icon(1);
      bit.style.setProperty('--x',dx+'px');bit.style.setProperty('--y',dy+'px');
      bit.style.setProperty('--sx',(settings.eco?0:(j-2)*24)+'px');
      bit.style.animationDelay=(j*42)+'ms';layer.append(bit);
    }
    setTimeout(()=>layer.remove(),850);
    wallet.animate?.([{color:'#ffec96',scale:'1.21'},{scale:'1'}],{duration:280,delay:510});
  }
  function reward(k,i=0){
    if(k==='tap'){scene?.inhale();audio.hit('wind','ui',.5)}
    if(k==='seal'||k==='recycle')audio.hit('gold','ding',.77);
    if(k==='claim'){rites.cultivate({cue:'gold',volume:.77});claimCoins()}
    if(k==='craft'){rites.cultivate({cue:'bubbles',volume:.35,second:'gold'});rites.notice('kiln','开炉成丹',icon(2),G.pills[i].name)}
    if(k==='learn'){
      const level=get().state.known[i],first=level===1,full=level===5;
      const caption=first?'习得功法':full?'功法圆满':'功法精进';
      rites.cultivate({cue:first?'ink':full?'seal':'level',second:first?'level':undefined});
      rites.notice(first?'newScroll':full?'masterScroll':'study',caption,icon(5),
        G.spells[i].name+' · '+(first?'第一重':(level-1)+' → '+level+' 重'),full);
    }
    if(k==='divine'){
      const relic=G.relicInfo(i),s=get().state;
      const again=[...s.equip,...s.vault].some(g=>g!==i&&G.relicInfo(g)===relic);
      rites.cultivate({cue:again?'gem':'fateWind',second:again?undefined:'gem',delay:.3});
      rites.notice(again?'divineAgain':'divineDrop',again?'再获神装':'神装降世',
        gearIcon(i),
        G.itemName(i)+' · 神通「'+relic.skill+'」',!again);
    }
  }
  const allyRite=(k,ranks,ally)=>rites.rite(k,ranks,false,false,ally);
  function gateSequence(result,reveal,replay=false){
    const showing=rites.gateSequence?.(result,()=>{reveal();mix()},replay);
    if(showing)mix();
    return !!showing;
  }
  return {start,encounter,action,options,soundPanel,mix,warm,face,arena,click,combat,worldRound,wallAudio,before,reward,advance,allyRite,
    gateSequence,gateWarm:rites.gateWarm,cancelGate:rites.cancelGate,gating:rites.gating,
    forgeResult:rites.forgeResult,forgeSequence:rites.forgeSequence,cancelForge:rites.cancelForge,forging:rites.forging,journey:rites.journey,offline:rites.offline,pause,fxPrefs,cultivate:rites.cultivate,cancelCue,speedOptions};
}
root.YunPresentation={create,settings};
})(window);
