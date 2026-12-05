// engine.js — عقل قسم التعلّم: الخطة اليومية، إعادة التوزيع، المراجعة المتباعدة، السلسلة، والاقتراحات.
// كله دوال صافية (بتاخد state وترجّع نتيجة) علشان تتختبر لوحدها. التخزين في آخر الملف.
import { TRACKS } from './tracks.js';

export const KEY = 'job-hunter:learn';
export const VERSION = 1;
export const STEPS = [1, 3, 7, 21, 60];          // أيام المراجعة المتباعدة

// ---------- تواريخ محلية ----------
export const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
export const day = s => { const [y, m, d] = String(s).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s, n) => { const d = day(s); d.setDate(d.getDate() + n); return iso(d); };
export const diffDays = (a, b) => Math.round((day(b) - day(a)) / 864e5);   // b - a
export function weekKey(s) {   // الأسبوع بيبدأ السبت (زي باقي التطبيق)
  const d = day(s), back = (d.getDay() - 6 + 7) % 7; d.setDate(d.getDate() - back); return iso(d);
}

// ---------- الحالة ----------
export function blank() {
  return { v: VERSION, tracks: {}, custom: [], avail: { 0: 60, 1: 60, 2: 60, 3: 60, 4: 60, 5: 60, 6: 60 }, target: null,
    done: {}, sessions: [], fb: {}, freezes: {}, boost: [], timer: null, remind: { on: false, time: '20:00' } };
}
export function migrate(o) {
  const b = blank();
  if (!o || typeof o !== 'object') return b;
  const s = { ...b, ...o };
  s.avail = { ...b.avail, ...(o.avail || {}) };
  s.tracks = o.tracks || {}; s.custom = Array.isArray(o.custom) ? o.custom : [];
  s.done = o.done || {}; s.sessions = Array.isArray(o.sessions) ? o.sessions : [];
  s.fb = o.fb || {}; s.freezes = o.freezes || {}; s.boost = Array.isArray(o.boost) ? o.boost : [];
  s.remind = { ...b.remind, ...(o.remind || {}) }; s.v = VERSION;
  return s;
}

// ---------- التراكات والدروس ----------
export const allTracks = s => TRACKS.concat(s.custom || []);
export const findTrack = (s, id) => allTracks(s).find(t => t.id === id);
export function lessonsOf(track) {
  const out = [];
  (track.modules || []).forEach((m, mi) => (m.lessons || []).forEach((l, li) => out.push({ ...l, track: track.id, module: m.id, moduleT: m.t, mi, li })));
  return out;
}
export const followed = s => Object.keys(s.tracks || {}).map(id => findTrack(s, id)).filter(Boolean);
export function primary(s) {
  const ids = Object.keys(s.tracks || {});
  const p = ids.find(id => s.tracks[id].primary) || ids[0];
  return p ? findTrack(s, p) : null;
}
export function lessonById(s, id) {
  for (const t of allTracks(s)) { const l = lessonsOf(t).find(x => x.id === id); if (l) return l; }
  return null;
}
export function progress(s, track) {
  const ls = lessonsOf(track), d = ls.filter(l => s.done[l.id]).length;
  return { done: d, total: ls.length, pct: ls.length ? Math.round(d / ls.length * 100) : 0, minutesLeft: ls.filter(l => !s.done[l.id]).reduce((a, l) => a + estimate(s, l), 0) };
}

// تقدير الوقت بيتعلّم من رأيك: «صعب» بيزوّد دروس التراك ده، «سهل» بيقلّلها (بين 0.6 و 1.8)
export function factor(s, trackId) {
  const f = s.fb && s.fb[trackId]; if (!f || !f.n) return 1;
  return Math.min(1.8, Math.max(0.6, f.sum / f.n));
}
export const estimate = (s, l) => Math.max(10, Math.round((l.min || 30) * factor(s, l.track) / 5) * 5);
export function feedback(s, trackId, kind) {
  const v = kind === 'hard' ? 1.3 : kind === 'easy' ? 0.75 : 1;
  const f = s.fb[trackId] || { sum: 0, n: 0 };
  s.fb[trackId] = { sum: f.sum + v, n: f.n + 1 };
  return s;
}

