// store.js — مصدر البيانات الوحيد في v2.
// بيقرا ويكتب نفس مفاتيح النسخة القديمة بالظبط (job-hunter:data / job-hunter:prefs / job-hunter:calendarEvents)
// علشان الانتقال بين القديم والجديد مايضيّعش أي حاجة.

const NS = 'job-hunter:';
const KEY_DATA = NS + 'data';
const KEY_PREFS = NS + 'prefs';
const KEY_EVENTS = NS + 'calendarEvents';
const KEY_KIT = 'kit:job-hunter';

export const STAGES = ['saved', 'applied', 'interview', 'offer', 'rejected'];
export const NEXT = { saved: 'applied', applied: 'interview', interview: 'offer', offer: 'offer', rejected: 'saved' };

const listeners = new Map();
export function on(ev, fn) { if (!listeners.has(ev)) listeners.set(ev, new Set()); listeners.get(ev).add(fn); return () => listeners.get(ev).delete(fn); }
export function emit(ev, data) { (listeners.get(ev) || []).forEach(fn => { try { fn(data); } catch (e) { console.error(e); } }); }

function read(key, def) { try { const v = localStorage.getItem(key); return v == null ? def : JSON.parse(v); } catch (_) { return def; } }
function write(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); return true; }
  catch (_) { emit('error', 'storage-full'); return false; }
}

