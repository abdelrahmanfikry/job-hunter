// ui.js — أدوات الواجهة المشتركة: html`` آمن، أيقونات، توست بتراجع، لوحة جانبية، نافذة، تأكيد.
import { T } from './i18n.js';

// ---------- html`` : كل قيمة بتتعمل escape تلقائيًا إلا لو اتلفّت في raw() ----------
const RAW = Symbol('raw');
export const raw = s => ({ [RAW]: String(s ?? '') });
export function esc(v) { return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function val(v) {
  if (v == null || v === false) return '';
  if (Array.isArray(v)) return v.map(val).join('');
  if (typeof v === 'object' && RAW in v) return v[RAW];
  return esc(v);
}
export function html(strings, ...vals) { let out = strings[0]; vals.forEach((v, i) => { out += val(v) + strings[i + 1]; }); return raw(out); }
export function render(el, tpl) { el.innerHTML = tpl && tpl[RAW] != null ? tpl[RAW] : val(tpl); return el; }
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// ---------- أيقونات (SVG خطّي 24px) ----------
const P = {
  play: 'M7 4.5v15l12-7.5z', external: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5', refresh: 'M20 11a8 8 0 0 0-14.3-4.9L4 8M4 4v4h4M4 13a8 8 0 0 0 14.3 4.9L20 16M20 20v-4h-4', file: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5',
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  jobs: 'M4 7h16v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M4 12h16',
  board: 'M4 4h5v16H4zM10 4h5v10h-5zM16 4h4v13h-4z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2',
  people: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6M22 21a6 6 0 0 0-4-5.6',
  building: 'M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16M15 9h4a1 1 0 0 1 1 1v11M8 8h3M8 12h3M8 16h3M2 21h20',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  book: 'M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 2h13v-4M8 7h7',
  career: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  review: 'M4 5h16v11H8l-4 4zM8 9h8M8 12h5',
  plus: 'M12 5v14M5 12h14', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM21 21l-4.3-4.3', close: 'M6 6l12 12M18 6 6 18',
  check: 'M5 12.5 10 17 19 7', chevron: 'M9 6l6 6-6 6', back: 'M15 6l-6 6 6 6', more: 'M5 12h.01M12 12h.01M19 12h.01',
  bell: 'M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.9 1.9 0 0 0 3.4 0',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z', sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7',
  mail: 'M4 5h16v14H4zM4 6l8 7 8-7', clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  pin: 'M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12zM12 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  money: 'M3 7h18v10H3zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 10v.01M18 14v.01',
  trash: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', edit: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  star: 'M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z',
  download: 'M12 4v12M6 11l6 6 6-6M4 20h16', upload: 'M12 20V8M6 13l6-6 6 6M4 4h16',
  clipboard: 'M9 4h6v3H9zM7 5H5v16h14V5h-2', spark: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5', target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01',
  shield: 'M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6zM9 12l2 2 4-4', lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
  undo: 'M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3', menu: 'M4 6h16M4 12h16M4 18h16', panel: 'M4 5h16v14H4zM9 5v14', user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0', globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
};
export const icon = (name, size = 18) => raw(`<svg class="i i-${name}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[name] || P.more}"/></svg>`);

// ---------- توست (مع زرار تراجع اختياري) ----------
let toastHost;
export function toast(msg, { undo, kind = 'info', ms = 4200, actionLabel } = {}) {
  toastHost = toastHost || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toasts', role: 'status', ariaLive: 'polite' }));
  const el = document.createElement('div'); el.className = 'toast toast-' + kind;
  render(el, html`<span>${msg}</span>${undo ? html`<button type="button" class="toast-undo">${actionLabel || T('Undo', 'تراجع')}</button>` : ''}`);
  toastHost.appendChild(el);
  let t = setTimeout(done, ms);
  function done() { clearTimeout(t); el.classList.add('out'); setTimeout(() => el.remove(), 200); }
  if (undo) el.querySelector('.toast-undo').onclick = () => { undo(); done(); };
  return done;
}

// ---------- طبقات (لوحة جانبية / نافذة) مع إدارة الفوكس و Esc ----------
const stack = [];
function trap(e) {
  const top = stack[stack.length - 1]; if (!top) return;
  if (e.key === 'Escape') { e.preventDefault(); top.close(); return; }
  if (e.key !== 'Tab') return;
  const f = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', top.el).filter(x => !x.disabled && x.offsetParent !== null);
  if (!f.length) return;
  const a = f[0], b = f[f.length - 1];
  if (e.shiftKey && document.activeElement === a) { e.preventDefault(); b.focus(); }
  else if (!e.shiftKey && document.activeElement === b) { e.preventDefault(); a.focus(); }
}
document.addEventListener('keydown', trap);

function layer(kind, { title, body, onClose, wide, label }) {
  const back = document.createElement('div'); back.className = 'layer layer-' + kind + (wide ? ' wide' : '');
  render(back, html`<div class="layer-panel" role="dialog" aria-modal="true" aria-label="${label || title || ''}">
      <header class="layer-head"><h2 class="layer-title">${title || ''}</h2>
        <button type="button" class="icon-btn layer-x" aria-label="${T('Close', 'اقفل')}">${icon('close')}</button></header>
      <div class="layer-body"></div></div>`);
  document.body.appendChild(back);
  const prev = document.activeElement;
  const api = {
    el: back, body: $('.layer-body', back), head: $('.layer-head', back),
    setTitle(t) { $('.layer-title', back).textContent = t; },
    close() {
      const i = stack.indexOf(api); if (i < 0) return; stack.splice(i, 1);
      back.classList.add('out'); setTimeout(() => back.remove(), 180);
      document.body.classList.toggle('has-layer', stack.length > 0);
      onClose && onClose(); prev && prev.focus && prev.focus();
    },
  };
  if (body != null) render(api.body, body);
  back.addEventListener('mousedown', e => { if (e.target === back) api.close(); });
  $('.layer-x', back).onclick = () => api.close();
  stack.push(api); document.body.classList.add('has-layer');
  requestAnimationFrame(() => { back.classList.add('in'); const f = $('[autofocus]', back) || $('.layer-x', back); f && f.focus(); });
  return api;
}
export const drawer = opts => layer('drawer', opts);   // لوحة جانبية (تفاصيل وظيفة)
export const modal = opts => layer('modal', opts);     // نافذة في النص (وعلى الموبايل من تحت)
export const topLayer = () => stack[stack.length - 1];

export function confirmBox(message, { ok = T('Confirm', 'تأكيد'), danger } = {}) {
  return new Promise(res => {
    let answered = false;
    const m = modal({ title: message, label: message, onClose: () => { if (!answered) res(false); },
      body: html`<div class="confirm-actions"><button type="button" class="btn" data-no>${T('Cancel', 'إلغاء')}</button>
        <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-yes autofocus>${ok}</button></div>` });
    m.el.classList.add('confirm');
    $('[data-yes]', m.el).onclick = () => { answered = true; res(true); m.close(); };
    $('[data-no]', m.el).onclick = () => { answered = true; res(false); m.close(); };
  });
}

// ---------- مساعدات صغيرة ----------
export function debounce(fn, ms = 200) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
export function copy(text) {
  if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).catch(() => fallback());
  fallback(); return Promise.resolve();
  function fallback() { const a = document.createElement('textarea'); a.value = text; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (_) {} a.remove(); }
}
export function download(name, text, type = 'text/plain') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
export const stageDot = s => raw(`<span class="dot st-${esc(s)}" aria-hidden="true"></span>`);
export function initials(name) { return String(name || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase(); }
// لون ثابت لكل شركة (للأفاتار)
export function hue(name) { let h = 0; for (const c of String(name || '')) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
export const logo = (name, size = 36) => raw(`<span class="logo" style="--h:${hue(name)};width:${size}px;height:${size}px" aria-hidden="true">${esc(initials(name))}</span>`);