// الطابور: التراك الأساسي الأول، والباقي بالتبادل؛ والدروس المرفوعة (boost) قدّام
export function queue(s) {
  const tr = followed(s); if (!tr.length) return [];
  const p = primary(s);
  const lists = [p, ...tr.filter(t => t.id !== p.id)].map(t => lessonsOf(t).filter(l => !s.done[l.id]));
  const out = [], seen = new Set();
  (s.boost || []).forEach(id => { const l = lists.flat().find(x => x.id === id); if (l && !seen.has(l.id)) { out.push(l); seen.add(l.id); } });
  // الأساسي ياخد درسين مقابل كل درس من تراك تاني
  const idx = lists.map(() => 0);
  let guard = 0;
  while (guard++ < 5000) {
    let moved = false;
    lists.forEach((ls, i) => {
      const take = i === 0 ? 2 : 1;
      for (let k = 0; k < take; k++) {
        while (idx[i] < ls.length && seen.has(ls[idx[i]].id)) idx[i]++;
        if (idx[i] < ls.length) { out.push(ls[idx[i]]); seen.add(ls[idx[i]].id); idx[i]++; moved = true; }
      }
    });
    if (!moved) break;
  }
  return out;
}

export const capacity = (s, date) => Math.max(0, +s.avail[day(date).getDay()] || 0);
export const minutesOn = (s, date) => s.sessions.filter(x => x.date === date).reduce((a, x) => a + (+x.min || 0), 0);

// الخطة: كل يوم بياخد على قد وقته المتاح. درس أكبر من اليوم كله بياخد اليوم لوحده (ومابيتكدّسش جنبه حاجة).
// أي يوم فات من غير مذاكرة = الدروس بتتزحلق تلقائيًا من النهارده (مابتتجمّعش في يوم واحد).
export function schedule(s, { from, days = 60, max = 500 } = {}) {
  from = from || iso(new Date());
  const q = queue(s).slice(0, max), plan = [];
  let qi = 0;
  const todayUsed = minutesOn(s, from);
  for (let i = 0; i < days && qi < q.length; i++) {
    const date = addDays(from, i);
    let cap = capacity(s, date) - (i === 0 ? todayUsed : 0);
    const items = [];
    if (capacity(s, date) <= 0) { plan.push({ date, items, total: 0, rest: true }); continue; }
    while (qi < q.length) {
      const m = estimate(s, q[qi]);
      if (m <= cap || (!items.length && cap >= capacity(s, date) * 0.5)) { items.push({ lesson: q[qi], min: m }); cap -= m; qi++; }
      else break;
    }
    plan.push({ date, items, total: items.reduce((a, x) => a + x.min, 0), rest: false });
  }
  const last = [...plan].reverse().find(d => d.items.length);
  return { days: plan, finish: qi >= q.length && last ? last.date : null, left: q.length - qi };
}

// قدّام / ورا الخطة: بنقارن عدد الدروس اللي خلصت باللي كان المفروض يخلص لو مشيت على الخطة من يوم ما بدأت
export function pace(s, today = iso(new Date())) {
  const tr = followed(s); if (!tr.length) return null;
  const start = tr.map(t => s.tracks[t.id].started).filter(Boolean).sort()[0] || today;
  if (start >= today) return { diff: 0, expected: 0, done: 0 };
  const fresh = { ...s, done: {}, sessions: [], boost: [] };
  const ideal = schedule(fresh, { from: start, days: diffDays(start, today) + 400 });
  const doneIds = new Set(Object.keys(s.done));
  const doneCount = queue(fresh).filter(l => doneIds.has(l.id)).length;
  let expected = 0, cum = 0, reachDay = 0;
  ideal.days.forEach((d, i) => {
    const before = cum; cum += d.items.length;
    if (d.date < today) expected = cum;
    if (before < doneCount && cum >= doneCount) reachDay = i;
  });
  const todayIdx = diffDays(start, today);
  const doneDay = doneCount === 0 ? 0 : reachDay + 1;
  return { diff: doneDay - todayIdx, expected, done: doneCount };   // موجب = قدّام، سالب = ورا
}

// ---------- المراجعة المتباعدة (SM-2 مبسّط) ----------
export function markDone(s, lessonId, fb = 'ok', today = iso(new Date())) {
  const step = fb === 'easy' ? 1 : 0;
  s.done[lessonId] = { at: today, fb, step, next: addDays(today, STEPS[step]), reps: 0 };
  s.boost = (s.boost || []).filter(x => x !== lessonId);
  return s;
}
export function review(s, lessonId, fb = 'ok', today = iso(new Date())) {
  const d = s.done[lessonId]; if (!d) return s;
  let step = d.step || 0;
  step = fb === 'hard' ? 0 : fb === 'easy' ? Math.min(STEPS.length - 1, step + 2) : Math.min(STEPS.length - 1, step + 1);
  s.done[lessonId] = { ...d, step, next: addDays(today, STEPS[step]), reps: (d.reps || 0) + 1, last: today };
  return s;
}
export function dueReviews(s, today = iso(new Date())) {
  return Object.entries(s.done).filter(([, d]) => d.next && d.next <= today).map(([id, d]) => ({ id, ...d, lesson: lessonById(s, id) }))
    .filter(x => x.lesson).sort((a, b) => a.next.localeCompare(b.next));
}

