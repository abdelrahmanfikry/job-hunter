// account.js — واجهة الحساب والمزامنة: زرار الدخول في الهيدر، قايمة الحساب، نافذة الدخول/التسجيل،
// أسئلة الدمج والخروج، وقسم «الحساب والمزامنة» في الإعدادات.
import * as store from '../store.js';
import * as sync from '../sync.js';
import { T, isAr, fmtDate, fmtTime } from '../i18n.js';
import { html, render, icon, $, $$, toast, modal, confirmBox, initials, esc } from '../ui.js';

// ---------- رسايل أخطاء Firebase بلغة المستخدم ----------
const ERR = {
  'auth/invalid-email': ['That email address doesn’t look right.', 'الإيميل ده شكله مش صحيح.'],
  'auth/missing-email': ['Enter your email first.', 'اكتب الإيميل الأول.'],
  'auth/user-not-found': ['No account uses this email. Create one instead.', 'مفيش حساب بالإيميل ده. اعمل حساب جديد.'],
  'auth/wrong-password': ['Wrong password. Try again or reset it.', 'كلمة السر غلط. جرّب تاني أو غيّرها.'],
  'auth/invalid-credential': ['Email or password is wrong.', 'الإيميل أو كلمة السر غلط.'],
  'auth/invalid-login-credentials': ['Email or password is wrong.', 'الإيميل أو كلمة السر غلط.'],
  'auth/email-already-in-use': ['This email already has an account. Sign in instead.', 'الإيميل ده عليه حساب بالفعل. ادخل بيه.'],
  'auth/weak-password': ['Use at least 8 characters with a letter and a number.', 'استخدم 8 حروف على الأقل فيهم حرف ورقم.'],
  'auth/too-many-requests': ['Too many tries. Wait a few minutes and try again.', 'محاولات كتير. استنى كام دقيقة وجرّب تاني.'],
  'auth/network-request-failed': ['No connection. Check the internet and try again.', 'مفيش نت. اتأكد من الاتصال وجرّب تاني.'],
  'auth/popup-closed-by-user': ['The Google window was closed before finishing.', 'شباك جوجل اتقفل قبل ما يخلص.'],
  'auth/cancelled-popup-request': ['The Google window was closed before finishing.', 'شباك جوجل اتقفل قبل ما يخلص.'],
  'auth/popup-blocked': ['The browser blocked the Google window. Allow pop-ups and try again.', 'المتصفح منع شباك جوجل. اسمح بالنوافذ المنبثقة وجرّب تاني.'],
  'auth/requires-recent-login': ['For your safety, sign in again first.', 'علشان أمانك، ادخل تاني الأول.'],
  'auth/user-disabled': ['This account is disabled.', 'الحساب ده متوقف.'],
  'auth/operation-not-allowed': ['This sign-in method isn’t turned on yet.', 'طريقة الدخول دي لسه متفعّلتش.'],
  'auth/unauthorized-domain': ['This site isn’t allowed to sign in yet.', 'الموقع ده لسه مش مسموحله بتسجيل الدخول.'],
  'auth/account-exists-with-different-credential': ['This email signs in another way. Use email and password.', 'الإيميل ده بيدخل بطريقة تانية. ادخل بالإيميل وكلمة السر.'],
};
export function errText(e) {
  const c = e && (e.code || e.message || e);
  const m = ERR[c]; if (m) return T(m[0], m[1]);
  return T('Something went wrong. Try again.', 'حصلت مشكلة. جرّب تاني.') + (c ? ` (${c})` : '');
}
export function passwordProblem(p) {
  if (String(p).length < 8) return T('At least 8 characters.', '8 حروف على الأقل.');
  if (!/[A-Za-z؀-ۿ]/.test(p) || !/\d/.test(p)) return T('Use a letter and a number.', 'لازم حرف ورقم.');
  return '';
}

// ---------- حالة المزامنة كنص ----------
const STATUS = {
  off: ['Sync isn’t set up yet', 'المزامنة لسه متجهزتش'], signedout: ['Not signed in', 'مش داخل'], syncing: ['Syncing…', 'بيزامن…'],
  synced: ['Synced', 'متزامن'], offline: ['Offline — changes will sync later', 'مفيش نت — هيتزامن بعدين'], error: ['Sync problem', 'مشكلة في المزامنة'],
  disabled: ['Account disabled', 'الحساب متوقف'],
};
export const statusText = s => T(...(STATUS[s] || STATUS.off));
function lastText(t) { if (!t) return T('Not synced yet', 'لسه ماتزامنش'); return T('Last synced ', 'آخر مزامنة ') + fmtDate(new Date(t), { day: 'numeric', month: 'short' }) + ' · ' + fmtTime(new Date(t)); }

