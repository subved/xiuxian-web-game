/* 十境同游 · Quick departure with optional tactics and a read-only replay.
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
  let repeatAfter=0;
  let tab='run',draft,part='',choice=0,opened,view='',index=0,until=0,speed=1,printId=0,high=false,owner;
  function go(to,opts={}){
    tab=to;part='';view='';opened=undefined;printId=0;
    if(to==='run')draft=D.prepare(G,read(),opts);
    if(to==='training'&&Number.isInteger(opts.buddy))T.focus(read(),opts.buddy);
    if(to==='atlas'&&Number.isInteger(opts.buddy))A.handle(read(),'person',opts.buddy);
  }
  function start(id){owner=read().created;handle('tab',tabs[id]?id:0)}
  function leave(){clearStage();field=sequence=undefined;view='';opened=undefined;draft=null;part='';tab='run'}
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
  const cover=(z,tag,name,sub)=>`<div class="duoCover" style="${travelScene(z)}"><small>${tag}</small><b>${name}</b><span>${sub}</span></div>`;
  function destinations(s,o){
    if(o.week!==undefined)return card(row(o.week===D.week(s)?'本周题图':'往期题图',
      '题图固定为'+G.zones[o.z].name+'。普通远征可任选已开放的秘境。',btn('normal','自由选图',0,'main')));
    const last=D.furthest(s),marks=D.book(s).marks;
    const tiles=G.zones.map((zone,i)=>{
      const open=D.knownZone(s,i),active=open&&o.z===i;
      const state=!open?'未开':active?'已选':i===last?'最远':marks[i]?'已胜':'';
      return btn('zone','<span>'+zone.name+'</span>'+(state?'<small>'+state+'</small>':''),i,active?'sel':'',!open);
    }).join('');
    const follow=last>=0&&D.picked(s)<0&&last===o.z;
    const top=last<0?'<b>尚未开启</b>':follow?'<b>已选最远秘境</b>':btn('farthest','跟随最远秘境',0,'soft');
    const hint=last<0?'在底栏「历练」首通寒月洞，开放青竹林和寒月洞。':
      G.zones.some((_,i)=>!D.knownZone(s,i))?'在底栏「历练」首通对应秘境即可解锁。':'';
    return '<section class="duoDestinations">'+heading('选择秘境',top)+
      '<div class="duoMaps">'+tiles+'</div>'+(hint?'<small>'+hint+'</small>':'')+'</section>';
  }
  const fold=(key,title,body)=>'<details class="duoFold duoMore" data-fold="'+key+'"><summary>'+title+'</summary><div>'+body+'</div></details>';
  function screen(s,o){
    const long=o.mode==='expedition',solo=o.mode==='solo',esc=o.mode==='escort',weekly=o.week!==undefined;
    const z=o.z,zone=G.zones[z],id=o.id,p=s.bonds.people[id],b=D.book(s);
    const boss=long?B.duoBosses[z]:A.book[z],h=B.duoHazard(z,o.seed),probe=o.letter===4||o.letter===5;
    const title=long?boss.name:esc?'渡客 · '+stations[1+o.route]:boss.boss;
    const mode=weekly?(o.week===D.week(s)?'本周再会':'往期试题'):modes[o.mode];
    if(part)return editor(s,o);
    const testErr=D.lock(G,s,o,true),err=o.trial?testErr:D.lock(G,s,o);
    const label=long?'十站五战 · 全程自动':esc?'三战同行 · 气血保留':'一战定胜负 · 十五轮';
    const mark=long&&b.marks[z];
    const banner=cover(z,mode+'　/　'+label,zone.name+' · '+title,
      mark?'已胜 '+mark.count+' 次 · 最快 '+mark.fast+' 轮':long?'终战十五轮内，二人都要生还':esc?'每战八轮，约定只触发一次':boss.rule);
    const setup=long?S[o.main]+'为主 · '+S[o.sub]+'为辅':B.strategies[o.plan];
    const summary=[o.challenge?challenges[o.challenge]:'',probe?hazards[h]:'',o.letter?T.letterNames[o.letter]:'',o.imprint?'已拓印':'',o.relics.length?'秘宝 ×'+o.relics.length:''].filter(Boolean);
    const team=solo?'':card(row(p?thumb(id)+person(id):'尚无可用道友',
      p?G.rank(p.lv)+' · 装备 '+p.gear+' 级'+(long?' · '+B.strategies[o.plan]:''):'好感 200 且读完传记第三章',
      p?btn('edit','换人',1):btn('visit','去仙缘'))+
      row(setup,summary.join(' · ')||(long?way[paths.indexOf(o.path)]+' · '+o.heal+'% 治疗':''),btn('edit','调整方案',2)));
    const warning=err&&(!long||D.furthest(s)>=0)&&(solo||id>=0)?tip(err+'。'):'';
    const help=o.main===6&&s.paths.companion<0&&long?tip('尚未带灵宠，御灵牌会让位给其他机缘。'):'';
    const launch='<div class="duoLaunch">'+btn('test','免费试跑',0,o.trial?'main':'',!!testErr)+
      (o.trial?'':btn('depart',long?'出发 · '+zone.name:solo?'独自出发':'一起出发',0,'main',!!err))+'</div>';
    return '<div class="duoReady"><div class="duoDestination">'+(long?destinations(s,o):heading(mode,btn('tab','回地方志',2)))+banner+'</div>'+
      '<div class="duoParty">'+team+warning+launch+help+
      (long?fold('rules','首领招式与远征规则',row(title,boss.desc)+
        tip('途中自动取牌、补给和战斗。终战十五轮内二人都要生还。气血跨战保留，船票仅限本趟。试跑不留战绩，两种方式都不扣世界首领次数。')):'')+'</div></div>';
  }
  const editors=['','buddy','plan','cards','bag','treasure'];
  function editor(s,o){
    const b=D.book(s),long=o.mode==='expedition',z=o.z,h=B.duoHazard(z,o.seed),weekly=o.week!==undefined;
    const w=T.weapon(s,o.id),testErr=D.lock(G,s,o,true),probe=o.letter===4||o.letter===5;
    const parts=long?[2,3,4,5]:[2,5];
    const menu=part==='buddy'?'':strip('edit',parts.map(i=>['','','战术','机缘','行囊','秘宝'][i]),editors.indexOf(part),parts);
    let html='<div class="duoEditor">'+heading(part==='buddy'?'选择道友':G.zones[z].name+' · 调整方案',btn('done',part==='buddy'?'返回':'完成',0,'main'))+menu+'</div>';
    if(part==='buddy'){
      const ids=B.roster.map((_,i)=>i).filter(i=>s.bonds.people[i]).sort((a,b)=>Number(D.eligible(s,b))-Number(D.eligible(s,a)));
      return html+tip('好感 200 且读完传记第三章即可同行，不占仙盟队位。')+
        ids.map(i=>{
          const p=s.bonds.people[i],ok=D.eligible(s,i);
          const allowed=ok&&(long||A.open(s,o.z,o.mode,i,o.route,true));
          return row(thumb(i)+person(i),ok?G.rank(p.lv)+' · '+T.weapon(s,i).name:'好感 '+p.points+' · 传记 '+p.chapter+' 章',
            allowed?btn('buddy',i===o.id?'已选':'同行',i,i===o.id?'sel':''):ok?'<small>本程不可选</small>':btn('visit','拜访',i));
        }).join('')+(!ids.length?tray(btn('visit','去仙缘',0,'main')):'');
    }
    if(part==='plan'){
      if(long)html+=heading('主流派',btn('recommend','恢复推荐战术',0,'soft'))+strip('main',S,o.main)+
        tip(S[o.sub]+'为辅 · '+(names(o.prefs)||'自动选牌'))+
        (o.main===4?tip('双焰毒 · 终战连烧三轮触发点燃。赤焰谷改为 650% 追击。'):o.main===6?tip('双御灵 · 协战可为渡河预先架盾。青丘第二次协战由道友追击并为二人回血。'):'');
      html+=long?fold('plan','同伴战术 · '+B.strategies[o.plan],strip('plan',B.strategies,o.plan)):
        heading('同伴战术')+strip('plan',B.strategies,o.plan);
      let gear=w?row(w.name+' · '+['残器','显形','见锋','识主','择道','觉醒'][w.stage],
        w.stage>=4?'首张候选保底 '+S[w.branch]+'系'+(w.stage===5?' · 可觉醒':''):'完成历练、心愿与远征，随装备成长',btn('weapon','看神兵')):'';
      if(o.promises.length)gear+=tip('约定 · '+o.promises.map(i=>['你先护我','一起抢攻','提前开篓'][i]).join(' / '));
      if(!long)return html+gear;
      return html+fold('route','路线 · '+way[paths.indexOf(o.path)],strip('route',way,paths.indexOf(o.path))+
        tip('浅滩在断索前各得 10% 盾。险滩先承受 30% 浪击，胜后多一票，终战开场二人齐射。'))+
        fold('risk','治疗、留招与觉醒',heading('因势而行 · 二人最低走险气血')+strip('risk',['60%','70%','80%','90%'],o.risk,[60,70,80,90])+
        heading('药泉与渡口 · 优先治疗线')+strip('heal',['30%','40%','50%','60%'],o.heal,[30,40,50,60])+
        tip('危急时会提前买带绳补给，夜宿固定 65% 休整。')+
        heading('终战 · 普攻一轮，留招待发')+strip('hold',['依流派','不留招','第 2 轮','第 4 轮'],o.hold??-1,[-1,0,2,4])+
        heading('第九站 · 五阶神兵')+strip('force',['保留心仪','优先觉醒'],Number(o.force)))+
        fold('challenge','额外留印 · '+challenges[o.challenge],strip('challenge',challenges,o.challenge)+tip(['不附加条件。','不带密函和拓印。','不花船票，包括余票救援。','只与该境首次通关的同伴再战。'][o.challenge]))+gear;
    }
    if(part==='cards'){
      const list=B.duoCards;
      html+=heading('辅助流派')+'<div class="duoPick">'+S.map((name,i)=>btn('sub',i===o.main?name+'·主':name,i,i===o.sub?'sel':'',i===o.main)).join('')+'</div>'+
        row('心仪顺序 · '+o.prefs.length+' / 3',names(o.prefs)||'按主副系自动选取',btn('reset','恢复推荐'))+
        tip('点已选机缘可移除，按选中顺序优先。觉醒牌由同系普通机缘换得。')+strip('family',S,choice);
      return html+[1,2,3,4,33].map(k=>{
        const j=k===33?33+choice:choice*4+k,i=o.prefs.indexOf(j);
        return row(list[j].name,list[j].desc,k===33?'觉醒':btn('fav',i>=0?'心仪 '+(i+1):'选取',j,i>=0?'sel':'',i<0&&o.prefs.length===3));
      }).join('');
    }
    if(part==='bag'){
      const letters=T.letters(s),prints=[...new Set(b.prints.filter(Boolean))];
      html+=tip(o.challenge===1?'素装不能携带密函与拓印。':'成卷解锁密函，永久可用。每趟可带一封。')+
        T.letterNames.map((name,i)=>row(name,T.letterTips[i],btn('letter',!i||letters.includes(i)?'携带':'未获',i,i===o.letter?'sel':'',!!i&&!letters.includes(i)||o.challenge===1||i===5&&o.week!==undefined))).join('')+
        heading('开局拓印')+(prints.length&&o.challenge!==1?strip('print',['不带',...prints.map(i=>names([i]))],o.imprint,[0,...prints]):tip(o.challenge===1?'素装不带拓印。':'正式远征获胜后可在行卷中拓印普通牌。'));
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
      }
      return html;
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
    const summary=heading('近三趟与收藏')+(list.length?card(list.map(r=>{
      const i=r.o.z,star=b.saved[i]?.serial===r.serial;
      return row((star?'★ ':'')+G.zones[i].name+' · '+person(r.o.id),
        modes[r.o.mode]+' · '+safe(D.describe(r)),btn('report','展卷',r.serial));
    }).join('')):card(row('还没有战报','正式出发后自动记录最近三趟。',btn('tab','去远征',0,'main'))));
    html=summary+html;
    return html+fold('marks','十境留印 · '+b.marks.filter(Boolean).length+' / 10',G.zones.map(({name},i)=>{
      const m=b.marks[i],print=b.prints[i];
      const seals=m?['双人生还','无秘宝','八轮内','素装','轻舟','故人'].filter((_,k)=>m.seals>>k&1):[];
      return row(name+(print?' · '+names([print]):''),m?'与'+person(m.first)+'首胜 · '+m.count+' 胜 · 最快 '+m.fast+' 轮<br>'+seals.join(' / ')+'<br>'+S.filter((_,j)=>m.schools>>j&1).join(' · '):'行卷留白',btn('zone',D.knownZone(s,i)?'前往':'未开',i,'soft',!D.knownZone(s,i)));
    }).join(''));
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
    const canLaunch=opened.fresh&&long&&!o.trial&&!D.lock(G,s,o);
    const lastOpen=D.furthest(s);
    const easy=long&&r.win&&r.turn<=3&&z<lastOpen&&o.week===undefined;
    const next=(canLaunch?btn('again',trial?'正式出发':'再走一趟',0,easy?'':'main'):'')+
      (easy?btn('farther','备战'+G.zones[lastOpen].name,0,'main'):'');
    const back=btn('back',long?'返回备战':'回地方志',0,next?'':'main');
    const intro=trial?'试跑 · 不计入行卷':modes[o.mode]+' · '+person(o.id);
    const road=long?' · '+(r.risk?'险滩':'浅滩')+' / '+hazards[r.haz]:'';
    let html=cover(z,intro+road,G.zones[z].name+' · '+(r.win?'凯旋':'止步第 '+r.stop+' 站'),safe(D.describe(r))+'　'+(long?S[o.main]+'系':''))+
      (r.note?tip(safe(r.note)):'')+
      (easy?tip('轻松取胜。可带上原班人马，挑战最远秘境。'):'')+
      (original?card(row('同局对比',safe('原战 · '+D.describe(original)+'　试跑 · '+D.describe(r)),btn('origin','返回原战'))):'')+
      tray(back+next+(!opened.fresh&&!original?btn('tab','回行卷',3):''))+
      card(last.hp.map((v,i)=>row(i?person(o.id):'主角',bar(100*v/last.max[i]),n(v)+' / '+n(last.max[i]))).join('')+
        (long?row('终局手牌',names(r.cards)||'尚未取牌'):''));
    const pin=!trial&&recent?btn('pin',b.saved[z]?.serial===r.serial?'已收藏':b.saved[z]?'替换收藏':'收藏',0,'soft',b.saved[z]?.serial===r.serial):'';
    html+=tray(btn('play','看高光',1)+btn('play','看全程',0)+pin);
    if(!trial&&long&&r.win){
      const ordinary=r.cards.filter(i=>i<=32);
      if(ordinary.length)html+=fold('copy','拓印 · '+(names([b.prints[z]])||'可选一张'),tip('每境保留一张，可在行囊中携带。')+
        tray(ordinary.map(i=>btn('copy',names([i]),i,i===printId?'sel':'')).join(''))+
        (printId?row('选定 '+names([printId]),B.duoCards[printId].desc,btn('confirm',b.prints[z]?'确认替换':'留下拓印',printId,'main')):''));
    }
    if(!trial&&r.snapshot&&r.v===D.version){
      html+=fold('compare','同局试跑',tip('沿用原队伍和随机序列，只改一个条件。「拿现在试」会读取当前队伍。')+
        (r.forgone?row('渡口的取舍','若当时放弃补给，改选「'+names([r.forgone])+'」呢？',btn('compare','只改渡口',4)):'')+
        tray((long?btn('compare','只换路线',0)+btn('compare','只换治疗线',1)+btn('compare','改第四轮留招',2):'')+btn('compare','拿现在试',3)));
    }
    let log=heading('此行转折');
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
    return html+fold('details','转折与逐站战报',log);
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
  const speedLabel=()=>speed===1?'加速 ×3':'恢复常速';
  function clearStage(){
    room?.();room=match=round=undefined;waiting=false;
  }
  function closeFilm(){
    clearStage();field=sequence=undefined;view='report';ui.syncSound?.();refresh(true);
  }
  function play(){
    const r=opened.entry;
    return ui.raidShell({family:'duo',title:'十境同游'},btn('faster',speedLabel()),nav=>`
      <div class="yRaidHead">${nav}<div class="duoTracker"></div>
        ${bar(100,'yGates')}<div class="yHealth"><strong>${safe(G.zones[r.o.z].name)}</strong><b class="duoFoe"></b></div>
      </div>
      <div id="allianceStage" class="yStage duoField" role="img"></div>
      <div class="duoPanel">
        <div class="duoMessage"></div>
        <div class="duoHP">${opened.frames[index].max.map((_,i)=>`<div><b>${i?person(r.o.id):'主角'}</b><small></small>${bar(100)}</div>`).join('')}</div>
        <div class="duoActions"><div class="duoHolding"></div>${btn('skip','查看结果',0,'main')}</div>
      </div>`,' duoTheatre'+(ui.fxPrefs()?.reduced?' still':''));
  }
  function runFilm(which=0,from=0){
    high=which===1;
    sequence=B.raidTimeline(high?moments(opened.frames):opened.frames.map((_,i)=>i),high?0:from);
    index=sequence.current;view='play';
  }
  function monster(o,f){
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
      ${sprite(Number(opened.entry.sex==='female'),'hero',0)}${o.id<0?'':sprite(o.id+2,'companion',1)}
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
    const long=o.mode==='expedition';
    box.querySelector('.duoTracker').innerHTML='<b>'+lineTitle(f)+'</b><span>'+(long?f.tickets+' 票':modes[o.mode])+'</span>';
    box.querySelector('.duoHolding').textContent=names(f.cards)||(long?'断索 · '+hazards[r.haz]:modes[o.mode]);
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
    if(view!=='play')return false;
    room?.advance?.();
    if(waiting||clock()<until)return true;
    if(room&&round&&match.turn!==round.turn){
      // Give cold sheets time to load before a one-hit victory. The limit
      // lets a missing image fall back without blocking the report.
      if(!match.turn&&room.ready&&!room.ready()&&clock()<readyBy)return true;
      waiting=true;match.turn=round.turn;
      root.YunBattle.scenes.publish(round,speed===3);
    }else if(sequence.last)closeFilm();
    else{index=sequence.seek();beginFrame()}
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
  function launch(s,o,trial){
    if(!trial&&o.trial)return;
    if(!trial&&o.week!==undefined&&o.week!==D.week(s))return;
    const previous=trial?null:JSON.stringify(s.duo??null);
    const result=D.depart(G,s,o,trial);
    if(result.error)return notify(result.error);
    if(!trial&&!save()){
      if(previous==='null')delete s.duo;else s.duo=JSON.parse(previous);
      return notify('存档写入失败，本次未出发');
    }
    opened={...result,fresh:true};printId=0;
    if(ui.fxPrefs()?.reduced){
      // A double tap on an instant result must not start two new trips.
      repeatAfter=performance.now()+350;view='report';
    }else runFilm();
    return refresh(true);
  }
  function handle(k,id){
    const s=read();
    let reset=false;
    if(view==='play'){
      if(k==='skip')return closeFilm();
      if(k==='faster'){
        const previous=speed;speed=speed===1?3:1;
        until=clock()+Math.max(0,until-clock())*previous/speed;
        room?.controls?.(false,speed===3);
        box.querySelector('.yRaidNav .yBtn').textContent=speedLabel();
      }
      return;
    }
    if(k==='tab'&&tabs[id]){
      if(part&&tab==='run'&&draft?.mode==='expedition'&&draft.week===undefined)D.remember(s,D.prepare(G,s,draft));
      go(tabs[id]);
      if(tab==='training')T.handle(s,'tab',0);
      if(tab==='atlas')A.handle(s,'tab',0);
      return refresh(true);
    }
    if(k==='visit')return !part?ui.navigate(0):s.bonds.people[id]?ui.person(id):ui.navigate(0);
    if(k.startsWith('training-')||k.startsWith('atlas-')){
      const before=tab;
      if(k.startsWith(tab+'-'))(tab==='atlas'?A:T).handle(s,k.slice(tab.length+1),id,ctx(tab));
      const changedPage=['atlas-tab','atlas-person','atlas-map','atlas-back','atlas-story','atlas-read','atlas-again',
        'training-tab','training-weapon','training-page','training-add','training-fill'].includes(k);
      return refresh(before!==tab||changedPage);
    }
    if(k==='zone'||k==='farthest'||k==='farther'){
      const source=k==='farther'?opened?.entry.o:tab==='run'?draft:null;
      if((k==='farther'&&view!=='report')||(source&&(source.mode!=='expedition'||source.week!==undefined)))return;
      if(!D.selectZone(s,k==='zone'?id:-1))return;
      go('run',{...source,zone:k==='zone'?id:D.furthest(s),week:undefined,trial:false});
      return refresh(true);
    }
    if(k==='report'){
      const r=D.records(s).find(v=>v.serial===id);
      if(r){opened={entry:r,frames:D.unpack(r.history)};printId=0;view='report';refresh(true)}
      return;
    }
    if(opened&&view==='report'){
      const r=opened.entry;
      if(k==='again'){
        if(performance.now()<repeatAfter||!opened.fresh||r.o.mode!=='expedition'||r.o.trial||D.lock(G,s,r.o))return;
        return launch(s,r.o,false);
      }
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
      if(part)return;
      return launch(s,o,k==='test');
    }
    switch(k){
      case 'normal':go('run');reset=true;break;
      case 'edit':
        if(!editors[id]||o.mode==='solo')return;
        part=editors[id];choice=o.main;reset=true;break;
      case 'done':part='';reset=true;break;
      case 'weapon':
        if(o.mode==='expedition'&&o.week===undefined)D.remember(s,D.prepare(G,s,o));
        go('training',{buddy:o.id});reset=true;break;
      case 'buddy':o.id=id;delete o.buddy;o.plan=s.bonds.strategy[id];part='';reset=true;break;
      case 'recommend':
        Object.assign(o,{plan:s.bonds.strategy[o.id]||0,path:'plan',hold:undefined,force:false,challenge:0});
        // Use the same preset as a first visit, without changing buddy, map or belongings.
        D.applySchool(B,o,2);notify('已恢复推荐战术，保留道友和行囊');break;
      case 'main':D.applySchool(B,o,id);break;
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
  return {start,render,handle,pulse,leave,mount,presenting:()=>view==='play'};
}
root.YunDuoUI={create};
})(window);
