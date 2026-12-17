import {sites,channel,assetKind,download,mirror,mirrorLine,validLine} from './common.mjs';

const home = sites.indexOf(self.location.origin);
const pins = __CF_FILES__;
const preference = self.location.origin + '/line-choice';
let cooldown = 0, revision = 0;
// CacheStorage holds one line number only. Assets keep their normal HTTP cache
// semantics. Service workers can restart between any two requests.
let selected = caches.open(channel).then(cache => cache.match(preference))
  .then(saved => saved?.text()).then(value => {
    const line = Number(value);
    return String(line) === value && validLine(line) ? line : home;
  })
  .catch(() => home);
let writes = Promise.resolve();

self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('message', event => {
  const {source, data, ports} = event;
  if (home < 0 || source?.type !== 'window' || !source.url || data?.kind !== channel || !ports[0]) return;
  const from = new URL(source.url);
  if (from.origin !== sites[home] || !['/', '/index.html'].includes(from.pathname)) return;
  const reply = ports[0];
  const task = writes.then(async () => {
    if (data.action === 'choose' && validLine(data.line)) {
      const cache = await caches.open(channel);
      await cache.put(preference, new Response(String(data.line)));
      selected = Promise.resolve(data.line);
      cooldown = 0;
      revision++;
    } else if (data.action !== 'read') throw Error('request');
    reply.postMessage({line:await selected, fallback:cooldown > Date.now()});
  });
  writes = task.catch(() => reply.postMessage({error:true}));
  event.waitUntil(writes);
});

async function serve(request, kind) {
  const round = revision, line = await selected;
  if (line === home || cooldown > Date.now()) return fetch(request);
  const url = new URL(request.url);
  const external = line === mirrorLine;
  // Never execute unpinned assets or proxy navigation through a third-party
  // host. Fetch verifies the exact SHA-256 of each file after decompression.
  if (external && (kind === 'html' || !pins[url.pathname])) return fetch(request);
  const target = external ? mirror : sites[line];
  const path = kind === 'html' ? '/' : url.pathname + url.search;
  const timeout = new AbortController();
  const timer = setTimeout(() => timeout.abort(), 8000);
  try {
    const {body,type} = await download(target + path, kind, timeout.signal, false, external ? pins[url.pathname] : '');
    // A fresh response keeps stylesheet URLs, Worker imports and canvas pixels
    // same-origin. The bytes have already been decompressed by fetch().
    return new Response(body, {headers:{
      'Content-Type':type + (kind === 'image' ? '' : '; charset=utf-8'),
      'X-Content-Type-Options':'nosniff',
      'Cache-Control':kind === 'html' ? 'no-cache' : 'private, max-age=0'
    }});
  } catch {
    // Don't make every sprite pay another timeout. Never undo a later choice.
    if (revision === round) cooldown = Date.now() + 30000;
    return fetch(request);
  } finally {
    clearTimeout(timer);
  }
}

self.addEventListener('fetch', event => {
  if (home < 0) return;
  const kind = assetKind(event.request, sites[home]);
  if (kind) event.respondWith(serve(event.request, kind));
});