// ---------- الهيدر ----------
let slot = null;
export function mountTopbar(el) {
  slot = el; if (!slot) return;
  drawTop();
  if (!mountTopbar._on) { mountTopbar._on = true; store.on('sync', () => drawTop()); }
}
function drawTop() {
  if (!slot || !slot.isConnected) return;
  const s = sync.getState();
  if (s.status === 'off') { render(slot, ''); return; }
  if (!s.user) { render(slot, html`<button type="button" class="btn btn-sm acc-signin" data-acc="signin">${icon('people', 15)}<span>${T('Sign in', 'ادخل')}</span></button>`); bind(); return; }
  const who = s.user.name || s.user.email;
  render(slot, html`<button type="button" class="acc-btn" data-acc="menu" aria-haspopup="dialog" aria-label="${T('Account: ', 'الحساب: ') + who + ' — ' + statusText(s.status)}">
      <span class="acc-av" aria-hidden="true">${initials(who)}</span><span class="acc-dot st-${s.status}" aria-hidden="true"></span>
      <span class="acc-st" role="status" aria-live="polite">${statusText(s.status)}</span></button>`);
  bind();
}
function bind() { const b = slot && $('[data-acc]', slot); if (b) b.onclick = () => b.dataset.acc === 'signin' ? openAuth('in') : accountMenu(); }

export function accountMenu() {
  const s = sync.getState(), u = s.user; if (!u) return openAuth('in');
  const m = modal({ title: T('Your account', 'حسابك'), body: html`<div class="acc-menu">
      <div class="acc-who"><span class="acc-av lg">${initials(u.name || u.email)}</span><div><strong>${u.name || T('No name yet', 'من غير اسم')}</strong><p class="muted small">${u.email}</p></div></div>
      <p class="acc-line"><span class="acc-dot st-${s.status}"></span>${statusText(s.status)} · <span class="muted small">${lastText(s.lastSync)}</span></p>
      ${u.provider === 'password' && !u.verified ? html`<p class="acc-note small">${T('Confirm your email — we sent you a link.', 'أكّد الإيميل — بعتنالك لينك.')} <button type="button" class="linkish" data-m="verify">${T('Send again', 'ابعته تاني')}</button></p>` : ''}
      ${s.admin ? html`<a class="btn acc-admin" href="#/admin" data-m="admin">${icon('shield', 15)}${s.superAdmin ? T('Admin panel · owner', 'لوحة المدير · المالك') : T('Admin panel', 'لوحة المدير')}</a>` : ''}
      <div class="acc-actions">
        <button type="button" class="btn" data-m="now">${icon('undo', 15)}${T('Sync now', 'زامن دلوقتي')}</button>
        <a class="btn" href="#/settings" data-m="settings">${icon('settings', 15)}${T('Account settings', 'إعدادات الحساب')}</a>
        <button type="button" class="btn btn-ghost" data-m="out">${T('Sign out', 'اخرج')}</button></div></div>` });
  m.el.classList.add('acc-pop');
  m.el.addEventListener('click', async e => {
    const a = e.target.closest('[data-m]'); if (!a) return;
    if (a.dataset.m === 'now') { await sync.syncNow().catch(() => {}); toast(statusText(sync.getState().status)); m.close(); }
    if (a.dataset.m === 'admin') m.close();
    if (a.dataset.m === 'settings') { m.close(); setTimeout(() => { const x = document.getElementById('st-account'); x && x.scrollIntoView(); }, 300); }
    if (a.dataset.m === 'verify') { await sync.resendVerification().catch(() => {}); toast(T('Sent — check your inbox.', 'اتبعت — بُص على الإيميل.')); }
    if (a.dataset.m === 'out') { m.close(); askSignOut(); }
  });
}

