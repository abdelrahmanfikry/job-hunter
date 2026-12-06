// parity/reviews.js — تقييمك ومراجعاتك للشركة (زي «Reviews» في تفاصيل الشركة في القديم). بتتخزن في company.reviews.
import * as store from '../store.js';
import { T, num, fmtDate } from '../i18n.js';
import { html, raw, icon, $, toast } from '../ui.js';

export const SIZES = ['1-10', '11-50', '51-200', '201-500', '501-1000', '1000+'];
export function avg(c) {
  const r = (c && c.reviews || []).map(x => +x.rating).filter(x => x > 0);
  if (r.length) return Math.round(r.reduce((a, b) => a + b, 0) / r.length * 10) / 10;
  return +c.rating || 0;
}
export const starsTxt = n => raw(`<span class="rv-stars" aria-hidden="true">${'★'.repeat(Math.round(n))}${'☆'.repeat(5 - Math.round(n))}</span>`);
export function ratingChip(c) {
  const a = avg(c); if (!a) return '';
  return html`<span class="rv-chip" title="${T('Your rating', 'تقييمك')}">${icon('star', 12)}<span class="num">${num(a)}</span><span class="sr">${T(' out of 5', ' من ٥')}</span></span>`;
}
// حقول إضافية في فورم الشركة
export function formFields(c) {
  return html`<div class="grid-2">
    <div class="field"><label for="co-size">${T('Company size', 'حجم الشركة')}</label><select class="select" id="co-size" name="size"><option value="">—</option>${SIZES.map(s => html`<option value="${s}" ${c && c.size === s ? raw('selected') : ''}>${T(s + ' employees', s + ' موظف')}</option>`)}</select></div>
    <div class="field"><label for="co-rate">${T('Your rating', 'تقييمك')}</label><select class="select" id="co-rate" name="rating"><option value="">—</option>${[5, 4, 3, 2, 1].map(n => html`<option value="${n}" ${c && +c.rating === n ? raw('selected') : ''}>${'★'.repeat(n)} ${num(n)}</option>`)}</select></div></div>`;
}
export function section(c) {
  const list = (c.reviews || []).slice().reverse(), a = avg(c);
  return html`<section class="co-sec rv-sec"><h3 class="section-title">${T('Reviews', 'المراجعات')} ${a ? html`<span class="rv-avg">${starsTxt(a)} <b class="num">${num(a)}</b></span>` : ''}</h3>
    ${list.length ? html`<ul class="rv-list">${list.map((r, i) => html`<li><div class="rv-top">${starsTxt(+r.rating || 0)}<span class="sr">${num(+r.rating || 0)} / ${num(5)}</span><time class="small muted">${fmtDate(r.date, { day: 'numeric', month: 'short', year: 'numeric' })}</time>
        <button type="button" class="icon-btn gr-x" data-rv-del="${list.length - 1 - i}" aria-label="${T('Delete review', 'امسح المراجعة')}">${icon('close', 14)}</button></div><p dir="auto">${r.text}</p></li>`)}</ul>`
      : html`<p class="muted small">${T('Interviewed here or heard about the culture? Write it down before you forget.', 'عملت مقابلة هنا أو سمعت عن جو الشغل؟ اكتبه قبل ما تنساه.')}</p>`}
    <form class="rv-form" data-rv-form novalidate>
      <div class="rv-row"><label class="sr" for="rv-r-${c.id}">${T('Rating', 'التقييم')}</label><select class="select" id="rv-r-${c.id}" name="rating">${[5, 4, 3, 2, 1].map(n => html`<option value="${n}">${'★'.repeat(n)}${'☆'.repeat(5 - n)}</option>`)}</select>
        <label class="sr" for="rv-t-${c.id}">${T('Your review', 'مراجعتك')}</label><input class="input" id="rv-t-${c.id}" name="text" dir="auto" maxlength="1000" placeholder="${T('Interview process, people, pay…', 'المقابلة، الناس، المرتب…')}">
        <button type="submit" class="btn btn-sm">${T('Add review', 'ضيف المراجعة')}</button></div></form></section>`;
}
export function bind(body, getCompany) {
  body.addEventListener('submit', e => {
    const f = e.target.closest('[data-rv-form]'); if (!f) return; e.preventDefault();
    const c = getCompany(); if (!c) return;
    const d = Object.fromEntries(new FormData(f)); const text = String(d.text || '').trim();
    if (!text) { $('input[name=text]', f).focus(); return; }
    store.updateCompany(c.id, { reviews: (c.reviews || []).concat({ rating: +d.rating || 5, text, date: new Date().toISOString() }) });
    toast(T('Review added', 'المراجعة اتضافت'));
    const n = $('[data-rv-form] input[name=text]', body); n && n.focus();
  });
  body.addEventListener('click', e => {
    const b = e.target.closest('[data-rv-del]'); if (!b) return;
    const c = getCompany(); if (!c) return;
    const i = +b.dataset.rvDel, old = (c.reviews || []).slice(), r = old[i];
    store.updateCompany(c.id, { reviews: old.filter((_, k) => k !== i) });
    toast(T('Review deleted', 'المراجعة اتمسحت'), { undo: () => { const cc = getCompany(); cc && store.updateCompany(cc.id, { reviews: (cc.reviews || []).slice(0, i).concat(r, (cc.reviews || []).slice(i)) }); } });
  });
}
