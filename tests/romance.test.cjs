'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs'),B=G.Bonds;
const slot=s=>({[key]:JSON.stringify(s)}),reload=s=>G.restore(JSON.stringify(s));
const popup=p=>p.document.getElementById('popup'),sheet=p=>p.document.getElementById('sheet');
const close=p=>p.click('#popup .cross'),setting=p=>p.click('#app [data-a=settings]');
function selectTarget(p,target){
  setting(p);
  const controls=()=>[...popup(p).querySelectorAll('[data-a=romanceTarget]')];
  assert.deepEqual(controls().map(b=>b.textContent),['异性','同性','任意']);
  const selected=()=>controls().filter(b=>b.getAttribute('aria-pressed')==='true').map(b=>b.dataset.id);
  assert.deepEqual(selected(),[p.state().romanceTarget]);
  p.click('#popup [data-a=romanceTarget][data-id='+target+']');
  assert.deepEqual(selected(),[target]);
  assert.equal(p.state().romanceTarget,target);close(p);
}
const toggle=p=>selectTarget(p,p.state().romanceTarget==='any'?'opposite':'any');
function changeSex(p,sex){
  setting(p);p.click('#popup [data-a=roles]');
  p.click('#popup [data-a=pickRole][data-id='+sex+']');p.click('#popup [data-a=confirmRole]');
  assert.equal(p.state().sex,sex);
}
function ready(ids,sex='female'){
  const s=role(80);s.xp=0;G.chooseRole(s,sex);
  for(const i of ids){
    const scene=B.meetingFor(i);if(scene)s.clears[scene.zone]=1;
    assert.ok(B.meet(s,i));
    Object.assign(s.bonds.people[i],{points:900,chapter:8,ending:1,side:7,travels:3});
  }
  return s;
}
function marry(s,i){
  assert.ok(B.canRomance(s,i));
  if(i!==B.bambooId){
    if(!s.bonds.gifts[5])assert.ok(B.craft(s,5));
    assert.ok(B.vow(s,i,0));assert.ok(B.vow(s,i,1));
  }
  assert.ok(B.vow(s,i,2));
}
function has(p,a,id){
  return !!sheet(p).querySelector('[data-a="y-'+a+'"]'+(id===undefined?'':'[data-id="'+id+'"]'));
}
const romanceWords=/一见倾心|结为道侣|回应心意|情投意合|倾心|私语|同心相守|约会|共炼|寄相思|交换信物|表白|结缘|两心相约|♡/;
test('新档默认异性，旧档开关迁移并校验，三种设置可以存取并保留形象切换',()=>{
  const s=role();
  assert.equal(s.romanceTarget,'opposite');
  delete s.romanceTarget;
  for(const legacy of [undefined,false,true]){
    const t=reload({...s,sameSexRomance:legacy});
    assert.equal(t.romanceTarget,legacy?'any':'opposite');
    assert.ok(!('sameSexRomance' in t));
    assert.deepEqual(reload(t),t);
  }
  for(const v of ['true','false',0,1,null,{},[]])assert.throws(()=>reload({...s,sameSexRomance:v}));
  for(const v of [true,false,'all','',0,1,null,{},['any'],'constructor'])assert.throws(()=>reload({...s,romanceTarget:v}));
  const store=slot({...s,sameSexRomance:true});
  assert.equal(ui(store).state().romanceTarget,'any');
  for(const target of ['same','opposite','any']){
    const p=ui(store);selectTarget(p,target);
    changeSex(p,p.state().sex==='male'?'female':'male');
    assert.equal(ui(store).state().romanceTarget,target);
    assert.ok(!('sameSexRomance' in p.state()));
  }
});
test('男修女修 × 21 人 × 三档。好友能组队、读传记、赠礼和游历，不能越过限制消耗道具或次数',()=>{
  for(const sex of ['female','male'])for(const {id:i,female,name} of B.roster)for(const target of ['opposite','same','any']){
    const s=ready([i],sex),p=s.bonds.people[i];
    s.romanceTarget=target;
    const ok=target==='any'||(target==='same')===(female===(sex==='female'));
    assert.equal(B.canRomance(s,i),ok,name);
    assert.ok(B.join(s,i));assert.ok(B.act(s,i,5,0));assert.ok(B.give(s,i,1));
    if(ok){
      assert.ok(B.act(s,i,8,1));marry(s,i);
      assert.ok(B.act(s,i,9));assert.ok(B.act(s,i,10));
      assert.equal(B.activePartner(s).id,i);
    }else{
      const before=structuredClone(s);
      for(const k of [0,1,2,3])assert.equal(B.vow(s,i,k),false);
      for(const k of [8,9,10])assert.equal(B.act(s,i,k),null);
      assert.equal(B.selectPartner(s,i),false);
      assert.equal(B.household(s,0,i),false);
      assert.doesNotMatch(B.relationTitle(s,i),romanceWords);
      assert.ok(!B.roster[i].lines.slice(2).includes(B.relationText(s,i)));
      assert.deepEqual(s,before);
      p.chapter=7;p.ending=0;assert.ok(B.chapter(s,i,7,0));
    }
    assert.deepEqual(reload(s).bonds,s.bonds);
  }
});
test('全名录界面按当前形象和恋爱对象切换，交友入口一直保留',()=>{
  const s=ready(B.roster.map(r=>r.id)),store=slot(s),p=ui(store);
  p.click('#nav-bonds');
  function check(i,allowed){
    for(const k of [0,1,2,3,4,5,6,7,11,12])assert.ok(has(p,'daily',k));
    for(const k of [0,1,2])assert.ok(has(p,'tab',k));
    assert.equal(has(p,'tab',3),allowed);assert.equal(has(p,'daily',8),allowed);
    if(!allowed)assert.doesNotMatch(sheet(p).textContent,romanceWords);
  }
  for(const sex of ['female','male']){
    if(sex!==s.sex)changeSex(p,sex);
    for(const target of ['same','any','opposite']){
      selectTarget(p,target);
      for(const r of B.roster){
        const same=r.female===(sex==='female');
        p.click('profile',r.id);check(r.id,target==='any'||(target==='same'?same:!same));
        p.click('page',0);
      }
    }
  }
  p.click('profile',1);check(1,false);
  toggle(p);check(1,true);p.click('tab',3);assert.ok(has(p,'vow',0));
  toggle(p);check(1,false);assert.ok(!has(p,'vow',0));
  changeSex(p,'female');check(1,true);p.click('tab',3);
  changeSex(p,'male');check(1,false);
  assert.deepEqual(p.state().bonds.people,s.bonds.people);
});
test('青竹林在线、离线及重温始终依据当前设置，好友初遇保留 800 好感，日后可以自主结缘',()=>{
  const i=B.bambooId;
  for(const [sex,target,away] of [['female','opposite',0],['female','opposite',90000],['female','any',0],['male','opposite',0],['male','same',90000],['female','same',0]]){
    const s=role(0);G.chooseRole(s,sex);s.romanceTarget=target;s.repeat=false;
    assert.equal(G.start(s,0),'');s.run.w=G.zones[0].mobs.length-1;s.run.enemy=1;
    const p=ui(slot(s),undefined,away);
    if(away){assert.equal(popup(p).dataset.page,'offline');close(p)}
    p.step(1000);const ok=target==='any'||(target==='same'?sex==='female':sex==='male');
    assert.match(popup(p).textContent,/林深闻铃/);
    assert.equal(!!popup(p).querySelector('[data-a=y-bambooAsk]'),ok);
    assert.equal(popup(p).textContent.includes('我就喜欢上你了'),ok);
    assert.equal(p.state().bonds.people[i].points,800);
    assert.equal(p.state().bonds.people[i].chapter,0);
    assert.equal(p.state().bonds.partner,-1);
    if(!ok){
      assert.doesNotMatch(popup(p).textContent,romanceWords);
      assert.ok(!p.state().logs.some(l=>l.text.includes('倾心')));
      close(p);p.click('#nav-bonds');p.click('profile',i);p.click('bamboo');
      assert.doesNotMatch(popup(p).textContent,romanceWords);close(p);
      if(away)changeSex(p,sex==='female'?'male':'female');else toggle(p);
      p.click('bamboo');assert.match(popup(p).textContent,/我就喜欢上你了/);close(p);
      p.click('tab',3);
    }
    p.click('bambooAsk',i);p.click('bambooYes',i);assert.equal(p.state().bonds.partner,i);
    assert.equal(p.state().bonds.people[i].chapter,0);
    close(p);if(p.state().romanceTarget==='opposite')changeSex(p,'female');else selectTarget(p,'opposite');
    assert.ok(!sheet(p).querySelector('.yEstate'));
    assert.ok(!p.document.getElementById('lines').textContent.includes('倾心'));
    assert.equal(p.state().bonds.partners.length,1);
  }
});
test('旧档同性道侣按好友展示，信物、共忆、婚书、纪念日和已获加成可原样恢复',()=>{
  const s=ready([0]);s.romanceTarget='any';marry(s,0);
  const b=s.bonds,m=b.partners[0];Object.assign(m,{pledge:10,home:2,petals:8});
  const k=B.featured.length;B.remember(s,k);
  b.people[0].points=1000;b.people[0].ending=7;b.people[0].hidden=3;
  const before=structuredClone(s.bonds),bonus=B.bonus(s);
  delete s.romanceTarget;
  const p=ui(slot(s));assert.equal(p.state().romanceTarget,'opposite');
  assert.equal(B.bonus(p.state()),bonus);assert.ok(!B.activePartner(p.state()));
  assert.ok(!p.document.getElementById('bondHome').textContent.includes('沈清霜'));
  p.click('#nav-bonds');p.click('filter',4);
  before.seen={mail:b.serial,letters:0,arrivals:0};
  assert.equal(sheet(p).querySelectorAll('.yPerson').length,0);
  p.click('page',2);assert.ok(!has(p,'household')&&!has(p,'separate')&&!has(p,'whispers'));
  p.click('page',1);assert.ok(!has(p,'letter',k));assert.ok(!sheet(p).textContent.includes(B.roster[0].lines[3]));
  p.click('profile',0);assert.doesNotMatch(sheet(p).textContent,romanceWords);
  p.click('tab',1);p.click('archive',0);
  assert.doesNotMatch(popup(p).textContent,romanceWords);assert.match(popup(p).textContent,/天涯知己/);close(p);
  p.click('page',2);assert.deepEqual(p.state().bonds,before);
  toggle(p);assert.ok(has(p,'whispers',0)&&has(p,'household',0));
  assert.match(sheet(p).textContent,/沈清霜/);assert.match(sheet(p).textContent,/8 花笺/);
  p.click('archive',0);assert.match(popup(p).textContent,/交换信物/);close(p);
  p.click('page',1);assert.ok(has(p,'letter',k));
  before.seen.letters=1<<k;
  assert.deepEqual(p.state().bonds,before);
});
test('仙府两人使用各自点阵格，切换道侣、主角和恋爱偏好后仍对应当前可见的人物',()=>{
  const s=ready(B.roster.map(r=>r.id));s.romanceTarget='any';
  for(const {id} of B.roster)marry(s,id);
  const p=ui(slot(s));p.click('#nav-bonds');p.click('page',2);
  function check(hero,id){
    const garden=sheet(p).querySelector('.yGarden');
    assert.ok(garden.getAttribute('aria-label').includes(B.roster[id].name));
    const nodes=[...garden.querySelectorAll('i')];
    assert.deepEqual(nodes.map(n=>n.style.backgroundPosition),['0% 0%','0% '+(id%3)*50+'%']);
    assert.deepEqual(nodes.map(n=>n.dataset.sheet.match(/dot\/([hc]\d+)\.webp/)[1]),['h'+hero,'c'+Math.floor(id/3)]);
    const folder=p.document.documentElement.dataset.garden;
    const images=[...garden.querySelectorAll('img')].map(img=>img.src);
    assert.deepEqual(images,folder?[hero,id+2].map(i=>'art/bonds/'+folder+'/'+i+'.webp'):[]);
  }
  for(const {id} of B.roster){
    p.click('partner',id);check(1,id);
  }
  toggle(p);check(1,1);
  changeSex(p,'male');check(0,B.bambooId);
  assert.equal(p.state().bonds.partners.length,B.roster.length);
});
test('仙府独立小图失败只恢复当前人的战斗站姿，切换角色不受影响',()=>{
  const s=ready([1,3]);for(const i of [1,3])marry(s,i);
  const game=ui(slot(s));
  if(!game.document.documentElement.dataset.garden){
    game.click('#nav-bonds');game.click('page',2);
    const other=sheet(game).querySelectorAll('.yGarden i')[1];
    assert.equal(other.style.backgroundImage,'url(art/dot/c1.webp?v=v20.38)');
    assert.equal(other.querySelector('img'),null);return;
  }
  game.click('#nav-bonds');game.click('page',2);
  const garden=()=>sheet(game).querySelector('.yGarden');
  const [lead,other]=garden().querySelectorAll('i');
  assert.equal(garden().querySelectorAll('img').length,2);
  other.querySelector('img').dispatchEvent(new game.document.defaultView.Event('error',{bubbles:true}));
  assert.equal(garden().querySelectorAll('img').length,1);
  assert.ok(lead.querySelector('img').src.endsWith('/1.webp'));
  assert.equal(other.style.backgroundImage,'url(art/dot/c1.webp?v=v20.38)');
  assert.equal(other.style.backgroundPosition,'0% 0%');
  game.click('partner',1);assert.equal(garden().querySelectorAll('img').length,2);
  game.click('partner',3);assert.equal(garden().querySelectorAll('img').length,1);
  assert.equal(garden().querySelectorAll('i')[1].style.backgroundImage,other.style.backgroundImage);
});
test('混合道侣名录只遍历可见对象，仙府操作与私语均跟随可见角色，无需重选或修改隐藏关系',()=>{
  const s=ready([1,3,0]);s.romanceTarget='any';
  for(const i of [1,3,0])marry(s,i);
  const b=s.bonds;assert.equal(b.partner,0);
  b.partners[0].wedding-=B.day*8;
  s.romanceTarget='opposite';
  const p=ui(slot(s));p.click('#nav-bonds');p.click('page',2);
  assert.equal(p.state().bonds.partner,0);
  assert.equal(B.activePartner(p.state()).id,1);
  assert.equal(sheet(p).querySelector('.yNightLink').dataset.id,'1');
  p.click('house',2);assert.equal(p.state().bonds.partners[0].home,2);
  p.click('household',5);assert.match(popup(p).textContent,/顾长歌/);close(p);
  assert.deepEqual(p.state().bonds.partners[2],b.partners[2]);
  p.click('partners');
  assert.deepEqual([...popup(p).querySelectorAll('.ySpouse')].map(o=>o.dataset.id),['1','3']);
  p.click('partner',3);assert.equal(p.state().bonds.partner,3);
  p.click('partner',1);assert.equal(p.state().bonds.partner,1);
  const before=structuredClone(p.state().bonds);
  selectTarget(p,'same');
  assert.deepEqual(B.visiblePartners(p.state()).map(m=>m.id),[0]);
  assert.equal(sheet(p).querySelector('.yNightLink').dataset.id,'0');
  assert.equal(B.bonus(p.state()),B.bonus({bonds:before}));
  selectTarget(p,'any');
  assert.equal(B.activePartner(p.state()).id,1);
  assert.deepEqual(p.state().bonds,before);
  p.click('partners');assert.equal(popup(p).querySelectorAll('.ySpouse').length,3);
});
test('关闭时保留私信分支，好友战后信仍可回信，游历不会推进隐藏的道侣剧情',()=>{
  const i=12,s=ready([i]),k=B.featured.length+i;
  s.romanceTarget='any';marry(s,i);s.romanceTarget='opposite';
  const battle={status:1,kind:0,drill:false,team:[{id:-1},{id:i}]};
  B.recallWin(s,battle);
  assert.equal(s.bonds.memories[1],1);
  assert.equal(s.bonds.memories[k],0);
  s.romanceTarget='any';B.recallWin(s,battle);s.romanceTarget='opposite';
  assert.equal(s.bonds.memories[k],1);assert.equal(B.respond(s,k,1),false);
  assert.ok(B.respond(s,1,1));
  for(const mail of s.bonds.mail)mail.claimed=true;
  const p=ui(slot(s));p.click('#nav-bonds');p.click('page',1);
  assert.ok(has(p,'letter',1));assert.ok(!has(p,'letter',k));
  assert.ok(p.document.querySelector('#nav-bonds .dot').hidden);
  p.click('letter',1);assert.doesNotMatch(popup(p).textContent,/约会/);close(p);
  toggle(p);assert.ok(has(p,'letter',k));p.click('letter',k);p.click('reply',k*2);close(p);
  toggle(p);p.click('profile',i);p.click('daily',5);
  assert.doesNotMatch(popup(p).textContent,/约会/);p.click('travel',50);
  assert.equal(p.state().bonds.memories[k],2);assert.equal(p.state().bonds.memories[1],5);
  assert.doesNotMatch(popup(p).textContent,/同归/);close(p);
  const copy=reload(p.state());assert.deepEqual(B.followUp(copy,i),[]);
  copy.romanceTarget='any';assert.deepEqual(B.followUp(copy,i),[k]);
  assert.equal(copy.bonds.memories[k],4);
});
test('旧道侣仍可护法，当前为好友时不触发同归短笺，结缘对象切换后不会错发',()=>{
  for(const other of [true,false]){
    const s=ready(other?[1,0]:[0]);s.romanceTarget='any';
    if(other)marry(s,1);
    marry(s,0);s.romanceTarget='opposite';s.lv=53;s.xp=G.need(53);
    assert.equal(G.startTrial(s,6),'');s.run.hp=1;
    assert.ok(G.beat(s,()=>.6).rescued);
    const copy=reload(s);
    assert.equal(copy.bonds.memories?.[B.featured.length]||0,0);
    assert.equal(copy.bonds.memories?.[B.featured.length+1]||0,Number(other));
    assert.equal(copy.bonds.partner,0);
  }
});
test('关闭期间，旧按钮和旧弹窗不能触发表白、约会、私语、来信或解除关系',()=>{
  const s=ready([0,B.bambooId]);s.romanceTarget='any';marry(s,0);
  B.remember(s,B.featured.length);s.romanceTarget='opposite';
  const p=ui(slot(s));p.click('#nav-bonds');p.click('profile',0);
  const state=p.state(),b=state.bonds;
  const before=structuredClone(state);
  for(const step of [0,1,2,3])assert.ok(!B.vow(state,0,step));
  for(const step of [0,1,2,3,4,5])assert.ok(!B.household(state,step,0));
  for(const step of [8,9,10])assert.equal(B.act(state,0,step),null);
  assert.ok(!B.selectPartner(state,0));assert.deepEqual(state,before);
  for(const [name,id] of [['tab',3],['daily',8],['daily',9],['daily',10],['travel',80],['vow',2],
    ['proposal',0],['partner',0],['bambooAsk',20],['bambooYes',20],['whispers',0],['whisper',0],
    ['whisperReply',0],['letter',3],['reply',6],['separate',0],['confirmSeparate',0]]){
    const element=p.document.createElement('button');
    element.id='oldControl';element.dataset.a='y-'+name;element.dataset.id=String(id);
    p.document.body.appendChild(element);p.click('#oldControl');element.remove();
    assert.ok(!popup(p).open,name);assert.deepEqual(p.state().bonds,b,name);
  }
  p.click('daily',0);assert.doesNotMatch(popup(p).textContent,romanceWords);
  assert.ok(!popup(p).querySelector('[data-a=y-ask][data-id="5"]'));
});
test('初遇及传记的好友版本也能重读，切换后立即显示另一版且不重复奖励',()=>{
  const i=B.bambooId,s=ready([10,i]);s.bonds.people[i].hidden=3;s.bonds.people[i].ending=5;
  const p=ui(slot(s));p.click('#nav-bonds');p.click('profile',10);
  const prior=p.state().bonds.people;
  p.click('intro',10);p.click('introReply',21);assert.match(popup(p).textContent,/竹篾/);close(p);
  toggle(p);p.click('intro',10);p.click('introReply',21);assert.match(popup(p).textContent,/耳尖/);close(p);
  toggle(p);p.click('page',0);p.click('profile',i);p.click('tab',1);p.click('secret',1);
  assert.match(popup(p).textContent,/老朋友带队/);close(p);
  p.click('archive',i);assert.match(popup(p).textContent,/老朋友带队/);close(p);
  changeSex(p,'male');p.click('archive',i);assert.match(popup(p).textContent,/舍不得走快/);
  assert.deepEqual(p.state().bonds.people,prior);
});
test('21 位道友两种主角性别的赠礼支线与隐事，好友版本隐藏原按钮并有独立的回顾对白',()=>{
  const seen=new Set();
  for(const sex of ['male','female']){
    const s=ready(B.roster.map(r=>r.id),sex);
    for(const contact of s.bonds.people)contact.hidden=1;
    const p=ui(slot(s));p.click('#nav-bonds');
    for(const {id:i,name,token,female,fav} of B.roster){
      const friend=female===(sex==='female');
      p.click('profile',i);p.click('tab',1);
      const original=p.state().bonds,body=sheet(p).textContent;
      for(const [a,id] of [['side',1],['secret',0]])assert.equal(has(p,a,id),!friend,name);
      for(const [a,id] of [['friendGift',1],['friendPast',0]])assert.equal(has(p,a,id),friend,name);
      if(friend){
        assert.doesNotMatch(body,/寄意|灯下遗笺|挚爱礼物/);
        assert.ok(body.includes('投其所好')&&body.includes('故人旧事')&&body.includes('送过'+B.gifts[fav]),name);
      }else assert.ok(body.includes(token+' · 寄意')&&body.includes('灯下遗笺'),name);
      for(const [cmd,alt,id,pos] of [['side','friendGift',1,1],['secret','friendPast',0,3]]){
        p.click(friend?alt:cmd,id);
        const text=popup(p).textContent;
        if(friend){
          assert.ok(!text.includes(B.interludes[i][pos]),name);
          assert.doesNotMatch(text,/寄意|灯下遗笺|挚爱|倾心|恋人|信物|结缘/);
          const passage=popup(p).querySelector('.yVoice p,.yHint').textContent;
          assert.ok(passage.length>25&&!seen.has(passage),name);seen.add(passage);
        }else assert.ok(text.includes(B.interludes[i][pos]),name);
        close(p);
      }
      assert.deepEqual(p.state().bonds,original);p.click('page',0);
    }
  }
  assert.equal(seen.size,42);
});
test('好友补赠与故人旧事可完成第七章、终章和岁月回音，切换形象、开关及刷新不重复结算',()=>{
  const i=7,r=B.roster[i],s=ready([i],'male'),b=s.bonds;
  Object.assign(b.people[i],{chapter:6,points:1000,side:5,ending:0,talks:2});
  assert.notEqual(B.give(s,i,0),null);
  assert.equal(B.next(s,b.people[i]),'先完成三条支线');
  const storage=slot(s),p=ui(storage);
  p.click('#nav-bonds');p.click('profile',i);p.click('tab',1);
  assert.ok(!has(p,'sideMore',1));p.click('friendMore',1);
  assert.match(popup(p).textContent,/投其所好/);
  p.click('friendMake',r.fav);
  assert.equal(p.state().bonds.gifts[r.fav],b.gifts[r.fav]+1);
  p.click('friendSend',r.fav);
  assert.match(popup(p).textContent,/投其所好/);assert.doesNotMatch(popup(p).textContent,/寄意/);close(p);
  assert.equal(p.state().bonds.gifts[r.fav],b.gifts[r.fav]);
  p.click('friendGift',1);assert.match(popup(p).textContent,/河道/);close(p);
  assert.equal(p.state().bonds.people[i].side,7);
  p.click('friendPast',0);assert.match(popup(p).textContent,/樵夫/);close(p);
  assert.equal(p.state().bonds.shards,b.shards+2);
  for(const k of [6,7]){p.click('read',k);p.click('chapter',k)}
  p.click('secret',1);assert.match(popup(p).textContent,/岁月回音/);close(p);
  const earned=p.state().bonds;
  assert.equal(earned.people[i].chapter,8);assert.equal(earned.people[i].ending,5);
  assert.equal(earned.people[i].skill,2);assert.equal(earned.people[i].hidden,3);
  assert.equal(earned.people[i].token,false);assert.equal(earned.people[i].confess,false);
  toggle(p);
  assert.ok(!has(p,'friendGift',1)&&!has(p,'friendPast',0));
  p.click('side',1);assert.ok(popup(p).textContent.includes(B.interludes[i][1]));close(p);
  p.click('secret',0);assert.ok(popup(p).textContent.includes(B.interludes[i][3]));close(p);
  toggle(p);assert.ok(has(p,'friendPast',0));
  changeSex(p,'female');assert.ok(has(p,'secret',0));changeSex(p,'male');
  p.click('friendPast',0);assert.match(popup(p).textContent,/故人旧事/);close(p);
  assert.deepEqual(p.state().bonds,earned);assert.deepEqual(ui(storage).state().bonds,earned);
});
test('两个版本的旧按钮均不能在切换后触发剧情、消耗礼物或提前发奖',()=>{
  const s=ready([0]),fav=B.roster[0].fav,person=s.bonds.people[0];
  Object.assign(person,{side:5,acts:2});
  const p=ui(slot(s));p.click('#nav-bonds');p.click('profile',0);p.click('tab',1);
  function stale(cmd,id){
    const before=p.state(),el=p.document.createElement('button');
    el.id='staleTask';el.dataset.a='y-'+cmd;el.dataset.id=String(id);
    p.document.body.appendChild(el);p.click('#staleTask');el.remove();
    assert.ok(!popup(p).open,cmd);assert.deepEqual(p.state(),before,cmd);
  }
  for(const enabled of [false,true]){
    if((p.state().romanceTarget==='any')!==enabled)toggle(p);
    stale(enabled?'friendMore':'sideMore',1);stale(enabled?'friendMake':'makeSide',fav);
    stale(enabled?'friendSend':'sideGift',fav);
  }
  p.click('sideMore',1);p.click('sideGift',fav);close(p);
  stale('friendGift',1);toggle(p);stale('side',1);
  p.click('friendGift',1);close(p);stale('secret',0);toggle(p);stale('friendPast',0);
  p.click('secret',0);close(p);toggle(p);stale('secret',0);stale('side',1);
});
test('卷册暂不可用时，好友支线与隐事也不会回退到原版恋爱对白',async()=>{
  const s=ready([20]);s.bonds.people[20].hidden=1;
  const p=ui(slot(s),undefined,0,null,()=>false);p.click('#nav-bonds');p.click('profile',20);p.click('tab',1);
  await new Promise(resolve=>setImmediate(resolve));
  const before=p.state().bonds;
  for(const [cmd,id] of [['friendGift',1],['friendPast',0]]){
    p.click(cmd,id);assert.ok(popup(p).open);
    assert.doesNotMatch(popup(p).textContent,/寄意|灯下遗笺|并排的小铃|不想撒手/);close(p);
  }
  assert.deepEqual(p.state().bonds,before);
});