// ---------- الدخول / إنشاء حساب ----------
export function openAuth(mode = 'in') {
  if (!sync.configured()) { toast(T('Sync isn’t set up yet — your data stays on this device.', 'المزامنة لسه متجهزتش — بياناتك على الجهاز ده.')); return null; }
  const m = modal({ title: '', label: T('Sign in', 'الدخول') });
  m.el.classList.add('auth');
  const draw = () => {
    m.setTitle(mode === 'up' ? T('Create your account', 'اعمل حساب') : mode === 'reset' ? T('Reset your password', 'غيّر كلمة السر') : T('Sign in to sync', 'ادخل علشان تزامن'));
    render(m.body, html`<div class="auth-box">
      <p class="muted small auth-lead">${mode === 'reset' ? T('We’ll email you a link to choose a new password.', 'هنبعتلك لينك على الإيميل تختار منه كلمة سر جديدة.')
        : T('Your jobs, study plan and settings on every device — phone and computer.', 'وظايفك وخطة مذاكرتك وإعداداتك على كل أجهزتك — الموبايل والكمبيوتر.')}</p>
      ${mode !== 'reset' ? html`<button type="button" class="btn auth-google" data-a="google"><span class="g-mark" aria-hidden="true">G</span>${T('Continue with Google', 'كمّل بحساب جوجل')}</button>
        <p class="auth-or"><span>${T('or with email', 'أو بالإيميل')}</span></p>` : ''}
      <form class="auth-form" novalidate>
        ${mode === 'up' ? html`<div class="field"><label for="au-name">${T('Your name', 'اسمك')}</label><input class="input" id="au-name" autocomplete="name" value="${store.pref('myName', '')}"></div>
          <fieldset class="field au-type"><legend>${T('Account type', 'نوع الحساب')}</legend>
            <div class="au-types"><label><input type="radio" name="au-type" value="personal" checked><span><strong>${T('Personal', 'شخصي')}</strong><small>${T('I’m looking for a job', 'بدوّر على شغل لنفسي')}</small></span></label>
            <label><input type="radio" name="au-type" value="company"><span><strong>${T('Company', 'شركة')}</strong><small>${T('We hire or track candidates', 'بنوظّف أو بنتابع مرشحين')}</small></span></label></div></fieldset>
          <div class="field" data-company hidden><label for="au-company">${T('Company name', 'اسم الشركة')}</label><input class="input" id="au-company" autocomplete="organization"></div>` : ''}
        <div class="field"><label for="au-email">${T('Email', 'الإيميل')}</label><input class="input" id="au-email" type="email" autocomplete="email" dir="ltr" required autofocus></div>
        ${mode !== 'reset' ? html`<div class="field"><label for="au-pass">${T('Password', 'كلمة السر')}</label>
          <div class="pass-wrap"><input class="input" id="au-pass" type="password" dir="ltr" autocomplete="${mode === 'up' ? 'new-password' : 'current-password'}" required>
          <button type="button" class="icon-btn" data-a="peek" aria-label="${T('Show password', 'اظهر كلمة السر')}" aria-pressed="false">${icon('search', 15)}</button></div>
          ${mode === 'up' ? html`<p class="hint">${T('At least 8 characters, with a letter and a number.', '8 حروف على الأقل، فيهم حرف ورقم.')}</p>` : ''}</div>` : ''}
        <p class="auth-err" role="alert" hidden></p>
        <button type="submit" class="btn btn-primary auth-go">${mode === 'up' ? T('Create account', 'اعمل الحساب') : mode === 'reset' ? T('Send the link', 'ابعت اللينك') : T('Sign in', 'ادخل')}</button>
      </form>
      <div class="auth-alt small">
        ${mode === 'in' ? html`<button type="button" class="linkish" data-a="reset">${T('Forgot your password?', 'نسيت كلمة السر؟')}</button>
          <span>${T('New here?', 'أول مرة؟')} <button type="button" class="linkish" data-a="up">${T('Create an account', 'اعمل حساب')}</button></span>`
        : html`<span>${T('Already have an account?', 'عندك حساب؟')} <button type="button" class="linkish" data-a="in">${T('Sign in', 'ادخل')}</button></span>`}
      </div>
      <p class="faint small auth-foot">${T('Without an account everything still works on this device.', 'من غير حساب كل حاجة بتشتغل عادي على الجهاز ده.')}</p></div>`);
    const f = $('#au-email', m.body); f && f.focus();
  };
  const err = msg => { const p = $('.auth-err', m.body); p.textContent = msg; p.hidden = !msg; };
  const busy = on => { $$('button, input', m.body).forEach(x => { x.disabled = on; }); };
  m.body.addEventListener('change', e => { if (e.target.name === 'au-type') { const c = $('[data-company]', m.body); if (c) c.hidden = e.target.value !== 'company'; } });
  m.body.addEventListener('click', async e => {
    const a = e.target.closest('[data-a]'); if (!a) return;
    if (a.dataset.a === 'peek') { const i = $('#au-pass', m.body); const show = i.type === 'password'; i.type = show ? 'text' : 'password'; a.setAttribute('aria-pressed', String(show)); return; }
    if (a.dataset.a === 'google') { busy(true); try { await sync.signInGoogle(); done(); } catch (x) { busy(false); err(errText(x)); } return; }
    mode = a.dataset.a; draw();
  });
  m.body.addEventListener('submit', async e => {
    e.preventDefault(); err('');
    const email = $('#au-email', m.body).value.trim(), pass = ($('#au-pass', m.body) || {}).value || '', name = (($('#au-name', m.body) || {}).value || '').trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return err(errText({ code: 'auth/invalid-email' }));
    if (mode === 'up') { const pp = passwordProblem(pass); if (pp) return err(pp); }
    if (mode === 'in' && !pass) return err(T('Enter your password.', 'اكتب كلمة السر.'));
    busy(true);
    try {
      if (mode === 'reset') { await sync.resetPassword(email); busy(false); toast(T('Check your email for the link.', 'بُص على الإيميل، اللينك وصلك.')); mode = 'in'; draw(); return; }
      if (mode === 'up') {
        const accountType = (($('input[name="au-type"]:checked', m.body) || {}).value) || 'personal', companyName = (($('#au-company', m.body) || {}).value || '').trim();
        if (accountType === 'company' && !companyName) { busy(false); return err(T('Write the company name.', 'اكتب اسم الشركة.')); }
        await sync.signUp({ name, email, password: pass, accountType, companyName }); if (name && !store.pref('myName', '')) store.setPref('myName', name); }
      else await sync.signIn({ email, password: pass });
      done();
    } catch (x) { busy(false); err(errText(x)); }
  });
  function done() { m.close(); toast(T('Signed in — syncing your data.', 'دخلت — بنزامن بياناتك.')); }
  draw();
  return m;
}

