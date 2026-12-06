// course-view.js — تبويب «خطة كورس» جوه التعلّم + كارت «مذاكرة النهارده» في الصفحة الرئيسية.
import * as C from './course.js';
import { T, isAr, num, fmtDate } from '../i18n.js';
import { html, raw, render, icon, toast, modal, confirmBox, $, $$ } from '../ui.js';

const WD = () => isAr() ? ['الأحد', 'الاتنين', 'التلات', 'الأربع', 'الخميس', 'الجمعة', 'السبت'] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WD_ORDER = [6, 0, 1, 2, 3, 4, 5];   // الأسبوع بيبدأ السبت (زي باقي التطبيق)
const mins = n => isAr() ? (n === 1 ? 'دقيقة' : n === 2 ? 'دقيقتين' : num(n) + ' دقيقة') : n + ' min';
export const dur = n => { n = Math.round(n); if (n < 60) return mins(n); const h = Math.floor(n / 60), m = n % 60; return isAr() ? num(h) + ' س' + (m ? ' ' + num(m) + ' د' : '') : h + 'h' + (m ? ' ' + m + 'm' : ''); };
const ctitle = c => isAr() && c.titleAr ? c.titleAr : c.title;
const ititle = it => isAr() && it.titleAr ? it.titleAr : it.title;
const KIND = { video: ['Video', 'فيديو', 'play'], file: ['File', 'ملف', 'file'], task: ['Exercise', 'تمرين', 'edit'], exam: ['Exam', 'امتحان', 'check'], practice: ['Practice', 'تطبيق', 'spark'], checkpoint: ['Checkpoint', 'محطة', 'flag'], review: ['Review', 'مراجعة', 'refresh'] };
const kindTag = k => { const x = KIND[k] || KIND.video; return html`<span class="cp-kind k-${k}">${T(x[0], x[1])}</span>`; };
const longDay = d => fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' });

// ---------- الصفحة ----------
export function courseTab() {
  const st = C.load(), c = C.active(st);
  return c ? main(st, c) : intro(st);
}

function intro() {
  const t = C.bootcampTemplate(), n = t.sections.reduce((a, s) => a + s.items.filter(i => i.kind !== 'practice' && i.kind !== 'checkpoint' && i.kind !== 'review').length, 0);
  return html`<section class="cp" data-cp-root>
    <div class="cp-hero card card-pad">
      <p class="cp-eyebrow small muted">${T('Course plan', 'خطة كورس')}</p>
      <h2 class="cp-h">${T('Finish a course by a date you pick', 'خلّص كورس في الميعاد اللي تختاره')}</h2>
      <p class="muted">${T('Lessons split across your days by how much time you have each day — with practice blocks, weekly checkpoints, one task per study day, and a replan when you fall behind.',
        'الدروس بتتوزع على أيامك على قد وقتك كل يوم — مع وقت تطبيق، ومحطة كل أسبوع، ومهمة لكل يوم مذاكرة، وإعادة توزيع لو اتأخرت.')}</p>
    </div>
    <div class="cp-tpl card card-pad">
      <div class="cp-tpl-main">
        <h3>${ctitle(t)}</h3>
        <p class="small muted"><span class="num">${num(n)}</span> ${T('lessons', 'درس')} · ${T('8 sections', '٨ أقسام')} · <a href="${t.url}" target="_blank" rel="noopener">${T('Course page', 'صفحة الكورس')} ${icon('external', 12)}</a></p>
        <ul class="cp-tpl-pts small">
          <li>${T('Odoo Business is skipped — you already know it', 'Odoo Business متشال — إنت فاهمه')}</li>
          <li>${T('Starts at Python · Session 2 part 4', 'بيبدأ من بايثون · Session 2 part 4')}</li>
          <li>${T('4 weeks · 75 min Sun–Thu, 4 h Fri & Sat', '٤ أسابيع · ٧٥ دقيقة من الأحد للخميس، و٤ ساعات الجمعة والسبت')}</li>
        </ul>
      </div>
      <div class="cp-tpl-act"><button type="button" class="btn btn-primary" data-c="start-tpl">${icon('play', 16)}${T('Start this plan', 'ابدأ الخطة دي')}</button></div>
    </div>
    <div class="cp-imp card card-pad">
      <div><h3>${T('Another course?', 'كورس تاني؟')}</h3><p class="small muted">${T('Paste its lesson list — one lesson per line, sections end with “:”. Durations like “25 min” or “12:30” are picked up.', 'الزق قايمة دروسه — درس في كل سطر، والقسم بينتهي بـ «:». المدد زي «25 min» أو «12:30» بتتقري لوحدها.')}</p></div>
      <button type="button" class="btn" data-c="import">${icon('upload', 16)}${T('Import a course', 'استورد كورس')}</button>
    </div>
  </section>`;
}

