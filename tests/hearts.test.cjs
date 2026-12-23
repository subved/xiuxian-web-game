'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {G,role,key,ui}=require('./game-ui.cjs'),B=G.Bonds;
const root=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const books={};
for(const file of ['hearts','chambers']){
  vm.runInNewContext(readFileSync(path.join(root,file+'.js'),'utf8'),{window:books});
}
const sheet=p=>p.document.getElementById('sheet'),pop=p=>p.document.getElementById('popup');
const close=p=>p.click('#popup .cross'),settings=p=>p.click('#app [data-a=settings]');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function ready(i,{same=false,on=false,married=false,points=850,chapter=8}={}){
  const s=role(80);s.xp=0;
  G.chooseRole(s,B.roster[i].female===same?'female':'male');
  const meeting=B.meetingFor(i);if(meeting)s.clears[meeting.zone]=1;
  assert.ok(B.meet(s,i));
  Object.assign(s.bonds.people[i],{points,chapter,ending:chapter===8?1:0,side:chapter>=4?7:0,travels:3});
  if(married){
    s.romanceTarget='any';
    for(const step of i===B.bambooId?[2]:[0,1,2])assert.ok(B.vow(s,i,step));
  }
  s.romanceTarget=on?'any':'opposite';
  return s;
}
function visit(s,i,fetchStory,write){
  const p=ui({[key]:JSON.stringify(s)},write,0,null,fetchStory);
  p.click('#nav-bonds');p.click('profile',i);p.click('tab',1);
  return p;
}
function toggle(p){
  settings(p);p.click('#popup [data-a=romanceTarget][data-id='+(p.state().romanceTarget==='any'?'opposite':'any')+']');close(p);
}
function switchTo(p,sex){
  settings(p);p.click('#popup [data-a=roles]');
  p.click('#popup [data-a=pickRole][data-id='+sex+']');p.click('#popup [data-a=confirmRole]');
}
function available(p){
  return [...sheet(p).querySelectorAll('.yHearts button')].filter(b=>!b.disabled).map(b=>Number(b.dataset.id)%5);
}
function forceRead(p,id){
  const other=sheet(p).querySelector('[data-a=y-read]');
  other.disabled=false;other.dataset.a='y-heart';other.dataset.id=String(id);
  p.click('heart',id);
}
test('恋爱剧情收录 21 位成年道友的 105 篇独立场景和 210 种不同回应',()=>{
  const names=B.roster.map(r=>r.name),intros=new Set(),options=new Set(),answers=new Set();
  assert.equal(names.length,21);
  for(const volume of [books.YunHearts,books.YunChambers])assert.deepEqual(Object.keys(volume),names);
  for(const r of B.roster){
    assert.ok(r.age>=18);
    const v=books.YunHearts[r.name];
    assert.equal(v.length,4);
    for(const scene of [...v,books.YunChambers[r.name]]){
      assert.equal(scene.length,5);
      assert.ok(scene.every(t=>typeof t==='string'&&t.trim()&&!/[<>&]/.test(t)),r.name);
      assert.ok(scene[0].split('|').length>=2);
      intros.add(scene[0]);
      for(const j of [1,3]){
        assert.ok(!scene[j].includes('|'));options.add(scene[j]);answers.add(scene[j+1]);
      }
    }
  }
  assert.deepEqual([intros.size,options.size,answers.size],[105,210,210]);
});
test('选择异性时，21 位同性道侣旧档全部隐藏栏目且不能直接打开，切换不抹去关系',()=>{
  for(const {id:i,name} of B.roster){
    const s=ready(i,{same:true,married:true}),p=visit(s,i);
    const checkHidden=()=>{
      assert.doesNotMatch(sheet(p).textContent,/恋爱剧情|私房|热恋|心动 · |试探 · |表白 · /,name);
      assert.equal(sheet(p).querySelector('.yHearts,[data-a^="y-heart"]'),null);
      assert.ok(sheet(p).textContent.includes('支线委托')&&sheet(p).textContent.includes('隐事'));
      for(const k of [0,2,4]){forceRead(p,i*5+k);assert.ok(!pop(p).open)}
    };
    checkHidden();toggle(p);assert.deepEqual(available(p),[0,1,2,3,4],name);
    p.click('heart',i*5+4);p.click('heartEnter',i*5+4);close(p);
    assert.ok(!pop(p).querySelector('.yHeartScene'));
    toggle(p);checkHidden();
    assert.deepEqual(p.state().bonds.partners,s.bonds.partners);
  }
});
test('异性默认可读，同性在任意档可读。逐篇点选两个分支，重读不改存档、不再表白',()=>{
  for(const {id:i,name} of B.roster){
    let writes=0;
    const same=i%2===1;
    const p=visit(ready(i,{same,on:same,married:true}),i,undefined,k=>{if(k===key)writes++;return true});
    const before=p.state(),old=writes;
    assert.deepEqual([...sheet(p).querySelectorAll('.yHead h4')].map(h=>h.textContent).slice(-3),['支线委托','隐事','恋爱剧情']);
    assert.deepEqual(available(p),[0,1,2,3,4],name);
    const scenes=[...books.YunHearts[name],books.YunChambers[name]];
    for(const [k,scene] of scenes.entries()){
      const code=i*5+k;
      p.click('heart',code);
      if(k===4){
        assert.match(pop(p).textContent,/年满 18 岁/);
        assert.ok(!pop(p).textContent.includes(scene[0].split('|')[0]));
        p.click('heartEnter',code);
      }
      assert.ok(pop(p).textContent.includes(scene[0].replaceAll('|','')),name);
      for(const c of [0,1]){
        const reply=code*2+c;
        assert.equal(pop(p).querySelector('[data-a=y-heartChoice][data-id="'+reply+'"]').textContent,scene[1+c*2]);
        p.click('heartChoice',reply);
        assert.ok(pop(p).textContent.includes(scene[2+c*2].replaceAll('|','')),name);
        if(!c)p.click('heartAgain',code);
      }
      close(p);
    }
    assert.deepEqual(p.state(),before);assert.equal(writes,old);
  }
});
test('心动、试探、正式表白按好感和传记解锁，未到门槛不能绕过',()=>{
  for(const [points,chapter,total] of [[199,0,0],[200,0,1],[499,2,1],[500,2,2],[699,7,2],[700,6,2],[700,7,3]]){
    const p=visit(ready(0,{points,chapter}),0);
    assert.deepEqual(available(p),[0,1,2].slice(0,total));
    forceRead(p,total);assert.ok(!pop(p).open);
  }
});
test('20 位常规角色可暂不表白，确认后同步结缘页，仅写入一次，热恋后不越过结缘',()=>{
  for(const {id:i,name} of B.roster.filter(r=>r.id!==B.bambooId)){
    const p=visit(ready(i,{points:700,chapter:7}),i);
    const before=p.state(),code=i*5+2,branch=i%2;
    p.click('heart',code);assert.match(pop(p).textContent,/任选一句即向/);
    p.click('close');assert.deepEqual(p.state(),before,name);
    p.click('heart',code);p.click('heartConfess',code*2+branch);
    before.bonds.people[i].confess=true;
    assert.deepEqual(p.state(),before,name);
    assert.deepEqual(available(p),[0,1,2,3]);
    assert.ok(pop(p).textContent.includes(books.YunHearts[name][2][2+branch*2]));
    p.click('heartAgain',code);p.click('heartChoice',code*2+1-branch);
    p.click('heart',code+1);p.click('heartChoice',(code+1)*2);
    assert.equal(pop(p).querySelector('[data-a=y-heart]'),null);
    p.click('tab',3);assert.match(sheet(p).textContent,/已表白/);
    assert.deepEqual(p.state(),before);
  }
});
test('青竹林初遇后可在第三段回应，另行确认收铃，保留八章传记与白玉簪',()=>{
  const i=B.bambooId,code=i*5+2,s=ready(i,{points:800,chapter:0});
  const p=visit(s,i),before=p.state();
  assert.deepEqual(available(p),[0,1,2]);
  p.click('heart',code);assert.match(pop(p).textContent,/另行确认/);
  p.click('heartChoice',code*2);assert.deepEqual(p.state(),before);
  p.click('bambooAsk',i);close(p);assert.deepEqual(p.state().bonds,before.bonds);
  p.click('heart',code);p.click('heartChoice',code*2+1);p.click('bambooAsk',i);p.click('bambooYes',i);
  assert.equal(B.activePartner(p.state(),i).id,i);
  assert.equal(p.state().bonds.people[i].chapter,0);
  assert.deepEqual(p.state().bonds.gifts,before.bonds.gifts);
  close(p);p.click('profile',i);p.click('tab',1);assert.deepEqual(available(p),[0,1,2,3,4]);
});
test('切换主角性别即时隐藏或恢复，解除关系后热恋和私房篇重新上锁',()=>{
  const i=0,p=visit(ready(i,{married:true}),i);
  assert.deepEqual(available(p),[0,1,2,3,4]);
  switchTo(p,'female');assert.deepEqual(available(p),[]);
  switchTo(p,'male');assert.deepEqual(available(p),[0,1,2,3,4]);
  p.click('page',2);p.click('separate',i);p.click('confirmSeparate',i);
  assert.equal(B.activePartner(p.state(),i),undefined);
  p.click('page',0);p.click('profile',i);p.click('tab',1);
  assert.deepEqual(available(p),[0,1,2]);
  forceRead(p,4);assert.ok(!pop(p).open);
});
test('按需加载。进入仙缘不预取，连读也须确认成年，取消和再次阅读都不跳过确认',async()=>{
  const requests=[],p=visit(ready(0,{married:true}),0,file=>{requests.push(file);return true});
  await flush();assert.deepEqual(requests,['chronicles.js']);
  p.click('heart',0);await flush();
  assert.deepEqual(requests,['chronicles.js','hearts.js']);
  for(let k=0;k<4;k++){p.click('heartChoice',k*2);p.click('heart',k+1)}
  await flush();assert.equal(requests.length,2);
  assert.match(pop(p).textContent,/暂不阅读/);p.click('close');
  assert.equal(pop(p).open,false);
  p.click('heart',4);assert.match(pop(p).textContent,/我已成年/);
  p.click('heartEnter',4);assert.match(pop(p).textContent,/正在取回/);
  await flush();assert.deepEqual(requests,['chronicles.js','hearts.js','chambers.js']);
  const start=books.YunChambers.沈清霜[0].split('|')[0];
  assert.ok(pop(p).textContent.includes(start));close(p);
  assert.ok(!pop(p).textContent.includes(start));
  p.click('heart',4);assert.match(pop(p).textContent,/我已成年/);
  assert.ok(!pop(p).textContent.includes(start));p.click('heartEnter',4);
  await flush();assert.ok(pop(p).textContent.includes(start));assert.equal(requests.length,3);
});
test('卷册请求失败可重试，网络延迟期间关闭弹窗或更换设置不会重新弹出剧情',async()=>{
  const requests=[],p=visit(ready(0,{same:true,on:true,married:true}),0,file=>{
    const retry=requests.includes(file);requests.push(file);
    return !['hearts.js','chambers.js'].includes(file)||retry;
  });
  await flush();p.click('heart',1);await flush();
  assert.match(pop(p).textContent,/重新载入/);
  p.click('heart',1);close(p);await flush();assert.equal(pop(p).open,false);
  p.click('heart',1);assert.ok(pop(p).querySelector('[data-a=y-heartChoice]'));close(p);
  p.click('heart',4);p.click('heartEnter',4);await flush();assert.match(pop(p).textContent,/重新载入/);
  p.click('heart',4);assert.match(pop(p).textContent,/我已成年/);p.click('heartEnter',4);close(p);
  toggle(p);await flush();
  assert.ok(!pop(p).open);assert.deepEqual(available(p),[]);
  assert.deepEqual(requests.slice(1),['hearts.js','hearts.js','chambers.js','chambers.js']);
  toggle(p);p.click('heart',4);assert.match(pop(p).textContent,/我已成年/);
});
test('正文分卷直达。未结缘或被开关限制时，旧入口不会发起正文请求',async()=>{
  for(const blocked of [{married:false},{same:true,married:true}]){
    const requests=[],p=visit(ready(0,blocked),0,file=>{requests.push(file);return true});
    await flush();forceRead(p,4);await flush();assert.ok(!pop(p).open);
    assert.deepEqual(requests,['chronicles.js']);
  }
  const requests=[],p=visit(ready(0,{married:true}),0,file=>{requests.push(file);return true});
  await flush();p.click('heart',4);p.click('heartEnter',4);await flush();
  assert.deepEqual(requests,['chronicles.js','chambers.js']);
  assert.ok(pop(p).querySelector('[data-a=y-heartChoice]'));
});
