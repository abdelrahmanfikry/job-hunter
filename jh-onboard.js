/* jh-onboard.js — أول مرة تفتح Job Hunter:
   1) معالج إعداد قصير (اللغة، اسمك ووظيفتك ومدينتك، مهاراتك، هدفك الأسبوعي والمتابعة، تبدأ ببياناتك ولا بالتجريبية).
   2) الزائر الجديد خالص بيبدأ بالعربي (اللي اختار English قبل كده بيفضل English).
   3) صفحات فاضية بتقولك تعمل إيه بدل جدول فاضي.
   كل المفاتيح هي نفس مفاتيح الإضافات (JH prefs / Kit) — مفيش تخزين جديد غير onboarded و onbStep و targetRole. */
(function () {
  if (!window.JH || window.JHOnboard) return;
  var T = JH.T, esc = JH.esc, $ = function (id) { return document.getElementById(id); };
  var KIT_KEY = 'kit:job-hunter';

  /* ---------- مين ده؟ (بيتقري قبل أي حاجة تتكتب) ---------- */
  function raw(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
  function rawObj(k) { try { return JSON.parse(raw(k) || '{}') || {}; } catch (_) { return {}; } }
  var prefs0 = rawObj('job-hunter:prefs'), kit0 = rawObj(KIT_KEY);
  var hasData = !!raw('job-hunter:data') || !!(window.JHPlus && JHPlus.restored);
  var fresh = !hasData && !Object.keys(prefs0).length && !kit0.uiLang;
  var inWizard = prefs0.onboarded !== true && typeof prefs0.onbStep === 'number';

  /* ---------- 2) العربي افتراضي للزائر الجديد بس ---------- */
  // jh-i18n بيقرا اللغة وقت التحميل، فلازم إعادة تحميل مرة واحدة. بعدها uiLang بقى مكتوب، فمفيش لفّ.
  if (fresh && window.JHI18n && JHI18n.lang !== 'ar') {
    var once = false; try { once = sessionStorage.getItem('jh-onb-lang') === '1'; } catch (_) {}
    if (!once) {
      try { sessionStorage.setItem('jh-onb-lang', '1'); } catch (_) {}
      try { var k = rawObj(KIT_KEY); k.uiLang = 'ar'; localStorage.setItem(KIT_KEY, JSON.stringify(k)); } catch (_) {}
      JH.set('onbStep', 0);
      location.reload();
      window.JHOnboard = { reloading: true };
      return;
    }
  }

  /* ---------- إعدادات «البداية» ---------- */
  JH.settings.add({ id: 'onboard', title: T('البداية', 'Getting started'), icon: 'fa-flag-checkered', items: [
    { key: 'emptyHints', type: 'toggle', default: true, label: T('إرشادات الصفحات الفاضية', 'Guidance on empty pages'), hint: T('لما صفحة مفيهاش بيانات بتقولك تبدأ منين', 'When a page has no data, show what to do first') },
    { key: 'onbRestart', type: 'action', label: T('ابدأ الإعداد من الأول', 'Restart setup'), run: function () { JH.set('onboarded', false); JH.set('onbStep', 0); closeSettings(); open(0); } }
  ] });
  function closeSettings() { try { if (typeof window.closeSettingsModal === 'function') window.closeSettingsModal(); } catch (_) {} var m = $('settingsModal'); if (m) { m.classList.remove('show'); m.style.display = ''; } }

  /* ---------- 1) المعالج ---------- */
  var STEPS = [
    { id: 'lang', t: T('اللغة', 'Language') },
    { id: 'you', t: T('عنك', 'About you') },
    { id: 'skills', t: T('مهاراتك', 'Your skills') },
    { id: 'goal', t: T('هدفك', 'Your goal') },
    { id: 'start', t: T('البداية', 'Start') }
  ];
  var SUGGEST = {
    base: ['Communication', 'Teamwork', 'Problem solving', 'English', 'Excel'],
    front: ['JavaScript', 'TypeScript', 'React', 'HTML', 'CSS', 'Git', 'Figma'],
    back: ['Node.js', 'Python', 'SQL', 'REST', 'Docker', 'Git', 'Linux'],
    data: ['SQL', 'Python', 'Excel', 'Power BI', 'Statistics', 'Pandas', 'Tableau'],
    design: ['Figma', 'UI design', 'UX research', 'Prototyping', 'Adobe XD', 'Photoshop'],
    qa: ['Manual testing', 'Test cases', 'Selenium', 'Cypress', 'Jira', 'SQL'],
    erp: ['Odoo', 'Python', 'PostgreSQL', 'ERP', 'Accounting', 'XML'],
    pm: ['Agile', 'Scrum', 'Jira', 'Roadmaps', 'Stakeholder management', 'Excel']
  };
  function suggestFor(role) {
    var r = String(role || '').toLowerCase(), k = 'base';
    if (/front|react|web|ui dev|واجه/.test(r)) k = 'front'; else if (/back|node|api|server|full/.test(r)) k = 'back';
    else if (/data|analy|بيانات|bi\b/.test(r)) k = 'data'; else if (/design|ux|ui|مصمم|تصميم/.test(r)) k = 'design';
    else if (/qa|test|اختبار/.test(r)) k = 'qa'; else if (/odoo|erp|أودو/.test(r)) k = 'erp'; else if (/product|project|pm|مدير/.test(r)) k = 'pm';
    return SUGGEST[k].concat(k === 'base' ? [] : SUGGEST.base.slice(0, 3));
  }
  function skills() { return String(JH.get('mySkills') || '').split(/[,\n]/).map(function (s) { return s.trim(); }).filter(Boolean); }
  function setSkills(list) { var seen = {}, out = []; list.forEach(function (s) { var k = s.toLowerCase(); if (s && !seen[k]) { seen[k] = 1; out.push(s); } }); JH.set('mySkills', out.join(', ')); }
  function kitGet(k, d) { try { var v = window.Kit && Kit.get ? Kit.get(k) : undefined; return v == null ? d : v; } catch (_) { return d; } }
  function lang() { return window.JHI18n ? JHI18n.lang : (kitGet('uiLang', 'en') === 'ar' ? 'ar' : 'en'); }

  var box, step = 0, lastFocus = null;
  function open(n) {
    step = Math.max(0, Math.min(STEPS.length - 1, n | 0));
    lastFocus = document.activeElement;
    if (!box) {
      box = document.createElement('div'); box.id = 'jh-onboard'; box.className = 'jh-onb';
      box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'jh-onb-title');
      box.dir = lang() === 'ar' ? 'rtl' : 'ltr';
      box.addEventListener('click', onClick); box.addEventListener('keydown', onKey); box.addEventListener('submit', function (e) { e.preventDefault(); next(); });
      document.body.appendChild(box);
    }
    document.body.classList.add('jh-onb-open');
    JH.set('onbStep', step); paint();
  }
  function close(done) {
    if (done) { JH.set('onboarded', true); JH.set('onbStep', null); }
    if (box) { box.remove(); box = null; }
    document.body.classList.remove('jh-onb-open');
    try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch (_) {}
    empty();
  }
  function field(id, label, val, ph, type) {
    return '<label class="jh-onb-f" for="' + id + '"><span>' + esc(label) + '</span><input id="' + id + '" type="' + (type || 'text') + '" value="' + esc(val || '') + '" placeholder="' + esc(ph || '') + '" maxlength="80" autocomplete="off"></label>';
  }
  function body() {
    var s = STEPS[step].id, L = lang();
    if (s === 'lang') return '<h2 id="jh-onb-title">' + T('أهلًا بيك في Job Hunter', 'Welcome to Job Hunter') + '</h2>' +
      '<p class="jh-onb-sub">' + T('دقيقة واحدة نظبط فيها التطبيق على مقاسك. تقدر تغيّر أي حاجة بعدين من الإعدادات.', 'One minute to set things up for you. You can change anything later in Settings.') + '</p>' +
      '<div class="jh-onb-langs" role="radiogroup" aria-label="' + esc(T('اللغة', 'Language')) + '">' +
      '<button type="button" role="radio" class="jh-onb-lang" data-lang="ar" aria-checked="' + (L === 'ar') + '"><b>العربية</b><small>الواجهة من اليمين للشمال</small></button>' +
      '<button type="button" role="radio" class="jh-onb-lang" data-lang="en" aria-checked="' + (L === 'en') + '"><b>English</b><small>Left-to-right interface</small></button></div>';
    if (s === 'you') return '<h2 id="jh-onb-title">' + T('عرّفنا بيك', 'Tell us about you') + '</h2>' +
      '<p class="jh-onb-sub">' + T('بنستخدمهم في رسايل المتابعة والبحث عن وظايف. كله بيتحفظ على جهازك بس.', 'Used in follow-up emails and job search. Saved on this device only.') + '</p>' +
      field('jh-onb-name', T('اسمك', 'Your name'), JH.get('myName') || JH.get('negName'), T('مثلاً: عبدالرحمن فكري', 'e.g. Sara Ahmed')) +
      field('jh-onb-role', T('الوظيفة اللي بتدوّر عليها', 'The role you’re looking for'), JH.get('targetRole'), T('مثلاً: Frontend developer', 'e.g. Frontend developer')) +
      field('jh-onb-city', T('المدينة', 'City'), JH.get('searchLocation'), T('مثلاً: القاهرة', 'e.g. Cairo'));
    if (s === 'skills') {
      var mine = skills(), sug = suggestFor(JH.get('targetRole')).filter(function (x) { return mine.map(function (m) { return m.toLowerCase(); }).indexOf(x.toLowerCase()) < 0; });
      return '<h2 id="jh-onb-title">' + T('مهاراتك', 'Your skills') + '</h2>' +
        '<p class="jh-onb-sub">' + T('بنقارنها بكل وظيفة ونقولك نسبة التطابق والناقص. اكتب مهارة واضغط Enter.', 'We compare them with every job and show the match and what’s missing. Type a skill and press Enter.') + '</p>' +
        '<div class="jh-onb-chips" id="jh-onb-chips" aria-live="polite">' + mine.map(function (m, i) { return '<span class="jh-onb-chip">' + esc(m) + '<button type="button" data-rm="' + i + '" aria-label="' + esc(T('شيل ', 'Remove ') + m) + '">×</button></span>'; }).join('') + '</div>' +
        '<label class="jh-onb-f" for="jh-onb-skill"><span class="sr">' + T('مهارة جديدة', 'New skill') + '</span><input id="jh-onb-skill" type="text" maxlength="40" placeholder="' + esc(T('مثلاً: React', 'e.g. React')) + '" autocomplete="off"></label>' +
        (sug.length ? '<p class="jh-onb-hint">' + T('اقتراحات:', 'Suggestions:') + '</p><div class="jh-onb-sug">' + sug.map(function (x) { return '<button type="button" data-add="' + esc(x) + '">+ ' + esc(x) + '</button>'; }).join('') + '</div>' : '');
    }
    if (s === 'goal') {
      var fd = String(kitGet('followDays', '7')), opts = [['0', T('مش عايز تذكير', 'No reminder')], ['3', T('3 أيام', '3 days')], ['5', T('5 أيام', '5 days')], ['7', T('أسبوع', '1 week')], ['10', T('10 أيام', '10 days')], ['14', T('أسبوعين', '2 weeks')]];
      return '<h2 id="jh-onb-title">' + T('هدفك الأسبوعي', 'Your weekly goal') + '</h2>' +
        '<p class="jh-onb-sub">' + T('هدف صغير ثابت أحسن من دفعة كبيرة وتقف.', 'A small steady goal beats a big burst.') + '</p>' +
        '<label class="jh-onb-f" for="jh-onb-goal"><span>' + T('تقديمات في الأسبوع', 'Applications per week') + '</span>' +
        '<div class="jh-onb-num"><button type="button" data-n="-1" aria-label="' + esc(T('أقل', 'Fewer')) + '">−</button><input id="jh-onb-goal" type="number" min="0" max="50" value="' + esc(String(JH.get('weeklyGoal') == null ? 5 : JH.get('weeklyGoal'))) + '"><button type="button" data-n="1" aria-label="' + esc(T('أكتر', 'More')) + '">+</button></div></label>' +
        '<label class="jh-onb-f" for="jh-onb-follow"><span>' + T('فكّرني أتابع مع الشركة بعد', 'Remind me to follow up after') + '</span><select id="jh-onb-follow">' +
        opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === fd ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select></label>';
    }
    var hasSamples = (JH.jobs() || []).length > 0 && !JH.get('demoDismissed') && raw('samplesOff') !== '1';
    return '<h2 id="jh-onb-title">' + T('تبدأ إزاي؟', 'How do you want to start?') + '</h2>' +
      '<p class="jh-onb-sub">' + T('التطبيق فيه دلوقتي وظايف تجريبية علشان تشوفه شغّال.', 'The app has some sample jobs so you can see how it works.') + '</p>' +
      '<div class="jh-onb-starts">' +
      '<button type="button" class="jh-onb-start" data-start="own"><b>' + T('أبدأ ببياناتي', 'Start with my own data') + '</b><small>' + T('نمسح التجريبي وتضيف أول وظيفة', 'Clear the samples and add your first job') + '</small></button>' +
      (hasSamples ? '<button type="button" class="jh-onb-start" data-start="demo"><b>' + T('أتفرّج بالبيانات التجريبية', 'Explore with sample data') + '</b><small>' + T('تقدر تمسحها بعدين من الرئيسية', 'You can clear it later from the dashboard') + '</small></button>' : '') +
      '</div>';
  }
  function paint() {
    if (!box) return;
    var last = step === STEPS.length - 1;
    box.innerHTML = '<div class="jh-onb-card"><form novalidate>' +
      '<ol class="jh-onb-dots" aria-label="' + esc(T('الخطوات', 'Steps')) + '">' + STEPS.map(function (s, i) { return '<li class="' + (i < step ? 'done' : i === step ? 'on' : '') + '"' + (i === step ? ' aria-current="step"' : '') + '><span class="sr">' + (i + 1) + ' ' + esc(s.t) + '</span></li>'; }).join('') + '</ol>' +
      '<p class="jh-onb-count">' + T('خطوة ' + (step + 1) + ' من ' + STEPS.length, 'Step ' + (step + 1) + ' of ' + STEPS.length) + '</p>' +
      '<div class="jh-onb-body">' + body() + '</div>' +
      '<div class="jh-onb-nav">' +
      '<button type="button" class="jh-onb-skip" data-a="skip">' + T('تخطّي الإعداد', 'Skip setup') + '</button>' +
      '<span class="jh-onb-sp"></span>' +
      (step > 0 ? '<button type="button" class="btn-secondary" data-a="back">' + T('رجوع', 'Back') + '</button>' : '') +
      (last ? '' : '<button type="submit" class="btn-primary" data-a="next">' + T('التالي', 'Next') + '</button>') +
      '</div></form></div>';
    var f = box.querySelector('.jh-onb-body input, .jh-onb-body [aria-checked="true"], .jh-onb-body button, .jh-onb-nav .btn-primary');
    setTimeout(function () { try { (f || box.querySelector('button')).focus(); } catch (_) {} }, 0);
  }
  function v(id) { var e = $(id); return e ? String(e.value || '').trim() : ''; }
  function keep() {                                   // احفظ اللي في الخطوة الحالية قبل ما تتحرك
    var s = STEPS[step].id;
    if (s === 'you') {
      var name = v('jh-onb-name'), role = v('jh-onb-role'), city = v('jh-onb-city');
      if (name) { if (!JH.get('myName')) JH.set('myName', name); if (!JH.get('negName')) JH.set('negName', name); }
      JH.set('targetRole', role);
      if (city) JH.set('searchLocation', city);
    }
    if (s === 'skills') { var t = v('jh-onb-skill'); if (t) setSkills(skills().concat(t.split(',').map(function (x) { return x.trim(); }))); }
    if (s === 'goal') {
      var g = Math.max(0, Math.min(50, parseInt(v('jh-onb-goal'), 10) || 0)); JH.set('weeklyGoal', g);
      var fd = v('jh-onb-follow'); if (fd && window.Kit && Kit.set) Kit.set('followDays', fd);
    }
  }
  function next() { keep(); if (step < STEPS.length - 1) { step++; JH.set('onbStep', step); paint(); } }
  function back() { keep(); if (step > 0) { step--; JH.set('onbStep', step); paint(); } }
  function wipe() {                                   // نفس «Start with my own data» في بانر الرئيسية بالظبط (من غير تأكيد — المستخدم اختارها هنا)
    mockJobs.splice(0);
    if (typeof mockInternships !== 'undefined') mockInternships.splice(0);
    if (typeof mockCompanies !== 'undefined') mockCompanies.splice(0);
    if (typeof mockTasks !== 'undefined') mockTasks.splice(0);
    try { localStorage.setItem('samplesOff', '1'); if (typeof notificationSystem !== 'undefined') { notificationSystem.notifications = []; notificationSystem.saveToStorage(); notificationSystem.updateAllUI(); } } catch (_) {}
    JH.set('demoDismissed', true); if (window.Kit && Kit.set) Kit.set('persist', true, { quiet: true });
    JH.touch(); JH.rerender();
  }
  function onClick(e) {
    var b = e.target.closest('button'); if (!b || !box.contains(b)) return;
    if (b.dataset.a === 'skip') return close(true);
    if (b.dataset.a === 'back') return back();
    if (b.dataset.lang) {
      var want = b.dataset.lang;
      if (want === lang()) return next();
      JH.set('onbStep', 1);                            // بعد إعادة التحميل نكمّل من «عنك»
      if (window.JHI18n && JHI18n.setLang) JHI18n.setLang(want); else { if (window.Kit) Kit.set('uiLang', want); location.reload(); }
      b.setAttribute('aria-busy', 'true'); return;
    }
    if (b.dataset.add) { setSkills(skills().concat([b.dataset.add])); return paintKeepFocus('jh-onb-skill'); }
    if (b.dataset.rm != null) { var l = skills(); l.splice(+b.dataset.rm, 1); setSkills(l); return paintKeepFocus('jh-onb-skill'); }
    if (b.dataset.n) { var inp = $('jh-onb-goal'); inp.value = Math.max(0, Math.min(50, (parseInt(inp.value, 10) || 0) + (+b.dataset.n))); return; }
    if (b.dataset.start) {
      var own = b.dataset.start === 'own';
      if (own) wipe();
      close(true);
      if (typeof loadPage === 'function') loadPage('dashboard');
      JH.toast(own ? T('تمام — ضيف أول وظيفة', 'All set — add your first job') : T('تمام — اتفرّج براحتك', 'All set — have a look around'), 'success');
      if (own && typeof openAddJobModal === 'function') setTimeout(openAddJobModal, 250);
    }
  }
  function paintKeepFocus(id) { paint(); setTimeout(function () { var e = $(id); if (e) e.focus(); }, 0); }
  function onKey(e) {
    if (e.key === 'Escape') { e.preventDefault(); return close(true); }
    if (e.key === 'Enter' && e.target.id === 'jh-onb-skill') {
      e.preventDefault(); var t = e.target.value.trim();
      if (t) { setSkills(skills().concat(t.split(',').map(function (x) { return x.trim(); }))); paintKeepFocus('jh-onb-skill'); }
      return;
    }
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft' || e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.classList.contains('jh-onb-lang')) {
      e.preventDefault(); var all = [].slice.call(box.querySelectorAll('.jh-onb-lang')), i = all.indexOf(e.target); all[(i + 1) % all.length].focus(); return;
    }
    if (e.key === 'Tab') {                             // الفوكس مايخرجش برّه المعالج
      var f = [].slice.call(box.querySelectorAll('button, input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter(function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!f.length) return; var a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  }

  /* ---------- 3) الصفحات الفاضية ---------- */
  function sent() { return (JH.jobs() || []).filter(function (j) { return j.status && j.status !== 'saved'; }).length; }
  function calEmpty() {
    var ev = []; try { ev = (typeof getCalendarEvents === 'function' ? getCalendarEvents() : []) || []; } catch (_) {}
    return !ev.length && !(JH.jobs() || []).some(function (j) { return j.dateApplied || j.interviewAt || j.deadline; });
  }
  function act(a, label, icon, primary) { return '<button type="button" class="' + (primary ? 'btn-primary' : 'btn-secondary') + '" data-e="' + a + '"><i class="fas ' + icon + '" aria-hidden="true"></i> ' + esc(label) + '</button>'; }
  var PAGES = {
    jobs: { host: 'jobsPage', before: '#jobsGrid', hide: true, empty: function () { return !(JH.jobs() || []).length; }, icon: 'fa-briefcase',
      t: function () { return T('لسه مفيش وظايف', 'No jobs yet'); },
      p: function () { return T('ضيف كل وظيفة بتفكر تقدّم عليها — نتابعلك المراحل والمواعيد والمتابعة.', 'Add every job you’re considering — we’ll track stages, dates and follow-ups.'); },
      a: function () { return act('add', T('ضيف وظيفة', 'Add a job'), 'fa-plus', 1) + act('paste', T('الصق إعلان وظيفة', 'Paste a job post'), 'fa-paste') + ($('jh-o-import') || window.JHOutreach ? act('csv', T('استورد CSV', 'Import CSV'), 'fa-file-import') : '') + act('search', T('دوّر على وظايف', 'Search jobs'), 'fa-magnifying-glass'); } },
    internships: { host: 'internshipsPage', before: '#internshipsGrid', hide: true, empty: function () { return typeof mockInternships === 'undefined' || !mockInternships.length; }, icon: 'fa-graduation-cap',
      t: function () { return T('لسه مفيش تدريبات', 'No internships yet'); },
      p: function () { return T('لو بتدوّر على تدريب، ضيفه هنا زي الوظايف بالظبط.', 'Looking for an internship? Track it here just like a job.'); },
      a: function () { return act('addIntern', T('ضيف تدريب', 'Add an internship'), 'fa-plus', 1) + act('search', T('دوّر على تدريبات', 'Search internships'), 'fa-magnifying-glass'); } },
    companies: { host: 'companiesPage', before: '#companiesGrid', hide: true, empty: function () { return typeof mockCompanies === 'undefined' || !mockCompanies.length; }, icon: 'fa-building',
      t: function () { return T('لسه مفيش شركات', 'No companies yet'); },
      p: function () { return T('احفظ الشركات اللي نفسك تشتغل فيها والناس اللي تعرفهم هناك.', 'Keep the companies you’d like to work for and the people you know there.'); },
      a: function () { return act('addCompany', T('ضيف شركة', 'Add a company'), 'fa-plus', 1); } },
    savedJobs: { host: 'savedJobsPage', before: '#savedJobsGrid', hide: true, empty: function () { return !(JH.jobs() || []).some(function (j) { return j.status === 'saved'; }); }, icon: 'fa-bookmark',
      t: function () { return T('مفيش وظايف محفوظة', 'No saved jobs'); },
      p: function () { return T('أي وظيفة حالتها «محفوظة» بتظهر هنا لحد ما تقدّم عليها.', 'Jobs with the status “Saved” show up here until you apply.'); },
      a: function () { return act('add', T('ضيف وظيفة', 'Add a job'), 'fa-plus', 1) + act('search', T('دوّر على وظايف', 'Search jobs'), 'fa-magnifying-glass'); } },
    notifications: { host: 'notificationsPage', before: '#notificationsList', hide: true, empty: function () { return typeof notificationSystem === 'undefined' || !(notificationSystem.notifications || []).length; }, icon: 'fa-bell',
      t: function () { return T('مفيش إشعارات', 'No notifications'); },
      p: function () { return T('التذكير بالمتابعة والمقابلات وآخر مواعيد التقديم بيظهر هنا.', 'Reminders for follow-ups, interviews and deadlines show up here.'); },
      a: function () { return act('remind', T('إعدادات التذكير', 'Reminder settings'), 'fa-sliders', 1); } },
    calendar: { host: 'calendarPage', before: '#calendarContainer', hide: false, empty: calEmpty, icon: 'fa-calendar',
      t: function () { return T('التقويم فاضي', 'Your calendar is empty'); },
      p: function () { return T('مواعيد المقابلات وتواريخ التقديم بتظهر هنا لوحدها. أو ضيف ميعاد بنفسك.', 'Interview and application dates appear here automatically — or add an event yourself.'); },
      a: function () { return act('event', T('ضيف ميعاد', 'Add an event'), 'fa-plus', 1) + act('jobs', T('روح للوظايف', 'Go to jobs'), 'fa-briefcase'); } },
    analytics: { host: 'analyticsPage', top: true, hide: false, empty: function () { return sent() < 3; }, icon: 'fa-chart-line',
      t: function () { return T('التحليلات بتبان بعد 3 تقديمات', 'Analytics get useful after 3 applications'); },
      p: function () { var n = sent(); return T('بعت ' + n + ' لحد دلوقتي. كل ما تسجّل تقديمات أكتر، الأرقام تبقى أدق.', 'You’ve sent ' + n + ' so far. The more you log, the more accurate the numbers.'); },
      a: function () { return act('add', T('ضيف تقديم', 'Log an application'), 'fa-plus', 1); } }
  };
  function empty() {
    var on = JH.get('emptyHints') !== false && !box;
    Object.keys(PAGES).forEach(function (k) {
      var c = PAGES[k], host = $(c.host); if (!host) return;
      var id = 'jh-empty-' + k, el = $(id), show = on && c.empty();
      host.classList.toggle('jh-nodata', !!(show && c.hide));
      if (!show) { if (el) el.remove(); return; }
      if (!el) {
        el = document.createElement('section'); el.id = id; el.className = 'jh-empty'; el.setAttribute('aria-live', 'polite');
        el.addEventListener('click', onEmpty);
        var ref = c.before && host.querySelector(c.before);
        if (c.top || !ref) { var inner = host.querySelector('.p-6, .page-content') || host; inner.insertBefore(el, inner.firstChild); }
        else ref.parentNode.insertBefore(el, ref);
      }
      var html = '<div class="jh-empty-ic" aria-hidden="true"><i class="fas ' + c.icon + '"></i></div><div class="jh-empty-tx"><h3>' + esc(c.t()) + '</h3><p>' + esc(c.p()) + '</p><div class="jh-empty-acts">' + c.a() + '</div></div>';
      if (el.innerHTML !== html) el.innerHTML = html;
      el.dir = lang() === 'ar' ? 'rtl' : 'ltr';
    });
  }
  function onEmpty(e) {
    var b = e.target.closest('[data-e]'); if (!b) return; var a = b.dataset.e;
    if (a === 'add' && typeof openAddJobModal === 'function') openAddJobModal();
    else if (a === 'paste' && typeof openAddJobModal === 'function') { openAddJobModal(); setTimeout(function () { var p = $('jh-match-paste'); if (p && p.getAttribute('aria-expanded') !== 'true') p.click(); var t = document.querySelector('#jh-match-pastebox textarea'); if (t) t.focus(); }, 80); }
    else if (a === 'csv') { var c = $('jh-o-import'); if (c) c.click(); else if (typeof window.showBulkImportModal === 'function') window.showBulkImportModal(); }
    else if (a === 'search' && typeof loadPage === 'function') loadPage('search');
    else if (a === 'jobs' && typeof loadPage === 'function') loadPage('jobs');
    else if (a === 'addIntern' && typeof openAddInternshipModal === 'function') openAddInternshipModal();
    else if (a === 'addCompany' && typeof openAddCompanyModal === 'function') openAddCompanyModal();
    else if (a === 'event' && typeof openAddCalendarEventModal === 'function') openAddCalendarEventModal(JH.today ? JH.today() : undefined);
    else if (a === 'remind') JH.settings.open('remind');
  }
  var t0; function soon() { clearTimeout(t0); t0 = setTimeout(empty, 120); }
  JH.on('page', soon); JH.on('change', soon); JH.on('jobs:render', soon); JH.on('setting:emptyHints', soon);
  document.addEventListener('submit', function () { setTimeout(empty, 250); }, true);
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('button, .modal')) setTimeout(empty, 300); }, true);
  // الإضافات اللي بتعمل innerHTML للصفحة (renderCompanies…) ممكن تشيل الكارت؛ بنرجّعه
  ['renderCompanies', 'renderFilteredCompanies', 'renderInternships', 'renderFilteredInternships', 'renderSavedJobs', 'loadCalendar'].forEach(function (n) {
    var f = window[n]; if (typeof f !== 'function' || f.__jhOnb) return;
    var w = function () { var r = f.apply(this, arguments); soon(); return r; }; w.__jhOnb = true; window[n] = w;
  });

  /* ---------- البحث: الوظيفة المستهدفة تتكتب في خانة البحث لو فاضية ---------- */
  JH.on('page:search', function () { setTimeout(function () { var r = JH.get('targetRole'), k = $('jh-o-kw'); if (r && k && !k.value) { k.value = r; k.dispatchEvent(new Event('input', { bubbles: true })); } }, 60); });

  /* ---------- مين يشوف المعالج ---------- */
  function boot() {
    var p = rawObj('job-hunter:prefs');
    if (p.onboarded === true) return empty();
    if (hasData && !inWizard) { JH.set('onboarded', true); return empty(); }       // مستخدم قديم معاه بيانات: ولا مرة
    if (fresh || inWizard) return open(typeof p.onbStep === 'number' ? p.onbStep : 0);
    JH.set('onboarded', true); empty();                                              // مستخدم قديم غيّر إعدادات قبل كده
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);

  window.JHOnboard = { open: open, close: close, empty: empty, pages: PAGES, fresh: fresh, suggest: suggestFor };
})();
