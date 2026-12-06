// tasks.js — «المهام»: to-do مرتبطة بالوظايف — أولوية، ميعاد، تصنيف، تحديد جماعي، وفلاتر (زي «Task Management» في القديم).
import * as store from '../store.js';
import { T, isAr, num, fmtDate, rel, plural } from '../i18n.js';
import { html, render, raw, icon, $, $$, toast, modal, confirmBox, logo } from '../ui.js';
import { PRIORITIES, CATEGORIES, isOverdue } from '../parity/data.js';

const PR = { high: ['High', 'عالية'], medium: ['Medium', 'متوسطة'], low: ['Low', 'قليلة'] };
export const prLabel = p => T(...(PR[p] || PR.medium));
export const catLabel = c => { const x = CATEGORIES.find(([k]) => k === c) || CATEGORIES[CATEGORIES.length - 1]; return T(x[1], x[2]); };
const FILTERS = [['all', 'All', 'الكل'], ['open', 'To do', 'لسه'], ['high', 'High priority', 'أولوية عالية'], ['medium', 'Medium', 'متوسطة'], ['low', 'Low', 'قليلة'],
  ['overdue', 'Overdue', 'متأخرة'], ['done', 'Completed', 'خلصت']];
const SORTS = [['due', 'Due date', 'الميعاد'], ['priority', 'Priority', 'الأولوية'], ['category', 'Category', 'التصنيف'], ['created', 'Newest', 'الأحدث']];

const tasks = () => (store.db.tasks || []).filter(Boolean);
function matches(t, f) {
  if (f === 'all') return true;
  if (f === 'open') return !t.completed;
  if (f === 'done') return !!t.completed;
  if (f === 'overdue') return isOverdue(t);
  return !t.completed && (t.priority || 'medium') === f;
}
function sorted(list, by) {
  const pr = t => PRIORITIES.indexOf(t.priority || 'medium');
  const due = t => t.dueDate || '9999';
  const cmp = {
    due: (a, b) => due(a).localeCompare(due(b)) || pr(a) - pr(b),
    priority: (a, b) => pr(a) - pr(b) || due(a).localeCompare(due(b)),
    category: (a, b) => catLabel(a.category).localeCompare(catLabel(b.category)) || due(a).localeCompare(due(b)),
    created: (a, b) => String(b.createdAt || b.id).localeCompare(String(a.createdAt || a.id)),
  }[by] || (() => 0);
  return list.slice().sort((a, b) => (a.completed ? 1 : 0) - (b.completed ? 1 : 0) || cmp(a, b));
}
export function dueText(t) {
  if (!t.dueDate) return '';
  const d = store.daysBetween(new Date(), store.parse(t.dueDate));
  if (t.completed) return fmtDate(t.dueDate);
  if (d < 0) return T('Overdue · ', 'متأخرة · ') + rel(d);
  return d <= 7 ? rel(d) : fmtDate(t.dueDate);
}

