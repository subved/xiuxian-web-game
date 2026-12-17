'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {parseHTML}=require('linkedom');
const html=fs.readFileSync(path.join(__dirname,'../speed.html'),'utf8');
const script=new vm.Script(parseHTML(html).document.querySelector('script').textContent);
const origins=['https://yunxiu-wenxian.web.app','https://yunxiu-wenxian.firebaseapp.com'];
const web=origins[0],alt=origins[1];
const entry='<title>云岫问仙 · 仙府英姿 V20.39</title><script defer src="pack/client-6d62a2a2a1c86935.js"></script>';
const times={startTime:3,domainLookupStart:4,domainLookupEnd:7,connectStart:7,secureConnectionStart:9,connectEnd:15,requestStart:16,responseStart:50,responseEnd:61};
const idle=()=>new Promise(resolve=>setImmediate(resolve));
function open({origin=web,parent,fetch=async()=>{},timer=setTimeout,performance,clipboard}={}){
  const {document}=parseHTML(html);
  const listeners=new Set();
  const window={fetch,AbortController,TextDecoder,addEventListener:(k,f)=>listeners.add(f),removeEventListener:(k,f)=>listeners.delete(f)};
  window.parent=parent||window;
  for(const select of document.querySelectorAll('select'))select.firstElementChild.selected=true;
  script.runInNewContext({window,parent:window.parent,document,navigator:{clipboard},location:{origin,search:parent?'?probe=1':''},
    AbortController,TextDecoder,URL,fetch,setTimeout:timer,clearTimeout,performance:performance||{now:()=>3,getEntriesByType:()=>[times],getEntriesByName:()=>[times]}});
  const message=(source,origin,data='yun-speed-v1')=>[...listeners].forEach(fn=>fn({source,origin,data}));
  const el=id=>document.getElementById(id);
  return {message,document,el,frame:()=>document.querySelector('iframe'),listeners};
}
async function child(fetch,extra={}){
  const replies=[];
  let end;
  const done=new Promise(resolve=>end=resolve);
  const parent={postMessage(msg,to){
    assert.equal(to,alt);
    replies.push(msg);
    if(msg.done||msg.failed)end();
  }};
  const t=open({fetch,parent,...extra});
  t.message(parent,'https://other.invalid');t.message({},alt);t.message(parent,alt,'not-a-test');
  assert.equal(replies.length,0);
  t.message(parent,alt);t.message(parent,alt);
  await done;
  assert.equal(replies.at(-1).done,true);
  return replies;
}
const ok=(data,mime='text/html')=>new Response(data,{headers:{'content-type':mime}});
test('测速页独立加载，不引用外部脚本或游戏存储',()=>{
  const t=open();
  assert.equal(t.document.querySelectorAll('script[src],link[rel=stylesheet],img,iframe,form').length,0);
  assert.doesNotMatch(html,/localStorage|sessionStorage|indexedDB|sendBeacon|document\.cookie|\/cloud\.js|XMLHttpRequest/);
  assert.ok(t.el('results').hidden);
  assert.ok(t.el('other').querySelector('a').href.startsWith(alt));
});
test('双站消息校验、三次首页采样、实际指纹资源和非重叠耗时',async()=>{
  const paths=[];
  const result=await child(async (url,opts)=>{
    assert.equal(opts.cache,'no-store');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');
    const u=new URL(url);assert.equal(u.origin,web);paths.push(u.pathname);
    return u.pathname==='/'?ok(entry):u.pathname.endsWith('.js')?ok('/* not executed */','text/javascript'):ok('image','image/webp');
  });
  assert.deepEqual(paths,['/','/','/','/pack/client-6d62a2a2a1c86935.js','/art/mobile.webp','/art/dot/h0.webp']);
  assert.deepEqual([result[0].nav.dns,result[0].nav.conn,result[0].nav.tls],[3,8,6]);
  assert.equal(result[1].version,'20.39');
  assert.deepEqual([result[1].row.first,result[1].row.body,result[1].row.total],[34,11,58]);
  assert.equal(result.length,8);
});
test('连接错误、错误码、伪首页和超时分开记录，三次失败后跳过大资源',async()=>{
  let n=0;
  const out=await child(async()=>{
    if(++n===1)throw new Error('network');
    if(n===2)return new Response('retry',{status:503});
    return ok(entry.replace('pack/client-','https://other.invalid/pack/client-'));
  });
  assert.deepEqual(out.slice(1,-1).map(r=>r.row.error),['网络错误','HTTP 503','内容异常']);
  assert.equal(n,3);
  const slow=await child((url,opts)=>new Promise((resolve,reject)=>opts.signal.addEventListener('abort',reject)),{timer:(fn,n)=>setTimeout(fn,n?1:0)});
  assert.deepEqual(slow.slice(1,-1).map(r=>r.row.error),['超时','超时','超时']);
});
test('部分浏览器没有资源分段数据时仍保留总时间',async()=>{
  const result=await child(async url=>new URL(url).pathname==='/'?ok(entry):ok('error page'),{performance:{now:()=>8}});
  assert.equal(result[1].row.first,undefined);assert.equal(result[1].row.total,0);
  assert.equal(result[4].row.error,'内容异常');
});
function send(t,peer,url,payload){
  t.message(peer,url,{kind:'yun-speed-v1',...payload});
}
async function finish(t,origin){
  let peer={};
  const frame=t.frame();
  assert.equal(frame.getAttribute('src'),origin+'/speed.html?probe=1');
  Object.defineProperty(frame,'contentWindow',{value:peer});
  send(t,peer,'https://other.invalid',{ready:true});
  send(t,{},origin,{ready:true});
  send(t,peer,origin,{done:true});assert.equal(t.frame(),frame);
  send(t,peer,origin,{ready:true,nav:{dns:7}});
  for(let i=0;i<6;i++)send(t,peer,origin,{row:{index:i,first:51,total:60+i,body:9},version:'20.39'});
  send(t,peer,origin,{done:true});await idle();
}
test('测速完成后释放探测页，支持连续两轮、复制回退和手动取消',async()=>{
  const t=open({origin:alt});
  for(let i=0;i<2;i++){
    const p=t.el('go').onclick();
    await finish(t,web);await finish(t,alt);await p;
    assert.equal(t.frame(),null);assert.equal(t.listeners.size,0);
    assert.match(t.el('current').textContent,/61 ms/);
  }
  await t.el('copy').onclick();
  assert.equal(t.el('manual').hidden,false);
  assert.equal(t.el('manual').value.match(/首页中位数 61\/51\/9/g).length,4);
  const p=t.el('go').onclick();await t.el('go').onclick();await p;
  assert.equal(t.frame(),null);
  assert.match(t.el('notice').textContent,/已停止/);
});
test('主域名不可达时仍测对照域名，丢弃迟到的消息',async()=>{
  let copied='',expire;
  const t=open({timer:fn=>{expire=fn},clipboard:{writeText:async text=>copied=text}});
  const p=t.el('go').onclick(),old=t.frame();
  expire();await idle();
  send(t,old,web,{done:true});
  await finish(t,alt);await p;
  await t.el('copy').onclick();
  assert.match(copied,/探测页未响应/);assert.match(copied,/firebaseapp.com.*首页 3\/3/);
  assert.equal(t.listeners.size,0);
});
