'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');
test('神藏 300 件只绘制当前页，浏览不写档，换装立即持久化',()=>{
  const s=role(80);
  for(let j=0;j<300;j++)s.vault.push(G.makeRelic(s,6+j%4,j%4,()=>.5));
  let writes=0;
  const p=ui({[key]:JSON.stringify(s)},k=>{if(k===key)writes++;return true});
  const start=writes;
  p.click('#nav-bag');p.click('[data-a="filter"][data-id="4"]');
  const grid=()=>p.document.querySelectorAll('#sheet [data-a="detail"]');
  const ids=new Set();
  for(let i=0;i<10;i++){
    assert.equal(grid().length,30);
    for(const b of grid())ids.add(b.dataset.id);
    if(i<9)p.click('[data-a="bagPage"][data-id="'+(i+1)+'"]');
  }
  assert.equal(ids.size,300);assert.equal(writes,start);
  const first=grid()[0].dataset.id;
  p.click('[data-a="detail"][data-id="'+first+'"]');assert.equal(writes,start);
  p.click('[data-a="equip"]');assert.ok(writes>start);assert.ok(p.state().equip.some(g=>g?.id===+first));
});
test('回看传记不写入主档，阅读期间保留定时进度',()=>{
  const s=role(72);G.Bonds.meet(s,0);s.bonds.people[0].chapter=3;
  let writes=0;
  const p=ui({[key]:JSON.stringify(s)},k=>{if(k===key)writes++;return true});
  p.click('#nav-bonds');p.click('profile',0);p.click('tab',1);
  const old=writes;p.click('read',0);p.click('read',1);p.click('[data-a="close"]');
  assert.equal(writes,old);p.step(3100);assert.ok(writes>old);
});
const flush=()=>new Promise(resolve=>setImmediate(resolve));
test('名录、仙盟和首领不下载剧情，人物卷册失败只重试当前卷，浏览其他页不受影响',async()=>{
  const s=role(52),requests=[];
  G.Bonds.meet(s,0);
  const p=ui({[key]:JSON.stringify(s)},undefined,0,null,(name,file)=>{
    requests.push(file);return requests.length>1;
  });
  p.click('#nav-bonds');p.click('#nav-party');p.click('page',3);p.click('#sheet .partyBack');p.click('page',4);
  await flush();assert.deepEqual(requests,[]);
  p.click('#nav-bonds');p.click('profile',0);p.click('tab',1);
  await flush();assert.equal(requests.length,1);
  assert.ok(p.document.querySelector('[data-a="y-retryBooks"]'));
  p.click('#nav-party');p.click('page',4);assert.ok(p.document.querySelector('.yWorldActions [data-a="y-page"]'));
  assert.ok(!p.document.querySelector('[data-a="y-retryBooks"]'));
  p.click('#nav-bonds');p.click('profile',0);p.click('retryBooks');await flush();
  assert.deepEqual(requests,[requests[0],requests[0]]);
  assert.match(requests[0],process.env.GAME_DIST?/^pack\/tales-\w+\/0\.js$/:/^chronicles\.js$/);
  assert.ok(!p.document.querySelector('[data-a="y-retryBooks"]'));
});
test('人物卷册按人合并，连续切换人物不串档，传记未到时关闭不会再打开',async()=>{
  const s=role(52),requests=[];
  for(const i of [0,1]){G.Bonds.meet(s,i);s.bonds.people[i].chapter=3}
  const p=ui({[key]:JSON.stringify(s)},undefined,0,null,(name,file)=>{requests.push(file);return true});
  p.click('#nav-bonds');p.click('profile',0);p.click('tab',1);p.click('read',0);
  p.click('#popup .cross');p.click('page',0);p.click('profile',1);
  await flush();
  assert.equal(p.document.getElementById('popup').open,false);
  assert.ok(p.document.getElementById('sheet').textContent.includes(G.Bonds.roster[1].name));
  if(process.env.GAME_DIST){
    assert.equal(requests.length,2);assert.match(requests[0],/\/0\.js$/);assert.match(requests[1],/\/1\.js$/);
  }else assert.deepEqual(requests,['chronicles.js']);
  p.click('page',0);p.click('profile',0);p.click('tab',1);p.click('read',0);await flush();
  assert.ok(p.document.querySelector('#popup .yProse'));assert.equal(requests.length,process.env.GAME_DIST?2:1);
});
