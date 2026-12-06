// calendar.js — المواعيد: مقابلات، آخر ميعاد تقديم، متابعات، ومواعيدك الخاصة. أجندة افتراضيًا + شهر.
import * as store from '../store.js';
import { T, isAr, num, fmtDate, fmtTime, rel } from '../i18n.js';
import { html, render, icon, modal, toast, download, $, confirmBox } from '../ui.js';

const KIND = {
  interview: { st: 'interview', label: () => T('Interview', 'مقابلة') },
  deadline: { st: 'saved', label: () => T('Application deadline', 'آخر ميعاد تقديم') },
  follow: { st: 'applied', label: () => T('Follow-up due', 'ميعاد متابعة') },
  decide: { st: 'offer', label: () => T('Offer decision', 'الرد على العرض') },
  event: { st: 'event', label: () => T('Event', 'ميعاد') },
  task: { st: 'task', label: () => T('Task', 'مهمة') },
};

// كل المواعيد من البيانات (من غير ما نخزّن نسخة تانية)
export function items(from, to) {
  const out = [], fd = +store.kit('followDays', 7);
  const push = (kind, date, extra) => { if (!date) return; const d = date instanceof Date ? date : store.parse(date); if (!d || isNaN(d)) return; if (from && d < from) return; if (to && d > to) return; out.push({ kind, date: d, ...extra }); };
  for (const j of store.db.jobs) {
    if (j.archived) continue;
    if (j.interviewAt && j.status !== 'rejected') push('interview', j.interviewAt, { job: j, timed: /T\d/.test(j.interviewAt) });
    if (j.deadline && j.status === 'saved') push('deadline', j.deadline, { job: j });
    if (j.status === 'offer' && j.offer && j.offer.decide) push('decide', j.offer.decide, { job: j });
    if (j.status === 'applied' && fd) {
      const base = store.parse(j.lastFollowUp || j.dateApplied);
      if (base) { const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + fd); push('follow', d < startOfDay(new Date()) ? startOfDay(new Date()) : d, { job: j, overdue: d < startOfDay(new Date()) }); }
    }
  }
  for (const e of store.events()) {
    const at = e.date ? (e.time ? e.date + 'T' + e.time : e.date) : null;
    push('event', at, { ev: e, timed: !!e.time, job: e.jobId != null ? store.job(e.jobId) : null });
  }
  for (const t of (store.db.tasks || [])) {   // المهام اللي ليها ميعاد (المتأخرة بتظهر النهارده)
    if (!t || t.completed || !t.dueDate) continue;
    const d = store.parse(t.dueDate), td = startOfDay(new Date());
    push('task', d && d < td && (!from || from <= td) ? td : t.dueDate, { task: t, overdue: d < td, job: t.jobId != null ? store.job(t.jobId) : null });
  }
  return out.sort((a, b) => a.date - b.date);
}
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());

function title(it) {
  const j = it.job;
  if (it.kind === 'event') return it.ev.title || T('Untitled', 'من غير اسم');
  if (it.kind === 'task') return it.task.title;
  if (it.kind === 'interview') return T(`Interview · ${j.company}`, `مقابلة · ${j.company}`);
  if (it.kind === 'deadline') return T(`Apply to ${j.company}`, `قدّم على ${j.company}`);
  if (it.kind === 'follow') return T(`Follow up with ${j.company}`, `تابع مع ${j.company}`);
  if (it.kind === 'decide') return T(`Answer the ${j.company} offer`, `رد على عرض ${j.company}`);
  return '';
}

