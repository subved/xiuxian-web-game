'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {parseHTML}=require('linkedom');
const {YunTrainingSample:sample}=require('../training-sfx.js');
test('四种养成短音按需解码，单声道无削波，无未知键回退',()=>{
  const seen=new Set();
  for(const key of ['ironKnock','bladeRing','waterDrop','fateWind']){
    const pcm=sample(key);assert.ok(pcm.length>3200&&pcm.length<12000);
    const peak=Math.max(...pcm.map(Math.abs));
    assert.ok(peak>.06&&peak<.99);seen.add(pcm.length);
    assert.ok(Math.abs(pcm.at(-1))<.02);
  }
  assert.equal(seen.size,4);
  assert.equal(sample('toString'),null);assert.equal(sample(''),null);
});
function effects(){
  const {document}=parseHTML('<html><body><dialog id="rite"></dialog><dialog id="popup"><div id="insideNote"></div></dialog></body></html>');
  const window={YunScenery:{}},timers=new Map(),hits=[],prefs={settings:{ui:50,ding:35,shake:true,particles:.75},state:{quiet:false}};
  let id=0;
  const ctx=vm.createContext({window,document,setTimeout(fn){timers.set(++id,fn);return id},clearTimeout(k){timers.delete(k)}});
  vm.runInContext('Math.random=()=>{throw Error("演出不应影响抽取")}',ctx);
  vm.runInContext(fs.readFileSync(require.resolve('../rites.js'),'utf8'),ctx);
  const fx=window.YunRites.create({read:()=>prefs,sound:{hit:(k,ch)=>hits.push([k,ch])}});
  return {fx,hits,prefs,document,timers,flush(){for(const fn of timers.values())fn();timers.clear()}};
}
test('新操作替换上一声，关窗、后台与静音取消尚未响起的音效',()=>{
  const {fx,hits,prefs,timers,flush,document}=effects();
  const offer=()=>fx.cultivate({cue:'wind',second:'gem',delay:.6});
  offer();const stale=Array.from(timers.values())[0];
  fx.cancelCue();stale();assert.deepEqual(hits,[['fateWind','ui']]);
  offer();fx.cultivate({cue:'close'});flush();assert.equal(hits.at(-1)[0],'close');
  offer();document.hidden=true;flush();assert.equal(hits.at(-1)[0],'fateWind');
  document.hidden=false;offer();prefs.state.quiet=true;flush();
  assert.ok(!hits.some(([k])=>k==='gem'));
  prefs.state.quiet=false;offer();prefs.settings.ding=0;flush();
  assert.equal(hits.at(-1)[0],'fateWind');
});
test('洗练和铭刻按结算类型发声，满值仅一次，省电时简化，独立音量生效',()=>{
  const {fx,hits,prefs,flush}=effects();
  function send(kind,rare){fx.journey('gearFeedback',0,{kind,rare});flush()}
  send('wash',false);send('wash',true);send('inscribe',false);
  assert.deepEqual(hits,[['waterDrop','ui'],['waterDrop','ui'],['gem','ding'],['ink','ui'],['bladeRing','ui']]);
  prefs.settings.eco=true;send('wash',true);assert.equal(hits.length,6);
  prefs.settings.ui=0;send('clear',false);assert.equal(hits.length,6);
  prefs.settings.ding=0;send('wash',true);assert.equal(hits.length,6);
});
test('保底和满级合并一张卡，省电与减少动态效果不生成额外粒子',()=>{
  const {fx,prefs,flush,hits,document}=effects();
  const note=document.getElementById('insideNote');
  const show=()=>{note.textContent='保底成功';fx.forgeResult('<i></i>',true,{pity:true,full:true,limit:true});flush()};
  show();assert.equal(note.querySelectorAll('.mergeSeal').length,2);assert.ok(note.querySelector('.forgeColumn'));
  assert.deepEqual(hits,[['forgeWin','ui'],['bladeRing','ui']]);
  prefs.settings.eco=true;show();assert.ok(!note.querySelector('.cinder,.forgeColumn,.mergeSeal'));
  prefs.reduced=true;show();assert.equal(note.textContent,'保底成功');assert.equal(note.children.length,0);
});
