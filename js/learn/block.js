// block.js — كارت «مذاكرة النهارده» الصغير في صفحة النهارده.
import * as E from './engine.js';
import * as R from './roadmaps.js';
import { T, isAr, num } from '../i18n.js';
import { html, icon } from '../ui.js';

const tt = x => (Array.isArray(x) ? (isAr() ? x[1] || x[0] : x[0]) : String(x || ''));
const mins = n => isAr() ? (n === 2 ? 'دقيقتين' : num(n) + ' دقيقة') : n + ' min';

// سطر «مسارك» لو فيه خريطة مسار متثبّتة (من Career Roadmaps)
function pinnedLine(s) {
  const st = R.load(), rm = st.pin && R.roadmapById(st.pin); if (!rm) return '';
  const p = R.stats(st, s, rm);
  return html`<p class="small sc-rm"><a href="#/learn/roadmaps/${rm.id}">${icon('star', 13)}${T('Your roadmap: ', 'مسارك: ')}<b>${isAr() ? rm.t[1] : rm.t[0]}</b></a> <span class="muted num">${num(p.pct)}%</span></p>`;
}

export function studyCard() {
  const s = E.load();
  if (!E.followed(s).length) {
    return html`<section class="card card-pad study-card" data-study><h2 class="section-title">${icon('book', 16)}${T('Study plan', 'خطة مذاكرة')}</h2>
      <p class="small muted">${T('Pick a track and get a daily plan around your free time.', 'اختار تراك وخد خطة يومية على قد وقتك.')}</p>
      ${pinnedLine(s)}<a class="btn btn-sm" href="#/learn">${T('Choose a track', 'اختار تراك')}</a></section>`;
  }
  const today = E.iso(new Date()), d0 = E.schedule(s, { days: 1 }).days[0] || { items: [] };
  const st = E.streak(s), studied = E.minutesOn(s, today), cap = E.capacity(s, today), rv = E.dueReviews(s).length;
  const next = d0.items[0] || (E.queue(s)[0] ? { lesson: E.queue(s)[0], min: E.estimate(s, E.queue(s)[0]) } : null);
  const left = d0.items.reduce((a, x) => a + x.min, 0);
  return html`<section class="card card-pad study-card" data-study>
    <div class="sc-head"><h2 class="section-title">${icon('book', 16)}${T('Today’s study', 'مذاكرة النهارده')}</h2>
      <span class="sc-streak num" title="${T('Streak', 'السلسلة')}">${icon('flag', 13)}${num(st.current)}</span></div>
    ${next ? html`<p class="sc-next"><b>${tt(next.lesson.t)}</b><span class="small muted">${mins(next.min)}${d0.items.length > 1 ? T(` · +${d0.items.length - 1} more`, ` · و${num(d0.items.length - 1)} كمان`) : ''}</span></p>`
      : html`<p class="small muted">${T('All lessons done.', 'كل الدروس خلصت.')}</p>`}
    <p class="small muted">${cap ? T(`${studied} of ${cap} min today`, `${num(studied)} من ${mins(cap)} النهارده`) : T('Rest day', 'يوم راحة')}${rv ? T(` · ${rv} to review`, ` · ${num(rv)} مراجعة`) : ''}${!cap && left ? '' : ''}</p>
    ${pinnedLine(s)}<a class="btn btn-sm btn-primary" href="#/learn">${st.today ? T('Continue', 'كمّل') : T('Start studying', 'ابدأ مذاكرة')}</a></section>`;
}
