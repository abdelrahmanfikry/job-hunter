// reminders.js — محرّك التنبيهات (دوال صافية، بتاخد الوقت والبيانات كمُدخلات علشان تتجرّب بساعة وهمية).
// كل تنبيه: { id, kind, jobId?, eventAt (ms: ميعاد الحاجة نفسها), dueAt (ms: إمتى يظهر), data }
// الأنواع: interview · deadline · followup · offer · goal · study · event

export const KINDS = ['interview', 'deadline', 'followup', 'offer', 'goal', 'study', 'event'];

export const DEFAULTS = {
  kinds: { interview: true, deadline: true, followup: true, offer: true, goal: true, study: true, event: true },
  ivLeads: [24, 2],        // ساعات قبل المقابلة
  dlLeads: [3, 1],         // أيام قبل آخر ميعاد تقديم
  offerLeads: [3, 1],      // أيام قبل ميعاد الرد على العرض
  eventLead: 60,           // دقايق قبل ميعادك
  quietFrom: '22:00', quietTo: '08:00',
  digest: true, digestAt: '09:00',
  morningAt: '09:00',      // الساعة اللي بتظهر فيها تنبيهات «يوم» (مواعيد التقديم، المتابعة…)
};

export function settings(raw) {
  const s = { ...DEFAULTS, ...(raw && typeof raw === 'object' ? raw : {}) };
  s.kinds = { ...DEFAULTS.kinds, ...((raw && raw.kinds) || {}) };
  const nums = (a, d) => (Array.isArray(a) ? a.map(Number).filter(n => n > 0) : d);
  s.ivLeads = nums(s.ivLeads, DEFAULTS.ivLeads); s.dlLeads = nums(s.dlLeads, DEFAULTS.dlLeads); s.offerLeads = nums(s.offerLeads, DEFAULTS.offerLeads);
  return s;
}

// ---------- تواريخ محلية ----------
const HOUR = 36e5, DAY = 864e5;
export function at(dateStr, hhmm = '00:00') {
  const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/.exec(String(dateStr || ''));
  if (!m) return null;
  const [h, mi] = m[4] != null ? [+m[4], +m[5]] : String(hhmm).split(':').map(Number);
  return new Date(+m[1], +m[2] - 1, +m[3], h || 0, mi || 0).getTime();
}
export const iso = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
const hasTime = s => /T\d{2}:\d{2}/.test(String(s || ''));
const addDays = (dateStr, n) => { const t = at(dateStr); return t == null ? null : iso(t + n * DAY + 2 * HOUR); };

