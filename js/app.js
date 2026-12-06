// app.js — الهيكل والتنقّل. كل شاشة ملف في views/ وبيصدّر mount(el, ctx) وممكن يرجّع دالة تنضيف.
import * as store from './store.js';
import { T, applyDir, isAr, setLang } from './i18n.js';
import { html, render, icon, $, $$, toast, topLayer } from './ui.js';

const ROUTES = [
  { id: 'home', path: 'home', group: 'work', icon: 'home', label: () => T('Today', 'النهارده'), view: () => import('./views/home.js') },
  { id: 'jobs', path: 'jobs', group: 'work', icon: 'jobs', label: () => T('Jobs', 'الوظايف'), view: () => import('./views/jobs.js') },
  { id: 'calendar', path: 'calendar', group: 'work', icon: 'calendar', label: () => T('Calendar', 'التقويم'), view: () => import('./views/calendar.js') },
  { id: 'tasks', path: 'tasks', group: 'work', icon: 'check', label: () => T('Tasks', 'المهام'), view: () => import('./views/tasks.js') },
  { id: 'inbox', path: 'inbox', group: 'work', icon: 'bell', label: () => T('Reminders', 'التنبيهات'), view: () => import('./views/inbox.js') },
  { id: 'find', path: 'find', group: 'grow', icon: 'search', label: () => T('Find jobs', 'دوّر على شغل'), short: () => T('Find', 'دوّر'), view: () => import('./views/find.js') },
  { id: 'career', path: 'career', group: 'grow', icon: 'career', label: () => T('Career kit', 'عدّة الشغل'), view: () => import('./views/career.js') },
  { id: 'learn', path: 'learn', group: 'grow', icon: 'book', label: () => T('Learn', 'التعلّم'), view: () => import('./views/learn.js') },
  { id: 'growth', path: 'growth', group: 'grow', icon: 'target', label: () => T('Goals & certificates', 'الأهداف والشهادات'), short: () => T('Goals', 'الأهداف'), view: () => import('./views/growth.js') },
  { id: 'companies', path: 'companies', group: 'track', icon: 'building', label: () => T('Companies & people', 'الشركات والناس'), short: () => T('Companies', 'الشركات'), view: () => import('./views/companies.js') },
  { id: 'offers', path: 'offers', group: 'track', icon: 'money', label: () => T('Offers', 'العروض'), view: () => import('./views/offers.js') },
  { id: 'insights', path: 'insights', group: 'track', icon: 'chart', label: () => T('Insights', 'التحليلات'), view: () => import('./views/insights.js') },
  { id: 'timeline', path: 'timeline', group: 'track', icon: 'flag', label: () => T('Timeline', 'الخط الزمني'), view: () => import('./views/timeline.js') },
  { id: 'review', path: 'review', group: 'track', icon: 'review', label: () => T('Weekly review', 'مراجعة الأسبوع'), short: () => T('Review', 'المراجعة'), view: () => import('./views/review.js') },
  { id: 'profile', path: 'profile', icon: 'people', label: () => T('Profile', 'ملفك'), view: () => import('./views/profile.js'), bottom: true },
  { id: 'admin', path: 'admin', icon: 'shield', label: () => T('Admin', 'لوحة المدير'), view: () => import('./views/admin.js'), bottom: true, admin: true },
  { id: 'settings', path: 'settings', icon: 'settings', label: () => T('Settings', 'الإعدادات'), view: () => import('./views/settings.js'), bottom: true },
];
const GROUPS = [
  { id: 'work', label: () => T('Your search', 'شغلك') },
  { id: 'grow', label: () => T('Get better', 'طوّر نفسك') },
  { id: 'track', label: () => T('Track', 'تابع') },
];
const TABBAR = ['home', 'jobs', 'learn', 'inbox', 'more'];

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
      ${GROUPS.map(g => html`<nav class="side-nav" aria-label="${g.label()}">${g.id !== 'work' ? html`<p class="side-group">${g.label()}</p>` : ''}
        ${ROUTES.filter(r => r.group === g.id).map(r => html`<a href="#/${r.path}" data-route="${r.id}">${icon(r.icon)}<span>${r.label()}</span><em class="badge" data-badge="${r.id}" hidden></em></a>`)}</nav>`)}
      <nav class="side-nav side-bottom">${ROUTES.filter(r => r.bottom).map(r => html`<a href="#/${r.path}" data-route="${r.id}" ${r.admin && !adminOn ? 'hidden' : ''}>${icon(r.icon)}<span>${r.label()}</span></a>`)}</nav>
    </aside>
    <div class="main">
      <header class="top">
        <h1 class="top-title" id="pageTitle"></h1>
        <div class="top-actions">
          <button type="button" class="icon-btn only-mobile" data-act="palette" aria-label="${T('Search', 'بحث')}">${icon('search')}</button>
          <span class="acc-slot" data-account></span>
          <button type="button" class="lang-btn" data-act="lang" lang="${isAr() ? 'en' : 'ar'}" aria-label="${T('التبديل للعربي', 'Switch to English')}" title="${T('العربية', 'English')}">${isAr() ? 'EN' : 'ع'}</button>
          <button type="button" class="icon-btn" data-act="theme" aria-label="${T('Light or dark', 'فاتح أو غامق')}" title="${T('Light or dark', 'فاتح أو غامق')}">${icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}</button>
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
}
function onShellClick(e) {
  const b = e.target.closest('[data-act]'); if (!b || !b.closest('.side, .top, .tabbar')) return;
  const a = b.dataset.act;
  if (a === 'palette') app.palette();
  if (a === 'add') app.addJob();
  if (a === 'more') moreMenu();
  if (a === 'lang') switchLang();
  if (a === 'theme') {
    const dark = document.documentElement.dataset.theme === 'dark';
    store.setPref('v2theme', dark ? 'light' : 'dark');
    render(b, icon(dark ? 'moon' : 'sun'));
  }
}
// تغيير اللغة فورًا: نعيد رسم الهيكل والشاشة الحالية في نفس المكان (من غير reload)
function switchLang() {
  while (topLayer()) topLayer().close();
  const y = scrollY;
  setLang(isAr() ? 'en' : 'ar');
  shell(); badges(); inboxBadge(); accountSlot();
  mounted = null; mountRoute(true).then(() => scrollTo(0, y));
  store.emit && store.emit('lang', isAr() ? 'ar' : 'en');
  toast(T('Switched to English', 'اتحوّلت للعربي'));
}
let inboxBadge = () => {};
// لوحة المدير: بتظهر في القايمة بس للمديرين (والشاشة نفسها بتتأكد تاني، والسيرفر بيرفض أي حد تاني)
let adminOn = false;
function adminLink(on) { adminOn = !!on; $$('[data-route="admin"]').forEach(a => { a.hidden = !adminOn; }); }
// الحساب والمزامنة (زرار الدخول / حالة المزامنة في الهيدر)
function accountSlot() { import('./views/account.js').then(m => m.mountTopbar($('[data-account]'))).catch(e => console.error(e)); }
const isMac = () => /Mac|iPhone|iPad/.test(navigator.platform);

