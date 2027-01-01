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
  assert.deepEqual(finales.map(f=>f.labels),['一场空','','小有所获1.4 倍','灵玉现世3 倍','紫气东来10 倍','逆天改命30 倍']);
});
test('石坊音效按游戏音量通道播放，退后台、静音、暂停、减少动态均不发声',()=>{
  const {document}=parseHTML('<html><body><dialog id="rite"></dialog><dialog id="popup"></dialog></body></html>');
  const window={YunScenery:{},YunTimbres:require('../timbres.js').YunTimbres},prefs={state:{quiet:false},settings:{ui:50,ding:50}},calls=[];
  const ctx=vm.createContext({window,document});
  vm.runInContext(fs.readFileSync(require.resolve('../rites.js'),'utf8'),ctx);
  const fx=window.YunRites.create({read:()=>prefs,sound:{hit:(...args)=>calls.push(args)}});
  const send=msg=>fx.journey('stoneCue',.5,msg);
  send('bladeRing');send('coin');send('oreSky');
  prefs.settings.ding=0;send('gem');send('oreJade');send('oreShower');
  for(const [obj,k] of [[document,'hidden'],[prefs,'paused'],[prefs,'reduced'],[prefs.state,'quiet']]){
    obj[k]=true;send('bladeRing');obj[k]=false;
  }
  prefs.settings.ui=0;send('ironKnock');
  assert.deepEqual(calls.map(args=>args.slice(0,3)),[['bladeRing','ui',.5],['coin','ding',.5],['oreSky','ding',.5]]);
  assert.ok(calls.every(args=>args[5]==='stone'));
});
test('仅净赚触发飞玉与入袋声，出售、封本、全取的实际收益和档位一致',()=>{
  const cases=[['sell',75,0],['sell',100,0],['sell',125,1],['sell',600,3],
    ['cut',0,0],['cut',50,0],['cut',100,0],['cut',110,1],['cut',300,2],
    ['cut',700,3],['cut',1000,4],['cut',2600,4],['cut',3000,5]];
  for(const [type,rate,tier] of cases){
    const p=Object.freeze({...ore,cost:3000}),s=art.scene(p,type,rate);
    assert.equal(s.tier,tier);
    assert.equal(s.cues.some(([,k])=>k==='oreCatch'),rate>100);
    assert.ok(s.cues.every(([at,,vol],i)=>at>=0&&at<s.duration&&vol>0&&vol<=1&&(!i||at>s.cues[i-1][0])));
    assert.doesNotMatch(draw(s,s.hit-1).labels,/净赚/);
    const end=draw(s,s.duration);
    if(tier)assert.equal(end.labels,art.outcome(rate)+'净赚 +'+(30*(rate-100)).toLocaleString('en-US')+' 灵石');
    else assert.doesNotMatch(end.labels,/净赚/);
    assert.equal(draw(s,0,{reduced:true}).labels,end.labels);
    assert.equal(draw(s,s.duration,{eco:true,shake:false}).labels,end.labels);
    for(const dt of [0,1,15,145,300,580])draw(s,s.hit+dt);
  }
});
test('石坊专属合成音非静音且无削波，播放日程不提前揭示石心',()=>{
  const V=require('../timbres.js').YunTimbres;
  const keys=['oreDraw','oreKnock','oreBreak','oreGlass','oreJade','oreSun','oreSky','oreShower','oreCatch'];
  const samples=keys.map(key=>V.material(key));
  for(const a of samples){
    assert.ok(a.every(x=>Number.isFinite(x)&&Math.abs(x)<1));
    assert.ok(a.some(x=>Math.abs(x)>.45));
    assert.equal(Math.abs(a[0])+Math.abs(a.at(-1)),0);
  }
  assert.equal(new Set(samples.map(a=>Buffer.from(a.buffer).toString('base64'))).size,keys.length);
  for(const type of ['open','inspect']){
    const cues=hit=>art.scene({...ore,hit},type).cues;
    assert.deepEqual(cues(false),cues(true));
  }
});
test('掉帧前按音频时钟预约入袋声，跨过目标帧不漏播也不重复',()=>{
  const s=art.scene(ore,'cut',3000),events=[];
  const play=(...args)=>events.push(args);
  const when=s.cues.at(-1)[0];
  let index=art.queueCues(s,s.cues.length-1,when-751,play);
  assert.equal(events.length,0);
  index=art.queueCues(s,index,when-675,play);
  assert.deepEqual(events,[['stoneCue',.71,'oreCatch',.675]]);
  assert.equal(art.queueCues(s,index,when+181,play),s.cues.length);
  assert.equal(events.length,1);
});
