'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {G,role,key,ui}=require('./game-ui.cjs');
const Q=G.X.quarry,C=require(path.join(process.env.GAME_DIST||path.join(__dirname,'..'),'stone-collection.js')).YunStoneCollection;
const player=()=>Object.assign(role(72),{stones:3000000});
const reload=s=>G.restore(G.packSave(JSON.stringify(s)));
function sample(s,k=2,row=2,core=.99,mode=2){
  const before=Q.table(s,k);
  if(before.checked<0)assert.equal(Q.inspect(s,0),'');
  const t=Q.table(s,k),i=t.slots.findIndex(x=>x.role===0||x.role===2);
  const slot=i<0?t.checked:i;
  const pos=t.slots[slot].weights.slice(0,row).reduce((a,x)=>a+x,0);
  const rolls=[(pos+.1)/100,core];
  assert.equal(Q.buy(s,k,0,Q.quote(s,k,0,slot),()=>rolls.shift()),'');
  assert.equal(s.paths.quarry.pending.row,row);
  assert.equal(Q.finish(s,s.paths.quarry.count,mode),'');
  assert.ok(Q.valid(s));
}
test('九幅异象均可收录，切空、出售也能留图，回放保留各自的历史最高倍率',()=>{
  let s=player();
  for(let i=0;i<9;i++)sample(s,Math.floor(i/3),i%3,.99,i===0?0:2);
  const album=s.paths.quarry.collection;
  assert.ok(album.views.every(Boolean));assert.equal(album.views[8].rate,0);
  assert.equal(album.views[0].mode,0);assert.equal(album.layouts,63);
  sample(s,2,2,0);sample(s);
  s=reload(s);assert.equal(s.paths.quarry.collection.views[8].rate,3000);
  assert.equal(s.paths.quarry.recent[0].hit,false);
  assert.ok(C.titles[4][2](s));assert.ok(C.titles[5][2](s));
  for(const field of [{display:4},{owned:32},{picture:3},{solved:1},{known:11},{layouts:64},{views:[]}]){
    const copy=structuredClone(s);Object.assign(copy.paths.quarry.collection,field);
    assert.throws(()=>reload(copy),/赌石坊/);
  }
  const invalid=structuredClone(s);invalid.paths.quarry.collection.views[0].rate=3000;
  assert.throws(()=>reload(invalid),/赌石坊/);
});
test('五项工费总计 88 万，分别只付一次，切换作品不扣费、不改变战力，写档失败回滚',()=>{
  let s=player();sample(s,1,0);sample(s);
  const before=structuredClone(s),stats=G.displayStats(s);
  assert.ok(C.arrange(s,3,3,true,()=>false));assert.deepEqual(s,before);
  assert.ok(C.arrange(s,0,0,true));assert.ok(C.arrange(s,-1,8,true));assert.ok(C.arrange(s,0,8,false));
  assert.deepEqual(s,before);
  for(let i=0;i<5;i++){
    assert.equal(C.arrange(s,i,8,true),'');s=reload(s);
    assert.ok(C.arrange(s,i,3,true));
    if(i===2){assert.ok(C.arrange(s,i,8,false));continue}
    assert.equal(s.paths.quarry.collection.display,i);
    assert.equal(C.arrange(s,i,3,false),'');
    assert.equal(s.paths.quarry.collection.picture,3);
    assert.equal(C.arrange(s,i,3,false),'');
    assert.equal(s.paths.quarry.collection.display,-1);
  }
  assert.equal(before.stones-s.stones,880000);assert.deepEqual(G.displayStats(s),stats);
  assert.equal(before.paths.quarry.paid,s.paths.quarry.paid);
  const poor=before;poor.stones=29999;assert.ok(C.arrange(poor,0,8,true));assert.equal(poor.stones,29999);
});
test('鉴定可解锁正式称号，独立于取芯成败，收录前后可保存与佩戴',()=>{
  let s=player();
  while(Q.table(s,0).tool!==0)s.clock+=86400000;
  const t=Q.table(s,0),slot=t.slots.findIndex(x=>x.odds.every(q=>q>0));
  assert.ok(slot>=0);assert.equal(Q.inspect(s,slot),'');
  s=reload(s);assert.ok(C.titles[0][2](s));assert.ok(C.titles[2][2](s));assert.ok(C.titles[3][2](s));
  for(let k=0;k<120&&!C.titles[1][2](s);k++)sample(s,1,0);
  assert.ok(C.titles[1][2](s));assert.equal(s.paths.quarry.paid,0);
  for(const [name] of C.titles.slice(0,4)){
    const i=G.X.names.findIndex(t=>t[0]===name);assert.ok(i>10);
    assert.equal(G.X.dress(s,'title',i),'');s=reload(s);
    assert.equal(s.collection.title,i);
  }
});
test('雅藏预览、取消、制作、家园陈列、佩戴、回放、重播与重新载入',()=>{
  const s=player();sample(s,2,2,0);
  const storage={[key]:JSON.stringify(s)},p=ui(storage);
  p.click('#nav-journey');p.click('#sheet .marketEntry');p.click('#sheet .stoneDoor');
  const click=(k,i)=>p.click('#popup [data-a=jade-'+k+']'+(i===undefined?'':'[data-id="'+i+'"]'));
  p.click('#stoneShop [data-a=jade-Open]');
  click('Titles');click('Title',0);click('Back');assert.equal(p.state().collection.title,11);
  click('Ask',4);click('Back');assert.equal(p.state().stones,s.stones);
  click('Ask',4);click('Buy',4);assert.equal(p.state().stones,s.stones-500000);
  assert.ok(p.document.querySelector('#stoneHall .jxScroll'));
  click('Ask',2);click('Buy',2);const after=p.state();
  assert.equal(after.stones,s.stones-600000);click('Play');click('Play');click('Back');
  assert.deepEqual(p.state(),after);
  assert.ok(ui(storage).document.querySelector('#stoneHall .jxScroll'));
  click('Show',4);assert.equal(p.document.querySelector('#stoneHall'),null);
  assert.equal(p.state().stones,after.stones);
});
test('全 21 位随行道友可传音，鉴石线索只读且不泄露待结算收益',()=>{
  const table=Q.table(player(),0),s=role(80);s.clears.fill(1);
  for(const {id,name} of G.Bonds.roster){
    if(!s.bonds?.people[id])assert.ok(G.Bonds.meet(s,id));
    delete s.bonds.people[id].arrival;
    (s.duo??={}).follower=id;
    const copy=structuredClone(s);
    assert.match(C.guest({s,G,table}),new RegExp(name+' · 传音'));
    assert.equal(C.guest({s,G,p:{hit:true}}),C.guest({s,G,p:{hit:false}}));
    assert.deepEqual(s,copy);
  }
});
