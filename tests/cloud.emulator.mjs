// Offline test, never points at the game's project. Run with firebase emulators:exec.
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {initializeApp} from 'firebase/app';
import {getFirestore,setLogLevel,connectFirestoreEmulator,getDoc,doc,setDoc,deleteDoc,serverTimestamp,
        collection,getDocs} from 'firebase/firestore/lite';
import {build} from 'vite';
import {createRequire} from 'node:module';

setLogLevel('silent');
const addr=process.env.FIRESTORE_EMULATOR_HOST;
assert.match(addr??'',/^(localhost|127\.0\.0\.1):\d+$/);
const [host,port]=addr.split(':');
await build({configFile:false,publicDir:false,logLevel:'error',build:{outDir:'build/cloud-tests',emptyOutDir:true,
  lib:{entry:'src/cloud/store.ts',fileName:()=> 'store.mjs',formats:['es']},rollupOptions:{external:['firebase/firestore/lite']}}});
const {storage,unpack}=await import('../build/cloud-tests/store.mjs');
const {G,role}=createRequire(import.meta.url)('./game-ui.cjs');
function device(name,uid,provider='google.com'){
  const app=initializeApp({projectId:'demo-yunxiu'},name);
  const db=getFirestore(app);
  const opts=uid?{mockUserToken:{sub:uid,user_id:uid,firebase:{identities:{},sign_in_provider:provider}}}:{};
  connectFirestoreEmulator(db,host,Number(port),opts);
  return {...storage(db,()=>uid),db,ref:doc(db,'yunxiuSaves','player-a')};
}
const id='player-a',phone=device('phone',id),pc=device('pc',id),other=device('other','player-b');
const visitor=device('guest'),notGoogle=device('notGoogle',id,'anonymous');
const state=role(80);
state.clears.fill(1);state.romanceTarget='any';state.xp=0;
for(const {id:i} of G.Bonds.roster){
  const B=G.Bonds;
  if(i)assert.ok(B.craft(state,5));
  assert.ok(B.meet(state,i));
  Object.assign(state.bonds.people[i],{points:900,chapter:8});
  for(const k of i===B.bambooId?[2]:[0,1,2])assert.ok(B.vow(state,i,k));
}
const raw=JSON.stringify(state);
const denied=fn=>assert.rejects(fn,{code:'permission-denied'});
test('新账号空档、首次上传、跨设备恢复全名录道侣',async()=>{
  assert.equal(await phone.read(id),null);
  const saved=await phone.write(id,0,raw);
  assert.deepEqual(await pc.read(id),saved);
  assert.equal(G.restore(saved.payload).bonds.partners.length,G.Bonds.roster.length);
  assert.equal(saved.revision,1);
});
test('游客、其他账号、非 Google 账号不能读取或写入，禁用列举与删除',async()=>{
  for(const dev of [visitor,other,notGoogle]){
    await denied(()=>getDoc(dev.ref));
    await denied(()=>setDoc(dev.ref,{format:1,payload:raw,revision:2,updatedAt:serverTimestamp(),history:[raw]}));
  }
  await denied(()=>getDocs(collection(phone.db,'yunxiuSaves')));
  await denied(()=>deleteDoc(phone.ref));
  await assert.rejects(other.read(id),{code:'save/account'});
});
test('手机电脑同时保存只有一份成功，检测旧版本并保留最近五份',async()=>{
  const a=await Promise.allSettled([phone.write(id,1,raw),pc.write(id,1,raw)]);
  assert.equal(a.filter(t=>t.status==='fulfilled').length,1);
  assert.equal(a.find(t=>t.status==='rejected').reason.code,'save/conflict');
  await assert.rejects(phone.write(id,1,raw),{code:'save/conflict'});
  for(let i=2;i<10;i++)await pc.write(id,i,JSON.stringify({...state,stones:i}));
  const saved=await phone.read(id);
  assert.equal(saved.revision,10);
  assert.deepEqual(saved.history.map(s=>G.restore(s).stones),[8,7,6,5,4]);
});
test('安全规则拒绝伪造版本、移除历史、额外字段与超限存档',async()=>{
  const current=await pc.read(id);
  const next={format:1,payload:raw,revision:11,updatedAt:serverTimestamp(),history:[current.payload,...current.history.slice(0,4)]};
  for(const update of [{revision:13},{history:[]},{uid:'xyz'},{payload:'云'.repeat(51201)}])
    await denied(()=>setDoc(pc.ref,{...next,...update}));
  assert.throws(()=>unpack({format:2}),{code:'save/incompatible'});
  assert.deepEqual(await phone.read(id),current);
});
