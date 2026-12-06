// learn.js — «التعلّم»: تراك مذاكرة بخطة يومية على قد وقتك، تايمر، سلسلة، مراجعة متباعدة، واقتراحات من وظايفك.
import * as store from '../store.js';
import * as E from '../learn/engine.js';
import { TRACKS } from '../learn/tracks.js';
import { armReminder } from '../learn/remind.js';
import { roadmapsTab, bindRoadmaps, afterPaint } from '../learn/roadmaps-view.js';
import { courseTab, bindCourse } from '../learn/course-view.js';
import { T, isAr, num, fmtDate, plural } from '../i18n.js';
import { html, render, icon, raw, toast, modal, confirmBox, download, $, $$ } from '../ui.js';

const TABS = () => [['today', T('Today', 'النهارده')], ['course', T('Course plan', 'خطة كورس')], ['plan', T('Plan', 'الخطة')], ['tracks', T('Tracks', 'التراكات')], ['roadmaps', T('Roadmaps', 'الخرايط')], ['stats', T('Progress', 'التقدّم')]];
const tt = x => (Array.isArray(x) ? (isAr() ? x[1] || x[0] : x[0]) : String(x || ''));
const mins = n => isAr() ? (n === 1 ? 'دقيقة' : n === 2 ? 'دقيقتين' : num(n) + ' دقيقة') : n + ' min';
const hrs = n => n >= 60 ? (isAr() ? num(Math.floor(n / 60)) + ' س ' + (n % 60 ? num(n % 60) + ' د' : '') : Math.floor(n / 60) + 'h ' + (n % 60 ? (n % 60) + 'm' : '')) : mins(n);
const daysAr = n => n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? num(n) + ' أيام' : num(n) + ' يوم';
const daysTxt = n => isAr() ? daysAr(n) : n + (n === 1 ? ' day' : ' days');
const WD = () => isAr() ? ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WD_ORDER = [6, 0, 1, 2, 3, 4, 5];   // الأسبوع بيبدأ السبت

let S = null;                                   // حالة التعلّم
const OPEN = new Set();                         // التراكات المفتوحة في تبويب التراكات (بتفضل مفتوحة بعد أي تحديث)
const commit = () => { E.save(S); store.emit('learn', S); };
export const learnState = () => E.load();

// ---------- التايمر (بومودورو 25/5) — محفوظ في الحالة فبيفضل شغال لو نقلت بين الصفحات ----------
const FOCUS = 25 * 60e3, BREAK = 5 * 60e3;
function timerInfo(t, now = Date.now()) {
  if (!t) return null;
  const run = t.running ? now - t.since : 0;
  const inPhase = t.phaseAcc + run;
  const len = t.phase === 'focus' ? FOCUS : BREAK;
  return { left: Math.max(0, len - inPhase), done: inPhase >= len, focusMs: t.focusAcc + (t.phase === 'focus' ? run : 0) };
}
function startTimer(lessonId) {
  if (S.timer && S.timer.lessonId !== lessonId) stopTimer(true);
  if (!S.timer) S.timer = { lessonId, phase: 'focus', running: true, since: Date.now(), phaseAcc: 0, focusAcc: 0 };
  else if (!S.timer.running) { S.timer.running = true; S.timer.since = Date.now(); }
  commit();
}
function pauseTimer() {
  const t = S.timer; if (!t || !t.running) return;
  const run = Date.now() - t.since; t.phaseAcc += run; if (t.phase === 'focus') t.focusAcc += run; t.running = false; commit();
}
function nextPhase() {
  const t = S.timer; if (!t) return;
  const info = timerInfo(t);
  if (t.phase === 'focus') t.focusAcc = info.focusMs;
  t.phase = t.phase === 'focus' ? 'break' : 'focus'; t.phaseAcc = 0; t.since = Date.now(); t.running = true; commit();
}
function stopTimer(silent) {
  const t = S.timer; if (!t) return 0;
  const m = Math.round(timerInfo(t).focusMs / 60e3);
  S.timer = null;
  if (m >= 1) logSession({ min: m, lessonId: t.lessonId });
  else commit();
  if (!silent && m >= 1) toast(T(`Logged ${m} min`, `اتسجّل ${mins(m)}`));
  return m;
}
function logSession({ min, lessonId, topic, note, date }) {
  const l = lessonId && E.lessonById(S, lessonId);
  S.sessions.push({ date: date || E.iso(new Date()), min: Math.max(1, Math.round(+min || 0)), lessonId: lessonId || undefined, track: l ? l.track : undefined, topic: topic || undefined, note: note || undefined, hour: new Date().getHours() });
  commit();
}

// ---------- أجزاء الشاشة ----------
function tabsBar(tab) {
  return html`<div class="ln-tabs" role="tablist">${TABS().map(([id, label]) => html`<a role="tab" href="#/learn/${id}" aria-selected="${tab === id}" class="ln-tab">${label}</a>`)}</div>`;
}

function pickTracks(intro) {
  const have = S.tracks;
  return html`<section class="ln-pick">
    ${intro ? html`<div class="ln-hero"><h2>${T('Study a little every day', 'ذاكر شوية كل يوم')}</h2>
      <p class="muted">${T('Pick a track. We build a daily plan around your free time, remind you, bring back what you studied at the right moment, and suggest what to learn next from the jobs you saved.',
        'اختار تراك، وإحنا نعملك خطة يومية على قد وقتك، ونفكّرك، ونرجّعلك اللي ذاكرته في الوقت الصح علشان مايتنسيش، ونقترح عليك تذاكر إيه بعد كده من الوظايف اللي حفظتها.')}</p></div>` : ''}
    <ul class="ln-cards">${E.allTracks(S).map(t => {
      const p = E.progress(S, t), on = !!have[t.id];
      return html`<li class="ln-tcard card ${on ? 'on' : ''}">
        <div class="ln-tc-top"><span class="ln-ticon">${icon(t.icon || 'spark', 18)}</span>
          <div class="ln-tc-t"><h3>${tt(t.t)}</h3><span class="small muted">${tt(t.level || ['Custom', 'تراك بتاعك'])} · ${plural(p.total, ['lesson', 'lessons'], ['درس', 'درسين', 'دروس', 'درس'])} · ${hrs(p.minutesLeft)}</span></div></div>
        <div class="ln-skills">${(t.skills || []).slice(0, 6).map(k => html`<span class="tag">${k}</span>`)}</div>
        ${on ? html`<div class="ln-bar" aria-label="${p.pct}%"><i style="width:${p.pct}%"></i></div>
              <div class="ln-tc-a"><span class="small muted num">${num(p.done)}/${num(p.total)}</span>
                ${S.tracks[t.id].primary ? html`<span class="ln-primary small">${icon('star', 13)}${T('Main track', 'التراك الأساسي')}</span>` : html`<button type="button" class="btn btn-sm btn-ghost" data-a="primary" data-id="${t.id}">${T('Make main', 'خليه الأساسي')}</button>`}
                <button type="button" class="btn btn-sm btn-ghost" data-a="unfollow" data-id="${t.id}">${T('Stop', 'وقّف')}</button></div>`
          : html`<button type="button" class="btn btn-primary ln-follow" data-a="follow" data-id="${t.id}">${icon('plus', 15)}${T('Start this track', 'ابدأ التراك ده')}</button>`}
      </li>`;
    })}
    <li class="ln-tcard card ln-new"><button type="button" class="linkish ln-newbtn" data-a="custom">${icon('edit', 18)}<span><b>${T('Build your own track', 'اعمل تراك بنفسك')}</b><span class="small muted">${T('Your modules and lessons, your order', 'موديولات ودروس بترتيبك إنت')}</span></span></button>
      <button type="button" class="btn btn-sm btn-ghost" data-a="import">${icon('upload', 14)}${T('Import JSON', 'استورد JSON')}</button></li>
    </ul></section>`;
}