// ---------- أسئلة ----------
function choose(title, lead, options) {
  return new Promise(res => {
    let picked = null;
    const m = modal({ title, label: title, onClose: () => res(picked || options[options.length - 1].id),
      body: html`<p class="muted acc-lead">${lead}</p><div class="acc-choices">${options.map(o => html`<button type="button" class="acc-choice ${o.primary ? 'primary' : ''}" data-c="${o.id}"><strong>${o.title}</strong><span>${o.hint}</span></button>`)}</div>` });
    m.el.classList.add('acc-ask');
    m.el.addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (b) { picked = b.dataset.c; m.close(); } });
  });
}
sync.onNotice(kind => {
  if (kind !== 'disabled') return;
  const m = modal({ title: T('Your account is disabled', 'حسابك متوقف'), body: html`<p class="muted">${T('An admin turned off this account, so you were signed out and sync stopped. Your data on this device is still here. Contact the site admin if this is a mistake.', 'المدير وقّف الحساب ده، فخرجت والمزامنة وقفت. بياناتك على الجهاز ده لسه موجودة. كلّم مدير الموقع لو ده غلط.')}</p>
    <div class="confirm-actions"><button type="button" class="btn btn-primary" data-ok>${T('OK', 'تمام')}</button></div>` });
  m.el.classList.add('acc-off'); $('[data-ok]', m.el).onclick = () => m.close();
  if (location.hash.startsWith('#/admin')) location.hash = '#/home';
});
function askType() {
  return new Promise(res => {
    let out = null;
    const m = modal({ title: T('One quick question', 'سؤال سريع'), label: T('Account type', 'نوع الحساب'), onClose: () => res(out), body: html`<p class="muted acc-lead">${T('Is this a personal account or a company account?', 'الحساب ده شخصي ولا لشركة؟')}</p>
      <div class="acc-choices"><button type="button" class="acc-choice primary" data-t="personal"><strong>${T('Personal', 'شخصي')}</strong><span>${T('I’m looking for a job', 'بدوّر على شغل لنفسي')}</span></button>
      <button type="button" class="acc-choice" data-t="company"><strong>${T('Company', 'شركة')}</strong><span>${T('We hire or track candidates', 'بنوظّف أو بنتابع مرشحين')}</span></button></div>
      <div class="field" data-company hidden><label for="at-company">${T('Company name', 'اسم الشركة')}</label><input class="input" id="at-company" autocomplete="organization"><button type="button" class="btn btn-primary" data-save>${T('Save', 'احفظ')}</button></div>` });
    m.el.classList.add('acc-ask', 'acc-type');
    m.el.addEventListener('click', e => {
      const b = e.target.closest('[data-t]');
      if (b && b.dataset.t === 'personal') { out = { type: 'personal' }; m.close(); }
      if (b && b.dataset.t === 'company') { $('[data-company]', m.el).hidden = false; $('#at-company', m.el).focus(); }
      if (e.target.closest('[data-save]')) { out = { type: 'company', company: $('#at-company', m.el).value.trim() }; m.close(); }
    });
  });
}
sync.onAsk(kind => kind === 'accountType' ? askType() : kind === 'merge' ? choose(T('You have data here and in your account', 'عندك بيانات هنا وفي حسابك'),
  T('Choose what to keep. Nothing is deleted until you pick.', 'اختار تعمل إيه. مفيش حاجة هتتمسح لحد ما تختار.'), [
    { id: 'merge', primary: true, title: T('Merge both', 'ادمج الاتنين'), hint: T('Jobs from both, the newest edit wins.', 'وظايف الاتنين مع بعض، والتعديل الأحدث يكسب.') },
    { id: 'keep', title: T('Keep this device’s data', 'خلّي بيانات الجهاز ده'), hint: T('Replaces what’s in your account.', 'هتحل محل اللي في حسابك.') },
    { id: 'cloud', title: T('Use my account’s data', 'استخدم بيانات حسابي'), hint: T('Replaces what’s on this device.', 'هتحل محل اللي على الجهاز ده.') },
  ]) : Promise.resolve('merge'));

