/* jh-tabs.js — نافذة تفاصيل الوظيفة بقت طويلة جدًا بعد الإضافات؛ هنا بنقسمها تبويبات:
   نظرة عامة · المواعيد والتواصل · التطابق · التحضير · السجل. الأزرار (Edit / Delete / Update Status) ثابتة تحت.
   العناصر بتتنقل زي ما هي (مش نسخ) علشان باقي الإضافات بتوصلها بالـ id. */
(function () {
  if (!window.JH || window.JHTabs) return;
  var T = JH.T, $ = function (id) { return document.getElementById(id); };

  JH.settings.add({ id: 'details', title: T('نافذة تفاصيل الوظيفة', 'Job details window'), icon: 'fa-window-restore', items: [
    { key: 'detailsTabs', type: 'toggle', default: true, label: T('قسّم النافذة لتبويبات', 'Split the window into tabs'), hint: T('لو مقفول، كل حاجة تحت بعض في صفحة طويلة زي الأول', 'Off = everything stacked in one long page, like before') },
    { key: 'detailsTab', type: 'select', default: 'remember', label: T('التبويب اللي يفتح أول', 'Tab to open first'), options: [['remember', T('آخر تبويب فتحته', 'The last one I used')], ['overview', T('نظرة عامة دايمًا', 'Always Overview')]], showIf: function (g) { return g('detailsTabs') !== false; } }
  ] });

  // الترتيب هنا = ترتيب الصفحة الطويلة لما نرجع من التبويبات
  var TABS = [
    { id: 'overview', icon: 'fa-info-circle', name: T('نظرة عامة', 'Overview') },
    { id: 'dates', icon: 'fa-calendar-check', name: T('المواعيد والتواصل', 'Dates & contact'), ids: ['jh-remind-dates', 'jh-outreach-panel'] },
    { id: 'match', icon: 'fa-bullseye', name: T('التطابق', 'Match'), ids: ['jh-match-panel'] },
    { id: 'prep', icon: 'fa-user-tie', name: T('التحضير', 'Prep'), ids: ['jh-prep-panel'] },
    { id: 'history', icon: 'fa-history', name: T('السجل', 'History'), ids: ['jh-board-history'] }
  ];
  var OWNER = {}; TABS.forEach(function (t) { (t.ids || []).forEach(function (id) { OWNER[id] = t.id; }); });

  var body = null, bar = null, panes = {}, obs = null, busy = false, timer = 0, current = 'overview';
  function on() { return JH.get('detailsTabs') !== false; }
  function getBody() { return document.querySelector('#jobDetailsModal .modal-body'); }
  function isOurs(n) { return n === bar || (n.classList && n.classList.contains('jht-pane')); }
  function acts() { return body && Array.prototype.filter.call(body.children, function (c) { return c.classList.contains('job-actions'); })[0]; }

  function build() {
    bar = document.createElement('div'); bar.className = 'jht-bar'; bar.id = 'jh-tabs-bar'; bar.setAttribute('role', 'tablist'); bar.setAttribute('aria-label', T('أقسام تفاصيل الوظيفة', 'Job details sections'));
    TABS.forEach(function (t) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'jht-tab'; b.id = 'jht-tab-' + t.id; b.dataset.tab = t.id;
      b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'jht-pane-' + t.id); b.setAttribute('aria-selected', 'false'); b.tabIndex = -1;
      b.innerHTML = '<i class="fas ' + t.icon + '"></i><span>' + JH.esc(t.name) + '</span><em class="jht-badge" hidden></em>';
      bar.appendChild(b);
      var p = document.createElement('div'); p.className = 'jht-pane'; p.id = 'jht-pane-' + t.id; p.dataset.tab = t.id;
      p.setAttribute('role', 'tabpanel'); p.setAttribute('aria-labelledby', b.id); p.hidden = true; panes[t.id] = p;
    });
    bar.addEventListener('click', function (e) { var b = e.target.closest('.jht-tab'); if (b) select(b.dataset.tab, true); });
    bar.addEventListener('keydown', function (e) {
      var keys = { ArrowRight: 1, ArrowLeft: -1, Home: 'first', End: 'last' }; if (!(e.key in keys)) return;
      e.preventDefault();
      var vis = Array.prototype.filter.call(bar.querySelectorAll('.jht-tab'), function (b) { return !b.hidden; }), i = vis.indexOf(document.activeElement); if (i < 0) i = 0;
      var rtl = getComputedStyle(bar).direction === 'rtl', k = keys[e.key];
      var n = k === 'first' ? 0 : k === 'last' ? vis.length - 1 : (i + (rtl ? -k : k) + vis.length) % vis.length;
      select(vis[n].dataset.tab, true); vis[n].focus();
    });
  }

  function organize() {
    body = getBody(); if (!body || busy) return;
    busy = true;
    try {
      if (!on()) { flatten(); return; }
      if (!bar) build();
      var a = acts();
      if (bar.parentNode !== body || body.firstElementChild !== bar) body.insertBefore(bar, body.firstChild);
      TABS.forEach(function (t, i) { var p = panes[t.id], before = i + 1 < TABS.length ? panes[TABS[i + 1].id] : null; if (p.parentNode !== body) body.insertBefore(p, (before && before.parentNode === body) ? before : (a || null)); });
      // كل عنصر مباشر في الجسم (غير الشريط والتبويبات والأزرار) يروح لتبويبه
      Array.prototype.slice.call(body.children).forEach(function (n) {
        if (isOurs(n) || n.classList.contains('job-actions')) return;
        panes[OWNER[n.id] || 'overview'].appendChild(n);
      });
      // لوحات الإضافات لازم تفضل في تبويبها حتى لو اتعادت لمكان تاني جوه الجسم
      Object.keys(OWNER).forEach(function (id) { var el = $(id); if (el && body.contains(el) && el.parentNode !== panes[OWNER[id]]) panes[OWNER[id]].appendChild(el); });
      // ترتيب ثابت جوه تبويب المواعيد
      var d = panes.dates; ['jh-remind-dates', 'jh-outreach-panel'].forEach(function (id) { var el = $(id); if (el && el.parentNode === d) d.appendChild(el); });
      if (a && body.lastElementChild !== a) body.appendChild(a);
      if (a) a.classList.add('jht-actions');
      body.classList.add('jht-on');
      refresh();
    } finally { busy = false; }
  }

  function flatten() {
    if (!body) return;
    var a = acts();
    if (bar && bar.parentNode === body) {
      TABS.forEach(function (t) { var p = panes[t.id]; while (p.firstChild) body.insertBefore(p.firstChild, a || null); if (p.parentNode) p.remove(); });
      bar.remove();
    }
    if (a) { a.classList.remove('jht-actions'); if (body.lastElementChild !== a) body.appendChild(a); }
    body.classList.remove('jht-on');
  }

  function badge(id, text) { var b = bar && bar.querySelector('#jht-tab-' + id + ' .jht-badge'); if (!b) return; b.hidden = !text; b.textContent = text || ''; }
  function refresh() {
    if (!bar) return;
    var empty = {};
    TABS.forEach(function (t) { var has = panes[t.id].children.length > 0; empty[t.id] = !has; bar.querySelector('#jht-tab-' + t.id).hidden = !has; });
    // الشارات من اللي ظاهر في كل لوحة
    var ring = document.querySelector('#jh-match-panel .jh-m-ring span'); badge('match', ring ? ring.textContent.trim() : '');
    var pr = document.querySelector('#jh-prep-panel .jh-p-progtxt b'); badge('prep', pr ? pr.textContent.trim() : '');
    var iv = $('jr-interview'), dl = $('jr-deadline'), soon = '';
    [iv && iv.value, dl && dl.value].forEach(function (v) { if (!v) return; var t = new Date(v.length === 10 ? v + 'T23:59' : v); if (!isNaN(t) && t >= new Date()) soon = '●'; });
    badge('dates', soon);
    var h = document.querySelectorAll('#jh-board-history li, #jh-board-history .jhb-h-row'); badge('history', h.length ? String(h.length) : '');
    if (empty[current] || !panes[current]) current = 'overview';
    show(current);
  }
  function show(id) {
    current = id;
    TABS.forEach(function (t) { var b = bar.querySelector('#jht-tab-' + t.id), sel = t.id === id; b.setAttribute('aria-selected', sel ? 'true' : 'false'); b.tabIndex = sel ? 0 : -1; b.classList.toggle('active', sel); panes[t.id].hidden = !sel; });
    var hd = document.querySelector('#jobDetailsModal .modal-header'); bar.style.top = (hd ? hd.offsetHeight : 0) + 'px';
    // التبويب النشط يبان في الشريط (على الموبايل الشريط بيتسحب بالعرض)
    var ab = bar.querySelector('#jht-tab-' + id); if (ab && bar.scrollWidth > bar.clientWidth) { var br = bar.getBoundingClientRect(), r = ab.getBoundingClientRect(); if (r.left < br.left || r.right > br.right) bar.scrollLeft += (r.left + r.width / 2) - (br.left + br.width / 2); }
  }
  function select(id, user) {
    if (!bar || !panes[id] || !panes[id].children.length) return;
    show(id);
    if (user) JH.set('detailsTabLast', id);
    var mc = document.querySelector('#jobDetailsModal .modal-content'); if (user && mc) mc.scrollTop = 0;
  }

  function schedule() { clearTimeout(timer); timer = setTimeout(organize, 0); }
  function watch() {
    var b = getBody(); if (!b || obs) return;
    obs = new MutationObserver(function (list) {
      if (busy) return;
      // بس لو اتضاف/اتنقل عنصر مباشر في الجسم (لوحة جديدة من إضافة)، أو اتشال من تبويب
      if (list.some(function (m) { return m.target === b || (m.target.classList && m.target.classList.contains('jht-pane')); })) schedule();
      else if (bar) { clearTimeout(watch.t); watch.t = setTimeout(function () { if (!busy) refresh(); }, 60); }
    });
    obs.observe(b, { childList: true, subtree: true });
  }

  JH.on('job:open', function () {
    current = JH.get('detailsTab') === 'overview' ? 'overview' : (JH.get('detailsTabLast') || 'overview');
    watch(); schedule();
    var mc = document.querySelector('#jobDetailsModal .modal-content'); if (mc) mc.scrollTop = 0;
  });
  JH.on('setting:detailsTabs', function () { body = getBody(); organize(); });
  JH.on('setting:detailsTab', function (v) { if (v === 'overview') JH.set('detailsTabLast', 'overview'); });
  window.addEventListener('resize', function () { if (bar && bar.parentNode) show(current); });

  window.JHTabs = { organize: organize, select: function (id) { select(id, true); }, current: function () { return current; }, tabs: TABS.map(function (t) { return t.id; }) };
})();
