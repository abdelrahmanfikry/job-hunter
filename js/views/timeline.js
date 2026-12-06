// timeline.js — «الخط الزمني»: كل اللي حصل في رحلة البحث بالترتيب — التقديمات وتغيّر المراحل، والمعالم بتاعتك
// (شهادة، كورس خلص، هدف اتحقق، أو أي معلم تضيفه) مع فترة وفلتر وتصدير CSV — زي «Application Timeline» في القديم.
import * as store from '../store.js';
import { T, isAr, num, fmtDate, stageLabel, plural } from '../i18n.js';
import { html, render, raw, icon, $, toast, download, logo, confirmBox } from '../ui.js';
import { growth, upsert, removeFrom, restoreTo } from '../parity/data.js';

const PERIODS = [['month', 'This month', 'الشهر ده'], ['quarter', 'This quarter', 'الربع ده'], ['year', 'This year', 'السنة دي'], ['all', 'All time', 'من الأول']];
const FILTERS = [['all', 'Everything', 'كل حاجة'], ['applied', null], ['interview', null], ['offer', null], ['rejected', null], ['saved', null], ['career', 'Career milestones', 'معالم مسارك']];

export function periodStart(p, now = new Date()) {
  if (p === 'month') return new Date(now.getFullYear(), now.getMonth(), 1);
  if (p === 'quarter') return new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1);
  if (p === 'year') return new Date(now.getFullYear(), 0, 1);
  return null;
}
// كل الأحداث، الأحدث الأول
export function events() {
  const out = [];
  for (const j of store.db.jobs) {
    const h = (j.history || []).filter(x => x && x.at);
    h.forEach(x => out.push({ kind: 'job', stage: x.status, from: x.from, at: new Date(x.at), job: j }));
    if (j.dateApplied && !h.some(x => x.status === 'applied')) { const d = store.parse(j.dateApplied); if (d) out.push({ kind: 'job', stage: 'applied', at: d, job: j, guess: true }); }
  }
  const g = growth();
  g.milestones.forEach(m => { const d = store.parse(m.date); if (d) out.push({ kind: 'milestone', at: d, item: m }); });
  g.certs.forEach(c => { const d = store.parse(c.date); if (d) out.push({ kind: 'cert', at: d, item: c }); });
  g.courses.forEach(c => { const d = c.status === 'done' && store.parse(c.doneAt); if (d) out.push({ kind: 'course', at: d, item: c }); });
  g.goals.forEach(x => { const d = x.done && store.parse(x.doneAt); if (d) out.push({ kind: 'goal', at: d, item: x }); });
  return out.sort((a, b) => b.at - a.at);
}
export function stats(list) {
  const jobsIn = st => new Set(list.filter(e => e.kind === 'job' && e.stage === st).map(e => String(e.job.id))).size;
  const applied = jobsIn('applied'), interviews = jobsIn('interview'), offers = jobsIn('offer');
  return { applied, interviews, offers, rate: applied ? Math.round(offers / applied * 100) : 0, ivRate: applied ? Math.round(interviews / applied * 100) : 0 };
}
function text(e) {
  if (e.kind === 'job') {
    const j = e.job;
    if (e.stage === 'saved' && !e.from) return T(`Saved ${j.title}`, `حفظت ${j.title}`);
    if (e.stage === 'applied') return T(`Applied to ${j.company}`, `قدّمت في ${j.company}`);
    if (e.stage === 'interview') return T(`Interview with ${j.company}`, `مقابلة مع ${j.company}`);
    if (e.stage === 'offer') return T(`Offer from ${j.company}`, `عرض من ${j.company}`);
    if (e.stage === 'rejected') return T(`${j.company} said no`, `${j.company} رفضت`);
    return T(`${j.company} → ${stageLabel(e.stage)}`, `${j.company} ← ${stageLabel(e.stage)}`);
  }
  if (e.kind === 'cert') return T(`Earned ${e.item.title}`, `خدت شهادة ${e.item.title}`);
  if (e.kind === 'course') return T(`Finished ${e.item.title}`, `خلّصت كورس ${e.item.title}`);
  if (e.kind === 'goal') return T(`Achieved: ${e.item.title}`, `حقّقت: ${e.item.title}`);
  return e.item.title;
}
const sub = e => e.kind === 'job' ? [e.job.title, e.job.location].filter(Boolean).join(' · ')
  : e.kind === 'cert' ? e.item.issuer || '' : e.kind === 'course' ? e.item.provider || '' : e.kind === 'milestone' ? e.item.note || '' : '';
const ICON = { cert: 'star', course: 'book', goal: 'target', milestone: 'flag' };

