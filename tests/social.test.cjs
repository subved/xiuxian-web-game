'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role,key,ui,completeRaid}=require('./game-ui.cjs'),B=G.Bonds;
const {readFileSync}=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const window={};
vm.runInNewContext(readFileSync(path.join(process.env.GAME_DIST||path.join(__dirname,'..'),'social.js'),'utf8'),{window});
const S=window.YunSocial,flush=()=>new Promise(r=>setImmediate(r));
const act=(p,name)=>p.click('[data-a="player-'+name+'"]');
const text=p=>p.document.getElementById('popup').textContent;
function team(n=4){
  const s=role(80);s.xp=0;
  for(const id of [0,2,5,7,8]){
    B.meet(s,id);Object.assign(s.bonds.people[id],{chapter:3,points:450,lv:78,skill:3});
    if(s.bonds.party.length<n)B.join(s,id);
  }
  return s;
}
test('阵码只收合法首领、席位、战术，拒绝超长、重复及附带数据',()=>{
  for(const v of ['Q1-7','Y1-0','Y1-8-01.9','Y1-0-02.1-02.2','Y1-1-21.1','Y1-1-01.1-02.2-03.1-04.4-05.5','Y1-1-00.1<script>',' ',null,22,'Y2-1-00.1','Y1-1-01.1'+' '.repeat(200)])assert.ok(!S.decode(B,v));
  assert.equal(S.decode(B,'y1-0-20.6').value,'Y1-0-20.6');
  assert.ok(S.decode(B,'Q1-8').seek);
});
test('八位首领、两人与五人来笺试阵隔离，不扣次数、不增奖励、战术原子采用',()=>{
  for(const boss of B.worldIds)for(const size of [1,4]){
    const s=team(size);B.setBossPlan(s,0,true);
    const before=JSON.stringify(s);
    const post='Y1-'+boss+(size===1?'-08.4':'-07.2-00.4-08.1-02.1');
    const p=S.probe(G,s,post);
    assert.equal(p.trial.team.length,size+1);assert.equal(p.trial.target,boss);assert.ok(p.trial.drill);
    assert.equal(JSON.stringify(s),before);
    assert.equal(S.adopt(G,s,p,()=>false),false);assert.equal(JSON.stringify(s),before);
    assert.ok(S.adopt(G,s,p,()=>true));
    assert.equal(S.encode(B,s,boss),post);assert.equal(S.encode(B,G.restore(JSON.stringify(s)),boss),post);
  }
});
test('只分享实际战报，进行中禁止试阵，改队、换号、未解锁与同伴不足不套用',()=>{
  const s=team();const code=S.encode(B,s,0);
  assert.ok(B.begin(G,s,0,0));
  assert.equal(S.encode(B,s,0,true),'');assert.throws(()=>S.probe(G,s,code));
  completeRaid(s);
  const m=s.bonds.raid;
  assert.equal(S.encode(B,s,0,true),code);
  const p=S.probe(G,s,code);
  assert.equal(s.bonds.raid,m);assert.equal(S.adopt(G,structuredClone(s),p,()=>true),false);
  B.plan(s,2,4);assert.equal(S.adopt(G,s,p,()=>true),false);
  assert.throws(()=>S.probe(G,s,'Y1-0-10.1'));assert.throws(()=>S.probe(G,role(1),code));
});
test('游客在组队页面导入阵码，比较、确认与恢复，不访问账号',()=>{
  const p=ui({[key]:JSON.stringify(team())});
  p.click('#nav-party');act(p,'open');act(p,'import');
  p.document.getElementById('plRaw').value='Y1-0-07.1-02.2';act(p,'parse');act(p,'test');
  assert.match(text(p),/本体伤害/);assert.deepEqual(p.state().bonds.party,[0,2,5,7]);
  act(p,'use');assert.deepEqual(p.state().bonds.party,[7,2]);assert.equal(p.state().bonds.strategy[2],2);
});
function fake(){
  const card={name:'青阳',lv:24,sect:0,sex:'female',open:true},owner={uid:'first',name:'账号一'};
  const row={members:['PAAABBBB','PHHHJJJJ'],stage:'ok',left:{card,post:'',tea:0,back:0,seq:0},right:{card,post:'Y1-0-07.1',tea:1,back:0,seq:1}};
  const api={
    async self(){return api.me},async list(){return [row]},
    async register(c){return api.me={code:'PAAABBBB',card:c}},
    async note(r,code,mine,kind,value){api.sent=[code,kind,value];return {...r,left:{...r.left,post:value}}}
  };
  const svc={api,reads:0,writes:0,watch(fn){svc.auth=fn;fn(null)},async login(){svc.auth(owner)},async logout(){svc.auth(null)},
    social:()=>api,async read(){svc.reads++;return null},async write(){svc.writes++;throw Error('意外写入')}};
  return svc;
}
test('好友登录、建档、奉茶、寄阵与跨账号退出均不读取云档，不绑定自动同步',async()=>{
  const svc=fake(),storage={[key]:JSON.stringify(team())},p=ui(storage,undefined,0,svc);
  p.click('#nav-party');act(p,'open');act(p,'connect');await flush();act(p,'login');await flush();
  assert.match(text(p),/确认我的名帖/);
  act(p,'register');await flush();assert.match(text(p),/PAAA/);
  p.click('[data-a="close"]');p.step(360001);
  act(p,'open');act(p,'reload');await flush();act(p,'visit');act(p,'backTea');await flush();
  assert.equal(svc.api.sent[1],'back');
  act(p,'send');act(p,'deliver');await flush();
  assert.match(svc.api.sent[2],/^Y1-/);
  svc.auth(null);await flush();assert.doesNotMatch(text(p),/青阳|PAAA/);
  assert.equal(svc.reads+svc.writes,0);assert.equal(storage[key+'.cloud.v1'],undefined);
});
test('退出后迟到的读取不回填前一个账号的名帖',async()=>{
  const svc=fake(),p=ui({[key]:JSON.stringify(team())},undefined,0,svc);
  let finish;svc.api.self=()=>new Promise(res=>{finish=res});
  p.click('#nav-party');act(p,'open');act(p,'connect');await flush();act(p,'login');await flush();
  svc.auth(null);
  finish({code:'PAAABBBB',card:{name:'旧玩家'}});await flush();
  assert.doesNotMatch(text(p),/旧玩家|PAAA/);assert.match(text(p),/Google 登录/);
});
test('求阵后登录可接着选收件人，原来暂停的云档不恢复同步',async()=>{
  const s=team(),svc=fake(),tag=key+'.cloud.v1';
  const paused={uid:'first',created:s.created,rev:3,auto:false};
  const storage={[key]:JSON.stringify(s),[tag]:JSON.stringify(paused)};
  svc.watch=fn=>{svc.auth=fn;fn({uid:'first',name:'账号一'})};
  const p=ui(storage,undefined,0,svc);
  p.click('#nav-party');act(p,'open');act(p,'seek');act(p,'connectDraft');await flush();
  act(p,'register');await flush();assert.match(text(p),/Q1-/);act(p,'choose');
  p.click('[data-a="close"]');p.step(370000);await flush();
  assert.deepEqual(JSON.parse(storage[tag]),paused);
  assert.equal(svc.reads+svc.writes,0);
});
