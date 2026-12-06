// parity/data.js — بيانات المزايا اللي رجعت من النسخة القديمة: ملفك، أهدافك وكورساتك وشهاداتك ونصايحك، والمعالم.
// المفاتيح: job-hunter:profile و job-hunter:growth (بيتزامنوا زي الباقي). المهام في data.tasks (store.js).
import * as store from '../store.js';

export const PROFILE_KEY = 'job-hunter:profile';
export const GROWTH_KEY = 'job-hunter:growth';

function read(k, def) { try { const v = localStorage.getItem(k); return v == null ? def : JSON.parse(v); } catch (_) { return def; } }
function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (_) { store.emit('error', 'storage-full'); return false; } }
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// ---------- ملفك ----------
export function profile() {
  const p = read(PROFILE_KEY, {}) || {};
  return { links: {}, company: {}, want: {}, ratings: {}, soft: {}, history: [], accountType: 'personal', ...p };
}
export function saveProfile(patch) {
  const p = Object.assign(profile(), patch, { updatedAt: Date.now() });
  write(PROFILE_KEY, p); store.emit('change', { kind: 'profile' }); return p;
}
// الاسم والوظيفة والمدينة متخزّنين في الإعدادات (myName / targetRole / searchLocation) علشان باقي الموقع بيستخدمهم
export function me() {
  const p = profile();
  return { ...p, name: store.pref('myName', '') || '', role: store.pref('targetRole', '') || '', city: store.pref('searchLocation', '') || '' };
}
export const SOFT = [['communication', 'Communication', 'التواصل'], ['teamwork', 'Teamwork', 'الشغل في فريق'], ['problem', 'Problem solving', 'حل المشاكل'],
  ['time', 'Time management', 'تنظيم الوقت'], ['leadership', 'Leadership', 'القيادة'], ['adapt', 'Adaptability', 'المرونة']];
export function skillList() { return String(store.pref('mySkills', '') || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean); }
// متوسط التقييم (١–٥) للمهارات المتقيّمة بس
export function avgRating(p = profile()) {
  const v = [...skillList().map(s => p.ratings[s.toLowerCase()]), ...SOFT.map(([k]) => p.soft[k])].filter(x => x > 0);
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length * 10) / 10 : 0;
}
// لقطة واحدة في اليوم لمنحنى التقدّم
export function snapshot() {
  const p = profile(), avg = avgRating(p); if (!avg) return p;
  const d = store.today(), h = (p.history || []).filter(x => x.d !== d).concat({ d, avg }).slice(-60);
  return saveProfile({ history: h });
}
export function completeness(p = me()) {
  const f = [p.name, p.role, p.city, p.email, p.phone, p.headline, p.bio, p.photo, p.links.linkedin || p.links.github || p.links.portfolio, skillList().length, p.experience];
  return Math.round(f.filter(Boolean).length / f.length * 100);
}

// ---------- التطوّر ----------
export function growth() {
  const g = read(GROWTH_KEY, {}) || {};
  return { goals: [], courses: [], certs: [], tips: [], milestones: [], ...g };
}
export function saveGrowth(g) { g.updatedAt = Date.now(); write(GROWTH_KEY, g); store.emit('change', { kind: 'growth' }); return g; }
export function upsert(list, item) {
  const g = growth(); const arr = g[list]; const i = arr.findIndex(x => x.id === item.id);
  if (i >= 0) arr[i] = { ...arr[i], ...item }; else arr.unshift({ id: uid(), createdAt: new Date().toISOString(), ...item });
  saveGrowth(g); return i >= 0 ? arr[i] : arr[0];
}
export function removeFrom(list, id) {
  const g = growth(); const i = g[list].findIndex(x => x.id === id); if (i < 0) return null;
  const [x] = g[list].splice(i, 1); saveGrowth(g); return { item: x, index: i };
}
export function restoreTo(list, item, index) { const g = growth(); g[list].splice(index, 0, item); saveGrowth(g); }
export function goalPct(goal) {
  if (goal.done) return 100;
  const m = goal.milestones || []; if (!m.length) return 0;
  return Math.round(m.filter(x => x.done).length / m.length * 100);
}
// الشهادة قرّبت تنتهي؟ (أيام لحد الانتهاء)
export function expiresIn(c) { return c && c.expiry ? store.daysBetween(new Date(), store.parse(c.expiry)) : null; }

