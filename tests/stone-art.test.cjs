'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {parseHTML}=require('linkedom');
const {YunStoneArt:art}=require('../stone-art.js');
const ore=Object.freeze({kind:2,slot:1,skin:3,row:2,role:2,tool:0});

// Trace geometry rather than snapshots of anti-aliased browser pixels.
// This also catches NaN coordinates and unbalanced canvas state on replay.
function draw(scene,ms,opts={}){
  let depth=0,calls=0,signature=0;
  const labels=[];
  function trace(...args){
    calls++;
    for(const n of args)if(typeof n==='number'){
      assert.ok(Number.isFinite(n));
      signature=(Math.imul(signature,31)+Math.trunc(n*1000))|0;
    }
  }
  const gradient=(...args)=>{trace(...args);return {addColorStop:trace}};
  const ctx=new Proxy({
    canvas:{width:832,height:450},
    save(){depth++},restore(){assert.ok(--depth>=0)},
    fillText(text){labels.push(text)},
    createLinearGradient:gradient,createRadialGradient:gradient
  },{get:(o,key)=>o[key]??trace});
  art.frame(ctx,scene,ms,opts);assert.equal(depth,0);
  return {labels:labels.join(''),calls,signature};
}
test('六种石皮与素皮图形各异，甲乙丙丁可辨，皮相只使用公开线索',()=>{
  const mini=p=>draw(art.scene(p,'mini'),0);
  const base=mini(ore);
  assert.deepEqual(base,mini({...ore,role:0,row:1,hit:true,refund:false}));
  for(const slot of [0,1,2,3]){
    const shapes=[0,1,2,4,8,16,32].map(skin=>mini({...ore,skin,slot}).signature);
    assert.equal(new Set(shapes).size,7);
  }
  const kinds=[0,1,2,3].map(slot=>mini({...ore,slot}).signature);
  assert.equal(new Set(kinds).size,4);
});
test('四种鉴石方式均在接触后显印，回声随结构变化，节能和关闭震动不影响答案',()=>{
  const forms=new Set();
  for(const tool of [0,1,2,3]){
    const scenes=[0,1,2].map(role=>art.scene(Object.freeze({...ore,role,tool}),'inspect'));
    const before=draw(scenes[0],scenes[0].hit-20);forms.add(before.signature);
    for(const [i,scene] of scenes.entries()){
      assert.deepEqual(draw(scene,scene.hit-20),before);
      assert.equal(scene.rate,0);
      assert.ok(scene.cues.every(([at,key,volume],j)=>at>=0&&at<scene.duration&&
        (!j||at>scene.cues[j-1][0])&&key&&volume>0&&volume<=1));
      assert.equal(scene.cues.filter(([at])=>at>=scene.hit).length,i===2?2:1);
      const a=draw(scene,scene.hit+300),b=draw(scene,scene.hit+300,{eco:true,shake:false});
      assert.equal(a.labels,['厚底','平料','星胎'][i]);assert.equal(b.labels,a.labels);
      assert.ok(b.calls<a.calls);
      assert.deepEqual(draw(scene,0,{reduced:true}),draw(scene,scene.duration,{reduced:true}));
    }
  }
  assert.equal(forms.size,4);
});
test('开窗前不泄露成色、开窗后不泄露石心，切空、回本、十倍与三十倍有独立终帧',()=>{
  const open=art.scene(ore,'open');
  assert.deepEqual(draw(open,open.hit-10),draw(art.scene({...ore,row:0},'open'),open.hit-10));
  assert.deepEqual(draw(open,open.hit+400),draw(art.scene({...ore,hit:true},'open'),open.hit+400));
  const finales=[0,100,140,300,1000,3000].map(r=>{
    const s=art.scene(ore,'cut',r);
    for(const t of [0,s.hit*.34,s.hit-60,s.hit,s.hit+66,s.hit+305])draw(s,t);
    return draw(s,s.duration);
  });
  assert.equal(new Set(finales.map(f=>f.signature)).size,6);
  assert.deepEqual(finales.map(f=>f.labels),['一场空','','','','紫气东来','逆天改命']);
});
test('石坊音效按游戏音量通道播放，退后台、静音、暂停、减少动态均不发声',()=>{
  const {document}=parseHTML('<html><body><dialog id="rite"></dialog><dialog id="popup"></dialog></body></html>');
  const window={YunScenery:{}},prefs={state:{quiet:false},settings:{ui:50,ding:50}},calls=[];
  const ctx=vm.createContext({window,document});
  vm.runInContext(fs.readFileSync(require.resolve('../rites.js'),'utf8'),ctx);
  const fx=window.YunRites.create({read:()=>prefs,sound:{hit:(...args)=>calls.push(args)}});
  const send=msg=>fx.journey('stoneCue',.5,msg);
  send('bladeRing');send('coin');
  prefs.settings.ding=0;send('gem');
  for(const [obj,k] of [[document,'hidden'],[prefs,'paused'],[prefs,'reduced'],[prefs.state,'quiet']]){
    obj[k]=true;send('bladeRing');obj[k]=false;
  }
  prefs.settings.ui=0;send('ironKnock');
  assert.deepEqual(calls,[['bladeRing','ui',.5],['coin','ding',.5]]);
});