// ---------- كل التنبيهات المحتملة (ظاهرة دلوقتي أو جاية) ----------
export function compute({ now = Date.now(), jobs = [], events = [], prefs = {}, kit = {}, learn = null, raw } = {}) {
  const S = settings(raw !== undefined ? raw : prefs.remSettings);
  const out = [];
  const push = r => { if (S.kinds[r.kind]) out.push(r); };
  const morning = S.morningAt;

  for (const j of jobs) {
    if (!j || j.archived) continue;
    const live = j.status !== 'rejected';
    // المقابلة: قبلها بـ 24 ساعة وساعتين (أو على حسب الإعداد)
    if (live && j.interviewAt) {
      const ev = at(j.interviewAt, hasTime(j.interviewAt) ? undefined : '10:00');
      if (ev != null) S.ivLeads.forEach(h => push({ id: `iv:${j.id}:${ev}:${h}`, kind: 'interview', jobId: j.id, eventAt: ev, dueAt: ev - h * HOUR, lead: h, until: ev + HOUR }));
    }
    // آخر ميعاد للتقديم (لسه محفوظة مااتبعتتش)
    if (j.status === 'saved' && j.deadline) {
      const ev = at(j.deadline, '23:59');
      if (ev != null) S.dlLeads.forEach(d => push({ id: `dl:${j.id}:${j.deadline}:${d}`, kind: 'deadline', jobId: j.id, eventAt: ev, dueAt: at(addDays(j.deadline, -d), morning), lead: d, until: ev }));
    }
    // ميعاد الرد على العرض
    if (j.status === 'offer' && j.offer && j.offer.decide) {
      const ev = at(j.offer.decide, '23:59');
      if (ev != null) S.offerLeads.forEach(d => push({ id: `of:${j.id}:${j.offer.decide}:${d}`, kind: 'offer', jobId: j.id, eventAt: ev, dueAt: at(addDays(j.offer.decide, -d), morning), lead: d, until: ev }));
    }
    // المتابعة: بعد N يوم من التقديم أو آخر متابعة (N من kit.followDays، 0 = مقفول)
    const n = kit.followDays === undefined ? 7 : +kit.followDays;
    if (n > 0 && j.status === 'applied') {
      const base = String(j.lastFollowUp || j.dateApplied || '').slice(0, 10);
      const dueDay = base && addDays(base, n);
      if (dueDay) { const due = at(dueDay, morning); push({ id: `fu:${j.id}:${base}`, kind: 'followup', jobId: j.id, eventAt: due, dueAt: due, days: n, until: Infinity }); }
    }
  }

  // هدف الأسبوع: قبل آخر الأسبوع بيومين لو لسه مخلصتهوش
  const goal = +prefs.weeklyGoal || 5, ws = prefs.weekStart == null ? 6 : +prefs.weekStart;
  if (jobs.length) {
    const d = new Date(now), back = (d.getDay() - ws + 7) % 7;
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - back);
    const sIso = iso(start), endIso = iso(start.getTime() + 6 * DAY + 2 * HOUR), tIso = iso(now);
    const sent = jobs.filter(j => j.status !== 'saved' && j.dateApplied && j.dateApplied >= sIso && j.dateApplied <= tIso).length;
    if (sent < goal) {
      const due = at(addDays(sIso, 5), '10:00');
      push({ id: `goal:${sIso}`, kind: 'goal', eventAt: at(endIso, '23:59'), dueAt: due, until: at(endIso, '23:59'), data: { goal, sent, left: goal - sent } });
    }
  }

  // المذاكرة: لو عندك تراك ماشي عليه ووقت النهارده مش صفر ولسه ماذاكرتش النهارده
  if (learn && typeof learn === 'object' && learn.tracks && Object.keys(learn.tracks).length) {
    const tIso = iso(now), wd = new Date(now).getDay();
    const avail = learn.avail ? +learn.avail[wd] : 60;
    const studied = (learn.sessions || []).some(x => x && x.date === tIso && (+x.min || 0) > 0);
    if (avail > 0 && !studied) {
      const t = (learn.remind && learn.remind.time) || '20:00';
      const due = at(tIso, t);
      push({ id: `st:${tIso}`, kind: 'study', eventAt: due, dueAt: due, until: at(tIso, '23:59'), data: { minutes: avail } });
    }
  }

  // مواعيدك من التقويم
  for (const e of events || []) {
    if (!e || !e.date) continue;
    const ev = at(e.date, e.time || '09:00');
    if (ev == null) continue;
    push({ id: `ev:${e.id || e.date + e.title}:${ev}`, kind: 'event', eventAt: ev, dueAt: e.time ? ev - S.eventLead * 6e4 : at(e.date, '08:00'), until: ev + HOUR, data: { title: e.title || '', jobId: e.jobId } });
  }
  return out;
}

// ---------- الحالة: مقروء / مأجّل / ممسوح ----------
export function blankState() { return { read: {}, snooze: {}, cleared: {}, notified: {}, digest: '' }; }
export function normState(s) {
  const b = blankState(); if (!s || typeof s !== 'object') return b;
  return { read: s.read || {}, snooze: s.snooze || {}, cleared: s.cleared || {}, notified: s.notified || {}, digest: s.digest || '' };
}

// التنبيهات اللي المفروض تبان في الصندوق دلوقتي (الأحدث فوق)
export function visible(all, state, now = Date.now()) {
  const st = normState(state);
  return all.filter(r => r.dueAt != null && r.dueAt <= now && now <= (r.until == null ? Infinity : r.until)
      && !st.cleared[r.id] && !(st.snooze[r.id] && st.snooze[r.id] > now))
    // من التنبيهات اللي ليها كذا ميعاد مسبق لنفس الحاجة، نعرض الأقرب بس
    .filter((r, _, arr) => !arr.some(o => o !== r && o.kind === r.kind && o.jobId != null && o.jobId === r.jobId && o.eventAt === r.eventAt && o.dueAt > r.dueAt))
    .sort((a, b) => b.dueAt - a.dueAt);
}
export function upcoming(all, state, now = Date.now(), days = 30) {
  const st = normState(state);
  const seen = new Set();
  return all.filter(r => r.eventAt != null && r.eventAt >= now && r.eventAt <= now + days * DAY && !st.cleared[r.id])
    .sort((a, b) => a.eventAt - b.eventAt)
    .filter(r => { const k = r.kind + ':' + (r.jobId ?? r.id) + ':' + r.eventAt; if (seen.has(k)) return false; seen.add(k); return true; });
}
export function unread(all, state, now = Date.now()) { const st = normState(state); return visible(all, st, now).filter(r => !st.read[r.id]).length; }

