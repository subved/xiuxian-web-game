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
test('离线不可导入或分享阵码，登录后从万象好友试阵、比较与采用',async()=>{
  const svc=fake(),p=ui({[key]:JSON.stringify(team())},undefined,0,svc);
  p.click('#nav-journey');act(p,'open');await flush();
  assert.match(text(p),/离线/);
  assert.doesNotMatch(text(p),/导入阵码|分享布阵|连接好友/);
  assert.equal(svc.writes+svc.reads+svc.profiles,0);
  act(p,'login');await flush();act(p,'import');
  p.document.getElementById('plRaw').value='Y1-0-07.1-02.2';act(p,'parse');act(p,'test');
  assert.match(text(p),/本体伤害/);assert.deepEqual(p.state().bonds.party,[0,2,5,7]);
  act(p,'use');assert.deepEqual(p.state().bonds.party,[7,2]);assert.equal(p.state().bonds.strategy[2],2);
});
function fake(){
  const card={name:'青阳',lv:24,sect:0,sex:'female',open:true},owner={uid:'first',name:'账号一'};
  const row={members:['PAAABBBB','PHHHJJJJ'],stage:'ok',left:{card,post:'',tea:0,back:0,seq:0},right:{card,post:'Y1-0-07.1',tea:1,back:0,seq:1}};
  const api={
    async self(){svc.profiles++;return api.me},async list(){return [row]},
    async syncCard(){return 0},
    async register(c){return api.me={code:'PAAABBBB',card:c}},
    async note(r,code,mine,kind,value){api.sent=[code,kind,value];return {...r,left:{...r.left,post:value}}}
  };
  const svc={api,reads:0,writes:0,profiles:0,watch(fn){svc.auth=fn;fn(null)},async login(){svc.auth(owner)},async logout(){svc.auth(null)},
    social:()=>api,async read(){svc.reads++;return null},async write(id,base,payload){svc.writes++;return {revision:base+1,payload,history:[]}}};
  return svc;
}
test('从好友页登录自动建档与保存，可奉茶寄阵，退出后停止保存并隐藏好友',async()=>{
  const svc=fake(),storage={[key]:JSON.stringify(team())},p=ui(storage,undefined,0,svc);
  p.click('#nav-journey');act(p,'open');await flush();act(p,'login');await flush();
  assert.match(text(p),/PAAA/);assert.doesNotMatch(text(p),/开通玩家好友/);
  assert.equal(svc.writes,1);assert.equal(JSON.parse(storage[key+'.cloud.v1']).uid,'first');
  p.click('[data-a="close"]');p.step(960001);
  act(p,'open');await flush();p.step(31000);act(p,'reload');await flush();act(p,'visit');act(p,'backTea');await flush();
  assert.equal(svc.api.sent[1],'back');
  act(p,'send');act(p,'deliver');await flush();
  assert.match(svc.api.sent[2],/^Y1-/);
  svc.auth(null);await flush();assert.doesNotMatch(text(p),/青阳|PAAA/);
  assert.match(text(p),/使用 Google 登录/);
  p.step(960001);await flush();assert.equal(svc.writes,2);
});
test('退出后迟到的读取不回填前一个账号的名帖',async()=>{
  const svc=fake(),p=ui({[key]:JSON.stringify(team())},undefined,0,svc);
  let finish;svc.api.self=()=>new Promise(res=>{finish=res});
  p.click('#nav-journey');act(p,'open');await flush();act(p,'login');await flush();
  svc.auth(null);
  finish({code:'PAAABBBB',card:{name:'旧玩家'}});await flush();
  assert.doesNotMatch(text(p),/旧玩家|PAAA/);assert.match(text(p),/Google 登录/);
});
test('从设置登录自动创建好友码，退出好友同时退出云端',async()=>{
  const svc=fake(),p=ui({[key]:JSON.stringify(team())},undefined,0,svc);
  await flush();p.click('[data-a=settings]');p.click('[data-a=cloud-open]');p.click('[data-a=cloud-login]');await flush();
  assert.equal(svc.profiles,1);assert.equal(svc.writes,1);
  p.click('[data-a=close]');await connect(p);assert.match(text(p),/PAAA/);
  act(p,'settings');act(p,'logout');await flush();
  assert.match(text(p),/离线/);assert.doesNotMatch(text(p),/PAAA/);
  p.step(960000);await flush();assert.equal(svc.writes,1);
});
function known(auto,opts={}){
  const s=team(),svc=fake(),storage={[key]:JSON.stringify(s)},tag=key+'.cloud.v1';
  if(auto!==undefined)storage[tag]=JSON.stringify({uid:'first',created:s.created,rev:4,auto,...opts});
  const remote={uid:'first',name:'账号一'};
  svc.watch=fn=>{svc.auth=fn;fn(remote)};
  svc.api.me={code:'PAAABBBB',card:{name:'青阳',sex:'female',lv:33,sect:2,open:false}};
  svc.calls=[];
  svc.api.syncCard=async(code,before,rows,after)=>{
    svc.calls.push({code,before,after,count:rows.length});
    return before.name===after.name&&before.lv===after.lv?0:2;
  };
  svc.head={revision:4,payload:JSON.stringify(s),history:[]};
  svc.read=async()=>{svc.reads++;return svc.head};
  svc.write=async(uid,base,payload)=>{
    assert.equal(uid,'first');
    if(base!==svc.head.revision)throw {code:'save/conflict'};
    svc.writes++;
    return svc.head={revision:base+1,payload,history:[svc.head.payload]};
  };
  return {svc,storage,tag,s,start:()=>ui(storage,undefined,0,svc)};
}
async function connect(p){
  p.click('#nav-journey');act(p,'open');await flush();
}
test('每次打开游戏自动恢复账号，更新本机名帖并保留搜索权限，刷新好友不重复存档',async()=>{
  for(const auto of [false,true]){
    const {svc,storage,tag,s,start}=known(auto),p=start();
    await flush();
    assert.equal(svc.calls.length,1);
    assert.deepEqual({...svc.calls[0].after},{name:s.name,sex:s.sex,lv:s.lv,sect:s.sect,open:false});
    assert.equal(svc.writes,1);assert.equal(JSON.parse(storage[tag]).rev,5);
    assert.equal(G.readSave(svc.head.payload).lv,80);
    await connect(p);assert.match(text(p),/名帖已更新/);
    p.click('[data-a="close"]');p.step(34000);
    act(p,'open');act(p,'reload');await flush();
    assert.equal(svc.calls.length,1);assert.equal(svc.writes,1);assert.equal(svc.reads,0);
    act(p,'settings');act(p,'publish');await flush();
    assert.equal(svc.writes,1);
  }
});
test('旧版仅登录好友，云档为空时自动保存并更新已有好友',async()=>{
  const {svc,start}=known();svc.write=async(uid,base,payload)=>{
    assert.equal(base,0);svc.writes++;return {revision:1,payload,history:[]};
  };
  start();await flush();assert.equal(svc.calls.length,1);assert.equal(svc.writes,1);
});
test('云档版本冲突、换设备、本机角色不匹配时不覆盖名帖和存档，核对后恢复',async()=>{
  for(const variant of ['changed','stale','new']){
    const {svc,start}=known(variant==='new'?undefined:true,variant==='changed'?{created:0}:{});
    if(variant==='stale')svc.head.revision=8;
    const p=start();await flush();
    await connect(p);assert.equal(svc.writes,0);assert.equal(svc.calls.length,0);
    assert.match(text(p),/核对存档/);
    act(p,'cloud');await flush();p.click('[data-a=cloud-upload]');p.click('[data-a=cloud-confirm]');await flush();
    assert.equal(svc.calls.length,1);assert.equal(svc.writes,1);
    svc.auth({uid:'second',name:'账号二'});await flush();
    assert.equal(svc.calls.length,1);
    p.step(920000);await flush();assert.equal(svc.writes,1);
  }
});
test('登录期间退出，迟到的存档结果不能绑定本机或发布名帖',async()=>{
  const {svc,start,storage,tag}=known(true);
  let resolve;
  svc.write=()=>new Promise(r=>{resolve=r});
  const p=start();await flush();await connect(p);
  svc.auth(null);resolve({...svc.head,revision:5});await flush();
  assert.equal(JSON.parse(storage[tag]).rev,4);
  assert.equal(svc.profiles,0);assert.equal(svc.calls.length,0);
  assert.match(text(p),/离线/);
});
test('断网立即清空当前好友页面，重新联网恢复自动保存与好友列表',async()=>{
  const {svc,start}=known(true),p=start();await flush();await connect(p);
  assert.match(text(p),/PAAA/);
  p.network(false);await flush();assert.doesNotMatch(text(p),/PAAA|拜访/);
  p.network(true);await flush();assert.match(text(p),/PAAA/);
  assert.equal(svc.writes,2);assert.equal(svc.calls.length,2);
});
test('更新名帖失败仍可浏览好友且不影响已启用的游戏存档',async()=>{
  const {svc,start}=known(true);
  svc.api.syncCard=async()=>{throw {code:'unavailable'}};
  const p=start();await flush();await connect(p);
  assert.match(text(p),/名帖同步未完成/);
  assert.equal(svc.writes,1);act(p,'visit');assert.match(text(p),/拜访洞府/);
});
test('未变化的名帖不提示更新，立即保存与定时保存均不重复同步名帖',async()=>{
  const {svc,s,start}=known(true);
  svc.api.me.card={name:s.name,sex:s.sex,lv:s.lv,sect:s.sect,open:false};
  const p=start();await flush();await connect(p);
  assert.equal(svc.calls.length,1);assert.doesNotMatch(text(p),/名帖已更新/);
  p.click('[data-a=close]');p.click('[data-a=settings]');p.click('[data-a=cloud-open]');await flush();
  p.click('[data-a=cloud-now]');await flush();assert.equal(svc.writes,2);
  p.click('[data-a=close]');p.step(900000);await flush();
  assert.equal(svc.writes,3);assert.equal(svc.calls.length,1);assert.equal(svc.profiles,1);
});
test('组队只展示自己的仙缘道友，万象好友沿用选定的世界首领，关闭后回到万象',async()=>{
  const svc=fake(),s=team(),p=ui({[key]:JSON.stringify(s)},undefined,0,svc);
  await flush();p.click('#nav-party');
  assert.equal(p.document.querySelector('#sheet [data-a=player-open]'),null);
  assert.doesNotMatch(p.document.getElementById('sheet').textContent,/玩家好友/);
  assert.ok(p.document.querySelector('#sheet .yPartyTeam'));
  p.click('page',4);p.click('worldList');p.click('pickWorld',2);
  assert.equal(p.document.querySelector('#sheet [data-a=player-seek]').dataset.id,'2');
  assert.ok(p.document.querySelector('#sheet [data-a=player-send]'));
  p.click('#nav-journey');
  assert.equal(p.document.querySelectorAll('#sheet .hubTop [data-a=player-open]').length,1);
  act(p,'open');assert.match(text(p),/玩家好友无法组队/);
  act(p,'login');await flush();act(p,'seek');assert.match(text(p),/Q1-2/);
  p.click('#popup .cross');assert.equal(p.document.querySelector('#sheet h2').textContent,'万象');
  assert.deepEqual(p.state().bonds.party,s.bonds.party);assert.equal(p.state().bonds.raid,null);
});
