// Only these two public domains receive the same Firebase Hosting deployment.
// Never accept a host from a query string, a message, or a saved character.
export const sites = ['https://yunxiu-wenxian.web.app', 'https://yunxiu-wenxian.firebaseapp.com'];
// IDs 0 and 1 keep their pre-20.48 meanings in storage. Display order is
// independent. The retired Workers choice is never reused as a Pages opt-in.
export const mirror = typeof __CF_ORIGIN__ === 'string' ? __CF_ORIGIN__ : '';
export const mirrorLine = sites.length;
export const validLine = i => Number.isInteger(i) && i >= 0 && (i < sites.length || (i === mirrorLine && !!mirror));
export const priority = [1, mirrorLine, 0].filter(validLine);
export const buildId = typeof __CF_BUILD__ === 'string' ? __CF_BUILD__ : '';
export const maxAge = 15 * 60 * 1000;
export const samplePath = '/art/dot/c0.webp';
export const workerPath = '/line-worker.js';
export const channel = 'yunxiu-lines-v1';

export function gameVersion(text) {
  if (!text.includes('id="app"') || !text.includes('data-launch') ||
      !text.includes('云岫问仙') || !/src=["']pack\/client-[a-f0-9]{16}\.js"/.test(text)) return null;
  return text.match(/<html [^>]*data-version="(\d+\.\d+)"/)?.[1] || null;
}

// Only canonical game navigations and enumerated types of public static files.
// In particular, fetch() probes, Firebase Auth helpers, SDK and API calls bypass routing.
export function assetKind(request, origin) {
  if (request.method !== 'GET' || request.headers.has('Authorization') ||
      request.headers.has('Range') || request.cache === 'only-if-cached') return;
  const url = new URL(request.url);
  if (url.origin !== origin || url.username || url.password) return;
  const path = url.pathname;
  if (request.mode === 'navigate' && request.destination === 'document' &&
      (path === '/' || path === '/index.html') && !url.search) return 'html';
  if (request.destination === 'image' && /^\/art\/(?:[\w-]+(?:\.\d+)?\/)*[\w-]+\.(?:webp|png)$/.test(path) &&
      (!url.search || /^\?v=v[\d.]+$/.test(url.search))) return 'image';
  if (url.search) return;
  if (request.destination === '' && (path === '/art/pet-wash.mp3' || path === '/art/wall-battle.mp3' ||
    /^\/art\/gate\/(?:dry|sfx)[01]{2}\.mp3$/.test(path))) return 'audio';
  if (request.destination === 'style' && /^\/pack\/style-[a-f0-9]{16}\.css$/.test(path)) return 'css';
  if (['script','worker'].includes(request.destination) &&
      /^\/pack\/[a-z]+-[a-f0-9]{16}(?:\/(?:\d+|mail))?\.js$/.test(path)) return 'js';
}

export async function download(url, kind, signal, probe = false, integrity = '') {
  const response = await fetch(url, {mode:'cors', credentials:'omit', redirect:'error',
    referrerPolicy:'no-referrer', integrity, cache:probe || kind === 'html' ? 'no-store' : 'default', signal});
  const type = (response.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  const accepted = {html:['text/html'], js:['text/javascript','application/javascript'],
    audio:['audio/mpeg'], json:['application/json'], css:['text/css'], image:['image/webp','image/png']};
  if (response.status !== 200 || !accepted[kind].includes(type)) throw Error('type');
  const body = await response.arrayBuffer();
  if (!body.byteLength) throw Error('empty');
  const version = kind === 'html' ? gameVersion(new TextDecoder().decode(body)) : null;
  if (kind === 'html' && !version) throw Error('page');
  return {body, type, version};
}
