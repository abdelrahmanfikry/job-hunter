// jobs.js — صفحة الوظايف: لوحة (أعمدة بالمراحل) أو قايمة، بحث وفلاتر وترتيب، سحب وإفلات + كيبورد.
import { html, render, icon, $, $$, toast, logo, debounce, esc, raw } from '../ui.js';
import { T, isAr, stageLabel, num, fmtDate, fmtTime, rel, plural } from '../i18n.js';
import * as S from '../store.js';

const PRIO = { high: 3, medium: 2, low: 1 };
const state = { q: '', stage: 'all', prio: 'all', sort: 'recent', archived: false, intern: false };
const isIntern = j => j.type === 'internship' || j.fromInternship != null;   // التدريبات بقت وظايف بنوع internship

export function activity(j) {
  let t = 0;
  (j.history || []).forEach(h => { const v = typeof h.at === 'number' ? h.at : Date.parse(h.at); if (v > t) t = v; });
  const d = S.parse(j.lastFollowUp || j.dateApplied || j.datePosted); if (d && +d > t) t = +d;
  return t || 0;
}

export function filtered() {
  const q = state.q.trim().toLowerCase();
  let list = S.db.jobs.filter(j => (state.archived ? true : !j.archived));
  if (q) list = list.filter(j => [j.title, j.company, j.location, j.notes, j.source, (j.requirements || []).join(' ')].join(' ').toLowerCase().includes(q));
  if (state.prio !== 'all') list = list.filter(j => (j.priority || 'medium') === state.prio);
  if (state.intern) list = list.filter(isIntern);
  const by = {
    recent: (a, b) => activity(b) - activity(a),
    applied: (a, b) => (Date.parse(b.dateApplied) || 0) - (Date.parse(a.dateApplied) || 0),
    company: (a, b) => String(a.company || '').localeCompare(String(b.company || ''), isAr() ? 'ar' : 'en'),
    priority: (a, b) => (PRIO[b.priority] || 2) - (PRIO[a.priority] || 2) || activity(b) - activity(a),
  }[state.sort];
  return list.slice().sort(by);
}

function view() {
  const p = S.pref('jobsView', null);
  if (p === 'board' || p === 'list') return p;
  return matchMedia('(max-width: 900px)').matches ? 'list' : 'board';
}

// ---------- معلومات صغيرة على الكارت ----------
export function nextStep(j, dueIds) {
  const now = new Date();
  const iv = S.parse(j.interviewAt);
  if (iv && iv >= new Date(now.getFullYear(), now.getMonth(), now.getDate()) && (j.status === 'interview' || j.status === 'applied'))
    return { kind: 'interview', text: T('Interview', 'مقابلة') + ' · ' + whenShort(iv) };
  if (j.offer && j.offer.decide && j.status === 'offer') { const d = -S.daysBetween(j.offer.decide); if (d >= 0) return { kind: 'offer', text: T('Decide ', 'قرّر ') + rel(d) }; }
  if (j.deadline && j.status === 'saved') { const d = -S.daysBetween(j.deadline); if (d >= 0) return { kind: 'deadline', text: T('Apply by ', 'قدّم قبل ') + (d <= 1 ? rel(d) : fmtDate(j.deadline)) }; if (d < 0) return { kind: 'late', text: T('Deadline passed', 'الميعاد فات') }; }
  if (dueIds && dueIds.has(String(j.id))) return { kind: 'follow', text: T('Follow up', 'تابع معاهم') };
  return null;
}
function whenShort(d) {
  const days = -S.daysBetween(d);
  const time = fmtTime(d);
  if (days === 0) return T('today ', 'النهارده ') + time;
  if (days === 1) return T('tomorrow ', 'بكرة ') + time;
  return fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short' });
}
function appliedText(j) {
  if (j.status === 'saved') { const d = S.daysBetween(j.datePosted); return d != null && d >= 0 ? T('Saved ', 'اتحفظت ') + rel(-d) : T('Not applied yet', 'لسه ماتقدّمتش'); }
  const d = S.daysBetween(j.dateApplied); return d == null ? '' : T('Applied ', 'اتقدّمت ') + rel(-d);
}

