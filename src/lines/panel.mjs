import {sites,channel,workerPath,download,mirror,mirrorLine,validLine,samplePath,priority,buildId,maxAge} from './common.mjs';
import {startReleaseReminder} from './release-reminder.mjs';

const home=sites.indexOf(location.origin);
if (home>=0 && ['/', '/index.html'].includes(location.pathname)) {
  window.YunReleaseReminder=startReleaseReminder;
  setup();
}

function setup() {
  const $=id=>document.getElementById(id);
  const panel=$('linePanel'), status=$('lineStatus'), help=$('lineHelp'), auto=$('lineAuto');
  if (!panel.showModal) {
    document.addEventListener('DOMContentLoaded',()=>{if (panel.showModal) setup()},{once:true});
    return;
  }
  if (!mirror) {
    panel.querySelector('[data-line="2"]').remove();
    $('lineDetails').textContent='换线不改网址、角色存档和登录状态。';
  }
  const rows=[];
  for (const row of panel.querySelectorAll('.lineRow')) rows[Number(row.dataset.line)]=row;
  const name=id=>rows[id].querySelector('b').textContent;
  let service;
  try { service=navigator.serviceWorker } catch { /* WebView storage blocked */ }
  let busy=false, usable=false, state={line:home,manual:null,at:0}, checks=[], round=0;
  let measuring=false, connection, notice='', fault=false, visibleAt=0;
  const script=workerPath+'?v='+(buildId || document.documentElement.dataset.version);
  const own=w=>w?.scriptURL?.split('?')[0]===location.origin+workerPath;
  const currentWorker=w=>w?.scriptURL===location.origin+script;
  const rank=()=>priority.filter(i=>checks[i]?.ok).sort((a,b)=>checks[a].ms-checks[b].ms);
  function render() {
    const ranking=rank(), automatic=state.manual===null;
    auto.setAttribute('aria-pressed',String(usable && automatic));
    auto.disabled=busy || !usable || automatic;
    auto.querySelector('strong').textContent=!usable?'未连接':automatic?'✓ 已开启':'开启';
    rows.forEach((row,i)=>{
      const current=state.line===i, fixed=state.manual===i, test=checks[i];
      row.toggleAttribute('data-current',usable && current);
      row.toggleAttribute('data-error',!!test?.error);
      row.querySelector('small').textContent=test?.ok
        ? test.ms+' ms'+(!measuring && ranking[0]===i && ranking.length>1?' · 最快':'')
        : test?.error || '检测中…';
      const button=row.querySelector('button');
      button.textContent=fixed?'已固定':test?.error?'不可用':'固定';
      button.setAttribute('aria-label',button.textContent+name(i));
      button.disabled=busy || fixed || !usable || !test?.ok;
    });
    $('lineRetry').disabled=busy;
    $('lineDone').disabled=busy;
    $('lineClose').disabled=busy;
    help.hidden=usable || measuring;
    let message=notice, error=fault;
    if (!message && !usable && !measuring) {message='当前浏览器无法原址换线，仍可查看测速结果。';error=true}
    if (!message && state.fallback && (measuring || ranking.length)) message='首选线路未响应，已临时使用'+name(state.line)+'。';
    if (!message && measuring) message='正在校验版本并下载同一张图片…';
    if (!message && !ranking.length) {message='暂无可用的测速结果，请稍后重试。';error=true}
    if (!message) message=automatic?'已选'+name(state.line)+'，连接失败时自动换线。':
      '已固定'+name(state.manual)+'，故障时临时换线。';
    status.textContent=message;
    status.toggleAttribute('data-error',error);
  }

  function call(worker,action,options={}) {
    return new Promise((resolve,reject)=>{
      const port=new MessageChannel();
      const finish=value=>{
        clearTimeout(timer);
        port.port1.close();
        if (validLine(value?.line) && value.build===buildId) resolve(value);
        else reject(Error('worker'));
      };
      const timer=setTimeout(()=>finish(null),3500);
      port.port1.onmessage=e=>finish(e.data);
      worker.postMessage({kind:channel,action,build:buildId,...options},[port.port2]);
    });
  }
  async function register() {
    if (!service || !window.caches) throw Error('unsupported');
    const existing=await service.getRegistration('/');
    const active=service.controller || existing?.active || existing?.waiting || existing?.installing;
    if (active && !own(active)) throw Error('other');
    // A versioned script URL forces the registration to upgrade even if the
    // browser just checked the previous release. ready can still refer to it.
    const registration=await service.register(script,{scope:'/',updateViaCache:'none'});
    if (registration.scope!==location.origin+'/') throw Error('scope');
    if (!currentWorker(service.controller)) await new Promise((resolve,reject)=>{
      const clean=()=>{clearTimeout(timer);service.removeEventListener('controllerchange',changed)};
      const changed=()=>{
        if (!currentWorker(service.controller)) return;
        clean();
        resolve();
      };
      const timer=setTimeout(()=>{clean();reject(Error('activation'))},6000);
      service.addEventListener('controllerchange',changed);
      changed();
    });
    return call(service.controller,'read');
  }
  function connect() {
    if (usable && currentWorker(service?.controller)) return call(service.controller,'read');
    if (!connection) {
      let timer;
      connection=Promise.race([register(),new Promise((_,reject)=>{
        timer=setTimeout(()=>reject(Error('timeout')),8500);
      })]).finally(()=>{clearTimeout(timer);connection=null});
    }
    return connection;
  }
  const failedLaunch=()=>!document.body.hasAttribute('data-hero') &&
    !document.querySelector('#popup[open]') && $('arrival')?.hasAttribute('data-failed');
  async function select(id) {
    if (!panel.open || busy || !usable || (id!==null && !checks[id]?.ok)) return;
    busy=true;
    fault=false;
    notice='正在应用线路设置…';
    render();
    try {
      // Do not wait for a slow peer before allowing a verified manual choice.
      if (measuring && rank().length)
        await call(service.controller,'rank',{order:rank()});
      state=await call(service.controller,id===null?'auto':'choose',{line:id});
      notice='';
      if (failedLaunch()) location.reload();
    } catch {
      notice='换线未完成，请重新测速后再试。';
      fault=true;
    } finally {
      busy=false;
      render();
    }
  }
  async function probe(id,ticket) {
    const control=new AbortController();
    const record=checks[id]={control};
    const timer=setTimeout(()=>control.abort(),8000);
    try {
      const remote=id===mirrorLine, origin=remote?mirror:sites[id];
      const res=await download(origin+(remote?'/line.json':'/'),remote?'json':'html',control.signal,true);
      if (ticket!==round) return;
      const meta=remote?JSON.parse(new TextDecoder().decode(res.body)):res;
      if (meta.version!==document.documentElement.dataset.version) {record.error='版本不同';return}
      if (remote && meta.build!==buildId) {record.error='资源尚未同步';return}
      const start=performance.now();
      await download(origin+samplePath,'image',control.signal,true,__CF_SAMPLE__);
      record.ms=Math.round(performance.now()-start);
      record.ok=true;
    } catch {record.error=control.signal.aborted?'连接超时':'暂时无法连接'}
    finally {
      clearTimeout(timer);
      if (ticket===round && panel.open) render();
    }
  }
  async function measure() {
    if (busy) return;
    const ticket=++round;
    for (const item of checks) item?.control.abort();
    checks=[];
    measuring=true;
    notice='';
    fault=false;
    render();
    const connected=connect().then(current=>{
      if (ticket===round) {state=current;usable=true;render()}
    }).catch(()=>{if (ticket===round) usable=false});
    await Promise.all([connected,...priority.map(id=>probe(id,ticket))]);
    if (ticket!==round) return;
    if (usable) {
      try {
        const result=await call(service.controller,'rank',{order:rank()});
        if (ticket===round && !busy) state=result;
      } catch {
        if (ticket===round) {fault=true;notice='测速结果未能保存，暂时保留原设置。'}
      }
    }
    if (ticket!==round) return;
    measuring=false;
    visibleAt=Date.now();
    render();
  }

  // No network test blocks the first screen. On metered/very slow connections
  // the user can still start a measurement explicitly.
  async function background(force=false) {
    if (measuring || busy || panel.open || document.hidden || navigator.onLine===false) return;
    const net=navigator.connection;
    if (net?.saveData || ['slow-2g','2g'].includes(net?.effectiveType)) return;
    const ticket=round;
    try {
      const current=await connect();
      if (ticket!==round || busy || panel.open) return;
      usable=true;
      state=current;
      if (!force && !failedLaunch() && state.at && Date.now()-state.at<maxAge) return;
      await measure();
      // An initial navigation can precede the first service worker. Only
      // rescue a failed boot once, never a live game or an unsaved editor.
      if (!panel.open && !measuring && usable && !fault && failedLaunch() &&
          state.manual===null && rank().length && state.line!==home) {
        const key='yunxiu.line-retry', last=Number(sessionStorage.getItem(key));
        if (!last || Date.now()-last>60000) {
          sessionStorage.setItem(key,String(Date.now()));
          location.reload();
        }
      }
    } catch { /* Browser policy must not prevent the game from starting. */ }
  }
  function open() {
    if (panel.open) return;
    panel.showModal();
    if (measuring) {render();return}
    if (visibleAt && Date.now()-visibleAt<30000 && currentWorker(service?.controller)) {
      const ticket=round;
      render();
      connect().then(s=>{if (ticket===round && !busy) {state=s;render()}}).catch(()=>measure());
    } else measure();
  }
  const close=()=>{if (!busy) panel.close()};
  help.querySelector('a').href=sites[1-home]+'/';
  rows.forEach((row,id)=>row.querySelector('button').onclick=()=>select(id));
  auto.onclick=()=>select(null);
  $('lineClose').onclick=close;
  $('lineDone').onclick=close;
  $('lineRetry').onclick=measure;
  panel.addEventListener('cancel',e=>{if (busy) e.preventDefault()});
  panel.addEventListener('keydown',e=>e.stopPropagation());
  $('lineOpen').hidden=false;
  $('lineOpen').onclick=open;
  window.YunLines={open};
  let scheduled;
  function schedule(force=false) {
    clearTimeout(scheduled);
    scheduled=setTimeout(()=>background(force),force?1200:300);
  }
  window.addEventListener('load',()=>schedule(),{once:true});
  window.addEventListener('online',()=>schedule(true));
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
  const network=()=>[navigator.connection?.type,navigator.connection?.effectiveType,navigator.connection?.saveData].join('/');
  let previous=network();
  navigator.connection?.addEventListener?.('change',()=>{
    const now=network();
    if (now!==previous) {previous=now;schedule(true)}
  });
}
