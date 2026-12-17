'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const G=require(path.join(base,'world.js'));
function stage(dataset={},connection){
  let now=0,step;
  const images=[],attrs=new Set();
  const arena={dataset:{},hasAttribute:k=>attrs.has(k),toggleAttribute:(k,on)=>on?attrs.add(k):attrs.delete(k)};
  const canvas={parentElement:arena,dataset:{},clientWidth:390,clientHeight:230};
  const display={view:'zones',state:{sex:'female',speed:3},settings:{fps:30,quality:1,portraits:false}};
  const document={documentElement:{dataset},getElementById:()=>canvas,createElement:()=>canvas,querySelector:()=>canvas};
  const window={navigator:{connection},Yun:G,YunBattle:{frame:()=>true,leave(){}},Image:class {
    set src(url){
      this.url=url;
      this.name=path.basename(url.split('?')[0],'.webp');
      this.naturalWidth=this.name.startsWith('entry-')?480:1280;
      this.naturalHeight=this.name.startsWith('entry-')?384:320;
      images.push(this);
    }
  }};
  const ctx=vm.createContext({window,document,performance:{now:()=>now},Date:class extends Date{static now(){return now}},
    requestAnimationFrame:cb=>step=cb,setTimeout:cb=>cb()});
  for(const name of ['motion','landscape'])vm.runInContext(fs.readFileSync(path.join(base,name+'.js'),'utf8'),ctx);
  const art=window.YunScenery;
  art.start(()=>display);
  const latest=k=>images.filter(x=>x.name===k).at(-1);
  const tick=(ms=100)=>step(now+=ms);
  function meet(z,w,extra={}){
    display.view='zones';display.state.run={z,w,...extra};
    canvas.dataset.zone=String(z);arena.dataset.mob=String(G.foe(display.state.run).id);
    tick();
  }
  function draw(){
    const calls=[];
    const g={save(){},restore(){},drawImage(img,x,y,w){calls.push([img.name,x/w+y/w*(img.name.startsWith('entry-')?5:4)])}};
    // If the old vector figure is called, this deliberately small context fails.
    art.paintHero(g,120,display.state.sex==='female',0);
    art.paintMonster(g,120,Number(arena.dataset.mob),0);
    return calls;
  }
  return {art,meet,tick,attrs,draw,display,images,latest,
    load(...names){for(const name of names)latest(name).onload()},
    names:()=>images.map(i=>i.name)};
}