function card(j, due) {
  const ns = nextStep(j, due);
  const line = [j.salary, j.location].filter(Boolean);
  return html`<article class="jcard" draggable="true" tabindex="0" data-id="${j.id}" aria-label="${j.title} — ${j.company}">
    <div class="jcard-top">${logo(j.company, 28)}
      <div class="jcard-main"><h3 class="jcard-title">${j.title || T('Untitled', 'من غير عنوان')}</h3>
        <p class="jcard-sub">${j.company || ''}</p></div>
      ${j.priority === 'high' ? html`<span class="prio-flag" title="${T('High priority', 'أولوية عالية')}">${icon('flag', 13)}<span class="sr">${T('High priority', 'أولوية عالية')}</span></span>` : ''}
    </div>
    <button type="button" class="icon-btn jcard-move" data-move="${j.id}" aria-label="${T('Move to…', 'انقل لـ…')}">${icon('more', 16)}</button>
    ${line.length ? html`<p class="jcard-line">${line.map((x, i) => html`${i ? html`<span class="sep">·</span>` : ''}<span class="${!i && j.salary === x ? 'num' : ''}">${x}</span>`)}</p>` : ''}
    <div class="jcard-meta">
      ${ns ? html`<span class="jchip jchip-${ns.kind}">${ns.text}</span>` : ''}
      <span class="jcard-when">${appliedText(j)}</span>
    </div>
  </article>`;
}

function row(j, due) {
  const ns = nextStep(j, due);
  return html`<div class="jrow" role="row" tabindex="0" data-id="${j.id}">
    <div class="jrow-who" role="cell">${logo(j.company, 32)}<div class="jrow-names"><span class="jrow-title">${j.title || T('Untitled', 'من غير عنوان')}</span><span class="jrow-co">${j.company || ''}</span></div></div>
    <div class="jrow-stage" role="cell"><button type="button" class="pill st-${j.status}" data-move="${j.id}" aria-label="${T('Change stage', 'غيّر المرحلة')}: ${stageLabel(j.status)}">${stageLabel(j.status)}${icon('chevron', 12)}</button></div>
    <div class="jrow-loc muted" role="cell">${j.location || '—'}</div>
    <div class="jrow-when muted" role="cell">${appliedText(j)}</div>
    <div class="jrow-next" role="cell">${ns ? html`<span class="jchip jchip-${ns.kind}">${ns.text}</span>` : html`<span class="faint">—</span>`}</div>
    <div class="jrow-prio" role="cell">${j.priority === 'high' ? html`<span class="prio-flag">${icon('flag', 14)}</span>` : ''}</div>
  </div>`;
}

function toolbar(all) {
  const c = S.counts(all);
  const jtags = ['all', ...S.STAGES].map(s => html`<button type="button" class="fchip ${s === 'all' ? '' : 'st-' + s}" data-stage="${s}" aria-pressed="${state.stage === s}">
      ${s === 'all' ? '' : raw(`<span class="dot st-${s}"></span>`)}<span>${s === 'all' ? T('All', 'الكل') : stageLabel(s)}</span><span class="fchip-n num">${num(s === 'all' ? all.length : c[s])}</span></button>`);
  const v = view();
  return html`<div class="jtools">
    <label class="jsearch">${icon('search', 16)}<span class="sr">${T('Search jobs', 'دوّر في الوظايف')}</span>
      <input class="input" type="search" id="jq" value="${state.q}" placeholder="${T('Search title, company, notes…', 'دوّر بالوظيفة أو الشركة أو ملاحظاتك…')}" autocomplete="off"></label>
    <div class="jtools-right">
      <label class="sr" for="jprio">${T('Priority', 'الأولوية')}</label>
      <select class="select select-sm" id="jprio">
        ${[['all', T('Any priority', 'كل الأولويات')], ['high', T('High', 'عالية')], ['medium', T('Medium', 'متوسطة')], ['low', T('Low', 'قليلة')]].map(([k, l]) => html`<option value="${k}" ${state.prio === k ? 'selected' : ''}>${l}</option>`)}
      </select>
      <label class="sr" for="jsort">${T('Sort', 'الترتيب')}</label>
      <select class="select select-sm" id="jsort">
        ${[['recent', T('Recent activity', 'آخر نشاط')], ['applied', T('Date applied', 'تاريخ التقديم')], ['company', T('Company', 'الشركة')], ['priority', T('Priority', 'الأولوية')]].map(([k, l]) => html`<option value="${k}" ${state.sort === k ? 'selected' : ''}>${l}</option>`)}
      </select>
      <div class="jseg" role="group" aria-label="${T('View', 'طريقة العرض')}">
        <button type="button" data-view="board" aria-pressed="${v === 'board'}" title="${T('Board', 'لوحة')}">${icon('board', 16)}<span>${T('Board', 'لوحة')}</span></button>
        <button type="button" data-view="list" aria-pressed="${v === 'list'}" title="${T('List', 'قايمة')}">${icon('list', 16)}<span>${T('List', 'قايمة')}</span></button>
      </div>
    </div>
    <div class="fchips" role="group" aria-label="${T('Filter by stage', 'فلتر بالمرحلة')}">${jtags}
      ${S.db.jobs.some(isIntern) ? html`<button type="button" class="fchip" data-intern aria-pressed="${state.intern}"><span>${T('Internships', 'التدريبات')}</span><span class="fchip-n num">${num(S.db.jobs.filter(j => isIntern(j) && (state.archived || !j.archived)).length)}</span></button>` : ''}
      ${S.db.jobs.some(j => j.archived) ? html`<label class="arch-toggle"><input type="checkbox" id="jarch" ${state.archived ? 'checked' : ''}> ${T('Show archived', 'اعرض المؤرشفة')}</label>` : ''}</div>
  </div>`;
}

