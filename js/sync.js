// sync.js — الحساب والمزامنة بين الأجهزة (Firebase Auth + Firestore).
// الفكرة: كل مفتاح من مفاتيح التخزين (وظايف، إعدادات، مذاكرة، سيرة…) بيتحفظ نسخة منه في
//   users/{uid}/blobs/{key} = { v: نص JSON, at: وقت السيرفر, client: رقم الجهاز, rev, parts }
// أي كتابة في localStorage لمفتاح من دول (من أي شاشة) بتتعلّم «متغيّرة» وبتترفع بعد 1.5 ثانية.
// والتغييرات اللي جاية من جهاز تاني بتتكتب في localStorage وبعدين الشاشة بتترسم من جديد.
// لو firebase-config.js فاضي: مفيش أي حاجة بتتحمّل، والموقع بيفضل على الجهاز بس.
import * as store from './store.js';
import { firebaseConfig } from './firebase-config.js';
import { superAdminEmail } from './admin-config.js';

export const SDK_VERSION = '13.4.0';
const BASE = `https://www.gstatic.com/firebasejs/${SDK_VERSION}/`;
export const KEYS = ['job-hunter:data', 'job-hunter:profile', 'job-hunter:growth', 'job-hunter:prefs', 'job-hunter:calendarEvents', 'job-hunter:learn', 'job-hunter:courses', 'job-hunter:cv', 'job-hunter:career',
  'job-hunter:find', 'job-hunter:roadmaps', 'job-hunter:review', 'job-hunter:voice', 'kit:job-hunter', 'job-hunter:snooze'];
export const CHUNK = 900 * 1024;            // Firestore: أقصى مستند 1MB → بنقسّم أي قيمة أكبر من 900KB
const META = 'jh-sync:meta';                // حالة المزامنة على الجهاز ده (مابتترفعش)
const DEVICE = 'jh-sync:device';
const DEBOUNCE = 1500;
// المدير الأساسي: الإيميل اللي في admin-config.js (لازم يكون متأكَّد — جوجل بيأكّده تلقائي). المديرين التانيين: role = 'admin' في users/{uid}
export const SUPER_ADMIN = String(superAdminEmail || '').toLowerCase();
const STATS_EVERY = () => (window.__jhStatsEvery != null ? window.__jhStatsEvery : 60000);

export const configured = () => !!(firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId);

// ---------- حالة على الجهاز ----------
const rawGet = k => { try { return Storage.prototype.getItem.call(localStorage, k); } catch (_) { return null; } };
let origSet = Storage.prototype.setItem, origRemove = Storage.prototype.removeItem;
const rawSet = (k, v) => { try { origSet.call(localStorage, k, v); } catch (_) {} };
const rawRemove = k => { try { origRemove.call(localStorage, k); } catch (_) {} };
function meta() { try { return JSON.parse(rawGet(META) || '{}'); } catch (_) { return {}; } }
function saveMeta(m) { rawSet(META, JSON.stringify(m)); }
function km(m, k) { m.keys = m.keys || {}; return (m.keys[k] = m.keys[k] || {}); }
export function deviceId() {
  let d = rawGet(DEVICE);
  if (!d) { d = 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); rawSet(DEVICE, d); }
  return d;
}
export function hash(s) {   // FNV-1a — علشان مانرفعش نفس القيمة مرتين
  s = s == null ? '' : String(s); let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193); }
  return (h >>> 0).toString(36) + ':' + s.length;
}
export function splitParts(v) { const out = []; for (let i = 0; i < v.length; i += CHUNK) out.push(v.slice(i, i + CHUNK)); return out.length ? out : ['']; }

// ---------- الحالة اللي بتظهر للمستخدم ----------
// off: المزامنة متجهزتش · signedout · syncing · synced · offline · error
const state = { status: configured() ? 'signedout' : 'off', user: null, lastSync: meta().last || 0, error: '', profile: null, admin: false, superAdmin: false };
export const getState = () => ({ ...state, user: state.user && { ...state.user }, profile: state.profile && { ...state.profile } });
export const isAdmin = () => !!(state.user && state.admin);
export const isSuperAdmin = () => !!(state.user && state.superAdmin);
const isSuperUser = u => !!(u && u.verified && String(u.email || '').toLowerCase() === SUPER_ADMIN);
function setStatus(s, err) { state.status = s; if (err != null) state.error = err; store.emit('sync', getState()); }
const listeners = { ask: null, notice: null };   // الواجهة (account.js) بتسجّل هنا الأسئلة (دمج / الخروج)
export function onAsk(fn) { listeners.ask = fn; }
export function onNotice(fn) { listeners.notice = fn; }   // رسالة مهمة للمستخدم (الحساب اتوقف…)

