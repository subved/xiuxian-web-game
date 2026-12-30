'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui}=require('./game-ui.cjs');
const A=G.Atlas,B=G.Bonds,{line,describe,home}=G.TravelStories;
function scene(id=20){
  const s=role(80);
  s.clears.fill(1);s.reduced=true;
  B.meet(s,id);A.handle(s,'join',id);
  assert.equal(G.start(s,0),'');
  return s;
}
function watch(s){
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-zones');p.click('#sheet [data-a=adventure]');
  return p;
}
const quote=p=>p.document.querySelector('#liveArena.speaking #battleWords')?.textContent;
test('21 位道友有独立短句，心愿地、普通入场、邀约、预警与胜利有别',()=>{
  for(const cue of ['invite','entry','alert','elite','low','hunt','win']){
    const lines=new Set();
    for(const {id} of B.roster){
      for(const {i:z} of G.zones){
        const words=line(id,cue,z);
        assert.ok(words&&words.length<=12,words);
        assert.doesNotMatch(words,/道侣|心上人|牵你的手|相思|抵挡|回复气血|恢复气血|加成|出战|我来帮你/);
      }
      assert.notEqual(line(id,'invite',0,true),line(id,'invite',0));
      assert.notEqual(line(id,'entry',home(id)),line(id,'entry',(home(id)+1)%10));
      lines.add(line(id,cue,home(id)));
    }
    assert.equal(lines.size,21,cue);
  }
  assert.equal(line(-1,'entry',0),'');
});
test('从历练邀请立即得到独有回应。仙缘与地图共用邀约，关闭同性恋爱后恢复好友措辞',()=>{
  const s=scene(0);A.handle(s,'join',0);
  s.romanceTarget='any';
  Object.assign(s.bonds.people[0],{chapter:8,points:965,confess:true,token:true,likes:1<<6});
  assert.ok(B.vow(s,0,2));
  const p=ui({[key]:JSON.stringify(s)});
  p.click('#nav-zones');p.click('duo',0);p.click('duo-follow',0);
  assert.ok(p.document.getElementById('toast').textContent.includes(line(0,'invite',0,true)));
  const copy=p.state(),run=structuredClone(copy.run);
  copy.romanceTarget='opposite';
  const notes=[],c={notify:msg=>notes.push(msg)};
  A.handle(copy,'join',0,c);A.handle(copy,'join',0,c);
  assert.match(notes[0],/已结束随行/);
  assert.ok(notes[1].includes(line(0,'invite',0)));
  assert.ok(!notes[1].includes(line(0,'invite',0,true)));
  assert.equal(copy.bonds.partners.length,1);
  assert.deepEqual(copy.run,run);
});
test('实况只在战况对应时提示，低血、精英和通关不修改主战或临时增加战斗角色',()=>{
  for(const cue of ['entry','elite','low','win']){
    const s=scene();
    if(cue==='low')s.run.hp=1;
    for(let i=0;i<100;i++){
      if(cue==='elite'&&(!G.elite(0,s.run.w)||s.run.between)||cue==='win'&&G.pendingResult(s.run)!=='win')
        G.beat(s,()=>.95);
      else break;
    }
    const before=G.restore(JSON.stringify(s)),p=watch(s);
    assert.equal(quote(p),line(20,cue,0));
    assert.equal(p.document.querySelectorAll('#liveArena .unit').length,2);
    assert.deepEqual(p.state().run,before.run);
    assert.deepEqual(p.state().duo,before.duo);
  }
});
test('跨标签重开不刷对白，首次随行发现稀有时有独立提示，不重播旧发现',()=>{
  const p=watch(scene());
  p.step(4000);assert.equal(quote(p),undefined);
  p.click('#nav-zones');p.click('#sheet [data-a=adventure]');
  assert.equal(quote(p),undefined);
  p.step(3350);assert.equal(quote(p),line(20,'hunt',0));
  p.step(3900);assert.equal(quote(p),undefined);
  const fresh=watch(p.state());
  assert.notEqual(quote(fresh),line(20,'hunt',0));
});
test('十境奇遇文案区分寻迹、实际战斗、胜负，低好感或仅发现入口时不声称已出战',()=>{
  for(const {i:z} of G.zones)for(const kind of ['surge','mutant','grotto','hunt','spring']){
    const e={id:20,z,kind,variant:0};
    const note=(serial,win)=>describe(Object.freeze({...e,serial,win}));
    const idle=note(0,true);
    assert.match(idle.text,/许青筠/);
    assert.doesNotMatch(idle.text,/击退|合力|闯过|得手/);
    if(kind==='spring')continue;
    const yes=note(1,true),no=note(1,false);
    assert.notEqual(yes.text,no.text);
    assert.notEqual(yes.text,idle.text);
    assert.match(no.text,/退|撤|返回/);
    assert.doesNotMatch(no.text,/击退|合力|闯过|得手/);
  }
});