function empty(kind) {
  if (kind === 'none') return html`<div class="empty jempty">
      <span class="empty-mark">${icon('jobs', 26)}</span>
      <h2>${T('Track your first job', 'ابدأ بأول وظيفة')}</h2>
      <p>${T('Save jobs you like, then move them from Applied to Offer. Paste a job post and we fill the details for you.', 'احفظ الوظايف اللي عاجباك وحرّكها من «اتقدّمت» لحد «عرض». الصق إعلان الوظيفة واحنا نملا التفاصيل.')}</p>
      <div class="empty-actions"><button type="button" class="btn btn-primary" data-add="paste">${icon('clipboard', 16)}${T('Paste a job post', 'الصق إعلان وظيفة')}</button>
        <button type="button" class="btn" data-add="manual">${icon('plus', 16)}${T('Add manually', 'ضيف بإيدك')}</button></div></div>`;
  return html`<div class="empty jempty small-empty"><h2>${T('No jobs match', 'مفيش وظايف بالفلتر ده')}</h2>
      <p>${T('Try another word or clear the filters.', 'جرّب كلمة تانية أو امسح الفلاتر.')}</p>
      <button type="button" class="btn" data-clear>${T('Clear filters', 'امسح الفلاتر')}</button></div>`;
}

function board(list, due) {
  const collapsed = S.pref('v2rejCollapsed', true);
  return html`<div class="board" role="list">${S.STAGES.map(s => {
    const items = list.filter(j => j.status === s);
    const isRej = s === 'rejected';
    const shut = isRej && collapsed;
    return html`<section class="bcol st-${s} ${shut ? 'shut' : ''}" data-stage="${s}" role="listitem" aria-label="${stageLabel(s)}">
      <header class="bcol-head"><span class="dot st-${s}"></span><h2>${stageLabel(s)}</h2><span class="bcol-n num">${num(items.length)}</span>
        ${isRej ? html`<button type="button" class="icon-btn bcol-fold" data-fold aria-expanded="${!shut}" aria-label="${shut ? T('Show rejected', 'اعرض المرفوضة') : T('Hide rejected', 'اخفي المرفوضة')}">${icon(shut ? 'plus' : 'close', 14)}</button>` : ''}</header>
      <div class="bcol-body" data-drop="${s}">${shut ? '' : items.map(j => card(j, due))}
        ${!shut && !items.length ? html`<p class="bcol-empty">${s === 'saved' ? T('Jobs you want to apply to', 'وظايف عاوز تقدّم عليها') : T('Drop a job here', 'اسحب وظيفة هنا')}</p>` : ''}</div>
    </section>`;
  })}</div>`;
}

