// find/saved.js — عمليات البحث المحفوظة.
// التخزين في localStorage مفتاح 'job-hunter:find' بالشكل ده (أي شاشة تانية — زي صندوق التنبيهات — تقدر تقراه):
// {
//   v: 1,
//   last: { role, location, workplace, level, posted, sites[] },          // آخر بحث اتعمل في الشاشة
//   searches: [{
//     id: string, name: string, params: {...نفس شكل last},
//     createdAt: ms, lastOpened: ms|null,
//     everyDays: 0|1|2|3|7|14,      // 0 = من غير تذكير
//     remind: boolean               // true لما الميعاد ييجي (everyDays>0 && مرّ everyDays من lastOpened أو من createdAt لو عمره ما اتفتح)
//   }]
// }
// remind بيتحسب ويتكتب في التخزين كل ما الشاشة تتفتح أو حاجة تتغيّر، والدالة dueSearches() بترجّع المستحق دلوقتي.
import { DEFAULT_PARAMS } from './urls.js';

export const KEY = 'job-hunter:find';
const DAY = 864e5;

export function read() {
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && Array.isArray(o.searches)) return o; } catch (_) {}
  return { v: 1, last: null, searches: [] };
}
function write(o) { refresh(o, false); try { localStorage.setItem(KEY, JSON.stringify(o)); return true; } catch (_) { return false; } }

export function isDue(s, now = Date.now()) {
  const n = +s.everyDays || 0; if (!n) return false;
  const base = s.lastOpened || s.createdAt || 0;
  return now - base >= n * DAY;
}
function refresh(o, save = true) { const now = Date.now(); o.searches.forEach(s => { s.remind = isDue(s, now); }); if (save) try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_) {} return o; }

export function list() { return refresh(read()).searches; }
export function dueSearches() { return list().filter(s => s.remind); }
export function lastParams() { const o = read(); return o.last ? { ...DEFAULT_PARAMS, ...o.last } : null; }
export function setLast(params) { const o = read(); o.last = clean(params); write(o); }

function clean(p) { const x = { ...DEFAULT_PARAMS, ...p }; return { role: String(x.role || '').trim(), location: String(x.location || '').trim(), workplace: x.workplace, level: x.level, posted: x.posted, sites: (x.sites || []).slice() }; }
export function autoName(p) { return [p.role, p.location].map(s => String(s || '').trim()).filter(Boolean).join(' · ') || 'Search'; }

export function save(params, { name, everyDays = 0 } = {}) {
  const o = read(); const p = clean(params);
  const s = { id: 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: String(name || '').trim() || autoName(p), params: p, createdAt: Date.now(), lastOpened: null, everyDays: +everyDays || 0, remind: false };
  o.searches.unshift(s); write(o); return s;
}
export function update(id, patch) { const o = read(); const s = o.searches.find(x => x.id === id); if (!s) return null; Object.assign(s, patch); if (patch.params) s.params = clean(patch.params); write(o); return s; }
export function remove(id) { const o = read(); const i = o.searches.findIndex(x => x.id === id); if (i < 0) return null; const [s] = o.searches.splice(i, 1); write(o); return { s, i }; }
export function restore({ s, i }) { const o = read(); o.searches.splice(i, 0, s); write(o); }
export function opened(id) { return update(id, { lastOpened: Date.now() }); }
