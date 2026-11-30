/* jh-core.js — الواجهة المشتركة لإضافات Job Hunter (اللوحة، التذكيرات، المراسلات…):
   بيانات + أحداث + إعدادات موحّدة بتتعرض جوه نافذة Settings بتاعة التطبيق نفسها (تبويب «Smart tools»).
   لازم يتحمّل بعد script.js و app-kit.js و jh-plus.js، وقبل باقي ملفات jh-*.js. */
(function () {
  'use strict';
  if (window.JH || typeof mockJobs === 'undefined' || !window.Kit) return;
  var T = Kit.T, esc = Kit.esc, NS = 'job-hunter:', listeners = {}, groups = [], defs = {};
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- إعدادات الإضافات (job-hunter:prefs) ---------- */
  var prefs = (function () { try { return JSON.parse(localStorage.getItem(NS + 'prefs') || '{}') || {}; } catch (_) { return {}; } })();
  function get(k) { return Object.prototype.hasOwnProperty.call(prefs, k) ? prefs[k] : defs[k]; }
  function set(k, v) { prefs[k] = v; try { localStorage.setItem(NS + 'prefs', JSON.stringify(prefs)); } catch (_) {} emit('setting:' + k, v); emit('setting', { key: k, value: v }); }

  /* ---------- أحداث ---------- */
  function on(evt, fn) { (listeners[evt] = listeners[evt] || []).push(fn); return fn; }
  function emit(evt, data) { (listeners[evt] || []).slice().forEach(function (fn) { try { fn(data); } catch (e) { console.error('[JH] ' + evt, e); } }); }

  /* ---------- أدوات ---------- */
  function iso(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function today() { return iso(); }
  function parse(s) { var d = new Date(String(s || '').slice(0, 10) + 'T00:00:00'); return isNaN(d) ? null : d; }
  function daysSince(s) { var d = parse(s); return d ? Math.round((parse(today()) - d) / 864e5) : null; }
  function daysUntil(s) { var n = daysSince(s); return n == null ? null : -n; }
  function nextId(arr) { return (arr || []).reduce(function (m, x) { return Math.max(m, +x.id || 0); }, 0) + 1; }
  function job(id) { return mockJobs.find(function (j) { return String(j.id) === String(id); }) || null; }
  function toast(msg, type) { if (typeof window.showToast === 'function') { try { return window.showToast(String(msg), type === 'err' ? 'error' : type === 'ok' ? 'success' : (type || 'info')); } catch (_) {} } Kit.toast(msg, type === 'error' ? 'err' : type === 'success' ? 'ok' : type); }
  function save() { if (window.JHPlus && JHPlus.save) JHPlus.save(true); }
  var sig = '';
  function signature() { return mockJobs.length + '|' + mockJobs.map(function (j) { return j.id + ':' + j.status + ':' + (j.dateApplied || ''); }).join(','); }
  function check() { var s = signature(); if (s !== sig) { sig = s; emit('change'); } }
  function touch() { save(); sig = signature(); emit('change'); }                 // بعد أي تعديل برمجي على البيانات
  function rerender() { try { if (typeof currentPage !== 'undefined' && typeof window.loadPage === 'function') window.loadPage(currentPage); } catch (e) { console.error(e); } }
  ['click', 'change', 'submit', 'keyup', 'drop'].forEach(function (ev) { document.addEventListener(ev, function () { clearTimeout(check.t); check.t = setTimeout(check, 160); }, true); });

  // معرّفات فريدة: التطبيق كان بيدّي id = عدد العناصر + 1، فبعد أي حذف بيتكرر المعرّف وتتفتح/تتحذف وظيفة غلط
  function fixIds(arr) { var seen = {}, changed = false; (arr || []).forEach(function (x) { if (x.id == null || seen[x.id]) { x.id = nextId(arr); changed = true; } seen[x.id] = 1; }); return changed; }
  function watchIds() { [typeof mockJobs !== 'undefined' && mockJobs, typeof mockInternships !== 'undefined' && mockInternships, typeof mockCompanies !== 'undefined' && mockCompanies, typeof mockTasks !== 'undefined' && mockTasks].forEach(function (a) { if (a && fixIds(a)) save(); }); }
  on('change', watchIds);
  ['submit'].forEach(function (ev) { document.addEventListener(ev, function () { setTimeout(watchIds, 0); setTimeout(watchIds, 60); }, true); });

  /* ---------- نقاط ربط على دوال التطبيق ---------- */
  function wrap(name, after) { var f = window[name]; if (typeof f !== 'function') return; window[name] = function () { var r = f.apply(this, arguments); try { after.apply(this, arguments); } catch (e) { console.error('[JH] ' + name, e); } return r; }; }
  wrap('loadPage', function (page) { emit('page', page); emit('page:' + page); });
  wrap('renderJobs', function () { emit('jobs:render'); });
  wrap('renderFilteredJobs', function () { emit('jobs:render'); });
  wrap('openJobDetails', function (id) {
    var j = job(id); if (!j) return; emit('job:open', j);
    // لوحات الإضافات بتتضاف آخر النافذة: نخلي أزرار الإجراءات (Edit / Delete / Update Status) دايمًا في الآخر
    var body = document.querySelector('#jobDetailsModal .modal-body'), acts = body && body.querySelector('.job-actions');
    if (acts && body.lastElementChild !== acts) body.appendChild(acts);
  });
  wrap('loadDashboard', function () { emit('dashboard'); });

  /* ---------- تبويب «Smart tools» جوه Settings ---------- */
  function control(it, value) {
    var id = 'jhs-' + it.key;
    if (it.type === 'toggle') return '<label class="toggle-switch"><input type="checkbox" id="' + id + '" data-jh="' + it.key + '"' + (value ? ' checked' : '') + '><span class="toggle-slider"></span></label>';
    if (it.type === 'select') return '<select class="setting-select jh-ctl" id="' + id + '" data-jh="' + it.key + '">' + it.options.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(o[0]) === String(value) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>';
    if (it.type === 'textarea') return '<textarea class="jh-ctl jh-area" id="' + id + '" data-jh="' + it.key + '" rows="' + (it.rows || 5) + '">' + esc(value == null ? '' : value) + '</textarea>';
    var type = it.type === 'number' ? 'number' : it.type === 'time' ? 'time' : 'text';
    return '<input class="jh-ctl" type="' + type + '" id="' + id + '" data-jh="' + it.key + '" value="' + esc(value == null ? '' : value) + '"' + (it.min != null ? ' min="' + it.min + '"' : '') + (it.max != null ? ' max="' + it.max + '"' : '') + (it.placeholder ? ' placeholder="' + esc(it.placeholder) + '"' : '') + '>';
  }
  // مفاتيح jh-plus (متخزّنة في Kit) بتتعرض هنا كمان علشان كل الإعدادات تبقى في مكان واحد جوه التطبيق
  function kitGroups() {
    return [
      { id: 'kit-data', title: T('بياناتي', 'My data'), icon: 'fa-database', kit: true, items: [
        { key: 'persist', type: 'toggle', label: T('احفظ شغلي على الجهاز ده', 'Keep my work on this device'), hint: T('من غيرها كل اللي بتضيفه بيضيع مع أي Refresh', 'Without it everything you add is lost on refresh') },
        { key: 'savedBadge', type: 'toggle', label: T('سطر «بياناتك محفوظة»', 'Show the “saved” line'), showIf: function (g) { return g('persist'); } }
      ] },
      { id: 'kit-follow', title: T('المتابعة والإحصائيات', 'Follow-ups & stats'), icon: 'fa-reply', kit: true, items: [
        { key: 'followDays', type: 'select', label: T('فكّرني أتابع بعد', 'Remind me to follow up after'), options: [['0', T('إيقاف', 'Off')], ['3', T('3 أيام', '3 days')], ['5', T('5 أيام', '5 days')], ['7', T('أسبوع', '1 week')], ['10', T('10 أيام', '10 days')], ['14', T('أسبوعين', '2 weeks')]], hint: T('للتقديمات اللي حالتها Applied ومفيش رد', 'For applications still “Applied” with no reply') },
        { key: 'followBanner', type: 'toggle', label: T('قائمة «محتاجة متابعة» في الرئيسية', '“Needs a follow-up” list on the dashboard'), showIf: function (g) { return g('followDays') !== '0'; } },
        { key: 'notify', type: 'toggle', label: T('إشعار يومي بالمتابعات', 'Daily follow-up notification'), hint: T('مرة في اليوم أول ما تفتح الموقع', 'Once a day when you open the site'), showIf: function (g) { return g('followDays') !== '0'; }, ask: true },
        { key: 'stats', type: 'toggle', label: T('شريط إحصائيات إضافي فوق الرئيسية', 'Extra stats strip on top of the dashboard'), hint: T('الأرقام الأساسية موجودة في الكروت أصلًا', 'The main numbers are already on the cards') },
        { key: 'uiLang', type: 'select', label: T('لغة الأدوات', 'Tools language'), options: [['en', 'English'], ['ar', 'العربية']], reload: true }
      ] }
    ];
  }
  function allGroups() { return kitGroups().concat(groups).concat([{ id: 'jh-ui', title: T('الواجهة', 'Interface'), icon: 'fa-sliders-h', items: [{ key: 'fab', type: 'toggle', default: false, label: T('زرار ⚙ العايم', 'Floating ⚙ button'), hint: T('اختصار للمظهر والنسخة الاحتياطية والتثبيت', 'Shortcut to appearance, backup and install') }] }]); }
  function val(g, it) { return g.kit ? Kit.get(it.key) : get(it.key); }
  function renderTools() {
    var p = $('tools-panel'); if (!p) return;
    var gKit = function (k) { return Kit.get(k); };
    p.innerHTML = allGroups().map(function (g) {
      var getter = g.kit ? gKit : get;
      var rows = g.items.filter(function (it) { return !it.showIf || it.showIf(getter); }).map(function (it) {
        if (it.type === 'action') return '<div class="setting-item"><div class="setting-info"><h4>' + esc(it.label) + '</h4>' + (it.hint ? '<p>' + esc(it.hint) + '</p>' : '') + '</div><button type="button" class="btn-secondary" data-jh-act="' + esc(g.id + '|' + it.label) + '">' + esc(it.button || it.label) + '</button></div>';
        if (it.type === 'info') return '<div class="setting-item"><div class="setting-info"><p>' + esc(it.label) + '</p></div></div>';
        var wide = it.type === 'textarea';
        return '<div class="setting-item' + (wide ? ' jh-wide' : '') + '"><div class="setting-info"><h4><label for="jhs-' + it.key + '">' + esc(it.label) + '</label></h4>' + (it.hint ? '<p>' + esc(it.hint) + '</p>' : '') + '</div>' + control(it, val(g, it)) + '</div>';
      }).join('');
      return rows ? '<div class="settings-section" data-jh-group="' + esc(g.id) + '"><h3><i class="fas ' + (g.icon || 'fa-puzzle-piece') + '"></i> ' + esc(g.title) + '</h3>' + rows + '</div>' : '';
    }).join('') +
      '<div class="settings-section"><h3><i class="fas fa-toolbox"></i> ' + T('أكتر', 'More') + '</h3><div class="setting-item"><div class="setting-info"><h4>' + T('المظهر، النسخة الاحتياطية، التثبيت كتطبيق', 'Appearance, backup & restore, install as an app') + '</h4><p>' + T('تصدير CSV، ابدأ على نضيف، استرجاع البيانات التجريبية', 'CSV export, start clean, restore sample data') + '</p></div><button type="button" class="btn-secondary" id="jh-more"><i class="fas fa-cog"></i> ' + T('افتح', 'Open') + '</button></div></div>';
  }
  function findItem(key) { var hit = null; allGroups().forEach(function (g) { g.items.forEach(function (it) { if (it.key === key) hit = { g: g, it: it }; }); }); return hit; }
  function apply(key, v) {
    var f = findItem(key); if (!f) return;
    if (f.it.type === 'number') { v = v === '' ? '' : +v; if (v !== '' && isNaN(v)) return; if (v !== '' && f.it.min != null && v < f.it.min) v = f.it.min; if (v !== '' && f.it.max != null && v > f.it.max) v = f.it.max; }
    var done = function () {
      if (f.g.kit) Kit.set(key, v); else set(key, v);
      if (f.it.onChange) { try { f.it.onChange(v); } catch (e) { console.error(e); } }
      if (f.it.reload) return setTimeout(function () { location.reload(); }, 150);
      if (key === 'persist' && v) save();
      if (f.it.type === 'toggle' || f.it.type === 'select') renderTools();      // علشان showIf
      applyFab();
    };
    if (f.it.ask && v) return Kit.askNotify().then(function (ok) { if (!ok) { toast(T('الإشعارات مقفولة من المتصفح', 'Notifications are blocked in the browser'), 'error'); renderTools(); return; } done(); });
    done();
  }
  function applyFab() { var h = $('kit-host'), f = h && h.shadowRoot && h.shadowRoot.querySelector('.fab'); if (f) f.style.display = get('fab') === false ? 'none' : ''; }
  defs.fab = false;   // الزرار العايم كان بيغطي المحتوى؛ نفس الإعدادات في Settings ← Smart tools
  function buildTab() {
    var tabs = document.querySelector('#settingsModal .settings-tabs'), panels = document.querySelector('#settingsModal .settings-panels'); if (!tabs || !panels || $('tools-panel')) return;
    var b = document.createElement('button'); b.className = 'tab-btn'; b.type = 'button'; b.dataset.tab = 'tools'; b.id = 'jh-tools-tab'; b.innerHTML = '<i class="fas fa-magic"></i> ' + T('أدوات ذكية', 'Smart tools');
    tabs.appendChild(b);
    var p = document.createElement('div'); p.className = 'settings-panel'; p.id = 'tools-panel'; panels.appendChild(p);
    tabs.addEventListener('click', function (e) {
      var t = e.target.closest('.tab-btn'); if (!t) return;
      var mine = t === b;
      if (mine) { tabs.querySelectorAll('.tab-btn').forEach(function (x) { x.classList.remove('active'); }); panels.querySelectorAll('.settings-panel').forEach(function (x) { x.classList.remove('active'); }); renderTools(); }
      b.classList.toggle('active', mine); p.classList.toggle('active', mine);
    }, true);
    p.addEventListener('change', function (e) { var el = e.target.closest('[data-jh]'); if (!el) return; apply(el.dataset.jh, el.type === 'checkbox' ? el.checked : el.value); });
    p.addEventListener('click', function (e) {
      if (e.target.closest('#jh-more')) { if (typeof window.closeSettingsModal === 'function') window.closeSettingsModal(); return Kit.open(); }
      var a = e.target.closest('[data-jh-act]'); if (!a) return;
      var parts = a.dataset.jhAct.split('|'), g = allGroups().filter(function (x) { return x.id === parts[0]; })[0], it = g && g.items.filter(function (x) { return x.type === 'action' && x.label === parts[1]; })[0];
      if (it && it.run) { try { it.run(); } catch (err) { console.error(err); } }
    });
    renderTools();
  }
  function openTools(groupId) {
    if (typeof window.showSettingsModal === 'function') window.showSettingsModal();
    buildTab(); var b = $('jh-tools-tab'); if (b) b.click();
    if (groupId) setTimeout(function () { var s = document.querySelector('#tools-panel [data-jh-group="' + groupId + '"]'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'start' }); }, 60);
  }

  /* ---------- البيانات التجريبية: تواريخ قريبة من النهارده + لافتة «ابدأ ببياناتك» ---------- */
  function shiftDays(v, n) { var d = parse(v); if (!d) return v; d.setDate(d.getDate() + n); return iso(d) + String(v).slice(10); }
  function freshenDemo() {      // لو لسه على البيانات التجريبية الأصلية (تواريخها 2024): نقرّبها علشان «قدّمت من 5 أيام» تبقى منطقية
    if (!window.JHPlus || JHPlus.restored) return;
    var all = mockJobs.concat(typeof mockInternships !== 'undefined' ? mockInternships : []), max = null;
    all.forEach(function (x) { var d = parse(x.dateApplied); if (d && (!max || d > max)) max = d; });
    if (!max) return; var delta = daysSince(iso(max)) - 2; if (delta <= 0) return;
    all.forEach(function (x) { if (x.dateApplied) x.dateApplied = shiftDays(x.dateApplied, delta); if (x.lastFollowUp) x.lastFollowUp = shiftDays(x.lastFollowUp, delta); });
    if (typeof mockTasks !== 'undefined') mockTasks.forEach(function (t) { if (t.dueDate) t.dueDate = shiftDays(t.dueDate, delta + 9); });
  }
  function demoLeft() { if (!window.JHPlus || !JHPlus.demo) return 0; var d = {}; JHPlus.demo().jobs.forEach(function (j) { d[j.title + '|' + j.company] = 1; }); return mockJobs.filter(function (j) { return d[j.title + '|' + j.company]; }).length; }
  function demoBanner() {
    var page = $('dashboardPage'); if (!page) return;
    var box = $('jh-demo'), show = !get('demoDismissed') && demoLeft() >= 3;
    if (!show) { if (box) box.remove(); return; }
    if (!box) {
      box = document.createElement('div'); box.id = 'jh-demo'; box.dir = T('rtl', 'ltr');
      box.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.a === 'keep') { set('demoDismissed', true); return demoBanner(); }
        if (!window.confirm(T('تمسح الوظائف والتدريبات والشركات والمهام التجريبية وتبدأ ببياناتك؟', 'Remove the sample jobs, internships, companies and tasks and start with your own data?'))) return;
        mockJobs.splice(0); if (typeof mockInternships !== 'undefined') mockInternships.splice(0); if (typeof mockCompanies !== 'undefined') mockCompanies.splice(0); if (typeof mockTasks !== 'undefined') mockTasks.splice(0);
        // والإشعارات التجريبية كمان («Your application at Microsoft…») — وماترجعش تتولّد تاني
        try { localStorage.setItem('samplesOff', '1'); if (typeof notificationSystem !== 'undefined') { notificationSystem.notifications = []; notificationSystem.saveToStorage(); notificationSystem.updateAllUI(); } } catch (err) { console.error(err); }
        set('demoDismissed', true); Kit.set('persist', true, { quiet: true }); touch(); rerender(); demoBanner();
        toast(T('تمام — ضيف أول وظيفة', 'All clear — add your first job'), 'success');
      });
    }
    if (page.firstChild !== box) page.insertBefore(box, page.firstChild);      // دايمًا أول حاجة في الرئيسية
    box.innerHTML = '<span><b>' + T('دي بيانات تجريبية', 'This is sample data') + '</b> — ' + T('علشان تشوف التطبيق شغّال إزاي. لما تبقى جاهز ابدأ ببياناتك.', 'so you can see how everything works. When you’re ready, start with your own.') + '</span><span class="jh-demo-btns"><button type="button" data-a="wipe" class="jh-demo-go">' + T('ابدأ ببياناتي', 'Start with my own data') + '</button><button type="button" data-a="keep">' + T('سيبها', 'Keep the sample') + '</button></span>';
  }
  on('dashboard', demoBanner); on('change', function () { demoBanner(); try { if (typeof currentPage !== 'undefined' && currentPage === 'dashboard' && typeof window.updateDashboardStats === 'function') window.updateDashboardStats(); } catch (e) { console.error(e); } });

  window.JH = {
    T: T, esc: esc, on: on, emit: emit, get: get, set: set,
    jobs: function () { return mockJobs; }, job: job, nextId: nextId,
    today: today, iso: iso, parse: parse, daysSince: daysSince, daysUntil: daysUntil,
    toast: toast, save: save, touch: touch, rerender: rerender,
    settings: { add: function (g) { groups.push(g); g.items.forEach(function (i) { if (i.key && !(i.key in defs)) defs[i.key] = i.default; }); if ($('tools-panel')) renderTools(); }, open: openTools, render: renderTools, groups: function () { return groups; } }
  };
  freshenDemo();
  function boot() { sig = signature(); watchIds(); buildTab(); applyFab(); setTimeout(applyFab, 600); demoBanner(); if (window.JHPlus && JHPlus.paint) JHPlus.paint(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); }); else setTimeout(boot, 0);
})();
