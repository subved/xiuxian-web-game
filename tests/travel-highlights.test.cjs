'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs'),{rng}=require('./progression.cjs');
const {TravelLog:L,Voyage:D,Atlas:A,Bonds:B}=G;
const minute=60000,hour=60*minute;
const copy=s=>G.restore(JSON.stringify(s));
function scene(level=80){
  const s=role(level);G.join(s,0);s.clears.fill(1);
  for(const id of [0,8,20]){
    B.meet(s,id);
    Object.assign(s.bonds.people[id],{chapter:3,points:800,gear:10});
  }
  A.handle(s,'join',20);assert.equal(G.start(s,0),'');
  return s;
}
function tick(s,ms){s.clock+=ms;L.tick(s,ms)}
function nearHunt(){
  const s=scene();tick(s,1);
  s.duo.travel.left[2]=2000;return s;
}
function afterSleep(s,ms){
  const pending=[];
  const p=ui({[key]:JSON.stringify(s)},undefined,ms,undefined,undefined,{
    setTimeout(fn,delay){if(!delay)pending.push(fn)}
  });
  while(pending.length)pending.shift()();
  return p;
}
test('临时支路用真实队伍结算，轮换不受换图和读档影响，不抢故事、不另开时钟',()=>{
  let s=scene();const before=structuredClone(s.run),events=[],turns=[],special=[];
  for(let i=0;i<32;i++){
    const seq=s.duo?.travel?.seq||0;
    tick(s,s.duo?.travel?.left[0]??L.status(s).next);
    const notes=L.events(s).filter(e=>e.seq>seq);
    events.push(...notes.map(e=>e.kind));
    for(const e of notes){
      if(['surge','spring','grotto','mutant'].includes(e.kind))special.push(e.kind);
      if(!e.serial)continue;
      const r=D.records(s).find(r=>r.serial===e.serial);
      assert.ok(r,e.kind);const units=r.snapshot.team.map(u=>u.id);
      assert.deepEqual(units,e.kind==='trio'?[-1,20,e.guest]:[-1,20]);
      const frames=D.unpack(r.history);
      assert.ok(frames.some((f,j)=>D.expandRound(G,r,f,j)?.steps.length));
      if(e.kind==='surge'||e.kind==='grotto'||e.kind==='mutant')turns.push(e);
    }
    s=copy(s);
  }
  assert.equal(L.story(s,20).variant,2);
  for(const name of ['hunt','trio','voyage','boss'])assert.ok(events.includes(name),name);
  for(let i=0;i<8;i+=4)assert.deepEqual(special.slice(i,i+4).sort(),['grotto','mutant','spring','surge']);
  for(const k of ['iron','herbs'])assert.equal(s.duo.travel[k],turns.filter(e=>e.win&&e.material===k).length);
  assert.deepEqual(s.run,before);assert.ok(!s.bonds.raid);
  const novice=nearHunt();novice.bonds.people[20].chapter=2;
  tick(novice,2000);assert.equal(L.events(novice)[0].serial,0);
  assert.equal(D.records(novice).length,0);
});
test('24 小时离线，三幕故事与隐首首胜留在摘要。直接看高光、跳过与重读不发第二份奖励',()=>{
  const p=afterSleep(scene(),24*hour),page=p.document,box=page.getElementById('popup');
  assert.ok(box.open);const s=p.state();
  assert.equal(L.events(s).length,20);assert.ok(!L.events(s).some(e=>e.kind==='story'));
  const card=box.querySelector('.tripHighlights');
  assert.match(card.textContent,/新故事.*许青筠.*两声就来接.*3 幕/);
  assert.match(card.textContent,/首胜.*守溪山魈/);
  assert.match(card.textContent,/新发现.*衔绳灰竹鼠/);
  assert.match(card.textContent,/观看精彩战斗/);
  const selected=+card.querySelector('.tripFilm').dataset.id;
  assert.equal(selected,D.book(s).spotlight.serial);
  assert.equal(D.book(s).spotlight.o.mode,'hidden');
  assert.ok(!D.book(s).recent.some(r=>r.serial===selected));
  p.click('highlights',selected);assert.ok(page.querySelector('.duoTheatre'));
  p.click('duo-skip');p.click('duo-back');p.click('duo-acts',20);
  assert.match(page.getElementById('sheet').textContent,/青铃只响两声.*够不着的铃.*两声就来接/s);
  const after=p.state();
  assert.deepEqual(after.run,s.run);assert.deepEqual(after.paths,s.paths);
  assert.deepEqual(D.book(after),D.book(s));assert.equal(after.stones,s.stones);
  assert.deepEqual(after.duo.atlas.maps,s.duo.atlas.maps);
});
test('观战遇到稀有追猎自动播放并返回原秘境，关闭动效、浏览其他页面均不打断',()=>{
  for(const dest of ['watch','still','map']){
    const s=nearHunt();s.reduced=dest==='still';
    const p=ui({[key]:JSON.stringify(s)});
    p.click('#nav-zones');
    if(dest!=='map')p.click('#sheet [data-a=adventure]');
    p.step(2200);
    const film=p.document.querySelector('.duoTheatre');
    assert.equal(!!film,dest==='watch');
    if(film){
      assert.match(film.textContent,/稀有追猎/);assert.match(film.textContent,/返回秘境/);
      p.click('duo-skip');assert.ok(p.document.getElementById('liveArena'));
      assert.equal(L.events(p.state()).filter(e=>e.kind==='hunt').length,1);
    }
  }
});
test('灵脉与已有丹药并行，到期准确，整段、分段和读档一致，不抬高常驻速度和吐纳',()=>{
  const a=scene(25);G.finish(a,'leave');a.result=null;
  const base=G.forecast(a).permanent,breath=G.instant(a,60);
  L.tick(a,1);
  assert.equal(G.start(a,0),'');tick(a,1);
  a.duo.travel.springUntil=a.clock+10*minute;a.duo.travel.springs=1;
  a.duo.travel.seq=1;a.duo.travel.round[0]=1;
  a.duo.travel.events=[{seq:1,kind:'spring',id:20,z:0,guest:-1,variant:0,win:true,time:a.clock,serial:0,stones:0}];
  G.finish(a,'leave');a.result=null;
  a.buffs[2]=a.clock+8*minute;
  assert.equal(G.forecast(a).permanent,base);assert.equal(G.instant(a,60),breath);
  const b=copy(a),until=a.clock+12*minute;
  G.advance(a,until,rng(22),{offline:true});
  G.advance(b,b.clock+9*minute,rng(22));
  assert.equal(G.forecast(b).spring,minute);assert.ok(G.forecast(b).current>base);
  const c=copy(b);G.advance(c,until,rng(22));
  assert.equal(G.forecast(c).current,base);assert.equal(c.xp,a.xp);
  assert.equal(G.forecast(c).spring,undefined);
  c.duo.travel.springUntil=c.clock+11*minute;assert.throws(()=>copy(c),/记录无效/);
});
test('续算合并当前时间段新增的故事与寻踪，不重复列出旧条目',()=>{
  const s=scene(),start=L.snapshot(s);
  tick(s,2*hour);
  const part=L.recap(s,start),half=L.snapshot(s);
  tick(s,6*hour);const rest=L.recap(s,half),total=L.recap(s,start);
  assert.deepEqual(L.combine(part,rest),total);
  assert.equal(L.recap(s,L.snapshot(s)),undefined);
  assert.equal(total.acts[20],7);
});