// ---------- نافذة إضافة / تعديل ----------
export function taskForm(t, prefill = {}) {
  const v = t || { priority: 'medium', category: 'other', ...prefill };
  const jobs = store.db.jobs.filter(j => !j.archived || String(j.id) === String(v.jobId));
  const m = modal({ title: t ? T('Edit task', 'عدّل المهمة') : T('New task', 'مهمة جديدة'), body: html`<form class="tk-form" novalidate>
    <div class="field"><label for="tk-title">${T('Task', 'المهمة')}</label><input class="input" id="tk-title" name="title" required maxlength="200" dir="auto" value="${v.title || ''}" autofocus placeholder="${T('e.g. Send portfolio to Paymob', 'مثلًا: ابعت البورتفوليو لـ Paymob')}"></div>
    <div class="field"><label for="tk-desc">${T('Details (optional)', 'تفاصيل (اختياري)')}</label><textarea class="textarea" id="tk-desc" name="description" rows="3" dir="auto" maxlength="2000">${v.description || ''}</textarea></div>
    <div class="grid-2">
      <div class="field"><label for="tk-due">${T('Due date', 'الميعاد')}</label><input class="input" type="date" id="tk-due" name="dueDate" value="${v.dueDate || ''}"></div>
      <div class="field"><label for="tk-pr">${T('Priority', 'الأولوية')}</label><select class="select" id="tk-pr" name="priority">${PRIORITIES.map(p => html`<option value="${p}" ${v.priority === p ? raw('selected') : ''}>${prLabel(p)}</option>`)}</select></div>
      <div class="field"><label for="tk-cat">${T('Category', 'التصنيف')}</label><select class="select" id="tk-cat" name="category">${CATEGORIES.map(([k, en, ar]) => html`<option value="${k}" ${v.category === k ? raw('selected') : ''}>${T(en, ar)}</option>`)}</select></div>
      <div class="field"><label for="tk-job">${T('Related job (optional)', 'وظيفة مرتبطة (اختياري)')}</label><select class="select" id="tk-job" name="jobId"><option value="">—</option>${jobs.map(j => html`<option value="${j.id}" ${String(v.jobId) === String(j.id) ? raw('selected') : ''}>${j.title} · ${j.company}</option>`)}</select></div>
    </div>
    <p class="tk-err small" role="alert" hidden></p>
    <div class="confirm-actions">${t ? html`<button type="button" class="btn btn-danger-ghost" data-del>${icon('trash', 15)}${T('Delete', 'امسح')}</button><span class="grow"></span>` : ''}
      <button type="button" class="btn" data-cancel>${T('Cancel', 'إلغاء')}</button><button type="submit" class="btn btn-primary">${t ? T('Save', 'احفظ') : T('Add task', 'ضيف المهمة')}</button></div>
  </form>` });
  const f = $('form', m.el);
  $('[data-cancel]', f).onclick = () => m.close();
  const del = $('[data-del]', f); if (del) del.onclick = () => { m.close(); removeWithUndo(t.id); };
  f.addEventListener('submit', e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f));
    d.title = d.title.trim();
    if (!d.title) { const er = $('.tk-err', f); er.textContent = T('Write the task.', 'اكتب المهمة.'); er.hidden = false; $('#tk-title', f).focus(); return; }
    d.jobId = d.jobId ? (isNaN(+d.jobId) ? d.jobId : +d.jobId) : null;
    if (t) { store.updateTask(t.id, d); toast(T('Task saved', 'المهمة اتحفظت')); }
    else { store.addTask(d); toast(T('Task added', 'المهمة اتضافت')); }
    m.close();
  });
  return m;
}
export function toggleDone(id) {
  const t = store.task(id); if (!t) return;
  const done = !t.completed;
  store.updateTask(id, { completed: done, completedAt: done ? new Date().toISOString() : null });
  if (done) toast(T('Done — nice!', 'خلصت — برافو!'), { undo: () => store.updateTask(id, { completed: false, completedAt: null }) });
}
export function removeWithUndo(id) {
  const i = store.db.tasks.findIndex(x => String(x.id) === String(id)); const t = store.removeTask(id); if (!t) return;
  toast(T('Task deleted', 'المهمة اتمسحت'), { undo: () => store.restoreTask(t, i) });
}

export function taskRow(t, { select = false, picked = false } = {}) {
  const j = t.jobId != null ? store.job(t.jobId) : null, late = isOverdue(t);
  return html`<li class="tk-row${t.completed ? ' done' : ''}${late ? ' late' : ''}" data-task="${t.id}">
    ${select ? html`<label class="tk-pick"><input type="checkbox" data-pick="${t.id}" ${picked ? raw('checked') : ''}><span class="sr">${T('Select', 'اختار')} ${t.title}</span></label>` : ''}
    <button type="button" class="tk-check" data-t="done" aria-pressed="${!!t.completed}" aria-label="${t.completed ? T('Mark as not done', 'رجّعها مش خلصانة') : T('Mark as done', 'علّمها خلصت')}: ${t.title}">${icon('check', 14)}</button>
    <div class="tk-main"><button type="button" class="tk-title" data-t="edit" dir="auto">${t.title}</button>
      ${t.description ? html`<p class="tk-desc small muted" dir="auto">${t.description}</p>` : ''}
      <p class="tk-meta small">
        <span class="tk-pr pr-${t.priority || 'medium'}">${prLabel(t.priority || 'medium')}</span>
        <span class="tag">${catLabel(t.category)}</span>
        ${t.dueDate ? html`<span class="tk-due${late ? ' late' : ''}">${icon('clock', 13)}${dueText(t)}</span>` : ''}
        ${t.link ? html`<a class="tk-link small" href="${t.link}">${icon('book', 13)}${T('Open plan', 'افتح الخطة')}</a>` : ''}
        ${j ? html`<button type="button" class="tk-job" data-t="job" data-id="${j.id}">${logo(j.company, 18)}<span>${j.company}</span></button>` : ''}
      </p></div>
  </li>`;
}