function ring(pct, size = 64) {
  const r = (size - 8) / 2, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
  return raw(`<svg class="cp-ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--sunken)" stroke-width="7"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--primary)" stroke-width="7" stroke-linecap="round"
      stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`);
}
export function paceChip(p) {
  const txt = p.state === 'done' ? T('Finished', 'خلص') : p.state === 'behind' ? T(`Behind by ${dur(p.behind)}`, `متأخر ${dur(p.behind)}`) : p.state === 'ahead' ? T(`Ahead by ${dur(p.ahead)}`, `سابق بـ ${dur(p.ahead)}`) : T('On track', 'ماشي في الميعاد');
  return html`<span class="cp-pace s-${p.state}" data-pace="${p.state}">${txt}</span>`;
}
function itemRow(c, it, { upto = true, day = '' } = {}) {
  return html`<li class="cp-it${it.done ? ' done' : ''}" data-it="${it.id}">
    <label class="cp-check"><input type="checkbox" data-ci="${it.id}" ${it.done ? raw('checked') : ''}><span class="cp-box">${icon('check', 13)}</span>
      <span class="cp-it-t" dir="auto">${ititle(it)}</span></label>
    <span class="cp-it-m">${kindTag(it.kind)}<span class="num small muted">${mins(it.min)}</span>
      ${upto && !it.done ? html`<button type="button" class="cp-upto" data-c="upto" data-id="${it.id}" title="${T('Mark everything up to here as done', 'علّم كل اللي قبله لحد هنا خلص')}" aria-label="${T('Done up to here', 'خلصت لحد هنا')}: ${it.title}">${icon('chevron', 13)}${T('up to here', 'لحد هنا')}</button>` : ''}</span>
  </li>`;
}

