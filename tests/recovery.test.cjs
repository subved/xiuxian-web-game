'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');
const reload=s=>G.restore(JSON.stringify(s));
test('时间超前的主档优先于备份，恢复时保留剩余药效和回合，不补发时间差',()=>{
  const s=role(),ahead=8*3600000;
  s.clock=Date.now()+ahead;
  const now=s.clock-ahead;
  s.nextTap=s.clock+5000;
  s.buffs=[0,s.clock-1,s.clock+60000];
  s.paths.effects=[s.clock+30000,0,s.clock-1000,0,0];
  assert.equal(G.start(s,0),'');
  const raw=JSON.stringify(s);
  assert.deepEqual(G.restore(raw),s);
  const store={[key]:raw,[key+'.backup']:JSON.stringify(role(2))};
  const p=ui(store,undefined,-ahead),t=p.state();
  assert.equal(t.clock,now);assert.equal(t.created,s.created);
  assert.equal(t.lv,s.lv);assert.equal(t.xp,s.xp);assert.equal(t.stones,s.stones);
  assert.deepEqual(t.run,s.run);assert.equal(t.nextTap,now+5000);
  assert.deepEqual(t.buffs,[0,now,now+60000]);
  assert.deepEqual(t.paths.effects,[now+30000,0,now,0,0]);
  assert.equal(JSON.parse(store[key+'.backup']).yxSave,1);assert.equal(JSON.stringify(G.readSave(store[key+'.backup'])),raw);
  assert.deepEqual(reload(t),t);
  p.step(3500);
  assert.equal(p.state().clock,now+3500);assert.ok(p.state().xp>t.xp);
  assert.notDeepEqual(p.state().run,t.run);
  for(const clock of [null,-1,1.5,'123',1e14+1])
    assert.throws(()=>reload({...s,clock}),{code:'SAVE_VALIDATE'});
  assert.throws(()=>reload({...s,speed:0}),{code:'SAVE_VALIDATE'});
});
test('跨日回拨保留仙缘日期、世界首领次数，时钟追上后正常刷新',()=>{
  const s=role(80),B=G.Bonds;
  s.xp=0;s.clock+=10000;
  B.meet(s,0);Object.assign(s.bonds.people[0],{chapter:8,points:900});
  s.romanceTarget='any';
  for(const action of [0,1,2])assert.ok(B.vow(s,0,action));
  const stamp=s.clock,b=s.bonds;
  b.worldDay=b.day;b.people[0].acts=3;
  const t=reload(s);
  G.syncSavedClock(t,stamp-20000);
  assert.deepEqual(reload(t),t);assert.deepEqual(t.bonds,b);
  assert.equal(t.calendarThrough,stamp);
  assert.equal(B.bossDay(t),b.worldDay);
  G.advance(t,stamp,()=>.5);
  assert.equal(t.calendarThrough,undefined);assert.equal(t.bonds.people[0].acts,3);
  assert.deepEqual(reload(t),t);
  G.advance(t,stamp+B.day,()=>.5);
  assert.equal(t.bonds.people[0].acts,0);
  assert.ok(B.bossDay(t)>t.bonds.worldDay);
});
test('文件预览保留原时间，确认导入超前档后立刻继续，原本可读的进度不受影响',async()=>{
  const before=role(6),s=role(17);s.clock=Date.now()+3600000;
  const raw=JSON.stringify(s),store={[key]:JSON.stringify(before)},p=ui(store);
  const click=a=>p.click('[data-a="'+a+'"]');
  click('settings');click('import');
  await p.document.getElementById('file').onchange({target:{files:[{size:raw.length,text:async()=>raw}]}});
  assert.equal(p.state().lv,before.lv);
  click('acceptImport');
  const t=G.restore(store[key]);
  assert.equal(t.lv,s.lv);assert.equal(t.clock,before.clock);
  assert.equal(t.xp,s.xp);assert.equal(t.stones,s.stones);
});
function duel(z,turn){
  const s=role(80);s.clears.fill(5);s.repeat=true;assert.equal(G.start(s,z),'');
  const b=s.run;
  Object.assign(b,{turn,w:G.zones[z].mobs.length-1,enemy:1,round:turn});
  if(turn===4||turn===5)b.ward=0;
  return s;
}
test('两位护盾首领，第 4 至 7 回合击败、读档、离线继续均只发一次奖励',()=>{
  for(const z of [1,6])for(const turn of [3,4,5,6])for(const attack of [G.beat,(s,r)=>G.advance(s,s.clock+350,r)]){
    const s=reload(duel(z,turn));
    attack(s,()=>.5);assert.equal(G.pendingResult(s.run),'win');
    assert.equal(s.run.ward,undefined);
    const t=reload(s);G.advance(t,t.clock+G.turnMs*3,()=>.5,{offline:true});
    assert.equal(t.clears[z],6);assert.equal(t.kills,1);
    assert.deepEqual(t.run.reward,s.run.reward);assert.equal(t.run.w,0);
  }
});
test('只迁移旧版已结算且过期的零护盾，拒绝未击杀、错误地点和异常值',()=>{
  const s=duel(1,5);G.beat(s,()=>.5);s.run.ward=0;
  for(const between of [1,2,3]){
    s.run.between=between;
    const t=reload(s);assert.equal(t.run.ward,undefined);assert.deepEqual(t,reload(t));
  }
  for(const change of [{enemy:1},{hp:0},{wins:0},{between:0},{turn:7},{ward:42},{ward:-1},{z:0,w:G.zones[0].mobs.length-1}]){
    assert.throws(()=>reload({...s,run:{...s.run,...change}}),/护盾/);
  }
  assert.throws(()=>G.restore('['),{code:'SAVE_JSON'});
});
test('主备损坏或备份缺失，启动、切页和刷新不会写入，只有二次确认才新建',()=>{
  for(const backup of [null,'{}']){
    const store={[key]:JSON.stringify({clock:1234,v:2})};
    if(backup)store[key+'.backup']=backup;
    const old={...store},p=ui(store);p.step(60000);
    assert.match(p.document.getElementById('popup').textContent,/存档保护/);
    const click=name=>p.click('[data-a="'+name+'"]');
    click('import');click('close');click('new-save');click('close');p.step(60000);
    assert.deepEqual(store,old);
    click('new-save');click('confirm-new');
    assert.equal(G.restore(store[key]).sex,null);
  }
});
test('备份可读则回退到最近角色，损坏的主档不会轮转到备份',()=>{
  const backup=JSON.stringify(role(58));
  const store={[key]:JSON.stringify({v:2,clock:1234}),[key+'.backup']:backup};
  const p=ui(store);assert.equal(p.state().lv,58);assert.equal(JSON.parse(store[key+'.backup']).yxSave,1);assert.equal(JSON.stringify(G.readSave(store[key+'.backup'])),backup);
});
test('护盾耗尽后反震收尾不会留下已失效的盾或重发战利品',()=>{
  const s=duel(1,5),b=s.run,original=G.X.support;
  b.enemy=G.stats(s).atk*4;
  try{
    G.X.support=()=>({damage:0,healing:0,stun:false,guard:1,thorns:b.enemy*2,reflect:0,notes:[]});
    const ev=G.beat(s,()=>.99);
    assert.equal(ev.reflected,true);assert.equal(G.pendingResult(b),'win');
    assert.equal(b.ward,undefined);
    const t=reload(s);G.advance(t,t.clock+3*G.turnMs,()=>.5,{offline:true});
    assert.equal(t.kills,1);assert.equal(t.clears[1],6);
  }finally{G.X.support=original}
});
