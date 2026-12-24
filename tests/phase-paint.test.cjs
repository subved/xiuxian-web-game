'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const G=require(path.join(base,'world.js'));
const window={Yun:G};
const scope=vm.createContext({window});
vm.runInContext('Math.random=()=>{throw Error("绘制不应使用战斗随机数")}',scope);
vm.runInContext(fs.readFileSync(path.join(base,'elements.js'),'utf8'),scope);

function frame(arts,t,small){
  const calls=[],stack=[],gradient={addColorStop(){}};
  const ctx=new Proxy({globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){
    assert.ok(stack.length);this.globalAlpha=stack.pop();
  }},{
    get(target,k){
      if(k in target)return target[k];
      return (...args)=>{
        for(const n of args)if(typeof n==='number')assert.ok(Number.isFinite(n),k);
        calls.push([k,...args]);
        if(k==='createRadialGradient')return gradient;
      };
    }
  });
  window.YunElements.paintSeal(ctx,arts,t,small?250:540,small?104:126,small);
  assert.equal(stack.length,0);assert.equal(ctx.globalAlpha,1);
  return calls;
}

test('合参法印遵循相生相克的实际方向，换序不反转轨迹',()=>{
  for(const [i,group] of G.schoolArts.entries()){
    for(const other of G.schoolArts.slice(i+1)){
      const ids=[group[0].id,other[0].id],link=G.resonance(ids);
      assert.deepEqual(frame({link},.23,false),frame({link:G.resonance(ids.reverse())},.23,false));
    }
  }
  assert.deepEqual(frame({},.6,false),[]);
});

test('十五种合参、十组连招、剑影追击与蒸腾爆发各自成印，省电、静态帧、结束帧仍可分辨',()=>{
  const effects=Object.keys(G.duos).map(chain=>({chain}));
  effects.push({chain:'echo'},{chain:'34',hot:true});
  for(const [i,group] of G.schoolArts.entries())for(const other of G.schoolArts.slice(i))
    effects.push({link:G.resonance([group[0].id,other[1].id])});
  assert.equal(effects.length,27);
  for(const small of [false,true]){
    const still=new Set(),end=new Set();
    for(const arts of effects){
      Object.freeze(arts);
      const start=frame(arts,.21,small),middle=frame(arts,.6,small),stop=frame(arts,1,small);
      assert.ok(start.length>10&&middle.length>70&&stop.length>70);
      if(small)assert.ok(middle.every(([action])=>action!=='createRadialGradient'));
      assert.deepEqual(frame(arts,.6,small),middle);
      still.add(JSON.stringify(middle));end.add(JSON.stringify(stop));
    }
    assert.equal(still.size,effects.length);assert.equal(end.size,effects.length);
  }
});
