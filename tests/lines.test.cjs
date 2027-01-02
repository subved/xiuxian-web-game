'use strict';
const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {parseHTML}=require('linkedom');
const root=path.resolve(__dirname,'..');
const read=f=>readFileSync(path.join(root,f),'utf8');
let common,workerCode,panelCode,mirror,build,files;
const client='/pack/client-0123456789abcdef.js';
const page=v=>'<html data-version="'+v+'">云岫问仙<main id="app"></main><script data-launch src="pack/client-0123456789abcdef.js"></script></html>';
const answer=(text,mime='text/html')=>new Response(text,{headers:{'Content-Type':mime}});
const version=JSON.parse(read('package.json')).version.replace(/\.0$/,'');
before(async()=>{
  common=await import('../src/lines/common.mjs');
  const {cloudflareOrigin,inventory}=await import('../scripts/mirror.mjs');
  mirror=cloudflareOrigin;
  if (process.env.GAME_DIST) {
    const from=f=>readFileSync(path.join(process.env.GAME_DIST,f),'utf8');
    workerCode=from('line-worker.js');
    panelCode=parseHTML(from('index.html')).document.getElementById('linePicker').textContent;
    ({build,files}=await inventory(version));
  } else {
    const {compileLine}=await import('../scripts/lines.mjs');
    build='fixture-48';
    files={'/art/dot/c0.webp':'sha256-sample',[client]:'sha256-script'};
    workerCode=await compileLine('worker',{origin:mirror,build,files});
    panelCode=await compileLine('panel',{origin:mirror,build,files});
  }
});
function request(pathname,destination='image',extra={}){
  return {method:'GET',headers:new Headers(),mode:destination==='document'?'navigate':'no-cors',
    url:new URL(pathname,common.sites[0]).href,destination,...extra};
}
test('换线只允许本站公开首页、带指纹的包、游戏图片和洗练短曲，测速、登录及账户数据保持原请求',()=>{
  const classify=(...args)=>common.assetKind(request(...args),common.sites[0]);
  assert.equal(classify('/art/pet-wash.mp3',''),'audio');
  assert.equal(classify('/art/wall-battle.mp3',''),'audio');
  for(const p of ['dry','sfx'])for(const k of ['00','01','10','11'])assert.equal(classify('/art/gate/'+p+k+'.mp3',''),'audio');
  for(const u of ['dry12.mp3','sfx0.mp3','other01.mp3','sfx01.mp3?v=1'])assert.equal(classify('/art/gate/'+u,''),undefined);
  assert.equal(classify('/art/wall-battle.mp3?v=1',''),undefined);
  for(const url of ['/art/unknown.mp3','/art/pet-wash.mp3?key=1','https://example.com/art/pet-wash.mp3'])
    assert.equal(classify(url,''),undefined);
  assert.equal(classify('/art/pet-wash.mp3','',{headers:new Headers({Range:'bytes=1-4'})}),undefined);
  assert.equal(classify('/','document'),'html');
  assert.equal(classify('/index.html','document'),'html');
  for(const file of ['bonds/v20.11/p17.webp','bonds/garden/abcd/1.webp','dot/h0.webp?v=v20.38','entry-9.webp'])
    assert.equal(classify('/art/'+file),'image');
  assert.equal(classify('/pack/replay-0123456789abcdef.js','worker'),'js');
  assert.equal(classify('/pack/tales-0123456789abcdef/4.js','script'),'js');
  assert.equal(classify('/pack/style-0123456789abcdef.css','style'),'css');
  for(const args of [['/',''],['/speed.html','document'],['/pixi/','document'],['/?code=one','document'],
    ['/__/auth/handler','document'],['/__/firebase/init.js','script'],['/cloud-firebase.js?v=19.0','script'],
    ['/release.json',''],['/art/test.webp?token=one'],['/art/test.webp','image',{method:'POST'}],
    ['/art/test.webp','image',{headers:new Headers({Authorization:'skip'})}],
    ['/pack/client-0123456789abcdef.js',''],['https://example.org/art/hero.webp']])
    assert.equal(classify(...args),undefined,args[0]);
});
function worker(cache=new Map()) {
  const calls=[],events={},bad=new Set(),home=common.sites[0];
  let now=Date.now(),writeError=false;
  const self={location:{origin:home},addEventListener:(name,fn)=>events[name]=fn};
  const caches={open:async()=>({
    match:async key=>cache.get(key)?.clone(),
    put:async(key,value)=>{if(writeError)throw Error('quota');cache.set(key,value)}
  })};
  const fetch=async (url,options)=>{
    const target=new URL(typeof url==='string'?url:url.url);
    calls.push({target,options});
    if (bad.has(target.origin)) return answer('error');
    if (target.pathname==='/') return answer(page(version));
    return answer(target.origin,target.pathname.endsWith('.js')?'application/javascript':'image/webp');
  };
  vm.runInNewContext(workerCode,{self,caches,fetch,Response,URL,TextDecoder,AbortController,
    Date:{now:()=>now},setTimeout,clearTimeout});
  return {bad,calls,cache,advance:()=>{now+=31000},failWrite:()=>{writeError=true},
    async message(action,values={},url=home+'/') {
      let reply,job;
      events.message({source:{url,type:'window'},data:{kind:common.channel,action,build,...values},
        ports:[{postMessage:msg=>reply=msg}],waitUntil:promise=>job=promise});
      await job;return reply;
    },
    fetch(req) {
      let pending;
      events.fetch({request:req,respondWith:p=>pending=p});
      return pending;
    }
  };
}
test('默认自动择优，旧版手动 Firebase 选择保持域名，已退役的 Workers 选择重置',async()=>{
  for (const [raw,manual,line] of [['0',0,0],['1',1,1],['2',null,1],['oops',null,1],['',null,1]]) {
    const old=new Map([[common.sites[0]+'/line-choice',new Response(raw)]]);
    const s=await worker(old).message('read');
    assert.equal(s.manual,manual);assert.equal(s.line,line);
  }
});
test('只信任本项目 Pages 正式地址与当前构建，拒绝越权消息和未通过测速的 Pages',async()=>{
  const {trustedOrigin}=await import('../scripts/mirror.mjs');
  assert.equal(trustedOrigin(mirror),mirror);assert.equal(trustedOrigin(''),'');
  for(const v of ['https://example.com',mirror+'/',mirror+'.example.org','https://other.pages.dev',
      'https://old.fixture.workers.dev','http://yunxiu-wenxian-assets.pages.dev'])assert.throws(()=>trustedOrigin(v));
  const a=worker();
  assert.equal(await a.message('choose',{line:1},'https://other.invalid/'),undefined);
  assert.equal(await a.message('rank',{order:[2]},common.sites[0]+'/speed.html'),undefined);
  for (const line of [2,'2',-1,3,null,1.1]) assert.equal((await a.message('choose',{line})).error,true);
  for (const order of [[2,1,1],[0,5],['1'],[null],'bad']) assert.equal((await a.message('rank',{order})).error,true);
  assert.equal((await a.message('rank',{build:'old',order:[2]})).error,true);
  assert.equal(a.cache.size,0);
});
test('自动排名跨重启复用，Pages 只接收校验过的文件，首页、账号与存档不走 Pages',async()=>{
  const a=worker();
  assert.equal((await a.message('rank',{order:[2,1,0]})).line,2);
  const b=worker(a.cache);
  const sample=request('/art/dot/c0.webp?v=v14.3');
  assert.equal(await (await b.fetch(sample)).text(),mirror);
  assert.equal(b.calls[0].options.integrity,files[common.samplePath]);
  assert.equal(b.calls[0].options.credentials,'omit');
  assert.equal(b.calls[0].options.referrerPolicy,'no-referrer');
  assert.equal(b.calls[0].options.redirect,'error');
  await b.fetch(request('/','document'));await b.fetch(request('/art/missing.webp'));
  assert.ok(b.calls.slice(1).every(r=>common.sites.includes(r.target.origin)));
  assert.equal(b.fetch(request('/__/auth/handler','document')),undefined);
  assert.equal(b.fetch(request('/cloud-firebase.js','script')),undefined);
  assert.equal(b.fetch(request('/line.json','')),undefined);
  assert.ok(![...a.cache.keys()].some(k=>/save|login/.test(k)));
});
test('手动固定优先于重测，写入失败不改线路，恢复自动立即使用最新排名',async()=>{
  const a=worker();
  await a.message('rank',{order:[2,1,0]});
  assert.equal((await a.message('choose',{line:0})).manual,0);
  assert.equal((await a.message('rank',{order:[1,2,0]})).line,0);
  const b=worker(a.cache);
  assert.equal((await b.message('read')).line,0);
  const s=await b.message('auto');
  assert.equal(s.line,1);assert.equal(s.manual,null);
  b.failWrite();
  assert.equal((await b.message('choose',{line:2})).error,true);
  assert.equal((await b.message('read')).line,1);
});
test('原站故障可切换到 Pages，连续两路失败重试第三路，冷却 30 秒后恢复',async()=>{
  const a=worker(),req=request(common.samplePath);
  const [web,fb]=common.sites;
  await a.message('rank',{order:[0,2,1]});
  a.bad.add(web);
  assert.equal(await (await a.fetch(req)).text(),mirror);
  assert.equal((await a.message('read')).line,2);
  a.bad.add(mirror);
  assert.equal(await (await a.fetch(req)).text(),fb);
  assert.equal((await a.message('read')).fallback,true);
  assert.deepEqual(a.calls.map(x=>x.target.origin),[web,mirror,mirror,fb]);
  a.bad.clear();a.advance();
  assert.equal(await (await a.fetch(req)).text(),web);
  assert.equal((await a.message('read')).fallback,false);
  a.bad.add(web);await a.fetch(request('/','document'));
  assert.equal(a.calls.at(-1).target.origin,fb);
});
test('旧清单和重测失败时暂停 Pages，保留玩家偏好，刷新版本后重新验证',async()=>{
  const a=worker(),key=common.sites[0]+'/line-choice';
  await a.message('rank',{order:[1,2,0]});
  await a.message('choose',{line:2});
  const stored=JSON.parse(await a.cache.get(key).clone().text());
  assert.equal(stored.manual,2);
  const b=worker(new Map([[key,new Response(JSON.stringify({...stored,build:'old'}))]]));
  assert.equal((await b.message('read')).line,1);
  await a.message('rank',{order:[0,1]});
  a.advance();const s=await a.message('read');
  assert.equal(s.manual,2);assert.equal(s.line,0);assert.equal(s.fallback,true);
  assert.equal((await a.message('rank',{order:[0,2,1]})).line,2);
  assert.notEqual((await a.message('rank',{order:[]})).line,2);
});

