// review.js — «مراجعة الأسبوع»: 5 دقايق آخر كل أسبوع. ملخص من بياناتك، اللي نفع واللي وقّفك،
// والتزامات الأسبوع الجاي بتتحول لهدف ومواعيد في التقويم. وتمرين مقابلة بالصوت.
import * as store from '../store.js';
import { T, isAr, num, fmtDate, plural } from '../i18n.js';
import { html, render, icon, $, $$, toast, modal, logo } from '../ui.js';
import * as R from '../grow/review.js';
import { gi } from '../grow/icons.js';

const ws = () => +store.pref('weekStart', 6);
const todayIso = () => R.iso(new Date());

function learnState() {
  try { const o = JSON.parse(localStorage.getItem('job-hunter:learn') || 'null'); return o && typeof o === 'object' ? o : null; } catch (_) { return null; }
}
const learnActive = l => !!(l && l.tracks && Object.keys(l.tracks).length);

async function learnStreak(l) {
  if (!l) return null;
  try { const E = await import('../learn/engine.js'); return E.streak(E.migrate(l)).current; } catch (_) { return null; }
}

// لـ Home / التنبيهات: «مراجعة أسبوعك جاهزة»
export function reviewDue(today = todayIso()) { return R.reviewDue(R.load(), today, ws()); }

function upcomingInterviews(days = 10) {
  const now = Date.now(), lim = now + days * 864e5;
  return store.db.jobs.filter(j => j.interviewAt && j.status !== 'rejected' && (() => { const d = store.parse(j.interviewAt); return d && d.getTime() >= now && d.getTime() <= lim; })()).length;
}

const range = (a, b) => isAr()
  ? `${fmtDate(a, { day: 'numeric', month: 'long' })} – ${fmtDate(b, { day: 'numeric', month: 'long' })}`
  : `${fmtDate(a, { day: 'numeric', month: 'short' })} – ${fmtDate(b, { day: 'numeric', month: 'short' })}`;

