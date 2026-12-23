'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {G,role,key,ui}=require('./game-ui.cjs'),B=G.Bonds;
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const read=name=>fs.readFileSync(path.join(base,name),'utf8');
const env={window:{}};
vm.runInNewContext(read('whispers.js'),env);
const lines=env.window.YunWhispers;
function visit(ids=[],friend){
  const s=role(80);s.romanceTarget='any';
  for(const id of [...ids,...(friend===undefined?[]:[friend])]){
    const scene=B.meetingFor(id);if(scene)s.clears[scene.zone]=1;
    assert.ok(B.meet(s,id));
    Object.assign(s.bonds.people[id],{chapter:8,points:850,ending:1});
    if(id===friend)continue;
    if(!s.bonds.gifts[5])assert.ok(B.craft(s,5));
    for(const step of id===B.bambooId?[2]:[0,1,2])assert.ok(B.vow(s,id,step));
  }
  const t=ui({[key]:JSON.stringify(s)});
  t.click('#nav-bonds');
  const dialog=t.document.getElementById('popup'),sheet=t.document.getElementById('sheet');
  return {...t,dialog,sheet,shows:text=>dialog.open&&dialog.textContent.includes(text)};
}
test('枕边私语只在选读时加载，21 位成年道侣各有三段独立私语、六个不同后续',()=>{
  const page=read('index.html'),seen=new Set();
  assert.ok(page.indexOf('whispers.js?')>=0&&page.indexOf('whispers.js?')<page.indexOf(process.env.GAME_DIST?'pack/client-':'friends.js?'));
  assert.ok(!read('settlement.worker.js').includes('YunWhispers'));
  assert.equal(Object.keys(lines).length,B.roster.length);
  for(const {name,age} of B.roster){
    assert.ok(age>=18);
    assert.equal(lines[name].length,3,name);
    for(const scene of lines[name]){
      assert.equal(scene.length,6);
      for(const [j,v] of scene.entries()){
        assert.ok(v.trim()&&!seen.has(v),name+' '+v);
        if(j%2)assert.ok(v.length>=35,name);
        assert.ok(!/[<>|]/.test(v));
        assert.equal((v.match(/「/g)||[]).length,(v.match(/」/g)||[]).length);
        seen.add(v);
      }
    }
  }
});
test('每段可重读或直接离开，全部一百二十六个回应分别显示对应后续且存档不变',()=>{
  for(const {id,name} of B.roster){
    const {click,state,shows,dialog}=visit([id]);
    click('profile',id);
    const before=state();
    click('whispers',id);
    for(const [k,scene] of lines[name].entries()){
      const n=id*3+k;
      assert.ok(shows(name+' · 枕边私语')&&shows(scene[0])&&!shows(scene[1]),name);
      assert.equal(dialog.querySelectorAll('[data-a="y-whisper"]').length,3);
      click('whisper',n);
      for(const j of [0,1]){
        assert.ok(shows(scene[1])&&shows(scene[2])&&shows(scene[4]));
        assert.ok(!shows(scene[3])&&!shows(scene[5]));
        click('whisperReply',2*n+j);
        assert.ok(shows(scene[2+2*j])&&shows(scene[3+2*j])&&!shows(scene[5-2*j]),name+' '+k+' '+j);
        if(!j)click('whisper',n);
      }
      click('whispers',id);
    }
    click('whisper',id*3);click('close');
    assert.ok(!dialog.open);assert.deepEqual(state(),before);
  }
});
test('约会、传音和道侣交谈后可主动进入对应私语，原有次数、花笺与好感只结算一次',()=>{
  const id=17,{click,state,shows,dialog}=visit([id]);
  click('profile',id);
  for(const [k,action] of [8,10,0].entries()){
    click('daily',action);
    if(action===8)click('travel',80);
    if(action===0)click('ask',5);
    const scene=lines[B.roster[id].name][k],before=state(),n=id*3+k;
    assert.ok(shows(scene[0])&&!shows(scene[1]));
    assert.ok(dialog.querySelector('[data-a="y-whisper"][data-id="'+n+'"]'));
    click('whisper',n);assert.ok(shows(scene[1]));
    click('whisperReply',n*2);click('whisper',n);click('whisperReply',n*2+1);click('close');
    assert.deepEqual(state(),before);
  }
  assert.equal(state().bonds.partners[0].petals,1);
});
test('仙府与人物档案各自选中正确道侣，知己和已解缘者看不到入口，旧按钮也不能越过关系检查',()=>{
  const {click,sheet,state,shows,dialog}=visit([0,19],2);
  const link='[data-a="y-whispers"]';
  click('profile',2);assert.equal(sheet.querySelector(link),null);
  click('daily',8);click('travel',80);
  assert.ok(!dialog.querySelector('.yNightLink'));click('close');
  click('page');click('profile',0);click('whispers',0);
  assert.ok(shows('沈清霜 · 枕边私语'));click('close');
  assert.equal(state().bonds.partner,19);
  click('page',2);click('whispers',19);assert.ok(shows('林凡 · 枕边私语'));click('close');
  click('partner',0);click('whispers',0);click('whisper',0);
  const stale=dialog.querySelector('[data-a="y-whisperReply"]').cloneNode(true);
  click('close');click('separate',0);click('confirmSeparate',0);
  assert.equal(state().bonds.partner,19);
  assert.ok(state().bonds.people[0].ending&2);
  click('page');click('profile',0);assert.equal(sheet.querySelector(link),null);
  sheet.append(stale);click('#sheet [data-a="y-whisperReply"]');
  assert.ok(!dialog.open);
});
test('进入仙府无需私语卷册，点开才取，失败可以重试，合卷后迟到响应不会弹窗',async()=>{
  const s=role(80);s.romanceTarget='any';
  assert.ok(B.meet(s,0));Object.assign(s.bonds.people[0],{chapter:8,points:850,ending:1});
  for(const step of [0,1,2])assert.ok(B.vow(s,0,step));
  const requests=[],flush=()=>new Promise(resolve=>setImmediate(resolve));
  const p=ui({[key]:JSON.stringify(s)},undefined,0,null,(file,url)=>{requests.push(url);return requests.length>1});
  const popup=p.document.getElementById('popup');
  p.click('#nav-bonds');p.click('page',2);await flush();
  assert.deepEqual(requests,[]);p.click('whispers',0);await flush();
  assert.match(popup.textContent,/重新载入/);
  p.click('whispers',0);p.click('#popup .cross');await flush();assert.ok(!popup.open);
  p.click('whispers',0);assert.ok(popup.querySelector('.yNightList'));
  assert.equal(requests.length,2);assert.equal(requests[1],requests[0]);
  assert.match(requests[0],process.env.GAME_DIST?/^pack\/whispers-\w+\/0\.js$/:/^whispers\.js$/);
});
