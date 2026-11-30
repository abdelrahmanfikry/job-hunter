/* jh-home.js — الرئيسية بشكل جديد:
   1) «النهارده» (#jh-today): قايمة واحدة مرتّبة بالأولوية لكل حاجة محتاجة تتعمل (متابعات، مقابلات، آخر ميعاد،
      عروض محتاجة رد، هدف الأسبوع، تقديمات محدش رد عليها) — من بيانات الإضافات نفسها، مش حسابات جديدة.
   2) شريط المراحل (#jh-ribbon): العدد في كل مرحلة بلونها، والضغط على مرحلة يفتح الوظايف متفلترة بيها.
   3) ترتيب الرئيسية بـ CSS order على العناصر الموجودة (من غير ما نحرّكها في الـDOM، علشان الإضافات
      اللي بتعيد إدخال كروتها جنب .stats-grid ماتتخانقش مع الترتيب). */
(function () {
  'use strict';
  if (!window.JH || window.JHHome) return;
  var T = JH.T, esc = JH.esc, $ = function (id) { return document.getElementById(id); };
  var AR = T('ar', 'en') === 'ar', DIR = AR ? 'rtl' : 'ltr';
  var STAGES = [
    { id: 'saved', name: T('محفوظة', 'Saved') },
    { id: 'applied', name: T('اتقدّمت', 'Applied') },
    { id: 'interview', name: T('مقابلة', 'Interview') },
    { id: 'offer', name: T('عرض', 'Offer') },
    { id: 'rejected', name: T('مرفوضة', 'Rejected') }
  ];
  var BLOCKS = [
    { key: 'homeToday', label: T('«النهارده» — اللي محتاج يتعمل', '“Today” — what needs doing'), def: true },
    { key: 'homeRibbon', label: T('شريط المراحل', 'Pipeline bar'), def: true },
    { key: 'homeStats', label: T('كروت الأرقام', 'Number cards'), def: true },
    { key: 'homeUpcoming', label: T('المواعيد الجاية وهدف الأسبوع', 'Upcoming dates & weekly goal'), def: true },
    { key: 'homeOffers', label: T('شريط العروض والمقابلات', 'Offers & interviews strip'), def: true },
    { key: 'homeQuick', label: T('إضافة سريعة', 'Quick add'), def: true },
    { key: 'homeTimeline', label: T('آخر الأحداث', 'Recent timeline'), def: true },
    { key: 'homeActions', label: T('إجراءات سريعة', 'Quick actions'), def: true }
  ];

  JH.settings.add({ id: 'home', title: T('الرئيسية', 'Dashboard'), icon: 'fa-home', items: [
    { key: 'homeOrder', type: 'select', default: 'focus', label: T('ترتيب الرئيسية', 'Dashboard layout'),
      hint: T('«تركيز»: اللي محتاج يتعمل الأول · «زي الأول»: الترتيب القديم · «مختصر»: النهارده والمراحل والأرقام بس', '“Focus”: what needs doing first · “Classic”: the original order · “Compact”: Today, pipeline and numbers only'),
      options: [['focus', T('تركيز', 'Focus')], ['classic', T('زي الأول', 'Classic')], ['compact', T('مختصر', 'Compact')]] },
    { key: 'homeTodayMax', type: 'select', default: '6', label: T('عدد بنود «النهارده» الظاهرة', 'Items shown in “Today”'), options: [['4', '4'], ['6', '6'], ['10', '10']] }
  ].concat(BLOCKS.map(function (b) { return { key: b.key, type: 'toggle', default: b.def, label: b.label }; })) });

  var on = function (k) { return JH.get(k) !== false; };
  function jobs() { return JH.jobs() || []; }

  /* ---------- أدوات تاريخ ---------- */
  function dayWord(d) {   // d = Date
    var n = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(new Date().toDateString())) / 864e5);
    if (n === 0) return T('النهارده', 'today');
    if (n === 1) return T('بكره', 'tomorrow');
    if (n > 1 && n < 7) return T('يوم ', '') + d.toLocaleDateString(AR ? 'ar-EG' : 'en-US', { weekday: 'long' });
    return d.toLocaleDateString(AR ? 'ar-EG' : 'en-US', { day: 'numeric', month: 'short' });
  }
  function hhmm(d) { return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); }
  function days(n) { return AR ? (n === 1 ? 'يوم' : n === 2 ? 'يومين' : n + ' أيام') : (n === 1 ? '1 day' : n + ' days'); }

  /* ---------- بنود «النهارده» ---------- */
  function items() {
    var out = [], seen = {};
    function add(it) { out.push(it); if (it.job) seen[it.kind + ':' + it.job.id] = 1; }
    // مقابلات وآخر مواعيد (jh-remind)
    var up = (window.JHRemind && JHRemind.upcoming) ? JHRemind.upcoming(7) : [];
    up.forEach(function (u) {
      var j = u.job, at = u.at, soonH = (at - new Date()) / 36e5;
      if (u.kind === 'interview') add({ kind: 'interview', job: j, p: soonH <= 36 ? 0 : 3,
        text: T('مقابلة مع ' + j.company + ' — ' + dayWord(at) + ' ' + hhmm(at), 'Interview with ' + j.company + ' — ' + dayWord(at) + ' at ' + hhmm(at)),
        sub: j.title, act: ['prep', T('حضّر', 'Prepare')] });
      else { var dl = JH.daysUntil(j.deadline); add({ kind: 'deadline', job: j, p: dl <= 2 ? 1 : 4,
        text: T('قدّم على ' + j.title + ' في ' + j.company + ' — ' + (dl === 0 ? 'آخر يوم النهارده' : 'فاضل ' + days(dl)), 'Apply to ' + j.title + ' at ' + j.company + ' — ' + (dl === 0 ? 'last day today' : days(dl) + ' left')),
        act: ['open', T('افتح', 'Open')] }); }
    });
    // عروض محتاجة رد (jh-prep: job.offer.decide)
    jobs().forEach(function (j) {
      if (j.status !== 'offer' || !j.offer || !j.offer.decide) return;
      var dl = JH.daysUntil(j.offer.decide); if (dl == null || dl > 14) return;
      add({ kind: 'offer', job: j, p: dl <= 3 ? 0.5 : 3.5,
        text: dl < 0 ? T('ميعاد الرد على عرض ' + j.company + ' عدّى', 'The reply date for ' + j.company + '’s offer has passed') : T('قرّر في عرض ' + j.company + ' — ' + (dl === 0 ? 'النهارده آخر يوم' : 'فاضل ' + days(dl)), 'Decide on ' + j.company + '’s offer — ' + (dl === 0 ? 'due today' : days(dl) + ' left')),
        sub: j.title, act: ['offers', T('قارن العروض', 'Compare offers')] });
    });
    // متابعات (jh-plus)
    var due = (window.JHPlus && JHPlus.due) ? JHPlus.due() : [];
    due.forEach(function (j) {
      var last = j.lastFollowUp || j.dateApplied, ds = JH.daysSince(last) || 0;
      add({ kind: 'follow', job: j, p: 2,
        text: T('تابع مع ' + j.company + ' — ' + (j.lastFollowUp ? 'آخر متابعة من ' : 'قدّمت من ') + days(ds), 'Follow up with ' + j.company + ' — ' + (j.lastFollowUp ? 'last follow-up ' : 'applied ') + days(ds) + ' ago'),
        sub: j.title, act: ['follow', T('اكتب متابعة', 'Follow up')], more: [['done', T('تابعت ✓', 'Done ✓')], ['snooze', T('بعد 3 أيام', 'In 3 days')]] });
    });
    // محدش رد (jh-insights) — من غير تكرار مع المتابعات
    var gh = (window.JHInsights && JHInsights.ghosts) ? JHInsights.ghosts() : [];
    gh.filter(function (j) { return !seen['follow:' + j.id]; }).slice(0, 3).forEach(function (j) {
      var ds = JH.daysSince(j.lastFollowUp || j.dateApplied) || 0;
      add({ kind: 'ghost', job: j, p: 5, text: T('مفيش رد من ' + j.company + ' بقاله ' + days(ds), 'No reply from ' + j.company + ' for ' + days(ds)), sub: j.title, act: ['open', T('افتح', 'Open')] });
    });
    // هدف الأسبوع (jh-remind)
    var wk = (window.JHRemind && JHRemind.week) ? JHRemind.week() : null;
    if (wk && wk.goal > 0) {
      if (!wk.met) { var left = wk.goal - wk.count;
        add({ kind: 'goal', p: wk.daysLeft <= 2 ? 1.5 : 6, text: T('قدّم على ' + left + ' وظيفة كمان علشان هدف الأسبوع — فاضل ' + days(wk.daysLeft), 'Apply to ' + left + ' more job' + (left === 1 ? '' : 's') + ' to hit this week’s goal — ' + days(wk.daysLeft) + ' left'),
          sub: T(wk.count + ' من ' + wk.goal + ' الأسبوع ده', wk.count + ' of ' + wk.goal + ' this week'), act: ['search', T('دوّر على وظايف', 'Find jobs')] }); }
    }
    return out.sort(function (a, b) { return a.p - b.p; });
  }

  function row(it, i) {
    var st = it.job ? it.job.status : 'goal';
    var more = (it.more || []).filter(function (m) { return canDo(m[0], it); });
    return '<li class="jh-t-row" data-i="' + i + '" data-kind="' + it.kind + '">' +
      '<span class="jh-t-dot st-' + esc(st) + '" aria-hidden="true"></span>' +
      '<div class="jh-t-txt"><p>' + esc(it.text) + '</p>' + (it.sub ? '<small>' + esc(it.sub) + '</small>' : '') + '</div>' +
      '<div class="jh-t-acts">' + more.map(function (m) { return '<button type="button" class="jh-t-sec" data-a="' + m[0] + '">' + esc(m[1]) + '</button>'; }).join('') +
      '<button type="button" class="jh-t-main" data-a="' + it.act[0] + '">' + esc(it.act[1]) + '</button></div></li>';
  }
  function plusBtn(kind, id) { var p = $('jh-plus'); return p && p.querySelector('[data-' + kind + '="' + String(id).replace(/"/g, '') + '"]'); }
  function canDo(a, it) { return a === 'done' || a === 'snooze' ? !!(it.job && (a === 'done' || plusBtn('snooze', it.job.id))) : true; }

  var current = [], expanded = false;
  function paintToday() {
    var page = $('dashboardPage'); if (!page) return;
    var box = $('jh-today');
    if (!box) {
      box = document.createElement('section'); box.id = 'jh-today'; box.dir = DIR; box.setAttribute('aria-labelledby', 'jh-today-h');
      var demo = $('jh-demo'); page.insertBefore(box, demo ? demo.nextSibling : page.firstChild);
      box.addEventListener('click', onTodayClick);
    }
    current = items();
    var max = +JH.get('homeTodayMax') || 6, shown = expanded ? current : current.slice(0, max);
    var dateTxt = new Date().toLocaleDateString(AR ? 'ar-EG' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' });
    var head = '<header><div><h2 id="jh-today-h">' + T('النهارده', 'Today') + '</h2><span class="jh-t-date">' + esc(dateTxt) + '</span></div>' +
      (current.length ? '<span class="jh-t-count">' + T(current.length + ' حاجة محتاجة تتعمل', current.length + (current.length === 1 ? ' thing to do' : ' things to do')) + '</span>' : '') + '</header>';
    if (!current.length) {
      box.innerHTML = head + '<div class="jh-t-empty"><p><b>' + T('مفيش حاجة متأخرة عليك.', 'You’re all caught up.') + '</b> ' +
        T('أحسن خطوة دلوقتي: ضيف وظيفة جديدة أو دوّر على فرص.', 'Best next step: add a job or look for new openings.') + '</p>' +
        '<div class="jh-t-acts"><button type="button" class="jh-t-sec" data-a="search">' + T('دوّر على وظايف', 'Find jobs') + '</button>' +
        '<button type="button" class="jh-t-main" data-a="add">' + T('ضيف وظيفة', 'Add a job') + '</button></div></div>';
      return;
    }
    box.innerHTML = head + '<ul class="jh-t-list">' + shown.map(function (it) { return row(it, current.indexOf(it)); }).join('') + '</ul>' +
      (current.length > max ? '<button type="button" class="jh-t-all" data-a="all">' + (expanded ? T('اعرض أقل', 'Show less') : T('اعرض الكل (' + current.length + ')', 'Show all (' + current.length + ')')) + '</button>' : '');
  }
  function openJob(j, tab) {
    if (!j || typeof window.openJobDetails !== 'function') return;
    window.openJobDetails(j.id);
    if (tab && window.JHTabs && JHTabs.select) setTimeout(function () { try { JHTabs.select(tab); } catch (_) {} }, 30);
  }
  function onTodayClick(e) {
    var b = e.target.closest('button[data-a]'); if (!b) return;
    var a = b.dataset.a, li = b.closest('.jh-t-row'), it = li ? current[+li.dataset.i] : null, j = it && it.job;
    if (a === 'all') { expanded = !expanded; paintToday(); return; }
    if (a === 'add') { if (typeof window.openAddJobModal === 'function') window.openAddJobModal(); else { var ab = $('addButton'); if (ab) ab.click(); } return; }
    if (a === 'search') { if (typeof window.loadPage === 'function') window.loadPage('search'); return; }
    if (a === 'open') return openJob(j);
    if (a === 'prep') return openJob(j, 'prep');
    if (a === 'follow') return openJob(j, 'dates');
    if (a === 'offers') { if (window.JHPrep && JHPrep.open) JHPrep.open(); else openJob(j); return; }
    if (a === 'done' && j) {   // نفس زرار «تابعت ✓» بتاع jh-plus علشان نفس السلوك والرسالة
      var d = plusBtn('done', j.id); if (d) d.click(); else { j.lastFollowUp = JH.today(); JH.touch(); }
      setTimeout(refresh, 0); return;
    }
    if (a === 'snooze' && j) { var s = plusBtn('snooze', j.id); if (s) s.click(); setTimeout(refresh, 0); }
  }

  /* ---------- شريط المراحل ---------- */
  function counts() { var c = { saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 }; jobs().forEach(function (j) { if (c[j.status] != null) c[j.status]++; }); return c; }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function paintRibbon() {
    var page = $('dashboardPage'); if (!page) return;
    var box = $('jh-ribbon');
    if (!box) {
      box = document.createElement('section'); box.id = 'jh-ribbon'; box.dir = DIR; box.setAttribute('aria-labelledby', 'jh-ribbon-h');
      var after = $('jh-today') || $('jh-demo'); page.insertBefore(box, after ? after.nextSibling : page.firstChild);
      box.addEventListener('click', function (e) { var s = e.target.closest('[data-st]'); if (s) filterTo(s.dataset.st); });
    }
    var c = counts(), total = jobs().length, sent = c.applied + c.interview + c.offer + c.rejected, reached = c.interview + c.offer;
    var bar = STAGES.map(function (s) {
      var n = c[s.id], w = total ? Math.max(n ? 7 : 0, n / total * 100) : 20;
      return '<button type="button" class="jh-r-seg st-' + s.id + (n ? '' : ' zero') + '" data-st="' + s.id + '" style="flex-grow:' + (n ? w.toFixed(1) : 0) + '" ' +
        'aria-label="' + esc(s.name + ': ' + n + ' — ' + T('اعرضها', 'show them')) + '" title="' + esc(s.name + ': ' + n) + '"><b>' + n + '</b></button>';
    }).join('');
    var legend = STAGES.map(function (s) { return '<button type="button" class="jh-r-key" data-st="' + s.id + '"><i class="st-' + s.id + '"></i>' + esc(s.name) + ' <b>' + c[s.id] + '</b></button>'; }).join('');
    var conv = sent ? '<p class="jh-r-conv">' +
      T(pct(c.interview + c.offer + c.rejected, sent) + '% من اللي اتبعتوا اترد عليهم', pct(c.interview + c.offer + c.rejected, sent) + '% of sent applications got a reply') + '<span>·</span>' +
      T(pct(reached, sent) + '% وصلوا لمقابلة', pct(reached, sent) + '% reached an interview') + '<span>·</span>' +
      T(pct(c.offer, reached) + '% من المقابلات بقت عرض', pct(c.offer, reached) + '% of interviews became an offer') + '</p>'
      : '<p class="jh-r-conv">' + T('لما تقدّم على وظايف هتظهر هنا نسب الرد والمقابلات.', 'Reply and interview rates show up here once you apply.') + '</p>';
    box.innerHTML = '<header><h2 id="jh-ribbon-h">' + T('المراحل', 'Pipeline') + '</h2><span>' + T(total + ' وظيفة', total + ' job' + (total === 1 ? '' : 's')) + '</span></header>' +
      '<div class="jh-r-bar' + (total ? '' : ' empty') + '">' + bar + '</div><div class="jh-r-legend">' + legend + '</div>' + conv;
  }
  function filterTo(st) {
    if (typeof window.loadPage === 'function') window.loadPage('jobs');
    setTimeout(function () {
      var sel = $('statusFilter'), q = $('jobSearchInput');
      if (sel) { sel.value = st; if (q) q.value = ''; if (typeof window.filterJobs === 'function') window.filterJobs(); sel.dispatchEvent(new Event('change', { bubbles: true })); }
    }, 0);
  }

  /* ---------- الترتيب والإظهار ---------- */
  var ORDER = {   // اسم البلوك → ترتيبه في وضع «تركيز»
    focus: { demo: 0, today: 1, ribbon: 2, stats: 3, upcoming: 4, offers: 5, quick: 6, plus: 7, content: 8, pipeline: 9, other: 10 }
  };
  function tagOf(el) {
    if (el.id === 'jh-demo') return 'demo';
    if (el.id === 'jh-today') return 'today';
    if (el.id === 'jh-ribbon') return 'ribbon';
    if (el.id === 'jh-plus') return 'plus';
    if (el.id === 'jh-remind-dash') return 'upcoming';
    if (el.id === 'jh-outreach-quick') return 'quick';
    if (el.id === 'jh-prep-dash') return 'offers';
    if (el.classList.contains('stats-grid')) return 'stats';
    if (el.classList.contains('content-grid')) return 'content';
    if (el.classList.contains('pipeline-section')) return 'pipeline';
    return 'other';
  }
  function setAttr(el, k, v) { if (v == null) { if (el.hasAttribute(k)) el.removeAttribute(k); } else if (el.getAttribute(k) !== v) el.setAttribute(k, v); }
  function layout() {
    var page = $('dashboardPage'); if (!page) return;
    var mode = JH.get('homeOrder') || 'focus';
    setAttr(page, 'data-home', mode);
    var hide = {
      today: !on('homeToday'), ribbon: !on('homeRibbon'), stats: !on('homeStats'), upcoming: !on('homeUpcoming'),
      offers: !on('homeOffers'), quick: !on('homeQuick'),
      // الدواير القديمة بتتشال لما الشريط شغّال (الشريط بديلها)، وبترجع في «زي الأول» أو لو الشريط مقفول
      pipeline: on('homeRibbon') && mode !== 'classic'
    };
    if (mode === 'compact') ['upcoming', 'offers', 'quick', 'content', 'pipeline', 'plus'].forEach(function (k) { hide[k] = true; });
    [].forEach.call(page.children, function (el) {
      var t = tagOf(el);
      setAttr(el, 'data-hb', t);
      setAttr(el, 'data-hb-off', hide[t] ? '1' : null);
    });
    var content = page.querySelector('.content-grid');
    if (content && mode !== 'compact') {
      var tl = content.querySelector('.timeline-section'), qa = content.querySelector('.quick-actions');
      if (tl) setAttr(tl, 'data-hb-off', on('homeTimeline') ? null : '1');
      if (qa) setAttr(qa, 'data-hb-off', on('homeActions') ? null : '1');
      var n = (on('homeTimeline') ? 1 : 0) + (on('homeActions') ? 1 : 0);
      setAttr(content, 'data-hb-off', n ? null : '1');
      setAttr(content, 'data-cols', String(n));
    }
    // المتابعات جوه #jh-plus بقت جزء من «النهارده» — نخفيها هناك (بتفضل موجودة علشان زراير تابعت/أجّل)
    setAttr(page, 'data-today', on('homeToday') && mode !== 'classic' ? '1' : null);
  }

  /* ---------- إعادة الرسم ---------- */
  var tmr = null;
  function refresh() {
    clearTimeout(tmr); tmr = null;
    var page = $('dashboardPage'); if (!page) return;
    if (on('homeToday')) paintToday(); else { var t = $('jh-today'); if (t) t.innerHTML = ''; }
    if (on('homeRibbon')) paintRibbon();
    layout();
  }
  function soon() { if (!tmr) tmr = setTimeout(refresh, 80); }
  JH.on('dashboard', soon); JH.on('page:dashboard', soon); JH.on('change', soon);
  JH.on('setting', function (s) { if (s && /^(home|followDays|weeklyGoal|ghostDays|weekStart)/.test(s.key)) { if (s.key === 'homeTodayMax') expanded = false; soon(); } });
  function watch() {
    var page = $('dashboardPage'); if (!page || watch.on) return; watch.on = true;
    // بنراقب الأبناء المباشرين بس (إضافة/شيل كارت) — تغيير محتوى «النهارده» نفسه مش بيعمل لوب
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (m.type === 'childList') { soon(); return; } }
    }).observe(page, { childList: true });
  }
  function boot() { watch(); refresh(); setTimeout(refresh, 400); setInterval(function () { var p = $('dashboardPage'); if (p && p.offsetParent !== null) refresh(); }, 60000); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); }); else setTimeout(boot, 0);

  window.JHHome = { items: items, refresh: refresh, layout: layout, counts: counts, filterTo: filterTo };
})();
