/* jh-board.js — لوحة كانبان لصفحة Jobs + سجل تغيّر حالة كل وظيفة.
   مبدّل (List | Board) فوق القائمة، أعمدة بالحالة، نقل بالسحب أو بقائمة «Move to…»، وخط زمني في نافذة التفاصيل.
   الإعدادات: Settings ← Smart tools ← «Jobs board». لازم يتحمّل بعد script.js و jh-plus.js و jh-core.js. */
(function () {
  'use strict';
  if (!window.JH || window.JHBoard || typeof mockJobs === 'undefined') return;
  var JH = window.JH, T = JH.T, esc = JH.esc;
  var $ = function (id) { return document.getElementById(id); };
  var COLS = [
    { id: 'saved', name: T('محفوظة', 'Saved') },
    { id: 'applied', name: T('قدّمت', 'Applied') },
    { id: 'interview', name: T('مقابلة', 'Interview') },
    { id: 'offer', name: T('عرض', 'Offer') },
    { id: 'rejected', name: T('مرفوضة', 'Rejected') }
  ];
  var NAME = {}; COLS.forEach(function (c) { NAME[c.id] = c.name; });
  var snap = {}, lastFiltered = null, dragId = null, board = null, sw = null;

  // زرار «Update Status» في نافذة التفاصيل بينادي getNextStatus وهي مش متعرّفة في التطبيق، فكان بيرمي خطأ ومايعملش حاجة.
  // بديل محلي لحد ما تتعرّف في script.js: المرحلة اللي بعدها (محفوظة ← قدّمت ← مقابلة ← عرض)، «عرض» بتفضل زي ما هي، و«مرفوضة» بترجع «محفوظة».
  if (typeof window.getNextStatus !== 'function') {
    window.getNextStatus = function (s) { return { saved: 'applied', applied: 'interview', interview: 'offer', offer: 'offer', rejected: 'saved' }[s] || 'applied'; };
  }

  JH.settings.add({ id: 'board', title: T('لوحة الوظائف', 'Jobs board'), icon: 'fa-columns', items: [
    { key: 'jobsView', type: 'select', default: 'list', label: T('العرض الافتراضي لصفحة Jobs', 'Default view of the Jobs page'), options: [['list', T('قائمة', 'List')], ['board', T('لوحة', 'Board')]], hint: T('مبدّل List / Board في الصفحة بيفتكر آخر اختيار ليك', 'The List / Board switch on the page remembers your last choice') },
    { key: 'boardRejected', type: 'toggle', default: true, label: T('عمود «مرفوضة»', 'Show the Rejected column'), hint: T('لو مقفول، المرفوضة بتستخبى من اللوحة بس', 'When off, rejected jobs are only hidden from the board') },
    { key: 'boardCompact', type: 'toggle', default: false, label: T('كروت مضغوطة', 'Compact cards'), hint: T('أعمدة أضيق وكروت أصغر علشان تشوف أكتر', 'Narrower columns and smaller cards to see more at once') },
    { key: 'boardConfirmReject', type: 'toggle', default: true, label: T('اسألني قبل النقل لـ «مرفوضة»', 'Ask before moving a job to Rejected') }
  ] });

  /* ---------- الحالة والسجل ---------- */
  function view() { var l = JH.get('jobsViewLast'); return l === 'board' || l === 'list' ? l : (JH.get('jobsView') === 'board' ? 'board' : 'list'); }
  function log(j, s, init) { if (!Array.isArray(j.history)) j.history = []; var h = { status: s, at: new Date().toISOString() }; if (init) h.init = true; j.history.push(h); }
  function setStatus(j, s) { j.status = s; if (s === 'applied' && !j.dateApplied) j.dateApplied = JH.today(); log(j, s); snap[j.id] = s; }
  // تغييرات جاية من التطبيق نفسه (Update Status / نافذة التعديل / إضافة وظيفة): نقارن بآخر لقطة ونسجّل
  function sync() {
    var changed = false, alive = {};
    mockJobs.forEach(function (j) {
      alive[j.id] = 1;
      if (!(j.id in snap)) { snap[j.id] = j.status; if (booted && !Array.isArray(j.history)) { log(j, j.status, true); changed = true; } return; }
      if (snap[j.id] !== j.status) { if (j.status === 'applied' && !j.dateApplied) j.dateApplied = JH.today(); log(j, j.status); snap[j.id] = j.status; changed = true; }
    });
    Object.keys(snap).forEach(function (id) { if (!alive[id]) delete snap[id]; });
    if (changed) JH.save();
    return changed;
  }
  var booted = false;
  function since(j) {
    var h = Array.isArray(j.history) ? j.history : [];
    for (var i = h.length - 1; i >= 0; i--) if (h[i].status === j.status) { var d = new Date(h[i].at); return isNaN(d) ? null : JH.iso(d); }
    return j.status !== 'saved' && j.dateApplied ? String(j.dateApplied).slice(0, 10) : null;
  }
  function ageText(j) {
    var n = JH.daysSince(since(j)); if (n == null || n < 0) return '';
    if (n === 0) return T('من النهارده', 'since today');
    return T(n === 1 ? 'يوم في المرحلة دي' : n + ' يوم في المرحلة دي', n === 1 ? '1 day in stage' : n + ' days in stage');
  }
  function move(id, s) {
    var j = JH.job(id); if (!j || !NAME[s] || j.status === s) return false;
    if (s === 'rejected' && JH.get('boardConfirmReject') !== false && !window.confirm(T('تنقل «' + j.title + '» لـ «مرفوضة»؟', 'Move “' + j.title + '” to Rejected?'))) { draw(); return false; }
    setStatus(j, s); JH.touch(); refresh();
    JH.toast(T('اتنقلت لـ «' + NAME[s] + '»', 'Moved to ' + NAME[s]) + (s === 'rejected' && JH.get('boardRejected') === false ? T(' (العمود مخفي)', ' (column hidden)') : ''), 'success');
    return true;
  }
  // نخلي القائمة الأصلية (المخفية) ماشية مع اللوحة، وبنفس الفلاتر
  function refresh() { try { if (typeof window.filterJobs === 'function' && $('jobSearchInput')) window.filterJobs(); else if (typeof window.renderJobs === 'function') window.renderJobs(); } catch (e) { console.error('[JH board]', e); draw(); } }

  // اللوحة بتعرض نفس اللي القائمة كانت هتعرضه (بحث + فلاتر التطبيق)
  function hook(name, before) { var f = window[name]; if (typeof f !== 'function') return; window[name] = function () { before.apply(this, arguments); return f.apply(this, arguments); }; }
  hook('renderFilteredJobs', function (list) { lastFiltered = Array.isArray(list) ? list : null; });
  hook('renderJobs', function () { lastFiltered = null; });

  /* ---------- الواجهة ---------- */
  function ensure() {
    var grid = $('jobsGrid'), filters = document.querySelector('#jobsPage .filters'); if (!grid) return false;
    bindFilters();
    if (!sw && filters) {
      sw = document.createElement('div'); sw.className = 'jhb-switch'; sw.id = 'jh-board-switch'; sw.setAttribute('role', 'group'); sw.setAttribute('aria-label', T('طريقة العرض', 'View'));
      sw.innerHTML = '<button type="button" data-v="list"><i class="fas fa-list"></i> ' + T('قائمة', 'List') + '</button><button type="button" data-v="board"><i class="fas fa-columns"></i> ' + T('لوحة', 'Board') + '</button>';
      filters.appendChild(sw);
      sw.addEventListener('click', function (e) { var b = e.target.closest('button[data-v]'); if (!b) return; JH.set('jobsViewLast', b.dataset.v); refresh(); apply(); });
    }
    if (!board) {
      board = document.createElement('div'); board.id = 'jh-board'; board.className = 'jhb'; board.hidden = true; board.dir = T('rtl', 'ltr');
      grid.parentNode.insertBefore(board, grid.nextSibling);
      board.addEventListener('click', function (e) {
        if (e.target.closest('.jhb-move')) return;
        var c = e.target.closest('.jhb-card'), j = c && JH.job(c.dataset.id); if (j && typeof window.openJobDetails === 'function') window.openJobDetails(j.id);
      });
      board.addEventListener('keydown', function (e) { var c = e.target.classList && e.target.classList.contains('jhb-card') ? e.target : null; var j = c && JH.job(c.dataset.id); if (j && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); window.openJobDetails(j.id); } });
      board.addEventListener('change', function (e) { var s = e.target.closest('.jhb-move'); if (!s || !s.value) return; var id = s.closest('.jhb-card').dataset.id, v = s.value; s.value = ''; move(id, v); });
      board.addEventListener('dragstart', function (e) { var c = e.target.closest && e.target.closest('.jhb-card'); if (!c) return; dragId = c.dataset.id; c.classList.add('dragging'); try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragId); } catch (_) {} });
      board.addEventListener('dragend', function () { dragId = null; clearOver(); var d = board.querySelector('.dragging'); if (d) d.classList.remove('dragging'); });
      board.addEventListener('dragover', function (e) { var col = e.target.closest && e.target.closest('.jhb-col'); if (!col || dragId == null) return; e.preventDefault(); try { e.dataTransfer.dropEffect = 'move'; } catch (_) {} if (!col.classList.contains('over')) { clearOver(); col.classList.add('over'); } });
      board.addEventListener('dragleave', function (e) { var col = e.target.closest && e.target.closest('.jhb-col'); if (col && !col.contains(e.relatedTarget)) col.classList.remove('over'); });
      board.addEventListener('drop', function (e) { var col = e.target.closest && e.target.closest('.jhb-col'); if (!col) return; e.preventDefault(); var id = dragId; if (id == null) { try { id = e.dataTransfer.getData('text/plain'); } catch (_) {} } dragId = null; clearOver(); if (id != null && id !== '') move(id, col.dataset.s); });
    }
    return true;
  }
  // فلاتر صفحة Jobs (البحث / الحالة / التقييم / Sort) مالهاش listeners في التطبيق: setupJobsEventListeners مابتتناديش من loadPage('jobs').
  // بنربطها هنا مرة واحدة علشان تشتغل للقائمة واللوحة مع بعض. لو التطبيق ربطها هو كمان، النداء المكرر مابيضرش.
  function bindFilters() {
    if (typeof window.setupJobsEventListeners === 'function') { window.setupJobsEventListeners(); return; }   // script.js بيربط الفلاتر مرة واحدة
    [['jobSearchInput', 'input'], ['statusFilter', 'change'], ['companyRatingFilter', 'change']].forEach(function (a) {
      var el = $(a[0]); if (!el || el.dataset.jhb) return; el.dataset.jhb = '1'; el.addEventListener(a[1], function () { refresh(); });
    });
    var sb = $('sortByDateBtn'); if (sb && !sb.dataset.jhb) { sb.dataset.jhb = '1'; sb.addEventListener('click', function () { if (typeof window.sortJobsByDate === 'function') window.sortJobsByDate(); }); }
  }
  function clearOver() { if (board) Array.prototype.forEach.call(board.querySelectorAll('.jhb-col.over'), function (c) { c.classList.remove('over'); }); }
  function card(j) {
    var age = ageText(j), opts = COLS.filter(function (c) { return c.id !== j.status; }).map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('');
    return '<div class="jhb-card" draggable="true" tabindex="0" role="button" data-id="' + esc(j.id) + '" aria-label="' + esc(j.title + ' — ' + j.company) + '">' +
      '<div class="jhb-top"><b class="jhb-title">' + esc(j.title || '') + '</b><i class="fas fa-star job-priority ' + esc(j.priority || 'medium') + '" title="' + T('الأولوية: ', 'Priority: ') + esc(j.priority || 'medium') + '"></i></div>' +
      '<div class="jhb-meta"><span class="jhb-co"><i class="fas fa-building"></i> ' + esc(j.company || '') + '</span>' + (j.location ? '<span class="jhb-loc"><i class="fas fa-map-marker-alt"></i> ' + esc(j.location) + '</span>' : '') + '</div>' +
      '<div class="jhb-foot"><small class="jhb-age">' + esc(age) + '</small><select class="jhb-move" aria-label="' + T('انقل «' + esc(j.title) + '» لـ', 'Move “' + esc(j.title) + '” to') + '"><option value="">' + T('انقل لـ…', 'Move to…') + '</option>' + opts + '</select></div></div>';
  }
  function draw() {
    if (!board || board.hidden) return;
    var list = (lastFiltered || mockJobs).filter(function (j) { return mockJobs.indexOf(j) >= 0; }), showRej = JH.get('boardRejected') !== false;
    var cols = COLS.filter(function (c) { return showRej || c.id !== 'rejected'; });
    var hidden = showRej ? 0 : list.filter(function (j) { return j.status === 'rejected'; }).length;
    var filtered = list.length !== mockJobs.length;
    board.classList.toggle('compact', !!JH.get('boardCompact'));
    var keepX = (board.querySelector('.jhb-cols') || {}).scrollLeft || 0;
    board.innerHTML = '<div class="jhb-cols">' + cols.map(function (c) {
      var items = list.filter(function (j) { return j.status === c.id; });
      return '<section class="jhb-col ' + c.id + '" data-s="' + c.id + '" aria-label="' + esc(c.name) + '"><header><span class="jhb-dot"></span><h3>' + esc(c.name) + '</h3><em class="jhb-count">' + items.length + '</em></header>' +
        '<div class="jhb-list">' + (items.length ? items.map(card).join('') : '<p class="jhb-empty">' + T('اسحب وظيفة هنا', 'Drop a job here') + '</p>') + '</div></section>';
    }).join('') + '</div>' +
      (filtered && !list.length ? '<p class="jhb-note">' + T('مفيش وظايف مطابقة للبحث أو الفلاتر', 'No jobs match your search or filters') + '</p>' : '') +
      (hidden ? '<p class="jhb-note jhb-hidden-note">' + T(hidden + ' وظيفة مرفوضة مخفية — تتظهر من Settings ← Smart tools', hidden + ' rejected ' + (hidden === 1 ? 'job is' : 'jobs are') + ' hidden — turn the column on in Settings → Smart tools') + '</p>' : '');
    var cs = board.querySelector('.jhb-cols'); if (cs && keepX) cs.scrollLeft = keepX;
  }
  function apply() {
    if (!ensure()) return;
    var grid = $('jobsGrid'), empty = $('jobsEmptyState'), v = view(), on = v === 'board' && mockJobs.length > 0;
    if (sw) Array.prototype.forEach.call(sw.querySelectorAll('button'), function (b) { var a = b.dataset.v === v; b.classList.toggle('on', a); b.setAttribute('aria-pressed', a ? 'true' : 'false'); });
    var page = $('jobsPage'); if (page) page.classList.toggle('jhb-on', on);
    if (on) { grid.style.display = 'none'; if (empty) empty.style.display = 'none'; board.hidden = false; draw(); }
    else board.hidden = true;
  }

  /* ---------- سجل الحالة في نافذة التفاصيل ---------- */
  function fmt(d) { try { return d.toLocaleDateString(T('ar-EG', 'en-GB'), { day: 'numeric', month: 'short', year: 'numeric' }); } catch (_) { return JH.iso(d); } }
  function ago(isoDay) { var n = JH.daysSince(isoDay); if (n == null) return ''; if (n <= 0) return T('النهارده', 'today'); return T('من ' + (n === 1 ? 'يوم' : n + ' يوم'), n === 1 ? '1 day ago' : n + ' days ago'); }
  function history(job) {
    var body = document.querySelector('#jobDetailsModal .modal-body'); if (!body || !job) return;
    var box = $('jh-board-history');
    if (!box) { box = document.createElement('div'); box.id = 'jh-board-history'; box.className = 'jhb-history'; body.appendChild(box); }
    box.dir = T('rtl', 'ltr');
    var rows = (Array.isArray(job.history) ? job.history : []).map(function (h) { var d = new Date(h.at); return isNaN(d) || !NAME[h.status] ? null : { s: h.status, d: d, day: JH.iso(d), time: true, init: !!h.init }; }).filter(Boolean);
    if (job.dateApplied && !rows.some(function (r) { return r.s === 'applied'; })) { var p = JH.parse(job.dateApplied); if (p) rows.push({ s: 'applied', d: p, day: JH.iso(p), time: false }); }
    rows.sort(function (a, b) { return a.d - b.d; });
    box.innerHTML = '<h4><i class="fas fa-history"></i> ' + T('سجل الحالة', 'History') + '</h4>' + (rows.length
      ? '<ol class="jhb-tl">' + rows.map(function (r, i) {
          var verb = r.s === 'applied' && !r.time ? T('قدّمت يوم', 'Applied on') : (r.init ? T('اتسجّلت كـ', 'Added as') + ' ' : T('اتنقلت لـ', 'Moved to') + ' ');
          var what = r.s === 'applied' && !r.time ? '' : '<b>' + esc(NAME[r.s]) + '</b>';
          return '<li class="' + r.s + (i === rows.length - 1 ? ' last' : '') + '"><span class="jhb-dot"></span><div><span class="jhb-what">' + esc(verb) + what + '</span> <time datetime="' + esc(r.d.toISOString()) + '">' + esc(fmt(r.d)) + '</time> <small>· ' + esc(ago(r.day)) + '</small></div></li>';
        }).join('') + '</ol>'
      : '<p class="jhb-none">' + T('لسه مفيش تغييرات حالة متسجّلة', 'No status changes recorded yet') + '</p>');
  }

  /* ---------- الربط ---------- */
  JH.on('jobs:render', apply);
  JH.on('page:jobs', apply);
  JH.on('change', function () {
    sync(); if (board && !board.hidden) draw();
    var m = $('jobDetailsModal'); if (m && m.classList.contains('show') && typeof selectedJob !== 'undefined' && selectedJob) history(selectedJob);
  });
  JH.on('job:open', history);
  JH.on('setting', function (e) {
    if (!e) return;
    if (e.key === 'jobsView') { JH.set('jobsViewLast', e.value === 'board' ? 'board' : 'list'); if ($('jobsPage') && $('jobsPage').style.display !== 'none') refresh(); apply(); }
    else if (e.key === 'boardRejected' || e.key === 'boardCompact') { if (board && !board.hidden) draw(); }
  });
  function boot() { mockJobs.forEach(function (j) { snap[j.id] = j.status; }); booted = true; ensure(); apply(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); }); else setTimeout(boot, 0);
  window.JHBoard = { view: view, move: move, draw: draw, apply: apply, sync: sync, columns: function () { return COLS.map(function (c) { return c.id; }); } };
})();
