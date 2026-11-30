/* jh-coach.js — يشغّل أجزاء صفحة AI Assistant اللي كانت زراير ميتة:
   مدرّب الشغل (شات بيرد من بياناتك الحقيقية + نصايح ثابتة، من غير نت)،
   تحليل السيرة الذاتية (txt / docx / pdf نصّي) واستخراج المهارات،
   وسكريبتات التفاوض الجاهزة. */
(function () {
  if (!window.JH || window.JHCoach) return;
  var T = JH.T, esc = JH.esc, $ = function (id) { return document.getElementById(id); };

  JH.settings.add({ id: 'coach', title: T('المساعد', 'Assistant'), icon: 'fa-robot', items: [
    { key: 'coachData', type: 'toggle', default: true, label: T('المدرّب يستخدم أرقامك', 'Coach uses your numbers'), hint: T('الردود بتتبني على وظايفك وتقديماتك المحفوظة على الجهاز', 'Answers use your saved jobs and applications (stays on this device)') },
    { key: 'coachKeep', type: 'toggle', default: true, label: T('احفظ المحادثة', 'Keep the chat history'), hint: T('آخر 40 رسالة', 'Last 40 messages') },
    { key: 'coachClear', type: 'action', label: T('امسح المحادثة', 'Clear the chat'), run: function () { JH.set('coachLog', []); paintLog(); JH.toast(T('اتمسحت', 'Cleared'), 'ok'); } },
    { key: 'negName', type: 'text', default: '', label: T('اسمك في سكريبتات التفاوض', 'Your name in negotiation scripts') },
    { key: 'negTarget', type: 'text', default: '', label: T('الراتب اللي بتستهدفه', 'Your target salary'), hint: T('مثلاً 25,000 EGP — بيتحط في السكريبتات', 'e.g. 25,000 EGP — used in the scripts') }
  ] });

  /* ---------- أرقام من بياناتك ---------- */
  function stats() {
    var jobs = JH.jobs() || [], c = { saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 };
    jobs.forEach(function (j) { if (c[j.status] !== undefined) c[j.status]++; });
    var sent = c.applied + c.interview + c.offer + c.rejected, replied = c.interview + c.offer + c.rejected;
    var due = (window.JHPlus && JHPlus.due) ? (JHPlus.due() || []).length : 0;
    var week = jobs.filter(function (j) { return j.status !== 'saved' && j.dateApplied && JH.daysSince(j.dateApplied) <= 6; }).length;
    var upcoming = jobs.filter(function (j) { return j.interviewAt && JH.parse(j.interviewAt) && JH.parse(j.interviewAt) >= new Date(); });
    return { c: c, sent: sent, rate: sent ? Math.round(replied / sent * 100) : 0, iv: sent ? Math.round((c.interview + c.offer) / sent * 100) : 0, due: due, week: week, upcoming: upcoming, total: jobs.length };
  }
  function skills() { var s = JH.get('mySkills'); return String(s || '').split(/[,\n]/).map(function (x) { return x.trim(); }).filter(Boolean); }

  /* ---------- قاعدة الإجابات ---------- */
  var KB = [
    { k: /resume|cv|سيرة|سي في/i, a: function (s) { return [T('سيرتك:', 'Your resume:'),
      T('• ابدأ كل نقطة بفعل (Built, Led, Reduced…) وحط رقم: %، وقت، فلوس، عدد مستخدمين.', '• Start each bullet with a verb (Built, Led, Reduced…) and add a number: %, time, money, users.'),
      T('• صفحة واحدة لو خبرتك أقل من 7 سنين، وأحدث شغل الأول.', '• One page under ~7 years of experience, newest first.'),
      T('• فصّل نسخة لكل وظيفة: خد كلمات الإعلان (افتح الوظيفة ← Job match يوريك الناقص).', '• Tailor a version per job: reuse the posting’s keywords (open a job → Job match shows what is missing).'),
      T('• حلّل ملفك من «Resume Analysis» تحت.', '• Run your file through “Resume Analysis” below.')].join('\n'); } },
    { k: /skill|learn|مهار|اتعلم/i, a: function (s) {
      var miss = {}, mine = skills().map(function (x) { return x.toLowerCase(); });
      (JH.jobs() || []).forEach(function (j) { (j.requirements || []).forEach(function (r) { var t = String(r).trim(); if (t && mine.indexOf(t.toLowerCase()) < 0) miss[t] = (miss[t] || 0) + 1; }); });
      var top = Object.keys(miss).sort(function (a, b) { return miss[b] - miss[a]; }).slice(0, 6);
      return top.length ? T('أكتر حاجات مطلوبة في وظايفك ومش في مهاراتك:\n', 'Most requested in your saved jobs and not in your skills:\n') + top.map(function (t) { return '• ' + t + ' (' + miss[t] + ')'; }).join('\n') + T('\nابدأ بأول واحدة — مشروع صغير يتحط في السيرة أحسن من كورس.', '\nStart with the first — a small project on your CV beats a course.')
        : T('مفيش متطلبات كفاية في وظايفك علشان أحسب. ضيف متطلبات للوظايف أو اكتب مهاراتك في Settings ← Smart tools ← Job match.', 'Not enough requirements in your jobs to compute this. Add requirements to jobs or fill your skills in Settings → Smart tools → Job match.'); } },
    { k: /interview|مقابل|انترفيو/i, a: function (s) { var u = s.upcoming.slice(0, 3).map(function (j) { return '• ' + j.title + ' — ' + j.company + ' (' + String(j.interviewAt).replace('T', ' ').slice(0, 16) + ')'; });
      return (u.length ? T('مقابلاتك الجاية:\n', 'Your next interviews:\n') + u.join('\n') + '\n\n' : '') + [T('التحضير:', 'Prep:'),
      T('• 5 قصص بطريقة STAR (موقف، مهمة، تصرّف، نتيجة بأرقام).', '• 5 STAR stories (Situation, Task, Action, Result with numbers).'),
      T('• اقرا الإعلان تاني وطابق كل متطلب بقصة.', '• Re-read the posting and map each requirement to a story.'),
      T('• جهّز 3 أسئلة ليهم عن الفريق وأول 90 يوم.', '• Prepare 3 questions about the team and the first 90 days.'),
      T('• ابعت رسالة شكر في نفس اليوم (جوه تفاصيل الوظيفة ← Thank-you).', '• Send a thank-you the same day (job details → Thank-you).')].join('\n'); } },
    { k: /salary|negotiat|راتب|مرتب|تفاوض|فلوس/i, a: function () { return [T('التفاوض:', 'Negotiation:'),
      T('• ماتقولش رقم الأول لو تقدر؛ اسأل عن الميزانية.', '• Avoid naming the first number if you can; ask for the budget.'),
      T('• لو لازم: ادي رينج أوله هو هدفك الحقيقي.', '• If you must: give a range whose bottom is your real target.'),
      T('• اتفاوض على الباكدج كلها: بونص، إجازات، شغل من البيت، تاريخ البدء.', '• Negotiate the whole package: bonus, leave, remote, start date.'),
      T('• سكريبتات جاهزة في «Negotiation Scripts» تحت.', '• Ready scripts in “Negotiation Scripts” below.')].join('\n'); } },
    { k: /follow|متابع|رد|reply|ghost/i, a: function (s) { return (s.due ? T('عندك ' + s.due + ' تقديم محتاج متابعة دلوقتي (في الرئيسية).', 'You have ' + s.due + ' application(s) due for a follow-up now (on the dashboard).') : T('مفيش متابعات متأخرة. 👍', 'No follow-ups overdue. 👍')) + '\n' +
      T('• ابعت متابعة بعد 5–7 أيام من التقديم، وتانية بعد أسبوع، وبعدها سيبها.\n• افتح الوظيفة ← Follow-up بيجهزلك الإيميل.', '• Follow up 5–7 days after applying, once more a week later, then let it go.\n• Open the job → Follow-up drafts the email for you.'); } },
    { k: /progress|how am i|stat|أخبار|ماشي|نسب|تقدم/i, a: function (s) { return T('اتبعت ' + s.sent + ' تقديم، نسبة الرد ' + s.rate + '%، وصل لمقابلة ' + s.iv + '%. الأسبوع ده: ' + s.week + ' تقديم.', 'Sent ' + s.sent + ' applications, ' + s.rate + '% got a reply, ' + s.iv + '% reached an interview. This week: ' + s.week + '.') + '\n' +
      (s.sent >= 10 && s.rate < 15 ? T('نسبة الرد قليلة: الغالب المشكلة في السيرة أو إنك بتقدّم على وظايف بعيدة عن مهاراتك — جرّب تفصّل السيرة لكل وظيفة.', 'Low reply rate: usually the resume or applying far outside your skills — tailor the resume per job.')
        : s.sent >= 10 && s.iv < 10 ? T('بيردوا عليك بس قليل يوصل لمقابلة: ركّز على أول مكالمة (pitch في 60 ثانية).', 'Replies but few interviews: work on the first call (a 60-second pitch).')
        : s.sent < 10 ? T('لسه العدد قليل علشان نحكم — هدف 10 تقديمات مفصّلة في الأسبوع كويس.', 'Too few to judge yet — 10 tailored applications a week is a good target.') : T('ماشي كويس، كمّل.', 'Going well — keep it up.')); } },
    { k: /cover|خطاب|letter/i, a: function () { return T('في نفس الصفحة فيه «Cover Letter» بيعمل خطاب من الوظيفة. خليه 3 فقرات: ليه الشركة، أقوى إنجاز بيطابق المطلوب، والخطوة الجاية.', 'This page has a Cover Letter generator. Keep it to 3 paragraphs: why them, your best matching achievement, next step.'); } }
  ];
  function answer(q) {
    var s = JH.get('coachData') === false ? { c: {}, sent: 0, rate: 0, iv: 0, due: 0, week: 0, upcoming: [], total: 0 } : stats();
    for (var i = 0; i < KB.length; i++) if (KB[i].k.test(q)) return KB[i].a(s);
    return T('أقدر أساعدك في: السيرة الذاتية، المهارات اللي تتعلمها، التحضير للمقابلة، التفاوض على الراتب، المتابعة، وتقدّمك في التقديم. جرّب تسأل عن واحدة منهم.\n(المدرّب بيشتغل على جهازك من غير نت — مش ذكاء اصطناعي أونلاين.)',
      'I can help with: your resume, skills to learn, interview prep, salary negotiation, follow-ups, and your progress. Ask about one of those.\n(This coach runs on your device, offline — not an online AI.)');
  }

  /* ---------- الشات ---------- */
  function log() { var l = JH.get('coachLog'); return Array.isArray(l) ? l : []; }
  function bubble(who, text) { return '<div class="message ' + (who === 'me' ? 'user-message' : 'ai-message') + '"><div class="message-content"><p>' + esc(text).replace(/\n/g, '<br>') + '</p></div></div>'; }
  function paintLog() {
    var box = $('chatMessages'); if (!box) return;
    box.innerHTML = bubble('ai', T('أهلاً! أنا مدرّب الشغل. اسألني عن السيرة، المهارات، المقابلات، الراتب، أو «أنا ماشي إزاي؟»', 'Hi! I’m your career coach. Ask about your resume, skills, interviews, salary, or “how am I doing?”')) + log().map(function (m) { return bubble(m.w, m.t); }).join('');
    box.scrollTop = box.scrollHeight;
  }
  function ask(q) {
    q = String(q || '').trim(); if (!q) return;
    var a = answer(q), l = log(); l.push({ w: 'me', t: q }, { w: 'ai', t: a });
    if (JH.get('coachKeep') !== false) JH.set('coachLog', l.slice(-40)); else { JH.set('coachLog', []); }
    var box = $('chatMessages'); if (!box) return a;
    if (JH.get('coachKeep') === false) { box.insertAdjacentHTML('beforeend', bubble('me', q) + bubble('ai', a)); box.scrollTop = box.scrollHeight; } else paintLog();
    return a;
  }
  window.askCoach = function (q) { return ask(q); };
  window.sendCoachMessage = function () { var i = $('coachInput'); if (!i) return; var q = i.value; i.value = ''; ask(q); };
  window.handleCoachInput = function (e) { if (e && e.key === 'Enter') { e.preventDefault(); window.sendCoachMessage(); } };

  /* ---------- تحليل السيرة ---------- */
  var SKILLS = ('javascript,typescript,react,angular,vue,node,node.js,express,python,django,flask,java,spring,c#,.net,php,laravel,go,rust,kotlin,swift,flutter,dart,sql,mysql,postgresql,mongodb,redis,graphql,rest,html,css,sass,tailwind,bootstrap,git,docker,kubernetes,aws,azure,gcp,linux,ci/cd,jest,cypress,selenium,figma,photoshop,excel,power bi,tableau,odoo,erp,sap,machine learning,data analysis,pandas,numpy,agile,scrum,jira,communication,leadership,teamwork,problem solving,project management,english,arabic').split(',');
  var VERBS = /\b(built|led|created|designed|developed|improved|reduced|increased|launched|managed|delivered|automated|implemented|migrated|optimized|mentored|owned|shipped)\b/gi;
  function analyze(text) {
    var t = String(text || ''), low = t.toLowerCase(), words = (t.match(/[\p{L}\p{N}][\p{L}\p{N}'+#.-]*/gu) || []).length;
    var has = function (re) { return re.test(t); };
    var sec = [['Experience', /experience|employment|work history|الخبر/i], ['Education', /education|university|degree|التعليم|جامعة/i], ['Skills', /skills|المهارات/i], ['Projects', /projects|المشاريع/i], ['Summary', /summary|profile|objective|نبذة/i]];
    var found = SKILLS.filter(function (s) { var r = new RegExp('(^|[^a-z0-9+#.])' + s.replace(/[.+#/]/g, '\\$&') + '($|[^a-z0-9+#])', 'i'); return r.test(low); });
    var nums = (t.match(/\d+(\.\d+)?\s?(%|k\b|m\b|x\b|\+)|\$\s?\d|\d{2,}\s?(users|clients|customers|عميل|مستخدم)/gi) || []).length;
    var verbs = (t.match(VERBS) || []).length;
    var tips = [];
    if (!has(/[\w.+-]+@[\w-]+\.[\w.]+/)) tips.push(T('مفيش إيميل واضح.', 'No email found.'));
    if (!has(/(\+?\d[\d\s-]{7,}\d)/)) tips.push(T('مفيش رقم تليفون.', 'No phone number found.'));
    if (!has(/linkedin\.com|github\.com/i)) tips.push(T('ضيف لينك LinkedIn أو GitHub.', 'Add a LinkedIn or GitHub link.'));
    sec.forEach(function (s) { if (!s[1].test(t)) tips.push(T('قسم ناقص: ', 'Missing section: ') + s[0]); });
    if (nums < 3) tips.push(T('أرقام قليلة في الإنجازات (' + nums + ') — حط %، وقت، عدد.', 'Few measurable results (' + nums + ') — add %, time saved, counts.'));
    if (verbs < 4) tips.push(T('ابدأ النقاط بأفعال قوية (Built, Led, Improved…).', 'Start bullets with strong verbs (Built, Led, Improved…).'));
    if (words > 900) tips.push(T('طويلة (' + words + ' كلمة) — حاول تنزل تحت 700.', 'Long (' + words + ' words) — aim under ~700.'));
    if (words < 150) tips.push(T('قصيرة جدًا (' + words + ' كلمة).', 'Very short (' + words + ' words).'));
    var score = Math.max(0, Math.min(100, 100 - tips.length * 9 + Math.min(nums, 6) * 2));
    return { words: words, skills: found, numbers: nums, verbs: verbs, tips: tips, score: score, sections: sec.filter(function (s) { return s[1].test(t); }).map(function (s) { return s[0]; }) };
  }
  function showAnalysis(r, name) {
    var box = $('resumeAnalysisResults'); if (!box) return;
    var mine = skills().map(function (x) { return x.toLowerCase(); }), add = r.skills.filter(function (s) { return mine.indexOf(s) < 0; });
    box.innerHTML = '<div class="jhc-res"><div class="jhc-score" style="--p:' + r.score + '"><b>' + r.score + '</b><small>/100</small></div><div class="jhc-body">' +
      '<p class="jhc-file"><i class="fas fa-file-alt"></i> ' + esc(name || '') + ' · ' + r.words + T(' كلمة', ' words') + ' · ' + r.numbers + T(' رقم', ' numbers') + '</p>' +
      '<p><b>' + T('الأقسام', 'Sections') + ':</b> ' + (r.sections.length ? r.sections.map(esc).join(' · ') : '—') + '</p>' +
      '<p><b>' + T('مهارات لقيتها', 'Skills found') + ' (' + r.skills.length + '):</b> ' + (r.skills.map(function (s) { return '<span class="jhc-chip">' + esc(s) + '</span>'; }).join(' ') || '—') + '</p>' +
      (add.length ? '<button type="button" class="btn-secondary jhc-add">' + T('ضيف ' + add.length + ' مهارة لمهاراتي', 'Add ' + add.length + ' to my skills') + '</button>' : '') +
      '<ul class="jhc-tips">' + (r.tips.length ? r.tips.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') : '<li class="ok">' + T('ممتازة — مفيش ملاحظات كبيرة.', 'Looks good — no major issues.') + '</li>') + '</ul>' +
      '<p class="jhc-note">' + T('التحليل بيتم على جهازك؛ الملف مش بيترفع لأي مكان.', 'Analysed on your device; the file is not uploaded anywhere.') + '</p></div></div>';
    var b = box.querySelector('.jhc-add'); if (b) b.onclick = function () { JH.set('mySkills', skills().concat(add).join(', ')); b.remove(); JH.toast(T('اتضافت لمهاراتك', 'Added to your skills'), 'ok'); };
  }
  function fail(msg) { var box = $('resumeAnalysisResults'); if (box) box.innerHTML = '<div class="jhc-res err"><p>' + esc(msg) + '</p><textarea id="jhc-paste" rows="6" placeholder="' + esc(T('أو الصق نص السيرة هنا…', 'Or paste your resume text here…')) + '"></textarea><button type="button" class="btn-primary" id="jhc-go">' + T('حلّل النص', 'Analyse text') + '</button></div>';
    var g = $('jhc-go'); if (g) g.onclick = function () { var v = ($('jhc-paste') || {}).value || ''; if (v.trim().length < 30) return JH.toast(T('النص قصير', 'Text too short'), 'err'); showAnalysis(analyze(v), T('نص ملصوق', 'pasted text')); }; }

  // استخراج النص: docx (zip + deflate-raw) و pdf (streams مضغوطة + Tj/TJ) — بأدوات المتصفح نفسه
  function inflate(bytes, fmt) { return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream(fmt))).arrayBuffer().then(function (b) { return new Uint8Array(b); }); }
  function docxText(buf) {
    var u = new Uint8Array(buf), dv = new DataView(buf), i = u.length - 22;
    while (i >= 0 && dv.getUint32(i, true) !== 0x06054b50) i--; if (i < 0) return Promise.reject();
    var n = dv.getUint16(i + 10, true), p = dv.getUint32(i + 16, true);
    for (var k = 0; k < n; k++) {
      var meth = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), fl = dv.getUint16(p + 28, true), xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
      var name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + fl));
      if (name === 'word/document.xml') {
        var start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true), data = u.subarray(start, start + csize);
        return (meth === 0 ? Promise.resolve(data) : inflate(data, 'deflate-raw')).then(function (x) {
          return new TextDecoder().decode(x).replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, ' ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
        });
      }
      p += 46 + fl + xl + cl;
    }
    return Promise.reject();
  }
  function a85(d) {   // ASCII85 (بعض مولّدات PDF زي ReportLab بتستخدمه قبل الضغط)
    var out = [], g = [], i, c;
    for (i = 0; i < d.length; i++) {
      c = d[i]; if (c === 126) break; if (c <= 32) continue;
      if (c === 122 && !g.length) { out.push(0, 0, 0, 0); continue; }
      g.push(c - 33); if (g.length === 5) { var n = (((g[0] * 85 + g[1]) * 85 + g[2]) * 85 + g[3]) * 85 + g[4]; out.push(n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255); g = []; }
    }
    if (g.length) { var k = g.length; while (g.length < 5) g.push(84); var m = (((g[0] * 85 + g[1]) * 85 + g[2]) * 85 + g[3]) * 85 + g[4]; [m >>> 24 & 255, m >>> 16 & 255, m >>> 8 & 255, m & 255].slice(0, k - 1).forEach(function (x) { out.push(x); }); }
    return new Uint8Array(out);
  }
  function pdfText(buf) {
    var u = new Uint8Array(buf), s = new TextDecoder('latin1').decode(u), jobs = [], re = /stream\r?\n/g, m;
    while ((m = re.exec(s))) {
      var st = m.index + m[0].length, en = s.indexOf('endstream', st); if (en < 0) break;
      var head = s.slice(Math.max(0, m.index - 300), m.index), data = u.subarray(st, en);
      if (/ASCII85Decode|\/A85/.test(head)) data = a85(data);
      jobs.push(/FlateDecode|\/Fl\b/.test(head) ? inflate(data, 'deflate').catch(function () { return new Uint8Array(0); }) : Promise.resolve(data));
      re.lastIndex = en;
    }
    return Promise.all(jobs).then(function (parts) {
      var out = [];
      parts.forEach(function (p) {
        var c = new TextDecoder('latin1').decode(p);
        if (!/T[Jj]/.test(c)) return;
        c.replace(/\[((?:\\.|[^\]])*)\]\s*TJ|\(((?:\\.|[^)])*)\)\s*Tj|(T\*|Td|TD|ET)/g, function (all, arr, one, br) {
          if (br) { out.push(br === 'ET' ? '\n' : ' '); return ''; }
          var src = arr != null ? (arr.match(/\((?:\\.|[^)])*\)/g) || []).map(function (x) { return x.slice(1, -1); }).join('') : one;
          out.push(src.replace(/\\([nrt()\\])/g, function (_, ch) { return { n: '\n', r: '', t: ' ', '(': '(', ')': ')', '\\': '\\' }[ch]; }).replace(/\\\d{3}/g, ' '));
          return '';
        });
      });
      return out.join('').replace(/[ \t]+/g, ' ');
    });
  }
  window.analyzeResume = function () {
    var inp = $('resumeFile'), f = inp && inp.files && inp.files[0]; if (!f) return;
    var name = f.name, ext = (name.split('.').pop() || '').toLowerCase();
    var box = $('resumeAnalysisResults'); if (box) box.innerHTML = '<p class="jhc-note">' + T('بحلّل…', 'Analysing…') + '</p>';
    if (f.size > 8 * 1024 * 1024) return fail(T('الملف أكبر من 8MB.', 'File is larger than 8 MB.'));
    var p = ext === 'txt' || ext === 'md' ? f.text() : f.arrayBuffer().then(function (b) { return ext === 'docx' ? docxText(b) : ext === 'pdf' ? pdfText(b) : Promise.reject(); });
    return p.then(function (text) {
      if (!text || text.replace(/\s/g, '').length < 60) throw 0;
      showAnalysis(analyze(text), name);
    }).catch(function () { fail(ext === 'doc' ? T('صيغة .doc القديمة مش مدعومة — احفظها docx أو PDF أو الصق النص.', 'Old .doc is not supported — save as .docx/PDF or paste the text.') : T('مقدرتش أقرا نص من الملف ده (ممكن يكون PDF صورة). الصق النص بدل كده.', 'Couldn’t read text from this file (it may be a scanned PDF). Paste the text instead.')); })
      .then(function () { if (inp) inp.value = ''; });
  };

  /* ---------- سكريبتات التفاوض ---------- */
  function scripts() {
    var me = JH.get('negName') || T('[اسمك]', '[Your name]'), tgt = JH.get('negTarget') || T('[الرقم اللي بتستهدفه]', '[your target]');
    var off = (JH.jobs() || []).filter(function (j) { return j.status === 'offer'; })[0], co = off ? off.company : '[Company]', role = off ? off.title : '[Role]';
    return [
      { t: T('رد على العرض وطلب وقت', 'Acknowledge the offer & ask for time'), b: 'Hi,\n\nThank you for the offer for the ' + role + ' position at ' + co + ' — I’m excited about it. Could I have until [date] to review the full package and get back to you?\n\nBest,\n' + me },
      { t: T('طلب راتب أعلى', 'Counter on base salary'), b: 'Hi,\n\nThank you again for the offer. Based on the scope of the ' + role + ' role and my experience with [key skill/result], I was hoping for a base of ' + tgt + '. If we can get there, I’m ready to sign this week.\n\nBest,\n' + me },
      { t: T('لو الراتب ثابت: باقي الباكدج', 'If base is fixed: the rest of the package'), b: 'Hi,\n\nI understand the base is fixed. Would there be flexibility on a signing bonus, an earlier salary review (6 months), extra leave days, or remote days? Any of these would help me accept.\n\nBest,\n' + me },
      { t: T('سؤال الراتب المتوقع في المقابلة', '“What are your salary expectations?”'), b: 'I’d like to learn more about the role and the full package first. Could you share the budgeted range for this position? I’m sure we can find a number that works if it’s a good fit.' },
      { t: T('قبول العرض', 'Accepting'), b: 'Hi,\n\nI’m happy to accept the offer for the ' + role + ' position at ' + co + '. Please send the contract and next steps. Looking forward to starting on [date].\n\nBest,\n' + me }
    ];
  }
  function paintScripts() {
    var box = $('negotiationScripts'); if (!box) return;
    box.innerHTML = scripts().map(function (s, i) { return '<details class="jhc-script"' + (i ? '' : ' open') + '><summary>' + esc(s.t) + '</summary><pre>' + esc(s.b) + '</pre><button type="button" class="btn-secondary jhc-copy" data-i="' + i + '"><i class="fas fa-copy"></i> ' + T('انسخ', 'Copy') + '</button></details>'; }).join('') +
      '<p class="jhc-note">' + T('الاسم والراتب المستهدف من Settings ← Smart tools ← Assistant. بياخد أول وظيفة حالتها Offer.', 'Name and target salary come from Settings → Smart tools → Assistant. Uses your first job with status Offer.') + '</p>';
    box.onclick = function (e) {
      var b = e.target.closest('.jhc-copy'); if (!b) return; var txt = scripts()[+b.dataset.i].b;
      var done = function () { JH.toast(T('اتنسخ', 'Copied'), 'ok'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { fallback(txt); done(); }); else { fallback(txt); done(); }
    };
  }
  function fallback(t) { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (_) {} a.remove(); }

  function paint() { paintLog(); paintScripts(); var inp = $('resumeFile'); if (inp && inp.accept.indexOf('.txt') < 0) inp.accept = '.pdf,.docx,.txt,.md'; }
  JH.on('page:aiAssistant', function () { setTimeout(paint, 0); });
  JH.on('setting:negName', paintScripts); JH.on('setting:negTarget', paintScripts);
  JH.on('change', function () { var p = $('aiAssistantPage'); if (p && p.style.display !== 'none') paintScripts(); });
  if (document.readyState !== 'loading') paint(); else document.addEventListener('DOMContentLoaded', paint);

  // رابط «Bulk import» القديم كان بينادي دالة مش موجودة: يفتح استيراد CSV بتاع jh-outreach
  if (typeof window.showBulkImportModal !== 'function') window.showBulkImportModal = function () {
    if (typeof loadPage === 'function') loadPage('jobs');
    setTimeout(function () { var b = $('jh-o-import'); if (b) b.click(); else JH.toast(T('الاستيراد مش متاح', 'Import is not available'), 'err'); }, 50);
    return false;
  };

  window.JHCoach = { ask: ask, analyze: analyze, docxText: docxText, pdfText: pdfText, scripts: scripts };
})();
