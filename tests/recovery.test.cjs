'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');
const reload=s=>G.restore(JSON.stringify(s));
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
  const p=ui(store);assert.equal(p.state().lv,58);assert.equal(store[key+'.backup'],backup);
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