function main(st, c) {
  const today = C.todayIso(), p = C.progress(c), pc = C.pace(c, today), need = C.neededPerDay(c, today);
  const days = C.planDays(c), todays = C.dayItems(c, today);
  const nextDay = days.find(d => d > today && C.dayItems(c, d).some(x => !x.done));
  const late = pc.projected > c.deadline && p.left > 0;
  const suggest = pc.state === 'behind' && (pc.behindDays >= 2 || pc.behind >= 60);
  const others = st.courses.filter(x => x.id !== c.id);
  return html`<section class="cp" data-cp-root data-course="${c.id}">
    <div class="cp-head card card-pad">
      <div class="cp-ringbox">${ring(p.pct)}<b class="num cp-pct">${num(p.pct)}%</b></div>
      <div class="cp-head-main">
        <h2 class="cp-h" dir="auto">${ctitle(c)}</h2>
        <p class="small muted cp-meta"><span><span class="num">${num(p.doneCount)}</span>/${num(p.count)} ${T('lessons', 'درس')}</span>
          <span>${dur(p.done)} / ${dur(p.total)}</span>
          <span>${T('Deadline', 'الميعاد')}: <b>${longDay(c.deadline)}</b></span></p>
        <p class="cp-chips">${paceChip(pc)}
          <span class="cp-fin small${late ? ' late' : ''}" data-finish="${pc.projected}">${T('Finish', 'هتخلص')}: <b>${longDay(pc.projected)}</b></span></p>
      </div>
      <div class="cp-head-act">
        ${c.url ? html`<a class="btn btn-primary" href="${c.url}" target="_blank" rel="noopener" data-c="open">${icon('play', 16)}${T('Open course', 'افتح الكورس')}</a>` : ''}
        <button type="button" class="btn" data-c="replan">${icon('refresh', 16)}${T('Replan from today', 'وزّع من النهارده')}</button>
        <button type="button" class="icon-btn" data-c="settings" aria-label="${T('Plan settings', 'إعدادات الخطة')}" title="${T('Plan settings', 'إعدادات الخطة')}">${icon('settings', 18)}</button>
      </div>
    </div>
    ${suggest ? html`<div class="cp-alert card card-pad" role="status" data-behind>
      <p><b>${T(`You’re ${dur(pc.behind)} behind`, `إنت متأخر ${dur(pc.behind)}`)}</b> — ${T('spread what’s left over the remaining days so you still make the deadline.', 'وزّع الباقي على الأيام اللي فاضلة علشان تلحق الميعاد.')}</p>
      <button type="button" class="btn btn-primary" data-c="replan">${T('Replan now', 'وزّع دلوقتي')}</button></div>` : ''}
    ${need.short > 0 ? html`<div class="cp-alert warn card card-pad" role="status" data-short>
      <p>${T(`Your available time is ${dur(need.short)} short of the deadline. Add time on some days, or move the deadline.`, `وقتك المتاح ناقص ${dur(need.short)} عن الميعاد. زوّد وقت في كام يوم أو أخّر الميعاد.`)}</p>
      <button type="button" class="btn" data-c="settings">${T('Adjust', 'عدّل')}</button></div>` : ''}

    <div class="cp-grid">
      <section class="card card-pad cp-today" aria-labelledby="cp-today-h">
        <h3 id="cp-today-h" class="section-title">${T('Today', 'النهارده')} <span class="muted small">${longDay(today)}</span></h3>
        ${todays.length ? html`<p class="small muted">${T('Day', 'يوم')} <span class="num">${num(C.dayNo(c, today))}</span> · ${dur(todays.filter(x => !x.done).reduce((a, x) => a + x.min, 0))} ${T('left', 'باقي')}</p>
          <ul class="cp-list">${todays.map(it => itemRow(c, it))}</ul>`
          : html`<p class="muted">${p.left === 0 ? T('Course finished — well done!', 'الكورس خلص — برافو!') : T('Nothing planned today.', 'مفيش مذاكرة متخططة النهارده.')}
            ${nextDay ? html`${T(' Next:', ' الجاي:')} <b>${longDay(nextDay)}</b> — ${C.dayLabel(c, nextDay, isAr())}` : ''}</p>`}
      </section>
      <section class="card card-pad cp-secs" aria-labelledby="cp-sec-h">
        <h3 id="cp-sec-h" class="section-title">${T('Sections', 'الأقسام')}</h3>
        <ul class="cp-seclist">${c.sections.map((s, i) => { const live = s.items, d = live.filter(x => x.done).length, m = live.reduce((a, x) => a + x.min, 0); const pct = live.length ? Math.round(d / live.length * 100) : 0;
          return html`<li class="${s.skip ? 'skipped' : ''}"><div class="cp-sec-t"><b dir="auto">${s.title}</b>
            <span class="small muted">${s.skip ? (s.known ? T('Skipped — you know this', 'متشال — إنت فاهمه') : T('Skipped', 'متشال')) : html`<span class="num">${num(d)}/${num(live.length)}</span> · ${dur(m)}`}</span></div>
            ${s.skip ? '' : html`<span class="cp-bar" aria-hidden="true"><i style="width:${pct}%"></i></span>`}
            <button type="button" class="btn btn-sm" data-c="skip" data-i="${i}">${s.skip ? T('Include', 'ضمّه') : T('Skip', 'شيله')}</button></li>`; })}</ul>
      </section>
    </div>

    <section class="cp-weeks" aria-labelledby="cp-w-h">
      <h3 id="cp-w-h" class="section-title">${T('Your weeks', 'أسابيعك')}</h3>
      ${weeks(c, today)}
    </section>
    <p class="cp-foot small muted">${T('Each study day is also a task in', 'كل يوم مذاكرة كمان مهمة في')} <a href="#/tasks">${T('Tasks', 'المهام')}</a>.
      ${others.length ? html` · ${T('Other plans:', 'خطط تانية:')} ${others.map(o => html`<button type="button" class="linklike" data-c="switch" data-id="${o.id}">${ctitle(o)}</button> `)}` : ''}
      · <button type="button" class="linklike" data-c="import">${T('Add another course', 'ضيف كورس تاني')}</button></p>
  </section>`;
}