// ---------- المهام ----------
export const PRIORITIES = ['high', 'medium', 'low'];
export const CATEGORIES = [['learning', 'Learning & development', 'تعلّم وتطوير'], ['career', 'Career planning', 'تخطيط المسار'], ['networking', 'Networking', 'علاقات'],
  ['interview', 'Interview prep', 'تحضير مقابلة'], ['research', 'Research', 'بحث'], ['application', 'Job application', 'تقديم'], ['follow', 'Follow-up', 'متابعة'], ['other', 'Other', 'تاني']];
export function isOverdue(t, now = new Date()) { return !t.completed && t.dueDate && t.dueDate < store.iso(now); }
export function openTasks() { return (store.db.tasks || []).filter(t => t && !t.completed); }
// مهام النهارده: المتأخرة + بتاعة النهارده
export function tasksToday(now = new Date()) {
  const d = store.iso(now);
  return openTasks().filter(t => t.dueDate && t.dueDate <= d).sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || '') || PRIORITIES.indexOf(a.priority) - PRIORITIES.indexOf(b.priority));
}

// ---------- نقل بيانات النسخة القديمة خالص (مرة واحدة) ----------
// careerTasks → data.tasks · profileData → ملفك · companyReviews → company.reviews
export function migrateClassic() {
  if (store.kit('parityMig', 0) >= 1 || store.demo()) return 0;
  let n = 0;
  const old = read('careerTasks', null);
  if (Array.isArray(old) && old.length) {
    const have = new Set(store.db.tasks.map(t => String(t.id)));
    old.forEach(t => { if (!t || have.has(String(t.id))) return; store.db.tasks.push({ priority: 'medium', category: 'other', completed: false, ...t, category: t.category || 'other' }); n++; });
  }
  const pd = read('profileData', null);
  if (pd && typeof pd === 'object') {
    const p = profile();
    if (!store.pref('myName', '') && (pd.firstName || pd.lastName)) store.setPref('myName', [pd.firstName, pd.lastName].filter(Boolean).join(' '));
    if (!store.pref('searchLocation', '') && pd.location) store.setPref('searchLocation', pd.location);
    const patch = {};
    ['email', 'phone', 'experience'].forEach(k => { if (pd[k] && !p[k]) patch[k] = pd[k]; });
    if (pd.title && !p.headline) patch.headline = pd.title;
    if (pd.accountType && !p.accountType_set) patch.accountType = pd.accountType;
    const c = { ...p.company }; [['companyName', 'name'], ['industry', 'industry'], ['companySize', 'size'], ['website', 'website'], ['contactPerson', 'contact'], ['contactPhone', 'contactPhone']].forEach(([a, b]) => { if (pd[a] && !c[b]) c[b] = pd[a]; });
    patch.company = c;
    patch.want = { location: pd.location || '', jobType: pd.jobType || '', salaryMin: pd.salaryMin || '', salaryMax: pd.salaryMax || '', ...p.want };
    saveProfile(patch); n++;
  }
  const rv = read('companyReviews', null);
  if (rv && typeof rv === 'object') {
    Object.entries(rv).forEach(([cid, list]) => {
      const c = store.db.companies.find(x => String(x.id) === String(cid)); if (!c || !Array.isArray(list)) return;
      c.reviews = Array.isArray(c.reviews) ? c.reviews : [];
      list.forEach(r => { if (r && r.text && !c.reviews.some(x => x.date === r.date && x.text === r.text)) { c.reviews.push({ rating: +r.rating || 0, text: r.text, date: r.date || new Date().toISOString() }); n++; } });
    });
  }
  store.setKit('parityMig', 1);
  if (n) { store.save(true); store.emit('change', { all: true, migrated: n }); }
  return n;
}