function lessonRow(item, opts = {}) {
  const l = item.lesson || item, active = S.timer && S.timer.lessonId === l.id;
  const tr = E.findTrack(S, l.track);
  return html`<li class="ln-lesson ${active ? 'active' : ''}" data-id="${l.id}">
    <span class="ln-check" aria-hidden="true">${S.done[l.id] ? icon('check', 14) : ''}</span>
    <div class="ln-l-t"><a class="ln-l-title" href="${l.url || '#'}" target="_blank" rel="noopener">${tt(l.t)}</a>
      <span class="small muted">${tr ? tt(tr.t) : ''}${l.moduleT ? ' · ' + tt(l.moduleT) : ''} · <span class="num">${mins(item.min || E.estimate(S, l))}</span></span></div>
    <div class="ln-l-a">${opts.review
      ? html`<button type="button" class="btn btn-sm" data-a="rv" data-fb="hard" data-id="${l.id}">${T('Forgot', 'نسيته')}</button><button type="button" class="btn btn-sm" data-a="rv" data-fb="ok" data-id="${l.id}">${T('Remembered', 'فاكره')}</button><button type="button" class="btn btn-sm" data-a="rv" data-fb="easy" data-id="${l.id}">${T('Easy', 'سهل')}</button>`
      : html`${active ? '' : html`<button type="button" class="btn btn-sm" data-a="start" data-id="${l.id}">${icon('clock', 14)}${T('Start', 'ابدأ')}</button>`}
             <button type="button" class="btn btn-sm btn-primary" data-a="done" data-id="${l.id}">${icon('check', 14)}${T('Done', 'خلصته')}</button>`}</div>
  </li>`;
}

function timerCard() {
  if (!S.timer) return '';
  const l = E.lessonById(S, S.timer.lessonId), i = timerInfo(S.timer);
  const mm = Math.floor(i.left / 60e3), ss = Math.floor(i.left % 60e3 / 1e3);
  const focus = S.timer.phase === 'focus';
  return html`<section class="ln-timer card ${focus ? 'focus' : 'break'}" aria-live="polite">
    <div class="ln-timer-l"><span class="small muted">${focus ? T('Focus', 'تركيز') : T('Break', 'استراحة')}${l ? ' · ' + tt(l.t) : ''}</span>
      <b class="ln-clock num" data-clock>${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}</b>
      <span class="small muted num" data-focus>${T('Studied', 'ذاكرت')} ${mins(Math.round(i.focusMs / 60e3))}</span></div>
    <div class="ln-timer-a">
      ${S.timer.running ? html`<button type="button" class="btn" data-a="pause">${T('Pause', 'وقفة')}</button>` : html`<button type="button" class="btn btn-primary" data-a="resume">${T('Resume', 'كمّل')}</button>`}
      <button type="button" class="btn" data-a="phase">${focus ? T('Take a break', 'خد استراحة') : T('Back to focus', 'ارجع ركّز')}</button>
      <button type="button" class="btn btn-ghost" data-a="stop">${T('Stop & log', 'وقّف وسجّل')}</button></div>
  </section>`;
}