export function mount(el, { app }) {
  let state = R.load();
  const params = new URLSearchParams((location.hash.split('?')[1] || ''));
  let week = params.get('week') || R.reviewWeek(todayIso(), ws());
  let draft = null, sum = null, streakN = null;

  async function compute() {
    const l = learnState();
    streakN = await learnStreak(l);
    sum = R.summarize({ jobs: store.db.jobs, learn: l, goal: +store.pref('weeklyGoal', 5) || 5, week, streak: streakN });
    const existing = state.reviews.find(r => r.week === week);
    const due = store.followUpsDue().map(j => String(j.id));
    const fresh = () => R.suggest(sum, { dueFollowUps: due, upcomingInterviews: upcomingInterviews(), learnActive: learnActive(l) });
    draft = existing ? JSON.parse(JSON.stringify(existing)) : {};
    // مراجعة قديمة أو ناقصة: نكمّل الخانات اللي مش موجودة
    draft = { week, wins: '', blockers: '', notes: '', mood: 0, calendar: true, ...draft };
    if (!Array.isArray(draft.commitments) || !draft.commitments.length) draft.commitments = fresh();
    ['wins', 'blockers', 'notes'].forEach(k => { draft[k] = String(draft[k] || ''); });
    draft.mood = +draft.mood || 0;
    draw();
  }

  function tile(label, value, sub, cls = '') {
    return html`<div class="rv-tile ${cls}"><dt>${label}</dt><dd><b class="num">${value}</b>${sub ? html`<small>${sub}</small>` : ''}</dd></div>`;
  }

  function sparkline(points) {
    if (points.length < 2) return '';
    const W = 220, H = 44, max = Math.max(1, ...points.map(p => p.v));
    const xs = i => Math.round(i * (W - 8) / (points.length - 1)) + 4, ys = v => H - 6 - Math.round(v / max * (H - 14));
    const d = points.map((p, i) => (i ? 'L' : 'M') + xs(i) + ' ' + ys(p.v)).join(' ');
    return html`<svg class="rv-spark" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${T('Applications per reviewed week', 'التقديمات في كل أسبوع راجعته')}">
      <path d="${d}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
      ${points.map((p, i) => html`<circle cx="${xs(i)}" cy="${ys(p.v)}" r="2.6"><title>${fmtDate(p.week)}: ${p.v}</title></circle>`)}</svg>`;
  }

  function commitRow(c, i) {
    const jobs = store.db.jobs;
    if (c.kind === 'apply') return html`<li class="rv-c"><label>${icon('jobs', 16)}<span>${T('Apply to', 'أقدّم على')}</span>
      <input class="input rv-n num" type="number" min="0" max="50" data-i="${i}" value="${c.n}" aria-label="${T('Number of applications', 'عدد التقديمات')}">
      <span>${T('jobs (becomes your weekly goal)', 'وظايف (ده هيبقى هدف الأسبوع)')}</span></label></li>`;
    if (c.kind === 'study') return html`<li class="rv-c"><label>${icon('book', 16)}<span>${T('Study', 'أذاكر')}</span>
      <input class="input rv-n num" type="number" min="0" max="50" data-i="${i}" value="${c.n}" aria-label="${T('Number of lessons', 'عدد الدروس')}"><span>${T('lessons', 'دروس')}</span></label></li>`;
    if (c.kind === 'practice') return html`<li class="rv-c"><label>${gi('mic', 16)}<span>${T('Practise', 'أتمرّن على')}</span>
      <input class="input rv-n num" type="number" min="0" max="30" data-i="${i}" value="${c.n}" aria-label="${T('Number of questions', 'عدد الأسئلة')}"><span>${T('interview questions', 'أسئلة مقابلات')}</span></label></li>`;
    if (c.kind === 'follow') {
      const ids = new Set(c.ids || []);
      const pool = store.followUpsDue().concat(jobs.filter(j => j.status === 'applied' && !store.followUpsDue().includes(j))).slice(0, 8);
      if (!pool.length) return '';
      return html`<li class="rv-c rv-follow"><p>${icon('mail', 16)}<span>${T('Follow up with', 'أتابع مع')}</span></p>
        <ul>${pool.map(j => html`<li><label class="rv-check"><input type="checkbox" data-follow="${j.id}" ${ids.has(String(j.id)) ? 'checked' : ''}>${logo(j.company, 22)}<span><b>${j.company}</b> <span class="muted">${j.title}</span></span></label></li>`)}</ul></li>`;
    }
    return '';
  }

  function draw() {
    const ex = state.reviews.find(r => r.week === week);
    const due = R.reviewDue(state, todayIso(), ws());
    const tr = R.trend(state, 'sent', 8);
    const l = learnState();
    const goalLine = sum.goal ? T(`${sum.sent} of ${sum.goal}`, `${num(sum.sent)} من ${num(sum.goal)}`) : num(sum.sent);
    const weeks = [R.addDays(R.weekStartOf(todayIso(), ws()), 0), R.reviewWeek(todayIso(), ws())].filter((v, i, a) => a.indexOf(v) === i);
    if (!weeks.includes(week)) weeks.push(week);
    render(el, html`<div class="rv">
      <header class="rv-head card card-pad">
        <div><p class="muted small">${T('Week of', 'أسبوع')} ${range(sum.week, sum.end)}</p>
          <h2 class="rv-h">${ex ? T('You reviewed this week', 'راجعت الأسبوع ده') : due.due && due.week === week ? T('Your weekly review is ready', 'مراجعة أسبوعك جاهزة') : T('Weekly review', 'مراجعة الأسبوع')}</h2>
          <p class="muted">${T('Five minutes: look at what happened, keep what worked, and plan next week.', 'خمس دقايق: تبص على اللي حصل، تكمّل اللي نفع، وتخطط للأسبوع الجاي.')}</p></div>
        <div class="rv-weeks" role="group" aria-label="${T('Week', 'الأسبوع')}">${weeks.sort().map(w => html`<button type="button" class="btn btn-sm ${w === week ? 'btn-primary' : ''}" data-week="${w}" aria-pressed="${w === week}">${fmtDate(w, { day: 'numeric', month: 'short' })}</button>`)}</div>
      </header>

      <section class="card card-pad rv-sec" aria-labelledby="rv1"><h3 id="rv1" class="section-title"><span class="rv-step num">1</span>${T('What happened', 'اللي حصل')}</h3>
        <div class="rv-goal"><div class="rv-goal-top"><span>${T('Applications sent', 'التقديمات اللي اتبعتت')}</span><b class="num">${goalLine}</b></div>
          <div class="rv-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${sum.goalPct}"><span style="width:${sum.goalPct}%"></span></div></div>
        <dl class="rv-tiles">
          ${tile(T('Replies', 'ردود'), num(sum.replies), '', 'st-applied')}
          ${tile(T('Interviews', 'مقابلات'), num(sum.interviews), '', 'st-interview')}
          ${tile(T('Offers', 'عروض'), num(sum.offers), '', 'st-offer')}
          ${tile(T('Follow-ups sent', 'متابعات'), num(sum.followUps))}
          ${tile(T('Jobs saved', 'وظايف حفظتها'), num(sum.added))}
          ${l ? tile(T('Study', 'مذاكرة'), num(sum.studyMin), T('min', 'دقيقة') + (sum.lessons ? ' · ' + T(`${sum.lessons} lessons`, `${num(sum.lessons)} دروس`) : '')) : ''}
          ${streakN != null ? tile(T('Study streak', 'سلسلة المذاكرة'), num(streakN), T('days', 'يوم')) : ''}
        </dl>
        ${sum.sent === 0 && sum.added === 0 && sum.studyMin === 0 ? html`<p class="rv-quiet muted small">${T('A quiet week. That’s fine — pick one small thing for next week.', 'أسبوع هادي. عادي — اختار حاجة صغيرة للأسبوع الجاي.')}</p>` : ''}
      </section>

      <section class="card card-pad rv-sec" aria-labelledby="rv2"><h3 id="rv2" class="section-title"><span class="rv-step num">2</span>${T('Look back', 'بص ورا')}</h3>
        <div class="grid-2">
          <label class="field"><span class="label">${T('What went well?', 'إيه اللي نفع؟')}</span><textarea class="textarea" rows="3" dir="auto" data-f="wins" placeholder="${T('e.g. Got a reply from Paymob after the follow-up', 'مثلًا: Paymob ردّوا بعد المتابعة')}">${draft.wins}</textarea></label>
          <label class="field"><span class="label">${T('What got in the way?', 'إيه اللي وقّفك؟')}</span><textarea class="textarea" rows="3" dir="auto" data-f="blockers" placeholder="${T('e.g. Spent too long on one cover letter', 'مثلًا: خطاب تقديم واحد أخد وقت كتير')}">${draft.blockers}</textarea></label>
        </div>
        <fieldset class="rv-mood"><legend class="label">${T('How did the week feel?', 'الأسبوع كان عامل إزاي؟')}</legend>
          ${[1, 2, 3, 4, 5].map(n => html`<label class="rv-moodopt"><input type="radio" name="mood" value="${n}" ${draft.mood === n ? 'checked' : ''}><span>${[T('Rough', 'صعب'), T('Meh', 'مش أحسن حاجة'), T('Okay', 'تمام'), T('Good', 'كويس'), T('Great', 'ممتاز')][n - 1]}</span></label>`)}
        </fieldset>
      </section>

      <section class="card card-pad rv-sec" aria-labelledby="rv3"><h3 id="rv3" class="section-title"><span class="rv-step num">3</span>${T('Next week I will…', 'الأسبوع الجاي هـ…')}</h3>
        <ul class="rv-commit">${draft.commitments.map((c, i) => commitRow(c, i))}</ul>
        <label class="rv-check rv-cal"><input type="checkbox" data-f="calendar" ${draft.calendar ? 'checked' : ''}>${T('Put these on my calendar and reminders', 'حطّهم في التقويم والتنبيهات')}</label>
        <label class="field"><span class="label">${T('Anything else (optional)', 'حاجة تانية (اختياري)')}</span><textarea class="textarea" rows="2" dir="auto" data-f="notes">${draft.notes}</textarea></label>
        <div class="rv-actions"><button type="button" class="btn btn-primary" data-act="save">${icon('check', 16)}${ex ? T('Update my review', 'حدّث المراجعة') : T('Save my week', 'احفظ أسبوعي')}</button>
          <button type="button" class="btn" data-act="voice">${gi('mic', 16)}${T('Practise an interview answer', 'اتمرّن على إجابة مقابلة')}</button></div>
      </section>

      <section class="card card-pad rv-sec" aria-labelledby="rv4"><h3 id="rv4" class="section-title">${gi('trend', 16)}${T('Past reviews', 'مراجعاتك اللي فاتت')}</h3>
        ${state.reviews.length ? html`${sparkline(tr)}
          <ol class="rv-hist">${state.reviews.slice().sort((a, b) => b.week.localeCompare(a.week)).slice(0, 12).map(r => html`<li>
            <button type="button" class="rv-hist-row" data-week="${r.week}"><span class="num">${range(r.week, R.weekEnd(r.week))}</span>
              <span class="muted small">${(sm => T(`${sm.sent} sent · ${sm.replies} replies · ${sm.interviews} interviews`, `${num(sm.sent)} تقديم · ${num(sm.replies)} رد · ${num(sm.interviews)} مقابلة`))({ sent: 0, replies: 0, interviews: 0, ...(r.summary || {}) })}</span></button></li>`)}</ol>`
          : html`<p class="muted small">${T('Your first review will show up here, with a trend over the weeks.', 'أول مراجعة هتظهر هنا، ومعاها شكل أسابيعك مع بعض.')}</p>`}
      </section>
    </div>`);
  }

  function readDraft() {
    $$('[data-f]', el).forEach(f => { if (f.type === 'checkbox') draft[f.dataset.f] = f.checked; else draft[f.dataset.f] = f.value; });
    const m = $('input[name="mood"]:checked', el); draft.mood = m ? +m.value : 0;
    $$('.rv-n', el).forEach(i => { const c = draft.commitments[+i.dataset.i]; if (c) c.n = Math.max(0, Math.min(+i.max || 50, Math.round(+i.value || 0))); });
    const fol = draft.commitments.find(c => c.kind === 'follow');
    const boxes = $$('[data-follow]', el);
    if (boxes.length) { const ids = boxes.filter(b => b.checked).map(b => b.dataset.follow); if (fol) fol.ids = ids; else draft.commitments.push({ kind: 'follow', ids }); }
  }

  function saveReview() {
    readDraft();
    // الأسبوع الجاي، ولو المراجعة متأخرة يبدأ من النهارده (مانحطش مواعيد في أيام فاتت)
    const nextWeek = [R.addDays(week, 7), todayIso()].sort()[1];
    const rec = { week, at: Date.now(), summary: sum, wins: draft.wins.trim(), blockers: draft.blockers.trim(), notes: draft.notes.trim(), mood: draft.mood, commitments: draft.commitments, calendar: draft.calendar };
    // التزام التقديم = هدف الأسبوع
    const ap = draft.commitments.find(c => c.kind === 'apply');
    if (ap && ap.n > 0) store.setPref('weeklyGoal', ap.n);
    // مواعيد: نشيل مواعيد المراجعة القديمة لنفس الأسبوع (لو بتحدّث) ونضيف الجديدة
    let added = 0;
    const evs = store.events().filter(e => !(e.source === 'review' && e.reviewWeek === week));
    if (draft.calendar) {
      const byId = Object.fromEntries(store.db.jobs.map(j => [String(j.id), j]));
      const labels = {
        apply: n => T(`Apply to ${n} jobs this week`, `أقدّم على ${num(n)} وظايف الأسبوع ده`),
        follow: j => T(`Follow up with ${j.company}`, `أتابع مع ${j.company}`),
        study: n => T(`Study ${n} lessons`, `أذاكر ${num(n)} دروس`),
        practice: n => T(`Practise ${n} interview questions`, `أتمرّن على ${num(n)} أسئلة مقابلات`),
      };
      const nw = R.commitmentsToEvents(draft.commitments, { nextWeek, labels, jobsById: byId }).map(e => ({ ...e, reviewWeek: week }));
      added = nw.length; evs.push(...nw);
    }
    store.saveEvents(evs);
    R.save(R.upsert(state, rec)); state = R.load();
    store.emit('reminders'); store.emit('change', { kind: 'review' });
    toast(added ? T(`Saved. ${added} items added to your calendar.`, `اتحفظت. ضفت ${num(added)} مواعيد للتقويم.`) : T('Saved.', 'اتحفظت.'), { kind: 'ok' });
    draw();
  }

  async function openVoice() {
    const [{ mountVoicePractice }, C] = await Promise.all([import('../grow/voice.js'), import('../career/content.js').catch(() => null)]);
    let qs = [];
    if (C && C.questionsFor) { try { qs = C.questionsFor(C.roleFor(store.pref('targetRole', ''))); } catch (_) {} }
    if (!qs.length) qs = [{ id: 'b3', en: 'Tell me about a difficult problem you solved.', ar: 'احكيلي عن مشكلة صعبة حليتها.' }];
    const q = qs[Math.floor(Math.random() * qs.length)];
    const soon = store.db.jobs.find(j => j.interviewAt && store.parse(j.interviewAt) && store.parse(j.interviewAt).getTime() > Date.now());
    const m = modal({ title: T('Practise out loud', 'اتمرّن بصوت عالي'), wide: true, body: '' });
    m.el.classList.add('vp-modal');
    const stop = mountVoicePractice(m.body, { question: q, reqs: soon ? soon.requirements || [] : [], lang: isAr() ? 'ar' : 'en' });
    const close = m.close; m.close = () => { try { stop && stop(); } catch (_) {} close(); };
  }

  el.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || !el.contains(b)) return;
    if (b.dataset.week) { readDraft(); week = b.dataset.week; compute(); return; }
    if (b.dataset.act === 'save') saveReview();
    if (b.dataset.act === 'voice') openVoice();
  });
  el.addEventListener('input', e => { if (e.target.matches('[data-f], .rv-n')) readDraft(); });
  el.addEventListener('change', e => { if (e.target.matches('[data-follow], [name="mood"], [data-f]')) readDraft(); });

  render(el, html`<div class="loading" aria-busy="true"></div>`);
  compute();
  const off = store.on('change', ev => { if (ev && ev.kind === 'review') return; });
  return () => { off && off(); };
}
