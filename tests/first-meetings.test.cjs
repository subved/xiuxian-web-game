'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {G,key,ui,role}=require('./game-ui.cjs');
const B=G.Bonds,slot=s=>({[key]:JSON.stringify(s)}),reload=s=>G.restore(JSON.stringify(s));
const scenarios=[
  [1,14,'慕容雪',120,'冰中寄梅'],[3,11,'宁无心',200,'一灯过桥'],
  [5,13,'云梦瑶',240,'请替我记住'],[6,18,'敖玄',300,'泽底听潮'],
  [7,17,'司命',260,'星盘少一人'],[8,10,'白九璃',350,'第九盏灯']
];
const popup=p=>p.document.getElementById('popup');
const sheet=p=>p.document.getElementById('sheet');
const go=(p,action,id,where='#sheet')=>p.click(where+' [data-a="'+action+'"][data-id="'+id+'"]');
const wait=()=>new Promise(resolve=>setImmediate(resolve));
function ready(z,lv=80){
  const s=role(lv);s.clears.fill(1,0,z);
  B.catchUpMeetings(s);delete s.bonds.bambooPending;
  for(const p of s.bonds.people)if(p)delete p.arrival;
  s.repeat=false;return s;
}
function finishLine(s,z,tier=0){
  assert.equal(G.start(s,z,tier),'');
  s.run.w=G.zones[z].mobs.length-1;s.run.enemy=1;
  // A last-hit fixture starts after any opening ward has already been broken.
  if(tier===3)s.run.round=s.run.turn=2;
  return s;
}
test('云游六人以秘境战绩取代境界门槛，名录、档案、路线与玩法说明指向同一场初遇',()=>{
  assert.deepEqual(B.firstMeetings.filter(m=>m.id!==B.bambooId).map(m=>[m.zone,m.id,B.roster[m.id].name,m.points,m.title]),scenarios);
  const high=role(80);
  for(const [z,id,name,points,title] of scenarios){
    assert.equal(B.meet(high,id),false);
    assert.equal(B.canMeet(high,id),false);
    const p=ui(slot(high));p.click('#nav-bonds');p.click('filter',3);
    const card=sheet(p).querySelector('.yPerson[data-id="'+id+'"]');
    assert.ok(card.classList.contains('locked'));assert.ok(card.textContent.includes('首通'+G.zones[z].name));
    p.click('profile',id);
    assert.ok(!sheet(p).querySelector('[data-a=y-meet]'));
    assert.ok(sheet(p).textContent.includes(title));
    go(p,'zone',z);assert.ok(popup(p).textContent.includes('首通结识 · '+name));
    assert.ok(popup(p).textContent.includes('初始好感 '+points));
    p.click('#popup .cross');p.click('#sheet .panelHelp');
    assert.ok(popup(p).textContent.includes(G.zones[z].name+'·'+name+'（'+points+'）'));
    assert.equal(p.state().bonds.people[id],null);
  }
  for(const r of B.roster.filter(r=>!B.meetingFor(r.id))){
    assert.ok(B.meet(role(r.lv),r.id),r.name);
    if(r.lv>0)assert.equal(B.meet(role(r.lv-1),r.id),false);
  }
});
test('各境最低开放等级即可初遇，查看路线、撤离和落败不授予，四档通关共用一次初遇',()=>{
  for(const [z,id,name,points] of scenarios){
    const s=ready(z,G.zones[z].lv),b=s.bonds;
    B.meet(s,0);const chosen=b.chosen,mail=b.mail.length;
    const preview=ui(slot(s));preview.click('#nav-zones');go(preview,'chapter',z<6?0:1);
    const before=preview.state();go(preview,'zone',z);
    assert.ok(popup(preview).textContent.includes(name));assert.deepEqual(preview.state(),before);
    for(const status of ['leave','loss']){
      finishLine(s,z);G.finish(s,status);assert.equal(s.clears[z],0);assert.equal(b.people[id],null);
    }
    for(const tier of [0,0,1,2,3]){
      finishLine(s,z,tier);G.beat(s,()=>.58);
      assert.equal(s.result?.status,'win',G.zones[z].name+' '+G.tiers[tier].name);
      const p=b.people[id];assert.ok(p,name);
      if(s.clears[z]===1)assert.ok(s.logs.some(entry=>entry.text.includes('初遇'+name)));
      assert.equal(p.points,points);assert.equal(p.chapter,0);assert.equal(p.arrival,B.pendingArrival);
      assert.equal(b.mail.length,mail+1);assert.equal(b.chosen,chosen);
      assert.equal(B.vow(s,id,2),false);assert.equal(B.meetOnClear(s,z),false);
      assert.deepEqual(reload(s).bonds,b);
    }
    assert.equal(s.clears[z],5);assert.equal(s.paths.depths[z],3);
  }
});
test('六段初遇和十二条回应可完整阅读，重读不改传记、好感、日常或背包',()=>{
  const endings=new Set();
  for(const [z,id,name,points,title] of scenarios){
    const s=finishLine(ready(z),z),store=slot(s),p=ui(store);
    p.step(500);const pop=popup(p);assert.ok(pop.open);
    assert.ok(pop.textContent.includes(title));assert.ok(pop.textContent.includes(name));
    assert.ok(pop.textContent.includes('初始好感 '+points));
    assert.ok(pop.querySelector('.yProse').textContent.length>=180);
    assert.equal(pop.querySelectorAll('[data-a=y-introReply]').length,2);
    const prior=p.state();
    assert.equal(prior.bonds.people[id].arrival,undefined);
    for(const k of [0,1]){
      p.click('introReply',id*2+k);
      const text=pop.querySelector('.yProse').textContent;
      assert.ok(text.length>40&&!endings.has(text),name);endings.add(text);
      assert.deepEqual(p.state(),prior);
      if(!k)p.click('intro',id);
    }
    p.click('introBook',id);
    assert.ok(sheet(p).textContent.includes(B.roster[id].book));
    assert.equal(p.state().bonds.people[id].chapter,0);
    p.click('tab',0);const saved=p.state();p.click('intro',id);
    assert.ok(pop.textContent.includes(title));assert.deepEqual(p.state(),saved);
    p.click('close');p.step(1);assert.ok(!pop.open);
    const restored=ui(store);restored.step(1);assert.ok(!popup(restored).open);
    assert.equal(restored.state().bonds.people[id].points,points);
  }
  assert.equal(endings.size,12);
});
test('离线连战先看收益，重载不遗失待阅初遇，打开战报入口或合卷等待均不二次触发',()=>{
  for(const shortcut of [true,false]){
    const s=finishLine(ready(1),1);s.repeat=true;
    const store=slot(s),p=ui(store,undefined,120000);
    const pop=popup(p);assert.equal(pop.dataset.page,'offline');
    assert.ok(pop.textContent.includes('初遇慕容雪'));
    assert.ok(p.state().clears[1]>1);assert.equal(p.state().bonds.people[14].arrival,B.pendingArrival);
    if(shortcut)p.click('intro',14);else{p.click('#popup .cross');p.step(1)}
    assert.ok(pop.textContent.includes('冰中寄梅'));
    const count=p.state().clears[1];
    p.click('#popup .cross');p.step(40000);assert.ok(p.state().clears[1]>count);
    assert.ok(!pop.open);assert.equal(p.state().bonds.people[14].points,120);
    assert.equal(p.state().bonds.mail.filter(m=>m.from===14).length,1);
  }
  const s=finishLine(ready(3),3),store=slot(s),p=ui(store,undefined,120000);
  assert.equal(popup(p).dataset.page,'offline');
  const q=ui(store);assert.ok(popup(q).textContent.includes('一灯过桥'));
  assert.equal(q.state().bonds.people[11].arrival,undefined);
});
test('旧档补齐缺失的仙缘，已有道侣、队伍和信件不动，满信箱仍可逐篇阅读',()=>{
  const s=role(80);s.clears.fill(1);B.meet(s,B.bambooId);
  B.meet(s,18);const b=s.bonds;
  Object.assign(b.people[18],{chapter:8,points:870,confess:true,token:true,ending:1});
  assert.ok(B.vow(s,18,2));assert.ok(B.join(s,18));
  while(b.mail.length<40)B.letter(b,18,0,s.clock,1);
  const store=slot(s),p=ui(store),after=p.state().bonds;
  assert.ok(!popup(p).open);
  for(const key of ['chosen','partners','partner','party','mail','serial'])assert.deepEqual(after[key],b[key]);
  assert.deepEqual(after.people[18],b.people[18]);
  assert.deepEqual(ui(store).state().bonds,after);
  p.click('#nav-bonds');
  for(const [,id,,points,title] of scenarios.filter(([,i])=>i!==18)){
    assert.equal(p.state().bonds.people[id].points,points);
    assert.equal(p.state().bonds.people[id].arrival,B.archivedArrival);
    p.click('intro',id);assert.ok(popup(p).textContent.includes(title));p.click('close');p.step(1);
  }
  assert.ok(!sheet(p).textContent.includes('篇待阅'));
  assert.deepEqual(reload(p.state()).bonds.partners,b.partners);
});
test('旧版按境界结识的角色不会重新上锁，后来首通保留原好感和章节',()=>{
  const s=ready(1);s.clears[8]=1;assert.ok(B.meet(s,10));s.clears[8]=0;
  Object.assign(s.bonds.people[10],{points:71,chapter:2,acts:3});
  const p=ui(slot(reload(s)));p.click('#nav-bonds');p.click('profile',10);
  assert.ok(sheet(p).textContent.includes('71 / 1000'));assert.ok(!sheet(p).querySelector('[data-a=y-meet]'));
  const prior=structuredClone(s.bonds.people[10]);
  s.clears[7]=1;finishLine(s,8);G.beat(s,()=>.61);
  assert.deepEqual(s.bonds.people[10],prior);assert.equal(s.clears[8],1);
});
test('初遇只取传记卷册，转到相处页不取私语，首次打开仍显示初始好感',async()=>{
  const requests=[],s=finishLine(ready(1),1);
  const p=ui(slot(s),undefined,0,null,file=>{requests.push(file);return true});
  assert.deepEqual(requests,[]);p.step(500);await wait();
  assert.deepEqual(requests,['chronicles.js']);
  assert.ok(popup(p).textContent.includes('初始好感 120'));
  assert.ok(popup(p).textContent.includes('寒潭蟒'));
  assert.equal(p.state().bonds.people[14].arrival,undefined);
  p.click('profile',14);await wait();
  assert.ok(sheet(p).textContent.includes('重温初遇'));
  assert.deepEqual(requests,['chronicles.js']);
});
test('初遇卷册加载失败时保留解锁和待阅标记，重试不重复发信，迟到的卷册不覆盖其他弹窗',async()=>{
  let tries=0;
  const s=finishLine(ready(1),1),store=slot(s);
  const p=ui(store,undefined,0,null,name=>name!=='chronicles.js'||++tries>1);
  p.step(500);await wait();assert.ok(popup(p).textContent.includes('重新载入'));
  const before=p.state().bonds;
  assert.equal(before.people[14].arrival,B.archivedArrival);
  p.click('intro',14);await wait();assert.ok(popup(p).textContent.includes('寒潭蟒'));
  assert.equal(p.state().bonds.people[14].arrival,undefined);
  assert.deepEqual(p.state().bonds.mail,before.mail);
  const q=ui(slot(s),undefined,0,null,()=>true);
  q.step(500);q.click('#popup .cross');q.click('#app [data-a=settings]');await wait();
  assert.equal(popup(q).dataset.page,'settings');
  assert.equal(q.state().bonds.people[14].arrival,B.archivedArrival);
  q.click('#popup .cross');q.click('#nav-bonds');q.click('intro',14);
  assert.ok(popup(q).textContent.includes('寒潭蟒'));
});
test('初遇记录必须匹配角色和已通过秘境，保存时不写入剧情正文',()=>{
  const s=ready(1);B.meet(s,0);finishLine(s,1);G.beat(s,()=>.57);
  assert.ok(!JSON.stringify(s).includes('铜钥匙'));
  assert.deepEqual(reload(s).bonds,s.bonds);
  for(const mutate of [t=>t.bonds.people[0].arrival=1,t=>t.bonds.people[14].arrival=3,t=>t.clears[1]=0]){
    const t=structuredClone(s);mutate(t);assert.throws(()=>reload(t),/仙缘/);
  }
});
