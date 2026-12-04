// app.js — الهيكل والتنقّل. كل شاشة ملف في views/ وبيصدّر mount(el, ctx) وممكن يرجّع دالة تنضيف.
import * as store from './store.js';
import { T, applyDir, isAr } from './i18n.js';
import { html, render, icon, $, $$, toast } from './ui.js';

const ROUTES = [
  { id: 'home', path: 'home', icon: 'home', label: () => T('Today', 'النهارده'), view: () => import('./views/home.js') },
  { id: 'jobs', path: 'jobs', icon: 'jobs', label: () => T('Jobs', 'الوظايف'), view: () => import('./views/jobs.js') },
  { id: 'calendar', path: 'calendar', icon: 'calendar', label: () => T('Calendar', 'التقويم'), view: () => import('./views/calendar.js') },
  { id: 'companies', path: 'companies', icon: 'building', label: () => T('Companies & people', 'الشركات والناس'), short: () => T('Companies', 'الشركات'), view: () => import('./views/companies.js') },
  { id: 'insights', path: 'insights', icon: 'chart', label: () => T('Insights', 'التحليلات'), view: () => import('./views/insights.js') },
  { id: 'settings', path: 'settings', icon: 'settings', label: () => T('Settings', 'الإعدادات'), view: () => import('./views/settings.js'), bottom: true },
];
const TABBAR = ['home', 'jobs', 'calendar', 'insights', 'more'];

export const app = {
  route: null,
  go(path) { location.hash = '#/' + path; },
  openJob(id) { import('./views/job.js').then(m => m.openJob(id)).catch(e => console.error(e)); },
  addJob(prefill) { import('./views/add.js').then(m => m.addJob(prefill)).catch(e => console.error(e)); },
  palette() { import('./views/palette.js').then(m => m.openPalette()).catch(() => {}); },
  refresh() { mountRoute(true); },
};
window.JHApp = app;   // للاختبارات وللإضافات

function theme() {
  const t = store.pref('v2theme', 'system');
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  const m = $('meta[name="theme-color"]'); if (m) m.content = dark ? '#0f1424' : '#1c2541';
}

function shell() {
  const root = $('#app');
  render(root, html`
    <a class="skip" href="#main">${T('Skip to content', 'روح للمحتوى')}</a>
    <aside class="side" aria-label="${T('Main menu', 'القايمة الرئيسية')}">
      <a class="brand" href="#/home"><span class="brand-mark">${icon('target', 18)}</span><span>Job Hunter</span></a>
      <button type="button" class="side-search" data-act="palette">${icon('search', 16)}<span>${T('Search or jump to…', 'دوّر أو روح لـ…')}</span><kbd>${isMac() ? '⌘K' : 'Ctrl K'}</kbd></button>
      <nav class="side-nav">${ROUTES.filter(r => !r.bottom).map(r => html`<a href="#/${r.path}" data-route="${r.id}">${icon(r.icon)}<span>${r.label()}</span><em class="badge" data-badge="${r.id}"></em></a>`)}</nav>
      <nav class="side-nav side-bottom">${ROUTES.filter(r => r.bottom).map(r => html`<a href="#/${r.path}" data-route="${r.id}">${icon(r.icon)}<span>${r.label()}</span></a>`)}
        <a href="../index.html?classic=1" class="side-classic">${icon('back')}<span>${T('Classic version', 'النسخة القديمة')}</span></a></nav>
    </aside>
    <div class="main">
      <header class="top">
        <h1 class="top-title" id="pageTitle"></h1>
        <div class="top-actions">
          <button type="button" class="icon-btn only-mobile" data-act="palette" aria-label="${T('Search', 'بحث')}">${icon('search')}</button>
          <button type="button" class="btn btn-primary" data-act="add">${icon('plus', 16)}<span>${T('Add job', 'ضيف وظيفة')}</span></button>
        </div>
      </header>
      <main id="main" class="view" tabindex="-1"></main>
    </div>
    <nav class="tabbar" aria-label="${T('Main menu', 'القايمة الرئيسية')}">
      ${TABBAR.map(id => {
        if (id === 'more') return html`<button type="button" data-act="more">${icon('menu')}<span>${T('More', 'المزيد')}</span></button>`;
        const r = ROUTES.find(x => x.id === id);
        return html`<a href="#/${r.path}" data-route="${r.id}">${icon(r.icon)}<span>${r.short ? r.short() : r.label()}</span></a>`;
      })}
    </nav>`);
  root.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    const a = b.dataset.act;
    if (a === 'palette') app.palette();
    if (a === 'add') app.addJob();
    if (a === 'more') moreMenu();
  });
}
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

