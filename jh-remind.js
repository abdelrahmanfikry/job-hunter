/* jh-remind.js — مواعيد المقابلات وآخر ميعاد للتقديم، تذكيرات (جوه التطبيق + إشعار المتصفح)، وهدف أسبوعي للتقديمات.
   بيتحمّل بعد jh-core.js. كل حاجة هنا ليها مفتاح في Settings ← Smart tools ← «Dates & reminders». */
(function () {
  'use strict';
  if (!window.JH || window.JHRemind || typeof mockJobs === 'undefined') return;
  var T = JH.T, esc = JH.esc, G = JH.get;
  var AR = T('1', '0') === '1', SENT = 'job-hunter:remind:sent', HOUR = 36e5, DAY = 864e5;
  var $ = function (id) { return document.getElementById(id); };
  var pad = function (n) { return String(n).padStart(2, '0'); };
  var plain = function (s) { return String(s == null ? '' : s).replace(/[<>]/g, ''); };

  /* ---------- وقت وتواريخ (كله بالتوقيت المحلي) ---------- */
  function parseDT(s) { var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null; }
  function parseD(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; }
  function isoD(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function midnight(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function dayDiff(d, from) { return Math.round((midnight(d) - midnight(from || new Date())) / DAY); }
  var WD = AR ? ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'] : ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var WDS = AR ? ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function dayLabel(d) {
    var n = dayDiff(d);
    if (n === 0) return T('النهارده', 'Today'); if (n === 1) return T('بكرة', 'Tomorrow');
    return AR ? WD[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1) : WDS[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()];
  }
  function hm(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function inDays(n) { return n === 0 ? T('النهارده', 'today') : n === 1 ? T('بكرة', 'tomorrow') : T('بعد ' + n + ' يوم', 'in ' + n + ' days'); }

  /* ---------- الإعدادات ---------- */
  var goalOn = function (g) { return +g('weeklyGoal') > 0; };
  var nudgeOn = function (g) { return +g('weeklyGoal') > 0 && !!g('goalNudge'); };
  JH.settings.add({ id: 'remind', title: T('المواعيد والتذكيرات', 'Dates & reminders'), icon: 'fa-bell', items: [
    { key: 'interviewLead', type: 'select', default: '2', label: T('ذكّرني قبل المقابلة بـ', 'Remind me before an interview'), hint: T('ميعاد المقابلة بيتحدد من تفاصيل الوظيفة', 'Set the interview time from a job’s details'),
      options: [['0', T('إيقاف', 'Off')], ['1', T('ساعة', '1 hour')], ['2', T('ساعتين', '2 hours')], ['3', T('3 ساعات', '3 hours')], ['24', T('يوم', '1 day')]], onChange: function () { tick(); } },
    { key: 'deadlineLead', type: 'select', default: '2', label: T('نبّهني قبل آخر ميعاد للتقديم بـ', 'Warn me before an application deadline'), hint: T('للوظايف اللي لسه ماقدّمتش عليها (Saved) — مرة في اليوم', 'For jobs you haven’t applied to yet (Saved) — once a day'),
      options: [['0', T('إيقاف', 'Off')], ['1', T('يوم', '1 day')], ['2', T('يومين', '2 days')], ['3', T('3 أيام', '3 days')], ['7', T('أسبوع', '1 week')]], onChange: function () { tick(); } },
    { key: 'remindBrowser', type: 'toggle', default: false, ask: true, label: T('إشعار على الجهاز كمان', 'Also send a device notification'), hint: T('بيشتغل والموقع مفتوح (حتى لو في تبويب تاني) — محتاج إذن المتصفح', 'Works while the site is open (even in another tab) — needs browser permission') },
    { key: 'upcomingCard', type: 'toggle', default: true, label: T('كارت «المواعيد الجاية» في الرئيسية', '“Upcoming” card on the dashboard'), hint: T('المقابلات ومواعيد التقديم خلال 14 يوم', 'Interviews and deadlines in the next 14 days'), onChange: function () { paint(); } },
    { key: 'calendarSync', type: 'toggle', default: true, label: T('حط المقابلات في تقويم التطبيق', 'Put interviews on the app calendar'), onChange: function () { syncAll(true); } },
    { key: 'weeklyGoal', type: 'number', default: 5, min: 0, max: 50, label: T('هدف التقديمات في الأسبوع', 'Weekly application goal'), hint: T('0 = من غير هدف', '0 = no goal'), onChange: function () { paint(); JH.settings.render(); } },
    { key: 'weekStart', type: 'select', default: 'sat', label: T('الأسبوع بيبدأ يوم', 'Week starts on'), options: [['sat', WD[6]], ['sun', WD[0]], ['mon', WD[1]]], showIf: goalOn, onChange: function () { paint(); } },
    { key: 'goalNudge', type: 'toggle', default: false, label: T('نبّهني لو متأخر عن الهدف', 'Nudge me if I’m behind on the goal'), showIf: goalOn },
    { key: 'goalNudgeDay', type: 'select', default: '3', label: T('يوم التنبيه', 'Nudge day'), options: WD.map(function (n, i) { return [String(i), n]; }), showIf: nudgeOn },
    { key: 'goalNudgeTime', type: 'time', default: '18:00', label: T('وقت التنبيه', 'Nudge time'), showIf: nudgeOn }
  ] });

  /* ---------- المواعيد الجاية ---------- */
  function upcoming(days) {
    var now = new Date(), lim = now.getTime() + (days || 14) * DAY, out = [];
    mockJobs.forEach(function (j) {
      var iv = parseDT(j.interviewAt);
      if (iv && j.status !== 'rejected' && iv.getTime() >= now.getTime() && iv.getTime() <= lim) out.push({ kind: 'interview', job: j, at: iv });
      var dl = parseD(j.deadline);
      if (dl && j.status === 'saved') { var n = dayDiff(dl, now); if (n >= 0 && n <= (days || 14)) out.push({ kind: 'deadline', job: j, at: new Date(dl.getFullYear(), dl.getMonth(), dl.getDate(), 23, 59) }); }
    });
    return out.sort(function (a, b) { return a.at - b.at; });
  }

  /* ---------- هدف الأسبوع ---------- */
  function weekStartOf(d) { var first = { sat: 6, sun: 0, mon: 1 }[G('weekStart')]; if (first == null) first = 6; var m = midnight(d || new Date()), back = (m.getDay() - first + 7) % 7; return new Date(m.getFullYear(), m.getMonth(), m.getDate() - back); }
  function appliedBetween(a, b) { var A = isoD(a), B = isoD(b); return mockJobs.filter(function (j) { var d = String(j.dateApplied || '').slice(0, 10); return j.status !== 'saved' && d >= A && d < B; }).length; }
  function week() {
    var goal = Math.max(0, Math.floor(+G('weeklyGoal') || 0)), start = weekStartOf(), end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
    var count = appliedBetween(start, end), streak = 0, s = start;
    if (goal > 0) {
      for (var i = 0; i < 520; i++) { var e = s; s = new Date(s.getFullYear(), s.getMonth(), s.getDate() - 7); if (appliedBetween(s, e) >= goal) streak++; else break; }
      if (count >= goal) streak++;
    }
    var days = [], today = midnight(new Date()).getTime();
    for (var k = 0; k < 7; k++) { var a = new Date(start.getFullYear(), start.getMonth(), start.getDate() + k), b = new Date(start.getFullYear(), start.getMonth(), start.getDate() + k + 1); days.push({ date: isoD(a), dow: a.getDay(), n: appliedBetween(a, b), today: a.getTime() === today, future: a.getTime() > today }); }
    return { goal: goal, count: count, start: isoD(start), end: isoD(end), daysLeft: Math.max(0, dayDiff(end)), streak: streak, met: goal > 0 && count >= goal, days: days };
  }

  /* ---------- كروت الرئيسية ---------- */
  function paint() {
    var page = $('dashboardPage'); if (!page) return;
    var box = $('jh-remind-dash');
    if (!box) {
      box = document.createElement('div'); box.id = 'jh-remind-dash'; box.dir = AR ? 'rtl' : 'ltr';
      page.insertBefore(box, page.querySelector('.stats-grid') || page.firstChild);
      box.addEventListener('click', function (e) {
        var r = e.target.closest('[data-job]'); if (r && typeof window.openJobDetails === 'function') { var j = JH.job(r.dataset.job); if (j) window.openJobDetails(j.id); return; }
        if (e.target.closest('[data-goal-settings]')) JH.settings.open('remind');
      });
      box.addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-job]')) { e.preventDefault(); e.target.click(); } });
    }
    var html = '';
    if (G('upcomingCard')) {
      var list = upcoming(14);
      html += '<section class="jr-card jr-upcoming"><h3><i class="fas fa-calendar-check"></i> ' + T('المواعيد الجاية', 'Upcoming') + (list.length ? ' <em>' + list.length + '</em>' : '') + '</h3>' +
        (list.length ? '<ul>' + list.slice(0, 6).map(function (x) {
          var iv = x.kind === 'interview', n = dayDiff(x.at);
          return '<li class="jr-' + x.kind + (n <= 1 ? ' jr-soon' : '') + '" data-job="' + esc(x.job.id) + '" tabindex="0" role="button">' +
            '<span class="jr-ico"><i class="fas ' + (iv ? 'fa-user-tie' : 'fa-hourglass-half') + '"></i></span>' +
            '<span class="jr-main"><b dir="auto">' + esc(x.job.title) + '</b><small>' + (iv ? T('مقابلة', 'Interview') : T('آخر ميعاد', 'Deadline')) + (x.job.company ? ' · <bdi>' + esc(x.job.company) + '</bdi>' : '') + '</small></span>' +
            '<span class="jr-when">' + esc(dayLabel(x.at)) + (iv ? '<small>' + hm(x.at) + '</small>' : '') + '</span></li>';
        }).join('') + '</ul>' + (list.length > 6 ? '<p class="jr-more">+' + (list.length - 6) + ' ' + T('كمان', 'more') + '</p>' : '')
          : '<p class="jr-empty">' + T('مفيش مقابلات ولا مواعيد تقديم خلال 14 يوم. حدد المواعيد من تفاصيل أي وظيفة.', 'No interviews or deadlines in the next 14 days. Set them from any job’s details.') + '</p>') + '</section>';
    }
    var w = week();
    if (w.goal > 0) {
      var pct = Math.min(100, Math.round(w.count / w.goal * 100)), left = w.goal - w.count;
      html += '<section class="jr-card jr-goal' + (w.met ? ' jr-met' : '') + '"><h3><i class="fas fa-bullseye"></i> ' + T('هدف الأسبوع', 'This week’s goal') +
        '<button type="button" class="jr-link" data-goal-settings title="' + T('غيّر الهدف', 'Change the goal') + '" aria-label="' + T('غيّر الهدف', 'Change the goal') + '"><i class="fas fa-sliders-h"></i></button></h3>' +
        '<p class="jr-count"><b>' + w.count + '</b> / ' + w.goal + ' <span>' + T('تقديم الأسبوع ده', 'applications this week') + '</span></p>' +
        '<div class="jr-bar" role="progressbar" aria-valuemin="0" aria-valuemax="' + w.goal + '" aria-valuenow="' + Math.min(w.count, w.goal) + '"><i style="width:' + pct + '%"></i></div>' +
        '<p class="jr-sub">' + (w.met ? T('الهدف اتحقق 🎉', 'Goal reached 🎉') : T('فاضل ' + left + ' — ' + (w.daysLeft === 1 ? 'آخر يوم في الأسبوع' : 'باقي ' + w.daysLeft + ' أيام'), left + ' to go — ' + (w.daysLeft === 1 ? 'last day of the week' : w.daysLeft + ' days left'))) +
        (w.streak > 1 ? ' · <span class="jr-streak">🔥 ' + T(w.streak + ' أسابيع متتالية', w.streak + '-week streak') + '</span>' : '') + '</p>' +
        '<div class="jr-days">' + w.days.map(function (d) { return '<span class="' + ((d.n ? 'jr-on ' : '') + (d.today ? 'jr-today ' : '') + (d.future ? 'jr-future' : '')).trim() + '" title="' + esc(WD[d.dow] + ': ' + d.n) + '"><i>' + WDS[d.dow] + '</i><b>' + (d.n || '·') + '</b></span>'; }).join('') + '</div></section>';
    }
    if (box._html !== html) { box.innerHTML = html; box._html = html; }
    box.hidden = !html;
  }

  /* ---------- مزامنة تقويم التطبيق ---------- */
  function calOk() { return typeof window.getCalendarEvents === 'function' && typeof window.saveCalendarEvents === 'function'; }
  function evTitle(j) { return plain(T('مقابلة: ', 'Interview: ') + j.title + (j.company ? ' — ' + j.company : '')); }
  // حدث واحد لكل مقابلة: يا إما حدث في تقويم التطبيق (المزامنة شغالة)، يا إما الحقل الأصلي interviewDate اللي التقويم بيرسمه لوحده
  function syncAll(redraw) {
    if (!calOk()) return;
    var on = !!G('calendarSync'), ev = window.getCalendarEvents(), before = JSON.stringify(ev), dirty = false;
    var keep = ev.filter(function (e) { if (e.jhJob == null) return true; var j = JH.job(e.jhJob); return on && j && parseDT(j.interviewAt); });
    mockJobs.forEach(function (j) {
      var dt = parseDT(j.interviewAt);
      if (!dt) { if (j.calEventId != null) { keep = keep.filter(function (e) { return e.id !== j.calEventId; }); delete j.calEventId; dirty = true; } return; }
      var date = j.interviewAt.slice(0, 10);
      if (!on) {
        if (j.calEventId != null) { keep = keep.filter(function (e) { return e.id !== j.calEventId; }); delete j.calEventId; dirty = true; }
        if (j.interviewDate !== date) { j.interviewDate = date; dirty = true; }
        return;
      }
      if (j.interviewDate) { delete j.interviewDate; dirty = true; }
      var rec = { title: evTitle(j), date: date, time: j.interviewAt.slice(11, 16), reminder: 'none', jhJob: j.id };
      var cur = keep.filter(function (e) { return String(e.jhJob) === String(j.id) || (j.calEventId != null && e.id === j.calEventId); })[0];
      if (cur) { Object.keys(rec).forEach(function (k) { cur[k] = rec[k]; }); keep = keep.filter(function (e) { return e === cur || String(e.jhJob) !== String(j.id); }); }
      else { cur = Object.assign({ id: Date.now() + Math.floor(Math.random() * 100000) }, rec); keep.push(cur); }
      if (j.calEventId !== cur.id) { j.calEventId = cur.id; dirty = true; }
    });
    if (JSON.stringify(keep) !== before) window.saveCalendarEvents(keep);
    if (dirty) JH.save();
    if ((redraw || JSON.stringify(keep) !== before) && typeof currentPage !== 'undefined' && currentPage === 'calendar' && typeof window.loadCalendar === 'function') { try { window.loadCalendar(); } catch (_) {} }
  }

  /* ---------- ملف .ics ---------- */
  function icsText(s) { return String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  // السطر في ‎.ics‏ آخره 75 بايت (مش 75 حرف) — العربي بياخد بايتين للحرف
  function fold(line) {
    var out = [], cur = '', n = 0;
    Array.from(String(line)).forEach(function (ch) { var c = ch.codePointAt(0), b = c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; if (n + b > 73) { out.push(cur); cur = ' '; n = 1; } cur += ch; n += b; });
    out.push(cur); return out.join('\r\n');
  }
  function stamp(d) { return d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + 'T' + pad(d.getHours()) + pad(d.getMinutes()) + '00'; }
  function ics(j) {
    var dt = parseDT(j && j.interviewAt); if (!dt) return '';
    var end = new Date(dt.getTime() + HOUR), now = new Date(), lead = +G('interviewLead') || 0;
    var utc = now.getUTCFullYear() + pad(now.getUTCMonth() + 1) + pad(now.getUTCDate()) + 'T' + pad(now.getUTCHours()) + pad(now.getUTCMinutes()) + pad(now.getUTCSeconds()) + 'Z';
    var desc = [T('مقابلة', 'Interview') + ': ' + j.title, j.company ? T('الشركة', 'Company') + ': ' + j.company : '', j.url ? T('اللينك', 'Link') + ': ' + j.url : ''].filter(Boolean).join('\n');
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Job Hunter//Interview//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
      'UID:jh-' + j.id + '-' + stamp(dt) + '@job-hunter', 'DTSTAMP:' + utc, 'DTSTART:' + stamp(dt), 'DTEND:' + stamp(end),
      'SUMMARY:' + icsText(T('مقابلة: ', 'Interview: ') + j.title + (j.company ? ' — ' + j.company : '')), 'DESCRIPTION:' + icsText(desc)];
    if (j.location) L.push('LOCATION:' + icsText(j.location));
    if (/^https?:\/\//i.test(j.url || '')) L.push('URL:' + String(j.url).replace(/[\r\n]/g, ''));
    if (lead > 0) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsText(T('تذكير بالمقابلة', 'Interview reminder')), 'TRIGGER:-PT' + lead + 'H', 'END:VALARM');
    L.push('END:VEVENT', 'END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }

  /* ---------- لوحة «Dates» في تفاصيل الوظيفة ---------- */
  var cur = null;
  function panel(job) {
    cur = job;
    var body = document.querySelector('#jobDetailsModal .modal-body'); if (!body) return;
    var box = $('jh-remind-dates');
    if (!box) {
      box = document.createElement('div'); box.id = 'jh-remind-dates'; box.className = 'jr-dates'; box.dir = AR ? 'rtl' : 'ltr';
      box.innerHTML = '<h4><i class="fas fa-calendar-check"></i> ' + T('المواعيد', 'Dates') + '</h4><div class="jr-fields">' +
        '<div class="jr-f"><label for="jr-interview">' + T('ميعاد المقابلة', 'Interview') + '</label><div class="jr-in"><input type="datetime-local" id="jr-interview"><button type="button" class="jr-x" data-clear="interview" title="' + T('امسح', 'Clear') + '" aria-label="' + T('امسح ميعاد المقابلة', 'Clear the interview time') + '">×</button></div></div>' +
        '<div class="jr-f"><label for="jr-deadline">' + T('آخر ميعاد للتقديم', 'Application deadline') + '</label><div class="jr-in"><input type="date" id="jr-deadline"><button type="button" class="jr-x" data-clear="deadline" title="' + T('امسح', 'Clear') + '" aria-label="' + T('امسح آخر ميعاد', 'Clear the deadline') + '">×</button></div></div></div>' +
        '<div class="jr-act"><button type="button" class="btn-secondary" id="jr-ics"><i class="fas fa-calendar-plus"></i> ' + T('ضيفها لتقويمي (.ics)', 'Add to calendar (.ics)') + '</button><span id="jr-hint" aria-live="polite"></span></div>';
      body.appendChild(box);
      $('jr-interview').addEventListener('change', function () { commit('interviewAt', this.value); });
      $('jr-deadline').addEventListener('change', function () { commit('deadline', this.value); });
      box.addEventListener('click', function (e) {
        var x = e.target.closest('[data-clear]'); if (x) { var f = x.dataset.clear === 'interview' ? 'interviewAt' : 'deadline'; $(f === 'interviewAt' ? 'jr-interview' : 'jr-deadline').value = ''; commit(f, ''); return; }
        if (e.target.closest('#jr-ics')) { if (!cur || !parseDT(cur.interviewAt)) return JH.toast(T('حدد ميعاد المقابلة الأول', 'Set the interview time first'), 'info'); Kit.download('interview-' + plain(cur.company || cur.title || cur.id).replace(/[^\w\u0600-\u06FF-]+/g, '-').slice(0, 40) + '.ics', ics(cur), 'text/calendar;charset=utf-8'); }
      });
    }
    $('jr-interview').value = parseDT(job.interviewAt) ? job.interviewAt.slice(0, 16) : '';
    $('jr-deadline').value = parseD(job.deadline) ? job.deadline.slice(0, 10) : '';
    hint();
  }
  function hint(saved) {
    var h = $('jr-hint'); if (!h || !cur) return;
    var bits = [], iv = parseDT(cur.interviewAt), dl = parseD(cur.deadline), now = new Date();
    if (iv) bits.push(iv < now ? T('المقابلة عدّت', 'The interview has passed') : T('المقابلة ', 'Interview ') + dayLabel(iv) + ' ' + hm(iv));
    if (dl) { var n = dayDiff(dl); bits.push(n < 0 ? T('ميعاد التقديم فات', 'The deadline has passed') : T('التقديم بيقفل ', 'Applications close ') + inDays(n)); }
    h.textContent = (saved ? '✓ ' + T('اتحفظ', 'Saved') + (bits.length ? ' — ' : '') : '') + bits.join(' · ');
    h.className = saved ? 'jr-ok' : '';
    var b = $('jr-ics'); if (b) b.disabled = !iv;
  }
  function commit(field, value) {
    if (!cur) return;
    cur = JH.job(cur.id) || null; if (!cur) return;        // البيانات ممكن تكون اتبدّلت (استرجاع/بداية جديدة) والنافذة مفتوحة
    value = String(value || '');
    if (field === 'interviewAt') { if (value && !parseDT(value)) return; if (value) cur.interviewAt = value.slice(0, 16); else { delete cur.interviewAt; delete cur.interviewDate; } }
    else { if (value && !parseD(value)) return; if (value) cur.deadline = value.slice(0, 10); else delete cur.deadline; }
    syncAll(); JH.touch(); hint(true);
  }

  /* ---------- التذكيرات ---------- */
  function sentMap() { try { return JSON.parse(localStorage.getItem(SENT) || '{}') || {}; } catch (_) { return {}; } }
  function once(key) {
    var m = sentMap(); if (m[key]) return false;
    var now = Date.now(); m[key] = now;
    Object.keys(m).forEach(function (k) { if (now - m[k] > 45 * DAY) delete m[k]; });
    try { localStorage.setItem(SENT, JSON.stringify(m)); } catch (_) {}
    return true;
  }
  function send(key, o) {
    if (!once(key)) return false;
    if (typeof window.addNotification === 'function') { try { window.addNotification({ type: o.type || 'calendar', title: esc(o.title), message: esc(o.body), priority: o.priority || 'high', category: 'reminder' }); } catch (e) { console.error(e); } }
    JH.toast(o.title + ' — ' + o.body, 'info');
    if (G('remindBrowser')) { try { Kit.notify({ title: o.title, body: o.body, tag: key, toast: false }); } catch (e) { console.error(e); } }
    fired.push({ key: key, title: o.title, body: o.body, at: Date.now() });
    return true;
  }
  var fired = [];
  function tick() {
    var now = new Date(), n = 0;
    var lead = +G('interviewLead') || 0;
    if (lead > 0) mockJobs.forEach(function (j) {
      var dt = parseDT(j.interviewAt); if (!dt || j.status === 'rejected') return;
      var ms = dt - now; if (ms <= 0 || ms > lead * HOUR) return;
      var mins = Math.max(1, Math.round(ms / 60000)), h = Math.floor(mins / 60), m = mins % 60;
      var left = h ? (AR ? h + ' س' + (m ? ' و' + m + ' د' : '') : h + ' h' + (m ? ' ' + m + ' min' : '')) : (AR ? m + ' دقيقة' : m + ' min');
      if (send('iv|' + j.id + '|' + j.interviewAt + '|' + lead, { type: 'calendar', title: T('مقابلة بعد ' + left, 'Interview in ' + left), body: plain(j.title) + (j.company ? ' — ' + plain(j.company) : '') + ' · ' + dayLabel(dt) + ' ' + hm(dt) })) n++;
    });
    var dlead = +G('deadlineLead') || 0;
    if (dlead > 0) mockJobs.forEach(function (j) {
      var dl = parseD(j.deadline); if (!dl || j.status !== 'saved') return;
      var d = dayDiff(dl, now); if (d < 0 || d > dlead) return;
      if (send('dl|' + j.id + '|' + j.deadline + '|' + isoD(now), { type: 'job', title: T('التقديم بيقفل ' + inDays(d), 'Applications close ' + inDays(d)), body: plain(j.title) + (j.company ? ' — ' + plain(j.company) : ''), priority: d <= 1 ? 'high' : 'medium' })) n++;
    });
    var w = week();
    if (w.goal > 0 && G('goalNudge') && now.getDay() === +G('goalNudgeDay') && !w.met) {
      var t = /^(\d{1,2}):(\d{2})/.exec(String(G('goalNudgeTime') || '18:00')), mins2 = t ? +t[1] * 60 + +t[2] : 18 * 60;
      if (now.getHours() * 60 + now.getMinutes() >= mins2 && send('goal|' + w.start, { type: 'system', priority: 'medium', title: T('هدف الأسبوع', 'Weekly goal'), body: T('قدّمت ' + w.count + ' من ' + w.goal + ' — فاضل ' + (w.goal - w.count), 'You’ve sent ' + w.count + ' of ' + w.goal + ' applications — ' + (w.goal - w.count) + ' to go') })) n++;
    }
    return n;
  }

  /* ---------- الربط ---------- */
  JH.on('job:open', panel);
  JH.on('dashboard', paint); JH.on('page:dashboard', paint);
  JH.on('change', function () { syncAll(); paint(); tick(); if (cur && $('jh-remind-dates') && !JH.job(cur.id)) cur = null; });
  JH.on('setting', function () { paint(); });
  function boot() { syncAll(); paint(); setTimeout(tick, 1500); setInterval(function () { tick(); paint(); }, 60000); }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { tick(); paint(); } });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 0); }); else setTimeout(boot, 0);
  window.JHRemind = { tick: tick, week: week, upcoming: upcoming, ics: ics, sync: syncAll, paint: paint, fired: function () { return fired.slice(); }, weekStartOf: function (d) { return isoD(weekStartOf(d)); } };
})();
