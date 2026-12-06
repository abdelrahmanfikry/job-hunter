// parity/blocks.js — كروت صغيرة بتتحط في شاشات تانية: «مهامك» في النهارده.
import * as store from '../store.js';
import { T, num } from '../i18n.js';
import { html, icon } from '../ui.js';
import { tasksToday, openTasks, isOverdue } from './data.js';

const dueTxt = t => { const d = store.daysBetween(new Date(), store.parse(t.dueDate)); return d < 0 ? T('overdue', 'متأخرة') : d === 0 ? T('today', 'النهارده') : d === 1 ? T('tomorrow', 'بكرة') : ''; };

export function tasksCard() {
  const open = openTasks(); if (!open.length) return '';
  const now = tasksToday();
  const soon = open.filter(t => !now.includes(t)).sort((a, b) => (a.dueDate || '9999').localeCompare(b.dueDate || '9999')).slice(0, Math.max(0, 3 - now.length));
  const list = now.slice(0, 5).concat(soon);
  return html`<section class="card card-pad tk-card" data-tasks-card aria-labelledby="tkc-h">
    <div class="sc-head"><h2 id="tkc-h" class="section-title">${icon('check', 16)}${T('Your tasks', 'مهامك')}</h2>
      <a class="small" href="#/tasks">${T(`All ${open.length}`, `الكل (${num(open.length)})`)}</a></div>
    <ul class="tkc-list">${list.map(t => html`<li class="${isOverdue(t) ? 'late' : ''}">
      <button type="button" class="tk-check" data-tk-done="${t.id}" aria-label="${T('Mark as done', 'علّمها خلصت')}: ${t.title}">${icon('check', 12)}</button>
      <span class="tkc-t" dir="auto">${t.title}</span>${t.dueDate && dueTxt(t) ? html`<span class="tkc-d small">${dueTxt(t)}</span>` : ''}</li>`)}</ul>
  </section>`;
}
// ضغطة «خلصت» من الكارت
export function onTasksCardClick(e) {
  const b = e.target.closest('[data-tk-done]'); if (!b) return false;
  import('../views/tasks.js').then(m => m.toggleDone(b.dataset.tkDone));
  return true;
}