function suggestionRow(sg) {
  switch (sg.kind) {
    case 'interview': return html`<li class="ln-sg"><span class="ln-sg-i k-iv">${icon('calendar', 15)}</span><div><b>${T(`Interview at ${sg.job.company} ${sg.days === 0 ? 'today' : `in ${sg.days} days`}`, `مقابلة ${sg.job.company} ${sg.days === 0 ? 'النهارده' : sg.days === 1 ? 'بكرة' : 'بعد ' + num(sg.days) + ' أيام'}`)}</b>
      <p class="small muted">${T('Moved interview prep and this job’s skills to the top of your plan.', 'قدّمنا التحضير للمقابلات ومهارات الوظيفة دي لأول خطتك.')}</p>
      ${sg.lessons.length ? html`<button type="button" class="btn btn-sm" data-a="boost" data-ids="${sg.lessons.map(l => l.id).join(',')}">${T('Prioritize these', 'قدّمهم')} (${num(sg.lessons.length)})</button>` : ''}</div></li>`;
    case 'skill': return html`<li class="ln-sg"><span class="ln-sg-i">${icon('target', 15)}</span><div><b>${T(`Study ${sg.skill} next`, `ذاكر ${sg.skill} بعد كده`)}</b>
      <p class="small muted">${T(`Needed in ${sg.count} of your jobs (${sg.jobs.join(', ')}) and not in your skills yet.`, `مطلوبة في ${plural(sg.count, ['job', 'jobs'], ['وظيفة', 'وظيفتين', 'وظايف', 'وظيفة'])} من وظايفك (${sg.jobs.join('، ')}) ومش في مهاراتك لسه.`)}</p>
      <button type="button" class="btn btn-sm" data-a="${sg.followedTrack ? 'boost' : 'followboost'}" data-ids="${sg.lesson.id}" data-track="${sg.lesson.track}">${sg.followedTrack ? T('Add to today', 'حطّها النهارده') : T('Start “' + tt(E.findTrack(S, sg.lesson.track).t) + '”', 'ابدأ «' + tt(E.findTrack(S, sg.lesson.track).t) + '»')}</button></div></li>`;
    case 'review': return html`<li class="ln-sg"><span class="ln-sg-i">${icon('undo', 15)}</span><div><b>${T(`${sg.count} to review today`, `${plural(sg.count, ['lesson', 'lessons'], ['درس', 'درسين', 'دروس', 'درس'])} محتاجين مراجعة النهارده`)}</b>
      <p class="small muted">${T('Reviewing at growing intervals (1, 3, 7, 21 days) keeps it in long-term memory.', 'المراجعة على فترات بتكبر (يوم، ٣، ٧، ٢١) بتثبّت المعلومة في الذاكرة الطويلة.')}</p></div></li>`;
    case 'comeback': return html`<li class="ln-sg"><span class="ln-sg-i k-warn">${icon('flag', 15)}</span><div><b>${T(`${daysTxt(sg.days)} without studying`, `${daysTxt(sg.days)} من غير مذاكرة`)}</b>
      <p class="small muted">${T('Do a short 20-minute session today to get back on track — the plan already shifted your lessons forward.', 'اعمل جلسة قصيرة ٢٠ دقيقة النهارده ترجّعك — الخطة زحلقت الدروس لوحدها.')}</p>
      <button type="button" class="btn btn-sm" data-a="quick20">${T('Start 20 min', 'ابدأ ٢٠ دقيقة')}</button></div></li>`;
    case 'besttime': {
      const w = { morning: T('mornings', 'الصبح'), afternoon: T('afternoons', 'بعد الضهر'), evening: T('evenings', 'بالليل بدري'), night: T('late at night', 'متأخر بالليل') }[sg.when];
      return html`<li class="ln-sg"><span class="ln-sg-i">${icon('clock', 15)}</span><div><b>${T(`You study best in the ${w}`, `أكتر وقت بتذاكر فيه: ${w}`)}</b>
        <p class="small muted">${T(`${sg.share}% of your sessions. Set your reminder for then.`, `${num(sg.share)}٪ من جلساتك. خلي التذكير في الوقت ده.`)}</p></div></li>`;
    }
    case 'addskill': return html`<li class="ln-sg"><span class="ln-sg-i k-ok">${icon('check', 15)}</span><div><b>${T(`You finished ${sg.skill}`, `خلّصت ${sg.skill}`)}</b>
      <p class="small muted">${T('Add it to your skills so job matching counts it.', 'ضيفها لمهاراتك علشان مطابقة الوظايف تحسبها.')}</p>
      <button type="button" class="btn btn-sm btn-primary" data-a="addskill" data-skill="${sg.skill}">${T(`Add ${sg.skill} to my skills`, `ضيف ${sg.skill} لمهاراتي`)}</button></div></li>`;
  }
  return '';
}

function streakCard() {
  const st = E.streak(S), wk = E.weekly(S, 1)[0];
  return html`<section class="ln-streak card card-pad">
    <div class="ln-st-row"><div><span class="small muted">${T('Streak', 'السلسلة')}</span>
      <b class="ln-big num">${num(st.current)} <small>${isAr() ? 'يوم' : st.current === 1 ? 'day' : 'days'}</small></b></div>
      <div><span class="small muted">${T('This week', 'الأسبوع ده')}</span><b class="ln-big num">${hrs(wk.min)}</b></div></div>
    <p class="small muted">${st.today ? T('You studied today.', 'ذاكرت النهارده.') : T('Study today to keep it going.', 'ذاكر النهارده علشان السلسلة ماتقفش.')}
      ${st.frozen.length ? T(' One missed day was covered by your weekly freeze.', ' يوم فاتك اتغطّى بالتجميد الأسبوعي.') : ''} ${T('Best', 'أحسن سلسلة')}: <span class="num">${num(st.best)}</span></p>
  </section>`;
}

function paceLine() {
  const p = E.pace(S); if (!p) return '';
  const n = Math.abs(p.diff);
  const txt = p.diff === 0 ? T('On track', 'ماشي مع الخطة') : p.diff > 0 ? T(`Ahead by ${daysTxt(n)}`, `سابق الخطة بـ ${daysTxt(n)}`) : T(`Behind by ${daysTxt(n)}`, `متأخر عن الخطة ${daysTxt(n)}`);
  return html`<span class="ln-pace ${p.diff < 0 ? 'behind' : p.diff > 0 ? 'ahead' : ''}">${txt}</span>`;
}

function todayTab() {
  const plan = E.schedule(S, { days: 1 }), d0 = plan.days[0] || { items: [], rest: false };
  const reviews = E.dueReviews(S), sgs = E.suggestions(S, { jobs: store.db.jobs, mySkills: store.pref('mySkills', '') });
  const studied = E.minutesOn(S, E.iso(new Date())), cap = E.capacity(S, E.iso(new Date()));
  const next = E.queue(S)[0];
  return html`<div class="ln-grid">
    <div class="ln-main">
      ${timerCard()}
      <section class="card ln-today">
        <header class="ln-head"><div><h2 class="section-title">${T('Today’s study', 'مذاكرة النهارده')}</h2>
          <span class="small muted num">${cap ? T(`${studied} of ${cap} min`, `${num(studied)} من ${mins(cap)}`) : T('Rest day', 'يوم راحة')}</span></div>${paceLine()}</header>
        ${cap ? html`<div class="ln-bar ln-daybar"><i style="width:${Math.min(100, Math.round(studied / cap * 100))}%"></i></div>` : ''}
        ${d0.items.length ? html`<ul class="ln-list">${d0.items.map(it => lessonRow(it))}</ul>`
          : html`<div class="ln-empty-day"><p>${d0.rest ? T('Rest day — enjoy it. Want to get ahead anyway?', 'النهارده راحة. عاوز تسبق الخطة برضه؟')
              : next ? T('You’re done for today. Nice work.', 'خلّصت مذاكرة النهارده. برافو عليك.') : T('You finished every lesson in your tracks.', 'خلّصت كل دروس التراكات.')}</p>
              ${next ? html`<ul class="ln-list">${lessonRow({ lesson: next, min: E.estimate(S, next) })}</ul>` : html`<a class="btn" href="#/learn/tracks">${T('Add a track', 'ضيف تراك')}</a>`}</div>`}
        <footer class="ln-foot"><button type="button" class="btn btn-ghost" data-a="log">${icon('plus', 15)}${T('Log other study', 'سجّل مذاكرة تانية')}</button></footer>
      </section>
      ${reviews.length ? html`<section class="card ln-today"><header class="ln-head"><h2 class="section-title">${T('Review', 'مراجعة')} <span class="badge-n num">${num(reviews.length)}</span></h2>
        <span class="small muted">${T('Quick recall: how well do you remember it?', 'افتكر بسرعة: فاكره قد إيه؟')}</span></header>
        <ul class="ln-list">${reviews.slice(0, 6).map(r => lessonRow({ lesson: r.lesson }, { review: true }))}</ul></section>` : ''}
    </div>
    <aside class="ln-side">
      ${streakCard()}
      <section class="card card-pad ln-sgs"><h2 class="section-title">${icon('spark', 16)}${T('Suggestions', 'اقتراحات')}</h2>
        ${sgs.length ? html`<ul>${sgs.slice(0, 5).map(suggestionRow)}</ul>` : html`<p class="small muted">${T('Save a few jobs and study for some days — suggestions get smarter with your data.', 'احفظ كام وظيفة وذاكر كام يوم — الاقتراحات بتبقى أذكى مع بياناتك.')}</p>`}
      </section>
    </aside></div>`;
}