test('全身模式从入场光效到同一姿势的小图再到原图，各侧独立更新，动作先到也不露旧图',()=>{
  const t=stage(),{art}=t;
  art.warm(true,false);
  art.warm(true,false,0,32);
  assert.deepEqual(t.names(),['sword-peach','entry-0','legends8']);
  t.meet(0,0);assert.deepEqual(t.draw(),[]);assert.equal(art.revision('legends8'),0);
  assert.equal(t.attrs.has('data-hero-ready'),false);
  t.load('entry-0','duel8');t.tick();
  assert.ok(t.attrs.has('data-hero-ready'));
  assert.equal(art.ready(32,true),false);
  assert.deepEqual(t.draw(),[['entry-0',1],['entry-0',2]]);
  assert.equal(art.monsterCellSize(32,1),96);
  const low=[art.revision('sword-peach'),art.revision('legends8')];
  assert.ok(low.every(Boolean));
  t.load('sword-peach');t.tick();
  assert.deepEqual(t.draw(),[['sword-peach',0],['entry-0',2]]);
  t.meet(0,1);assert.deepEqual(t.draw(),[['sword-peach',0],['entry-0',3]]);
  t.load('legends8','realmscapes');t.tick();
  assert.equal(art.ready(33,true),true);
  assert.deepEqual(t.draw(),[['sword-peach',0],['legends8',1]]);
  assert.notEqual(art.revision('sword-peach'),low[0]);assert.notEqual(art.revision('legends8'),low[1]);
  assert.equal(t.latest('legends0').fetchPriority,'low');
  assert.ok(t.latest('duel0'));assert.equal(t.latest('legends16'),undefined);
});
test('资源失败按需重试，切走一分钟只留小图，回到战斗立刻显示正确的全身姿势',()=>{
  const t=stage();t.meet(0,0);t.load('entry-0','sword-peach');
  for(const delay of [1000,3000,8000,30000]){
    const img=t.latest('legends8');img.onerror();t.tick(delay-80);
    assert.equal(t.latest('legends8'),img);
    assert.deepEqual(t.draw(),[['sword-peach',0],['entry-0',2]]);
    t.tick(80);assert.notEqual(t.latest('legends8'),img);
    img.onload();assert.equal(t.art.revision('legends8'),2);
  }
  t.load('legends8');t.tick();const late=t.latest('duel8');
  t.display.view='bag';t.tick(60000);late.onload();
  assert.equal(t.art.usage().sheets,1);assert.equal(t.art.usage().pending,0);
  t.meet(0,2);assert.deepEqual(t.draw(),[['entry-0',1],['entry-0',4]]);
  assert.equal(t.names().filter(k=>k==='entry-0').length,1);
});
test('切换秘境时过期图片不能覆盖正在显示的角色，最近两张入场图保留',()=>{
  const t=stage();t.meet(0,0);const old=t.latest('entry-0');
  t.meet(1,0);t.load('entry-1');t.meet(2,0);t.load('entry-2');old.onload();
  assert.equal(t.art.revision('entry-0'),0);assert.equal(t.art.revision('entry-1'),1);
  assert.deepEqual(t.draw(),[['entry-2',1],['entry-2',2]]);
  t.display.state.sex='male';t.meet(1,0);assert.deepEqual(t.draw(),[['entry-1',0],['entry-1',2]]);
  t.meet(0,0);assert.equal(t.art.revision('entry-2'),0);
  assert.deepEqual(t.draw(),[]);assert.equal(t.attrs.has('data-hero-ready'),false);
});
test('十条路线、试炼、通天塔和问道都有相应的全身入场图，连战第二轮无需重新请求',()=>{
  const all=new Set();
  for(const zone of G.zones){
    const t=stage(),roster=t.art.entryRoster(G,zone.i);
    const data=fs.readFileSync(path.join(base,'art/entry-'+zone.i+'.webp'));
    assert.equal(data.toString('ascii',8,12),'WEBP');
    assert.equal(data.readUIntLE(24,3)+1,480);assert.equal(data.readUIntLE(27,3)+1,96*Math.ceil((roster.length+2)/5));
    assert.ok(data.length<80000);
    t.meet(zone.i,0);t.load('entry-'+zone.i);
    for(const [w,mob] of zone.mobs.entries()){
      all.add(mob);t.meet(zone.i,w);
      assert.deepEqual(t.draw()[1],['entry-'+zone.i,2+roster.indexOf(mob)]);
    }
    for(const [trial,g] of G.gates.entries())if(g?.trial?.z===zone.i){
      t.meet(zone.i,0,{trial});assert.deepEqual(t.draw()[1],['entry-'+zone.i,2+roster.indexOf(g.trial.id)]);
    }
    for(let i=1;i<=G.X.maxFloor;i++)if(G.X.towerZone(i)===zone.i)assert.ok(roster.includes(G.X.guardian(i).id));
    G.Road.chapters.forEach((c,i)=>{if(c.z===zone.i)assert.ok(roster.includes(G.Road.opponent(G,i+1).id))});
    const run=stage();
    for(let w=0;w<zone.mobs.length;w++){
      run.meet(zone.i,w);for(const img of run.images)img.onload();run.tick();
    }
    const count=run.images.length;
    for(let w=0;w<zone.mobs.length;w++)run.meet(zone.i,w);
    assert.equal(run.images.length,count);
    assert.equal(count,3+2*new Set(zone.mobs.map(m=>m>>2)).size);
  }
  assert.equal(all.size,112);
});
test('手选圆形头像仍按头像加载，减少动态效果只预取待机图',()=>{
  const t=stage();t.display.settings.portraits=true;
  t.art.warm(true,true,0,32);t.meet(0,0);
  assert.deepEqual(t.names().sort(),['realmscapes','wanderer','wilds']);
  const s=stage();s.display.reduced=true;
  s.meet(0,0);s.load('legends8','entry-0');s.tick();
  assert.ok(s.latest('legends0'));assert.ok(!s.names().some(k=>k.startsWith('duel')));
  assert.ok(s.attrs.has('data-hero-ready'));
});

