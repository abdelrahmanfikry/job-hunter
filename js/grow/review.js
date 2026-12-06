// grow/review.js — حسابات «مراجعة الأسبوع» (دوال صافية، بتاخد البيانات والتاريخ كمدخلات علشان تتجرّب).
// التخزين: localStorage 'job-hunter:review' = { v, reviews: [{ week, at, summary, wins, blockers, notes, commitments, mood }] }

export const KEY = 'job-hunter:review';
const DAY = 864e5;

export const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const day = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
const inRange = (s, a, b) => !!s && String(s).slice(0, 10) >= a && String(s).slice(0, 10) <= b;
const msDate = ms => iso(new Date(ms));

// أول يوم في الأسبوع اللي فيه التاريخ (ws: 0 = الحد … 6 = السبت)
export function weekStartOf(date, ws = 6) {
  const d = day(date), back = (d.getDay() - ws + 7) % 7; d.setDate(d.getDate() - back); return iso(d);
}
export const weekEnd = start => addDays(start, 6);

// الأسبوع اللي بنراجعه: يوم آخر الأسبوع → الأسبوع الحالي، غير كده → الأسبوع اللي فات
export function reviewWeek(today, ws = 6) {
  const start = weekStartOf(today, ws);
  return addDays(start, 6) === today ? start : addDays(start, -7);
}

// المراجعة مستحقة: آخر يوم في الأسبوع أو أول يومين من الأسبوع الجديد، ومفيش مراجعة متسجّلة للأسبوع ده
export function reviewDue(state, today, ws = 6) {
  const start = weekStartOf(today, ws), pos = Math.round((day(today) - day(start)) / DAY);   // 0..6
  if (!(pos === 6 || pos <= 1)) return { due: false };
  const week = reviewWeek(today, ws);
  const done = (state.reviews || []).some(r => r.week === week);
  return { due: !done, week, lastDay: pos === 6 };
}

// ملخص الأسبوع من البيانات الحقيقية
// jobs: [{status, dateApplied, lastFollowUp, interviewAt, history:[{status, from, at}] , ghosted}]
// learn: حالة التعلّم (sessions [{date, min}], done {id:{at}}) أو null
export function summarize({ jobs = [], learn = null, goal = 5, week, streak = null }) {
  const a = week, b = weekEnd(week);
  const hist = j => (j.history || []).filter(h => h && h.at && inRange(msDate(h.at), a, b));
  const sent = jobs.filter(j => j.status !== 'saved' && inRange(j.dateApplied, a, b));
  const added = jobs.filter(j => j.history && j.history[0] && j.history[0].at && inRange(msDate(j.history[0].at), a, b));
  const replies = jobs.filter(j => !j.ghosted && hist(j).some(h => ['interview', 'offer', 'rejected'].includes(h.status) && (h.from === 'applied' || h.from === 'interview' || !h.from)));
  const interviews = jobs.filter(j => inRange(j.interviewAt, a, b) || hist(j).some(h => h.status === 'interview'));
  const offers = jobs.filter(j => hist(j).some(h => h.status === 'offer'));
  const rejections = jobs.filter(j => hist(j).some(h => h.status === 'rejected'));
  const followUps = jobs.filter(j => inRange(j.lastFollowUp, a, b));
  let studyMin = 0, lessons = 0, studyDays = 0;
  if (learn) {
    const ss = (learn.sessions || []).filter(x => inRange(x.date, a, b));
    studyMin = ss.reduce((t, x) => t + (+x.min || 0), 0);
    lessons = Object.values(learn.done || {}).filter(d => inRange(d.at, a, b)).length;
    studyDays = new Set(ss.filter(x => (+x.min || 0) > 0).map(x => x.date)).size;
  }
  return {
    week: a, end: b, goal: +goal || 0,
    sent: sent.length, added: added.length, replies: replies.length, interviews: interviews.length,
    offers: offers.length, rejections: rejections.length, followUps: followUps.length,
    studyMin, lessons, studyDays, streak: streak == null ? null : +streak,
    goalPct: goal ? Math.min(100, Math.round(sent.length / goal * 100)) : 0,
  };
}

// اقتراح التزامات الأسبوع الجاي من الأرقام (المستخدم بيعدّلها)
export function suggest(sum, { dueFollowUps = [], upcomingInterviews = 0, learnActive = false } = {}) {
  const base = Math.max(sum.goal || 5, 1);
  const apply = sum.sent >= base ? Math.min(base + 2, 30) : Math.max(base, sum.sent + 1);
  const out = [{ kind: 'apply', n: apply }];
  if (dueFollowUps.length) out.push({ kind: 'follow', ids: dueFollowUps.slice(0, 5) });
  if (learnActive) out.push({ kind: 'study', n: Math.max(3, Math.min(10, sum.lessons + 1 || 3)) });
  out.push({ kind: 'practice', n: upcomingInterviews ? 5 : 3 });
  return out;
}

// التزامات → مواعيد في التقويم (بتتوزّع على أيام الأسبوع الجاي)
export function commitmentsToEvents(commitments, { nextWeek, labels, jobsById = {} }) {
  const evs = []; let id = Date.now();
  const at = n => addDays(nextWeek, n);
  for (const c of commitments) {
    if (c.kind === 'apply' && c.n > 0) evs.push({ id: id++, title: labels.apply(c.n), date: at(0), time: '10:00', jobId: null, reminder: '', source: 'review' });
    if (c.kind === 'follow') (c.ids || []).forEach((jid, i) => { const j = jobsById[jid]; if (j) evs.push({ id: id++, title: labels.follow(j), date: at(Math.min(i, 4)), time: '11:00', jobId: String(j.id), reminder: '', source: 'review' }); });
    if (c.kind === 'study' && c.n > 0) evs.push({ id: id++, title: labels.study(c.n), date: at(1), time: '20:00', jobId: null, reminder: '', source: 'review' });
    if (c.kind === 'practice' && c.n > 0) evs.push({ id: id++, title: labels.practice(c.n), date: at(2), time: '19:00', jobId: null, reminder: '', source: 'review' });
  }
  return evs;
}

// ترند للأسابيع اللي فاتت (لرسمة صغيرة)
export function trend(state, key = 'sent', n = 8) {
  return (state.reviews || []).slice().sort((x, y) => x.week.localeCompare(y.week)).slice(-n).map(r => ({ week: r.week, v: +(r.summary && r.summary[key]) || 0 }));
}

export function blank() { return { v: 1, reviews: [] }; }
export function migrate(o) { if (!o || typeof o !== 'object' || !Array.isArray(o.reviews)) return blank(); return { v: 1, reviews: o.reviews.filter(r => r && r.week) }; }
export function load() { try { return migrate(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (_) { return blank(); } }
export function save(s) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true; } catch (_) { return false; } }
export function upsert(s, rec) { const i = s.reviews.findIndex(r => r.week === rec.week); if (i >= 0) s.reviews[i] = rec; else s.reviews.push(rec); return s; }
