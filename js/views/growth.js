// growth.js — «أهدافك وشهاداتك»: أهداف بخطوات ونسبة إنجاز وميعاد، الكورسات اللي بتاخدها، شهاداتك (مع تنبيه قبل الانتهاء)،
// ومكتبة نصايح — زي «Career Development» في القديم (Goals / Courses / Certificates / Tips).
import * as store from '../store.js';
import { T, isAr, num, fmtDate, rel, plural } from '../i18n.js';
import { html, render, raw, icon, $, $$, toast, modal, confirmBox } from '../ui.js';
import { growth, saveGrowth, upsert, removeFrom, restoreTo, goalPct, expiresIn, uid } from '../parity/data.js';

const TABS = [['goals', 'Goals', 'الأهداف', 'target'], ['courses', 'Courses', 'الكورسات', 'book'], ['certs', 'Certificates', 'الشهادات', 'star'], ['tips', 'Tips', 'النصايح', 'spark']];
const GOAL_CAT = [['skill', 'Skill development', 'تطوير مهارة'], ['cert', 'Get a certification', 'شهادة'], ['promotion', 'Promotion', 'ترقية'], ['change', 'Career change', 'تغيير مجال'], ['job', 'Land a job', 'وظيفة جديدة'], ['other', 'Other', 'تاني']];
const TIP_CAT = [['interview', 'Interviews', 'المقابلات'], ['learning', 'Learning', 'التعلّم'], ['networking', 'Networking', 'العلاقات'], ['productivity', 'Productivity', 'الإنتاجية'], ['leadership', 'Leadership', 'القيادة'], ['other', 'Other', 'تاني']];
const C_STATUS = [['planned', 'Planned', 'ناوي'], ['doing', 'In progress', 'شغّال فيه'], ['done', 'Completed', 'خلّصته']];
const PR = [['high', 'High', 'عالية'], ['medium', 'Medium', 'متوسطة'], ['low', 'Low', 'قليلة']];
const lab = (list, k) => { const x = list.find(([a]) => a === k) || list[list.length - 1]; return T(x[1], x[2]); };
const opts = (list, v) => list.map(([k, en, ar]) => html`<option value="${k}" ${v === k ? raw('selected') : ''}>${T(en, ar)}</option>`);
const safeUrl = u => /^https?:\/\//i.test(String(u || '').trim()) ? String(u).trim() : '';
const days = d => d ? store.daysBetween(new Date(), store.parse(d)) : null;

// ---------- نافذة عامة لأي عنصر ----------
function formModal({ title, fields, item, onSave, onDelete }) {
  const m = modal({ title, body: html`<form class="gr-form" novalidate>
    <div class="gr-fgrid">${fields.map(f => html`<div class="field${f.wide ? ' wide' : ''}"><label for="gf-${f.k}">${f.l}</label>${
      f.type === 'select' ? html`<select class="select" id="gf-${f.k}" name="${f.k}">${f.empty ? html`<option value="">—</option>` : ''}${opts(f.opts, item[f.k] ?? f.def)}</select>`
      : f.type === 'area' ? html`<textarea class="textarea" id="gf-${f.k}" name="${f.k}" rows="${f.rows || 3}" dir="auto" maxlength="${f.max || 4000}">${item[f.k] || ''}</textarea>`
      : html`<input class="input" id="gf-${f.k}" name="${f.k}" type="${f.type || 'text'}" ${f.type === 'url' ? raw('dir="ltr" inputmode="url" placeholder="https://…"') : raw('dir="auto"')} ${f.type === 'number' ? raw('min="0" step="any" inputmode="decimal"') : ''} value="${item[f.k] ?? ''}" ${f.req ? raw('required') : ''} ${f.first ? raw('autofocus') : ''} maxlength="300">`}
      ${f.hint ? html`<p class="hint">${f.hint}</p>` : ''}</div>`)}</div>
    <p class="gr-err small" role="alert" hidden></p>
    <div class="confirm-actions">${onDelete ? html`<button type="button" class="btn btn-danger-ghost" data-del>${icon('trash', 15)}${T('Delete', 'امسح')}</button><span class="grow"></span>` : ''}
      <button type="button" class="btn" data-cancel>${T('Cancel', 'إلغاء')}</button><button type="submit" class="btn btn-primary">${T('Save', 'احفظ')}</button></div></form>` });
  const f = $('form', m.el);
  $('[data-cancel]', f).onclick = () => m.close();
  if (onDelete) $('[data-del]', f).onclick = () => { m.close(); onDelete(); };
  f.addEventListener('submit', e => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f)); Object.keys(d).forEach(k => { d[k] = String(d[k]).trim(); });
    const miss = fields.find(x => x.req && !d[x.k]);
    if (miss) { const er = $('.gr-err', f); er.textContent = T('Fill in: ', 'اكتب: ') + miss.l; er.hidden = false; $('#gf-' + miss.k, f).focus(); return; }
    const bad = fields.find(x => x.type === 'url' && d[x.k] && !safeUrl(d[x.k]));
    if (bad) { const er = $('.gr-err', f); er.textContent = T('Links must start with https://', 'اللينك لازم يبدأ بـ https://'); er.hidden = false; $('#gf-' + bad.k, f).focus(); return; }
    onSave(d); m.close();
  });
  return m;
}
function del(list, id, what) {
  const r = removeFrom(list, id); if (!r) return;
  toast(T(`${what} deleted`, `اتمسح`), { undo: () => restoreTo(list, r.item, r.index) });
}

