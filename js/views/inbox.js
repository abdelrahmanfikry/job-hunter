// inbox.js — «التنبيهات»: مركز تنبيهات محسوب من بياناتك (مقابلات، مواعيد تقديم، متابعات، عروض، هدف الأسبوع، مذاكرة، مواعيدك)
// مقروء/غير مقروء، تأجيل، مسح، إعدادات (الأنواع، المواعيد المسبقة، ساعات الهدوء، ملخص يومي)، تنبيهات المتصفح، وتصدير .ics.
import * as store from '../store.js';
import { T, isAr, num, fmtDate, fmtTime, rel } from '../i18n.js';
import { html, render, icon, raw, toast, logo, modal, download, $, $$ } from '../ui.js';
import * as R from '../reminders.js';

const now = () => (typeof window !== 'undefined' && window.__jhNow) ? +window.__jhNow : Date.now();
const KEY_STATE = 'remState', KEY_SET = 'remSettings';
const readLearn = () => { try { return JSON.parse(localStorage.getItem('job-hunter:learn') || 'null'); } catch (_) { return null; } };
export const getState = () => R.normState(store.pref(KEY_STATE, null));
const setState = s => store.setPref(KEY_STATE, s);
export const getSettings = () => R.settings(store.pref(KEY_SET, null));

export function all(t = now()) {
  return R.compute({ now: t, jobs: store.db.jobs, events: store.events(), prefs: store.prefs(), kit: { followDays: store.kit('followDays', 7) }, learn: readLearn(), raw: store.pref(KEY_SET, null) });
}
export function unreadCount(t = now()) { return R.unread(all(t), getState(), t); }

// ---------- النص لكل تنبيه ----------
const jobOf = r => r.jobId != null ? store.job(r.jobId) : null;
function hoursText(ms) {
  const h = Math.round(ms / 36e5);
  if (ms <= 0) return T('now', 'دلوقتي');
  if (h < 1) { const m = Math.max(1, Math.round(ms / 6e4)); return T(`in ${m} min`, `بعد ${num(m)} دقيقة`); }
  if (h < 24) return T(`in ${h} ${h === 1 ? 'hour' : 'hours'}`, `بعد ${h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : num(h) + ' ساعات'}`);
  return rel(store.daysBetween(new Date(now()), new Date(now() + ms)));
}
export function describe(r, t = now()) {
  const j = jobOf(r) || {};
  const co = j.company || '', ti = j.title || '';
  const days = r.eventAt ? store.daysBetween(new Date(t), new Date(r.eventAt)) : null;
  switch (r.kind) {
    case 'interview': return { title: T(`Interview with ${co} ${hoursText(r.eventAt - t)}`, `مقابلة مع ${co} ${hoursText(r.eventAt - t)}`), sub: `${ti} · ${fmtDate(new Date(r.eventAt), { weekday: 'long', day: 'numeric', month: 'short' })} ${fmtTime(new Date(r.eventAt))}`, icon: 'calendar', act: 'prep' };
    case 'deadline': return { title: T(`Apply to ${ti} at ${co}`, `قدّم على ${ti} في ${co}`), sub: days <= 0 ? T('Last day to apply', 'آخر يوم للتقديم') : T(`Deadline ${rel(days)}`, `آخر ميعاد ${rel(days)}`), icon: 'flag', act: 'open' };
    case 'offer': return { title: T(`Answer ${co}'s offer`, `رد على عرض ${co}`), sub: days <= 0 ? T('Decision due today', 'القرار النهارده') : T(`Decide ${rel(days)}`, `القرار ${rel(days)}`), icon: 'money', act: 'offers' };
    case 'followup': { const d = store.daysBetween(j.lastFollowUp || j.dateApplied, new Date(t)); return { title: T(`Follow up with ${co}`, `تابع مع ${co}`), sub: `${ti} · ${j.lastFollowUp ? T('last follow-up', 'آخر متابعة') : T('applied', 'قدّمت')} ${rel(-(d || 0))}`, icon: 'mail', act: 'follow' }; }
    case 'goal': return { title: T(`${r.data.left} more ${r.data.left === 1 ? 'application' : 'applications'} to hit this week's goal`, `فاضلك ${r.data.left === 1 ? 'تقديم واحد' : r.data.left === 2 ? 'تقديمين' : num(r.data.left) + ' تقديمات'} علشان هدف الأسبوع`), sub: T(`${r.data.sent} of ${r.data.goal} sent`, `${num(r.data.sent)} من ${num(r.data.goal)} اتبعتوا`), icon: 'target', act: 'jobs' };
    case 'study': return { title: T('Study time', 'وقت المذاكرة'), sub: T(`${r.data.minutes} min planned for today`, `${num(r.data.minutes)} دقيقة متخططة النهارده`), icon: 'spark', act: 'learn' };
    case 'event': return { title: r.data.title || T('Event', 'ميعاد'), sub: `${fmtDate(new Date(r.eventAt), { weekday: 'long', day: 'numeric', month: 'short' })} ${fmtTime(new Date(r.eventAt))}`, icon: 'clock', act: r.data.jobId != null ? 'open' : 'calendar' };
  }
  return { title: r.kind, sub: '', icon: 'bell' };
}
const KIND_LABEL = {
  interview: () => T('Interviews', 'المقابلات'), deadline: () => T('Application deadlines', 'مواعيد التقديم'), followup: () => T('Follow-ups', 'المتابعات'),
  offer: () => T('Offer decisions', 'الرد على العروض'), goal: () => T('Weekly goal', 'هدف الأسبوع'), study: () => T('Study time', 'المذاكرة'), event: () => T('Your events', 'مواعيدك'),
};

