import {sites,channel,assetKind,download,mirror,mirrorLine,validLine,priority,buildId} from './common.mjs';

const home = sites.indexOf(self.location.origin);
const pins = __CF_FILES__;
const preference = self.location.origin + '/line-choice';
const blocked = new Map();
const isOrder = list => Array.isArray(list) && list.length <= priority.length &&
  list.every(validLine) && new Set(list).size === list.length;
const stopped = id => (blocked.get(id) || 0) > Date.now();
let revision = 0, writes = Promise.resolve();

// Keep manual intent separate from the latest measurement. Expired rankings
// can still serve the next startup, but never reuse pins across releases.
function restore(raw) {
  const state = {manual:null, order:[], at:0, build:buildId};
  if (raw === '0' || raw === '1') state.manual = Number(raw);
  else if (raw && raw !== '2') {
    const value = JSON.parse(raw);
    if (validLine(value?.manual)) state.manual = value.manual;
    if (value?.build === buildId && isOrder(value.order) &&
        Number.isSafeInteger(value.at) && value.at > 0 && value.at <= Date.now()) {
      state.order = value.order;
      state.at = value.at;
    }
  }
  return state;
}
let state;
const loaded = caches.open(channel).then(cache => cache.match(preference))
  .then(saved => saved?.text()).then(restore).catch(() => restore()).then(value => { state = value });

function routes(html = false) {
  const {manual,order} = state;
  // Pages has no HTML and is never used without a successful, current-build
  // manifest + sample probe. A first visit has just the two Firebase hosts.
  const ranked = order.length ? order : [1,0];
  const first = manual ?? ranked[0];
  const lines = [...new Set([first,...ranked,1,0])].filter(id => !stopped(id) &&
    (id !== mirrorLine || order.includes(id)));
  if (html) {
    const pagesFirst = lines[0] === mirrorLine;
    return [...new Set([...(pagesFirst && !stopped(home) ? [home] : []),...lines.filter(i => i!==mirrorLine),home,1-home])];
  }
  return lines.length ? lines : [home];
}
function status() {
  const line = routes()[0];
  return {line, manual:state.manual, at:state.at, build:buildId, order:state.order,
    fallback:line !== (state.manual ?? state.order[0] ?? 1)};
}
async function change(data) {
  if (data.build !== buildId) throw Error('version');
  const next = {...state};
  if (data.action === 'rank') {
    if (!isOrder(data.order)) throw Error('rank');
    next.order = data.order;
    next.at = data.order.length ? Date.now() : 0;
  } else if (data.action === 'choose') {
    if (!validLine(data.line) || (data.line === mirrorLine && !next.order.includes(mirrorLine))) throw Error('line');
    next.manual = data.line;
  } else if (data.action === 'auto') next.manual = null;
  else throw Error('action');
  const cache = await caches.open(channel);
  await cache.put(preference,new Response(JSON.stringify(next)));
  state = next;
  revision++;
  if (data.action === 'rank') {
    for (const id of priority) {
      if (next.order.includes(id)) blocked.delete(id);
      else blocked.set(id,Date.now()+30000);
    }
  } else if (data.action === 'choose') blocked.delete(next.manual);
}

self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('message',event=>{
  const {source,data,ports} = event;
  if (home < 0 || source?.type !== 'window' || !source.url || data?.kind !== channel || !ports[0]) return;
  const from = new URL(source.url);
  if (from.origin !== sites[home] || !['/','/index.html'].includes(from.pathname)) return;
  const reply = ports[0];
  writes = writes.then(async()=>{
    await loaded;
    if (data.action !== 'read') await change(data);
    reply.postMessage(status());
  }).catch(()=>reply.postMessage({error:true}));
  event.waitUntil(writes);
});

async function serve(request,kind) {
  await loaded;
  const url = new URL(request.url), html = kind === 'html', stamp = revision;
  const pin = pins[url.pathname];
  // During a release old tabs may request a file unknown to this worker.
  // Only Firebase is trusted to serve such URLs.
  const order = routes(html).filter(id=>id!==mirrorLine || !!pin);
  if (!order.length) return fetch(request);
  for (let index=0;index<order.length;index++) {
    const id=order[index], last=index===order.length-1;
    const target=id===mirrorLine ? mirror : sites[id];
    const stop=new AbortController();
    const timer=setTimeout(()=>stop.abort(),last?8000:4000);
    try {
      const path=html?'/':url.pathname+url.search;
      // Do not silently treat a 404, a login page or a corrupt script as a hit.
      const {body,type}=await download(target+path,kind,stop.signal,false,id===mirrorLine?pin:'');
      return new Response(body,{headers:{
        'Content-Type':type+(kind==='image'||kind==='audio'?'':'; charset=utf-8'),
        'X-Content-Type-Options':'nosniff',
        'Cache-Control':html?'no-cache':'private, max-age=0'
      }});
    } catch (error) {
      // Requests already in flight must not override a later choice or test.
      if (stamp===revision) blocked.set(id,Date.now()+30000);
      if (last) {
        if (!order.includes(home)) return fetch(request);
        throw error;
      }
    } finally { clearTimeout(timer) }
  }
}
self.addEventListener('fetch',event=>{
  if (home<0) return;
  const kind=assetKind(event.request,sites[home]);
  if (kind) event.respondWith(serve(event.request,kind));
});
