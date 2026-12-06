// job.js — تفاصيل الوظيفة في لوحة جانبية: تعديل مباشر، المراحل، الخطوة الجاية، المطابقة، التحضير، الملاحظات، السجل.
import { html, render, icon, $, $$, drawer, toast, confirmBox, logo, copy, raw, debounce, topLayer } from '../ui.js';
import { T, isAr, stageLabel, num, fmtDate, fmtTime, rel } from '../i18n.js';
import * as S from '../store.js';

const FLOW = ['saved', 'applied', 'interview', 'offer'];
let cur = null;   // { id, layer }
const orderList = () => { const ids = S.db.jobs.map(x => String(x.id)); const o = (window.__jhJobsOrder || []).filter(id => ids.includes(id)); return o.length ? o : ids; };

// ---------- قوالب الرسايل (نفس متغيّرات النسخة القديمة + أسماء أوضح) ----------
const TPL_FOLLOW = 'Subject: Following up on my application — {role}\n\nHi {contact},\n\nI applied for the {role} position at {company} on {date} and wanted to follow up on my application. I am still very interested in the role and would be glad to share any additional information.\n\nThank you for your time.\n\nBest regards,\n{me}';
const TPL_THANKS = 'Subject: Thank you — {role} interview\n\nHi {contact},\n\nThank you for taking the time to speak with me about the {role} position at {company}. I enjoyed our conversation and I am excited about the opportunity.\n\nPlease let me know if you need anything else from me.\n\nBest regards,\n{me}';
export function draftEmail(j, kind) {
  const tpl = String(S.pref(kind === 'thanks' ? 'tplThanks' : 'tplFollow', '') || (kind === 'thanks' ? TPL_THANKS : TPL_FOLLOW)).replace(/\r\n/g, '\n');
  const d = S.parse(j.dateApplied);
  const vars = {
    role: j.title || 'the', title: j.title || '', company: j.company || 'your company',
    contact: (j.contactName || '').trim().split(/\s+/)[0] || 'there',
    me: S.pref('myName', '') || '', name: S.pref('myName', '') || '',
    date: d ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : 'recently',
  };
  const filled = tpl.replace(/\{(\w+)\}/g, (m, k) => k in vars ? vars[k] : m);
  const lines = filled.split('\n');
  let subject = '';
  if (/^subject:/i.test(lines[0])) { subject = lines.shift().replace(/^subject:\s*/i, ''); while (lines[0] === '') lines.shift(); }
  const body = lines.join('\n').trim();
  return { subject, body, mailto: 'mailto:' + encodeURIComponent(j.contactEmail || '') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body) };
}

