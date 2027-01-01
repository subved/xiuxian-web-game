'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {parseHTML}=require('linkedom');
const {G,key,role,ui}=require('./game-ui.cjs'),B=G.Bonds;
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const slot=s=>({[key]:JSON.stringify(s)});
const popup=p=>p.document.getElementById('popup');
const wait=()=>new Promise(resolve=>setImmediate(resolve));
function bridge(s,edition=''){
  const {document}=parseHTML('<html><body><div id="sheet"></div></body></html>'),window={};
  document.documentElement.dataset.edition=edition;
  vm.runInNewContext(fs.readFileSync(path.join(base,'friends.js'),'utf8'),{document,window});
  return window.YunFriends.create({G,read:()=>s});
}
// Isolate the delegated click contract from the asynchronously loaded map.
function press(p,i,key){
  const button=p.document.createElement('button');
  button.id='atlas-test';button.dataset.a='y-atlas-'+key;button.dataset.id=String(i);
  p.document.body.appendChild(button);p.click('#atlas-test');button.remove();
}

test('山河图仅查询不改档，人物与头像沿用仙缘录，境界和首通门槛无法跳过',()=>{
  const s=role(0),before=structuredClone(s),app=bridge(s),pixi=bridge(s,'pixi');
  for(const {id,name} of B.roster){
    const info=app.atlasPerson(id),scene=B.meetingFor(id);
    assert.equal(info.name,name);assert.equal(info.known,false);
    assert.ok(info.portrait.endsWith('/i'+id+'.webp'));
    assert.equal(pixi.atlasPerson(id).portrait,'../'+info.portrait);
    if(scene)assert.ok(info.status.includes('首通'+G.zones[scene.zone].name));
    assert.deepEqual(Array.from(info.actions,a=>a.key),B.canMeet(s,id)?['meet','profile']:['profile']);
    if(!B.canMeet(s,id))app.atlasInteract(id,'meet');
    for(const key of ['talk','gift','intro','other'])app.handle('atlas-'+key,id);
  }
  for(const id of [-1,0.5,'0',NaN,B.roster.length])assert.equal(app.atlasPerson(id),null);
  assert.deepEqual(s,before);
  s.lv=80;assert.ok(app.atlasPerson(1).actions.some(a=>a.key==='meet'));
  assert.equal(app.atlasPerson(14).actions.length,1);
});

test('地图结识只写一次来信，首章沿用传记，查看档案后可按原人物寻人',()=>{
  const p=ui(slot(role(0)));
  press(p,0,'meet');assert.ok(popup(p).textContent.includes(B.roster[0].book));
  p.click('chapter',0);
  const b=p.state().bonds;
  assert.equal(b.people[0].chapter,1);assert.equal(b.mail.filter(m=>m.from===0).length,1);
  press(p,0,'meet');assert.ok(!popup(p).open);assert.deepEqual(p.state().bonds,b);
  press(p,1,'profile');
  assert.equal(p.document.querySelector('#sheet .yBio [data-a=atlas]').dataset.id,'1');
  assert.equal(p.state().bonds.people[1],null);
  p.click('#nav-bonds');
  assert.equal(p.document.querySelector('#sheet .yAlbumHead [data-a=atlas]').textContent,'山河图');
  assert.equal(p.document.querySelectorAll('#sheet .travelTabs button').length,3);
});

test('地图和仙缘录共用交谈与赠礼次数，切换焦点、重复点击不改变收礼人',()=>{
  const s=role(0),gift=6;
  B.meet(s,0);B.meet(s,19);s.bonds.gifts[gift]=2;
  const p=ui(slot(s)),before=p.state(),expected=structuredClone(before);
  B.act(expected,0,0);B.give(expected,0,gift);
  press(p,0,'talk');p.click('ask',0);p.click('close');
  press(p,0,'gift');press(p,19,'gift');p.click('give',gift);p.click('close');
  assert.deepEqual(p.state().bonds,expected.bonds);
  const info=bridge(p.state()).atlasPerson(0);
  assert.deepEqual(Array.from(info.actions,a=>a.label),['闲聊','查看礼盒','查看档案']);
  press(p,0,'talk');p.click('close');
  press(p,0,'profile');p.click('daily',1);
  assert.ok(popup(p).querySelector('[data-a=y-give][data-id="6"]').disabled);
  p.click('#popup .cross');p.click('daily',0);p.click('close');
  assert.deepEqual(p.state().bonds.people,expected.bonds.people);
  assert.deepEqual(p.state().bonds.gifts,expected.bonds.gifts);
  p.step(1500);press(p,0,'talk');p.click('close');
  assert.equal(p.state().bonds.people[0].talks,2);
});

