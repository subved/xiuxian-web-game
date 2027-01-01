'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {readFileSync,existsSync}=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const read=name=>readFileSync(path.join(root,name),'utf8');

test('正式版按需加载战斗引擎，测试页仅在开发环境提供',async()=>{
  const page=read('index.html');
  const trial=await (await import('../scripts/trial.mjs')).trialPage(page);
  const shared=[...page.matchAll(/(?:src|href)="([^"]+\.(?:js|css|webp)(?:\?[^"]+)?)"/g)].map(m=>m[1]);
  for(const url of shared)assert.ok(trial.includes('"../'+url+'"'),url);
  const models=['treasures','temper','stone-collection','paths','road','dungeon','bonds','wild-combat','wild','furnace','duo-training','duo-atlas','duo','duo-stories','duo-events','caravan','world'].map(n=>n+'.js');
  const worker=read('settlement.worker.js');
  if(process.env.GAME_DIST){
    const {packs}=JSON.parse(read('release.json'));
    const model=shared.find(u=>u.startsWith('pack/model-'));
    assert.deepEqual(packs[model],models);
    assert.ok(worker.includes(model));
    assert.ok(packs[shared.find(u=>u.startsWith('pack/client-'))].includes('friends.js'));
    assert.deepEqual(packs[shared.find(u=>u.startsWith('pack/style-'))],['style.css','journey.css','stone-collection.css','senses.css','friends.css','wall.css','duo.css','duo-atlas.css','wild.css']);
    assert.equal(shared.filter(u=>u.endsWith('.js')||u.includes('.js?')).length,5);
    assert.ok(shared.every(u=>u.startsWith('pack/')));
    assert.ok(page.indexOf('pack/launch-')<page.indexOf('pack/client-'));
    assert.deepEqual(packs[shared.find(u=>u.startsWith('pack/launch-'))],['vault.js','cloud.js','game.js']);
    // The atlas is loaded on demand from its own metadata. It must not
    // increase the number of initial scripts or stylesheets.
    const atlas=page.match(/<meta name="atlas" content="([^"]+)">/)[1].split(' ');
    assert.equal(atlas.length,2);
    assert.deepEqual(packs[atlas[0]],['atlas-data.js','atlas-ui.js']);
    assert.deepEqual(packs[atlas[1]],['atlas.css']);
    assert.ok(atlas.every(file=>!shared.includes(file)));
    for(const [file,parts] of Object.entries(packs)){
      assert.ok(shared.includes(file)||atlas.includes(file));
      assert.ok(!parts.some(p=>shared.some(u=>u.startsWith(p+'?'))));
      if(file.endsWith('.js'))assert.equal(read(file),parts.map(read).join('\n;\n'));
    }
  }else{
    for(const file of models)assert.ok(worker.includes(shared.find(u=>u.startsWith(file+'?'))));
  }
  for(const file of ['orchestra','timbres','training-sfx','soundscape']){
    const url=process.env.GAME_DIST?shared.find(u=>u.startsWith(file==='timbres'?'pack/timbres-':'pack/sound-')):
      shared.find(u=>u.startsWith(file+'.js?'));
    assert.ok(url);
    if(!process.env.GAME_DIST)assert.ok(read('listen.html').includes(url),url);
  }
  assert.ok(!page.includes('engine.js'));
  assert.ok(!page.includes('art/fate.webp'));
  if(process.env.GAME_DIST){
    const {engine}=JSON.parse(read('release.json'));
    assert.ok(page.includes('data-engine="'+engine+'"'));
    assert.ok(read(engine).includes('YunPixiFactory'));
    assert.ok(!read(engine).includes('YunLabPainter'));
    assert.doesNotMatch(page,/data-lab="on"|id="trialBar"|data-edition="pixi"/);
    for(const name of ['pixi','lab','listen.html','listen.js','listen.css'])
      assert.equal(existsSync(path.join(root,name)),false,name);
  }else assert.ok(read('battle.js').includes('pixi/'+trial.match(/src="(engine\.js\?[^"]+)"/)[1]));
});

test('战斗分辨率按画质提升，受设备密度、长宽和总像素限制',()=>{
  const {battleDpr}=require(path.join(root,'landscape.js')).YunScenery;
  for(const [quality,eco,expected] of [[0,true,1],[0,false,1.5],[1,false,2.25],[2,false,3]]){
    assert.equal(battleDpr(390,240,{quality,eco},3.5),expected);
  }
  const high={quality:2,eco:false};
  assert.equal(battleDpr(390,240,high,2.625),2.625);
  for(const [w,h] of [[1024,128],[128,768],[750,500]]){
    assert.equal(battleDpr(w,h,high,3),2,w+'×'+h);
  }
});

function battleLoader(){
  const urls=[];
  let frame,now=0;
  const arena={dataset:{}};
  const settings={fps:30,quality:1};
  const display={state:{sex:'male',speed:3},view:'zones',settings,reduced:false};
  const canvas={parentElement:arena,clientWidth:390,clientHeight:240,dataset:{zone:'0'}};
  const window={YunBattle:{frame:()=>true},Image:class{
    set src(url){urls.push(url);this.onload()}
  }};
  const document={documentElement:{dataset:{}},getElementById:()=>canvas,
    createElement:()=>canvas,querySelector:()=>canvas};
  const ctx=vm.createContext({window,document,requestAnimationFrame:cb=>frame=cb,setTimeout:cb=>cb()});
  for(const name of ['motion.js','landscape.js'])vm.runInContext(read(name),ctx);
  const scene=window.YunScenery;
  scene.start(()=>display);
  return {scene,urls,draw(mob,{portraits=false,reduced=false}={}){
    arena.dataset.mob=String(mob);
    settings.portraits=portraits;display.reduced=reduced;
    frame(now+=1000);
  }};
}

test('关闭动态效果跳过妖兽动作图，原地恢复时按需加载一次',()=>{
  const {scene,urls,draw}=battleLoader();
  draw(35,{reduced:true});
  assert.equal(scene.ready(35,false,true),true);
  assert.equal(scene.ready(35,false),false);
  const actions=()=>urls.filter(u=>u.includes('duel8.webp')).length;
  assert.equal(actions(),0);
  draw(35);draw(35);
  assert.equal(scene.ready(35,false),true);
  assert.equal(actions(),1);
});

test('头像模式只请求当前对手和共用立绘，切回全身后按需加载动作',()=>{
  const {scene,urls,draw}=battleLoader();
  const names=(from=0)=>urls.slice(from).map(url=>path.basename(url.split('?')[0],'.webp')).sort();
  const portraits={portraits:true};
  draw(32,portraits);
  assert.deepEqual(names(),['realmscapes','wanderer','wilds']);
  assert.equal(scene.ready(32,false,false,true),true);
  assert.equal(scene.ready(32,false),false);
  draw(31,portraits);draw(35,portraits);draw(35,portraits);
  assert.deepEqual(names(),['ancient-lords','mountain-lords','realmscapes','wanderer','wilds']);
  assert.equal(scene.ready(35,false,false,true),true);
  const before=urls.length;
  draw(35);draw(35,portraits);draw(35);
  assert.equal(scene.ready(35,false),true);
  assert.deepEqual(names(before),['duel8','legends8','sword-jade']);
  assert.deepEqual(urls.slice(before),['art/sword-jade.webp?v=v14.4','art/legends8.webp?v=v14.5','art/duel8.webp?v=v14.5']);
});

test('四只妖兽共用一组，十处秘境各自连战第二轮不再申请图片',()=>{
  for(const zone of require(path.join(root,'world.js')).zones){
    const {scene,urls,draw}=battleLoader();
    for(const mob of zone.mobs)draw(mob);
    const count=urls.length;
    assert.equal(count,2+2*new Set(zone.mobs.map(mob=>mob>>2)).size,zone.name);
    for(const mob of zone.mobs){
      assert.ok(scene.ready(mob,false),zone.name);
      draw(mob);
    }
    assert.equal(urls.length,count,zone.name);
  }
});

test('切换到第九组时只淘汰最久未用的待机和动作图',()=>{
  const {scene,draw}=battleLoader();
  for(let i=0;i<8;i++)draw(i*4);
  draw(1);draw(32);
  assert.equal(scene.ready(0,false),true);
  assert.equal(scene.revision('legends1'),0);
  assert.equal(scene.revision('duel1'),0);
  assert.equal(scene.ready(32,false),true);
});

test('随行道友只加载本人对应的画质素材，复用同一画格，换人和离场不残留',()=>{
  const urls=[],crop=[];
  const window={Image:class{
    set src(url){
      urls.push(url);this.naturalWidth=url.includes('dot/c')?576:url.includes('bonds/a')?1008:128;this.onload();
    }
  }};
  const g=new Proxy({drawImage(...args){crop.push(args.slice(1,5))}},{get:(t,k)=>t[k]||(()=>{})});
  const document={documentElement:{dataset:{}},createElement:()=>({getContext:()=>g})};
  const ctx=vm.createContext({window,document});
  for(const name of ['motion.js','landscape.js'])vm.runInContext(read(name),ctx);
  const art=window.YunScenery;
  const f={arena:{id:'liveArena',dataset:{}},settings:{dots:true},time:0,density:2,reduced:false};
  const a={r:49,x:103,y:77},draw=()=>art.follower(f,a);
  assert.equal(draw(),null);assert.equal(urls.length,0);
  Object.assign(f.arena.dataset,{follower:'20',face:'bonds/i20'});
  const first=draw();
  assert.ok(first.x<a.x&&first.dots&&first.foot>0);
  assert.match(urls[0],/dot\/c6\.webp/);assert.deepEqual(crop[0],[0,192,96,96]);
  f.time=.6;const next=draw();
  assert.equal(first.image,next.image);assert.notEqual(first.y,next.y);
  assert.equal(crop.length,1);
  f.reduced=true;const still=draw().y;f.time=1;assert.equal(draw().y,still);
  f.settings.dots=false;const body=draw();
  assert.notEqual(body.image,first.image);assert.match(urls[1],/bonds\/a20\.webp/);
  f.settings.portraits=true;assert.equal(draw().foot,0);assert.equal(urls[2],'art/bonds/i20.webp');
  Object.assign(f.arena.dataset,{follower:'0',face:'bonds/v20.87/i0'});
  assert.ok(draw());assert.equal(urls[3],'art/bonds/v20.87/i0.webp');
  f.arena.id='previewArena';assert.equal(draw(),null);
  f.arena.id='liveArena';delete f.arena.dataset.follower;
  assert.equal(draw(),null);assert.equal(urls.length,4);
});
