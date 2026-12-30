'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const file=path.join(root,'atlas-data.js');
const G=require(path.join(root,'world.js'));
const {sites,edges,travel,atTime,size}=require(file);
const {characters}=travel;
const epoch=Date.parse(travel.epoch),hour=3600000,cycle=12*hour;

test('山河图与现有仙缘、宗门、秘境条件一致',()=>{
  assert.equal(characters.length,21);
  assert.equal(characters.length,G.Bonds.roster.length);
  for(const [i,p] of characters.entries()){
    assert.equal(p.id,i);
    for(const key of ['name','sect','title','book','goal'])assert.equal(p[key],G.Bonds.roster[i][key]);
  }
  for(const [i,s] of G.schools.entries()){
    const loc=sites['s'+i];
    assert.equal(loc.school,i);
    assert.equal(loc.name,s.name);
    assert.equal(loc.element,s.element);
    assert.deepEqual(loc.people,characters.filter(p=>p.sect===s.name).map(p=>p.name));
  }
  for(const [i,z] of G.zones.entries()){
    const loc=sites['z'+i];
    assert.equal(loc.num,i+1);
    assert.equal(loc.name,z.name);
    assert.equal(loc.rank,G.rank(z.lv));
    assert.equal(loc.act,loc.rank+' · '+(i?'首通'+G.zones[i-1].name:'初入仙途'));
    const people=G.Bonds.firstMeetings.filter(m=>m.zone===i).map(m=>characters[m.id].name);
    assert.deepEqual(loc.meet,people);
  }
});

test('35 个地点互通，144 段日程包括回程都有真实路径',()=>{
  const keys=Object.keys(sites);
  assert.equal(keys.length,35);
  assert.equal(edges.length,39);
  const neighbors=new Map(keys.map(id=>[id,new Set()]));
  function link(a,b){
    assert.notEqual(a,b);
    assert.ok(!neighbors.get(a).has(b),a+' 和 '+b+' 只有一条路');
    neighbors.get(a).add(b);
    neighbors.get(b).add(a);
  }
  for(const [id,q] of Object.entries(sites)){
    assert.equal(q.id,id);
    assert.notEqual(q.type,'raid');
    assert.ok(q.x>0&&q.x<size[0]&&q.y>0&&q.y<size[1]);
    if(q.type==='zone'){
      assert.match(q.approach,/^[CQ]/);
      link(q.via,id);
    }
  }
  for(const {a,b,type,d} of edges){
    link(a,b);
    assert.ok(['land','sea','river'].includes(type));
    assert.ok(d.startsWith('M'+sites[a].x+' '+sites[a].y+' '));
    assert.ok(d.endsWith(' '+sites[b].x+' '+sites[b].y));
  }
  const reachable=new Set(['v']);
  for(const id of reachable)for(const next of neighbors.get(id))reachable.add(next);
  assert.equal(reachable.size,keys.length);
  const seen=new Set();
  let legs=0;
  for(const {name,itinerary} of characters)for(const [i,{place,action}] of itinerary.entries()){
    const to=itinerary[(i+1)%itinerary.length].place;
    assert.ok(neighbors.get(place).has(to),name+' 从 '+place+' 到 '+to);
    assert.ok(action.trim());
    legs++;
    seen.add(place);
  }
  assert.equal(legs,144);
  assert.equal(seen.size,keys.length);
});

test('每位道友停留 11 小时、赶路 1 小时，逐毫秒检查出发和到达边界',()=>{
  assert.equal(travel.periodSeconds,43200);
  assert.equal(travel.restSeconds,39600);
  assert.equal(new Set(characters.map(p=>p.offsetSeconds%travel.periodSeconds)).size,characters.length);
  for(const p of characters)for(const [i,current] of p.itinerary.entries()){
    const t=epoch-p.offsetSeconds*1000+i*cycle;
    const j=(i+1)%p.itinerary.length,next=p.itinerary[j];
    assert.deepEqual(atTime(p,t),{
      id:p.id,p,i,here:current.place,to:next.place,action:current.action,next:next.action,
      going:false,progress:0,remain:39600
    });
    const wait=atTime(p,t+11*hour-1),start=atTime(p,t+11*hour);
    assert.equal(wait.going,false);
    assert.equal(wait.remain,1);
    assert.equal(start.going,true);
    assert.equal(start.progress,0);
    assert.equal(start.remain,3600);
    const half=atTime(p,t+11.5*hour);
    assert.equal(half.progress,.5);
    assert.equal(half.remain,1800);
    const before=atTime(p,t+cycle-1),arrive=atTime(p,t+cycle);
    assert.equal(before.remain,1);
    assert.equal(before.here,current.place);
    assert.equal(before.to,next.place);
    assert.ok(before.progress>.999&&before.progress<1);
    assert.equal(arrive.i,j);
    assert.equal(arrive.here,next.place);
    assert.equal(arrive.action,next.action);
    assert.equal(arrive.going,false);
    assert.equal(arrive.remain,39600);
  }
});

test('跨日、长时间离线、回拨后恢复与重新载入同一时刻一致，无需存档或后台定时器',()=>{
  const code=fs.readFileSync(file,'utf8');
  const now=Date.parse('2026-12-31T23:59:59.999+08:00');
  function load(t){
    const ctx=vm.createContext({Date:class extends Date{static now(){return t}}});
    vm.runInContext(code,ctx);
    const d=ctx.YunAtlasData;
    return JSON.parse(JSON.stringify(d.travel.characters.map(p=>d.atTime(p))));
  }
  const unchanged=JSON.stringify(travel);
  for(const t of [now,now+1,now+90*24*hour+41,epoch-1,now]){
    const rows=load(t);
    for(const p of characters){
      const actual=atTime(p,t);
      assert.deepEqual(rows[p.id],actual);
      assert.deepEqual(atTime(p,t+cycle*p.itinerary.length),actual);
      assert.equal(atTime(p,t+cycle).i,(actual.i+1)%p.itinerary.length);
    }
  }
  assert.equal(JSON.stringify(travel),unchanged);
});