// أقرب ميعاد في المستقبل لازم نصحى فيه (علشان setTimeout)
export function nextWake(all, state, now = Date.now()) {
  const st = normState(state);
  let t = Infinity;
  all.forEach(r => { if (!st.cleared[r.id] && r.dueAt > now && r.dueAt < t) t = r.dueAt; });
  Object.values(st.snooze).forEach(v => { if (v > now && v < t) t = v; });
  return t === Infinity ? null : t;
}

// ساعات الهدوء (مثلًا 22:00 → 08:00 بتعدّي نص الليل)
export function inQuiet(now, from, to) {
  if (!from || !to || from === to) return false;
  const d = new Date(now), m = d.getHours() * 60 + d.getMinutes();
  const p = s => { const [h, mi] = String(s).split(':').map(Number); return (h || 0) * 60 + (mi || 0); };
  const a = p(from), b = p(to);
  return a < b ? (m >= a && m < b) : (m >= a || m < b);
}

// تنبيهات المتصفح اللي لسه ماطلعتش (ومش في ساعات الهدوء)
export function toNotify(all, state, now = Date.now(), raw) {
  const S = settings(raw); const st = normState(state);
  if (inQuiet(now, S.quietFrom, S.quietTo)) return [];
  return visible(all, st, now).filter(r => !st.notified[r.id] && !st.read[r.id] && now - r.dueAt < 48 * HOUR);   // الأقدم من كده الملخص اليومي بيغطيه
}

// الملخص اليومي: مرة واحدة في اليوم بعد الساعة المختارة
export function digestDue(state, now = Date.now(), raw) {
  const S = settings(raw); const st = normState(state);
  if (!S.digest) return false;
  const tIso = iso(now);
  return st.digest !== tIso && now >= at(tIso, S.digestAt) && !inQuiet(now, S.quietFrom, S.quietTo);
}

