// admin.js — لوحة المدير: نظرة عامة، إدارة المستخدمين، وسجل النظام — كله حقيقي على Firebase.
// الأمان الحقيقي في firestore.rules (السيرفر بيرفض أي حد مش مدير)؛ الشاشة دي بس بتخبّي اللي مش ليك.
// كلمات السر عمرها ما بتظهر لحد (ولا حتى المدير) — بدالها «ابعت لينك تغيير كلمة السر».
import * as store from '../store.js';
import * as sync from '../sync.js';
import { T, isAr, fmtDate, fmtTime, num } from '../i18n.js';
import { html, render, icon, $, $$, toast, modal, drawer, initials, download, debounce } from '../ui.js';

const PAGE = 20, LOG_PAGE = 30, LOG_BATCH = 200, DAY = 864e5;
const ms = t => !t ? 0 : typeof t.toMillis === 'function' ? t.toMillis() : typeof t === 'number' ? t : (t.seconds ? t.seconds * 1000 : 0);
const STAGES = ['saved', 'applied', 'interview', 'offer', 'rejected'];
const LOG_TYPES = {
  signup: ['Signed up', 'سجّل حساب'], login: ['Signed in', 'دخل'], logout: ['Signed out', 'خرج'],
  'admin.add-user': ['Added a user', 'ضاف مستخدم'], 'admin.role': ['Changed role', 'غيّر الصلاحية'], 'admin.type': ['Changed account type', 'غيّر نوع الحساب'],
  'admin.disable': ['Disabled an account', 'وقّف حساب'], 'admin.enable': ['Enabled an account', 'شغّل حساب'], 'admin.reset': ['Sent a password link', 'بعت لينك كلمة السر'],
  'admin.delete-data': ['Deleted a user’s data', 'مسح بيانات مستخدم'], 'admin.remove': ['Removed a user', 'شال مستخدم'], 'admin.edit-jobs': ['Edited a user’s jobs', 'عدّل وظايف مستخدم'],
  'admin.note': ['Saved a note', 'حفظ ملاحظة'], 'admin.export': ['Exported users', 'نزّل المستخدمين'], 'admin.purge-logs': ['Cleared old logs', 'مسح سجل قديم'],
};
const logLabel = t => T(...(LOG_TYPES[t] || [t, t]));
const when = t => t ? fmtDate(new Date(t), { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const whenT = t => t ? fmtDate(new Date(t), { day: 'numeric', month: 'short' }) + ' · ' + fmtTime(new Date(t)) : '—';
function ago(t) {
  if (!t) return T('never', 'ولا مرة');
  const d = Math.floor((Date.now() - t) / DAY);
  if (d <= 0) return T('today', 'النهارده'); if (d === 1) return T('yesterday', 'امبارح');
  return isAr() ? `من ${num(d)} يوم` : `${d} days ago`;
}
const isOwner = u => String(u.email || '').toLowerCase() === sync.SUPER_ADMIN && !!sync.SUPER_ADMIN;
const roleOf = u => isOwner(u) ? 'owner' : u.role === 'admin' ? 'admin' : 'user';
const roleText = r => r === 'owner' ? T('Owner', 'المالك') : r === 'admin' ? T('Admin', 'مدير') : T('User', 'مستخدم');
const typeText = t => t === 'company' ? T('Company', 'شركة') : t === 'personal' ? T('Personal', 'شخصي') : T('Not set', 'لسه');
const statusOf = u => u.deletedAt ? 'deleted' : u.disabled ? 'disabled' : 'active';
const statusText = s => s === 'deleted' ? T('Data deleted', 'بياناته اتمسحت') : s === 'disabled' ? T('Disabled', 'متوقف') : T('Active', 'شغّال');
function errMsg(e) {
  const c = e && (e.code || e.message) || '';
  if (/permission/.test(c)) return T('The server refused. Make sure the new security rules are published in Firebase.', 'السيرفر رفض. اتأكد إن قواعد الأمان الجديدة متنشورة في Firebase.');
  if (c === 'auth/email-already-in-use') return T('This email already has an account.', 'الإيميل ده عليه حساب بالفعل.');
  if (c === 'auth/invalid-email') return T('That email address doesn’t look right.', 'الإيميل ده شكله مش صحيح.');
  if (c === 'auth/weak-password') return T('Use at least 8 characters with a letter and a number.', 'استخدم 8 حروف على الأقل فيهم حرف ورقم.');
  if (/network|unavailable/.test(c)) return T('No connection. Try again.', 'مفيش نت. جرّب تاني.');
  return T('Something went wrong. Try again.', 'حصلت مشكلة. جرّب تاني.') + (c ? ` (${c})` : '');
}

// ---------- Firestore ----------
async function api() { const fb = await sync.sdk(); return { F: fb.F, db: fb.db }; }
async function loadUsers() {
  const { F, db } = await api();
  const snap = await F.getDocs(F.collection(db, 'users'));
  const out = []; snap.forEach(d => { const x = d.data() || {}; out.push({ ...x, uid: d.id, createdAt: ms(x.createdAt), lastSeen: ms(x.lastSeen), deletedAt: ms(x.deletedAt), stats: x.stats || {} }); });
  return out;
}
async function loadLogs(limit) {
  const { F, db } = await api(), col = F.collection(db, 'logs');
  const snap = await F.getDocs(F.query ? F.query(col, F.orderBy('at', 'desc'), F.limit(limit)) : col);
  const out = []; snap.forEach(d => { const x = d.data() || {}; out.push({ ...x, id: d.id, at: ms(x.at) }); });
  return out.sort((a, b) => b.at - a.at).slice(0, limit);
}
async function setUser(uid, data) { const { F, db } = await api(); await F.setDoc(F.doc(db, 'users', uid), data, { merge: true }); }
const audit = (type, u, detail) => sync.log('admin.' + type, { target: u && u.uid, targetEmail: u && u.email, detail }).catch(() => {});
// بيانات مستخدم (نفس شكل المزامنة: القيمة نص JSON، والكبير متقسّم أجزاء)
async function readBlob(uid, key) {
  const { F, db } = await api(), { assemble, docId } = sync.blobShape;
  const snap = await F.getDocs(F.collection(db, 'users', uid, 'blobs'));
  const byId = {}; snap.forEach(d => { byId[d.id] = d.data(); });
  const all = assemble(byId), d = byId[docId(key)] || {};
  return { value: all[key] ? all[key].v : null, rev: d.rev || 0, parts: d.parts || 0 };
}
async function writeBlob(uid, key, value, cur) {
  const { F, db } = await api(), { docId, partId, splitParts, CHUNK } = sync.blobShape, me = sync.getState().user;
  const ref = id => F.doc(db, 'users', uid, 'blobs', id), r = (cur.rev || 0) + 1, client = ('admin-' + (me ? me.uid : '')).slice(0, 64);
  const b = F.writeBatch(db), parts = value.length > CHUNK ? splitParts(value) : null;
  if (parts) {
    parts.forEach((p, i) => b.set(ref(partId(key, i)), { v: p, part: i, at: F.serverTimestamp(), client, rev: r }));
    b.set(ref(docId(key)), { v: '', parts: parts.length, at: F.serverTimestamp(), client, rev: r, size: value.length });
  } else b.set(ref(docId(key)), { v: value, parts: 0, at: F.serverTimestamp(), client, rev: r });
  for (let i = parts ? parts.length : 0; i < (cur.parts || 0); i++) b.delete(ref(partId(key, i)));
  await b.commit();
}
async function deleteUserData(uid) {
  const { F, db } = await api();
  for (const col of ['blobs', 'devices']) {
    const snap = await F.getDocs(F.collection(db, 'users', uid, col));
    let b = F.writeBatch(db), n = 0;
    for (const d of snap.docs || []) { b.delete(d.ref); if (++n % 400 === 0) { await b.commit(); b = F.writeBatch(db); } }
    await b.commit();
  }
}

// ---------- الشاشة ----------
export function mount(el, { params } = {}) {
  let tab = ['users', 'logs'].includes(params && params[0]) ? params[0] : 'dash';
  const st = { q: '', type: 'all', role: 'all', status: 'all', sort: 'created', page: 0, lq: '', ltype: 'all', lfrom: '', lpage: 0, llimit: LOG_BATCH };
  let users = null, logs = null, loadErr = '', logErr = '', gateKey = '', alive = true;

  function gate() {
    const s = sync.getState();
    if (s.status === 'off') return 'off';
    if (!s.user) return 'signin';
    if (!s.profile) return 'wait';
    return sync.isAdmin() ? 'ok' : 'deny';
  }
  function draw() {
    if (!alive) return;
    const g = gate(); gateKey = g;
    if (g === 'off') return render(el, html`<div class="empty adm-gate">${icon('lock', 28)}<h2>${T('Accounts aren’t set up', 'الحسابات لسه متجهزتش')}</h2><p class="muted">${T('The admin panel needs Firebase sync.', 'لوحة المدير محتاجة المزامنة على Firebase.')}</p></div>`);
    if (g === 'signin') {
      render(el, html`<div class="empty adm-gate">${icon('shield', 28)}<h2>${T('Admins only', 'للمديرين بس')}</h2><p class="muted">${T('Sign in with an admin account to manage users.', 'ادخل بحساب مدير علشان تدير المستخدمين.')}</p><button type="button" class="btn btn-primary" data-g="in">${T('Sign in', 'ادخل')}</button></div>`);
      $('[data-g="in"]', el).onclick = () => import('./account.js').then(m => m.openAuth('in'));
      return;
    }
    if (g === 'wait') return render(el, html`<div class="loading" aria-busy="true"></div>`);
    if (g === 'deny') return render(el, html`<div class="empty adm-gate" data-deny>${icon('lock', 28)}<h2>${T('Not allowed', 'مش مسموحلك')}</h2><p class="muted">${T('This page is for the site’s admins. Ask the owner if you need access.', 'الصفحة دي لمديري الموقع بس. اطلب من المالك لو محتاج صلاحية.')}</p><a class="btn" href="#/home">${T('Back to Today', 'ارجع للنهارده')}</a></div>`);
    const s = sync.getState();
    render(el, html`<div class="adm">
      <header class="adm-head">
        <div class="adm-me"><span class="adm-badge">${icon('shield', 15)}${s.superAdmin ? T('Owner', 'المالك') : T('Admin', 'مدير')}</span><span class="muted small" dir="ltr">${s.user.email}</span></div>
        <div class="adm-acts">
          <button type="button" class="btn btn-sm" data-a="refresh">${icon('undo', 15)}<span>${T('Refresh', 'حدّث')}</span></button>
          <button type="button" class="btn btn-sm" data-a="csv">${icon('download', 15)}<span>${T('Export CSV', 'نزّل CSV')}</span></button>
          <button type="button" class="btn btn-sm btn-primary" data-a="add">${icon('plus', 15)}<span>${T('Add user', 'ضيف مستخدم')}</span></button>
        </div></header>
      <div class="adm-tabs" role="tablist" aria-label="${T('Admin sections', 'أقسام لوحة المدير')}">
        ${[['dash', T('Overview', 'نظرة عامة'), 'chart'], ['users', T('Users', 'المستخدمين'), 'people'], ['logs', T('System log', 'سجل النظام'), 'clock']].map(([id, l, ic]) => html`<button type="button" role="tab" id="adm-t-${id}" aria-selected="${tab === id}" aria-controls="adm-panel" data-tab="${id}">${icon(ic, 16)}<span>${l}</span>${id === 'users' && users ? html`<em class="num">${num(users.length)}</em>` : ''}</button>`)}
      </div>
      <section class="adm-panel" id="adm-panel" role="tabpanel" aria-labelledby="adm-t-${tab}" data-panel="${tab}"></section></div>`);
    drawPanel();
  }
  const panel = () => $('.adm-panel', el);
  function drawPanel() {
    const p = panel(); if (!p) return;
    if (tab === 'logs') return drawLogs(p);
    if (loadErr) return render(p, html`<div class="adm-err" role="alert">${loadErr} <button type="button" class="linkish" data-a="refresh">${T('Try again', 'جرّب تاني')}</button></div>`);
    if (!users) return render(p, html`<div class="loading" aria-busy="true"></div>`);
    if (tab === 'users') drawUsers(p); else drawDash(p);
  }
  async function refresh(quiet) {
    loadErr = '';
    try { users = await loadUsers(); } catch (e) { loadErr = errMsg(e); users = users || null; }
    if (tab === 'logs' || logs) await refreshLogs();
    if (!alive) return;
    if (gate() === 'ok') { const t = $('[data-tab="users"] em', el); if (!t) draw(); else { t.textContent = num(users ? users.length : 0); drawPanel(); } }
    if (!quiet && !loadErr) toast(T('Updated', 'اتحدّث'));
  }
  async function refreshLogs() {
    logErr = '';
    try { logs = await loadLogs(st.llimit); } catch (e) { logErr = errMsg(e); }
    if (alive && tab === 'logs' && panel()) drawLogs(panel());
  }

  // ---------- نظرة عامة ----------
  function drawDash(p) {
    const now = Date.now(), live = users.filter(u => !u.deletedAt), sum = k => live.reduce((a, u) => a + (+u.stats[k] || 0), 0);
    const cards = [
      ['total', T('Users', 'المستخدمين'), live.length, 'people'],
      ['personal', T('Personal', 'شخصي'), live.filter(u => u.accountType !== 'company').length, 'people'],
      ['company', T('Companies', 'شركات'), live.filter(u => u.accountType === 'company').length, 'building'],
      ['admins', T('Admins', 'مديرين'), live.filter(u => roleOf(u) !== 'user').length, 'shield'],
      ['new', T('New this week', 'جداد الأسبوع ده'), live.filter(u => u.createdAt && now - u.createdAt < 7 * DAY).length, 'plus'],
      ['active', T('Active in 7 days', 'نشطين آخر 7 أيام'), live.filter(u => u.lastSeen && now - u.lastSeen < 7 * DAY).length, 'spark'],
      ['disabled', T('Disabled', 'متوقفين'), users.filter(u => u.disabled).length, 'lock'],
    ];
    const totals = [
      ['jobs', T('Jobs tracked', 'وظايف متسجّلة'), sum('jobs')], ['applied', T('Applications', 'تقديمات'), sum('applied')],
      ['interviews', T('Interviews', 'مقابلات'), sum('interviews')], ['offers', T('Offers', 'عروض'), sum('offers')],
      ['companies', T('Companies saved', 'شركات متسجّلة'), sum('companies')], ['internships', T('Internships', 'تدريبات'), sum('internships')],
      ['learn', T('Study hours', 'ساعات مذاكرة'), Math.round(sum('learnMinutes') / 60)],
    ];
    // التسجيلات كل أسبوع (آخر 12 أسبوع)
    const wk = []; const start = now - 12 * 7 * DAY;
    for (let i = 0; i < 12; i++) { const a = start + i * 7 * DAY, b = a + 7 * DAY; wk.push({ a, n: users.filter(u => u.createdAt >= a && u.createdAt < b).length }); }
    const max = Math.max(1, ...wk.map(w => w.n)), W = 600, H = 150, bw = W / 12;
    const recent = [...live].sort((a, b) => b.createdAt - a.createdAt).slice(0, 5);
    const busy = [...live].sort((a, b) => (+b.stats.jobs || 0) - (+a.stats.jobs || 0)).filter(u => +u.stats.jobs).slice(0, 5);
    render(p, html`
      <div class="adm-cards">${cards.map(([k, l, n, ic]) => html`<button type="button" class="adm-card" data-card="${k}" data-n="${n}">${icon(ic, 16)}<span class="adm-n num">${num(n)}</span><span class="adm-l">${l}</span></button>`)}</div>
      <div class="adm-grid">
        <section class="card adm-box"><h2 class="adm-h">${T('Across all users', 'على كل المستخدمين')}</h2>
          <dl class="adm-totals">${totals.map(([k, l, n]) => html`<div data-total="${k}" data-n="${n}"><dt>${l}</dt><dd class="num">${num(n)}</dd></div>`)}</dl></section>
        <section class="card adm-box"><h2 class="adm-h">${T('Sign-ups per week', 'التسجيلات كل أسبوع')}</h2>
          <p class="muted small">${T('Last 12 weeks', `آخر ${num(12)} أسبوع`)} · <span class="num">${num(wk.reduce((a, w) => a + w.n, 0))}</span></p>
          <svg class="adm-spark" viewBox="0 0 ${W} ${H + 22}" role="img" aria-label="${T('Sign-ups per week, last 12 weeks: ', 'التسجيلات في آخر 12 أسبوع: ') + wk.map(w => w.n).join(', ')}" data-weeks="${wk.map(w => w.n).join(',')}">
            <line x1="0" x2="${W}" y1="${H}" y2="${H}" class="adm-axis"/>
            ${wk.map((w, i) => { const h = w.n ? Math.max(4, w.n / max * (H - 18)) : 0, x = (isAr() ? 11 - i : i) * bw + bw * .18; return html`<g><title>${fmtDate(new Date(w.a), { day: 'numeric', month: 'short' })}: ${w.n}</title>${h ? html`<rect x="${x}" y="${H - h}" width="${bw * .64}" height="${h}" rx="4"/>` : ''}${w.n ? html`<text x="${x + bw * .32}" y="${H - h - 5}" text-anchor="middle">${num(w.n)}</text>` : ''}</g>`; })}
            <text x="${isAr() ? W : 0}" y="${H + 18}" text-anchor="${isAr() ? 'end' : 'start'}" class="adm-tick">${fmtDate(new Date(start), { day: 'numeric', month: 'short' })}</text>
            <text x="${isAr() ? 0 : W}" y="${H + 18}" text-anchor="${isAr() ? 'start' : 'end'}" class="adm-tick">${T('this week', 'الأسبوع ده')}</text>
          </svg></section>
        <section class="card adm-box"><h2 class="adm-h">${T('Newest users', 'أحدث المستخدمين')}</h2>
          ${recent.length ? html`<ul class="adm-mini">${recent.map(u => html`<li><button type="button" data-open="${u.uid}"><span class="adm-av">${initials(u.name || u.email)}</span><span class="adm-who"><strong>${u.name || u.email}</strong><small>${when(u.createdAt)}</small></span></button></li>`)}</ul>` : html`<p class="muted small">—</p>`}</section>
        <section class="card adm-box"><h2 class="adm-h">${T('Most jobs tracked', 'أكتر ناس بتتابع وظايف')}</h2>
          ${busy.length ? html`<ul class="adm-mini">${busy.map(u => html`<li><button type="button" data-open="${u.uid}"><span class="adm-av">${initials(u.name || u.email)}</span><span class="adm-who"><strong>${u.name || u.email}</strong><small><span class="num">${num(+u.stats.jobs || 0)}</span> ${T('jobs', 'وظيفة')} · ${ago(u.lastSeen)}</small></span></button></li>`)}</ul>` : html`<p class="muted small">${T('No jobs yet.', 'لسه مفيش وظايف.')}</p>`}</section>
      </div>`);
  }

  // ---------- المستخدمين ----------
  function filtered() {
    const q = st.q.trim().toLowerCase();
    let list = users.filter(u => (!q || [u.name, u.email, u.companyName].some(x => String(x || '').toLowerCase().includes(q)))
      && (st.type === 'all' || (st.type === 'company' ? u.accountType === 'company' : u.accountType !== 'company'))
      && (st.role === 'all' || (st.role === 'admin' ? roleOf(u) !== 'user' : roleOf(u) === 'user'))
      && (st.status === 'all' || statusOf(u) === st.status));
    const by = {
      created: (a, b) => b.createdAt - a.createdAt, seen: (a, b) => b.lastSeen - a.lastSeen,
      jobs: (a, b) => (+b.stats.jobs || 0) - (+a.stats.jobs || 0), name: (a, b) => String(a.name || a.email).localeCompare(String(b.name || b.email), isAr() ? 'ar' : 'en'),
    }[st.sort];
    return list.sort(by);
  }
  function drawUsers(p) {
    const list = filtered(), pages = Math.max(1, Math.ceil(list.length / PAGE));
    st.page = Math.min(st.page, pages - 1);
    const rows = list.slice(st.page * PAGE, st.page * PAGE + PAGE);
    const sel = (k, opts, label) => html`<label class="adm-sel"><span class="sr">${label}</span><select class="input" data-f="${k}" aria-label="${label}">${opts.map(([v, l]) => html`<option value="${v}" ${st[k] === v ? 'selected' : ''}>${l}</option>`)}</select></label>`;
    render(p, html`
      <div class="adm-bar">
        <label class="adm-search">${icon('search', 16)}<span class="sr">${T('Search users', 'دوّر على مستخدم')}</span><input class="input" type="search" data-f="q" value="${st.q}" placeholder="${T('Search name, email or company', 'دوّر بالاسم أو الإيميل أو الشركة')}"></label>
        ${sel('type', [['all', T('All types', 'كل الأنواع')], ['personal', T('Personal', 'شخصي')], ['company', T('Company', 'شركة')]], T('Account type', 'نوع الحساب'))}
        ${sel('role', [['all', T('All roles', 'كل الصلاحيات')], ['admin', T('Admins', 'مديرين')], ['user', T('Users', 'مستخدمين')]], T('Role', 'الصلاحية'))}
        ${sel('status', [['all', T('Any status', 'أي حالة')], ['active', T('Active', 'شغّال')], ['disabled', T('Disabled', 'متوقف')], ['deleted', T('Data deleted', 'بياناته اتمسحت')]], T('Status', 'الحالة'))}
        ${sel('sort', [['created', T('Newest first', 'الأحدث الأول')], ['seen', T('Last seen', 'آخر ظهور')], ['jobs', T('Most jobs', 'أكتر وظايف')], ['name', T('Name A–Z', 'بالاسم')]], T('Sort', 'الترتيب'))}
      </div>
      <p class="muted small adm-count" data-count="${list.length}">${isAr() ? `${num(list.length)} من ${num(users.length)} مستخدم` : `${list.length} of ${users.length} users`}</p>
      ${list.length ? html`<div class="adm-table-wrap"><table class="adm-table">
        <thead><tr><th scope="col">${T('User', 'المستخدم')}</th><th scope="col">${T('Type', 'النوع')}</th><th scope="col">${T('Role', 'الصلاحية')}</th><th scope="col">${T('Joined', 'سجّل')}</th><th scope="col">${T('Last seen', 'آخر ظهور')}</th><th scope="col" class="n">${T('Jobs', 'وظايف')}</th><th scope="col" class="n">${T('Applied', 'قدّم')}</th><th scope="col" class="n">${T('Interviews', 'مقابلات')}</th><th scope="col"><span class="sr">${T('Open', 'افتح')}</span></th></tr></thead>
        <tbody>${rows.map(u => { const r = roleOf(u), s = statusOf(u); return html`<tr data-uid="${u.uid}" class="st-${s}">
          <td class="adm-user"><span class="adm-av">${initials(u.name || u.email)}</span><span class="adm-who"><strong>${u.name || T('No name', 'من غير اسم')}</strong><small dir="ltr">${u.email || u.uid}</small>${u.companyName ? html`<small>${u.companyName}</small>` : ''}</span></td>
          <td data-l="${T('Type', 'النوع')}"><span class="adm-chip t-${u.accountType || 'none'}">${typeText(u.accountType)}</span></td>
          <td data-l="${T('Role', 'الصلاحية')}"><span class="adm-chip r-${r}">${roleText(r)}</span>${s !== 'active' ? html` <span class="adm-chip s-${s}">${statusText(s)}</span>` : ''}</td>
          <td data-l="${T('Joined', 'سجّل')}">${when(u.createdAt)}</td>
          <td data-l="${T('Last seen', 'آخر ظهور')}">${ago(u.lastSeen)}</td>
          <td data-l="${T('Jobs', 'وظايف')}" class="n num">${num(+u.stats.jobs || 0)}</td><td data-l="${T('Applied', 'قدّم')}" class="n num">${num(+u.stats.applied || 0)}</td><td data-l="${T('Interviews', 'مقابلات')}" class="n num">${num(+u.stats.interviews || 0)}</td>
          <td class="adm-go"><button type="button" class="btn btn-sm" data-open="${u.uid}" aria-label="${T('Manage ', 'إدارة ') + (u.name || u.email)}">${T('Manage', 'إدارة')}</button></td></tr>`; })}</tbody></table></div>
        ${pages > 1 ? html`<nav class="adm-pager" aria-label="${T('Pages', 'الصفحات')}"><button type="button" class="btn btn-sm" data-pg="-1" ${st.page ? '' : 'disabled'}>${T('Previous', 'اللي قبل')}</button><span class="small muted">${isAr() ? `صفحة ${num(st.page + 1)} من ${num(pages)}` : `Page ${st.page + 1} of ${pages}`}</span><button type="button" class="btn btn-sm" data-pg="1" ${st.page < pages - 1 ? '' : 'disabled'}>${T('Next', 'اللي بعد')}</button></nav>` : ''}`
      : html`<div class="empty adm-none"><p>${users.length ? T('No users match these filters.', 'مفيش مستخدمين بالفلاتر دي.') : T('No users yet.', 'لسه مفيش مستخدمين.')}</p></div>`}`);
  }

  // ---------- تفاصيل مستخدم ----------
  function openUser(uid) {
    const u = users && users.find(x => x.uid === uid); if (!u) return;
    const me = sync.getState(), mine = me.user && me.user.uid === u.uid, owner = isOwner(u), sup = me.superAdmin;
    const canRole = sup && !owner && !mine;
    const canManage = !owner && !mine && (sup || roleOf(u) === 'user');
    let jobsData = null, cur = null, editing = false, dirty = false;
    const d = drawer({ title: u.name || u.email, label: T('Manage user', 'إدارة مستخدم') });
    d.el.classList.add('adm-drawer');
    const drawD = () => {
      const r = roleOf(u), s = statusOf(u);
      render(d.body, html`<div class="adm-u" data-user="${u.uid}">
        <div class="adm-u-head"><span class="adm-av lg">${initials(u.name || u.email)}</span><div><strong>${u.name || T('No name', 'من غير اسم')}</strong><p class="muted small" dir="ltr">${u.email || u.uid}</p>
          <p class="adm-chips"><span class="adm-chip r-${r}">${roleText(r)}</span><span class="adm-chip t-${u.accountType || 'none'}">${typeText(u.accountType)}${u.companyName ? ' · ' + u.companyName : ''}</span><span class="adm-chip s-${s}">${statusText(s)}</span></p></div></div>
        <dl class="adm-facts"><div><dt>${T('Joined', 'سجّل')}</dt><dd>${when(u.createdAt)}</dd></div><div><dt>${T('Last seen', 'آخر ظهور')}</dt><dd>${u.lastSeen ? whenT(u.lastSeen) : '—'}</dd></div>
          <div><dt>${T('Language', 'اللغة')}</dt><dd>${u.lang === 'en' ? 'English' : u.lang ? 'العربية' : '—'}</dd></div><div><dt>${T('Last activity', 'آخر نشاط')}</dt><dd>${ago(+u.stats.lastActivityAt || 0)}</dd></div></dl>
        <div class="adm-stats">${[['jobs', T('Jobs', 'وظايف')], ['applied', T('Applied', 'قدّم')], ['interviews', T('Interviews', 'مقابلات')], ['offers', T('Offers', 'عروض')], ['companies', T('Companies', 'شركات')], ['internships', T('Internships', 'تدريبات')]].map(([k, l]) => html`<div data-stat="${k}"><b class="num">${num(+u.stats[k] || 0)}</b><span>${l}</span></div>`)}
          <div data-stat="learn"><b class="num">${num(Math.round((+u.stats.learnMinutes || 0) / 60))}</b><span>${T('Study hours', 'ساعات مذاكرة')}</span></div></div>

        <h3 class="adm-h3">${T('Manage', 'الإدارة')}</h3>
        ${owner ? html`<p class="adm-note small">${icon('shield', 15)}${T('This is the site owner. The owner can’t be changed or disabled from here.', 'ده مالك الموقع. مايتغيّرش ولا يتوقف من هنا.')}</p>` : mine ? html`<p class="adm-note small">${T('This is you. Another admin manages your account.', 'ده إنت. مدير تاني هو اللي يدير حسابك.')}</p>` : !canManage ? html`<p class="adm-note small">${T('Only the owner can manage other admins.', 'المالك بس اللي يدير المديرين التانيين.')}</p>` : ''}
        <div class="adm-form">
          <div class="field"><label for="au-role">${T('Role', 'الصلاحية')}</label><select class="input" id="au-role" data-u="role" ${canRole ? '' : 'disabled'}><option value="user" ${r === 'user' ? 'selected' : ''}>${T('User', 'مستخدم')}</option><option value="admin" ${r !== 'user' ? 'selected' : ''}>${T('Admin', 'مدير')}</option></select>
            ${!sup ? html`<p class="hint">${T('Only the owner can make admins.', 'المالك بس اللي يعيّن مديرين.')}</p>` : ''}</div>
          <div class="field"><label for="au-type">${T('Account type', 'نوع الحساب')}</label><select class="input" id="au-type" data-u="type" ${canManage || (sup && !owner) ? '' : 'disabled'}><option value="personal" ${u.accountType !== 'company' ? 'selected' : ''}>${T('Personal', 'شخصي')}</option><option value="company" ${u.accountType === 'company' ? 'selected' : ''}>${T('Company', 'شركة')}</option></select></div>
          <div class="field" data-cname ${u.accountType === 'company' ? '' : 'hidden'}><label for="au-cname">${T('Company name', 'اسم الشركة')}</label><input class="input" id="au-cname" value="${u.companyName || ''}" ${canManage ? '' : 'disabled'}></div>
        </div>
        <div class="adm-row-acts">
          ${s === 'disabled' || s === 'deleted' ? html`<button type="button" class="btn" data-u="enable" ${canManage ? '' : 'disabled'}>${icon('check', 15)}${T('Enable account', 'شغّل الحساب')}</button>`
            : html`<button type="button" class="btn" data-u="disable" ${canManage ? '' : 'disabled'}>${icon('lock', 15)}${T('Disable account', 'وقّف الحساب')}</button>`}
          <button type="button" class="btn" data-u="reset" ${u.email ? '' : 'disabled'}>${icon('mail', 15)}${T('Send password link', 'ابعت لينك كلمة السر')}</button>
        </div>
        <p class="hint">${T('Passwords are never visible to anyone, admins included. The link lets the user choose a new one.', 'كلمات السر مابتظهرش لحد أبدًا، ولا حتى المدير. اللينك بيخلي المستخدم يختار كلمة سر جديدة.')}</p>

        <div class="field"><label for="au-note">${T('Admin note (only admins see it)', 'ملاحظة المدير (المديرين بس يشوفوها)')}</label><textarea class="input textarea" id="au-note" rows="2" ${canManage || sup ? '' : 'disabled'}>${u.notes || ''}</textarea>
          <button type="button" class="btn btn-sm" data-u="note" ${canManage || sup ? '' : 'disabled'}>${T('Save note', 'احفظ الملاحظة')}</button></div>

        <h3 class="adm-h3">${T('Their jobs', 'وظايفه')}${jobsData ? html` <span class="muted num">(${num(jobsData.jobs.length)})</span>` : ''}</h3>
        <div data-jobs>${jobsView()}</div>

        ${canManage ? html`<div class="st-danger adm-danger"><div><strong>${T('Delete this user’s data', 'امسح بيانات المستخدم ده')}</strong><p class="hint">${T('Removes their synced jobs, plans and devices, and disables the account. Their sign-in itself can be removed from the Firebase console.', 'بيمسح وظايفه وخططه وأجهزته المتزامنة، وبيوقف الحساب. الدخول نفسه يتشال من لوحة Firebase.')}</p></div>
          <button type="button" class="btn btn-danger-ghost" data-u="wipe">${T('Delete data', 'امسح البيانات')}</button></div>` : ''}
        ${sup && !owner && !mine ? html`<div class="st-danger adm-danger"><div><strong>${T('Remove from the list', 'شيله من القايمة')}</strong><p class="hint">${T('Deletes the profile record too. If they sign in again they come back as a new user.', 'بيمسح ملفه كمان. لو دخل تاني هيرجع كمستخدم جديد.')}</p></div>
          <button type="button" class="btn btn-danger-ghost" data-u="remove">${T('Remove', 'شيله')}</button></div>` : ''}
      </div>`);
    };
    function jobsView() {
      if (jobsData === null) return html`<p class="muted small" aria-busy="true">${T('Loading…', 'بيحمّل…')}</p>`;
      if (jobsData === false) return html`<p class="adm-err small">${T('Couldn’t load their jobs.', 'معرفناش نحمّل وظايفه.')}</p>`;
      const list = jobsData.jobs;
      if (!list.length && !editing) return html`<p class="muted small">${T('No jobs synced yet.', 'لسه مفيش وظايف متزامنة.')}</p>`;
      if (!editing) return html`<ul class="adm-jobs">${list.slice(0, 200).map(j => html`<li data-job="${j.id}"><span class="dot st-${j.status || 'saved'}" aria-hidden="true"></span><span class="adm-j"><strong>${j.title || '—'}</strong><small>${j.company || ''}${j.location ? ' · ' + j.location : ''}</small></span><span class="adm-chip st-chip">${stage(j.status)}</span></li>`)}</ul>
        ${canManage || sup ? html`<button type="button" class="btn btn-sm" data-u="edit">${icon('edit', 15)}${T('Edit jobs', 'عدّل الوظايف')}</button>` : ''}`;
      return html`<div class="adm-jedit">${list.map((j, i) => html`<div class="adm-jrow" data-i="${i}">
          <input class="input" data-j="title" value="${j.title || ''}" aria-label="${T('Job title', 'المسمى')}">
          <input class="input" data-j="company" value="${j.company || ''}" aria-label="${T('Company', 'الشركة')}">
          <select class="input" data-j="status" aria-label="${T('Stage', 'المرحلة')}">${STAGES.map(s => html`<option value="${s}" ${(j.status || 'saved') === s ? 'selected' : ''}>${stage(s)}</option>`)}</select>
          <button type="button" class="icon-btn" data-jdel="${i}" aria-label="${T('Delete job', 'امسح الوظيفة')}">${icon('trash', 16)}</button></div>`)}
        <div class="form-actions"><button type="button" class="btn" data-u="cancel-edit">${T('Cancel', 'إلغاء')}</button><button type="button" class="btn btn-primary" data-u="save-jobs">${T('Save to their account', 'احفظ في حسابه')}</button></div>
        <p class="hint">${T('Their devices get the change on the next sync.', 'أجهزته هتستلم التعديل في المزامنة الجاية.')}</p></div>`;
    }
    const stage = s => ({ saved: T('Saved', 'محفوظة'), applied: T('Applied', 'اتقدّمت'), interview: T('Interview', 'مقابلة'), offer: T('Offer', 'عرض'), rejected: T('Rejected', 'اترفضت') }[s || 'saved'] || s);
    const redrawJobs = () => { const b = $('[data-jobs]', d.body); if (b) render(b, jobsView()); };
    async function loadJobs() {
      try { cur = await readBlob(u.uid, 'job-hunter:data'); const v = cur.value ? JSON.parse(cur.value) : null; jobsData = v && typeof v === 'object' ? { ...v, jobs: (v.jobs || []).filter(j => !j.deleted) } : { jobs: [], companies: [], internships: [], tasks: [] }; jobsData._raw = v; }
      catch (e) { jobsData = false; }
      drawD();
    }
    const after = (msg, type, detail) => { toast(msg); audit(type, u, detail); const i = users.findIndex(x => x.uid === u.uid); if (i >= 0) users[i] = u; drawD(); drawPanel(); };
    d.body.addEventListener('change', async e => {
      const k = e.target.dataset.u;
      try {
        if (k === 'role') { const role = e.target.value; await setUser(u.uid, { role }); u.role = role; after(T('Role updated', 'الصلاحية اتغيّرت'), 'role', role); }
        if (k === 'type') {
          const accountType = e.target.value, x = { accountType }; $('[data-cname]', d.body).hidden = accountType !== 'company';
          await setUser(u.uid, x); u.accountType = accountType; after(T('Account type updated', 'نوع الحساب اتغيّر'), 'type', accountType);
        }
      } catch (x) { toast(errMsg(x), { kind: 'err' }); drawD(); }
    });
    d.body.addEventListener('focusout', async e => {
      if (e.target.id !== 'au-cname') return;
      const v = e.target.value.trim().slice(0, 120); if (v === (u.companyName || '')) return;
      try { await setUser(u.uid, { companyName: v }); u.companyName = v; after(T('Saved', 'اتحفظ'), 'type', 'company: ' + v); } catch (x) { toast(errMsg(x), { kind: 'err' }); }
    });
    d.body.addEventListener('input', e => {
      if (!e.target.dataset.j) return;
      const i = +e.target.closest('[data-i]').dataset.i; jobsData.jobs[i][e.target.dataset.j] = e.target.value; jobsData.jobs[i]._edited = true; dirty = true;
    });
    d.body.addEventListener('click', async e => {
      const b = e.target.closest('[data-u], [data-jdel]'); if (!b) return;
      if (b.dataset.jdel != null) { jobsData.jobs.splice(+b.dataset.jdel, 1); dirty = true; redrawJobs(); return; }
      const k = b.dataset.u;
      try {
        if (k === 'disable') {
          const ok = await confirmIt(T('Disable this account?', 'توقف الحساب ده؟'), T('They’ll be signed out on every device and can’t sync until you enable it again. Their data stays.', 'هيخرج من كل أجهزته ومش هيقدر يزامن لحد ما تشغّله تاني. بياناته بتفضل.'), T('Disable', 'وقّف'));
          if (!ok) return;
          await setUser(u.uid, { disabled: true }); u.disabled = true; after(T('Account disabled', 'الحساب اتوقف'), 'disable');
        }
        if (k === 'enable') { await setUser(u.uid, { disabled: false }); u.disabled = false; after(T('Account enabled', 'الحساب اشتغل'), 'enable'); }
        if (k === 'reset') { await sync.resetPassword(u.email); toast(T('Password link sent to ', 'اتبعت لينك كلمة السر لـ ') + u.email); audit('reset', u); }
        if (k === 'note') { const notes = $('#au-note', d.body).value.trim().slice(0, 2000); await setUser(u.uid, { notes }); u.notes = notes; after(T('Note saved', 'الملاحظة اتحفظت'), 'note'); }
        if (k === 'edit') { editing = true; dirty = false; jobsData.jobs = jobsData.jobs.map(j => ({ ...j })); redrawJobs(); }
        if (k === 'cancel-edit') { editing = false; await loadJobs(); }
        if (k === 'save-jobs') {
          b.disabled = true;
          const raw = jobsData._raw || { jobs: [], companies: [], internships: [], tasks: [] }, keep = new Set(jobsData.jobs.map(j => String(j.id)));
          const edited = new Map(jobsData.jobs.map(j => [String(j.id), j]));
          const now = Date.now();
          const jobs = (raw.jobs || []).filter(j => j.deleted || keep.has(String(j.id))).map(j => {
            const x = edited.get(String(j.id)); if (!x || !x._edited) return j;
            const out = { ...j, title: x.title, company: x.company, updatedAt: now };
            if ((j.status || 'saved') !== x.status) { out.status = x.status; out.history = [...(j.history || []), { status: x.status, from: j.status || 'saved', at: now }]; }
            return out;
          });
          const removed = (raw.jobs || []).filter(j => !j.deleted).length - jobs.filter(j => !j.deleted).length;
          const value = JSON.stringify({ ...raw, jobs, savedAt: now });
          await writeBlob(u.uid, 'job-hunter:data', value, cur);
          editing = false; dirty = false;
          u.stats = { ...u.stats, jobs: jobs.filter(j => !j.deleted).length };
          after(T('Saved to their account', 'اتحفظ في حسابه'), 'edit-jobs', `${jobs.filter(j => !j.deleted).length} jobs, ${removed} removed`);
          await loadJobs();
        }
        if (k === 'wipe') {
          const ok = await typed(T('Delete all of this user’s data?', 'تمسح كل بيانات المستخدم ده؟'), u.email || 'DELETE');
          if (!ok) return;
          await deleteUserData(u.uid);
          const { F } = await api();
          await setUser(u.uid, { disabled: true, deletedAt: F.serverTimestamp(), stats: {} }); u.disabled = true; u.deletedAt = Date.now(); u.stats = {};
          jobsData = { jobs: [] }; after(T('Data deleted and account disabled', 'البيانات اتمسحت والحساب اتوقف'), 'delete-data');
        }
        if (k === 'remove') {
          const ok = await typed(T('Remove this user completely?', 'تشيل المستخدم ده خالص؟'), u.email || 'DELETE');
          if (!ok) return;
          await deleteUserData(u.uid);
          const { F, db } = await api(); await F.deleteDoc(F.doc(db, 'users', u.uid));
          audit('remove', u); users = users.filter(x => x.uid !== u.uid); toast(T('User removed', 'المستخدم اتشال')); d.close(); drawPanel();
        }
      } catch (x) { b.disabled = false; toast(errMsg(x), { kind: 'err' }); }
    });
    drawD(); loadJobs();
  }

  // ---------- إضافة مستخدم ----------
  function addUser() {
    const sup = sync.isSuperAdmin();
    const m = modal({ title: T('Add a user', 'ضيف مستخدم'), body: html`<form class="auth-form adm-add" novalidate>
      <div class="field"><label for="ad-name">${T('Name', 'الاسم')}</label><input class="input" id="ad-name" autocomplete="off" required></div>
      <div class="field"><label for="ad-email">${T('Email', 'الإيميل')}</label><input class="input" id="ad-email" type="email" dir="ltr" autocomplete="off" required></div>
      <div class="grid-2"><div class="field"><label for="ad-type">${T('Account type', 'نوع الحساب')}</label><select class="input" id="ad-type"><option value="personal">${T('Personal', 'شخصي')}</option><option value="company">${T('Company', 'شركة')}</option></select></div>
        <div class="field"><label for="ad-role">${T('Role', 'الصلاحية')}</label><select class="input" id="ad-role"><option value="user">${T('User', 'مستخدم')}</option>${sup ? html`<option value="admin">${T('Admin', 'مدير')}</option>` : ''}</select></div></div>
      <div class="field" data-cname hidden><label for="ad-company">${T('Company name', 'اسم الشركة')}</label><input class="input" id="ad-company"></div>
      <div class="field"><label for="ad-pass">${T('Password (optional)', 'كلمة السر (اختياري)')}</label><input class="input" id="ad-pass" type="password" dir="ltr" autocomplete="new-password">
        <p class="hint">${T('Leave it empty: they get an email to choose their own password (safest).', 'سيبها فاضية: هيوصله إيميل يختار منه كلمة السر بنفسه (الأأمن).')}</p></div>
      <label class="adm-check"><input type="checkbox" id="ad-mail" checked> <span>${T('Email them a link to set their password', 'ابعتله إيميل فيه لينك يحط كلمة السر')}</span></label>
      <p class="auth-err" role="alert" hidden></p>
      <div class="form-actions"><button type="button" class="btn" data-no>${T('Cancel', 'إلغاء')}</button><button type="submit" class="btn btn-primary">${T('Create the account', 'اعمل الحساب')}</button></div></form>` });
    m.el.classList.add('adm-addm');
    const err = t => { const p = $('.auth-err', m.el); p.textContent = t; p.hidden = !t; };
    $('[data-no]', m.el).onclick = () => m.close();
    $('#ad-type', m.el).onchange = e => { $('[data-cname]', m.el).hidden = e.target.value !== 'company'; };
    $('form', m.el).onsubmit = async e => {
      e.preventDefault(); err('');
      const name = $('#ad-name', m.el).value.trim(), email = $('#ad-email', m.el).value.trim().toLowerCase(), accountType = $('#ad-type', m.el).value;
      const role = $('#ad-role', m.el).value, companyName = $('#ad-company', m.el).value.trim(), pass = $('#ad-pass', m.el).value;
      let mail = $('#ad-mail', m.el).checked;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err(errMsg({ code: 'auth/invalid-email' }));
      if (accountType === 'company' && !companyName) return err(T('Write the company name.', 'اكتب اسم الشركة.'));
      if (pass && (pass.length < 8 || !/\d/.test(pass) || !/[A-Za-z؀-ۿ]/.test(pass))) return err(errMsg({ code: 'auth/weak-password' }));
      if (!pass) mail = true;
      const btns = $$('button, input, select', m.el); btns.forEach(x => { x.disabled = true; });
      let sec = null;
      try {
        sec = await sync.secondaryAuth();
        const password = pass || randomPassword();
        const cred = await sec.A.createUserWithEmailAndPassword(sec.auth, email, password);
        const uid = cred.user.uid;
        if (name) await sec.A.updateProfile(cred.user, { displayName: name }).catch(() => {});
        await sec.done(); sec = null;
        const { F } = await api();
        const prof = { name, email, accountType, role, createdAt: F.serverTimestamp() }; if (accountType === 'company') prof.companyName = companyName.slice(0, 120);
        await setUser(uid, prof);
        if (mail) await sync.resetPassword(email).catch(() => {});
        audit('add-user', { uid, email }, `${role} · ${accountType}`);
        m.close();
        toast(mail ? T('Account created — we emailed them a link.', 'الحساب اتعمل — بعتناله لينك على الإيميل.') : T('Account created.', 'الحساب اتعمل.'));
        await refresh(true);
      } catch (x) { if (sec) await sec.done(); btns.forEach(b => { b.disabled = false; }); err(errMsg(x)); }
    };
    $('#ad-name', m.el).focus();
  }

  // ---------- السجل ----------
  function drawLogs(p) {
    if (logErr) return render(p, html`<div class="adm-err" role="alert">${logErr} <button type="button" class="linkish" data-a="logs-retry">${T('Try again', 'جرّب تاني')}</button></div>`);
    if (!logs) return render(p, html`<div class="loading" aria-busy="true"></div>`);
    const q = st.lq.trim().toLowerCase(), from = st.lfrom ? Date.parse(st.lfrom) : 0;
    const list = logs.filter(l => (st.ltype === 'all' || (st.ltype === 'admin' ? /^admin\./.test(l.type) : l.type === st.ltype))
      && (!q || [l.email, l.targetEmail, l.detail].some(x => String(x || '').toLowerCase().includes(q))) && (!from || l.at >= from));
    const pages = Math.max(1, Math.ceil(list.length / LOG_PAGE)); st.lpage = Math.min(st.lpage, pages - 1);
    const rows = list.slice(st.lpage * LOG_PAGE, st.lpage * LOG_PAGE + LOG_PAGE);
    render(p, html`<div class="adm-bar">
        <label class="adm-search">${icon('search', 16)}<span class="sr">${T('Search the log', 'دوّر في السجل')}</span><input class="input" type="search" data-lf="lq" value="${st.lq}" placeholder="${T('Search by email or details', 'دوّر بالإيميل أو التفاصيل')}"></label>
        <label class="adm-sel"><span class="sr">${T('Event', 'الحدث')}</span><select class="input" data-lf="ltype" aria-label="${T('Event', 'الحدث')}">
          ${[['all', T('All events', 'كل الأحداث')], ['signup', logLabel('signup')], ['login', logLabel('login')], ['logout', logLabel('logout')], ['admin', T('Admin actions', 'إجراءات المدير')]].map(([v, l]) => html`<option value="${v}" ${st.ltype === v ? 'selected' : ''}>${l}</option>`)}</select></label>
        <label class="adm-sel adm-date"><span>${T('From', 'من')}</span><input class="input" type="date" data-lf="lfrom" value="${st.lfrom}"></label>
        ${sync.isSuperAdmin() ? html`<button type="button" class="btn btn-sm btn-danger-ghost" data-a="purge">${T('Clear entries older than 90 days', 'امسح الأقدم من 90 يوم')}</button>` : ''}
      </div>
      <p class="muted small adm-count" data-lcount="${list.length}">${isAr() ? `${num(list.length)} حدث` : `${list.length} events`}</p>
      ${rows.length ? html`<ol class="adm-log">${rows.map(l => html`<li data-type="${l.type}" class="${/^admin\./.test(l.type) ? 'is-admin' : ''}">
          <time class="small muted num" datetime="${new Date(l.at || 0).toISOString()}">${whenT(l.at)}</time>
          <span class="adm-chip lg-${String(l.type).replace(/\W/g, '-')}">${logLabel(l.type)}</span>
          <span class="adm-lwho"><strong dir="ltr">${l.email || l.uid}</strong>${l.targetEmail || l.target ? html` → <span dir="ltr">${l.targetEmail || l.target}</span>` : ''}${l.detail ? html` <span class="muted">· ${l.detail}</span>` : ''}</span>
          ${l.device ? html`<span class="small faint">${l.device}</span>` : ''}</li>`)}</ol>
        <nav class="adm-pager" aria-label="${T('Pages', 'الصفحات')}"><button type="button" class="btn btn-sm" data-lpg="-1" ${st.lpage ? '' : 'disabled'}>${T('Newer', 'الأحدث')}</button><span class="small muted">${isAr() ? `صفحة ${num(st.lpage + 1)} من ${num(pages)}` : `Page ${st.lpage + 1} of ${pages}`}</span>
          ${st.lpage < pages - 1 ? html`<button type="button" class="btn btn-sm" data-lpg="1">${T('Older', 'الأقدم')}</button>` : logs.length >= st.llimit ? html`<button type="button" class="btn btn-sm" data-a="more-logs">${T('Load older', 'حمّل أقدم')}</button>` : html`<span></span>`}</nav>`
      : html`<div class="empty adm-none"><p>${logs.length ? T('No events match.', 'مفيش أحداث بالفلاتر دي.') : T('No events yet.', 'لسه مفيش أحداث.')}</p></div>`}`);
  }

  function csv() {
    const head = ['name', 'email', 'account_type', 'company', 'role', 'status', 'joined', 'last_seen', 'jobs', 'applied', 'interviews', 'offers', 'companies', 'internships', 'study_minutes'];
    const q = v => { const s = String(v ?? ''); return /[",\n]/.test(s) || /^[=+\-@]/.test(s) ? '"' + (/^[=+\-@]/.test(s) ? "'" : '') + s.replace(/"/g, '""') + '"' : s; };
    const iso = t => t ? new Date(t).toISOString().slice(0, 10) : '';
    const rows = filtered().map(u => [u.name, u.email, u.accountType || '', u.companyName || '', roleOf(u), statusOf(u), iso(u.createdAt), iso(u.lastSeen), ...['jobs', 'applied', 'interviews', 'offers', 'companies', 'internships', 'learnMinutes'].map(k => +u.stats[k] || 0)]);
    download('job-hunter-users-' + new Date().toISOString().slice(0, 10) + '.csv', '﻿' + [head, ...rows].map(r => r.map(q).join(',')).join('\n'), 'text/csv');
    audit('export', null, rows.length + ' users');
    toast(isAr() ? `اتنزّل ${num(rows.length)} مستخدم` : `Exported ${rows.length} users`);
  }

  // ---------- الأحداث ----------
  const onInput = debounce(e => {
    const f = e.target.dataset.f, lf = e.target.dataset.lf;
    if (f === 'q') { st.q = e.target.value; st.page = 0; drawKeep(e.target); }
    if (lf === 'lq') { st.lq = e.target.value; st.lpage = 0; drawKeep(e.target); }
  }, 150);
  function drawKeep(input) {   // نرسم من غير ما الكتابة تقف
    const sel = input.dataset.f ? `[data-f="${input.dataset.f}"]` : `[data-lf="${input.dataset.lf}"]`, pos = input.selectionStart;
    drawPanel(); const n = $(sel, el); if (n) { n.focus(); try { n.setSelectionRange(pos, pos); } catch (_) {} }
  }
  el.addEventListener('input', e => { if (e.target.dataset.f === 'q' || e.target.dataset.lf === 'lq') onInput(e); });
  el.addEventListener('change', e => {
    const f = e.target.dataset.f, lf = e.target.dataset.lf;
    if (f && f !== 'q') { st[f] = e.target.value; st.page = 0; drawPanel(); }
    if (lf && lf !== 'lq') { st[lf] = e.target.value; st.lpage = 0; drawPanel(); }
  });
  el.addEventListener('click', async e => {
    const t = e.target.closest('[data-tab]');
    if (t) { tab = t.dataset.tab; history.replaceState(null, '', '#/admin' + (tab === 'dash' ? '' : '/' + tab)); draw(); if (tab === 'logs' && !logs) refreshLogs(); const n = $(`[data-tab="${tab}"]`, el); n && n.focus(); return; }
    const o = e.target.closest('[data-open]'); if (o) return openUser(o.dataset.open);
    const row = e.target.closest('tr[data-uid]'); if (row && !e.target.closest('button, a, input, select')) return openUser(row.dataset.uid);
    const c = e.target.closest('[data-card]');
    if (c) { const k = c.dataset.card; Object.assign(st, { type: 'all', role: 'all', status: 'all', q: '', page: 0 }); if (k === 'personal' || k === 'company') st.type = k; if (k === 'admins') st.role = 'admin'; if (k === 'disabled') st.status = 'disabled'; if (k === 'new') st.sort = 'created'; if (k === 'active') st.sort = 'seen'; tab = 'users'; history.replaceState(null, '', '#/admin/users'); draw(); return; }
    const pg = e.target.closest('[data-pg]'); if (pg) { st.page += +pg.dataset.pg; drawPanel(); return; }
    const lpg = e.target.closest('[data-lpg]'); if (lpg) { st.lpage += +lpg.dataset.lpg; drawPanel(); return; }
    const a = e.target.closest('[data-a]'); if (!a) return;
    const k = a.dataset.a;
    if (k === 'refresh') refresh();
    if (k === 'add') addUser();
    if (k === 'csv') { if (users) csv(); }
    if (k === 'logs-retry') refreshLogs();
    if (k === 'more-logs') { st.llimit += LOG_BATCH; st.lpage++; refreshLogs(); }
    if (k === 'purge') {
      const ok = await confirmIt(T('Clear old log entries?', 'تمسح السجل القديم؟'), T('Entries older than 90 days will be deleted for good.', 'الأحداث الأقدم من 90 يوم هتتمسح نهائي.'), T('Clear', 'امسح'));
      if (!ok) return;
      try {
        const { F, db } = await api(), old = (logs || []).filter(l => l.at && Date.now() - l.at > 90 * DAY);
        let b = F.writeBatch(db), n = 0; for (const l of old) { b.delete(F.doc(db, 'logs', l.id)); if (++n % 400 === 0) { await b.commit(); b = F.writeBatch(db); } } await b.commit();
        audit('purge-logs', null, old.length + ' entries'); toast(isAr() ? `اتمسح ${num(old.length)}` : `Cleared ${old.length}`); refreshLogs();
      } catch (x) { toast(errMsg(x), { kind: 'err' }); }
    }
  });

  const off = store.on('sync', () => {
    const g = gate();
    if (g !== gateKey) { draw(); if (g === 'ok' && !users) refresh(true); }
  });
  draw();
  if (gate() === 'ok') refresh(true);
  return () => { alive = false; off && off(); };
}

function randomPassword() {
  const a = new Uint8Array(18); crypto.getRandomValues(a);
  return 'Jh' + [...a].map(b => 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 55]).join('') + '7';
}
function confirmIt(title, text, okLabel) {
  return new Promise(res => {
    let ok = false;
    const m = modal({ title, label: title, onClose: () => res(ok), body: html`<p class="muted">${text}</p><div class="confirm-actions"><button type="button" class="btn" data-no>${T('Cancel', 'إلغاء')}</button><button type="button" class="btn btn-danger" data-yes>${okLabel}</button></div>` });
    m.el.classList.add('confirm');
    $('[data-yes]', m.el).onclick = () => { ok = true; m.close(); }; $('[data-no]', m.el).onclick = () => m.close();
  });
}
function typed(title, word) {
  return new Promise(res => {
    let ok = false;
    const m = modal({ title, label: title, onClose: () => res(ok), body: html`<p class="muted small">${T('This can’t be undone. Type', 'ده مالوش رجوع. اكتب')} <strong dir="ltr">${word}</strong> ${T('to confirm.', 'علشان تأكد.')}</p>
      <input class="input" data-word dir="ltr" aria-label="${word}"><div class="confirm-actions"><button type="button" class="btn" data-no>${T('Cancel', 'إلغاء')}</button><button type="button" class="btn btn-danger" data-yes disabled>${T('Delete', 'امسح')}</button></div>` });
    m.el.classList.add('adm-typed');
    const i = $('[data-word]', m.el), y = $('[data-yes]', m.el);
    i.addEventListener('input', () => { y.disabled = i.value.trim().toLowerCase() !== String(word).toLowerCase(); });
    y.onclick = () => { ok = true; m.close(); }; $('[data-no]', m.el).onclick = () => m.close();
    i.focus();
  });
}