// ---------- السلسلة (مع تجميد يوم واحد في الأسبوع) ----------
export function activeDays(s) {
  const set = new Set(s.sessions.filter(x => (+x.min || 0) > 0).map(x => x.date));
  Object.values(s.done).forEach(d => { if (d.at) set.add(d.at); if (d.last) set.add(d.last); });
  return set;
}
export function streak(s, today = iso(new Date())) {
  const act = activeDays(s), frozen = [];
  const usedWeeks = new Set();
  let cur = 0, d = act.has(today) ? today : addDays(today, -1);
  if (!act.has(d)) {
    // امبارح فاضي: ممكن يتغطّى بتجميد لو قبله نشاط
    if (act.has(addDays(d, -1)) && !usedWeeks.has(weekKey(d))) { frozen.push(d); usedWeeks.add(weekKey(d)); d = addDays(d, -1); }
    else return { current: 0, best: best(act), frozen, today: act.has(today) };
  }
  for (let guard = 0; guard < 4000; guard++) {
    if (act.has(d)) { cur++; d = addDays(d, -1); continue; }
    const wk = weekKey(d);
    if (!usedWeeks.has(wk) && act.has(addDays(d, -1))) { frozen.push(d); usedWeeks.add(wk); d = addDays(d, -1); continue; }
    break;
  }
  return { current: cur, best: Math.max(cur, best(act)), frozen, today: act.has(today) };
}
function best(act) {
  const ds = [...act].sort(); let b = 0, run = 0, prev = null;
  ds.forEach(x => { run = prev && diffDays(prev, x) === 1 ? run + 1 : 1; b = Math.max(b, run); prev = x; });
  return b;
}

// ---------- أرقام ----------
export function heatmap(s, weeks = 16, today = iso(new Date())) {
  const end = day(today), back = (end.getDay() - 6 + 7) % 7;
  const start = addDays(today, -back - (weeks - 1) * 7);
  const per = {};
  s.sessions.forEach(x => { per[x.date] = (per[x.date] || 0) + (+x.min || 0); });
  const cells = [];
  for (let i = 0; i < weeks * 7; i++) { const date = addDays(start, i); if (date > today) break; cells.push({ date, min: per[date] || 0 }); }
  return cells;
}
export function weekly(s, n = 8, today = iso(new Date())) {
  const wk0 = weekKey(today), out = [];
  for (let i = n - 1; i >= 0; i--) {
    const ws = addDays(wk0, -7 * i), we = addDays(ws, 6);
    out.push({ start: ws, min: s.sessions.filter(x => x.date >= ws && x.date <= we).reduce((a, x) => a + (+x.min || 0), 0) });
  }
  return out;
}
export function totals(s) {
  const byTrack = {}, bySkill = {};
  s.sessions.forEach(x => {
    if (x.track) byTrack[x.track] = (byTrack[x.track] || 0) + (+x.min || 0);
    const l = x.lessonId && lessonById(s, x.lessonId);
    (l ? l.skills : x.skill ? [x.skill] : []).forEach(k => { bySkill[k] = (bySkill[k] || 0) + (+x.min || 0); });
  });
  return { byTrack, bySkill, all: s.sessions.reduce((a, x) => a + (+x.min || 0), 0) };
}

// ---------- المهارات ----------
const SYN = { js: 'javascript', 'react.js': 'react', reactjs: 'react', ts: 'typescript', 'node': 'node.js', nodejs: 'node.js', postgres: 'postgresql', k8s: 'kubernetes',
  'ci-cd': 'ci/cd', cicd: 'ci/cd', py: 'python', 'rest api': 'rest', 'restful': 'rest', 'html5': 'html', 'css3': 'css', 'jest': 'testing', 'unit testing': 'testing' };