function moreMenu() {
  import('./ui.js').then(({ modal }) => {
    const m = modal({ title: T('More', 'المزيد'), body: html`<nav class="more-list">
      ${ROUTES.filter(r => !TABBAR.includes(r.id)).map(r => html`<a href="#/${r.path}">${icon(r.icon)}<span>${r.label()}</span></a>`)}
      <a href="../index.html?classic=1">${icon('back')}<span>${T('Classic version', 'النسخة القديمة')}</span></a></nav>` });
    m.el.addEventListener('click', e => { if (e.target.closest('a')) m.close(); });
  });
}

let cleanup = null, mounted = null;
async function mountRoute(force) {
  const h = location.hash.replace(/^#\/?/, '') || 'home';
  const [path, ...rest] = h.split('/');
  const r = ROUTES.find(x => x.path === path) || ROUTES[0];
  // #/jobs/12 → يفتح الوظيفة فوق صفحة الوظايف
  if (path === 'jobs' && rest[0]) setTimeout(() => app.openJob(decodeURIComponent(rest[0])), 0);
  $$('[data-route]').forEach(a => { if (a.dataset.route === r.id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  if (mounted === r.id && !force) return;
  mounted = r.id; app.route = r.id;
  $('#pageTitle').textContent = r.label();
  document.title = r.label() + ' · Job Hunter';
  const el = $('#main');
  if (cleanup) { try { cleanup(); } catch (_) {} cleanup = null; }
  el.className = 'view view-' + r.id;
  el.innerHTML = '<div class="loading" aria-busy="true"></div>';
  try {
    const mod = await r.view();
    if (mounted !== r.id) return;
    // عنصر جديد لكل مرة: أي listeners اتحطّت على الشاشة القديمة بتروح معاها (مايتكررش الحدث لما ترجع للشاشة)
    const host = document.createElement('div'); host.className = 'view-host';
    el.replaceChildren(host);
    cleanup = mod.mount(host, { app, store, params: rest }) || null;
  } catch (e) {
    console.error(e);
    render(el, html`<div class="empty"><h2>${T('This screen is not ready yet', 'الشاشة دي لسه بتتبني')}</h2></div>`);
  }
}

function badges() {
  const due = store.followUpsDue().length;
  const b = $('[data-badge="home"]'); if (b) { b.textContent = due ? String(due) : ''; b.hidden = !due; }
  const c = store.counts(); const jb = $('[data-badge="jobs"]'); if (jb) { const n = c.applied + c.interview; jb.textContent = n ? String(n) : ''; jb.hidden = !n; }
}

async function boot() {
  applyDir(); theme();
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);
  store.on('pref:v2theme', theme);
  await store.load();
  if (store.kit('v2classic', false)) store.setKit('v2classic', false);   // فتحت الجديدة → هي الافتراضية تاني
  shell(); badges();
  store.on('change', badges);
  store.on('error', e => { if (e === 'storage-full') toast(T('Storage is full — export a backup from Settings', 'المساحة خلصت — نزّل نسخة احتياطية من الإعدادات'), { kind: 'err' }); });
  addEventListener('hashchange', () => mountRoute());
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); app.palette(); }
  });
  await mountRoute(true);
  import('./views/palette.js').catch(() => {});   // الاختصارات (/، n، g …) بتتسجّل أول ما الملف يتحمّل
  document.documentElement.classList.add('ready');
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
  import('./views/onboard.js').then(m => m.maybeOnboard && m.maybeOnboard()).catch(() => {});
}
boot();
