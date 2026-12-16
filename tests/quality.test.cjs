'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const env={window:{},document:{querySelectorAll:()=>[],querySelector:()=>null}};
vm.runInNewContext(fs.readFileSync(require.resolve('../runtime.js'),'utf8'),env);
const {createQuality}=env.window.YunRuntime;
const defaults={preset:-1,autoEco:true,fps:60,shake:true};
test('四档画质、硬件建议、帧率上限和 5 分钟无操作后唤醒',()=>{
  let now=0;
  const profile=createQuality({hardwareConcurrency:8,deviceMemory:8},()=>now);
  const get=options=>profile.current({...defaults,...options});
  for(const [preset,fps,dpr,particles] of [[0,15,1,.1],[1,30,1,.4],[2,60,1.5,.75],[3,60,2,1]]){
    const p=get({preset});assert.deepEqual([p.fps,p.dpr,p.particles],[fps,dpr,particles]);
    assert.equal(p.shake,preset>=2);
  }
  assert.equal(get({fps:30}).fps,30);
  now=299999;assert.equal(get().tier,3);
  now++;assert.equal(get().tier,0);assert.equal(get().idle,true);
  assert.equal(get({autoEco:false}).tier,3);
  profile.input();assert.equal(get().tier,3);
  assert.equal(createQuality({deviceMemory:2},()=>0).current(defaults).tier,1);
  assert.equal(createQuality({},()=>0).current(defaults).tier,2);
});
test('连续两段掉帧自动降低一级，手动画质和后台暂停不触发降档',()=>{
  const p=createQuality({hardwareConcurrency:8,deviceMemory:8},()=>0);
  assert.equal(p.current(defaults).tier,3);
  for(let t=0;t<=3100;t+=50)p.sample(t,60,true);
  assert.equal(p.current(defaults).tier,3);
  for(let t=3150;t<=6100;t+=50)p.sample(t,60,true);
  assert.equal(p.current(defaults).tier,2);
  for(let t=6200;t<=20000;t+=50)p.sample(t,60,false);
  assert.equal(p.current(defaults).tier,2);
  assert.equal(p.current({...defaults,preset:3}).tier,3);
});
test('V12 三档和省电偏好可升级，旧版音量、天气仍然保留',()=>{
  vm.runInNewContext(fs.readFileSync(require.resolve('../presentation.js'),'utf8'),env);
  const parse=env.window.YunPresentation.settings;
  assert.equal(parse(null).preset,-1);
  assert.equal(parse({preset:2}).portraits,false);
  assert.equal(parse({portraits:'false'}).portraits,false);
  assert.equal(parse({portraits:true}).portraits,true);
  for(const quality of [0,1,2]){
    const pref=parse({quality,fps:30,weather:'rain',ambient:18});
    assert.equal(pref.preset,quality+1);
    assert.equal(pref.fps,30);assert.equal(pref.weather,'rain');assert.equal(pref.ambient,18);
    assert.equal(parse({quality,eco:true}).preset,0);
  }
});
test('旧 WebView 的弹窗可以打开、关闭和叠放',()=>{
  const {parseHTML}=require('linkedom');
  const {document,Event}=parseHTML('<html><body><dialog></dialog><dialog></dialog></body></html>');
  const [panel,wait]=document.querySelectorAll('dialog');
  vm.runInNewContext(fs.readFileSync(require.resolve('../runtime.js'),'utf8'),{document,window:{},Event});
  panel.showModal();wait.showModal();
  assert.ok(panel.open&&wait.open);
  wait.close();assert.ok(panel.open&&!wait.open);
  panel.close();assert.ok(!panel.open);
});

test('默认精致点阵，保留圆形头像偏好，可切回全身原画',()=>{
  vm.runInNewContext(fs.readFileSync(require.resolve('../presentation.js'),'utf8'),env);
  const parse=env.window.YunPresentation.settings;
  assert.equal(parse(null).dots,true);
  assert.equal(parse({portraits:true}).dots,false);
  assert.equal(parse({portraits:true,dots:true}).dots,false);
  assert.equal(parse({portraits:false,dots:false}).dots,false);
  assert.equal(parse({portraits:false,dots:true}).dots,true);
});
