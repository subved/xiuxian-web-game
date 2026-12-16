'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs'),B=G.Bonds;
const slot=s=>({[key]:JSON.stringify(s)}),reload=s=>G.restore(JSON.stringify(s));
const popup=p=>p.document.getElementById('popup'),sheet=p=>p.document.getElementById('sheet');
const close=p=>p.click('#popup .cross'),setting=p=>p.click('#app [data-a=settings]');
const switchButton='#popup [data-a=sameSexRomance]';
function toggle(p){
  setting(p);
  const before=p.state().sameSexRomance;
  const button=()=>p.document.querySelector(switchButton);
  assert.equal(button().getAttribute('role'),'switch');
  assert.equal(button().getAttribute('aria-checked'),String(before));
  p.click(switchButton);
  assert.equal(button().getAttribute('aria-checked'),String(!before));
  assert.equal(p.state().sameSexRomance,!before);close(p);
}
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
test('未设置的旧档与新档默认仅异性。开关只接受布尔值并跟随本机存档',()=>{
  const s=role();
  assert.equal(s.sameSexRomance,false);delete s.sameSexRomance;
  assert.equal(reload(s).sameSexRomance,false);
  for(const v of ['true','false',0,1,null,{},[]])assert.throws(()=>reload({...s,sameSexRomance:v}));
  const store=slot(s),p=ui(store);toggle(p);
  const q=ui(store);assert.equal(q.state().sameSexRomance,true);
  changeSex(q,'male');assert.equal(q.state().sameSexRomance,true);
  toggle(q);assert.equal(ui(store).state().sameSexRomance,false);
});
test('男修女修 × 21 人 × 开关。好友能组队、读传记、赠礼和游历，不能越过限制消耗道具或次数',()=>{
  for(const sex of ['female','male'])for(const {id:i,female,name} of B.roster)for(const on of [false,true]){
    const s=ready([i],sex),p=s.bonds.people[i];
    s.sameSexRomance=on;
    const ok=on||female!==(sex==='female');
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
test('全名录界面立即随当前性别切换，同性不显示约会、结缘和私语，交友入口一直保留',()=>{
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
    for(const r of B.roster){
      p.click('profile',r.id);check(r.id,r.female!==(sex==='female'));
      p.click('page',0);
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
  for(const [sex,on,away] of [['female',false,0],['female',false,90000],['female',true,0],['male',false,0]]){
    const s=role(0);G.chooseRole(s,sex);s.sameSexRomance=on;s.repeat=false;
    assert.equal(G.start(s,0),'');s.run.w=G.zones[0].mobs.length-1;s.run.enemy=1;
    const p=ui(slot(s),undefined,away);
    if(away){assert.equal(popup(p).dataset.page,'offline');close(p)}
    p.step(1000);const ok=sex==='male'||on;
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
      if(away)changeSex(p,'male');else toggle(p);
      p.click('bamboo');assert.match(popup(p).textContent,/我就喜欢上你了/);close(p);
      p.click('tab',3);
    }
    p.click('bambooAsk',i);p.click('bambooYes',i);assert.equal(p.state().bonds.partner,i);
    assert.equal(p.state().bonds.people[i].chapter,0);
    close(p);if(p.state().sameSexRomance)toggle(p);else changeSex(p,'female');
    assert.ok(!sheet(p).querySelector('.yEstate'));
    assert.ok(!p.document.getElementById('lines').textContent.includes('倾心'));
    assert.equal(p.state().bonds.partners.length,1);
  }
});
test('旧档同性道侣按好友展示，信物、共忆、婚书、纪念日和已获加成可原样恢复',()=>{
  const s=ready([0]);s.sameSexRomance=true;marry(s,0);
  const b=s.bonds,m=b.partners[0];Object.assign(m,{pledge:10,home:2,petals:8});
  const k=B.featured.length;B.remember(s,k);
  b.people[0].points=1000;b.people[0].ending=7;b.people[0].hidden=3;
  const before=structuredClone(s.bonds),bonus=B.bonus(s);
  delete s.sameSexRomance;
  const p=ui(slot(s));assert.equal(p.state().sameSexRomance,false);
  assert.equal(B.bonus(p.state()),bonus);assert.ok(!B.activePartner(p.state()));
  assert.ok(!p.document.getElementById('bondHome').textContent.includes('沈清霜'));
  p.click('#nav-bonds');p.click('filter',4);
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
  assert.deepEqual(p.state().bonds,before);
});
test('混合道侣名录只遍历可见对象，仙府操作与私语均跟随可见角色，无需重选或修改隐藏关系',()=>{
  const s=ready([1,3,0]);s.sameSexRomance=true;
  for(const i of [1,3,0])marry(s,i);
  const b=s.bonds;assert.equal(b.partner,0);
  b.partners[0].wedding-=B.day*8;
  s.sameSexRomance=false;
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
  toggle(p);p.click('partners');assert.equal(popup(p).querySelectorAll('.ySpouse').length,3);
});
test('关闭时保留私信分支，好友战后信仍可回信，游历不会推进隐藏的道侣剧情',()=>{
  const i=12,s=ready([i]),k=B.featured.length+i;
  s.sameSexRomance=true;marry(s,i);s.sameSexRomance=false;
  const battle={status:1,kind:0,drill:false,team:[{id:-1},{id:i}]};
  B.recallWin(s,battle);
  assert.equal(s.bonds.memories[1],1);
  assert.equal(s.bonds.memories[k],0);
  s.sameSexRomance=true;B.recallWin(s,battle);s.sameSexRomance=false;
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
  copy.sameSexRomance=true;assert.deepEqual(B.followUp(copy,i),[k]);
  assert.equal(copy.bonds.memories[k],4);
});
test('旧道侣仍可护法，当前为好友时不触发同归短笺，结缘对象切换后不会错发',()=>{
  for(const other of [true,false]){
    const s=ready(other?[1,0]:[0]);s.sameSexRomance=true;
    if(other)marry(s,1);
    marry(s,0);s.sameSexRomance=false;s.lv=53;s.xp=G.need(53);
    assert.equal(G.startTrial(s,6),'');s.run.hp=1;
    assert.ok(G.beat(s,()=>.6).rescued);
    const copy=reload(s);
    assert.equal(copy.bonds.memories?.[B.featured.length]||0,0);
    assert.equal(copy.bonds.memories?.[B.featured.length+1]||0,Number(other));
    assert.equal(copy.bonds.partner,0);
  }
});
test('关闭期间，旧按钮和旧弹窗不能触发表白、约会、私语、来信或解除关系',()=>{
  const s=ready([0,B.bambooId]);s.sameSexRomance=true;marry(s,0);
  B.remember(s,B.featured.length);s.sameSexRomance=false;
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
