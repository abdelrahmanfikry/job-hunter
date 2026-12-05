// find/clip.js — «احفظ في Job Hunter» من أي صفحة وظيفة:
// 1) bookmarklet بيبعت { u: url, t: title, x: selected text / og:description, h: host } كـ base64url في #/add?d=...
// 2) Web Share Target (من الموبايل: شارك ← Job Hunter) بيفتح ./?title=&text=&url=
// الاتنين بيوصلوا لـ addFromClip() اللي بتعمل تفاصيل الوظيفة وتشوف لو متسجّلة قبل كده.
import * as S from '../store.js';
import { T } from '../i18n.js';
import { html, modal, $, toast } from '../ui.js';

// ---------- base64url لنصوص يونيكود ----------
export function b64urlEncode(str) {
  const bytes = new TextEncoder().encode(String(str)); let bin = '';
  bytes.forEach(b => { bin += String.fromCharCode(b); });
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export function b64urlDecode(s) {
  s = String(s || '').replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
  const bin = atob(s); const bytes = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

// ---------- الـ bookmarklet ----------
// appUrl = عنوان التطبيق نفسه (من غير #). الكود صغير وبيشتغل في أي صفحة (من غير مكتبات).
export function bookmarklet(appUrl) {
  const base = String(appUrl).replace(/#.*$/, '');
  const code = `(function(){try{var m=function(n){var e=document.querySelector('meta[property="'+n+'"],meta[name="'+n+'"]');return e&&e.content||''};`
    + `var s=String(window.getSelection?getSelection():'').trim();`
    + `var d={u:location.href,t:m('og:title')||document.title,x:(s||m('og:description')||m('description')).slice(0,2500),h:location.hostname};`
    + `var b=new TextEncoder().encode(JSON.stringify(d)),r='';for(var i=0;i<b.length;i++)r+=String.fromCharCode(b[i]);`
    + `var z=btoa(r).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');`
    + `window.open(${JSON.stringify(base)}+'#/add?d='+z,'_blank')}catch(e){alert('Job Hunter: '+e.message)}})()`;
  return 'javascript:' + encodeURIComponent(code).replace(/'/g, '%27');
}

export function linkFor(data, appUrl) { return String(appUrl).replace(/#.*$/, '') + '#/add?d=' + b64urlEncode(JSON.stringify(data)); }

// ---------- تنضيف العنوان وفهم شكل كل موقع ----------
const SOURCE = [[/linkedin\./, 'LinkedIn'], [/indeed\./, 'Indeed'], [/wuzzuf\./, 'Wuzzuf'], [/bayt\./, 'Bayt'], [/glassdoor\./, 'Glassdoor'], [/forasna\./, 'Forasna'], [/google\./, 'Google'], [/naukrigulf\./, 'Naukrigulf'], [/gulftalent\./, 'GulfTalent']];
export function sourceOf(hostOrUrl) {
  let h = String(hostOrUrl || ''); try { if (/^https?:/.test(h)) h = new URL(h).hostname; } catch (_) {}
  h = h.replace(/^www\./, '').toLowerCase();
  const hit = SOURCE.find(([re]) => re.test(h)); if (hit) return hit[1];
  return h ? h.split('.').slice(-2, -1)[0].replace(/^./, c => c.toUpperCase()) : '';
}

export function parseTitle(t) {
  let s = String(t || '').replace(/\s+/g, ' ').trim();
  s = s.replace(/\s*[|–—-]\s*(LinkedIn|Indeed(\.com)?|Wuzzuf|WUZZUF|Bayt\.com|Bayt|Glassdoor|Forasna|Google)\s*$/i, '').trim();
  const out = {};
  // LinkedIn: «Instabug hiring Senior Frontend Engineer in Cairo, Egypt»
  let m = /^(.+?) hiring (.+?)(?: in (.+))?$/i.exec(s);
  if (m) return { company: m[1].trim(), title: m[2].trim(), location: (m[3] || '').trim() };
  // Wuzzuf: «Frontend Developer Job in Cairo, Egypt - Instabug - Wuzzuf»  (الـ Wuzzuf اتشال فوق)
  m = /^(.+?) Job in (.+?) - (.+)$/i.exec(s);
  if (m) return { title: m[1].trim(), location: m[2].trim(), company: m[3].trim() };
  // Indeed: «Frontend Developer - Instabug - Cairo» / «Title - Company»
  const parts = s.split(/\s+[-–—|]\s+/).map(x => x.trim()).filter(Boolean);
  if (parts.length >= 3) return { title: parts[0], company: parts[1], location: parts.slice(2).join(', ') };
  if (parts.length === 2) return { title: parts[0], company: parts[1] };
  // Bayt: «Frontend Developer at Instabug»
  m = /^(.+?) at (.+)$/i.exec(s); if (m) return { title: m[1].trim(), company: m[2].trim() };
  out.title = s; return out;
}

export function decodeClip(hashOrQuery) {
  const m = /[?&]d=([A-Za-z0-9_-]+)/.exec(String(hashOrQuery || ''));
  if (!m) return null;
  try { const o = JSON.parse(b64urlDecode(m[1])); return o && typeof o === 'object' ? o : null; } catch (_) { return null; }
}

// من بيانات القصاصة ← حقول الوظيفة
export async function prefillFrom(d) {
  const u = String(d.u || '').trim(), x = String(d.x || '').trim();
  const fromTitle = parseTitle(d.t);
  let parsed = {};
  try { const mod = await import('../views/add.js'); if (mod.parsePost) { parsed = mod.parsePost([d.t, x].filter(Boolean).join('\n')) || {}; delete parsed.detected; } } catch (_) {}
  const p = { mode: 'manual', url: /^https?:\/\//.test(u) ? u : '', source: sourceOf(d.h || u) };
  ['salary', 'type', 'requirements'].forEach(k => { if (parsed[k] && parsed[k].length) p[k] = parsed[k]; });
  p.title = fromTitle.title || parsed.title || '';
  p.company = fromTitle.company || parsed.company || '';
  p.location = fromTitle.location || parsed.location || '';
  if (x.length > 40) p.description = x.slice(0, 4000);
  return p;
}

// ---------- منع التكرار ----------
export function normUrl(u) {
  try {
    const x = new URL(u); const host = x.hostname.replace(/^www\./, '').toLowerCase();
    const li = x.searchParams.get('currentJobId') || (/\/jobs\/view\/(?:[^/]*?-)?(\d{6,})/.exec(x.pathname) || [])[1];
    if (/linkedin\./.test(host) && li) return 'linkedin:' + li;
    const jk = x.searchParams.get('jk'); if (/indeed\./.test(host) && jk) return 'indeed:' + jk;
    return host + x.pathname.replace(/\/+$/, '').toLowerCase();
  } catch (_) { return String(u || '').trim().toLowerCase(); }
}
const norm = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
export function findDuplicate(f, jobs = S.db.jobs) {
  const u = f.url ? normUrl(f.url) : '';
  return jobs.find(j => (u && j.url && normUrl(j.url) === u) || (f.title && f.company && norm(j.title) === norm(f.title) && norm(j.company) === norm(f.company))) || null;
}

function askDuplicate(existing) {
  return new Promise(res => {
    let done = false;
    const m = modal({ title: T('You already saved this job', 'الوظيفة دي محفوظة عندك قبل كده'), onClose: () => { if (!done) res('cancel'); },
      body: html`<p class="muted">${existing.title}${existing.company ? ' — ' + existing.company : ''}</p>
        <div class="confirm-actions"><button type="button" class="btn" data-any>${T('Add it anyway', 'ضيفها تاني برضه')}</button>
        <button type="button" class="btn btn-primary" data-open autofocus>${T('Open the saved one', 'افتح المحفوظة')}</button></div>` });
    m.el.classList.add('confirm', 'fd-dup');
    $('[data-open]', m.el).onclick = () => { done = true; res('open'); m.close(); };
    $('[data-any]', m.el).onclick = () => { done = true; res('add'); m.close(); };
  });
}

// بتفتح نافذة الإضافة متعبّية (أو المحفوظة لو مكررة). بترجّع 'open' | 'add' | 'cancel' | 'bad'
export async function addFromClip(d) {
  if (!d) { toast(T('That link could not be read', 'اللينك ده مش مفهوم'), { kind: 'err' }); return 'bad'; }
  const p = await prefillFrom(d);
  const dup = findDuplicate(p);
  if (dup) {
    const a = await askDuplicate(dup);
    if (a === 'open') { window.JHApp && window.JHApp.openJob(dup.id); return 'open'; }
    if (a === 'cancel') return 'cancel';
  }
  if (window.JHApp) window.JHApp.addJob(p); else (await import('../views/add.js')).addJob(p);
  return 'add';
}

// #/add?d=...  (من الـ bookmarklet)
export function handleAddLink(hash = location.hash) { return addFromClip(decodeClip(hash)); }

// ./?title=&text=&url=  (من Share Target على الموبايل)
export function shareToClip(search = location.search) {
  const q = new URLSearchParams(search);
  const title = q.get('title') || '', text = q.get('text') || '';
  let url = q.get('url') || '';
  if (!url) { const m = /(https?:\/\/[^\s]+)/.exec(text); if (m) url = m[1]; }
  if (!title && !text && !url) return null;
  let host = ''; try { host = new URL(url).hostname; } catch (_) {}
  return { u: url, t: title || text.split('\n')[0].replace(url, '').trim(), x: text.replace(url, '').trim(), h: host };
}
export function handleShare(search = location.search) {
  const d = shareToClip(search); if (!d) return Promise.resolve('none');
  try { history.replaceState(null, '', location.pathname + '#/jobs'); } catch (_) {}
  return addFromClip(d);
}
