/* jh-prep.js — Job Hunter: التحضير للمقابلة (قائمة مراجعة + بنك أسئلة بملاحظات STAR + أسئلتي ليهم + تقييم بعد المقابلة)،
   مقارنة العروض بنقاط موزونة، وجهات الاتصال لكل شركة (مجمّعة من الوظائف + اللي بتضيفه).
   لازم يتحمّل بعد jh-core.js. الإعدادات في Settings ← Smart tools ← «Interview & offers». */
(function () {
  'use strict';
  if (!window.JH || window.JHPrep) return;
  var JH = window.JH, T = JH.T, esc = JH.esc, G = JH.get;
  var $ = function (id) { return document.getElementById(id); };
  var DIR = T('rtl', 'ltr');
  function clean(v, max) { return String(v == null ? '' : v).replace(/[<>]/g, '').replace(/\r\n/g, '\n').trim().slice(0, max || 2000); }
  function one(v, max) { return clean(v, max).replace(/\s+/g, ' '); }
  function httpUrl(v) { v = one(v, 300); if (!v) return ''; if (!/^https?:\/\//i.test(v)) { if (/^[\w-]+(\.[\w-]+)+([/?#].*)?$/.test(v)) v = 'https://' + v; else return ''; } try { var u = new URL(v); return /^https?:$/.test(u.protocol) ? u.href : ''; } catch (_) { return ''; } }
  function num(v) { if (v === '' || v == null) return null; var n = +String(v).replace(/[, ]/g, ''); return isFinite(n) ? n : null; }
  function scale(v) { v = num(v); return v == null ? null : Math.max(1, Math.min(5, Math.round(v))); }
  function download(name, text) {
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' })); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  /* ---------- الإعدادات ---------- */
  var CHECK_DEFAULT = ['Research the company (product, news, culture)', 'Re-read the job description and match it to my experience', 'Prepare 3 STAR stories', 'Prepare my questions for them', 'Test the tech setup (camera, mic, link) or plan the route', 'Pick the outfit and print the CV'].join('\n');
  var CURS = ['EGP', 'SAR', 'USD', 'EUR', 'AED'];
  var W = [['salary', T('المرتب', 'Salary'), 5], ['growth', T('فرصة التطوّر', 'Growth'), 4], ['team', T('الفريق والمدير', 'Team & manager'), 3], ['benefits', T('المزايا', 'Benefits'), 2], ['remote', T('العمل عن بُعد', 'Remote'), 2], ['commute', T('المواصلات', 'Commute'), 2]];
  var wOpts = [0, 1, 2, 3, 4, 5].map(function (n) { return [String(n), n === 0 ? T('0 — تجاهل', '0 — ignore') : String(n)]; });
  JH.settings.add({ id: 'prep', title: T('المقابلات والعروض', 'Interview & offers'), icon: 'fa-user-tie', items: [
    { key: 'prepAlways', type: 'toggle', default: false, label: T('لوحة التحضير في كل الوظائف', 'Show the prep panel on every job'), hint: T('عادةً بتظهر بس للوظايف اللي في مرحلة Interview أو Offer', 'Normally only for jobs at Interview or Offer'), onChange: refreshOpen },
    { key: 'prepBank', type: 'toggle', default: true, label: T('بنك الأسئلة المتوقعة', 'Likely-questions bank'), hint: T('أسئلة عامة + أسئلة حسب نوع الوظيفة، ولكل سؤال ملاحظات STAR', 'General + role-based questions, each with STAR notes'), onChange: refreshOpen },
    { key: 'prepChecklist', type: 'textarea', default: CHECK_DEFAULT, rows: 6, label: T('بنود قائمة التحضير (سطر لكل بند)', 'Prep checklist (one item per line)'), onChange: refreshOpen },
    { key: 'offersBtn', type: 'toggle', default: true, label: T('كارت «قارن العروض» في الرئيسية', '“Compare offers” card on the dashboard'), onChange: dash },
    { key: 'offersInterview', type: 'toggle', default: false, label: T('ضمّ الوظايف اللي في مرحلة مقابلة للمقارنة', 'Include jobs at Interview in the comparison') },
    { key: 'offerCurrency', type: 'select', default: 'EGP', label: T('العملة الأساسية', 'Main currency'), options: CURS.map(function (c) { return [c, c]; }), onChange: function () { dash(); paintOffers(); } }
  ].concat(W.map(function (w) { return { key: 'offerW_' + w[0], type: 'select', default: String(w[2]), options: wOpts, label: T('وزن: ', 'Weight: ') + w[1], onChange: paintOffers }; })).concat([
    { key: 'peopleBtn', type: 'toggle', default: true, label: T('زرار «الناس» في كروت الشركات', '“People” button on company cards'), onChange: function () { companies(); } },
    { type: 'action', label: T('قارن العروض', 'Compare offers'), run: function () { if (typeof window.closeSettingsModal === 'function') window.closeSettingsModal(); openOffers(); } }
  ]) });

  /* ---------- 1) التحضير للمقابلة ---------- */
  var BEHAV = [
    T('عرّفني بنفسك.', 'Tell me about yourself.'),
    T('ليه عاوز تشتغل معانا؟', 'Why do you want to work here?'),
    T('احكيلي عن مشكلة صعبة حليتها.', 'Tell me about a difficult problem you solved.'),
    T('احكيلي عن موقف خلاف مع زميل وعملت إيه.', 'Tell me about a conflict with a teammate and how you handled it.'),
    T('إيه أكبر غلطة عملتها واتعلمت منها إيه؟', 'Tell me about a mistake you made and what you learned.'),
    T('شايف نفسك فين بعد 3 سنين؟', 'Where do you see yourself in 3 years?'),
    T('إيه المرتب اللي متوقعه؟', 'What are your salary expectations?')
  ];
  var ROLES = [
    { id: 'frontend', re: /front.?end|react|angular|vue|ui developer|web developer|javascript/i, q: ['How does the browser render a page, and how do you make it fast?', 'Explain state management in React (or your framework) and when you would use a global store.', 'How do you make a page accessible?', 'Explain event delegation and the event loop.'] },
    { id: 'backend', re: /back.?end|api|node|java\b|python|\.net|php|django|spring|server/i, q: ['Design a REST API for a simple feature — endpoints, status codes, errors.', 'How do you find and fix a slow database query?', 'Explain transactions and isolation levels.', 'How would you handle authentication and rate limiting?'] },
    { id: 'fullstack', re: /full.?stack/i, q: ['Walk me through a feature you built end to end.', 'Where do you put validation — client, server or both — and why?'] },
    { id: 'data', re: /data|analyst|analytics|\bbi\b|machine learning|\bml\b|scientist/i, q: ['Write a SQL query with a JOIN and GROUP BY for a business question.', 'How do you deal with missing or dirty data?', 'Explain a dashboard or analysis that changed a decision.', 'How would you design an A/B test?'] },
    { id: 'qa', re: /\bqa\b|quality|test|tester|sdet/i, q: ['How do you decide what to automate vs test manually?', 'Write test cases for a login form.', 'How do you report a bug so it gets fixed fast?'] },
    { id: 'design', re: /design|ux|ui\/ux|product designer/i, q: ['Walk me through your design process on a real project.', 'How do you handle feedback you disagree with?', 'How do you measure if a design worked?'] },
    { id: 'pm', re: /product manager|\bpm\b|project manager|scrum|owner/i, q: ['How do you prioritise a backlog?', 'Tell me about a product decision you made with data.', 'How do you handle a deadline that will be missed?'] },
    { id: 'mobile', re: /mobile|android|ios|flutter|react native|kotlin|swift/i, q: ['How do you handle offline mode and syncing?', 'How do you reduce app size and startup time?'] },
    { id: 'devops', re: /devops|sre|cloud|infrastructure|kubernetes|aws|azure/i, q: ['Describe a CI/CD pipeline you set up.', 'How do you respond to a production incident?'] }
  ];
  function roleQs(title) {
    var out = [];
    ROLES.forEach(function (r) { if (r.re.test(String(title || ''))) r.q.forEach(function (q) { out.push({ q: q, role: r.id }); }); });
    return out;
  }
  function checklist() { return String(G('prepChecklist') == null ? CHECK_DEFAULT : G('prepChecklist')).split(/\r?\n/).map(function (s) { return one(s, 160); }).filter(Boolean); }
  function prep(job) { var p = job.prep && typeof job.prep === 'object' ? job.prep : (job.prep = {}); p.check = p.check || {}; p.notes = p.notes || {}; p.ask = Array.isArray(p.ask) ? p.ask : []; p.after = p.after || {}; return p; }
  function progress(job) { var items = checklist(), p = prep(job), n = items.filter(function (s) { return p.check[s]; }).length; return { done: n, total: items.length, pct: items.length ? Math.round(n * 100 / items.length) : 0 }; }
  function showsPanel(job) { return !!G('prepAlways') || job.status === 'interview' || job.status === 'offer'; }

  var openJob = null;
  function panel(job) {
    openJob = job;
    var body = document.querySelector('#jobDetailsModal .modal-body'); if (!body) return;
    var p = $('jh-prep-panel');
    if (!showsPanel(job)) { if (p) p.remove(); return; }
    if (!p) {
      p = document.createElement('div'); p.id = 'jh-prep-panel'; p.className = 'jh-p-panel'; p.dir = DIR;
      p.addEventListener('change', onChange); p.addEventListener('input', onInput); p.addEventListener('click', onClick);
    }
    var acts = body.querySelector('.job-actions');
    if (acts) body.insertBefore(p, acts); else body.appendChild(p);
    var pr = prep(job), items = checklist(), prog = progress(job), qs = BEHAV.map(function (q) { return { q: q, role: '' }; }).concat(roleQs(job.title));
    var iv = job.interviewAt ? String(job.interviewAt).replace('T', ' ').slice(0, 16) : '';
    p.innerHTML =
      '<h4><i class="fas fa-user-tie"></i> ' + T('التحضير للمقابلة', 'Interview prep') + (iv ? ' <small class="jh-p-when"><i class="far fa-clock"></i> ' + esc(iv) + '</small>' : '') + '</h4>' +
      '<div class="jh-p-prog" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + prog.pct + '"><span style="width:' + prog.pct + '%"></span></div>' +
      '<p class="jh-p-progtxt">' + T('جاهز بنسبة ', 'Ready: ') + '<b>' + prog.pct + '%</b> (' + prog.done + '/' + prog.total + ')</p>' +
      '<ul class="jh-p-check">' + items.map(function (s, i) { return '<li><label><input type="checkbox" data-pc="' + esc(s) + '"' + (pr.check[s] ? ' checked' : '') + '> <span>' + esc(s) + '</span></label></li>'; }).join('') + '</ul>' +
      (G('prepBank') === false ? '' :
        '<details class="jh-p-bank"' + (pr.bankOpen ? ' open' : '') + '><summary><i class="fas fa-comments"></i> ' + T('أسئلة متوقعة', 'Likely questions') + ' <small>(' + qs.length + ')</small></summary>' +
        '<p class="jh-p-hint">' + T('اكتب لكل سؤال: الموقف، المهمة، اللي عملته، والنتيجة (STAR).', 'For each: Situation, Task, Action, Result (STAR).') + '</p>' +
        qs.map(function (x) { var has = pr.notes[x.q]; return '<div class="jh-p-q' + (has ? ' has' : '') + '"><label><span>' + esc(x.q) + (x.role ? ' <em class="jh-p-tag">' + esc(x.role) + '</em>' : '') + '</span><textarea rows="2" data-pn="' + esc(x.q) + '" placeholder="S / T / A / R">' + esc(has || '') + '</textarea></label></div>'; }).join('') +
        '</details>') +
      '<div class="jh-p-ask"><b>' + T('أسئلتي ليهم', 'My questions for them') + '</b><ul>' + pr.ask.map(function (s, i) { return '<li><span>' + esc(s) + '</span><button type="button" class="jh-p-x" data-pa="del" data-i="' + i + '" aria-label="' + T('امسح', 'Remove') + '">&times;</button></li>'; }).join('') + '</ul>' +
        '<div class="jh-p-row"><input type="text" id="jh-p-asknew" maxlength="200" placeholder="' + esc(T('مثلًا: شكل أول 3 شهور في الدور؟', 'e.g. What do the first 3 months look like?')) + '"><button type="button" class="btn-secondary" data-pa="add">' + T('أضف', 'Add') + '</button></div></div>' +
      '<div class="jh-p-after"><b>' + T('بعد المقابلة', 'After the interview') + '</b>' +
        '<div class="jh-p-row"><label>' + T('كانت عاملة إزاي؟', 'How did it go?') + ' <select data-pf="went"><option value="">—</option>' + [['great', T('ممتازة', 'Great')], ['ok', T('كويسة', 'OK')], ['bad', T('مش كويسة', 'Not great')]].map(function (o) { return '<option value="' + o[0] + '"' + (pr.after.went === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>' +
        '<span class="jh-p-stars" role="radiogroup" aria-label="' + T('تقييمك للشركة', 'Your rating') + '">' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" role="radio" aria-checked="' + (pr.after.rating === n) + '" data-pr="' + n + '" class="' + (pr.after.rating >= n ? 'on' : '') + '" aria-label="' + n + '">★</button>'; }).join('') + '</span></div>' +
        '<textarea rows="3" data-pf="notes" placeholder="' + esc(T('سألوني إيه، ردّيت إزاي، الخطوة الجاية…', 'What they asked, how you answered, next step…')) + '">' + esc(pr.after.notes || '') + '</textarea></div>' +
      '<div class="jh-p-actions"><button type="button" class="btn-secondary" data-pa="txt"><i class="fas fa-file-download"></i> ' + T('نزّل ورقة التحضير', 'Download prep sheet') + '</button><button type="button" class="btn-secondary" data-pa="print"><i class="fas fa-print"></i> ' + T('اطبع', 'Print') + '</button></div>';
  }
  function refreshOpen() { var m = $('jobDetailsModal'); if (openJob && m && m.classList.contains('show')) panel(openJob); }
  var saveT;
  function soft() { clearTimeout(saveT); saveT = setTimeout(JH.save, 300); }
  function onInput(e) {
    var el = e.target; if (!openJob) return; var pr = prep(openJob);
    if (el.dataset.pn != null) { var v = clean(el.value, 3000); if (v) pr.notes[el.dataset.pn] = v; else delete pr.notes[el.dataset.pn]; el.closest('.jh-p-q').classList.toggle('has', !!v); soft(); }
    else if (el.dataset.pf === 'notes') { pr.after.notes = clean(el.value, 5000); soft(); }
  }
  function onChange(e) {
    var el = e.target; if (!openJob) return; var pr = prep(openJob);
    if (el.dataset.pc != null) { if (el.checked) pr.check[el.dataset.pc] = true; else delete pr.check[el.dataset.pc]; JH.save(); paintProgress(); }
    else if (el.dataset.pf === 'went') { pr.after.went = el.value; JH.save(); }
    else if (el.dataset.pn != null || el.dataset.pf === 'notes') JH.save();
  }
  function paintProgress() {
    var p = $('jh-prep-panel'); if (!p || !openJob) return; var g = progress(openJob);
    p.querySelector('.jh-p-prog span').style.width = g.pct + '%'; p.querySelector('.jh-p-prog').setAttribute('aria-valuenow', g.pct);
    p.querySelector('.jh-p-progtxt').innerHTML = T('جاهز بنسبة ', 'Ready: ') + '<b>' + g.pct + '%</b> (' + g.done + '/' + g.total + ')';
  }
  function onClick(e) {
    if (!openJob) return; var pr = prep(openJob);
    var d = e.target.closest('details.jh-p-bank > summary'); if (d) { setTimeout(function () { pr.bankOpen = d.parentNode.open; }, 0); return; }
    var s = e.target.closest('[data-pr]'); if (s) { var n = +s.dataset.pr; pr.after.rating = pr.after.rating === n ? 0 : n; JH.save(); return panel(openJob); }
    var a = e.target.closest('[data-pa]'); if (!a) return;
    if (a.dataset.pa === 'add') { var inp = $('jh-p-asknew'), v = one(inp && inp.value, 200); if (!v) return inp && inp.focus(); pr.ask.push(v); JH.save(); panel(openJob); var n2 = $('jh-p-asknew'); if (n2) n2.focus(); }
    else if (a.dataset.pa === 'del') { pr.ask.splice(+a.dataset.i, 1); JH.save(); panel(openJob); }
    else if (a.dataset.pa === 'txt') download('prep-' + one(openJob.company || 'job', 40).replace(/[^\w؀-ۿ-]+/g, '-') + '.txt', sheet(openJob));
    else if (a.dataset.pa === 'print') printSheet(openJob);
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && e.target.id === 'jh-p-asknew') { e.preventDefault(); var b = document.querySelector('#jh-prep-panel [data-pa=add]'); if (b) b.click(); } });
  function sheet(job) {
    var pr = prep(job), L = [];
    L.push('INTERVIEW PREP — ' + one(job.title) + ' @ ' + one(job.company));
    if (job.interviewAt) L.push('When: ' + String(job.interviewAt).replace('T', ' '));
    if (job.contactName) L.push('Contact: ' + one(job.contactName) + (job.contactEmail ? ' <' + one(job.contactEmail) + '>' : ''));
    L.push('', 'CHECKLIST (' + progress(job).pct + '%)');
    checklist().forEach(function (s) { L.push((pr.check[s] ? '[x] ' : '[ ] ') + s); });
    var qs = Object.keys(pr.notes); if (qs.length) { L.push('', 'MY ANSWERS'); qs.forEach(function (q) { L.push('Q: ' + q, pr.notes[q], ''); }); }
    if (pr.ask.length) { L.push('', 'MY QUESTIONS FOR THEM'); pr.ask.forEach(function (s) { L.push('- ' + s); }); }
    if (pr.after.notes || pr.after.rating || pr.after.went) { L.push('', 'AFTER THE INTERVIEW'); if (pr.after.went) L.push('It went: ' + pr.after.went); if (pr.after.rating) L.push('Rating: ' + pr.after.rating + '/5'); if (pr.after.notes) L.push(pr.after.notes); }
    return L.join('\n') + '\n';
  }
  function printSheet(job) {
    var w = window.open('', '_blank'); if (!w) return JH.toast(T('المتصفح منع النافذة — استخدم «نزّل»', 'Pop-up blocked — use Download'), 'error');
    w.document.write('<!doctype html><meta charset="utf-8"><title>Prep</title><pre style="font:14px/1.5 system-ui,sans-serif;white-space:pre-wrap;padding:24px">' + esc(sheet(job)) + '</pre>');
    w.document.close(); w.focus(); setTimeout(function () { try { w.print(); } catch (_) {} }, 200);
  }
  JH.on('job:open', panel);

  /* ---------- 2) مقارنة العروض ---------- */
  function parseSalary(s) {
    var m = String(s || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k)?/i); if (!m) return null;
    var n = +m[1] * (m[2] ? 1000 : 1); return n > 0 ? n : null;
  }
  function guessCur(s) { s = String(s || ''); if (/\$|usd/i.test(s)) return 'USD'; if (/€|eur/i.test(s)) return 'EUR'; if (/sar|﷼|ريال/i.test(s)) return 'SAR'; if (/aed|درهم/i.test(s)) return 'AED'; if (/egp|جنيه|ج\.م/i.test(s)) return 'EGP'; return ''; }
  function offer(job) {
    if (!job.offer || typeof job.offer !== 'object') { var b = parseSalary(job.salary); job.offer = { base: b, cur: guessCur(job.salary) || G('offerCurrency') || 'EGP' }; }
    return job.offer;
  }
  function offerJobs() { var withIv = !!G('offersInterview'); return JH.jobs().filter(function (j) { return j.status === 'offer' || (withIv && j.status === 'interview'); }); }
  function weights() { var o = {}; W.forEach(function (w) { var v = num(G('offerW_' + w[0])); o[w[0]] = v == null ? w[2] : Math.max(0, Math.min(5, v)); }); return o; }
  function yearly(o) { var b = num(o.base); if (b == null) return null; var r = (o.cur || G('offerCurrency')) === G('offerCurrency') ? 1 : num(o.rate); if (r == null || r <= 0) return null; return (b + (num(o.bonus) || 0)) * r; }
  // كل معيار بيتحوّل لقيمة من 0 لـ 1، والنتيجة = متوسط موزون × 100 (المعيار الفاضي مايتحسبش في المتوسط)
  function scoreAll(list) {
    var w = weights(), pays = list.map(function (j) { return yearly(offer(j)); }).filter(function (v) { return v != null; }), top = pays.length ? Math.max.apply(null, pays) : 0;
    return list.map(function (j) {
      var o = offer(j), parts = {}, p;
      p = yearly(o); if (p != null && top > 0) parts.salary = p / top;
      p = scale(o.growth); if (p != null) parts.growth = (p - 1) / 4;
      p = scale(o.team); if (p != null) parts.team = (p - 1) / 4;
      p = scale(o.benefits); if (p != null) parts.benefits = (p - 1) / 4;
      if (o.remote) parts.remote = { yes: 1, hybrid: 0.5, no: 0 }[o.remote];
      if (o.remote === 'yes') parts.commute = 1; else { p = num(o.commute); if (p != null) parts.commute = 1 - Math.min(Math.max(p, 0), 120) / 120; }
      var sw = 0, sum = 0, rows = [];
      W.forEach(function (x) { var k = x[0]; if (parts[k] == null || !w[k]) return; sw += w[k]; sum += w[k] * parts[k]; rows.push({ k: k, name: x[1], v: parts[k], w: w[k] }); });
      rows.forEach(function (r) { r.pts = sw ? Math.round(r.w * r.v * 100 / sw) : 0; });
      return { job: j, score: sw ? Math.round(sum * 100 / sw) : null, rows: rows, missingRate: o.base != null && o.base !== '' && (o.cur || G('offerCurrency')) !== G('offerCurrency') && !(num(o.rate) > 0) };
    }).sort(function (a, b) { return (b.score == null ? -1 : b.score) - (a.score == null ? -1 : a.score); });
  }
  function fmt(n) { try { return Math.round(n).toLocaleString('en-US'); } catch (_) { return String(Math.round(n)); } }
  var ov = null;
  function openOffers() {
    if (!ov) {
      ov = document.createElement('div'); ov.id = 'jh-offers'; ov.className = 'jh-p-ov'; ov.dir = DIR; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'jh-offers-h');
      document.body.appendChild(ov);
      ov.addEventListener('click', function (e) {
        if (e.target === ov || e.target.closest('[data-oc=close]')) return closeOffers();
        var m = e.target.closest('[data-oc=mark]'); if (m) { var j = JH.job(m.dataset.id); if (j) { j.status = 'offer'; JH.touch(); JH.toast(T('اتنقلت لـ Offer', 'Moved to Offer'), 'success'); paintOffers(); } return; }
        if (e.target.closest('[data-oc=settings]')) { closeOffers(); return JH.settings.open('prep'); }
      });
      ov.addEventListener('change', function (e) {
        var el = e.target.closest('[data-of]'); if (!el) return; var j = JH.job(el.dataset.id); if (!j) return; var o = offer(j), k = el.dataset.of, v = el.value;
        if (['base', 'bonus', 'commute', 'rate'].indexOf(k) >= 0) { v = num(v); if (v != null && v < 0) v = 0; }
        else if (['growth', 'team', 'benefits'].indexOf(k) >= 0) v = scale(v);
        else v = one(v, 20);
        if (v == null || v === '') delete o[k]; else o[k] = v;
        JH.save(); var fid = el.id; clearTimeout(paintOffers.t); paintOffers.t = setTimeout(function () { var ae = document.activeElement; paintOffers(ae && ae.id && ov.contains(ae) ? ae.id : fid); }, 0);   // بعد الـblur، علشان الرسم مايشيلش عنصر لسه بيتقفل
      });
    }
    ov.hidden = false; document.documentElement.classList.add('jh-p-lock'); paintOffers();
    var f = ov.querySelector('[data-oc=close]'); if (f) f.focus();
  }
  function closeOffers() { if (!ov) return; ov.hidden = true; document.documentElement.classList.remove('jh-p-lock'); dash(); }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && ov && !ov.hidden) closeOffers(); });
  function paintOffers(focusId) {
    if (!ov || ov.hidden || paintOffers.busy) return;
    paintOffers.busy = true; try { drawOffers(focusId); } finally { paintOffers.busy = false; }
  }
  function drawOffers(focusId) {
    var list = offerJobs(), cur = G('offerCurrency') || 'EGP', res = scoreAll(list), best = res[0] && res[0].score != null && res.length > 1 ? res[0].job.id : null;
    var head = '<div class="jh-p-box"><div class="jh-p-head"><h3 id="jh-offers-h"><i class="fas fa-balance-scale"></i> ' + T('مقارنة العروض', 'Compare offers') + '</h3><button type="button" class="jh-p-close" data-oc="close" aria-label="' + T('اقفل', 'Close') + '">&times;</button></div>';
    if (!list.length) {
      var iv = JH.jobs().filter(function (j) { return j.status === 'interview'; });
      ov.innerHTML = head + '<div class="jh-p-empty"><i class="fas fa-inbox"></i><p>' + T('مفيش عروض لسه. لما توصلك عرض غيّر حالة الوظيفة لـ Offer وهتظهر هنا.', 'No offers yet. When you get one, set the job’s status to Offer and it shows up here.') + '</p>' +
        (iv.length ? '<p class="jh-p-hint">' + T('وظايف في مرحلة المقابلة:', 'Jobs at interview:') + '</p><ul class="jh-p-mark">' + iv.map(function (j) { return '<li><span>' + esc(j.title) + ' — ' + esc(j.company) + '</span><button type="button" class="btn-secondary" data-oc="mark" data-id="' + esc(j.id) + '">' + T('خدت عرض', 'Got an offer') + '</button></li>'; }).join('') + '</ul>' : '') +
        '</div></div>';
      return;
    }
    var rank = '<table class="jh-p-rank"><thead><tr><th>#</th><th>' + T('الوظيفة', 'Job') + '</th><th>' + T('سنويًا', 'Yearly') + ' (' + esc(cur) + ')</th><th>' + T('النقاط', 'Score') + '</th></tr></thead><tbody>' +
      res.map(function (r, i) { var y = yearly(offer(r.job)); return '<tr class="' + (r.job.id === best ? 'best' : '') + '" data-rank-id="' + esc(r.job.id) + '"><td>' + (i + 1) + '</td><td>' + esc(r.job.title) + '<small>' + esc(r.job.company) + '</small></td><td>' + (y == null ? '—' : fmt(y)) + '</td><td><b class="jh-p-score">' + (r.score == null ? '—' : r.score) + '</b></td></tr>'; }).join('') + '</tbody></table>';
    var cards = res.map(function (r) {
      var j = r.job, o = offer(j), id = esc(j.id), dl = JH.daysUntil(o.decide);
      var inp = function (k, label, type, extra) { return '<label>' + label + '<input id="jh-of-' + k + '-' + id + '" data-of="' + k + '" data-id="' + id + '" type="' + type + '" value="' + esc(o[k] == null ? '' : o[k]) + '"' + (extra || '') + '></label>'; };
      var sel = function (k, label, opts) { return '<label>' + label + '<select id="jh-of-' + k + '-' + id + '" data-of="' + k + '" data-id="' + id + '">' + opts.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(o[k] == null ? '' : o[k]) === String(x[0]) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join('') + '</select></label>'; };
      var five = [['', '—'], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4'], ['5', '5']];
      return '<div class="jh-p-offer' + (j.id === best ? ' best' : '') + '" data-offer-id="' + id + '"><div class="jh-p-ohead"><b>' + esc(j.title) + '</b> <span>' + esc(j.company) + '</span>' + (j.id === best ? '<em class="jh-p-badge">' + T('الأفضل', 'Best') + '</em>' : '') + (j.status === 'interview' ? '<em class="jh-p-tag">' + T('لسه مقابلة', 'interview') + '</em>' : '') + '<b class="jh-p-score">' + (r.score == null ? '—' : r.score) + '</b></div>' +
        (dl != null ? '<p class="jh-p-dl' + (dl <= 3 ? ' soon' : '') + '"><i class="fas fa-hourglass-half"></i> ' + (dl < 0 ? T('ميعاد الرد عدّى', 'Decision date passed') : dl === 0 ? T('لازم ترد النهارده', 'Decide today') : T('باقي ' + dl + ' يوم للرد', dl + ' day(s) left to decide')) + '</p>' : '') +
        '<div class="jh-p-grid">' +
        inp('base', T('المرتب السنوي', 'Yearly base salary'), 'number', ' min="0" step="any" inputmode="decimal"') +
        sel('cur', T('العملة', 'Currency'), CURS.map(function (c) { return [c, c]; })) +
        ((o.cur || cur) !== cur ? inp('rate', T('سعر التحويل لـ ', 'Rate to ') + esc(cur), 'number', ' min="0" step="any"') : '') +
        inp('bonus', T('بونص سنوي', 'Yearly bonus'), 'number', ' min="0" step="any"') +
        sel('benefits', T('المزايا (1-5)', 'Benefits (1-5)'), five) +
        sel('remote', T('عن بُعد', 'Remote'), [['', '—'], ['yes', T('كامل', 'Yes')], ['hybrid', T('هايبرد', 'Hybrid')], ['no', T('من المكتب', 'No')]]) +
        (o.remote === 'yes' ? '' : inp('commute', T('المواصلات (دقيقة)', 'Commute (min)'), 'number', ' min="0" max="600"')) +
        sel('growth', T('التطوّر (1-5)', 'Growth (1-5)'), five) + sel('team', T('الفريق (1-5)', 'Team (1-5)'), five) +
        inp('start', T('تاريخ البدء', 'Start date'), 'date') + inp('decide', T('آخر ميعاد للرد', 'Decide by'), 'date') +
        '</div>' +
        (r.missingRate ? '<p class="jh-p-warn">' + T('حط سعر التحويل علشان المرتب يدخل في المقارنة', 'Add the exchange rate so the salary counts') + '</p>' : '') +
        (r.rows.length ? '<ul class="jh-p-break">' + r.rows.map(function (x) { return '<li><span>' + esc(x.name) + ' <small>×' + x.w + '</small></span><i><b style="width:' + Math.round(x.v * 100) + '%"></b></i><span>' + x.pts + '</span></li>'; }).join('') + '</ul>' : '<p class="jh-p-hint">' + T('املأ البيانات علشان تتحسب النقاط.', 'Fill in the details to get a score.') + '</p>') +
        '</div>';
    }).join('');
    ov.innerHTML = head + '<p class="jh-p-hint">' + T('النقاط من 100 = متوسط موزون للمعايير اللي ملّيتها. الأوزان من ', 'Score out of 100 = weighted average of the filled criteria. Change weights in ') + '<button type="button" class="jh-p-link" data-oc="settings">' + T('الإعدادات', 'Settings') + '</button>.</p>' + rank + '<div class="jh-p-offers">' + cards + '</div></div>';
    if (focusId) { var el = $(focusId); if (el) el.focus(); }
  }
  function dash() {
    var page = $('dashboardPage'), box = $('jh-prep-dash');
    var list = offerJobs(), soon = JH.jobs().filter(function (j) { return j.status === 'interview' && showsPanel(j); });
    if (!page || G('offersBtn') === false || (!list.length && !soon.length)) { if (box) box.remove(); return; }
    if (!box) {
      box = document.createElement('div'); box.id = 'jh-prep-dash'; box.className = 'jh-p-dash'; box.dir = DIR;
      box.addEventListener('click', function (e) { if (e.target.closest('[data-oc=open]')) openOffers(); var o = e.target.closest('[data-oc=job]'); if (o && typeof window.openJobDetails === 'function') window.openJobDetails(+o.dataset.id || o.dataset.id); });
      var grid = page.querySelector('.stats-grid'); if (grid && grid.parentNode) grid.parentNode.insertBefore(box, grid.nextSibling); else page.appendChild(box);
    }
    var low = soon.map(function (j) { return { j: j, p: progress(j).pct }; }).sort(function (a, b) { return a.p - b.p; }).slice(0, 3);
    box.innerHTML = '<span class="jh-p-dt"><i class="fas fa-user-tie"></i> ' + (list.length ? T(list.length + ' عرض', list.length + ' offer(s)') : T('مقابلات', 'Interviews')) + '</span>' +
      low.map(function (x) { return '<button type="button" class="jh-p-chip" data-oc="job" data-id="' + esc(x.j.id) + '">' + esc(x.j.company) + ' <b>' + x.p + '%</b></button>'; }).join('') +
      (list.length ? '<button type="button" class="btn-primary" data-oc="open"><i class="fas fa-balance-scale"></i> ' + T('قارن العروض', 'Compare offers') + '</button>' : '');
  }
  JH.on('dashboard', dash); JH.on('change', function () { dash(); paintOffers(); companies(); network(); });

  /* ---------- 3) جهات الاتصال لكل شركة ---------- */
  function key(s) { return one(s).toLowerCase(); }
  function people(company) {
    var own = Array.isArray(company.contacts) ? company.contacts : [], k = key(company.name), seen = {}, out = [];
    own.forEach(function (c) { out.push({ c: c, own: true }); seen[key(c.email || c.name)] = 1; });
    JH.jobs().forEach(function (j) {
      if (key(j.company) !== k || !(j.contactName || j.contactEmail)) return;
      var id = key(j.contactEmail || j.contactName); if (seen[id]) return; seen[id] = 1;
      out.push({ c: { name: j.contactName || '', email: j.contactEmail || '', link: j.contactLink || '', role: '', notes: '', last: j.lastFollowUp || '' }, job: j });
    });
    return out;
  }
  function companies() {
    var grid = $('companiesGrid'); if (!grid || typeof mockCompanies === 'undefined') return;
    Array.prototype.forEach.call(grid.querySelectorAll('.jh-p-people'), function (b) { b.remove(); });
    if (G('peopleBtn') === false) return;
    var cards = grid.querySelectorAll('.company-card');
    mockCompanies.forEach(function (c, i) {
      var card = cards[i]; if (!card) return; var n = people(c).length;
      var b = document.createElement('button'); b.type = 'button'; b.className = 'jh-p-people'; b.dataset.cid = c.id;
      b.innerHTML = '<i class="fas fa-users"></i> ' + T('الناس', 'People') + ' <b>' + n + '</b>'; b.setAttribute('aria-label', T('جهات الاتصال في ', 'Contacts at ') + one(c.name));
      card.appendChild(b);
    });
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.jh-p-people'); if (!b) return; e.stopPropagation(); e.preventDefault(); openPeople(b.dataset.cid); }, true);
  if (typeof window.renderCompanies === 'function') { var rc = window.renderCompanies; window.renderCompanies = function () { var r = rc.apply(this, arguments); try { companies(); } catch (err) { console.error('[JH prep]', err); } return r; }; }
  /* المخزن: جهات اتصال الشركة على company.contacts (بتتحفظ مع بيانات التطبيق)، واللي مالهاش شركة متسجّلة في prefs «netContacts» */
  var TYPES = [['recruiter', T('مسؤول توظيف', 'Recruiter')], ['mentor', T('منتور', 'Mentor')], ['peer', T('زميل', 'Peer')], ['alumni', T('خريج نفس الجامعة', 'Alumni')], ['other', T('تاني', 'Other')]];
  function typeName(t) { var x = TYPES.filter(function (y) { return y[0] === t; })[0]; return x ? x[1] : ''; }
  function company(id) { return (typeof mockCompanies !== 'undefined' ? mockCompanies : []).find(function (c) { return String(c.id) === String(id); }) || null; }
  function companyByName(n) { var k = key(n); return k ? (typeof mockCompanies !== 'undefined' ? mockCompanies : []).find(function (c) { return key(c.name) === k; }) || null : null; }
  function net() { var a = G('netContacts'); return Array.isArray(a) ? a : []; }
  function allContacts() {
    var out = [], seen = {};
    (typeof mockCompanies !== 'undefined' ? mockCompanies : []).forEach(function (co) { (Array.isArray(co.contacts) ? co.contacts : []).forEach(function (c, i) { out.push({ c: c, company: co.name, ref: { src: 'co', cid: co.id, i: i } }); seen[key(co.name) + '|' + key(c.email || c.name)] = 1; }); });
    net().forEach(function (c, i) { out.push({ c: c, company: c.company || '', ref: { src: 'net', i: i } }); seen[key(c.company) + '|' + key(c.email || c.name)] = 1; });
    JH.jobs().forEach(function (j) {
      if (!(j.contactName || j.contactEmail)) return; var id = key(j.company) + '|' + key(j.contactEmail || j.contactName); if (seen[id]) return; seen[id] = 1;
      out.push({ c: { name: j.contactName || '', email: j.contactEmail || '', link: j.contactLink || '', role: '', type: 'recruiter', notes: '', last: j.lastFollowUp || '' }, company: j.company || '', job: j });
    });
    return out;
  }
  function getRef(r) { if (!r) return null; if (r.src === 'net') return net()[r.i] || null; var co = company(r.cid); return co && Array.isArray(co.contacts) ? co.contacts[r.i] || null : null; }
  function delRef(r) { if (r.src === 'net') { var a = net().slice(); a.splice(r.i, 1); JH.set('netContacts', a); } else { var co = company(r.cid); if (co && co.contacts) co.contacts.splice(r.i, 1); JH.save(); } }
  function saveRef(r, p) {   // r = null → جديد
    var co = p.company !== undefined ? companyByName(p.company) : null;
    if (r) { // تعديل: لو اتغيّرت الشركة يتنقل
      var cur = getRef(r); if (!cur) r = null;
      else if (r.src === 'co' && (p.company === undefined || (co && String(co.id) === String(r.cid)))) { delete p.company; company(r.cid).contacts[r.i] = p; JH.save(); return; }
      else if (r.src === 'net' && !co) { var a = net().slice(); a[r.i] = p; JH.set('netContacts', a); return; }
      else delRef(r);
    }
    if (p.company === undefined && pvId != null) co = company(pvId);
    if (co) { delete p.company; if (!Array.isArray(co.contacts)) co.contacts = []; co.contacts.push(p); JH.save(); }
    else { var b = net().slice(); b.push(p); JH.set('netContacts', b); }
  }
  var pv = null, pvId = null, editRef = null;
  function openPeople(id, ref) {
    pvId = id == null ? null : id; editRef = ref || null;
    if (!pv) {
      pv = document.createElement('div'); pv.id = 'jh-people'; pv.className = 'jh-p-ov'; pv.dir = DIR; pv.setAttribute('role', 'dialog'); pv.setAttribute('aria-modal', 'true'); pv.setAttribute('aria-labelledby', 'jh-people-h');
      document.body.appendChild(pv);
      pv.addEventListener('click', onPeopleClick); pv.addEventListener('submit', onPeopleSubmit);
    }
    pv.hidden = false; document.documentElement.classList.add('jh-p-lock'); paintPeople();
    var n = pv.querySelector(pvId == null ? 'input[name=name]' : '[data-pp=close]'); if (n) n.focus();
  }
  function closePeople() { if (pv) { pv.hidden = true; document.documentElement.classList.remove('jh-p-lock'); } }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pv && !pv.hidden) closePeople(); });
  function personRow(x) {
    var p = x.c, link = httpUrl(p.link), ago = JH.daysSince(p.last), r = x.ref ? esc(JSON.stringify(x.ref)) : '';
    return '<li><div><b>' + esc(p.name || p.email) + '</b>' + (p.role ? ' <small>' + esc(p.role) + '</small>' : '') + (p.type ? ' <em class="jh-p-tag t-' + esc(p.type) + '">' + esc(typeName(p.type)) + '</em>' : '') +
      (x.job ? ' <em class="jh-p-tag">' + T('من وظيفة: ', 'from job: ') + esc(x.job.title) + '</em>' : '') +
      '<div class="jh-p-pmeta">' + (p.email ? '<a href="mailto:' + esc(p.email) + '" dir="ltr">' + esc(p.email) + '</a>' : '') + (link ? '<a href="' + esc(link) + '" target="_blank" rel="noopener">' + T('البروفايل', 'Profile') + '</a>' : '') + (ago != null ? '<span>' + (ago === 0 ? T('اتواصلت النهارده', 'contacted today') : ago > 0 ? T('آخر تواصل من ' + ago + ' يوم', 'last contact ' + ago + 'd ago') : '') + '</span>' : '') + (p.meeting ? '<span><i class="far fa-calendar"></i> ' + esc(p.meeting) + '</span>' : '') + (p.referral ? '<span class="jh-p-ref">' + T('رشّحني', 'Referral') + '</span>' : '') + '</div>' +
      (p.notes ? '<p>' + esc(p.notes) + '</p>' : '') + '</div>' +
      (x.ref ? '<div class="jh-p-pbtns"><button type="button" class="btn-secondary" data-pp="today" data-ref="' + r + '" title="' + T('سجّل إنك اتواصلت النهارده', 'Mark contacted today') + '" aria-label="' + T('اتواصلت النهارده', 'Contacted today') + '"><i class="fas fa-check"></i></button><button type="button" class="btn-secondary" data-pp="edit" data-ref="' + r + '" aria-label="' + T('عدّل', 'Edit') + '"><i class="fas fa-pen"></i></button><button type="button" class="btn-secondary" data-pp="del" data-ref="' + r + '" aria-label="' + T('امسح', 'Delete') + '"><i class="fas fa-trash"></i></button></div>' : '') + '</li>';
  }
  function paintPeople() {
    if (!pv) return; var c = pvId != null ? company(pvId) : null; if (pvId != null && !c) return closePeople();
    var list = c ? people(c).map(function (x) { return x.own ? { c: x.c, ref: { src: 'co', cid: c.id, i: c.contacts.indexOf(x.c) } } : x; }) : [], f = getRef(editRef) || {}, ed = !!getRef(editRef);
    var coName = editRef && editRef.src === 'co' ? (company(editRef.cid) || {}).name : f.company;
    pv.innerHTML = '<div class="jh-p-box jh-p-small"><div class="jh-p-head"><h3 id="jh-people-h"><i class="fas fa-users"></i> ' + (c ? T('الناس في ', 'People at ') + esc(c.name) : ed ? T('تعديل جهة اتصال', 'Edit contact') : T('جهة اتصال جديدة', 'New contact')) + '</h3><button type="button" class="jh-p-close" data-pp="close" aria-label="' + T('اقفل', 'Close') + '">&times;</button></div>' +
      (c ? (list.length ? '<ul class="jh-p-plist">' + list.map(personRow).join('') + '</ul>' : '<p class="jh-p-hint">' + T('لسه مفيش حد. ضيف المسؤول عن التوظيف أو حد تعرفه هناك.', 'Nobody yet. Add a recruiter or someone you know there.') + '</p>') : '') +
      '<form class="jh-p-pform" autocomplete="off"><b>' + (ed ? T('تعديل', 'Edit contact') : T('ضيف شخص', 'Add a person')) + '</b><div class="jh-p-grid">' +
      '<label>' + T('الاسم', 'Name') + '<input name="name" required maxlength="80" value="' + esc(f.name || '') + '"></label>' +
      '<label>' + T('الدور', 'Role') + '<input name="role" maxlength="80" value="' + esc(f.role || '') + '" placeholder="Recruiter"></label>' +
      '<label>' + T('النوع', 'Type') + '<select name="type">' + TYPES.map(function (t) { return '<option value="' + t[0] + '"' + ((f.type || 'recruiter') === t[0] ? ' selected' : '') + '>' + esc(t[1]) + '</option>'; }).join('') + '</select></label>' +
      (c ? '' : '<label>' + T('الشركة', 'Company') + '<input name="company" maxlength="80" list="jh-p-colist" value="' + esc(coName || '') + '"><datalist id="jh-p-colist">' + (typeof mockCompanies !== 'undefined' ? mockCompanies : []).map(function (x) { return '<option value="' + esc(x.name) + '">'; }).join('') + '</datalist></label>') +
      '<label>' + T('الإيميل', 'Email') + '<input name="email" type="email" maxlength="120" dir="ltr" value="' + esc(f.email || '') + '"></label>' +
      '<label>LinkedIn<input name="link" type="text" inputmode="url" maxlength="300" dir="ltr" value="' + esc(f.link || '') + '"></label>' +
      '<label>' + T('آخر تواصل', 'Last contacted') + '<input name="last" type="date" value="' + esc(f.last || '') + '"></label>' +
      '<label>' + T('ميعاد مقابلة/مكالمة', 'Meeting on') + '<input name="meeting" type="date" value="' + esc(f.meeting || '') + '"></label>' +
      '<label class="jh-p-chk"><input name="referral" type="checkbox"' + (f.referral ? ' checked' : '') + '> ' + T('رشّحني لوظيفة', 'Gave me a referral') + '</label>' +
      '</div><label class="jh-p-full">' + T('ملاحظات', 'Notes') + '<textarea name="notes" rows="2" maxlength="1000">' + esc(f.notes || '') + '</textarea></label>' +
      '<div class="jh-p-actions"><button type="submit" class="btn-primary">' + (ed ? T('احفظ', 'Save') : T('أضف', 'Add')) + '</button>' + (ed && c ? '<button type="button" class="btn-secondary" data-pp="cancel">' + T('إلغاء', 'Cancel') + '</button>' : '') + '</div></form></div>';
  }
  function afterContacts() { companies(); network(); }
  function onPeopleClick(e) {
    if (e.target === pv || e.target.closest('[data-pp=close]')) return closePeople();
    var b = e.target.closest('[data-pp]'); if (!b) return; var ref = null; try { ref = b.dataset.ref ? JSON.parse(b.dataset.ref) : null; } catch (_) {}
    if (b.dataset.pp === 'del' && ref) { if (!window.confirm(T('تمسح الشخص ده؟', 'Delete this contact?'))) return; delRef(ref); editRef = null; paintPeople(); afterContacts(); }
    else if (b.dataset.pp === 'edit' && ref) { editRef = ref; paintPeople(); var n = pv.querySelector('input[name=name]'); if (n) n.focus(); }
    else if (b.dataset.pp === 'today' && ref) { var p = getRef(ref); if (p) { p = Object.assign({}, p, { last: JH.today() }); if (ref.src === 'net') { var a = net().slice(); a[ref.i] = p; JH.set('netContacts', a); } else { company(ref.cid).contacts[ref.i] = p; JH.save(); } paintPeople(); afterContacts(); } }
    else if (b.dataset.pp === 'cancel') { editRef = null; paintPeople(); }
  }
  function onPeopleSubmit(e) {
    e.preventDefault(); var f = e.target, g = function (n) { return f.elements[n] ? f.elements[n].value : ''; }, d = function (n) { return /^\d{4}-\d{2}-\d{2}$/.test(g(n)) ? g(n) : ''; };
    var p = { name: one(g('name'), 80), role: one(g('role'), 80), type: TYPES.some(function (t) { return t[0] === g('type'); }) ? g('type') : 'other', email: one(g('email'), 120), link: httpUrl(g('link')), last: d('last'), meeting: d('meeting'), referral: !!(f.elements.referral && f.elements.referral.checked), notes: clean(g('notes'), 1000) };
    if (f.elements.company) p.company = one(g('company'), 80);
    if (!p.name) return f.elements.name.focus();
    if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) { JH.toast(T('الإيميل مش صحيح', 'That email doesn’t look right'), 'error'); return f.elements.email.focus(); }
    saveRef(getRef(editRef) ? editRef : null, p);
    editRef = null; JH.toast(T('اتحفظ', 'Saved'), 'success'); afterContacts();
    if (pvId == null) closePeople(); else paintPeople();
  }

  /* ---------- شبكة العلاقات في صفحة Career Development (كانت قائمة وهمية وأرقام 24/3/2 ثابتة، والبحث والفلتر دوال مش موجودة) ---------- */
  function demoOn() { var off = false; try { off = localStorage.getItem('samplesOff') === '1'; } catch (_) {} return !!(window.JHPlus && !JHPlus.restored) && !off; }
  var FILTER = { mentors: 'mentor', peers: 'peer', recruiters: 'recruiter', alumni: 'alumni' };
  function network() {
    var box = $('contactsList'); if (!box) return;
    var all = allContacts();
    if (!all.length && demoOn() && origNet) { try { origNet(); } catch (_) {} box.dataset.jhSample = '1'; return; }
    delete box.dataset.jhSample;
    var q = key(($('contactSearchInput') || {}).value), ft = FILTER[($('contactFilterSelect') || {}).value] || '', today = JH.today();
    var set = function (id, v) { var el = $(id); if (el) el.textContent = v; };
    set('totalContacts', all.length); set('meetingsScheduled', all.filter(function (x) { return x.c.meeting && x.c.meeting >= today; }).length); set('referralsReceived', all.filter(function (x) { return x.c.referral; }).length);
    var list = all.filter(function (x) { return (!ft || (x.c.type || 'other') === ft) && (!q || key([x.c.name, x.c.role, x.c.email, x.company, x.c.notes].join(' ')).indexOf(q) >= 0); });
    box.dir = DIR;
    if (!list.length) { box.innerHTML = '<div class="jh-p-nempty"><p>' + (all.length ? T('مفيش نتايج للبحث ده.', 'No contacts match.') : T('لسه مفيش جهات اتصال. ضيف مسؤولين توظيف، منتورز، أو زمايل.', 'No contacts yet. Add recruiters, mentors or peers.')) + '</p>' + (all.length ? '' : '<button type="button" class="btn-primary" data-nc="add"><i class="fas fa-plus"></i> ' + T('ضيف جهة اتصال', 'Add contact') + '</button>') + '</div>'; return; }
    box.innerHTML = list.map(function (x) {
      var p = x.c, ini = one(p.name || p.email || '?').split(' ').map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase(), link = httpUrl(p.link);
      return '<div class="contact-card jh-p-ncard"><div class="contact-header"><div class="contact-avatar">' + esc(ini) + '</div><div class="contact-info"><h4>' + esc(p.name || p.email) + '</h4><p>' + esc([p.role, x.company].filter(Boolean).join(' @ ')) + '</p>' +
        '<p class="jh-p-pmeta">' + (p.type ? '<em class="jh-p-tag t-' + esc(p.type) + '">' + esc(typeName(p.type)) + '</em>' : '') + (p.meeting ? '<span><i class="far fa-calendar"></i> ' + esc(p.meeting) + '</span>' : '') + (p.referral ? '<span class="jh-p-ref">' + T('رشّحني', 'Referral') + '</span>' : '') + '</p></div></div>' +
        '<div class="contact-actions">' + (p.email ? '<a class="btn-secondary" href="mailto:' + esc(p.email) + '"><i class="fas fa-envelope"></i> ' + T('إيميل', 'Email') + '</a>' : '') + (link ? '<a class="btn-secondary" href="' + esc(link) + '" target="_blank" rel="noopener"><i class="fab fa-linkedin"></i></a>' : '') +
        (x.ref ? '<button type="button" class="btn-primary" data-nc="edit" data-ref="' + esc(JSON.stringify(x.ref)) + '"><i class="fas fa-pen"></i> ' + T('عدّل', 'Edit') + '</button>' : (x.job ? '<button type="button" class="btn-secondary" data-nc="job" data-id="' + esc(x.job.id) + '">' + T('الوظيفة', 'Open job') + '</button>' : '')) + '</div></div>';
    }).join('');
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#contactsList [data-nc]'); if (!b) return;
    if (b.dataset.nc === 'add') return openPeople(null);
    if (b.dataset.nc === 'edit') { var r = null; try { r = JSON.parse(b.dataset.ref); } catch (_) {} return openPeople(null, r); }
    if (b.dataset.nc === 'job' && typeof window.openJobDetails === 'function') window.openJobDetails(+b.dataset.id || b.dataset.id);
  });
  var origNet = typeof window.renderNetworkingHub === 'function' ? window.renderNetworkingHub : null;
  window.renderNetworkingHub = network;
  window.addNetworkingContact = function () { openPeople(null); };
  window.searchContacts = network;
  window.filterContacts = network;
  window.showOfferComparisonModal = function () { openOffers(); };

  window.JHPrep = { open: openOffers, close: closeOffers, score: scoreAll, weights: weights, people: people, contacts: allContacts, network: network, openPeople: openPeople, progress: progress, checklist: checklist, roleQs: roleQs, sheet: sheet, dash: dash };
  function boot() { dash(); companies(); if ($('careerDevelopmentPage') && $('careerDevelopmentPage').style.display !== 'none') network(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 50); }); else setTimeout(boot, 50);
})();