function agenda() {
  const today = startOfDay(new Date());
  const list = items(today, null).slice(0, 80);
  if (!list.length) return html`<div class="empty"><h2>${T('Nothing scheduled', 'مفيش مواعيد جاية')}</h2>
    <p>${T('Interview dates and deadlines you add to jobs show up here, with your own events.', 'مواعيد المقابلات وآخر ميعاد للتقديم اللي بتضيفها للوظايف بتظهر هنا، ومعاها مواعيدك.')}</p>
    <button type="button" class="btn btn-primary" data-a="new">${icon('plus', 16)}<span>${T('Add event', 'ضيف ميعاد')}</span></button></div>`;
  const groups = new Map();
  list.forEach(it => { const k = store.iso(it.date); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(it); });
  return html`<ol class="agenda">${[...groups].map(([k, arr]) => {
    const d = store.parse(k), diff = store.daysBetween(today, d);
    const head = diff === 0 ? T('Today', 'النهارده') : diff === 1 ? T('Tomorrow', 'بكرة') : fmtDate(d, { weekday: 'long' });
    return html`<li class="ag-day${diff === 0 ? ' is-today' : ''}" data-day="${k}">
      <div class="ag-date"><b class="num">${fmtDate(d, { day: 'numeric' })}</b><span>${fmtDate(d, { month: 'short' })}</span></div>
      <div class="ag-items"><h3 class="ag-h">${head}${diff > 1 ? html` <span class="muted small">· ${rel(diff)}</span>` : ''}</h3>
      <ul>${arr.map(it => html`<li class="ag-it k-${it.kind}" data-kind="${it.kind}">
        <span class="ag-bar st-${KIND[it.kind].st}"></span>
        <button type="button" class="ag-main" data-a="${it.kind === 'event' ? 'edit' : it.kind === 'task' ? 'task' : 'open'}" data-id="${it.job ? it.job.id : ''}" data-ev="${it.ev ? it.ev.id : ''}" data-task="${it.task ? it.task.id : ''}">
          <span class="ag-t">${title(it)}</span>
          <span class="small muted">${it.timed ? fmtTime(it.date) + ' · ' : ''}${KIND[it.kind].label()}${it.job && it.kind !== 'event' && it.kind !== 'task' ? ' · ' + it.job.title : ''}${it.kind === 'task' && it.job ? ' · ' + it.job.company : ''}${it.overdue ? ' · ' + T('overdue', 'متأخر') : ''}</span>
        </button></li>`)}</ul></div></li>`;
  })}</ol>`;
}