export function toCsv(list) {
  const q = v => '"' + String(v ?? '').replace(/"/g, '""') + '"';
  const rows = [['Date', 'Type', 'Event', 'Company', 'Job', 'Stage']].concat(list.map(e => [store.iso(e.at), e.kind, text(e), e.job ? e.job.company : '', e.job ? e.job.title : '', e.stage || '']));
  return '﻿' + rows.map(r => r.map(q).join(',')).join('\r\n');
}

export function mount(el) {
  el.classList.add('timeline');
  const st = { p: store.pref('tlPeriod', 'quarter'), f: 'all', adding: false };
  const filtered = () => {
    const from = periodStart(st.p);
    return events().filter(e => (!from || e.at >= from) && (st.f === 'all' || (st.f === 'career' ? e.kind !== 'job' : e.kind === 'job' && e.stage === st.f)));
  };
  const paint = () => {
    const from = periodStart(st.p), inP = events().filter(e => !from || e.at >= from), s = stats(inP), list = filtered();
    const months = new Map(); list.forEach(e => { const k = e.at.getFullYear() + '-' + e.at.getMonth(); if (!months.has(k)) months.set(k, []); months.get(k).push(e); });
    const ms = growth().milestones.slice().sort((a, b) => String(b.date).localeCompare(String(a.date)));
    render(el, html`
      <div class="tl-bar">
        <div class="seg" role="radiogroup" aria-label="${T('Period', 'الفترة')}">${PERIODS.map(([k, en, ar]) => html`<button type="button" role="radio" aria-checked="${st.p === k}" data-p="${k}">${T(en, ar)}</button>`)}</div>
        <label class="sr" for="tl-f">${T('Show', 'اعرض')}</label>
        <select class="select tl-f" id="tl-f">${FILTERS.map(([k, en, ar]) => html`<option value="${k}" ${st.f === k ? raw('selected') : ''}>${en ? T(en, ar) : stageLabel(k)}</option>`)}</select>
        <span class="grow"></span>
        <button type="button" class="btn btn-sm" data-a="csv">${icon('download', 15)}<span>${T('Export timeline', 'صدّر الخط الزمني')}</span></button>
      </div>
      <div class="gr-stats tl-stats">${[[T('Applications', 'تقديمات'), num(s.applied)], [T('Interviews', 'مقابلات'), num(s.interviews)], [T('Offers', 'عروض'), num(s.offers)], [T('Success rate', 'نسبة النجاح'), num(s.rate) + '%']]
        .map(([l, v]) => html`<div class="card gr-stat"><b class="num">${v}</b><span class="small muted">${l}</span></div>`)}</div>
      <div class="tl-grid">
        <section class="card card-pad" aria-labelledby="tl-h"><h2 id="tl-h" class="section-title">${T('Application timeline', 'رحلة التقديم')}</h2>
          ${list.length ? html`<div class="tl-months">${[...months].map(([k, arr]) => html`<h3 class="tl-mh">${fmtDate(arr[0].at, { month: 'long', year: 'numeric' })} <span class="faint small num">${num(arr.length)}</span></h3>
            <ol class="tl-list">${arr.map(e => html`<li class="tl-it k-${e.kind}">
              <span class="tl-dot ${e.kind === 'job' ? 'st-' + e.stage : 'tl-career'}" aria-hidden="true">${e.kind === 'job' ? '' : icon(ICON[e.kind], 12)}</span>
              ${e.kind === 'job' ? html`<button type="button" class="tl-main" data-job="${e.job.id}">${logo(e.job.company, 30)}<span class="tl-t"><span dir="auto">${text(e)}</span><span class="small muted" dir="auto">${sub(e)}</span></span></button>`
                : html`<div class="tl-main"><span class="tl-t"><span dir="auto">${text(e)}</span>${sub(e) ? html`<span class="small muted" dir="auto">${sub(e)}</span>` : ''}</span>${e.kind === 'milestone' ? html`<button type="button" class="icon-btn gr-x" data-ms-del="${e.item.id}" aria-label="${T('Delete milestone', 'امسح المعلم')}: ${e.item.title}">${icon('close', 14)}</button>` : ''}</div>`}
              <time class="tl-time small muted num" datetime="${store.iso(e.at)}">${fmtDate(e.at)}</time></li>`)}</ol>`)}</div>`
          : html`<div class="empty"><h2>${T('Nothing in this period', 'مفيش حاجة في الفترة دي')}</h2><p>${T('Pick a longer period, or add jobs and milestones.', 'اختار فترة أطول، أو ضيف وظايف ومعالم.')}</p></div>`}
        </section>
        <aside class="tl-side">
          <section class="card card-pad" aria-labelledby="tl-mh"><div class="sc-head"><h2 id="tl-mh" class="section-title">${icon('flag', 16)}${T('Career milestones', 'معالم مسارك')}</h2>
              <button type="button" class="btn btn-sm" data-a="ms-add" aria-expanded="${st.adding}">${icon('plus', 14)}${T('Add', 'ضيف')}</button></div>
            ${st.adding ? html`<form class="tl-msf" data-msf novalidate>
              <div class="field"><label for="ms-t">${T('Milestone', 'المعلم')}</label><input class="input" id="ms-t" name="title" required maxlength="160" dir="auto" placeholder="${T('e.g. First technical interview passed', 'مثلًا: عدّيت أول مقابلة تقنية')}"></div>
              <div class="field"><label for="ms-d">${T('Date', 'التاريخ')}</label><input class="input" id="ms-d" name="date" type="date" value="${store.today()}" required></div>
              <div class="field"><label for="ms-n">${T('Note (optional)', 'ملاحظة (اختياري)')}</label><input class="input" id="ms-n" name="note" maxlength="300" dir="auto"></div>
              <p class="gr-err small" role="alert" hidden></p>
              <div class="confirm-actions"><button type="button" class="btn btn-sm" data-a="ms-cancel">${T('Cancel', 'إلغاء')}</button><button type="submit" class="btn btn-sm btn-primary">${T('Save', 'احفظ')}</button></div></form>` : ''}
            ${ms.length ? html`<ul class="tl-ms">${ms.map(m => html`<li><span dir="auto">${m.title}</span><time class="small muted num" datetime="${m.date}">${fmtDate(m.date, { day: 'numeric', month: 'short', year: 'numeric' })}</time></li>`)}</ul>`
              : st.adding ? '' : html`<p class="small muted">${T('Mark the moments that matter: first interview, a promotion, a talk you gave.', 'علّم اللحظات المهمة: أول مقابلة، ترقية، كلام قدّمته.')}</p>`}
            <p class="small muted tl-auto">${T('Certificates, finished courses and achieved goals appear on the timeline automatically.', 'الشهادات والكورسات اللي خلصت والأهداف اللي اتحققت بتظهر في الخط الزمني لوحدها.')} <a href="#/growth">${T('Goals & certificates', 'الأهداف والشهادات')}</a></p>
          </section>
          <section class="card card-pad tl-rates"><h2 class="section-title">${T('Conversion', 'التحويل')}</h2>
            <dl class="of-facts"><div><dt>${T('Applied → interview', 'تقديم ← مقابلة')}</dt><dd class="num">${num(s.ivRate)}%</dd></div><div><dt>${T('Applied → offer', 'تقديم ← عرض')}</dt><dd class="num">${num(s.rate)}%</dd></div></dl>
            <a class="small" href="#/insights">${T('More in Insights', 'تفاصيل أكتر في التحليلات')}</a></section>
        </aside>
      </div>`);
  };
  paint();
  const onClick = async e => {
    const p = e.target.closest('[data-p]'); if (p) { st.p = p.dataset.p; store.setPref('tlPeriod', st.p); paint(); $(`[data-p="${st.p}"]`, el).focus(); return; }
    const j = e.target.closest('[data-job]'); if (j && window.JHApp) { window.JHApp.openJob(j.dataset.job); return; }
    const d = e.target.closest('[data-ms-del]');
    if (d) { const r = removeFrom('milestones', d.dataset.msDel); if (r) toast(T('Milestone deleted', 'المعلم اتمسح'), { undo: () => restoreTo('milestones', r.item, r.index) }); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'csv') { const list = filtered(); if (!list.length) { toast(T('Nothing to export', 'مفيش حاجة تتصدّر')); return; } download('job-hunter-timeline-' + store.today() + '.csv', toCsv(list), 'text/csv;charset=utf-8'); toast(T(`Exported ${list.length} events`, `اتصدّر ${num(list.length)} حدث`)); }
    if (b.dataset.a === 'ms-add') { st.adding = !st.adding; paint(); const n = $('#ms-t', el); n ? n.focus() : $('[data-a="ms-add"]', el).focus(); }
    if (b.dataset.a === 'ms-cancel') { st.adding = false; paint(); $('[data-a="ms-add"]', el).focus(); }
  };
  const onChange = e => { if (e.target.id === 'tl-f') { st.f = e.target.value; paint(); $('#tl-f', el).focus(); } };
  const onSubmit = e => {
    const f = e.target.closest('[data-msf]'); if (!f) return; e.preventDefault();
    const d = Object.fromEntries(new FormData(f)); d.title = String(d.title).trim();
    if (!d.title || !d.date) { const er = $('.gr-err', f); er.textContent = T('Write the milestone and pick a date.', 'اكتب المعلم واختار التاريخ.'); er.hidden = false; return; }
    upsert('milestones', { title: d.title, date: d.date, note: String(d.note || '').trim() }); st.adding = false; paint(); toast(T('Milestone added', 'المعلم اتضاف'));
    $('[data-a="ms-add"]', el).focus();
  };
  el.addEventListener('click', onClick); el.addEventListener('change', onChange); el.addEventListener('submit', onSubmit);
  const off = store.on('change', e => { if (!st.adding && e && (e.kind === 'job' || e.kind === 'growth' || e.all)) paint(); });
  return () => { off(); el.removeEventListener('click', onClick); el.removeEventListener('change', onChange); el.removeEventListener('submit', onSubmit); };
}