// ---------- تنبيهات المتصفح (طول ما التطبيق مفتوح) ----------
let timer = 0, tick = 0, started = false;
const canNotify = () => typeof Notification !== 'undefined' && Notification.permission === 'granted';
function notify(title, body, tag) {
  if (!canNotify()) return false;
  try {
    const n = new Notification(title, { body, tag, icon: 'icon.svg', lang: isAr() ? 'ar' : 'en', dir: isAr() ? 'rtl' : 'ltr' });
    n.onclick = () => { try { window.focus(); location.hash = '#/inbox'; } catch (_) {} n.close(); };
    return true;
  } catch (_) { return false; }
}
export function check(t = now()) {
  const list = all(t), st = getState(), S = getSettings();
  let changed = false;
  R.toNotify(list, st, t, store.pref(KEY_SET, null)).forEach(r => {
    const d = describe(r, t);
    if (notify(d.title, d.sub, r.id)) { st.notified[r.id] = t; changed = true; }
  });
  if (R.digestDue(st, t, store.pref(KEY_SET, null))) {
    const vis = R.visible(list, st, t);
    if (vis.length && notify(T('Your job search today', 'شغلك النهارده'), T(`${vis.length} things need you`, `${vis.length} حاجة مستنياك`) + ' — ' + vis.slice(0, 3).map(r => describe(r, t).title).join(' · '), 'digest')) { st.digest = R.iso(t); changed = true; }
    else if (!vis.length) { st.digest = R.iso(t); changed = true; }
  }
  if (changed) setState(st);
  store.emit('reminders', { unread: R.unread(list, st, t) });
  return list;
}
function schedule() {
  clearTimeout(timer);
  const t = now(), next = R.nextWake(all(t), getState(), t);
  const wait = Math.max(1000, Math.min(next ? next - t + 500 : Infinity, 15 * 6e4));
  timer = setTimeout(() => { check(); schedule(); }, wait);
}
// app.js بينادي startReminders() مرة واحدة بعد التحميل
export function startReminders() {
  if (started) return; started = true;
  check(); schedule();
  store.on('change', () => { store.emit('reminders', { unread: unreadCount() }); schedule(); });
  tick = setInterval(() => check(), 60 * 1000);   // الملخص اليومي + أي حاجة اتأخرت
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { check(); schedule(); } });
}

