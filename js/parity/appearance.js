// parity/appearance.js — إعدادات الشكل المتقدمة اللي كانت في القديم وليها تأثير حقيقي:
// لون مميّز، حجم الخط، وضع مضغوط، الحركة، اختصارات الكيبورد، مسح الكاش، ورجوع للافتراضي.
import * as store from '../store.js';
import { T, isAr } from '../i18n.js';
import { html, render, raw, icon, $, $$, toast, confirmBox } from '../ui.js';

export const ACCENTS = [['indigo', '#4338ca', 'Indigo', 'نيلي'], ['teal', '#0f766e', 'Teal', 'تركواز'], ['blue', '#1d4ed8', 'Blue', 'أزرق'],
  ['violet', '#7c3aed', 'Violet', 'بنفسجي'], ['rose', '#be123c', 'Rose', 'وردي'], ['slate', '#334155', 'Slate', 'رمادي']];
export const SIZES = [['s', 'Small', 'صغير'], ['m', 'Medium', 'متوسط'], ['l', 'Large', 'كبير'], ['xl', 'Extra large', 'كبير جدًا']];
const DEF = { accent: 'indigo', fontSize: 'm', compact: false, motion: true, shortcuts: true };
export const get = k => store.pref(k, DEF[k]);

export function applyAppearance() {
  const r = document.documentElement;
  const a = get('accent'); if (a && a !== 'indigo') r.dataset.accent = a; else delete r.dataset.accent;
  const f = get('fontSize'); if (f && f !== 'm') r.dataset.fs = f; else delete r.dataset.fs;
  r.classList.toggle('compact', !!get('compact'));
  r.classList.toggle('no-motion', get('motion') === false);
  r.classList.toggle('no-shortcuts', get('shortcuts') === false);
}
let started = false;
export function startAppearance() {
  if (started) return; started = true;
  applyAppearance();
  store.on('pref', ({ key } = {}) => { if (key in DEF || key === 'all') applyAppearance(); });
  store.on('change', e => { if (e && (e.all || e.remote)) applyAppearance(); });
  // الاختصارات: لو مقفولة نوقف المفاتيح ذات الحرف الواحد قبل ما توصل لـ palette.js (Ctrl/⌘K يفضل شغال)
  document.addEventListener('keydown', e => {
    if (get('shortcuts') !== false || e.ctrlKey || e.metaKey || e.altKey) return;
    const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
    if (e.key.length === 1) e.stopImmediatePropagation();
  }, true);
}

export async function clearCache() {
  let n = 0;
  try { if (self.caches) { const ks = await caches.keys(); await Promise.all(ks.filter(k => k.includes('job-hunter') || k.startsWith('pwa:')).map(k => caches.delete(k).then(ok => { if (ok) n++; }))); } } catch (_) {}
  try { if (navigator.serviceWorker) { const r = await navigator.serviceWorker.getRegistration(); if (r) await r.update(); } } catch (_) {}
  return n;
}

const seg = (key, opts) => html`<div class="seg pa-seg" role="radiogroup" aria-labelledby="pa-l-${key}">${opts.map(([v, en, ar]) => html`<button type="button" role="radio" aria-checked="${String(get(key)) === String(v)}" data-pa="${key}" data-v="${v}">${T(en, ar)}</button>`)}</div>`;
const sw = (key, id) => html`<label class="pa-switch"><input type="checkbox" role="switch" id="${id}" data-pa-bool="${key}" ${get(key) ? raw('checked') : ''}><span aria-hidden="true"></span></label>`;

