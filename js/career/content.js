// content.js — أسئلة المقابلات، خطاب التقديم، سكريبتات التفاوض، والمدرّب (من غير نت).
import * as store from '../store.js';
import { T, isAr, num } from '../i18n.js';

// ---------- تخزين عدّة الشغل ----------
export const CAREER_KEY = 'job-hunter:career';
let cache = null;
export function career() {
  if (!cache) { try { cache = JSON.parse(localStorage.getItem(CAREER_KEY) || 'null'); } catch (_) { cache = null; } }
  if (!cache || typeof cache !== 'object') cache = {};
  cache.v = 1; cache.star = cache.star || {}; cache.practice = Array.isArray(cache.practice) ? cache.practice : []; cache.coach = Array.isArray(cache.coach) ? cache.coach : [];
  return cache;
}
export function saveCareer() { try { localStorage.setItem(CAREER_KEY, JSON.stringify(career())); } catch (_) {} }
export function reloadCareer() { cache = null; return career(); }

// ---------- بنك الأسئلة ----------
// كل سؤال: id ثابت + إنجليزي + عربي
const Q = (id, en, ar) => ({ id, en, ar });
export const ROLES = [
  { id: 'behavioral', en: 'Behavioral', ar: 'سلوكية (لأي وظيفة)', q: [
    Q('b1', 'Tell me about yourself.', 'عرّفني بنفسك.'),
    Q('b2', 'Why do you want to work here?', 'ليه عاوز تشتغل معانا؟'),
    Q('b3', 'Tell me about a difficult problem you solved.', 'احكيلي عن مشكلة صعبة حليتها.'),
    Q('b4', 'Tell me about a conflict with a teammate and how you handled it.', 'احكيلي عن خلاف مع زميل واتصرفت إزاي.'),
    Q('b5', 'Tell me about a mistake you made and what you learned.', 'إيه غلطة عملتها واتعلمت منها إيه؟'),
    Q('b6', 'Tell me about a time you had a tight deadline.', 'احكيلي عن ميعاد تسليم ضيق وعملت إيه.'),
    Q('b7', 'Where do you see yourself in three years?', 'شايف نفسك فين بعد ٣ سنين؟'),
    Q('b8', 'What are your salary expectations?', 'المرتب اللي متوقعه كام؟'),
  ] },
  { id: 'frontend', re: /front.?end|react|angular|vue|ui developer|web developer|javascript/i, en: 'Frontend', ar: 'فرونت إند', q: [
    Q('f1', 'How does the browser render a page, and how do you make it fast?', 'المتصفح بيرسم الصفحة إزاي، وإزاي تخليها أسرع؟'),
    Q('f2', 'Explain state management and when you would use a global store.', 'اشرح إدارة الحالة (state) وإمتى تستخدم store عام.'),
    Q('f3', 'How do you make a page accessible?', 'إزاي تخلي الصفحة سهلة الاستخدام لأصحاب الإعاقات (accessibility)؟'),
    Q('f4', 'Explain the event loop and event delegation.', 'اشرح الـ event loop والـ event delegation.'),
    Q('f5', 'How do you test a React component?', 'بتختبر React component إزاي؟'),
  ] },
  { id: 'backend', re: /back.?end|api|node|java\b|python|\.net|php|django|spring|server/i, en: 'Backend', ar: 'باك إند', q: [
    Q('k1', 'Design a REST API for a simple feature — endpoints, status codes, errors.', 'صمّم REST API لميزة بسيطة: المسارات، أكواد الحالة، والأخطاء.'),
    Q('k2', 'How do you find and fix a slow database query?', 'إزاي تلاقي query بطيئة وتصلّحها؟'),
    Q('k3', 'Explain transactions and isolation levels.', 'اشرح الـ transactions ومستويات الـ isolation.'),
    Q('k4', 'How would you handle authentication and rate limiting?', 'هتتعامل إزاي مع تسجيل الدخول وتحديد عدد الطلبات (rate limiting)؟'),
  ] },
  { id: 'data', re: /data|analyst|analytics|\bbi\b|machine learning|\bml\b|scientist/i, en: 'Data', ar: 'داتا', q: [
    Q('d1', 'Write a SQL query with a JOIN and GROUP BY for a business question.', 'اكتب SQL فيها JOIN وGROUP BY لسؤال بيزنس.'),
    Q('d2', 'How do you deal with missing or dirty data?', 'بتتعامل إزاي مع داتا ناقصة أو مش نضيفة؟'),
    Q('d3', 'Explain an analysis that changed a decision.', 'احكي عن تحليل غيّر قرار.'),
    Q('d4', 'How would you design an A/B test?', 'هتصمم A/B test إزاي؟'),
  ] },
  { id: 'qa', re: /\bqa\b|quality|test|tester|sdet/i, en: 'QA / Testing', ar: 'اختبار وجودة', q: [
    Q('q1', 'How do you decide what to automate vs test manually?', 'بتقرر إزاي إيه اللي يتعمله automation وإيه يتختبر يدوي؟'),
    Q('q2', 'Write test cases for a login form.', 'اكتب test cases لفورم تسجيل دخول.'),
    Q('q3', 'How do you report a bug so it gets fixed fast?', 'بتكتب الـ bug report إزاي علشان يتصلّح بسرعة؟'),
  ] },
  { id: 'design', re: /design|ux|ui\/ux|product designer/i, en: 'Design', ar: 'تصميم', q: [
    Q('g1', 'Walk me through your design process on a real project.', 'احكيلي خطوات التصميم بتاعتك في مشروع حقيقي.'),
    Q('g2', 'How do you handle feedback you disagree with?', 'بتتعامل إزاي مع رأي مش موافق عليه؟'),
    Q('g3', 'How do you measure if a design worked?', 'بتقيس إزاي إن التصميم نجح؟'),
  ] },
  { id: 'pm', re: /product manager|\bpm\b|project manager|scrum|owner/i, en: 'Product / Project', ar: 'إدارة منتج أو مشروع', q: [
    Q('p1', 'How do you prioritise a backlog?', 'بترتّب الـ backlog إزاي؟'),
    Q('p2', 'Tell me about a product decision you made with data.', 'احكي عن قرار أخدته بالأرقام.'),
    Q('p3', 'How do you handle a deadline that will be missed?', 'بتتصرف إزاي لو ميعاد هيفوت؟'),
  ] },
  { id: 'odoo', re: /odoo|erp/i, en: 'Odoo / ERP', ar: 'أودو وERP', q: [
    Q('o1', 'How do you extend an existing Odoo model and view without breaking upgrades?', 'إزاي تعدّل موديل وفيو في أودو من غير ما الترقية تبوظ؟'),
    Q('o2', 'Explain record rules vs access rights.', 'إيه الفرق بين record rules وaccess rights؟'),
    Q('o3', 'How do computed and related fields work, and when do you store them?', 'الحقول المحسوبة والـ related بتشتغل إزاي، وإمتى تخزّنها؟'),
    Q('o4', 'How would you debug a slow list view?', 'هتحل مشكلة list view بطيئة إزاي؟'),
    Q('o5', 'Walk me through a module you built: manifest, security, data, tests.', 'احكي عن موديول عملته: الـ manifest والصلاحيات والداتا والتستات.'),
  ] },
];
export const qText = q => isAr() ? q.ar : q.en;
export function roleFor(text) { const r = ROLES.find(x => x.re && x.re.test(String(text || ''))); return r ? r.id : 'behavioral'; }
export function questionsFor(roleId) { const r = ROLES.find(x => x.id === roleId) || ROLES[0]; return roleId === 'behavioral' ? r.q : r.q.concat(ROLES[0].q); }

