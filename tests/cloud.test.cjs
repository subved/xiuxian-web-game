'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,start,role,key,ui}=require('./game-ui.cjs');
const flush=()=>new Promise(resolve=>setImmediate(resolve));
const click=(p,id)=>p.click('[data-a="'+id+'"]');
const text=p=>p.document.getElementById('popup').textContent;
const confirm=async p=>{click(p,'cloud-confirm');await flush()};
function fake(){
  const account={uid:'owner',name:'试验玩家'};
  const service={user:account,writes:0,reads:0,sessions:0,head:null,
    watch(fn){this.sessions++;this.auth=fn;fn(this.user)},
    async logout(){this.auth(null)},
    async login(){this.auth(account)},
    async read(){this.reads++;return this.head},
    async write(uid,rev,payload){
      assert.equal(uid,account.uid);
      if(this.error)throw {code:this.error};
      if((this.head?.revision??0)!==rev)throw {code:'save/conflict'};
      this.writes++;
      return this.head={revision:rev+1,payload,history:this.head?[this.head.payload,...this.head.history].slice(0,5):[]};
    }};
  return service;
}
function device(svc,state=role(18),canWrite){
  const storage={[key]:JSON.stringify(state)};
  const p=ui(storage,canWrite,0,svc);
  p.local=storage;
  p.open=async()=>{
    if(p.state().sex)click(p,'settings');
    click(p,'cloud-open');await flush();
  };
  return p;
}
async function send(p){
  await p.open();
  click(p,'cloud-upload');
  await confirm(p);
  assert.match(text(p),/已上传/);
  click(p,'close');
}
test('时间超前的云端主档及五份历史均可读取，恢复历史不写回云端',async()=>{
  const svc=fake(),s=role(14);s.clock=Date.now()+8*3600000;
  for(let i=0;i<6;i++){
    s.stones+=1;s.clock+=300000;
    await svc.write('owner',i,JSON.stringify(s));
  }
  const original=structuredClone(svc.head);
  for(const history of [true,false]){
    const p=device(svc,role(3));await p.open();
    assert.doesNotMatch(text(p),/版本不兼容|无法读取/);
    if(history){
      click(p,'cloud-history');assert.equal(text(p).split('筑基六重').length-1,5);
      click(p,'cloud-past');
    }else click(p,'cloud-download');
    await confirm(p);
    assert.equal(p.state().stones,s.stones-Number(history));
    assert.equal(p.state().clock,start);
    assert.equal(p.state().xp,s.xp);
    if(history)p.step(310000);
    await flush();assert.deepEqual(svc.head,original);
  }
});
test('游客不载入 Firebase，首次登录不自动上传，退出后停止同步',async()=>{
  const svc=fake();svc.user=null;
  const p=device(svc);p.step(6*60000);
  assert.equal(svc.sessions,0);
  await p.open();assert.match(text(p),/网盘/);
  click(p,'cloud-login');await flush();
  assert.equal(svc.writes,0);
  click(p,'cloud-upload');assert.equal(svc.writes,0);
  await confirm(p);assert.equal(svc.writes,1);
  click(p,'cloud-logout');await flush();click(p,'close');p.step(360000);
  assert.equal(svc.writes,1);assert.equal(p.state().lv,18);
});
test('换网址首次选角可以直接读取，云档不覆盖游客，换档前保留本地可逆备份',async()=>{
  const svc=fake();await send(device(svc));
  const first=device(svc,G.fresh(start,()=>.5));
  await first.open();click(first,'close');assert.match(text(first),/选择角色/);
  await first.open();click(first,'cloud-download');assert.ok(!first.state().sex);
  await confirm(first);assert.equal(first.state().lv,18);assert.equal(svc.writes,1);
  const pc=device(svc,role(27));
  await pc.open();assert.equal(pc.state().lv,27);
  click(pc,'cloud-download');await confirm(pc);assert.equal(pc.state().lv,18);
  await pc.open();click(pc,'cloud-undo');await confirm(pc);
  assert.equal(pc.state().lv,27);pc.step(400000);assert.equal(svc.writes,1);
});
test('独立栏云档中的神装与旧宠在本机迁移，下一次同步再上传，换设备不重复搬动',async()=>{
  const svc=fake(),old=role(27);
  old.divineEquip=[null,null,null,{...G.makeRelic(old,7,3,()=>.5),seal:1}];
  old.equip[3]=G.makeGear(old,2,3,3,()=>.5);old.equip[0]=G.item(old,2,false,()=>.02);
  old.paths.eggs[0]=1;G.X.act(old,'hatch',0,()=>.5);old.paths.pets[0].trait=4;
  await svc.write('owner',0,JSON.stringify(old));
  const pc=device(svc);await pc.open();click(pc,'cloud-download');await confirm(pc);
  const check=s=>{
    assert.deepEqual(s.equip,[old.equip[0],null,null,old.divineEquip[3]]);
    assert.ok(!('divineEquip' in s));
    assert.deepEqual(s.bag,[{...old.equip[3],locked:true}]);
    assert.equal(G.divineCount(s),1);assert.equal(s.paths.pets[0].trait,3);
  };
  check(pc.state());assert.equal(svc.writes,1);
  pc.step(300000);await flush();assert.equal(svc.writes,2);
  assert.equal(JSON.parse(svc.head.payload).yxSave,1);check(G.readSave(svc.head.payload));assert.equal(svc.head.history[0],JSON.stringify(old));
  const phone=device(svc);await phone.open();click(phone,'cloud-download');await confirm(phone);
  check(phone.state());assert.equal(svc.writes,2);
});
test('每五分钟写入，另一台设备已更新时不覆盖，历史存档只恢复到本机',async()=>{
  const svc=fake(),p=device(svc);await send(p);
  p.step(270000);await flush();assert.equal(svc.writes,1);
  p.step(30000);await flush();assert.equal(svc.writes,2);
  await svc.write('owner',2,JSON.stringify(role(27)));
  p.step(300000);await flush();assert.equal(svc.writes,3);
  await p.open();assert.match(text(p),/其他进度/);
  click(p,'cloud-history');click(p,'cloud-past');await confirm(p);
  assert.equal(p.state().lv,18);p.step(360000);await flush();
  assert.equal(svc.writes,3);assert.equal(G.readSave(svc.head.payload).lv,27);
});
test('断网保留本地，恢复时重试。拒绝写备份时绝不替换本机进度',async()=>{
  const svc=fake(),p=device(svc);await send(p);svc.error='unavailable';
  p.step(310000);await flush();assert.equal(svc.writes,1);assert.ok(p.state().clock>start);
  svc.error=null;p.step(60000);await flush();assert.equal(svc.writes,2);
  const pc=device(svc,role(36),k=>!k.endsWith('beforeCloud'));
  await pc.open();click(pc,'cloud-download');await confirm(pc);
  assert.match(text(pc),/已取消读档/);assert.equal(pc.state().lv,36);
});
test('核对存档后其他设备上传，取消这次读档并保留本机进度',async()=>{
  const svc=fake();await send(device(svc));
  const pc=device(svc,role(36));await pc.open();click(pc,'cloud-download');
  await svc.write('owner',1,JSON.stringify(role(54)));
  await confirm(pc);assert.match(text(pc),/其他进度/);
  assert.equal(pc.state().lv,36);assert.equal(svc.writes,2);
});
test('新地址尚未加入授权域名时保留本机导入和游客入口，设置更新后可重试',async()=>{
  const svc=fake();svc.authorized=async()=>false;
  const p=device(svc,G.fresh(start,()=>.5));
  click(p,'import');assert.match(text(p),/选择灵根版本/);
  click(p,'close');assert.match(text(p),/选择角色/);
  await p.open();assert.match(text(p),/此网址尚未开通/);
  assert.equal(svc.sessions,0);assert.equal(svc.writes,0);
  svc.authorized=async()=>true;click(p,'cloud-refresh');await flush();
  assert.equal(svc.sessions,1);assert.equal(svc.writes,0);
});
test('暂停过的自动同步不会自行恢复，账号切换后必须再次确认',async()=>{
  const svc=fake(),p=device(svc);await send(p);
  await p.open();click(p,'cloud-toggle');click(p,'close');p.step(310000);await flush();
  assert.equal(svc.writes,1);
  svc.auth({uid:'second',name:'另一个账号'});p.step(310000);await flush();assert.equal(svc.writes,1);
});
test('云档预览分别按各存档的形象和恋爱对象计数，不改写已隐藏的关系',async()=>{
  const s=role(80),B=G.Bonds;s.romanceTarget='any';s.xp=0;
  for(const id of [0,1]){
    assert.ok(B.meet(s,id));Object.assign(s.bonds.people[id],{points:900,chapter:8,ending:1});
    if(!s.bonds.gifts[5])assert.ok(B.craft(s,5));
    for(const action of [0,1,2])assert.ok(B.vow(s,id,action));
  }
  const svc=fake();
  const legacy={...s,sameSexRomance:true};delete legacy.romanceTarget;
  await svc.write('owner',0,JSON.stringify(legacy));s.romanceTarget='same';
  const p=device(svc,s);await p.open();
  assert.match(text(p),/道侣 1 位/);assert.match(text(p),/道侣 2 位/);
  assert.deepEqual(p.state().bonds.partners,s.bonds.partners);
  assert.equal(svc.writes,1);
});
test('旧云档和历史恢复时同样折算灵宠和已镶嵌属性，重读不重复补发，原始备份不改写',async()=>{
  const svc=fake(),s=role(28);
  s.paths.seals=[8,0,0,0,0,0,0,0,0];s.paths.gems=[300,50,6];
  s.equip[1]={...G.makeGear(s,0,1,2,()=>.5),gem:2,locked:true};
  await svc.write('owner',0,JSON.stringify(s));s.paths.seals[0]=9;
  await svc.write('owner',1,JSON.stringify(s));
  const original=structuredClone(svc.head);
  for(const history of [false,true]){
    const p=device(svc,role(3));await p.open();
    if(history){click(p,'cloud-history');click(p,'cloud-past')}else click(p,'cloud-download');
    await confirm(p);
    const t=p.state();
    assert.equal(t.paths.eggs[0],history?2:3);assert.equal(t.paths.cores[0],history?2:0);
    assert.equal(t.equip[1].attune,2);assert.ok(t.equip[1].locked);
    assert.deepEqual(t.paths.legacyCrystals,[300,50,6]);assert.equal(t.paths.seals,undefined);
    assert.deepEqual(G.restore(JSON.stringify(t)).paths,t.paths);
    await flush();assert.deepEqual(svc.head,original);
  }
});
test('无密码云同步只写混淆格式，跨设备恢复旧历史和换档前备份',async()=>{
  const svc=fake(),prior=JSON.stringify(role(9));
  await svc.write('owner',0,prior);
  const p=device(svc,role(27));await send(p);
  assert.equal(JSON.parse(svc.head.payload).yxSave,1);
  assert.deepEqual(svc.head.history,[prior]);
  p.step(310000);await flush();
  assert.equal(JSON.parse(svc.head.payload).yxSave,1);
  assert.equal(JSON.parse(svc.head.history[0]).yxSave,1);
  assert.equal(svc.head.history[1],prior);
  const q=device(svc,role(13));await q.open();click(q,'cloud-download');await confirm(q);
  assert.equal(q.state().lv,27);assert.equal(JSON.parse(q.local[key]).yxSave,1);
  assert.equal(JSON.parse(q.local[key+'.beforeCloud']).yxSave,1);
  const original=structuredClone(svc.head);
  await q.open();click(q,'cloud-history');q.click('[data-a=cloud-past][data-id="2"]');await confirm(q);
  assert.equal(q.state().lv,9);assert.equal(JSON.parse(q.local[key]).yxSave,1);
  q.step(310000);await flush();assert.deepEqual(svc.head,original);
});