// ---------- الأهداف ----------
function goalForm(g) {
  formModal({ title: g ? T('Edit goal', 'عدّل الهدف') : T('New goal', 'هدف جديد'), item: g || { priority: 'medium', category: 'skill' },
    fields: [{ k: 'title', l: T('Goal', 'الهدف'), req: true, first: true, wide: true }, { k: 'description', l: T('Why it matters (optional)', 'ليه مهم (اختياري)'), type: 'area', wide: true, rows: 2 },
      { k: 'deadline', l: T('Deadline', 'الميعاد'), type: 'date' }, { k: 'priority', l: T('Priority', 'الأولوية'), type: 'select', opts: PR, def: 'medium' },
      { k: 'category', l: T('Category', 'التصنيف'), type: 'select', opts: GOAL_CAT, def: 'skill' },
      ...(g ? [] : [{ k: 'steps', l: T('Steps (one per line)', 'الخطوات (كل خطوة في سطر)'), type: 'area', wide: true, rows: 4, hint: T('Small milestones make the goal measurable.', 'خطوات صغيرة بتخلّي الهدف يتقاس.') }])],
    onSave: d => {
      const steps = (d.steps || '').split('\n').map(s => s.trim()).filter(Boolean).map(t => ({ id: uid(), t, done: false })); delete d.steps;
      if (g) upsert('goals', { ...g, ...d }); else upsert('goals', { ...d, milestones: steps, done: false });
      toast(g ? T('Goal saved', 'الهدف اتحفظ') : T('Goal added', 'الهدف اتضاف'));
    }, onDelete: g ? () => del('goals', g.id, T('Goal', 'الهدف')) : null });
}
function goalsTab(g) {
  const list = g.goals.slice().sort((a, b) => (a.done ? 1 : 0) - (b.done ? 1 : 0) || (a.deadline || '9999').localeCompare(b.deadline || '9999'));
  if (!list.length) return empty(T('Set a goal for your career', 'حط هدف لمسارك'), T('“Get the AWS Cloud Practitioner certificate by March” — break it into steps and tick them off.', '«آخد شهادة AWS قبل مارس» — قسّمه لخطوات وعلّم عليها وإنت بتخلّص.'), 'goal', T('New goal', 'هدف جديد'));
  return html`<ul class="gr-goals">${list.map(x => {
    const pct = goalPct(x), dl = days(x.deadline), late = !x.done && dl != null && dl < 0;
    return html`<li class="card card-pad gr-goal${x.done ? ' done' : ''}" data-id="${x.id}">
      <div class="gr-g-top"><div class="gr-g-t"><h3 dir="auto">${x.title}</h3>
          <p class="small muted">${lab(GOAL_CAT, x.category)}${x.deadline ? html` · <span class="${late ? 'gr-late' : ''}">${x.done ? fmtDate(x.deadline) : late ? T('Overdue · ', 'متأخر · ') + rel(dl) : T('Due ', 'الميعاد ') + (Math.abs(dl) <= 7 ? rel(dl) : fmtDate(x.deadline))}</span>` : ''}${x.priority === 'high' ? html` · <b class="gr-hi">${T('High priority', 'أولوية عالية')}</b>` : ''}</p></div>
        <div class="gr-g-a"><button type="button" class="btn btn-sm${x.done ? '' : ' btn-primary'}" data-a="goal-done">${icon(x.done ? 'undo' : 'check', 14)}${x.done ? T('Reopen', 'رجّعه') : T('Achieved', 'حقّقته')}</button>
          <button type="button" class="icon-btn" data-a="goal-edit" aria-label="${T('Edit', 'عدّل')}: ${x.title}">${icon('edit', 16)}</button></div></div>
      ${x.description ? html`<p class="small" dir="auto">${x.description}</p>` : ''}
      <div class="gr-prog"><span class="pf-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${T('Progress', 'الإنجاز')}: ${x.title}"><i style="width:${pct}%"></i></span><b class="num small">${num(pct)}%</b></div>
      <ul class="gr-steps">${(x.milestones || []).map(s => html`<li><label class="gr-step${s.done ? ' done' : ''}"><input type="checkbox" data-step="${s.id}" ${s.done ? raw('checked') : ''}><span dir="auto">${s.t}</span></label>
          <button type="button" class="icon-btn gr-x" data-a="step-del" data-step-id="${s.id}" aria-label="${T('Remove step', 'شيل الخطوة')}: ${s.t}">${icon('close', 14)}</button></li>`)}</ul>
      ${x.done ? '' : html`<form class="gr-addstep" data-addstep><label class="sr" for="gs-${x.id}">${T('Add a step', 'ضيف خطوة')}</label><input class="input" id="gs-${x.id}" dir="auto" maxlength="200" placeholder="${T('+ Add a step', '+ ضيف خطوة')}"></form>`}
    </li>`; })}</ul>`;
}