// ---------- التواريخ (محلي، مش UTC) ----------
export function iso(d = new Date()) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
export function today() { return iso(); }
export function parse(s) {
  if (!s) return null;
  if (s instanceof Date) return s;
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(String(s));
  if (m) return new Date(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0));
  const d = new Date(s); return isNaN(d) ? null : d;
}
export function daysBetween(a, b = new Date()) {
  const x = parse(a); if (!x) return null;
  const d1 = new Date(x.getFullYear(), x.getMonth(), x.getDate()), d2 = new Date(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((d2 - d1) / 864e5);
}

// ---------- البيانات ----------
const DEMO_URL = './demo.js';
let data = null;          // { jobs, internships, companies, tasks }
let isDemo = false;

function normalizeJob(j) {
  j.id = j.id ?? Date.now() + Math.random();
  j.status = STAGES.includes(j.status) ? j.status : 'saved';
  j.requirements = Array.isArray(j.requirements) ? j.requirements : (j.requirements ? String(j.requirements).split(/[,\n]/).map(s => s.trim()).filter(Boolean) : []);
  j.history = Array.isArray(j.history) ? j.history : [];
  // النسخة القديمة كانت بتستخدم interviewDate؛ jh-remind بيستخدم interviewAt
  if (!j.interviewAt && j.interviewDate) j.interviewAt = j.interviewDate;
  return j;
}

export async function load() {
  const d = read(KEY_DATA, null);
  if (d && Array.isArray(d.jobs)) {
    data = { jobs: d.jobs, internships: d.internships || [], companies: d.companies || [], tasks: d.tasks || [] };
    isDemo = false;
  } else {
    const mod = await import(DEMO_URL);
    data = mod.demo();
    isDemo = true;
  }
  data.jobs.forEach(normalizeJob);
  // ملاحظات النسخة القديمة كانت متخزنة لوحدها (job-hunter:jobNotes_<id>) — نضمّها للوظيفة مرة واحدة
  if (!isDemo) data.jobs.forEach(j => {
    try {
      const k = NS + 'jobNotes_' + j.id, old = localStorage.getItem(k);
      if (old && old.trim() && !String(j.notes || '').includes(old.trim())) { j.notes = [j.notes, old.trim()].filter(Boolean).join('\n\n'); localStorage.removeItem(k); save(); }
    } catch (_) {}
  });
  data.companies.forEach(c => { c.contacts = Array.isArray(c.contacts) ? c.contacts : []; });
  return data;
}

export function demo() { return isDemo; }
// المزامنة كتبت بيانات جديدة في localStorage: نقراها تاني من غير ما نحفظ فوقها
export async function reload() {
  clearTimeout(saveT);
  const d = read(KEY_DATA, null);
  if (d && Array.isArray(d.jobs)) {
    data = { jobs: d.jobs, internships: d.internships || [], companies: d.companies || [], tasks: d.tasks || [] };
    isDemo = false;
    data.jobs.forEach(normalizeJob);
    data.companies.forEach(c => { c.contacts = Array.isArray(c.contacts) ? c.contacts : []; });
  } else if (!isDemo) { await load(); }
  emit('change', { all: true, remote: true });
}
export function persisting() { return read(KEY_KIT, {}).persist !== false; }

let saveT = 0;
export function save(now) {
  clearTimeout(saveT);
  const run = () => {
    if (!data) return;
    if (isDemo) return;   // البيانات التجريبية مابتتحفظش — لحد ما المستخدم يضيف حاجة بنفسه
    write(KEY_DATA, { jobs: data.jobs, internships: data.internships, companies: data.companies, tasks: data.tasks, v: 2, savedAt: Date.now() });
  };
  if (now) run(); else saveT = setTimeout(run, 250);
}
addEventListener('pagehide', () => save(true));

// أول تعديل حقيقي على البيانات التجريبية: نسأل الواجهة (start fresh / keep sample)
export function adoptDemo(keepSample) {
  if (!isDemo) return;
  if (!keepSample) { data.jobs = []; data.internships = []; data.companies = []; data.tasks = []; }
  isDemo = false;
  const p = prefs(); p.demoDismissed = true; p.samplesOff = !keepSample; writePrefs(p);
  try { if (!keepSample) localStorage.setItem(NS + 'samplesOff', '1'); } catch (_) {}
  save(true); emit('change', { all: true });
}

export const db = {
  get jobs() { return data.jobs; },
  get companies() { return data.companies; },
  get internships() { return data.internships; },
  get tasks() { return data.tasks; },
};

export function job(id) { return data.jobs.find(j => String(j.id) === String(id)); }
export function nextId(arr) { return arr.reduce((m, x) => Math.max(m, +x.id || 0), 0) + 1; }

function touched(kind, item) { if (item && typeof item === 'object') item.updatedAt = Date.now(); if (isDemo) adoptDemo(true); save(); emit('change', { kind, item }); }   // updatedAt: المزامنة بتختار الأحدث لما نفس الوظيفة تتعدّل على جهازين

export function addJob(fields) {
  const j = normalizeJob({ id: nextId(data.jobs), status: 'saved', priority: 'medium', type: 'full-time', datePosted: today(), ...fields });
  if (j.status !== 'saved' && !j.dateApplied) j.dateApplied = today();
  j.history = [{ status: j.status, at: Date.now() }];
  data.jobs.unshift(j);
  ensureCompany(j.company);
  touched('job', j); return j;
}
export function updateJob(id, patch) {
  const j = job(id); if (!j) return null;
  Object.assign(j, patch); touched('job', j); return j;
}
export function setStatus(id, status) {
  const j = job(id); if (!j || !STAGES.includes(status) || j.status === status) return j;
  const prev = j.status; j.status = status;
  if (status !== 'saved' && !j.dateApplied) j.dateApplied = today();
  j.history = (j.history || []).concat({ status, from: prev, at: Date.now() });
  touched('job', j); emit('status', { job: j, from: prev });
  return j;
}
export function removeJob(id) {
  const i = data.jobs.findIndex(j => String(j.id) === String(id)); if (i < 0) return null;
  const [j] = data.jobs.splice(i, 1); touched('job', j); return j;
}
export function restoreJob(j, index = 0) { data.jobs.splice(index, 0, j); touched('job', j); }

export function ensureCompany(name) {
  name = String(name || '').trim(); if (!name) return null;
  let c = data.companies.find(x => String(x.name).toLowerCase() === name.toLowerCase());
  if (!c) { c = { id: nextId(data.companies), name, industry: '', location: '', website: '', notes: '', contacts: [] }; data.companies.push(c); }
  return c;
}
export function updateCompany(id, patch) { const c = data.companies.find(x => String(x.id) === String(id)); if (c) { Object.assign(c, patch); touched('company', c); } return c; }
export function removeCompany(id) { const i = data.companies.findIndex(x => String(x.id) === String(id)); if (i >= 0) { const [c] = data.companies.splice(i, 1); touched('company', c); return c; } return null; }

// ---------- الأحداث (تقويم) ----------
export function events() { return read(KEY_EVENTS, []); }
export function saveEvents(list) { write(KEY_EVENTS, list); emit('change', { kind: 'events' }); }

// ---------- التفضيلات (نفس مفتاح النسخة القديمة) ----------
export function prefs() { return read(KEY_PREFS, {}); }
function writePrefs(p) { write(KEY_PREFS, p); }
export function pref(key, def) { const p = prefs(); return key in p ? p[key] : def; }
export function setPref(key, val) { const p = prefs(); p[key] = val; writePrefs(p); emit('pref', { key, val }); emit('pref:' + key, val); }

// إعدادات Kit القديمة (followDays / persist / ...) — بنقراها ونكتبها في نفس المكان
export function kit(key, def) { const k = read(KEY_KIT, {}); return key in k ? k[key] : def; }
export function setKit(key, val) { const k = read(KEY_KIT, {}); k[key] = val; write(KEY_KIT, k); emit('pref', { key, val }); }

// ---------- حسابات مشتركة ----------
export function counts(list = data.jobs) {
  const c = { saved: 0, applied: 0, interview: 0, offer: 0, rejected: 0 };
  list.forEach(j => { if (c[j.status] != null) c[j.status]++; });
  return c;
}
export function reached(j, stage) {
  const order = { applied: 1, interview: 2, offer: 3 };
  if (j.status === stage) return true;
  if (stage === 'applied') return j.status !== 'saved';
  if (order[j.status] >= order[stage]) return true;
  return (j.history || []).some(h => h.status === stage);
}
export function stats(list = data.jobs) {
  const sent = list.filter(j => j.status !== 'saved');
  const replied = sent.filter(j => j.status !== 'applied' && !(j.status === 'rejected' && j.ghosted));
  const interviews = sent.filter(j => reached(j, 'interview'));
  const offers = sent.filter(j => reached(j, 'offer'));
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  return { total: list.length, sent: sent.length, replied: replied.length, interviews: interviews.length, offers: offers.length,
    replyRate: pct(replied.length, sent.length), interviewRate: pct(interviews.length, sent.length), offerRate: pct(offers.length, sent.length), counts: counts(list) };
}
export function followUpsDue() {
  const n = +kit('followDays', 7); if (!n) return [];
  const snooze = read(NS + 'snooze', {});
  return data.jobs.filter(j => {
    if (j.status !== 'applied') return false;
    const ds = daysBetween(j.lastFollowUp || j.dateApplied);
    return ds != null && ds >= n && !(snooze[j.id] && snooze[j.id] > Date.now());
  }).sort((a, b) => daysBetween(b.lastFollowUp || b.dateApplied) - daysBetween(a.lastFollowUp || a.dateApplied));
}
export function snooze(id, days = 3) { const s = read(NS + 'snooze', {}); s[id] = Date.now() + days * 864e5; write(NS + 'snooze', s); emit('change', { kind: 'snooze' }); }

// ---------- المهام (data.tasks — نفس مكان النسخة القديمة) ----------
export function task(id) { return data.tasks.find(t => String(t.id) === String(id)); }
export function addTask(fields) {
  const t = { id: Date.now() + Math.floor(Math.random() * 1000), title: '', description: '', priority: 'medium', category: 'other', dueDate: '', completed: false, createdAt: new Date().toISOString(), ...fields };
  data.tasks.unshift(t); touched('task', t); return t;
}
export function updateTask(id, patch) { const t = task(id); if (!t) return null; Object.assign(t, patch); touched('task', t); return t; }
export function removeTask(id) { const i = data.tasks.findIndex(t => String(t.id) === String(id)); if (i < 0) return null; const [t] = data.tasks.splice(i, 1); touched('task', t); return t; }
export function restoreTask(t, index = 0) { data.tasks.splice(Math.min(index, data.tasks.length), 0, t); touched('task', t); }

// ---------- نسخة احتياطية ----------
export function exportAll() { return JSON.stringify({ app: 'job-hunter', v: 2, at: new Date().toISOString(), data, prefs: prefs(), events: events(), learn: read(NS + 'learn', null), cv: read(NS + 'cv', null), review: read(NS + 'review', null), voice: read(NS + 'voice', null), career: read(NS + 'career', null), find: read(NS + 'find', null), roadmaps: read(NS + 'roadmaps', null), profile: read(NS + 'profile', null), growth: read(NS + 'growth', null), courses: read(NS + 'courses', null) }, null, 2); }
export function importAll(text) {
  const o = JSON.parse(text);
  const d = o.data || o; if (!Array.isArray(d.jobs)) throw new Error('bad-file');
  data = { jobs: d.jobs.map(normalizeJob), internships: d.internships || [], companies: d.companies || [], tasks: d.tasks || [] };
  isDemo = false; if (o.prefs) writePrefs(o.prefs); if (Array.isArray(o.events)) write(KEY_EVENTS, o.events);
  if (o.learn && typeof o.learn === 'object') write(NS + 'learn', o.learn);
  ['cv', 'career', 'find', 'roadmaps', 'review', 'voice', 'profile', 'growth', 'courses'].forEach(k => { if (o[k] && typeof o[k] === 'object') write(NS + k, o[k]); });   // السيرة وعدّة الشغل والبحث المحفوظ   // خطة المذاكرة (لو موجودة في النسخة)
  save(true); emit('change', { all: true });
}
