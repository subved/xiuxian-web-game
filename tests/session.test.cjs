'use strict';
// Drive game.js with a controlled clock and the real visibility and save handlers.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const G=require('../world.js');
const source=fs.readFileSync(require.resolve('../game.js'),'utf8');
const half=()=>.5;

function session(start,novice=false,runtime){
  const s=G.fresh(0,half);
  G.chooseRole(s,'female','初夏');s.auto=novice;s.lv=novice?0:26;
  G.start(s,0);s.run.enemy=1;
  let now=start,save=JSON.stringify(s),interval;
  const nodes={},events={},pending=[];
  const node=id=>nodes[id]??={
    style:{},dataset:{},classList:{toggle(){}},setAttribute(){},addEventListener(){},
    querySelector:()=>({}),getContext:()=>null,append(){},
    showModal(){this.open=true},close(){this.open=false}
  };
  const document={hidden:false,createElement:()=>({remove(){}}),body:node('body'),getElementById:node,addEventListener:(key,fn)=>{events[key]=fn}};
  const window={Yun:G,YunRuntime:runtime,YunAlchemy:()=>({cancel(){},suppress:()=>false}),YunJourney:()=>({alert:()=>false,notices:()=>''}),addEventListener:(key,fn)=>{events[key]=fn}};
  const key='yunxiu.save.v3';
  const localStorage={getItem:k=>k===key?save:null,setItem(k,v){if(k===key)save=v}};
  vm.runInNewContext(source,{
    document,window,localStorage,Date:class extends Date{static now(){return now}},
    Math:Object.assign(Object.create(Math),{random:half}),performance:{now:()=>0},
    setInterval(fn){interval=fn},clearTimeout(){},setTimeout(fn){pending.push(fn)}
  });
  return {
    read:()=>JSON.parse(save),node,dialog:node('popup'),
    tick(ms){now+=ms;interval()},
    visibility(ms,hidden){now+=ms;document.hidden=hidden;events.visibilitychange()},
    externalWrite(){events.storage({key,newValue:'remote'})},
    flush(){while(pending.length)pending.shift()()}
  };
}
test('载入、短暂切后台和回到前台按各段真实可见状态推进，不丢半个回合',()=>{
  const p=session(210);
  assert.equal(p.read().run.elapsed,210);
  p.visibility(200,true);assert.equal(p.read().run.elapsed,810);
  p.tick(200);assert.equal(p.read().clock,410);
  p.visibility(37,false);assert.equal(p.read().run.elapsed,1047);
  p.visibility(1,true);assert.equal(p.read().run.reward.kills,1);
  assert.equal(p.read().run.elapsed,0);assert.equal(p.read().speed,3);
  p.visibility(1049,false);assert.equal(p.read().run.elapsed,1049);
  p.visibility(1,true);assert.equal(p.read().run.elapsed,2);
});
test('短时重载战斗不会弹出空的离线报告，长时离线分帧按一倍结算后自动恢复三倍',()=>{
  const short=session(1051);
  assert.equal(short.read().run.reward.kills,1);assert.ok(!short.dialog.open);
  const gap=2*3600000+17,p=session(gap);
  assert.equal(p.read().clock,0);
  p.flush();
  assert.equal(p.read().run.elapsed,gap%1050);
  assert.match(p.dialog.innerHTML,/秘境离线 2小时 · 1 倍速/);
  assert.equal(p.read().speed,3);
  p.visibility(91,true);
  assert.equal(p.read().run.elapsed,(gap+91*3)%1050);
});
test('后台暂停了离线结算时，恢复后等待的时间也不能按三倍追补',()=>{
  const gap=3600000,p=session(gap);
  p.visibility(0,true);p.visibility(23671,false);p.flush();
  p.tick(0);
  assert.equal(p.read().run.elapsed,(gap+23671)%1050);
  p.visibility(100,true);
  assert.equal(p.read().run.elapsed,(gap+23671+300)%1050);
});

test('新手开局按真实静修速度预估，修为满后正常升重',()=>{
  const p=session(0,true);
  assert.equal(p.node('rank').textContent,'炼气一重');
  assert.equal(p.node('rankEta').textContent,'约39秒升重');
  assert.equal(p.node('xpPct').textContent,'46%');
  p.visibility(20000,true);p.visibility(28000,false);
  assert.equal(p.node('rank').textContent,'炼气二重');
});

test('离线修为达到筑基要求时在归山报告中提供筑基入口',()=>{
  const p=session(0,true);
  p.visibility(50*60000,true);p.flush();
  assert.equal(p.read().lv,5);
  p.visibility((15*60+10)*60000,false);p.flush();
  assert.equal(p.read().lv,8);
  assert.match(p.dialog.innerHTML,/突破筑基/);
  assert.equal(p.read().speed,3);
});

function controlledWorker(){
  let complete,fail,cancelled=false;
  return {
    startReplay(input,progress,done,fallback){
      const request=JSON.parse(JSON.stringify(input));
      complete=()=>{
        const {state,now,offline}=request;
        const report=G.advance(state,now,half,{offline});
        done({state,report});
      };
      fail=fallback;progress(.55);
      return ()=>{cancelled=true};
    },
    done(){complete()},fail(){fail()},cancelled:()=>cancelled
  };
}
test('Worker 结算中继续切换前后台，按可见状态排队，全部结束才保存',()=>{
  const runtime=controlledWorker(),gap=3600100,p=session(gap,false,runtime);
  p.flush();assert.equal(p.node('replayProgress').value,55);
  p.visibility(19,true);p.visibility(80100,false);p.visibility(50,true);
  assert.equal(p.read().clock,0);
  runtime.done();assert.equal(p.read().clock,0);p.flush();
  assert.equal(p.read().clock,gap+19+80100+50);
  assert.equal(p.read().run.elapsed,(gap+19*3+80100+50*3)%1050);
  assert.match(p.dialog.innerHTML,/秘境离线 1小时1分 · 1 倍速/);
});
test('Worker 故障从结算前状态回退，外部页面写入后丢弃返回的结果',()=>{
  const gap=3600001,r=controlledWorker(),p=session(gap,false,r);
  p.flush();r.fail();p.flush();
  const reference=session(gap);reference.flush();
  assert.deepEqual(p.read(),reference.read());
  const r2=controlledWorker(),other=session(gap,false,r2);
  other.flush();other.externalWrite();assert.equal(r2.cancelled(),true);
  r2.done();other.flush();
  assert.equal(other.read().clock,0);assert.ok(!other.node('settling').open);
});
