/* jh-mobile.js — تجربة شبه تطبيق على الموبايل (أقل من 768px):
   شريط تبويبات تحت، زرار إضافة عايم، سحب كروت الوظايف لتغيير المرحلة (مع تراجع)،
   هيدر مضغوط بقايمة «⋯»، وسحب النوافذ لتحت علشان تتقفل. على الكمبيوتر مفيش أي تغيير. */
(function () {
  'use strict';
  if (!window.JH || window.JHMobile) return;
  var T = JH.T, esc = JH.esc, $ = function (id) { return document.getElementById(id); };
  var MQ = window.matchMedia ? window.matchMedia('(max-width: 768px)') : { matches: false, addListener: function () {} };
  var NEXT = { saved: 'applied', applied: 'interview', interview: 'offer' };
  var NAME = { saved: T('محفوظة', 'Saved'), applied: T('اتقدّمت', 'Applied'), interview: T('مقابلة', 'Interview'), offer: T('عرض', 'Offer'), rejected: T('مرفوضة', 'Rejected') };

  JH.settings.add({ id: 'mobile', title: T('الموبايل', 'Phone'), icon: 'fa-mobile-alt', items: [
    { key: 'tabBar', type: 'toggle', default: true, label: T('شريط التبويبات تحت', 'Bottom tab bar'), hint: T('الرئيسية والوظايف والتقويم والتحليلات تحت إيدك، وزرار + للإضافة', 'Home, Jobs, Calendar and Analytics at your thumb, plus an Add button') },
    { key: 'swipeActions', type: 'toggle', default: true, label: T('سحب كروت الوظايف', 'Swipe job cards'), hint: T('اسحب للأمام = المرحلة الجاية، وللخلف = مرفوضة (وتقدر تتراجع)', 'Swipe forward = next stage, back = rejected (with undo)') },
    { key: 'compactHeader', type: 'toggle', default: true, label: T('هيدر مضغوط', 'Compact header'), hint: T('الأزرار تتجمع في قايمة «⋯» والعنوان يصغر وإنت بتنزل', 'Header buttons go into a “⋯” menu and the title shrinks as you scroll') }
  ] });

  function mobile() { return MQ.matches; }
  function rtl() { return document.documentElement.getAttribute('dir') === 'rtl'; }
  function page() { try { return typeof currentPage !== 'undefined' ? currentPage : 'dashboard'; } catch (_) { return 'dashboard'; } }
  function on(k) { return JH.get(k) !== false; }

  /* ---------- شريط التبويبات + زرار الإضافة ---------- */
  var TABS = [['dashboard', 'fa-home', T('الرئيسية', 'Home')], ['jobs', 'fa-briefcase', T('الوظايف', 'Jobs')], ['calendar', 'fa-calendar-alt', T('التقويم', 'Calendar')], ['analytics', 'fa-chart-line', T('التحليلات', 'Analytics')], ['more', 'fa-bars', T('المزيد', 'More')]];
  function buildBar() {
    if ($('jh-tabbar')) return;
    var nav = document.createElement('nav');
    nav.id = 'jh-tabbar'; nav.setAttribute('aria-label', T('التنقل', 'Navigation'));
    nav.innerHTML = TABS.map(function (t) { return '<button type="button" data-p="' + t[0] + '"' + (t[0] === 'more' ? ' aria-haspopup="true"' : '') + '><i class="fas ' + t[1] + '" aria-hidden="true"></i><span>' + esc(t[2]) + '</span></button>'; }).join('');
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-p]'); if (!b) return;
      var p = b.getAttribute('data-p');
      if (p === 'more') { var t = $('mobileMenuToggle'); if (t) t.click(); return; }
      if (typeof window.loadPage === 'function') window.loadPage(p);
      window.scrollTo(0, 0);
    });
    document.body.appendChild(nav);
    var fab = document.createElement('button');
    fab.id = 'jh-fab-add'; fab.type = 'button';
    fab.setAttribute('aria-label', T('أضف وظيفة', 'Add job')); fab.title = T('أضف وظيفة', 'Add job');
    fab.innerHTML = '<i class="fas fa-plus" aria-hidden="true"></i>';
    fab.addEventListener('click', function () { if (typeof window.openAddJobModal === 'function') window.openAddJobModal(); });
    document.body.appendChild(fab);
  }
  function mark() {
    var p = page();
    document.body.setAttribute('data-jhm-page', p);
    var bar = $('jh-tabbar'); if (!bar) return;
    [].forEach.call(bar.querySelectorAll('button[data-p]'), function (b) {
      var act = b.getAttribute('data-p') === p || (b.getAttribute('data-p') === 'more' && !TABS.some(function (t) { return t[0] === p; }));
      b.classList.toggle('on', act);
      if (act) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
  }

  /* ---------- الهيدر المضغوط + قايمة «⋯» ---------- */
  function buildMore() {
    var acts = document.querySelector('.header-actions');
    if (!acts || $('jh-more-btn')) return;
    var b = document.createElement('button');
    b.id = 'jh-more-btn'; b.type = 'button'; b.className = 'btn-icon';
    b.setAttribute('aria-haspopup', 'menu'); b.setAttribute('aria-expanded', 'false');
    b.title = T('المزيد', 'More'); b.setAttribute('aria-label', T('المزيد', 'More'));
    b.innerHTML = '<i class="fas fa-ellipsis-h" aria-hidden="true"></i><span class="jhm-dot" hidden></span>';
    acts.appendChild(b);
    var m = document.createElement('div');
    m.id = 'jh-more-menu'; m.setAttribute('role', 'menu'); m.hidden = true;
    document.body.appendChild(m);
    b.addEventListener('click', function (e) { e.stopPropagation(); m.hidden ? openMenu() : closeMenu(); });
    document.addEventListener('click', function (e) { if (!m.hidden && !m.contains(e.target)) closeMenu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !m.hidden) { closeMenu(); b.focus(); } });
    m.addEventListener('click', function (e) {
      var it = e.target.closest('[data-a]'); if (!it) return;
      var a = it.getAttribute('data-a'); closeMenu();
      var click = function (id) { var x = $(id); if (x) x.click(); };
      if (a === 'search') click('jh-cmd-btn');
      else if (a === 'lang') click('jh-lang-btn');
      else if (a === 'dark') click('darkModeToggle');
      else if (a === 'notif') { if (typeof window.loadPage === 'function') window.loadPage('notifications'); }
      else if (a === 'login' && typeof window.showLoginModal === 'function') window.showLoginModal();
      else if (a === 'register' && typeof window.showRegisterModal === 'function') window.showRegisterModal();
      else if (a === 'settings' && typeof window.showSettingsModal === 'function') window.showSettingsModal();
    });
  }
  function count() { var n = $('notificationBadge'); return n && n.style.display !== 'none' ? (parseInt(n.textContent, 10) || 0) : 0; }
  function openMenu() {
    var m = $('jh-more-menu'), b = $('jh-more-btn'); if (!m || !b) return;
    var auth = $('authButtons'), signedOut = !auth || auth.style.display !== 'none';
    var dark = document.body.classList.contains('dark-mode'), n = count();
    var items = [];
    if ($('jh-cmd-btn')) items.push(['search', 'fa-search', T('بحث سريع', 'Quick search')]);
    items.push(['notif', 'fa-bell', T('الإشعارات', 'Notifications') + (n ? ' (' + n + ')' : '')]);
    items.push(['dark', dark ? 'fa-sun' : 'fa-moon', dark ? T('الوضع النهاري', 'Light mode') : T('الوضع الليلي', 'Dark mode')]);
    if ($('jh-lang-btn')) items.push(['lang', 'fa-language', rtl() ? 'English' : 'العربية']);
    items.push(['settings', 'fa-cog', T('الإعدادات', 'Settings')]);
    if (signedOut) { items.push(['login', 'fa-sign-in-alt', T('تسجيل الدخول', 'Sign in')]); items.push(['register', 'fa-user-plus', T('حساب جديد', 'Sign up')]); }
    m.innerHTML = items.map(function (i) { return '<button type="button" role="menuitem" data-a="' + i[0] + '"><i class="fas ' + i[1] + '" aria-hidden="true"></i><span>' + esc(i[2]) + '</span></button>'; }).join('');
    m.hidden = false; b.setAttribute('aria-expanded', 'true');
    var f = m.querySelector('button'); if (f) f.focus();
  }
  function closeMenu() { var m = $('jh-more-menu'), b = $('jh-more-btn'); if (m) m.hidden = true; if (b) b.setAttribute('aria-expanded', 'false'); }
  function dot() { var d = document.querySelector('#jh-more-btn .jhm-dot'); if (d) d.hidden = !count(); }
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () { ticking = false; document.body.classList.toggle('jhm-scrolled', mobile() && on('compactHeader') && (window.scrollY || document.documentElement.scrollTop) > 40); });
  }

  /* ---------- سحب كروت الوظايف ---------- */
  var sw = null, lastSwipe = 0, undoT = null;
  function cardId(card) { var m = /openJobDetails\((\d+)\)/.exec(card.getAttribute('onclick') || ''); return m ? +m[1] : null; }
  function swipeOK() { return mobile() && on('swipeActions'); }
  function refresh() { try { if (typeof window.filterJobs === 'function' && $('jobSearchInput')) window.filterJobs(); else if (typeof window.renderJobs === 'function') window.renderJobs(); } catch (e) { console.error(e); } }
  function setStatus(j, s) {
    var before = { status: j.status, dateApplied: j.dateApplied, history: Array.isArray(j.history) ? j.history.slice() : j.history };
    j.status = s;
    if (s === 'applied' && !j.dateApplied) j.dateApplied = JH.today();
    if (window.JHBoard && JHBoard.sync) JHBoard.sync();                      // بيسجّل الحركة في سجل الحالة زي اللوحة بالظبط
    else { if (!Array.isArray(j.history)) j.history = []; j.history.push({ status: s, at: new Date().toISOString() }); }
    JH.touch(); refresh();
    return before;
  }
  function restore(j, before) {
    j.status = before.status; j.dateApplied = before.dateApplied;
    if (window.JHBoard && JHBoard.sync) JHBoard.sync();                      // نحدّث لقطة اللوحة الأول…
    j.history = before.history;                                              // …وبعدين نرجّع السجل زي ما كان (من غير سطر «رجعت»)
    if (j.history === undefined) delete j.history;
    JH.touch(); refresh();
  }
  function undoBar(msg, j, before) {
    var bar = $('jh-undo');
    if (!bar) { bar = document.createElement('div'); bar.id = 'jh-undo'; bar.setAttribute('role', 'status'); bar.setAttribute('aria-live', 'polite'); document.body.appendChild(bar); }
    bar.innerHTML = '<span>' + esc(msg) + '</span><button type="button">' + T('تراجع', 'Undo') + '</button>';
    bar.hidden = false; bar.classList.add('show');
    clearTimeout(undoT);
    var hide = function () { bar.classList.remove('show'); bar.hidden = true; };
    bar.querySelector('button').onclick = function () { clearTimeout(undoT); hide(); restore(j, before); JH.toast(T('اتلغت', 'Undone'), 'info'); };
    undoT = setTimeout(hide, 5000);
  }
  function act(card, forward) {
    var id = cardId(card), j = id != null && JH.job(id); if (!j) return;
    var target = forward ? NEXT[j.status] : (j.status === 'rejected' ? null : 'rejected');
    if (!target) { JH.toast(forward ? T('دي آخر مرحلة', 'Already at the last stage') : T('هي مرفوضة أصلًا', 'Already rejected'), 'info'); return; }
    var before = setStatus(j, target);
    JH.set('swipeHintSeen', true); hint();
    undoBar('«' + (j.title || '') + '» ' + (rtl() ? '←' : '→') + ' ' + NAME[target], j, before);
  }
  function card(e) { var c = e.target.closest && e.target.closest('#jobsGrid .job-card'); return c && !e.target.closest('button, a, input, select, textarea') ? c : null; }
  document.addEventListener('touchstart', function (e) {
    if (!swipeOK() || e.touches.length !== 1) return;
    var c = card(e); if (!c) return;
    sw = { c: c, x: e.touches[0].clientX, y: e.touches[0].clientY, dx: 0, on: false, dead: false };
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!sw || sw.dead) return;
    var t = e.touches[0], dx = t.clientX - sw.x, dy = t.clientY - sw.y;
    if (!sw.on) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { sw.dead = true; return; }   // تمرير عادي لتحت/لفوق
      if (Math.abs(dx) < 12) return;
      sw.on = true; sw.c.classList.add('jhm-swiping');
    }
    if (e.cancelable) e.preventDefault();
    sw.dx = dx;
    var fwd = rtl() ? dx < 0 : dx > 0, strong = Math.abs(dx) > 90;
    sw.c.style.transform = 'translateX(' + dx + 'px)';
    sw.c.setAttribute('data-jhm-swipe', fwd ? 'next' : 'reject');
    sw.c.classList.toggle('jhm-armed', strong);
  }, { passive: false });
  function endSwipe() {
    if (!sw) return;
    var s = sw; sw = null;
    if (!s.on) return;
    lastSwipe = Date.now();
    s.c.classList.remove('jhm-swiping', 'jhm-armed');
    s.c.style.transform = ''; s.c.removeAttribute('data-jhm-swipe');
    if (Math.abs(s.dx) > 90) act(s.c, rtl() ? s.dx < 0 : s.dx > 0);
  }
  document.addEventListener('touchend', endSwipe, { passive: true });
  document.addEventListener('touchcancel', function () { if (sw) { sw.dx = 0; endSwipe(); } }, { passive: true });
  // السحب مايفتحش تفاصيل الوظيفة (حتى لو الكارت اترسم من جديد بعد تغيير المرحلة)
  (function () { var f = window.openJobDetails; if (typeof f !== 'function') return; window.openJobDetails = function () { if (Date.now() - lastSwipe < 450) return; return f.apply(this, arguments); }; })();
  document.addEventListener('click', function (e) { if (Date.now() - lastSwipe < 400 && e.target.closest && e.target.closest('#jobsGrid .job-card')) { e.stopPropagation(); e.preventDefault(); } }, true);

  function hint() {
    var grid = $('jobsGrid'), h = $('jh-swipe-hint');
    var show = swipeOK() && !JH.get('swipeHintSeen') && grid && grid.querySelector('.job-card');
    if (!show) { if (h) h.remove(); return; }
    if (h) return;
    h = document.createElement('div'); h.id = 'jh-swipe-hint'; h.setAttribute('role', 'note');
    h.innerHTML = '<i class="fas fa-hand-point-up" aria-hidden="true"></i><span>' + esc(T('اسحب الكارت للأمام علشان تنقله للمرحلة الجاية، وللخلف علشان «مرفوضة». تقدر تتراجع.', 'Swipe a card forward to move it to the next stage, or back to mark it rejected. You can undo.')) + '</span><button type="button" aria-label="' + esc(T('تمام', 'Got it')) + '">' + T('تمام', 'Got it') + '</button>';
    h.querySelector('button').onclick = function () { JH.set('swipeHintSeen', true); h.remove(); };
    grid.parentNode.insertBefore(h, grid);
  }

  /* ---------- سحب النافذة لتحت علشان تتقفل ---------- */
  var ms = null;
  document.addEventListener('touchstart', function (e) {
    if (!mobile() || e.touches.length !== 1) return;
    var c = e.target.closest && e.target.closest('.modal.show .modal-content'); if (!c) return;
    var r = c.getBoundingClientRect(), y = e.touches[0].clientY;
    var onHead = (y - r.top) < 44 || !!e.target.closest('.modal-header');
    if (!onHead || c.scrollTop > 0 || e.target.closest('input, select, textarea, button, a')) return;
    ms = { c: c, y: y, dy: 0 };
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (!ms) return;
    ms.dy = Math.max(0, e.touches[0].clientY - ms.y);
    if (ms.dy > 4) { if (e.cancelable) e.preventDefault(); ms.c.classList.add('jhm-drag'); ms.c.style.transform = 'translateY(' + ms.dy + 'px)'; }
  }, { passive: false });
  document.addEventListener('touchend', function () {
    if (!ms) return;
    var m = ms; ms = null;
    m.c.classList.remove('jhm-drag'); m.c.style.transform = '';
    if (m.dy > 110) {
      var close = m.c.querySelector('.modal-close');
      if (close) close.click(); else { var md = m.c.closest('.modal'); if (md) md.classList.remove('show'); }
    }
  }, { passive: true });

  /* ---------- تشغيل ---------- */
  function apply() {
    var mob = mobile();
    document.body.classList.toggle('jhm-mobile', mob);
    document.body.classList.toggle('jhm-tabbar', mob && on('tabBar'));
    document.body.classList.toggle('jhm-compact', mob && on('compactHeader'));
    if (!(mob && on('compactHeader'))) { document.body.classList.remove('jhm-scrolled'); closeMenu(); }
    mark(); hint(); dot();
  }
  function boot() {
    buildBar(); buildMore(); apply();
    // الأزرار اللي بتتضاف للهيدر بعدين (البحث / اللغة) — نخلي «⋯» آخر واحد
    setTimeout(function () { var b = $('jh-more-btn'), acts = document.querySelector('.header-actions'); if (b && acts && acts.lastElementChild !== b) acts.appendChild(b); }, 0);
  }
  JH.on('page', function () { setTimeout(function () { mark(); hint(); }, 0); });
  JH.on('jobs:render', function () { setTimeout(hint, 0); });
  JH.on('setting', function (s) { if (s && /^(tabBar|swipeActions|compactHeader)$/.test(s.key)) apply(); });
  if (MQ.addEventListener) MQ.addEventListener('change', apply); else MQ.addListener(apply);
  window.addEventListener('scroll', onScroll, { passive: true });
  var badge = $('notificationBadge');
  if (badge && window.MutationObserver) new MutationObserver(dot).observe(badge, { attributes: true, childList: true, characterData: true, subtree: true });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.JHMobile = { apply: apply, act: act, openMenu: openMenu, closeMenu: closeMenu };
})();
