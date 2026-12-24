'use strict';
const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const idle=()=>new Promise(resolve=>setImmediate(resolve));
const minute=60000, period=5*minute;
const web='https://yunxiu-wenxian.web.app',firebase='https://yunxiu-wenxian.firebaseapp.com';
let code;
before(async()=>{
  const {compileLine}=await import('../scripts/lines.mjs');
  code=await compileLine('release-reminder');
});

// Exercise the shipped browser code with an isolated clock and no real network.
function page(t,{origin=web,pathname='/',hidden=false,onLine=true}={}){
  t.mock.timers.enable({apis:['Date','setTimeout','setInterval'],now:1700000000000});
  const requests=[],changes=[],effects=[];
  const document=Object.assign(new EventTarget(),{hidden}),navigator={onLine};
  const record=()=>effects.push('navigation or write');
  const location={origin,pathname,reload:record,assign:record,replace:record,set href(v){record()}};
  const storage={setItem:record,removeItem:record,clear:record};
  const fetch=(url,options)=>new Promise((resolve,reject)=>{
    requests.push({url,options,resolve,reject});
    options.signal.addEventListener('abort',()=>reject(Error('timeout')),{once:true});
  });
  const window=Object.assign(new EventTarget(),{document,navigator,location,fetch,Date,AbortController,
    setTimeout,clearTimeout,setInterval,clearInterval,localStorage:storage,sessionStorage:storage});
  window.window=window;
  vm.runInNewContext(code,window);
  window.YunLineBuild.startReleaseReminder({version:'20.99',onChange:v=>changes.push(v)});
  t.after(()=>assert.deepEqual(effects,[]));
  return {requests,changes,document,
    tick(ms){t.mock.timers.tick(ms)},
    async reply(version){requests.at(-1).resolve(Response.json({version}));await idle()},
    visible(){document.hidden=false;document.dispatchEvent(new Event('visibilitychange'))},
    online(){navigator.onLine=true;window.dispatchEvent(new Event('online'))}
  };
}

test('按版本分段比较，拒绝相同、回退和无效版本',()=>{
  const {isNewer}=vm.runInNewContext(code+';YunLineBuild');
  assert.ok(isNewer('20.100','20.99'));
  assert.ok(isNewer('21.0','20.999'));
  for(const v of ['20.99','20.9','19.999','V20.100','20.100.0','20.0100','20.100beta',
    '20.100<script>','20.'+'9'.repeat(64),21.1,null])
    assert.equal(isNewer(v,'20.99'),false);
});

test('前台仅请求同源清单，新版本只提示一次，回滚后撤下提示',async t=>{
  const p=page(t);
  await p.reply('20.100');
  assert.deepEqual(p.changes,['20.100']);
  p.tick(period-1);
  assert.equal(p.requests.length,1);
  p.tick(1);await p.reply('20.100');
  for(const version of ['20.101','20.99']){p.tick(period);await p.reply(version)}
  assert.deepEqual(p.changes,['20.100','20.101','']);
  assert.equal(p.requests.length,4);
  for(const {url,options} of p.requests){
    assert.equal(url,'/release.json');
    assert.equal(options.cache,'no-store');
    assert.equal(options.credentials,'omit');
    assert.equal(options.redirect,'error');
    assert.equal(options.referrerPolicy,'no-referrer');
  }
});

test('后台和离线暂停检查，重回前台和联网事件限频且不重叠',async t=>{
  const p=page(t,{origin:firebase,pathname:'/index.html',hidden:true,onLine:false});
  p.tick(period);p.visible();
  assert.equal(p.requests.length,0);
  p.online();p.visible();p.online();
  assert.equal(p.requests.length,1);
  await p.reply('20.99');
  p.tick(minute-1);p.visible();
  assert.equal(p.requests.length,1);
  p.tick(1);p.visible();
  assert.equal(p.requests.length,2);
  await p.reply('20.98');
  p.document.hidden=true;p.tick(period);
  assert.equal(p.requests.length,2);
  assert.deepEqual(p.changes,[]);
});

test('超时、网络错误、非正常响应和错误清单静默处理，下一轮可恢复',async t=>{
  const p=page(t);
  p.tick(8000);await idle();
  assert.ok(p.requests[0].options.signal.aborted);
  p.tick(period);p.requests.at(-1).reject(Error('network'));await idle();
  for(const response of [Response.json({version:'20.100'},{status:503}),
    new Response('{"version":"20.100"}'),new Response('{',{headers:{'Content-Type':'application/json'}}),
    Response.json({version:'20.100x'})]){
    p.tick(period);
    p.requests.at(-1).resolve(response);await idle();
  }
  assert.deepEqual(p.changes,[]);
  p.tick(period);await p.reply('20.100');
  assert.deepEqual(p.changes,['20.100']);
});

for(const [name,params] of [['非正式域名',{origin:'https://yunxiu-wenxian.web.app.example.org'}],
  ['非游戏页面',{pathname:'/speed.html'}]])test(name+'不发起检查',t=>{
  const p=page(t,params);
  p.tick(period);p.visible();p.online();
  assert.equal(p.requests.length,0);
});
