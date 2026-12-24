'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const base=path.resolve(process.env.GAME_DIST||path.join(__dirname,'..'));
const read=name=>fs.readFileSync(path.join(base,name),'utf8');
const garden=process.env.GAME_DIST?JSON.parse(read('release.json')).garden:'garden/0123456789abcdef';

function scene(dataset={garden}){
  const images=[],draws=[],saves=[],timers=[],composites=[];
  let now=0,frame;
  const gradient=()=>({addColorStop(){}});
  const ctx=new Proxy({
    globalAlpha:1,imageSmoothingEnabled:true,globalCompositeOperation:'source-over',
    save(){saves.push([this.globalAlpha,this.imageSmoothingEnabled,this.globalCompositeOperation])},
    restore(){[this.globalAlpha,this.imageSmoothingEnabled,this.globalCompositeOperation]=saves.pop()},
    createRadialGradient:gradient,createLinearGradient:gradient,
    fillRect(){composites.push(this.globalCompositeOperation)},
    drawImage(img,...coords){draws.push({url:img.src,coords,alpha:this.globalAlpha,smooth:this.imageSmoothingEnabled})}
  },{get:(obj,key)=>obj[key]??(()=>{})});
  const home={dataset:{},clientWidth:390,clientHeight:844,getContext:()=>ctx};
  const rite={addEventListener(){},showModal(){this.open=true},close(){this.open=false},querySelector:()=>home};
  const document={documentElement:{dataset},createElement:()=>({}),getElementById:id=>({rite,wind:home,vista:home})[id]};
  const view={view:'home',state:{sex:'female',lv:27},settings:{dpr:1,fps:30,quality:1,weather:'mist',particles:.3}};
  const window={Image:class{constructor(){images.push(this)}}};
  const scope=vm.createContext({document,window,performance:{now:()=>now},requestAnimationFrame:cb=>frame=cb,
    setTimeout:(cb,ms)=>{if(ms===100||ms>1000)timers.push(cb);else cb()}});
  for(const part of ['motion','landscape','rites'])vm.runInContext(read(part+'.js'),scope);
  window.YunScenery.start(()=>view);
  return {view,home,stage:rite,ctx,images,draws,composites,timers,art:window.YunScenery,rites:window.YunRites,
    tick(dt=200){draws.length=composites.length=0;frame(now+=dt);assert.equal(saves.length,0);return draws}};
}

test('金丹之前及金丹期不请求元婴。切换角色时只显示现角色的仙府点阵',()=>{
  const p=scene();p.view.state.lv=26;
  assert.equal(p.tick().length,0);assert.equal(p.images.length,0);
  assert.ok(p.composites.includes('destination-out'));
  p.view.state.lv=27;p.tick();
  assert.equal(p.images[0].src,'art/bonds/'+garden+'/1.webp');
  p.view.state.sex='male';p.tick();
  assert.ok(!p.composites.includes('destination-out'));
  assert.equal(p.images[1].src,'art/bonds/'+garden+'/0.webp');
  p.images[0].onload();assert.equal(p.tick().length,0,'过期的女修图片不能覆盖男修');
  p.images[1].onload();assert.equal(p.tick()[0].url,p.images[1].src);
  p.view.state.sex='female';p.view.state.lv=80;
  assert.equal(p.tick()[0].url,p.images[0].src);assert.equal(p.images.length,2);
  p.view.state.lv=18;assert.equal(p.tick().length,0);
});

test('仙府小图失败及直接打开源码时从本人战斗图集裁出待机帧，绝不改用旧模型',()=>{
  for(const female of [false,true])for(const packed of [false,true]){
    const p=scene(packed?{garden,edition:'pixi'}:{});
    p.view.state.sex=female?'female':'male';
    p.tick();
    if(packed){p.images[0].onerror();p.tick()}
    const image=p.images.at(-1);
    assert.equal(image.src,(packed?'../':'')+'art/dot/h'+Number(female)+'.webp?v=v20.38');
    image.onload();const [draw]=p.tick();
    assert.deepEqual(draw.coords.slice(0,4),[0,0,128,128]);
    assert.equal(draw.smooth,false);assert.ok(draw.alpha>.75);
    assert.equal(draw.url,image.src);assert.equal(p.ctx.imageSmoothingEnabled,true);
  }
});

test('横竖屏和省电模式下元婴完整入画，静止时也会在图片到达后补画',()=>{
  for(const [w,h] of [[320,568],[360,640],[390,844],[800,360],[1024,768],[1440,900],[1920,1080]]){
    const p=scene();p.home.clientWidth=w;p.home.clientHeight=h;
    p.view.settings.eco=true;p.tick();p.images[0].onload();
    const [first]=p.tick();assert.ok(first,w+'×'+h);
    const [x,y,a,b]=first.coords.slice(4);
    assert.ok(x>=0&&y>=0&&a===b&&a>0&&x+a<=w&&y+b<=h);
    p.view.reduced=true;p.view.settings.eco=false;
    assert.deepEqual(p.tick(1200)[0],first);
    p.view.state.sex='male';p.tick();
    p.images[1].onload();assert.equal(p.tick()[0].url,p.images[1].src);
  }
});