function moreMenu() {
  import('./ui.js').then(({ modal }) => {
    const m = modal({ title: T('More', 'المزيد'), body: html`<nav class="more-list">
      ${ROUTES.filter(r => !TABBAR.includes(r.id) && (!r.admin || adminOn)).map(r => html`<a href="#/${r.path}">${icon(r.icon)}<span>${r.label()}</span></a>`)}
      <button type="button" data-more="theme">${icon(document.documentElement.dataset.theme === 'dark' ? 'sun' : 'moon')}<span>${document.documentElement.dataset.theme === 'dark' ? T('Light mode', 'الوضع الفاتح') : T('Dark mode', 'الوضع الغامق')}</span></button>
      <button type="button" data-more="lang">${icon('globe')}<span>${isAr() ? 'English' : 'العربية'}</span></button></nav>` });
    m.el.addEventListener('click', e => {
      if (e.target.closest('a')) m.close();
      const x = e.target.closest('[data-more]'); if (!x) return;
      m.close();
      if (x.dataset.more === 'lang') switchLang();
      else store.setPref('v2theme', document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    });
  });
}

let cleanup = null, mounted = null;
async function mountRoute(force) {
  const h = location.hash.replace(/^#\/?/, '') || 'home';
  if (/^add(\?|$)/.test(h)) { import('./find/clip.js').then(m => m.handleAddLink('#/' + h)); history.replaceState(null, '', '#/jobs'); return mountRoute(force); }   // زرار «احفظ في Job Hunter»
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
  await import('./parity/boot.js').then(m => m.boot()).catch(e => console.error(e));
  import('./learn/course.js').then(m => m.boot()).catch(e => console.error(e));   // خطة الكورس: المهمة ↔ دروس اليوم
  import('./views/offers.js').then(m => m.migrateInternships()).catch(() => {});   // التدريبات القديمة بقت وظايف نوعها internship
  import('./views/inbox.js').then(m => {
    m.startReminders();
    const put = () => { const b = $('[data-badge="inbox"]'); if (b) { const n = m.unreadCount(); b.textContent = n || ''; b.hidden = !n; } };
    inboxBadge = put;
    store.on('reminders', put); store.on('change', put); setTimeout(put, 0);
  }).catch(() => {});
  import('./sync.js').then(m => { m.start(); adminLink(m.isAdmin()); store.on('sync', () => adminLink(m.isAdmin())); }).catch(e => console.error(e));   // بيبدأ يراقب التغييرات، وبيدخل Firebase بس لو متجهّز
  shell(); badges(); accountSlot();
  $('#app').addEventListener('click', onShellClick);
  store.on('change', badges);
  store.on('error', e => { if (e === 'storage-full') toast(T('Storage is full — export a backup from Settings', 'المساحة خلصت — نزّل نسخة احتياطية من الإعدادات'), { kind: 'err' }); });
  addEventListener('hashchange', () => mountRoute());
  addEventListener('scroll', () => document.documentElement.classList.toggle('scrolled', scrollY > 4), { passive: true });
  addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); app.palette(); }
  });
  await mountRoute(true);
  if (/[?&](url|text|title)=/.test(location.search)) import('./find/clip.js').then(m => m.handleShare());   // مشاركة من الموبايل (Share target)
  import('./views/palette.js').catch(() => {});   // الاختصارات (/، n، g …) بتتسجّل أول ما الملف يتحمّل
  document.documentElement.classList.add('ready');
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});
  import('./views/onboard.js').then(m => m.maybeOnboard && m.maybeOnboard()).catch(() => {});
}
boot();