// ---------- الإعدادات ----------
function settingsModal(onDone) {
  const S = getSettings();
  const chk = (name, val, on, label) => html`<label class="ib-chk"><input type="checkbox" name="${name}" value="${val}" ${on ? 'checked' : ''}><span>${label}</span></label>`;
  const m = modal({ title: T('Reminder settings', 'إعدادات التنبيهات'), body: html`<form class="ib-set" onsubmit="return false">
    <fieldset><legend>${T('Remind me about', 'نبّهني بـ')}</legend><div class="ib-kinds">${R.KINDS.map(k => chk('kind', k, S.kinds[k], KIND_LABEL[k]()))}</div></fieldset>
    <fieldset><legend>${T('Before interviews', 'قبل المقابلة بـ')}</legend><div class="ib-row">${[[48, T('2 days', 'يومين')], [24, T('1 day', 'يوم')], [2, T('2 hours', 'ساعتين')], [0.5, T('30 min', 'نص ساعة')]].map(([h, l]) => chk('iv', h, S.ivLeads.includes(h), l))}</div></fieldset>
    <fieldset><legend>${T('Before application deadlines and offer answers', 'قبل آخر ميعاد تقديم والرد على العروض بـ')}</legend><div class="ib-row">${[[7, T('1 week', 'أسبوع')], [3, T('3 days', '٣ أيام')], [1, T('1 day', 'يوم')]].map(([d, l]) => chk('dl', d, S.dlLeads.includes(d), l))}</div></fieldset>
    <div class="grid-2">
      <div class="field"><label for="ib-qf">${T('Quiet from', 'هدوء من')}</label><input class="input" type="time" id="ib-qf" value="${S.quietFrom}"></div>
      <div class="field"><label for="ib-qt">${T('Quiet until', 'لحد')}</label><input class="input" type="time" id="ib-qt" value="${S.quietTo}"></div>
      <div class="field"><label for="ib-mo">${T('Day reminders show at', 'تنبيهات اليوم بتظهر الساعة')}</label><input class="input" type="time" id="ib-mo" value="${S.morningAt}"></div>
      <div class="field"><label for="ib-dg">${T('Daily summary at', 'الملخص اليومي الساعة')}</label>
        <div class="ib-row"><input type="checkbox" id="ib-dgon" ${S.digest ? 'checked' : ''} aria-label="${T('Send a daily summary', 'ابعت ملخص يومي')}"><input class="input" type="time" id="ib-dg" value="${S.digestAt}"></div></div>
    </div>
    <p class="small muted">${T('Device alerts work while Job Hunter is open in a tab (it can be in the background).', 'تنبيهات الجهاز بتشتغل طول ما Job Hunter مفتوح في تاب (حتى لو مش قدامك).')}</p>
    <div class="confirm-actions"><button type="button" class="btn" data-x>${T('Cancel', 'إلغاء')}</button><button type="button" class="btn btn-primary" data-ok>${T('Save', 'احفظ')}</button></div>
  </form>` });
  const f = $('.ib-set', m.el);
  $('[data-x]', m.el).onclick = () => m.close();
  $('[data-ok]', m.el).onclick = () => {
    const pick = n => $$(`input[name="${n}"]:checked`, f).map(x => +x.value);
    const kinds = {}; R.KINDS.forEach(k => { kinds[k] = !!$(`input[name="kind"][value="${k}"]`, f).checked; });
    store.setPref(KEY_SET, { kinds, ivLeads: pick('iv'), dlLeads: pick('dl'), offerLeads: pick('dl'),
      quietFrom: $('#ib-qf', f).value || '', quietTo: $('#ib-qt', f).value || '', morningAt: $('#ib-mo', f).value || '09:00',
      digest: $('#ib-dgon', f).checked, digestAt: $('#ib-dg', f).value || '09:00', eventLead: 60 });
    m.close(); toast(T('Reminder settings saved', 'إعدادات التنبيهات اتحفظت')); onDone && onDone(); schedule();
  };
}

