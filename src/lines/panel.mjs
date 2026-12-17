import {sites, channel, workerPath, download} from './common.mjs';

const home = sites.indexOf(location.origin);
if (home >= 0 && ['/', '/index.html'].includes(location.pathname)) setup();

function setup() {
  const $ = id => document.getElementById(id);
  const panel = $('linePanel'), rows = [...panel.querySelectorAll('.lineRow')];
  if (!panel.showModal) {
    document.addEventListener('DOMContentLoaded', () => { if (panel.showModal) setup() }, {once:true});
    return;
  }
  const status = $('lineStatus'), help = $('lineHelp');
  const note = '耗时为本机单次下载首页的时间。选定线路失效时会尝试原入口。';
  let service;
  try { service = navigator.serviceWorker } catch { /* Storage may be blocked in a WebView. */ }
  let line = home, busy = false, generation = 0, checks = [], usable = false;
  const own = worker => worker?.scriptURL === location.origin + workerPath;
  function say(text, error = false) {
    status.textContent = text;
    status.toggleAttribute('data-error', error);
  }
  function render() {
    rows.forEach((row,i) => {
      const current = line === i;
      row.toggleAttribute('data-current', current);
      row.toggleAttribute('data-error', !!checks[i]?.error);
      row.querySelector('small').textContent = checks[i]?.text || '检测中…';
      const button = row.querySelector('button');
      button.textContent = current ? '已选用' : '切换';
      button.disabled = busy || current || !usable || !checks[i]?.ok;
    });
    $('lineRetry').disabled = busy;
    $('lineDone').disabled = busy;
    $('lineClose').disabled = busy;
  }
  function call(worker, action, choice) {
    return new Promise((resolve,reject) => {
      const port = new MessageChannel();
      const finish = value => {
        clearTimeout(timer);
        port.port1.close();
        if (value?.line === 0 || value?.line === 1) resolve(value);
        else reject(Error('worker'));
      };
      const timer = setTimeout(() => finish(null), 3500);
      port.port1.onmessage = e => finish(e.data);
      worker.postMessage({kind:channel,action,line:choice}, [port.port2]);
    });
  }
  async function connect() {
    if (own(service.controller)) return service.controller;
    const existing = await service.getRegistration('/');
    if (existing && !own(existing.active || existing.waiting || existing.installing)) throw Error('other');
    const registration = await service.register(workerPath, {scope:'/',updateViaCache:'none'});
    const ready = await service.ready;
    if (ready.scope !== registration.scope || !own(ready.active)) throw Error('inactive');
    if (!own(service.controller)) {
      await new Promise((resolve,reject) => {
        const changed = () => {
          service.removeEventListener('controllerchange', changed);
          clearTimeout(timer);
          if (own(service.controller)) resolve(); else reject(Error('inactive'));
        };
        const timer = setTimeout(changed, 2500);
        service.addEventListener('controllerchange', changed);
        if (own(service.controller)) changed();
      });
    }
    return service.controller;
  }
  async function select(i) {
    if (!panel.open || busy || line === i || !checks[i]?.ok || !usable) return;
    busy = true;
    render();
    say('正在切换线路…');
    let timer;
    try {
      const worker = await Promise.race([connect(), new Promise((_,reject) => {
        timer = setTimeout(() => reject(Error('timeout')), 8500);
      })]);
      const result = await call(worker, 'choose', i);
      if (result.line !== i) throw Error('line');
      line = result.line;
      help.hidden = true;
      say('已切换到线路' + (i === 0 ? '一' : '二') + '，下次请求新资源时生效。');
      // During a failed initial load the game has not mounted yet. Only then
      // reload the same URL. Never discard a character editor or live game.
      if (!document.body.hasAttribute('data-hero') && !document.querySelector('#popup[open]'))
        location.reload();
    } catch {
      say('未能确认换线。请重新测速查看当前线路，或继续游戏。',true);
      help.hidden = false;
      usable = false;
    } finally {
      clearTimeout(timer);
      busy = false;
      render();
    }
  }
  function cancelChecks() {
    generation++;
    for (const item of checks) item?.controller?.abort();
    checks = [];
  }
  async function probe(i, round) {
    const controller = new AbortController();
    checks[i] = {controller};
    const timer = setTimeout(() => controller.abort(), 8000);
    const start = performance.now();
    try {
      const {version} = await download(sites[i] + '/', 'html',controller.signal,true);
      if (round !== generation) return;
      const ms = Math.round(performance.now() - start);
      checks[i] = version === document.documentElement.dataset.version
        ? {ok:true,text:ms+' ms · V'+version}
        : {error:true,text:'版本不同 · V'+version};
    } catch {
      if (round !== generation) return;
      checks[i] = {error:true,text:controller.signal.aborted ? '连接超时' : '暂时无法连接'};
    } finally {
      clearTimeout(timer);
      if (round === generation) render();
    }
  }
  async function measure() {
    if (busy) return;
    cancelChecks();
    const round = generation;
    usable = false;
    help.hidden = true;
    say(note);
    render();
    sites.forEach((_,i) => probe(i,round));
    try {
      if (!service || !window.caches || (service.controller && !own(service.controller))) throw Error('unsupported');
      const current = service.controller ? await call(service.controller,'read') : {line:home};
      if (round !== generation) return;
      line = current.line;
      usable = true;
      if (current.fallback) say('所选线路刚才未响应，已临时使用原入口，稍后会自动重试。');
    } catch {
      if (round !== generation) return;
      say('当前浏览器无法在原网址换线，仍可查看测速结果。',true);
      help.hidden = false;
    }
    render();
  }
  const close = () => {if (!busy) panel.close()};
  help.querySelector('a').href = sites[1-home] + '/';
  rows.forEach((row,i) => row.querySelector('button').onclick = () => select(i));
  $('lineClose').onclick = $('lineDone').onclick = close;
  $('lineRetry').onclick = measure;
  panel.addEventListener('cancel', e => {if (busy) e.preventDefault()});
  panel.addEventListener('close', () => { if (!panel.open) cancelChecks() });
  panel.addEventListener('keydown', e => e.stopPropagation());
  const open = () => {
    if (panel.open) return;
    panel.showModal();
    measure();
  };
  $('lineOpen').hidden = false;
  $('lineOpen').onclick = open;
  window.YunLines = {open};
}