// ---------- الكورسات ----------
function courseForm(c) {
  formModal({ title: c ? T('Edit course', 'عدّل الكورس') : T('New course', 'كورس جديد'), item: c || { type: 'free', status: 'doing', progress: 0 },
    fields: [{ k: 'title', l: T('Course title', 'اسم الكورس'), req: true, first: true, wide: true }, { k: 'provider', l: T('Provider', 'المنصة'), hint: T('Coursera, Udemy, YouTube, ITI…', 'كورسيرا، يوديمي، يوتيوب، ITI…') },
      { k: 'type', l: T('Price', 'السعر'), type: 'select', opts: [['free', 'Free', 'مجاني'], ['paid', 'Paid', 'مدفوع']] }, { k: 'hours', l: T('Duration (hours)', 'المدة (ساعات)'), type: 'number' },
      { k: 'status', l: T('Status', 'الحالة'), type: 'select', opts: C_STATUS }, { k: 'progress', l: T('Progress (%)', 'الإنجاز (٪)'), type: 'number' },
      { k: 'link', l: T('Course link', 'لينك الكورس'), type: 'url', wide: true }, { k: 'description', l: T('Notes (optional)', 'ملاحظات (اختياري)'), type: 'area', wide: true, rows: 2 }],
    onSave: d => {
      d.progress = Math.max(0, Math.min(100, Math.round(+d.progress || 0)));
      if (d.status === 'done') { d.progress = 100; d.doneAt = (c && c.doneAt) || store.today(); } else d.doneAt = '';
      upsert('courses', { ...(c || {}), ...d }); toast(c ? T('Course saved', 'الكورس اتحفظ') : T('Course added', 'الكورس اتضاف'));
    }, onDelete: c ? () => del('courses', c.id, T('Course', 'الكورس')) : null });
}
function coursesTab(g) {
  const order = { doing: 0, planned: 1, done: 2 };
  const list = g.courses.slice().sort((a, b) => (order[a.status] ?? 1) - (order[b.status] ?? 1));
  if (!list.length) return empty(T('Track the courses you take', 'تابع الكورسات اللي بتاخدها'), T('Keep every course in one place — progress, link and when you finished.', 'كل كورساتك في مكان واحد — وصلت لفين، اللينك، وخلّصت إمتى.'), 'course', T('New course', 'كورس جديد'));
  const hours = g.courses.filter(c => c.status === 'done').reduce((a, c) => a + (+c.hours || 0), 0);
  return html`<p class="small muted gr-sum">${T(`${g.courses.filter(c => c.status === 'done').length} completed · ${hours} hours of learning`, `${num(g.courses.filter(c => c.status === 'done').length)} خلصوا · ${num(hours)} ساعة تعلّم`)}</p>
  <ul class="gr-cards">${list.map(c => html`<li class="card card-pad gr-course st-${c.status || 'planned'}" data-id="${c.id}">
    <div class="gr-c-top"><h3 dir="auto">${c.title}</h3><span class="tag">${c.type === 'paid' ? T('Paid', 'مدفوع') : T('Free', 'مجاني')}</span></div>
    <p class="small muted">${[c.provider, c.hours ? T(`${c.hours} h`, `${num(+c.hours)} ساعة`) : ''].filter(Boolean).join(' · ')}</p>
    ${c.description ? html`<p class="small" dir="auto">${c.description}</p>` : ''}
    <div class="gr-prog"><span class="pf-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${+c.progress || 0}" aria-label="${T('Progress', 'الإنجاز')}: ${c.title}"><i style="width:${+c.progress || 0}%"></i></span><b class="num small">${num(+c.progress || 0)}%</b></div>
    <div class="gr-c-a"><span class="small ${c.status === 'done' ? 'gr-ok' : 'muted'}">${lab(C_STATUS, c.status || 'planned')}${c.status === 'done' && c.doneAt ? ' · ' + fmtDate(c.doneAt) : ''}</span><span class="grow"></span>
      ${c.status !== 'done' ? html`<button type="button" class="btn btn-sm" data-a="course-plus" aria-label="${T('Add 10% progress', 'زوّد ١٠٪')}: ${c.title}">+10%</button><button type="button" class="btn btn-sm" data-a="course-done">${icon('check', 14)}${T('Completed', 'خلّصته')}</button>` : ''}
      ${safeUrl(c.link) ? html`<a class="icon-btn" href="${safeUrl(c.link)}" target="_blank" rel="noopener" aria-label="${T('Open course', 'افتح الكورس')}: ${c.title}">${icon('link', 16)}</a>` : ''}
      <button type="button" class="icon-btn" data-a="course-edit" aria-label="${T('Edit', 'عدّل')}: ${c.title}">${icon('edit', 16)}</button></div>
  </li>`)}</ul>`;
}

