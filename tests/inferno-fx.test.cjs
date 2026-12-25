'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),vm=require('node:vm');
const {YunMotion}=require('../motion.js');
const script=new vm.Script(readFileSync(require.resolve('../combat-fx.js'),'utf8'));

// Exercise the production turn clock and overlay without a DOM or a graphics driver.
function stage({gpu=false,sprites=false}={}){
  const frames=[],calls=[],clones=[],stack=[],reduced={matches:false};
  const pen=new Proxy({globalAlpha:1},{
    get(target,key){
      if(key in target)return target[key];
      return (...args)=>{
        for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),key);
        calls.push([key,...args]);
        if(key==='save')stack.push(target.globalAlpha);
        if(key==='restore'){assert.ok(stack.length);target.globalAlpha=stack.pop()}
        if(key==='measureText')return {width:30};
        if(key.startsWith('create'))return {addColorStop(){}};
      };
    }
  });
  const host={id:'liveArena',dataset:{mob:'35'},
    getBoundingClientRect:()=>({left:0,top:0,width:330,height:168}),
    querySelector:sel=>({getBoundingClientRect:()=>({left:sel==='.unit.enemy .rim'?207:45,top:44,width:78,height:78})}),
    append(c){c.isConnected=true;c.parentNode=this;this.canvas=c}
  };
  const document={hidden:false,createElement:()=>({
    getContext:()=>pen,setAttribute(){},remove(){this.isConnected=false;this.parentNode=null}
  })};
  const window={YunMotion,YunBattle:{cast:()=>gpu},YunScenery:{
    strike(){},beat:YunMotion.beat,paintMonster(c,size,id,frame){clones.push([id,frame]);return sprites}
  }};
  const math=Object.create(Math,{random:{value(){assert.fail('rendering consumed randomness')}}});
  script.runInNewContext({window,document,Math:math,performance:{now:()=>0},matchMedia:()=>reduced,
    devicePixelRatio:1,requestAnimationFrame:f=>frames.push(f)});
  function play(inferno,options={},extra={}){
    const event=Object.freeze({boss:true,skill:'普攻',incoming:1200,damage:2400,
      inferno:inferno&&Object.freeze(inferno),...extra});
    window.YunFX.play(host,{event,...options});
  }
  function tick(ms){
    calls.length=0;frames.shift()(ms);
    assert.equal(stack.length,0);
    return JSON.stringify(calls);
  }
  return {host,document,reduced,play,tick,frames,clones};
}

test('十个炼狱首领在普通、Pixi 和 3 倍省电战斗中各有独立的绘制轨迹',()=>{
  for(const options of [{speed:1},{speed:3,dots:true},{speed:3,quality:0,fps:15,eco:true}]){
    const {play,tick}=stage({gpu:!!options.dots});
    for(const fx of ['ready','hit','break']){
      const traces=new Set();
      for(let z=0;z<10;z++){
        play({z,fx,n:2},options);
        const duration=YunMotion.duration(options.speed);
        const first=tick(duration*.46),second=tick(duration*.74);
        assert.notEqual(first,second);
        traces.add(second);
        tick(duration);
      }
      assert.equal(traces.size,10);
    }
  }
});

test('双狼与狐影复用当前首领图集，破影后仅留下实际剩余的分身',()=>{
  const {host,play,tick,clones}=stage({sprites:true});
  play({z:0,fx:'hit',n:2});tick(520);tick(867);
  host.dataset.mob='2';
  play({z:8,fx:'break',n:1});tick(610);tick(867);
  play({z:8,fx:'break',n:0});tick(610);
  assert.deepEqual(clones,[[35,1],[35,1],[2,0]]);
});

test('减弱动态、后台和普通敌人不播放炼狱效果，连战替换旧帧并复用画布',()=>{
  const {host,document,reduced,play,tick,frames,clones}=stage({sprites:true});
  const mark={z:0,fx:'hit',n:2};
  reduced.matches=true;play(mark);reduced.matches=false;
  document.hidden=true;play(mark);document.hidden=false;
  assert.equal(frames.length,0);
  play(mark);const first=host.canvas;
  play(mark,{}, {boss:false});
  assert.equal(first,host.canvas);
  tick(560);tick(560);
  assert.equal(frames.length,1);
  assert.deepEqual(clones,[]);
  host.dataset.mob='39';tick(610);
  assert.equal(frames.length,0);
  assert.equal(first.isConnected,false);
});