// ---------- الشاشة ----------
export function mount(el, { app }) {
  let tab = store.pref('inboxTab', 'now') === 'soon' ? 'soon' : 'now';
  let menu = null;
  function closeMenu() { if (menu) { menu.remove(); menu = null; } }

  function permCard() {
    if (typeof Notification === 'undefined') return '';
    const p = Notification.permission;
    if (p === 'granted') return '';
    if (p === 'denied') return html`<p class="ib-perm muted small">${icon('bell', 15)}${T('Device alerts are blocked for this site. You can allow them from the browser’s site settings.', 'تنبيهات الجهاز مقفولة للموقع ده. تقدر تفتحها من إعدادات الموقع في المتصفح.')}</p>`;
    return html`<div class="ib-perm card">${icon('bell', 18)}<div><b>${T('Get alerts on this device', 'خلّي التنبيهات توصلك على الجهاز')}</b>
      <span class="muted small">${T('Before interviews, deadlines and follow-ups — while Job Hunter is open.', 'قبل المقابلات ومواعيد التقديم والمتابعات — طول ما Job Hunter مفتوح.')}</span></div>
      <button type="button" class="btn btn-primary btn-sm" data-act="perm">${T('Turn on', 'شغّلها')}</button></div>`;
  }

  function item(r, t, st) {
    const d = describe(r, t), j = jobOf(r), unreadCls = st.read[r.id] ? '' : ' unread';
    const actLabel = { prep: T('Prepare', 'حضّر'), open: T('Open', 'افتح'), offers: T('Compare offers', 'قارن العروض'), follow: T('Follow up', 'تابع'), jobs: T('Find jobs', 'دوّر على وظايف'), learn: T('Start studying', 'ابدأ مذاكرة'), calendar: T('Calendar', 'التقويم') }[d.act];
    return html`<li class="ib-item k-${r.kind}${unreadCls}" data-id="${r.id}">
      <span class="ib-ic">${j && j.company ? logo(j.company, 34) : icon(d.icon, 18)}</span>
      <button type="button" class="ib-main linkish" data-go="${r.id}">
        <span class="ib-t">${st.read[r.id] ? '' : html`<span class="ib-dot" aria-label="${T('Unread', 'مش مقروء')}"></span>`}${d.title}</span>
        <span class="ib-s muted small">${d.sub}</span></button>
      <span class="ib-when faint small">${rel(store.daysBetween(new Date(r.dueAt), new Date(t)) * -1)}</span>
      <div class="ib-acts">
        ${actLabel ? html`<button type="button" class="btn btn-sm" data-do="${r.id}">${actLabel}</button>` : ''}
        <button type="button" class="icon-btn" data-snz="${r.id}" aria-label="${T('Snooze', 'أجّل')}" title="${T('Snooze', 'أجّل')}">${icon('clock', 16)}</button>
        <button type="button" class="icon-btn" data-clr="${r.id}" aria-label="${T('Done — remove', 'خلصت — شيلها')}" title="${T('Done', 'خلصت')}">${icon('check', 16)}</button>
      </div></li>`;
  }

  function soonList(t) {
    const up = R.upcoming(all(t), getState(), t, 30);
    if (!up.length) return html`<div class="empty"><h2>${T('Nothing scheduled in the next 30 days', 'مفيش مواعيد في الـ٣٠ يوم الجايين')}</h2>
      <p>${T('Add an interview date or a deadline to a job and it shows up here.', 'ضيف ميعاد مقابلة أو آخر ميعاد تقديم لأي وظيفة وهتلاقيه هنا.')}</p></div>`;
    const groups = new Map();
    up.forEach(r => { const k = R.iso(r.eventAt); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); });
    return html`<div class="ib-soon">${[...groups].map(([day, rs]) => html`<section class="ib-day"><h3 class="ib-dh">${fmtDate(day, { weekday: 'long', day: 'numeric', month: 'long' })}
        <span class="faint small">${rel(store.daysBetween(new Date(t), store.parse(day)))}</span></h3>
      <ul>${rs.map(r => { const d = describe(r, r.dueAt > t ? r.dueAt : t); return html`<li class="ib-up k-${r.kind}"><span class="ib-k">${icon(d.icon, 16)}</span>
        <button type="button" class="linkish" data-go="${r.id}"><b>${d.title}</b><span class="muted small">${d.sub}</span></button>
        <span class="faint small num">${r.kind === 'interview' || r.kind === 'event' ? fmtTime(new Date(r.eventAt)) : ''}</span></li>`; })}</ul></section>`)}</div>`;
  }

  function paint() {
    closeMenu();
    const t = now(), st = getState(), list = all(t), vis = R.visible(list, st, t);
    const unread = vis.filter(r => !st.read[r.id]).length;
    render(el, html`
      ${permCard()}
      <div class="ib-head">
        <div class="seg ib-seg" role="tablist" aria-label="${T('Reminders', 'التنبيهات')}">
          <button type="button" role="tab" data-tab="now" aria-selected="${tab === 'now'}">${T('Now', 'دلوقتي')} ${unread ? html`<span class="ib-n num">${num(unread)}</span>` : ''}</button>
          <button type="button" role="tab" data-tab="soon" aria-selected="${tab === 'soon'}">${T('Coming up', 'الجاي')}</button></div>
        <div class="ib-tools">
          ${tab === 'now' && unread ? html`<button type="button" class="btn btn-sm btn-ghost" data-act="readall">${icon('check', 15)}${T('Mark all read', 'علّم الكل مقروء')}</button>` : ''}
          <button type="button" class="btn btn-sm" data-act="ics">${icon('download', 15)}${T('Add to calendar (.ics)', 'ضيف للتقويم (.ics)')}</button>
          <button type="button" class="icon-btn" data-act="settings" aria-label="${T('Reminder settings', 'إعدادات التنبيهات')}" title="${T('Reminder settings', 'إعدادات التنبيهات')}">${icon('settings')}</button></div>
      </div>
      ${tab === 'now' ? (vis.length ? html`<ul class="ib-list card" role="list">${vis.map(r => item(r, t, st))}</ul>`
        : html`<div class="empty card"><span class="ib-ok">${icon('check', 22)}</span><h2>${T('You’re all caught up', 'مفيش حاجة مستنياك')}</h2>
            <p>${T('Reminders appear here before interviews, deadlines and follow-ups.', 'التنبيهات بتظهر هنا قبل المقابلات ومواعيد التقديم والمتابعات.')}</p>
            <button type="button" class="btn" data-tab="soon">${T('See what’s coming up', 'شوف الجاي')}</button></div>`) : soonList(t)}`);
  }

  function act(r) {
    const j = jobOf(r), d = describe(r);
    markRead([r.id]);
    switch (d.act) {
      case 'prep': case 'open': case 'follow': if (j) app.openJob(j.id); else if (r.kind === 'event') app.go('calendar'); break;
      case 'offers': app.go('offers'); break;
      case 'jobs': app.go('jobs'); break;
      case 'learn': app.go('learn'); break;
      case 'calendar': app.go('calendar'); break;
    }
  }
  function markRead(ids) { const st = getState(); ids.forEach(id => { st.read[id] = now(); }); setState(st); store.emit('reminders', { unread: unreadCount() }); }
  function snooze(id, ms) { const st = getState(); st.snooze[id] = now() + ms; st.read[id] = now(); setState(st); paint(); schedule(); store.emit('reminders', { unread: unreadCount() });
    toast(T('Snoozed', 'اتأجّلت'), { undo: () => { const s = getState(); delete s.snooze[id]; setState(s); paint(); } }); }
  function clear(id) { const st = getState(); st.cleared[id] = now(); setState(st); paint(); store.emit('reminders', { unread: unreadCount() });
    toast(T('Removed', 'اتشالت'), { undo: () => { const s = getState(); delete s.cleared[id]; setState(s); paint(); } }); }
  function snoozeMenu(btn, id) {
    closeMenu();
    menu = document.createElement('div'); menu.className = 'ib-menu card'; menu.setAttribute('role', 'menu');
    const tomorrow9 = () => { const d = new Date(now()); return R.at(R.iso(d.getTime() + 864e5 + 2 * 36e5), getSettings().morningAt) - now(); };
    const opts = [[T('1 hour', 'ساعة'), 36e5], [T('3 hours', '٣ ساعات'), 3 * 36e5], [T('Tomorrow morning', 'بكرة الصبح'), tomorrow9()], [T('In 3 days', 'بعد ٣ أيام'), 3 * 864e5]];
    render(menu, html`${opts.map(([l, ms], i) => html`<button type="button" role="menuitem" data-ms="${ms}">${l}</button>`)}`);
    document.body.appendChild(menu);
    const r = btn.getBoundingClientRect();
    menu.style.top = Math.min(innerHeight - 190, r.bottom + 4) + 'px';
    menu.style[isAr() ? 'left' : 'right'] = Math.max(8, isAr() ? r.left : innerWidth - r.right) + 'px';
    menu.onclick = e => { const b = e.target.closest('[data-ms]'); if (b) { closeMenu(); snooze(id, +b.dataset.ms); } };
    menu.addEventListener('keydown', e => { if (e.key === 'Escape') { closeMenu(); btn.focus(); } });
    $('button', menu).focus();
  }

  el.addEventListener('click', e => {
    const t = e.target;
    const tb = t.closest('[data-tab]'); if (tb) { tab = tb.dataset.tab; store.setPref('inboxTab', tab); paint(); return; }
    const find = id => all().find(r => r.id === id);
    const go = t.closest('[data-go]'); if (go) { const r = find(go.dataset.go); if (r) act(r); return; }
    const d = t.closest('[data-do]'); if (d) { const r = find(d.dataset.do); if (r) act(r); return; }
    const s = t.closest('[data-snz]'); if (s) { e.stopPropagation(); snoozeMenu(s, s.dataset.snz); return; }
    const c = t.closest('[data-clr]'); if (c) { clear(c.dataset.clr); return; }
    const a = t.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'readall') { markRead(R.visible(all(), getState(), now()).map(r => r.id)); paint(); }
    if (a.dataset.act === 'settings') settingsModal(paint);
    if (a.dataset.act === 'perm') { const p = Notification.requestPermission(); Promise.resolve(p).then(res => { if (res === 'granted') { toast(T('Device alerts are on', 'تنبيهات الجهاز اشتغلت')); check(); } paint(); }); }
    if (a.dataset.act === 'ics') {
      const t0 = now(), up = R.upcoming(all(t0), getState(), t0, 90);
      if (!up.length) { toast(T('Nothing upcoming to export', 'مفيش مواعيد جاية تتصدّر')); return; }
      download('job-hunter-reminders.ics', R.ics(up, { now: t0, title: r => describe(r, r.dueAt > t0 ? r.dueAt : t0).title, desc: r => describe(r, t0).sub }), 'text/calendar');
    }
  });
  const outside = e => { if (menu && !menu.contains(e.target)) closeMenu(); };
  document.addEventListener('mousedown', outside);
  const off = store.on('change', paint);
  const offP = store.on('pref:' + KEY_SET, paint);
  paint();
  // فتح الصفحة = اللي ظاهر بقى «اتشاف» بعد ثانيتين (زي صناديق البريد)
  const seenT = setTimeout(() => { if (tab === 'now') { markRead(R.visible(all(), getState(), now()).map(r => r.id)); } }, 2500);
  return () => { off(); offP(); closeMenu(); clearTimeout(seenT); document.removeEventListener('mousedown', outside); };
}