export function mount(el) {
  el.classList.add('tasks');
  const st = { f: sessionStorage.getItem('jh:taskFilter') || 'open', sort: store.pref('taskSort', 'due'), q: '', picked: new Set() };
  try { sessionStorage.removeItem('jh:taskFilter'); } catch (_) {}
  const paint = () => {
    const all = tasks(), q = st.q.trim().toLowerCase();
    const list = sorted(all.filter(t => matches(t, st.f) && (!q || [t.title, t.description, catLabel(t.category)].join(' ').toLowerCase().includes(q))), st.sort);
    st.picked.forEach(id => { if (!all.some(t => String(t.id) === id)) st.picked.delete(id); });
    const open = all.filter(t => !t.completed).length, late = all.filter(t => isOverdue(t)).length;
    render(el, html`
      <div class="tk-head">
        <p class="muted">${all.length ? T(`${open} to do${late ? ` · ${late} overdue` : ''}`, `${plural(open, ['', ''], ['مهمة واحدة', 'مهمتين', 'مهام', 'مهمة'])} لسه${late ? ` · ${num(late)} متأخرة` : ''}`) : T('Small steps that move your search forward.', 'خطوات صغيرة بتحرّك البحث لقدّام.')}</p>
        <button type="button" class="btn btn-primary" data-t="new">${icon('plus', 16)}<span>${T('New task', 'مهمة جديدة')}</span></button>
      </div>
      <form class="tk-quick card" data-quick><label for="tk-q" class="sr">${T('Quick add', 'إضافة سريعة')}</label>
        ${icon('plus', 16)}<input class="tk-q-in" id="tk-q" dir="auto" maxlength="200" autocomplete="off" placeholder="${T('Add a task and press Enter — e.g. “Call HR tomorrow”', 'اكتب مهمة واضغط Enter — مثلًا «كلّم الـHR بكرة»')}"></form>
      <div class="tk-bar">
        <div class="tk-chips" role="group" aria-label="${T('Filter tasks', 'فلترة المهام')}">${FILTERS.map(([k, en, ar]) => {
          const n = all.filter(t => matches(t, k)).length;
          return html`<button type="button" class="fchip" data-f="${k}" aria-pressed="${st.f === k}">${T(en, ar)} <span class="fchip-n num">${num(n)}</span></button>`; })}</div>
        <div class="tk-tools">
          <label class="sr" for="tk-search">${T('Search tasks', 'دوّر في المهام')}</label><input class="input tk-search" id="tk-search" type="search" value="${st.q}" placeholder="${T('Search', 'دوّر')}">
          <label class="sr" for="tk-sort">${T('Sort', 'الترتيب')}</label><select class="select tk-sort" id="tk-sort">${SORTS.map(([k, en, ar]) => html`<option value="${k}" ${st.sort === k ? raw('selected') : ''}>${T('Sort: ', 'الترتيب: ')}${T(en, ar)}</option>`)}</select>
        </div>
      </div>
      ${list.length ? html`<div class="tk-bulk"><label class="tk-pick"><input type="checkbox" data-pickall ${st.picked.size && st.picked.size === list.length ? raw('checked') : ''}> ${T('Select all', 'اختار الكل')}</label>
          ${st.picked.size ? html`<span class="small muted num">${T(`${st.picked.size} selected`, `${num(st.picked.size)} متختارة`)}</span>
          <button type="button" class="btn btn-sm" data-t="bulk-done">${icon('check', 14)}${T('Mark complete', 'علّمهم خلصوا')}</button>
          <button type="button" class="btn btn-sm btn-danger-ghost" data-t="bulk-del">${icon('trash', 14)}${T('Delete selected', 'امسح المختار')}</button>` : ''}</div>
        <ul class="tk-list card">${list.map(t => taskRow(t, { select: true, picked: st.picked.has(String(t.id)) }))}</ul>`
      : html`<div class="empty">${all.length ? html`<h2>${T('Nothing here', 'مفيش حاجة هنا')}</h2><p>${T('Try another filter.', 'جرّب فلتر تاني.')}</p>`
          : html`<h2>${T('No tasks yet', 'مفيش مهام لسه')}</h2><p>${T('Break your search into small tasks: research a company, update your CV, prepare a story.', 'قسّم البحث لمهام صغيرة: ذاكر عن شركة، حدّث السي في، حضّر قصة للمقابلة.')}</p>
            <button type="button" class="btn btn-primary" data-t="new">${icon('plus', 16)}<span>${T('New task', 'مهمة جديدة')}</span></button>`}</div>`}`);
  };
  paint();
  const off = store.on('change', e => { if (!e || ['task', 'job'].includes(e.kind) || e.all) { const a = document.activeElement, id = a && a.id; paint(); if (id) { const n = $('#' + id, el); if (n) { n.focus(); if (n.setSelectionRange && n.type !== 'search') try { n.setSelectionRange(n.value.length, n.value.length); } catch (_) {} } } } });
  const onClick = async e => {
    const f = e.target.closest('[data-f]'); if (f) { st.f = f.dataset.f; st.picked.clear(); paint(); $(`[data-f="${st.f}"]`, el).focus(); return; }
    const b = e.target.closest('[data-t]'); if (!b) return;
    const row = b.closest('[data-task]'), id = row && row.dataset.task, a = b.dataset.t;
    if (a === 'new') taskForm(null);
    else if (a === 'done') { toggleDone(id); const n = $(`[data-task="${id}"] .tk-check`, el); n && n.focus(); }
    else if (a === 'edit') taskForm(store.task(id));
    else if (a === 'job' && window.JHApp) window.JHApp.openJob(b.dataset.id);
    else if (a === 'bulk-done') { const ids = [...st.picked]; ids.forEach(x => store.updateTask(x, { completed: true, completedAt: new Date().toISOString() })); st.picked.clear(); paint(); toast(T(`${ids.length} marked complete`, `${num(ids.length)} اتعلّموا خلصوا`), { undo: () => ids.forEach(x => store.updateTask(x, { completed: false, completedAt: null })) }); }
    else if (a === 'bulk-del') {
      const ids = [...st.picked];
      if (!await confirmBox(T(`Delete ${ids.length} tasks?`, `تمسح ${plural(ids.length, ['', ''], ['مهمة واحدة', 'مهمتين', 'مهام', 'مهمة'])}؟`), { ok: T('Delete', 'امسح'), danger: true })) return;
      const gone = ids.map(x => ({ i: store.db.tasks.findIndex(t => String(t.id) === x), t: store.task(x) })).filter(x => x.t).sort((p, q) => q.i - p.i);
      gone.forEach(x => store.removeTask(x.t.id)); st.picked.clear(); paint();
      toast(T('Tasks deleted', 'المهام اتمسحت'), { undo: () => gone.slice().reverse().forEach(x => store.restoreTask(x.t, x.i)) });
    }
  };
  const onChange = e => {
    if (e.target.id === 'tk-sort') { st.sort = e.target.value; store.setPref('taskSort', st.sort); paint(); $('#tk-sort', el).focus(); return; }
    const p = e.target.closest('[data-pick]'); if (p) { p.checked ? st.picked.add(p.dataset.pick) : st.picked.delete(p.dataset.pick); paint(); const n = $(`[data-pick="${p.dataset.pick}"]`, el); n && n.focus(); return; }
    if (e.target.matches('[data-pickall]')) { const ids = $$('[data-pick]', el).map(x => x.dataset.pick); if (e.target.checked) ids.forEach(x => st.picked.add(x)); else st.picked.clear(); paint(); $('[data-pickall]', el).focus(); }
  };
  const onInput = e => { if (e.target.id === 'tk-search') { st.q = e.target.value; paint(); const n = $('#tk-search', el); n.focus(); n.setSelectionRange(st.q.length, st.q.length); } };
  const onSubmit = e => {
    if (!e.target.matches('[data-quick]')) return; e.preventDefault();
    const inp = $('#tk-q', el), v = quickParse(inp.value); if (!v.title) return;
    store.addTask(v); toast(T('Task added', 'المهمة اتضافت')); const n = $('#tk-q', el); if (n) { n.value = ''; n.focus(); }
  };
  el.addEventListener('click', onClick); el.addEventListener('change', onChange); el.addEventListener('input', onInput); el.addEventListener('submit', onSubmit);
  return () => { off(); el.removeEventListener('click', onClick); el.removeEventListener('change', onChange); el.removeEventListener('input', onInput); el.removeEventListener('submit', onSubmit); };
}

// «كلّم الـHR بكرة !» → ميعاد بكرة وأولوية عالية
export function quickParse(text, now = new Date()) {
  let t = String(text || '').trim(), due = '', priority = 'medium';
  const add = n => store.iso(new Date(now.getFullYear(), now.getMonth(), now.getDate() + n));
  const rules = [[/\s*(?:^|\s)(today|النهارده|اليوم)\s*$/i, 0], [/\s*(?:^|\s)(tomorrow|بكرة|بكره|غدا|غدًا)\s*$/i, 1], [/\s*(?:^|\s)(next week|الأسبوع الجاي|الاسبوع الجاي)\s*$/i, 7]];
  for (let k = 0; k < 2; k++) {
    if (/\s*!+\s*$/.test(t)) { priority = 'high'; t = t.replace(/\s*!+\s*$/, ''); }
    for (const [re, n] of rules) if (re.test(t)) { due = add(n); t = t.replace(re, ''); }
  }
  return { title: t.trim(), dueDate: due, priority };
}