function listView(list, due) {
  return html`<div class="jlist" role="table" aria-label="${T('Jobs', 'الوظايف')}">
    <div class="jrow jrow-head" role="row">
      <div role="columnheader">${T('Job', 'الوظيفة')}</div><div role="columnheader">${T('Stage', 'المرحلة')}</div><div role="columnheader">${T('Location', 'المكان')}</div>
      <div role="columnheader">${T('Applied', 'التقديم')}</div><div role="columnheader">${T('Next step', 'الخطوة الجاية')}</div><div role="columnheader"></div></div>
    ${list.map(j => row(j, due))}</div>`;
}

// ---------- قايمة «انقل لـ» ----------
let menuEl = null;
export function closeMenu() { if (menuEl) { menuEl.remove(); menuEl = null; } }
export function stageMenu(anchor, j, onPick) {
  closeMenu();
  menuEl = document.createElement('div'); menuEl.className = 'menu'; menuEl.setAttribute('role', 'menu');
  render(menuEl, html`${S.STAGES.map(s => html`<button type="button" role="menuitem" data-s="${s}" ${s === j.status ? 'aria-current="true"' : ''}><span class="dot st-${s}"></span>${stageLabel(s)}${s === j.status ? icon('check', 14) : ''}</button>`)}`);
  document.body.appendChild(menuEl);
  const r = anchor.getBoundingClientRect(), mw = menuEl.offsetWidth, mh = menuEl.offsetHeight;
  let left = isAr() ? r.left : r.right - mw; left = Math.max(8, Math.min(left, innerWidth - mw - 8));
  let top = r.bottom + 4; if (top + mh > innerHeight - 8) top = Math.max(8, r.top - mh - 4);
  Object.assign(menuEl.style, { left: left + 'px', top: top + 'px' });
  menuEl.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; closeMenu(); onPick(b.dataset.s); });
  menuEl.addEventListener('keydown', e => {
    const items = $$('button', menuEl), i = items.indexOf(document.activeElement);
    if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
    if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
    if (e.key === 'Escape') { e.preventDefault(); closeMenu(); anchor.focus(); }
  });
  ($('[aria-current]', menuEl) || $('button', menuEl)).focus();
}
document.addEventListener('mousedown', e => { if (menuEl && !menuEl.contains(e.target) && !e.target.closest('[data-move]')) closeMenu(); });
addEventListener('scroll', closeMenu, true);
addEventListener('resize', closeMenu);

// نقل لمرحلة مع توست وتراجع (مستخدم في اللوحة والقايمة والدرج)
export function moveTo(id, status) {
  const j = S.job(id); if (!j || j.status === status) return;
  const snap = { status: j.status, history: (j.history || []).slice(), dateApplied: j.dateApplied };
  S.setStatus(id, status);
  toast(T('Moved to ', 'اتنقلت لـ ') + stageLabel(status) + ' — ' + (j.title || ''), {
    undo: () => { S.updateJob(id, { status: snap.status, history: snap.history, dateApplied: snap.dateApplied }); },
  });
}