// ---------- ملف ‎.ics لكل المواعيد الجاية ----------
const icsEsc = s => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const stamp = t => { const d = new Date(t); const p = n => String(n).padStart(2, '0'); return d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + 'T' + p(d.getUTCHours()) + p(d.getUTCMinutes()) + '00Z'; };
const fold = line => { const out = []; let s = line; while (s.length > 74) { out.push(s.slice(0, 74)); s = ' ' + s.slice(74); } out.push(s); return out.join('\r\n'); };
export function ics(items, { now = Date.now(), title = r => r.kind, desc = () => '' } = {}) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Job Hunter//Reminders//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'];
  items.forEach(r => {
    L.push('BEGIN:VEVENT', 'UID:' + icsEsc(r.id) + '@job-hunter', 'DTSTAMP:' + stamp(now), 'DTSTART:' + stamp(r.eventAt), 'DTEND:' + stamp(r.eventAt + (r.kind === 'interview' || r.kind === 'event' ? HOUR : 30 * 6e4)),
      'SUMMARY:' + icsEsc(title(r)));
    const d = desc(r); if (d) L.push('DESCRIPTION:' + icsEsc(d));
    L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + icsEsc(title(r)), 'TRIGGER:-PT' + (r.kind === 'interview' ? '120' : '30') + 'M', 'END:VALARM', 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.map(fold).join('\r\n') + '\r\n';
}

// ---------- العروض: حساب النقاط (متوسط موزون من 100 للمعايير المليانة بس) ----------
export const CRITERIA = [['salary', 5], ['growth', 4], ['team', 3], ['benefits', 2], ['remote', 2], ['commute', 2]];
export const CURRENCIES = ['EGP', 'SAR', 'AED', 'USD', 'EUR', 'GBP', 'KWD', 'QAR'];
const n = v => (v === '' || v == null || isNaN(+v)) ? null : +v;
const s15 = v => { const x = n(v); return x == null ? null : Math.max(1, Math.min(5, x)); };
// المرتب الشهري بالعملة الأساسية: الأساسي (شهري أو سنوي/12) + البونص السنوي/12، × سعر التحويل
export function monthly(o, baseCur) {
  const b = n(o && o.base); if (b == null || b < 0) return null;
  const cur = (o.cur || baseCur);
  const rate = cur === baseCur ? 1 : n(o.rate);
  if (rate == null || rate <= 0) return null;
  const m = (o.per === 'year' ? b / 12 : b) + (n(o.bonus) > 0 ? n(o.bonus) / 12 : 0);
  return m * rate;
}
export function scoreOffers(list, weights, baseCur) {
  const w = {}; CRITERIA.forEach(([k, d]) => { const v = n(weights && weights[k]); w[k] = v == null ? d : Math.max(0, Math.min(5, v)); });
  const pays = list.map(j => monthly(j.offer || {}, baseCur)).filter(v => v != null);
  const top = pays.length ? Math.max(...pays) : 0;
  return list.map(j => {
    const o = j.offer || {}, parts = {};
    const p = monthly(o, baseCur); if (p != null && top > 0) parts.salary = p / top;
    ['growth', 'team', 'benefits'].forEach(k => { const v = s15(o[k]); if (v != null) parts[k] = (v - 1) / 4; });
    if (o.remote) parts.remote = { yes: 1, hybrid: 0.5, no: 0 }[o.remote] ?? null;
    if (parts.remote == null) delete parts.remote;
    if (o.remote === 'yes') parts.commute = 1; else { const c = n(o.commute); if (c != null) parts.commute = 1 - Math.min(Math.max(c, 0), 120) / 120; }
    // المعيار الفاضي بيتحسب «متوسط» (٥٠٪) — علشان العرض اللي بياناته ناقصة مايكسبش ولا يخسر بسبب النقص
    let sw = 0, sum = 0; const rows = [], missing = [];
    const filled = Object.keys(parts).length;
    CRITERIA.forEach(([k]) => { if (!w[k]) return; const v = parts[k] != null ? parts[k] : 0.5; if (parts[k] == null) missing.push(k); sw += w[k]; sum += w[k] * v; rows.push({ k, v, w: w[k], guess: parts[k] == null }); });
    rows.forEach(r => { r.pts = sw ? Math.round(r.w * r.v * 1000 / sw) / 10 : 0; });
    const missingRate = n(o.base) != null && (o.cur || baseCur) !== baseCur && !(n(o.rate) > 0);
    return { job: j, score: filled && sw ? Math.round(sum * 100 / sw) : null, monthly: p, rows, missing, missingRate };
  }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
}

// استنتاج المرتب والعملة من نص زي «EGP 70,000 – 90,000» أو «$8,000/month»
export function guessCur(s) { s = String(s || ''); if (/\$|usd/i.test(s)) return 'USD'; if (/€|eur/i.test(s)) return 'EUR'; if (/£|gbp/i.test(s)) return 'GBP'; if (/sar|﷼|ريال/i.test(s)) return 'SAR'; if (/aed|درهم/i.test(s)) return 'AED'; if (/kwd|دينار/i.test(s)) return 'KWD'; if (/qar/i.test(s)) return 'QAR'; if (/egp|جنيه|ج\.م|le\b/i.test(s)) return 'EGP'; return ''; }
export function parseSalary(s) {
  const m = String(s || '').replace(/,/g, '').match(/(\d+(?:\.\d+)?)\s*(k)?/i); if (!m) return null;
  const v = +m[1] * (m[2] ? 1000 : 1); return v > 0 ? v : null;
}
export function guessPer(s) { return /year|yr|annual|سنوي|\/y\b|per annum/i.test(String(s || '')) ? 'year' : 'month'; }

// ---------- التدريبات → وظايف (type: internship) ----------
export function internshipToJob(it, id) {
  const extra = [it.duration && 'Duration: ' + it.duration, it.startDate && 'Start: ' + it.startDate, it.endDate && 'End: ' + it.endDate].filter(Boolean).join(' · ');
  return {
    id, title: it.title || 'Internship', company: it.company || '', location: it.location || '',
    status: ['saved', 'applied', 'interview', 'offer', 'rejected'].includes(it.status) ? it.status : 'saved',
    priority: it.priority || 'medium', salary: it.stipend || it.salary || '', type: 'internship', internshipType: it.type || '',
    url: it.url || '', source: it.source || '', description: it.description || '', requirements: Array.isArray(it.requirements) ? it.requirements.slice() : [],
    notes: [it.notes, extra].filter(Boolean).join('\n'), dateApplied: it.dateApplied || '', datePosted: it.datePosted || '',
    duration: it.duration || '', startDate: it.startDate || '', endDate: it.endDate || '', interviewAt: it.interviewAt || it.interviewDate || '',
    fromInternship: it.id,
  };
}
