/* 十境同游 · All choices live on the departure screen.
 * Rendering has no simulation tick and playback has no settlement callback. */
(function(root){
'use strict';
function create(ui){
  const {G,read,refresh,act,card,row,tray,tip,heading,bar,thumb,travelScene,notify,safe,n,save,box}=ui;
  const D=G.Voyage||root.YunDuo,B=G.Bonds,A=G.Atlas,T=G.Training,S=D.schools;
  const tabs=['run','training','atlas','records'],labels=['远征','历练','地方志','行卷'];
  const paths=['plan','safe','risk'],way=['因势而行','固定浅滩','固定险滩'];
  const hazards=['洪峰','逆风','石闸'];
  const warnings=['首两轮各受 30% 浪击，险滩另有敌盾','第二轮开场各受 50% 风伤','敌有 40% 盾，首轮各受 20%，次轮末余盾再击 35%'];
  const modes={expedition:'绝境远征',hidden:'双人隐首',solo:'独战隐首',escort:'一诺千里'};
  const challenges=['自由同行','素装','轻舟','故人'];
  const nodes=['','观潮','取牌','渡河','药泉','拦路将','渡口商人','断索','夜宿','整备','会战'];
  const stations=['','逆水','守渡','送灯'];
  const names=ids=>ids.map(i=>B.duoCards[i]?.name).filter(Boolean).join(' · ');
  const person=id=>B.roster[id]?.name||'独行';
  const btn=(k,t,id=0,cl='',off=false)=>act('duo-'+k,t,id,cl,off);
  let tab='run',draft,part='',choice=0,opened,view='',index=0,until=0,speed=1,printId=0,high=false,owner;
  function go(to,opts={}){
    tab=to;part='';view='';opened=undefined;printId=0;
    if(to==='run')draft=D.prepare(G,read(),opts);
    if(to==='training'&&Number.isInteger(opts.buddy))T.focus(read(),opts.buddy);
  }
  function start(id){owner=read().created;go(tabs[id]||'run');refresh(true)}
  function leave(){view='';opened=undefined;draft=null;part='';tab='run'}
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
  const strip=(key,items,value,values=items.map((_,i)=>i))=>`<div class="duoPick">${items.map((t,i)=>
    btn(key,t,values[i],value===values[i]?'sel':'')).join('')}</div>`;
  function dock(){
    return `<div class="duoTabs">${labels.map((t,i)=>btn('tab',t,i,tab===tabs[i]?'sel':'')).join('')}</div>`;
  }
  const cover=(z,tag,name,sub)=>`<header class="duoCover" style="${travelScene(z)}"><small>${tag}</small><b>${name}</b><span>${sub}</span></header>`;
  function destinations(s,o){
    if(o.week!==undefined)return card(row(o.week===D.week(s)?'本周题图':'往期题图',
      '题图固定为'+G.zones[o.z].name+'。普通远征可任选已开放的秘境。',btn('normal','自由选图',0,'main')));
    const last=D.furthest(s),marks=D.book(s).marks;
    const tiles=G.zones.map((zone,i)=>{
      const open=D.knownZone(s,i),active=open&&o.z===i;
      const state=!open?'未开放':active?'已选':i===last?'最远':marks[i]?'已胜':'可战';
      return btn('zone','<span>'+zone.name+'</span><small>'+state+'</small>',i,active?'sel':'',!open);
    }).join('');
    const follow=last>=0&&D.picked(s)<0&&last===o.z;
    const top=last<0?'<b>尚未开启</b>':follow?'<b>已选最远秘境</b>':btn('farthest','跟随最远秘境',0,'soft');
    const hint=last<0?'先到「历练」通关寒月洞，即可选择青竹林和寒月洞。':
      G.zones.some((_,i)=>!D.knownZone(s,i))?'在「历练」首通对应秘境后，就能在这里选择。':'';
    return '<section class="duoDestinations">'+heading('选择秘境',top)+
      '<div class="duoMaps">'+tiles+'</div>'+(hint?'<small>'+hint+'</small>':'')+'</section>';
  }
  function screen(s,o){
    const long=o.mode==='expedition',solo=o.mode==='solo',esc=o.mode==='escort',weekly=o.week!==undefined;
    const z=o.z,zone=G.zones[z],id=o.id,w=T.weapon(s,id),p=s.bonds.people[id],b=D.book(s);
    const boss=long?B.duoBosses[z]:A.book[z],h=B.duoHazard(z,o.seed),probe=o.letter===4||o.letter===5;
    const title=long?boss.name:esc?'下一位渡客 · '+stations[1+o.route]:boss.boss;
    const mode=weekly?(o.week===D.week(s)?'本周再会':'往期试题'):modes[o.mode];
    const label=long?'十站五战 · 终战十五轮':esc?'三战同行 · 每战八轮':'一战定胜负 · 十五轮';
    let html=cover(z,mode+'　/　'+label,zone.name+' · '+title,long?(b.marks[z]?'已留行卷 · 最快 '+b.marks[z].fast+' 轮':'携手走完全程，方能带回机缘'):esc?'气血跨战保留，临行约定只触发一次':'看清它的招式，再动身');
    if(part)return html+editor(s,o);
    const err=D.lock(G,s,o),testErr=D.lock(G,s,o,true);
    const locked=!!err||o.trial;
    if(long)html=destinations(s,o)+html;
    const travel=long?'':btn('tab','回地方志',2);
    const stats=p?G.rank(p.lv)+' · 装备 '+p.gear+' 级 · '+B.strategies[o.plan]:'好感 200 · 读完传记第三章';
    html+=card(row('终点预告',long?boss.desc:esc?'路线已定，途中没有机缘与商人。':boss.rule,travel)+
      (solo?'':row((p?thumb(id):'')+(p?person(id):'邀请道友'),stats,btn('edit','换道友',1)))+
      (!w?'':row(w.name+(w.stage?' · '+['','显形','见锋','识主','择道','觉醒'][w.stage]:' · 残器'),
      w.stage>=4?'首张候选保底 '+S[w.branch]+'系'+(w.stage===5?' · 可觉醒':''):'完成历练、心愿与远征，随装备成长',btn('weapon','查看'))));
    if(long){
      html+=heading('出发预设',btn('edit','调战术 ›',2,'soft'))+
        strip('main',S,o.main)+
        card(row(S[o.main]+'为主 · '+S[o.sub]+'为辅',names(o.prefs)||'随主副系取牌',btn('edit','挑机缘',3))+
          row(way[paths.indexOf(o.path)]+' · '+o.heal+'% 治疗',o.path==='plan'?'遇洪峰先护船，石闸可夺弩，逆风看流派':'浅滩留盾或险滩夺弩。危急优先买绳。',btn('edit','改路线',2))+
          row(T.letterNames[o.letter]+' · '+(o.imprint?names([o.imprint]):'无拓印'),T.letterTips[o.letter],btn('edit','换行囊',4)));
      if(o.letter===5&&!weekly){
        const fork=[0,1].map(i=>hazards[B.duoHazard(z,D.prepare(G,s,{...o,fork:i}).seed)]);
        html+=strip('fork',['东渡 · '+fork[0],'西渡 · '+fork[1]],o.fork);
      }
      if(probe){
        let look='';
        if(o.letter===4&&!testErr){
          const peek=B.duoRun(G,s,o).frames.find(f=>f.node===8)?.options??B.duoPreview(G,s,o);
          look='。夜宿候选 · '+names(peek)+'。若触发休整则不取牌';
        }
        html+=tip('第七站 · '+hazards[h]+'，'+warnings[h]+look+'。');
      }else html+=tip('观潮后揭晓洪峰、逆风或石闸。船票只在本趟可用，渡口只买一次。');
      if(o.main===6&&s.paths.companion<0)html+=tip('尚未带灵宠，御灵牌将让位给其他可用机缘。');
      if(o.main===4||o.main===6)html+=tip(o.main===4?'双焰毒 · 终战连烧三轮触发点燃。赤焰谷改为 650% 追击。':'双御灵 · 协战可为渡河预先架盾。青丘第二次协战由道友追击并为二人回血。');
    }
    if(!solo){
      const treasures=o.relics.map(r=>A.relics[r.id][0]+' · '+r.node+' 站').join('，');
      html+=row(treasures||'未带秘宝',o.promises.length?'约定 · '+o.promises.map(i=>['你先护我','一起抢攻','提前开篓'][i]).join(' / '):'双人隐首首胜可开光秘宝',btn('edit','选秘宝',5));
      if(!long)html+=row('同伴战术',B.strategies[o.plan],btn('edit','调整',2));
    }
    if(err)html+=tip(err+'。');
    if(!solo&&id<0)html+=tray(btn('visit','去仙缘结识道友',0,'main'));
    html+=`<footer class="duoLaunch">${btn('test','免费试跑',0,'',!!testErr)}${o.trial?'':btn('depart',long?'出发 · '+zone.name:solo?'独自出发':'一起出发',0,'main',locked)}</footer>`;
    return html+tip('选好就自动走到底。试跑不留战绩，两种方式都不扣世界首领次数。');
  }
  const editors=['','buddy','plan','cards','bag','treasure'];
  function editor(s,o){
    let html=heading(['选秘境','邀一人同行','临行战术','心仪机缘','密函与拓印','携带秘宝'][editors.indexOf(part)],btn('done','完成 ›',0,'main'));
    const b=D.book(s),long=o.mode==='expedition';
    if(part==='buddy'){
      const ids=B.roster.map((_,i)=>i).filter(i=>s.bonds.people[i]).sort((a,b)=>Number(D.eligible(s,b))-Number(D.eligible(s,a)));
      return html+tip('上阵需好感 200 且读完传记第三章。这里的搭档不占仙盟队位。')+
        ids.map(i=>{
          const p=s.bonds.people[i],ok=D.eligible(s,i);
          const allowed=ok&&(long||A.open(s,o.z,o.mode,i,o.route,true));
          return row(thumb(i)+person(i),ok?G.rank(p.lv)+' · '+T.weapon(s,i).name:'好感 '+p.points+' · 传记 '+p.chapter+' 章',
            allowed?btn('buddy','同行',i,i===o.id?'sel':''):btn('visit','拜访',i));
        }).join('')+(!ids.length?tray(btn('visit','去仙缘',0,'main')):'');
    }
    if(part==='plan'){
      html+=heading('同伴战术')+strip('plan',B.strategies,o.plan);
      if(!long)return html;
      return html+heading('路线')+strip('route',way,paths.indexOf(o.path))+
        tip('浅滩在断索前各得 10% 盾。险滩先承受 30% 浪击，胜后多一票，终战开场二人齐射。')+
        heading('因势而行 · 二人最低走险气血')+strip('risk',['60%','70%','80%','90%'],o.risk,[60,70,80,90])+
        heading('药泉与渡口 · 优先治疗线')+strip('heal',['30%','40%','50%','60%'],o.heal,[30,40,50,60])+
        tip('危急时会提前买带绳补给，夜宿固定 65% 休整。')+
        heading('终战 · 普攻一轮，留招待发')+strip('hold',['依流派','不留招','第 2 轮','第 4 轮'],o.hold??-1,[-1,0,2,4])+
        heading('第九站 · 五阶神兵')+strip('force',['保留心仪','优先觉醒'],Number(o.force))+
        heading('额外留印')+strip('challenge',challenges,o.challenge)+tip(['不附加条件。','不带密函和拓印。','不花船票，包括余票救援。','只与该境首次通关的同伴再战。'][o.challenge])+
        tray(btn('done','用这套战术',0,'main'));
    }
    if(part==='cards'){
      const list=B.duoCards;
      html+=heading('副系 · 同主系自动互换')+strip('sub',S,o.sub)+
        row('心仪顺序 · '+o.prefs.length+' / 3',names(o.prefs)||'按主副系自动选取',btn('reset','恢复推荐'))+
        tip('点已选机缘可移除，按选中顺序优先。觉醒牌由同系普通机缘换得。')+strip('family',S,choice);
      return html+[1,2,3,4,33].map(k=>{
        const j=k===33?33+choice:choice*4+k,i=o.prefs.indexOf(j);
        return row(list[j].name,list[j].desc,k===33?'觉醒':btn('fav',i>=0?'心仪 '+(i+1):'选取',j,i>=0?'sel':'',i<0&&o.prefs.length===3));
      }).join('')+tray(btn('done','选好了',0,'main'));
    }
    if(part==='bag'){
      const letters=T.letters(s),prints=[...new Set(b.prints.filter(Boolean))];
      return html+tip('成卷可解锁一封密函，首次获得后永久可用。选一封随身携带。')+
        T.letterNames.map((name,i)=>row(name,T.letterTips[i],btn('letter',!i||letters.includes(i)?'携带':'未获',i,i===o.letter?'sel':'',!!i&&!letters.includes(i)||o.challenge===1||i===5&&o.week!==undefined))).join('')+
        heading('开局拓印')+tip('正式远征获胜后可在行卷中拓印普通牌。素装不携带密函与拓印。')+
        strip('print',['不带',...prints.map(i=>names([i]))],o.imprint,[0,...prints])+tray(btn('done','收好行囊',0,'main'));
    }
    const owned=A.treasures(s),ns=long?[1,3,5,7,10]:o.mode==='escort'?[1,2,3]:[1];
    return html+tip('各自携带一件，每件只在指派的那一战生效。三境双人隐首首胜后可装备第二件。')+
      [0,1].map(slot=>{
        if(slot===1&&owned.length<3)return '';
        const r=o.relics.find(x=>x.slot===slot);
        return heading(slot?person(o.id):'主角')+strip('relic'+slot,['不带',...owned.map(i=>A.relics[i][0])],r?.id??-1,[-1,...owned])+
          (r?tip(A.relics[r.id][1])+strip('node'+slot,ns.map(i=>'第 '+i+' 站'),r.node,ns):'');
      }).join('')+(!owned.length?tray(btn('tab','前往地方志',2,'main')):'');
  }
  function records(s){
    const b=D.book(s),list=D.records(s),week=D.week(s),z=D.weeklyZone(week),best=b.weeks.find(v=>v.week===week);
    let html=cover(z,'每周再会　/　同图同种子',G.zones[z].name+' · '+B.duoBosses[z].name,
      best?'最快 '+best.turn+' 轮 · 较低气血 '+Math.round(best.low*100)+'%':'周一更换题图 · 不发额外奖励');
    html+=tray(btn('week','本周题图',week,'main')+btn('older',part==='past'?'收起往期':'往期试跑'));
    if(part==='past')html+=Array.from({length:10},(_,i)=>{
      const w=week-i-1,r=b.weeks.find(v=>v.week===w);
      return row(G.zones[D.weeklyZone(w)].name,(i+1)+' 周前'+(r?' · '+r.turn+' 轮':''),btn('week','试跑',w));
    }).join('');
    html+=heading('近三趟与收藏')+(list.length?list.map(r=>{
      const i=r.o.z,star=b.saved[i]?.serial===r.serial;
      return row((star?'★ ':'')+G.zones[i].name+' · '+person(r.o.id),
        modes[r.o.mode]+' · '+safe(D.describe(r)),btn('report','展卷',r.serial));
    }).join(''):tip('出发后会在这里留下战报。每境还可另存一趟，供日后重看。'));
    html+=heading('十境留印');
    return html+G.zones.map(({name},i)=>{
      const m=b.marks[i],print=b.prints[i];
      const seals=m?['双人生还','无秘宝','八轮内','素装','轻舟','故人'].filter((_,k)=>m.seals>>k&1):[];
      return row(name+(print?' · '+names([print]):''),m?'与'+person(m.first)+'首胜 · '+m.count+' 胜 · 最快 '+m.fast+' 轮<br>'+seals.join(' / ')+'<br>'+S.filter((_,j)=>m.schools>>j&1).join(' · '):'行卷留白',btn('zone',D.knownZone(s,i)?'前往':'未开',i,'soft',!D.knownZone(s,i)));
    }).join('');
  }
  const lineTitle=f=>'第 '+f.node+' 站 · '+safe(f.name)+(f.turn?'　'+f.turn+' 轮':'');
  function moments(frames){
    const chosen=new Set();
    for(const pattern of [/回护|掠阵|孤城|复生|竹篓|险渡余票/,/破盾|裂甲|霜击|点燃|引燃|御灵护渡|青丘护渡|绳补给|阻止/]){
      const i=frames.findIndex(f=>f.log.some(x=>pattern.test(x)));
      if(i!==-1)chosen.add(i);
    }
    if(chosen.size<2)chosen.add(frames.length-1);
    return Array.from(chosen).sort((a,b)=>a-b);
  }
  function report(s){
    const {entry:r,frames,trial,original}=opened,o=r.o,z=o.z,long=o.mode==='expedition',b=D.book(s),last=frames[frames.length-1];
    const recent=b.recent.some(x=>x.serial===r.serial);
    const intro=trial?'试跑 · 不计入行卷':modes[o.mode]+' · '+person(o.id);
    const road=long?' · '+(r.risk?'险滩':'浅滩')+' / '+hazards[r.haz]:'';
    let html=cover(z,intro+road,G.zones[z].name+' · '+(r.win?'凯旋':'止步第 '+r.stop+' 站'),safe(D.describe(r))+'　'+(long?S[o.main]+'系':''))+
      (r.note?tip(safe(r.note)):'')+
      tray(btn('play','重看全程',0,'main')+btn('play','只看高光',1)+btn('back','回到战前'))+
      card(last.hp.map((v,i)=>row(i?person(o.id):'主角',bar(100*v/last.max[i]),n(v)+' / '+n(last.max[i]))).join('')+
        (long?row('终局手牌',names(r.cards)||'尚未取牌'):''));
    if(original)html+=card(row('同一趟行程',safe('原战 · '+D.describe(original)+'　试跑 · '+D.describe(r)),btn('origin','返回原战')));
    const lastOpen=D.furthest(s);
    if(long&&r.win&&r.turn<=3&&z<lastOpen&&o.week===undefined)
      html+=card(row('试试更强的对手','保留搭档和战术，前往'+G.zones[lastOpen].name+'挑战'+B.duoBosses[lastOpen].name+'。',btn('farther','去备战',0,'main')));
    if(!trial&&long&&r.win){
      const ordinary=r.cards.filter(i=>i<=32);
      html+=heading('拓印 · 每境一张')+tip('现有拓印 · '+(names([b.prints[z]])||'未收藏'))+
        tray(ordinary.map(i=>btn('copy',names([i]),i,i===printId?'sel':'')).join(''));
      if(printId)html+=row('选定 '+names([printId]),B.duoCards[printId].desc,btn('confirm',b.prints[z]?'确认替换':'留下拓印',printId,'main'));
    }
    if(!trial){
      if(recent)html+=tray(btn('pin',b.saved[z]?.serial===r.serial?'已收藏本趟':b.saved[z]?'替换本境收藏':'收藏这趟',0,'soft',b.saved[z]?.serial===r.serial));
      if(r.snapshot&&r.v===D.version){
        if(r.forgone)html+=card(row('渡口的取舍','花两票补给，断索少受 10 个百分点的伤害。若当时改选「'+names([r.forgone])+'」呢？',btn('compare','只改渡口',4)));
        html+=heading('同局试跑')+tip('沿用出发时的队伍、地图和随机序列，只改一个条件。拿现在试会重新读取队伍属性。')+
          tray((long?btn('compare','只换路线',0)+btn('compare','只换治疗线',1)+btn('compare','改第四轮留招',2):'')+btn('compare','拿现在试',3));
      }
    }
    html+=heading('此行转折');
    const key=moments(frames);
    html+=key.map(i=>row(lineTitle(frames[i]),safe(frames[i].log.join(' · ')||'此战已定'),btn('jump','重看',i))).join('');
    html+=heading('逐站战报');
    const seen=new Set(frames.map(f=>f.node));
    for(const num of seen){
      const group=frames.filter(f=>f.node===num),end=group[group.length-1];
      html+=`<details class="duoFold"><summary>${num}　${safe(end.name)}<span>${end.turn?end.turn+' 轮':'整备'}${long?' · '+end.tickets+' 票':''}</span></summary>`+
        group.map(f=>`<div>${f.turn?'<b>第 '+f.turn+' 轮 · 敌 '+n(f.enemy)+(f.shield?'　盾 '+n(f.shield):'')+'</b>':''}
          ${f.options?.length?'<small>候选 · '+names(f.options)+'</small>':''}${f.log.map(line=>'<p>'+safe(line)+'</p>').join('')}
          <small>气血 · ${f.hp.map((v,j)=>n(v)+(f.guard[j]?'（盾 '+n(f.guard[j])+'）':'')).join(' / ')}${f.cd?.length?'　冷却 '+f.cd.map(a=>a.join('·')||'—').join(' / '):''}</small></div>`).join('')+'</details>';
    }
    return html+tray(btn('tab','查看行卷',3)+btn('back','再走一趟',0,'main'));
  }
  function actor(tile,cls,c=0){
    if(!tile)return '';
    const url=root.YunScenery.sheetUrl(tile.name),cols=tile.cols,rows=tile.rows??(cols===3?1:6);
    const frame=(tile.start??0)+c,row=tile.row??Math.floor(frame/cols);
    return `<i aria-hidden="true" class="duoSprite ${cls}" style="background-image:url(&quot;${safe(url)}&quot;);background-size:${cols*100}% ${rows*100}%;background-position:${100*(frame%cols)/(cols-1)}% ${rows===1?0:100*row/(rows-1)}%"></i>`;
  }
  function frameContent(s){
    const r=opened.entry,o=r.o,z=o.z,f=opened.frames[index],sc=root.YunScenery;
    const long=o.mode==='expedition',mob=G.zones[z].mobs;
    const boss=long?f.node>=10:o.mode!=='escort'||f.node===3;
    const monster=mob[boss?mob.length-1:Math.min(mob.length-2,f.node-1)];
    const style=f.turn?'fighting':'resting';
    const sprite=(id,cls,k)=>actor(sc?.dotActor(id),cls,f.turn&&f.casts?.[k]?1:0);
    const title=f.turn?f.name:f.log[0];
    return `<div class="duoTracker"><b>${lineTitle(f)}</b>${long?'<span>'+f.tickets+' 票</span>':''}</div>
      <div class="duoArena ${style}" style="${travelScene(z)}">
        <span class="duoSky">${long?(f.chase&&f.node<=5?'追旗在身':'无追旗')+'　·　断索 '+f.rope+'%　·　'+hazards[r.haz]:modes[o.mode]}</span>
        ${f.turn?'<div class="duoEnemy">'+safe(title)+'　'+n(f.enemy)+(f.shield?' ＋盾 '+n(f.shield):'')+bar(100*f.enemy/f.total)+'</div>':'<strong>'+safe(f.name)+'</strong>'}
        ${sprite(Number(r.sex==='female'),'hero',0)}${o.id<0?'':sprite(o.id+2,'companion',1)}
        ${f.turn?actor(sc?.dotEnemy(monster),'enemy'+(boss?' lord':''))+'<i class="duoStroke"></i>':''}
       </div>
      <div class="duoHP">${f.hp.map((v,i)=>`<div><b>${i?person(o.id):'主角'} ${Math.round(v/f.max[i]*100)}%</b>${bar(v/f.max[i]*100)}<small>${n(v)}${f.guard[i]?'　盾 '+n(f.guard[i]):''}</small></div>`).join('')}</div>
      <div class="duoHolding">${names(f.cards)||'　'}</div>
      <div class="duoMessage">${safe(f.log.join(' · ')||'两人并肩，静候敌招。')}</div>`;
  }
  function play(){
    return `<section class="duoTheatre${ui.fxPrefs()?.reduced?' still':''}"><div class="duoFrame">${frameContent(read())}</div>${tray(btn('faster',speed===1?'加速 ×3':'恢复常速')+btn('skip','查看结果',0,'main'))}</section>`;
  }
  function runFilm(which=0,from=0){
    high=which===1?moments(opened.frames):null;index=high?high[0]:from;view='play';
    until=performance.now()+delay();
  }
  function delay(){return (high?2350:opened.frames[index].turn?1000:1650)/speed}
  function pulse(){
    if(view!=='play')return false;
    if(performance.now()<until)return true;
    index=high?(high[high.indexOf(index)+1]??opened.frames.length):index+1;
    if(index>=opened.frames.length){view='report';refresh(true);return true}
    until=performance.now()+delay();
    const stage=box.querySelector('.duoFrame');
    if(stage)stage.innerHTML=frameContent(read());
    return true;
  }
  function render(){
    const s=read();
    if(owner!==s.created){leave();owner=s.created}
    if(view==='play')return play();
    if(view==='report')return report(s);
    let content;
    if(tab==='training')content=T.render(s,ctx(tab));
    else if(tab==='atlas')content=A.render(s,ctx(tab));
    else if(tab==='records')content=records(s);
    else{
      draft=D.prepare(G,s,draft??{});
      content=screen(s,draft);
    }
    return dock()+content;
  }
  function handle(k,id){
    const s=read();
    let reset=false;
    if(k==='tab'&&tabs[id]){go(tabs[id]);return refresh(true)}
    if(k==='visit')return !part?ui.navigate(0):s.bonds.people[id]?ui.person(id):ui.navigate(0);
    if(k.startsWith('training-')||k.startsWith('atlas-')){
      const before=tab;
      if(k.startsWith(tab+'-'))(tab==='atlas'?A:T).handle(s,k.slice(tab.length+1),id,ctx(tab));
      return refresh(before!==tab);
    }
    if(k==='zone'||k==='farthest'||k==='farther'){
      const source=k==='farther'?opened?.entry.o:tab==='run'?draft:null;
      if((k==='farther'&&view!=='report')||(source&&(source.mode!=='expedition'||source.week!==undefined)))return;
      if(!D.selectZone(s,k==='zone'?id:-1))return;
      go('run',{...source,zone:k==='zone'?id:D.furthest(s),week:undefined,trial:false});
      return refresh(true);
    }
    if(k==='skip'&&opened){view='report';return refresh(true)}
    if(k==='faster'&&opened){speed=speed===1?3:1;until=performance.now()+delay();return refresh()}
    if(k==='report'){
      const r=D.records(s).find(v=>v.serial===id);
      if(r){opened={entry:r,frames:D.unpack(r.history)};printId=0;view='report';refresh(true)}
      return;
    }
    if(opened&&view==='report'){
      const r=opened.entry;
      if(k==='back'){
        if(r.o.mode==='expedition')go('run',r.o);
        else go('atlas');
        return refresh(true);
      }
      if(k==='play'||k==='jump'){runFilm(k==='jump'?0:id,k==='jump'?id:0);return refresh(true)}
      if(k==='origin'&&opened.original)return handle('report',opened.original.serial);
      if(opened.trial)return;
      if(k==='copy')printId=id;
      if(k==='confirm'&&id===printId&&D.imprint(s,r.serial,id)){printId=0;notify('已留拓印 · '+names([id]))}
      if(k==='pin'&&D.pin(s,r.serial))notify('这趟行程已收藏');
      if(k==='compare'){
        const next=D.compare(G,s,r,['route','heal','hold','current','shop'][id]);
        if(next.error)return notify(next.error);
        opened=next;runFilm(0,id===4?Math.max(0,next.frames.findIndex(f=>f.node===6)):0);return refresh(true);
      }
      return refresh();
    }
    if(k==='older'){part=part?'':'past';return refresh()}
    if(k==='week'){go('run',{week:id});return refresh(true)}
    if(tab!=='run'||!draft||view)return;
    const o=draft;
    if(k==='depart'||k==='test'){
      if(k==='depart'&&o.trial)return;
      const trial=k==='test';
      if(k==='depart'&&o.week!==undefined&&o.week!==D.week(s))return;
      const previous=trial?null:JSON.stringify(s.duo??null);
      const result=D.depart(G,s,o,trial);
      if(result.error)return notify(result.error);
      if(!trial&&!save()){
        if(previous==='null')delete s.duo;else s.duo=JSON.parse(previous);
        return notify('存档写入失败，本次未出发');
      }
      opened=result;printId=0;
      if(ui.fxPrefs()?.reduced)view='report';else runFilm();
      return refresh(true);
    }
    switch(k){
      case 'normal':go('run');reset=true;break;
      case 'edit':part=editors[id];choice=o.main;reset=true;break;
      case 'done':part='';reset=true;break;
      case 'weapon':go('training',{buddy:o.id});reset=true;break;
      case 'buddy':o.id=id;delete o.buddy;o.plan=s.bonds.strategy[id];part='';reset=true;break;
      case 'main':o.main=id;o.sub=id^1;o.prefs=B.duoPrefs[id].slice();o.heal=[30,30,60,60,40,40,50,50][id];o.risk=[60,60,80,80,70,70,70,70][id];break;
      case 'sub':if(o.main!==id)o.sub=id;break;
      case 'plan':o.plan=id;break;
      case 'route':o.path=paths[id];break;
      case 'force':o.force=!!id;break;
      case 'hold':o.hold=id<0?undefined:id;break;
      case 'risk':case 'heal':case 'challenge':case 'letter':case 'fork':o[k]=id;break;
      case 'print':o.imprint=id;break;
      case 'reset':o.prefs=B.duoPrefs[o.main].slice();break;
      case 'family':choice=id;break;
      case 'fav':if(o.prefs.includes(id))o.prefs=o.prefs.filter(n=>n!==id);else if(o.prefs.length<3)o.prefs.push(id);break;
      case 'relic0':case 'relic1':{
        const slot=Number(k.slice(-1));
        o.relics=o.relics.filter(r=>r.slot!==slot&&r.id!==id);
        if(id>=0)o.relics.push({id,slot,node:o.mode==='expedition'?10:o.mode==='escort'?3:1});
        break;
      }
      case 'node0':case 'node1':{const r=o.relics.find(v=>v.slot===Number(k.slice(-1)));if(r)r.node=id;break}
    }
    if(!part&&o.mode==='expedition'&&o.week===undefined&&k!=='weapon')D.remember(s,D.prepare(G,s,o));
    refresh(reset);
  }
  return {start,render,handle,pulse,leave};
}
root.YunDuoUI={create};
})(window);
