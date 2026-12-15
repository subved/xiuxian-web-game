'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const read=name=>readFileSync(path.join(root,name),'utf8');

test('正式版、试玩版、试听和离线结算共用相同资源地址',async()=>{
  const page=read('index.html');
  const trial=process.env.GAME_DIST?read('pixi/index.html'):
    await (await import('../scripts/trial.mjs')).trialPage(page);
  const shared=[...page.matchAll(/(?:src|href)="([^"]+\.(?:js|css|webp)\?[^"]+)"/g)].map(m=>m[1]);
  for(const url of shared)assert.ok(trial.includes('"../'+url+'"'),url);
  for(const file of ['paths','road','world','orchestra','timbres','soundscape']){
    const url=shared.find(u=>u.startsWith(file+'.js?'));
    assert.ok(url);
    const target=['paths','road','world'].includes(file)?'settlement.worker.js':'listen.html';
    assert.ok(read(target).includes(url),url);
  }
  assert.ok(!page.includes('engine.js'));
  assert.ok(!page.includes('art/fate.webp'));
  assert.ok(read('battle.js').includes('pixi/'+trial.match(/src="(engine\.js\?[^"]+)"/)[1]));
});

test('关闭动态效果跳过妖兽动作图，原地恢复时按需加载一次',()=>{
  const urls=[];
  let frame,reduced=true;
  const arena={dataset:{mob:'35'}};
  const canvas={parentElement:arena,clientWidth:390,clientHeight:240,dataset:{zone:'0'}};
  const window={YunBattle:{frame:()=>true},Image:class{
    set src(url){urls.push(url);this.onload()}
  }};
  const document={documentElement:{dataset:{}},getElementById:()=>canvas,
    createElement:()=>canvas,querySelector:()=>canvas};
  const ctx=vm.createContext({window,document,requestAnimationFrame:cb=>frame=cb,setTimeout:cb=>cb()});
  for(const name of ['motion.js','landscape.js'])vm.runInContext(read(name),ctx);
  const scene=window.YunScenery;
  scene.start(()=>({state:{sex:'male',speed:3},view:'zones',settings:{fps:30},reduced}));
  frame(1000);
  assert.equal(scene.ready(35,false,true),true);
  assert.equal(scene.ready(35,false),false);
  const actions=()=>urls.filter(u=>u.includes('duel2.webp')).length;
  assert.equal(actions(),0);
  reduced=false;frame(2010);frame(2100);
  assert.equal(scene.ready(35,false),true);
  assert.equal(actions(),1);
});
