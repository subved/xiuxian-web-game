'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role}=require('./game-ui.cjs'),{rng}=require('./progression.cjs');
const {Bonds:B,TravelLog:L,Voyage:D,Atlas:A}=G;
const min=60000,hour=60*min,copy=s=>G.restore(JSON.stringify(s));
function character(id=20,z=0){
  const s=role(80);
  G.join(s,0);s.clears.fill(1);
  for(const i of [0,8,20]){
    B.meet(s,i);Object.assign(s.bonds.people[i],{chapter:3,points:800,gear:10});
  }
  if(id>=0)A.handle(s,'join',id);
  assert.equal(G.start(s,z),'');
  return s;
}
function tick(s,duration){s.clock+=duration;L.tick(s,duration)}
test('未通关、试炼、塔和静修不推进奇遇。随行计时可跨境、暂停、换人恢复',()=>{
  const s=character(),run=s.run;
  s.clears[0]=0;tick(s,hour);s.clears[0]=1;
  for(const key of ['tower','trial','vow']){
    run[key]=1;tick(s,hour);delete run[key];
  }
  s.run=null;tick(s,hour);
  assert.equal(s.duo.travel,undefined);
  s.run=run;const wait=L.status(s).next;
  assert.ok(wait>=15*min&&wait<=30*min);
  tick(s,wait-1);assert.equal(L.events(s).length,0);
  tick(s,1);assert.equal(L.events(s)[0].kind,'story');
  const duration=s.duo.travel.left[1];
  A.handle(s,'join',20);tick(s,hour);assert.equal(s.duo.travel.left[1],duration);
  assert.equal(D.book(s).serial,0);assert.equal(L.events(s)[0].kind,'meet');
  A.handle(s,'join',8);s.bonds.people[8].chapter=2;tick(s,hour);
  assert.equal(s.duo.travel.left[1],duration);
  s.bonds.people[8].chapter=3;s.bonds.people[8].points=199;tick(s,min);
  assert.equal(s.duo.travel.left[1],duration);
  s.bonds.people[8].points=200;
  G.finish(s,'leave');s.result=null;assert.equal(G.start(s,2),'');
  tick(s,duration-1);assert.equal(D.book(s).serial,0);tick(s,1);
  const {o}=D.book(s).recent[0];assert.deepEqual([o.z,o.id],[2,8]);
  assert.equal(A.follow(s),8);assert.ok(L.valid(s));
});
test('同一随机序列，随行不改变 24 小时主战过程、战利品、次数与药品。单列 5% 随行灵石与支路材料',()=>{
  const a=character(),b=character(-1);
  const run=s=>{
    let calls=0;const random=rng(831),start=s.clock;
    const report=G.advance(s,start+25*hour,()=>{calls++;return random()},{offline:true});
    return {report,calls};
  };
  const x=run(a),y=run(b),t=a.duo.travel;
  assert.equal(x.calls,y.calls);assert.equal(x.report.dungeonTime,24*hour);
  assert.ok(x.report.travelStones>0);assert.equal(x.report.travelEvents,t.seq);
  assert.equal(x.report.travelStones*20+t.credit,x.report.battleStones);
  assert.equal(a.stones-b.stones,x.report.travelStones);
  assert.equal(y.report.travelStones,0);
  // Compare the entire original state after accounting for items earned
  // by the extra encounters, not ordinary elite drops.
  for(const k of ['herbs','iron']){
    assert.ok(x.report.travelRecap[k]>0);
    assert.equal(a.paths[k]-b.paths[k],x.report.travelRecap[k]);
    b.paths[k]+=x.report.travelRecap[k];
  }
  for(const key of ['run','kills','gearCount','pills','gear','bag','equip','lootCarry','clears','paths','wild']){
    assert.deepEqual(a[key],b[key],key);
  }
  assert.deepEqual(a.bonds,b.bonds);
  assert.equal(L.events(a).length,20);assert.equal(D.book(a).recent.length,3);
  assert.equal(L.story(a,20).variant,2);
  assert.ok(t.round[0]>=48&&t.round[0]<=96&&t.round[1]>=24&&t.round[1]<=48);
  assert.ok(t.round[2]>=6&&t.round[2]<=12&&t.round[3]>=3&&t.round[3]<=6);
  assert.equal(L.status(a).unread,20);L.read(a);assert.equal(L.status(a).unread,0);
  assert.deepEqual(copy(a).duo.travel,JSON.parse(JSON.stringify(t)));
});
test('在线倍速只改秘境的回合数，奇遇时间与离线相同。多次存读档不重复触发',()=>{
  const a=character(),b=character(),c=character();
  for(const [s,offline,speed] of [[a,false,3],[b,true,3],[c,false,1]]){
    G.setSpeed(s,speed);G.advance(s,s.clock+hour,rng(33),{offline});
  }
  const timeline=s=>L.events(s).map(e=>[e.kind,e.time,e.id,e.variant]);
  assert.ok(a.kills>2*b.kills);assert.deepEqual(timeline(a),timeline(b));
  assert.deepEqual(timeline(c),timeline(b));assert.deepEqual(b.run,c.run);
  const whole=character(),part=character();
  tick(whole,8*hour);
  let split=part;
  for(let t=0;t<8*hour;t+=33*min){
    tick(split,Math.min(8*hour-t,33*min));split=copy(split);
  }
  assert.deepEqual(split.duo.travel,copy(whole).duo.travel);
  assert.deepEqual(D.book(split),D.book(copy(whole)));
});
test('追猎收录图鉴，隐首未集齐只试招，集齐后才发一次自选奖励，不扣世界首领次数',()=>{
  const s=character();
  tick(s,1);const {left}=s.duo.travel;
  left[2]=1;left[3]=2;tick(s,2);
  const [spar,hunt]=L.events(s);
  assert.equal(hunt.kind,'hunt');assert.ok(s.duo.atlas.maps[0].found&(1<<hunt.variant));
  assert.equal(spar.kind,'boss');assert.equal(spar.trial,true);
  assert.equal(D.book(s).serial,0);assert.equal(s.duo.atlas.maps[0].duo,false);
  for(let k=0;k<3;k++)A.hunt(s,0,20,k);
  left[3]=1;tick(s,1);const e=L.events(s)[0];
  assert.ok(e.win&&e.serial===1&&!e.trial);assert.ok(s.duo.atlas.maps[0].duo);
  const medals=s.bonds.medals;
  assert.ok(A.handle(s,'map',0));assert.ok(A.handle(s,'pick',0));assert.ok(A.handle(s,'take',0));
  left[3]=1;tick(s,1);assert.equal(s.bonds.medals,medals+3);
  assert.ok(!A.handle(s,'take',0));assert.ok(!s.bonds.raid&&!s.bonds.worldUsed);
  assert.ok(copy(s).duo.atlas.maps[0].claim);
});
test('三人偶遇有第三名真实出战道友，神兵胜绩与故事沿用旧存档，损坏的时钟和角色会被拒绝',()=>{
  const s=character(),before=JSON.stringify(s.bonds.party);s.clears[1]=0;
  const original=B.duoRun,teams=[];
  try{
    B.duoRun=(game,state,o,...args)=>{
      if(o.guest!==undefined)teams.push(B.duoSnapshot(game,state,o).team.map(v=>v.id));
      return original(game,state,o,...args);
    };
    tick(s,12*hour);
  }finally{B.duoRun=original}
  assert.ok(teams.length>0&&teams.every(ids=>ids.length===3&&ids[0]===-1&&ids[1]===20&&[0,8].includes(ids[2])));
  assert.equal(JSON.stringify(s.bonds.party),before);
  assert.equal(s.duo.training.people[20].win,true);
  assert.equal(L.story(s,20).variant,2);
  for(const change of [t=>t.left[2]=0,t=>t.stories[20].variant=3,t=>t.events[0].id=21,t=>t.seen=t.seq+1]){
    const bad=copy(s);change(bad.duo.travel);assert.throws(()=>copy(bad),/记录无效/);
  }
});
test('道侣奇遇遵守恋爱对象设置，切换后隐藏过往台词且不改变已保存的关系',()=>{
  const s=character(0);s.romanceTarget='any';
  const p=s.bonds.people[0];Object.assign(p,{chapter:8,points:965,confess:true,token:true,likes:1<<6});
  assert.ok(B.vow(s,0,2));
  for(let i=0;i<24&&!L.events(s).some(e=>e.kind==='couple');i++)tick(s,hour);
  const e=L.events(s).find(e=>e.kind==='couple');
  assert.ok(e&&e.id===0);
  const prior=L.status(s).unread;
  s.romanceTarget='opposite';
  assert.ok(!L.events(s).includes(e));assert.ok(L.status(s).unread<prior);
  assert.ok(s.bonds.partners.some(m=>m.id===0));
  s.romanceTarget='any';assert.ok(L.events(s).includes(e));
});
