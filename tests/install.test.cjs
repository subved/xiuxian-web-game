'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {readFileSync}=require('node:fs');
const {resolve,join}=require('node:path');
const root=resolve(process.env.GAME_DIST||join(__dirname,'..'));
const read=name=>readFileSync(join(root,name));
const html=read('index.html').toString();
const code=html.match(/<script id="appInstall">([\s\S]*?)<\/script>/)[1];

test('安装清单始终从原站首页启动，图标尺寸与声明一致',()=>{
  assert.match(html,/<link rel="manifest" href="app.webmanifest">/);
  const app=JSON.parse(read('app.webmanifest'));
  assert.equal(app.name,'云岫问仙');
  assert.equal(app.display,'standalone');
  for(const host of ['yunxiu-wenxian.web.app','yunxiu-wenxian.firebaseapp.com']){
    const base='https://'+host+'/';
    for(const key of ['id','scope','start_url'])
      assert.equal(new URL(app[key],base+'app.webmanifest').href,base);
  }
  assert.deepEqual(app.icons.filter(i=>!i.purpose||i.purpose==='any').map(i=>i.sizes),['192x192','512x512']);
  assert.ok(app.icons.some(i=>i.purpose==='maskable'));
  const apple=html.match(/rel="apple-touch-icon" sizes="180x180" href="([^"]+)"/)[1];
  for(const {src,sizes} of [...app.icons,{src:apple,sizes:'180x180'}]){
    const png=read(src);
    assert.equal(png.toString('hex',0,8),'89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16)+'x'+png.readUInt32BE(20),sizes);
  }
});

function browser(userAgent='Chrome',options={}){
  const events={},nodes={},html={dataset:{},toggleAttribute:(k,on)=>html[k]=on};
  const getElementById=id=>nodes[id]??={};
  const panel=Object.assign(getElementById('installGuide'),{
    open:false,showModal(){this.open=true},close(){this.open=false},
    querySelector:getElementById,addEventListener(){}
  });
  const mode={matches:!!options.standalone,addEventListener:(k,f)=>events[k]=f};
  const window={isSecureContext:true,matchMedia:()=>mode,addEventListener:(k,f)=>events[k]=f};
  window.top=window;
  vm.runInNewContext(code,{window,document:{documentElement:html,getElementById},
    navigator:{userAgent,...options},location:{protocol:options.protocol||'https:'}});
  return {api:window.YunInstall,events,mode,panel,nodes,hidden:()=>html['data-installed']};
}
test('原生安装等待用户操作，重复点击不会重复调用，取消后可以查看指引或重试',async()=>{
  const b=browser();
  let calls=0,cancel,prevented=false;
  b.events.beforeinstallprompt({preventDefault(){prevented=true},prompt(){
    calls++;return new Promise(resolve=>cancel=resolve);
  }});
  assert.ok(prevented);assert.equal(calls,0);
  const pending=b.api.open();
  await b.api.open();
  assert.equal(calls,1);assert.ok(!b.panel.open);
  cancel({outcome:'dismissed'});await pending;
  assert.ok(!b.hidden());assert.ok(!b.panel.open);
  await b.api.open();
  assert.ok(b.panel.open);assert.ok(b.nodes.installNow.hidden);
  b.events.beforeinstallprompt({preventDefault(){},prompt(){calls++},userChoice:Promise.resolve({outcome:'accepted'})});
  assert.ok(!b.nodes.installNow.hidden);
  await b.nodes.installNow.onclick();
  assert.equal(calls,2);assert.ok(!b.panel.open);assert.ok(b.hidden());
});
test('原生安装失败有指引，安装完成或独立窗口启动隐藏入口，文件试玩不启用',async()=>{
  const b=browser();
  b.events.beforeinstallprompt({preventDefault(){},prompt(){throw Error('expired')}});
  await b.api.open();assert.ok(b.panel.open);
  b.events.appinstalled();assert.ok(b.hidden());assert.ok(!b.panel.open);
  await b.api.open();assert.ok(!b.panel.open);
  const s=browser('Safari',{standalone:true});
  assert.ok(s.hidden());await s.api.open();assert.ok(!s.panel.open);
  const m=browser();m.mode.matches=true;m.events.change();assert.ok(m.hidden());
  m.mode.matches=false;m.events.change();assert.ok(!m.hidden());
  assert.equal(browser('Chrome',{protocol:'file:'}).api,undefined);
});
test('手动安装指引区分苹果、安卓、内置浏览器及电脑，关闭时保留下层界面',async()=>{
  for(const [ua,step] of [['iPhone','Safari'],['Macintosh','Safari'],['Android','浏览器菜单'],
    ['Android MicroMessenger','在浏览器中打开'],['Macintosh Safari/605','程序坞'],['Chrome','安装图标']]){
    const b=browser(ua,{maxTouchPoints:ua==='Macintosh'?5:0});
    await b.api.open();assert.ok(b.panel.open);
    assert.ok(b.nodes.installFirst.textContent.includes(step));
    b.nodes.installBack.onclick();assert.ok(!b.panel.open);
  }
});
