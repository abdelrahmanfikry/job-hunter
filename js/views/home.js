// home.js — «النهارده»: اللي محتاج تعمله دلوقتي، شريط المراحل، هدف الأسبوع، وآخر اللي حصل.
import * as store from '../store.js';
import { T, isAr, num, fmtDate, fmtTime, rel, stageLabel, plural } from '../i18n.js';
import { html, render, icon, raw, toast, logo, $ } from '../ui.js';
import { studyCard } from '../learn/block.js';
import { tasksCard, onTasksCardClick } from '../parity/blocks.js';
import { courseCard, bindCourse } from '../learn/course-view.js';

export const FILTER_KEY = 'jh:jobsFilter';   // تسليم للشاشة الوظايف: sessionStorage['jh:jobsFilter'] = stage
const STAGES = ['saved', 'applied', 'interview', 'offer', 'rejected'];

// ---------- هدف الأسبوع ----------
export function weekInfo(now = new Date()) {
  const goal = Math.max(1, +store.pref('weeklyGoal', 5) || 5);
  const ws = +store.pref('weekStart', 6);                           // 6 = السبت
  const back = (now.getDay() - (isNaN(ws) ? 6 : ws) + 7) % 7;
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
  const days = [...Array(7)].map((_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const startIso = store.iso(start), todayIso = store.today();
  const sent = store.db.jobs.filter(j => j.status !== 'saved' && j.dateApplied && j.dateApplied >= startIso && j.dateApplied <= todayIso);
  const perDay = days.map(d => sent.filter(j => j.dateApplied === store.iso(d)).length);
  return { goal, sent: sent.length, left: Math.max(0, goal - sent.length), days, perDay, daysLeft: 7 - back - 1, start };
}

// ---------- «الجاي» مرتّب حسب الأهمية ----------
export function nextUp(now = new Date()) {
  const items = [];
  const hours = d => (d - now) / 36e5;
  for (const j of store.db.jobs) {
    if (j.archived || j.status === 'rejected') continue;
    const iv = store.parse(j.interviewAt);
    if (iv && iv >= new Date(now.getTime() - 2 * 36e5)) {
      const h = hours(iv);
      if (h <= 48) items.push({ kind: 'interview', job: j, when: iv, rank: 10 + h / 100 });
      else if (h <= 24 * 7) items.push({ kind: 'interview-later', job: j, when: iv, rank: 60 + h / 1000 });
    }
    const dec = j.offer && store.parse(j.offer.decide);
    if (j.status === 'offer' && dec) {
      const d = store.daysBetween(now, dec);   // أيام لحد ميعاد القرار
      if (d != null && d >= -1 && d <= 4) items.push({ kind: 'offer', job: j, when: dec, days: d, rank: 20 + d });
    }
    const dl = store.parse(j.deadline);
    if (j.status === 'saved' && dl) {
      const d = store.daysBetween(now, dl);
      if (d != null && d >= 0 && d <= 3) items.push({ kind: 'deadline', job: j, when: dl, days: d, rank: 30 + d });
    }
  }
  store.followUpsDue().forEach((j, i) => items.push({ kind: 'follow', job: j, days: store.daysBetween(j.lastFollowUp || j.dateApplied, now), rank: 40 + i / 100 }));
  const w = weekInfo(now);
  if (w.left > 0 && store.db.jobs.length) items.push({ kind: 'goal', week: w, rank: w.daysLeft <= 2 ? 35 : 70 });
  return items.sort((a, b) => a.rank - b.rank);
}

function daysLeftText(n) {
  if (n <= 0) return T('last day of the week', 'آخر يوم في الأسبوع');
  return T(`${n} ${n === 1 ? 'day' : 'days'} left`, `فاضل ${n === 1 ? 'يوم' : n === 2 ? 'يومين' : num(n) + ' أيام'}`);
}

function rowText(it) {
  const j = it.job;
  switch (it.kind) {
    case 'interview': {
      const d = store.daysBetween(new Date(), it.when);
      const when = d === 0 ? T('today', 'النهارده') : d === 1 ? T('tomorrow', 'بكرة') : fmtDate(it.when, { weekday: 'long' });
      return { title: T(`Interview with ${j.company}`, `مقابلة مع ${j.company}`), sub: `${when} · ${fmtTime(it.when)} · ${j.title}` };
    }
    case 'interview-later':
      return { title: T(`Interview with ${j.company}`, `مقابلة مع ${j.company}`), sub: `${fmtDate(it.when, { weekday: 'long', day: 'numeric', month: 'short' })} · ${fmtTime(it.when)} · ${j.title}` };
    case 'offer':
      return { title: T(`Decide on the ${j.company} offer`, `قرّر في عرض ${j.company}`), sub: it.days <= 0 ? T('Decision is due today', 'آخر ميعاد للرد النهارده') : T(`${it.days} days left to answer`, `فاضل ${it.days === 1 ? 'يوم' : it.days === 2 ? 'يومين' : num(it.days) + ' أيام'} على الرد`) };
    case 'deadline':
      return { title: T(`Apply to ${j.company}`, `قدّم على ${j.company}`), sub: `${j.title} · ` + (it.days === 0 ? T('applications close today', 'التقديم بيقفل النهارده') : T(`closes ${rel(it.days)}`, `بيقفل ${rel(it.days)}`)) };
    case 'follow':
      return { title: T(`Follow up with ${j.company}`, `تابع مع ${j.company}`), sub: `${j.title} · ` + T(`applied ${rel(-it.days)}`, `قدّمت ${rel(-it.days)}`) };
    case 'goal': {
      const w = it.week;
      return { title: T(`Send ${w.left} more ${w.left === 1 ? 'application' : 'applications'} this week`, `ابعت ${plural(w.left, ['', ''], ['تقديم كمان', 'تقديمين كمان', 'تقديمات كمان', 'تقديم كمان'])} الأسبوع ده`),
        sub: T(`${w.sent} of ${w.goal} sent · `, `${num(w.sent)} من ${num(w.goal)} · `) + daysLeftText(w.daysLeft) };
    }
  }
  return { title: '', sub: '' };
}
const KIND_STAGE = { interview: 'interview', 'interview-later': 'interview', offer: 'offer', deadline: 'saved', follow: 'applied', goal: 'applied' };

function rowActions(it) {
  const id = it.job ? it.job.id : '';
  switch (it.kind) {
    case 'interview': case 'interview-later':
      return html`<button type="button" class="btn btn-sm btn-primary" data-a="open" data-id="${id}">${T('Prepare', 'حضّر')}</button>`;
    case 'offer':
      return html`<button type="button" class="btn btn-sm btn-primary" data-a="open" data-id="${id}">${T('Review offer', 'راجع العرض')}</button>`;
    case 'deadline':
      return html`<button type="button" class="btn btn-sm btn-primary" data-a="open" data-id="${id}">${T('Apply', 'قدّم')}</button>`;
    case 'follow':
      return html`<button type="button" class="btn btn-sm btn-primary" data-a="open" data-id="${id}">${T('Write follow-up', 'اكتب متابعة')}</button>
        <button type="button" class="btn btn-sm" data-a="followed" data-id="${id}">${icon('check', 14)}<span>${T('Done', 'تابعت')}</span></button>
        <button type="button" class="btn btn-sm btn-ghost" data-a="snooze" data-id="${id}">${T('In 3 days', 'بعد ٣ أيام')}</button>`;
    case 'goal':
      return html`<button type="button" class="btn btn-sm" data-a="saved">${T('See saved jobs', 'شوف المحفوظة')}</button>`;
  }
  return '';
}

function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 12 ? T('Good morning', 'صباح الخير') : h < 18 ? T('Good afternoon', 'مساء الخير') : T('Good evening', 'مساء الخير');
}

// ---------- شريط المراحل ----------
export function ribbonData(list = store.db.jobs.filter(j => !j.archived)) {
  const c = store.counts(list), s = store.stats(list);
  return { c, total: list.length, s };
}
function ribbon() {
  const { c, total, s } = ribbonData();
  if (!total) return '';
  const segs = STAGES.filter(st => c[st] > 0);
  return html`<section class="card ribbon-card" aria-labelledby="rb-h">
    <div class="ribbon-head"><h2 id="rb-h" class="section-title">${T('Pipeline', 'مراحل التقديم')}</h2>
      <a class="small" href="#/jobs">${plural(total, ['job', 'jobs'], ['وظيفة واحدة', 'وظيفتين', 'وظايف', 'وظيفة'])}</a></div>
    <div class="ribbon" role="list">
      ${segs.map(st => html`<a role="listitem" href="#/jobs" class="rb-seg st-${st}" data-stage="${st}" style="flex-grow:${c[st]}"
          aria-label="${stageLabel(st)}: ${c[st]}" title="${stageLabel(st)}"><span class="rb-n num">${num(c[st])}</span></a>`)}
    </div>
    <ul class="ribbon-legend">${STAGES.map(st => html`<li><a href="#/jobs" data-stage="${st}"><span class="dot st-${st}"></span>${stageLabel(st)} <b class="num">${num(c[st])}</b></a></li>`)}</ul>
    <p class="ribbon-conv small muted">${raw(T(
      `<b class="num">${s.replyRate}%</b> of applications got a reply · <b class="num">${s.interviewRate}%</b> reached an interview · <b class="num">${s.offerRate}%</b> an offer`,
      `<b class="num">${num(s.replyRate)}٪</b> من التقديمات اترد عليها · <b class="num">${num(s.interviewRate)}٪</b> وصلت لمقابلة · <b class="num">${num(s.offerRate)}٪</b> لعرض`))}</p>
  </section>`;
}

// ---------- هدف الأسبوع ----------
function goalCard() {
  const w = weekInfo();
  const pct = Math.min(100, Math.round(w.sent / w.goal * 100));
  const todayIso = store.today();
  return html`<section class="card card-pad goal-card" aria-labelledby="gl-h">
    <div class="ribbon-head"><h2 id="gl-h" class="section-title">${T('This week', 'الأسبوع ده')}</h2>
      <a class="small" href="#/settings">${T('Change goal', 'غيّر الهدف')}</a></div>
    <p class="goal-big"><b class="num">${num(w.sent)}</b><span class="muted"> / ${num(w.goal)} ${T('applications', 'تقديمات')}</span></p>
    <div class="bar" role="progressbar" aria-valuemin="0" aria-valuemax="${w.goal}" aria-valuenow="${w.sent}"><i style="width:${pct}%"></i></div>
    <ol class="week">${w.days.map((d, i) => {
      const iso = store.iso(d), cls = iso === todayIso ? 'is-today' : iso > todayIso ? 'is-future' : '';
      return html`<li class="${cls} ${w.perDay[i] ? 'has' : ''}" title="${fmtDate(d, { weekday: 'long', day: 'numeric', month: 'short' })}">
        <span class="wd">${fmtDate(d, { weekday: 'narrow' })}</span><span class="wn num">${w.perDay[i] ? num(w.perDay[i]) : ''}</span></li>`;
    })}</ol>
    <p class="small muted">${w.left ? T(`${w.left} to go · `, `فاضل ${num(w.left)} · `) + daysLeftText(w.daysLeft) : T('Goal reached. Nice work.', 'وصلت للهدف. شغل حلو.')}</p>
  </section>`;
}

// ---------- آخر اللي حصل ----------
export function recent(limit = 6) {
  const ev = [];
  for (const j of store.db.jobs) for (const h of (j.history || [])) if (h && h.at) ev.push({ job: j, h });
  return ev.sort((a, b) => b.h.at - a.h.at).slice(0, limit);
}
function activity() {
  const ev = recent();
  if (!ev.length) return '';
  return html`<section class="card card-pad" aria-labelledby="ac-h"><h2 id="ac-h" class="section-title">${T('Recent activity', 'آخر اللي حصل')}</h2>
    <ul class="activity">${ev.map(({ job, h }) => {
      const days = store.daysBetween(new Date(h.at));
      const what = h.status === 'saved' && !h.from ? T(`Saved ${job.title}`, `حفظت ${job.title}`)
        : h.status === 'applied' && !h.from ? T(`Applied to ${job.company}`, `قدّمت في ${job.company}`)
        : T(`Moved ${job.company} to ${stageLabel(h.status)}`, `${job.company} اتنقلت لـ«${stageLabel(h.status)}»`);
      return html`<li><button type="button" class="act-row" data-a="open" data-id="${job.id}">${logo(job.company, 30)}
        <span class="act-t"><span>${what}</span><span class="small muted">${job.title} · ${rel(-days)}</span></span><span class="dot st-${h.status}"></span></button></li>`;
    })}</ul></section>`;
}

function demoBanner() {
  if (!store.demo()) return '';
  try { if (sessionStorage.getItem('jh:demoHide')) return ''; } catch (_) {}
  return html`<section class="demo" role="note">
    <div><b>${T('You’re looking at sample data.', 'دي بيانات تجريبية.')}</b>
      <span class="muted">${T('Explore how it works, then start with your own jobs — nothing here is saved.', 'اتفرّج على الموقع، ولما تجهز ابدأ بوظايفك. التجريبي مش بيتحفظ.')}</span></div>
    <div class="demo-actions"><button type="button" class="btn btn-primary btn-sm" data-a="fresh">${T('Start with my own data', 'ابدأ ببياناتي')}</button>
      <button type="button" class="btn btn-sm btn-ghost" data-a="keep">${T('Keep exploring', 'كمّل تفرّج')}</button></div>
  </section>`;
}

function nextUpCard() {
  const items = nextUp();
  const max = 6, shown = items.slice(0, max);
  return html`<section class="card nextup" aria-labelledby="nx-h">
    <div class="ribbon-head card-pad-x"><h2 id="nx-h" class="section-title">${T('Next up', 'اللي عليك دلوقتي')}</h2>
      ${items.length ? html`<span class="small muted">${plural(items.length, ['thing to do', 'things to do'], ['حاجة واحدة', 'حاجتين', 'حاجات', 'حاجة'])}</span>` : ''}</div>
    ${items.length ? html`<ul class="nx-list">${shown.map(it => {
        const t = rowText(it), st = KIND_STAGE[it.kind];
        return html`<li class="nx-row k-${it.kind}" data-kind="${it.kind}" data-id="${it.job ? it.job.id : ''}">
          <span class="dot st-${st}"></span>
          <span class="nx-t"><span class="nx-title">${t.title}</span><span class="small muted">${t.sub}</span></span>
          <span class="nx-act">${rowActions(it)}</span></li>`;
      })}</ul>${items.length > max ? html`<p class="small muted card-pad-x nx-more">${T(`+${items.length - max} more`, `و${num(items.length - max)} كمان`)}</p>` : ''}`
      : html`<div class="nx-empty"><span class="nx-check">${icon('check', 22)}</span><div><b>${T('You’re all caught up', 'مفيش حاجة متأخرة عليك')}</b>
          <p class="small muted">${T('Add a job you found, or look through the ones you saved.', 'ضيف وظيفة لقيتها، أو بُص على اللي حافظها.')}</p></div>
          <div class="nx-empty-a"><button type="button" class="btn btn-primary btn-sm" data-a="add">${icon('plus', 14)}<span>${T('Add job', 'ضيف وظيفة')}</span></button>
          <a class="btn btn-sm" href="#/jobs">${T('Browse jobs', 'الوظايف')}</a></div></div>`}
  </section>`;
}

function page() {
  const now = new Date();
  const name = String(store.pref('myName', '') || '').trim().split(/\s+/)[0];
  return html`
    <p class="hello"><span>${greeting(now)}${name ? (isAr() ? '، ' : ', ') + name : ''}</span>
      <span class="muted">${fmtDate(now, { weekday: 'long', day: 'numeric', month: 'long' })}</span></p>
    ${demoBanner()}
    <div class="home-grid">
      <div class="home-main">${nextUpCard()}${ribbon()}</div>
      <div class="home-side">${courseCard()}${tasksCard()}${studyCard()}${goalCard()}${activity()}</div>
    </div>`;
}

export function mount(el) {
  el.classList.add('home');
  const paint = () => render(el, page());
  paint();
  const off = store.on('change', paint);
  const offP = store.on('pref', paint);
  const offCo = store.on('course', paint);
  const offCb = bindCourse(el, { repaint: paint });
  el.addEventListener('click', onClick);
  function onClick(e) {
    if (onTasksCardClick(e)) return;
    const seg = e.target.closest('[data-stage]');
    if (seg) { e.preventDefault(); try { sessionStorage.setItem(FILTER_KEY, seg.dataset.stage); } catch (_) {} location.hash = '#/jobs'; return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const a = b.dataset.a, id = b.dataset.id;
    if (a === 'open' && window.JHApp) window.JHApp.openJob(id);
    else if (a === 'add' && window.JHApp) window.JHApp.addJob();
    else if (a === 'followed') {
      const j = store.job(id), prev = j && j.lastFollowUp;
      store.updateJob(id, { lastFollowUp: store.today() });
      toast(T(`Marked as followed up — ${j ? j.company : ''}`, `اتسجّل إنك تابعت — ${j ? j.company : ''}`), { undo: () => store.updateJob(id, { lastFollowUp: prev }) });
    } else if (a === 'snooze') {
      store.snooze(id, 3); toast(T('We’ll remind you in 3 days', 'هنفكّرك بعد ٣ أيام'));
    } else if (a === 'saved') { try { sessionStorage.setItem(FILTER_KEY, 'saved'); } catch (_) {} location.hash = '#/jobs'; }
    else if (a === 'fresh') store.adoptDemo(false);
    else if (a === 'keep') { try { sessionStorage.setItem('jh:demoHide', '1'); } catch (_) {} b.closest('.demo').remove(); }
  }
  return () => { off(); offP(); offCo(); offCb(); el.removeEventListener('click', onClick); };
}