export const norm = k => { const x = String(k || '').trim().toLowerCase(); return SYN[x] || x; };
export function vocabulary(s) {
  const v = new Map();
  allTracks(s).forEach(t => lessonsOf(t).forEach(l => (l.skills || []).forEach(k => { if (!v.has(norm(k))) v.set(norm(k), k); })));
  return v;   // normalized → display
}
export function jobSkills(job, vocab) {
  const found = new Set();
  (job.requirements || []).forEach(r => { const n = norm(r); if (vocab.has(n)) found.add(n); });
  const text = (' ' + [job.title, job.description].join(' ').toLowerCase() + ' ').replace(/[(),/]/g, ' ');
  vocab.forEach((disp, n) => { if (n.length > 1 && new RegExp('[^a-z0-9+#.]' + n.replace(/[.+#/]/g, '\\$&') + '[^a-z0-9+#]').test(text)) found.add(n); });
  return [...found];
}
export const mySkillSet = mySkills => new Set(String(mySkills || '').split(/[,\n]/).map(norm).filter(Boolean));

// ---------- الاقتراحات (كل واحد معاه «ليه») ----------
export function suggestions(s, { jobs = [], mySkills = '', now = new Date() } = {}) {
  const today = iso(now), out = [], vocab = vocabulary(s), mine = mySkillSet(mySkills);
  const live = jobs.filter(j => !j.archived && j.status !== 'rejected');
  // (أ) المهارات المطلوبة في وظايفك ومش عندك
  const demand = new Map();
  live.forEach(j => jobSkills(j, vocab).forEach(k => { if (!mine.has(k)) { const e = demand.get(k) || { jobs: [] }; e.jobs.push(j); demand.set(k, e); } }));
  const pending = allTracks(s).flatMap(lessonsOf).filter(l => !s.done[l.id]);
  [...demand.entries()].sort((a, b) => b[1].jobs.length - a[1].jobs.length).slice(0, 3).forEach(([k, e]) => {
    const lesson = pending.find(l => (l.skills || []).some(x => norm(x) === k && (s.tracks[l.track] || true)));
    if (!lesson) return;
    out.push({ kind: 'skill', skill: vocab.get(k) || k, count: e.jobs.length, jobs: e.jobs.map(j => j.company).slice(0, 3), lesson, followedTrack: !!s.tracks[lesson.track], score: 50 + e.jobs.length * 10 });
  });
  // (ب) مقابلة خلال 7 أيام
  live.forEach(j => {
    const at = j.interviewAt && new Date(String(j.interviewAt).length === 10 ? j.interviewAt + 'T09:00' : j.interviewAt);
    if (!at || isNaN(at)) return;
    const d = diffDays(today, iso(at));
    if (d < 0 || d > 7) return;
    const skills = jobSkills(j, vocab);
    // درسين تحضير مقابلات + لحد 3 دروس في مهارات الوظيفة نفسها (من التراكات اللي بتذاكرها الأول)
    const ivp = pending.filter(l => l.track === 'interview').slice(0, 2);
    const own = pending.filter(l => l.track !== 'interview' && (l.skills || []).some(x => skills.includes(norm(x))))
      .sort((a, b) => (s.tracks[b.track] ? 1 : 0) - (s.tracks[a.track] ? 1 : 0)).slice(0, 3);
    const prep = ivp.concat(own);
    out.push({ kind: 'interview', job: j, days: d, lessons: prep, score: 100 - d * 5 });
  });
  // (ج) مراجعات النهارده
  const rv = dueReviews(s, today);
  if (rv.length) out.push({ kind: 'review', count: rv.length, items: rv, score: 70 });
  // (د) الاستمرار: آخر مرة ذاكرت + أحسن وقت
  const act = [...activeDays(s)].sort(), last = act[act.length - 1];
  if (followed(s).length && last && diffDays(last, today) >= 2) out.push({ kind: 'comeback', days: diffDays(last, today), score: 80 });
  const hours = s.sessions.filter(x => x.hour != null).map(x => +x.hour);
  if (hours.length >= 4) {
    const bucket = h => h < 12 ? 'morning' : h < 17 ? 'afternoon' : h < 21 ? 'evening' : 'night';
    const cnt = {}; hours.forEach(h => { cnt[bucket(h)] = (cnt[bucket(h)] || 0) + 1; });
    const top = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0];
    if (top && top[1] / hours.length >= 0.5) out.push({ kind: 'besttime', when: top[0], share: Math.round(top[1] / hours.length * 100), score: 20 });
  }
  // (هـ) مهارة خلّصت دروسها → ضيفها لمهاراتك
  const bySkill = {};
  followed(s).forEach(t => lessonsOf(t).forEach(l => (l.skills || []).forEach(k => { const n = norm(k); (bySkill[n] = bySkill[n] || { all: 0, done: 0, disp: k }); bySkill[n].all++; if (s.done[l.id]) bySkill[n].done++; })));
  Object.entries(bySkill).forEach(([n, v]) => { if (v.all >= 2 && v.done === v.all && !mine.has(n)) out.push({ kind: 'addskill', skill: v.disp, lessons: v.all, score: 60 }); });
  return out.sort((a, b) => b.score - a.score);
}

// ---------- التخزين ----------
export function load(ls = globalThis.localStorage) { try { return migrate(JSON.parse(ls.getItem(KEY) || 'null')); } catch (_) { return blank(); } }
export function save(s, ls = globalThis.localStorage) { try { ls.setItem(KEY, JSON.stringify(s)); return true; } catch (_) { return false; } }