test('从地图交谈沿用人物档案的道侣与感情偏好检查',()=>{
  const s=role(80);s.romanceTarget='any';B.meet(s,0);
  Object.assign(s.bonds.people[0],{chapter:8,points:850,ending:1});
  if(!s.bonds.gifts[5])assert.ok(B.craft(s,5));
  for(const step of [0,1,2])assert.ok(B.vow(s,0,step));
  const p=ui(slot(s));press(p,0,'talk');p.click('ask',5);p.click('whisper',2);
  assert.match(popup(p).textContent,/沈清霜 · 枕边私语/);
  s.romanceTarget='opposite';
  const other=ui(slot(s));press(other,0,'talk');
  assert.equal(popup(other).querySelector('[data-a=y-ask][data-id="5"]'),null);
});

test('地图重温秘境初遇不重复发奖，青竹林沿用感情偏好',()=>{
  const s=role();s.clears[0]=s.clears[1]=1;B.catchUpMeetings(s);delete s.bonds.bambooPending;
  const p=ui(slot(s));
  assert.equal(bridge(s).atlasPerson(14).status,'初遇待阅');
  press(p,14,'intro');p.click('introReply',28);p.click('close');
  const b=p.state().bonds;assert.equal(b.people[14].arrival,undefined);
  press(p,14,'intro');p.click('introReply',29);p.click('close');
  press(p,B.bambooId,'intro');assert.match(popup(p).textContent,/林深闻铃/);
  assert.doesNotMatch(popup(p).textContent,/回应心意|结为道侣/);p.click('close');
  assert.deepEqual(p.state().bonds,b);
});

test('地图首次交谈异步取回话题，不重复加好感，也不覆盖后来的弹窗',async()=>{
  for(const switchDialog of [false,true]){
    const s=role();B.meet(s,0);B.meet(s,19);
    const p=ui(slot(s),undefined,0,undefined,()=>true);
    press(p,0,'talk');const points=p.state().bonds.people[0].points;
    if(switchDialog){p.click('#popup .cross');press(p,19,'gift')}
    await wait();
    if(switchDialog)assert.match(popup(p).textContent,/赠礼 · 林凡/);
    else {assert.ok(popup(p).querySelector('[data-a=y-ask]'));p.click('ask',0)}
    assert.equal(p.state().bonds.people[0].points,points);assert.equal(p.state().bonds.people[0].talks,1);
  }
});