// ---------- خطاب التقديم ----------
const pick = (...xs) => xs.find(x => x && String(x).trim()) || '';
export function letter({ job, cv, tone = 'formal', lang = 'en' }) {
  const p = store.prefs(), d = cv ? cv.data : null;
  const me = pick(p.myName, d && d.contact.name, lang === 'ar' ? '[اسمك]' : '[Your name]');
  const role = pick(job && job.title, p.targetRole, lang === 'ar' ? '[الوظيفة]' : '[Role]');
  const co = pick(job && job.company, lang === 'ar' ? '[الشركة]' : '[Company]');
  const mine = String(p.mySkills || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean).concat(d ? d.skills : []);
  const req = job ? (job.requirements || []) : [];
  const lower = new Set(mine.map(s => s.toLowerCase()));
  const match = [...new Set(req.filter(r => lower.has(String(r).toLowerCase())))].slice(0, 3);
  const skills = (match.length ? match : [...new Set(mine)].slice(0, 3));
  const last = d && d.experience[0];
  const win = d ? d.experience.flatMap(e => e.bullets).find(b => /\d/.test(b)) : '';
  const list = (arr, ar) => arr.length <= 1 ? arr.join('') : arr.slice(0, -1).join(ar ? '، ' : ', ') + (ar ? ' و' : ' and ') + arr[arr.length - 1];
  const S = list(skills, lang === 'ar');
  if (lang === 'ar') {
    if (tone === 'short') return `مرحبًا،\n\nأتقدّم لوظيفة ${role} في ${co}. ${S ? `أعمل بـ ${S}` : 'لدي خبرة عملية مناسبة'}${last ? `، وأعمل حاليًا ${last.role}${last.company ? ' في ' + last.company : ''}` : ''}.${win ? ` من إنجازاتي: ${win}.` : ''}\n\nيسعدني ترتيب مكالمة قصيرة.\n\n${me}`;
    if (tone === 'friendly') return `أهلًا فريق ${co}،\n\nشفت إعلان ${role} وحسّيت إنه مناسب لي جدًا.${S ? ` بشتغل كل يوم بـ ${S}` : ''}${last ? `، وحاليًا ${last.role}${last.company ? ' في ' + last.company : ''}` : ''}.\n\n${win ? `من الحاجات اللي فخور بيها: ${win}.\n\n` : ''}متحمّس جدًا أساعد ${co} وأتعلّم من الفريق. يسعدني نتكلم في أي وقت يناسبكم.\n\nتحياتي،\n${me}`;
    return `السادة فريق التوظيف في ${co}،\n\nتحية طيبة، وبعد،\n\nيسرّني التقدّم لشغل وظيفة ${role}. ${S ? `أمتلك خبرة عملية في ${S}` : 'أمتلك خبرة عملية تتناسب مع متطلبات الوظيفة'}${last ? `، وأعمل حاليًا في منصب ${last.role}${last.company ? ' لدى ' + last.company : ''}` : ''}.\n\n${win ? `ومن أبرز ما حققته: ${win}.\n\n` : ''}أتطلع إلى المساهمة في نجاح ${co}، ويسعدني إجراء مقابلة في الوقت الذي يناسبكم.\n\nمع خالص التقدير،\n${me}`;
  }
  if (tone === 'short') return `Hi,\n\nI'm applying for the ${role} role at ${co}. ${S ? `I work with ${S}` : 'My experience fits the role'}${last ? ` and I'm currently a ${last.role}${last.company ? ' at ' + last.company : ''}` : ''}.${win ? ` Recent result: ${win}.` : ''}\n\nHappy to set up a short call.\n\n${me}`;
  if (tone === 'friendly') return `Hi ${co} team,\n\nI saw the ${role} opening and it looks like a great fit.${S ? ` I use ${S} every day` : ''}${last ? `, currently as a ${last.role}${last.company ? ' at ' + last.company : ''}` : ''}.\n\n${win ? `Something I'm proud of: ${win}.\n\n` : ''}I'd love to help ${co} and learn from the team. Happy to chat whenever suits you.\n\nBest,\n${me}`;
  return `Dear ${co} hiring team,\n\nI am writing to apply for the ${role} position. ${S ? `I bring hands-on experience with ${S}` : 'I bring hands-on experience that matches the role'}${last ? `, and I currently work as a ${last.role}${last.company ? ' at ' + last.company : ''}` : ''}.\n\n${win ? `A recent result I am proud of: ${win}.\n\n` : ''}I would welcome the chance to contribute to ${co} and to discuss how I can help your team.\n\nKind regards,\n${me}`;
}

// ---------- التفاوض ----------
export function offerJobs() { return store.db.jobs.filter(j => j.status === 'offer'); }
export function scripts({ job, target, lang = 'en' }) {
  const p = store.prefs();
  const me = pick(p.myName, lang === 'ar' ? '[اسمك]' : '[Your name]');
  const role = pick(job && job.title, lang === 'ar' ? '[الوظيفة]' : '[Role]');
  const co = pick(job && job.company, lang === 'ar' ? '[الشركة]' : '[Company]');
  const o = (job && job.offer) || {};
  const cur = o.cur || '';
  const fmt = n => (n ? Number(n).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-US') + (cur ? ' ' + cur : '') : '');
  const offered = fmt(o.base) || (lang === 'ar' ? '[الرقم المعروض]' : '[their number]');
  const tgt = pick(target, lang === 'ar' ? '[الرقم اللي بتستهدفه]' : '[your target]');
  const dd = o.decide ? store.parse(o.decide) : null;
  const decide = dd ? new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' }).format(dd) : (lang === 'ar' ? '[تاريخ]' : '[date]');
  if (lang === 'ar') return [
    { id: 'ack', t: 'الرد على العرض وطلب وقت', b: `مرحبًا،\n\nشكرًا جزيلًا على عرض وظيفة ${role} في ${co}، أنا متحمّس جدًا له. هل يمكن أن أرد عليكم بحلول ${decide} بعد مراجعة التفاصيل كاملة؟\n\nتحياتي،\n${me}` },
    { id: 'counter', t: 'طلب راتب أعلى', b: `مرحبًا،\n\nشكرًا مرة أخرى على العرض (${offered}). بناءً على مسؤوليات الوظيفة وخبرتي، كنت أتطلع إلى راتب أساسي ${tgt}. إذا أمكن الوصول لهذا الرقم فأنا مستعد للتوقيع هذا الأسبوع.\n\nتحياتي،\n${me}` },
    { id: 'package', t: 'لو الراتب ثابت: باقي المزايا', b: `مرحبًا،\n\nأتفهّم أن الراتب الأساسي ثابت. هل هناك مرونة في مكافأة توقيع، أو مراجعة للراتب بعد ٦ شهور، أو أيام إجازة إضافية، أو أيام عمل من المنزل؟ أي منها سيساعدني على القبول.\n\nتحياتي،\n${me}` },
    { id: 'expect', t: 'سؤال «متوقع كام؟» في المقابلة', b: `أحب أفهم الدور والمزايا كاملة الأول. ممكن تشاركوني الميزانية المحددة للوظيفة؟ وأكيد هنوصل لرقم مناسب لو فيه توافق.` },
    { id: 'accept', t: 'قبول العرض', b: `مرحبًا،\n\nيسعدني قبول عرض وظيفة ${role} في ${co}. برجاء إرسال العقد والخطوات القادمة، وأتطلع للبدء في [تاريخ].\n\nتحياتي،\n${me}` },
  ];
  return [
    { id: 'ack', t: 'Acknowledge & ask for time', b: `Hi,\n\nThank you for the offer for the ${role} position at ${co} — I'm excited about it. Could I get back to you by ${decide} after reviewing the full package?\n\nBest,\n${me}` },
    { id: 'counter', t: 'Counter on base salary', b: `Hi,\n\nThank you again for the offer (${offered}). Given the scope of the ${role} role and my experience, I was hoping for a base of ${tgt}. If we can get there, I'm ready to sign this week.\n\nBest,\n${me}` },
    { id: 'package', t: 'If base is fixed: the rest of the package', b: `Hi,\n\nI understand the base is fixed. Is there flexibility on a signing bonus, a salary review at 6 months, extra leave, or remote days? Any of these would help me accept.\n\nBest,\n${me}` },
    { id: 'expect', t: '“What are your salary expectations?”', b: `I'd like to understand the role and the full package first. Could you share the budgeted range for this position? I'm confident we can find a number that works if it's a good fit.` },
    { id: 'accept', t: 'Accepting', b: `Hi,\n\nI'm happy to accept the offer for the ${role} position at ${co}. Please send the contract and next steps. Looking forward to starting on [date].\n\nBest,\n${me}` },
  ];
}