function weeks(c, today) {
  const days = C.planDays(c); if (!days.length) return html`<p class="muted">${T('Nothing left to plan.', 'مفيش حاجة فاضلة.')}</p>`;
  const start = c.startDate < days[0] ? c.startDate : days[0];
  const W = new Map();
  days.forEach(d => { const w = Math.floor(C.diffDays(start, d) / 7); if (!W.has(w)) W.set(w, []); W.get(w).push(d); });
  return html`<div class="cp-wk-list">${[...W.entries()].map(([w, ds]) => {
    const from = C.addDays(start, w * 7), to = C.addDays(from, 6);
    const its = ds.flatMap(d => C.dayItems(c, d)), m = its.reduce((a, x) => a + x.min, 0), dm = its.filter(x => x.done).reduce((a, x) => a + x.min, 0);
    const cur = today >= from && today <= to, past = to < today, over = from > c.deadline;
    const cps = its.filter(x => x.kind === 'checkpoint');
    return html`<details class="cp-wk card${cur ? ' current' : ''}${over ? ' over' : ''}" ${cur || (!past && w === 0) ? raw('open') : ''} data-week="${w + 1}">
      <summary><span class="cp-wk-t"><b>${T('Week', 'الأسبوع')} ${num(w + 1)}</b><span class="small muted">${fmtDate(from)} – ${fmtDate(to)}${over ? ' · ' + T('after deadline', 'بعد الميعاد') : ''}</span></span>
        <span class="cp-wk-r"><span class="num small">${dur(dm)} / ${dur(m)}</span><span class="cp-bar" aria-hidden="true"><i style="width:${m ? Math.round(dm / m * 100) : 0}%"></i></span></span></summary>
      ${cps.length ? html`<p class="cp-wk-cp small">${icon('flag', 14)}${cps.map(x => ititle(x)).join(' · ')}</p>` : ''}
      <ol class="cp-days">${ds.map(d => { const di = C.dayItems(c, d), allDone = di.every(x => x.done);
        return html`<li class="cp-day${d === today ? ' today' : ''}${allDone ? ' done' : ''}${d < today && !allDone ? ' missed' : ''}" data-day="${d}">
          <p class="cp-day-h"><b>${longDay(d)}</b><span class="small muted">${T('Day', 'يوم')} ${num(C.dayNo(c, d))} · ${dur(C.dayMin(c, d))}</span>${d === today ? html`<span class="tag">${T('Today', 'النهارده')}</span>` : ''}</p>
          <ul class="cp-list">${di.map(it => itemRow(c, it, { upto: d <= today }))}</ul></li>`; })}</ol>
    </details>`; })}</div>`;
}