export async function askSignOut() {
  const c = await choose(T('Sign out', 'الخروج'), T('Your data is safe in your account. What should stay on this device?', 'بياناتك محفوظة في حسابك. نسيب إيه على الجهاز ده؟'), [
    { id: 'keep', primary: true, title: T('Keep a copy here', 'سيب نسخة هنا'), hint: T('Keep working offline on this device.', 'تفضل تشتغل عليها هنا من غير حساب.') },
    { id: 'clear', title: T('Remove my data from this device', 'امسح بياناتي من الجهاز ده'), hint: T('Good for a shared computer.', 'مناسب لو الجهاز مش بتاعك.') },
    { id: 'cancel', title: T('Stay signed in', 'خليني داخل'), hint: '' },
  ]);
  if (c === 'cancel') return;
  await sync.signOut(c === 'keep');
  toast(T('Signed out', 'خرجت'));
  if (c === 'clear') location.reload();
}

// ---------- قسم الإعدادات ----------
export function mountSettings(box) {
  const draw = async () => {
    if (!box.isConnected) return;
    const s = sync.getState();
    if (s.status === 'off') {
      render(box, html`<p class="st-note">${icon('pin', 16)}<span>${T('Sync isn’t set up yet. Everything is saved on this device; download a backup to move it.', 'المزامنة لسه متجهزتش. كل حاجة محفوظة على الجهاز ده، ونزّل نسخة احتياطية لو عاوز تنقلها.')}</span></p>`);
      return;
    }
    if (!s.user) {
      render(box, html`<p class="muted small">${T('Sign in to keep your jobs, study plan and settings in sync on your phone and computer. Without an account, everything stays on this device.', 'ادخل علشان وظايفك وخطة مذاكرتك وإعداداتك تبقى واحدة على الموبايل والكمبيوتر. من غير حساب، كل حاجة بتفضل على الجهاز ده.')}</p>
        <div class="st-actions"><button type="button" class="btn btn-primary" data-s="in">${T('Sign in', 'ادخل')}</button><button type="button" class="btn" data-s="up">${T('Create an account', 'اعمل حساب')}</button></div>`);
      return;
    }
    const u = s.user;
    render(box, html`<div class="acc-who"><span class="acc-av lg">${initials(u.name || u.email)}</span><div><strong>${u.name || u.email}</strong><p class="muted small" dir="ltr">${u.email}</p></div>
        <span class="acc-pill st-${s.status}" role="status"><span class="acc-dot st-${s.status}"></span>${statusText(s.status)}</span></div>
      <p class="small muted" data-last>${lastText(s.lastSync)}</p>
      <div class="st-actions"><button type="button" class="btn" data-s="now">${T('Sync now', 'زامن دلوقتي')}</button><button type="button" class="btn btn-ghost" data-s="out">${T('Sign out', 'اخرج')}</button></div>
      <h3 class="st-h3">${T('Devices', 'الأجهزة')}</h3><ul class="acc-devs" data-devs><li class="muted small">…</li></ul>
      <div class="st-danger"><div><strong>${T('Delete my cloud data', 'امسح بياناتي من السحابة')}</strong><p class="hint">${T('Removes everything synced to your account. This device keeps its copy.', 'بيمسح كل اللي اتزامن على حسابك. الجهاز ده بيفضل محتفظ بنسخته.')}</p></div>
        <button type="button" class="btn btn-danger-ghost" data-s="wipe">${T('Delete cloud data', 'امسح بيانات السحابة')}</button></div>
      <div class="st-danger"><div><strong>${T('Delete my account', 'امسح حسابي')}</strong><p class="hint">${T('Deletes the account and its cloud data. You’ll confirm your identity first.', 'بيمسح الحساب وبياناته على السحابة. هتأكد إنه إنت الأول.')}</p></div>
        <button type="button" class="btn btn-danger-ghost" data-s="del">${T('Delete account', 'امسح الحساب')}</button></div>`);
    try {
      const list = await sync.devices(), ul = $('[data-devs]', box); if (!ul) return;
      render(ul, list.length ? list.map(d => html`<li><strong>${d.name}</strong>${d.me ? html` <span class="tag">${T('This device', 'الجهاز ده')}</span>` : ''}<span class="muted small"> · ${d.lastSeen ? fmtDate(new Date(d.lastSeen), { day: 'numeric', month: 'short' }) : '—'}</span></li>`) : html`<li class="muted small">—</li>`);
    } catch (_) {}
  };
  box.addEventListener('click', async e => {
    const b = e.target.closest('[data-s]'); if (!b) return;
    const a = b.dataset.s;
    if (a === 'in' || a === 'up') openAuth(a);
    if (a === 'now') { await sync.syncNow().catch(() => {}); draw(); }
    if (a === 'out') askSignOut();
    if (a === 'wipe') {
      const word = T('DELETE', 'امسح');
      const ok = await typedConfirm(T('Delete your cloud data?', 'تمسح بياناتك من السحابة؟'), word);
      if (!ok) return;
      try { await sync.deleteCloudData(); toast(T('Cloud data deleted', 'اتمسحت بيانات السحابة')); draw(); } catch (x) { toast(errText(x), { kind: 'err' }); }
    }
    if (a === 'del') {
      const pass = await reauthBox(); if (pass === null) return;
      try { await sync.deleteAccount(pass); toast(T('Account deleted', 'الحساب اتمسح')); draw(); } catch (x) { toast(errText(x), { kind: 'err' }); }
    }
  });
  const off = store.on('sync', draw);
  draw();
  return off;
}
function typedConfirm(title, word) {
  return new Promise(res => {
    let ok = false;
    const m = modal({ title, label: title, onClose: () => res(ok), body: html`<p class="muted small">${T(`Type “${word}” to confirm.`, `اكتب «${word}» علشان تأكد.`)}</p>
      <input class="input" data-word aria-label="${word}"><div class="confirm-actions"><button type="button" class="btn" data-no>${T('Cancel', 'إلغاء')}</button><button type="button" class="btn btn-danger" data-yes disabled>${T('Delete', 'امسح')}</button></div>` });
    const i = $('[data-word]', m.el), y = $('[data-yes]', m.el);
    i.addEventListener('input', () => { y.disabled = i.value.trim() !== word; });
    y.onclick = () => { ok = true; m.close(); }; $('[data-no]', m.el).onclick = () => m.close();
    i.focus();
  });
}
function reauthBox() {
  const u = sync.getState().user;
  if (!u || u.provider !== 'password') return confirmBox(T('Delete your account? Google will ask you to confirm.', 'تمسح حسابك؟ جوجل هيطلب منك تأكيد.'), { danger: true, ok: T('Delete account', 'امسح الحساب') }).then(x => x ? '' : null);
  return new Promise(res => {
    let val = null;
    const m = modal({ title: T('Confirm it’s you', 'أكّد إنه إنت'), onClose: () => res(val), body: html`<form class="auth-form"><div class="field"><label for="ra-pass">${T('Your password', 'كلمة السر')}</label><input class="input" id="ra-pass" type="password" dir="ltr" autocomplete="current-password" required autofocus></div>
      <div class="confirm-actions"><button type="button" class="btn" data-no>${T('Cancel', 'إلغاء')}</button><button type="submit" class="btn btn-danger">${T('Delete account', 'امسح الحساب')}</button></div></form>` });
    $('[data-no]', m.el).onclick = () => m.close();
    $('form', m.el).onsubmit = e => { e.preventDefault(); val = $('#ra-pass', m.el).value; m.close(); };
  });
}