const idle=()=>new Promise(r=>setImmediate(r));
function panel(origin,storage,net={}) {
  const {document}=parseHTML('<html data-version="'+version+'"><body><button id="lineOpen" hidden></button>'+read('src/lines/panel.html')+'</body></html>');
  const handlers={},window={caches:{},addEventListener:(k,fn)=>handlers[k]=fn},location={origin,pathname:'/'};
  const box=document.getElementById('linePanel');
  box.showModal=()=>box.open=true;box.close=()=>box.open=false;
  const calls=[],nav={connection:net,serviceWorker:null};
  if(storage){
    const controller={scriptURL:origin+'/line-worker.js?v='+build,postMessage:async(d,ports)=>{
      const reply=await storage.message(d.action,d);ports[0].postMessage(reply);ports[0].close();
    }};
    const reg={scope:origin+'/',active:controller};
    nav.serviceWorker={controller,getRegistration:async()=>reg,register:async()=>reg,ready:Promise.resolve(reg)};
  }
  let tick=0;
  const fetch=(url,opts)=>new Promise((resolve,reject)=>{
    opts.signal.addEventListener('abort',()=>reject(Error('abort')),{once:true});
    calls.push({url,opts,send:(payload,delta=0)=>{tick=delta;resolve(payload)}});
  });
  vm.runInNewContext(panelCode,{location,window,document,navigator:nav,performance:{now:()=>tick},
    AbortController,MessageChannel,TextDecoder,fetch,setTimeout,clearTimeout});
  return {window,document,el:id=>document.getElementById(id),rows:[...box.querySelectorAll('.lineRow')],
    calls,handlers,async resolveSamples(stale=false) {
      for (const c of calls.slice(-3)) {
        if(c.url===mirror+'/line.json')c.send(answer(JSON.stringify({version,build:stale?'stale':build}),'application/json'));
        else c.send(answer(page(version)));
      }
      await idle();
      const samples=calls.filter(c=>c.url.endsWith(common.samplePath) && !c.opts.signal.aborted);
      for (const c of samples) {
        assert.equal(c.opts.integrity,files[common.samplePath]);
        assert.equal(c.opts.cache,'no-store');
        assert.equal(c.opts.credentials,'omit');
      }
      for(const [url,time] of [[mirror,40],[common.sites[0],55],[common.sites[1],98]]) {
        const c=samples.find(c=>c.url===url+common.samplePath);
        if(c)c.send(answer('image','image/webp'),time);
        await idle();
      }
    }};
}
test('选线面板按线路一 Firebase、线路二 Pages、线路三 web.app 排列，异步选择最快且可恢复自动',async()=>{
  const a=worker(),p=panel(common.sites[0],a);
  assert.deepEqual(p.rows.map(row=>row.querySelector('span').textContent),['firebaseapp.com','Cloudflare Pages','web.app']);
  assert.equal(p.calls.length,0);
  p.window.YunLines.open();
  const pending=p.el('lineRetry').onclick();
  assert.ok(p.calls[0].opts.signal.aborted);
  await p.resolveSamples();await pending;
  assert.equal(p.calls.length,9);
  assert.match(p.rows[1].textContent,/40 ms · 最快/);
  assert.ok(p.rows[1].hasAttribute('data-current'));
  await p.rows[0].querySelector('button').onclick();
  assert.equal((await a.message('read')).manual,1);
  await p.el('lineAuto').onclick();
  assert.equal((await a.message('read')).line,2);
  assert.equal((await a.message('read')).manual,null);
});
test('版本失配禁用 Pages，无换线权限时仅可测速，第三方入口不注册',async()=>{
  const p=panel(common.sites[1]);
  p.window.YunLines.open();await p.resolveSamples(true);await idle();
  assert.equal(p.calls.length,5);
  assert.match(p.rows[1].textContent,/尚未同步/);
  assert.ok(p.rows.every(row=>row.querySelector('button').disabled));
  for (const origin of ['null','https://other.invalid'])assert.equal(panel(origin).window.YunLines,undefined);
});
test('自动测速不阻塞首屏，15 分钟内复用，节省流量和 2G 网络不发起后台探测',async()=>{
  const a=worker();
  await a.message('rank',{order:[2,1,0]});
  const prefs=[...a.cache.values()][0];
  const obj=JSON.parse(await prefs.text());
  obj.at=Date.now()-20; // Keep a fresh timestamp in both test clocks.
  const panelWithClock=worker(new Map([[common.sites[0]+'/line-choice',new Response(JSON.stringify(obj))]]));
  const list=[panel(common.sites[0],panelWithClock),panel(common.sites[0],worker(),{saveData:true}),panel(common.sites[0],worker(),{effectiveType:'2g'})];
  for(const p of list)p.handlers.load();
  await new Promise(r=>setTimeout(r,380));
  for(const p of list)assert.equal(p.calls.length,0);
});
test('新设备首屏完成才开始后台择优，响应迟到不会改变本轮排名',async()=>{
  const a=worker();
  const p=panel(common.sites[0],a);
  assert.equal(p.calls.length,0);
  p.handlers.load();
  for(let n=0;n<60 && !p.calls.length;n++)await new Promise(r=>setTimeout(r,16));
  assert.equal(p.calls.length,3);
  const old=p.calls.slice();
  const current=p.el('lineRetry').onclick();
  assert.ok(old.every(c=>c.opts.signal.aborted));
  await p.resolveSamples();
  await current;
  assert.equal((await a.message('read')).line,2);
  assert.equal((await a.message('read')).manual,null);
  for (const c of old) c.send(answer(page(version)));
  await idle();
  assert.equal((await a.message('read')).line,2);
});
