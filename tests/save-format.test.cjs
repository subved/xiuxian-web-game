'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {G,role,ui,key}=require('./game-ui.cjs');
const packed=s=>G.packSave(JSON.stringify(s));
const click=(p,a)=>p.click('[data-a="'+a+'"]');
const tamper=raw=>{
  const item=JSON.parse(raw),i=Math.floor(item.data.length/2);
  item.data=item.data.slice(0,i)+(item.data[i]==='A'?'B':'A')+item.data.slice(i+1);
  return JSON.stringify(item);
};
const select=async(p,raw)=>p.document.getElementById('file').onchange({target:{files:[{size:raw.length,text:async()=>raw}]}});
function check(raw){
  const envelope=JSON.parse(raw);
  assert.deepEqual(Object.keys(envelope),['yxSave','data']);assert.equal(envelope.yxSave,1);
  assert.doesNotMatch(raw,/云初|"stones"|"equip"|"bonds"|"lv"|"clock"/);
  return G.restore(raw);
}
test('新旧存档经过相同校验，长文本、中文、战斗状态和旧档迁移均可往返',()=>{
  for(const lv of [0,18,80]){
    const s=role(lv);assert.equal(G.start(s,0),'');
    const text=JSON.stringify(s),result=packed(s);
    assert.deepEqual(check(result),G.restore(text));
    assert.deepEqual(G.readSave(result),s);
    assert.deepEqual(check(packed(check(result))),G.restore(text));
  }
  const sample='云岫问仙 🌙'.repeat(15000);
  assert.equal(G.readSave(packed({sample})).sample,sample);
  assert.throws(()=>G.restore(packed({...role(),stones:-1})));
  assert.throws(()=>G.restore(packed({v:2})));
});
test('修改、截断、未知版本、附加明文字段和无效长度均拒读',()=>{
  const good=packed(role()),e=JSON.parse(good);
  for(const raw of [tamper(good),good.slice(0,-5),JSON.stringify({...e,yxSave:2}),
    JSON.stringify({...e,stones:9999}),JSON.stringify({...e,data:e.data.slice(0,-4)}),
    JSON.stringify({...e,data:'!'.repeat(64)}),JSON.stringify({...e,data:Buffer.alloc(48,255).toString('base64')})]){
    assert.throws(()=>G.restore(raw),err=>['SAVE_JSON','SAVE_CHECKSUM'].includes(err.code));
  }
});
test('旧主档、轮转备份和换档前备份自动转换，刷新不会重复混淆',()=>{
  const s=role(19),before=role(9);
  const data={[key]:JSON.stringify(s),[key+'.beforeCloud']:JSON.stringify(before)};
  const p=ui(data);
  assert.deepEqual(check(data[key]),p.state());
  assert.deepEqual(G.readSave(data[key+'.backup']),s);
  assert.deepEqual(check(data[key+'.beforeCloud']),before);
  p.step(60000);const copy=structuredClone(p.state());
  const q=ui(data);assert.deepEqual(q.state(),copy);assert.deepEqual(check(data[key]),copy);
});
test('篡改主档时恢复备份并保留损坏原文，主备均坏时禁止自动回写',()=>{
  const bad=tamper(packed(role(80))),backup=packed(role(22));
  const db={[key]:bad,[key+'.backup']:backup};
  const p=ui(db);assert.equal(p.state().lv,22);
  assert.equal(db[key+'.damaged'],bad);assert.equal(db[key+'.backup'],backup);
  const broken={[key]:bad,[key+'.backup']:tamper(backup)},initial={...broken};
  const q=ui(broken);q.step(60000);
  assert.match(q.document.getElementById('popup').textContent,/存档保护/);
  assert.deepEqual(broken,initial);
});
test('导出文件可在另一设备预览和确认，失败的导入不会覆盖进度或保留上次选择',async()=>{
  let file;
  const db={[key]:JSON.stringify(role(26))};
  const p=ui(db,undefined,0,undefined,undefined,{Blob,URL:{createObjectURL(value){file=value;return 'blob:local'},revokeObjectURL(){}}});
  click(p,'settings');click(p,'export');
  const raw=await file.text();assert.equal(check(raw).lv,26);
  const target={[key]:JSON.stringify(role(9))},q=ui(target);
  click(q,'settings');click(q,'import');
  await select(q,raw);assert.equal(q.state().lv,9);
  await select(q,tamper(raw));assert.equal(q.document.querySelector('[data-a=acceptImport]'),null);
  assert.match(q.document.getElementById('insideNote').textContent,/校验失败/);
  assert.equal(q.state().lv,9);
  await select(q,raw);click(q,'acceptImport');
  assert.equal(check(target[key]).lv,26);assert.equal(check(target[key+'.backup']).lv,9);
});
test('浏览器不允许写入时旧主档保持原样，允许后重试转换',()=>{
  let allow=false;
  const s=role(16),db={[key]:JSON.stringify(s)},prior={...db};
  const p=ui(db,()=>allow);assert.deepEqual(db,prior);
  allow=true;p.step(4000);assert.equal(check(db[key]).lv,16);
  assert.deepEqual(G.readSave(db[key+'.backup']),s);
});
test('连续选择不同存档，旧文件较晚读取完成也不能替换当前预览',async()=>{
  const db={[key]:JSON.stringify(role(7))},p=ui(db);
  click(p,'settings');click(p,'import');
  let finish;
  const waiting=p.document.getElementById('file').onchange({target:{files:[{size:200,text:()=>new Promise(done=>{finish=done})}]}});
  await select(p,packed(role(12)));
  finish(JSON.stringify(role(50)));await waiting;
  click(p,'acceptImport');
  assert.equal(p.state().lv,12);
  assert.equal(check(db[key+'.backup']).lv,7);
});
