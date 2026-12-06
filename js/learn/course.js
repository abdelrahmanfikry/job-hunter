// course.js — «خطة كورس»: كورس بقايمة دروسه (من قالب جاهز أو بلزق المنهج)، جدول يومي لحد ميعاد معيّن على قد وقتك
// كل يوم في الأسبوع، متابعة الإيقاع (ماشي/متأخر/سابق)، إعادة التوزيع، ومهمة واحدة لكل يوم مذاكرة في «المهام».
import * as store from '../store.js';
import * as E from './engine.js';

export const KEY = 'job-hunter:courses';
const DAY_MS = 864e5;
export const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const day = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
export const diffDays = (a, b) => Math.round((day(b) - day(a)) / DAY_MS);
export const todayIso = () => iso(new Date());
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- التخزين ----------
export function load() {
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o && Array.isArray(o.courses)) return o; } catch (_) {}
  return { v: 1, courses: [], active: null };
}
export function save(st) {
  try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (_) { store.emit('error', 'storage-full'); }
  store.emit('course', st);
}
export const active = st => st.courses.find(c => c.id === st.active) || st.courses.find(c => c.status === 'active') || null;

// ---------- القالب: Odoo Developer Bootcamp (أكاديمية العسكري) ----------
// المدد: مدة القسم مقسومة على فيديوهاته؛ الملفات ٥–١٠ دقايق؛ الواجبات والتمارين ٢٥–٤٥ دقيقة.
// الترتيب المقترح: SQL بعد بايثون علطول (مستقل)، والورشة قبل مشروع التخرج.
const PRACTICE = ['Practice: build it in your own module on Docker', 'تطبيق: اعملها في موديول بتاعك على الدوكر'];
function sec(title, minutes, lessons, opts = {}) {
  const vids = lessons.filter(l => !Array.isArray(l) || !l[1]);
  const per = minutes ? Math.max(5, Math.round(minutes / Math.max(1, vids.length))) : 0;
  return { title, ...opts, items: lessons.map(l => Array.isArray(l) ? { title: l[0], min: l[1] || per || 20, kind: l[2] || kindOf(l[0]) } : { title: l, min: per || 20, kind: kindOf(l) }) };
}
function withPractice(items, every) {   // بعد آخر درس في كل جلسة («Session N») بلوك تطبيق ٢٠ دقيقة
  const out = [];
  items.forEach((it, i) => {
    out.push(it);
    const g = groupOf(it.title), next = items[i + 1];
    if (every && g && (!next || groupOf(next.title) !== g)) out.push({ title: PRACTICE[0] + ' — ' + g, titleAr: PRACTICE[1] + ' — ' + g, min: 20, kind: 'practice' });
  });
  return out;
}
const S1 = n => 'Session ' + n + ' - ';
export function bootcampTemplate() {
  const dev1 = [[1, ['Intro 001', 'Odoo Hosting - 002', 'Download Options - 003', 'Installation Options - 004', 'Docker - 005', 'Docker Config - 006', 'Odoo Config - 007', 'Running Odoo - 008', 'Q&A - 009']],
    [2, ['Intro - 001', 'Modules - 002', 'Modules Declaration - 003', 'Models & Fields - 004', 'Q&A - 005']],
    [3, ['Intro - 001', 'What is a View - 002', 'List Views - 003', 'Form Views - 004', 'Actions & Menu Items - 005', 'View Loading and Debugging - 006', 'Access Rights - 007', 'Views Enhancements - 008', 'Q&A - 009']],
    [4, ['Intro - 001', 'Relational Fields Types - 002', 'Many2one Relation - 003', 'One2many Relation - 004', 'Many2many Relation + Recap - 005', 'Q&A - 006']],
    [5, ['Intro - 001', 'Object Buttons - 002', 'Odoo UserError - 003', 'Action Buttons - 004', 'Unlink Override - 005', 'Q&A - 006']]].flatMap(([n, ls]) => ls.map(l => S1(n) + l));
  const dev2 = [[6, ['Intro - 001', 'Computed Fields + api.depends - 002', 'Related Fields - 003', 'Smart Buttons - 004', 'Q&A - 005']],
    [7, ['Intro - 001', 'api.constrains - 002', 'api.onchange - 003', 'api.model - 004', 'api.model_create_multi - 005', 'Q&A - 006']],
    [8, ['Intro - 001', 'Write Function - 002', 'Search View & Filters - 003', 'Group By & Default Filters - 004', 'Q&A - 005']],
    [9, ['Intro - 001', 'Model Inheritance - 002', 'View Inheritance - 003', 'Linking Models - 004', 'Session Exercise - 005', 'Q&A - 006']],
    [10, ['Intro - 001', 'env - 002', 'Search & Browse - 003', 'sudo - 004', 'Context - 005', 'Chatter - 006', 'Inheritance 2 - 007', 'Method Overriding - 008', 'Attributes Xpath - 009', 'Q&A - 0010']]].flatMap(([n, ls]) => ls.map(l => S1(n) + l));
  const ws = [[11, ['Intro - 001', 'In Class Practice - 002', 'Translations - 003', 'Discussion - 004']],
    [12, ['Debugging Broken Module - 001', 'Xpath on _div_ - 002', 'Module Practice - 003', 'Project Q&A - 004', 'Q&A - 005']]].flatMap(([n, ls]) => ls.map(l => S1(n) + l));
  const ws2 = [[13, ['Intro - 001', 'Paper Formats - 002', 'Report Action - 003', 'Report Template - 004', 'Reports Menu Item - 005', 'Wizards - 006', 'Editing Existing Templates - 007', 'Q&A - 008']],
    [14, ['Intro - 001', 'Action Types - 002', 'Server Actions - 003', 'Scheduled Actions - 004', 'Automated Actions - 005', 'Choosing an action - 006', 'Integrations - 007', 'Q&A - 008']]].flatMap(([n, ls]) => ls.map(l => S1(n) + l)).concat(['Session 15 - CV & Interview Questions']);
  const wsPer = Math.round(580 / 26);
  const C = (en, ar, min) => ({ title: en, titleAr: ar, min, kind: 'checkpoint' });
  const sections = [
    sec('Linux (Operating System)', 200, ['Session 1 - Terms and conditions', 'Session 1 - Operating System part 1', 'Session 1 - Operating System part 2', 'Session 1 - Command part 1', 'Session 1 - Command part 2', 'Session 1 - QA'], { optional: true }),
    sec('Python', 0, [['Session 2 - Python Fundamentals part 1', 30, 'video'], ['Session 2 - Python Fundamentals part 2', 30, 'video'], ['Session 2 - Python Fundamentals part 3', 30, 'video'], ['Session 2 - Python Fundamentals part 4', 30, 'video'],
      ['Session 2 - Python Fundamentals - Solve some mistake', 15, 'video'], ['Session 2 - Python Fundamentals PDF & exam', 25, 'exam'], ['Session 3 - Python - part 1', 40, 'video'], ['Session 3 - Python - Part 2', 40, 'video'],
      ['Session 3 - Demo - conditions.py - 01', 7, 'file'], ['Session 3 - Demo - loops.py - 02', 7, 'file'], ['Session 3 - Demo - lists.py - 03', 7, 'file'], ['Session 3 - Demo - dicts.py - 04', 7, 'file'], ['Session 3 - Demo - domains.py - 05', 7, 'file'], ['Session 3 - Demo - remove_duplicates.py - 06', 7, 'file'],
      ['Session 3 - Homework - README.md', 5, 'file'], ['Session 3 - Homework - hw2_mini_crm.py', 40, 'task'],
      ['Session 3 - In class - task_a_score_classifier.py', 20, 'task'], ['Session 3 - In class - task_b_active_leads.py', 20, 'task'], ['Session 3 - In class - task_c_pipeline_report.py', 20, 'task'], ['Session 3 - In class - task_d_remove_duplicates.py', 20, 'task'],
      ['Session 3 - Solution - task_a_score_classifier.py', 5, 'file'], ['Session 3 - Solution - task_b_active_leads.py', 5, 'file'], ['Session 3 - Solution - task_c_pipeline_report.py', 5, 'file'], ['Session 3 - Solution - task_d_remove_duplicates.py', 5, 'file'],
      ['Session 4 - Python', 60, 'video'], ['Session 4 - session_4_functions_modules_v2.pptx', 10, 'file'], ['Session 4 - parameters_and_return_example.py', 5, 'file'], ['Session 4 - math_2.py', 5, 'file'], ['Session 4 - math_1.py', 5, 'file'], ['Session 4 - CHEAT_SHEET', 10, 'file'],
      ['Session 4 - Demo - functions.py', 8, 'file'], ['Session 4 - Demo - errors.py', 8, 'file'], ['Session 4 - Demo - logging.py', 8, 'file'], ['Session 4 - Module - lead_utils.py', 8, 'file'], ['Session 4 - Module - main.py', 8, 'file'],
      ['Session 4 - Home work - main', 30, 'task'], ['Session 4 - Home work - README.md', 5, 'file'], ['Session 4 - Home work - init__.py', 5, 'file'], ['Session 4 - Home work - reports.py', 10, 'task'], ['Session 4 - Home work - validators.py', 10, 'task'],
      ['Session 4 - In class - pipeline_stats.py', 20, 'task'], ['Session 4 - In class - run_task_c.py', 15, 'task'], ['Session 4 - In class - task_a_format_summary.py', 20, 'task'], ['Session 4 - In class - task_b_safe_divide.py', 15, 'task'],
      ['Session 5 - practice S1 - S2 - S3', 75, 'task'], ['Session 6 - Python - OOP', 80, 'video'], ['Session 7 - Python - Git', 50, 'video']]),
    { ...sec('SQL', 0, [['SQL - Session 1', 50, 'video'], ['SQL - Session 2 - Part 1', 40, 'video'], ['SQL - Session 2 - part 2', 40, 'video']]),
      items: sec('SQL', 0, [['SQL - Session 1', 50, 'video'], ['SQL - Session 2 - Part 1', 40, 'video'], ['SQL - Session 2 - part 2', 40, 'video']]).items
        .concat([C('Checkpoint 1: Python + SQL + Git — a mini CRM script in a git repo, plus 5 SQL queries on your Odoo DB', 'محطة ١: بايثون + SQL + Git — سكريبت CRM صغير في ريبو git، و٥ استعلامات SQL على داتابيز أودو بتاعتك', 60)]) },
    sec('Odoo Business', 775, ['What is Odoo & Its History', 'What is ERP & Why Companies Need It', 'How to Create an Odoo Account', 'How to Create an Odoo Database', 'Get Familiar With Odoo', 'Code Knowledge vs. Business Knowledge',
      'Business Of purchasing', 'Create Product & Vendor', 'Purchase Request (Approval Module)', 'Procurement cycle', 'Checking Product Receipt and Invoice Status & Purchase Agreement', 'Business of sales cycle', 'CRM', 'Sales Cycle',
      'Quotation Template', 'Pro-forma invoice', 'Order to upsell', 'Price list', 'Business Of Inventory', 'Warehouse & Location', 'Receive & Deliver in 1-2-3 Step _ Lot & Serial number', 'Backorder & Scrap & Adjustment',
      'Business Requirements', 'Business of accounting', 'Chart Of Account', 'Journals', 'Journal Entry Review (18 & 19)', 'Invoice & Bill Payment', 'Bill Of Material', 'Manufacturing order - journal entries', 'MTO', 'By Products', 'Work center', 'KIT Bom'], { known: true }),
    { ...sec('Odoo Development - Part 1', 494, dev1), items: withPractice(sec('', 494, dev1).items, true)
      .concat([C('Checkpoint 2: your own module — models, list/form views, menus, access rights, Many2one/One2many/Many2many, buttons + UserError', 'محطة ٢: موديول بتاعك — موديلز، فيوز ليست وفورم، منيوهات، صلاحيات، علاقات Many2one/One2many/Many2many، زراير + UserError', 60)]) },
    { ...sec('Odoo Development - Part 2', 314, dev2), items: withPractice(sec('', 314, dev2).items, true) },
    { ...sec('Odoo Development - Workshop', 0, []), items: withPractice(ws.map(t => ({ title: t, min: wsPer, kind: 'video' })), true)
      .concat([C('Checkpoint 3: add computed/related fields, onchange, constraints, model & view inheritance and an xpath to your module', 'محطة ٣: ضيف لموديولك حقول computed وrelated وonchange وconstraints ووراثة موديل وفيو وxpath', 60)])
      .concat(withPractice(ws2.map(t => ({ title: t, min: t.includes('CV') ? 30 : wsPer, kind: 'video' })), true).filter(x => !(x.kind === 'practice' && /Session 15/.test(x.title)))) },
    { ...sec('Graduation Project', 157, ['Think as a functional - How to receive Tasks', 'Tasks - part 1', 'Tasks - Part 2', 'Task - Part 3', 'Q&A']),
      items: sec('', 157, ['Think as a functional - How to receive Tasks', 'Tasks - part 1', 'Tasks - Part 2', 'Task - Part 3', 'Q&A']).items
        .concat([C('Checkpoint 4: a report + a wizard + a server / scheduled / automated action + Arabic translation in your module; prepare your CV & interview answers', 'محطة ٤: تقرير + ويزارد + أكشن سيرفر/مجدول/تلقائي + ترجمة عربي في موديولك، وجهّز سيرتك وإجابات المقابلة', 60),
          { title: 'Final review: rebuild the module from scratch, note weak spots', titleAr: 'مراجعة أخيرة: ابني الموديول من الأول وسجّل نقاط ضعفك', min: 90, kind: 'review' }]) },
  ];
  return {
    tpl: 'odoo-bootcamp', title: 'Odoo Developer Bootcamp — Elaskary Academy', titleAr: 'Odoo Developer Bootcamp — أكاديمية العسكري',
    url: 'https://elaskary-academy.odoo.com/slides/odoo-developer-bootcamp-50', short: 'Odoo bootcamp', shortAr: 'كورس أودو',
    sections: sections.map(s => ({ title: s.title, optional: !!s.optional, known: !!s.known, items: s.items })),
    defaults: { weeks: 4, skip: ['Odoo Business', 'Linux (Operating System)'], from: 'Session 2 - Python Fundamentals part 4', avail: [75, 75, 75, 75, 75, 240, 240] },
  };
}
export const TEMPLATES = [bootcampTemplate];

