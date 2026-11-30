/* jh-match.js — مطابقة الوظيفة لمهاراتك (زي Teal / Jobscan) + «الصق إعلان الوظيفة» يملا فورم الإضافة.
   - المهارات بتاعتك في Settings ← Smart tools ← Job match (mySkills).
   - نسبة التطابق = الكلمات المطلوبة في الوظيفة (requirements + مهارات معروفة في العنوان/الوصف) اللي موجودة عندك.
   - شارة % على كروت الوظائف واللوحة، لوحة تفاصيل جوه نافذة الوظيفة، وترتيب «الأنسب أولًا».
   يتحمّل بعد jh-core.js (ويفضل بعد jh-board.js). */
(function () {
  'use strict';
  if (!window.JH || window.JHMatch) return;
  var T = JH.T, esc = JH.esc;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- قاموس المهارات (~160) ---------- */
  var DICT = ['JavaScript', 'TypeScript', 'Python', 'Java', 'C#', 'C++', 'C', 'Go', 'Rust', 'Ruby', 'PHP', 'Kotlin', 'Swift', 'Dart', 'Scala', 'R', 'MATLAB', 'Perl', 'Bash', 'PowerShell',
    'HTML', 'CSS', 'Sass', 'Tailwind', 'Bootstrap', 'React', 'Angular', 'Vue', 'Svelte', 'Next.js', 'Nuxt', 'Redux', 'jQuery', 'Webpack', 'Vite',
    'Node.js', 'Express', 'NestJS', 'Django', 'Flask', 'FastAPI', 'Spring', 'Spring Boot', '.NET', 'ASP.NET', 'Laravel', 'Rails', 'GraphQL', 'REST', 'gRPC', 'Microservices',
    'SQL', 'MySQL', 'PostgreSQL', 'SQL Server', 'Oracle', 'MongoDB', 'Redis', 'Elasticsearch', 'Firebase', 'SQLite', 'DynamoDB', 'Cassandra', 'Kafka', 'RabbitMQ',
    'AWS', 'Azure', 'GCP', 'Docker', 'Kubernetes', 'Terraform', 'Ansible', 'Jenkins', 'CI/CD', 'GitHub Actions', 'Linux', 'Nginx', 'Git', 'Jira',
    'React Native', 'Flutter', 'Android', 'iOS', 'Mobile Development', 'Unity',
    'Machine Learning', 'Deep Learning', 'Data Analysis', 'Data Science', 'Data Structures', 'Algorithms', 'NLP', 'Computer Vision', 'TensorFlow', 'PyTorch', 'scikit-learn', 'Pandas', 'NumPy', 'Power BI', 'Tableau', 'Excel', 'Statistics', 'ETL', 'Spark', 'Hadoop',
    'Testing', 'Unit Testing', 'Automation', 'Selenium', 'Cypress', 'Jest', 'Playwright', 'QA',
    'Figma', 'Sketch', 'Adobe XD', 'Photoshop', 'Illustrator', 'Adobe Creative Suite', 'UI/UX', 'Prototyping', 'Wireframing', 'User Research', 'Design Systems',
    'Odoo', 'SAP', 'ERP', 'Salesforce', 'CRM', 'MS Office', 'SEO', 'Google Analytics', 'Digital Marketing', 'Content Writing', 'Copywriting', 'Social Media',
    'Agile', 'Scrum', 'Kanban', 'Product Strategy', 'Project Management', 'Product Management', 'Analytics', 'Marketing', 'Sales', 'Presentation', 'Negotiation', 'Customer Service',
    'Communication', 'Teamwork', 'Leadership', 'Problem Solving', 'Critical Thinking', 'Time Management', 'Attention to Detail', 'Creativity', 'Empathy', 'Organization', 'Mentoring',
    'English', 'Arabic', 'French', 'German', 'Security', 'Cybersecurity', 'Networking', 'Accounting', 'Finance', 'HR', 'Recruitment'];
  // مرادفات → الاسم الموحّد (بالحروف الصغيرة)
  var SYN = { js: 'javascript', es6: 'javascript', ecmascript: 'javascript', ts: 'typescript', 'react.js': 'react', reactjs: 'react', 'vue.js': 'vue', vuejs: 'vue', 'angular.js': 'angular', angularjs: 'angular',
    node: 'node.js', nodejs: 'node.js', 'express.js': 'express', expressjs: 'express', nextjs: 'next.js', 'nest.js': 'nestjs', postgres: 'postgresql', psql: 'postgresql', mongo: 'mongodb', k8s: 'kubernetes',
    golang: 'go', csharp: 'c#', 'c sharp': 'c#', cpp: 'c++', 'dot net': '.net', dotnet: '.net', 'asp.net core': 'asp.net', 'ruby on rails': 'rails', ror: 'rails',
    ml: 'machine learning', dl: 'deep learning', 'natural language processing': 'nlp', 'ux/ui': 'ui/ux', 'ui ux': 'ui/ux', 'ux': 'ui/ux', 'ui': 'ui/ux', 'user experience': 'ui/ux',
    css3: 'css', html5: 'html', scss: 'sass', 'tailwind css': 'tailwind', tailwindcss: 'tailwind', 'amazon web services': 'aws', 'google cloud': 'gcp', 'google cloud platform': 'gcp', 'microsoft azure': 'azure',
    restful: 'rest', 'rest api': 'rest', 'rest apis': 'rest', 'restful api': 'rest', 'restful apis': 'rest', 'ci cd': 'ci/cd', cicd: 'ci/cd', 'continuous integration': 'ci/cd',
    'microsoft office': 'ms office', 'ms-office': 'ms office', 'office 365': 'ms office', 'microsoft excel': 'excel', 'ms excel': 'excel', powerbi: 'power bi', 'sklearn': 'scikit-learn',
    'unit tests': 'unit testing', 'test automation': 'automation', 'quality assurance': 'qa', 'react-native': 'react native', 'team work': 'teamwork', 'team player': 'teamwork',
    'problem-solving': 'problem solving', 'detail oriented': 'attention to detail', 'detail-oriented': 'attention to detail', 'communication skills': 'communication', 'github': 'git', 'gitlab': 'git',
    'postgre sql': 'postgresql', 'mssql': 'sql server', 'ms sql': 'sql server', 'customer support': 'customer service', 'project manager': 'project management', 'scrum master': 'scrum' };
  var LABEL = {};                                           // canonical → اسم العرض
  DICT.forEach(function (d) { LABEL[d.toLowerCase()] = d; });
  function norm(s) { return String(s || '').toLowerCase().replace(/[‏‎]/g, '').replace(/\s+/g, ' ').replace(/^[\s\-•*·:,.;()]+|[\s\-•*·:,;()]+$/g, '').trim(); }
  function canon(s, syn) { var n = norm(s); if (syn === undefined) syn = JH.get('matchSynonyms') !== false; if (!syn) return n; n = n.replace(/\.$/, ''); return SYN[n] || n; }
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  // كلمة كاملة (مع C# / C++ / .NET / Node.js)
  var MATCHERS = null;
  function matchers() {
    if (MATCHERS) return MATCHERS;
    var terms = DICT.map(function (d) { return { term: d.toLowerCase(), canon: d.toLowerCase() }; });
    Object.keys(SYN).forEach(function (k) { if (k.length > 2 && !/^(ui|ux|ml|dl|ts|js|ror)$/.test(k)) terms.push({ term: k, canon: SYN[k], syn: true }); });
    MATCHERS = terms.map(function (t) {
      var single = t.term.length === 1 || t.term === 'go' || t.term === 'hr';      // R / C / Go / HR: لازم كابيتال وسياق قائمة
      return { canon: t.canon, syn: !!t.syn, single: single, re: new RegExp('(^|[^a-z0-9+#.])' + reEsc(t.term) + '(?![a-z0-9+#]|\\.[a-z0-9])', single ? 'g' : 'gi') };
    });
    return MATCHERS;
  }
  function skillsIn(text, syn) {
    if (syn === undefined) syn = JH.get('matchSynonyms') !== false;
    var out = [], seen = {}, s = String(text || '');
    matchers().forEach(function (m) {
      if (m.syn && !syn) return;
      if (m.single) { var t = LABEL[m.canon]; if (!new RegExp('(^|[,(/:]|\\n)\\s*' + reEsc(t) + '(?=\\s*([,)/;]|\\n|$))').test(s)) return; }   // C / R / Go: بس في قوائم (Python, Go, Rust)
      else { m.re.lastIndex = 0; if (!m.re.test(s.toLowerCase())) return; }
      if (!seen[m.canon]) { seen[m.canon] = 1; out.push(LABEL[m.canon] || m.canon); }
    });
    return out;
  }

  /* ---------- مهاراتي ---------- */
  function mySkills() { var seen = {}; return String(JH.get('mySkills') || '').split(/[\n,;،]+/).map(function (x) { return x.trim(); }).filter(function (x) { var k = norm(x); if (!k || seen[k]) return false; seen[k] = 1; return true; }); }
  function addSkill(label) {
    var cur = mySkills(); if (cur.some(function (x) { return canon(x) === canon(label); })) return false;
    cur.push(label); JH.set('mySkills', cur.join('\n')); return true;
  }

  /* ---------- النسبة ---------- */
  function isExperiencePhrase(r) { return /\d\s*\+?\s*(years?|yrs?|سن|سنة|سنوات)/i.test(r) || /^(bachelor|master|degree|bsc|msc|phd)/i.test(norm(r)); }
  function keywords(job, syn) {
    if (syn === undefined) syn = JH.get('matchSynonyms') !== false;
    var list = [], seen = {};
    function push(label) { var k = canon(label, syn); if (!k || seen[k]) return; seen[k] = 1; list.push({ label: LABEL[k] || String(label).trim(), key: k }); }
    (Array.isArray(job.requirements) ? job.requirements : String(job.requirements || '').split(',')).forEach(function (r) { r = String(r || '').trim(); if (r && r.length <= 40 && !isExperiencePhrase(r)) push(r); });
    skillsIn((job.title || '') + '\n' + (job.description || ''), syn).forEach(push);
    return list;
  }
  function score(job, opts) {
    opts = opts || {}; var syn = opts.synonyms !== undefined ? opts.synonyms : JH.get('matchSynonyms') !== false;
    var mine = {}; (opts.skills || mySkills()).forEach(function (s) { mine[canon(s, syn)] = 1; });
    var kw = keywords(job, syn), matched = [], missing = [];
    kw.forEach(function (k) { (mine[k.key] ? matched : missing).push(k.label); });
    return { pct: kw.length ? Math.round(matched.length * 100 / kw.length) : null, matched: matched, missing: missing, total: kw.length, hasSkills: Object.keys(mine).length > 0 };
  }
  function level(pct) { var g = +JH.get('matchGood') || 70; return pct == null ? 'none' : pct >= g ? 'good' : pct >= g - 30 ? 'mid' : 'low'; }

  /* ---------- الإعدادات ---------- */
  JH.settings.add({ id: 'match', title: T('مطابقة الوظيفة لمهاراتك', 'Job match'), icon: 'fa-bullseye', items: [
    { key: 'mySkills', type: 'textarea', default: '', rows: 6, label: T('مهاراتي (أو الـ CV)', 'My skills / CV'), hint: T('كل مهارة في سطر أو بينهم فاصلة — منها بتتحسب نسبة التطابق لكل وظيفة', 'One per line or comma separated — used to score every job'), placeholder: 'React\nTypeScript\nNode.js' },
    { key: 'matchBadge', type: 'toggle', default: true, label: T('شارة % على كروت الوظائف', 'Show the match % on job cards'), hint: T('في القائمة واللوحة', 'In the list and on the board') },
    { key: 'matchGood', type: 'select', default: '70', label: T('أعتبرها «مناسبة» من', 'Count as a good match from'), options: [['60', '60%'], ['70', '70%'], ['80', '80%']] },
    { key: 'matchSynonyms', type: 'toggle', default: true, label: T('اعتبر المترادفات واحد', 'Treat synonyms as the same skill'), hint: T('JS = JavaScript، React.js = React، Postgres = PostgreSQL…', 'JS = JavaScript, React.js = React, Postgres = PostgreSQL…') }
  ] });

  /* ---------- الشارات على الكروت ---------- */
  function cardId(el) {
    if (el.dataset.id) return el.dataset.id;
    var m = /openJobDetails\((\d+)\)/.exec(el.getAttribute('onclick') || ''); return m ? m[1] : null;
  }
  function badgeHtml(r) { return r.pct + '%'; }
  function paintBadges() {
    var on = JH.get('matchBadge') !== false && mySkills().length > 0;
    var cards = document.querySelectorAll('#jobsGrid .job-card, #jh-board .jhb-card');
    Array.prototype.forEach.call(cards, function (c) {
      var b = c.querySelector(':scope .jh-match-badge'), j = on && JH.job(cardId(c)), r = j && score(j);
      if (!r || r.pct == null) { if (b) b.remove(); return; }
      var cls = 'jh-match-badge ' + level(r.pct), txt = badgeHtml(r), tip = T('تطابق مع مهاراتك: ', 'Match with your skills: ') + r.matched.length + '/' + r.total;
      if (!b) {
        b = document.createElement('span'); b.setAttribute('role', 'note');
        var host = c.classList.contains('jhb-card') ? c.querySelector('.jhb-top') : c.querySelector('.job-title');
        (host || c).appendChild(b);
      }
      if (b.className !== cls) b.className = cls;
      if (b.textContent !== txt) b.textContent = txt;
      if (b.title !== tip) { b.title = tip; b.setAttribute('aria-label', tip); }
    });
    sortGrid();
  }

  /* ---------- الترتيب «الأنسب أولًا» ---------- */
  function sortGrid() {
    var grid = $('jobsGrid'); if (!grid || JH.get('matchSort') !== 'best' || !mySkills().length) return;
    var cards = Array.prototype.slice.call(grid.querySelectorAll(':scope > .job-card')); if (cards.length < 2) return;
    var keyed = cards.map(function (c, i) { var j = JH.job(cardId(c)), r = j ? score(j) : null; return { c: c, i: i, p: r && r.pct != null ? r.pct : -1 }; });
    var sorted = keyed.slice().sort(function (a, b) { return b.p - a.p || a.i - b.i; });
    if (sorted.every(function (x, i) { return x.c === cards[i]; })) return;           // متربّة أصلًا — مانعملش mutations
    sorted.forEach(function (x) { grid.appendChild(x.c); });
  }
  function ensureSort() {
    var filters = document.querySelector('#jobsPage .filters'); if (!filters) return;
    var sel = $('jh-match-sort');
    if (!sel) {
      sel = document.createElement('select'); sel.id = 'jh-match-sort'; sel.className = 'jh-match-sort'; sel.setAttribute('aria-label', T('ترتيب حسب التطابق', 'Order by match'));
      sel.addEventListener('change', function () {
        JH.set('matchSort', sel.value);
        if (sel.value === 'best') sortGrid();
        else if (typeof window.filterJobs === 'function' && $('jobSearchInput')) window.filterJobs();
      });
      filters.appendChild(sel);
    }
    var has = mySkills().length > 0;
    sel.innerHTML = '<option value="">' + esc(T('الترتيب العادي', 'Default order')) + '</option><option value="best"' + (has ? '' : ' disabled') + '>' + esc(T('الأنسب لمهاراتي أولًا', 'Best match first')) + (has ? '' : ' — ' + esc(T('أضف مهاراتك', 'add your skills'))) + '</option>';
    sel.value = JH.get('matchSort') === 'best' && has ? 'best' : '';
  }

  /* ---------- لوحة التفاصيل ---------- */
  var current = null;
  function panel(job) {
    current = job;
    var body = document.querySelector('#jobDetailsModal .modal-body'); if (!body) return;
    var box = $('jh-match-panel');
    if (!box) { box = document.createElement('div'); box.id = 'jh-match-panel'; box.className = 'jh-match-panel'; body.appendChild(box); bindPanel(box); }
    var acts = body.querySelector('.job-actions'); if (acts && acts.parentNode === body) body.appendChild(acts);
    var r = score(job), lv = level(r.pct);
    var head = '<h4><i class="fas fa-bullseye"></i> ' + esc(T('التطابق مع مهاراتك', 'Match with your skills')) + '</h4>';
    if (!r.total) { box.innerHTML = head + '<p class="jh-m-note">' + esc(T('مفيش مهارات مطلوبة واضحة في الوظيفة دي — ضيف Requirements أو وصف.', 'No clear skills found in this job — add requirements or a description.')) + '</p>'; return; }
    if (!r.hasSkills) {
      box.innerHTML = head + '<p class="jh-m-note">' + esc(T('اكتب مهاراتك مرة واحدة وهتشوف نسبة التطابق لكل وظيفة.', 'Add your skills once to see a match score for every job.')) + '</p>' +
        '<div class="jh-m-chips">' + r.missing.map(function (m) { return chip(m, 'need'); }).join('') + '</div>' +
        '<div class="jh-m-row"><button type="button" class="btn-secondary" data-m="setup"><i class="fas fa-user-cog"></i> ' + esc(T('اكتب مهاراتي', 'Set my skills')) + '</button></div>';
      return;
    }
    var deg = Math.round((r.pct || 0) * 3.6);
    box.innerHTML = head +
      '<div class="jh-m-top"><div class="jh-m-ring ' + lv + '" style="--deg:' + deg + 'deg" role="img" aria-label="' + esc(r.pct + '%') + '"><span>' + r.pct + '%</span></div>' +
      '<div class="jh-m-sum"><b>' + esc(r.matched.length + ' / ' + r.total) + '</b> ' + esc(T('من المهارات المطلوبة عندك', 'required skills you have')) +
      '<small>' + esc(lv === 'good' ? T('مناسبة — قدّم', 'Good match — go for it') : lv === 'mid' ? T('قريبة — ركّز على الناقص في الـ CV', 'Close — cover the gaps in your CV') : T('بعيدة شوية', 'A stretch')) + '</small></div></div>' +
      (r.matched.length ? '<div class="jh-m-label">' + esc(T('عندك', 'You have')) + '</div><div class="jh-m-chips">' + r.matched.map(function (m) { return chip(m, 'have'); }).join('') + '</div>' : '') +
      (r.missing.length ? '<div class="jh-m-label">' + esc(T('ناقصة', 'Missing')) + '</div><div class="jh-m-chips">' + r.missing.map(function (m) { return chip(m, 'miss'); }).join('') + '</div>' +
        '<div class="jh-m-row"><button type="button" class="btn-secondary" data-m="copy"><i class="fas fa-copy"></i> ' + esc(T('انسخ الكلمات الناقصة', 'Copy missing keywords')) + '</button></div>' : '<p class="jh-m-note">' + esc(T('كل المطلوب عندك 👌', 'You have everything listed 👌')) + '</p>');
  }
  function chip(label, kind) {
    if (kind === 'miss') return '<span class="jh-m-chip miss">' + esc(label) + '<button type="button" data-m="have" data-skill="' + esc(label) + '" title="' + esc(T('عندي المهارة دي', 'I have this')) + '" aria-label="' + esc(T('عندي ', 'I have ') + label) + '">' + esc(T('عندي', 'I have this')) + '</button></span>';
    return '<span class="jh-m-chip ' + kind + '">' + (kind === 'have' ? '<i class="fas fa-check"></i> ' : '') + esc(label) + '</span>';
  }
  function copy(text) {
    function fallback() { var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand('copy'); } catch (_) {} t.remove(); return ok; }
    var done = function () { JH.toast(T('اتنسخت: ', 'Copied: ') + text, 'success'); };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(done, function () { if (fallback()) done(); });
    if (fallback()) done();
  }
  function bindPanel(box) {
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-m]'); if (!b || !current) return;
      var a = b.dataset.m;
      if (a === 'have') { if (addSkill(b.dataset.skill)) JH.toast(T('اتضافت لمهاراتك: ', 'Added to your skills: ') + b.dataset.skill, 'success'); panel(current); paintBadges(); }
      else if (a === 'copy') copy(score(current).missing.join(', '));
      else if (a === 'setup') { if (typeof window.closeJobDetailsModal === 'function') window.closeJobDetailsModal(); JH.settings.open('match'); }
    });
  }

  /* ---------- الصق إعلان الوظيفة ---------- */
  var NOISE = /^(easy apply|apply( now)?|save|saved|promoted|show (more|less)|see (more|less)|reposted.*|actively recruiting|be an early applicant|\d+ applicants?|over \d+ applicants|message|follow|share|report( this job)?|قدّم|قدم الآن|حفظ|apply on company site|·)$/i;
  var LOC_WORDS = /(remote|hybrid|on-?site|cairo|giza|alexandria|egypt|riyadh|jeddah|dammam|saudi|dubai|abu dhabi|uae|doha|qatar|kuwait|amman|london|berlin|new york|usa|united states|uk|germany|smart village|new cairo|6th of october|القاهرة|الجيزة|الإسكندرية|مصر|الرياض|جدة|السعودية|دبي|عن بعد)/i;
  var AGO = /\b(\d+\s+(minutes?|hours?|days?|weeks?|months?)\s+ago|just now|today|yesterday|منذ)\b/i;
  var LABELS = { title: /^(job title|title|position|role|المسمى الوظيفي|الوظيفة)\s*[:：]\s*(.+)$/i, company: /^(company( name)?|employer|organization|الشركة|اسم الشركة)\s*[:：]\s*(.+)$/i,
    location: /^(location|job location|city|الموقع|المكان|المدينة)\s*[:：]\s*(.+)$/i, salary: /^(salary|pay|compensation|الراتب|المرتب)\s*[:：]\s*(.+)$/i, type: /^(job type|employment type|type|نوع الوظيفة)\s*[:：]\s*(.+)$/i };
  var SALARY = /((?:\$|€|£|egp|usd|sar|aed|eur|gbp|ج\.?\s?م\.?)\s?\d[\d,.]*\s?k?(?:\s?(?:-|–|to|إلى)\s?(?:\$|€|£|egp|usd|sar|aed|eur|gbp)?\s?\d[\d,.]*\s?k?)?(?:\s?(?:egp|usd|sar|aed|eur|gbp|ج\.?\s?م\.?))?(?:\s?(?:\/\s?(?:yr|year|month|mo|hour|hr)|a year|a month|an hour|per (?:year|month|hour|annum)|monthly|yearly|شهري(?:ًا|ا)?))?|\d[\d,.]*\s?k?\s?(?:-|–|to)\s?\d[\d,.]*\s?k?\s?(?:egp|usd|sar|aed|eur|gbp|ج\.?\s?م\.?)(?:\s?(?:\/\s?(?:yr|year|month|mo)|a year|a month|per (?:year|month)|monthly))?)/i;
  function cleanUrl(u) { return u.replace(/[)\].,;'"»]+$/, ''); }
  function typeOf(text) {
    var t = text.toLowerCase();
    if (/\bintern(ship)?\b|تدريب/.test(t)) return 'internship';
    if (/\bpart[\s-]?time\b|دوام جزئي/.test(t)) return 'part-time';
    if (/\bfreelance(r)?\b|فري ?لانس/.test(t)) return 'freelance';
    if (/\bcontract(or)?\b|عقد مؤقت/.test(t)) return 'contract';
    if (/\bfull[\s-]?time\b|دوام كامل/.test(t)) return 'full-time';
    return '';
  }
  function parsePost(text) {
    text = String(text || '').replace(/\r/g, '');
    var out = {}, m;
    m = /https?:\/\/[^\s<>"']+/i.exec(text); if (m) out.url = cleanUrl(m[0]);
    var lines = text.split('\n').map(function (l) { return l.replace(/\s+/g, ' ').trim(); }).filter(function (l) { return l && !NOISE.test(l) && !/^https?:\/\//i.test(l); });
    var used = {};
    lines.forEach(function (l, i) {
      Object.keys(LABELS).forEach(function (k) { var mm = LABELS[k].exec(l); if (mm && !out[k]) { out[k] = mm[2].trim(); used[i] = 1; } });
    });
    // رأس الإعلان: أول سطور مش عناوين أقسام
    var HEAD_STOP = /^(about the job|about the role|job description|description|responsibilities|requirements|qualifications|what you('| wi)ll do|who you are|الوصف|المتطلبات|المسؤوليات|عن الوظيفة|job details|details)\b/i;
    var head = [];
    for (var i = 0; i < lines.length && head.length < 4; i++) { if (HEAD_STOP.test(lines[i])) break; if (!used[i]) head.push(lines[i]); }
    if (!out.title && head.length) out.title = head.shift();
    head = head.filter(function (l) { return l !== out.title; });
    if (!out.company && head.length) {
      var l0 = head[0];
      if (/·|•|\|/.test(l0)) {                                    // LinkedIn: Company · Location · 2 weeks ago · 100 applicants
        var parts = l0.split(/\s*[·•|]\s*/).filter(function (p) { return p && !AGO.test(p) && !/applicants?|متقدم/i.test(p); });
        out.company = parts[0]; if (!out.location && parts[1]) out.location = parts[1];
        head.shift();
      } else if (/\s[-–—]\s/.test(l0) && LOC_WORDS.test(l0.split(/\s[-–—]\s/).slice(1).join(' '))) {   // Wuzzuf: Company - City, Country
        var p2 = l0.split(/\s[-–—]\s/); out.company = p2[0].trim(); if (!out.location) out.location = p2.slice(1).join(' - ').replace(AGO, '').trim();
        head.shift();
      } else if (!SALARY.test(l0) && !AGO.test(l0)) { out.company = l0; head.shift(); }
    }
    if (!out.location) {
      var cand = head.concat(lines.slice(0, 8)).filter(function (l) { return l !== out.title && l !== out.company && l.length < 70 && LOC_WORDS.test(l) && !SALARY.test(l); })[0];
      if (cand) out.location = cand.split(/\s*[·•|]\s*/).filter(function (p) { return LOC_WORDS.test(p); })[0] || cand;
    }
    if (out.location) out.location = out.location.replace(AGO, '').replace(/\s*[·•|-]\s*$/, '').trim();
    if (!out.salary) { m = SALARY.exec(text); if (m) out.salary = m[0].trim(); }
    var ty = typeOf(out.type || text); if (ty) out.type = ty; else delete out.type;
    // الوصف: من أول عنوان قسم (About the job…) أو كل النص بعد الرأس
    var idx = -1; for (var k = 0; k < lines.length; k++) if (HEAD_STOP.test(lines[k])) { idx = k; break; }
    var desc = (idx >= 0 ? lines.slice(idx) : lines.slice(Math.min(3, lines.length))).join('\n').trim();
    if (desc) out.description = desc.slice(0, 5000);
    var sk = skillsIn(text).slice(0, 15); if (sk.length) out.requirements = sk.join(', ');
    ['title', 'company', 'location'].forEach(function (f) { if (out[f]) out[f] = out[f].replace(/[<>]/g, '').slice(0, 120); });
    return out;
  }
  var FIELDS = [['title', 'jobTitle', T('المسمى', 'Title')], ['company', 'jobCompany', T('الشركة', 'Company')], ['location', 'jobLocation', T('المكان', 'Location')], ['salary', 'jobSalary', T('الراتب', 'Salary')],
    ['type', 'jobType', T('النوع', 'Type')], ['url', 'jobLink', T('اللينك', 'Link')], ['requirements', 'jobRequirements', T('المهارات', 'Requirements')], ['description', 'jobDescription', T('الوصف', 'Description')]];
  function isTyped(el) {
    if (el.tagName === 'SELECT') { var def = Array.prototype.filter.call(el.options, function (o) { return o.defaultSelected; })[0] || el.options[0]; return def ? el.value !== def.value : false; }
    return el.value.trim() !== '';
  }
  function fill(data, overwrite) {
    var done = [], kept = [];
    FIELDS.forEach(function (f) {
      var v = data[f[0]], el = $(f[1]); if (!v || !el) return;
      if (el.tagName === 'SELECT' && !Array.prototype.some.call(el.options, function (o) { return o.value === v; })) return;
      if (isTyped(el) && el.value !== v && !overwrite) { kept.push(f[2]); return; }
      el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
      done.push([f[2], f[0] === 'description' ? T(v.length + ' حرف', v.length + ' chars') : v]);
    });
    return { done: done, kept: kept };
  }
  function ensurePaste() {
    var form = $('addJobForm'); if (!form || $('jh-match-paste')) return;
    var bar = document.createElement('div'); bar.className = 'jh-m-paste'; bar.id = 'jh-match-pastebar';
    bar.innerHTML = '<button type="button" class="btn-secondary" id="jh-match-paste" aria-expanded="false"><i class="fas fa-paste"></i> ' + esc(T('الصق إعلان الوظيفة', 'Paste a job post')) + '</button>' +
      '<div class="jh-m-pastebox" id="jh-match-pastebox" hidden>' +
      '<label for="jh-match-text" class="jh-m-label">' + esc(T('انسخ صفحة الوظيفة كلها (LinkedIn / Indeed / Wuzzuf…) والصقها هنا', 'Copy the whole job page (LinkedIn / Indeed / Wuzzuf…) and paste it here')) + '</label>' +
      '<textarea id="jh-match-text" rows="6" placeholder="Senior Frontend Developer&#10;Acme · Cairo, Egypt · 2 days ago&#10;About the job…"></textarea>' +
      '<label class="jh-m-over"><input type="checkbox" id="jh-match-over"> ' + esc(T('اكتب فوق اللي أنا كاتبه', 'Replace what I already typed')) + '</label>' +
      '<div class="jh-m-row"><button type="button" class="btn-primary" id="jh-match-fill"><i class="fas fa-magic"></i> ' + esc(T('املا الفورم', 'Fill the form')) + '</button></div>' +
      '<div class="jh-m-found" id="jh-match-found" aria-live="polite"></div></div>';
    form.insertBefore(bar, form.firstChild);
    bar.addEventListener('click', function (e) {
      if (e.target.closest('#jh-match-paste')) { var box = $('jh-match-pastebox'); box.hidden = !box.hidden; e.target.closest('#jh-match-paste').setAttribute('aria-expanded', String(!box.hidden)); if (!box.hidden) $('jh-match-text').focus(); return; }
      if (e.target.closest('#jh-match-fill')) {
        var txt = $('jh-match-text').value, found = $('jh-match-found');
        if (!txt.trim()) { found.innerHTML = '<p class="jh-m-note">' + esc(T('الصق نص الإعلان الأول', 'Paste the job post first')) + '</p>'; return; }
        var r = fill(parsePost(txt), $('jh-match-over').checked);
        found.innerHTML = (r.done.length ? '<p><b>' + esc(T('اتملى:', 'Filled:')) + '</b></p><ul>' + r.done.map(function (d) { return '<li><b>' + esc(d[0]) + ':</b> ' + esc(String(d[1]).slice(0, 90)) + '</li>'; }).join('') + '</ul>' : '<p class="jh-m-note">' + esc(T('ملقيتش بيانات أملا بيها — اكتبها بإيدك.', 'Nothing detected — fill it in by hand.')) + '</p>') +
          (r.kept.length ? '<p class="jh-m-note">' + esc(T('سبت اللي إنت كاتبه في: ', 'Kept what you typed in: ') + r.kept.join('، ')) + '</p>' : '');
      }
    });
  }

  /* ---------- الربط ---------- */
  var pend = 0;
  function schedule() { if (pend) return; pend = setTimeout(function () { pend = 0; try { paintBadges(); } catch (e) { console.error('[JH match]', e); } }, 40); }
  function observe() {
    var page = $('jobsPage'); if (!page || observe.done) return; observe.done = true;
    new MutationObserver(function (muts) {
      for (var i = 0; i < muts.length; i++) {
        var t = muts[i].target;
        if (t.closest && (t.closest('.jh-match-badge'))) continue;
        var added = Array.prototype.some.call(muts[i].addedNodes, function (n) { return n.nodeType === 1 && !n.classList.contains('jh-match-badge'); });
        if (added) { schedule(); return; }
      }
    }).observe(page, { childList: true, subtree: true });
  }
  JH.on('jobs:render', schedule);
  JH.on('page:jobs', function () { ensureSort(); observe(); schedule(); });
  JH.on('change', schedule);
  JH.on('job:open', function (j) { panel(j); });
  JH.on('setting', function (e) {
    if (!/^(mySkills|matchBadge|matchGood|matchSynonyms)$/.test(e.key)) return;
    ensureSort(); paintBadges();
    var m = $('jobDetailsModal'); if (current && m && m.classList.contains('show')) panel(current);
  });
  function boot() { ensurePaste(); ensureSort(); observe(); paintBadges(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();

  window.JHMatch = { score: score, keywords: keywords, skillsIn: skillsIn, parse: parsePost, fill: fill, mySkills: mySkills, addSkill: addSkill, canon: canon, level: level, paint: paintBadges };
})();