// ---------- نافذة البداية / الإعدادات ----------
function setupForm(src, { course, imported } = {}) {
  const d = src.defaults || { weeks: 4, skip: [], from: null, avail: [75, 75, 75, 75, 75, 240, 240] };
  const deadline = course ? course.deadline : C.addDays(C.todayIso(), d.weeks * 7 - 1);
  const avail = course ? course.studyDays : d.avail;
  const skip = course ? course.sections.filter(s => s.skip).map(s => s.title) : d.skip;
  const all = src.sections.flatMap(s => s.items.map(it => ({ ...it, sec: s.title })));
  const fromSel = course ? (C.liveItems(course).find(x => !x.done) || {}).title : d.from;
  return html`<form class="cp-form" novalidate>
    ${imported ? html`<div class="grid-2"><div class="field"><label for="cp-tt">${T('Course name', 'اسم الكورس')}</label><input class="input" id="cp-tt" name="title" dir="auto" required maxlength="120" value="${src.title || ''}"></div>
      <div class="field"><label for="cp-url">${T('Course link (optional)', 'لينك الكورس (اختياري)')}</label><input class="input" id="cp-url" name="url" type="url" dir="ltr" value="${src.url || ''}" placeholder="https://"></div></div>` : ''}
    <div class="grid-2">
      <div class="field"><label for="cp-dl">${T('Finish by', 'خلّص قبل')}</label><input class="input" type="date" id="cp-dl" name="deadline" required value="${deadline}" min="${C.todayIso()}"></div>
      <div class="field"><label for="cp-from">${T('Where are you now?', 'إنت واقف فين؟')}</label><select class="select" id="cp-from" name="from">
        ${src.sections.map(s => html`<optgroup label="${s.title}">${s.items.map(it => html`<option value="${it.title}" ${it.title === fromSel ? raw('selected') : ''}>${it.title}</option>`)}</optgroup>`)}</select>
        <p class="small muted">${T('Everything before it counts as done.', 'كل اللي قبله بيتحسب خلص.')}</p></div>
    </div>
    <fieldset class="cp-fs"><legend>${T('Sections to skip', 'أقسام تشيلها')}</legend>
      <div class="cp-skips">${src.sections.map(s => html`<label class="cp-skip"><input type="checkbox" name="skip" value="${s.title}" ${skip.includes(s.title) ? raw('checked') : ''}><span dir="auto">${s.title}${s.known ? html` <span class="small muted">— ${T('you know this', 'إنت فاهمه')}</span>` : s.optional ? html` <span class="small muted">— ${T('optional', 'اختياري')}</span>` : ''}</span></label>`)}</div></fieldset>
    <fieldset class="cp-fs"><legend>${T('Minutes you can study each day', 'دقايق المذاكرة كل يوم')}</legend>
      <div class="cp-avail">${WD_ORDER.map(i => html`<label class="cp-av"><span class="small">${WD()[i]}</span><input class="input num" type="number" inputmode="numeric" min="0" max="720" step="5" name="d${i}" value="${avail[i]}"></label>`)}</div>
      <p class="small muted" data-cp-sum></p></fieldset>
    <p class="cp-err small" role="alert" hidden></p>
    <div class="confirm-actions">${course ? html`<button type="button" class="btn btn-danger-ghost" data-del>${icon('trash', 15)}${T('Delete plan', 'امسح الخطة')}</button><span class="grow"></span>` : ''}
      <button type="button" class="btn" data-cancel>${T('Cancel', 'إلغاء')}</button>
      <button type="submit" class="btn btn-primary">${course ? T('Save and replan', 'احفظ ووزّع') : T('Make my plan', 'اعمل الخطة')}</button></div>
  </form>`;
}
function openSetup(src, { course, imported, onDone } = {}) {
  const m = modal({ title: course ? T('Plan settings', 'إعدادات الخطة') : T('Set up your plan', 'جهّز خطتك'), wide: true, body: setupForm(src, { course, imported }) });
  const f = $('form', m.el), err = $('.cp-err', f), sum = $('[data-cp-sum]', f);
  const read = () => ({ deadline: f.deadline.value, from: f.from.value, skip: $$('input[name=skip]:checked', f).map(x => x.value), avail: [0, 1, 2, 3, 4, 5, 6].map(i => +f['d' + i].value || 0) });
  const total = () => { const v = read(); let need = 0, found = !v.from; src.sections.forEach(s => s.items.forEach(it => { if (it.title === v.from) found = true; if (found && !v.skip.includes(s.title)) need += it.min; })); let have = 0; for (let d = C.todayIso(); d <= v.deadline; d = C.addDays(d, 1)) have += v.avail[C.day(d).getDay()]; return { need, have }; };
  const upd = () => { const { need, have } = total(); sum.textContent = T(`Needs about ${dur(need)} · you have ${dur(have)} before the deadline`, `محتاج حوالي ${dur(need)} · وعندك ${dur(have)} قبل الميعاد`) + (need > have ? T(' — not enough', ' — مش كفاية') : ''); sum.classList.toggle('late', need > have); };
  if (course) { const done = C.items(course).filter(x => x.done).length; void done; }
  f.addEventListener('input', upd); upd();
  $('[data-cancel]', f).onclick = () => m.close();
  const del = $('[data-del]', f);
  if (del) del.onclick = async () => { if (!(await confirmBox(T('Delete this plan and its open tasks?', 'تمسح الخطة دي ومهامها اللي لسه؟'), { ok: T('Delete', 'امسح'), danger: true }))) return; m.close(); const st = C.load(); const c = st.courses.find(x => x.id === course.id); if (c) C.removeCourse(st, c); toast(T('Plan deleted', 'الخطة اتمسحت')); onDone && onDone(); };
  f.addEventListener('submit', e => {
    e.preventDefault(); const v = read();
    if (!v.deadline || v.deadline < C.todayIso()) { err.hidden = false; err.textContent = T('Pick a date from today on.', 'اختار ميعاد من النهارده ورايح.'); return; }
    if (!v.avail.some(x => x > 0)) { err.hidden = false; err.textContent = T('Add study time on at least one day.', 'حط وقت مذاكرة ليوم واحد على الأقل.'); return; }
    if (imported && !f.title.value.trim()) { err.hidden = false; err.textContent = T('Give the course a name.', 'اكتب اسم الكورس.'); return; }
    const st = C.load();
    if (course) {
      const c = st.courses.find(x => x.id === course.id);
      c.deadline = v.deadline; c.studyDays = v.avail; c.sections.forEach(s => { s.skip = v.skip.includes(s.title); });
      let hit = false; C.liveItems(c).forEach(it => { if (it.title === v.from) hit = true; if (!hit && !it.done) { it.done = true; it.doneAt = null; it.before = true; } else if (hit && it.before) { it.done = false; delete it.before; } });
      C.replan(st, c); toast(T('Plan updated', 'الخطة اتحدّثت'));
    } else {
      const c = C.createCourse(st, src, { ...v, title: imported ? f.title.value.trim() : undefined, url: imported ? (/^https?:\/\//i.test(f.url.value) ? f.url.value : '') : undefined });
      C.syncTasks(c); C.save(st);
      const n = C.planDays(c).length;
      toast(T(`Plan ready — ${n} study days, one task each`, `الخطة جاهزة — ${num(n)} يوم مذاكرة، ولكل يوم مهمة`));
    }
    m.close(); onDone && onDone();
  });
}
function openImport(onDone) {
  const m = modal({ title: T('Import a course', 'استورد كورس'), wide: true, body: html`<form class="cp-form" novalidate>
    <div class="field"><label for="cp-txt">${T('Lesson list', 'قايمة الدروس')}</label>
      <textarea class="textarea" id="cp-txt" name="txt" rows="10" dir="auto" required placeholder="${T('Python basics:\nVariables 12:30\nLoops 25 min\nHomework - loops.py\n# Django\nModels 40 min', 'أساسيات بايثون:\nالمتغيرات 12:30\nالتكرار 25 min\nواجب - loops.py\n# جانجو\nالموديلز 40 min')}"></textarea>
      <p class="small muted">${T('Sections: a line that ends with “:” or starts with “#”. Lessons without a duration get 20 min (files 8, exercises 30).', 'الأقسام: سطر بينتهي بـ «:» أو بيبدأ بـ «#». الدرس من غير مدة بياخد ٢٠ دقيقة (الملف ٨، والتمرين ٣٠).')}</p></div>
    <p class="small" data-prev></p><p class="cp-err small" role="alert" hidden></p>
    <div class="confirm-actions"><button type="button" class="btn" data-cancel>${T('Cancel', 'إلغاء')}</button><button type="submit" class="btn btn-primary">${T('Next', 'التالي')}</button></div></form>` });
  const f = $('form', m.el), prev = $('[data-prev]', f), err = $('.cp-err', f);
  f.txt.addEventListener('input', () => { const s = C.parseCurriculum(f.txt.value), n = s.reduce((a, x) => a + x.items.length, 0), mm = s.reduce((a, x) => a + x.items.reduce((b, i) => b + i.min, 0), 0); prev.textContent = n ? T(`${s.length} sections · ${n} lessons · ${dur(mm)}`, `${num(s.length)} قسم · ${num(n)} درس · ${dur(mm)}`) : ''; });
  $('[data-cancel]', f).onclick = () => m.close();
  f.addEventListener('submit', e => {
    e.preventDefault(); const secs = C.parseCurriculum(f.txt.value);
    if (!secs.length) { err.hidden = false; err.textContent = T('Paste at least one lesson.', 'الزق درس واحد على الأقل.'); return; }
    m.close();
    openSetup({ title: '', url: '', sections: secs, defaults: { weeks: 4, skip: [], from: secs[0].items[0].title, avail: [60, 60, 60, 60, 60, 120, 120] } }, { imported: true, onDone });
  });
}

// ---------- الأحداث ----------
export function bindCourse(el, { repaint }) {
  const onChange = e => {
    const t = e.target; if (!t.dataset || t.dataset.ci == null || !t.closest('[data-cp-root]')) return;
    const st = C.load(), c = C.active(st); if (!c) return;
    C.setDone(st, c, [t.dataset.ci], t.checked);
    const it = C.itemById(c, t.dataset.ci);
    if (t.checked && C.progress(c).left === 0) toast(T('Course finished — congratulations!', 'الكورس خلص — مبروك!'));
    else if (t.checked) toast(T(`Done — ${dur(it.min)} logged`, `خلص — اتسجّل ${dur(it.min)}`), { undo: () => { const s2 = C.load(), c2 = C.active(s2); C.setDone(s2, c2, [it.id], false); } });
  };
  const onClick = async e => {
    const b = e.target.closest('[data-c]'); if (!b || !b.closest('[data-cp-root]') || b.tagName === 'A' && b.dataset.c === 'open') return;
    const a = b.dataset.c, st = C.load(), c = C.active(st);
    if (a === 'start-tpl') openSetup(C.bootcampTemplate(), { onDone: repaint });
    else if (a === 'import') openImport(repaint);
    else if (!c) return;
    else if (a === 'replan') { C.replan(st, c); toast(T('Replanned from today', 'اتوزّعت من النهارده')); }
    else if (a === 'settings') openSetup(c.tpl === 'odoo-bootcamp' ? C.bootcampTemplate() : { sections: c.sections, defaults: null }, { course: c, onDone: repaint });
    else if (a === 'upto') {
      const before = C.liveItems(c).filter(x => !x.done).map(x => x.id);
      C.doneUpTo(st, c, b.dataset.id);
      toast(T('Marked done up to here', 'اتعلّم خلص لحد هنا'), { undo: () => { const s2 = C.load(), c2 = C.active(s2); C.setDone(s2, c2, before.filter(id => C.itemById(c2, id).done), false); } });
    } else if (a === 'skip') { const s = c.sections[+b.dataset.i]; s.skip = !s.skip; C.replan(st, c); toast(s.skip ? T('Section skipped — plan updated', 'القسم اتشال — الخطة اتحدّثت') : T('Section added — plan updated', 'القسم اتضاف — الخطة اتحدّثت')); }
    else if (a === 'switch') { st.active = b.dataset.id; C.save(st); }
  };
  el.addEventListener('change', onChange); el.addEventListener('click', onClick);
  return () => { el.removeEventListener('change', onChange); el.removeEventListener('click', onClick); };
}

// ---------- كارت الرئيسية ----------
export function courseCard() {
  let st, c; try { st = C.load(); c = C.active(st); } catch (_) { return ''; }
  if (!c || c.status !== 'active') return '';
  const today = C.todayIso(), its = C.dayItems(c, today), left = its.filter(x => !x.done), p = C.progress(c), pc = C.pace(c, today);
  const nextDay = C.planDays(c).find(d => d > today && C.dayItems(c, d).some(x => !x.done));
  return html`<section class="card card-pad cp-card" aria-labelledby="cpc-h" data-cp-root data-course="${c.id}">
    <div class="ribbon-head"><h2 id="cpc-h" class="section-title">${T('Today’s study', 'مذاكرة النهارده')}</h2>${paceChip(pc)}</div>
    <p class="small muted cp-card-sub" dir="auto">${c.short ? (isAr() && c.shortAr ? c.shortAr : c.short) : ctitle(c)} · <span class="num">${num(p.pct)}%</span>${its.length ? html` · ${T('Day', 'يوم')} ${num(C.dayNo(c, today))}` : ''}</p>
    ${left.length ? html`<ul class="cp-list compact">${left.slice(0, 4).map(it => itemRow(c, it, { upto: false }))}</ul>
      ${left.length > 4 ? html`<p class="small muted">${T(`+${left.length - 4} more`, `و${num(left.length - 4)} كمان`)}</p>` : ''}
      <p class="small"><b>${dur(left.reduce((a, x) => a + x.min, 0))}</b> ${T('left today', 'باقي النهارده')}</p>`
      : html`<p class="small muted">${its.length ? T('All done for today. ', 'خلصت مذاكرة النهارده. ') : T('Rest day. ', 'النهارده راحة. ')}${nextDay ? html`${T('Next:', 'الجاي:')} <b>${longDay(nextDay)}</b>` : ''}</p>`}
    <div class="cp-card-act">${c.url && left.length ? html`<a class="btn btn-primary btn-sm" href="${c.url}" target="_blank" rel="noopener" data-c="open">${icon('play', 14)}${T('Start', 'ابدأ')}</a>` : ''}
      <a class="btn btn-sm" href="#/learn/course">${T('Open plan', 'افتح الخطة')}</a></div>
  </section>`;
}
