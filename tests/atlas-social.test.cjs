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