// ---------- نوع الدرس ومجموعته ----------
export function kindOf(t) {
  const s = String(t).toLowerCase();
  if (/exam|quiz|اختبار|امتحان/.test(s)) return 'exam';
  if (/home ?work|in class|practice|exercise|task|project|واجب|تمرين|تطبيق/.test(s)) return 'task';
  if (/\.(py|md|pptx?|pdf|xml|csv|txt|zip)\b|cheat|sheet|slides|ملف/.test(s)) return 'file';
  return 'video';
}
export function groupOf(t) { const m = String(t).match(/^\s*(session\s*\d+|sql\s*-\s*session\s*\d+|part\s*\d+|week\s*\d+|الجلسة\s*\d+|المحاضرة\s*\d+)/i); return m ? m[1].replace(/\s+/g, ' ').replace(/^sql - /i, 'SQL ').trim() : ''; }

// ---------- لزق المنهج ----------
// سطر عنوان قسم: بيبدأ بـ # أو بينتهي بـ «:». المدة اختيارية: «25 min» أو «1h 20m» أو «1 hr 20 min» أو «12:30» (دقايق:ثواني) أو «1:05:00».
export function parseDuration(s) {
  const t = String(s);
  let m = t.match(/(\d+):(\d{2}):(\d{2})/); if (m) return +m[1] * 60 + +m[2] + (+m[3] >= 30 ? 1 : 0);
  m = t.match(/(?:^|\s|\()(\d{1,3}):(\d{2})(?!\d)/); if (m) return Math.max(1, +m[1] + (+m[2] >= 30 ? 1 : 0));
  let h = 0, mi = 0, hit = false;
  const hm = t.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours|س|ساعة|ساعات)\b/i); if (hm) { h = +hm[1]; hit = true; }
  const mm = t.match(/(\d+)\s*(?:m|min|mins|minute|minutes|د|دقيقة|دقايق|دقائق)\b/i); if (mm) { mi = +mm[1]; hit = true; }
  return hit ? Math.round(h * 60 + mi) : 0;
}
const stripDur = s => String(s).replace(/[([]?\s*\d+:\d{2}(?::\d{2})?\s*[)\]]?/g, '').replace(/[(\[]?\s*\d+(?:\.\d+)?\s*(?:h|hr|hrs|hours?|m|min|mins|minutes?|س|ساعة|د|دقيقة|دقايق)\b\s*[)\]]?/gi, '').replace(/\s*[-–·|,]\s*$/, '').replace(/^\s*[-*•\d.)]+\s+/, '').trim();
export function parseCurriculum(text, defMin = 20) {
  const sections = []; let cur = null;
  String(text || '').split(/\r?\n/).forEach(raw => {
    const line = raw.trim(); if (!line) return;
    const head = /^#+\s*/.test(line) || /:\s*$/.test(line);
    if (head) { const tl = stripDur(line.replace(/^#+\s*/, '').replace(/:\s*$/, '')); if (tl) { cur = { title: tl, items: [] }; sections.push(cur); } return; }
    if (!cur) { cur = { title: 'Lessons', items: [] }; sections.push(cur); }
    const title = stripDur(line) || line, k = kindOf(title), d = parseDuration(line);
    cur.items.push({ title, min: d || (k === 'file' ? 8 : k === 'task' ? 30 : k === 'exam' ? 25 : defMin), kind: k });
  });
  return sections.filter(s => s.items.length);
}

// ---------- إنشاء كورس ----------
export function createCourse(st, src, { deadline, start = todayIso(), skip = [], from = null, avail = [75, 75, 75, 75, 75, 240, 240], title, url } = {}) {
  let n = 0;
  const c = {
    id: 'c' + uid(), tpl: src.tpl || null, title: title || src.title || 'Course', titleAr: src.titleAr || '', short: src.short || '', shortAr: src.shortAr || '',
    url: url != null ? url : src.url || '', startDate: start, deadline: deadline || addDays(start, 27), studyDays: avail.slice(0, 7).map(x => Math.max(0, Math.min(720, +x || 0))),
    status: 'active', createdAt: new Date().toISOString(), plan: {}, tasks: {}, planAt: null,
    sections: src.sections.map(s => ({ title: s.title, optional: !!s.optional, known: !!s.known, skip: skip.includes(s.title),
      items: s.items.map(it => ({ id: 'i' + (++n), title: it.title, titleAr: it.titleAr || '', min: Math.max(1, Math.round(+it.min || 20)), kind: it.kind || kindOf(it.title), done: false, doneAt: null })) })),
  };
  if (from) { for (const it of items(c)) { if (it.title === from || it.id === from) break; it.done = true; it.doneAt = null; it.before = true; } }   // اللي قبل نقطة البداية «خلص قبل الخطة»
  st.courses = st.courses.filter(x => x.tpl == null || x.tpl !== c.tpl || x.status !== 'active');
  st.courses.push(c); st.active = c.id;
  schedule(c, start);
  return c;
}
export const items = c => c.sections.flatMap(s => s.items);
export const liveItems = c => c.sections.filter(s => !s.skip).flatMap(s => s.items);
export const itemById = (c, id) => items(c).find(x => x.id === id);
export const sectionOf = (c, id) => c.sections.find(s => s.items.some(x => x.id === id));
export const cap = (c, date) => Math.max(0, +c.studyDays[day(date).getDay()] || 0);

// ---------- التوزيع ----------
// بيوزّع الدروس اللي لسه بالترتيب على الأيام من «from» على قد دقايق كل يوم. بيحاول مايقسمش الجلسة الواحدة:
// لو جلسة جديدة هتبدأ وباقي اليوم أقل من ٢٥ دقيقة، بتبدأ اليوم اللي بعده. لو الوقت مايكفيش الكورس، بيكمّل بعد الميعاد (overflow).
export function schedule(c, from = todayIso()) {
  const keep = {};
  Object.entries(c.plan || {}).forEach(([d, ids]) => { const done = ids.filter(id => { const it = itemById(c, id); return it && it.done; }); if (done.length) keep[d] = done; });   // اللي خلص بيفضل في يومه، والباقي بيتوزّع من «from»
  const planned = new Set(Object.values(keep).flat());
  const todo = liveItems(c).filter(it => !it.done && !planned.has(it.id));
  const plan = keep; let d = from, used = (plan[d] || []).reduce((a, id) => a + ((itemById(c, id) || {}).min || 0), 0), guard = 0;
  const next = () => { d = addDays(d, 1); used = 0; };
  let prevGroup = null;
  for (let i = 0; i < todo.length && guard < 2000; guard++) {
    const it = todo[i], capD = cap(c, d);
    if (!capD) { next(); continue; }
    const g = groupOf(it.title), left = capD - used;
    const newGroup = g && g !== prevGroup;
    if (used > 0 && (it.min > left + 10 || (newGroup && left < 25 && it.kind !== 'practice'))) { next(); continue; }
    (plan[d] = plan[d] || []).push(it.id); used += it.min; prevGroup = g || prevGroup; i++;
  }
  c.plan = Object.fromEntries(Object.entries(plan).filter(([, ids]) => ids.length).sort(([a], [b]) => a.localeCompare(b)));
  c.planAt = new Date().toISOString();
  return c.plan;
}
export const planDays = c => Object.keys(c.plan || {}).sort();
export const dayItems = (c, d) => (c.plan[d] || []).map(id => itemById(c, id)).filter(Boolean);
export const dayMin = (c, d) => dayItems(c, d).reduce((a, x) => a + x.min, 0);
export const dayNo = (c, d) => planDays(c).indexOf(d) + 1;
export function dayLabel(c, d, ar) {   // «Session 3 views» — أول جلسة في اليوم + آخر موضوع
  const its = dayItems(c, d).filter(x => x.kind !== 'practice');
  const first = its[0] || dayItems(c, d)[0]; if (!first) return '';
  const sec = sectionOf(c, first.id);
  if (first.kind === 'checkpoint' || first.kind === 'review') return ar && first.titleAr ? first.titleAr.split('—')[0].trim() : first.title.split('—')[0].split(':')[0].trim();
  const t = first.title.replace(/\.mp4$/i, '').replace(/\s*-\s*0*\d{2,4}$/, '').trim();
  if (!sec || t.toLowerCase().startsWith(sec.title.toLowerCase().split(' ')[0])) return t;
  return sec.title.replace(/Odoo Development - /, 'Odoo Dev ').replace(/Odoo Development/, 'Odoo Dev') + ' · ' + t;
}

// ---------- التقدّم والإيقاع ----------
export function progress(c) {
  const live = liveItems(c), all = live.reduce((a, x) => a + x.min, 0), done = live.filter(x => x.done).reduce((a, x) => a + x.min, 0);
  return { total: all, done, left: all - done, pct: all ? Math.round(done / all * 100) : 0, count: live.length, doneCount: live.filter(x => x.done).length };
}
export function pace(c, today = todayIso()) {
  let behind = 0, ahead = 0, behindDays = 0;
  planDays(c).forEach(d => { const its = dayItems(c, d); if (d < today) { const miss = its.filter(x => !x.done); if (miss.length) behindDays++; behind += miss.reduce((a, x) => a + x.min, 0); } else if (d > today) ahead += its.filter(x => x.done).reduce((a, x) => a + x.min, 0); });
  const net = behind - ahead;
  const p = progress(c), days = planDays(c), last = days[days.length - 1] || today;
  const state = p.left === 0 ? 'done' : net > 15 ? 'behind' : net < -15 ? 'ahead' : 'on';
  return { state, behind: Math.max(0, net), ahead: Math.max(0, -net), behindDays, planEnd: last, projected: projected(c, today), late: last > c.deadline };
}
// لو أعدت التوزيع من النهارده: هتخلص إمتى؟
export function projected(c, today = todayIso()) {
  const copy = JSON.parse(JSON.stringify(c)); schedule(copy, today);
  const ds = planDays(copy).filter(d => dayItems(copy, d).some(x => !x.done)); return ds[ds.length - 1] || today;
}
// الدقايق المطلوبة يوميًا عشان تلحق الميعاد
export function neededPerDay(c, today = todayIso()) {
  const left = progress(c).left; let capSum = 0;
  for (let d = today; d <= c.deadline; d = addDays(d, 1)) capSum += cap(c, d);
  return { left, capSum, short: Math.max(0, left - capSum) };
}

// ---------- علامة «خلص» + تسجيل الدقايق في «التعلّم» ----------
function logLearn(c, it, on, date) {
  try {
    const L = E.load(); L.sessions = L.sessions || [];
    L.sessions = L.sessions.filter(x => x.course !== c.id + ':' + it.id);
    if (on) L.sessions.push({ date, min: it.min, topic: (c.short || c.title) + ' — ' + it.title, course: c.id + ':' + it.id, hour: new Date().getHours() });
    E.save(L); store.emit('learn', L);
  } catch (e) { console.error(e); }
}
export function setDone(st, c, ids, on, date = todayIso()) {
  ids.forEach(id => { const it = itemById(c, id); if (!it || !!it.done === !!on) return; it.done = !!on; it.doneAt = on ? date : null; delete it.before; logLearn(c, it, on, date); });
  if (progress(c).left === 0) c.status = 'done'; else if (c.status === 'done') c.status = 'active';
  syncTasks(c); save(st);
}
export function doneUpTo(st, c, id, date = todayIso()) {
  const list = liveItems(c), i = list.findIndex(x => x.id === id); if (i < 0) return;
  setDone(st, c, list.slice(0, i + 1).filter(x => !x.done).map(x => x.id), true, date);
}
export function replan(st, c, from = todayIso()) { schedule(c, from); syncTasks(c, from); save(st); }

// ---------- المهام: مهمة واحدة لكل يوم مذاكرة ----------
let syncing = false;
export function taskTitle(c, d, ar) {
  const name = ar ? (c.shortAr || c.short || c.title) : (c.short || c.title);
  const m = dayMin(c, d);
  return ar ? `${name} — يوم ${dayNo(c, d)}: ${dayLabel(c, d, true)} (${m} دقيقة)` : `${name} — Day ${dayNo(c, d)}: ${dayLabel(c, d)} (${m} min)`;
}
export function syncTasks(c, from = todayIso()) {
  syncing = true;
  try {
    const ar = (document.documentElement.lang || '').startsWith('ar');
    const days = planDays(c); c.tasks = c.tasks || {};
    // امسح مهام الأيام اللي مابقتش في الخطة (مش خلصانة) + أي تكرار لنفس اليوم
    const mine = store.db.tasks.filter(t => t && t.courseId === c.id);
    const seen = new Set();
    mine.forEach(t => {
      const stale = !days.includes(t.courseDay) && !t.completed;
      const dup = seen.has(t.courseDay) || (c.tasks[t.courseDay] && String(c.tasks[t.courseDay]) !== String(t.id));
      if (stale || dup) { store.removeTask(t.id); if (String(c.tasks[t.courseDay]) === String(t.id)) delete c.tasks[t.courseDay]; } else seen.add(t.courseDay);
    });
    if (c.status === 'deleted') { c.tasks = {}; return; }
    days.forEach(d => {
      const its = dayItems(c, d); if (!its.length) return;
      const allDone = its.every(x => x.done);
      const lines = its.map(x => (x.done ? '✓ ' : '• ') + (ar && x.titleAr ? x.titleAr : x.title) + ' · ' + x.min + (ar ? ' دقيقة' : ' min'));
      const desc = (lines.length > 4 ? lines.slice(0, 4).concat(ar ? `+ ${lines.length - 4} كمان` : `+ ${lines.length - 4} more`) : lines).join('\n');
      const patch = { title: taskTitle(c, d, ar), description: desc, dueDate: d, category: 'learning', courseId: c.id, courseDay: d, link: '#/learn/course', completed: allDone, completedAt: allDone ? (new Date().toISOString()) : null };
      const ex = c.tasks[d] != null ? store.task(c.tasks[d]) : store.db.tasks.find(t => t && t.courseId === c.id && t.courseDay === d);
      if (ex) { const ch = ['title', 'description', 'dueDate', 'completed'].some(k => ex[k] !== patch[k]); if (ch) { if (!!ex.completed === allDone) delete patch.completedAt; store.updateTask(ex.id, patch); } c.tasks[d] = ex.id; }
      else if (d >= from || !allDone) { const t = store.addTask({ ...patch, priority: 'medium', id: c.id + '-' + d }); c.tasks[d] = t.id; }
    });
  } finally { syncing = false; }
}
export function removeCourse(st, c) {
  c.status = 'deleted'; c.plan = {};
  syncing = true; try { store.db.tasks.filter(t => t && t.courseId === c.id && !t.completed).forEach(t => store.removeTask(t.id)); } finally { syncing = false; }
  st.courses = st.courses.filter(x => x.id !== c.id); if (st.active === c.id) st.active = (st.courses[0] || {}).id || null;
  save(st);
}

// لما المهمة تتعلّم «خلصت» من صفحة المهام → دروس اليوم كلها تخلص، والعكس
export function onTaskChange(ev) {
  if (syncing || !ev || ev.kind !== 'task' || !ev.item || !ev.item.courseId) return;
  const t = ev.item, st = load(), c = st.courses.find(x => x.id === t.courseId); if (!c || !c.plan[t.courseDay]) return;
  const its = dayItems(c, t.courseDay), allDone = its.every(x => x.done);
  if (t.completed && !allDone) setDone(st, c, its.filter(x => !x.done).map(x => x.id), true);
  else if (!t.completed && allDone) setDone(st, c, its.map(x => x.id), false);
}
let booted = false;
export function boot() {
  if (booted) return; booted = true;
  store.on('change', onTaskChange);
}