export function mount(el, { app }) {
  let dragId = null;
  // الرئيسية بتبعت فلتر مرحلة قبل ما تفتح الصفحة
  try { const hand = sessionStorage.getItem('jh:jobsFilter'); if (hand) { sessionStorage.removeItem('jh:jobsFilter'); if (hand === 'all' || S.STAGES.includes(hand)) { state.stage = hand; state.q = ''; } } } catch (_) {}
  function paint() {
    const all = S.db.jobs.filter(j => state.archived || !j.archived);
    const list = filtered();
    const shown = state.stage === 'all' ? list : list.filter(j => j.status === state.stage);
    const due = new Set(S.followUpsDue().map(j => String(j.id)));
    const v = view();
    window.__jhJobsOrder = (v === 'board' ? S.STAGES.flatMap(s => shown.filter(j => j.status === s)) : shown).map(j => String(j.id));
    const focusQ = document.activeElement && document.activeElement.id === 'jq';
    const caret = focusQ ? document.activeElement.selectionStart : null;
    render(el, html`${S.db.jobs.length ? toolbar(all) : ''}
      <div class="jbody">${!S.db.jobs.length ? empty('none') : !shown.length ? empty('nomatch') : v === 'board' ? board(state.stage === 'all' ? list : shown, due) : listView(shown, due)}</div>`);
    el.dataset.jview = v;
    if (focusQ) { const q = $('#jq', el); q.focus(); try { q.setSelectionRange(caret, caret); } catch (_) {} }
  }
  const search = debounce(() => paint(), 120);
  el.addEventListener('input', e => { if (e.target.id === 'jq') { state.q = e.target.value; search(); } });
  el.addEventListener('change', e => {
    if (e.target.id === 'jprio') { state.prio = e.target.value; paint(); }
    if (e.target.id === 'jsort') { state.sort = e.target.value; paint(); }
    if (e.target.id === 'jarch') { state.archived = e.target.checked; paint(); }
  });
  el.addEventListener('click', e => {
    const t = e.target;
    const mv = t.closest('[data-move]');
    if (mv) { e.stopPropagation(); const j = S.job(mv.dataset.move); if (j) stageMenu(mv, j, s => moveTo(j.id, s)); return; }
    const st = t.closest('[data-stage]'); if (st && st.classList.contains('fchip')) { state.stage = st.dataset.stage; paint(); return; }
    if (t.closest('[data-intern]')) { state.intern = !state.intern; paint(); return; }
    const vw = t.closest('.jseg [data-view]'); if (vw) { S.setPref('jobsView', vw.dataset.view); paint(); return; }
    if (t.closest('[data-fold]')) { S.setPref('v2rejCollapsed', !S.pref('v2rejCollapsed', true)); paint(); return; }
    if (t.closest('[data-clear]')) { Object.assign(state, { q: '', stage: 'all', prio: 'all', intern: false }); paint(); return; }
    const add = t.closest('[data-add]'); if (add) { app.addJob({ mode: add.dataset.add }); return; }
    const c = t.closest('.jcard, .jrow[data-id]'); if (c) app.openJob(c.dataset.id);
  });
  el.addEventListener('keydown', e => {
    const c = e.target.closest && e.target.closest('.jcard, .jrow[data-id]'); if (!c || e.target !== c) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); app.openJob(c.dataset.id); return; }
    if (e.altKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault();
      const j = S.job(c.dataset.id); const i = S.STAGES.indexOf(j.status);
      const fwd = (e.key === 'ArrowLeft') === isAr();   // في العربي «يسار» = لقدّام
      const ni = Math.max(0, Math.min(S.STAGES.length - 1, i + (fwd ? 1 : -1)));
      if (ni !== i) { moveTo(j.id, S.STAGES[ni]); requestAnimationFrame(() => { const n = el.querySelector(`[data-id="${CSS.escape(String(j.id))}"]`); n && n.focus(); }); }
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const all = $$('.jcard, .jrow[data-id]', el); const i = all.indexOf(c);
      const n = all[i + (e.key === 'ArrowDown' ? 1 : -1)]; if (n) { e.preventDefault(); n.focus(); }
    }
  });
  // سحب وإفلات
  el.addEventListener('dragstart', e => { const c = e.target.closest('.jcard'); if (!c) return; dragId = c.dataset.id; c.classList.add('dragging'); e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', dragId); } catch (_) {} });
  el.addEventListener('dragend', e => { const c = e.target.closest('.jcard'); c && c.classList.remove('dragging'); $$('.bcol.over', el).forEach(x => x.classList.remove('over')); dragId = null; });
  el.addEventListener('dragover', e => { const col = e.target.closest('.bcol'); if (!col || !dragId) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; $$('.bcol.over', el).forEach(x => x !== col && x.classList.remove('over')); col.classList.add('over'); });
  el.addEventListener('dragleave', e => { const col = e.target.closest('.bcol'); if (col && !col.contains(e.relatedTarget)) col.classList.remove('over'); });
  el.addEventListener('drop', e => {
    const col = e.target.closest('.bcol'); if (!col) return; e.preventDefault(); col.classList.remove('over');
    const id = dragId || e.dataTransfer.getData('text/plain'); if (id) moveTo(id, col.dataset.stage);
  });
  const offC = S.on('change', paint);
  const offP = S.on('pref:jobsView', paint);
  const mq = matchMedia('(max-width: 900px)'); const onMq = () => { if (S.pref('jobsView', null) == null) paint(); };
  mq.addEventListener('change', onMq);
  paint();
  return () => { offC(); offP(); mq.removeEventListener('change', onMq); closeMenu(); };
}