test('按当前秘境加载单张背景，切换不串图，旧图迟到不覆盖当前秘境',()=>{
  const t=stage({sheets:'small/demo'}),{art}=t;
  art.warm(false,false,0);t.meet(0,0);
  assert.equal(t.names().filter(n=>n==='scene-0').length,1);
  assert.equal(t.latest('scene-0').fetchPriority,'high');
  t.meet(1,0);t.load('scene-0');
  assert.equal(art.revision('realmscapes'),0);
  t.load('scene-1');assert.equal(art.revision('realmscapes'),1);
  assert.equal(art.backdrop(1).name,'scene-1');
  t.meet(2,0);t.meet(3,0);assert.equal(art.revision('scene-0'),0);
  assert.ok(!t.names().includes('realmscapes'));
  t.load('scene-3');t.meet(1,0);
  assert.equal(t.names().filter(n=>n==='scene-1').length,1);
});
test('独立背景失败时回退原图集，试玩版保持相对路径',()=>{
  const t=stage({edition:'pixi',sheets:'small/test'});
  t.meet(0,0);t.latest('scene-0').onerror();t.tick();
  assert.ok(t.latest('scene-0').url.startsWith('../art/small/test/scene-0.webp'));
  assert.ok(t.latest('realmscapes'));
  t.load('realmscapes');t.tick();
  assert.equal(t.art.revision('realmscapes'),1);
  assert.equal(t.art.backdrop(0).name,'realmscapes');
  t.meet(1,0);assert.equal(t.latest('scene-1'),undefined);
});

test('点阵按需加载，预取按行进顺序，慢图和失败回退不串用旧妖兽',()=>{
  const t=stage(),{art}=t;
  t.display.settings.dots=true;
  art.warm(true,false,0,32,true);
  t.meet(0,0);
  assert.deepEqual(t.names(),['h1','m0','realmscapes']);
  t.load('h1','m0','realmscapes');t.tick();
  assert.ok(art.ready(32,true,false,false,true));
  assert.ok(t.attrs.has('data-dot')&&t.attrs.has('data-hero-ready'));
  t.meet(0,1);assert.equal(t.images.length,3);
  t.meet(0,9);assert.equal(t.latest('l35').fetchPriority,'low');
  t.latest('l35').onerror();t.meet(0,10);
  assert.equal(t.attrs.has('data-dot'),false);
  assert.ok(t.latest('sword-peach')&&t.latest('legends8'));
  t.tick(1200);t.load('l35');t.tick();
  assert.ok(t.attrs.has('data-dot'));assert.ok(art.ready(35,true,false,false,true));
  t.display.settings.dots=false;t.tick();
  assert.equal(t.attrs.has('data-dot'),false);
  t.display.settings.dots=true;
  for(const z of G.zones)for(const w of z.mobs.keys())t.meet(z.i,w);
  assert.ok(art.usage().sheets<15);
  t.display.view='bag';t.tick(61000);assert.ok(art.usage().sheets<=2);
});

test('节流、弱网与高延迟下不探路，战中先出小图，当前完整图到达后再加载动作',()=>{
  for(const network of [{saveData:true},{effectiveType:'slow-2g'},{effectiveType:'3g'},{downlink:1},{rtt:600}]){
    const t=stage({sheets:'small/test'},network);
    t.art.warm(true,false,0,32);
    assert.deepEqual(t.names(),[]);
    t.meet(0,0);assert.deepEqual(t.names(),['entry-0','scene-0']);
    t.load('entry-0','scene-0');t.tick();
    assert.deepEqual(t.draw(),[['entry-0',1],['entry-0',2]]);
    assert.ok(!t.latest('duel8'));t.load('sword-peach','legends8');t.tick();
    assert.ok(t.latest('duel8')&&!t.latest('legends0'));
    Object.assign(network,{saveData:false,effectiveType:'4g',downlink:9,rtt:50});t.tick();
    assert.ok(t.latest('legends0'));
  }
});
test('弱网当前点阵照常请求，不抢下载下一组，失败优先复用入场小图',()=>{
  const t=stage({}, {saveData:true});t.display.settings.dots=true;
  t.meet(0,9);t.load('h1','m0');t.tick();assert.ok(!t.latest('l35'));
  t.meet(0,10);t.latest('l35').onerror();t.tick();
  t.load('entry-0');t.tick();assert.ok(!t.latest('sword-peach')&&!t.latest('legends8'));
  t.tick(1200);t.load('l35');t.tick();assert.ok(t.attrs.has('data-dot'));
});
test('长时间无响应的小图会让位给原图，过期回包无法覆盖重试结果',()=>{
  const t=stage({}, {effectiveType:'3g'});t.meet(0,0);
  const stale=t.latest('entry-0');t.tick(15001);
  assert.ok(t.latest('sword-peach')&&t.latest('legends8'));
  stale.onload();assert.equal(t.art.revision('entry-0'),0);
  t.tick(1001);assert.notEqual(t.latest('entry-0'),stale);
  t.load('entry-0');assert.equal(t.art.revision('entry-0'),1);
});
