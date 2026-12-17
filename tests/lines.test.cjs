'use strict';
const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {parseHTML}=require('linkedom');
const root=path.resolve(__dirname,'..');
const read=f=>readFileSync(path.join(root,f),'utf8');
let common,workerCode,panelCode;
before(async()=>{
  common=await import('../src/lines/common.mjs');
  const {cloudflareOrigin}=await import('../scripts/mirror.mjs');
  if(process.env.GAME_DIST&&!cloudflareOrigin){
    const from=f=>readFileSync(path.join(process.env.GAME_DIST,f),'utf8');
    workerCode=from('line-worker.js');
    panelCode=parseHTML(from('index.html')).document.getElementById('linePicker').textContent;
  }else{
    const {compileLine}=await import('../scripts/lines.mjs');
    workerCode=await compileLine('worker');
    panelCode=await compileLine('panel');
  }
});
function request(pathname,destination='image',extra={}){
  return {method:'GET',headers:new Headers(),mode:destination==='document'?'navigate':'no-cors',
    url:new URL(pathname,common.sites[0]).href,destination,...extra};
}
test('换线只允许本站公开首页、带指纹的包和游戏图片，测速、登录及账户数据保持原请求',()=>{
  const classify=(...args)=>common.assetKind(request(...args),common.sites[0]);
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
function worker(cache=new Map(),source=workerCode){
  const calls=[],events={};
  const home=common.sites[0];
  let broken=false,now=0,writeError=false;
  const self={location:{origin:home},addEventListener:(name,fn)=>events[name]=fn};
  const caches={open:async()=>({
    match:async key=>cache.get(key)?.clone(),
    put:async(key,value)=>{if(writeError)throw Error('quota');cache.set(key,value)}
  })};
  async function fetch(url,opts){
    calls.push({url,opts});
    if(typeof url!=='string')return new Response('local');
    if(broken)return new Response('<html>出错</html>',{headers:{'Content-Type':'text/html'}});
    return new Response('picture',{headers:{'Content-Type':'image/webp'}});
  }
  vm.runInNewContext(source,{self,caches,fetch,Response,URL,TextDecoder,AbortController,
    Date:{now:()=>now},setTimeout,clearTimeout});
  return {calls,cache,fail(){broken=true},recover(){broken=false;now+=31000},blockWrites(){writeError=true},
    async message(action,line,url=home+'/'){
      let reply,job;
      events.message({source:{url,type:'window'},data:{kind:common.channel,action,line},
        ports:[{postMessage:msg=>reply=msg}],waitUntil:promise=>job=promise});
      await job;return reply;
    },
    fetch(req){
      let pending;
      events.fetch({request:req,respondWith:promise=>pending=promise});
      return pending;
    }
  };
}
test('换线只保存线路编号，进程重启后复用，跨域省略凭证和来源，切回本站生效',async()=>{
  const a=worker(),req=request('/art/mobile.webp?v=v14.3');
  assert.equal((await a.message('read')).line,0);
  assert.equal(await a.message('choose',1,'https://other.invalid/'),undefined);
  assert.equal((await a.message('choose','https://other.invalid/')).error,true);
  assert.equal(a.cache.size,0);
  assert.equal((await a.message('choose',1)).line,1);
  assert.equal(a.cache.size,1);assert.equal(await [...a.cache.values()][0].clone().text(),'1');
  const b=worker(a.cache);
  assert.equal(await (await b.fetch(req)).text(),'picture');
  assert.equal(b.calls[0].url,common.sites[1]+'/art/mobile.webp?v=v14.3');
  const {credentials,referrerPolicy,redirect}=b.calls[0].opts;
  assert.deepEqual([credentials,referrerPolicy,redirect],['omit','no-referrer','error']);
  assert.equal(b.fetch(request('/__/auth/handler','document')),undefined);
  assert.equal(b.fetch(request('/','')),undefined);
  assert.equal((await b.message('choose',0)).line,0);
  assert.equal(await (await b.fetch(req)).text(),'local');
});
test('备用线路返回伪图片时重试原站并暂缓 30 秒，偏好保存失败不会改动原选择',async()=>{
  const a=worker(),req=request('/art/entry-0.webp');
  await a.message('choose',1);a.fail();
  assert.equal(await (await a.fetch(req)).text(),'local');
  assert.equal((await a.message('read')).fallback,true);
  await a.fetch(req);assert.equal(a.calls.length,3);
  a.recover();assert.equal(await (await a.fetch(req)).text(),'picture');
  a.blockWrites();assert.equal((await a.message('choose',0)).error,true);
  assert.equal((await a.message('read')).line,1);
});
function panel(origin,source=panelCode){
  const {document}=parseHTML('<html data-version="20.44"><body><button id="lineOpen" hidden></button>'+read('src/lines/panel.html')+'</body></html>');
  const box=document.getElementById('linePanel'),window={caches:{}},nav={serviceWorker:{controller:null}};
  const clicks=[],location={origin,pathname:'/'};
  box.showModal=()=>box.open=true;
  box.close=()=>{box.open=false;box.dispatchEvent(new document.defaultView.Event('close'))};
  const fetch=(url,opts)=>new Promise(resolve=>{
    clicks.push({url,opts,send:resolve,respond:v=>resolve(new Response('<html data-version="'+v+'">云岫问仙<main id="app"></main><script data-launch src="pack/client-0123456789abcdef.js"></script></html>',
      {headers:{'Content-Type':'text/html'}}))});
  });
  vm.runInNewContext(source,{location,window,document,navigator:nav,performance,AbortController,TextDecoder,
    fetch,setTimeout,clearTimeout});
  return {window,clicks,el:id=>document.getElementById(id),rows:[...box.querySelectorAll('.lineRow')]};
}
test('进入游戏不测速，重测会取消旧请求，版本不同禁止切换，离线与非官方入口不启用',async()=>{
  const p=panel(common.sites[0]),next=()=>new Promise(resolve=>setImmediate(resolve));
  assert.equal(p.clicks.length,0);p.window.YunLines.open();assert.equal(p.clicks.length,2);
  assert.deepEqual(p.clicks.map(x=>x.url),common.sites.map(url=>url+'/'));
  assert.ok(p.clicks.every(r=>r.opts.cache==='no-store'&&r.opts.credentials==='omit'));
  await p.el('lineRetry').onclick();assert.ok(p.clicks[1].opts.signal.aborted);
  p.clicks[3].respond('20.39');p.clicks[1].respond('20.44');await next();
  assert.match(p.rows[1].textContent,/版本不同/);assert.ok(p.rows[1].querySelector('button').disabled);
  await p.el('lineRetry').onclick();
  p.clicks[5].respond('20.44');await next();
  assert.ok(!p.rows[1].querySelector('button').disabled);
  p.el('lineClose').onclick();assert.ok(p.clicks[4].opts.signal.aborted);
  for(const origin of ['null','https://another.example'])assert.equal(panel(origin).window.YunLines,undefined);
});
const mirror={origin:'https://yunxiu-assets.fixture.workers.dev',build:'exact-build',
  files:{'/art/dot/c0.webp':'sha256-sample','/pack/client-0123456789abcdef.js':'sha256-client'}};
test('Workers 只允许绑定本项目的正式域名，未配置时拒绝第三线路和旧选择',async()=>{
  const {trustedOrigin}=await import('../scripts/mirror.mjs');
  assert.equal(trustedOrigin(''),'');assert.equal(trustedOrigin(mirror.origin),mirror.origin);
  for(const bad of ['https://example.org',mirror.origin+'/other',mirror.origin+'.example.org',
      'https://other.fixture.workers.dev','http://yunxiu-assets.fixture.workers.dev'])
    assert.throws(()=>trustedOrigin(bad));
  const old=new Map([[common.sites[0]+'/line-choice',new Response('2')]]);
  const w=worker(old);
  assert.equal((await w.message('read')).line,0);
  assert.equal((await w.message('choose',2)).error,true);
  assert.equal(panel(common.sites[1]).rows.length,2);
});
test('第三条线路只拉取带 SHA-256 校验的本版资源，支持记忆、切回和故障回退',async()=>{
  const {compileLine}=await import('../scripts/lines.mjs');
  const code=await compileLine('worker',mirror);
  const a=worker(new Map(),code);
  for(const v of ['2',-1,3,null,1.1])assert.equal((await a.message('choose',v)).error,true);
  assert.equal((await a.message('choose',2)).line,2);
  const b=worker(a.cache,code);
  assert.equal((await b.message('read')).line,2);
  const picture=request('/art/dot/c0.webp?v=v14.3');
  assert.equal(await (await b.fetch(picture)).text(),'picture');
  assert.equal(b.calls[0].url,mirror.origin+'/art/dot/c0.webp?v=v14.3');
  assert.equal(b.calls[0].opts.integrity,'sha256-sample');
  assert.equal(b.calls[0].opts.credentials,'omit');
  for(const r of [request('/','document'),request('/art/missing.webp')]){
    assert.equal(await (await b.fetch(r)).text(),'local');
    assert.equal(b.calls.at(-1).url,r);
  }
  assert.equal(b.fetch(request('/__/auth/handler','document')),undefined);
  await b.fetch(request('/pack/client-0123456789abcdef.js','script'));
  assert.equal(b.calls.at(-2).opts.integrity,'sha256-client');
  assert.equal((await b.message('read')).fallback,true);
  assert.equal((await b.message('choose',0)).line,0);
  assert.equal((await b.message('read')).fallback,false);
});
test('线路三先查版本和内容指纹，三条线路用同一资源测速，失配禁用',async()=>{
  const {compileLine}=await import('../scripts/lines.mjs');
  const code=await compileLine('panel',mirror);
  const p=panel(common.sites[0],code),next=()=>new Promise(resolve=>setImmediate(resolve));
  assert.equal(p.rows.length,3);assert.equal(p.clicks.length,0);
  p.window.YunLines.open();
  const send=(i,build)=>p.clicks[i].send(new Response(JSON.stringify({version:'20.44',build}),{headers:{'Content-Type':'application/json'}}));
  assert.equal(p.clicks[2].url,mirror.origin+'/line.json');
  send(2,'old-build');await next();
  assert.match(p.rows[2].textContent,/尚未同步/);
  assert.ok(p.rows[2].querySelector('button').disabled);
  await p.el('lineRetry').onclick();
  p.clicks[3].respond('20.44');p.clicks[4].respond('20.44');send(5,mirror.build);await next();
  assert.equal(p.clicks.length,9);
  const probes=p.clicks.slice(6);
  assert.deepEqual(probes.map(p=>p.url).sort(),[...common.sites,mirror.origin].map(u=>u+common.samplePath).sort());
  for(const item of probes){
    assert.equal(item.opts.integrity,'sha256-sample');
    item.send(new Response('verified',{headers:{'content-type':'image/webp'}}));
  }
  await next();assert.equal(p.rows[2].querySelector('button').disabled,false);p.el('lineClose').onclick();
});