// ---------- المدرّب (قواعد على بياناتك، من غير نت) ----------
function numbers() {
  const s = store.stats(), due = store.followUpsDue().length;
  const week = store.db.jobs.filter(j => j.status !== 'saved' && j.dateApplied && store.daysBetween(j.dateApplied) <= 6 && store.daysBetween(j.dateApplied) >= 0).length;
  const upcoming = store.db.jobs.filter(j => j.interviewAt && store.parse(j.interviewAt) && store.parse(j.interviewAt) >= new Date() && j.status !== 'rejected')
    .sort((a, b) => store.parse(a.interviewAt) - store.parse(b.interviewAt));
  return { ...s, due, week, upcoming };
}
function mySkills() { return String(store.pref('mySkills', '') || '').split(/[,\n]/).map(x => x.trim().toLowerCase()).filter(Boolean); }
const KB = [
  { id: 'progress', k: /progress|how am i|stats?|doing|أخبار|ماشي|نسب|تقدّم|تقدم|وضعي/i, a: n => {
    const base = T(`You sent ${n.sent} applications: ${n.replyRate}% got a reply, ${n.interviewRate}% reached an interview, ${n.offers} offer(s). This week: ${n.week}.`,
      `بعتّ ${num(n.sent)} تقديم: ${num(n.replyRate)}٪ اترد عليها، و${num(n.interviewRate)}٪ وصلت لمقابلة، و${num(n.offers)} عرض. الأسبوع ده: ${num(n.week)}.`);
    const tip = n.sent < 10 ? T('Too few to judge yet — 10 tailored applications a week is a solid pace.', 'لسه العدد قليل علشان نحكم — ١٠ تقديمات مفصّلة في الأسبوع وتيرة كويسة.')
      : n.replyRate < 15 ? T('Low reply rate: usually the CV or applying far from your skills. Tailor the CV per job (Career kit → CV → Tailor).', 'نسبة الرد قليلة: غالبًا السيرة أو إنك بتقدّم بعيد عن مهاراتك. فصّل السيرة لكل وظيفة (عدّة الشغل ← السيرة ← فصّلها).')
      : n.interviewRate < 10 ? T('They reply but few interviews: sharpen your first call — a 60-second pitch.', 'بيردوا بس المقابلات قليلة: جهّز تعريف بنفسك في ٦٠ ثانية للمكالمة الأولى.')
      : T('Good momentum — keep the pace.', 'ماشي كويس — كمّل بنفس الوتيرة.');
    return base + '\n' + tip; } },
  { id: 'follow', k: /follow|متابع|ghost|رد عليا|ردّوا/i, a: n => (n.due ? T(`${n.due} application(s) are due for a follow-up now — see Today.`, `عندك ${num(n.due)} تقديم محتاج متابعة دلوقتي — شوف «النهارده».`) : T('No follow-ups are overdue.', 'مفيش متابعات متأخرة.'))
    + '\n' + T('Follow up 5–7 days after applying, once more a week later, then move on. Open a job → Next step drafts the email.', 'تابع بعد ٥–٧ أيام من التقديم، ومرة كمان بعد أسبوع، وبعدها سيبها. افتح الوظيفة ← الخطوة الجاية وهتلاقي الإيميل جاهز.') },
  { id: 'interview', k: /interview|مقابل|انترفيو/i, a: n => {
    const up = n.upcoming.slice(0, 3).map(j => `• ${j.title} — ${j.company} (${String(j.interviewAt).replace('T', ' ').slice(0, 16)})`);
    return (up.length ? T('Your next interviews:\n', 'مقابلاتك الجاية:\n') + up.join('\n') + '\n\n' : '') +
      T('Prepare 5 STAR stories with numbers, map each requirement to a story, prepare 3 questions for them, and send a thank-you the same day. Practise in Career kit → Interview.',
        'جهّز ٥ قصص بطريقة STAR فيها أرقام، واربط كل متطلب بقصة، وحضّر ٣ أسئلة ليهم، وابعت رسالة شكر في نفس اليوم. اتمرّن في عدّة الشغل ← المقابلات.'); } },
  { id: 'skills', k: /skill|learn|study|مهار|اتعلم|أذاكر|اذاكر/i, a: () => {
    const mine = new Set(mySkills()), miss = {};
    store.db.jobs.forEach(j => (j.requirements || []).forEach(r => { const t = String(r).trim(); if (t && !mine.has(t.toLowerCase())) miss[t] = (miss[t] || 0) + 1; }));
    const top = Object.keys(miss).sort((a, b) => miss[b] - miss[a]).slice(0, 5);
    return top.length ? T('Most requested in your jobs and missing from your skills:\n', 'أكتر حاجات مطلوبة في وظايفك ومش في مهاراتك:\n') + top.map(t => `• ${t} (${num(miss[t])})`).join('\n')
      + '\n' + T('Start with the first — a small project on your CV beats a course.', 'ابدأ بأولها — مشروع صغير في السيرة أحسن من كورس.')
      : T('Add requirements to your jobs or fill your skills in Settings to get this.', 'ضيف متطلبات للوظايف أو اكتب مهاراتك في الإعدادات علشان أقدر أحسبها.'); } },
  { id: 'cv', k: /resume|cv|سيرة|سي ?في/i, a: () => T('Start each bullet with a verb and a number (%, time, money, users). One page under ~7 years of experience. Tailor a version per job — Career kit → CV → Tailor to a job. Then run Resume check.',
    'ابدأ كل نقطة بفعل ورقم (٪، وقت، فلوس، مستخدمين). صفحة واحدة لو خبرتك أقل من ٧ سنين. فصّل نسخة لكل وظيفة من عدّة الشغل ← السيرة ← فصّلها على وظيفة، وبعدين اعمل «افحص السيرة».') },
  { id: 'salary', k: /salary|negotiat|offer|راتب|مرتب|تفاوض|عرض/i, a: () => T('Try not to name the first number; ask for the budget. If you must, give a range whose bottom is your real target, and negotiate the whole package. Ready scripts: Career kit → Negotiation.',
    'حاول ماتقولش رقم الأول واسأل عن الميزانية. لو لازم، قول رينج أقله هو هدفك الحقيقي، واتفاوض على الباكدج كلها. سكريبتات جاهزة في عدّة الشغل ← التفاوض.') },
];
export function coachAnswer(q, useData = true) {
  const n = useData ? numbers() : { sent: 0, replyRate: 0, interviewRate: 0, offers: 0, week: 0, due: 0, upcoming: [] };
  const hit = KB.find(x => x.k.test(q));
  if (hit) return { id: hit.id, text: hit.a(n) };
  return { id: 'help', text: T('I can help with: your progress, follow-ups, interviews, skills to learn, your CV, and salary negotiation. (This coach runs on your device, offline — it is not an online AI.)',
    'أقدر أساعدك في: تقدّمك، المتابعات، المقابلات، المهارات اللي تتعلمها، السيرة، والتفاوض على المرتب. (المدرّب ده شغّال على جهازك من غير نت — مش ذكاء اصطناعي أونلاين.)') };
}