function planTab() {
  const plan = E.schedule(S, { days: 21 }), total = E.queue(S).reduce((a, l) => a + E.estimate(S, l), 0);
  const weekMin = Object.values(S.avail).reduce((a, x) => a + (+x || 0), 0);
  let need = '';
  if (S.target) {
    const days = Math.max(1, E.diffDays(E.iso(new Date()), S.target)), studyDays = Object.values(S.avail).filter(x => +x > 0).length || 7;
    const perDay = Math.ceil(total / Math.max(1, Math.round(days * studyDays / 7)));
    need = html`<p class="small ${plan.finish && plan.finish > S.target ? 'ln-warn' : 'muted'}">${T(`To finish by ${fmtDate(S.target)} you need about ${perDay} min on each study day.`, `علشان تخلص قبل ${fmtDate(S.target)} محتاج حوالي ${mins(perDay)} في كل يوم مذاكرة.`)}</p>`;
  }
  return html`<div class="ln-grid">
    <div class="ln-main">
      <section class="card card-pad"><h2 class="section-title">${T('Your time', 'وقتك')}</h2>
        <p class="small muted">${T('Minutes you can study each day. 0 = rest day. The plan re-balances itself when you miss a day.', 'دقايق المذاكرة في كل يوم. ٠ = يوم راحة. لو فوّت يوم الخطة بتتظبط لوحدها.')}</p>
        <div class="ln-avail">${WD_ORDER.map(d => html`<label class="ln-av"><span>${WD()[d]}</span>
          <select class="select" data-avail="${d}">${[0, 15, 20, 30, 45, 60, 90, 120, 180].map(v => html`<option value="${v}" ${+S.avail[d] === v ? raw('selected') : ''}>${v ? (isAr() ? num(v) + ' د' : v + 'm') : T('Rest', 'راحة')}</option>`)}</select></label>`)}</div>
        <p class="small muted">${T('Per week', 'في الأسبوع')}: <b class="num">${hrs(weekMin)}</b> · ${T('Left in your tracks', 'فاضل في التراكات')}: <b class="num">${hrs(total)}</b>
          ${plan.finish ? html` · ${T('Finish', 'هتخلص')}: <b>${fmtDate(plan.finish, { day: 'numeric', month: 'long' })}</b>` : ''}</p>
        <div class="ln-target"><label class="field"><span class="label">${T('Finish by (optional)', 'عاوز تخلص قبل (اختياري)')}</span>
          <input type="date" class="input" data-a="target" value="${S.target || ''}" min="${E.iso(new Date())}"></label>${need}</div>
      </section>
      <section class="card"><header class="ln-head"><h2 class="section-title">${T('Next 3 weeks', 'التلات أسابيع الجايين')}</h2>${paceLine()}</header>
        <ol class="ln-days">${plan.days.map(d => html`<li class="ln-day ${d.rest ? 'rest' : ''}"><div class="ln-day-d"><b>${fmtDate(d.date, { weekday: 'short' })}</b><span class="small muted">${fmtDate(d.date)}</span></div>
          <div class="ln-day-l">${d.rest ? html`<span class="small muted">${T('Rest', 'راحة')}</span>` : d.items.length ? d.items.map(it => html`<span class="ln-chip">${tt(it.lesson.t)} <i class="num">${mins(it.min)}</i></span>`) : html`<span class="small muted">—</span>`}</div></li>`)}</ol>
      </section>
    </div>
    <aside class="ln-side">
      <section class="card card-pad"><h2 class="section-title">${icon('bell', 16)}${T('Daily reminder', 'تذكير يومي')}</h2>
        <p class="small muted">${T('A notification at this time if you haven’t studied yet (while the app is open).', 'إشعار في الوقت ده لو لسه ماذاكرتش (والتطبيق مفتوح).')}</p>
        <div class="ln-rem"><label class="ln-switch"><input type="checkbox" data-a="remind" ${S.remind.on ? raw('checked') : ''}><span>${T('Remind me', 'فكّرني')}</span></label>
          <input type="time" class="input" data-a="remtime" value="${S.remind.time}" aria-label="${T('Reminder time', 'وقت التذكير')}"></div>
      </section>
    </aside></div>`;
}

