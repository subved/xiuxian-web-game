'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {G,key,role,ui}=require('./game-ui.cjs');
test('神藏 300 件只绘制当前页，浏览不写档，换装立即持久化',()=>{
  const s=role(80);
  for(let j=0;j<300;j++)s.vault.push(G.legend(s,6+j%4,()=>.5));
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
test('进入仙缘才请求两部卷册，失败只补失败的一份，不影响组队',async()=>{
  const s=role(52),requests=[];
  const p=ui({[key]:JSON.stringify(s)},undefined,0,null,name=>{
    requests.push(name);return name==='chronicles.js'||requests.length>2;
  });
  p.click('#nav-zones');assert.deepEqual(requests,[]);p.click('#nav-bonds');
  await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(requests,['chronicles.js','whispers.js']);
  p.click('page',4);assert.ok(p.document.querySelector('[data-a="y-prep"]'));
  p.click('retryBooks');await new Promise(resolve=>setImmediate(resolve));
  assert.deepEqual(requests,['chronicles.js','whispers.js','whispers.js']);
  assert.ok(!p.document.querySelector('[data-a="y-retryBooks"]'));
});
