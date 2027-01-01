/* All companions are local story characters. Only numeric IDs enter the save. */
(function(root){
'use strict';
function create({G,read,travelPanel,travelScene,markSection,allyNeeds,btn,popup,close,notify,safe,n,openView,viewKey,save,key,active,returnTower,onWorldRound,syncSound,onAllyRite,cultivate,fxPrefs,wallAudio}){
  const B=G.Bonds,N=B.roster,box=document.getElementById('sheet');
  const base=(document.documentElement.dataset.edition==='pixi'?'../':'')+'art/bonds/';
  const data=()=>B.bonds(read()),get=i=>data().people[i];
  const eligible=i=>B.canRomance(read(),i),partner=i=>B.activePartner(read(),i);
  const waiting=(v,k)=>v===1&&B.canReadMemory(read(),k);
  const dayKey=()=>key+'.world.'+Number(read().created||0);
  let page=0,selected=0,filter=0,tab=0,detail=0,changed=true,lastTime=0,until=0,fast=false,dispose,stage,owner;
  // The raid display is independent of dungeon speed. Keep the preference
  // for this session only; playback state is never part of the saved match.
  let highlights=true,watch;
  const act=(k,t,id=0,cl='',off=false)=>btn('y-'+k,t,'yBtn '+cl,id,off);
  // Both versions share the same objective and one-time reward. Check the
  // visible button again before handling it, including gift crafting and replays.
  const branches=[
    ['side','friendGift',1],['sideMore','friendMore',1],['sideGift','friendSend'],
    ['makeSide','friendMake'],['secret','friendPast',0]
  ];
  function branchButton(i,key,text,id,cl,off){
    const pair=branches.find(([normal,,slot])=>key===normal&&(slot===undefined||id===slot));
    return act(pair&&!eligible(i)?pair[1]:key,text,id,cl,off);
  }
  // These lines are also shown while the optional story volume is loading.
  const friendErrands={
    0:{0:'清霜把七截竹枝排在白纸上。你们分头拓下竹节的纹路，拼在一起，恰好填上旧谱里空缺的那一行。'},
    6:{0:'凝月在冰上撒了些松针，请你在岸边敲一敲冰面。你只敲了三下，松针却跳了四回。她在守湖簿上重重画了个圈。',
       2:'守湖旧屋的墙上钉着两排木牌。你擦去灰，才看清两宗弟子的名字轮流排在同一张值夜表上。'},
    13:{0:'你们给云阶编号。到日落时，她已经忘了起点在哪里，却还记得要给最后一处岔路挂块路牌。',
        2:'梦湖边有一朵合不上的白莲。你照着花瓣上的记号翻出两张梦签。梦瑶一拍额头，「难怪，给一朵花派了两份差事！」'}
  };
  function biography(i){
    const tasks=B.sideGoals(get(i),i);
    if(eligible(i))return {tasks,gift:'寄意',title:'灯下遗笺',note:B.interludes[i][3],favorite:'挚爱礼物'};
    // The optional reader can arrive late. Never fall back to a token scene.
    const r=N[i],lines=root.YunFriendErrands?.[r.name];
    for(const k of [0,2])if(friendErrands[i]?.[k])tasks[k][3]=friendErrands[i][k];
    const [,goal,done]=tasks[1];
    tasks[1]=['投其所好',goal,done,lines?.[0]||r.name+'收下了礼物，向你道谢。'];
    return {tasks,gift:'投其所好',title:'故人旧事',note:lines?.[1]||r.name+'同你说起了旧时的经历。',
      favorite:B.gifts[r.fav]};
  }
  const bar=(pct,cl='')=>`<i class="yBar ${cl}"><i style="width:${Math.max(0,Math.min(100,pct))}%"></i></i>`;
  const tip=t=>`<p class="yHint">${t}</p>`;
  const row=(a,b='',c='')=>`<div class="yRow"><div><strong>${a}</strong>${b?'<small>'+b+'</small>':''}</div>${c}</div>`;
  const heading=(a,t='')=>`<div class="yHead"><h4>${a}</h4>${t}</div>`;
  const tray=t=>`<div class="yTray">${t}</div>`;
  const card=t=>`<div class="yPaper">${t}</div>`;
  const strip=(names,on,k)=>`<div class="yStrip">${names.map((name,i)=>act(k,name,i,i===on?'sel':'')).join('')}</div>`;
  // New paintings and their icons are separate files. Legacy portraits use
  // only the left panel of their atlas, independent of the dialogue mood.
  const editions={1:'v20.9',9:'v20.9',17:'v20.9',6:'v20.11',8:'v20.11',18:'v20.11',0:'v20.87',2:'v20.87',3:'v20.118',4:'v20.87',5:'v20.87',7:'v20.118',10:'v20.87',11:'v20.87',12:'v20.87',13:'v20.87',14:'v20.87',15:'v20.118',16:'v20.87',19:'v20.120'};
  const paintingDir=i=>editions[i]?base+editions[i]+'/':'';
  function iconKey(i){
    const folder=editions[i]?editions[i]+'/':'';
    return folder||i===B.bambooId?'bonds/'+folder+'i'+i:'';
  }
  function iconUrl(i){
    const key=iconKey(i);
    return key?base+key.slice('bonds/'.length)+'.webp':'';
  }
  function thumb(i){
    if(i<0)return '<i class="sprite s0 yThumb"></i>';
    const src=iconUrl(i);
    const style=src?`background-image:url(${src});background-size:100%`:
      `background-position:${i%5*25}% ${Math.floor(i/5)*100/3}%`;
    return `<i class="yThumb${get(i)?.style?' gilt':''}" style="${style}"></i>`;
  }
  function face(i){
    const folder=paintingDir(i),src=folder?`${folder}p${i}.webp`:`${base}p${i}.webp?v=v19.1`;
    return `<i class="yFace${folder?' single':''}${get(i)?.style?' gilt':''}" role="img" aria-label="${N[i].name} · 立绘" data-mood="0" style="background-image:url(${src})"></i>`;
  }
  let portraitIndex=0;
  function portraits(i){
    if(!N[i])return;
    popup('仙缘画卷',`<div class="yUI yGallery">
      <div class="yArtStage" aria-live="polite"></div>
      <div class="yArtNav">${act('browse','‹ 上一位',-1,'soft')}<div class="yArtName"></div>${act('browse','下一位 ›',1,'soft')}</div>
    </div>`,'portraits');
    displayPortrait(i);
  }
  function displayPortrait(i){
    const gallery=document.querySelector('#popup .yGallery');
    if(!gallery||!N[i])return;
    portraitIndex=i;
    gallery.querySelector('.yArtStage').innerHTML=face(i);
    gallery.querySelector('.yArtName').innerHTML=`<b>${N[i].name}</b><small>${i+1} / ${N.length}</small>`;
  }
  const cg=(i,k=0)=>`<i class="yCG" role="img" aria-label="${N[i].book}" style="background-image:url(${base}c${i}.webp);background-position:${k*50}% 0"></i>`;
  const label=i=>B.relationTitle(read(),i);
  const open=(title,body)=>popup(title,`<div class="yUI">${body}</div>`,'bonds');
  // Extra reading and follow-up questions are UI only. Existing chapter,
  // relationship and branch flags decide what can be read on every device.
  // Read only the selected edition. Never substitute intimate text while
  // the friendship edition is unavailable, including when reopening a save.
  const tale=i=>(eligible(i)?root.YunTales:root.YunFriendTales)?.[N[i]?.name];
  const opening=i=>(eligible(i)?root.YunMeetings:root.YunFriendMeetings)?.[N[i]?.name];
  const friendChapters={
    0:{5:'长老送来忘情水。饮下就能拔出旧伤里的剑意，代价是忘记师父传下的最后一课。'},
    4:{6:'两岸鼓点终于合拍，红绫托住最后一块山岩，你带队护送众人过河。'},
    6:{1:'冰纹组成昔日同门的名字。她把字迹拓在纸上，取来守湖簿核对。'},
    11:{5:'夜雨冲进庙门，百盏灯一齐熄了。宁无心翻开白书，借着闪电看清扉页上缝着的两个字，「点名」。'},
    13:{0:'云梦瑶守在云阶尽头，对着手里的旧图叹气。「这条路，怎么一走就走了三千年？」',7:'第二天清早，梦瑶在山门挂出一张新图。昨日量过的每一段路程，她一处也没记错。'},
    20:{0:'雾散以后，青筠把旧图摊在茶棚的桌上。你拿树枝沿着来路比了一遍，图上少了一处转弯。',
        7:'一卷新图晾在屋檐下。青筠在图尾留出一块空白，把笔递给你，请你给新铺子起个名字。'}
  };
  // A saved branch is an index. Show the same wording at the choice, in
  // the chapter review and before the following chapter, even without tales.
  const friendSecondChoice={
    11:'在旧庙重排灯位',13:'记下街坊的晨课',18:'分守两处引潮口'
  };
  const endings={
    1:{12:'长歌在新戏单上给你留了个差事。开场时坐在最后一排，听听每句唱词能不能传到河岸。'},
    2:{12:'名签背面添了每户病人的忌口。苏大夫请村里灶房照着誊了一份，给义诊那天备饭用。'},
    6:{10:'两宗重订了守湖的旧例，每年开湖时都派弟子来听钟，合写一本水文簿。',12:'冰封前最后的钟声藏在一只蚌壳里。蚌壳打开，十年前两班弟子的报数声一声不少。'},
    10:{12:'九道影子里有一道总落后半步。你循着它走，找到了渡口最后一只落单的小狐狸。'},
    13:{12:'她记得的三千年，其实是三千场凡人的梦。玉简上留着每个托梦人的姓名。'},
    17:{12:'盘里最后一封信，收信人和落款都写着司命。信上只一句，「下回清点出城的人，记得把自己也算上。」'},
    18:{11:'龙宫的石碑上刻下了两地共用的潮表，落款是珠中城与归墟的守潮使。'},
    19:{12:'第一株发芽的灵种，长在那张记雨的纸上画着鸡爪印的地方。'},
    20:{10:'铃阵接通后，两岸的孩子都学会了三短一长。后来你再进山，隔着三道山梁都有人回应。',
      11:'竹桥的第七块踏板踩上去会吱呀作响。青筠说，那是她给看桥人留的门铃。',
      12:'图背还有一条极细的线，绕了足足半座山才回到引路铺。旁边写着「这条路请老朋友带队」。'}
  };
  const ending=(i,k)=>(!eligible(i)&&endings[i]?.[k])||B.stories[i][k];
  const prose=text=>`<div class="yProse">${text.split('|').map(v=>'<p>'+safe(v)+'</p>').join('')}</div>`;
  const reader=(title,body)=>popup(title,`<article class="yUI yReader">${body}</article>`,'chronicle');
  const extraLabels=['拾遗','后日谈'],extraAt=[3,8];
  const talked=new Map();
  const hours=stamp=>new Date(stamp+28800000).toISOString().slice(5,16).replace('T',' ');
  let syncedRole,syncedDay;
  function sync(){
    const s=read();
    syncedRole=s;syncedDay=B.bossDay(s);
    try{
      const key=dayKey(),raw=localStorage.getItem(key);
      // A pre-20.69 marker was the day alone, equivalent to one attempt.
      const match=/^(\d+)(?::(\d+))?$/.exec(raw||'');
      const day=match?Number(match[1]):-1,count=Number(match?.[2]??1);
      if(match)B.reconcile(s,day,count);
      const b=s.bonds;
      if(b&&b.worldDay>=0&&b.worldDay>=day){
        const value=b.worldDay+':'+B.worldCount(b);
        if(raw!==value)localStorage.setItem(key,value);
      }
    }catch{/* The main save still contains the paid count. */}
  }
  function worldFight(){
    const m=read().bonds?.raid;
    return B.raidFor(m)?.family==='world'?m:null;
  }
  // A parked raid is still in the save while browsing the roster or forge.
  // Only the visible encounter owns the soundscape. A benchmark has its own actor.
  function watchingWorld(){
    const m=page===7&&!practice?match():null;
    if(!B.raidFor(m))return null;
    return m&&(!m.status||playing&&!playing.step.finished)?m:null;
  }
  function worldHome(){
    const s=read();
    if(!s.sex||s.lv<B.bossLevel(B.worldIds[0]))return null;
    if(s!==syncedRole||B.bossDay(s)!==syncedDay)sync();
    const m=worldFight(),left=B.worldRemaining(s);
    return {left,status:m?(m.status?'战报':'续战'):''};
  }
  // Acknowledging an alert never consumes the attachment, chooses a reply,
  // or marks an unread story as read. Story IDs and letter slots are stable.
  function acknowledge(album){
    const b=data();
    const seen=b.seen??{mail:0,letters:0,arrivals:0};
    if(album)b.people.forEach((p,i)=>{if(p?.arrival)seen.arrivals|=1<<i});
    else{
      seen.mail=b.serial;
      b.memories?.forEach((v,i)=>{if(waiting(v,i))seen.letters|=1<<i});
    }
    if(seen.mail||seen.letters||seen.arrivals)b.seen=seen;
  }
  // The same unseen letters drive both counters. Visiting the album, fighting
  // or leaving a gift unclaimed must never light or clear the mail badge.
  function unread(){
    const b=read().bonds;
    if(!b)return 0;
    const seen=b.seen;
    let count=0;
    for(const m of b.mail)if(!m.claimed&&!m.visited&&m.id>(seen?.mail??0))count++;
    b.memories?.forEach((v,i)=>{if(waiting(v,i)&&!B.bit(seen?.letters??0,i))count++});
    return count;
  }
  const visitor=b=>b.mail.find(m=>m.kind===2&&!m.claimed&&!m.visited&&m.id>(b.seen?.mail??0));
  function home(){
    const b=read().bonds;if(!b)return '';
    const visit=visitor(b),m=partner(),i=visit?.from??m?.id;
    return i===undefined?'':thumb(i)+'<span>'+N[i].name+'<small>'+(visit?'到访':m.dual?'同修中':'在仙府')+'</small></span>';
  }
  // Keep the combat tab and roster usable even if the story download fails.
  const fetching=new Map(),failed=new Set(),watching=new Set();
  const prefix=document.documentElement.dataset.edition==='pixi'?'../':'';
  function bookReady(key,i){
    const name=N[i]?.name;
    if(key==='hearts')return !!root.YunHearts?.[name];
    if(key==='chambers')return !!root.YunChambers?.[name];
    if(key==='whispers')return !!root.YunWhispers?.[name];
    if(i==='mail')return !!(root.YunFirstLetters||root.YunTales&&root.YunFriendTales&&!bookFolder(key));
    return !!(root.YunTales?.[name]&&root.YunFriendTales?.[name]&&root.YunFriendErrands?.[name]&&
      (!B.meetingFor(i)||i===B.bambooId||root.YunMeetings?.[name]&&root.YunFriendMeetings?.[name]));
  }
  const volume=key=>document.querySelector('meta[name="'+key+'"]');
  const bookFolder=key=>volume(key)?.dataset.book;
  function loadBook(key,i){
    if(bookReady(key,i))return Promise.resolve(true);
    const folder=bookFolder(key),file=folder?folder+'/'+i+'.js':volume(key)?.content;
    if(!file)return Promise.resolve(false);
    if(!fetching.has(file)){
      const request=new Promise(resolve=>{
        const script=document.createElement('script');
        script.src=prefix+file;
        const finish=()=>{
          clearTimeout(timer);script.onload=script.onerror=null;script.remove();resolve();
        };
        const timer=setTimeout(finish,15000);
        script.onload=script.onerror=finish;
        document.head.appendChild(script);
      }).finally(()=>fetching.delete(file));
      fetching.set(file,request);
    }
    return fetching.get(file).then(()=>bookReady(key,i));
  }
  function currentBook(){
    if(page===5&&get(selected)&&tab!==2)return selected;
    if(page===1&&data().mail.some(m=>!m.kind&&m.stamp===get(m.from)?.met))return 'mail';
  }
  function storyBanner(){
    const i=currentBook();
    if(i===undefined||bookReady('tales',i)||!volume('tales'))return '';
    if(failed.has(i))return tray(act('retryBooks','卷册加载失败 · 点击重试',0,'soft'));
    if(!watching.has(i)){
      watching.add(i);
      loadBook('tales',i).then(ok=>{
        watching.delete(i);
        if(!ok)failed.add(i);
        if(box.classList.contains('bondSheet')&&currentBook()===i){changed=true;draw()}
      });
    }
    return tip('正在取回仙缘卷册…');
  }
  function start(){
    leave(true);sync();acknowledge(true);selected=Math.max(0,data().chosen);
    page=0;filter=0;tab=0;changed=true;
  }
  // Sort display lists only. Keep roster IDs, chosen profiles and active partners intact.
  const byFavor=(a,b)=>(get(b.id)?.points??-1)-(get(a.id)?.points??-1)||a.id-b.id;
  function album(){
    const b=data(),s=read(),count=b.people.filter(Boolean).length;
    const follow=G.Atlas.follow(s);
    const fresh=B.firstMeetings.filter(m=>get(m.id)?.arrival);
    const locked=id=>!get(id)&&!B.canMeet(s,id);
    const entries=N.filter(o=>filter===1?get(o.id):filter===2?o.id<10:filter===3?o.id>=10:filter===4?partner(o.id):true)
      .sort((a,b)=>Number(locked(a.id))-Number(locked(b.id))||byFavor(a,b));
    const featured=entries[0]?.id??N.find(o=>filter===4?eligible(o.id):B.canMeet(s,o.id))?.id??0;
    const p=get(featured),r=N[featured];
    const near=entries.slice(1,5).filter(o=>get(o.id));
    const familiar=near.map(({id,name})=>act('profile',thumb(id)+'<span>'+name+
      (id===follow?'<small>随行中</small>':get(id).arrival?'<small>初遇待阅</small>':'')+'</span>',id,'yFamiliar')).join('');
    return `<button class="yHero" data-a="y-profile" data-id="${featured}">
      ${cg(featured,p?.chapter>=4?1:0)}<span><small>${p?label(featured)+' · '+r.sect+' · 好感 '+p.points:'初逢 · '+r.book}</small>
      <b>${r.name}</b><em>${p?B.relationText(s,featured):r.lines[0]}</em><u>${p?'前往拜访':'前往结识'}　›</u></span></button>
      ${fresh.length?row('秘境初遇 · '+fresh.length+' 篇待阅',G.zones[fresh[0].zone].name+' · '+N[fresh[0].id].name,act('intro','展卷',fresh[0].id,'main')):''}
      <div class="yHead yAlbumHead"><h4>${filter===4?'道侣　'+entries.length+' 位':'已结识 '+count+' / '+N.length}</h4>
        ${tray(btn('atlas','山河图','yBtn main')+act('duo','独立历练',1))}</div>
      ${!filter&&familiar?'<div class="yNearby">'+familiar+'</div>':''}
      <details class="moreInfo yAlbumHead" data-fold="album"><summary>前尘往事与立绘</summary>
        ${tray(act('archiveList','前尘往事')+act('gallery','赏立绘',featured))}</details>
      <details class="moreInfo yDirectory" data-fold="directory"${filter?' open':''}><summary>全部道友 · ${N.length} 位</summary>
      ${strip(['全部','已结识','五宗','云游','道侣'],filter,'filter')}
      <div class="yGrid">${entries.map(r=>{
        const i=r.id,f=get(i),scene=B.meetingFor(i);
        const caption=f?(f.arrival?'初遇待阅':follow===i?'随行中':label(i))+' · '+f.points:scene?'首通'+G.zones[scene.zone].name:locked(i)?G.rank(r.lv)+'结识':r.title+' · 初识';
        return `<button data-a="y-profile" data-id="${i}" class="yPerson ${locked(i)?'locked':''}">
          ${thumb(i)}<span><b>${r.name}${partner(i)?' ♡':''}</b><small>${caption}</small>${f?bar(f.points/10):''}</span></button>`;
      }).join('')}</div>${filter===4&&!entries.length?tip('尚未结缘。进入道友档案查看结缘条件。'):''}</details>`;
  }
  function profile(){
    const i=selected,r=N[i],p=get(i),s=read();
    const portrait=`<button class="yEnlarge" data-a="y-enlarge" data-id="${i}" aria-label="放大${r.name}的立绘">${face(i)}<span>赏立绘</span></button>`;
    let top=`<div class="yBio">${portrait}<div><small>${r.sect} · ${r.title}</small><h3>${r.name}</h3>
      <p>${r.alias} · ${r.female?'女':'男'}修 · ${B.roles[r.role]}</p><p>${r.temper}　${r.root}灵根</p>
      ${p?`<b>${label(i)}　${p.points} / 1000</b>${bar(p.points/10,eligible(i)?'pink':'')}<small>${G.rank(p.lv)} · ${!eligible(i)&&p.mood===2?'忧心':B.moods[p.mood]} · ${!eligible(i)&&p.where===6?'渡口问路':B.motions[p.where]}</small>`:`<small>${r.age} 岁 · 资质 ${r.apt}</small>`}
      ${btn('atlas','地图寻人','yBtn soft',i)}</div></div>`;
    const quote=`<blockquote>「${p?B.relationText(s,i):r.lines[0]}」</blockquote>`;
    const scene=B.meetingFor(i);
    if(!p&&scene){
      const zone=G.zones[scene.zone],lock=G.lock(s,scene.zone);
      return top+quote+card(heading(zone.name+' · '+scene.title)+tip(scene.clue)+
        row('首通'+zone.name+'后结识',lock||'可前往历练','初始好感 '+scene.points))+
        tray(act('page','返回名录')+btn('zone','查看秘境路线','btn primary',scene.zone));
    }
    if(!p)return top+quote+tray(act('page','返回名录')+act('meet',s.lv>=r.lv?'结识'+r.name:G.rank(r.lv)+'开放',i,'main',s.lv<r.lv))+
      card(heading('《'+r.book+'》')+tip('夙愿 · '+r.goal)+cg(i));
    const tabs=['相处','传记 '+p.chapter+'/8','档案'];
    if(eligible(i))tabs.push('结缘');
    if(tab>=tabs.length)tab=0;
    return top+strip(tabs,tab,'tab')+
      [()=>companionActions(s,i)+quote+daily(i),()=>book(i),()=>file(i),()=>romance(i)][tab]()+tray(act('page','返回仙缘录')+act('page','查看仙盟',3));
  }
  function companionActions(s,i){
    const toggle=followAction(s,i),event=G.TravelLog.story(s,i);
    const place=G.zones[G.TravelStories.home(i)].name;
    const hint=event?safe(G.TravelStories.describe(event).title)+' · '+(event.variant+1)+'/3':'携手重游'+place+'，开启专属奇遇';
    const pause=s.duo?.training?.queue.includes(i)?' · 随行时暂停独行':'';
    return '<div class="yCompanion">'+act('atlas-'+toggle.key,toggle.label,i,toggle.key==='follow'?'main':'soft')+
      act('weapon','专属神兵',i)+(event?act('atlas-story','重温奇遇',i):'')+
      '<small>'+(event?place+' · ':'')+hint+pause+'</small></div>';
  }
  function daily(i){
    const p=get(i),r=N[i],s=read();
    const scene=B.meetingFor(i);
    const intro=i===B.bambooId?row('林深闻铃',!eligible(i)||partner(i)?'青竹林 · 初遇':'青竹林 · 可在「结缘」中回应她的心意',act('bamboo','重温初遇')):
      scene&&s.clears[scene.zone]?row(scene.title,G.zones[scene.zone].name+' · 序章',act('intro',p.arrival?'阅读初遇':'重温初遇',i,p.arrival?'main':'soft')):'';
    return letters(i)+intro+(p.chapter<8?row('《'+r.book+'》 · '+B.chapters[p.chapter],B.next(s,p)||'新篇章可以开启',act('tab','读传记',1,'main')):
      tale(i)?row('后日谈 · '+tale(i).extra[1][0],'八章已读完 · 可重选回应',act('extra','阅读',1,'main')):'')+
      (p.need&&(p.need===2||p.lv<G.MAX)?row(p.need===1?'突破瓶颈':'历练负伤','清心丹 ×1 · 好感 +'+B.change(p,30),act('aid','出手相助',i,'main',!s.pills[2])):'')+
      whisperLink(i)+
      `<div class="yActions">${B.activities.map((name,k)=>{
        if(k===8&&!eligible(i)||k>=9&&k<=10&&!partner(i))return '';
        const locked=p.points<B.limits[k]||k===8&&p.chapter<5,done=B.bit(p.acts,k),off=locked||done&&k!==0&&k!==1;
        return act('daily',name+'<small>'+(locked?k===8&&p.chapter<5?'读完第五章':B.limits[k]+' 好感':done?k===0?'闲聊':k===1?'查看礼盒':'今日已办':
          ['听近况','查喜好','心得 +1','问喜好','问忌讳','寻珍物','悟功法','试身手','共赏景','清心丹 · 灵草×1','寄相思','灵草 ×2','闲置装备'][k])+'</small>',k,'',off);
      }).join('')}</div>`+(p.chapter===8?'':tip('当前夙愿 · '+r.goal));
  }
  function file(i){
    const p=get(i),r=N[i],s=read(),age=r.age+Math.floor(p.age/8760);
    return card(row('道号 · '+r.alias,age+' 岁 · 寿元 '+Math.max(r.age+100,150+Math.floor(p.lv/9)*250)+' 岁 · 资质 '+r.apt)+
      row('夙愿',r.goal)+row('专属 · '+r.skill+' '+p.skill+' 重','出战境界 '+G.rank(p.lv))+
      companionLine(i)+
      row('修行',G.rank(p.lv)+' · '+(p.lv===80?'圆满':p.need?'等待相助':p.train+' / '+(900+Math.floor(p.lv/9)*310))+' · 相识 '+p.age+' 小时')+
      row('足迹',B.places.filter((_,k)=>B.bit(p.visits,k)).join('、')||'尚未游历')+
      row(eligible(i)?'心意':'喜好',B.gifts.map((g,k)=>B.bit(p.likes,k)?g+' · '+giftGrade(r,k):'').filter(Boolean).join('　')||'品茶、饮酒或送礼可打听偏好'))+
      heading('交游')+B.links.filter(l=>l.slice(0,2).includes(i)).map(l=>row(l[2],N[i===l[0]?l[1]:l[0]].name,act('links','共叙'))).join('')+
      tray(act('upgrade','培养道友',i)+act('join',data().party.includes(i)?'撤下':'加入队伍',i,'main',p.points<200||p.chapter<3));
  }
  function giftGrade(r,k){
    const delta=B.change(get(r.id),B.giftValue(r.id,k));
    return (k===r.fav?(eligible(r.id)?'挚爱':'最喜欢'):k===r.like?'喜欢':k===r.hate?'忌讳':'普通')+(delta<0?' −':' +')+Math.abs(delta);
  }
  function gifts(storyOnly=false){
    const b=data(),r=N[selected],p=get(selected);
    const intro=storyOnly?'今日已赠礼。可另送一份喜欢的礼物完成支线，消耗 1 件，不重复增加赠礼好感。':
      B.bit(p.acts,1)?'今日已送过礼，明日再来。':'每人每天可赠一份礼物。';
    open((storyOnly?biography(selected).gift:'赠礼')+' · '+r.name,tip(intro)+B.gifts.map((g,k)=>{
      if(storyOnly&&k!==r.fav&&k!==r.like)return '';
      const cost=B.giftCost[k],asset=B.costName[B.giftKeys[k]];
      return row(g+' ×'+b.gifts[k],storyOnly?'支线所需':B.bit(p.likes,k)?giftGrade(r,k):'尚未打听',
        tray(branchButton(selected,storyOnly?'makeSide':'make',asset+'×'+cost+' 制作',k,'soft',B.available(read(),k)<cost)+
          branchButton(selected,storyOnly?'sideGift':'give',storyOnly?'送出 1 件':'赠送',k,'main',!b.gifts[k]||!storyOnly&&B.bit(p.acts,1))));
    }).join(''));
  }
  function sideReply(i,k,arg){
    const message=B.continueSide(read(),i,k,arg);
    if(!message){close();notify('请重新查看委托进度');return}
    open('支线 · '+N[i].name,(k===2?cg(i,1)+tip(message):voice(i,message))+
      tip('已记入委托进度，不重复发放日常奖励。')+act('close','返回传记',0,'main'));
  }
  function book(i){
    const p=get(i),r=N[i],s=read(),v=B.stories[i];
    const route=biography(i);
    const more=tale(i),extras=more?card(more.extra.map(([name],k)=>{
      const locked=p.chapter<extraAt[k];
      return row(extraLabels[k]+' · '+name,locked?'读完第'+['三','八'][k]+'章开启':'可重选回应，不影响结局',act('extra',locked?'未开启':'阅读',k,'',locked));
    }).join('')):'';
    const main=card(B.chapters.map((c,k)=>{
      const done=k<p.chapter,current=k===p.chapter,reason=current?B.next(s,p):'',ready=current&&!reason;
      const needTrip=current&&k===3&&p.points>=B.needs[k]&&!p.travels;
      const label=done?'回顾':ready?'开启':p.points<B.needs[k]?B.needs[k]+' 好感':current?'待完成':'未开启';
      return row(c+'　'+B.toName(v[k]),current?reason||'可开启':'',needTrip?act('daily','去游历',5,'main'):
        act('read',label,k,ready?'main':'soft',!ready&&!done));
    }).join(''));
    return heading('《'+r.book+'》',act('archive','前尘往事',i,'soft'))+
      (p.chapter===8?extras+main:main+extras)+heading('支线委托')+
      card(route.tasks.map(([t,h,ok],k)=>{
        const done=B.bit(p.side,k),locked=p.chapter<k+2,activity=B.sideActivities[k];
        const more=B.bit(p.acts,activity);
        const button=done||locked||ok?branchButton(i,'side',done?'回顾':locked?'未开启':'完成',k,ok&&!done&&!locked?'main':'',!done&&locked):
          more?branchButton(i,'sideMore',['再叙',eligible(i)?'寄礼':'补赠','再游'][k],k,'soft'):act('daily',['交谈','赠礼','游历'][k],activity,'soft');
        return row(t,'第'+(k+2)+'章后 · '+h,button);
      }).join(''))+heading('隐事')+card(['读完第五章、三条支线，送过'+route.favorite,'完成第一条隐事、全卷及好感 1000'].map((h,k)=>
      row([route.title,'岁月回音'][k],h,branchButton(i,'secret',B.bit(p.hidden,k)?'回顾':'探寻',k))).join(''))+heartList(i);
  }
  // Only the titles belong to the index. The two volumes are fetched on demand.
  const heartTitles={
    沈清霜:['檐下半步','竹影过墙','雪珏有缺','借一支簪','春雪消时'],
    顾长歌:['台下那个人','借位','散场以后','忘了唱词','帐里听更'],
    苏晚棠:['多一张竹椅','脉案留白','今日歇诊','兰香入袖','雨落药窗'],
    江蓠:['猜第三味','一颗饴糖','不打诳语','讨回利息','瓷瓶落地'],
    叶红绫:['胜负未分','教你脱身','这回我先说','桥下听鼓','慢半拍'],
    秦岳:['第十一碗','量衣','关门以前','第一次告假','长夜无更'],
    洛凝月:['一声多余','冰灯起雾','教我读唇','两枚耳坠','解冻'],
    谢听澜:['绕远的路','船过窄桥','图外一行字','一舟两客','潮在窗下'],
    姬如焰:['谁的灯','一寸火候','当着日头说','熄灯令','夜来风'],
    陆离:['挑一枚铃','试音','第八只铃','学徒出师','今夜封炉'],
    白九璃:['桃子认人','真身靠近','狐狸的真话','第十个秘密','月照青丘'],
    宁无心:['灯影成双','面具背面','借我一个名字','只叫一声','灯花落尽'],
    花知意:['多付一文','柜台底下','亏本买卖','一日不开张','账外春宵'],
    云梦瑶:['醒来第二回','梦醒之前','写给明早','今日重逢','今夜无梦'],
    慕容雪:['一扇活窗','袖长几寸','来信免封','同剪灯花','梅影入帷'],
    墨无涯:['暗号换了','一着险棋','弃子认输','后门的糖','落子无声'],
    萧无尘:['空船也等','过浅滩','靠岸的理由','一曲走音','系舟入港'],
    司命:['算漏一刻','近星','无解之问','今日宜迟','星移枕畔'],
    敖玄:['龙宫回礼','识潮','逆鳞之诺','第一位客卿','海上生月'],
    林凡:['多种一垄','稻草人作证','一穗两分','明年春天','满仓之夜'],
    许青筠:['出林以后','铃声太近','多走一程','在图上安家','门前挂铃']
  };
  const heartStages=['心动','试探','表白','热恋','私房'];
  function heartRoute(i){
    if(!eligible(i)||!(N[i]?.age>=18)||!heartTitles[N[i].name])return;
    const p=get(i);if(!p)return;
    const married=!!partner(i),bamboo=i===B.bambooId,confessed=married||p.confess;
    return [
      [confessed||p.points>=200,'好感 200'],
      [confessed||p.points>=500,'好感 500'],
      [confessed||(bamboo?p.points>=800:p.points>=700&&p.chapter>=7),bamboo?'好感 800':'好感 700 · 读完第七章'],
      [confessed,bamboo?'结缘后':'表白后'],
      [married,'结缘后 · 限成年玩家']
    ];
  }
  const heartId=(i,k)=>i*heartStages.length+k;
  function heartList(i){
    const route=heartRoute(i);
    if(!route)return '';
    return heading('恋爱剧情','<b>'+route.filter(([ok])=>ok).length+' / 5 可读</b>')+
      '<div class="yPaper yHearts">'+route.map(([ok,req],k)=>
        row('<span class="ySeal">'+B.chapters[k]+'</span>'+heartTitles[N[i].name][k],
          heartStages[k]+' · '+req,act('heart',ok?(k===4?'查看':'阅读'):'未开启',heartId(i,k),'',!ok))
      ).join('')+'</div>';
  }
  function heartScene(i,k){
    if(i!==selected||page!==5||tab!==1||!box.classList.contains('bondSheet')||!heartRoute(i)?.[k]?.[0])return;
    const name=N[i].name;
    return k===4?root.YunChambers?.[name]:root.YunHearts?.[name]?.[k];
  }
  function heartRead(code,admitted=false,reply){
    const i=Math.floor(code/heartStages.length),k=code%heartStages.length;
    if(i!==selected||page!==5||tab!==1||!box.classList.contains('bondSheet'))return;
    const route=heartRoute(i);if(!route?.[k]?.[0])return;
    const p=get(i),name=N[i].name,title=name+' · 恋爱剧情',part=heartTitles[name][k];
    const head='<div class="yHeartTitle">'+thumb(i)+'<div><small>'+B.chapters[k]+'　'+heartStages[k]+'</small><b>'+part+'</b></div></div>';
    const wrap=(state,body)=>reader(title,'<section class="yHeartScene" data-heart="'+code+'" data-part="'+state+'">'+head+body+'</section>');
    if(k===4&&!admitted)return wrap('gate',tip('这是你与'+name+'结缘后的私密故事，含成人亲密描写。仅限年满 18 岁的玩家自愿阅读。')+
      tray(act('close','暂不阅读')+act('heartEnter','我已成年，继续阅读',code,'main')));
    const scene=heartScene(i,k);
    if(!scene){
      const key=k===4?'chambers':'hearts';
      wrap('loading','<div id="heartLoad" role="status">正在取回卷册…</div>');
      const node=document.getElementById('heartLoad');
      loadBook(key,i).then(ok=>{
        if(!node?.isConnected||!document.getElementById('popup').open||read().bonds?.people[i]!==p)return;
        if(!heartRoute(i)?.[k]?.[0]||i!==selected||page!==5||tab!==1)return close();
        if(ok&&heartScene(i,k))return heartRead(code,admitted);
        node.innerHTML=tip('卷册暂未取回，请稍后重试。')+act('heart','重新载入',code,'main');
      });
      return;
    }
    const first=k===2&&i!==B.bambooId&&!p.confess;
    const invitation=k===2&&i===B.bambooId&&!partner(i);
    if(reply===undefined){
      const choices=[0,1].map(c=>act(first?'heartConfess':'heartChoice',safe(scene[1+c*2]),code*2+c)).join('');
      return wrap('ask',prose(scene[0])+
        (first?tip('任选一句即向'+name+'表白。也可以先合卷，等准备好了再来。'):
          invitation?tip('这次回应只影响眼前的对白。之后可以另行确认是否收下引路铃，结为道侣。'):'')+
        '<div class="yReplies">'+choices+'</div>'+tray(act('close',first?'暂不表白':'合卷')));
    }
    const next=k+1,go=route[next]?.[0]?act('heart',heartStages[next]+' ›',code+1,'main'):
      invitation?act('bambooAsk','回应心意',i,'main'):
      k===3?act('tab','去结缘',3,'main'):'';
    wrap('reply',prose(scene[0])+'<blockquote>'+safe(scene[1+reply*2])+'</blockquote>'+prose(scene[2+reply*2])+
      tray(act('heartAgain','换个回应',code)+act('close','合卷')+go));
  }
  function heartAction(action,id,target){
    if(!Number.isSafeInteger(id)||id<0)return;
    // The clock can redraw the list between pointer input and dispatch. Recheck
    // the active profile and route in heartRead. Replies require a live dialog.
    if(action==='heart')return heartRead(id);
    if(!target?.isConnected)return;
    const dialog=document.getElementById('popup');
    const answer=action==='heartChoice'||action==='heartConfess',code=answer?Math.floor(id/2):id;
    const state=action==='heartEnter'?'gate':action==='heartAgain'?'reply':'ask';
    const slot=dialog.querySelector('.yHeartScene[data-heart="'+code+'"][data-part="'+state+'"]');
    if(!dialog.open||!slot?.contains(target))return;
    const i=Math.floor(code/heartStages.length),k=code%heartStages.length;
    if(!answer)return heartRead(code,true);
    if(!heartScene(i,k))return;
    const first=k===2&&i!==B.bambooId&&!get(i).confess;
    if(first!==(action==='heartConfess'))return;
    if(first){
      if(!B.vow(read(),i,0))return;
      changed=true;
    }
    return heartRead(code,true,id%2);
  }
  function story(k,fallback=false){
    const i=selected,p=get(i),v=B.stories[i],r=N[i],more=tale(i);
    if(!p||!B.chapters[k]||k>p.chapter||k===p.chapter&&B.next(read(),p))return;
    if(!more&&!fallback&&!failed.has(i)&&volume('tales')){
      reader(r.book+' · '+B.chapters[k],'<div id="chapterLoad" role="status">正在取回传记…</div>'+act('close','合卷'));
      const node=document.getElementById('chapterLoad');
      loadBook('tales',i).then(ok=>{
        if(node?.isConnected&&document.getElementById('popup').open&&read().bonds?.people[i]===p&&selected===i)
          story(k,!ok);
      });
      return;
    }
    const past=k<p.chapter,branch=Number(B.bit(p.choices,5));
    const [title,...body]=v[k].split('·');
    const friend=!eligible(i),choices=[v[8],(friend&&friendSecondChoice[i])||v[9]];
    const echo=k===6&&more?'<blockquote><small>此前 · '+choices[branch]+'</small>'+more.turn[branch]+'</blockquote>':'';
    const end=k===7?'<blockquote>'+ending(i,10+branch)+'</blockquote>':'';
    const next=past&&k+1<p.chapter;
    const decision=past?(k===5?tip('你的选择 · '+choices[branch]):'')+
      tray((k?act('read','‹ 上一章',k-1):'')+act('close','合卷')+(next?act('read','下一章 ›',k+1,'main'):
        k===7&&more?act('extra','后日谈 ›',1,'main'):'')):
      k===5?tip('此处的选择将改变第七章与尾声。')+tray(act('chapter',choices[0],k,'main')+act('chapter',choices[1],k+10)):
      act('chapter',k===7?(friend?'收录全卷 · 完结':'相知于心 · 完结'):'记入传记',k,'main');
    reader(r.book+' · '+B.chapters[k],cg(i,k>=4?1:0)+heading(title,'<b>'+r.name+'</b>')+echo+
      prose([(friend&&friendChapters[i]?.[k])||body.join('·'),more?.lines[k]].filter(Boolean).join('|'))+end+decision);
  }
  function extra(k,choice){
    const i=selected,p=get(i),part=tale(i)?.extra[k];
    if(!p||!part||p.chapter<extraAt[k])return;
    const [title,intro,left,a,right,b]=part;
    const buttons=choice===undefined?
      '<div class="yReplies">'+act('answer',left,k*2)+act('answer',right,k*2+1)+'</div>':
      '<blockquote>'+[left,right][choice]+'</blockquote>'+prose([a,b][choice])+
      tray(act('extra','重新选择',k,'soft')+act('close','合卷',0,'main'));
    reader(N[i].name+' · '+extraLabels[k],cg(i,k)+heading(title)+prose(intro)+buttons);
  }
  const topicsAt=[0,0,3,5,8];
  const voice=(i,line)=>`<div class="yTalk yVoice">${face(i)}<p>${safe(line)}</p></div>`;
  function conversation(question,opening){
    const i=selected,p=get(i),topics=tale(i)?.talk;
    if(!p||!topics||!B.bit(p.acts,0))return;
    const spouse=!!partner(i);
    const count=topicsAt.filter(ch=>ch<=p.chapter).length+Number(spouse);
    if(question===-1)question=((talked.get(i)??-1)+1)%count;
    if(question!==undefined&&(!topics[question]||question>=count))return;
    const reply=topics[question];
    if(reply)talked.set(i,question);
    const next=topicsAt[count];
    const hint=next?'第'+'一二三四五六七八'[next-1]+'章后再添话题':spouse?'道侣私语已开启':eligible(i)?'结缘后可听道侣私语':'';
    const choices=topics.slice(0,count).map(([ask],k)=>k===question?'':act('ask',(k===5?'私语 · ':'')+ask,k)).join('');
    open(N[i].name+' · 交谈',(reply?'<blockquote class="yQuestion">你问　'+safe(reply[0])+'</blockquote>':'')+
      voice(i,reply?'「'+reply[1]+'」':opening)+(question===5?whisperLink(i,2):'')+
      heading(reply?'再问一句':'想聊点什么？','<small>'+hint+'</small>')+
      '<div class="yReplies">'+choices+'</div>'+
      tray(act('close','告辞')+act('tab','读传记',1,'soft')));
  }
  // Check the current relationship again for every reply. The estate and
  // the profile can point to different partners, and endings survive a split.
  const moments=['约会归来','夜半传音','同榻私语'];
  function canWhisper(i){
    return i===(page===2?partner()?.id:page===5?selected:-1)&&N[i]?.age>=18&&get(i)&&partner(i);
  }
  function whisperLink(i,k){
    if(!canWhisper(i))return '';
    const parts=root.YunWhispers?.[N[i].name],menu=k===undefined;
    return act(menu?'whispers':'whisper','<span>枕边私语</span><small>'+
      (menu?'与'+N[i].name+'独处':moments[k]+(parts?' · '+safe(parts[k][0]):''))+'</small>',
      menu?i:i*moments.length+k,'yNightLink');
  }
  function whispers(i,k,choice){
    if(!canWhisper(i))return;
    const parts=root.YunWhispers?.[N[i].name],title=N[i].name+' · 枕边私语';
    if(!parts){
      const p=get(i);
      reader(title,'<div id="whisperLoad" role="status">正在取回卷册…</div>'+act('close','合卷'));
      const node=document.getElementById('whisperLoad');
      loadBook('whispers',i).then(ok=>{
        if(!node?.isConnected||!document.getElementById('popup').open||read().bonds?.people[i]!==p||!canWhisper(i))return;
        if(ok)return whispers(i,k,choice);
        node.innerHTML=tip('卷册暂未取回，请稍后重试。')+act('whispers','重新载入',i,'main');
      });
      return;
    }
    const header=(name,sub)=>'<div class="yNightTitle">'+thumb(i)+'<div><small>'+sub+'</small><b>'+safe(name)+'</b></div></div>';
    if(k===undefined){
      const list=parts.map(([name],j)=>act('whisper','<small>'+moments[j]+'</small><span>'+safe(name)+'</span>',i*moments.length+j)).join('');
      return reader(title,header('想听哪一段？','同心仙府 · '+N[i].token)+
        '<div class="yReplies yNightList">'+list+'</div>'+
        act('close','改日再叙',0,'soft'));
    }
    if(!parts[k])return;
    const [name,intro,left,a,right,b]=parts[k],scene=i*moments.length+k;
    const reply=choice===undefined?
      '<div class="yReplies yNightList">'+act('whisperReply',safe(left),scene*2)+act('whisperReply',safe(right),scene*2+1)+'</div>':
      '<blockquote>'+safe([left,right][choice])+'</blockquote>'+prose([a,b][choice]);
    reader(title,header(name,moments[k])+prose(intro)+reply+
      tray((choice===undefined?'':act('whisper','换个回应',scene,'soft'))+
        act('whispers','其他私语',i)+act('close','道晚安',0,'main')));
  }
  const scenes={2:0,3:1,4:2,5:3,6:4,8:5,9:6,10:7,11:8};
  function exchange(i,k,msg){
    const line=tale(i)?.day[scenes[k]];
    return line?voice(i,'「'+line+'」')+tip(msg):voice(i,msg);
  }
  function archive(i){
    const p=get(i),r=N[i],notes=tale(i)?.notes;
    open('前尘往事 · '+r.name,heading('相逢')+cg(i)+(notes?row('初识来信',notes[0]):'')+(p.chapter>=5?heading('转折')+cg(i,1):'')+
      (B.bit(p.ending,0)?row('天涯知己',ending(i,B.bit(p.choices,5)?11:10)):'')+
      (eligible(i)&&notes&&(p.token||B.bit(p.ending,1))?row('交换信物 · '+r.token,notes[1]):'')+
      (eligible(i)&&B.bit(p.ending,1)?heading('结缘 · '+r.token)+cg(i,2):'')+
      (B.bit(p.ending,2)?row('隐藏结局 · 岁月回音',ending(i,12)):'')+
      tip('回顾不重复发奖。'));
  }
  function showArrival(){
    // An open encounter pauses party input. Leave active party battles alone.
    if(page===7&&box.classList.contains('bondSheet'))return;
    const pending=B.firstMeetings.find(m=>get(m.id)?.arrival===B.pendingArrival);
    if(pending)firstMeeting(pending.id);
  }
  // Resolve optional text without replaying the interaction or its rewards.
  function storyNote(i,index,fallback=''){
    const line=tale(i)?.notes[index];
    if(line)return prose(line);
    const p=get(i);
    loadBook('tales',i).then(ok=>{
      if(!ok||read().bonds?.people[i]!==p||!document.getElementById('popup').open)return;
      const node=document.getElementById('storyNote'),text=tale(i)?.notes[index];
      if(node&&text&&node.dataset.owner===i+'-'+index)node.innerHTML=prose(text);
    });
    return `<div id="storyNote" data-owner="${i}-${index}">${fallback?prose(fallback):''}</div>`;
  }
  function firstMeeting(i,reply){
    const scene=B.meetingFor(i),p=get(i),r=N[i];
    if(!scene||i===B.bambooId||!p||!read().clears[scene.zone])return;
    const title=G.zones[scene.zone].name+' · '+scene.title;
    const header=`<div class="yIntro">${face(i)}<div><small>${r.sect} · ${r.title}</small><h4>${r.name}</h4><b>${p.arrival?'初始好感 '+scene.points:'《'+r.book+'》序章'}</b></div></div>`;
    const text=opening(i);
    if(!text){
      // A closed loading screen leaves a readable entry in the album. Never
      // let a late response replace another dialog or a newly imported save.
      if(p.arrival===B.pendingArrival){p.arrival=B.archivedArrival;changed=true;save()}
      reader(title,header+tip(scene.clue)+'<div id="arrivalLoad">正在取回初遇卷册…</div>'+tray(act('close','稍后在仙缘录阅读')));
      const node=document.getElementById('arrivalLoad');
      loadBook('tales',i).then(()=>{
        if(!node?.isConnected||!document.getElementById('popup').open||read().bonds?.people[i]!==p)return;
        if(opening(i))firstMeeting(i);
        else node.innerHTML=tip('卷册暂未取回，结识进度已保留。')+act('intro','重新载入',i,'main');
      });
      return;
    }
    if(p.arrival){delete p.arrival;changed=true;save()}
    const replies=text.replies;
    if(reply===undefined){
      reader(title,header+prose(text.story)+'<div class="yReplies">'+
        replies.map(([answer],k)=>act('introReply',answer,i*2+k)).join('')+'</div>'+
        tray(act('close','合卷')+act('profile','去相处',i,'soft')));
    }else{
      const [answer,after]=replies[reply];
      reader(title,header+'<blockquote>你选了「'+safe(answer)+'」</blockquote>'+prose(after)+
        tray(act('intro','另选回应',i,'soft')+act('close','合卷')+act('introBook','读传记',i,'main')));
    }
  }
  function bamboo(revisit=false){
    const i=B.bambooId,p=get(i);
    if(!p)return;
    const romance=eligible(i),choice=romance&&!revisit&&!partner(i)&&p.points>=800;
    const rescue='林中重归寂静。你走了几步，身后忽有铃声，三短一长。拨开竹丛，一条红绳从雾里递了出来。|「别进来！拉住绳子，往你来时的方向走。」|你收紧红绳，循着绳上的结解开最后一道阵扣。雾散时，一名青衣少女跌出阵来，你伸手扶住了她。她还攥着半幅画满岔路的图，手心全是墨。|「我叫许青筠，青篁坞的引路使。山里走失的三个人都送出去了，偏偏把自己落在阵里。」';
    const ending=romance?'她把一对铜铃分开，递给你一枚，又把手缩了回去。|「等一等。谢你救我，是该行个礼的。这只铃却有别的意思。」|她认真行了一礼，抬眼时，脸颊已经红透。|「雾散的那一眼，我就喜欢上你了。你若也愿意，咱们便结为道侣。若想慢慢相识，明日我还来这儿，带你看竹海。」':
      '青筠在图上添了一条细线，把引路铺和你来的山口连了起来。她给你看新画的记号，是一只歪歪扭扭的脚印。|「方才光顾着给别人指路，忘了自己也会迷路。还好有你。」|她用竹叶吹了三短一长。远处传来三声应答，她一下笑了。「他们都到家了！走，咱们也下山。明早你若得空，帮我把这条路上的旧路牌换了吧。」';
    reader('青竹林 · 林深闻铃',cg(i,0)+prose(rescue+'|'+ending)+
      tip('结识许青筠 · 初始好感 800　《竹里有归人》八章可日后阅读。')+
      (choice?tray(act('close','先做朋友')+act('bambooAsk','回应心意',i,'main')):act('close','合卷',0,'main')));
  }
  function romance(i){
    if(!eligible(i))return '';
    const b=data(),p=get(i),r=N[i];
    const m=partner(i);
    if(m)return row('同心相守','结缘于 '+hours(m.wedding),act('partner','回仙府',i,'main'));
    if(i===B.bambooId)return card(row('引路铃 · 一见倾心','好感 800 即可结缘。两枚引路铃就是信物，不消耗白玉簪。',act('bambooAsk','回应心意',i,'main',p.points<800)))+
      tip('可直接结缘，八章传记留待日后阅读。');
    return card(row('一 · 表明心意','好感 700，读完第七章',act('vow',p.confess?'已表白':'表白',0,'',p.confess||p.points<700||p.chapter<7))+
      row('二 · 互赠信物','以白玉簪换取「'+r.token+'」',act('vow',p.token?'已交换':'赠白玉簪',1,'',!p.confess||p.token||!b.gifts[5]))+
      row('三 · 结缘大典','筑基、好感 800、读完八章',act('proposal','立誓',i,'main',!p.token||p.chapter<8||p.points<800||read().lv<9)))+
      tip('当前白玉簪 ×'+b.gifts[5]+' · 赠礼中可用 3 玄铁制作。')+tray(act('daily','打开礼盒',1)+act('tab','查看传记',1));
  }
  const correspondence=[
    ['更鼓未歇','守关人有个老规矩，天明才能换岗。今夜我敲到第三更，才想起首领已经倒了。城头风大，你把披风落在我这儿了。','去城楼接你','替你值最后一更',
      '你到时，秦岳已把铜牌上的旧名一个个擦亮。他把披风拢在你肩上，提灯照出石阶上并着走的两道影子。',
      '秦岳在门边坐下，说好只睡一刻。你敲过最后一声更鼓，他仍睡得很沉。你第一次见他卸下护臂的模样。'],
    ['小楼的旧账','今日大胜，楼里的伙计要给你立张长生牌位。我把他们赶去洗碗了。倒有件正事，那顿庆功酒，算谁的账？','写在我的名下','请当晚守门的人',
      '花知意摊开账本。你名下只有一文钱，她说，多一文怕你还清，少一文又没有下次登门催账的由头。',
      '小楼门口支起两张桌，夜巡的人坐满了长凳。花知意把缺角的算盘往你手里一塞，自己提起了温酒壶。'],
    ['潮汐阵缺了一角','散阵时水面少了一颗星。我算了半夜，才想起你收招时挪了半步。下次潮起，陪我去江口验一验，可好？','顺流放一只纸舟','在浅滩等星星落下',
      '纸舟在回水里转了三圈，正停在你们并肩站过的地方。谢听澜在图上圈起一块空白，写下「留给归舟」。',
      '退潮后，一方旧石碑露出水面，缺角里盛着星光。谢听澜笑着收了阵旗，这一角从此由你来守。']
  ];
  const friendLetters=[
    ['更鼓未歇','首领已退，城头的更鼓还得敲到天明。值守簿上记着十个人的名字，今夜来换班的却有十一人。劳你来核一核。','核对城楼的名册','帮守关人报更',
      '秦岳从铜牌下抽出一张小小的字条。第十一人是来给爷爷送夜饭的孩子，他在簿上端端正正写下自己的名字，差事是「管饭」。',
      '秦岳卸下护臂，把鼓槌交给你。最后一更刚过，守关人便端来一锅热粥。有人从锅底捞出一张油纸，摊开才知是新写的换班表。'],
    ['小楼的旧账','庆功酒的账刚送来，掌柜说桌上多了两副碗筷。劳你帮忙回忆一下，那晚还有哪两位出了力？','查一查送粮的账','问当夜守门的人',
      '账上两车米，落款却是一串歪歪扭扭的脚印。花知意看了半晌，叫伙计撤了两副碗筷，给驮米的两头驴各添一捆鲜草。',
      '值夜的两位老兵还在门口站岗。花知意搬来一张小方桌，叫你去厨房报数。掌柜早就留好了两碗热腾腾的长寿面。'],
    ['潮汐阵缺了一角','散阵时水面少了一颗星。你收招时挪了半步，恰好让开了回水口。下次潮起，能否帮忙在江口测一次水位？','放纸舟测水流','去浅滩查刻度',
      '纸舟绕过三处回水湾，稳稳停在旧渡口前。谢听澜把这条水路描在图上。第二日，码头就贴出了新的行船时刻。',
      '退潮后，一方旧石碑露出水面，碑上还留着百年前的水位。谢听澜拓下刻度，交给村里人比较两次大潮。']
  ];
  function letterText(k){
    const r=N[B.author(k)];
    if(!eligible(r.id))return friendLetters[k];
    return correspondence[k]||['同归','那一刻我听见了你的呼吸。回到仙府，摸到袖中的'+r.token+'，才确信我们都回来了。下回出门，想去哪里？',
      '去个能看见山门的地方','今日不问归期',
      r.name+'选了山门对面的那棵树。你们坐在横枝上，轮流猜测下一盏亮起的灯属于谁家。灯火漫过山腰时，肩头已多了一点暖意。',
      '走到岔路时，你们同时挑了没有路标的一条。'+r.name+'拿出'+r.token+'在掌心转了一圈。「这一回，慢些走。」'];
  }
  function letters(id){
    return (data().memories||[]).map((stage,k)=>{
      const who=B.author(k);if(!stage||!B.canReadMemory(read(),k)||id!==undefined&&who!==id)return '';
      return card(row(N[who].name+' · '+letterText(k)[0],stage===1?'新笺待复':stage<=3?(eligible(who)?'下次游历或约会续写':'下次游历续写'):'同行旧事',act('letter',stage===1?'回信':'重读',k,stage===1?'main':'soft')));
    }).join('');
  }
  function letter(k){
    const stage=data().memories?.[k];if(!stage||!B.canReadMemory(read(),k))return;
    const i=B.author(k),v=letterText(k),choice=stage%2;
    reader(v[0],cg(i,1)+heading(N[i].name+' · 并肩之后')+prose(v[1])+
      (stage===1?tray(act('reply',v[2],k*2,'main')+act('reply',v[3],k*2+1,'soft'))+tip('回信决定下一次游历的后续。也可以稍后回复。'):
      '<blockquote>你回道：'+v[2+choice]+'</blockquote>'+(stage<4?tip(eligible(i)?'相约游历或约会时再续。':'下次游历时再续。'):prose(v[4+choice])))+
      tray(act('profile','去相处',i,'soft')+act('close','收起')));
  }
  function mail(){
    const b=data();
    return letters()+heading('飞剑传书 · '+b.mail.length+' / 40',act('all','收取全部',0,'soft',!b.mail.some(m=>!m.claimed)))+
      (b.mail.map(m=>{
        const i=m.from,r=N[i],p=get(i);
        const first=m.stamp===p.met&&(tale(i)?.notes[0]||root.YunFirstLetters?.[r.name]?.[Number(eligible(i))]);
        const romance=eligible(i);
        const msg=[first||B.ordinaryLetter(read(),i),'途经'+B.places[(i+m.id)%6]+'，得了一份小礼，送你。',
          romance?'我到你洞府门外了，今日有空来坐坐吗？':'我刚到山门，带了份新绘的秘境地图，请道友帮忙核对。',
          '破境遇到瓶颈，若有清心丹，请来助我一臂之力。','历练中遇险，想请你来帮我看看伤势。','想再与你切磋，看看你我进境如何。',
          romance?'听闻山中有奇景，愿与你同游。':'山中发现一处旧道，几位同门打算结队探路。道友可有空？',
          romance?'今夜七宿当空，我在观星台替你留了座。':'今夜七宿当空，观星台东侧可供各宗道友观星。',
          '承你护法，今日已破境！',romance?r.lines[3]:'多谢道友一路相助，随信附上薄礼一份。'][m.kind];
        return card(row(thumb(i)+r.name+' · '+hours(m.stamp),'',act('profile','拜访',i,'soft'))+
          '<p>'+msg+'</p>'+row(B.gifts[m.gift]+' ×1','',act('receive',m.claimed?'已领':'收下',m.id,m.claimed?'soft':'main',m.claimed)));
      }).join('')||tip('还没有来信。去仙缘录结识你的第一位道友。'));
  }

  function partnerList(){
    const s=read(),list=B.visiblePartners(s).sort(byFavor),current=partner();
    if(!current)return;
    const rows=list.map(m=>{
      const i=m.id,chosen=m===current;
      return `<button class="yPerson ySpouse" data-a="y-partner" data-id="${i}" aria-pressed="${chosen}">
        ${thumb(i)}<span><b>${N[i].name}</b><small>${m.dual?'双修 +'+B.pledgeBonus(m)+'%':'双修暂停'} · 信物 ${m.pledge} 级</small>
        <small>${B.canRecall(s,m)?'可共忆':'结缘第 '+(Math.max(0,B.today(s.clock)-B.today(m.wedding))+1)+' 日'}${chosen?' · 当前':''}</small></span></button>`;
    }).join('');
    open('道侣名录 · '+list.length+' 位','<div class="yGrid ySpouses">'+rows+'</div>');
  }
  // A failed tile uses that character’s original battle sheet, including in the Pixi entry.
  const garden=document.documentElement.dataset.garden,missingTiles=new Set();
  if(garden)box.addEventListener('error',e=>{
    const img=e.target;
    if(!img.matches?.('.yGarden i[data-tile] > img'))return;
    const cell=img.parentElement;
    missingTiles.add(cell.dataset.tile);
    cell.style.backgroundImage='url('+cell.dataset.sheet+')';
    cell.removeAttribute('data-tile');img.remove();
  },true);
  function gardenFigure(slot){
    const {name,cols,rows,row}=root.YunScenery.dotActor(slot);
    const sheet=root.YunScenery.sheetUrl(name);
    // Relative URLs must resolve against the entry page, not the packed CSS folder.
    const style=`background-size:${cols*100}% ${rows*100}%;background-position:0% ${row*100/(rows-1)}%`;
    const tile=garden&&!missingTiles.has(String(slot))?`<img alt="" decoding="async" src="${base}${garden}/${slot}.webp">`:'';
    return `<i aria-hidden="true" data-sheet="${sheet}" ${tile?'data-tile="'+slot+'"':''} style="${style}${tile?'':';background-image:url('+sheet+')'}">${tile}</i>`;
  }
  function estate(){
    const b=data(),s=read(),m=partner();
    const souvenir=G.Atlas?.estate?.(s);
    const keepsake=(souvenir?card(row('十境旧物',souvenir,act('duo','地方志',2))):'')+(G.Training?.estate?.(s,{travelScene,thumb})||'');
    if(!m)return keepsake+card(heading('仙府待归')+cg(eligible(2)?2:1)+tip('结缘后入住')+
      act('page','前往仙缘录',0,'main'))+afterlife();
    const i=m.id,r=N[i],days=Math.max(0,B.today(s.clock)-B.today(m.wedding));
    const list=B.visiblePartners(s),pos=list.indexOf(m),count=list.length;
    const picker=`<div class="yPartnerNav">
      ${count>1?act('partner','上一位',list[(pos+count-1)%count].id,'soft'):''}
      ${act('partners','道侣名录 · '+count+' 位',0,'yRosterBtn')}
      ${count>1?act('partner','下一位',list[(pos+1)%count].id,'soft'):''}</div>`;
    return picker+`<div class="yEstate e${m.home}">
      <div class="yGarden" role="img" aria-label="与${r.name}同游仙府">
        ${gardenFigure(s.sex==='female'?1:0)}${gardenFigure(i+2)}
      </div><b>${safe(s.name)}　与　${r.name}</b><span>结缘第 ${days+1} 日 · ${label(i)}</span></div>`+
      strip(['竹影小筑','听雪阁','海棠轩'],m.home,'house')+keepsake+
      whisperLink(i)+
      card(row('同心双修 · '+(m.dual?'+'+B.pledgeBonus(m)+'%':'已暂停'),'当前静修加成 +'+B.bonus(s)+'%（取最高值）',act('household',m.dual?'暂停双修':'开始双修',0,'main'))+
      row(r.token+' · '+m.pledge+' / 14','每两级修速 +1% · 优先用 2 花笺，否则 3 勋章',act('household','精进',4,'',m.pledge>=14||m.petals<2&&b.medals<3))+
      row('结缘纪念 · '+n(m.petals)+' 花笺','每 7 日共忆 · 花笺 +2，提升好感',act('household','共忆',5,'',!B.canRecall(s,m))))+
      tray(act('profile','拜访道侣',i,'main')+act('archive','结缘绘卷',i)+act('separate','解除关系',i,'warn'))+
      afterlife();
  }
  function afterlife(){
    const b=data(),next=B.flyingPartner(b);
    const companion=!b.ascend&&next>=0?' · '+N[next].name+'同行':'';
    return heading('云外仙途')+card(row('一 · 叩问仙门','渡劫九重 · 首领首胜 · 一名满好感且传记圆满的同伴'+companion,act('ascend',b.ascend?'已叩门':'叩仙门',0,'',!!b.ascend))+
       (b.ascend?row('二 · 与'+N[b.flying].name+'同行','击败混沌天龙',act('ascend',b.ascend===2?'已飞升':eligible(b.flying)?'携手飞升':'结伴飞升',1,'main',b.ascend===2)):'')+
       (b.ascend===2?row('仙界 · 云外来客','司命与云梦瑶在云阶尽头相迎。',act('epilogue','重温')):''));
  }
  // Selection is presentation state. An active raid keeps its own frozen lineup.
  let focusedMember=-1,replacingMember=-1;
  function planChoice(id,title,selected){
    return `<button type="button" data-a="y-bossPlan" data-id="${id}" aria-pressed="${selected}">${title}</button>`;
  }
  // The preview and the battle use the same party order, including after
  // a substitution. The hero has a spell loadout rather than a strategy.
  function bossPlan(kind,id,order='',label=''){
    const s=read(),b=data();
    if(!b.party.length&&!order)return '';
    const auto=B.usesBossPlan(s,kind),plans=B.bossPlans(s,kind,id);
    const members=b.party.map((member,i)=>
      `<span data-member="${member}" data-plan="${plans[i]}"><b>${N[member].name}</b>${B.strategies[plans[i]]}</span>`).join('');
    const scope=kind===4?'七宿悬赏':'世界首领与试阵';
    const mode=auto?'按首领布阵':'战术偏好';
    const title=label||(order?'出手顺序':'当前战术');
    return `<details class="yBossPlan" data-kind="${kind}" data-target="${id}">
      <summary><span>${title}</span>${members?'<b>'+mode+'</b>':''}
        ${b.raid&&!b.raid.status?'<small>本场已锁定，下场生效</small>':''}</summary>
      ${members?`<div class="yPlanBar" role="group" aria-label="${scope}的战术">
        ${planChoice(kind*10,'战术偏好',!auto)}${planChoice(kind*10+1,'按首领布阵',auto)}
      </div>
      <div class="yPlanMembers" aria-live="polite">${members}</div>
      ${auto?'<small class="yPlanReason">'+safe(B.bossPlanReason(s,kind,id))+'</small>':''}
      <small>${auto?'保留个人偏好，队员不变':'可在仙盟逐人调整战术'}</small>`:''}
      ${order?'<div class="yPlanOrder">'+order+'</div>':''}
    </details>`;
  }
  function teamPlans(s){
    if(!data().party.length)return '';
    const world=worldSelection(),hunt=B.huntInfo(s);
    const star=teamFrom===8&&starDay===hunt.day&&starId>=0?starId:hunt.id;
    return bossPlan(0,world,'','世界 · '+B.bosses[world][0])+bossPlan(4,star,'','七宿 · '+B.stars[star].name);
  }
  function switchPlan(code,button){
    const panel=button?.closest('.yBossPlan');
    if(!panel||!button.isConnected||![0,1,40,41].includes(code))return;
    const kind=Math.floor(code/10),id=Number(panel.dataset.target),enabled=!!(code%10);
    if(Number(panel.dataset.kind)!==kind||![3,4,8].includes(page))return;
    const s=read(),before=B.usesBossPlan(s,kind);
    if(enabled===before)return;
    if(!B.setBossPlan(s,kind,enabled))return notify('暂时无法切换布阵');
    if(!save()){
      B.setBossPlan(s,kind,before);
      return notify('存档写入失败，已保留原布阵');
    }
    // The confirmation stays open and the existing challenge buttons keep
    // their original target. Never call begin or reopen the fight from here.
    const dialog=panel.closest('#popup');
    if(dialog)panel.outerHTML=bossPlan(kind,id,panel.querySelector('.yPlanOrder')?.innerHTML);
    draw();
    const updated=(dialog||box).querySelector(`.yBossPlan[data-kind="${kind}"][data-target="${id}"]`);
    updated?.setAttribute('open','');
    updated?.querySelector('.yPlanBar [aria-pressed=true]')?.focus?.({preventScroll:true});
  }
  // An interruption takes precedence over optional spending. A maxed-out
  // companion can still be injured, but has no further breakthrough to buy.
  function allyState(p,medals){
    if(p.need===2)return 'hurt';
    const cost=B.levelPrice(p.lv);
    if(!cost)return '';
    return p.need===1?'bottleneck':medals>=cost?'ready':'';
  }
  const allyLabels={bottleneck:'瓶颈',hurt:'负伤',ready:'可突破'};
  function allyHelp(i,p){
    if(!p.need||p.need===1&&!B.levelPrice(p.lv))return '';
    const hurt=p.need===2,available=read().pills[2]>0;
    const cost=available?'清心丹 ×1':'清心丹不足，需 1 枚';
    const effect=hurt?'只疗伤，不提升境界':'突破至'+G.rank(p.lv+1);
    return `<div class="yAllyHelp" data-need="${p.need}">${row(hurt?'历练负伤':'突破瓶颈','<span>'+cost+'</span> <span>'+effect+'</span>',
      act('allyAid','出手相助',i+100*p.need,'main',!available))}</div>`;
  }
  function teamSlot(s,id,firstVacancy){
    if(id===-2)return `<button class="yBtn ySlot yVacant" data-a="y-choose" data-id="0" aria-label="邀请道友"><b aria-hidden="true">＋</b>${firstVacancy?'邀请':''}</button>`;
    const hero=id===-1;
    const name=hero?safe(s.name):N[id].name,role=hero?'主角':B.roles[N[id].role];
    const art=hero?'<i class="sprite s0"></i>':face(id);
    const state=hero?'':allyState(s.bonds.people[id],s.bonds.medals);
    return `<button class="yBtn ySlot" data-a="y-${hero?'hero':'focusMember'}" data-id="${id}"${hero?'':' aria-pressed="'+(focusedMember===id)+'"'}>
      <span class="yTeamArt" aria-hidden="true">${art}</span><b>${name}</b><small>${role}</small>
      ${state?'<span class="yAllyBadge" data-state="'+state+'">'+allyLabels[state]+'</span>':''}</button>`;
  }
  function teamDetail(b){
    const id=focusedMember,r=N[id];
    if(!r)return tip('好感 200，读完传记第三章，邀 1 人即可组队。');
    const p=b.people[id],ready=allyState(p,b.medals)==='ready';
    return `<div class="yTeamDetail">
      <div class="yTeamBar"><strong>${r.name}</strong><span class="yTeamRole">${B.roles[r.role]}</span><small>${G.rank(p.lv)}</small>
        ${act('swapMember','更换 ›',id,'yTeamLink')}</div>
      <div class="yTeamSkills"><span>${r.skill} · ${heritageName(id)}</span><span>战术偏好 · ${B.strategies[b.strategy[id]]}</span></div>
      ${ready?'<small class="yAllyReady">可突破至'+G.rank(p.lv+1)+' · 需 '+B.levelPrice(p.lv)+' 勋章</small>':allyHelp(id,p)}
      <div class="yTeamActions">${act('arts','功法',id)}${act('upgrade','培养·战术',id,'yTeamTrain')}${act('up','前移',id,'',b.party[0]===id)}${act('join','撤下',id)}</div>
    </div>`;
  }
  // The lobby is a read-only overview. Only a combat page may start a match.
  const wallPending=()=>{
    const report=read().bonds?.wall?.report;
    return !!report&&!report.seen;
  };
  const busy=()=>!!read().bonds?.raid||wallPending();
  const allyCounter=()=>{
    const count=allyNeeds();
    return count?'<span class="allyCount" aria-label="'+count+' 位队友待相助">'+count+'</span>':'';
  };
  function partySlot(s,id){
    if(id===undefined)return act('partyInvite','<i aria-hidden="true">＋</i><span>邀请</span>',0,'yPartySlot empty');
    const hero=id===-1,p=hero?null:get(id),state=p&&allyState(p,s.bonds.medals);
    const name=hero?safe(s.name):N[id].name;
    return act(hero?'hero':'partyMember',thumb(id)+'<span>'+name+'</span>'+
      (state&&state!=='ready'?'<i class="dot" aria-label="'+allyLabels[state]+'"></i>':''),id,'yPartySlot');
  }
  function partyHub(){
    const s=read(),b=data(),m=b.raid,h=B.huntInfo(s),boss=worldFight()?.target??worldSelection();
    const siege=wall?.status()??{subtitle:'暂未开放',weekName:''};
    const roster=[-1,...Array.from({length:B.raidFormat.max-1},(_,i)=>b.party[i])];
    const status=m?(m.status?'report':'live'):'';
    const family=B.raidFor(m)?.family,world=family==='world'?status:'',star=family==='star'?status:'';
    const tower=m?.formation!==undefined?status:'';
    const hunt=h.best?'今日最高 '+rewardPct(h.best)+(h.box?' · 宝匣已领':' · 半血得宝匣'):'今日尚未挑战';
    const huntTarget=star?m.target:h.id;
    const cards=[];
    function add(type,label,tag,info,art,action,id,current,claim=false){
      const text=current?(current==='live'?'继续战斗':'查看战报'):claim?'神装可领':'';
      const badge=text?'<i class="raidBadge '+(current||'')+'" role="img" aria-label="'+text+'"></i>':'';
      const desc=text||info;
      const html=btn(action,art+'<span><small>'+tag+'</small><strong>'+label+'</strong><span>'+badge+desc+'</span></span>',
        'yPartyCard '+type+(current?' pending':''),id);
      if(current)cards.unshift(html);else cards.push(html);
    }
    add('wall','剑气长城','妖界攻城'+(siege.weekName?' · '+siege.weekName:''),siege.subtitle,wall?.scenery?.()||'','y-page',10,siege.state);
    add('world','世界首领',B.bosses[boss][0],s.lv<B.bossLevel(B.worldIds[0])?'筑基期开启':
      B.worldRemaining(s)?'今日剩余 '+B.worldRemaining(s)+' / '+B.worldLimit+' 次':'可免费试阵',worldArt(boss),'y-page',world?7:4,world);
    add('star','七宿悬赏',(huntTarget===h.id?'今日':'上次')+' · '+B.stars[huntTarget].name,s.lv<9?'筑基期开启':hunt,starArt(huntTarget),'y-starHunt',8,star,canClaim());
    if(s.paths.floor===81)add('tower','通天塔 · 每周变阵','','已登顶','',tower?'y-returnFight':'x-go',8,tower);
    return '<section class="yParty">'+
      heading('出战阵容'+allyCounter(),'<div class="plLinks">'+btn('player-open','玩家好友','yBtn plDoor',boss)+act('page','调整阵容 ›',3,'yPartyTeam')+'</div>')+
      '<div class="yPartyLineup">'+roster.map(id=>partySlot(s,id)).join('')+'</div>'+
      (m&&!world&&!star&&!tower?resume():'')+
      '<div class="yPartyCards">'+cards.join('')+'</div></section>';
  }
  function alliance(){
    const s=read(),b=data(),party=b.party;
    if(!party.includes(focusedMember))focusedMember=party[0]??-1;
    const back=teamFrom===8?'七宿悬赏':teamFrom===4?worldSelectionName():teamFrom===10?'剑气长城':teamFrom==='tower'?'通天塔':'';
    const combo=party.length?B.comboName({pair:B.combo(s,party)},s):'';
    return `<section class="yTeam">
      ${back?teamFrom==='tower'?act('backTower','‹ 返回通天塔',0,'yTeamBack'):act('page','‹ 返回'+back,teamFrom,'yTeamBack'):''}${busy()?resume():''}
      ${heading('出战阵容 <span>'+(party.length+1)+' / 5</span>'+allyCounter(),act('shop','勋章阁 ›',0,'yTeamLink yTeamShop'))}
      <div class="yFormation">${[-1,...Array.from({length:4},(_,k)=>party[k]??-2)].map((id,k)=>teamSlot(s,id,k===party.length+1)).join('')}</div>
      ${teamDetail(b)}
      ${teamPlans(s)}
      <div class="yTeamBar yTeamCombo">${combo?`<span><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 20c0-4 3-6 7-6s7 2 7 6m-1-7c4 0 7 2 7 5M15 4a4 4 0 0 1 0 8"/></svg>合击</span><strong>${combo}</strong>`:''}${act('links','人物关系 ›',0,'yTeamLink')}</div>
    </section>`;
  }
  function invite(swap=-1){
    const b=data(),party=b.party;
    replacingMember=party.includes(swap)?swap:party.length===4?focusedMember:-1;
    const replacing=party.includes(replacingMember);
    const available=N.filter(r=>get(r.id)&&!party.includes(r.id));
    const ready=r=>get(r.id).chapter>=3&&get(r.id).points>=200;
    const rows=(people,ok)=>people.map(r=>{
      const p=get(r.id);
      const help=p.points>=200&&p.chapter<3?(p.chapter===2?'去读第三章':'读传记'):'去拜访';
      const action=ok?act(replacing?'replaceMember':'join',replacing?'替换':'加入',r.id,'main'):act('visitInvite',help,r.id,'soft');
      return row(thumb(r.id)+r.name+' · '+B.roles[r.role],ok?r.skill+' · '+heritageName(r.id):'好感 '+p.points+'/200 · 已读 '+p.chapter+' 章',action);
    }).join('');
    const candidates=available.filter(ready),others=available.filter(r=>!ready(r));
    const requirements=tip('好感 200 · 传记第三章 · 下场生效');
    const distance=r=>Math.max(0,200-get(r.id).points)/200+Math.max(0,3-get(r.id).chapter)/3;
    others.sort((l,r)=>distance(l)-distance(r));
    const closest=candidates.length?[]:others.splice(0,1);
    const visits=others.length?`<details class="yInviteLocked"><summary>尚未达标 · ${others.length} 位</summary>${candidates.length?requirements:''}${rows(others,false)}</details>`:'';
    open(replacing?'替换'+N[replacingMember].name:'邀请道友',
      (candidates.length?rows(candidates,true):closest.length?requirements+rows(closest,false):
        tip('尚无可邀请的道友，先去仙缘录结识新朋友。'))+visits+
      act('visitInvite','前往仙缘录结识道友 ›',-1,'yTeamInvite'));
  }
  function teamInviteResume(){invite(replacingMember)}
  function links(){
    open('故人之间',tip('两人均为挚友即可共叙。')+
      B.links.map(([a,c,title,name,desc],k)=>card(row(N[a].name+' × '+N[c].name,title+' · '+name+' · '+desc,
        act('joint',B.bit(data().joints,k)?'回顾':'共叙',k,'',!B.bit(data().joints,k)&&!B.activeLinks(read(),a,c))))).join(''));
  }
  function heritageName(i){
    const p=get(i);
    return p.points<B.companionUnlock[0]?'待解锁':B.companionInfo(G,i,B.companionChoice(p)).name;
  }
  function companionLine(i){
    const p=get(i),info=B.companionInfo(G,i);
    return row('传承 · '+heritageName(i),'被动 · '+info.passive+(p.points<600?'（600 好感解锁）':''),
      act('arts','查看功法',i,'soft'));
  }
  function companionArts(i){
    const p=get(i),r=N[i];
    if(!p||!r)return;
    const choice=B.companionChoice(p),info=B.companionInfo(G,i,choice);
    const pending=(p.choice??0)!==choice;
    const options=B.companionUnlock.map((need,k)=>{
      const art=B.companionInfo(G,i,k),locked=p.points<need,on=!locked&&k===choice;
      return `<button class="yHeritage" data-a="y-setArt" data-id="${i*3+k}" aria-pressed="${on}" ${locked||on&&!pending?'disabled':''}>
        <span><strong>${art.name}</strong> · 冷却 ${art.cd} 轮<small>${art.text}</small></span>
        <span><b>${locked?'待解锁':on?pending?'设为常用':'已装配':'装配'}</b><small>${need} 好感</small></span>
      </button>`;
    }).join('');
    const entry=(title,effect,need)=>`<div class="yArtTrait"><strong>${title}</strong>`+
      `<b>${need?p.points>=need?'已生效':need+' 好感解锁':'冷却 '+info.signatureCd+' 轮'}</b><small>${effect}</small></div>`;
    open(r.name+' · 功法',`<section class="yCompanionArts">`+
      heading(r.sect+' · '+B.roles[r.role],'<b>好感 '+p.points+' / 1000</b>')+
      (p.chapter<3||p.points<200?tip('好感达到 200 并读完传记第三章即可入队。'):'')+
      card(entry('专属 · '+r.skill+' '+p.skill+' 重','第 '+info.readyOn+' 轮就绪。'+info.signatureText)+
        entry('被动 · '+info.passive,info.passiveText,600)+entry('专属强化',info.mastery,1000))+
      heading('传承功法','<b>三选一 · 免费切换</b>')+
      (pending?tip('好感恢复到 '+B.companionUnlock[p.choice]+' 时会自动换回「'+B.companionInfo(G,i,p.choice).name+'」。重新装配可取消。'):'')+
      options+
      tip('切换后下场生效')+
      tray(act('upgrade',data().party.includes(i)?'培养与战术':'培养道友',i)+act('close','完成',0,'main'))+'</section>');
  }
  function partyPreview(before,after){
    return '<span class="yPartyPreview">'+[['攻击','atk'],['防御','def'],['气血','hp']].map(([name,k])=>
      '<span>'+name+' '+n(before[k])+(after?' → <b>'+n(after[k])+'</b>':'')+'</span>').join('')+'</span>';
  }
  function equipmentPreview(i,p,q,full=false){
    if(p.gear>=10)return '装备等级已满';
    const gift=B.giftEquipment(p,q);
    const a=B.companionStats(G,i,p),b=B.companionStats(G,i,{...p,...gift});
    const info='装备等级 +'+(gift.gear-p.gear)+'（'+p.gear+' → '+gift.gear+' 级）<br>出战系数 · 装备 +'+
      (b.gear-a.gear)+' 个百分点'+(b.favor>a.favor?'，好感 +'+(b.favor-a.favor)+' 个百分点':'');
    return full?info+'<br>好感 '+p.points+' → '+gift.points+' · 系数 '+a.percent+'% → '+b.percent+'%'+partyPreview(a,b):info;
  }
  let shownTraining;
  function trainingRow(i,from){
    const p=get(i),rank=p.skill,cost=B.skillPrice(rank),rose=from!=null&&rank>from;
    const a=B.companionStats(G,i,p),b=cost?B.companionStats(G,i,{...p,skill:rank+1}):null;
    const preview=b?'下一重 · 出战系数 '+a.percent+'% → '+b.percent+'%（+'+(b.percent-a.percent)+' 个百分点）':
      '已满重 · 出战系数 '+a.percent+'%';
    const prefs=rose&&fxPrefs?.();
    const animate=rose&&!document.hidden&&!read().reduced&&!prefs?.reduced&&!prefs?.eco;
    const steps=Array.from({length:B.trainingPrices.length+1},(_,k)=>
      '<i class="'+(k<rank?'filled':'')+(rose&&k===rank-1?' newest':'')+'"></i>').join('');
    const price=act('spend',cost?cost+' 残页':'已满重',i,'',!cost||data().shards<cost);
    const ranks=rose?from+' 重 → <b>'+rank+' 重</b>':rank+' 重';
    const label=rose?(cost?'功法精进':'功法圆满')+' · 残页 −'+B.skillPrice(from)+'<br>':'';
    return `<div class="yRow yTraining${cost?'':' mastered'}${animate?' imprinted':''}">
      <div role="status"><strong>${N[i].skill}<span>${ranks}</span></strong>
        <span class="ySkillMarks" aria-hidden="true">${steps}</span><small>${label}${preview}</small></div>${price}</div>
      <div class="yPartyQuote">${partyPreview(a,b)}
        <details><summary>出战系数明细</summary>基础 85% · 资质 +${a.aptitude}% · 好感 +${a.favor}% · 装备 +${a.gear}% · 专属 +${a.skill}%
          <br>装备每级、专属每重各加 4 个百分点。${a.nextFavor?'好感达到 '+a.nextFavor+' 时再加 1 个百分点。':'好感加成已满。'}</details>
      </div>`;
  }
  function upgrade(i,previousSkill){
    const p=get(i),b=data();
    if(!p)return;
    detail=i;
    const level=B.levelPrice(p.lv);
    const steps=level?partyPreview(B.companionStats(G,i,p),B.companionStats(G,i,{...p,lv:p.lv+1})):'';
    const effect=p.need===2?'，同时疗伤':p.need===1?'，不消耗清心丹':'';
    shownTraining={i,skill:p.skill,lv:p.lv,need:p.need};
    open(N[i].name+' · 培养',row(thumb(i)+G.rank(p.lv),'勋章 '+b.medals+' · 残页 '+b.shards,act('profile','拜访',i))+
      card(companionLine(i)+trainingRow(i,previousSkill)+
      allyHelp(i,p)+row('道友突破',level?'提升至'+G.rank(p.lv+1)+effect+steps:'境界圆满',
        act('spend',level?(p.need?'或用 ':'')+level+' 勋章':'已满级',100+i,'',!level||b.medals<level))+
      row('金缕锦衣','专属金饰与立绘衣色',act('spend',p.style?'已穿戴':'6 勋章',500+i,'',p.style||b.medals<6)))+
      (b.party.includes(i)?heading('战术偏好')+tray(B.strategies.map((t,k)=>act('strat',t,i*10+k,b.strategy[i]===k?'sel':'')).join(''))+
        (B.usesBossPlan(read(),0)||B.usesBossPlan(read(),4)?tip('个人偏好会保留。已按首领布阵的场次，切回「战术偏好」后再开战即可使用。'):'')+
        tip(`护卫时自身基础伤害按 ${B.guardTactic.damage}% 计算，为目标附加自身防御 ${B.guardTactic.shield}% 的护盾。破盾留招只保留专属，等敌方有盾或最后三轮再用。半血和濒危救援在释放专属时触发，救援线为 50% 和 25%。`):''));
  }
  function shop(){
    const b=data();
    open('仙盟勋章阁',heading('珍礼 · 每件 2 勋章','持有 '+b.medals+' 勋章')+
      tray(B.gifts.map((g,k)=>act('spend',g,200+k,'',b.medals<2)).join(''))+
      heading('首胜称号')+tip(B.worldIds.map(i=>B.bit(b.victories,B.victoryId(i))?B.bosses[i][3]:'').filter(Boolean).join(' · ')||'首次击败世界首领可解锁'));
  }
  function resume(){
    if(wallPending()){
      const live=wall?.status().state==='live';
      return card(row('剑气长城',live?'守城中':'战报待看',act('page',live?'继续战斗':'查看战报',10,'main')));
    }
    const m=data().raid;
    return m?card(row(B.nameOf(m),'第 '+m.turn+' 轮 · '+(m.status?'已结算':'进度已保存'),act('page',m.status?'查看战报':'继续战斗',7,'main'))):'';
  }
  const form=m=>m.formation!==undefined?'通天塔 · '+B.floorFor(m.when,m.formation)+' 层':B.difficultyNames[m.difficulty||0]+(m.drill?' · 试阵':'');
  function forgeGoal(id,feature=false){
    const index=B.worldIds.indexOf(id),{gear,ore,owned,ready}=G.X.bossRecipe(read(),index);
    const state=owned?'已铸成':ready?'可铸造':ore>=gear.need?'锻材已齐':'';
    if(feature){
      return `<div class="yWorldGoal">
        <div class="yWorldRow"><strong>${gear.name}${state?'<b> · '+state+'</b>':''}</strong>${act('rewardList','全部奖励 ›',id,'yWorldLink')}</div>
        <div class="yWorldRow"><span>${gear.ore}　${n(ore)} / ${gear.need}</span>${btn('x-bossRecipe','查看配方 ›','yBtn yWorldLink',index)}</div>
      </div>`;
    }
    return `<div class="yForgeGoal"><span><strong>${gear.name}</strong> · ${state||'还差 '+(gear.need-ore)+' 份'}
      <small>${gear.ore} ${n(ore)} / ${gear.need}</small></span>${btn('x-bossRecipe','查看配方','yBtn soft',index)}</div>`;
  }
  // Quote the same integer cutoffs as settlement. Medals can grow between
  // two material tiers, so label them as the minimum at each breakpoint.
  function lootPreview(id){
    const gear=G.X.bossGear[B.worldIds.indexOf(id)],cleared=B.bit(data().victories,B.victoryId(id));
    const rows=[...B.rewardSteps,null].map(step=>{
      const r=B.worldLoot(id,step===null?100:step||1,100,step===null);
      const label=step===null?'击败':step?step+'%':'有伤害';
      return `<tr><th scope="row">${label}</th><td>${r.ore}</td><td>${n(r.stones)}</td><td>${r.iron}</td><td>${r.medals}</td><td>${r.shards}</td></tr>`;
    }).join('');
    return `<details class="yRaidRules yLootTable" open><summary>正式战奖励 · 各伤害档明细</summary>
      <table aria-label="${gear.ore}与常规奖励"><thead><tr><th>本体</th><th>锻材</th><th>灵石</th><th>玄铁</th><th>勋章</th><th>残页</th></tr></thead>
      <tbody>${rows}</tbody></table>
      ${id===3?'<small><b>幽冥领域</b>中，魔尊自损不计入全队累计伤害。「击败」行按满额输出（100%）举例，勋章和残页按实际输出结算。</small>':''}
      <small>按全队本体累计伤害取最高档，回血不扣进度，最多计满一条血。勋章列出刚达标时的数量，随伤害递增。100% 未击败只结算 6 份，未造成有效伤害无奖励。</small>
      <small>击败另得凤凰翎羽 ×1。参战道友好感各 +10，有效未胜各 +2。</small>
      <small>${cleared?'首胜已领':'首胜另赠'} · ${gear.ore} ×${B.firstOre}、勋章 +5${id===8?'':'、残页 +3'}、称号「${B.bosses[id][3]}」</small></details>`;
  }
  // Selection belongs to this character's open UI only. Never persist a preview
  // in the save or change an in-progress fight when inspecting another boss.
  let worldRole,worldFocus;
  function rememberWorld(id){
    if(!B.worldIds.includes(id))return;
    worldRole=read();worldFocus=id;
  }
  function worldSelection(){
    const s=read();
    if(worldRole!==s)rememberWorld(worldFight()?.target??B.worldIds.reduce((last,id)=>
      s.lv>=B.bossLevel(id)?id:last,B.worldIds[0]));
    return worldFocus;
  }
  const worldSelectionName=()=>B.bosses[worldSelection()][0];
  const worldRealm=id=>G.realms[B.bossLevel(id)/9]+'期';
  function worldArt(id){
    const key=id===8?'dot/l35':'bonds/b'+id;
    const url=root.YunScenery?.sheetUrl?.(key)??prefix+'art/'+key+'.webp';
    return `<i aria-hidden="true" style="background-image:url(${url})${id===8?';image-rendering:pixelated':''}"></i>`;
  }
  function worldList(){
    const s=read(),b=data(),chosen=worldSelection();
    open('切换首领',tip('八位首领每日共享 '+B.worldLimit+' 次挑战，北京时间零点刷新。可先查看尚未开放的首领。')+
      '<div class="yWorldPick">'+B.worldIds.map((id,index)=>{
        const best=id===8?b.wolfBest:b.honors?.[id],won=B.bit(b.victories,B.victoryId(id));
        return `<button data-a="y-pickWorld" data-id="${id}" class="yBoss" aria-pressed="${id===chosen}">
          ${worldArt(id)}<span><b>${B.bosses[id][0]}${won?' · 已胜':''}</b>
          <small>${worldRealm(id)}${s.lv<B.bossLevel(id)?'开放':''} · ${G.X.bossGear[index].ore}</small>
          ${best?'<small>试炼 · '+B.bosses[id][3]+'　最快 '+best+' 轮</small>':''}</span>
          <span>${id===chosen?'已选':'选择 ›'}</span></button>`;
      }).join('')+'</div>');
  }
  function worldActions(id,left){
    const s=read(),b=data();
    if(busy())return '<div class="yWorldActions">'+resume()+'</div>';
    const locked=s.lv<B.bossLevel(id);
    if(!b.party.length&&!locked){
      return '<div class="yWorldActions"><small>邀请一名挚友即可'+(left?'挑战或':'')+'免费试阵。</small>'+tray(act('page','去组队',3,'main'))+'</div>';
    }
    const lock=B.lock(s,0,id),drillLock=B.lock(s,0,id,true);
    const hint=locked?'达到'+worldRealm(id)+'后可挑战或免费试阵。':'';
    const sword='<svg class="ico" aria-hidden="true"><use href="#i-sword"/></svg>';
    const start=!left?'已用完':lock?'未开放':sword+'挑战首领';
    return `<div class="yWorldActions">${hint?'<small>'+hint+'</small>':''}${tray(
      act('rehearse','免费试阵',id,'',!!drillLock)+
      act('prep',start,id,'main',!!lock))}</div>`;
  }
  function raidTeam(team,invite=false,style=''){
    return `<div class="yWorldRow yWorldTeam${style}"><strong>出战阵容 <span>${team.length} / 5</span></strong>
      <span aria-label="${team.map(k=>k<0?'主角':N[k].name).join('、')}">${team.map(thumb).join('')}</span>
      ${invite?'<small>邀请 1 位挚友即可出战</small>':team.length>1||style?act('page',team.length>1?'调整队伍 ›':'去组队 ›',3,'yWorldLink'):''}</div>`;
  }
  function world(){
    const s=read(),b=data(),id=worldSelection(),index=B.worldIds.indexOf(id),left=B.worldRemaining(s);
    const [title]=B.bosses[id],won=B.bit(b.victories,B.victoryId(id));
    const scene=[0,6,7,2,3,4,2,9][index],team=[-1,...b.party];
    const quota=left?'今日剩余 <b>'+left+'</b> / '+B.worldLimit+' 次':'今日次数已用完';
    return `<div class="yWorldScroll">
      <div class="yWorldRow"><span class="yWorldQuota">${quota} <span>八位共享</span></span>
        ${act('shop','勋章阁 ›',0,'yWorldLink')}</div>
      <div class="yWorld" data-boss="${id}" style="${travelScene(scene)}">
        <div><small>${worldRealm(id)}${won?' · 已胜':''}</small><h3>${title}</h3>${act('worldList','⇄　切换首领')}</div>
        ${worldArt(id)}
      </div>
      ${raidTeam(team)}
      ${bossPlan(0,id)}
      ${forgeGoal(id,true)}
      <details class="moreInfo battleOptions" data-fold="boss-${id}"><summary>战前详情 · 破招与试阵对比</summary>
        ${worldIntro(id)}
        <div class="plLinks">${btn('player-seek','求阵','yBtn',id)}${btn('player-send','分享布阵','yBtn',id,!b.party.length)}</div>
        ${!busy()&&b.party.length?act('compareDrill','试阵对比',id,'',!!B.lock(s,0,id,true)):''}
      </details>
    </div>`+worldActions(id,left);
  }
  const raidStage=m=>!practice&&B.raidStage(m);
  const starRaid=m=>B.raidFor(m)?.family==='star';
  const scopeLabel=spec=>({single:'单体',pair:'双人',all:'全队'})[spec.scope];
  function worldIntro(id,preparing=false){
    const spec=B.signature(id),stats=B.raidBoss(0,id).stats();
    return B.breakIntro(id)+'<details class="bossIntro"><summary>首领介绍与技能</summary>'+
      tip(B.bossGuide?.(0,id)||B.bosses[id][1])+halfPreview(0,id)+
      (preparing?tip('首领气血 '+n(stats.hp)+' · 攻击 '+n(stats.power)+
        '。第 6 轮起攻击 +15%，第 11 轮起提高至 30%。气血降低时另有增攻，两档只取最高，打断招式仍会增攻。')+movePreview(id):
        tip('杀招 · '+spec.name+'　'+scopeLabel(spec)+'锁定。'+spec.hint+'。'))+'</details>';
  }
  function movePreview(id){
    const moves=B.bossMoves(id,true),spec=B.signature(id);
    return '<div class="yMoveBook">'+moves.map((move,k)=>
      `<div><b>${B.thresholds[k]}%</b><span><strong>${move.name} · 攻击 +${B.stageRaise(k+1)}%</strong>${move.hint}</span></div>`
    ).join('')+`<div><b>杀招</b><span><strong>${spec.name} · ${scopeLabel(spec)}</strong>${spec.hint}。第 8 / 18 轮分别计入每位目标当前气血的 ${spec.percent/2}% / ${spec.percent}%，命中震散一半队伍护盾。</span></div></div>`+
      tip('血量绝招和杀招每次蓄势抗封 1 次。一人封招使招式伤害减半，同轮两人封招或自动合击可打断。首个血量绝招被打断后，隔一轮可再出一次半威力余招，余招不抗封。')+
      '<details class="yRaidRules"><summary>查看攻击与蓄势顺序</summary>'+
        tip((id===4?'蓄势与失衡会改变出手节奏。':'每三轮常规群攻。')+'普通轮次单体攻击 +10%，群攻 +5%，在扣防前计算。特殊招式轮不叠加。')+
        tip('天威从第 5 轮起每隔 4 轮发动。第 '+B.trials.join('、')+' 轮判定破招，未破时施放专属技能。第 8、18 轮发动锁定杀招。这些轮次不再安排其他大招。')+
        tip('首领气血首次降至 65% 和 30% 时各蓄势一次。空档先补放顺延的半血绝招，再依次安排血量绝招、余招。第二道血量绝招成功施放后，取消待发余招。')+
        tip('杀招提前一轮锁定，目标倒下不换人。第 18 轮的气血系数按单体 30%、双人各 20%、全队各 10% 计算，第 8 轮减半。锁定杀招与常规攻击只取较高伤害。')+'</details>';
  }
  function showOrder(kind,target,ids){
    const seats=B.raidOrder(kind,target,ids).map(({slot,speed})=>{
      const name=slot<0?'首领':slot===0?'主角':N[ids[slot]].name;
      return '<span'+(slot<0?' class="enemy"':'')+'><b>'+name+'</b>'+speed+'</span>';
    });
    return '<section class="yOrderPreview"><strong>身法 · 出手顺序</strong><div>'+seats.join('')+
      '</div><small>身法高者先出手，每轮各行动一次。同值按站位，首领排在同值队员之后。</small></section>';
  }
  // The seven previews use the same stats, initiative and payout tables as combat.
  // Only today's target can enter a fight. Keep the preview out of the save.
  let starId=-1,starDay=-1,starRewardsDay=-1;
  const starArt=id=>`<span class="starBeast starBeast-${id}" aria-hidden="true"></span>`;
  // Do not promote 49.9% to the chest tier. Check the exact boundaries
  // again, since a stored ratio such as .29 can multiply to 28.999999…
  function rewardPct(p){
    if(p>0&&p<.01)return '不足 1%';
    const whole=Math.floor(p*100);
    return (p>=(whole+1)/100?whole+1:p<whole/100?whole-1:whole)+'%';
  }
  const healthPct=u=>u.hp&&u.hp*100<u.max?'不足 1%':Math.ceil(u.hp*100/u.max)+'%';
  const healthWidth=u=>100*u.hp/u.max+'%';
  const starWins=h=>B.stars.filter((_,id)=>B.bit(h.wins,id)).length;
  const starBox=h=>h.choice<2?['灵石','玄铁'][h.choice]:G.X.bossGear[h.choice-2].ore;
  const canClaim=()=>G.starReady(read())&&!G.starOwned(read());
  function starAmounts(r){
    const parts=[];
    if(r.stones)parts.push('灵石 '+n(r.stones));
    if(r.medals)parts.push('勋章 '+r.medals);
    if(r.shards)parts.push('残页 '+r.shards);
    if(r.iron)parts.push('玄铁 '+r.iron);
    if(r.ore)parts.push(G.X.bossGear[r.index].ore+' ×'+r.ore);
    return parts.join(' · ');
  }
  function starWeek(){
    const r=B.huntWeekly;
    return starAmounts(r)+' · 心得 '+r.wisdom+' · 礼物 ×'+r.gifts;
  }
  // Any positive hit earns the first tier, even below 1%. The first value
  // only quotes that tier's loot. Subtract awards already paid today.
  const starTiers=[[.01,'命中'],[.25,'25%'],[.5,'50%'],[.75,'75%'],[1,'击败']];
  const starPaid=(best,i)=>i?best>=starTiers[i][0]:best>0;
  function starNext(h){
    const next=starTiers.find((_,i)=>!starPaid(h.best,i));
    if(!next)return '<small class="yStarNext">今日奖励已领完</small>';
    const [pct,title]=next,before=B.huntLoot(h.realm,h.best,h.choice),gain=B.huntLoot(h.realm,pct,h.choice);
    for(const key of ['stones','iron','medals','shards','ore'])gain[key]-=before[key];
    const target=pct===1?'击败首领':pct<.25?'命中本体':'达到 '+title+' ';
    return '<small class="yStarNext">'+target+'再得 · '+starAmounts(gain)+(pct===.5?'（含宝匣）':'')+'</small>'+
      (h.weekDays===4&&!h.box?'<small class="yStarWeekly">今日达到 50% 可获周奖</small>':'');
  }
  function starRewards(boxFirst=false){
    const h=B.huntInfo(read()),b=data();
    starRewardsDay=h.day;
    const unavailable=read().lv<9?'筑基期开放':b.raid?'请先完成战斗并收起战报':'';
    const rows=starTiers.map(([pct,title],i)=>{
      const cleared=starPaid(h.best,i);
      return `<div class="${cleared?'done':''}"><b>${title}</b><span>${starAmounts(B.huntLoot(h.realm,pct,h.choice))}</span><small>${cleared?'已领':'待达'}</small></div>`;
    }).join('');
    const iron=B.huntLoot(h.realm,.5,1),stones=B.huntLoot(h.realm,.5,0).stones-iron.stones;
    const choices=['灵石 '+n(stones),'玄铁 '+iron.iron,...G.X.bossGear.map(g=>g.ore)].map((name,k)=>{
      const locked=k>1&&!B.bit(b.victories,B.victoryId(B.worldIds[k-2]));
      return act('starBox',name+(k===h.choice?' ✓':''),k,k===h.choice?'sel':'',locked||k===h.choice);
    }).join('');
    const boxPanel=heading('半血宝匣 · '+starBox(h),'<b>'+(h.box?'已发放':unavailable||'可预选')+'</b>')+
      (h.box?tip('今日宝匣已发放，明日可重新选择。'):unavailable?'':
        '<div class="yStarBoxes">'+choices+'</div>'+tip('首次达到 50% 时发放并锁定。击败过的世界首领，可选其专属锻材 1 份。'));
    const table=heading(G.realms[h.realm]+'期 · 累计奖励','<b>今日最高 '+rewardPct(h.best)+'</b>')+
      starNext(h)+'<div class="yStarTable">'+rows+'</div>'+
      tip('只计首领本体伤害。刷新当日最高档时自动补发差额。50% 及以上各档已含宝匣，重复挑战不重发。');
    open((boxFirst?'战前详情 · ':'今日悬赏 · ')+B.stars[h.id].name,(boxFirst?boxPanel+table:table+boxPanel)+tray(act('close','返回悬赏',0,'main')));
  }
  function starBook(){
    const h=B.huntInfo(read()),item=G.starRelic,owned=G.starOwned(read()),wins=starWins(h);
    const rows=B.stars.map(({name},id)=>{
      const won=B.bit(h.wins,id),record=h.peaks[id]?'最高伤害 '+n(h.peaks[id]):'尚未挑战';
      const medal=B.bit(h.flawless,id)?'全员生还':won?'已击败':'未击败';
      return row(starArt(id)+name,record+(won?' · 最快 '+h.times[id]+' 轮':''),'<b>'+medal+'</b>');
    }).join('');
    open('七宿图鉴',heading('专属神装','<b>累计半血 '+h.days+' / '+item.days+' 天</b>')+
      card('<div class="yStarRelic">'+starArt(7)+'<div><strong>'+item.name+'</strong><small>'+item.skill+' · '+item.effect+'</small></div></div>'+
        tip('击败全部七宿，累计 '+item.days+' 天达到 50% 本体伤害，即可免费领取。')+
        tray(act('claimStar',owned?'已领取':canClaim()?'领取'+item.name:'尚未达成',0,'main',!!owned||!canClaim())))+
      heading('每周悬赏','<b>'+(h.weekly?'本周 '+h.weekDays+' 天 · 已发放':h.weekDays+' / 5 天 · 未达成')+'</b>')+
      tip('每周有 5 天达到 50%，自动加发 '+starWeek()+'。')+
      heading('星宿战绩','<b>'+wins+' / 7</b>')+
      tip((wins===7?'已集齐七宿，':'七宿全胜后，')+'可在山海藏珍佩戴「七宿星君」称号与头像框。')+
      '<div class="yStarBook">'+rows+'</div>'+tray(act('close','返回悬赏',0,'main')));
  }
  function starAdvice(id,order,ids){
    const split=order.findIndex(u=>u.slot<0);
    const names=order.map(({slot})=>slot<0?'首领':slot===0?'主角':N[ids[slot]].name);
    if(id===0){
      if(!split)return '全队都慢于心月狐，前镜无人攻击。可换上剑修或法修抢先。';
      if(names[split+1])return names[split-1]+'先手，'+names[split+1]+'后手，前后均有破镜机会。';
    }
    if(id===3)return (split?'可抢在房日兔前出手的队员有'+names.slice(0,split).join('、')+'。':'无人快过房日兔。'+B.stars[id].advice)+'折返时要靠后手队员施招。';
    if(id===5)return ids.some(i=>i>=0&&B.roles[N[i].role]==='医修')?
      '医修能在火浪后补血。另备一名护盾手，应对怒扑。':'此阵没有医修，后手队员可带治疗传承应对余烬，先手留盾应对怒扑。';
    return B.stars[id].advice;
  }
  function starHunt(){
    const s=read(),b=data(),h=B.huntInfo(s);
    if(starDay!==h.day||starId<0){starDay=h.day;starId=h.id}
    const id=starId,today=id===h.id,star=B.stars[id],stats=B.raidBoss(4,id).stats(h.realm);
    const monday=h.day-(h.day+3)%7,week=B.stars.map((_,i)=>B.huntId(monday+i));
    const tabs=week.map((i,k)=>{
      const name=B.stars[i].name,label=i===h.id?'今日':'周'+'一二三四五六日'[k];
      return `<button data-a="y-starView" data-id="${i}" aria-label="${label} ${name}" aria-pressed="${id===i}"><b>${name[0]}</b>${label}</button>`;
    }).join('');
    const ids=[-1,...b.party],order=B.raidOrder(4,id,ids);
    const queue=order.map(({slot,speed})=>`<span${slot<0?' class="enemy"':''}>${slot<0?star.name:slot===0?'主角':N[ids[slot]].name}<b>${speed}</b></span>`).join('');
    const variant=B.huntVariant(monday+week.indexOf(id),id),locked=B.lock(s,4,h.id);
    const pending=busy(),invite=today&&!pending&&!b.party.length&&s.lv>=9;
    const action=!today?act('starView','返回今日 · '+B.stars[h.id].name,h.id,'main'):
      invite?act('page','邀请挚友',3,'main'):act('starStart',locked||(h.best?'再次挑战':'开始挑战'),id,'main',!!locked);
    const book=act('starBook',canClaim()?'领取神装':h.weekly?'图鉴 · 周奖已领':'图鉴 · 周 '+h.weekDays+'/5',0,pending?'yStarBookTop':'');
    const boxStatus=h.box?'已发放':b.raid||s.lv<9?'查看 ›':'预选 ›';
    const boxHint=h.box?'':s.lv<9?'筑基期开放':pending?'收起战报后可选':'今日首次达 50% 发放并锁定';
    const prize=today?`<div class="yStarPrize">
      <div class="yWorldRow"><strong>今日最高 ${rewardPct(h.best)}</strong>${act('starRewards','奖励详情 ›',0,'yWorldLink')}</div>
      ${bar(h.best*100)}
      ${act('starRewards',starArt(8)+'<span>半血宝匣 · '+starBox(h)+(boxHint?'<small>'+boxHint+'</small>':'')+'</span><span>'+boxStatus+'</span>',1,'yStarBoxLink')}
      ${starNext(h)}
    </div>`:pending?tray(action):'';
    return `<div class="yStarScroll">
      <section class="yStarSky">
        <div class="yStarDays" role="group" aria-label="查看每日星宿">${tabs}</div>
        <div class="yStarBoss" aria-live="polite">${starArt(id)}
          <div><strong>${star.name}${today?'':' · 预览'}</strong><small>${G.realms[h.realm]}期 · 第 ${order.findIndex(u=>u.slot<0)+1} 位出手</small>
          <small>${pending?'':'每日零点轮换 · '}限 ${B.raidFormat.rounds} 轮</small></div>${pending?book:''}</div>
        <details class="bossIntro" data-fold="star-${id}"><summary>战前详情 · 首领介绍与技能</summary>
          <p>气血 ${n(stats.hp)} · 攻击 ${n(stats.power)} · 身法 ${star.speed}</p>
          <p><b>${star.move} · 每 3 轮 · 至第 ${B.raidFormat.rounds-3} 轮</b>　${B.bossGuide?.(4,id)||star.hint}</p>
          ${halfPreview(4,id,true)}
          ${variant?'<p><b>变招</b>　'+variant+'</p>':''}
          <small>破招后下轮首领承伤 +25%，失手则遭追击。<br>第 11、21 轮增攻至 +25%、+50%，半血再加 ${B.huntRage()}%。</small>
          ${b.party.length?'<p>'+starAdvice(id,order,ids)+'</p>':''}
        </details>
      </section>
      ${prize}
      ${raidTeam(ids,invite,' yStarTeam')}
      ${bossPlan(4,id,'<div class="yStarOrder" aria-label="身法从高到低">'+queue+'</div>')}
    </div>
    <div class="yWorldActions">${pending?resume():`${today?'<small>不限次 · 只补差额 · 不占世界首领次数</small>':''}
      ${tray(book+action)}`}</div>`;
  }
  function starLootReport(m){
    const r=m.huntPrize,loot=starAmounts(r);
    return `<section class="yHuntLoot"><strong>本体伤害 ${n(B.damageTotal(m))} · ${percentLost(m)}${r.record?' · 新纪录':''}</strong>
        <div class="yLootAmounts">${loot?'本次获得 · '+loot:!m.teamDamage?'未造成本体伤害':'未超过今日已领档位，本次无新增奖励。'}</div>
        ${r.box?'<small>已含今日半血宝匣</small>':''}
        ${r.weekly?'<div class="yLootFirst">每周另得 · '+starWeek()+'</div>':''}
      </section>`;
  }

  function prep(code,drill=false){
    const kind=Math.floor(code/100),id=code%100;
    if(kind!==0&&kind!==3)return;
    sync();
    if(kind===0)rememberWorld(id);
    const err=B.lock(read(),kind,id,drill);
    if(err){if(err.startsWith('至少'))nav(3);notify(err);return}
    const title=B.nameOf({target:id,kind}),arts=read().active.map(i=>G.spells[i].name).join(' · ')||'普攻';
    if(kind===3){
      return open('出战确认',heading(title)+tip('友好切磋，不影响秘境和世界首领次数。')+
        card(row('参战阵容','主角')+row('战前功法',arts)+row('规则','限 10 轮'))+
        tray(act('close','返回')+act('begin','确认开战',code,'main')));
    }
    const members=data().party,roster=['主角',...members.map(i=>N[i].name)].join('、');
    const cost=drill?'不扣次数，无奖励，不计战绩。':
      '今日剩余 '+B.worldRemaining(read())+' 次 · 八位共享'+
      '<small>开战即扣次，落败也按本体伤害结算。</small>';
    popup(drill?'免费试阵':'出战确认',
      '<div class="yUI yWorldPrep"><div class="yPrepScroll">'+
        heading(title,'<b>限 '+B.raidFormat.rounds+' 轮</b>')+
        '<div class="yPrepCost">'+cost+'</div>'+
        '<div class="yWorldRow"><strong>出战阵容　'+(members.length+1)+' / 5</strong>'+
          act('page','调整队伍 ›',3,'yWorldLink')+'</div>'+
        '<small>'+roster+'</small><small>战前功法　'+arts+'</small>'+
        bossPlan(kind,id,showOrder(kind,id,[-1,...members]))+worldIntro(id,true)+
      '</div>'+tray(act('close','返回')+act(drill?'sim':'begin',drill?'开始试阵':'确认挑战 · 消耗 1 次',code,'main'))+'</div>',
      'worldPrep');
  }
  // Both sides run the ordinary free drill on independent copies. Freeze even
  // the kill count, which seeds the hero's rotation, while the player edits.
  function simulateProbe(probe,plans,auto){
    const s=JSON.parse(probe.base);
    B.setBossPlan(s,0,auto);
    if(!auto)probe.ids.forEach((member,j)=>B.plan(s,member,plans[j]));
    if(!B.begin(G,s,0,probe.id,0,true))return;
    while(B.turn(G,s)){}
    return s.bonds.raid;
  }
  function compareDrill(id){
    const s=read(),report=s.bonds?.raid;
    if(!B.worldIds.includes(id)||practice||wallPending())return;
    if(page===7){
      if(!report?.status||report!==worldFight()||report.target!==id)return;
    }else if(page!==4||report||worldSelection()!==id)return;
    const copy=JSON.parse(JSON.stringify(s));
    copy.bonds.raid=null; // never dismiss the actual report, even on cancel
    const reason=B.lock(copy,0,id,true);
    if(reason)return notify(reason);
    const base=JSON.stringify(copy),ids=copy.bonds.party,manual=ids.map(i=>copy.bonds.strategy[i]);
    const auto=B.usesBossPlan(copy,0),current=B.bossPlans(copy,0,id);
    B.setBossPlan(copy,0,!auto);
    const other=B.bossPlans(copy,0,id);
    const probe={base,id,ids,auto,current,manual,other,owner:s,report,slot:0,
      mode:other.some((k,i)=>k!==current[i])};
    probe.original=simulateProbe(probe,current,auto);
    if(!probe.original)return notify('当前阵容无法试阵');
    popup('试阵对比 · '+B.bosses[id][0],'<div class="yUI yWorldPrep yProbe"></div>','worldPrep');
    const panel=document.querySelector('#popup .yProbe');
    panel._probe=probe;
    showProbe(panel);
  }
  function probeStats(m){
    const events=m.legend?.omens?.records||[],down=m.team.filter(u=>!u.hp).map(slotName);
    return [outcomes[m.status]+' · '+m.turn+' 轮',n(B.damageTotal(m)),percentLost(m),
      down.length===m.team.length?'全队':down.join('、')||'无人',events.length?events.filter(e=>e.broken).length+' / '+events.length:'未触发',
      n(events.reduce((v,e)=>v+e.lost,0)),m.moves.broken+' 次'];
  }
  function probeDiff(a,b){
    if(a.status!==b.status)return b.status===1?'变阵后取胜':'原阵能赢，变阵后落败';
    if(a.status===1){
      const delta=b.turn-a.turn;
      return delta?'变阵后'+(delta<0?'提前':'晚了')+Math.abs(delta)+' 轮取胜':'同轮取胜';
    }
    const diff=B.damageTotal(b)-B.damageTotal(a);
    return diff?'变阵后本体伤害 '+(diff>0?'+':'−')+n(Math.abs(diff)):'两阵均未取胜，本体伤害相同';
  }
  function showProbe(panel){
    const p=panel._probe,{auto,slot,original,current,ids,other,manual,mode}=p;
    const before=current[slot],after=p.choice??(before?0:3);
    const plans=mode?other:current.map((k,i)=>i===slot?after:k);
    const useAuto=mode&&!auto,trial=simulateProbe(p,plans,useAuto);
    if(!trial){close();return notify('当前阵容无法试阵')}
    const writes=useAuto?[]:ids.filter((id,i)=>manual[i]!==plans[i]);
    const changes=ids.map((id,i)=>plans[i]===current[i]?'':N[id].name+'　'+B.strategies[current[i]]+' → '+B.strategies[plans[i]]).filter(Boolean);
    const btns=(a,labels,on,off=-1)=>labels.map((label,i)=>
      '<button type="button" data-a="y-'+a+'" data-id="'+i+'" aria-pressed="'+(i===on)+'" '+(i===off?'disabled':'')+'>'+label+'</button>').join('');
    const left=probeStats(original),right=probeStats(trial);
    const cols=['战果','本体伤害','奖励进度','倒下成员','破招/预兆','追加损血','血线打断'];
    const rows=cols.map((name,i)=>'<tr><th scope="row">'+name+'</th><td>'+left[i]+'</td><td>'+right[i]+'</td></tr>').join('');
    const notes=[original,trial].map(m=>B.breakSummary(m));
    const advice=notes[0]===notes[1]?notes[0]:['原阵','变阵'].map((k,i)=>k+' · '+notes[i]).join('　');
    const modeName=use=>use?'按首领布阵':'战术偏好';
    const warning=writes.length?(auto?'切回个人偏好并更新':'更新')+writes.map(id=>N[id].name+'「'+B.strategies[plans[ids.indexOf(id)]]+'」').join('、')+
      '。所有使用个人偏好的战斗均生效。':'仅切换世界首领布阵方式，保留个人偏好。';
    p.next={plans,useAuto,writes};
    panel.innerHTML='<div class="yPrepScroll">'+
      '<small>当前队伍同开局对比，不扣次数，无奖励。</small>'+
      '<div class="yPlanBar" role="group" aria-label="变阵方式">'+btns('probeMode',['只改一人','改用'+modeName(!auto)],+mode)+'</div>'+
      (mode?'':'<div class="yProbeChoices" role="group" aria-label="选择道友">'+btns('probeAlly',ids.map(i=>N[i].name),slot)+'</div>'+
        '<div class="yProbeChoices" role="group" aria-label="试用战术">'+btns('probePlan',B.strategies,after,before)+
          '<button type="button" class="yProbeJump">看战果 ↓</button></div>')+
      '<div aria-live="polite"><div class="yProbeChanges" tabindex="-1">'+(changes.join('<br>')||'两种方式当前的战术相同，可试试只改一人。')+'</div>'+
      '<table aria-label="战斗结果"><thead><tr><th>本次推演</th><th>原阵</th><th>变阵</th></tr></thead><tbody>'+rows+'</tbody></table>'+
      (advice?tip(safe(advice)):'')+'</div></div>'+
      '<small><b>'+probeDiff(original,trial)+'</b>'+warning+'</small>'+tray(act('close',p.report?'返回战报':'返回')+
      act('useProbe',writes.length?'采用变阵 · 更新 '+writes.length+' 人':'改用'+modeName(useAuto),0,'main'));
    panel.querySelector('.yProbeJump')?.addEventListener('click',()=>{
      const result=panel.querySelector('.yProbeChanges');
      result.focus?.({preventScroll:true});
      result.scrollIntoView?.({block:'start'});
    });
  }
  function editProbe(key,id,button){
    const panel=button?.closest('#popup .yProbe'),p=panel?._probe;
    if(!p||!button.isConnected||!document.getElementById('popup').open||!Number.isInteger(id))return;
    const s=read(),b=s.bonds;
    if(s!==p.owner||b.raid!==p.report||wallPending()||B.usesBossPlan(s,0)!==p.auto||
       p.ids.length!==b.party.length||p.ids.some((i,j)=>i!==b.party[j]||b.strategy[i]!==p.manual[j])||
       (p.report?page!==7||!b.raid?.status:page!==4||worldSelection()!==p.id)){
      close();return notify('阵容已变动，请重新对比');
    }
    if(key==='useProbe'){
      const {plans,useAuto,writes}=p.next;
      B.setBossPlan(s,0,useAuto);
      for(const i of writes)B.plan(s,i,plans[p.ids.indexOf(i)]);
      if(!save()){
        B.setBossPlan(s,0,p.auto);
        for(const i of writes)B.plan(s,i,p.manual[p.ids.indexOf(i)]);
        return notify('存档写入失败，已保留原布阵');
      }
      close();notify('已采用变阵，下场生效');return;
    }
    if(key==='probeMode'&&(id===0||id===1))p.mode=!!id;
    else if(!p.mode&&key==='probeAlly'&&p.ids[id]!==undefined){p.slot=id;p.choice=undefined}
    else if(!p.mode&&key==='probePlan'&&B.strategies[id]&&id!==p.current[p.slot])p.choice=id;
    else return;
    showProbe(panel);
    panel.querySelector('[data-a="y-'+key+'"][data-id="'+id+'"]')?.focus?.({preventScroll:true});
  }
  function begin(code,drill=false){
    const s=read(),kind=Math.floor(code/100),id=code%100;
    const boss=B.raidBoss(kind,id);
    if(!boss&&kind!==3)return;
    if(boss?.family==='star'&&(drill||page!==boss.page||id!==starId))return;
    sync();
    const reason=B.lock(s,kind,id,drill);
    if(reason){close();notify(reason);return}
    const before=JSON.stringify(data());
    if(!B.begin(G,s,kind,id,0,drill))return;
    if(boss){
      // Persist the entire active fight before allowing the first animation or reward.
      if(!save()){s.bonds=JSON.parse(before);notify('存档写入失败，本次未开战');return}
      if(!drill&&boss.family==='world')sync();
    }
    until=performance.now()+1600;nav(7);
  }
  // The performance scene owns a separate character. Its simulated world day,
  // awards and battle report never reach localStorage or the active raid.
  let practice=null;
  const monitor=root.YunBattle?.profile;
  const match=()=>practice?.actor.bonds.raid||data().raid;
  const elapsed=t=>Math.floor(t/60)+' 分 '+Math.floor(t%60)+' 秒';
  function metrics(report){
    return report.rows.map(r=>card(row(r.name,r.seconds+' 秒 · '+r.fps+' FPS · P95 '+r.p95+' ms')+
      row('超过 50 ms 的帧占 '+r.slow+'%',(r.textures?'纹理峰值估算 '+r.textures+' MiB':'Canvas 绘制')+
      (r.heap?' · JS 堆 '+r.initial+' → '+r.latest+' MiB，峰值 '+r.heap+' MiB':' · 浏览器未提供 JS 堆')))).join('')||
      tip('等待有效战斗画面。暂停、切到后台、关闭动态效果或进入省电模式时不采样。');
  }
  function report(){
    const info=monitor.read();
    const state=info.active?'正在记录':info.rows.length?'上次记录':'本机实测';
    open('战斗实测',heading(state)+tip('按场景、速度、画质和渲染方式分别统计。数据仅在本页保留，刷新或开始新测试后清空。')+
      (info.rows.length||info.active?row('经过 '+elapsed(info.seconds),'整机电量 · '+info.power)+metrics(info):'')+
      card(heading('五人试阵 · 混沌天龙')+tip('可随时停止，最长 15 分钟。使用独立角色循环演武，不扣世界首领次数，不发放奖励。测试时暂停无操作省电，离开即恢复。')+
      tip('建议固定屏幕亮度并断开充电。网页无法直接读取机身温度，可对照系统或外部测温记录。')+
      tray(act('bench','开始五人试阵',0,'main',info.active)))+
      tip('也可记录实际游玩。开始后去秘境、组队或切磋，再回到这里查看。P95 表示 95% 的帧间隔不超过该值。纹理估算不含驱动开销，JS 堆只反映部分内存。')+
      tray(act('record',info.active?'结束记录':'记录实际游玩',0,'main')+act('close','返回')));
  }
  function runBench(){
    if(practice||monitor.read().active)return;
    const actor=G.fresh(0,()=>.46);
    G.chooseRole(actor,read().sex||'male','试阵');actor.lv=72;
    for(const i of [0,2,5,8]){
      B.meet(actor,i);Object.assign(actor.bonds.people[i],{points:400,chapter:5});
      B.join(actor,i);
    }
    if(!B.begin(G,actor,0,6))return;
    leave();monitor.start();
    practice={actor,initial:JSON.stringify(actor.bonds.raid),previousFast:fast,
      elapsed:0,last:performance.now(),refresh:-1,count:0};
    fast=false;nav(7);
  }
  const fastLabel=()=>fast?'恢复常速':'快进 ×'+root.YunMotion.partySpeed(true);
  function benchView(){
    return heading('五人试阵 · 混沌天龙','<b id="yRound"></b>')+
      '<div id="allianceStage" class="yStage" role="img" aria-label="五人对战混沌天龙">山海入画中…</div>'+
      '<div class="yHead"><b id="benchTime"></b><span id="benchPower"></span></div>'+
      tray(act('fast',fastLabel())+act('stopBench','结束并看报告',0,'main'))+
      '<div id="benchStats"></div>'+tip('限时 15 分钟，可随时结束。试阵不消耗挑战次数。离开试阵将停止测试，报告保留在「画质与省电 → 战斗实测」。');
  }
  function updateBench(m){
    dispose?.controls?.(false,fast);
    document.getElementById('yRound').textContent=m.turn+' / '+m.cap+' 轮';
    box.querySelector('[data-a="y-fast"]').textContent=fastLabel();
    const second=Math.floor(practice.elapsed/1000);
    if(practice.refresh===second)return;
    practice.refresh=second;
    const info=monitor.read();
    document.getElementById('benchTime').textContent=elapsed(second)+' · '+practice.count+' 场';
    document.getElementById('benchPower').textContent=info.power;
    document.getElementById('benchStats').innerHTML=metrics(info);
  }
  function benchPulse(){
    const t=performance.now(),m=match();
    const dt=t-practice.last;practice.last=t;
    if(dt>=0&&dt<1500)practice.elapsed+=dt;
    if(practice.elapsed>=900000){stopBench();return}
    if(t>=until){
      if(m.status)Object.assign(m,JSON.parse(practice.initial));
      B.turn(G,practice.actor,false,ev=>root.YunBattle.scenes.publish(ev,fast));
      if(m.status)practice.count++;
      until=t+(m.status?1450:1130/root.YunMotion.partySpeed(fast));
      changed=true;
    }
    if(changed||practice.refresh!==Math.floor(practice.elapsed/1000))updateBench(m);
    changed=false;
  }
  function stopBench(){
    if(!practice)return;
    nav(4);report();
  }
  const percentLost=m=>rewardPct(B.progress(m));
  function moveReport(m){
    if(starRaid(m))return ' · 破招 '+m.hunt.breaks+' 次';
    const q=m.moves;
    if(!q)return '';
    if(!raidStage(m))return ' · 首领绝招 '+q.used+' 次，打断 '+q.broken+' 次';
    const echo=q.echoResult==='cast'?'施放成功':q.echoResult==='blocked'?'被打断':q.echo?'未出手':'无';
    const waiting=B.thresholds.slice(q.reached).map(v=>v+'%').join('、');
    return `<span class="yReport">首领绝招 · 成功施放 ${q.used-q.broken} 次 · 被打断 ${q.broken} 次 · 已蓄势未出手 ${q.reached-q.used} 次</span>`+
      (waiting?`<span class="yNotReached">未触及 ${waiting} 气血线</span>`:'')+
      `<span class="yReport">杀招 · 施放 ${q.strikeCast||0} 次 · 被打断 ${q.strikeBroken||0} 次<br>余招 · ${echo}　抵挡封招共 ${q.resisted||0} 次</span>`;
  }
  function lootReport(m){
    const id=m.target,gear=G.X.bossGear[B.worldIds.indexOf(id)],reward=B.raidLoot(m,false);
    const first=reward.units&&m.status===1&&(m.drill?!B.bit(data().victories,B.victoryId(id)):m.first);
    const label=m.drill?'预计奖励 · 试阵未发放':m.status===1?'胜利奖励':reward.units?'部分奖励':'未造成有效伤害';
    const step=B.rewardSteps.find(k=>B.damageTotal(m)*100<k*m.max);
    let next='';
    if(m.status!==1){
      const aim=step??100,quote=B.worldLoot(id,aim,100,step===undefined);
      next='下场'+(step?'达到 '+aim+'%':'击败首领')+'可得 '+quote.ore+' 份'+gear.ore+'和 '+n(quote.stones)+' 灵石。';
    }
    return `<section class="yHuntLoot">
      <strong>${label}</strong><small>全队累计伤害 ${n(B.damageTotal(m))} · 奖励进度 ${percentLost(m)}</small>
      ${reward.units?`<div class="yLootAmounts"><b>${gear.ore} ×${reward.ore}</b><span>灵石 +${n(reward.stones)}</span><span>玄铁 +${reward.iron}</span>
        <span>勋章 +${reward.medals}</span><span>残页 +${reward.shards}</span>${reward.feathers?'<span>凤凰翎羽 ×1</span>':''}</div>
        <small>参战道友好感各 +${reward.affinity}（上限 1,000）</small>`:'<small>零本体伤害，无奖励。</small>'}
      ${first?`<div class="yLootFirst">${m.drill?'正式首胜可另得':'首胜加奖'} · ${gear.ore} ×${B.firstOre}、勋章 +5${id===8?'':'、残页 +3'}、称号「${B.bosses[id][3]}」</div>`:''}
      ${next?'<small>'+next+'</small>':''}${forgeGoal(id)}
    </section>`;
  }
  // Read the locked loadout, not the roster's selection for the next raid.
  // Older saved encounters do not have a complete per-spell history.
  function castReport(m){
    if(!m.team[0].arts)return '';
    const rows=m.team.map(u=>{
      const names=u.id<0?(m.magic??m.archived).active.map(i=>G.spells[i].name):
        [N[u.id].skill,B.companionInfo(G,u.id,u.arts.choice).name];
      const cells=names.map((name,i)=>`<span>${name} <b>×${u.arts.counts[i]}</b></span>`).join('');
      return `<div><strong>${slotName(u)}</strong>${cells||'<span>未装配</span>'}</div>`;
    }).join('');
    return `<details class="yCastReport"><summary>招式统计 · 施放次数</summary>${rows}</details>`;
  }
  function halfPreview(kind,id,star=false,m){
    const text=B.halfGuide?.(kind,id,m);
    if(!text)return '';
    const line=safe(text).replace(/^([^　]+)　/,'<b>$1</b>　');
    return star?'<p>'+line+'</p>':tip(line);
  }
  function halfReport(m){
    if(m.legend?.half)return '<div class="yBurstReport"><strong>半血绝招 · '+safe(B.halfMove(m.kind,m.target,m).name)+
      '</strong>第 '+m.legend.half+' 轮已施放，本场只触发一次。</div>';
    if(m.legend?.omens?.halfDue)return '<div class="yBurstReport"><strong>半血绝招 · '+safe(B.halfMove(m.kind,m.target,m).name)+
      '</strong>第 '+m.legend.omens.halfDue+' 轮触发，'+(m.status?'战斗结束前未施放。':'顺延至下一空档。')+'</div>';
    if(m.oath?.phase===3)return '<div class="yBurstReport" data-state="lost">旧版战报 · 首领遁走。'+
      (m.drill?'试阵不消耗次数。':'已造成的本体伤害仍计入奖励。')+'</div>';
    if(m.oath?.phase===2)return tip('旧版战报 · '+(m.oath.race?'抢杀成功':'破阵成功'));
    return '';
  }
  function teamStats(m){
    return `<div class="yStats"><b>参战</b><b>输出</b><b>承伤</b><b>治疗</b><b>封招</b>${m.team.map(u=>
      `<span>${u.id<0?'主角':N[u.id].name}</span><span>${n(u.dealt)}</span><span>${n(u.taken)}</span><span>${n(u.healed)}</span><span>${u.control}</span>`).join('')}</div>`+castReport(m);
  }
  function raidResult(m){
    const boss=B.raidFor(m),star=boss.family==='star',win=m.status===1;
    const escaped=m.oath?.phase===3;
    const title=star?heading(win?'击败'+boss.name:boss.name+' · '+(escaped?'遁走':outcomes[m.status]),'<b>'+m.turn+' 轮</b>'):
      heading((escaped?'首领遁走':outcomes[m.status])+(m.drill?' · 试阵结束':' · 奖励已结算'));
    const loot=star?starLootReport(m):lootReport(m);
    const letters=!star&&!m.drill&&win&&data().memories?.some((v,k)=>waiting(v,k)&&m.team.some(u=>u.id===B.author(k)));
    const compare=!star&&data().party.length?act('compareDrill','试阵对比',m.target):'';
    const tipLine=m.status!==2||escaped?'':m.team.every(u=>!u.hp)?
      '第 '+m.turn+' 轮全队倒下，试试带一位治疗道友。':
      m.turn>=m.cap?'已打满 '+m.cap+' 轮，试试调整出手顺序提高伤害。':star?B.stars[m.target].advice:'';
    const recap=B.breakReport(m)+halfReport(m);
    return card(title+(tipLine?tip(tipLine):'')+loot+
      (recap?'<details class="moreInfo"><summary>破招与绝招记录</summary>'+recap+'</details>':'')+
      (letters?tip('有同伴留下短笺，收起战报后可去传书回信。'):'')+
      (!star?'<div class="plLinks plReport">'+btn('player-seek','求阵','yBtn',m.target)+btn('player-report','分享布阵','yBtn',m.target)+'</div>':'')+
      tray(act('details','查看战况')+compare+act('finish',star?'返回七宿':'收起战报',0,'main')));
  }
  function battleResult(m){
    if(raidStage(m)&&m.rules===B.raidFormat.rules)return raidResult(m);
    const stats=raidStage(m)?'':teamStats(m);
    let rewards=m.kind===3?'切磋好感 +'+m.earned:'勋章 +'+B.prize(m)+' · 残页 +'+(m.earned+(m.first&&m.target!==8?3:0));
    if(m.first)rewards+=' · 首胜称号「'+B.bosses[m.target][3]+'」';
    if(m.status===1&&m.kind!==3)rewards+=[' · 凤凰翎羽 ×1',' · '+B.gifts[(m.when+1)%12]+' ×1',' · 心得 ×3'][m.kind];
    const battleInfo=!raidStage(m)&&m.tally?tip(form(m)+' · 合击 '+m.tally.uses+' 次，伤害 '+n(m.tally.damage)+' · 抵消天威伤害 '+n(m.tally.blocked)+moveReport(m)):'';
    if(m.difficulty&&!m.drill&&m.status===1&&!m.first)rewards+=' · '+B.difficultyNames[m.difficulty]+'「'+B.bosses[m.target][3]+'」';
    if(m.formation!==undefined){
      const detail=m.status===1?'已有记录 · '+m.turn+' 轮'+(m.team.every(u=>u.hp&&!u.revived)?' · 全员未倒地':''):'可以调整队伍再战。';
      return card(heading(B.nameOf(m)+' · '+outcomes[m.status])+tip(detail)+battleInfo+stats+tray(act('finish','返回变阵',0,'main')));
    }
    if(m.kind===0&&!m.drill&&m.rules!==75){
      rewards=(m.teamDamage===undefined?'旧战报 · 最高削血 ':'全队累计伤害 '+n(m.teamDamage)+' · 奖励进度 ')+percentLost(m)+' · '+(m.status===1?'胜利奖励':B.prize(m)?'部分奖励':'未造成有效伤害')+' · '+rewards;
      if(m.first)rewards+=' · 首胜补发 '+G.X.bossGear[B.worldIds.indexOf(m.target)].ore+' ×'+B.firstOre;
    }
    const lettersReady=!m.drill&&m.kind===0&&m.status===1&&data().memories?.some((v,k)=>waiting(v,k)&&m.team.some(u=>u.id===B.author(k)));
    const details=raidStage(m)?act('details','查看战况')+
      (data().party.length?act('compareDrill','试阵对比',m.target):''):'';
    const loot=tip(m.drill?'未消耗次数，没有奖励。':rewards);
    const outcome=m.oath?.phase===3?'首领遁走':outcomes[m.status];
    return card(heading(outcome+(m.drill?' · 试阵结束':' · 奖励已结算'))+(raidStage(m)?B.breakReport(m):'')+halfReport(m)+loot+battleInfo+(lettersReady?tip('有同伴留下短笺，收起战报后可去传书回信。'):'')+stats+tray(details+act('finish','收起战报',0,'main')));
  }
  const outcomes=['进行中','胜利','未能取胜','已撤退'];
  function arena(){
    if(practice)return benchView();
    const m=match();
    if(raidStage(m))return raidArena(m);
    return heading(B.nameOf(m)+(m.kind===0?' · '+form(m):''),'<b id="yRound"></b>')+
      `<div id="allianceStage" class="yStage" role="img" aria-label="与${B.nameOf(m)}交战">山海入画中…</div>
      <div id="yFightInfo">${m.moves?`<i class="yBar pink yGates"><i></i>${B.thresholds.map(v=>`<b style="left:${v}%"></b>`).join('')}</i>`:bar(100,'pink')}<div class="yHealth"><strong></strong><span></span></div>
      ${m.moves?'<div id="yTell" aria-live="polite" hidden></div>':''}
      <small class="yObstacle" hidden></small><div class="yLineup">${m.team.map(u=>`<span>${u.id<0?'主角':N[u.id].name}${bar(100)}<small></small></span>`).join('')}</div>
      <div id="surge" class="yHint" aria-live="polite" hidden></div><div class="yControls">
        <div class="yAutoFight"><span>自动战斗</span><strong id="yComboLabel"></strong><span class="yCharge" aria-label="合击气势"><i></i><i></i><i></i></span></div>
      </div>
      ${heading('战况',m.formation!==undefined?'限 '+m.cap+' 轮':m.drill?'免费试阵':m.kind===0?'本次首领次数已扣除':'')}<div class="yLog"></div></div>`;
  }
  const slotName=u=>u.id<0?'主角':N[u.id].name;
  const titleOf=(m,line,label)=>m.pair===-2?line.replace(/(?:同心共命|同袍协力)发动/,label+'发动'):line;
  function raidShell({family,title},back,content,classes='',attrs=''){
    const nav=`<div class="yRaidNav">${back}<h2>${title}</h2>${btn('home','回洞府','yBtn')}</div>`;
    return `<div id="yFightInfo" class="yUI yRaid${classes}" data-raid="${family}"${attrs}>${content(nav)}</div>`;
  }
  function raidArena(m){
    const target=B.raidFor(m),{name,family,page}=target,hunt=family==='star';
    const seats=B.ordered(m)?B.raidOrder(m.kind,m.target,m.team.map(u=>u.id)):[];
    const order=seats.map(({slot,speed})=>{
      const title=slot<0?'首领':slotName(m.team[slot]);
      return `<span data-slot="${slot}" aria-label="${title} 身法 ${speed}">${title}</span>`;
    }).join('');
    // Keep the same stage size before, during and after a star's half-HP attack.
    return raidShell(target,act('page','‹ 收起',page),nav=>`
      <div class="yRaidHead">
        ${nav}
        <div class="yRaidTitle"><h3>${name}</h3><small${hunt&&m.cap===B.raidFormat.rounds?' id="yHuntPower"':''}>${hunt?'每日悬赏':m.drill?'免费试阵':'正式挑战'}</small><b id="yRound"></b></div>
        <i class="yBar pink yGates"><i></i>${(hunt?[]:B.thresholds).map(v=>`<b style="left:${v}%"></b>`).join('')}<em class="yHalf" hidden></em></i>
        <div class="yHealth"><strong></strong><small hidden></small><span></span></div>
      </div>
      <div class="yWorldField">
        <div class="ySignals">
          <div class="yMoment" aria-live="polite" aria-atomic="true">
            <div id="yTell" hidden><strong></strong><span></span></div>
            <div class="yCurrent"><strong></strong><span></span></div>
            <b></b>
          </div>
          <div id="yOmen" aria-live="polite" aria-atomic="true" hidden></div>
          <div class="yBurst" role="status" aria-atomic="true" hidden>
            <b></b><strong></strong><span></span><small></small>
          </div>
        </div>
        <div id="allianceStage" class="yStage yWorldStage" role="img" aria-label="与${name}交战">山海入画中…</div>
        <small class="yObstacle" hidden></small>
        <b id="yWard" hidden>抗封 1 次</b>
      </div>
      <div class="yRaidParty">
        <div class="yOrder" aria-label="出手顺序" hidden>${order}</div>
        <div class="yRaidAim"><strong></strong><span></span></div>
        <div id="surge" aria-live="polite" hidden></div>
        <div class="yLineup">${m.team.map(u=>`<span><b>${slotName(u)}</b>${bar(100)}<small></small></span>`).join('')}</div>
        <div class="yHeroArts" role="group" aria-label="主角功法 · 冷却剩余轮数">${m.magic?.active.map(id=>
          `<span>${G.spells[id].name}<b></b></span>`).join('')||''}</div>
        <div class="yAutoFight"><span>自动战斗</span><strong id="yComboLabel"></strong>
          <span class="yCharge" aria-label="合击气势"><i></i><i></i><i></i></span>${act('pace',highlights?'精彩观战':'常速')}</div>
        ${act('details','<span></span><b>战况 ›</b>',0,'yRaidTicker')}
      </div>
      <aside class="yRaidHistory"><h3>战况</h3><div class="yActorNote"></div><div class="yLog"></div>${act('details','查看详情 ›')}</aside>
      <div class="yControls" hidden></div>`,hunt||m.legend?.omens?' yRaidBreak':'');
  }
  function starMechanics(m){
    const move=(B.bossTell(m)?.name||B.stars[m.target].move)+' · '+B.huntHint(m);
    if(m.cap===B.oldHuntRounds)return tip(move+' 第 3、6、9 轮末判定，破招后下一轮首领承伤 +25%。');
    return tip(move+' 每 3 轮判定一次，至第 '+(m.cap-3)+' 轮。破招后下一轮首领承伤 +25%，失手则下轮追击一人，威力 +50%。')+
      tip('基础攻击 '+n(m.power)+' · 当前增攻 +'+B.huntPressure(m.turn,m.hp,m.max,m)+'%。第 11 轮增攻 25%，第 21 轮升至 50%，剩余气血不高于一半时再加 '+B.huntRage(m)+'%。')+
      tip('第 '+m.cap+' 轮「七曜天陨」攻击全队，威力比平时的群攻提高 50%。');
  }
  function raidDetails(m){
    if(!raidStage(m)){
      // Older hunts predate the full-screen battle view and its move timeline.
      if(starRaid(m)&&m.status)open(B.nameOf(m)+' · 战况',teamStats(m)+tip('破招 '+m.hunt.breaks+' 次')+tray(act('close','返回战报',0,'main')));
      return;
    }
    const label=B.comboName(m,read()),star=starRaid(m)?B.stars[m.target]:null;
    const combo=m.status&&m.tally?'合击「'+label+'」 · '+m.tally.uses+' 次，伤害 '+n(m.tally.damage)+
      (star?'':' · 抵消天威伤害 '+n(m.tally.blocked)):'合击「'+label+'」 · 气势 '+m.charge+' / 3';
    const variant=star&&B.huntVariant(m.when,m.target);
    open(B.nameOf(m)+' · 战况',heading('第 '+m.turn+' / '+m.cap+' 轮',star?'每日悬赏':m.drill?'免费试阵':'正式挑战')+
      (m.status?B.breakReport(m):B.breakLive(m))+
      (!m.status&&B.signatureBreak(m)?B.breakIntro(m.target):'')+
      tip('首领气血 '+n(m.hp)+' / '+n(m.max)+' · 全队累计伤害 '+n(B.damageTotal(m))+' · 奖励进度 '+percentLost(m))+
      (m.status?tip(m.team.filter(u=>u.hp).length+' / '+m.team.length+' 人生还')+teamStats(m):'')+
      (m.legend?.half===0&&!m.status&&!m.legend.omens?.halfDue?halfPreview(m.kind,m.target,false,m):halfReport(m))+
      (m.legend&&B.bossGuide?tip(B.bossGuide(m.kind,m.target,m)):'')+
      (star?starMechanics(m):m.rules===75?tip('基础攻击 '+n(m.power)+' · 气血阶段增攻 +'+B.stageRaise(m.moves.reached,m)+'%'):'')+
      (variant?tip('变招 · '+variant):'')+
      (B.ordered(m)?showOrder(m.kind,m.target,m.team.map(u=>u.id)):'')+
      card(m.team.map(u=>row(slotName(u)+(u.id>=0&&B.strategies[u.plan]?' · '+B.strategies[u.plan]:''),
        '气血 '+n(u.hp)+' / '+n(u.max)+(u.guard?' · 盾 '+n(u.guard):''),m.status?'':'输出 '+n(u.dealt))).join(''))+
      (m.status?'':castReport(m))+tip(combo+moveReport(m))+
      '<div class="yLog yRaidBook">'+m.logs.map(line=>'<p>'+safe(titleOf(m,line,label))+'</p>').join('')+'</div>'+
      tray(btn('guide','玩法介绍','yBtn',B.raidFor(m).tab)+act('close',m.status?'返回战报':'继续观战',0,'main')));
  }
  // Keep the last action out of the save. Reopening a raid only displays
  // the next queued action; reloading a report should not replay the hit.
  let lastMove,playing;
  const battleClock=()=>dispose?.clock?.()??performance.now();
  const starWarning=m=>!m.status&&!!B.huntMove(m,m.turn+1);
  const halfReady=m=>!m.status&&m.legend?.omens?.halfDue&&!B.fixedSpecial(m,m.turn+1);
  const forecastReady=m=>starRaid(m)?starWarning(m):B.preview(m)||halfReady(m);
  const extraHit=step=>step?.kind==='burst'||step?.kind==='heavy';
  const extraTitle=(step,m)=>step.kind==='heavy'?(B.signatureBreak(m)?'专属技能':'未破重击'):'半血绝招';
  function actionName(step,m){
    if(step.kind==='combo')return B.comboName(m,read())+' · 合击';
    if(step.kind==='status')return step.legendName||'持续伤害';
    if(step.kind==='boss'&&m.kind===B.voyageKind)return step.legendName||'普攻';
    if(extraHit(step))return extraTitle(step,m)+' · '+step.legendName;
    if(step.kind==='boss'&&starRaid(m))return '首领 · '+(B.huntMove({...m,...step.before},step.turn)||'普攻');
    if(step.kind==='boss')return '首领 · '+(step.chargeMove?.name||step.legendName||
      (B.surgeAt(m,step.turn)?'天威':step.turn%3===0?B.bosses[m.target][2]:'普攻'));
    const actor=step.actors[step.slot];
    return slotName(actor)+' · '+(step.kind==='frozen'?'冰封':actor.name||G.spells[step.art]?.name||'普攻');
  }
  // Results refer only to this visual contact. A round may already have
  // settled behind the scenes, so never read later hits from the owner.
  function actionEffect(step,m){
    const {before,view,actors,chargeMove:move}=step;
    const shield=step.shieldLoss,adds=step.minionLoss;
    if(step.stopped)return step.kind==='boss'&&step.damage&&starRaid(m)&&m.target===2?
      '万雷反噬 −'+n(step.damage):'封招成功';
    if(move?.blocked)return '已打断';
    if(move?.empty)return '目标已倒下';
    if(step.kind==='boss'||extraHit(step)){
      const guard=actors.map((_,i)=>Math.max(0,before.team[i].guard-view.team[i].guard));
      const targets=actors.filter((a,i)=>a.taken||a.hit||guard[i]);
      const loss=targets.reduce((sum,a)=>sum+a.taken,0),absorbed=guard.reduce((sum,v)=>sum+v,0);
      if(targets.length){
        const who=targets.length===1?slotName(targets[0]):targets.length+' 人';
        if(extraHit(step))return who+(absorbed?' · 护盾 −'+n(absorbed):'')+(loss?' · 气血 −'+n(loss):' · 全部格挡');
        return who+(absorbed?' 盾 −'+n(absorbed):'')+(loss?' −'+n(loss):' 格挡');
      }
      if(view.shield>before.shield)return '凝盾 '+n(view.shield-before.shield);
      return '';
    }
    if(shield>0)return (shield===before.shield?'破盾':'削盾')+' −'+n(shield)+(step.damage?' 本体 −'+n(step.damage):'');
    if(adds>0)return (starRaid(m)?'地影':'树根')+' −'+n(adds)+(step.damage?' 本体 −'+n(step.damage):'');
    const aid=actors.find(a=>a.heal>0);
    if(aid&&(!step.damage||before.team[actors.indexOf(aid)].hp<before.team[actors.indexOf(aid)].max/3))
      return slotName(aid)+' +'+n(aid.heal);
    const cover=actors.findIndex(a=>a.shield);
    if(cover>=0)return slotName(actors[cover])+' 盾 +'+n(view.team[cover].guard-before.team[cover].guard)+
      (step.damage?' 本体 −'+n(step.damage):'');
    return step.damage?'本体 −'+n(step.damage):'';
  }
  // Never expose the whole turn to the HUD before its final hit. These
  // snapshots are discarded on exit, including when a paid raid is parked.
  function presentAction(step,view){
    const m=owner;
    if(!step){
      playing=undefined;
      const warning=forecastReady(m)||B.surgeAt(m);
      until=battleClock()+(watch?.active?root.YunSpectate.gap(warning,watch):warning?1550:130);
      updateFight(m);
      return;
    }
    const current={...m,...view,magic:{...m.magic,cd:view.cd},status:0};
    playing={step,current};
    updateFight(current);
    if(view===step.before)onWorldRound?.(m,step,step.fast,step.last&&!!forecastReady(m));
  }
  function bindRaid(m){
    const ui=document.getElementById('yFightInfo'),get=q=>ui.querySelector(q);
    const health=get('.yHealth strong'),progress=get('.yHealth span'),boss=get('.yGates>i');
    const gates=ui.querySelectorAll('.yGates>b'),round=get('#yRound'),barrier=get('.yObstacle'),power=get('#yHuntPower');
    const chips=Array.from(ui.querySelectorAll('.yLineup>span'),el=>({el,bar:el.querySelector('.yBar>i'),hp:el.querySelector('small')}));
    const clocks=ui.querySelectorAll('.yHeroArts b');
    const aim=get('.yRaidAim'),why=get('.yRaidAim strong'),ratio=get('.yRaidAim span'),surge=get('#surge');
    const tell=get('#yTell'),name=get('#yTell strong'),detail=get('#yTell span'),ward=get('#yWard');
    const label=get('#yComboLabel'),pips=ui.querySelectorAll('.yCharge i'),pace=get('[data-a=y-pace]');
    const order=get('.yOrder'),seats=Array.from(order.children);
    const ticker=get('.yRaidTicker span'),note=get('.yActorNote'),log=get('.yLog'),controls=get('.yControls');
    const strip=get('.yMoment'),counter=get('.yMoment>b'),normal=get('.yCurrent');
    const omen=get('#yOmen');
    let lastOmen='';
    const title=get('.yCurrent strong'),tipline=get('.yCurrent span');
    const burst=get('.yBurst'),burstBadge=get('.yBurst b'),burstName=get('.yBurst strong');
    const burstValue=get('.yBurst span'),burstHint=get('.yBurst small'),half=get('.yHalf'),limit=get('.yHealth small');
    const star=starRaid(m)?B.stars[m.target]:null,alreadyFinished=!!m.status;
    const spec=star?null:B.signature(m.target),moves=star?[]:B.bossMoves(m.target);
    const set=(el,msg)=>{if(el.textContent!==msg)el.textContent=msg};
    let turn=-1,combo='',result=false,shown,queued,ready=false,after=false,spot;
    // The committed raid may be a full round ahead. Show the interrupt
    // at its own wind-up, then read damage only from its contact snapshot.
    function showBurst(m,a,landed,effect){
      const active=extraHit(a);
      half.hidden=limit.hidden=active||m.legend?.half!==0||!m.hp||!!m.status;
      if(!half.hidden)set(limit,m.legend.omens?.halfDue?'半血 · 顺延':B.modernBreak(m)?'50% · 半血绝招':'50% · 立即出招');
      burst.hidden=!active;
      if(!active)return;
      set(burstBadge,extraTitle(a,m));
      set(burstName,a.legendName);
      const skill=a.kind==='heavy'&&B.signatureBreak(m);
      set(burstValue,landed?'已施放':skill?'未破招':a.kind==='heavy'?'追加全队':a.before.legend?.omens?.halfDue?'顺延出招':'立即出招');
      if(skill){
        const records=m.legend.omens.records;
        set(burstHint,landed?effect+' · '+B.effectText(m,records[records.length-1]):'全队受击 · '+B.specialText(m.target));
        return;
      }
      const targets=a.actors.filter(u=>u.hit).map(slotName);
      set(burstHint,landed?effect:'目标 · '+targets.join('、'));
    }
    function forecast(m,cue){
      if(star){
        const next=(Math.floor(m.turn/3)+1)*3,armed=starWarning(m);
        tell.hidden=!armed;ward.hidden=surge.hidden=true;aim.hidden=false;
        tell.dataset.ready=armed?'yes':'no';
        if(armed){
          set(name,B.huntMove(m,m.turn+1)+(m.hunt.mark===undefined?' · 下轮':' · 锁定'+slotName(m.team[m.hunt.mark])));
          set(detail,B.huntTrial(m.turn+1,m.cap)?B.huntHint(m):
            m.turn+1===m.cap?'末轮重击全队，群攻威力提高 50%。':'未能破招，首领下轮单体攻击威力提高 50%。');
        }
        set(why,m.hunt.exposed?'破招成功 · 下轮首领承伤 +25%':
          next<m.cap?'第 '+next+' 轮 · '+B.huntMove(m,next):m.cap===B.raidFormat.rounds?'第 '+m.cap+' 轮 · 七曜天陨':'剩余 '+(m.cap-m.turn)+' 轮');
        set(ratio,'已破招 '+m.hunt.breaks+' 次');
        return;
      }
      const storm=!m.status&&B.surgeAt(m),fixed=cue?.kind==='strike';
      const pending=halfReady(m);
      tell.hidden=!cue&&!pending;ward.hidden=!cue?.resist;aim.hidden=storm;surge.hidden=!storm;
      if(storm)set(surge,'天威将至 · 全队额外受创 15%'+(m.charge>=3?' · 合击抵消':''));
      if(cue){
        tell.dataset.ready='yes';
        const targets=cue.all?'全队 '+cue.targets.length+' 人':cue.targets.map(i=>slotName(m.team[i])).join('、');
        set(name,cue.name+(m.charge>=3?' · 将自动合击打断':''));
        set(detail,fixed?'锁定 · '+targets:cue.hint);
        set(why,fixed?scopeLabel(spec)+' · '+cue.hint.split('，')[0]:cue.kind==='echo'?'余招 · 可直接封招':'血量绝招 · '+(cue.all?'全队':'单体'));
        set(ratio,fixed?'当前气血 '+cue.percent+'%':cue.kind==='echo'?'半威力':'下轮出手');
      }else if(pending){
        tell.dataset.ready='yes';
        set(name,B.halfMove(m.kind,m.target,m).name+' · 半血绝招');
        set(detail,'下轮开始时施放，护盾和减伤有效');
        set(why,'第 '+m.legend.omens.halfDue+' 轮顺延');set(ratio,'无法封招');
      }else{
        tell.dataset.ready='no';
        const next=moves[m.moves.used],extra=m.moves.echo;
        set(why,m.moves.used<m.moves.reached?'顺延 · '+next.name:extra?'余招 · '+moves[extra.index].name:next?'气血 '+B.thresholds[m.moves.used]+'% · '+next.name:B.bosses[m.target][2]);
        set(ratio,extra?'等待蓄势':m.turn<18?'第 '+(m.turn<8?8:18)+' 轮 · '+spec.name:'剩余 '+(m.cap-m.turn)+' 轮');
      }
    }
    function moment(m,a,landed,effect,info){
      if(!a)return;
      if(landed){
        const {before,view,actors}=a;
        const fallen=actors.find(u=>u.fall),revived=actors.find(u=>u.revive);
        const save=actors.find((u,i)=>u.heal&&before.team[i].hp<before.team[i].max/4);
        const impact=a.kind==='boss',who=a.slot>=0?slotName(actors[a.slot]):'队伍';
        if(impact)after=true;
        const pin=(head,line,good=true)=>{spot={head,line,good,until:battleClock()+1300}};
        if(a.last&&star&&B.huntTrial(a.turn,m.cap)){
          const ok=view.hunt.breaks>before.hunt.breaks;
          const line=view.logs.find(s=>s.startsWith('第 '+a.turn+' 轮')&&/(破招成功|未破招)/.test(s));
          const front=line?.split(' · ').slice(1,-1).join(' · ');
          pin(ok?'破招成功':'未能破招',(front||star.move)+(a.finished?'':ok?' · 下轮承伤 +25%':m.cap===B.raidFormat.rounds?' · 下轮追击':''),ok);
        }else if(a.rebirth&&m.legend)pin(info.name,view.legend.stack+' 枚火羽燃尽，朱雀恢复气血',false);
        else if(revived)pin('重返战场',slotName(revived)+' 复苏');
        else if(fallen)pin(slotName(fallen)+' 倒下',actionName(a,m)+' · '+effect,false);
        else if(a.chargeMove?.blocked||a.stopped)pin(a.stopped&&!a.chargeMove&&B.modernBreak(m)?'常规攻击被封':'招式被打断',actionName(a,m)+' · '+effect);
        else if(before.shield&&a.shieldLoss===before.shield&&a.kind!=='boss'&&!extraHit(a))pin('护盾破碎',who+' 破盾 · '+(after?'首领已出手':'抢在首领之前'));
        else if(save)pin('及时救援',who+' 救援'+slotName(save)+' +'+n(save.heal));
        else if(impact&&a.chargeMove)pin(a.chargeMove.name+(a.chargeMove.resisted?' · 减半':''),effect||'已施放',!actors.some(u=>u.taken));
        else if(info&&view.legend?.phase!==before.legend?.phase&&!star)pin(info.name,info.hint,!info.hot);
        else if(a.legendName)pin(a.legendName,effect||info?.hint||'已施放',!actors.some(u=>u.taken));
      }
      if(!tell.hidden){
        if(after||landed&&(a.last||a.kind==='burst'&&a.before.legend?.omens?.halfDue)){tell.hidden=true;ward.hidden=true}
        else if(star)set(name,name.textContent.replace(' · 下轮',' · 本轮'));
      }
    }
    return m=>{
      dispose?.controls?.(false,false);
      set(pace,highlights?'精彩观战':'常速');
      pace.setAttribute('aria-pressed',String(highlights));
      pace.setAttribute('aria-label',highlights?'精彩观战，点击切换常速':'常速，点击切换精彩观战');
      const current=B.comboName(m,read());
      if(m.turn===turn&&current===combo&&result===!!m.status&&shown===playing)return;
      shown=playing;
      const action=playing?.step;
      const advancing=turn>=0&&turn!==m.turn;
      combo=current;turn=m.turn;
      const landed=action&&action.state===action.view;
      const effect=landed?actionEffect(action,m):'';
      const info=B.bossTell?.(m);
      showBurst(m,action,landed,effect);
      const cueText=m.status||!burst.hidden?'':B.breakLive(m,!!action&&!(landed&&action.last));
      if(cueText!==lastOmen){
        lastOmen=cueText;omen.hidden=!cueText;omen.innerHTML=cueText;
      }
      if(!action){
        queued=star?undefined:B.preview(m);after=false;
        ready=!m.status&&!star&&B.surgeAt(m);
      }
      const cue=queued;
      order.hidden=!action||!seats.length||action.slot< -1||extraHit(action);
      if(action&&order.hidden){
        surge.hidden=true;aim.hidden=false;
        if(action.kind==='heavy'){
          set(why,'全队追加受击');set(ratio,'护盾与减伤有效');
        }else if(action.kind==='burst'){
          set(why,'无视身法顺序');set(ratio,'不占正常出手次数');
        }else{
          set(why,actionName(action,m));set(ratio,action.kind==='combo'?'轮首合击':'回合结算');
        }
      }else if(!action)forecast(m,cue);
      else{
        aim.hidden=surge.hidden=true;
        const index=seats.findIndex(el=>Number(el.dataset.slot)===action.slot);
        seats.forEach((el,i)=>{
          const slot=Number(el.dataset.slot);
          el.classList.toggle('acting',i===index);
          el.classList.toggle('spent',i<index||slot>=0&&!m.team[slot].hp);
        });
      }
      moment(m,action,landed,effect,info);
      const pinned=spot&&battleClock()<spot.until&&tell.hidden&&!m.status;
      const surgeReady=ready&&!after&&!m.status;
      normal.hidden=!tell.hidden;
      strip.dataset.tone=!tell.hidden||surgeReady?'alarm':pinned?(spot.good?'good':'alarm'):info?.hot?'alarm':'calm';
      set(counter,info?.value||'');
      if(tell.hidden){
        set(title,surgeReady?'天威将至':pinned?spot.head:info?.name||'自动战斗');
        set(tipline,surgeReady?surge.textContent.replace('天威将至 · ',''):pinned?spot.line:info?.hint||'队员按身法依次出手');
      }
      // The previous impact and a new forecast may share a frame. Match
      // the painter's wind-up window, without delaying the combat clock.
      if(advancing&&cue&&!dispose?.advance&&!read().reduced&&!root.matchMedia?.('(prefers-reduced-motion: reduce)').matches){
        const rate=root.YunMotion.partySpeed(fast);
        const timing={delay:675/rate,duration:110/rate,fill:'backwards'};
        for(const el of [tell,ward])if(!el.hidden)el.animate?.([{opacity:0},{opacity:1}],timing);
      }
      set(round,'第 '+turn+' / '+m.cap+' 轮');
      if(power){
        const raise=B.huntPressure(turn,m.hp,m.max,m);
        set(power,raise?'增攻 +'+raise+'%':'每日悬赏');
        power.classList.toggle('enraged',raise>0);
      }
      boss.style.width=healthWidth(m);
      if(!star)gates.forEach((gate,i)=>{gate.hidden=i<m.moves.reached});
      set(health,'气血 '+healthPct(m));set(progress,'累计伤害 '+percentLost(m));
      barrier.hidden=!m.shield&&!m.minions;
      if(!barrier.hidden)set(barrier,m.shield?'护盾 '+n(m.shield):(star?'地影 ':'树卫 ')+n(m.minions));
      chips.forEach(({el,bar,hp},i)=>{
        const u=m.team[i],locked=extraHit(action)?action.actors[i].hit:!after&&(star?m.hunt.mark===i:!!cue?.targets.includes(i))||
          m.kind===0&&m.target===8&&m.legend?.stack===i+1;
        el.classList.toggle('acting',action?.slot===i);
        el.classList.toggle('locked',locked);el.classList.toggle('down',!u.hp);
        bar.style.width=healthWidth(u);
        set(hp,!u.hp?'倒下':u.frozen?'冰封':healthPct(u));
        el.setAttribute('aria-label',slotName(u)+(locked?' 已锁定':'')+' 气血 '+n(u.hp)+' / '+n(u.max));
      });
      clocks.forEach((el,i)=>{
        // heroTurn advances cooldowns before choosing the first available art.
        const wait=m.magic.cd[m.magic.active[i]]-1,hero=m.team[0];
        const state=!hero.hp?'倒下':hero.frozen?'冰封':m.bossState?.silence?'封术':wait>0?wait+'轮':'就绪';
        el.classList.toggle('ready',state==='就绪');
        set(el,state);
      });
      set(label,combo+' '+m.charge+'/3');
      pips.forEach((el,i)=>el.classList.toggle('lit',i<m.charge));
      const signal=action?undefined:lastMove,first=m.logs.find(line=>line.startsWith('第 '+m.turn+' 轮')&&!line.includes('敌方气血'))||m.logs[0];
      if(extraHit(action)&&landed){
        const worst=action.actors.reduce((x,y)=>x.taken>=y.taken?x:y);
        set(ticker,extraTitle(action,m)+' · '+(worst.taken?slotName(worst)+' 承伤最高，气血 −'+n(worst.taken):'全员未损血'));
      }else set(ticker,action?actionName(action,m)+(effect?'  '+effect:''):signal?signal.name+' · '+(signal.blocked?'已打断':signal.empty?'目标已倒下':signal.resisted?'抵挡封招，招式伤害减半':'已施放'):
        first?titleOf(m,first,combo):'队伍已集结。收起后暂停，可随时续战。');
      set(note,ticker.textContent);
      if(!action||landed)for(let k=0;k<m.logs.length;k++){
        const el=log.children[k]||log.appendChild(document.createElement('p')),line=m.logs[k];
        const special=star?line.includes(star.move)||/追击|星宿怒意|半血狂怒|七曜天陨/.test(line):line.includes(spec.name)||moves.some(move=>line.includes(move.name));
        el.className=/打断|破招成功/.test(line)?'yBlockLog':special||/半血绝招|未破招/.test(line)?'yMoveLog':'';
        set(el,titleOf(m,line,combo));
      }
      if(m.status&&!result){
        if(!alreadyFinished&&!dispose?.advance){
          controls.style.setProperty('--resolve-time',root.YunMotion.partyDuration(fast)+'ms');
          controls.classList.add('yAfterHit');
        }
        controls.innerHTML=battleResult(m);controls.hidden=false;
        result=true;
      }
    };
  }
  function bindPanel(){
    const ui=document.getElementById('yFightInfo'),get=q=>ui.querySelector(q);
    const combo=get('#yComboLabel'),pips=ui.querySelectorAll('.yCharge i');
    const round=document.getElementById('yRound'),health=get('.yHealth strong'),state=get('.yHealth span');
    const bars=ui.querySelectorAll('.yBar>i'),hp=ui.querySelectorAll('.yLineup small');
    const log=get('.yLog'),controls=get('.yControls');
    const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};
    const fill=(bar,u)=>{bar.style.width=healthWidth(u)};
    const tell=get('#yTell'),marks=ui.querySelectorAll('.yGates>b');
    function showMove(m){
      if(!tell||!m.moves)return;
      const q=m.moves,armed=B.chargedMove(m),surge=B.surgeAt(m);
      marks.forEach((mark,i)=>{mark.hidden=i<q.reached});
      tell.hidden=!!m.status||q.used===B.thresholds.length;
      if(tell.hidden)return;
      const move=B.bossMoves(m.target)[q.used];
      tell.dataset.ready=armed?'yes':'no';
      const lead=!armed?'气血 '+B.thresholds[q.used]+'%':surge?'天威后':'下一轮';
      const cancel=!surge&&m.charge>=3?'将自动合击打断':'';
      text(tell,lead+' · '+move.name+(armed&&cancel?' · '+cancel:'')+'\n'+move.hint);
    }
    let lastTurn=-1,lastCombo='',result=false;
    return m=>{
      dispose?.controls?.(false,fast);
      const label=B.comboName(m,practice?.actor||read());
      showMove(m);
      if(lastTurn!==m.turn||result!==!!m.status||lastCombo!==label){
        lastCombo=label;
        lastTurn=m.turn;
        const warn=get('#surge');
        warn.hidden=m.status||!B.surgeAt(m);
        if(!warn.hidden)text(warn,'下一轮 · '+B.bosses[m.target][2]+'引动天威，全队额外受创 '+(m.difficulty===2?23:15)+'% 气血。'+(m.charge>=3?'合击将自动抵消。':''));
        text(round,m.turn+' / '+m.cap+' 轮');
        fill(bars[0],m);text(health,n(m.hp)+' / '+n(m.max)+(m.moves?' · '+healthPct(m):''));
        const barrier=m.shield?'护盾 '+n(m.shield):m.minions?'树卫 '+n(m.minions):'';
        text(state,m.formation!==undefined?barrier||'变阵':m.kind===0?'累计 '+n(B.damageTotal(m))+' · '+percentLost(m):outcomes[m.status]);
        const obstacle=get('.yObstacle');
        obstacle.hidden=!barrier;
        if(barrier)text(obstacle,barrier+(m.formation===undefined?' · 仅首领本体伤害计奖':''));
        m.team.forEach((u,k)=>{
          fill(bars[k+1],u);text(hp[k],!u.hp?'倒下':u.frozen?'冰封':n(u.hp));
        });
        if(!m.logs.length)text(log,'队伍已集结。离开本页自动暂停，回到本页续战。');
        else{
          if(!log.firstElementChild)log.textContent='';
          const count=m.logs.length;
          for(let k=0;k<count;k++){
            const el=log.children[k]||log.appendChild(document.createElement('p'));
            if(m.moves)el.className=m.logs[k].includes('打断 · ')?'yBlockLog':
              B.bossMoves(m.target).some(move=>m.logs[k].includes(move.name))?'yMoveLog':'';
            text(el,m.pair===-2?m.logs[k].replace(/(?:同心共命|同袍协力)发动/,label+'发动'):m.logs[k]);
          }
        }
      }
      if(m.status){
        if(!result)controls.innerHTML=battleResult(m);
        result=true;return;
      }
      text(combo,label+' '+m.charge+'/3');
      pips.forEach((el,i)=>el.classList.toggle('lit',i<m.charge));
    };
  }
  let updateFight;
  const duo=root.YunDuoUI?.create({G,read,act,card,row,tip,tray,bar,heading,thumb,face,safe,n,notify,save,travelScene,
    raidShell,actionName,actionEffect,onWorldRound,syncSound,navigate:nav,resumeTravel:()=>openView('zones'),refresh:(reset=false)=>{changed=true;draw(reset)},box,person,fxPrefs});
  let travelOrigin=-1;
  function showTravel(id,source){
    travelOrigin=source?.patrol?-2:viewKey?.()==='bonds'&&[0,1,2,5].includes(page)?page:-1;
    nav(11);
    return duo?.start(id,source);
  }
  function travelHeader(){
    const label=['仙缘','传书','仙府',null,null,'档案'][travelOrigin];
    const back=travelOrigin===-2?btn('x-returnPet','‹ 灵宠','partyBack'):label?btn('y-page','‹ '+label,'partyBack',travelOrigin):btn('travel','‹ 历练','partyBack');
    return {title:duo?.title?.()||'历练',back};
  }

  // Preserve the encounter destination through party edits and friend visits.
  let teamFrom=null,fromInvite=false;
  function leave(exiting=false){
    if(exiting){teamFrom=null;fromInvite=false}
    if(page===10)wall?.leave();
    if(page===11)duo?.leave();
    dispose?.();dispose=stage=updateFight=null;owner=null;watch=undefined;
    box.classList.remove('yBossScreen');lastMove=playing=undefined;
    if(practice){monitor.stop();fast=practice.previousFast;practice=null}
  }
  function nav(which,origin){
    const returnToStar=which===8&&page===3&&teamFrom===8;
    if(which===3){
      if(!fromInvite&&page!==3)teamFrom=box.classList.contains('bondSheet')?page:null;
      if(origin==='tower')teamFrom='tower';
      fromInvite=false;
    }else if([4,7,8,9,10].includes(which)){teamFrom=null;fromInvite=false}
    if(which===8&&!returnToStar)starId=-1;
    close();changed=true;box.scrollTop=0;
    if(which!==7&&(which!==10||page!==10))leave();
    page=which;
    if(which===7){
      const m=match();
      if(!practice)fast=!B.raidFor(m)&&read().speed>1;
      until=battleClock()+(raidStage(m)&&forecastReady(m)&&!highlights?2200:1600);
    }
    if(box.hidden||!box.classList.contains('bondSheet'))openView('bonds');
    else draw(true);
  }
  function person(i,t=0){
    if(!N[i])return;
    selected=i;tab=t;if(get(i))data().chosen=i;
    nav(5);
  }
  function draw(reset=false){
    const b=data(),s=read(),m=match();
    if(owner&&owner!==m)leave();
    if(page===7&&!m)page=3;
    const costs=page===3||page===5?s.pills[2]+'-'+b.medals:'';
    const siegeState=page===9&&wallPending()?wall?.status().state:'';
    const stamp=[b.day,b.hours,s.lv,b.serial,s.sex,s.romanceTarget,costs,siegeState].join('-');
    if(!changed&&!reset&&lastTime===stamp)return;
    lastTime=stamp;changed=false;
    if(page===7&&stage&&m===owner&&stage.isConnected){
      updateFight(playing?.current||m);return;
    }
    if(!reset&&page===11&&duo?.presenting()&&box.querySelector('.duoTheatre'))return;
    const scroller=()=>box.querySelector('.yWorldScroll,.yStarScroll')||box.querySelector('.travelBody')||box;
    const scroll=reset?0:scroller().scrollTop;
    // Keep each open preview during party edits, but start closed on a new page or target.
    // An option inside a disclosure redraws the sheet. Keep its parent open.
    const folds=!reset&&[0,4,8,10,11].includes(page)?new Set(Array.from(box.querySelectorAll('details[data-fold][open]'),el=>el.dataset.fold)):null;
    const openPlans=!reset&&[3,4,8].includes(page)?box.querySelectorAll('.yBossPlan[open]'):[];
    const body=[album,mail,estate,alliance,world,profile,null,arena,starHunt,partyHub,
      ()=>wall?.render()??tip('守城画卷尚未载入，请刷新页面。'),
      ()=>duo?.render()??tip('行卷尚未载入，请刷新页面。')][page]();
    const topic=['bonds','bonds','partner','party','boss',tab===3?'partner':'bonds',null,null,'hunt','party','wall',duo?.topic?.()||'duo'][page];
    const full=page===7&&raidStage(m)||page===10&&wall?.presenting()||page===11&&duo?.presenting();
    if(page===7&&stage)leave();
    box.classList.toggle('yBossScreen',full);
    const arenaTab=B.raidFor(m)?.tab??(m?.kind===3?'album':'team');
    const key=['album','mail','estate','team','boss','album',null,arenaTab,'hunt','party','wall','duo'][page];
    const combat=key!=='album'&&key!=='mail'&&key!=='estate';
    const section=page===11?(travelOrigin===-2?'journey':travelOrigin<0?'zones':'bonds'):combat?'party':'bonds';
    markSection(section,!full);
    const back=fromInvite&&!combat?act('backInvite','‹ 返回仙盟邀请',0,'yBackInvite'):'';
    box.innerHTML=full?body:travelPanel(key,back+storyBanner()+body,topic,combat?0:unread(),page===7,page===11?travelHeader():undefined);
    if(page===11&&full)duo.mount();
    if(folds?.size)for(const item of box.querySelectorAll('details[data-fold]')){
      if(folds.has(item.dataset.fold))item.setAttribute('open','');
    }
    for(const {dataset:{kind,target}} of openPlans){
      box.querySelector(`.yBossPlan[data-kind="${kind}"][data-target="${target}"]`)?.setAttribute('open','');
    }
    box._last=null;
    if(page===7){
      stage=document.getElementById('allianceStage');owner=m;
      watch=full&&root.YunSpectate?root.YunSpectate.create():undefined;
      if(watch){watch.active=highlights;watch.armed=!!(forecastReady(m)||B.surgeAt(m))}
      dispose=root.YunAlliance?.(stage,m,s.sex,!!practice,()=>practice?.actor||read(),presentAction,watch);
      updateFight=practice?updateBench:full?bindRaid(m):bindPanel();updateFight(m);
    }
    scroller().scrollTop=scroll;
  }
  function pulse(){
    if(!active())return;
    if(page===11&&duo?.pulse())return;
    if(page===10&&wall?.pulse())return;
    if(practice){benchPulse();return}
    const m=data().raid;
    if(playing){dispose.advance();return}
    if(page===7&&m&&!m.status&&battleClock()>=until)advance();
    else draw();
  }
  function advance(){
    let resolved;
    if(!active()||!B.turn(G,read(),false,event=>{
      resolved=event;lastMove=event.chargeMove;
      root.YunBattle?.scenes?.publish(event,fast);
    }))return;
    const m=data().raid;
    if(playing){save();return}
    const armed=raidStage(m)?forecastReady(m):!m.status&&B.chargedMove(m)&&!B.surgeAt(m);
    changed=true;until=battleClock()+(armed?2200:1130)/root.YunMotion.partySpeed(fast);draw();save();
    if(resolved&&B.raidFor(m))onWorldRound?.(m,resolved,fast,!!armed);
  }
  function assistAlly(member,expected,training){
    const person=get(member);
    if(!person||!expected||person.need!==expected||expected===1&&person.lv>=G.MAX){
      if(training)upgrade(member);
      return notify('道友状态已变化，请重新查看');
    }
    const before=person.lv,points=person.points;
    if(!B.aid(read(),member))return notify('清心丹不足');
    if(training)upgrade(member);
    const favor='好感 +'+(person.points-points);
    if(person.lv>before)showAllyBreakthrough(member,before,person.lv,favor);
    else notify(N[member].name+'伤势已愈 · '+favor);
  }
  function followAction(s,i){
    const who=G.Atlas.follow(s);
    return who===i?{key:'unfollow',label:'结束随行'}:{key:'follow',label:who<0?'邀请随行':'换为随行'};
  }
  // Looking at a map marker must not create a contact or select a companion.
  function atlasPerson(i){
    const s=read(),r=N[i];
    if(!Number.isInteger(i)||!r||!s?.sex)return null;
    const p=s.bonds?.people[i],scene=B.meetingFor(i),ready=!scene&&B.canMeet(s,i);
    const status=p?(p.arrival?'初遇待阅':label(i)):scene?'首通'+G.zones[scene.zone].name+'后结识':
      ready?'可以结识':G.rank(r.lv)+'后结识';
    const actions=[];
    if(p){
      actions.push({key:'talk',label:B.bit(p.acts,0)?'闲聊':'交谈'},{key:'gift',label:B.bit(p.acts,1)?'查看礼盒':'赠礼'});
      if(scene&&s.clears[scene.zone])actions.push({key:'intro',label:p.arrival?'阅读初遇':'重温初遇'});
    }else if(ready)actions.push({key:'meet',label:'结识'});
    actions.push({key:'profile',label:'查看档案'});
    const journeys=[];
    if(p){
      journeys.push(followAction(s,i),{key:'wish',label:'随行心愿'});
      const event=G.TravelLog.story(s,i);
      if(event)journeys.push({key:'story',label:'重温奇遇 '+(event.variant+1)+'/3'});
      if(G.Voyage.eligible(s,i)){
        if(s.bonds.party.includes(i))journeys.push({key:'member',label:'已在队中'});
        else if(s.bonds.party.length<B.raidFormat.max-1)journeys.push({key:'invite',label:'加入队伍'});
        else journeys.push({key:'team',label:'队伍已满'});
      }
    }
    return {name:r.name,portrait:iconUrl(i),known:!!p,points:p?.points??0,status,actions,journeys,
      unlock:!p&&scene?scene.zone:null};
  }
  function atlasInteract(i,key){
    if(document.getElementById('popup')?.open)return;
    if(key==='journal'){
      if(!Number.isInteger(i)||!G.zones[i])return;
      return showTravel(2,{zone:i});
    }
    const card=atlasPerson(i);
    if(!card||![...card.actions,...card.journeys].some(a=>a.key===key))return;
    if(key==='follow'||key==='unfollow'){
      changed=true;
      return G.Atlas.handle(read(),'join',i,{notify});
    }
    if(key==='wish'||key==='story')return showTravel(key==='wish'?2:3,{buddy:i});
    if(key==='invite')return handle('join',i);
    if(key==='member'||key==='team'){
      if(key==='member')focusedMember=i;
      return nav(3);
    }
    if(key==='profile')return person(i);
    if(key==='intro')return i===B.bambooId?bamboo(true):firstMeeting(i);
    // Use the profile's reply and relationship checks regardless of where the
    // map was opened. Skip nav() to leave the map underneath the dialog.
    page=5;tab=0;selected=i;
    if(key==='meet'){if(B.meet(read(),i))story(0);return}
    if(key==='gift')loadBook('tales',i);
    return handle('daily',key==='gift'?1:0);
  }
  function handle(k,id,target){
    if(k.startsWith('atlas-'))return atlasInteract(id,k.slice(6));
    if(k==='gallery'||k==='enlarge')return portraits(id);
    if(k==='browse')return displayPortrait((portraitIndex+id+N.length)%N.length);
    if(k==='intro')return firstMeeting(id);
    if(k==='introReply')return firstMeeting(Math.floor(id/2),id%2);
    if(k==='introBook'&&get(id))return person(id,1);
    const s=read(),b=data();
    const i=selected,p=get(i),r=N[i];
    const branch=branches.find(([normal,friend,slot])=>k===friend||k===normal&&(slot===undefined||slot===id));
    if(branch){
      const [normal,friend,slot]=branch;
      if(!p||slot!==undefined&&slot!==id||k!==(eligible(i)?normal:friend))return;
      k=normal;
    }
    if(k==='heart'||k==='heartEnter'||k==='heartAgain'||k==='heartChoice'||k==='heartConfess')return heartAction(k,id,target);
    changed=true;
    if(k==='patrol')return showTravel(2,{patrol:true});
    if(k==='zoneBook')return showTravel(2,{zone:id});
    if(k==='duo')return showTravel(id);
    if(k==='highlights'||k==='onRoad')return showTravel(3,{film:id,live:k==='onRoad'});
    if(k==='tripStory'&&G.TravelLog.story(s,id))return showTravel(3,{buddy:id});
    if(k==='weapon')return page===5&&i===id&&p?showTravel(1,{buddy:id}):undefined;
    if(k.startsWith('duo-'))return page===11?duo?.handle(k.slice(4),id):undefined;
    if(k.startsWith('wall-'))return page===10?wall?.handle(k.slice(5),id,target):undefined;
    switch(k){
    case 'partyInvite':
      if(page!==9||b.party.length>=4)return;
      nav(3);return invite();
    case 'partyMember':
      if(page!==9||!b.party.includes(id))return;
      focusedMember=id;return nav(3);
    case 'retryBooks':failed.delete(currentBook());return draw(true);
    case 'report':return report();
    case 'record':if(monitor.read().active){monitor.stop();return report()}monitor.start();close();notify('实测开始，可在画质与省电中查看');return;
    case 'bench':return runBench();
    case 'stopBench':return stopBench();
    case 'close':return close();
    case 'page':if(id===4)sync();if(id===0||id===1)acknowledge(id===0);return nav(id);
    case 'world':sync();return nav(worldFight()?7:4);
    case 'starHunt':return nav(starRaid(b.raid)?7:8);
    case 'starView':
      if(page!==8||!B.stars[id])return;
      starId=id;return draw(true);
    case 'starRewards':return starRewards(id===1);
    case 'starBox':
      if(page!==8||B.huntInfo(s).day!==starRewardsDay){close();return notify('今日悬赏已刷新，请重新预选')}
      if(!B.pickHunt(s,id))return notify('当前无法更改宝匣');
      starRewards(true);return notify('半血宝匣已选'+starBox(B.huntInfo(s)));
    case 'starBook':return starBook();
    case 'claimStar':{
      if(page!==8||!canClaim())return;
      const msg=G.claimStarRelic(s);
      starBook();return notify(msg);
    }
    case 'starStart':{
      const h=B.huntInfo(s);
      if(page!==8||starDay!==h.day||h.id!==id||starId!==id)return notify('今日悬赏已刷新');
      return begin(400+id);
    }
    case 'mail':acknowledge(false);return nav(1);
    case 'visitInvite':
      fromInvite=true;
      if(N[id])return person(id,get(id)?.points>=200&&get(id).chapter<3?1:0);
      filter=0;acknowledge(true);nav(0);
      box.querySelector('.yDirectory')?.setAttribute('open','');
      return;
    case 'backInvite':
      if(fromInvite){nav(3);teamInviteResume()}
      return;
    case 'home':{
      const visit=visitor(b);
      if(visit)visit.visited=true;
      return person(visit?.from??partner()?.id);
    }
    case 'filter':
      filter=id;nav(0);
      box.querySelector('.yDirectory')?.setAttribute('open','');
      box.querySelector('.yDirectory')?.scrollIntoView?.({block:'nearest'});
      return;
    case 'profile':return person(id);
    case 'whispers':return whispers(id);
    case 'whisper':
    case 'whisperReply':{
      const reply=k==='whisperReply',scene=reply?Math.floor(id/2):id;
      return whispers(Math.floor(scene/moments.length),scene%moments.length,reply?id%2:undefined);
    }
    case 'meet':if(B.meet(s,id)){person(id,1);story(0)}return;
    case 'tab':if(id===3&&!eligible(i))return;tab=id;return nav(5);
    case 'daily':{
      if(id===8&&!eligible(i)||id>=9&&id<=10&&!partner(i))return;
      if(id===1)return gifts();
      if(id===7)return prep(300+i);
      if(id===5||id===8)return open(id===8?'两心相约':'结伴游历',tip('选一处想去的地方。'+(eligible(i)?'游历和约会各有一次机会。':''))+
        tray(B.places.map((l,k)=>act('travel',l+(B.bit(p.visits,k)?' · 去过':''),id*10+k)).join('')));
      if(id===12){
        const items=G.recycleList(s).filter(g=>g.q<5&&!g.pins?.length);
        return open('赠送闲置装备',tip('只显示可分解的备用装备。赠送后物品移出行囊，永久增加同伴装备等级。当前 '+p.gear+' / 10。')+
          (items.map(g=>row(safe(G.itemName(g)),equipmentPreview(i,p,g.q),act('equipAsk','选中',g.id,'',p.gear>=10))).join('')||tip('暂无可赠装备。')));
      }
      const chatted=B.bit(p.acts,0);
      const msg=B.act(s,i,id);
      if(!msg){notify('材料不足或今日已完成');return}
      if(id===0&&tale(i))return conversation(chatted?-1:undefined,msg);
      open(r.name+' · '+B.activities[id],exchange(i,id,msg)+(id===10?whisperLink(i,1):'')+
        tray(act('close','知道了')+act('tab','读传记',1,'main')));
      // Map conversations can precede the profile's first book request.
      // Upgrade the open dialog when it arrives, without repeating B.act.
      if(id===0&&volume('tales')){
        const node=document.querySelector('#popup .yVoice');
        loadBook('tales',i).then(ok=>{
          if(ok&&node?.isConnected&&document.getElementById('popup').open&&selected===i&&read().bonds?.people[i]===p)
            conversation(chatted?-1:undefined,msg);
        });
      }
      return;
    }
    case 'letter':return letter(id);
    case 'reply':{const index=Math.floor(id/2);if(B.respond(s,index,id%2))return letter(index);return}
    case 'ask':return conversation(id);
    case 'travel':{
      const activity=Math.floor(id/10),msg=B.act(s,i,activity,id%10);
      if(msg)open(B.places[id%10],cg(i,1)+tip(msg)+B.followUp(s,i).map(k=>heading(letterText(k)[0])+prose(letterText(k)[4+b.memories[k]%2])).join('')+(tale(i)?'<blockquote>「'+tale(i).day[scenes[activity]]+'」</blockquote>':'')+
        (activity===8?whisperLink(i,0):'')+act('close','回山',0,'main'));return;
    }
    case 'equipAsk':{
      const item=G.recycleList(s).find(g=>g.id===id&&g.q<5);
      if(!item||p.gear>=10||B.bit(p.acts,12)||p.points<200)return notify('该装备已不可赠送');
      return open('确认赠送',card(row(safe(G.itemName(item)),equipmentPreview(i,p,item.q,true)))+
        tip('赠送给'+r.name+'后装备将离开行囊，无法取回。')+tray(act('close','取消')+act('equip','确认赠送',id,'main')));
    }
    case 'equip':{const before=p.points,ok=B.equip(s,i,id,G.recycleList(s));close();notify(ok?'已赠送装备 · 好感 +'+(p.points-before):'该装备已不可赠送');return}
    case 'aid':
      if(page===5&&i===id&&p?.need)return assistAlly(i,p.need,false);
      return;
    case 'allyAid':{
      const member=id%100,expected=Math.floor(id/100),dialog=document.getElementById('popup');
      if(![1,2].includes(expected)||!get(member))return;
      if(dialog.open){
        if(!dialog.contains(target)||shownTraining?.i!==member||shownTraining.need!==expected)return;
      }else if(page!==3||member!==focusedMember||!b.party.includes(member)||!box.contains(target))return;
      return assistAlly(member,expected,dialog.open);
    }
    case 'sideMore':
      if(id===0)return sideReply(i,0,0);
      if(id===1)return gifts(true);
      if(id===2)return open('支线 · 再游',tip('选择同行地点。此次计入游历委托，不重复获得好感或物品。')+
        tray(B.places.map((name,k)=>act('sideWalk',name,k)).join('')));
      return;
    case 'sideWalk':return sideReply(i,2,id);
    case 'sideGift':return sideReply(i,1,id);
    case 'makeSide':
    case 'make':if(B.craft(s,id)){gifts(k==='makeSide');notify('制成'+B.gifts[id]+' ×1')}return;
    case 'give':{
      const points=B.give(s,i,id);if(points===null)return;
      const replies=tale(i)?.gift||(eligible(i)?['你怎么知道，我一直在找这个？','我很喜欢，会好好收着的。','多谢好意。下次还是一同喝茶吧。','这份心意，我记下了。']:
        ['多谢道友！我正缺这个。','这份礼物正合用，多谢。','我不太用得惯这个，还是多谢道友。','东西收到了，辛苦你跑这一趟。']);
      const reply=replies[id===r.fav?0:id===r.like?1:id===r.hate?2:3];
      return open('赠予'+r.name,`<div class="yTalk">${face(i)}<p>「${reply}」<br>${B.gifts[id]} · 好感 ${points>=0?'+':''}${points}</p></div>`+act('close','收起',0,'main'));
    }
    case 'read':return story(id);
    case 'extra':return extra(id);
    case 'answer':return extra(Math.floor(id/2),id%2);
    case 'chapter':{const before=p.points;if(B.chapter(s,i,id%10,Math.floor(id/10))){close();notify('传记已收录 · 好感 +'+(p.points-before)+' · 获赠'+B.gifts[r.like])}return;}
    case 'side':{
      const before=p.points,ok=B.side(s,i,id);
      if(ok||B.bit(p.side,id))open('支线 · '+r.name,tip(biography(i).tasks[id][3])+(ok?tip('好感 +'+(p.points-before)+' · 获得'+B.gifts[r.fav]):'')+act('close','收起'));return;
    }
    case 'secret':{
      const before=p.points,ok=B.secret(s,i,id);
      if(!ok&&!B.bit(p.hidden,id))return notify('尚未满足探寻条件');
      const route=biography(i);
      return open(id?'岁月回音':route.title,(id||eligible(i)?cg(i,1)+tip(id?ending(i,12):route.note):voice(i,route.note))+
        (ok?tip(id?'已解锁隐藏结局 · 功法精进':'好感 +'+(p.points-before)+' · 残页 +2'):'')+act('close','收起'));
    }
    case 'archive':return archive(id);
    case 'archiveList':return open('前尘往事',N.filter(r=>get(r.id)).sort(byFavor).map(r=>row(r.name,'《'+r.book+'》',act('archive','回顾',r.id))).join('')||tip('尚未结识道友'));
    case 'partners':return partnerList();
    case 'partner':if(B.selectPartner(s,id))nav(2);return;
    case 'proposal':
      if(!eligible(i)||!p||id!==i||page!==5||tab!==3)return;
      return open('结缘大典',cg(i,1)+tip('愿与'+r.name+'结为道侣，同修大道，共赴仙途？')+tray(act('close','再想想')+act('vow','结为道侣',2,'main')));
    case 'separate':
      if(!partner(id))return;
      return open('一别两宽',tip('解除与'+N[id].name+'的关系将减少 150 好感（最低保留 350），清空与其共同的信物等级和花笺，保留传记与结局。其他道侣不受影响。')+tray(act('close','留下')+act('confirmSeparate','确认解除',id,'warn')));
    case 'confirmSeparate':
      if(B.vow(s,id,3)){nav(2);notify('已与'+N[id].name+'解除关系，过往仍存于传记')}
      return;
    case 'bamboo':return bamboo(true);
    case 'bambooAsk':{
      const j=B.bambooId;
      if(!eligible(j)||!get(j)||get(j).points<800||B.marriage(b,j))return;
      return open('一对引路铃',cg(j,0)+storyNote(j,1)+tip('许青筠轻轻摇了摇手里的铜铃。「你愿意收下另一枚，与我结为道侣吗？」')+
        tip('现在结缘不消耗白玉簪，八章传记仍可从头阅读。也可日后在「仙缘 → 许青筠 → 结缘」中回应。')+
        tray(act('close','再想想')+act('bambooYes','结为道侣',j,'main')));
    }
    case 'bambooYes':
    case 'vow':{
      const j=k==='bambooYes'?B.bambooId:i;
      if(!eligible(j))return;
      if(k==='bambooYes')id=2;
      if(id===3||!B.vow(s,j,id))return notify('结缘条件尚未满足');
      if(id===2){nav(2);return open('良缘天成',`<div class="yCeremony">${cg(j,2)}<div>${thumb(-1)}<b>${safe(s.name)}　与　${N[j].name}</b>${thumb(j)}</div>
        <p>愿同看山河岁月，共赴云外仙途。</p><small>${hours(B.marriage(b,j).wedding)} · 于栖云峰结缘</small></div>`+act('close','同归仙府',0,'main'))}
      const words=id?(tale(j)?.notes[1]||'以「'+r.token+'」为信，愿你常伴左右。'):r.lines[2];
      return open(id?'交换信物':'月下表白',`<div class="yTalk">${face(j)}<p>${words}</p></div>`+(id?tip('收到信物 · '+r.token):'')+act('close','珍藏此刻'));
    }
    case 'house':B.household(s,id+1);return;
    case 'household':{
      const m=partner();if(!m)return;
      const who=get(m.id),before=who.points;
      if(B.household(s,id)&&id===5){
        const note=storyNote(m.id,2,'还记得结缘那天的风么？我把一片落花夹在了我们的书里。');
        open('又是七日 · '+N[m.id].name,cg(m.id,2)+note+tip('花笺 +2，好感 +'+(who.points-before)+'。')+act('close','珍藏此刻'));
      }
      return;
    }
    case 'receive':B.receive(s,id);return;
    case 'all':for(const m of b.mail)B.receive(s,m.id);return;
    case 'focusMember':{
      if(page!==3||!b.party.includes(id))return;
      focusedMember=id;
      draw();
      box.querySelector('.ySlot[aria-pressed=true]')?.focus?.({preventScroll:true});
      return;
    }
    case 'swapMember':if(page===3&&b.party.includes(id))return invite(id);return;
    case 'replaceMember':{
      const slot=b.party.indexOf(replacingMember);
      if(page!==3||slot<0||!N[id]||b.party.includes(id))return;
      // Check the existing join rules on a draft, without first removing a teammate.
      const draft={...b,party:b.party.filter(member=>member!==replacingMember)};
      if(!B.join({...s,bonds:draft},id))return notify('好感达到 200 并读完第三章即可入队');
      b.party[slot]=focusedMember=id;
      replacingMember=-1;
      close();notify(N[id].name+'已上阵');return;
    }
    case 'join':{
      if(!B.join(s,id))return notify('需为挚友，队伍最多四位同伴');
      const joined=b.party.includes(id);
      if(joined)focusedMember=id;
      close();notify(joined?'已加入仙盟队伍':'已撤下');return;
    }
    case 'up':{const k=b.party.indexOf(id);if(k>0)[b.party[k-1],b.party[k]]=[id,b.party[k-1]];return}
    case 'choose':return invite();
    case 'hero':return open('主角协战',tip('开战时锁定队伍、功法、装备与丹药。单人和组队共用功法、流派、灵宠和法宝效果。气势满后自动合击。组队不占秘境挂机位置。'));
    case 'bossPlan':return switchPlan(id,target);
    case 'links':return links();
    case 'joint':{
      const l=B.links[id],before=l.slice(0,2).map(j=>get(j)?.points),ok=B.joint(s,id);
      if(!ok&&!B.bit(b.joints,id))return;
      return open(l[2],`<div class="yPair">${face(l[0])}${face(l[1])}</div>`+tip(l[5])+tip('合击「'+l[3]+'」 · '+l[4])+
        (ok?tip(before.map((points,k)=>N[l[k]].name+'好感 +'+(get(l[k]).points-points)).join(' · ')+' · 残页 +2'):'')+act('close','收起'));
    }
    case 'arts':return companionArts(id);
    case 'setArt':{
      const who=Math.floor(id/3),choice=id%3;
      if(!B.chooseCompanion(s,who,choice))return notify('此功法尚未解锁');
      companionArts(who);
      return notify('已装配「'+heritageName(who)+'」 · 下一场生效');
    }
    case 'upgrade':return upgrade(id);
    case 'strat':{
      const member=Math.floor(id/10),before=b.strategy[member];
      if(!B.plan(s,member,id%10))return;
      if(!save()){
        B.plan(s,member,before);
        upgrade(detail);return notify('存档写入失败，已保留原战术');
      }
      return upgrade(detail);
    }
    case 'shop':return shop();
    case 'spend':{
      const k=Math.floor(id/100),i=id%100;
      if(k===0||k===1){
        const prop=k===0?'skill':'lv';
        if(shownTraining?.i!==i||get(i)?.[prop]!==shownTraining[prop]||k===1&&get(i)?.need!==shownTraining.need){
          upgrade(i);notify('道友修为已变化，请核对所需材料');return;
        }
      }
      const before=k===1?get(i).lv:k===0?get(i).skill:undefined;
      if(B.spend(s,k,i)){
        if(k===2)shop();else upgrade(i,k===0?before:undefined);
        if(k===0){
          cultivate?.({cue:B.skillPrice(get(i).skill)?'ink':'seal'});
        }else if(k===1){
          if(G.realm(before)===G.realm(get(i).lv))cultivate?.({cue:'level'});
          showAllyBreakthrough(i,before,get(i).lv);
        }else{
          cultivate?.({cue:'gold'});notify('已兑换');
        }
      }
      return;
    }
    case 'returnFight':if(b.raid)nav(7);return;
    case 'towerTeam':return nav(3,'tower');
    case 'backTower':if(teamFrom==='tower')return returnTower();return;
    case 'formation':{
      if(wallPending())return nav(10);
      if(b.raid)return nav(7);
      if(!b.party.length){nav(3,'tower');notify('先邀请一位挚友加入队伍');return}
      const target=B.formations[id]?.boss;
      if(!B.begin(G,s,0,target,0,true,id))return notify('需先登顶通天塔');
      if(!save()){b.raid=null;notify('本机写档失败，未开战');return}
      nav(7);return;
    }
    case 'worldList':return worldList();
    case 'pickWorld':if(B.worldIds.includes(id)){rememberWorld(id);nav(4)}return;
    case 'rewardList':if(B.worldIds.includes(id))return open(B.bosses[id][0]+' · 全部奖励',lootPreview(id));return;
    case 'hunt':{
      const boss=B.worldIds[id];
      if(boss===undefined)return;
      sync();
      if(b.raid)return nav(7);
      rememberWorld(boss);nav(4);
      return prep(boss,!B.worldRemaining(s));
    }
    case 'rehearse':return prep(id,true);
    case 'compareDrill':return compareDrill(id);
    case 'probeAlly':case 'probePlan':case 'probeMode':case 'useProbe':return editProbe(k,id,target);
    case 'sim':return begin(id,true);
    case 'details':return raidDetails(playing?.current||b.raid);
    case 'pace':
      if(page===7&&raidStage(b.raid)&&(!b.raid.status||playing)){
        highlights=!highlights;
        if(watch)watch.active=highlights;
        changed=true;draw();
      }
      return;
    case 'prep':return prep(id);
    case 'begin':return begin(id);
    case 'fast':if(practice)fast=!fast;return;
    case 'finish':{
      if(!b.raid?.status)return;
      const {kind,target,formation}=b.raid;b.raid=null;
      if(formation!==undefined)return returnTower();
      if(kind===0)rememberWorld(target);
      if(kind===3)return person(target);
      return nav(B.raidBoss(kind,target)?.page??3);
    }
    case 'ascend':if(!B.ascend(s))return notify('尚未满足飞升条件');
      if(b.ascend===1)return open('天门初启',cg(b.flying,1)+tip(N[b.flying].name+'与你一同登上最后一级石阶。雷云之后，还藏着最后一场考验。'));
      return epilogue();
    case 'epilogue':if(b.ascend===2)epilogue();return;
  }}
  function epilogue(){
    open('云外同行',cg(data().flying,1)+tip('你与'+N[data().flying].name+'并肩穿过雷门。司命收起星盘，云梦瑶指向云海深处的一片梯田。「原来，凡间的种子也能在这里开花。」')+
      tip('你们在仙庭种下第一株灵稻。人间故友仍可通过传书联系。')+
      tray(act('profile','拜访司命',17)+act('profile','拜访云梦瑶',13)));
  }
  function showAllyBreakthrough(i,from,to,extra=''){
    if(!N[i]||!(from>=0&&to>from&&to<=G.MAX))return;
    const major=G.realm(to)>G.realm(from),title=major?'大境突破':'突破成功';
    // Use the current dialog's live region after redraw. The shared notice
    // timer replaces a previous rise instead of queuing a second overlay.
    const inDialog=document.getElementById('popup')?.open;
    const ranks=G.rank(from)+' → '+G.rank(to);
    for(const key of ['toast','insideNote']){
      const previous=document.getElementById(key);
      if(previous?.querySelector('.yAllySeal')){previous.className='notice';previous.textContent=''}
    }
    if(major&&onAllyRite?.(G.realm(to)-1,ranks,{
      slot:i+2,female:N[i].female,name:safe(N[i].name),portrait:thumb(i),extra:safe(extra)
    }))return;
    notify(ranks,'yAllyRise'+(major?' yAllyMajor':''),N[i].name+' · '+title);
    const note=document.getElementById(inDialog?'insideNote':'toast');
    if(!note)return;
    note.innerHTML=`<div class="yAllySeal">
      <span class="yAllyHalo" aria-hidden="true">${thumb(i)}</span>
      <span class="yAllyText"><span><strong>${N[i].name}</strong> ${title}${extra?'<small>'+safe(extra)+'</small>':''}</span>
        <span class="yAllyRanks">${G.rank(from)} <i>→</i> <b>${G.rank(to)}</b></span></span>
    </div>`;
  }
  const wall=root.YunWallUI?.({G,raidShell,read,btn,notify,safe,n,save,fxPrefs,wallAudio,thumb,team:()=>nav(3),hub:()=>nav(9),
    resume:()=>nav(7),refresh:(reset=false)=>{changed=true;draw(reset)},active:()=>page===10&&active()});
  return {unread,start,home,worldHome,watchingWorld,iconKey,atlasPerson,atlasInteract,handle,draw,leave,pulse,bamboo,showArrival,showAllyBreakthrough,wallPending,watchingDuo:()=>page===11&&duo?.presenting(),watchingWall:()=>page===10&&wall?.presenting()};
}
root.YunFriends={create};
})(window);