test('碎丹成婴、元神、合体、大乘与渡劫共用战斗待机帧。已载入的图集无需再次请求',()=>{
  for(const female of [false,true]){
    const p=scene(),src='dot/h'+Number(female);
    p.art.install(src,{src});
    for(const [stage,n] of [[2,1],[3,2],[5,2],[6,1],[7,1]]){
      p.draws.length=0;p.rites.paint(p.ctx,390,460,.8,stage,female);
      assert.equal(p.draws.length,n);
      for(const item of p.draws){
        assert.equal(item.url,src);assert.deepEqual(item.coords.slice(0,4),[0,0,128,128]);
      }
    }
    assert.equal(p.images.length,0);
  }
});

test('21 位队友破境使用本人点阵，仙府小图与战斗图集裁切一致，不借用主角帧',()=>{
  for(const packed of [false,true])for(let i=0;i<21;i++){
    const p=scene(packed?{garden}:{}),slot=i+2,actor=p.art.dotActor(slot);
    const paint=k=>p.rites.paint(p.ctx,390,460,.8,k,!!(i%2),slot);
    paint(6);
    assert.equal(p.images.length,1);
    if(packed)assert.equal(p.images[0].src,'art/bonds/'+garden+'/'+slot+'.webp');
    else assert.equal(p.images[0].src,p.art.sheetUrl(actor.name));
    p.images[0].onload();
    for(const [k,n] of [[2,1],[3,2],[5,2],[6,1],[7,1]]){
      p.draws.length=0;paint(k);assert.equal(p.draws.length,n);
      for(const cell of p.draws){
        assert.equal(cell.url,p.images[0].src);
        assert.deepEqual(cell.coords.slice(0,4),[0,packed?0:(i%3)*96,96,96]);
      }
    }
  }
});
test('道友跨境不发主角解锁提示，跳过与简化按人区分，主角正常破境',()=>{
  const p=scene(),view=p.view;
  view.settings.skip=true;
  const fx=p.rites.create({read:()=>view,sound:{duck(){},hit(){}}});
  const ally={slot:7,name:'秦岳',female:false,extra:'好感 +30',portrait:'<i></i>'};
  const play=(person=ally)=>fx.rite(6,'合体九重 → 大乘一重',false,false,person);
  const before=structuredClone(view.state);
  view.reduced=true;assert.equal(play(),false);assert.ok(!p.stage.open);
  view.reduced=false;
  assert.ok(play());assert.match(p.stage.innerHTML,/仙盟 · 大境突破.*大乘 · 万象朝宗.*秦岳.*好感 \+30.*合体九重 → 大乘一重/s);
  assert.ok(!p.stage.innerHTML.includes(p.rites.benefits[6]));assert.match(p.stage.innerHTML,/跳过演出/);
  fx.end();assert.equal(play(),false);
  assert.ok(play({...ally,slot:2,name:'沈清霜',female:true}));fx.end();
  assert.ok(fx.rite(6));const hero=p.stage.innerHTML;
  assert.match(hero,/破境成功.*跳过演出/s);assert.ok(hero.includes(p.rites.benefits[6]));
  assert.equal(play({...ally,slot:4}),false);assert.equal(p.stage.innerHTML,hero);
  assert.deepEqual(view.state,before);
});
test('减少动态时，首张破境图延迟到达仍能补画，已关闭的回放不会被唤起',()=>{
  for(const closed of [true,false]){
    const p=scene();p.view.reduced=true;
    const fx=p.rites.create({read:()=>p.view,sound:{duck(){},hit(){}}});
    fx.rite(2);assert.equal(p.images.length,1);assert.equal(p.draws.length,0);
    if(closed)fx.end();
    p.images[0].onload();p.timers.at(-1)();
    assert.equal(p.draws.length,closed?0:1);
  }
});

test('洞府女修横竖屏蒙版分别对应原画尺寸，使用同一背景，不覆盖男修',async()=>{
  const css=read('style.css');
  assert.match(read('index.html'),/id="vista"[^>]*><i class="robeInk"/);
  const masks=[...css.matchAll(/--robe:url\("data:image\/svg\+xml,([^"]+)"/g)];
  assert.equal(masks.length,2);
  for(const [i,name] of ['peaks-f','mobile-f'].entries()){
    const sharp=require('sharp'),art=await sharp(path.join(base,'art',name+'.webp')).metadata();
    const mask=sharp(Buffer.from(decodeURIComponent(masks[i][1])));
    const {width,height}=await mask.metadata();
    assert.deepEqual([width,height],[art.width,art.height]);
    const alpha=await mask.extractChannel(3).raw().toBuffer();
    assert.equal(alpha[10*width+10],0);
    assert.ok(alpha[Math.floor(height*.5)*width+Math.floor(width*.5)]>210);
  }
  assert.match(css,/body\[data-hero="?female"?\] #vista \.robeInk/);
});
