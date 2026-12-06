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
  { id: 'admin', path: 'admin', icon: 'shield', label: () => T('Admin', 'لوحة المدير'), short: () => T('Admin', 'المدير'), view: () => import('./views/admin.js'), bottom: true, admin: true },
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
      <div class="side-head">
        <a class="brand" href="#/home" data-tip="Job Hunter"><span class="brand-mark">${icon('target', 18)}</span><span class="side-label">Job Hunter</span></a>
        <button type="button" class="side-rail-btn" data-act="rail" aria-pressed="${railOn() ? 'true' : 'false'}" aria-label="${railOn() ? T('Expand menu', 'وسّع القايمة') : T('Collapse menu', 'صغّر القايمة')}" data-tip="${railOn() ? T('Expand menu', 'وسّع القايمة') : T('Collapse menu', 'صغّر القايمة')}">${icon('panel', 18)}</button>
      </div>
      <div class="side-tools">
        <button type="button" class="side-search" data-act="palette" data-tip="${T('Search', 'بحث')}">${icon('search', 18)}<span class="side-label">${T('Search', 'دوّر')}</span><kbd>${isMac() ? '⌘K' : 'Ctrl K'}</kbd></button>
        <button type="button" class="side-add" data-act="add" aria-label="${T('Add job', 'ضيف وظيفة')}" title="${T('Add job', 'ضيف وظيفة')}" data-tip="${T('Add job', 'ضيف وظيفة')}">${icon('plus', 20)}</button>
      </div>
      <div class="side-scroll">
      ${GROUPS.map(g => { const open = !closedGroups().includes(g.id); return html`<nav class="side-nav side-sec${open ? '' : ' is-closed'}" data-group="${g.id}" aria-label="${g.label()}">
        <button type="button" class="side-group" data-act="group" data-g="${g.id}" aria-expanded="${open ? 'true' : 'false'}"><span>${g.label()}</span>${icon('chevron', 14)}</button>
        ${ROUTES.filter(r => r.group === g.id).map(r => html`<a href="#/${r.path}" data-route="${r.id}" data-tip="${r.label()}">${icon(r.icon, 20)}<span class="side-label">${r.label()}</span><em class="badge" data-badge="${r.id}" hidden></em></a>${r.id === 'learn' ? html`<a class="side-study" href="#/learn/course" data-study hidden></a>` : ''}`)}</nav>`; })}
      </div>
      <div class="side-foot">
        <button type="button" class="side-me" data-act="me" data-tip="${T('Your account', 'حسابك')}"></button>
        <nav class="side-nav side-bottom" aria-label="${T('Account', 'الحساب')}">${ROUTES.filter(r => r.bottom).map(r => html`<a href="#/${r.path}" data-route="${r.id}" data-tip="${r.label()}" title="${r.label()}" aria-label="${r.label()}" ${r.admin && !adminOn ? 'hidden' : ''}>${icon(r.icon, 19)}</a>`)}</nav>
      </div>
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
  if (a === 'rail') { setRail(!railOn()); }
  if (a === 'group') toggleGroup(b.dataset.g);
  if (a === 'me') openMe();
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
  shell(); applyRail(); badges(); inboxBadge(); accountSlot(); meCard(); studyLine();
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

