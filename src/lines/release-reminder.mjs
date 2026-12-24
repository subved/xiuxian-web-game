import {sites} from './common.mjs';

// The published game uses two integer components. V20.100 follows V20.99.
const valid = v => typeof v === 'string' && /^(?:0|[1-9]\d{0,8})\.(?:0|[1-9]\d{0,8})$/.test(v);
export function isNewer(candidate, current) {
  if (!valid(candidate) || !valid(current)) return false;
  const [major, minor] = candidate.split('.').map(Number);
  const [base, revision] = current.split('.').map(Number);
  return major > base || (major === base && minor > revision);
}

// Read only the hosting origin's release manifest. The mirror may be a
// deployment behind and the player may have chosen a different resource line.
export function startReleaseReminder({version, onChange}) {
  if (!valid(version) || !sites.includes(location.origin) ||
      !['/', '/index.html'].includes(location.pathname) ||
      typeof fetch !== 'function' || typeof AbortController !== 'function') return;
  let busy = false, checkedAt = -Infinity, latest = '';
  async function check() {
    if (busy || document.hidden || navigator.onLine === false || Date.now() - checkedAt < 60000) return;
    checkedAt = Date.now();
    busy = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch('/release.json', {
        cache:'no-store', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer',
        signal:controller.signal
      });
      if (response.status !== 200 || !/^application\/json(?:;|$)/i.test(response.headers.get('content-type') || '')) return;
      const next = (await response.json())?.version;
      if (!valid(next) || controller.signal.aborted) return;
      const available = isNewer(next, version) ? next : '';
      if (available !== latest) {
        latest = available;
        onChange(available);
      }
    } catch {
      // A failed check must never interrupt play, discard a notice or change lines.
    } finally {
      clearTimeout(timer);
      busy = false;
    }
  }
  document.addEventListener('visibilitychange', check);
  window.addEventListener('online', check);
  setInterval(check, 5 * 60000);
  check();
}