// ---------- الشهادات ----------
function certForm(c) {
  formModal({ title: c ? T('Edit certificate', 'عدّل الشهادة') : T('New certificate', 'شهادة جديدة'), item: c || { date: store.today() },
    fields: [{ k: 'title', l: T('Certificate', 'الشهادة'), req: true, first: true, wide: true }, { k: 'issuer', l: T('Issued by', 'من'), req: true },
      { k: 'credential', l: T('Credential ID (optional)', 'رقم الشهادة (اختياري)') }, { k: 'date', l: T('Date earned', 'تاريخ الحصول عليها'), type: 'date' }, { k: 'expiry', l: T('Expires (optional)', 'بتنتهي (اختياري)'), type: 'date' },
      { k: 'link', l: T('Certificate link', 'لينك الشهادة'), type: 'url', wide: true }, { k: 'description', l: T('Notes (optional)', 'ملاحظات (اختياري)'), type: 'area', wide: true, rows: 2 }],
    onSave: d => { upsert('certs', { ...(c || {}), ...d }); toast(c ? T('Certificate saved', 'الشهادة اتحفظت') : T('Certificate added', 'الشهادة اتضافت')); },
    onDelete: c ? () => del('certs', c.id, T('Certificate', 'الشهادة')) : null });
}
function certsTab(g) {
  const list = g.certs.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  if (!list.length) return empty(T('Show what you’ve earned', 'سجّل الشهادات اللي خدتها'), T('Add certificates with their link — you can copy them into your CV and LinkedIn.', 'ضيف شهاداتك بلينكاتها — تقدر تنقلها للسيرة ولينكدإن.'), 'cert', T('New certificate', 'شهادة جديدة'));
  return html`<ul class="gr-cards">${list.map(c => {
    const ex = expiresIn(c), soon = ex != null && ex >= 0 && ex <= 60, gone = ex != null && ex < 0;
    return html`<li class="card card-pad gr-cert" data-id="${c.id}">
      <div class="gr-c-top"><span class="gr-badge" aria-hidden="true">${icon('star', 18)}</span><div class="gr-g-t"><h3 dir="auto">${c.title}</h3><p class="small muted" dir="auto">${c.issuer}${c.date ? ' · ' + fmtDate(c.date, { month: 'short', year: 'numeric' }) : ''}</p></div></div>
      ${c.credential ? html`<p class="small muted">${T('ID', 'الرقم')}: <span dir="ltr">${c.credential}</span></p>` : ''}
      ${c.description ? html`<p class="small" dir="auto">${c.description}</p>` : ''}
      ${gone ? html`<p class="small gr-late">${icon('clock', 13)}${T('Expired ', 'انتهت ')}${fmtDate(c.expiry)}</p>` : soon ? html`<p class="small gr-soon">${icon('clock', 13)}${T('Expires ', 'بتنتهي ')}${rel(ex)}</p>` : c.expiry ? html`<p class="small muted">${T('Valid until ', 'سارية لحد ')}${fmtDate(c.expiry)}</p>` : ''}
      <div class="gr-c-a"><span class="grow"></span>
        <button type="button" class="btn btn-sm btn-ghost" data-a="cert-copy">${icon('clipboard', 14)}${T('Copy for CV', 'انسخ للسيرة')}</button>
        ${safeUrl(c.link) ? html`<a class="icon-btn" href="${safeUrl(c.link)}" target="_blank" rel="noopener" aria-label="${T('Open certificate', 'افتح الشهادة')}: ${c.title}">${icon('link', 16)}</a>` : ''}
        <button type="button" class="icon-btn" data-a="cert-edit" aria-label="${T('Edit', 'عدّل')}: ${c.title}">${icon('edit', 16)}</button></div>
    </li>`; })}</ul>`;
}

