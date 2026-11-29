/* jh-plus.js — Job Hunter: حفظ حقيقي للبيانات (كانت بتضيع مع أي Refresh)، تذكير المتابعة، إحصائيات الرد، تصدير CSV ونسخة احتياطية.
   كل ميزة ليها مفتاح في ⚙ (الزرار العايم). لازم يتحمّل بعد script.js و app-kit.js. */
(function () {
  'use strict';
  if (!window.Kit || window.JHPlus || typeof mockJobs === 'undefined') return;
  var T = Kit.T, G = Kit.get, NS = 'job-hunter:', KEY = NS + 'data';
  var $ = function (id) { return document.getElementById(id); };
  var esc = Kit.esc;
  var db = {
    get: function (k, d) { try { var v = localStorage.getItem(NS + k); return v == null ? d : JSON.parse(v); } catch (_) { return d; } },
    set: function (k, v) { try { localStorage.setItem(NS + k, JSON.stringify(v)); } catch (_) {} }
  };
  function stored() { try { return JSON.parse(localStorage.getItem('kit:job-hunter') || '{}'); } catch (_) { return {}; } }
  var DEMO = JSON.stringify({ jobs: mockJobs, internships: mockInternships, companies: mockCompanies, tasks: mockTasks });

  /* ---------- 1) الحفظ: نحمّل المحفوظ قبل ما التطبيق يرسم أي حاجة ---------- */
  var restored = false;
  if (stored().persist !== false) {
    try {
      var d = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (d && Array.isArray(d.jobs)) { mockJobs = d.jobs; mockInternships = d.internships || []; mockCompanies = d.companies || []; mockTasks = d.tasks || []; restored = true; }
    } catch (_) {}
  }
  // الأسماء والعناوين بتتحط في الصفحة كـ HTML: نشيل < > من أي نص يتكتب أو يتحمّل علشان مايتكسرش العرض
  function clean(v) { return String(v).replace(/[<>]/g, ''); }
  function scrub(o) { if (Array.isArray(o)) { for (var i = 0; i < o.length; i++) { if (typeof o[i] === 'string') o[i] = clean(o[i]); else scrub(o[i]); } } else if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { if (typeof o[k] === 'string') { if (/[<>]/.test(o[k])) o[k] = clean(o[k]); } else scrub(o[k]); }); }
  if (restored) { scrub(mockJobs); scrub(mockInternships); scrub(mockCompanies); scrub(mockTasks); }
  document.addEventListener('input', function (e) { var el = e.target; if (el && el.closest && !el.closest('#kit-host') && (el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && (!el.type || el.type === 'text' || el.type === 'search'))) && /[<>]/.test(el.value)) el.value = clean(el.value); }, true);
  function snap() { return JSON.stringify({ jobs: mockJobs, internships: mockInternships, companies: mockCompanies, tasks: mockTasks }); }
  var sig = snap(), saveT = 0;
  function save(force) {
    if (!G('persist')) return false;
    var s = snap(); if (s === sig && !force) return false; sig = s;
    try { localStorage.setItem(KEY, s.slice(0, -1) + ',"v":1,"savedAt":' + Date.now() + '}'); }
    catch (e) { Kit.toast(T('المساحة خلصت — ماقدرتش أحفظ', 'Storage is full — could not save'), 'err'); return false; }
    paint(); return true;
  }
  function later() { clearTimeout(saveT); saveT = setTimeout(function () { save(); }, 450); }
  ['click', 'change', 'submit', 'keyup', 'drop'].forEach(function (ev) { document.addEventListener(ev, later, true); });
  window.addEventListener('pagehide', function () { save(); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) save(); });
  setInterval(function () { save(); }, 15000);

  /* ---------- 2) المتابعة ---------- */
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function daysSince(iso) { var d = new Date(String(iso).slice(0, 10) + 'T00:00:00'); return isNaN(d) ? null : Math.floor((new Date(today() + 'T00:00:00') - d) / 864e5); }
  function due() {
    var n = +G('followDays'); if (!n) return [];
    var sn = db.get('snooze', {}), now = Date.now();
    return mockJobs.filter(function (j) { if (j.status !== 'applied') return false; var last = j.lastFollowUp || j.dateApplied, ds = last ? daysSince(last) : null; return ds != null && ds >= n && !(sn[j.id] > now); })
      .sort(function (a, b) { return daysSince(b.lastFollowUp || b.dateApplied) - daysSince(a.lastFollowUp || a.dateApplied); });
  }
  function stats() {
    var c = { saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 }; mockJobs.forEach(function (j) { if (c[j.status] != null) c[j.status]++; });
    var sent = c.applied + c.interview + c.offer + c.rejected, replied = c.interview + c.offer + c.rejected;
    return { total: mockJobs.length, sent: sent, replied: replied, counts: c, response: sent ? Math.round(replied / sent * 100) : 0, interview: sent ? Math.round((c.interview + c.offer) / sent * 100) : 0, offer: sent ? Math.round(c.offer / sent * 100) : 0 };
  }

  /* ---------- 3) لوحة فوق الداشبورد ---------- */
  function paint() {
    var page = $('dashboardPage'); if (!page) return;
    var box = $('jh-plus'); if (!box) { box = document.createElement('div'); box.id = 'jh-plus'; box.dir = T('rtl', 'ltr'); page.insertBefore(box, page.firstChild); box.addEventListener('click', onClick); }
    var st = stats(), list = due(), html = '';
    if (G('stats')) html += '<div class="jh-stats">' + [[T('اتبعت', 'Applications sent'), st.sent], [T('نسبة الرد', 'Response rate'), st.response + '%'], [T('وصلت مقابلة', 'Reached interview'), st.interview + '%'], [T('عروض', 'Offers'), st.counts.offer], [T('محفوظة لسه', 'Saved, not applied'), st.counts.saved]].map(function (x) { return '<div><b>' + x[1] + '</b><span>' + x[0] + '</span></div>'; }).join('') + '</div>';
    if (G('followBanner') && list.length) html += '<div class="jh-follow"><h4>⏰ ' + T('محتاجة متابعة', 'Needs a follow-up') + ' <em>' + list.length + '</em></h4><ul>' + list.slice(0, 5).map(function (j) {
      var ds = daysSince(j.lastFollowUp || j.dateApplied);
      return '<li><div><b>' + esc(j.title) + '</b> · ' + esc(j.company) + '<small>' + (j.lastFollowUp ? T('آخر متابعة من ' + ds + ' يوم', 'Last follow-up ' + ds + ' days ago') : T('قدّمت من ' + ds + ' يوم', 'Applied ' + ds + ' days ago')) + '</small></div><span>' +
        '<button type="button" data-open="' + j.id + '">' + T('افتح', 'Open') + '</button><button type="button" data-done="' + j.id + '">' + T('تابعت ✓', 'Followed up ✓') + '</button><button type="button" data-snooze="' + j.id + '">' + T('بعد 3 أيام', 'Snooze 3d') + '</button></span></li>';
    }).join('') + '</ul>' + (list.length > 5 ? '<p>+' + (list.length - 5) + ' ' + T('كمان', 'more') + '</p>' : '') + '</div>';
    if (G('persist') && G('savedBadge')) { var raw = null; try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) {} html += '<p class="jh-saved">' + (raw && raw.savedAt ? '✓ ' + T('بياناتك محفوظة على الجهاز ده', 'Your data is saved on this device') : T('أي تعديل هيتحفظ تلقائي على الجهاز ده', 'Any change is saved automatically on this device')) + '</p>'; }
    box.innerHTML = html; box.hidden = !html;
  }
  function byId(id) { return mockJobs.filter(function (j) { return String(j.id) === String(id); })[0]; }
  function onClick(e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.open) { if (typeof openJobDetails === 'function') openJobDetails(byId(b.dataset.open).id); return; }
    if (b.dataset.done) { var j = byId(b.dataset.done); if (j) { j.lastFollowUp = today(); save(true); paint(); Kit.toast(T('اتسجّلت المتابعة — هنفكّرك تاني بعد ' + G('followDays') + ' يوم', 'Logged — we’ll remind you again in ' + G('followDays') + ' days'), 'ok'); } return; }
    if (b.dataset.snooze) { var sn = db.get('snooze', {}); sn[b.dataset.snooze] = Date.now() + 3 * 864e5; db.set('snooze', sn); paint(); }
  }
  function remind() {
    if (!G('notify')) return; var list = due(); if (!list.length || db.get('reminded', '') === today()) return;
    db.set('reminded', today());
    Kit.notify({ title: T('متابعة التقديمات', 'Job follow-ups'), body: T(list.length + ' تقديم محتاج متابعة — أولهم ' + list[0].company, list.length + ' application(s) need a follow-up — starting with ' + list[0].company), tag: 'jh-follow', toast: true });
  }
  // نعيد الرسم كل ما الداشبورد يتفتح
  if (typeof window.loadPage === 'function') { var _lp = window.loadPage; window.loadPage = function (p) { var r = _lp.apply(this, arguments); if (p === 'dashboard') setTimeout(paint, 0); return r; }; }

  /* ---------- 4) تصدير ---------- */
  function csv() {
    var cols = ['title', 'company', 'location', 'status', 'priority', 'salary', 'type', 'dateApplied', 'lastFollowUp', 'url', 'notes'];
    var rows = [cols].concat(mockJobs.map(function (j) { return cols.map(function (c) { return j[c] == null ? '' : j[c]; }); }));
    var out = '﻿' + rows.map(function (r) { return r.map(function (c) { c = String(c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n');
    Kit.download('jobs-' + today() + '.csv', out, 'text/csv;charset=utf-8'); return out;
  }
  function wipeDemo() {
    if (!window.confirm(T('تمسح كل الوظائف والتدريبات والشركات والمهام الموجودة (ومنها البيانات التجريبية) وتبدأ على نضيف؟', 'Remove all jobs, internships, companies and tasks (including the sample data) and start clean?'))) return;
    mockJobs = []; mockInternships = []; mockCompanies = []; mockTasks = []; Kit.set('persist', true, { quiet: true }); save(true);
    sample(false); location.reload();
  }
  function restoreDemo() {
    if (!window.confirm(T('ترجّع البيانات التجريبية مكان بياناتك الحالية؟', 'Replace your current data with the sample data?'))) return;
    try { localStorage.removeItem(KEY); } catch (_) {} sig = snap(); sample(true); location.reload.call(location);
  }
  // وضع «بيانات تجريبية»: بيتحكم في لافتة الرئيسية والإشعارات التجريبية (jh-core.js + script.js)
  function sample(on) {
    try {
      var p = JSON.parse(localStorage.getItem(NS + 'prefs') || '{}') || {};
      if (on) { delete p.demoDismissed; localStorage.removeItem('samplesOff'); localStorage.removeItem('notifications'); }
      else { p.demoDismissed = true; localStorage.setItem('samplesOff', '1'); localStorage.removeItem('notifications'); }
      localStorage.setItem(NS + 'prefs', JSON.stringify(p));
    } catch (_) {}
  }

  /* ---------- 5) الإعدادات ---------- */
  Kit.define({
    title: T('إعدادات إضافية', 'Extra settings'),
    look: { scale: {}, motion: false },
    groups: [
      { id: 'data', title: T('بياناتي', 'My data'), items: [
        { key: 'persist', type: 'toggle', default: true, label: T('احفظ شغلي على الجهاز ده', 'Keep my work on this device'), hint: T('من غيرها كل اللي بتضيفه بيضيع مع أي Refresh', 'Without it everything you add is lost on refresh'), onChange: function (v) { if (v) save(true); paint(); } },
        { key: 'savedBadge', type: 'toggle', default: true, label: T('سطر «بياناتك محفوظة»', 'Show the “saved” line'), showIf: function (g) { return g('persist'); }, onChange: paint },
        { type: 'action', label: T('⬇ تصدير الوظائف CSV', '⬇ Export jobs (CSV)'), hint: T('يتفتح في Excel', 'Opens in Excel'), run: csv },
        { type: 'action', label: T('🧹 ابدأ على نضيف', '🧹 Start clean'), hint: T('يمسح البيانات التجريبية وكل الموجود', 'Removes the sample data and everything else'), run: wipeDemo },
        { type: 'action', label: T('↩ رجّع البيانات التجريبية', '↩ Restore sample data'), run: restoreDemo }
      ] },
      { id: 'follow', title: T('المتابعة والإحصائيات', 'Follow-ups & stats'), items: [
        { key: 'followDays', type: 'select', default: '7', label: T('فكّرني أتابع بعد', 'Remind me to follow up after'), options: [['0', T('إيقاف', 'Off')], ['3', T('3 أيام', '3 days')], ['5', T('5 أيام', '5 days')], ['7', T('أسبوع', '1 week')], ['10', T('10 أيام', '10 days')], ['14', T('أسبوعين', '2 weeks')]], hint: T('للتقديمات اللي حالتها Applied ومفيش رد', 'For applications still “Applied” with no reply'), onChange: paint },
        { key: 'followBanner', type: 'toggle', default: true, label: T('قائمة «محتاجة متابعة» في الرئيسية', '“Needs a follow-up” list on the dashboard'), showIf: function (g) { return g('followDays') !== '0'; }, onChange: paint },
        { key: 'notify', type: 'toggle', default: false, label: T('إشعار يومي بالمتابعات', 'Daily follow-up notification'), hint: T('مرة في اليوم أول ما تفتح الموقع', 'Once a day when you open the site'), showIf: function (g) { return g('followDays') !== '0'; }, guard: function (v) { return v ? Kit.askNotify().then(function (ok) { if (!ok) Kit.toast(T('الإشعارات مقفولة من المتصفح — هتظهر جوه الصفحة بس', 'Notifications are blocked — you’ll see it in-page only'), 'info'); return true; }) : true; }, onChange: remind },
        { key: 'stats', type: 'toggle', default: false, label: T('شريط نسبة الرد', 'Response-rate strip'), hint: T('اتبعت كام، نسبة الرد، وصلت مقابلة، عروض', 'Sent, response rate, interviews, offers'), onChange: paint },
        { key: 'uiLang', type: 'select', default: 'en', label: T('لغة الإضافات', 'Add-on language'), options: [['en', 'English'], ['ar', 'العربية']], noReset: true, onChange: function () { setTimeout(function () { location.reload(); }, 150); } }
      ] }
    ],
    install: true,
    data: { keys: [/^job-hunter:(?!__migrated)/] }
  });
  Kit.on('*', paint);
  function boot() { paint(); setTimeout(remind, 2500); setInterval(remind, 30 * 60 * 1000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); }); else setTimeout(boot, 0);
  Kit.pwa('sw.js');
  window.JHPlus = { save: save, due: due, stats: stats, csv: csv, restored: restored, paint: paint, demo: function () { return JSON.parse(DEMO); } };
})();