const {outings,sites}=require(path.join(base,'atlas-data.js'));
function travelers(){
  const s=role(80);s.clears.fill(1);
  B.catchUpMeetings(s);delete s.bonds.bambooPending;
  for(let i=0;i<5;i++){
    B.meet(s,i);Object.assign(s.bonds.people[i],{points:250,chapter:3});
  }
  return s;
}
test('问路只读新旧存档，首通、仙门、今日次数和妖兽来信映射到真实地点',()=>{
  for(const s of [role(0),travelers()]){
    const before=structuredClone(s),{entries,zones}=outings(G,s);
    assert.deepEqual(s,before);
    assert.equal(entries.length,13+G.schools.length);
    assert.ok(entries.some(e=>e.place==='m'&&e.name==='赌石坊'&&e.action==='x-go'&&e.id===12));
    assert.ok(!entries.some(e=>e.action==='y-duo'||e.name==='十境同游'));
    assert.ok(entries.every(e=>sites[e.place]&&!/undefined|NaN/.test(e.hint)));
    assert.equal(zones.length,G.zones.length);
    for(const [i,z] of zones.entries()){
      assert.equal(sites[z.place].name,G.zones[i].name);
      assert.ok(!('duo' in z));
      assert.equal(z.pct,G.Atlas.progress(s,i));
      assert.equal(z.lock,G.lock(s,i,0));
    }
    if(!s.lv)assert.deepEqual(zones.filter(z=>z.tag==='未通').map(z=>z.place),['z0']);
  }
  const s=travelers(),day=B.bossDay(s);
  s.sect=2;s.paths.merit[2]=123;
  Object.assign(s.bonds,{worldDay:day,worldUsed:2,hunts:{day,best:.5}});
  const beast=G.Wild.catalog.find(x=>x.z===4);
  s.wild={...G.Wild.init(),active:{z:4,mob:beast.mob,phase:'lost'}};
  const before=structuredClone(s),plan=outings(G,s),at=k=>plan.entries.find(e=>e.place===k).hint;
  assert.match(at('h'),/1 \/ 3/);assert.match(at('u'),/宝匣已领/);
  assert.match(at('s2'),/贡献 123/);assert.match(at('z4'),/战败求援/);
  assert.equal(plan.entries.filter(e=>e.name==='宗门事务').length,1);
  assert.equal(plan.zones[4].tag,'传书');
  assert.deepEqual(s,before);
  s.clock+=86400000;
  const next=outings(G,s).entries;
  assert.match(next.find(e=>e.place==='h').hint,/3 \/ 3/);
  assert.match(next.find(e=>e.place==='u').hint,/今日未战/);
});

test('问路沿用地方志真实目标，异象不加速第一只稀有或最后的隐首观察',()=>{
  const s=travelers();s.clock=Date.UTC(2026,11,30,4);
  const z=outings(G,s).zones.findIndex(m=>m.event);
  assert.ok(z>=0);
  const peek=()=>outings(G,s).zones[z];
  assert.equal(peek().fast,false);assert.match(peek().hint,/30 分钟/);
  G.Atlas.handle(s,'map',z);
  const m=s.duo.atlas.maps[z];
  m.found=1;m.focus=1;
  assert.equal(peek().tag,'双倍');assert.match(peek().hint,/60 分钟.*双倍/);
  m.found=511;m.focus=9;
  assert.equal(peek().fast,false);assert.match(peek().hint,/120 分钟/);
  assert.equal(peek().ready,true);
  m.duo=true;const before=structuredClone(s);
  assert.equal(peek().tag,'待领');assert.deepEqual(s,before);
  m.claim=1;assert.equal(peek().reward,false);assert.equal(peek().claimed,true);
  assert.equal(G.Atlas.survey(s,10),null);
});

test('地图入队须满足挚友条件，重复点击不撤人，满队不顶替',()=>{
  const s=travelers(),app=bridge(s),actions=i=>app.atlasPerson(i).journeys.map(a=>a.key);
  Object.assign(s.bonds.people[0],{points:199});
  assert.ok(!actions(0).includes('invite'));assert.ok(!actions(0).includes('voyage'));
  s.bonds.people[0].points=200;s.bonds.people[0].chapter=2;
  assert.ok(!actions(0).includes('invite'));
  s.bonds.people[0].chapter=3;
  assert.ok(actions(0).includes('invite'));
  const p=ui(slot(s));
  for(let i=0;i<4;i++){press(p,i,'invite');press(p,i,'invite')}
  assert.deepEqual(p.state().bonds.party,[0,1,2,3]);
  press(p,4,'invite');assert.deepEqual(p.state().bonds.party,[0,1,2,3]);
  assert.equal(bridge(role(0)).atlasPerson(20).unlock,0);
});