// بيتركّب جوّه قسم «الشكل واللغة» في الإعدادات
export function mountAppearanceSettings(host) {
  const paint = () => render(host, html`<div class="pa-wrap">
    <div class="st-row"><div><span class="st-l" id="pa-l-accent">${T('Accent colour', 'اللون المميّز')}</span><p class="hint">${T('Buttons, links and the selected tab.', 'الزراير واللينكات والتاب المختار.')}</p></div>
      <div class="pa-accents" role="radiogroup" aria-labelledby="pa-l-accent">${ACCENTS.map(([v, c, en, ar]) => html`<button type="button" role="radio" class="pa-dot" style="--c:${c}" aria-checked="${get('accent') === v}" data-pa="accent" data-v="${v}" aria-label="${T(en, ar)}" title="${T(en, ar)}"></button>`)}</div></div>
    <div class="st-row"><div><span class="st-l" id="pa-l-fontSize">${T('Text size', 'حجم الخط')}</span></div>${seg('fontSize', SIZES)}</div>
    <div class="st-row"><div><label class="st-l" for="pa-compact">${T('Compact mode', 'الوضع المضغوط')}</label><p class="hint">${T('Less space between things — more fits on the screen.', 'مسافات أقل — حاجات أكتر تبان في الشاشة.')}</p></div>${sw('compact', 'pa-compact')}</div>
    <div class="st-row"><div><label class="st-l" for="pa-motion">${T('Animations', 'الحركة')}</label><p class="hint">${T('Turn off to stop sliding and fading.', 'اقفلها علشان توقف الانزلاق والتلاشي.')}</p></div>${sw('motion', 'pa-motion')}</div>
    <div class="st-row"><div><label class="st-l" for="pa-keys">${T('Keyboard shortcuts', 'اختصارات الكيبورد')}</label><p class="hint">${T('Single keys like N, / and G then H. Ctrl K always works.', 'المفاتيح الفردية زي N و / و G بعدها H. Ctrl K شغال على طول.')}</p></div>${sw('shortcuts', 'pa-keys')}</div>
    <div class="st-row"><div><span class="st-l">${T('App cache', 'كاش التطبيق')}</span><p class="hint">${T('Downloads the latest version of the app. Your data is not touched.', 'بينزّل أحدث نسخة من التطبيق. بياناتك مش بتتلمس.')}</p></div>
      <button type="button" class="btn btn-sm" data-pa-cache>${icon('undo', 14)}${T('Clear cache', 'امسح الكاش')}</button></div>
    <div class="st-row"><div><span class="st-l">${T('Display settings', 'إعدادات العرض')}</span></div>
      <button type="button" class="btn btn-sm btn-ghost" data-pa-reset>${T('Reset to default', 'رجّع الافتراضي')}</button></div>
  </div>`);
  paint();
  const off = store.on('pref', ({ key } = {}) => { if (key in DEF) paint(); });
  host.addEventListener('click', async e => {
    const b = e.target.closest('[data-pa]');
    if (b) { const k = b.dataset.pa; store.setPref(k, b.dataset.v); applyAppearance(); toast(T('Saved', 'اتحفظ'), { ms: 1400 }); return; }
    if (e.target.closest('[data-pa-cache]')) { const n = await clearCache(); toast(n ? T('Cache cleared — reload to get the latest version', 'الكاش اتمسح — اعمل ريلود علشان تاخد أحدث نسخة') : T('Cache is already clean', 'الكاش نضيف'), n ? { undo: () => location.reload(), actionLabel: T('Reload', 'ريلود') } : {}); return; }
    if (e.target.closest('[data-pa-reset]')) {
      if (!await confirmBox(T('Reset display settings?', 'ترجّع إعدادات العرض للافتراضي؟'), { ok: T('Reset', 'رجّع') })) return;
      Object.entries(DEF).forEach(([k, v]) => store.setPref(k, v)); applyAppearance(); toast(T('Display settings reset', 'إعدادات العرض رجعت للافتراضي'));
    }
  });
  host.addEventListener('change', e => { const c = e.target.closest('[data-pa-bool]'); if (c) { store.setPref(c.dataset.paBool, c.checked); applyAppearance(); toast(T('Saved', 'اتحفظ'), { ms: 1400 }); } });
  return off;
}

