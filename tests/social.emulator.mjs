import assert from 'node:assert/strict';
import {test} from 'node:test';
import {initializeApp} from 'firebase/app';
import {getFirestore,setLogLevel,connectFirestoreEmulator,getDoc,doc,setDoc,deleteDoc,serverTimestamp,
  collection,getDocs,query,where,updateDoc} from 'firebase/firestore/lite';
import {build} from 'vite';
const addr=process.env.FIRESTORE_EMULATOR_HOST;
assert.match(addr??'',/^(localhost|127\.0\.0\.1):\d+$/);
const [host,port]=addr.split(':');
setLogLevel('silent');
await build({configFile:false,publicDir:false,logLevel:'error',build:{outDir:'build/social-tests',emptyOutDir:true,
  lib:{entry:'src/cloud/social.ts',fileName:()=> 'social.mjs',formats:['es']},rollupOptions:{external:['firebase/firestore/lite']}}});
const {socialStore}=await import('../build/social-tests/social.mjs');
const card={name:'云初',sex:'male',lv:22,sect:0,open:true};
function device(uid,provider='google.com'){
  const db=getFirestore(initializeApp({projectId:'demo-yunxiu'},uid));
  connectFirestoreEmulator(db,host,+port,{mockUserToken:{sub:uid,user_id:uid,firebase:{identities:{},sign_in_provider:provider}}});
  return {...socialStore(db,uid,()=>uid),db,uid};
}
const denied=p=>assert.rejects(p,{code:'permission-denied'});
test('账号隔离、申请与同意、传阵、回茶、重放、解除与屏蔽',async()=>{
  const a=device('alpha'),b=device('beta'),c=device('gamma'),x=device('not-google','anonymous');
  assert.equal(await a.self(),null);
  await denied(x.register(card));
  const A=(await a.register(card)).code,B=(await b.register(card)).code,C=(await c.register(card)).code;
  assert.equal((await a.self()).code,A);
  await denied(a.register(card));
  assert.deepEqual(await a.find(B),card);
  await denied(getDocs(collection(a.db,'cards')));
  await denied(getDoc(doc(a.db,'socialKeys',b.uid)));
  await denied(getDoc(doc(a.db,'yunxiuSaves',b.uid)));
  await denied(a.publish(B,card));
  await denied(a.publish(A,{...card,email:'private'}));
  await denied(a.invite(A,A,card,card));
  await b.publish(B,{...card,open:false});
  await denied(a.find(B));
  await denied(a.invite(A,B,card,card));
  await b.publish(B,card);
  await a.invite(A,B,card,card);
  const row=(await b.list(B))[0];
  assert.equal(row.stage,'ask');
  await denied(b.expire(row));
  await denied(a.invite(A,C,card,card));
  await denied(a.accept(row,card));
  await denied(c.accept(row,card));
  await denied(b.invite(B,A,card,card));
  await denied(c.list(B));
  await denied(getDocs(query(collection(a.db,'pairs'),where('members','array-contains',A))));
  const ref=db=>doc(db,'pairs',A+'_'+B);
  await denied(updateDoc(ref(b.db),{stage:'ok'}));
  await b.accept(row,card);
  const pair=(await a.list(A))[0];
  assert.equal(pair.stage,'ok');
  await denied(deleteDoc(ref(a.db)));
  await denied(a.note(pair,B,card,'tea'));
  await denied(a.note(pair,A,card,'post','Y1-0-99.9'));
  await a.note(pair,A,card,'post','Y1-0-01.1-07.1');
  await assert.rejects(a.note(pair,A,card,'tea'),{code:'social/stale'});
  const v=(await b.list(B))[0];
  assert.equal(v.left.post,'Y1-0-01.1-07.1');
  await denied(a.note(v,A,card,'tea'));
  await b.note(v,B,card,'tea');
  await denied(c.remove(pair));
  await b.remove(pair,B);
  assert.equal((await a.list(A)).length,0);
  await denied(a.find(B));
  await denied(b.find(A));
  await denied(b.invite(B,A,card,card));
  assert.deepEqual(await b.blocked(B),[A]);
  await denied(a.unblock(B,A));
  await b.unblock(B,A);
  await b.invite(B,A,card,card);
  await a.remove((await a.list(A))[0]);
  assert.deepEqual(await b.list(B),[]);
});