test('地图查看心愿地和地方志不换随行、地点，旧远征入口失效',()=>{
  const s=travelers();
  G.Atlas.handle(s,'join',0);
  assert.equal(G.start(s,5),'');
  const p=ui(slot(s)),before=p.state(),pick=q=>p.document.querySelector('#sheet '+q);
  press(p,1,'wish');assert.match(pick('.daAtlas').textContent,new RegExp(G.Training.wishes[1].wish));
  press(p,4,'journal');assert.ok(pick('.daAtlas').textContent.includes(G.zones[4].name));
  press(p,3,'depart');press(p,1,'voyage');
  assert.ok(pick('.daAtlas').textContent.includes(G.zones[4].name));
  assert.equal(pick('.duoMaps,.duoReady'),null);
  const after=p.state();
  assert.deepEqual(after.duo.voyages,before.duo.voyages);
  assert.equal(G.Atlas.follow(after),0);
  assert.deepEqual(after.run,before.run);
  assert.equal(after.stones,before.stones);
  const fresh=ui(slot(role(0)));
  for(const z of [-1,1,9,10,2.5])press(fresh,z,'depart');
  assert.equal(fresh.document.querySelector('.duoMaps'),null);
});

test('地图与道友档案可直接邀请、换人、结束随行，原历练和独行名单不变',()=>{
  const s=travelers();
  s.bonds.people[1].points=30;
  assert.ok(G.Training.toggle(s,1));assert.equal(G.start(s,3),'');
  const p=ui(slot(s)),before=p.state();
  for(const id of [-1,99,1.5])press(p,id,'follow');
  assert.equal(G.Atlas.follow(p.state()),-1);
  press(p,0,'follow');press(p,0,'follow');
  assert.equal(G.Atlas.follow(p.state()),0);
  press(p,1,'follow');press(p,0,'unfollow');
  assert.equal(G.Atlas.follow(p.state()),1);
  assert.ok(bridge(p.state()).atlasPerson(1).journeys.some(a=>a.key==='unfollow'));
  press(p,1,'profile');
  p.click('atlas-unfollow',1);assert.equal(G.Atlas.follow(p.state()),-1);
  p.click('atlas-follow',1);assert.equal(G.Atlas.follow(p.state()),1);
  assert.deepEqual(p.state().duo.training,before.duo.training);
  assert.deepEqual(p.state().run,before.run);
  assert.deepEqual(p.state().bonds.party,before.bonds.party);
  assert.deepEqual(p.state().duo.voyages,before.duo.voyages);
});

test('道友档案与山河图共用个人奇遇，重温不结算也不改变挂机地点',()=>{
  const s=travelers(),i=0,z=G.TravelStories.home(i);
  assert.ok(!bridge(s).atlasPerson(i).journeys.some(a=>a.key==='story'));
  G.Atlas.handle(s,'join',i);assert.equal(G.start(s,z),'');
  s.clock+=1800000;G.TravelLog.tick(s,1800000);
  const event=G.TravelLog.story(s,i),{title,text}=G.TravelStories.describe(event);
  assert.ok(bridge(s).atlasPerson(i).journeys.some(a=>a.key==='story'));
  const p=ui(slot(s)),before=p.state(),pick=q=>p.document.querySelector('#sheet '+q);
  p.click('#nav-bonds');p.click('profile',i);
  assert.ok(pick('.yCompanion').textContent.includes(title));
  p.click('atlas-story',i);assert.ok(pick('.duoJournal').textContent.includes(text));
  p.click('#sheet .partyBack');assert.ok(pick('.yBio'));
  press(p,i,'story');assert.ok(pick('.duoJournal').textContent.includes(text));
  const after=p.state();
  assert.deepEqual(after.duo,before.duo);
  assert.deepEqual(after.run,before.run);assert.equal(after.stones,before.stones);
});