function tracksTab() {
  const tr = E.followed(S);
  return html`${tr.length ? html`<section class="ln-followed">${tr.map(t => {
      const p = E.progress(S, t);
      return html`<details class="card ln-trk" data-tid="${t.id}" ${(OPEN.has(t.id) || (!OPEN.size && S.tracks[t.id].primary)) ? raw('open') : ''}><summary><span class="ln-ticon">${icon(t.icon || 'spark', 16)}</span>
        <div class="ln-trk-t"><b>${tt(t.t)}</b> ${S.tracks[t.id].primary ? html`<span class="ln-primary small">${icon('star', 12)}${T('Main', 'الأساسي')}</span>` : ''}
          <div class="ln-bar"><i style="width:${p.pct}%"></i></div></div><span class="small muted num">${num(p.pct)}٪</span></summary>
        ${t.modules.map(m => html`<div class="ln-mod"><h4>${tt(m.t)}</h4><ul class="ln-mlist">${m.lessons.map(l => html`<li>
          <label class="ln-done"><input type="checkbox" data-a="toggle" data-id="${l.id}" ${S.done[l.id] ? raw('checked') : ''}><span>${tt(l.t)}</span></label>
          <span class="small muted num">${mins(E.estimate(S, { ...l, track: t.id }))}</span>${l.url ? html`<a class="icon-btn" href="${l.url}" target="_blank" rel="noopener" aria-label="${T('Open resource', 'افتح المصدر')}">${icon('link', 15)}</a>` : ''}</li>`)}</ul></div>`)}
        <div class="ln-trk-a">${t.id.startsWith('c-') ? html`<button type="button" class="btn btn-sm" data-a="edit" data-id="${t.id}">${icon('edit', 14)}${T('Edit', 'عدّل')}</button>` : ''}
          <button type="button" class="btn btn-sm" data-a="export" data-id="${t.id}">${icon('download', 14)}${T('Export JSON', 'صدّر JSON')}</button>
          ${S.tracks[t.id].primary ? '' : html`<button type="button" class="btn btn-sm" data-a="primary" data-id="${t.id}">${T('Make main', 'خليه الأساسي')}</button>`}
          <button type="button" class="btn btn-sm btn-ghost" data-a="unfollow" data-id="${t.id}">${T('Stop this track', 'وقّف التراك ده')}</button></div>
      </details>`;
    })}</section>` : ''}
    <h2 class="section-title ln-lib-h">${T('Track library', 'مكتبة التراكات')}</h2>${pickTracks(false)}`;
}

function statsTab() {
  const cells = E.heatmap(S, 16), wk = E.weekly(S, 8), tot = E.totals(S), max = Math.max(1, ...cells.map(c => c.min));
  const lvl = m => !m ? 0 : m < max * .25 ? 1 : m < max * .5 ? 2 : m < max * .75 ? 3 : 4;
  const wmax = Math.max(1, ...wk.map(w => w.min)), W = 320, H = 110, bw = (W - 7 * 8) / 8;
  const sk = Object.entries(tot.bySkill).sort((a, b) => b[1] - a[1]).slice(0, 8);
  const recent = [...S.sessions].slice(-8).reverse();
  return html`<div class="ln-grid">
    <div class="ln-main">
      <section class="card card-pad"><h2 class="section-title">${T('Last 16 weeks', 'آخر ١٦ أسبوع')}</h2>
        <div class="ln-heat" role="img" aria-label="${T(`Study heatmap, ${tot.all} minutes in total`, `خريطة المذاكرة، ${tot.all} دقيقة في المجموع`)}">${cells.map(c => html`<i class="h${lvl(c.min)}" title="${fmtDate(c.date)} · ${mins(c.min)}"></i>`)}</div>
        <div class="ln-legend small muted">${T('Less', 'أقل')} <i class="h0"></i><i class="h1"></i><i class="h2"></i><i class="h3"></i><i class="h4"></i> ${T('More', 'أكتر')}</div>
      </section>
      <section class="card card-pad"><h2 class="section-title">${T('Minutes per week', 'الدقايق كل أسبوع')}</h2>
        <svg class="ln-weeks" viewBox="0 0 ${W} ${H + 18}" role="img" aria-label="${T('Minutes per week, last 8 weeks', 'الدقايق كل أسبوع، آخر ٨ أسابيع')}">
          ${wk.map((w, i) => { const h = Math.round(w.min / wmax * H); const x = isAr() ? W - (i + 1) * (bw + 8) + 8 : i * (bw + 8);
            return raw(`<rect x="${x}" y="${H - h}" width="${bw}" height="${Math.max(h, w.min ? 2 : 0)}" rx="3" class="${i === wk.length - 1 ? 'cur' : ''}"><title>${w.min}</title></rect><text x="${x + bw / 2}" y="${H + 14}" text-anchor="middle">${w.min ? (isAr() ? num(w.min) : w.min) : ''}</text>`); })}
        </svg>
        <table class="sr"><tbody>${wk.map(w => html`<tr><td>${w.start}</td><td>${w.min}</td></tr>`)}</tbody></table>
      </section>
      <section class="card card-pad"><h2 class="section-title">${T('Recent sessions', 'آخر الجلسات')}</h2>
        ${recent.length ? html`<ul class="ln-sess">${recent.map(x => { const l = x.lessonId && E.lessonById(S, x.lessonId);
          return html`<li><span class="num">${fmtDate(x.date)}</span><span>${l ? tt(l.t) : x.topic || T('Study', 'مذاكرة')}</span><b class="num">${mins(x.min)}</b></li>`; })}</ul>`
          : html`<p class="small muted">${T('No sessions yet.', 'مفيش جلسات لسه.')}</p>`}
      </section>
    </div>
    <aside class="ln-side">
      <section class="card card-pad"><h2 class="section-title">${T('Total', 'المجموع')}</h2><b class="ln-big num">${hrs(tot.all)}</b>
        ${Object.entries(tot.byTrack).length ? html`<ul class="ln-tot">${Object.entries(tot.byTrack).map(([id, m]) => { const t = E.findTrack(S, id); return html`<li><span>${t ? tt(t.t) : id}</span><b class="num">${hrs(m)}</b></li>`; })}</ul>` : ''}
      </section>
      ${sk.length ? html`<section class="card card-pad"><h2 class="section-title">${T('By skill', 'حسب المهارة')}</h2><ul class="ln-tot">${sk.map(([k, m]) => html`<li><span>${k}</span><b class="num">${hrs(m)}</b></li>`)}</ul></section>` : ''}
    </aside></div>`;
}

function page(tab) {
  if (tab === 'course') return html`${tabsBar(tab)}${courseTab()}`;   // خطة كورس بميعاد (مثلًا كورس أودو في ٤ أسابيع)
  if (tab === 'roadmaps') return html`${tabsBar(tab)}${roadmapsTab(location.hash.split('/')[3], S)}`;   // خرايط المسارات (من موقع Career Roadmaps)
  if (!E.followed(S).length && tab !== 'tracks') return html`${tabsBar('tracks')}${pickTracks(true)}`;
  return html`${tabsBar(tab)}${tab === 'plan' ? planTab() : tab === 'tracks' ? tracksTab() : tab === 'stats' ? statsTab() : todayTab()}`;
}