// ---------- تعليم المفاتيح المتغيّرة (أي شاشة بتكتب) ----------
let applying = false, pushT = 0, started = false;
function markDirty(k) {
  if (applying || !KEYS.includes(k)) return;
  const m = meta(), e = km(m, k); e.dirty = true; e.local = Date.now(); saveMeta(m);
  if (state.user) schedulePush();
}
function hookStorage() {
  if (Storage.prototype.setItem.__jhSync) return;
  const set = function (k, v) { origSet.call(this, k, v); if (this === localStorage) markDirty(k); };
  const rem = function (k) { origRemove.call(this, k); if (this === localStorage) markDirty(k); };
  set.__jhSync = rem.__jhSync = true;
  Storage.prototype.setItem = set; Storage.prototype.removeItem = rem;
}
function schedulePush() { clearTimeout(pushT); pushT = setTimeout(() => push().catch(() => {}), DEBOUNCE); }

// ---------- Firebase ----------
let fb = null;   // { app, auth, db, A (auth module), F (firestore module) }
export async function sdk() {
  if (fb) return fb;
  const [appM, A, F] = await Promise.all([import(BASE + 'firebase-app.js'), import(BASE + 'firebase-auth.js'), import(BASE + 'firebase-firestore.js')]);
  const app = appM.initializeApp(firebaseConfig);
  const auth = A.getAuth(app);
  let db;
  try { db = F.initializeFirestore(app, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }); }
  catch (_) { db = F.getFirestore(app); }
  fb = { app, auth, db, A, F };
  return fb;
}
const userRef = uid => fb.F.doc(fb.db, 'users', uid);
// تطبيق Firebase تاني منفصل: المدير يعمل حساب لحد جديد من غير ما يخرج هو من حسابه
export async function secondaryAuth() {
  await sdk();
  const appM = await import(BASE + 'firebase-app.js'), name = 'admin-create';
  let app2; try { app2 = appM.getApp(name); } catch (_) { app2 = appM.initializeApp(firebaseConfig, name); }
  return { A: fb.A, auth: fb.A.getAuth(app2), done: async () => { try { await fb.A.signOut(fb.A.getAuth(app2)); } catch (_) {} try { appM.deleteApp && await appM.deleteApp(app2); } catch (_) {} } };
}
const blobsRef = uid => fb.F.collection(fb.db, 'users', uid, 'blobs');
const blobRef = (uid, id) => fb.F.doc(fb.db, 'users', uid, 'blobs', id);
const docId = k => k.replace(/\//g, '_');
const partId = (k, i) => docId(k) + '~' + i;
const ms = t => !t ? 0 : typeof t.toMillis === 'function' ? t.toMillis() : typeof t === 'number' ? t : (t.seconds ? t.seconds * 1000 : 0);

// ---------- البداية ----------
export async function start() {
  if (started) return getState(); started = true;
  hookStorage();
  if (!configured()) { setStatus('off'); return getState(); }
  try { await sdk(); }
  catch (e) {   // مفيش نت أول مرة أو الملفات اتمنعت: الموقع شغال عادي، ونجرّب تاني لما النت يرجع
    console.warn('sync: Firebase SDK not loaded', e && e.message);
    setStatus(navigator.onLine ? 'error' : 'offline', 'sdk'); started = false;
    addEventListener('online', () => start(), { once: true });
    return getState();
  }
  addEventListener('online', () => { if (state.user) { setStatus('syncing'); push().catch(() => {}); } });
  addEventListener('offline', () => { if (state.user) setStatus('offline'); });
  fb.A.getRedirectResult(fb.auth).then(r => { if (r && r.user) pending = { log: 'login' }; }).catch(e => store.emit('sync-error', e && e.code));
  fb.A.onAuthStateChanged(fb.auth, u => { onUser(u).catch(e => { console.error(e); setStatus('error', 'start'); }); });
  return getState();
}

let unsub = null, unsubMe = null, pending = null;   // pending: بيانات التسجيل (نوع الحساب) + نوع الحدث اللي يتسجّل
async function onUser(u) {
  if (unsub) { unsub(); unsub = null; }
  if (unsubMe) { unsubMe(); unsubMe = null; }
  if (!u) { state.user = null; state.profile = null; state.admin = state.superAdmin = false; if (state.status !== 'disabled') setStatus('signedout'); else store.emit('sync', getState()); return; }
  state.user = { uid: u.uid, email: u.email || '', name: u.displayName || '', verified: !!u.emailVerified, provider: (u.providerData[0] || {}).providerId || 'password' };
  state.superAdmin = isSuperUser(state.user); state.admin = state.superAdmin;
  setStatus(navigator.onLine ? 'syncing' : 'offline');
  const p = pending; pending = null;
  let prof = null;
  try { const d = await fb.F.getDoc(userRef(u.uid)); prof = d && d.exists() ? d.data() : null; } catch (_) {}
  if (prof && prof.disabled === true && !state.superAdmin) return blocked();
  setProfile(prof);
  const extra = {};
  if (!prof || !prof.createdAt) extra.createdAt = fb.F.serverTimestamp();
  if (p && p.accountType && !(prof && prof.accountType)) { extra.accountType = p.accountType; if (p.companyName) extra.companyName = p.companyName.slice(0, 120); }
  await touchProfile(extra).catch(() => {});
  if (extra.accountType) setProfile({ ...(prof || {}), accountType: extra.accountType, companyName: extra.companyName });
  if (p && p.log) log(p.log).catch(() => {});
  watchMe(u.uid);
  if (!(prof && prof.accountType) && !extra.accountType && listeners.ask) {   // دخل بجوجل أول مرة: نسأله شخصي ولا شركة (زي القديم)
    Promise.resolve(listeners.ask('accountType')).then(a => a && a.type && setAccountType(a.type, a.company)).catch(() => {});
  }
  const m = meta();
  if (m.uid !== u.uid) await firstLink(u.uid);
  subscribe(u.uid);
  if (navigator.onLine) await push().catch(() => {});
}

function setProfile(prof) {
  state.profile = prof ? { role: prof.role || 'user', accountType: prof.accountType || '', companyName: prof.companyName || '', disabled: !!prof.disabled } : { role: 'user', accountType: '', companyName: '', disabled: false };
  state.admin = state.superAdmin || state.profile.role === 'admin';
  store.emit('sync', getState()); store.emit('role', { admin: state.admin });
}
export async function setAccountType(type, company) {
  if (!fb || !state.user || !['personal', 'company'].includes(type)) return;
  const x = { accountType: type }; if (type === 'company' && company) x.companyName = String(company).slice(0, 120);
  await fb.F.setDoc(userRef(state.user.uid), x, { merge: true });
  setProfile({ ...(state.profile || {}), ...x });
}
// بنراقب ملف الحساب: لو المدير وقّف الحساب أو غيّر الصلاحية بتوصل فورًا
function watchMe(uid) {
  try {
    unsubMe = fb.F.onSnapshot(userRef(uid), d => {
      if (!d || typeof d.exists !== 'function' || !state.user || state.user.uid !== uid) return;
      const x = d.exists() ? d.data() : null; if (!x) return;
      if (x.disabled === true && !state.superAdmin) { blocked(); return; }
      const was = state.profile || {};
      if (was.role !== (x.role || 'user') || was.accountType !== (x.accountType || '') || was.disabled !== !!x.disabled) setProfile(x);
    }, () => {});
  } catch (_) { unsubMe = null; }
}
// الحساب متوقف من المدير: نوقف المزامنة ونخرج، ونسيب نسخة الجهاز زي ما هي
async function blocked() {
  clearTimeout(pushT);
  if (unsub) { unsub(); unsub = null; }
  if (unsubMe) { unsubMe(); unsubMe = null; }
  state.user = null; state.profile = null; state.admin = state.superAdmin = false;
  const m = meta(); delete m.uid; m.keys = {}; saveMeta(m);
  setStatus('disabled', 'disabled');
  try { await fb.A.signOut(fb.auth); } catch (_) {}
  listeners.notice && listeners.notice('disabled');
}

// ---------- ملخّص أرقام الحساب (لوحة المدير بتقراه بدل ما تقرا بيانات كل واحد) ----------
export function computeStats() {
  const parse = k => { try { return JSON.parse(rawGet(k) || 'null'); } catch (_) { return null; } };
  const d = parse('job-hunter:data') || {}, jobs = (d.jobs || []).filter(j => !j.deleted), l = parse('job-hunter:learn') || {};
  const has = (j, s) => j.status === s || (j.history || []).some(h => h.status === s);
  const times = jobs.map(j => Math.max(+j.updatedAt || 0, ...((j.history || []).map(h => +h.at || 0)))).concat((l.sessions || []).map(x => Date.parse(x.date || '') || 0));
  return {
    jobs: jobs.length, applied: jobs.filter(j => j.status !== 'saved' || j.dateApplied).length,
    interviews: jobs.filter(j => has(j, 'interview')).length, offers: jobs.filter(j => has(j, 'offer')).length,
    companies: (d.companies || []).length, internships: jobs.filter(j => /intern/i.test(j.type || '')).length + (d.internships || []).length,
    learnMinutes: (l.sessions || []).reduce((a, x) => a + (+x.min || 0), 0), lastActivityAt: Math.max(0, ...times),
  };
}
let statsAt = 0, statsH = '';
async function pushStats(force) {
  if (!fb || !state.user || store.demo()) return;
  if (!force && Date.now() - statsAt < STATS_EVERY()) return;
  const st = computeStats(), h = JSON.stringify(st);
  if (h === statsH) return;
  statsAt = Date.now();
  await fb.F.setDoc(userRef(state.user.uid), { stats: st }, { merge: true });
  statsH = h;
}

// ---------- سجل النظام (دخول، تسجيل، خروج، وأي حاجة المدير بيعملها) ----------
export async function log(type, extra) {
  if (!fb || !state.user) return;
  const { F } = fb, id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const d = { type: String(type).slice(0, 40), uid: state.user.uid, email: state.user.email || '', at: F.serverTimestamp(), device: deviceName() };
  if (extra) { if (extra.target) d.target = String(extra.target).slice(0, 128); if (extra.targetEmail) d.targetEmail = String(extra.targetEmail).slice(0, 320); if (extra.detail) d.detail = String(extra.detail).slice(0, 500); }
  await F.setDoc(F.doc(fb.db, 'logs', id), d);
}

async function touchProfile(extra) {
  const { F } = fb, uid = state.user.uid;
  const lang = (rawGet('kit:job-hunter') && JSON.parse(rawGet('kit:job-hunter')).uiLang) || document.documentElement.lang || 'ar';
  await F.setDoc(userRef(uid), { name: state.user.name || '', email: state.user.email || '', lastSeen: F.serverTimestamp(), lang, ...(extra || {}) }, { merge: true });
  await F.setDoc(F.doc(fb.db, 'users', uid, 'devices', deviceId()), { name: deviceName(), lastSeen: F.serverTimestamp() }, { merge: true });
}
export function deviceName() {
  const ua = navigator.userAgent;
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Device';
  const br = /Edg\//.test(ua) ? 'Edge' : /Chrome\//.test(ua) ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  return br + ' · ' + os;
}

// ---------- قراءة كل اللي على السحابة ----------
function assemble(byId) {
  const out = {};
  for (const k of KEYS) {
    const d = byId[docId(k)]; if (!d) continue;
    let v = d.v;
    if (d.parts > 0) { const parts = []; for (let i = 0; i < d.parts; i++) { const p = byId[partId(k, i)]; if (!p) { v = null; break; } parts.push(p.v); } if (v !== null) v = parts.join(''); }
    if (v === null) continue;    // لسه الأجزاء مااكتملتش
    out[k] = { v: d.deleted ? null : v, at: ms(d.at), client: d.client, rev: d.rev || 0, deleted: !!d.deleted, pending: !!d._pending };
  }
  return out;
}
async function cloudSnapshot(uid) {
  const { F } = fb;
  const snap = await (F.getDocsFromServer ? F.getDocsFromServer(blobsRef(uid)).catch(() => F.getDocs(blobsRef(uid))) : F.getDocs(blobsRef(uid)));
  const byId = {}; snap.forEach(d => { byId[d.id] = d.data(); });
  return assemble(byId);
}

// ---------- أول مرة الجهاز ده يدخل على الحساب ده ----------
function localHasData() {
  try { const d = JSON.parse(rawGet('job-hunter:data') || 'null'); return !!(d && Array.isArray(d.jobs) && (d.jobs.length || (d.companies || []).length)); } catch (_) { return false; }
}
async function firstLink(uid) {
  let cloud = {};
  try { cloud = await cloudSnapshot(uid); } catch (_) { cloud = {}; }
  const cloudHas = !!(cloud['job-hunter:data'] && cloud['job-hunter:data'].v && (() => { try { const d = JSON.parse(cloud['job-hunter:data'].v); return d.jobs && (d.jobs.length || (d.companies || []).length); } catch (_) { return false; } })());
  const localHas = localHasData() && !store.demo();
  let choice = 'keep';
  if (cloudHas && !localHas) choice = 'cloud';
  else if (cloudHas && localHas) choice = listeners.ask ? await listeners.ask('merge') : 'merge';
  const m = meta(); m.uid = uid; m.keys = {}; saveMeta(m);
  if (choice === 'cloud') { applyAll(cloud, true); }
  else if (choice === 'merge') { mergeInto(cloud); markAll(); }
  else { markAll(); }   // keep: بيانات الجهاز ده هي اللي بتترفع
  if (choice !== 'cloud') { const m2 = meta(); for (const k of Object.keys(cloud)) { const e = km(m2, k); e.remote = Math.max(e.remote || 0, cloud[k].at || 0); } saveMeta(m2); }   // اللي على السحابة دلوقتي اتحسب خلاص — مانرجعش ندمجه تاني
  if (choice !== 'keep') await afterApply();
}
function markAll() {
  const m = meta();
  for (const k of KEYS) { if (rawGet(k) != null) { const e = km(m, k); e.dirty = true; e.local = Date.now(); } }
  saveMeta(m);
}

// ---------- الدمج ----------
const jobKey = j => { const u = String(j.url || '').trim().toLowerCase().replace(/[?#].*$/, '').replace(/\/+$/, ''); return u ? 'u:' + u : 't:' + String(j.title || '').trim().toLowerCase() + '|' + String(j.company || '').trim().toLowerCase(); };
const jobTime = j => Math.max(+j.updatedAt || 0, ...((j.history || []).map(h => +h.at || 0)), Date.parse(j.dateApplied || '') || 0);
export function mergeData(cloudD, localD, sameIds) {   // sameIds: نفس الحساب بيتزامن — نفس الـid يبقى نفس الوظيفة
  const c = cloudD || { jobs: [], companies: [], internships: [], tasks: [] }, l = localD || { jobs: [], companies: [], internships: [], tasks: [] };
  const jobs = (c.jobs || []).map(j => ({ ...j }));
  const byKey = new Map(jobs.map((j, i) => [jobKey(j), i]));
  const ids = new Set(jobs.map(j => String(j.id)));
  let next = jobs.reduce((mx, j) => Math.max(mx, +j.id || 0), 0) + 1;
  for (const lj of (l.jobs || [])) {
    const k = jobKey(lj);
    const bi = sameIds ? jobs.findIndex(x => String(x.id) === String(lj.id)) : -1;
    if (bi >= 0) { if (jobTime(lj) > jobTime(jobs[bi])) jobs[bi] = { ...lj }; continue; }
    if (byKey.has(k)) { const i = byKey.get(k); if (jobTime(lj) > jobTime(jobs[i])) jobs[i] = { ...lj, id: jobs[i].id }; continue; }
    const j = { ...lj };
    if (ids.has(String(j.id))) { next = Math.max(next, (l.jobs || []).reduce((mx, x) => Math.max(mx, +x.id || 0), 0) + 1); j.id = next++; }
    ids.add(String(j.id)); byKey.set(k, jobs.length); jobs.push(j);
  }
  const companies = (c.companies || []).map(x => ({ ...x, contacts: [...(x.contacts || [])] }));
  const byName = new Map(companies.map((x, i) => [String(x.name || '').toLowerCase(), i]));
  let cnext = companies.reduce((mx, x) => Math.max(mx, +x.id || 0), 0) + 1;
  for (const lc of (l.companies || [])) {
    const k = String(lc.name || '').toLowerCase();
    if (byName.has(k)) {
      const t = companies[byName.get(k)];
      for (const p of (lc.contacts || [])) if (!t.contacts.some(q => (q.email && q.email === p.email) || String(q.name || '').toLowerCase() === String(p.name || '').toLowerCase())) t.contacts.push(p);
      for (const f of ['industry', 'location', 'website', 'notes']) if (!t[f] && lc[f]) t[f] = lc[f];
      continue;
    }
    const x = { ...lc }; if (companies.some(y => String(y.id) === String(x.id))) x.id = cnext++;
    byName.set(k, companies.length); companies.push(x);
  }
  const uniq = (a, b, key) => { const out = [...(a || [])], seen = new Set(out.map(key)); for (const x of (b || [])) if (!seen.has(key(x))) { seen.add(key(x)); out.push(x); } return out; };
  return { jobs, companies, internships: uniq(c.internships, l.internships, x => String(x.id) + '|' + x.title), tasks: uniq(c.tasks, l.tasks, x => String(x.id) + '|' + (x.title || '')), v: 2, savedAt: Date.now() };
}
export function mergeEvents(c, l) { const out = [...(c || [])], seen = new Set(out.map(e => String(e.id || '') + '|' + e.title + '|' + e.date)); for (const e of (l || [])) { const k = String(e.id || '') + '|' + e.title + '|' + e.date; if (!seen.has(k)) { seen.add(k); out.push(e); } } return out; }
function mergeInto(cloud) {
  const parse = s => { try { return JSON.parse(s); } catch (_) { return null; } };
  applying = true;
  try {
    for (const k of KEYS) {
      const cv = cloud[k] && cloud[k].v, lv = rawGet(k);
      if (cv == null) continue;
      if (lv == null) { rawSet(k, cv); continue; }
      if (k === 'job-hunter:data') rawSet(k, JSON.stringify(mergeData(parse(cv), parse(lv))));
      else if (k === 'job-hunter:calendarEvents') rawSet(k, JSON.stringify(mergeEvents(parse(cv), parse(lv))));
      else { const a = parse(cv), b = parse(lv); if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) rawSet(k, JSON.stringify({ ...a, ...b })); }   // الإعدادات: الاتنين مع بعض، والجهاز ده يكسب لو نفس المفتاح
    }
  } finally { applying = false; }
}

// ---------- استقبال التغييرات ----------
function subscribe(uid) {
  const { F } = fb;
  unsub = F.onSnapshot(blobsRef(uid), { includeMetadataChanges: false }, snap => {
    const byId = {}; snap.forEach(d => { const x = d.data({ serverTimestamps: 'estimate' }); if (d.metadata && d.metadata.hasPendingWrites) x._pending = true; byId[d.id] = x; });
    const remote = assemble(byId), m = meta(); let changed = false;
    for (const k of Object.keys(remote)) {
      const r = remote[k], e = km(m, k);
      if (r.pending) continue;
      if (r.client === deviceId()) { e.remote = Math.max(e.remote || 0, r.at); continue; }   // ده اللي الجهاز ده رفعه
      if (r.at <= (e.remote || 0)) continue;                                                              // قديم
      if (e.dirty && rawGet(k) != null && r.v != null) {                                                  // الجهاز ده عنده تعديل لسه ماترفعش: ندمج، وكل عنصر الأحدث يكسب
        mergeOne(k, r.v); e.remote = r.at; e.local = Date.now(); changed = true; schedulePush(); continue;
      }
      applyOne(k, r); e.remote = r.at; e.h = hash(r.v); e.dirty = false; changed = true;
    }
    m.last = Date.now(); state.lastSync = m.last; saveMeta(m);
    if (changed) afterApply();
    if (!Object.values(m.keys || {}).some(x => x.dirty)) setStatus(navigator.onLine ? 'synced' : 'offline');
  }, err => { console.warn('sync:', err && err.code); setStatus('error', err && err.code); });
}
function mergeOne(k, cv) {
  const parse = x => { try { return JSON.parse(x); } catch (_) { return null; } };
  const a = parse(cv), b = parse(rawGet(k));
  let out = null;
  if (k === 'job-hunter:data' && a && b) out = mergeData(a, b, true);
  else if (k === 'job-hunter:calendarEvents' && Array.isArray(a) && Array.isArray(b)) out = mergeEvents(a, b);
  else if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a)) out = { ...a, ...b };
  if (out == null) return;   // مش قابل للدمج: نسيب نسخة الجهاز ده (هي الأحدث) تترفع
  applying = true; try { rawSet(k, JSON.stringify(out)); } finally { applying = false; }
}
function applyOne(k, r) {
  applying = true;
  try { if (r.deleted || r.v == null) rawRemove(k); else rawSet(k, r.v); } finally { applying = false; }
}
function applyAll(cloud) {
  const m = meta();
  for (const k of Object.keys(cloud)) { applyOne(k, cloud[k]); const e = km(m, k); e.remote = cloud[k].at; e.h = hash(cloud[k].v); e.dirty = false; }
  saveMeta(m);
}
let applyT = 0;
async function afterApply() {
  clearTimeout(applyT);
  return new Promise(res => { applyT = setTimeout(async () => {
    try { await store.reload(); } catch (_) {}
    try { document.documentElement.lang = (JSON.parse(rawGet('kit:job-hunter') || '{}').uiLang || document.documentElement.lang); } catch (_) {}
    window.JHApp && JHApp.refresh && JHApp.refresh();
    store.emit('sync-applied', {}); res();
  }, 60); });
}

// ---------- الرفع ----------
let pushing = null;
export async function push() {
  if (!fb || !state.user) return;
  if (!navigator.onLine) { setStatus('offline'); return; }
  if (pushing) { schedulePush(); return pushing; }
  pushing = (async () => {
    const { F } = fb, uid = state.user.uid, m = meta();
    const dirty = KEYS.filter(k => (m.keys || {})[k] && m.keys[k].dirty);
    if (!dirty.length) { setStatus('synced'); pushStats().catch(() => {}); return; }
    setStatus('syncing');
    try {
      for (const k of dirty) {
        const e = km(m, k), v = rawGet(k), h = hash(v);
        if (v != null && e.h === h) { const cur = meta(); km(cur, k).dirty = false; saveMeta(cur); Object.assign(m, cur); continue; }
        const batch = F.writeBatch(fb.db), r = (e.rev || 0) + 1;
        const parts = v == null ? [''] : v.length > CHUNK ? splitParts(v) : null;
        if (v == null) batch.set(blobRef(uid, docId(k)), { v: '', deleted: true, parts: 0, at: F.serverTimestamp(), client: deviceId(), rev: r });
        else if (parts) {
          parts.forEach((p, i) => batch.set(blobRef(uid, partId(k, i)), { v: p, part: i, at: F.serverTimestamp(), client: deviceId(), rev: r }));
          batch.set(blobRef(uid, docId(k)), { v: '', parts: parts.length, at: F.serverTimestamp(), client: deviceId(), rev: r, size: v.length });
        } else batch.set(blobRef(uid, docId(k)), { v, parts: 0, at: F.serverTimestamp(), client: deviceId(), rev: r });
        for (let i = parts ? parts.length : 0; i < (e.parts || 0); i++) batch.delete(blobRef(uid, partId(k, i)));   // أجزاء قديمة زيادة
        await batch.commit();
        const cur = meta(), ce = km(cur, k);
        ce.rev = r; ce.parts = parts ? parts.length : 0; ce.h = h; ce.remote = Math.max(ce.remote || 0, Date.now() - 1);
        if ((ce.local || 0) <= (e.local || 0)) ce.dirty = false;    // لو اتعدّل تاني أثناء الرفع يفضل متعلّم
        cur.last = Date.now(); state.lastSync = cur.last; saveMeta(cur);
        Object.assign(m, cur);
      }
      const left = KEYS.some(k => (meta().keys || {})[k] && meta().keys[k].dirty);
      setStatus(left ? 'syncing' : 'synced'); if (left) schedulePush();
      pushStats().catch(() => {});
    } catch (e) {
      console.warn('sync: push failed', e && (e.code || e.message));
      setStatus(navigator.onLine ? 'error' : 'offline', e && e.code);
      setTimeout(() => { if (state.user) push().catch(() => {}); }, 15000);
    }
  })();
  try { await pushing; } finally { pushing = null; }
}
export function syncNow() { const m = meta(); for (const k of KEYS) if (rawGet(k) != null) { const e = km(m, k); if (e.h !== hash(rawGet(k))) { e.dirty = true; e.local = e.local || Date.now(); } } saveMeta(m); return push(); }

// ---------- الحساب ----------
export async function signUp({ name, email, password, accountType, companyName }) {
  await sdk(); const { A, auth } = fb;
  pending = { log: 'signup', accountType: accountType === 'company' ? 'company' : 'personal', companyName: accountType === 'company' ? companyName || '' : '' };
  let cred;
  try { cred = await A.createUserWithEmailAndPassword(auth, email, password); } catch (e) { pending = null; throw e; }
  if (name) { await A.updateProfile(cred.user, { displayName: name }); if (state.user) state.user.name = name; try { await fb.F.setDoc(userRef(cred.user.uid), { name }, { merge: true }); } catch (_) {} }
  try { await A.sendEmailVerification(cred.user); } catch (_) {}
  return cred.user;
}
export async function signIn({ email, password }) {
  await sdk(); pending = { log: 'login' };
  try { return (await fb.A.signInWithEmailAndPassword(fb.auth, email, password)).user; } catch (e) { pending = null; throw e; }
}
export async function signInGoogle() {
  await sdk(); const { A, auth } = fb, p = new A.GoogleAuthProvider();
  pending = { log: 'login' };
  const mobile = matchMedia('(max-width: 700px)').matches && /Android|iPhone|iPad/.test(navigator.userAgent);
  if (mobile) return A.signInWithRedirect(auth, p);
  try { return (await A.signInWithPopup(auth, p)).user; }
  catch (e) { if (e && (e.code === 'auth/popup-blocked' || e.code === 'auth/operation-not-supported-in-this-environment')) return A.signInWithRedirect(auth, p); throw e; }
}
export async function resetPassword(email) { await sdk(); return fb.A.sendPasswordResetEmail(fb.auth, email); }
export async function resendVerification() { if (fb && fb.auth.currentUser) return fb.A.sendEmailVerification(fb.auth.currentUser); }
// الخروج: keep = نسيب نسخة على الجهاز، وإلا بنمسح بياناتك من الجهاز ده
export async function signOut(keepLocal = true) {
  if (!fb) return;
  clearTimeout(pushT);
  if (state.user && navigator.onLine) { await push().catch(() => {}); await pushStats(true).catch(() => {}); await log('logout').catch(() => {}); }
  await fb.A.signOut(fb.auth);
  const m = meta(); delete m.uid; m.keys = {}; saveMeta(m);
  if (!keepLocal) { applying = true; try { KEYS.filter(k => k !== 'kit:job-hunter').forEach(rawRemove); } finally { applying = false; } }
}
export async function devices() {
  if (!fb || !state.user) return [];
  const snap = await fb.F.getDocs(fb.F.collection(fb.db, 'users', state.user.uid, 'devices'));
  const out = []; snap.forEach(d => { const x = d.data(); out.push({ id: d.id, name: x.name || '', lastSeen: ms(x.lastSeen), me: d.id === deviceId() }); });
  return out.sort((a, b) => b.lastSeen - a.lastSeen);
}
export async function deleteCloudData() {
  if (!fb || !state.user) return;
  const { F } = fb, uid = state.user.uid;
  for (const col of ['blobs', 'devices']) {
    const snap = await F.getDocs(F.collection(fb.db, 'users', uid, col));
    let batch = F.writeBatch(fb.db), n = 0;
    for (const d of snap.docs || []) { batch.delete(d.ref); if (++n % 400 === 0) { await batch.commit(); batch = F.writeBatch(fb.db); } }
    await batch.commit();
  }
  await F.deleteDoc(userRef(uid)).catch(() => {});
  const m = meta(); m.keys = {}; saveMeta(m);
}
// حذف الحساب: لازم تأكيد هوية حديث (كلمة السر أو جوجل)
export async function deleteAccount(password) {
  const { A, auth } = fb, u = auth.currentUser; if (!u) return;
  if (state.user.provider === 'password') await A.reauthenticateWithCredential(u, A.EmailAuthProvider.credential(u.email, password));
  else await A.reauthenticateWithPopup(u, new A.GoogleAuthProvider());
  await deleteCloudData();
  if (unsub) { unsub(); unsub = null; }
  await A.deleteUser(u);
  const m = meta(); delete m.uid; m.keys = {}; saveMeta(m);
}
export const _test = { meta, assemble, mergeData, jobKey, markDirty, computeStats };
// للوحة المدير: نفس شكل التخزين (الأجزاء) علشان تقرا وتكتب بيانات أي مستخدم وأجهزته تستلمها
export const blobShape = { docId, partId, assemble, splitParts, CHUNK, ms };