// ---------- المطابقة ----------
const norm = s => String(s || '').toLowerCase().replace(/\.js\b/g, '').replace(/[^\p{L}\p{N}+#]+/gu, ' ').trim();
const SYN = { js: 'javascript', ts: 'typescript', reactjs: 'react', 'react native': 'react native', postgres: 'postgresql', k8s: 'kubernetes', node: 'node', nodejs: 'node' };
const canon = s => { const n = norm(s).replace(/\s+/g, ' '); return SYN[n.replace(/\s/g, '')] || SYN[n] || n; };
export function mySkills() { return String(S.pref('mySkills', '') || '').split(/[,\n،]/).map(s => s.trim()).filter(Boolean); }
export function match(j) {
  const mine = new Set(mySkills().map(canon));
  const req = [...new Map((j.requirements || []).map(r => [canon(r), String(r).trim()])).entries()].filter(([k]) => k);
  const have = req.filter(([k]) => mine.has(k)).map(([, v]) => v), miss = req.filter(([k]) => !mine.has(k)).map(([, v]) => v);
  return { have, miss, pct: req.length ? Math.round(have.length / req.length * 100) : null, total: req.length };
}

// ---------- التحضير ----------
const PREP = [
  ['research', 'Research the company and the team', 'اقرا عن الشركة والفريق'],
  ['jd', 'Re-read the job post and map each requirement to an example', 'اقرا الإعلان تاني وجهّز مثال لكل متطلب'],
  ['star', 'Prepare 3–5 stories (situation, task, action, result)', 'جهّز 3–5 مواقف بنتيجة واضحة (موقف، مهمة، تصرّف، نتيجة)'],
  ['ask', 'Write 3 questions to ask them', 'اكتب 3 أسئلة تسألهم'],
  ['setup', 'Test camera, mic and link — or plan the route', 'جرّب الكاميرا والمايك واللينك — أو اعرف الطريق'],
  ['salary', 'Know your salary range', 'حدّد الرينج بتاع المرتب'],
];

// ---------- السجل ----------
function histItems(j) {
  const h = (j.history || []).map(x => ({ ...x, t: typeof x.at === 'number' ? x.at : Date.parse(x.at) })).filter(x => x.t).sort((a, b) => b.t - a.t);
  return h;
}

function field(key, label, value, { type = 'text', placeholder = '', list = '', opts } = {}) {
  const id = 'jf-' + key;
  if (opts) return html`<div class="kv"><label for="${id}">${label}</label><select class="ghost" id="${id}" data-f="${key}">${opts.map(([v, l]) => html`<option value="${v}" ${String(value || '') === v ? 'selected' : ''}>${l}</option>`)}</select></div>`;
  return html`<div class="kv"><label for="${id}">${label}</label><input class="ghost" dir="auto" id="${id}" data-f="${key}" type="${type}" value="${value || ''}" placeholder="${placeholder || T('Add', 'ضيف')}" ${list ? raw(`list="${list}"`) : ''} autocomplete="off"></div>`;
}

function stepper(j) {
  const idx = FLOW.indexOf(j.status), rej = j.status === 'rejected';
  return html`<div class="stepper" role="group" aria-label="${T('Stage', 'المرحلة')}">
    ${FLOW.map((s, i) => html`<button type="button" class="step st-${s} ${!rej && i <= idx ? 'done' : ''} ${j.status === s ? 'now' : ''}" data-step="${s}" aria-pressed="${j.status === s}">
      <span class="step-bar"></span><span class="step-l">${stageLabel(s)}</span></button>`)}
    <button type="button" class="step step-rej ${rej ? 'now' : ''}" data-step="rejected" aria-pressed="${rej}"><span class="step-bar"></span><span class="step-l">${rej ? stageLabel('rejected') : T('Reject', 'رفض')}</span></button>
  </div>`;
}

function body(j) {
  const m = match(j);
  const showPrep = j.status === 'interview' || j.status === 'offer';
  const prep = j.prep || {}; const check = prep.check || {};
  const done = PREP.filter(p => check[p[0]]).length;
  const companies = S.db.companies.map(c => c.name);
  const hist = histItems(j);
  const lastF = j.lastFollowUp ? S.daysBetween(j.lastFollowUp) : null;
  const sections = [['ov', T('Overview', 'نظرة عامة')], ['next', T('Next step', 'الخطوة الجاية')], ['match', T('Match', 'المطابقة')], ...(showPrep ? [['prep', T('Prep', 'التحضير')]] : []), ['notes', T('Notes', 'ملاحظات')], ['extra', T('Tasks & files', 'المهام والملفات')], ['hist', T('History', 'السجل')]];
  return html`
  <div class="jd">
    <div class="jd-head">${logo(j.company, 48)}
      <div class="jd-names">
        <input class="ghost jd-title" dir="auto" data-f="title" value="${j.title || ''}" aria-label="${T('Job title', 'اسم الوظيفة')}" placeholder="${T('Job title', 'اسم الوظيفة')}">
        <input class="ghost jd-co" dir="auto" data-f="company" value="${j.company || ''}" list="jd-companies" aria-label="${T('Company', 'الشركة')}" placeholder="${T('Company', 'الشركة')}">
        <datalist id="jd-companies">${companies.map(c => html`<option value="${c}"></option>`)}</datalist>
      </div>
      ${j.url ? html`<a class="btn btn-sm" href="${safeUrl(j.url)}" target="_blank" rel="noopener">${icon('link', 14)}${T('Open post', 'افتح الإعلان')}</a>` : ''}
    </div>
    ${stepper(j)}
    <nav class="jd-nav" aria-label="${T('Sections', 'الأقسام')}">${sections.map(([id, l]) => html`<a href="#jd-${id}" data-jump="${id}">${l}${id === 'match' && m.pct != null && mySkills().length ? html`<em class="num">${num(m.pct)}%</em>` : ''}${id === 'prep' ? html`<em class="num">${num(done)}/${num(PREP.length)}</em>` : ''}</a>`)}</nav>

    <section id="jd-ov" class="jd-sec">
      <div class="kvs">
        ${field('location', T('Location', 'المكان'), j.location)}
        ${field('salary', T('Salary', 'المرتب'), j.salary)}
        ${field('type', T('Type', 'النوع'), j.type, { opts: [['full-time', T('Full-time', 'دوام كامل')], ['part-time', T('Part-time', 'دوام جزئي')], ['contract', T('Contract', 'عقد')], ['internship', T('Internship', 'تدريب')], ['freelance', T('Freelance', 'فري لانس')]] })}
        ${field('priority', T('Priority', 'الأولوية'), j.priority || 'medium', { opts: [['high', T('High', 'عالية')], ['medium', T('Medium', 'متوسطة')], ['low', T('Low', 'قليلة')]] })}
        ${field('source', T('Source', 'المصدر'), j.source, { placeholder: 'LinkedIn, Wuzzuf…' })}
        ${field('url', T('Link', 'اللينك'), j.url, { type: 'url', placeholder: 'https://' })}
        ${field('dateApplied', T('Applied on', 'اتقدّمت يوم'), j.dateApplied && /^\d{4}-\d{2}-\d{2}/.test(j.dateApplied) ? j.dateApplied.slice(0, 10) : '', { type: 'date' })}
      </div>
      <div class="field"><label for="jf-desc">${T('Description', 'الوصف')}</label>
        <textarea class="textarea" dir="auto" id="jf-desc" data-f="description" rows="4" placeholder="${T('Paste the job description', 'الصق وصف الوظيفة')}">${j.description || ''}</textarea></div>
      <div class="field"><span class="label">${T('Requirements', 'المتطلبات')}</span>
        <div class="jtags" data-req>${(j.requirements || []).map((r, i) => html`<span class="tag tag-x">${r}<button type="button" data-req-del="${i}" aria-label="${T('Remove', 'شيل')} ${r}">${icon('close', 12)}</button></span>`)}
          <input class="ghost jtag-in" id="jf-req" placeholder="${T('Add skill + Enter', 'ضيف مهارة + Enter')}" aria-label="${T('Add requirement', 'ضيف متطلب')}"></div></div>
    </section>

    <section id="jd-next" class="jd-sec">
      <h3 class="jd-h">${T('Next step', 'الخطوة الجاية')}</h3>
      <div class="kvs">
        ${field('interviewAt', T('Interview', 'المقابلة'), j.interviewAt ? String(j.interviewAt).slice(0, 16) : '', { type: 'datetime-local' })}
        ${field('deadline', T('Apply by', 'آخر ميعاد للتقديم'), j.deadline ? String(j.deadline).slice(0, 10) : '', { type: 'date' })}
        ${field('contactName', T('Contact', 'الشخص المسؤول'), j.contactName, { placeholder: T('Recruiter or hiring manager', 'الريكروتر أو المدير') })}
        ${field('contactEmail', T('Email', 'الإيميل'), j.contactEmail, { type: 'email', placeholder: 'name@company.com' })}
        ${field('contactLink', 'LinkedIn', j.contactLink, { type: 'url', placeholder: 'linkedin.com/in/…' })}
      </div>
      <div class="follow">
        <div class="follow-info">${icon('clock', 16)}<span>${j.lastFollowUp ? T('Last follow-up ', 'آخر متابعة ') + rel(-lastF) : j.status === 'applied' ? T('No follow-up yet', 'لسه ماتابعتش') : T('Follow-ups are for applied jobs', 'المتابعة بتكون بعد التقديم')}</span></div>
        <div class="follow-acts">
          <button type="button" class="btn btn-sm" data-act="followed">${icon('check', 14)}${T('I followed up today', 'تابعت النهارده')}</button>
          <button type="button" class="btn btn-sm" data-act="draft-follow">${icon('mail', 14)}${T('Follow-up email', 'إيميل متابعة')}</button>
          <button type="button" class="btn btn-sm" data-act="draft-thanks">${icon('mail', 14)}${T('Thank-you email', 'إيميل شكر')}</button>
        </div>
        <div class="draft" hidden></div>
      </div>
    </section>

    <section id="jd-match" class="jd-sec">
      <h3 class="jd-h">${T('How well you match', 'مطابقتك للوظيفة')}</h3>
      ${m.total === 0 ? html`<p class="muted small">${T('Add requirements above to see how your skills match.', 'ضيف المتطلبات فوق علشان تشوف مهاراتك مطابقة قد إيه.')}</p>`
        : !mySkills().length ? html`<p class="muted small">${T('Tell us your skills once (Settings → Skills), or tap “I have this” below.', 'قولنا مهاراتك مرة واحدة (الإعدادات ← المهارات)، أو دوس «عندي» تحت.')}</p>` : ''}
      ${m.total ? html`<div class="match">
        <div class="match-meter" style="--p:${m.pct || 0}" role="img" aria-label="${num(m.pct || 0)}%"><b class="num">${num(m.pct || 0)}%</b></div>
        <div class="match-lists">
          ${m.have.length ? html`<p class="small muted">${T('You have', 'عندك')}</p><div class="jtags">${m.have.map(s => html`<span class="tag tag-ok">${icon('check', 12)}${s}</span>`)}</div>` : ''}
          ${m.miss.length ? html`<p class="small muted">${T('Missing', 'ناقصك')}</p><div class="jtags">${m.miss.map(s => html`<span class="tag tag-miss">${s}<button type="button" class="have" data-have="${s}">${T('I have this', 'عندي')}</button></span>`)}</div>` : ''}
        </div></div>` : ''}
    </section>

    ${showPrep ? html`<section id="jd-prep" class="jd-sec">
      <h3 class="jd-h">${T('Interview prep', 'التحضير للمقابلة')} <span class="muted small num">${num(done)}/${num(PREP.length)}</span></h3>
      <div class="prep-bar"><span style="width:${Math.round(done / PREP.length * 100)}%"></span></div>
      <ul class="checklist">${PREP.map(([k, en, ar]) => html`<li><label><input type="checkbox" data-prep="${k}" ${check[k] ? 'checked' : ''}><span>${T(en, ar)}</span></label></li>`)}</ul>
      <div class="field"><label for="jf-prepn">${T('Prep notes', 'ملاحظات التحضير')}</label>
        <textarea class="textarea" id="jf-prepn" data-prepnotes rows="3" placeholder="${T('Stories, questions, names…', 'مواقف، أسئلة، أسماء…')}">${(prep.notes && prep.notes.general) || ''}</textarea></div>
    </section>` : ''}

    <section id="jd-notes" class="jd-sec">
      <h3 class="jd-h">${T('Notes', 'ملاحظات')}</h3>
      <textarea class="textarea" dir="auto" data-f="notes" rows="4" aria-label="${T('Notes', 'ملاحظات')}" placeholder="${T('Anything worth remembering…', 'أي حاجة تحب تفتكرها…')}">${j.notes || ''}</textarea>
      <p class="saved-hint small faint" aria-live="polite"></p>
    </section>

    <section id="jd-extra" class="jd-sec" data-jobextra="${j.id}"></section>

    <section id="jd-hist" class="jd-sec">
      <h3 class="jd-h">${T('History', 'السجل')}</h3>
      ${hist.length ? html`<ol class="timeline">${hist.map(h => html`<li><span class="dot st-${h.status}"></span>
        <span>${h.from ? T('Moved to ', 'اتنقلت لـ ') : T('Added as ', 'اتضافت كـ ')}<b>${stageLabel(h.status)}</b></span>
        <time class="faint small">${fmtDate(new Date(h.t), { day: 'numeric', month: 'short', year: 'numeric' })}</time></li>`)}</ol>`
        : html`<p class="muted small">${T('Stage changes will show up here.', 'تغييرات المرحلة هتظهر هنا.')}</p>`}
    </section>

    <section class="jd-sec jd-tools">
      <button type="button" class="btn btn-sm" data-act="letter">${icon('mail', 14)}${T('Write a cover letter', 'اكتب خطاب تقديم')}</button>
      <button type="button" class="btn btn-sm" data-act="tailor">${icon('career', 14)}${T('Tailor my CV', 'فصّل سيرتي عليها')}</button>
      <button type="button" class="btn btn-sm" data-act="practice">${icon('spark', 14)}${T('Practice interview', 'اتمرّن على المقابلة')}</button>
    </section>
    <section class="jd-sec jd-danger">
      <button type="button" class="btn btn-sm" data-act="archive">${icon('download', 14)}${j.archived ? T('Unarchive', 'رجّعها من الأرشيف') : T('Archive', 'أرشفة')}</button>
      <button type="button" class="btn btn-sm btn-ghost danger-txt" data-act="delete">${icon('trash', 14)}${T('Delete job', 'امسح الوظيفة')}</button>
      <span class="jd-navhint faint small">${T('Tip: ← → to move between jobs', 'جرّب ← → علشان تتنقّل بين الوظايف')}</span>
    </section>
  </div>`;
}
function safeUrl(u) { u = String(u || '').trim(); if (!u) return '#'; if (!/^https?:\/\//i.test(u)) u = 'https://' + u; return /^https?:\/\//i.test(u) ? u : '#'; }

function onJobsRoute() { return /^#\/jobs(\/|$)/.test(location.hash); }
function setHash(id) { if (!onJobsRoute()) return; history.replaceState(null, '', id == null ? '#/jobs' : '#/jobs/' + encodeURIComponent(id)); }

export function openJob(id) {
  const j = S.job(id);
  if (!j) { toast(T('This job no longer exists', 'الوظيفة دي اتمسحت'), { kind: 'err' }); setHash(null); return; }
  if (cur && cur.layer && document.body.contains(cur.layer.el)) { if (String(cur.id) !== String(id)) { cur.id = String(id); cur.repaint(); setHash(id); } return; }
  const layer = drawer({ title: j.title || '', label: T('Job details', 'تفاصيل الوظيفة'), onClose: () => { off(); cur = null; setHash(null); } });
  layer.el.classList.add('job-drawer');
  layer.head.insertAdjacentHTML('afterbegin', '<div class="jd-pager"></div>');
  const pager = layer.head.querySelector('.jd-pager');
  function paintPager() {
    const jj = S.job(cur.id); const order = orderList(); const i = order.indexOf(cur.id);
    render(pager, html`<button type="button" class="icon-btn" data-nav="-1" aria-label="${T('Previous job', 'الوظيفة اللي قبلها')}" ${i <= 0 ? 'disabled' : ''}>${icon(isAr() ? 'chevron' : 'back', 18)}</button>
      <button type="button" class="icon-btn" data-nav="1" aria-label="${T('Next job', 'الوظيفة اللي بعدها')}" ${i < 0 || i >= order.length - 1 ? 'disabled' : ''}>${icon(isAr() ? 'back' : 'chevron', 18)}</button>
      <span class="pill st-${jj.status}">${stageLabel(jj.status)}</span>${i >= 0 ? html`<span class="faint small num">${num(i + 1)} / ${num(order.length)}</span>` : ''}`);
  }
  pager.addEventListener('click', e => { const b = e.target.closest('[data-nav]'); if (b) go(+b.dataset.nav); });
  function go(dir) { const order = orderList(); const i = order.indexOf(cur.id); const n = order[i + dir]; if (n != null) { cur.id = n; paint(); setHash(n); } }
  cur = { id: String(id), layer, repaint: () => paint() };
  let self = false;
  const offChange = S.on('change', ev => {
    if (self || !cur) return;
    if (!S.job(cur.id)) { layer.close(); return; }
    if (ev && ev.item && String(ev.item.id) !== cur.id && !ev.all) return;
    paint(true);
  });
  const off = () => offChange();
  setHash(id);

  function paint(keepScroll) {
    const jj = S.job(cur.id); if (!jj) return;
    const sc = layer.body.scrollTop, fid = document.activeElement && layer.el.contains(document.activeElement) ? document.activeElement.id : null;
    layer.setTitle('');
    render(layer.body, body(jj)); paintPager();
    import('../parity/docs.js').then(m => m.mountJobExtras($('[data-jobextra]', layer.body), jj)).catch(e => console.error(e));   // المهام والملفات بتاعة الوظيفة
    if (keepScroll) { layer.body.scrollTop = sc; if (fid) { const f = document.getElementById(fid); f && f.focus(); } } else layer.body.scrollTop = 0;
  }
  function save(patch, quiet) {
    self = true; S.updateJob(cur.id, patch); self = false;
    if (!quiet) { const h = $('.saved-hint', layer.body); if (h) { h.textContent = T('Saved', 'اتحفظ'); clearTimeout(h._t); h._t = setTimeout(() => (h.textContent = ''), 1500); } }
  }
  const saveNotes = debounce(v => save({ notes: v }), 400);
  const saveDesc = debounce(v => save({ description: v }), 400);
  const savePrepNotes = debounce(v => { const jj = S.job(cur.id); const prep = { ...(jj.prep || {}) }; prep.notes = { ...(prep.notes || {}), general: v }; save({ prep }, true); }, 400);

  layer.body.addEventListener('input', e => {
    const f = e.target.dataset.f;
    if (f === 'notes') saveNotes(e.target.value);
    else if (f === 'description') saveDesc(e.target.value);
    else if (e.target.hasAttribute('data-prepnotes')) savePrepNotes(e.target.value);
  });
  layer.body.addEventListener('change', e => {
    const t = e.target, f = t.dataset.f;
    if (f && f !== 'notes' && f !== 'description') {
      let v = t.value.trim();
      if ((f === 'title' || f === 'company') && !v) { t.value = S.job(cur.id)[f] || ''; return; }
      const patch = { [f]: v };
      if (f === 'company') S.ensureCompany(v);
      save(patch);
      if (f === 'company') paint(true);
      return;
    }
    if (t.dataset.prep) {
      const jj = S.job(cur.id); const prep = { ...(jj.prep || {}) }; prep.check = { ...(prep.check || {}), [t.dataset.prep]: t.checked };
      save({ prep }, true); paint(true);
    }
  });
  layer.body.addEventListener('keydown', e => {
    if (e.target.id === 'jf-req' && e.key === 'Enter') {
      e.preventDefault(); const v = e.target.value.trim(); if (!v) return;
      const jj = S.job(cur.id); const reqs = (jj.requirements || []).slice();
      v.split(/[,،]/).map(x => x.trim()).filter(Boolean).forEach(x => { if (!reqs.some(r => r.toLowerCase() === x.toLowerCase())) reqs.push(x); });
      save({ requirements: reqs }, true); paint(true); const n = $('#jf-req', layer.body); n && n.focus();
    }
    if ((e.target.classList.contains('ghost') && e.target.tagName === 'INPUT') && e.key === 'Enter') { e.preventDefault(); e.target.blur(); }
  });
  layer.body.addEventListener('click', e => {
    const t = e.target;
    const step = t.closest('[data-step]');
    if (step) {
      const jj = S.job(cur.id), s = step.dataset.step; if (jj.status === s) return;
      const snap = { status: jj.status, history: (jj.history || []).slice(), dateApplied: jj.dateApplied };
      self = true; S.setStatus(cur.id, s); self = false; paint(true);
      const id = cur.id;
      toast(T('Moved to ', 'اتنقلت لـ ') + stageLabel(s), { undo: () => { S.updateJob(id, snap); } });
      return;
    }
    const jump = t.closest('[data-jump]');
    if (jump) { e.preventDefault(); const sec = $('#jd-' + jump.dataset.jump, layer.body); if (sec) { layer.body.scrollTo({ top: sec.offsetTop - 56, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); } return; }
    const del = t.closest('[data-req-del]');
    if (del) { const jj = S.job(cur.id); const reqs = (jj.requirements || []).slice(); reqs.splice(+del.dataset.reqDel, 1); save({ requirements: reqs }, true); paint(true); return; }
    const have = t.closest('[data-have]');
    if (have) { const sk = mySkills(); if (!sk.some(x => canon(x) === canon(have.dataset.have))) S.setPref('mySkills', sk.concat(have.dataset.have).join(', ')); paint(true); return; }
    const a = t.closest('[data-act]'); if (!a) return;
    const jj = S.job(cur.id);
    if (a.dataset.act === 'followed') { save({ lastFollowUp: S.today() }); paint(true); toast(T('Marked as followed up today', 'اتسجّل إنك تابعت النهارده')); }
    if (a.dataset.act === 'draft-follow' || a.dataset.act === 'draft-thanks') {
      const d = draftEmail(jj, a.dataset.act === 'draft-thanks' ? 'thanks' : 'follow');
      const box = $('.draft', layer.body); box.hidden = false;
      render(box, html`<p class="small muted">${T('Subject', 'العنوان')}: <b>${d.subject}</b></p><pre class="draft-body">${d.body}</pre>
        <div class="follow-acts"><a class="btn btn-sm btn-primary" href="${d.mailto}" data-mailto>${icon('mail', 14)}${T('Open in email', 'افتح في الإيميل')}</a>
        <button type="button" class="btn btn-sm" data-copy>${icon('clipboard', 14)}${T('Copy', 'انسخ')}</button></div>
        ${!jj.contactEmail ? html`<p class="small faint">${T('Add the contact email above to fill the “To” field.', 'ضيف إيميل الشخص فوق علشان يتملى المرسَل إليه.')}</p>` : ''}`);
      $('[data-copy]', box).onclick = () => copy((d.subject ? 'Subject: ' + d.subject + '\n\n' : '') + d.body).then(() => toast(T('Copied', 'اتنسخ')));
      box.scrollIntoView({ block: 'nearest' });
    }
    if (a.dataset.act === 'letter' || a.dataset.act === 'tailor' || a.dataset.act === 'practice') {
      const id = jj.id, act = a.dataset.act; topLayer() && topLayer().close();
      import('./career.js').then(m => act === 'letter' ? m.letterFor(id) : act === 'tailor' ? m.tailorFor(id) : (location.hash = '#/career/interview'));
      return;
    }
    if (a.dataset.act === 'archive') { save({ archived: !jj.archived }); paint(true); toast(jj.archived ? T('Archived', 'اتأرشفت') : T('Back in your jobs', 'رجعت لوظايفك')); }
    if (a.dataset.act === 'delete') {
      confirmBox(T('Delete this job?', 'تمسح الوظيفة دي؟'), { ok: T('Delete', 'امسح'), danger: true }).then(ok => {
        if (!ok) return;
        const idx = S.db.jobs.findIndex(x => String(x.id) === cur.id);
        const removed = S.removeJob(cur.id); layer.close();
        toast(T('Job deleted', 'الوظيفة اتمسحت'), { undo: () => S.restoreJob(removed, Math.max(0, idx)) });
      });
    }
  });
  // التنقّل بين الوظايف بالأسهم / j k
  layer.el.addEventListener('keydown', e => {
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.altKey || e.ctrlKey || e.metaKey) return;
    if (topLayer() !== layer) return;
    let dir = 0;
    if (e.key === 'ArrowRight') dir = isAr() ? -1 : 1; else if (e.key === 'ArrowLeft') dir = isAr() ? 1 : -1;
    else if (e.key === 'j') dir = 1; else if (e.key === 'k') dir = -1;
    if (!dir) return;
    e.preventDefault(); go(dir);
  });
  paint();
}
