/* Companion controls and the travel journal share the friends sheet.
 * Only an explicit atlas challenge starts a fight here. Playback is read-only. */
(function(root){
'use strict';
function create(ui){
  const {G,read,refresh,act,card,row,tray,tip,heading,bar,thumb,travelScene,notify,safe,n,save,box}=ui;
  const D=G.Voyage||root.YunDuo,B=G.Bonds,A=G.Atlas,T=G.Training,S=D.schools;
  const L=G.TravelLog;
  const tabs=['follow','training','atlas','records'],labels=['随行','独立历练','地方志','战报'];
  const titles=['随行道友','独立历练','地方志','历练战报'];
  const hazards=['洪峰','逆风','石闸'];
  const modes={expedition:'同行奇遇',hidden:'双人隐首',solo:'独战隐首',escort:'一诺千里'};
  const seals=[[1,'双人生还'],[4,'八轮内'],[16,'轻舟'],[32,'故人']];
  const stations=['','逆水','守渡','送灯'];
  const names=ids=>ids.map(i=>B.duoCards[i]?.name).filter(Boolean).join(' · ');
  const person=id=>B.roster[id]?.name||'独行';
  const member=(o,i)=>i?person(i===2?o.guest:o.id):'主角';
  const battleType=o=>D.label(o)||modes[o.mode];
  const btn=(k,t,id=0,cl='',off=false)=>act('duo-'+k,t,id,cl,off);
  let tab='follow',draft,choosing=false,focus=-1,opened,view='',index=0,until=0,speed=1,high=false,owner;
  let followStamp,lastCheck=0;
  const stamp=({id,z,active,next,count})=>[id,z,active,Math.ceil(next/60000),count].join('/');
  const title=()=>view?'历练战报':draft?modes[draft.mode]:titles[tabs.indexOf(tab)];
  function go(to,opts={}){
    const s=read();
    draft=opened=undefined;choosing=false;view='';
    focus=Number.isInteger(opts.buddy)&&s.bonds.people[opts.buddy]?opts.buddy:-1;
    tab=tabs.includes(to)?to:'follow';
    if(to==='run'&&['hidden','solo','escort'].includes(opts.mode)){
      tab='atlas';
      draft=D.prepare(G,s,{...opts,preset:1});
    }
    if(to==='training'&&focus>=0)T.focus(s,focus);
    if(to==='atlas'&&focus>=0)A.handle(s,'person',focus);
    else if(to==='atlas'&&Number.isInteger(opts.zone))A.handle(s,'map',opts.zone);
    if(to==='records'&&focus<0&&!opts.live)L.read(s);
  }
  function start(id,source){
    owner=read().created;
    if(!source)return handle('tab',tabs[id]?id:0);
    go(tabs[id],source);
    if(source.film){
      const entry=D.records(read()).find(r=>r.serial===source.film);
      if(entry){
        opened={entry,frames:D.unpack(entry.history),live:!!source.live};
        runFilm(1);
      }
    }
    refresh(true);
  }
  function leave(){clearStage();field=sequence=undefined;view='';opened=draft=undefined;choosing=false;focus=-1;tab='follow'}
  function ctx(key){
    return {...ui,go,bridgeLetter,act:(k,...args)=>btn(key+'-'+k,...args)};
  }
  function bridgeLetter(s){
    const r=D.records(s).filter(r=>r.forgone).sort((a,b)=>b.serial-a.serial)[0];
    if(!r)return '';
    const name=names([r.forgone]);
    const later=r.cards.includes(r.forgone)?'后来竟又遇见了这张牌。':'';
    return card(row(person(r.o.id)+' · 渡口旧事',
      '我重读了'+G.zones[r.o.z].name+'那页行卷。原来你没挑「'+name+'」，是花两张票，给咱们多备了一根绳。'+later,
      btn('report','翻开行卷',r.serial)));
  }
  function dock(s){
    const news=L.status(s).unread>0;
    return '<div class="duoTabs">'+labels.map((t,i)=>btn('tab',t+(i===3&&news?'<i aria-label="有新战报"></i>':''),
      i,tab===tabs[i]?'sel':'')).join('')+'</div>';
  }
  const cover=(z,tag,name,sub)=>`<div class="duoCover" style="${travelScene(z)}"><small>${tag}</small><b>${name}</b><span>${sub}</span></div>`;
  const fold=(key,title,body)=>'<details class="duoFold duoMore" data-fold="'+key+'"><summary>'+title+'</summary><div>'+body+'</div></details>';
  const known=s=>B.roster.map((_,i)=>i).filter(i=>s.bonds.people[i]);
  function roster(s,ids,key,selected=-1){
    return '<div class="duoRoster">'+ids.map(i=>{
      const p=s.bonds.people[i],status=key==='buddy'?G.rank(p.lv):D.eligible(s,i)?'可并肩作战':'同行寻踪';
      return btn(key,thumb(i)+'<span>'+person(i)+'<small>'+status+'</small></span>',i,i===selected?'sel':'');
    }).join('')+'</div>';
  }
  function followers(s){
    const status=L.status(s),{id,z,active,next}=status;
    followStamp=stamp(status);
    const last=s.clears.reduce((last,clear,i)=>clear?i:last,-1);
    const nextAct=id>=0?(L.story(s,id)?.variant??-1)+1:0,home=id>=0?G.TravelStories.home(id):-1;
    const pending=home>=0&&nextAct<3,scene=z>=0?z:pending?home:Math.max(0,last);
    const where=z>=0?'正在历练 · '+G.zones[z].name:pending?'个人故事 · '+G.zones[home].name+' '+nextAct+'/3':last<0?'秘境历练':'推荐重游 · '+G.zones[last].name;
    const hint=active?'再历练约 '+Math.max(1,Math.ceil(next/60000))+' 分钟，会有新的奇遇。':
      z>=0&&!s.clears[z]?'首通后再来，就能遇见途中奇遇。':'重游已通关的秘境，沿途自动触发奇遇。';
    const current=id<0?(z>=0?'独自历练':'暂无随行道友'):thumb(id)+person(id)+'随行中';
    const ids=known(s).filter(i=>i!==id);
    ids.sort((i,j)=>Number(j===focus)-Number(i===focus)||Number(D.eligible(s,j))-Number(D.eligible(s,i))||
      s.bonds.people[j].lv-s.bonds.people[i].lv);
    const choices=ids.length?roster(s,ids,'follow'):id<0?
      card(row('尚未结识道友','结识后即可邀请随行。',btn('visit','去仙缘'))):'';
    return '<section class="duoFollow">'+cover(scene,where,current,hint)+
      heading(id<0?'邀请随行':ids.length?'更换道友':'当前随行',id<0?'':btn('stop','结束随行',id,'soft'))+
      choices+tip('随行期间，该道友的独立历练暂停。换人或结束随行保留进度。')+
      (id>=0&&!D.eligible(s,id)||ids.some(i=>!D.eligible(s,i))?
        tip('同行寻踪的道友好感达到 200、读完传记第三章后，就能并肩作战。'):'')+'</section>';
  }
  function challenge(s,o){
    const solo=o.mode==='solo',esc=o.mode==='escort',boss=A.book[o.z];
    if(choosing){
      const ids=known(s).filter(i=>D.eligible(s,i)&&A.open(s,o.z,o.mode,i,o.route,true));
      return heading('选择同行道友',btn('done','返回'))+roster(s,ids,'buddy',o.id);
    }
    const testErr=D.lock(G,s,o,true),err=o.trial?testErr:D.lock(G,s,o);
    const name=esc?'渡客 · '+stations[1+o.route]:boss.boss;
    const banner=cover(o.z,esc?'三战同行':'一战定胜负 · 十五轮',
      G.zones[o.z].name+' · '+name,esc?'每战八轮，气血保留，约定只触发一次':boss.rule);
    const team=solo?'':card(row(thumb(o.id)+person(o.id),'自动搭配 · '+B.strategies[o.plan],esc?'':btn('edit','换人',1,'soft')));
    const launch='<div class="duoLaunch">'+btn('test','免费试跑',0,o.trial?'main':'',!!testErr)+
      (o.trial?'':btn('depart',esc?'开始护送':solo?'独自出发':'一起出发',0,'main',!!err))+'</div>';
    return '<div class="duoReady">'+banner+team+(err?tip(err+'。'):'')+launch+
      tray(btn('back','回地方志',0,'soft'))+'</div>';
  }
  function records(s){
    const b=D.book(s),list=D.records(s),events=L.events(s);
    const matches=r=>focus<0||r.o.id===focus;
    const recent=b.recent.filter(matches),saved=list.filter(r=>matches(r)&&!b.recent.includes(r)&&b.saved[r.o.z]?.serial===r.serial);
    const best=b.spotlight;
    const other=best&&matches(best)&&!recent.concat(saved).some(r=>r.serial===best.serial);
    const story=focus<0?null:L.story(s,focus);
    const notes=focus<0?events:events.filter(e=>e.guest===focus||e.id===focus&&!(story&&e.kind==='story'));
    const filter=focus<0?'':heading(thumb(focus)+person(focus),btn('tab','查看全部',3,'soft'));
    const time=e=>new Date(e.time%86400000+28800000).toISOString().slice(11,16);
    const battle=r=>{
      const star=b.saved[r.o.z]?.serial===r.serial,event=events.find(e=>e.serial===r.serial);
      const label=(best?.serial===r.serial?'精彩 · ':'')+(event?time(event):modes[r.o.mode]);
      return '<article class="duoEntry"><div><strong>'+(star?'★ ':'')+G.zones[r.o.z].name+' · '+person(r.o.id)+'</strong>'+
        '<small>'+label+' · '+safe(D.describe(r))+'</small></div>'+
        tray(btn('highlight','高光',r.serial,'main')+btn('replay','全程',r.serial)+btn('report','详情',r.serial))+'</article>';
    };
    const note=e=>{
      const text=G.TravelStories.describe(e),available=e.serial>0&&list.some(r=>r.serial===e.serial);
      const result=e.kind==='trio'?' · 三人战 · 第 '+e.turn+' 轮'+(e.win?'胜出':'退守'):
        e.trial?' · 隐首试招，不计首胜':e.serial||e.kind==='boss'||e.kind==='voyage'?e.win?' · 胜出':' · 退守':'';
      const gain=e.material==='herbs'?' · 灵草 +1':e.material==='iron'?' · 玄铁 +1':e.kind==='spring'?' · 静修 +10%（10 分钟）':'';
      const meta=(e.time?time(e)+' · ':'')+G.zones[e.z].name+result+gain+(e.stones?' · 灵石 +'+n(e.stones):'');
      return '<article class="duoNote">'+heading(safe(text.title),available?btn('report','战报',e.serial,'soft'):'')+
        '<small>'+meta+'</small>'+tip(safe(text.text))+'</article>';
    };
    let html=filter;
    // Earlier acts can outlive the event list. Re-read the story text only.
    if(story)html+=card(Array.from({length:story.variant+1},(_,variant)=>note({...story,variant,stones:0,time:0})).join(''));
    if(other)html+=heading('留存高光')+card(battle(best));
    if(focus<0){
      const stories=(s.duo?.travel?.stories||[]).flatMap((e,i)=>e?[row(thumb(i)+person(i),G.zones[e.z].name+' · 已遇 '+(e.variant+1)+' 幕',btn('acts','重温',i,'soft'))]:[]);
      if(stories.length)html+=fold('acts','同行故事 · '+stories.length+' 人',card(stories.join('')));
    }
    if(notes.length)html+=heading('奇遇行卷')+card(note(notes[0]))+
      (notes.length>1?fold('earlier','更早的奇遇 · '+(notes.length-1),card(notes.slice(1).map(note).join(''))):'');
    if(recent.length)html+=heading('最近战报')+card(recent.map(battle).join(''));
    if(saved.length)html+=fold('saved','收藏战报 · '+saved.length,card(saved.map(battle).join('')));
    if(!story&&!other&&!recent.length&&!saved.length&&!notes.length)html+=card(row('尚无记录','重游已通关的秘境，奇遇和战报会自动记在这里。'));
    if(focus<0&&b.marks.some(Boolean))html+=fold('marks','十境留印 · '+b.marks.filter(Boolean).length+' / 10',
      G.zones.map(({name},i)=>{
        const m=b.marks[i];
        if(!m)return '';
        const earned=seals.filter(([bit])=>m.seals&bit).map(([,label])=>label);
        return row(name,'与'+person(m.first)+'首胜 · '+m.count+' 胜 · 最快 '+m.fast+' 轮<br>'+
          earned.join(' / ')+'<br>'+S.filter((_,j)=>m.schools>>j&1).join(' · '));
      }).join(''));
    return '<section class="duoJournal">'+html+'</section>';
  }
  const lineTitle=f=>'第 '+f.node+' 站 · '+safe(f.name)+(f.turn?'　'+f.turn+' 轮':'');
  function moments(frames){
    const chosen=new Set();
    // A real companion cast and the decisive exchange are better than a
    // provisioning stop. Preserve the order of turns, including the guest.
    const cast=frames.findIndex(f=>f.turn&&f.casts?.slice(1).some(Boolean));
    if(cast>=0)chosen.add(cast);
    const guest=frames.findIndex(f=>f.turn&&f.casts?.[2]);
    if(guest>=0)chosen.add(guest);
    for(const pattern of [/回护|掠阵|孤城|复生|险渡余票/,/破盾|裂甲|霜击|点燃|引燃|御灵护渡|青丘护渡|绳补给|阻止/]){
      const i=frames.findIndex(f=>f.log.some(x=>pattern.test(x)));
      if(i!==-1&&chosen.size<2&&frames[i].turn)chosen.add(i);
    }
    chosen.add(frames.length-1);
    return Array.from(chosen).sort((a,b)=>a-b);
  }
  function report(s){
    const {entry:r,frames,trial,original}=opened,o=r.o,z=o.z,long=o.mode==='expedition'&&!o.encounter,b=D.book(s),last=frames[frames.length-1];
    const recent=b.recent.some(x=>x.serial===r.serial)||b.spotlight?.serial===r.serial;
    const back=btn('back',opened.fresh?'回地方志':'返回战报列表',0,'main');
    const intro=trial?'试跑 · 不计入行卷':battleType(o)+' · '+person(o.id)+(o.guest>=0?'、'+person(o.guest):'');
    const road=long?' · '+(r.risk?'险滩':'浅滩')+' / '+hazards[r.haz]:'';
    const outcome=safe(r.win?D.describe(r):r.why)+(long?'　'+S[o.main]+'系':'');
    const health=last.hp.map((v,i)=>'<div><strong>'+member(o,i)+'</strong><small>'+
      n(v)+' / '+n(last.max[i])+'</small>'+bar(100*v/last.max[i])+'</div>').join('');
    let html=cover(z,intro+road,G.zones[z].name+' · '+(r.win?'凯旋':'止步第 '+r.stop+' 站'),outcome)+
      (r.note?tip(safe(r.note)):'')+
      (original?card(row('同局对比',safe('原战 · '+D.describe(original)+'　试跑 · '+D.describe(r)),btn('origin','返回原战'))):'')+
      tray(back)+
      card('<div class="duoResultHP" role="group" aria-label="剩余气血">'+health+'</div>');
    const pin=!trial&&recent?btn('pin',b.saved[z]?.serial===r.serial?'已收藏':b.saved[z]?'替换收藏':'收藏',0,'soft',b.saved[z]?.serial===r.serial):'';
    html+=tray(btn('play','看高光',1)+btn('play','看全程',0)+pin);
    if(!trial&&!o.encounter&&r.snapshot&&r.v===D.version){
      html+=fold('compare','同局试跑',tip('沿用原队伍和随机序列，只改一个条件。「拿现在试」会读取当前队伍。')+
        (r.forgone?row('渡口的取舍','若当时放弃补给，改选「'+names([r.forgone])+'」呢？',btn('compare','只改渡口',4)):'')+
        tray((long?btn('compare','只换路线',0)+btn('compare','只换治疗线',1)+btn('compare','改第四轮留招',2):'')+btn('compare','拿现在试',3)));
    }
    let log=(long&&r.cards.length?row('终局手牌',names(r.cards)):'')+heading('此行转折');
    const key=moments(frames);
    log+=key.map(i=>row(lineTitle(frames[i]),safe(frames[i].log.join(' · ')||'此战已定'),btn('jump','重看',i))).join('');
    log+=heading('逐站战报');
    const seen=new Set(frames.map(f=>f.node));
    for(const num of seen){
      const group=frames.filter(f=>f.node===num),end=group[group.length-1];
      log+=`<details class="duoFold" data-fold="node${num}"><summary>${num}　${safe(end.name)}<span>${end.turn?end.turn+' 轮':'整备'}${long?' · '+end.tickets+' 票':''}</span></summary>`+
        group.map(f=>`<div>${f.turn?'<b>第 '+f.turn+' 轮 · 敌 '+n(f.enemy)+(f.shield?'　盾 '+n(f.shield):'')+'</b>':''}
          ${f.options?.length?'<small>候选 · '+names(f.options)+'</small>':''}${f.log.map(line=>'<p>'+safe(line)+'</p>').join('')}
          <small>气血 · ${f.hp.map((v,j)=>n(v)+(f.guard[j]?'（盾 '+n(f.guard[j])+'）':'')).join(' / ')}${f.cd?.length?'　冷却 '+f.cd.map(a=>a.join('·')||'—').join(' / '):''}</small></div>`).join('')+'</details>';
    }
    return html+fold('details','战报详情',log);
  }
  function actor(tile,cls,c=0){
    if(!tile)return '';
    const url=root.YunScenery.sheetUrl(tile.name),cols=tile.cols,rows=tile.rows??(cols===3?1:6);
    const frame=(tile.start??0)+c,row=tile.row??Math.floor(frame/cols);
    return `<i aria-hidden="true" class="duoSprite ${cls}" style="background-image:url(&quot;${safe(url)}&quot;);background-size:${cols*100}% ${rows*100}%;background-position:${100*(frame%cols)/(cols-1)}% ${rows===1?0:100*row/(rows-1)}%"></i>`;
  }
  // A replay owns only a scene, never a second simulation or a live raid.
  let sequence,room,match,round,field,readyBy,waiting=false;
  const clock=()=>room?.clock?.()??performance.now();
  const speedLabel=()=>speed===1?'加速 ×'+root.YunMotion.partySpeed(true):'恢复常速';
  function clearStage(){
    room?.();room=match=round=undefined;waiting=false;
  }
  function closeFilm(){
    clearStage();field=sequence=undefined;view='report';
    if(opened.live)return ui.resumeTravel();
    ui.syncSound?.();refresh(true);
  }
  function play(){
    const r=opened.entry;
    return ui.raidShell({family:'duo',title:opened.live?'途中奇遇':'历练战报'},btn('faster',speedLabel()),nav=>`
      <div class="yRaidHead">${nav}<div class="duoTracker"></div>
        ${bar(100,'yGates')}<div class="yHealth"><strong>${safe(G.zones[r.o.z].name)}</strong><b class="duoFoe"></b></div>
      </div>
      <div id="allianceStage" class="yStage duoField" role="img"></div>
      <div class="duoPanel">
        <div class="duoMessage"></div>
        <div class="duoHP">${opened.frames[index].max.map((_,i)=>`<div><b>${member(r.o,i)}</b><small></small>${bar(100)}</div>`).join('')}</div>
        <div class="duoActions"><div class="duoHolding"></div>${btn('skip',opened.live?'返回秘境':'查看结果',0,'main')}</div>
      </div>`,' duoTheatre'+(ui.fxPrefs()?.reduced?' still':''));
  }
  function runFilm(which=0,from=0){
    high=which===1;
    sequence=B.raidTimeline(high?moments(opened.frames):opened.frames.map((_,i)=>i),high?0:from);
    index=sequence.current;view='play';
  }
  function monster(o,f){
    const mob=D.mob(G,o,f);
    if(mob!=null)return {mob,boss:o.encounter==='mutant'||o.encounter==='grotto'&&f.node===2||o.encounter==='surge'&&f.node===3};
    const mobs=G.zones[o.z].mobs;
    const boss=o.mode==='expedition'?f.node===10:o.mode!=='escort'||f.node===3;
    return {mob:mobs[boss?mobs.length-1:Math.min(mobs.length-2,f.node-1)],boss};
  }
  function poster(o,f){
    const {mob,boss}=monster(o,f),sc=root.YunScenery;
    const sprite=(id,cls,k)=>actor(sc?.dotActor(id),cls,f.turn&&f.casts?.[k]?1:0);
    const caption=f.turn?f.name:names(f.options)||f.name;
    return `<div class="duoArena ${f.turn?'fighting':'resting'}" style="${travelScene(o.z)}">
      <strong>${safe(caption)}</strong>
      ${sprite(Number(opened.entry.sex==='female'),'hero',0)}${o.id<0?'':sprite(o.id+2,'companion',1)}${o.guest>=0?sprite(o.guest+2,'guest',2):''}
      ${f.turn?actor(sc?.dotEnemy(mob),'enemy'+(boss?' lord':''))+'<i class="duoStroke"></i>':''}
    </div>`;
  }
  function health(f,state){
    const enemy=state?.hp??f.enemy,shield=state?.shield??f.shield;
    box.querySelector('.duoFoe').textContent=f.turn?n(enemy)+' / '+n(f.total)+(shield?' ＋盾 '+n(shield):''):'途中休整';
    box.querySelector('.yGates>i').style.width=(f.turn?100*enemy/f.total:100*f.node/10)+'%';
    const cards=box.querySelectorAll('.duoHP>div');
    f.max.forEach((max,i)=>{
      const hp=state?.team[i].hp??f.hp[i],guard=state?.team[i].guard??f.guard[i];
      cards[i].querySelector('small').textContent=n(hp)+(guard?' 盾 '+n(guard):'');
      cards[i].querySelector('.yBar>i').style.width=Math.min(100,100*hp/max)+'%';
    });
  }
  function present(step,state){
    if(!match||view!=='play')return;
    const f=opened.frames[index];
    if(!step){
      // Release the room only on the next UI pulse, outside compose().
      Object.assign(match,round.steps.at(-1).view);
      if(round.finished)match.status=match.won?1:2;
      health(f);waiting=false;until=clock()+(round.finished?460:135)/speed;
      return;
    }
    const start=state===step.before;
    if(start)ui.onWorldRound?.(match,step,step.fast,false);
    const title=ui.actionName(step,match),effect=start?'':ui.actionEffect(step,match);
    box.querySelector('.duoMessage').textContent=title+(effect?'　'+effect:'');
    health(f,state);
  }
  function beginFrame(){
    const f=opened.frames[index],r=opened.entry,o=r.o;
    const long=o.mode==='expedition'&&!o.encounter;
    field.classList.toggle('mutated',o.encounter==='mutant'&&f.node===2||f.name.startsWith('真形 · '));
    field.classList.toggle('hollow',o.encounter==='grotto');
    box.querySelector('.duoTracker').innerHTML='<b>'+lineTitle(f)+'</b><span>'+(long?f.tickets+' 票':battleType(o))+'</span>';
    box.querySelector('.duoHolding').textContent=long?names(f.cards)||'断索 · '+hazards[r.haz]:G.zones[o.z].name+' · '+(o.guest>=0?'三人同行':person(o.id));
    field.setAttribute('aria-label',f.name+(f.turn?' · 第 '+f.turn+' 轮':''));
    if(match&&match.node!==f.node)clearStage();
    round=D.expandRound(G,r,f,index);
    if(round&&root.YunBattle?.scenes&&root.YunAlliance){
      const start=round.steps[0].before;
      const opening=!room;
      if(opening){
        match={kind:B.voyageKind,target:o.z,rules:B.raidFormat.rules,pair:r.snapshot?.pair??-1,
          node:f.node,mob:monster(o,f).mob,max:f.total,status:0,turn:0,...start};
        room=root.YunAlliance(field,match,r.sex,false,read,present);
        readyBy=clock()+2600;
      }
      if(room){
        round.finished=opened.frames[index+1]?.node!==f.node;
        Object.assign(match,start,{won:round.finished&&!f.enemy&&f.hp.every(Boolean)});
        box.querySelector('.duoMessage').textContent=opening?'迎战 · '+f.name:'第 '+f.turn+' 轮';
        health(f,start);
        until=clock()+(opening?680:90)/speed;waiting=false;
        return;
      }
    }
    // Supply stops, old reports without an action track and static clients.
    clearStage();
    field.innerHTML=poster(o,f);
    box.querySelector('.duoMessage').textContent=f.log.join(' · ')||f.name;
    health(f);
    until=clock()+(high?2350:f.turn?1200:1650)/speed;
  }
  function mount(){
    clearStage();field=box.querySelector('.duoField');beginFrame();ui.syncSound?.();
  }
  function pulse(){
    if(tab==='follow'&&!view&&clock()>=lastCheck){
      lastCheck=clock()+1000;
      if(followStamp!==stamp(L.status(read())))refresh();
    }
    if(view!=='play')return false;
    room?.advance?.();
    if(waiting||clock()<until)return true;
    if(room&&round&&match.turn!==round.turn){
      // Give cold sheets time to load before a one-hit victory. The limit
      // lets a missing image fall back without blocking the report.
      if(!match.turn&&room.ready&&!room.ready()&&clock()<readyBy)return true;
      waiting=true;match.turn=round.turn;
      root.YunBattle.scenes.publish(round,speed>1);
    }else if(sequence.last)closeFilm();
    else{index=sequence.seek();beginFrame()}
    return true;
  }
  function render(){
    const s=read();
    if(owner!==s.created){leave();owner=s.created}
    if(view==='play')return play();
    if(view==='report')return report(s);
    if(draft)return challenge(s,draft);
    const content=tab==='training'?T.render(s,ctx(tab)):tab==='atlas'?A.render(s,ctx(tab)):
      tab==='records'?records(s):followers(s);
    return dock(s)+content;
  }
  function launch(s,o,trial){
    if(o.mode==='expedition'||(!trial&&o.trial))return;
    const previous=trial?null:JSON.stringify(s.duo??null);
    const result=D.depart(G,s,o,trial);
    if(result.error)return notify(result.error);
    if(!trial&&!save()){
      if(previous==='null')delete s.duo;else s.duo=JSON.parse(previous);
      return notify('存档写入失败，本次未出发');
    }
    draft=undefined;
    opened={...result,fresh:true};
    if(ui.fxPrefs()?.reduced)view='report';
    else runFilm();
    return refresh(true);
  }
  function handle(k,id){
    const s=read();
    if(view==='play'){
      if(k==='skip')return closeFilm();
      if(k==='faster'){
        const previous=speed,t=clock();
        speed=root.YunMotion.partySpeed(previous===1);
        until=t+Math.max(0,until-t)*previous/speed;
        room?.controls?.(false,speed>1);
        box.querySelector('.yRaidNav .yBtn').textContent=speedLabel();
      }
      return;
    }
    if(k==='tab'&&tabs[id]){
      go(tabs[id]);
      if(tab==='training')T.handle(s,'tab',0);
      if(tab==='atlas')A.handle(s,'tab',0);
      return refresh(true);
    }
    if(k==='visit')return ui.navigate(0);
    if(k==='acts'&&L.story(s,id)){go('records',{buddy:id});return refresh(true)}
    if(k==='report'||k==='highlight'||k==='replay'){
      const r=D.records(s).find(v=>v.serial===id);
      if(!r)return;
      opened={entry:r,frames:D.unpack(r.history)};view='report';
      if(k!=='report')runFilm(Number(k==='highlight'));
      return refresh(true);
    }
    if(k==='back'){
      if(opened?.fresh||draft)go('atlas');
      else go('records',{buddy:focus});
      return refresh(true);
    }
    if(opened&&view==='report'){
      const r=opened.entry;
      if(k==='play'||k==='jump'){runFilm(k==='jump'?0:id,k==='jump'?id:0);return refresh(true)}
      if(k==='origin'&&opened.original){
        // The recent list may have advanced during a comparison.
        const entry=opened.original;
        opened={entry,frames:D.unpack(entry.history),fresh:opened.fresh};
        return refresh(true);
      }
      if(opened.trial)return;
      if(k==='pin'&&D.pin(s,r.serial))notify('这趟行程已收藏');
      if(k==='compare'){
        const next=D.compare(G,s,r,['route','heal','hold','current','shop'][id]);
        if(next.error)return notify(next.error);
        opened={...next,fresh:opened.fresh};runFilm(0,id===4?Math.max(0,next.frames.findIndex(f=>f.node===6)):0);return refresh(true);
      }
      return refresh();
    }
    if(draft){
      if(!choosing&&(k==='depart'||k==='test'))return launch(s,draft,k==='test');
      if(k==='edit'&&draft.mode==='hidden')choosing=true;
      else if(k==='done')choosing=false;
      else if(k==='buddy'&&choosing&&D.eligible(s,id)&&A.open(s,draft.z,draft.mode,id,draft.route,true)){
        draft=D.prepare(G,s,{...draft,buddy:id,preset:1});choosing=false;
      }else return;
      return refresh(true);
    }
    if(tab==='follow'&&(k==='follow'||k==='stop')){
      if((k==='stop')!==(A.follow(s)===id))return;
      if(!A.handle(s,'join',id,ctx('atlas')))return;
      focus=-1;
      return refresh(true);
    }
    if(k.startsWith('training-')||k.startsWith('atlas-')){
      const before=tab;
      if(k.startsWith(tab+'-'))(tab==='atlas'?A:T).handle(s,k.slice(tab.length+1),id,ctx(tab));
      const changedPage=['atlas-tab','atlas-person','atlas-map','atlas-back','atlas-story','atlas-read','atlas-again',
        'training-tab','training-weapon','training-page','training-add','training-fill'].includes(k);
      return refresh(!!draft||before!==tab||changedPage);
    }
  }
  return {start,title,render,handle,pulse,leave,mount,presenting:()=>view==='play'};
}
root.YunDuoUI={create};
})(window);