test('并发互加只保留一条关系，申请人数和好友位有服务端上限',async()=>{
  async function create(i){
    const p=device('room-'+i);
    p.code=(await p.register(card)).code;
    return p;
  }
  const [me,...guests]=await Promise.all(Array.from({length:24},(_,i)=>create(i)));
  const send=async i=>guests[i].invite(guests[i].code,me.code,card,card);
  const mutual=await Promise.allSettled([send(0),me.invite(me.code,guests[0].code,card,card)]);
  assert.equal(mutual.filter(x=>x.status==='fulfilled').length,1);
  const only=(await me.list(me.code))[0];assert.ok(only);
  await (only.members[0]===me.code?guests[0]:me).accept(only,card);
  for(let i=1;i<=10;i++)await send(i);
  await denied(send(11));
  const pending=(await me.list(me.code)).filter(x=>x.stage==='ask');
  assert.equal(pending.length,10);
  for(const q of pending)await me.accept(q,card);
  for(let i=11;i<19;i++){
    await send(i);
    const p=(await guests[i].list(guests[i].code))[0];
    await me.accept(p,card);
  }
  await send(19);await send(20);
  const last=(await me.list(me.code)).filter(q=>q.stage==='ask');
  const both=await Promise.allSettled(last.map(q=>me.accept(q,card)));
  assert.equal(both.filter(x=>x.status==='fulfilled').length,1);
  const end=await me.list(me.code);
  assert.equal(end.filter(q=>q.stage==='ok').length,20);
  await me.remove(end.find(q=>q.stage==='ok'));
  await me.accept(end.find(q=>q.stage==='ask'),card);
  const full=await me.list(me.code);
  assert.equal(full.length,20);
  const level={...card,lv:55};
  assert.equal(await me.syncCard(me.code,card,full,level),21);
  const newer=await me.list(me.code);
  for(const q of newer){
    const who=q.members[0]===me.code?'left':'right';
    assert.deepEqual(q[who].card,level);
  }
  assert.equal(await me.syncCard(me.code,level,newer,level),0);
});
test('双向奉茶与双鱼印只允许确认对方已送来的茶',async()=>{
  const a=device('teaA'),b=device('teaB');
  const A=(await a.register(card)).code,B=(await b.register(card)).code;
  await a.invite(A,B,card,card);await b.accept((await b.list(B))[0],card);
  await a.note((await a.list(A))[0],A,card,'tea');
  const received=(await b.list(B))[0];
  await denied(updateDoc(doc(b.db,'pairs',A+'_'+B),{'right.back':2,'right.seq':1,'right.at':serverTimestamp()}));
  await b.note(received,B,card,'back');
  const final=(await a.list(A))[0];assert.equal(final.right.back,1);assert.equal(final.left.tea,1);
});
test('自动名帖只改己方展示，不碰隐私、申请、茶、来信、互动时间及冷却',async()=>{
  const a=device('cards-A'),b=device('cards-B'),c=device('cards-C');
  const A=(await a.register(card)).code,B=(await b.register(card)).code,C=(await c.register(card)).code;
  await a.invite(A,B,card,card);
  await b.accept((await b.list(B))[0],card);
  await a.note((await a.list(A))[0],A,card,'post','Y1-0-01.1');
  await b.note((await b.list(B))[0],B,card,'tea');
  await c.invite(C,A,card,card);
  await a.privacy(A,false);
  const old=(await a.self()).card,rows=await a.list(A);
  const next={...old,name:'沧月',lv:24,sex:'female',sect:2};
  const ref=doc(a.db,'pairs',A+'_'+B);
  await denied(updateDoc(ref,{'left.card':next}));
  await denied(updateDoc(ref,{'right.card':next}));
  assert.equal(await a.syncCard(A,old,rows,{...next,open:true}),2);
  assert.deepEqual((await a.self()).card,next);
  await denied(c.find(A));
  const fromB=(await b.list(B))[0],before=rows.find(q=>q.stage==='ok');
  assert.deepEqual(fromB,{...before,left:{...before.left,card:next}});
  assert.deepEqual((await c.list(C))[0],rows.find(q=>q.stage==='ask'));
  await denied(a.note(fromB,A,next,'tea'));
  await denied(updateDoc(ref,{'left.card':next,'left.tea':5}));
  await denied(updateDoc(ref,{'right.card':next}));
  const bNext={...card,name:'青山'};
  await b.publish(B,bNext);
  assert.equal(await b.syncCard(B,bNext,[fromB],bNext),1);
  assert.deepEqual((await a.list(A)).find(q=>q.stage==='ok').right.card,bNext);
  assert.equal(await a.syncCard(A,next,await a.list(A),next),0);
});
