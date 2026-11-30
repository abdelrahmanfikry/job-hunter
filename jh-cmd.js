/* jh-cmd.js — بحث سريع في كل حاجة (Ctrl+K)، اختصارات كيبورد، وتقرير البحث عن شغل للطباعة/PDF + ملخص أسبوعي.
   بيتحمّل بعد jh-core.js وباقي الإضافات. */
(function () {
  'use strict';
  if (!window.JH || window.JHCmd || typeof mockJobs === 'undefined') return;
  var T = JH.T, esc = JH.esc, $ = function (id) { return document.getElementById(id); };
  var RTL = (document.documentElement.dir || '') === 'rtl' || /^ar/i.test(JH.get('uiLang') || '');

  JH.settings.add({ id: 'cmd', title: T('البحث والاختصارات', 'Search & shortcuts'), icon: 'fa-keyboard', items: [
    { key: 'shortcuts', type: 'toggle', default: true, label: T('اختصارات الكيبورد', 'Keyboard shortcuts'), hint: T('Ctrl+K للبحث، g ثم d/j/a… للتنقل، n وظيفة جديدة، ? للمساعدة', 'Ctrl+K search, g then d/j/a… to jump, n new job, ? help') },
    { key: 'cmdRecent', type: 'toggle', default: true, label: T('افتكر آخر حاجات فتحتها', 'Remember recent items'), hint: T('بتظهر أول ما تفتح البحث', 'Shown when the search opens') },
    { key: 'reportPeriod', type: 'select', default: '30', label: T('فترة التقرير', 'Report period'), options: [['30', T('آخر 30 يوم', 'Last 30 days')], ['90', T('آخر 90 يوم', 'Last 90 days')], ['all', T('من الأول', 'All time')]] },
    { key: 'weeklyReport', type: 'select', default: 'off', label: T('ملخص أسبوعي', 'Weekly summary'), hint: T('إشعار بملخص الأسبوع في اليوم ده (لما الموقع مفتوح)', 'A summary notification on this day (while the site is open)'),
      options: [['off', T('إيقاف', 'Off')], ['0', T('الأحد', 'Sunday')], ['1', T('الاتنين', 'Monday')], ['4', T('الخميس', 'Thursday')], ['5', T('الجمعة', 'Friday')], ['6', T('السبت', 'Saturday')]],
      onChange: function (v) { if (v !== 'off' && window.Kit && Kit.askNotify) Kit.askNotify(); } },
    { key: 'cmdReport', type: 'action', label: T('نزّل تقرير البحث (PDF)', 'Download report (PDF)'), run: function () { report(); } },
    { key: 'cmdHelp', type: 'action', label: T('اعرض الاختصارات', 'Show shortcuts'), run: function () { help(true); } }
  ] });

  /* ---------- البيانات اللي بندوّر فيها ---------- */
  var PAGES = [
    ['dashboard', 'Dashboard', 'الرئيسية', 'fa-home', 'd'], ['jobs', 'Jobs', 'الوظائف', 'fa-briefcase', 'j'], ['internships', 'Internships', 'التدريبات', 'fa-user-graduate', 'i'],
    ['companies', 'Companies', 'الشركات', 'fa-building', 'c'], ['analytics', 'Analytics', 'التحليلات', 'fa-chart-bar', 'a'], ['search', 'Job Search', 'البحث عن وظائف', 'fa-search', 's'],
    ['calendar', 'Calendar', 'التقويم', 'fa-calendar', 'l'], ['savedJobs', 'Saved Jobs', 'المحفوظة', 'fa-bookmark', 'v'], ['notifications', 'Notifications', 'الإشعارات', 'fa-bell', 'o'],
    ['careerDevelopment', 'Career Development', 'التطوير المهني', 'fa-graduation-cap', 'e'], ['aiAssistant', 'AI Assistant', 'المساعد', 'fa-robot', 'm']
  ];
  function go(page) { if (typeof window.loadPage === 'function') window.loadPage(page); }
  function closeModals() { Array.prototype.forEach.call(document.querySelectorAll('.modal.show'), function (m) { m.classList.remove('show'); }); }
  function cmds() {
    var c = [
      { id: 'c:addjob', t: T('ضيف وظيفة', 'Add job'), k: 'new add job create', i: 'fa-plus', run: function () { if (typeof openAddJobModal === 'function') openAddJobModal(); }, key: 'n' },
      { id: 'c:addco', t: T('ضيف شركة', 'Add company'), k: 'new add company', i: 'fa-building', run: function () { if (typeof openAddCompanyModal === 'function') openAddCompanyModal(); } },
      { id: 'c:quick', t: T('إضافة سريعة (الرئيسية)', 'Quick add (dashboard)'), k: 'quick add', i: 'fa-bolt', run: function () { go('dashboard'); setTimeout(function () { var q = document.querySelector('#jh-outreach-quick input'); if (q) { q.scrollIntoView({ block: 'center' }); q.focus(); } else JH.toast(T('الإضافة السريعة مقفولة من الإعدادات', 'Quick add is turned off in settings'), 'info'); }, 60); } },
      { id: 'c:dark', t: T('الوضع الليلي / النهاري', 'Toggle dark mode'), k: 'dark light theme mode night', i: 'fa-moon', run: function () { var b = document.querySelector('.header-actions #darkModeToggle') || $('darkModeToggle'); if (b && b.tagName === 'BUTTON') b.click(); else if (typeof toggleDarkMode === 'function') toggleDarkMode(); } },
      { id: 'c:settings', t: T('الإعدادات', 'Open settings'), k: 'settings preferences options', i: 'fa-cog', run: function () { if (typeof showSettingsModal === 'function') showSettingsModal(); } },
      { id: 'c:tools', t: T('الإعدادات ← Smart tools', 'Settings → Smart tools'), k: 'smart tools settings add-ons', i: 'fa-sliders-h', run: function () { JH.settings.open && JH.settings.open(); } },
      { id: 'c:csv', t: T('صدّر الوظائف CSV', 'Export jobs (CSV)'), k: 'export csv download excel', i: 'fa-file-csv', run: function () { if (window.JHPlus && JHPlus.csv) JHPlus.csv(); } },
      { id: 'c:report', t: T('نزّل تقرير البحث (PDF)', 'Download report (PDF)'), k: 'report pdf print summary', i: 'fa-file-pdf', run: function () { report(); } },
      { id: 'c:list', t: T('Jobs: عرض قائمة', 'Jobs: list view'), k: 'list view jobs', i: 'fa-list', run: function () { view('list'); } },
      { id: 'c:board', t: T('Jobs: عرض لوحة', 'Jobs: board view'), k: 'board kanban view jobs', i: 'fa-columns', run: function () { view('board'); } },
      { id: 'c:help', t: T('اختصارات الكيبورد', 'Keyboard shortcuts'), k: 'help shortcuts keys keyboard', i: 'fa-keyboard', run: function () { help(true); }, key: '?' }
    ];
    if (typeof window.showOfferComparisonModal === 'function') c.splice(7, 0, { id: 'c:offers', t: T('قارن العروض', 'Compare offers'), k: 'offers compare salary', i: 'fa-balance-scale', run: function () { window.showOfferComparisonModal(); } });
    if (localStorage.getItem('samplesOff') !== '1' && !JH.get('demoDismissed')) {
      c.push({ id: 'c:own', t: T('ابدأ ببياناتي (امسح التجريبية)', 'Start with my own data (remove samples)'), k: 'start own data clear sample demo', i: 'fa-broom', run: function () { go('dashboard'); setTimeout(function () { var b = document.querySelector('#jh-demo [data-a=wipe]'); if (b) b.click(); else JH.toast(T('البيانات التجريبية اتشالت خلاص', 'Sample data is already gone'), 'info'); }, 60); } });
    }
    return c;
  }
  function view(v) {
    go('jobs');
    setTimeout(function () { var b = document.querySelector('#jh-board-switch button[data-v="' + v + '"]'); if (b) b.click(); else JH.set('jobsViewLast', v); }, 30);
  }
  function items() {
    var out = [];
    mockJobs.forEach(function (j) { out.push({ id: 'j:' + j.id, kind: 'job', t: j.title || '', s: [j.company, j.location, j.status].filter(Boolean).join(' · '), k: [j.title, j.company, j.location, j.notes, j.status].join(' '), i: 'fa-briefcase', run: function () { closeModals(); go('jobs'); setTimeout(function () { if (typeof openJobDetails === 'function') openJobDetails(j.id); }, 30); } }); });
    (typeof mockInternships !== 'undefined' ? mockInternships : []).forEach(function (x) { out.push({ id: 'i:' + x.id, kind: 'internship', t: x.title || '', s: [x.company, x.location, x.status].filter(Boolean).join(' · '), k: [x.title, x.company, x.location, x.notes].join(' '), i: 'fa-user-graduate', run: function () { closeModals(); go('internships'); setTimeout(function () { if (typeof openInternshipDetails === 'function') openInternshipDetails(x.id); }, 30); } }); });
    (typeof mockCompanies !== 'undefined' ? mockCompanies : []).forEach(function (c) { out.push({ id: 'co:' + c.id, kind: 'company', t: c.name || '', s: [c.industry, c.location].filter(Boolean).join(' · '), k: [c.name, c.industry, c.location].join(' '), i: 'fa-building', run: function () { closeModals(); go('companies'); setTimeout(function () { if (typeof openCompanyDetails === 'function') openCompanyDetails(c.id); }, 30); } }); });
    if (window.JHPrep && JHPrep.contacts) try { JHPrep.contacts().forEach(function (x, n) { var c = x.c || {}; out.push({ id: 'p:' + (x.company || '') + ':' + (c.email || c.name || n), kind: 'contact', t: c.name || c.email || '', s: [c.role, x.company, c.email].filter(Boolean).join(' · '), k: [c.name, c.role, x.company, c.email, c.notes].join(' '), i: 'fa-user', run: function () { closeModals(); go('companies'); setTimeout(function () { if (x.ref && x.ref.cid != null && JHPrep.openPeople) JHPrep.openPeople(x.ref.cid, x.ref); else if (x.ref && JHPrep.openPeople) JHPrep.openPeople(null, x.ref); }, 40); } }); }); } catch (e) { console.error('[JH cmd]', e); }
    PAGES.forEach(function (p) { out.push({ id: 'pg:' + p[0], kind: 'page', t: T(p[2], p[1]), s: T('صفحة', 'Page') + (p[4] ? ' · g ' + p[4] : ''), k: p[1] + ' ' + p[2] + ' ' + p[0], i: p[3], run: function () { closeModals(); go(p[0]); } }); });
    cmds().forEach(function (c) { out.push({ id: c.id, kind: 'command', t: c.t, s: T('أمر', 'Command') + (c.key ? ' · ' + c.key : ''), k: c.t + ' ' + c.k, i: c.i, run: c.run }); });
    return out;
  }

  /* ---------- مطابقة تقريبية: كل الحروف بالترتيب، أعلى نقط للبداية والكلمات المتتالية ---------- */
  function norm(s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[̀-ًͯ-ٟ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); }
  function score(q, text, strict) {
    var t = norm(text); if (!q) return 1;
    var idx = t.indexOf(q); if (idx >= 0) return 1000 - idx + (idx === 0 || /\s/.test(t[idx - 1]) ? 200 : 0);
    var words = q.split(/\s+/).filter(Boolean);
    if (words.length > 1 && words.every(function (w) { return t.indexOf(w) >= 0; })) return 500;
    if (strict) return 0;
    // حروف بالترتيب (snr frntnd → Senior Frontend) بس من غير ما تبقى متفرّقة أوي
    var i = 0, s = 0, last = -2, runs = 0;
    for (var k = 0; k < t.length && i < q.length; k++) if (t[k] === q[i]) { if (k !== last + 1) runs++; s += (k === last + 1 ? 6 : 1); last = k; i++; }
    return i === q.length && runs <= Math.max(2, Math.ceil(q.replace(/\s/g, '').length / 1.5)) ? s : 0;
  }
  function mark(text, q) {
    text = String(text || ''); if (!q) return esc(text);
    var t = norm(text), at = t.indexOf(q);
    if (at >= 0 && t.length === text.length) return esc(text.slice(0, at)) + '<mark>' + esc(text.slice(at, at + q.length)) + '</mark>' + esc(text.slice(at + q.length));
    var out = '', i = 0;
    for (var k = 0; k < text.length; k++) { var ch = text[k]; if (i < q.length && norm(ch) === q[i]) { out += '<mark>' + esc(ch) + '</mark>'; i++; } else out += esc(ch); }
    return i === q.length ? out : esc(text);
  }
  var KIND = { job: ['وظائف', 'Jobs'], internship: ['تدريبات', 'Internships'], company: ['شركات', 'Companies'], contact: ['أشخاص', 'People'], page: ['صفحات', 'Pages'], command: ['أوامر', 'Commands'], recent: ['آخر حاجات', 'Recent'] };
  function search(q) {
    q = norm(q).trim();
    var all = items();
    if (!q) {
      var rec = (JH.get('cmdRecent') !== false ? (JH.get('cmdRecentList') || []) : []).map(function (id) { return all.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean).slice(0, 5)
        .map(function (x) { return Object.assign({}, x, { group: 'recent' }); });
      return rec.concat(all.filter(function (x) { return x.kind === 'command'; }).slice(0, 6), all.filter(function (x) { return x.kind === 'page'; }).slice(0, 5));
    }
    var order = { job: 0, internship: 1, company: 2, contact: 3, command: 4, page: 5 };
    var hits = all.map(function (x) { var s = Math.max(score(q, x.t) * 2, score(q, x.k, true)); return { x: x, s: s }; }).filter(function (r) { return r.s > 0; })
      .sort(function (a, b) { return b.s - a.s || order[a.x.kind] - order[b.x.kind]; }).slice(0, 30);
    // نجمّع حسب النوع بترتيب أحسن نتيجة في كل نوع (بدل ما «Jobs» تتكرر كذا مرة)
    var rank = {}; hits.forEach(function (r, n) { if (!(r.x.kind in rank)) rank[r.x.kind] = n; });
    return hits.map(function (r, n) { return { r: r, n: n }; }).sort(function (a, b) { return rank[a.r.x.kind] - rank[b.r.x.kind] || a.n - b.n; }).map(function (o) { return o.r.x; });
  }
  function remember(id) {
    if (JH.get('cmdRecent') === false) return;
    var l = (JH.get('cmdRecentList') || []).filter(function (x) { return x !== id; }); l.unshift(id); JH.set('cmdRecentList', l.slice(0, 8));
  }

  /* ---------- واجهة البحث ---------- */
  var box, input, list, res = [], sel = 0, lastFocus = null;
  function build() {
    if (box) return box;
    box = document.createElement('div'); box.id = 'jh-cmd'; box.className = 'jhk-wrap'; box.hidden = true; box.dir = RTL ? 'rtl' : 'ltr';
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', T('بحث', 'Search'));
    box.innerHTML = '<div class="jhk-panel"><div class="jhk-top"><i class="fas fa-search"></i><input id="jh-cmd-q" type="text" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true" aria-controls="jh-cmd-list" placeholder="' + esc(T('دوّر على وظيفة، شركة، شخص، صفحة أو أمر…', 'Search jobs, companies, people, pages or commands…')) + '"><button type="button" class="jhk-x" aria-label="' + esc(T('اقفل', 'Close')) + '">Esc</button></div>' +
      '<div class="jhk-list" id="jh-cmd-list" role="listbox"></div><div class="jhk-foot"><span><kbd>↑</kbd><kbd>↓</kbd> ' + T('تنقّل', 'move') + '</span><span><kbd>Enter</kbd> ' + T('افتح', 'open') + '</span><span><kbd>Esc</kbd> ' + T('اقفل', 'close') + '</span><span class="jhk-hint"><kbd>?</kbd> ' + T('الاختصارات', 'shortcuts') + '</span></div></div>';
    document.body.appendChild(box);
    input = $('jh-cmd-q'); list = $('jh-cmd-list');
    input.addEventListener('input', function () { sel = 0; paint(); });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') { e.preventDefault(); move(1); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); move(-1); }
      else if (e.key === 'Enter') { e.preventDefault(); pick(sel); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'Tab') { e.preventDefault(); move(e.shiftKey ? -1 : 1); }
    });
    box.addEventListener('mousedown', function (e) { if (e.target === box) close(); });
    box.querySelector('.jhk-x').addEventListener('click', close);
    list.addEventListener('click', function (e) { var r = e.target.closest('.jhk-item'); if (r) pick(+r.dataset.n); });
    list.addEventListener('mousemove', function (e) { var r = e.target.closest('.jhk-item'); if (r && +r.dataset.n !== sel) { sel = +r.dataset.n; mark2(); } });
    return box;
  }
  function paint() {
    var q = input.value, nq = norm(q).trim(); res = search(q);
    if (!res.length) { list.innerHTML = '<div class="jhk-empty">' + esc(T('مفيش نتايج لـ «' + q + '»', 'No results for “' + q + '”')) + '</div>'; return; }
    var html = '', grp = null;
    res.forEach(function (x, n) {
      var g = x.group || x.kind; if (g !== grp) { grp = g; html += '<div class="jhk-g">' + esc(T(KIND[g][0], KIND[g][1])) + '</div>'; }
      html += '<div class="jhk-item" role="option" id="jhk-o' + n + '" data-n="' + n + '" data-id="' + esc(x.id) + '"><i class="fas ' + esc(x.i) + '"></i><span class="jhk-t"><b>' + mark(x.t, nq) + '</b>' + (x.s ? '<small>' + mark(x.s, nq) + '</small>' : '') + '</span></div>';
    });
    list.innerHTML = html; mark2();
  }
  function mark2() {
    Array.prototype.forEach.call(list.querySelectorAll('.jhk-item'), function (el) { var on = +el.dataset.n === sel; el.classList.toggle('on', on); el.setAttribute('aria-selected', on ? 'true' : 'false'); if (on) { input.setAttribute('aria-activedescendant', el.id); if (el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); } });
  }
  function move(d) { if (!res.length) return; sel = (sel + d + res.length) % res.length; mark2(); }
  function pick(n) { var x = res[n]; if (!x) return; remember(x.id); close(true); try { x.run(); } catch (e) { console.error('[JH cmd]', e); JH.toast(String(e.message || e), 'error'); } }
  function open(q) {
    build(); lastFocus = document.activeElement; help(false);
    box.hidden = false; document.body.classList.add('jhk-open'); input.value = q || ''; sel = 0; paint();
    setTimeout(function () { input.focus(); input.select(); }, 0);
  }
  function close(keepFocus) { if (!box || box.hidden) return; box.hidden = true; document.body.classList.remove('jhk-open'); if (keepFocus !== true && lastFocus && lastFocus.focus) try { lastFocus.focus(); } catch (_) {} }
  function isOpen() { return !!(box && !box.hidden); }

  /* ---------- زرار البحث في الهيدر ---------- */
  function headerBtn() {
    var bar = document.querySelector('.header-actions'); if (!bar || $('jh-cmd-btn')) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'jh-cmd-btn'; b.className = 'btn-icon jhk-btn';
    b.title = T('بحث (Ctrl+K)', 'Search (Ctrl+K)'); b.setAttribute('aria-label', T('بحث', 'Search'));
    b.innerHTML = '<i class="fas fa-search"></i><span class="jhk-btn-t">' + esc(T('بحث', 'Search')) + '</span><kbd>' + (/Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘K' : 'Ctrl K') + '</kbd>';
    b.addEventListener('click', function () { open(); });
    var dark = bar.querySelector('#darkModeToggle'); bar.insertBefore(b, dark || bar.firstChild);
  }

  /* ---------- اختصارات الكيبورد ---------- */
  function typing(el) { el = el || document.activeElement; if (!el) return false; var t = (el.tagName || '').toLowerCase(); return t === 'input' || t === 'textarea' || t === 'select' || el.isContentEditable; }
  function modalOpen() { return !!document.querySelector('.modal.show') || !!document.querySelector('#jh-offers:not([hidden]), #jh-people:not([hidden])') || isOpen() || !!(helpEl && !helpEl.hidden); }
  var pendingG = 0;
  document.addEventListener('keydown', function (e) {
    var k = e.key;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && (k === 'k' || k === 'K')) { e.preventDefault(); if (isOpen()) close(); else open(); return; }
    if (k === 'Escape') { if (helpEl && !helpEl.hidden) { help(false); e.preventDefault(); } return; }
    if (JH.get('shortcuts') === false || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (typing(e.target) || modalOpen()) { pendingG = 0; return; }
    if (pendingG && Date.now() - pendingG < 1200) {
      pendingG = 0; var p = PAGES.filter(function (x) { return x[4] === k.toLowerCase(); })[0];
      if (p) { e.preventDefault(); go(p[0]); }
      return;
    }
    if (k === 'g' || k === 'G') { pendingG = Date.now(); return; }
    if (k === '/') { e.preventDefault(); open(); return; }
    if (k === '?') { e.preventDefault(); help(true); return; }
    if (k === 'n' || k === 'N') { if (typeof openAddJobModal === 'function') { e.preventDefault(); openAddJobModal(); } return; }
  });

  var helpEl = null;
  function help(show) {
    if (!show) { if (helpEl) helpEl.hidden = true; return; }
    if (!helpEl) {
      helpEl = document.createElement('div'); helpEl.id = 'jh-cmd-help'; helpEl.className = 'jhk-wrap'; helpEl.dir = RTL ? 'rtl' : 'ltr'; helpEl.setAttribute('role', 'dialog'); helpEl.setAttribute('aria-modal', 'true');
      helpEl.addEventListener('mousedown', function (e) { if (e.target === helpEl || e.target.closest('.jhk-x')) help(false); });
      document.body.appendChild(helpEl);
    }
    var rows = [['Ctrl / ⌘ + K', T('بحث في كل حاجة', 'Search everything')], ['/', T('بحث', 'Search')], ['n', T('وظيفة جديدة', 'New job')], ['?', T('الشاشة دي', 'This help')], ['Esc', T('اقفل', 'Close')]]
      .concat(PAGES.map(function (p) { return ['g ' + p[4], T('روح لـ ', 'Go to ') + T(p[2], p[1])]; }));
    helpEl.innerHTML = '<div class="jhk-panel jhk-help"><div class="jhk-top"><b><i class="fas fa-keyboard"></i> ' + esc(T('اختصارات الكيبورد', 'Keyboard shortcuts')) + '</b><button type="button" class="jhk-x">Esc</button></div>' +
      (JH.get('shortcuts') === false ? '<p class="jhk-off">' + esc(T('الاختصارات مقفولة من الإعدادات (ماعدا Ctrl+K).', 'Shortcuts are off in settings (Ctrl+K still works).')) + '</p>' : '') +
      '<div class="jhk-keys">' + rows.map(function (r) { return '<div><span>' + esc(r[1]) + '</span>' + r[0].split(' ').map(function (x) { return '<kbd>' + esc(x) + '</kbd>'; }).join(' ') + '</div>'; }).join('') + '</div></div>';
    helpEl.hidden = false;
  }

  /* ---------- التقرير ---------- */
  var ST = [['saved', 'Saved', 'محفوظة'], ['applied', 'Applied', 'اتقدّم'], ['interview', 'Interview', 'مقابلة'], ['offer', 'Offer', 'عرض'], ['rejected', 'Rejected', 'مرفوضة']];
  function sentDate(j) { return j.status !== 'saved' && j.dateApplied ? JH.parse(j.dateApplied) : null; }
  function reportData(period) {
    period = period || JH.get('reportPeriod') || '30';
    var days = period === 'all' ? null : +period, from = days ? new Date(JH.parse(JH.today()).getTime() - (days - 1) * 864e5) : null;
    var s;
    if (window.JHInsights && JHInsights.stats) { try { s = JHInsights.stats(period); } catch (_) { s = null; } }
    if (!s) {
      var list = mockJobs.filter(function (j) { var d = sentDate(j); return d && (!from || d >= from); });
      var rep = list.filter(function (j) { return j.status === 'interview' || j.status === 'offer' || j.status === 'rejected'; }).length;
      var iv = list.filter(function (j) { return j.status === 'interview' || j.status === 'offer'; }).length, of = list.filter(function (j) { return j.status === 'offer'; }).length;
      var pc = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
      s = { sent: list.length, replied: rep, interview: iv, offer: of, replyRate: pc(rep, list.length), interviewRate: pc(iv, list.length), offerRate: pc(of, list.length), avgReply: null };
    }
    var by = ST.map(function (x) { return { id: x[0], name: T(x[2], x[1]), n: mockJobs.filter(function (j) { return j.status === x[0]; }).length }; });
    var now = new Date();
    var up = mockJobs.filter(function (j) { if (!j.interviewAt) return false; var d = new Date(String(j.interviewAt).length <= 10 ? j.interviewAt + 'T00:00' : j.interviewAt); return !isNaN(d) && d >= new Date(now.getTime() - 36e5); })
      .sort(function (a, b) { return String(a.interviewAt).localeCompare(String(b.interviewAt)); });
    var due = window.JHPlus && JHPlus.due ? (JHPlus.due() || []) : [];
    var dl = mockJobs.filter(function (j) { var n = j.deadline ? JH.daysUntil(j.deadline) : null; return n != null && n >= 0 && n <= 14 && j.status === 'saved'; });
    return { period: period, from: from, s: s, by: by, up: up, due: due, deadlines: dl, total: mockJobs.length };
  }
  function reportHtml(d) {
    var s = d.s, title = T('تقرير البحث عن شغل', 'Job search report');
    var per = d.period === 'all' ? T('من الأول', 'All time') : T('آخر ' + d.period + ' يوم', 'Last ' + d.period + ' days');
    var card = function (n, l) { return '<div class="c"><b>' + esc(String(n)) + '</b><span>' + esc(l) + '</span></div>'; };
    var row = function (j, extra) { return '<tr><td>' + esc(j.title || '') + '</td><td>' + esc(j.company || '') + '</td><td>' + esc(extra || '') + '</td></tr>'; };
    var table = function (h, rows, empty) { return '<h2>' + esc(h) + '</h2>' + (rows.length ? '<table><thead><tr><th>' + esc(T('الوظيفة', 'Role')) + '</th><th>' + esc(T('الشركة', 'Company')) + '</th><th>' + esc(T('التفاصيل', 'Details')) + '</th></tr></thead><tbody>' + rows.join('') + '</tbody></table>' : '<p class="m">' + esc(empty) + '</p>'); };
    var maxN = Math.max.apply(null, d.by.map(function (x) { return x.n; }).concat([1]));
    return '<!DOCTYPE html><html lang="' + (RTL ? 'ar' : 'en') + '" dir="' + (RTL ? 'rtl' : 'ltr') + '"><head><meta charset="utf-8"><title>' + esc(title) + ' — ' + esc(JH.today()) + '</title><style>' +
      'body{font:14px/1.5 system-ui,-apple-system,"Segoe UI",Tahoma,Arial,sans-serif;color:#111827;margin:28px;max-width:820px}h1{font-size:22px;margin:0}h2{font-size:15px;margin:22px 0 8px;border-bottom:1px solid #e5e7eb;padding-bottom:4px}.sub{color:#6b7280;margin:2px 0 16px}' +
      '.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:10px}.c{border:1px solid #e5e7eb;border-radius:10px;padding:10px}.c b{display:block;font-size:22px}.c span{color:#6b7280;font-size:12px}' +
      'table{width:100%;border-collapse:collapse}th,td{text-align:start;padding:6px 8px;border-bottom:1px solid #f0f1f3;font-size:13px}th{color:#6b7280;font-weight:600}.bar{height:10px;background:#6366f1;border-radius:4px;display:inline-block;vertical-align:middle}.m{color:#6b7280}' +
      '.foot{margin-top:26px;color:#9ca3af;font-size:11px}@media print{body{margin:12mm}.noprint{display:none}}@media(max-width:560px){.cards{grid-template-columns:repeat(2,1fr)}body{margin:14px}}</style></head><body>' +
      '<h1>' + esc(title) + '</h1><p class="sub">' + esc(per) + ' · ' + esc(T('اتعمل ', 'Generated ')) + esc(JH.today()) + '</p>' +
      '<div class="cards">' + card(s.sent, T('تقديمات اتبعتت', 'Applications sent')) + card((s.replyRate || 0) + '%', T('نسبة الرد', 'Reply rate')) + card(s.interview, T('مقابلات', 'Interviews')) + card(s.offer, T('عروض', 'Offers')) + '</div>' +
      (s.avgReply != null ? '<p class="m">' + esc(T('متوسط وقت أول رد: ' + s.avgReply + ' يوم', 'Average time to first reply: ' + s.avgReply + ' days')) + '</p>' : '') +
      '<h2>' + esc(T('الوظائف حسب الحالة', 'Pipeline by status')) + ' (' + d.total + ')</h2><table><tbody>' + d.by.map(function (x) { return '<tr><td style="width:30%">' + esc(x.name) + '</td><td style="width:10%"><b>' + x.n + '</b></td><td><span class="bar" style="width:' + Math.round(x.n / maxN * 100) + '%"></span></td></tr>'; }).join('') + '</tbody></table>' +
      table(T('مقابلات جاية', 'Upcoming interviews'), d.up.map(function (j) { return row(j, String(j.interviewAt).replace('T', ' ').slice(0, 16)); }), T('مفيش مقابلات متسجلة.', 'No interviews scheduled.')) +
      table(T('محتاجة متابعة', 'Follow-ups due'), d.due.map(function (j) { return row(j, T('اتقدّم ', 'Applied ') + (j.dateApplied || '') + (j.lastFollowUp ? ' · ' + T('آخر متابعة ', 'last follow-up ') + j.lastFollowUp : '')); }), T('مفيش متابعات متأخرة.', 'Nothing due.')) +
      (d.deadlines.length ? table(T('آخر ميعاد للتقديم قرّب', 'Deadlines in the next 14 days'), d.deadlines.map(function (j) { return row(j, j.deadline); }), '') : '') +
      '<p class="foot">Job Hunter · ' + esc(T('البيانات من جهازك', 'Data from this device')) + '</p>' +
      '<p class="noprint"><button onclick="window.print()">' + esc(T('اطبع / احفظ PDF', 'Print / Save as PDF')) + '</button></p></body></html>';
  }
  function report(period) {
    var html = reportHtml(reportData(period));
    var w = null; try { w = window.open('', '_blank'); } catch (_) {}
    if (w && w.document) {
      w.document.open(); w.document.write(html); w.document.close();
      setTimeout(function () { try { w.focus(); w.print(); } catch (_) {} }, 300);
      return html;
    }
    // المتصفح منع النافذة: نطبع من iframe مخفي
    var f = document.createElement('iframe'); f.id = 'jh-cmd-print'; f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0';
    document.body.appendChild(f); var doc = f.contentWindow.document; doc.open(); doc.write(html); doc.close();
    setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (_) {} setTimeout(function () { f.remove(); }, 1500); }, 300);
    return html;
  }

  /* ---------- الملخص الأسبوعي ---------- */
  function weekly(now) {
    var day = JH.get('weeklyReport'); if (day == null || day === 'off') return false;
    now = now || new Date(); if (String(now.getDay()) !== String(day)) return false;
    var key = JH.iso(now); if (JH.get('weeklyLast') === key) return false;
    var d = reportData('7'), s = d.s;
    var body = T('الأسبوع ده: ' + s.sent + ' تقديم، ' + s.interview + ' مقابلة، ' + s.offer + ' عرض. محتاج متابعة: ' + d.due.length + '.', 'This week: ' + s.sent + ' sent, ' + s.interview + ' interviews, ' + s.offer + ' offers. Follow-ups due: ' + d.due.length + '.');
    JH.set('weeklyLast', key);
    if (window.Kit && Kit.notify) Kit.notify({ title: T('ملخص الأسبوع — Job Hunter', 'Weekly summary — Job Hunter'), body: body, tag: 'jh-weekly' }); else JH.toast(body, 'info');
    return body;
  }

  function boot() { headerBtn(); setTimeout(function () { weekly(); }, 1500); setInterval(function () { weekly(); }, 30 * 60 * 1000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); }); else setTimeout(boot, 0);
  JH.on('page', headerBtn);

  window.JHCmd = { open: open, close: close, isOpen: isOpen, search: search, score: score, help: help, report: report, reportData: reportData, reportHtml: reportHtml, weekly: weekly, items: items };
})();
