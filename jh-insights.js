/* jh-insights.js — تحليلات حقيقية لصفحة Analytics.
   - بيصحّح الكروت الأربعة (كانت بتعدّ الحالة «Applied» بس وعلى طول الوقت).
   - قسم «#jh-insights» فوق الصفحة: فترة، مراحل التقديم، متوسط أيام أول رد، التقديمات اللي محدش رد عليها،
     أحسن مصدر، تقديمات كل أسبوع (SVG)، أكتر يوم بتقدّم فيه.
   التعريفات (موحّدة في كل القسم):
     اتبعت (sent)   = حالتها applied / interview / offer / rejected، أو ليها تاريخ تقديم وحالتها مش saved.
     ردّوا (replied) = وصلت مقابلة أو عرض (حالي أو في السجل)، أو اترفضت برد منهم (مش رفض «ماحدش رد» اللي بنعلّمه إحنا).
     مقابلة         = حالتها interview/offer أو عدّت على interview في السجل أو ليها ميعاد مقابلة.
     عرض            = حالتها offer أو عدّت على offer في السجل.
   الإعدادات: Settings ← Smart tools ← «Analytics». لازم يتحمّل بعد jh-core.js. */
(function () {
  'use strict';
  if (!window.JH || window.JHInsights || typeof mockJobs === 'undefined') return;
  var JH = window.JH, T = JH.T, esc = JH.esc;
  var $ = function (id) { return document.getElementById(id); };
  var SENT = { applied: 1, interview: 1, offer: 1, rejected: 1 };
  var WD = [T('الأحد', 'Sunday'), T('الاتنين', 'Monday'), T('التلات', 'Tuesday'), T('الأربع', 'Wednesday'), T('الخميس', 'Thursday'), T('الجمعة', 'Friday'), T('السبت', 'Saturday')];

  JH.settings.add({ id: 'insights', title: T('التحليلات', 'Analytics'), icon: 'fa-chart-line', items: [
    { key: 'insShow', type: 'toggle', default: true, label: T('قسم التحليلات فوق صفحة Analytics', 'Insights section on the Analytics page') },
    { key: 'insPeriod', type: 'select', default: '30', label: T('الفترة الافتراضية', 'Default period'), hint: T('الكروت والمراحل والمصادر بتتحسب على الفترة دي', 'Cards, funnel and sources use this period'),
      options: [['7', T('آخر 7 أيام', 'Last 7 days')], ['30', T('آخر 30 يوم', 'Last 30 days')], ['90', T('آخر 90 يوم', 'Last 90 days')], ['all', T('من الأول', 'All time')]] },
    { key: 'ghostDays', type: 'select', default: '21', label: T('اعتبرها «محدش رد» بعد', 'Treat as “no reply” after'),
      options: [['14', T('14 يوم', '14 days')], ['21', T('21 يوم', '21 days')], ['30', T('30 يوم', '30 days')], ['45', T('45 يوم', '45 days')]] },
    { key: 'ghostAuto', type: 'toggle', default: false, label: T('علّمها «مرفوضة» تلقائي', 'Mark them as rejected automatically'),
      hint: T('أي تقديم عدّى عليه المدة دي من غير أي تغيير بيتنقل لـ «مرفوضة» لوحده', 'Any application with no change for that long moves to Rejected by itself'),
      onChange: function (v) {
        if (!v) { if (visible()) render(); return; }
        var n = ghosts().length;
        if (!window.confirm(T('هيتم نقل ' + n + ' تقديم دلوقتي لـ «مرفوضة»، وأي تقديم يعدّي عليه ' + JH.get('ghostDays') + ' يوم بعد كده. تكمل؟', n + ' application(s) will move to Rejected now, and any application with no change for ' + JH.get('ghostDays') + ' days from now on. Continue?'))) { JH.set('ghostAuto', false); return; }
        autoGhost(true); if (visible()) render();
      } }
  ] });

  /* ---------- الحسابات ---------- */
  function hist(j) { return Array.isArray(j.history) ? j.history.filter(function (h) { return h && !h.init; }) : []; }
  function passed(j, s) { return j.status === s || hist(j).some(function (h) { return h.status === s; }); }
  function isSent(j) { return !!SENT[j.status] || (j.status !== 'saved' && !!j.dateApplied); }
  function sentDate(j) {
    var d = JH.parse(j.dateApplied); if (d) return d;
    var h = hist(j).filter(function (x) { return x.status === 'applied'; })[0]; return h ? JH.parse(String(h.at).slice(0, 10)) : null;
  }
  function interviewed(j) { return isSent(j) && (j.status === 'interview' || j.status === 'offer' || passed(j, 'interview') || passed(j, 'offer') || !!j.interviewAt); }
  function offered(j) { return isSent(j) && passed(j, 'offer'); }
  function replied(j) { return isSent(j) && (interviewed(j) || offered(j) || (j.status === 'rejected' && !j.ghosted)); }
  function midnight(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function today0() { return midnight(new Date()); }
  function period() { var p = String(JH.get('insPeriod') || '30'); return p === 'all' || p === '7' || p === '90' ? p : '30'; }
  function inPeriod(j, p) {
    if (p === 'all') return true;
    var d = sentDate(j); if (!d) return false;
    var age = Math.round((today0() - midnight(d)) / 864e5);
    return age >= 0 && age < +p;
  }
  function sentIn(p) { return mockJobs.filter(function (j) { return isSent(j) && inPeriod(j, p); }); }
  function pct(a, b) { return b ? Math.round(a / b * 100) : 0; }
  function lastActivity(j) {
    var ts = [JH.parse(j.dateApplied), JH.parse(j.lastFollowUp), JH.parse(j.ghostCheck)];
    hist(j).forEach(function (h) { ts.push(JH.parse(String(h.at).slice(0, 10))); });
    ts = ts.filter(Boolean); return ts.length ? new Date(Math.max.apply(null, ts)) : null;
  }
  function ghostDays() { var n = +JH.get('ghostDays'); return [14, 21, 30, 45].indexOf(n) >= 0 ? n : 21; }
  function ghosts() {
    var lim = ghostDays();
    return mockJobs.filter(function (j) {
      if (j.status !== 'applied') return false;
      var d = lastActivity(j); if (!d) return false;
      return Math.round((today0() - midnight(d)) / 864e5) >= lim;
    });
  }
  function firstReplyDays(j) {
    var s = sentDate(j); if (!s) return null;
    var h = hist(j).filter(function (x) { return x.status === 'interview' || x.status === 'offer' || (x.status === 'rejected' && !j.ghosted); })[0];
    if (!h) return null; var r = new Date(h.at); if (isNaN(r)) return null;
    var n = Math.round((midnight(r) - midnight(s)) / 864e5); return n >= 0 ? n : null;
  }
  function source(j) {
    if (j.source && String(j.source).trim()) return String(j.source).trim();
    try { if (j.url) return new URL(j.url).hostname.replace(/^www\./, ''); } catch (_) {}
    return T('غير معروف', 'Unknown');
  }
  function weekStartOf(d) { var first = { sat: 6, sun: 0, mon: 1 }[JH.get('weekStart')]; if (first == null) first = 6; var m = midnight(d), back = (m.getDay() - first + 7) % 7; return new Date(m.getFullYear(), m.getMonth(), m.getDate() - back); }
  function weeks(n) {
    var cur = weekStartOf(new Date()), out = [];
    for (var i = n - 1; i >= 0; i--) { var s = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() - 7 * i), e = new Date(s.getFullYear(), s.getMonth(), s.getDate() + 7); out.push({ start: s, count: 0, end: e }); }
    mockJobs.forEach(function (j) { if (!isSent(j)) return; var d = sentDate(j); if (!d) return; out.forEach(function (w) { if (d >= w.start && d < w.end) w.count++; }); });
    return out;
  }
  function stats(p) {
    var list = sentIn(p), r = list.filter(replied).length, i = list.filter(interviewed).length, o = list.filter(offered).length;
    var days = list.map(firstReplyDays).filter(function (x) { return x != null; });
    var by = {}; list.forEach(function (j) { var k = source(j); by[k] = by[k] || { name: k, sent: 0, iv: 0 }; by[k].sent++; if (interviewed(j)) by[k].iv++; });
    var wd = [0, 0, 0, 0, 0, 0, 0], dated = 0; list.forEach(function (j) { var d = sentDate(j); if (d) { wd[d.getDay()]++; dated++; } });
    return {
      sent: list.length, replied: r, interview: i, offer: o,
      replyRate: pct(r, list.length), interviewRate: pct(i, list.length), offerRate: pct(o, list.length),
      avgReply: days.length >= 2 ? Math.round(days.reduce(function (a, b) { return a + b; }, 0) / days.length * 10) / 10 : null, replySamples: days.length,
      sources: Object.keys(by).map(function (k) { by[k].rate = pct(by[k].iv, by[k].sent); return by[k]; }).sort(function (a, b) { return b.sent - a.sent || b.rate - a.rate || a.name.localeCompare(b.name); }),
      weekday: dated >= 3 ? wd.indexOf(Math.max.apply(null, wd)) : null, weekdayCount: Math.max.apply(null, wd), dated: dated,
      active: mockJobs.filter(function (j) { return j.status === 'applied' || j.status === 'interview'; }).length
    };
  }
  function periodName(p) { return { '7': T('آخر 7 أيام', 'last 7 days'), '30': T('آخر 30 يوم', 'last 30 days'), '90': T('آخر 90 يوم', 'last 90 days'), all: T('من الأول', 'all time') }[p]; }

  /* ---------- التعديل على البيانات ---------- */
  function markRejected(j, quiet) {
    if (!j || j.status !== 'applied') return false;
    j.status = 'rejected'; j.ghosted = true;
    if (!window.JHBoard) { if (!Array.isArray(j.history)) j.history = []; j.history.push({ status: 'rejected', at: new Date().toISOString() }); }
    if (!quiet) { JH.touch(); JH.toast(T('اتعلّمت «مرفوضة — محدش رد»', 'Marked as rejected (no reply)'), 'success'); }
    return true;
  }
  function stillWaiting(j) { if (!j) return; j.ghostCheck = JH.today(); JH.touch(); JH.toast(T('تمام، هنستنى ' + ghostDays() + ' يوم كمان', 'OK — checking again in ' + ghostDays() + ' days'), 'info'); }
  function autoGhost(force) {
    if (!force && !JH.get('ghostAuto')) return 0;
    var n = 0; ghosts().forEach(function (j) { if (markRejected(j, true)) n++; });
    if (n) { JH.touch(); JH.toast(T(n + ' تقديم اتنقل لـ «مرفوضة» (محدش رد)', n + ' application(s) moved to Rejected (no reply)'), 'info'); }
    return n;
  }

  /* ---------- الكروت الأربعة ---------- */
  function fixCards(s, p) {
    var page = $('analyticsPage'); if (!page) return;
    var set = function (sel, val, sub) { var v = page.querySelector('.metric-value.' + sel); if (!v) return; v.textContent = val; var c = v.closest('.metric-card'), st = c && c.querySelector('.metric-subtitle'); if (st && sub) st.textContent = sub; };
    var pn = periodName(p);
    set('success', s.offerRate + '%', T('عروض ÷ تقديمات (' + pn + ')', 'Offers ÷ applications sent (' + pn + ')'));
    set('primary', s.interviewRate + '%', T('مقابلات ÷ تقديمات (' + pn + ')', 'Interviews ÷ applications sent (' + pn + ')'));
    set('purple', String(s.sent), T('اتبعتت (' + pn + ')', 'Sent (' + pn + ')'));
    set('warning', String(s.active), T('قدّمت + مقابلة دلوقتي', 'Applied + interviewing now'));
    var h = page.querySelector('.metric-value.success'), c = h && h.closest('.metric-card'), h3 = c && c.querySelector('h3'); if (h3) h3.textContent = T('نسبة العروض', 'Offer rate');
  }

  /* ---------- القسم ---------- */
  function spark(ws) {
    var W = 280, H = 70, P = 8, max = Math.max(1, Math.max.apply(null, ws.map(function (w) { return w.count; })));
    var pts = ws.map(function (w, i) { return [P + i * (W - 2 * P) / (ws.length - 1), H - P - (w.count / max) * (H - 2 * P)]; });
    var line = pts.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' ');
    return '<svg class="jhi-spark" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" role="img" aria-label="' + esc(T('تقديمات كل أسبوع', 'Applications per week') + ': ' + ws.map(function (w) { return w.count; }).join(', ')) + '">' +
      '<polyline points="' + P + ',' + (H - P) + ' ' + line + ' ' + (W - P) + ',' + (H - P) + '" class="jhi-area"/>' +
      '<polyline points="' + line + '" class="jhi-line"/>' +
      pts.map(function (p, i) { return '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3" class="jhi-dot"><title>' + esc(JH.iso(ws[i].start) + ': ' + ws[i].count) + '</title></circle>'; }).join('') + '</svg>';
  }
  function bar(label, n, of, cls) {
    var w = of ? Math.max(n ? 4 : 0, Math.round(n / of * 100)) : 0;
    return '<div class="jhi-row ' + cls + '"><span class="jhi-lbl">' + esc(label) + '</span><span class="jhi-track"><span class="jhi-fill" style="width:' + w + '%"></span></span><b class="jhi-num">' + n + (of ? ' <small>' + pct(n, of) + '%</small>' : '') + '</b></div>';
  }
  var busy = false;
  function render() {
    var page = $('analyticsPage'); if (!page || busy) return;
    busy = true; try { autoGhost(false); } finally { busy = false; }
    var p = period(), s = stats(p);
    fixCards(s, p);
    var box = $('jh-insights');
    if (JH.get('insShow') === false) { if (box) box.remove(); return; }
    if (!box) {
      box = document.createElement('section'); box.id = 'jh-insights'; box.className = 'jhi'; box.dir = T('ar', 'en') === 'ar' ? 'rtl' : 'ltr';
      var grid = page.querySelector('.metrics-grid'); if (grid) grid.parentNode.insertBefore(box, grid); else page.insertBefore(box, page.firstChild);
      box.addEventListener('change', function (e) { if (e.target && e.target.id === 'jhi-period') JH.set('insPeriod', e.target.value); });
      box.addEventListener('click', function (e) {
        var b = e.target.closest && e.target.closest('button[data-a]'); if (!b) return;
        var j = JH.job(b.getAttribute('data-id'));
        if (b.getAttribute('data-a') === 'rej') markRejected(j); else if (b.getAttribute('data-a') === 'wait') stillWaiting(j); else if (b.getAttribute('data-a') === 'open' && j && typeof window.openJobDetails === 'function') window.openJobDetails(j.id);
        render();
      });
    }
    var gh = ghosts(), ws = weeks(8);
    var opts = [['7', T('آخر 7 أيام', 'Last 7 days')], ['30', T('آخر 30 يوم', 'Last 30 days')], ['90', T('آخر 90 يوم', 'Last 90 days')], ['all', T('من الأول', 'All time')]];
    box.innerHTML =
      '<div class="jhi-head"><h3><i class="fas fa-chart-line"></i> ' + T('تحليلات التقديم', 'Application insights') + '</h3>' +
        '<label class="jhi-per"><span>' + T('الفترة', 'Period') + '</span><select id="jhi-period">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === p ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label></div>' +
      '<div class="jhi-grid">' +
        '<div class="jhi-card jhi-funnel"><h4>' + T('مراحل التقديم', 'Funnel') + '</h4>' +
          (s.sent ? bar(T('اتبعتت', 'Sent'), s.sent, s.sent, 's') + bar(T('ردّوا', 'Replied'), s.replied, s.sent, 'r') + bar(T('مقابلة', 'Interview'), s.interview, s.sent, 'i') + bar(T('عرض', 'Offer'), s.offer, s.sent, 'o')
            : '<p class="jhi-none">' + T('مفيش تقديمات في الفترة دي', 'No applications sent in this period') + '</p>') +
          '<p class="jhi-note">' + (s.avgReply != null ? T('متوسط أول رد: ', 'Average time to first reply: ') + '<b>' + s.avgReply + '</b> ' + T('يوم', 'days') + ' <small>(' + s.replySamples + ')</small>'
            : T('متوسط أول رد: لسه البيانات مش كفاية', 'Average time to first reply: not enough data yet') + ' <small>(' + s.replySamples + '/2)</small>') + '</p></div>' +
        '<div class="jhi-card"><h4>' + T('تقديمات كل أسبوع', 'Applications per week') + ' <small>' + T('آخر 8 أسابيع', 'last 8 weeks') + '</small></h4>' + spark(ws) +
          '<div class="jhi-weeks">' + ws.map(function (w) { return '<span title="' + esc(JH.iso(w.start)) + '">' + w.count + '</span>'; }).join('') + '</div>' +
          '<p class="jhi-note">' + (s.weekday != null ? T('أكتر يوم بتقدّم فيه: ', 'You apply most on ') + '<b>' + esc(WD[s.weekday]) + '</b> <small>(' + s.weekdayCount + ')</small>' : T('أكتر يوم بتقدّم فيه: محتاج 3 تقديمات بتواريخ على الأقل', 'Busiest weekday: needs at least 3 dated applications')) + '</p></div>' +
        '<div class="jhi-card jhi-src"><h4>' + T('المصادر', 'Sources') + '</h4>' +
          (s.sources.length ? '<table><thead><tr><th>' + T('المصدر', 'Source') + '</th><th>' + T('اتبعت', 'Sent') + '</th><th>' + T('نسبة المقابلات', 'Interview rate') + '</th></tr></thead><tbody>' +
            s.sources.slice(0, 8).map(function (x, i) { return '<tr' + (i === 0 && s.sources.length > 1 ? ' class="top"' : '') + '><td>' + esc(x.name) + '</td><td>' + x.sent + '</td><td>' + x.rate + '%</td></tr>'; }).join('') + '</tbody></table>'
            : '<p class="jhi-none">' + T('مفيش بيانات', 'No data') + '</p>') + '</div>' +
        '<div class="jhi-card jhi-ghost"><h4>' + T('محدش رد', 'No reply') + ' <small>' + T(ghostDays() + '+ يوم من غير تغيير', ghostDays() + '+ days with no change') + '</small></h4>' +
          (gh.length ? '<ul>' + gh.slice(0, 12).map(function (j) {
            var d = lastActivity(j), n = d ? Math.round((today0() - midnight(d)) / 864e5) : '';
            return '<li data-id="' + esc(j.id) + '"><button type="button" class="jhi-link" data-a="open" data-id="' + esc(j.id) + '">' + esc(j.title || '') + ' <small>— ' + esc(j.company || '') + '</small></button><span class="jhi-age">' + n + T(' يوم', 'd') + '</span>' +
              '<span class="jhi-acts"><button type="button" class="btn-secondary" data-a="rej" data-id="' + esc(j.id) + '">' + T('علّمها مرفوضة', 'Mark rejected') + '</button><button type="button" class="btn-secondary" data-a="wait" data-id="' + esc(j.id) + '">' + T('لسه مستني', 'Still waiting') + '</button></span></li>';
          }).join('') + '</ul>' + (gh.length > 12 ? '<p class="jhi-note">+' + (gh.length - 12) + '</p>' : '')
            : '<p class="jhi-none">' + T('مفيش تقديمات متعلّقة 👍', 'Nothing waiting too long 👍') + '</p>') +
          (JH.get('ghostAuto') ? '<p class="jhi-note"><i class="fas fa-robot"></i> ' + T('التعليم التلقائي شغّال', 'Auto-marking is on') + '</p>' : '') + '</div>' +
      '</div>';
  }
  function visible() { var pg = $('analyticsPage'); return pg && pg.style.display !== 'none' && (typeof currentPage === 'undefined' || currentPage === 'analytics'); }

  JH.on('page:analytics', render);
  JH.on('change', function () { if (visible()) render(); });
  JH.on('setting', function (e) { if (e && /^(insShow|insPeriod|ghostDays|weekStart)$/.test(e.key) && visible()) render(); });
  function boot() { setTimeout(function () { autoGhost(false); }, 400); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.JHInsights = { stats: stats, ghosts: ghosts, weeks: weeks, render: render, autoGhost: autoGhost, isSent: isSent, replied: replied, interviewed: interviewed, offered: offered, source: source };
})();