function month(cursor) {
  const y = cursor.getFullYear(), m = cursor.getMonth();
  const first = new Date(y, m, 1);
  const ws = +store.pref('weekStart', 6); const lead = (first.getDay() - (isNaN(ws) ? 6 : ws) + 7) % 7;
  const start = new Date(y, m, 1 - lead);
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 42);
  const all = items(start, end);
  const today = store.today();
  const cells = [...Array(42)].map((_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const heads = cells.slice(0, 7).map(d => fmtDate(d, { weekday: 'short' }));
  return html`<div class="month" role="grid" aria-label="${fmtDate(first, { month: 'long', year: 'numeric' })}">
    <div class="mo-row mo-head" role="row">${heads.map(h => html`<span role="columnheader">${h}</span>`)}</div>
    <div class="mo-grid">${cells.map(d => {
      const k = store.iso(d), its = all.filter(it => store.iso(it.date) === k);
      return html`<div role="gridcell" class="mo-cell${d.getMonth() !== m ? ' out' : ''}${k === today ? ' is-today' : ''}" data-day="${k}">
        <span class="mo-n num">${num(d.getDate())}</span>
        ${its.slice(0, 3).map(it => html`<button type="button" class="mo-ev st-${KIND[it.kind].st}" data-a="${it.kind === 'event' ? 'edit' : it.kind === 'task' ? 'task' : 'open'}" data-id="${it.job ? it.job.id : ''}" data-ev="${it.ev ? it.ev.id : ''}" data-task="${it.task ? it.task.id : ''}" title="${title(it)}">${title(it)}</button>`)}
        ${its.length > 3 ? html`<span class="mo-more small muted">+${num(its.length - 3)}</span>` : ''}
      </div>`;
    })}</div></div>`;
}

// ---------- .ics ----------
const pad = n => String(n).padStart(2, '0');
const icsDate = (d, timed) => timed ? `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00` : `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const icsText = s => String(s || '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
export function ics(list = items(startOfDay(new Date()), null)) {
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}00Z`;
  const ev = list.map((it, i) => {
    const timed = !!it.timed, end = timed ? new Date(it.date.getTime() + 60 * 60000) : new Date(it.date.getFullYear(), it.date.getMonth(), it.date.getDate() + 1);
    return ['BEGIN:VEVENT', `UID:jh-${it.kind}-${it.task ? 't' + it.task.id : it.job ? it.job.id : it.ev ? it.ev.id : i}-${icsDate(it.date, timed)}-${i}@job-hunter`, `DTSTAMP:${stamp}`,
      timed ? `DTSTART:${icsDate(it.date, true)}` : `DTSTART;VALUE=DATE:${icsDate(it.date)}`,
      timed ? `DTEND:${icsDate(end, true)}` : `DTEND;VALUE=DATE:${icsDate(end)}`,
      `SUMMARY:${icsText(title(it))}`, it.job ? `DESCRIPTION:${icsText(it.job.title + (it.job.url ? '\n' + it.job.url : ''))}` : '', 'END:VEVENT'].filter(Boolean).join('\r\n');
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Job Hunter//v2//EN', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}

// ---------- إضافة / تعديل ميعاد ----------
function eventForm(ev) {
  const jobs = store.db.jobs.filter(j => !j.archived && j.status !== 'rejected');
  const m = modal({ title: ev ? T('Edit event', 'عدّل الميعاد') : T('Add event', 'ضيف ميعاد'), body: html`<form class="ev-form" novalidate>
    <div class="field"><label for="ev-t">${T('Title', 'العنوان')}</label><input id="ev-t" class="input" name="title" required maxlength="140" value="${ev ? ev.title : ''}" autofocus placeholder="${T('e.g. Coffee chat with a recruiter', 'مثلًا: مكالمة مع ريكروتر')}"></div>
    <div class="grid-2"><div class="field"><label for="ev-d">${T('Date', 'التاريخ')}</label><input id="ev-d" class="input" type="date" name="date" required value="${ev ? ev.date : store.today()}"></div>
      <div class="field"><label for="ev-h">${T('Time (optional)', 'الساعة (اختياري)')}</label><input id="ev-h" class="input" type="time" name="time" value="${ev ? ev.time || '' : ''}"></div></div>
    <div class="field"><label for="ev-j">${T('Related job (optional)', 'وظيفة مرتبطة (اختياري)')}</label><select id="ev-j" class="select" name="jobId">
      <option value="">${T('None', 'مفيش')}</option>${jobs.map(j => html`<option value="${j.id}" ${ev && String(ev.jobId) === String(j.id) ? 'selected' : ''}>${j.company} — ${j.title}</option>`)}</select></div>
    <p class="ev-err small" role="alert" hidden></p>
    <div class="form-actions">${ev ? html`<button type="button" class="btn btn-ghost danger-text" data-del>${icon('trash', 16)}<span>${T('Delete', 'امسح')}</span></button>` : ''}
      <span class="grow"></span><button type="button" class="btn" data-cancel>${T('Cancel', 'إلغاء')}</button>
      <button type="submit" class="btn btn-primary">${ev ? T('Save', 'احفظ') : T('Add event', 'ضيف الميعاد')}</button></div>
  </form>` });
  const f = $('form', m.el);
  $('[data-cancel]', m.el).onclick = () => m.close();
  const del = $('[data-del]', m.el);
  if (del) del.onclick = async () => {
    if (!await confirmBox(T('Delete this event?', 'تمسح الميعاد ده؟'), { danger: true, ok: T('Delete', 'امسح') })) return;
    const list = store.events(), idx = list.findIndex(x => String(x.id) === String(ev.id)); if (idx < 0) return;
    const [old] = list.splice(idx, 1); store.saveEvents(list); m.close();
    toast(T('Event deleted', 'الميعاد اتمسح'), { undo: () => { const l = store.events(); l.splice(idx, 0, old); store.saveEvents(l); } });
  };
  f.addEventListener('submit', e => {
    e.preventDefault();
    const t = f.title.value.trim(), d = f.date.value;
    const err = $('.ev-err', m.el);
    if (!t || !/^\d{4}-\d{2}-\d{2}$/.test(d)) { err.textContent = !t ? T('Give the event a title.', 'اكتب عنوان للميعاد.') : T('Pick a date.', 'اختار التاريخ.'); err.hidden = false; (!t ? f.title : f.date).focus(); return; }
    const rec = { title: t, date: d, time: f.time.value || '', jobId: f.jobId.value ? f.jobId.value : null };
    const list = store.events();
    if (ev) { const x = list.find(y => String(y.id) === String(ev.id)); Object.assign(x, rec); }
    else list.push({ id: Date.now(), reminder: '', ...rec });
    store.saveEvents(list); m.close();
    toast(ev ? T('Event saved', 'الميعاد اتحفظ') : T('Event added', 'الميعاد اتضاف'));
  });
}

export function mount(el) {
  el.classList.add('calendar');
  let mode = store.pref('calView', 'agenda') === 'month' ? 'month' : 'agenda';
  let cursor = new Date(); cursor = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const paint = () => render(el, html`
    <div class="cal-bar">
      <div class="seg" role="radiogroup" aria-label="${T('View', 'العرض')}">
        <button type="button" role="radio" aria-checked="${mode === 'agenda'}" data-v="agenda">${T('Agenda', 'الأجندة')}</button>
        <button type="button" role="radio" aria-checked="${mode === 'month'}" data-v="month">${T('Month', 'الشهر')}</button></div>
      ${mode === 'month' ? html`<div class="mo-nav"><button type="button" class="icon-btn" data-m="-1" aria-label="${T('Previous month', 'الشهر اللي فات')}">${icon(isAr() ? 'chevron' : 'back')}</button>
        <b class="mo-title">${fmtDate(cursor, { month: 'long', year: 'numeric' })}</b>
        <button type="button" class="icon-btn" data-m="1" aria-label="${T('Next month', 'الشهر الجاي')}">${icon(isAr() ? 'back' : 'chevron')}</button>
        <button type="button" class="btn btn-sm btn-ghost" data-m="0">${T('Today', 'النهارده')}</button></div>` : ''}
      <span class="grow"></span>
      <button type="button" class="btn btn-sm" data-a="ics">${icon('download', 15)}<span>${T('Export to calendar', 'صدّر للتقويم')}</span></button>
      <button type="button" class="btn btn-sm btn-primary" data-a="new">${icon('plus', 15)}<span>${T('Add event', 'ضيف ميعاد')}</span></button>
    </div>
    ${mode === 'agenda' ? agenda() : month(cursor)}`);
  paint();
  const off = store.on('change', paint);
  const onClick = e => {
    const v = e.target.closest('[data-v]'); if (v) { mode = v.dataset.v; store.setPref('calView', mode); paint(); return; }
    const mm = e.target.closest('[data-m]');
    if (mm) { const n = +mm.dataset.m; const t = new Date(); cursor = n === 0 ? new Date(t.getFullYear(), t.getMonth(), 1) : new Date(cursor.getFullYear(), cursor.getMonth() + n, 1); paint(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a;
    if (a === 'new') eventForm(null);
    if (a === 'ics') { const list = items(startOfDay(new Date()), null); if (!list.length) { toast(T('Nothing upcoming to export', 'مفيش مواعيد جاية تتصدّر')); return; } download('job-hunter.ics', ics(list), 'text/calendar'); toast(T(`Exported ${list.length} items`, `اتصدّر ${num(list.length)} ميعاد`)); }
    if (a === 'open' && b.dataset.id && window.JHApp) window.JHApp.openJob(b.dataset.id);
    if (a === 'task' && b.dataset.task) import('./tasks.js').then(m => { const t = store.task(b.dataset.task); if (t) m.taskForm(t); });
    if (a === 'edit' && b.dataset.ev) { const ev = store.events().find(x => String(x.id) === String(b.dataset.ev)); if (ev) eventForm(ev); }
  };
  el.addEventListener('click', onClick);
  return () => { off(); el.removeEventListener('click', onClick); };
}