// ---------- النصايح ----------
function tipForm(t) {
  formModal({ title: t ? T('Edit tip', 'عدّل النصيحة') : T('New tip', 'نصيحة جديدة'), item: t || { category: 'interview' },
    fields: [{ k: 'title', l: T('Title', 'العنوان'), req: true, first: true, wide: true }, { k: 'category', l: T('Category', 'التصنيف'), type: 'select', opts: TIP_CAT },
      { k: 'source', l: T('Source (optional)', 'المصدر (اختياري)') }, { k: 'content', l: T('Tip', 'النصيحة'), type: 'area', req: true, wide: true, rows: 5 }],
    onSave: d => { upsert('tips', { ...(t || {}), ...d }); toast(t ? T('Tip saved', 'النصيحة اتحفظت') : T('Tip added', 'النصيحة اتضافت')); },
    onDelete: t ? () => del('tips', t.id, T('Tip', 'النصيحة')) : null });
}
function tipsTab(g, st) {
  if (!g.tips.length) return empty(T('Your own playbook', 'دليلك الشخصي'), T('Save advice you don’t want to forget: interview answers that worked, things a mentor told you.', 'احفظ النصايح اللي مش عاوز تنساها: إجابات نجحت في مقابلة، كلام قالهولك منتور.'), 'tip', T('New tip', 'نصيحة جديدة'));
  const cats = [...new Set(g.tips.map(t => t.category || 'other'))];
  const list = g.tips.filter(t => st.tipCat === 'all' || (t.category || 'other') === st.tipCat);
  return html`<div class="tk-chips gr-tipcats" role="group" aria-label="${T('Filter tips', 'فلترة النصايح')}">
      <button type="button" class="fchip" data-tipcat="all" aria-pressed="${st.tipCat === 'all'}">${T('All', 'الكل')} <span class="fchip-n num">${num(g.tips.length)}</span></button>
      ${cats.map(c => html`<button type="button" class="fchip" data-tipcat="${c}" aria-pressed="${st.tipCat === c}">${lab(TIP_CAT, c)} <span class="fchip-n num">${num(g.tips.filter(t => (t.category || 'other') === c).length)}</span></button>`)}</div>
    <ul class="gr-cards gr-tips">${list.map(t => html`<li class="card card-pad gr-tip${t.pinned ? ' pinned' : ''}" data-id="${t.id}">
      <div class="gr-c-top"><h3 dir="auto">${t.title}</h3><span class="tag">${lab(TIP_CAT, t.category)}</span></div>
      <p class="gr-tip-c" dir="auto">${t.content}</p>${t.source ? html`<p class="small muted" dir="auto">— ${t.source}</p>` : ''}
      <div class="gr-c-a"><span class="grow"></span>
        <button type="button" class="icon-btn" data-a="tip-pin" aria-pressed="${!!t.pinned}" aria-label="${t.pinned ? T('Unpin', 'شيل التثبيت') : T('Pin to top', 'ثبّت فوق')}: ${t.title}">${icon('pin', 16)}</button>
        <button type="button" class="icon-btn" data-a="tip-edit" aria-label="${T('Edit', 'عدّل')}: ${t.title}">${icon('edit', 16)}</button></div>
    </li>`)}</ul>`;
}