// ---------- القايمة الجانبية: تصغير لشريط أيقونات، طيّ المجموعات، بطاقة «إنت»، سطر المذاكرة ----------
// sideRail: 'rail' | 'full' | (مش متحدد = تلقائي: شريط أيقونات تحت 1100px)
const railPref = () => store.kit('sideRail', null);
function railOn() { const p = railPref(); return p ? p === 'rail' : innerWidth < 1100; }
function applyRail() {
  railTips();
  const on = railOn(); document.documentElement.classList.toggle('side-rail', on);
  const b = $('.side-rail-btn'); if (b) { const t = on ? T('Expand menu', 'وسّع القايمة') : T('Collapse menu', 'صغّر القايمة'); b.setAttribute('aria-pressed', String(on)); b.setAttribute('aria-label', t); b.dataset.tip = t; }
}
function railTips() {
  const side = $('.side'); if (!side || side._tips) return; side._tips = true;
  let tip = document.querySelector('.side-tip'); if (!tip) { tip = document.createElement('div'); tip.className = 'side-tip'; tip.hidden = true; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
  const show = e => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (!t || !side.contains(t) || !document.documentElement.classList.contains('side-rail')) { tip.hidden = true; return; }
    const r = t.getBoundingClientRect(), sr = side.getBoundingClientRect(), rtl = document.dir === 'rtl' || document.documentElement.dir === 'rtl';
    tip.textContent = t.dataset.tip; tip.hidden = false; tip.style.top = (r.top + r.height / 2) + 'px';
    if (rtl) { tip.style.left = ''; tip.style.right = (innerWidth - sr.left + 8) + 'px'; } else { tip.style.right = ''; tip.style.left = (sr.right + 8) + 'px'; }
  };
  side.addEventListener('mouseover', show); side.addEventListener('focusin', show);
  side.addEventListener('mouseleave', () => { tip.hidden = true; }); side.addEventListener('focusout', () => { tip.hidden = true; });
  side.addEventListener('click', () => { tip.hidden = true; });
}
function setRail(on) { store.setKit('sideRail', on ? 'rail' : 'full'); applyRail(); }
const closedGroups = () => { const v = store.kit('sideClosed', []); return Array.isArray(v) ? v : []; };
function toggleGroup(id) {
  const c = closedGroups(), open = c.includes(id), next = open ? c.filter(x => x !== id) : [...c, id];
  store.setKit('sideClosed', next);
  const sec = $(`.side-sec[data-group="${id}"]`); if (!sec) return;
  sec.classList.toggle('is-closed', !open);
  const btn = $('.side-group', sec); btn && btn.setAttribute('aria-expanded', String(open));
}
const initialsOf = s => String(s || '').trim().split(/[\s@._-]+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?';
let syncMod = null;
async function meCard() {
  const el = $('.side-me'); if (!el) return;
  let p = {}; try { p = JSON.parse(localStorage.getItem('job-hunter:profile') || '{}') || {}; } catch (_) {}
  const st = syncMod ? syncMod.getState() : { status: 'off' };
  const name = (st.user && (st.user.name || st.user.email)) || store.pref('myName', '') || '';
  const label = name || T('Guest', 'زائر');
  const STAT = { off: [T('On this device only', 'على الجهاز ده بس'), 'off'], signedout: [T('Not signed in', 'مش داخل'), 'off'], syncing: [T('Syncing…', 'بيزامن…'), 'syncing'],
    synced: [T('Synced', 'متزامن'), 'synced'], offline: [T('Offline', 'مفيش نت'), 'offline'], error: [T('Sync problem', 'مشكلة في المزامنة'), 'error'], disabled: [T('Account disabled', 'الحساب متوقف'), 'error'] };
  const [txt, cls] = (!st.user && st.status !== 'off') ? STAT.signedout : (STAT[st.status] || STAT.off);
  const pic = p.photo && /^data:image\//.test(p.photo) ? html`<img src="${p.photo}" alt="">` : initialsOf(label);
  render(el, html`<span class="side-av" aria-hidden="true">${pic}<i class="acc-dot st-${cls}"></i></span><span class="side-me-t side-label"><strong>${label}</strong><small>${txt}</small></span>`);
  el.setAttribute('aria-label', T('Your account: ', 'حسابك: ') + label + ' — ' + txt);
  el.dataset.tip = label;
}
async function openMe() {
  const st = syncMod ? syncMod.getState() : { status: 'off' };
  if (st.status === 'off') return app.go('profile');
  const m = await import('./views/account.js');
  if (st.user) m.accountMenu(); else m.openAuth('in');
}
// سطر صغير تحت «التعلّم» لو فيه خطة كورس شغالة
async function studyLine() {
  const el = $('[data-study]'); if (!el) return;
  try {
    const C = await import('./learn/course.js'); const st = C.load(), c = C.active(st);
    if (!c || !c.plan) { el.hidden = true; return; }
    const pr = C.progress(c), t = C.todayIso(), left = C.dayItems(c, t).filter(x => !x.done).reduce((a, x) => a + x.min, 0);
    render(el, html`<span class="side-study-bar"><i style="width:${Math.max(3, pr.pct)}%"></i></span><span class="side-study-t">${pr.pct}% · ${left ? T(left + ' min left today', 'فاضل ' + left + ' د النهارده') : T('Done for today', 'خلصت النهارده')}</span>`);
    el.setAttribute('aria-label', T('Course plan: ', 'خطة الكورس: ') + pr.pct + '%');
    el.hidden = false;
  } catch (_) { el.hidden = true; }
}

function moreMenu() {
  import('./ui.js').then(({ modal }) => {
    const cur = app.route, dark = document.documentElement.dataset.theme === 'dark';
    const link = r => html`<a href="#/${r.path}" ${r.id === cur ? 'aria-current="page"' : ''}>${icon(r.icon, 18)}<span>${r.short ? r.short() : r.label()}</span></a>`;
    const groups = GROUPS.map(g => ({ g, list: ROUTES.filter(r => r.group === g.id && !TABBAR.includes(r.id)) })).filter(x => x.list.length);
    const you = ROUTES.filter(r => r.bottom && (!r.admin || adminOn));
    const m = modal({ title: T('More', 'المزيد'), body: html`<div class="more-sheet">
      <button type="button" class="more-me" data-more="me"></button>
      ${groups.map(({ g, list }) => html`<section class="more-sec"><h3>${g.label()}</h3><nav class="more-list">${list.map(link)}</nav></section>`)}
      <section class="more-sec"><h3>${T('You', 'إنت')}</h3><nav class="more-list">${you.map(link)}</nav></section>
      <div class="more-prefs">
        <button type="button" data-more="theme">${icon(dark ? 'sun' : 'moon')}<span>${dark ? T('Light mode', 'الوضع الفاتح') : T('Dark mode', 'الوضع الغامق')}</span></button>
        <button type="button" data-more="lang">${icon('globe')}<span>${isAr() ? 'English' : 'العربية'}</span></button></div></div>` });
    m.el.classList.add('more-pop');
    const me = $('.more-me', m.el), side = $('.side-me');
    if (me && side) { me.innerHTML = side.innerHTML; me.setAttribute('aria-label', side.getAttribute('aria-label') || ''); }
    m.el.addEventListener('click', e => {
      if (e.target.closest('a')) m.close();
      const x = e.target.closest('[data-more]'); if (!x) return;
      m.close();
      if (x.dataset.more === 'me') openMe();
      else if (x.dataset.more === 'lang') switchLang();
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
  import('./sync.js').then(m => { syncMod = m; m.start(); adminLink(m.isAdmin()); meCard(); store.on('sync', () => { adminLink(m.isAdmin()); meCard(); }); }).catch(e => console.error(e));   // بيبدأ يراقب التغييرات، وبيدخل Firebase بس لو متجهّز
  shell(); applyRail(); badges(); accountSlot(); meCard(); studyLine();
  addEventListener('resize', () => { if (!railPref()) applyRail(); });
  store.on('change', () => { meCard(); studyLine(); }); store.on('course', studyLine); store.on('pref', meCard);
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