function mountAtlas(s,restore){
  const {document,Event}=parseHTML('<html><body><div id="sheet"><div id="atlasRoot"></div></div></body></html>');
  const window={YunAtlasData:require(path.join(base,'atlas-data.js')),addEventListener(){},removeEventListener(){}};
  const create=document.createElementNS.bind(document);
  // Stub browser path measurements only. The map, cards and layer events run as shipped.
  document.createElementNS=(ns,tag)=>{
    const el=create(ns,tag);
    if(tag==='path'){el.getTotalLength=()=>100;el.getPointAtLength=()=>({x:200,y:300})}
    return el;
  };
  vm.runInNewContext(fs.readFileSync(path.join(base,'atlas-ui.js'),'utf8'),{
    window,document,setTimeout(){},clearTimeout(){},Date:class extends Date{static now(){return s.clock}}
  });
  const host=document.getElementById('atlasRoot'),app=bridge(s);
  const map=window.YunWorldMap.mount(host,{G,read:()=>s,person:i=>app.atlasPerson(i),skin:'',base:'',focus:-1,restore});
  const get=q=>host.shadowRoot.querySelector(q);
  for(const d of host.shadowRoot.querySelectorAll('dialog')){
    d.showModal=()=>{d.open=true;d.setAttribute('open','')};
    d.close=()=>{d.open=false;d.removeAttribute('open')};
  }
  Object.assign(get('#view'),{clientWidth:360,clientHeight:610,scrollTo(){}});
  Object.assign(get('#canvas'),{offsetWidth:980,offsetHeight:653});
  get('link').onload();
  return {map,get,click:q=>get(q).dispatchEvent(new Event('click',{bubbles:true})),
    query:value=>{get('#query').value=value;get('#query').dispatchEvent(new Event('input'))}};
}
test('地图默认只显示三项工具，点选才展开卡片，查找会重新显示对应图层',()=>{
  const s=role(0),before=structuredClone(s),{map,get,click,query}=mountAtlas(s);
  assert.deepEqual(Array.from(get('nav').children,b=>b.textContent),['寻人','搜索','图层']);
  assert.equal(get('#info').hidden,true);
  assert.equal(get('#convoy, #bulletin, #jump, #directory, [data-a=atlasOrder]'),null);
  assert.equal(get('#art').querySelectorAll('[data-pin]').length,Object.keys(sites).length);
  click('#layers');assert.equal(map.finding(),true);
  assert.equal(get('#options [data-v=power]'),null);
  click('#options [data-v=zone]');click('#layerBox .close');
  assert.equal(get('[data-pin=z0]'),null);
  click('#ask');
  query('放虎归山');assert.equal(get('#paths button'),null);
  query('炼器坊');assert.equal(get('#paths button').dataset.v,'w');
  query('青竹林');click('#paths [data-v=z0]');
  assert.equal(map.finding(),false);
  assert.ok(get('[data-pin=z0]'));
  assert.equal(get('#place').textContent,'青竹林');
  assert.equal(get('#spot [data-a=zone]').textContent,'前往历练');
  assert.ok(get('#spot [data-a=y-atlas-journal]'));
  click('[data-pin=g4]');assert.equal(get('#spot [data-a=x-go]'),null);
  click('#info .close');assert.equal(get('#info').hidden,true);
  map.destroy();assert.deepEqual(s,before);
});
test('地图支持查访人物与恢复卡片，关口只提供宗门跳转和相遇，查询不消费',()=>{
  const s=travelers(),before=structuredClone(s),{map,get,click}=mountAtlas(s);
  click('#layers');click('#options [data-v=power]');click('#layerBox .close');
  click('[data-pin=m]');
  assert.equal(get('#spot [data-a=x-go][data-id="12"]')?.textContent,'赌石坊');
  click('[data-pin=g4]');assert.equal(get('#spot [data-a=x-go]').dataset.id,'11');
  click('#seek');click('#people [data-person="0"]');
  assert.equal(get('#tracker').hidden,false);
  assert.equal(get('#fname').dataset.id,'0');
  assert.equal(get('#fname').dataset.a,'y-atlas-profile');
  assert.deepEqual(Array.from(get('#interact').children,b=>b.dataset.a),['y-atlas-talk','y-atlas-gift','y-atlas-follow']);
  const snap=map.snapshot();map.destroy();
  const resumed=mountAtlas(s,snap);
  assert.equal(resumed.get('#fname').textContent,B.roster[0].name);
  assert.equal(resumed.map.snapshot().layers.power,true);
  resumed.map.destroy();assert.deepEqual(s,before);
});
