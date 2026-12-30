'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');
const D=G.Voyage,A=G.Atlas,L=G.TravelLog;
function setup(){
  const s=role(80);G.join(s,0);s.clears.fill(1);
  for(const i of [0,8,20]){
    G.Bonds.meet(s,i);
    Object.assign(s.bonds.people[i],{points:800,chapter:3,gear:10});
  }
  return s;
}
const open=s=>ui({[key]:JSON.stringify(s)});
const sheet=p=>p.document.getElementById('sheet');
const noLaunch=p=>{
  assert.equal(sheet(p).querySelector('.duoMaps,.duoReady,.duoEditor,.duoStyles,'+
    '[data-a=y-duo-zone],[data-a=y-duo-week],[data-a=y-duo-again],[data-a=y-duo-farther],[data-a=y-duo-depart]'),null);
};
// Imitate a click from a restored browser page with an obsolete control.
function oldAction(p,action,id){
  const b=p.document.createElement('button');
  b.id='old-control';b.dataset.a='y-duo-'+action;b.dataset.id=String(id);
  p.document.body.appendChild(b);p.click('#old-control');b.remove();
}
test('普通秘境中可随时选换随行道友，低好感可寻踪，既有进度、队伍和战斗均保留',()=>{
  const s=setup();s.bonds.people[8].points=10;
  assert.ok(G.Training.toggle(s,8));
  assert.equal(G.start(s,2),'');
  const p=open(s),before=p.state();
  p.click('#nav-zones');p.click('duo',0);noLaunch(p);
  assert.ok(sheet(p).querySelector('.duoFollow').textContent.includes(G.zones[2].name));
  p.click('duo-follow',8);assert.equal(A.follow(p.state()),8);
  oldAction(p,'follow',8);assert.equal(A.follow(p.state()),8);
  p.click('duo-follow',20);assert.equal(A.follow(p.state()),20);
  oldAction(p,'stop',8);assert.equal(A.follow(p.state()),20);
  p.click('duo-stop',20);assert.equal(A.follow(p.state()),-1);
  p.click('duo-tab',3);noLaunch(p);
  assert.match(sheet(p).textContent,/尚无记录/);
  const after=p.state();
  assert.deepEqual(after.run,before.run);
  assert.deepEqual(after.duo.training,before.duo.training);
  assert.deepEqual(after.bonds.party,before.bonds.party);
  assert.equal(D.book(after).serial,0);
  assert.equal(L.status(after).next,L.status(before).next);
});
test('往期战报、收藏和同局试跑可回看，旧选图和周题操作不能恢复远征',()=>{
  const s=setup();
  for(const z of [0,1,2,3]){
    const {entry}=D.depart(G,s,{zone:z,buddy:20,...(z===3?{week:D.week(s)}:{})});
    assert.ok(entry);
    if(!z)assert.ok(D.pin(s,entry.serial));
  }
  const p=open(s),before=p.state();
  p.click('#nav-zones');p.click('duo',3);noLaunch(p);
  assert.equal(sheet(p).querySelectorAll('.duoEntry').length,4);
  assert.ok(sheet(p).querySelector('[data-fold=saved] [data-a=y-duo-report][data-id="1"]'));
  for(const [a,i] of [['week',D.week(s)],['zone',0],['depart',0]])oldAction(p,a,i);
  noLaunch(p);
  p.click('duo-highlight',4);assert.ok(sheet(p).querySelector('.duoTheatre'));p.click('duo-skip');
  noLaunch(p);oldAction(p,'again',0);oldAction(p,'farther',0);noLaunch(p);
  p.click('duo-back');p.click('duo-replay',1);p.click('duo-skip');
  p.click('duo-compare',0);p.click('duo-skip');
  assert.match(sheet(p).textContent,/同局对比/);
  p.click('duo-origin');noLaunch(p);p.click('duo-back');
  assert.deepEqual(p.state().duo.voyages,before.duo.voyages);
  p.click('duo-report',3);p.click('duo-pin');
  assert.equal(D.book(p.state()).saved[2].serial,3);
  assert.equal(D.book(p.state()).serial,4);
});
test('地方志双人隐首可换人和试跑，护送保留固定同行，道友随行不受影响',()=>{
  const s=setup();A.handle(s,'join',20);
  for(let i=0;i<4;i++)assert.ok(A.hunt(s,0,20,i)>=0);
  assert.ok(A.handle(s,'story',0));assert.ok(A.handle(s,'listen',20));
  const p=open(s);
  p.click('#nav-zones');p.click('duo',2);p.click('duo-atlas-map',0);p.click('duo-atlas-boss',3);
  p.click('duo-edit',1);p.click('duo-buddy',8);
  assert.ok(sheet(p).querySelector('.duoReady').textContent.includes(G.Bonds.roster[8].name));
  p.click('duo-test');p.click('duo-skip');p.click('duo-back');
  assert.equal(D.book(p.state()).serial,0);
  p.click('duo-atlas-tab',3);p.click('duo-atlas-story',0);p.click('duo-atlas-guard',0);
  assert.equal(sheet(p).querySelector('[data-a=y-duo-edit]'),null);
  p.click('duo-depart');p.click('duo-skip');p.click('duo-back');
  const after=p.state(),r=D.book(after).recent[0];
  assert.equal(r.o.mode,'escort');assert.equal(r.o.id,20);assert.equal(r.o.preset,1);
  assert.equal(A.follow(after),20);assert.equal(D.book(after).serial,1);
});
test('奇遇行卷区分隐首试招和三人战果，过期战报不显示回放入口，重温已解锁剧情不再结算',()=>{
  const s=setup(),id=20;
  A.handle(s,'join',id);assert.equal(G.start(s,G.TravelStories.home(id)),'');
  const elapsed=6*3600000;
  s.clock+=elapsed;L.tick(s,elapsed);
  const events=L.events(s),story=L.story(s,id),trio=events.find(e=>e.kind==='trio');
  assert.equal(story.variant,2);
  assert.ok(!events.includes(story));
  assert.ok(trio&&events.some(e=>e.trial));
  const p=open(s),before=p.state();
  p.click('#nav-bonds');p.click('profile',id);p.click('atlas-story',id);
  const titles=Array.from(sheet(p).querySelectorAll('.duoJournal .duoNote h4'),h=>h.textContent);
  assert.deepEqual(titles.slice(0,3),[0,1,2].map(variant=>G.TravelStories.describe({...story,variant}).title));
  assert.equal(L.status(p.state()).unread,L.status(before).unread);
  p.click('duo-tab',3);
  assert.equal(L.status(p.state()).unread,0);
  const notes=Array.from(sheet(p).querySelectorAll('.duoNote'));
  assert.equal(notes.length,events.length);
  assert.match(sheet(p).textContent,/隐首试招，不计首胜/);
  assert.ok(notes[events.indexOf(trio)].textContent.includes('第 '+trio.turn+' 轮'+(trio.win?'胜出':'退守')));
  const serials=D.records(s).map(r=>r.serial);
  notes.forEach((note,i)=>assert.equal(!!note.querySelector('[data-a=y-duo-report]'),serials.includes(events[i].serial)));
  p.click('duo-report',serials[0]);p.click('duo-play',1);p.click('duo-skip');p.click('duo-back');
  noLaunch(p);
  const after=p.state();
  assert.deepEqual(after.duo.voyages,before.duo.voyages);
  assert.deepEqual(L.events(after),L.events(before));
  assert.equal(after.stones,before.stones);
});
test('离线汇总直达本趟战报，查看高光只清未读，不重复发放灵石',()=>{
  const s=setup(),pending=[];
  A.handle(s,'join',20);assert.equal(G.start(s,0),'');
  const p=ui({[key]:JSON.stringify(s)},undefined,61*60000,undefined,undefined,{
    setTimeout(fn,ms){if(!ms)pending.push(fn)}
  });
  while(pending.length)pending.shift()();
  const popup=p.document.getElementById('popup'),before=p.state();
  assert.ok(popup.open&&L.status(before).unread>0);
  assert.ok(popup.querySelector('[data-a=y-duo]').textContent.includes('历练奇遇 ×'+L.events(before).length));
  p.click('duo',3);
  assert.ok(!popup.open&&sheet(p).querySelector('.duoJournal'));
  p.click('duo-highlight',D.book(before).serial);p.click('duo-skip');
  const after=p.state();
  assert.equal(L.status(after).unread,0);
  assert.equal(after.stones,before.stones);
  assert.deepEqual(after.run,before.run);
  assert.deepEqual(after.duo.voyages,before.duo.voyages);
});