// ---------- النوافذ ----------
function followTrack(id) {
  const first = !E.followed(S).length;
  S.tracks[id] = { started: E.iso(new Date()), primary: first };
  commit();
  if (first) setupAvailability();
  else toast(T('Track added to your plan', 'التراك اتضاف لخطتك'));
}
function setupAvailability() {
  const m = modal({ title: T('How much time do you have?', 'عندك وقت قد إيه؟'), body: html`
    <p class="muted small">${T('Pick a daily amount — you can change each day later in Plan.', 'اختار وقت يومي — تقدر تغيّر كل يوم بعدين من «الخطة».')}</p>
    <div class="ln-quick">${[[20, T('Light', 'خفيف')], [30, T('Steady', 'ثابت')], [60, T('Serious', 'جد')], [120, T('Intensive', 'مكثّف')]].map(([v, l], i) => html`<button type="button" class="ln-q ${i === 2 ? 'on' : ''}" data-min="${v}"><b class="num">${mins(v)}</b><span class="small muted">${l}</span></button>`)}</div>
    <label class="ln-switch"><input type="checkbox" data-fri checked><span>${T('Friday is a rest day', 'الجمعة راحة')}</span></label>
    <div class="confirm-actions"><button type="button" class="btn btn-primary" data-go autofocus>${T('Build my plan', 'اعمل خطتي')}</button></div>` });
  let v = 60;
  m.el.addEventListener('click', e => {
    const q = e.target.closest('.ln-q'); if (q) { v = +q.dataset.min; $$('.ln-q', m.el).forEach(x => x.classList.toggle('on', x === q)); }
    if (e.target.closest('[data-go]')) {
      const fri = $('[data-fri]', m.el).checked;
      for (let d = 0; d < 7; d++) S.avail[d] = d === 5 && fri ? 0 : v;
      commit(); m.close(); toast(T('Your plan is ready', 'خطتك جاهزة'));
    }
  });
}
function quickLog(prefill = {}) {
  const tr = E.followed(S);
  const m = modal({ title: T('Log study', 'سجّل مذاكرة'), body: html`<form class="ln-form" novalidate>
    <div class="grid-2"><label class="field"><span class="label">${T('Minutes', 'الدقايق')}</span><input class="input" name="min" type="number" min="1" max="600" value="${prefill.min || 30}" required autofocus></label>
      <label class="field"><span class="label">${T('Day', 'اليوم')}</span><input class="input" name="date" type="date" value="${E.iso(new Date())}" max="${E.iso(new Date())}"></label></div>
    <label class="field"><span class="label">${T('What did you study?', 'ذاكرت إيه؟')}</span><input class="input" name="topic" maxlength="120" placeholder="${T('e.g. React hooks video', 'مثلًا فيديو عن React hooks')}"></label>
    ${tr.length ? html`<label class="field"><span class="label">${T('Track', 'التراك')}</span><select class="select" name="track"><option value="">${T('None', 'مالوش تراك')}</option>${tr.map(t => html`<option value="${t.id}">${tt(t.t)}</option>`)}</select></label>` : ''}
    <label class="field"><span class="label">${T('Note (optional)', 'ملاحظة (اختياري)')}</span><textarea class="textarea" name="note" rows="2" maxlength="500"></textarea></label>
    <p class="ln-err small" hidden></p>
    <div class="confirm-actions"><button type="submit" class="btn btn-primary">${T('Save', 'احفظ')}</button></div></form>` });
  $('form', m.el).addEventListener('submit', e => {
    e.preventDefault(); const f = new FormData(e.target), min = +f.get('min');
    if (!(min >= 1 && min <= 600)) { const er = $('.ln-err', m.el); er.hidden = false; er.textContent = T('Enter minutes between 1 and 600.', 'اكتب دقايق من ١ لـ ٦٠٠.'); return; }
    logSession({ min, topic: String(f.get('topic') || '').trim(), note: String(f.get('note') || '').trim(), date: f.get('date') || undefined });
    const t = f.get('track'); if (t) { S.sessions[S.sessions.length - 1].track = t; commit(); }
    m.close(); toast(T(`Logged ${min} min`, `اتسجّل ${mins(min)}`));
  });
}
function doneWithFeedback(id) {
  const l = E.lessonById(S, id); if (!l) return;
  const m = modal({ title: T('Nice — how was it?', 'برافو — كان عامل إزاي؟'), body: html`<p class="small muted">${tt(l.t)}</p>
    <p class="small muted">${T('Your answer tunes future time estimates and when it comes back for review.', 'إجابتك بتظبط وقت الدروس الجاية وإمتى يرجعلك للمراجعة.')}</p>
    <div class="ln-fb"><button type="button" class="btn" data-fb="hard">${T('Hard', 'صعب')}</button><button type="button" class="btn btn-primary" data-fb="ok" autofocus>${T('Fine', 'تمام')}</button><button type="button" class="btn" data-fb="easy">${T('Easy', 'سهل')}</button></div>` });
  m.el.addEventListener('click', e => {
    const b = e.target.closest('[data-fb]'); if (!b) return;
    const fb = b.dataset.fb, prevTimer = S.timer && S.timer.lessonId === id;
    if (prevTimer) stopTimer(true);
    const before = JSON.stringify({ done: S.done[id] || null, fb: S.fb[l.track] || null, sessions: S.sessions.length });
    E.markDone(S, id, fb); E.feedback(S, l.track, fb);
    if (!prevTimer && !S.sessions.some(x => x.lessonId === id && x.date === E.iso(new Date()))) logSession({ min: E.estimate(S, l), lessonId: id });
    commit(); m.close();
    toast(T('Lesson done', 'الدرس خلص'), { undo: () => { const b0 = JSON.parse(before); if (b0.done) S.done[id] = b0.done; else delete S.done[id]; if (b0.fb) S.fb[l.track] = b0.fb; else delete S.fb[l.track]; S.sessions.length = b0.sessions; commit(); } });
  });
}
function trackEditor(existing) {
  const t = existing || { id: 'c-' + Date.now().toString(36), t: ['', ''], icon: 'spark', skills: [], modules: [] };
  const text = (t.modules || []).map(m => '# ' + tt(m.t) + '\n' + m.lessons.map(l => `- ${tt(l.t)} | ${l.min} | ${(l.skills || []).join(', ')} | ${l.url || ''}`).join('\n')).join('\n\n');
  const m = modal({ wide: true, title: existing ? T('Edit track', 'عدّل التراك') : T('Build your own track', 'اعمل تراك بنفسك'), body: html`<form class="ln-form" novalidate>
    <label class="field"><span class="label">${T('Track name', 'اسم التراك')}</span><input class="input" name="name" required maxlength="80" value="${tt(t.t)}" autofocus></label>
    <label class="field"><span class="label">${T('Modules and lessons', 'الموديولات والدروس')}</span>
      <textarea class="textarea ln-code" name="body" rows="12" spellcheck="false" placeholder="# Module name&#10;- Lesson title | 45 | React, Hooks | https://…&#10;- Another lesson | 30">${text}</textarea>
      <span class="small muted">${T('One module per “# line”, one lesson per “- line”: title | minutes | skills | link. Order = study order.', 'كل موديول سطر يبدأ بـ «#» وكل درس سطر يبدأ بـ «-»: العنوان | الدقايق | المهارات | اللينك. الترتيب = ترتيب المذاكرة.')}</span></label>
    <p class="ln-err small" hidden></p>
    <div class="confirm-actions">${existing ? html`<button type="button" class="btn btn-ghost" data-del>${icon('trash', 14)}${T('Delete', 'امسح')}</button>` : ''}<button type="submit" class="btn btn-primary">${T('Save track', 'احفظ التراك')}</button></div></form>` });
  $('form', m.el).addEventListener('submit', e => {
    e.preventDefault(); const f = new FormData(e.target);
    const name = String(f.get('name') || '').trim(), parsed = parseTrackText(String(f.get('body') || ''), t.id);
    const er = $('.ln-err', m.el);
    if (!name) { er.hidden = false; er.textContent = T('Give the track a name.', 'اكتب اسم للتراك.'); return; }
    if (!parsed.length || !parsed.some(x => x.lessons.length)) { er.hidden = false; er.textContent = T('Add at least one lesson (a line starting with “-”).', 'ضيف درس واحد على الأقل (سطر يبدأ بـ «-»).'); return; }
    const nt = { ...t, t: [name, name], modules: parsed, skills: [...new Set(parsed.flatMap(x => x.lessons.flatMap(l => l.skills)))].slice(0, 8) };
    const i = S.custom.findIndex(x => x.id === t.id); if (i >= 0) S.custom[i] = nt; else S.custom.push(nt);
    if (!existing) { S.tracks[nt.id] = { started: E.iso(new Date()), primary: !E.followed(S).length }; }
    commit(); m.close(); toast(T('Track saved', 'التراك اتحفظ'));
  });
  const del = $('[data-del]', m.el);
  if (del) del.onclick = async () => {
    if (!(await confirmBox(T('Delete this track and its progress?', 'تمسح التراك ده وتقدّمه؟'), { danger: true, ok: T('Delete', 'امسح') }))) return;
    S.custom = S.custom.filter(x => x.id !== t.id); delete S.tracks[t.id]; commit(); m.close();
  };
}
export function parseTrackText(text, tid = 'c-x') {
  const mods = []; let cur = null, n = 0;
  String(text).split(/\r?\n/).forEach(line => {
    const s = line.trim(); if (!s) return;
    if (s.startsWith('#')) { cur = { id: tid + '-m' + mods.length, t: [s.replace(/^#+\s*/, ''), s.replace(/^#+\s*/, '')], lessons: [] }; mods.push(cur); return; }
    if (/^[-*•]/.test(s)) {
      if (!cur) { cur = { id: tid + '-m0', t: ['Lessons', 'الدروس'], lessons: [] }; mods.push(cur); }
      const [title, min, skills, url] = s.replace(/^[-*•]\s*/, '').split('|').map(x => (x || '').trim());
      if (!title) return;
      const safeUrl = /^https?:\/\//i.test(url || '') ? url : '';
      cur.lessons.push({ id: tid + '-l' + (n++), t: [title, title], min: Math.min(600, Math.max(5, +min || 30)), skills: (skills || '').split(',').map(x => x.trim()).filter(Boolean), url: safeUrl });
    }
  });
  return mods;
}
function importTrack() {
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
  inp.onchange = () => {
    const f = inp.files[0]; if (!f) return;
    f.text().then(txt => {
      const o = JSON.parse(txt);
      if (!o || !Array.isArray(o.modules) || !o.modules.length) throw new Error('bad');
      const id = 'c-' + Date.now().toString(36);
      const clean = { id, t: Array.isArray(o.t) ? o.t.map(String) : [String(o.name || o.t || 'Track'), String(o.name || o.t || 'Track')], icon: 'spark', level: ['Imported', 'مستورد'],
        skills: (o.skills || []).map(String).slice(0, 8),
        modules: o.modules.map((m, mi) => ({ id: id + '-m' + mi, t: Array.isArray(m.t) ? m.t.map(String) : [String(m.t || m.name || ''), String(m.t || m.name || '')],
          lessons: (m.lessons || []).map((l, li) => ({ id: id + '-l' + mi + '_' + li, t: Array.isArray(l.t) ? l.t.map(String) : [String(l.t || l.title || ''), String(l.t || l.title || '')],
            min: Math.min(600, Math.max(5, +l.min || 30)), skills: (l.skills || []).map(String), url: /^https?:\/\//i.test(l.url || '') ? l.url : '' })) })) };
      S.custom.push(clean); S.tracks[id] = { started: E.iso(new Date()), primary: !E.followed(S).length }; commit();
      toast(T('Track imported', 'التراك اتستورد'));
    }).catch(() => toast(T('That file isn’t a track export.', 'الملف ده مش ملف تراك.'), { kind: 'err' }));
  };
  inp.click();
}

// ---------- mount ----------
export function mount(el, ctx) {
  S = E.load();
  el.classList.add('learn');
  const tabOf = () => ((location.hash.split('/')[2] || 'today').split('?')[0]);
  const subOf = () => location.hash.split('/').slice(3).join('/');
  let tab = tabOf(), sub = subOf();
  const paint = () => {
    const y = scrollY; render(el, page(tab)); if (Math.abs(scrollY - y) > 2) scrollTo(0, y);
    if (tab === 'roadmaps') afterPaint(el);
    const err = el.querySelector('.ln-err'); void err;
  };
  paint();
  armReminder();
  try { if (sessionStorage.getItem('jh:learnLog')) { sessionStorage.removeItem('jh:learnLog'); setTimeout(() => quickLog(), 0); } } catch (_) {}
  const onHash = () => { if (!location.hash.startsWith('#/learn')) return; const t = tabOf(), u = subOf(); if (t !== tab || u !== sub) { const moved = tab === 'roadmaps' && t === 'roadmaps' && u.split('?')[0] !== sub.split('?')[0]; tab = t; sub = u; paint(); if (moved) scrollTo(0, 0); } };
  addEventListener('hashchange', onHash);
  const onLog = () => quickLog(); addEventListener('jh:learnlog', onLog);
  const offRm = bindRoadmaps(el, { getL: () => S, commitL: commit, repaint: () => paint() });
  const offL = store.on('learn', () => paint());
  const offCo = store.on('course', () => { if (tab === 'course') paint(); });
  const offCb = bindCourse(el, { repaint: () => paint() });
  const offC = store.on('change', () => { if (tab === 'today') paint(); });
  const offP = store.on('pref', () => { if (tab === 'today') paint(); });
  // التايمر: تحديث الأرقام بس كل ثانية (من غير إعادة رسم كاملة)
  const tick = setInterval(() => {
    if (!S.timer) return;
    const i = timerInfo(S.timer), c = el.querySelector('[data-clock]'), f = el.querySelector('[data-focus]');
    if (i.done && S.timer.running) {
      nextPhase();
      try { if ('Notification' in window && Notification.permission === 'granted') new Notification(S.timer.phase === 'break' ? T('Break time', 'وقت الاستراحة') : T('Back to focus', 'ارجع ركّز'), { tag: 'jh-pomo' }); } catch (_) {}
      return;
    }
    if (c) c.textContent = String(Math.floor(i.left / 60e3)).padStart(2, '0') + ':' + String(Math.floor(i.left % 60e3 / 1e3)).padStart(2, '0');
    if (f) f.textContent = T('Studied', 'ذاكرت') + ' ' + mins(Math.round(i.focusMs / 60e3));
  }, 1000);

  el.addEventListener('toggle', e => {
    const d = e.target; if (!d.matches || !d.matches('details.ln-trk')) return;
    if (d.open) OPEN.add(d.dataset.tid); else OPEN.delete(d.dataset.tid);
  }, true);
  el.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.avail != null) { S.avail[t.dataset.avail] = +t.value; commit(); }
    else if (t.dataset.a === 'target') { S.target = t.value || null; commit(); }
    else if (t.dataset.a === 'remtime') { S.remind.time = t.value || '20:00'; commit(); armReminder(); }
    else if (t.dataset.a === 'remind') {
      if (t.checked && 'Notification' in window && Notification.permission !== 'granted') {
        Notification.requestPermission().then(p => {
          S.remind.on = p === 'granted'; commit(); armReminder();
          if (p !== 'granted') toast(T('Notifications are blocked in your browser settings.', 'الإشعارات مقفولة من إعدادات المتصفح.'), { kind: 'err' });
        });
      } else if (t.checked && !('Notification' in window)) { t.checked = false; toast(T('This browser can’t show notifications.', 'المتصفح ده مابيعرضش إشعارات.'), { kind: 'err' }); }
      else { S.remind.on = t.checked; commit(); armReminder(); }
    } else if (t.dataset.a === 'toggle') {
      const id = t.dataset.id;
      if (t.checked) { E.markDone(S, id, 'ok'); } else { delete S.done[id]; }
      commit();
    }
  });
  el.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b || b.tagName === 'INPUT') return;
    const a = b.dataset.a, id = b.dataset.id;
    if (a === 'follow') followTrack(id);
    else if (a === 'unfollow') {
      const t = E.findTrack(S, id);
      if (!(await confirmBox(T(`Stop “${tt(t.t)}”? Your progress is kept.`, `توقّف «${tt(t.t)}»؟ تقدّمك هيفضل محفوظ.`), { ok: T('Stop', 'وقّف') }))) return;
      const wasP = S.tracks[id].primary; delete S.tracks[id];
      const rest = Object.keys(S.tracks); if (wasP && rest.length) S.tracks[rest[0]].primary = true;
      commit();
    } else if (a === 'primary') { Object.keys(S.tracks).forEach(k => { S.tracks[k].primary = k === id; }); commit(); }
    else if (a === 'start') startTimer(id);
    else if (a === 'pause') pauseTimer();
    else if (a === 'resume') { S.timer.running = true; S.timer.since = Date.now(); commit(); }
    else if (a === 'phase') nextPhase();
    else if (a === 'stop') stopTimer();
    else if (a === 'done') doneWithFeedback(id);
    else if (a === 'rv') { E.review(S, id, b.dataset.fb); logSession({ min: 5, lessonId: id }); toast(T('Review saved', 'المراجعة اتسجّلت')); }
    else if (a === 'log') quickLog();
    else if (a === 'quick20') { const q = E.queue(S)[0]; if (q) startTimer(q.id); else quickLog({ min: 20 }); }
    else if (a === 'boost') { const ids = String(b.dataset.ids || '').split(',').filter(Boolean); S.boost = [...new Set([...ids, ...(S.boost || [])])]; commit(); toast(T('Moved to the top of your plan', 'اتنقلت لأول خطتك')); }
    else if (a === 'followboost') { const tid = b.dataset.track; if (!S.tracks[tid]) S.tracks[tid] = { started: E.iso(new Date()), primary: !E.followed(S).length }; S.boost = [...new Set([...(b.dataset.ids || '').split(','), ...(S.boost || [])])]; commit(); toast(T('Track added — the lesson is first in your plan', 'التراك اتضاف — والدرس أول خطتك')); }
    else if (a === 'addskill') {
      const k = b.dataset.skill, cur = String(store.pref('mySkills', '') || '').split(/[,\n]/).map(x => x.trim()).filter(Boolean);
      if (!cur.some(x => E.norm(x) === E.norm(k))) store.setPref('mySkills', cur.concat(k).join(', '));
      toast(T(`${k} added to your skills`, `${k} اتضافت لمهاراتك`)); paint();
    }
    else if (a === 'custom') trackEditor();
    else if (a === 'edit') trackEditor(S.custom.find(x => x.id === id));
    else if (a === 'import') importTrack();
    else if (a === 'export') { const t = E.findTrack(S, id); download('track-' + id + '.json', JSON.stringify({ app: 'job-hunter-track', v: 1, t: t.t, skills: t.skills, modules: t.modules }, null, 2), 'application/json'); }
  });
  return () => { clearInterval(tick); removeEventListener('hashchange', onHash); removeEventListener('jh:learnlog', onLog); offRm(); offL(); offC(); offP(); offCo(); offCb(); };
}