function empty(h, p, kind, label) {
  return html`<div class="empty"><h2>${h}</h2><p>${p}</p><button type="button" class="btn btn-primary" data-new="${kind}">${icon('plus', 16)}<span>${label}</span></button></div>`;
}

export function mount(el, ctx = {}) {
  el.classList.add('growth');
  const st = { tab: TABS.some(t => t[0] === (ctx.params || [])[0]) ? ctx.params[0] : 'goals', tipCat: 'all' };
  const NEW = { goals: ['goal', T('New goal', 'هدف جديد')], courses: ['course', T('New course', 'كورس جديد')], certs: ['cert', T('New certificate', 'شهادة جديدة')], tips: ['tip', T('New tip', 'نصيحة جديدة')] };
  const paint = () => {
    const g = growth();
    g.tips.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
    const active = g.goals.filter(x => !x.done).length, doneC = g.courses.filter(c => c.status === 'done').length;
    const y = scrollY;
    render(el, html`
      <div class="gr-head"><p class="muted">${T('Goals, courses, certificates and tips — everything that grows your career.', 'أهدافك وكورساتك وشهاداتك ونصايحك — كل اللي بيكبّرك في شغلك.')}</p>
        <button type="button" class="btn btn-primary" data-new="${NEW[st.tab][0]}">${icon('plus', 16)}<span>${NEW[st.tab][1]}</span></button></div>
      <div class="gr-stats">${[[T('Active goals', 'أهداف شغّال فيها'), active], [T('Courses completed', 'كورسات خلصت'), doneC], [T('Certificates', 'شهادات'), g.certs.length], [T('Saved tips', 'نصايح محفوظة'), g.tips.length]]
        .map(([l, n]) => html`<div class="card gr-stat"><b class="num">${num(n)}</b><span class="small muted">${l}</span></div>`)}</div>
      <div class="ln-tabs gr-tabs" role="tablist" aria-label="${T('Sections', 'الأقسام')}">${TABS.map(([k, en, ar, ic]) => html`<button type="button" role="tab" id="gt-${k}" aria-controls="gp" aria-selected="${st.tab === k}" tabindex="${st.tab === k ? 0 : -1}" data-tab="${k}">${icon(ic, 15)}${T(en, ar)}</button>`)}</div>
      <div id="gp" role="tabpanel" aria-labelledby="gt-${st.tab}">${st.tab === 'goals' ? goalsTab(g) : st.tab === 'courses' ? coursesTab(g) : st.tab === 'certs' ? certsTab(g) : tipsTab(g, st)}</div>`);
    scrollTo(0, y);
  };
  paint();
  const goTab = k => { st.tab = k; try { history.replaceState(null, '', '#/growth' + (k === 'goals' ? '' : '/' + k)); } catch (_) {} paint(); $(`[data-tab="${k}"]`, el).focus(); };
  const find = (list, id) => growth()[list].find(x => x.id === id);
  const onClick = async e => {
    const t = e.target.closest('[data-tab]'); if (t) { goTab(t.dataset.tab); return; }
    const tc = e.target.closest('[data-tipcat]'); if (tc) { st.tipCat = tc.dataset.tipcat; paint(); $(`[data-tipcat="${st.tipCat}"]`, el).focus(); return; }
    const n = e.target.closest('[data-new]');
    if (n) { ({ goal: () => goalForm(null), course: () => courseForm(null), cert: () => certForm(null), tip: () => tipForm(null) })[n.dataset.new](); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const id = b.closest('[data-id]') && b.closest('[data-id]').dataset.id, a = b.dataset.a;
    if (a === 'goal-edit') goalForm(find('goals', id));
    else if (a === 'goal-done') { const x = find('goals', id); const done = !x.done; upsert('goals', { id, done, doneAt: done ? store.today() : '' }); if (done) toast(T('Goal achieved — well done!', 'الهدف اتحقق — عاش!'), { undo: () => upsert('goals', { id, done: false, doneAt: '' }) }); }
    else if (a === 'step-del') { const g = growth(), x = g.goals.find(q => q.id === id); x.milestones = x.milestones.filter(s => s.id !== b.dataset.stepId); saveGrowth(g); }
    else if (a === 'course-edit') courseForm(find('courses', id));
    else if (a === 'course-plus') { const c = find('courses', id), p = Math.min(100, (+c.progress || 0) + 10); upsert('courses', { id, progress: p, status: p >= 100 ? 'done' : 'doing', doneAt: p >= 100 ? store.today() : '' }); }
    else if (a === 'course-done') { upsert('courses', { id, progress: 100, status: 'done', doneAt: store.today() }); toast(T('Course completed — nice!', 'الكورس خلص — برافو!')); }
    else if (a === 'cert-edit') certForm(find('certs', id));
    else if (a === 'cert-copy') {
      const c = find('certs', id), line = [c.title, c.issuer, c.date ? fmtDate(c.date, { month: 'short', year: 'numeric' }) : '', c.credential ? 'ID ' + c.credential : '', safeUrl(c.link)].filter(Boolean).join(' · ');
      const { copy } = await import('../ui.js'); copy(line); toast(T('Copied', 'اتنسخ'));
    }
    else if (a === 'tip-edit') tipForm(find('tips', id));
    else if (a === 'tip-pin') { const x = find('tips', id); upsert('tips', { id, pinned: !x.pinned }); }
  };
  const onChange = e => {
    const s = e.target.closest('[data-step]'); if (!s) return;
    const id = s.closest('[data-id]').dataset.id, g = growth(), x = g.goals.find(q => q.id === id), m = x.milestones.find(q => q.id === s.dataset.step);
    m.done = s.checked; m.doneAt = s.checked ? store.today() : '';
    const all = x.milestones.length && x.milestones.every(q => q.done);
    saveGrowth(g);
    if (all && !x.done) toast(T('All steps done — mark the goal as achieved?', 'كل الخطوات خلصت — تعلّم الهدف إنه اتحقق؟'), { undo: () => upsert('goals', { id, done: true, doneAt: store.today() }), actionLabel: T('Achieved', 'حقّقته'), ms: 7000 });
    const n = $(`[data-id="${id}"] [data-step="${m.id}"]`, el); n && n.focus();
  };
  const onSubmit = e => {
    const f = e.target.closest('[data-addstep]'); if (!f) return; e.preventDefault();
    const inp = $('input', f), v = inp.value.trim(); if (!v) return;
    const id = f.closest('[data-id]').dataset.id, g = growth(), x = g.goals.find(q => q.id === id);
    x.milestones = (x.milestones || []).concat({ id: uid(), t: v, done: false }); saveGrowth(g);
    const n = $('#gs-' + id, el); n && n.focus();
  };
  const onKey = e => {
    const t = e.target.closest('[role="tab"]'); if (!t || !/^Arrow(Left|Right)$/.test(e.key)) return;
    e.preventDefault(); const i = TABS.findIndex(x => x[0] === t.dataset.tab), dir = (e.key === 'ArrowRight') !== isAr() ? 1 : -1;
    goTab(TABS[(i + dir + TABS.length) % TABS.length][0]);
  };
  el.addEventListener('click', onClick); el.addEventListener('change', onChange); el.addEventListener('submit', onSubmit); el.addEventListener('keydown', onKey);
  const off = store.on('change', e => { if (e && (e.kind === 'growth' || e.all || e.remote)) paint(); });
  return () => { off(); el.removeEventListener('click', onClick); el.removeEventListener('change', onChange); el.removeEventListener('submit', onSubmit); el.removeEventListener('keydown', onKey); };
}
