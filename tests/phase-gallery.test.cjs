'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {parseHTML}=require('linkedom');
const {G,role}=require('./game-ui.cjs');
const read=name=>fs.readFileSync(path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'),name+'.js'),'utf8');
const js=read('elements')+'\n'+read('presentation');
function demo(active=[],reduced=false){
  const {document}=parseHTML('<html><body><dialog id="popup"></dialog></body></html>');
  const model={state:{...role(),active,reduced},view:'spells',modal:''};
  const events=[],window={
    YunRuntime:{createQuality:()=>({current:()=>({quality:1})})},
    YunSound:{create:()=>({})},YunRites:{create:()=>({})},
    YunScenery:{ready:()=>true},YunFX:{play:(host,{event})=>events.push(event)}
  };
  vm.runInNewContext(js,{window,document,navigator:{},matchMedia:()=>({matches:false}),performance,clearTimeout});
  const get=selector=>document.querySelector(selector);
  const fx=window.YunPresentation.create({G,get:()=>model,
    btn:(action,label,style,id,off)=>`<button data-a="${action}" data-id="${id}" class="${style}" ${off?'disabled':''}>${label}</button>`,
    popup:(title,html,key)=>{model.modal=key;get('#popup').innerHTML=html}
  });
  return {act:fx.action,events,get,state:model.state};
}
test('每种五行合参直接演示当前选择，两种装配次序均遵循相生和相克方向',()=>{
  const d=demo([0,3]),before=structuredClone(d.state);
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const link=G.resonance([G.schoolArts[i][0].id,G.schoolArts[j][1].id]);
    d.act('elements',i*10+j);
    assert.equal(d.get('#artName').textContent,link.name);
    assert.equal(d.get('[data-a=elements]').dataset.id,String(10*link.from+link.to));
    assert.equal(d.get('#artText').textContent,link.effect);
    assert.equal(d.get('.artKinds .selected').textContent,{same:'同源',grow:'相生',counter:'相克'}[link.kind]);
    assert.deepEqual(d.events.at(-1).arts.link,link);
  }
  assert.equal(d.events.length,25);assert.deepEqual(d.state,before);
});
test('十组连招直接选中，保留流光剑影追击和蒸腾两态，切换后按当前招式重播',()=>{
  const d=demo();
  for(const [chain,[name]] of Object.entries(G.duos)){
    d.act('elements',100+Number(chain));
    assert.equal(d.get('.artPicks .selected').textContent,name);
    assert.equal(d.get('[data-a=elements]').dataset.id,String(100+Number(chain)));
    const event=d.events.at(-1);
    assert.equal(event.arts.chain,chain);
    if(chain==='03')assert.equal(event.follow.chain,'echo');
    if(chain==='34')assert.equal(event.follow.hot,true);
  }
  d.act('artSection',2);d.act('artPick',3);
  const link=d.events.at(-1).arts.link;
  assert.equal(link.kind,'grow');d.act('artReplay');
  assert.equal(d.get('[data-a=elements]').dataset.id,String(10*link.from+link.to));
  assert.equal(d.events.at(-1).arts.link,link);
});
test('未指定或无效选择时预览当前组合，未装满时选金行同源，关闭动态效果仍能阅读和切换',()=>{
  const d=demo([12,3,0]);
  for(const code of [undefined,-1,999,19,null,NaN]){
    d.act('elements',code);assert.equal(d.get('#artName').textContent,'木生火');
  }
  const quiet=demo([3],true);quiet.act('elements');
  assert.equal(quiet.get('#artName').textContent,'金行同源');
  assert.ok(quiet.get('[data-a=fx-artReplay]').disabled);
  quiet.act('elements',134);quiet.act('artReplay');
  assert.match(quiet.get('#artName').textContent,/蒸腾/);
  assert.equal(quiet.events.length,0);
});
