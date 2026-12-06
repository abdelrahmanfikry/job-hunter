// career.js — «عدّة الشغل»: السيرة الذاتية (نسخ + قوالب + تفصيل على وظيفة)، فحص السيرة، خطاب التقديم،
// التحضير للمقابلات، التفاوض، والمدرّب. كل حاجة على الجهاز، من غير نت.
import * as store from '../store.js';
import { T, isAr, num, fmtDate, rel } from '../i18n.js';
import { html, raw, render, icon, $, $$, toast, modal, confirmBox, debounce, copy, download, esc } from '../ui.js';
import * as CV from '../career/cv.js';
import { fileText, analyze, canon } from '../career/parse.js';
import * as C from '../career/content.js';

// أيقونات خاصة بالشاشة دي (لحد ما تتضاف لـ ui.js)
const P = {
  doc: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6',
  scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 12h8',
  letter: 'M4 6h16v12H4zM4 7l8 6 8-6M8 15h3',
  mic: 'M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3',
  scale: 'M12 4v16M6 20h12M4 8h16M6 8l-3 6a3 3 0 0 0 6 0zM18 8l-3 6a3 3 0 0 0 6 0z',
  chat: 'M4 5h16v11H9l-5 4z',
  print: 'M7 8V3h10v5M6 17H4v-7h16v7h-2M7 14h10v7H7z',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M18 13l-6 6-6-6',
};
const ico = (n, s = 16) => P[n] ? raw(`<svg class="i i-${n}" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[n]}"/></svg>`) : icon(n, s);

const TABS = [
  ['cv', 'doc', () => T('CV', 'السيرة')],
  ['check', 'scan', () => T('Resume check', 'افحص السيرة')],
  ['letter', 'letter', () => T('Cover letter', 'خطاب التقديم')],
  ['interview', 'mic', () => T('Interview', 'المقابلات')],
  ['negotiate', 'scale', () => T('Negotiation', 'التفاوض')],
  ['coach', 'chat', () => T('Coach', 'المدرّب')],
];
const LETTER_KEY = 'jh:letterJob';
const sentence = s => String(s || '').trim();

// للاستخدام من لوحة الوظيفة: import('./views/career.js').then(m => m.letterFor(id))
export function openCV(id) { if (id) CV.setActive(id); location.hash = '#/career/cv'; }
export function letterFor(jobId) { try { sessionStorage.setItem(LETTER_KEY, String(jobId)); } catch (_) {} location.hash = '#/career/letter'; }
export function tailorFor(jobId) { try { sessionStorage.setItem('jh:tailorJob', String(jobId)); } catch (_) {} location.hash = '#/career/cv'; }
window.JHCareer = { openCV, letterFor, tailorFor };

export function mount(host) {
  const el = host.appendChild(document.createElement('div'));
  el.className = 'career';
  let tab = tabFromHash();
  const offs = [];
  function tabFromHash() { const t = (location.hash.split('/')[2] || '').replace(/\?.*/, ''); return TABS.some(x => x[0] === t) ? t : 'cv'; }

  render(el, html`<nav class="cr-tabs" role="tablist" aria-label="${T('Career kit', 'عدّة الشغل')}">
      ${TABS.map(([id, ic, label]) => html`<a role="tab" href="#/career/${id}" data-tab="${id}" aria-selected="${id === tab}">${ico(ic)}<span>${label()}</span></a>`)}
    </nav><div class="cr-pane"></div>`);
  const pane = $('.cr-pane', el);
  let cleanupPane = null;
  function show() {
    $$('.cr-tabs [data-tab]', el).forEach(a => a.setAttribute('aria-selected', String(a.dataset.tab === tab)));
    const cur = $(`.cr-tabs [data-tab="${tab}"]`, el); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (cleanupPane) { try { cleanupPane(); } catch (_) {} cleanupPane = null; }
    pane.replaceChildren();
    const box = pane.appendChild(document.createElement('div'));
    cleanupPane = ({ cv: cvPane, check: checkPane, letter: letterPane, interview: interviewPane, negotiate: negotiatePane, coach: coachPane }[tab])(box) || null;
  }
  const onHash = () => { if (!location.hash.startsWith('#/career')) return; const t = tabFromHash(); if (t !== tab) { tab = t; show(); } };
  addEventListener('hashchange', onHash);
  show();
  return () => { removeEventListener('hashchange', onHash); if (cleanupPane) cleanupPane(); offs.forEach(f => f()); };
}

/* =====================================================================
   1) السيرة الذاتية
   ===================================================================== */
const SECTIONS = ['contact', 'summary', 'experience', 'projects', 'education', 'skills', 'languages'];
const SEC_LABEL = {
  contact: ['Contact', 'بياناتك'], summary: ['Summary', 'نبذة'], experience: ['Experience', 'الخبرات'], projects: ['Projects', 'المشاريع'],
  education: ['Education', 'التعليم'], skills: ['Skills', 'المهارات'], languages: ['Languages', 'اللغات'],
};
function getPath(obj, path) { return path.split('.').reduce((o, k) => (o == null ? o : o[k]), obj); }
function setPath(obj, path, val) { const ks = path.split('.'); const last = ks.pop(); const o = ks.reduce((x, k) => x[k], obj); o[last] = val; }

function cvPane(box) {
  let v = CV.active();
  const st = { tailorJob: null, highlight: true, mobileView: 'edit' };
  try { const t = sessionStorage.getItem('jh:tailorJob'); if (t) { sessionStorage.removeItem('jh:tailorJob'); st.tailorJob = t; } } catch (_) {}
  let ro = null;

  function startScreen() {
    render(box, html`<div class="cr-start card card-pad">
      <div class="cr-start-ic">${ico('doc', 28)}</div>
      <h2>${T('Build a CV that gets read', 'اعمل سيرة ذاتية بتتقري')}</h2>
      <p class="muted">${T('One clean page, readable by recruiters and applicant-tracking systems. Make a version per role and tailor it to each job.',
        'صفحة واحدة نضيفة، بتتقري عند الريكروتر وعند أنظمة الفرز (ATS). اعمل نسخة لكل نوع وظيفة وفصّلها على كل وظيفة.')}</p>
      <div class="cr-start-actions">
        <button type="button" class="btn btn-primary" data-a="new">${icon('plus', 16)}${T('Start from scratch', 'ابدأ من الأول')}</button>
        <button type="button" class="btn" data-a="paste">${ico('clipboard')}${T('Paste my current CV', 'الصق سيرتي الحالية')}</button>
        <label class="btn">${icon('upload', 16)}${T('Import JSON', 'استورد JSON')}<input type="file" accept=".json,application/json" data-a="import" hidden></label>
      </div></div>`);
  }

  function editorScreen() {
    const all = CV.all().versions;
    render(box, html`
      <div class="cv-toolbar">
        <label class="sr" for="cvVer">${T('CV version', 'نسخة السيرة')}</label>
        <select id="cvVer" class="select cv-ver" data-a="version">${all.map(x => html`<option value="${x.id}" ${x.id === v.id ? raw('selected') : ''}>${x.name}</option>`)}</select>
        <button type="button" class="icon-btn" data-a="rename" aria-label="${T('Rename', 'غيّر الاسم')}" title="${T('Rename', 'غيّر الاسم')}">${icon('edit', 16)}</button>
        <button type="button" class="btn btn-sm" data-a="dup">${icon('plus', 14)}${T('New version', 'نسخة جديدة')}</button>
        <div class="seg cv-seg" role="radiogroup" aria-label="${T('CV language', 'لغة السيرة')}">
          <button type="button" role="radio" data-a="lang" data-v="en" aria-checked="${v.lang === 'en'}" lang="en">English</button>
          <button type="button" role="radio" data-a="lang" data-v="ar" aria-checked="${v.lang === 'ar'}" lang="ar">العربية</button></div>
        <div class="seg cv-seg" role="radiogroup" aria-label="${T('Template', 'القالب')}">
          <button type="button" role="radio" data-a="tpl" data-v="clean" aria-checked="${v.template === 'clean'}">${T('Clean', 'بسيط')}</button>
          <button type="button" role="radio" data-a="tpl" data-v="modern" aria-checked="${v.template === 'modern'}">${T('Modern', 'حديث')}</button></div>
        <span class="grow"></span>
        <button type="button" class="btn btn-sm" data-a="more" aria-haspopup="menu">${icon('more', 16)}<span>${T('More', 'المزيد')}</span></button>
        <button type="button" class="btn btn-sm btn-primary" data-a="print">${ico('print')}${T('Save as PDF', 'احفظ PDF')}</button>
      </div>
      <div class="cv-mobile-switch seg" role="tablist">
        <button type="button" role="tab" data-a="mview" data-v="edit" aria-selected="${st.mobileView === 'edit'}">${icon('edit', 14)}${T('Edit', 'تعديل')}</button>
        <button type="button" role="tab" data-a="mview" data-v="preview" aria-selected="${st.mobileView === 'preview'}">${ico('doc', 14)}${T('Preview', 'معاينة')}</button></div>
      <div class="cv-layout" data-mview="${st.mobileView}">
        <div class="cv-edit">${tailorBox()}${formHTML()}</div>
        <div class="cv-preview" aria-label="${T('Preview', 'معاينة')}"><div class="cv-sheet-wrap"><div class="cv-sheet"></div></div>
          <p class="hint cv-ats">${T('Single column, real text, no tables — reads well in applicant-tracking systems.', 'عمود واحد ونص حقيقي من غير جداول — بيتقري كويس في أنظمة الفرز ATS.')}</p></div>
      </div>`);
    paintPreview(); fit();
  }

  const jobsForTailor = () => store.db.jobs.filter(j => !j.archived && j.status !== 'rejected');
  function tailorBox() {
    const jobs = jobsForTailor();
    const job = st.tailorJob ? store.job(st.tailorJob) : null;
    const r = job ? CV.tailor(v, job) : null;
    return html`<section class="card cv-tailor" aria-labelledby="tl-h">
      <div class="cv-tailor-head"><h2 id="tl-h" class="section-title">${icon('target', 16)}${T('Tailor to a job', 'فصّلها على وظيفة')}</h2>
        <select class="select" data-a="tailor" aria-label="${T('Job', 'الوظيفة')}"><option value="">${T('Choose a saved job…', 'اختار وظيفة من وظايفك…')}</option>
          ${jobs.map(j => html`<option value="${j.id}" ${String(j.id) === String(st.tailorJob) ? raw('selected') : ''}>${j.title} — ${j.company}</option>`)}</select></div>
      ${r ? html`<div class="cv-tailor-body">
          <div class="cv-meter" style="--p:${r.score}"><b class="num">${isAr() ? num(r.score) + '٪' : r.score + '%'}</b><span class="small muted">${T('of the job keywords are in your CV', 'من كلمات الوظيفة موجودة في سيرتك')}</span></div>
          ${r.present.length ? html`<p class="small"><b>${T('Already in your CV', 'موجودة')}</b></p><div class="cr-tags">${r.present.map(k => html`<span class="cr-tag ok">${icon('check', 12)}${k}</span>`)}</div>` : ''}
          ${r.missing.length ? html`<p class="small"><b>${T('Missing', 'ناقصة')}</b></p><ul class="cv-miss">${r.where.map(w => html`<li><span class="cr-tag miss">${w.keyword}</span>
              <span class="small muted">${w.place === 'experience' && w.exp ? T(`If you really used it, mention it in a bullet under “${w.exp.role}”, or add it to Skills.`, `لو فعلًا اشتغلت بيها، اذكرها في نقطة تحت «${w.exp.role}» أو ضيفها للمهارات.`) : T('If you have it, add it to Skills.', 'لو عندك المهارة دي، ضيفها للمهارات.')}</span>
              <button type="button" class="btn btn-sm btn-ghost" data-a="addskill" data-v="${w.keyword}">${icon('plus', 12)}${T('I have it', 'عندي')}</button></li>`)}</ul>`
            : html`<p class="small cr-ok">${icon('check', 14)}${T('Every keyword from this job is in your CV.', 'كل كلمات الوظيفة موجودة في سيرتك.')}</p>`}
          <label class="cr-check"><input type="checkbox" data-a="hl" ${st.highlight ? raw('checked') : ''}> ${T('Highlight matches in the preview', 'علّم الكلمات الموجودة في المعاينة')}</label>
          <p class="hint">${T('Only add what is true — interviewers ask about every line.', 'ضيف بس اللي حقيقي — في المقابلة بيسألوك عن كل سطر.')}</p>
        </div>` : html`<p class="small muted">${jobs.length ? T('See which of the job’s keywords your CV covers and what is missing.', 'شوف كلمات الوظيفة اللي سيرتك فيها والناقص.') : T('Save a job first, then tailor your CV to it.', 'احفظ وظيفة الأول، وبعدها فصّل سيرتك عليها.')}</p>`}
    </section>`;
  }

  function field(path, label, { type = 'text', ph = '', area = false, rows = 3, dir } = {}) {
    const val = getPath(v.data, path);
    const id = 'cvf-' + path.replace(/\./g, '-');
    return html`<div class="field"><label for="${id}">${label}</label>${area
      ? html`<textarea id="${id}" class="textarea" rows="${rows}" data-path="${path}" placeholder="${ph}" ${dir ? raw(`dir="${dir}"`) : ''}>${Array.isArray(val) ? val.join('\n') : (val || '')}</textarea>`
      : html`<input id="${id}" class="input" type="${type}" data-path="${path}" value="${Array.isArray(val) ? val.join(', ') : (val || '')}" placeholder="${ph}" ${dir ? raw(`dir="${dir}"`) : ''}>`}</div>`;
  }
  function itemTools(list, i, n) {
    return html`<div class="cv-item-tools">
      <button type="button" class="icon-btn" data-a="move" data-list="${list}" data-i="${i}" data-d="-1" ${i === 0 ? raw('disabled') : ''} aria-label="${T('Move up', 'لفوق')}">${ico('up', 15)}</button>
      <button type="button" class="icon-btn" data-a="move" data-list="${list}" data-i="${i}" data-d="1" ${i === n - 1 ? raw('disabled') : ''} aria-label="${T('Move down', 'لتحت')}">${ico('down', 15)}</button>
      <button type="button" class="icon-btn" data-a="del" data-list="${list}" data-i="${i}" aria-label="${T('Remove', 'شيل')}">${icon('trash', 15)}</button></div>`;
  }
  function formHTML() {
    const d = v.data, ar = v.lang === 'ar';
    const sec = (id, inner, add) => html`<details class="card cv-sec" data-sec="${id}" open><summary><span>${T(...SEC_LABEL[id])}</span>${add ? html`<button type="button" class="btn btn-sm btn-ghost" data-a="add" data-list="${id}">${icon('plus', 14)}${T('Add', 'ضيف')}</button>` : ''}</summary><div class="cv-sec-body">${inner}</div></details>`;
    return html`
      ${sec('contact', html`<div class="grid-2">${field('contact.name', T('Full name', 'الاسم'), { ph: ar ? 'عبدالرحمن فكري' : 'Your name' })}${field('contact.title', T('Headline', 'المسمى'), { ph: ar ? 'مطوّر فرونت إند' : 'Frontend developer' })}
        ${field('contact.email', T('Email', 'الإيميل'), { type: 'email', dir: 'ltr' })}${field('contact.phone', T('Phone', 'الموبايل'), { type: 'tel', dir: 'ltr' })}
        ${field('contact.location', T('City', 'المدينة'))}${field('contact.links', T('Links (comma separated)', 'لينكات (افصل بفاصلة)'), { ph: 'linkedin.com/in/…, github.com/…', dir: 'ltr' })}</div>`)}
      ${sec('summary', field('summary', T('2–3 lines about what you do and your strongest result', 'سطرين أو تلاتة: بتعمل إيه وأقوى نتيجة ليك'), { area: true, rows: 3 }))}
      ${sec('experience', d.experience.length ? d.experience.map((e, i) => html`<div class="cv-item-edit"><div class="cv-item-head"><b>${e.role || T('New role', 'وظيفة جديدة')}</b>${itemTools('experience', i, d.experience.length)}</div>
          <div class="grid-2">${field(`experience.${i}.role`, T('Role', 'المسمى'))}${field(`experience.${i}.company`, T('Company', 'الشركة'))}
          ${field(`experience.${i}.start`, T('From', 'من'), { ph: ar ? '٢٠٢٢' : 'Jan 2022' })}${field(`experience.${i}.end`, T('To (empty = present)', 'لحد (فاضي = لحد دلوقتي)'))}</div>
          ${field(`experience.${i}.location`, T('Location', 'المكان'))}
          ${field(`experience.${i}.bullets`, T('Achievements — one per line, start with a verb, add a number', 'الإنجازات — سطر لكل واحد، ابدأ بفعل وحط رقم'), { area: true, rows: 4, ph: ar ? 'قلّلت وقت تحميل الصفحة ٤٠٪ …' : 'Cut page load time by 40% by …' })}</div>`)
        : html`<p class="small muted">${T('Add your roles, newest first.', 'ضيف وظايفك، الأحدث الأول.')}</p>`, true)}
      ${sec('projects', d.projects.length ? d.projects.map((p, i) => html`<div class="cv-item-edit"><div class="cv-item-head"><b>${p.name || T('New project', 'مشروع جديد')}</b>${itemTools('projects', i, d.projects.length)}</div>
          <div class="grid-2">${field(`projects.${i}.name`, T('Name', 'الاسم'))}${field(`projects.${i}.link`, T('Link', 'اللينك'), { dir: 'ltr' })}</div>${field(`projects.${i}.desc`, T('What it does and your part', 'بيعمل إيه ودورك فيه'), { area: true, rows: 2 })}</div>`)
        : html`<p class="small muted">${T('Side projects count — especially early in your career.', 'المشاريع الشخصية بتفرق — خصوصًا في أول الطريق.')}</p>`, true)}
      ${sec('education', d.education.length ? d.education.map((e, i) => html`<div class="cv-item-edit"><div class="cv-item-head"><b>${e.degree || T('New entry', 'جديد')}</b>${itemTools('education', i, d.education.length)}</div>
          <div class="grid-2">${field(`education.${i}.degree`, T('Degree', 'المؤهل'))}${field(`education.${i}.school`, T('School', 'الجامعة / المعهد'))}
          ${field(`education.${i}.start`, T('From', 'من'))}${field(`education.${i}.end`, T('To', 'لحد'))}</div>${field(`education.${i}.notes`, T('Notes (grade, focus)', 'ملاحظات (تقدير، تخصص)'))}</div>`)
        : html`<p class="small muted">${T('Degree, school, years.', 'المؤهل والجامعة والسنين.')}</p>`, true)}
      ${sec('skills', html`${field('skills', T('Skills (comma separated)', 'المهارات (افصل بفاصلة)'), { ph: 'React, TypeScript, Git' })}
        <button type="button" class="btn btn-sm btn-ghost" data-a="skillsFromProfile">${icon('download', 14)}${T('Use my skills from Settings', 'هات مهاراتي من الإعدادات')}</button>`)}
      ${sec('languages', d.languages.length ? d.languages.map((l, i) => html`<div class="cv-item-edit cv-lang-row"><div class="grid-2">${field(`languages.${i}.name`, T('Language', 'اللغة'))}${field(`languages.${i}.level`, T('Level', 'المستوى'), { ph: ar ? 'ممتاز' : 'Fluent' })}</div>${itemTools('languages', i, d.languages.length)}</div>`)
        : html`<p class="small muted">${T('e.g. Arabic (native), English (fluent).', 'مثلًا: العربية (لغة أم)، الإنجليزية (ممتاز).')}</p>`, true)}`;
  }

  function paintPreview() {
    const sheet = $('.cv-sheet', box); if (!sheet) return;
    const job = st.tailorJob ? store.job(st.tailorJob) : null;
    const hl = job && st.highlight ? CV.tailor(v, job).present : null;
    sheet.innerHTML = CV.renderCV(v, { highlight: hl });
    fit();
  }
  // المعاينة: صفحة A4 حقيقية (794px) مصغّرة على قد العمود
  function fit() {
    const wrap = $('.cv-sheet-wrap', box), sheet = $('.cv-sheet', box); if (!wrap || !sheet) return;
    const w = wrap.clientWidth; if (!w) return;
    const k = Math.min(1, w / 794);
    sheet.style.transform = `scale(${k})`;
    wrap.style.height = Math.ceil(Math.max(1123, sheet.scrollHeight) * k) + 'px';
  }
  if (window.ResizeObserver) { ro = new ResizeObserver(() => fit()); ro.observe(box); }

  const saveSoon = debounce(() => { CV.touch(v); }, 300);
  function readInput(t) {
    const path = t.dataset.path; if (!path) return;
    let val = t.value;
    const cur = getPath(v.data, path);
    if (path === 'skills') val = val.split(/[,،]/).map(s => s.trim()).filter(Boolean);
    else if (path === 'contact.links') val = val.split(/[,،\s]+/).map(s => s.trim()).filter(Boolean);
    else if (Array.isArray(cur) || /\.bullets$/.test(path)) val = val.split('\n').map(s => s.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean);
    setPath(v.data, path, val);
    const head = t.closest('.cv-item-edit'); if (head && /\.(role|name|degree)$/.test(path)) { const b = $('.cv-item-head b', head); if (b) b.textContent = t.value || b.textContent; }
    paintPreview(); saveSoon();
  }
  function refreshTailor() { const old = $('.cv-tailor', box); if (old) { const tmp = document.createElement('div'); render(tmp, tailorBox()); old.replaceWith(tmp.firstElementChild); } }

  box.addEventListener('input', e => { if (e.target.dataset.path) readInput(e.target); });
  box.addEventListener('change', async e => {
    const t = e.target, a = t.dataset.a;
    if (t.dataset.path) { readInput(t); refreshTailor(); return; }
    if (a === 'version') { CV.setActive(t.value); v = CV.active(); editorScreen(); }
    if (a === 'tailor') { st.tailorJob = t.value || null; refreshTailor(); paintPreview(); }
    if (a === 'hl') { st.highlight = t.checked; paintPreview(); }
    if (a === 'import' && t.files && t.files[0]) {
      try { v = CV.importJSON(await t.files[0].text()); toast(T('CV imported', 'السيرة اتستوردت'), { kind: 'ok' }); editorScreen(); }
      catch (_) { toast(T('That file is not a Job Hunter CV.', 'الملف ده مش سيرة من Job Hunter.'), { kind: 'err' }); }
      t.value = '';
    }
  });
  box.addEventListener('click', async e => {
    const b = e.target.closest('[data-a]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
    const a = b.dataset.a;
    if (a === 'new') { v = CV.add(CV.newVersion(isAr() ? 'سيرتي' : 'My CV', isAr() ? 'ar' : 'en', prefill())); editorScreen(); }
    if (a === 'paste') pasteDialog();
    if (a === 'dup') versionDialog();
    if (a === 'rename') renameDialog();
    if (a === 'lang' || a === 'tpl') { v[a === 'lang' ? 'lang' : 'template'] = b.dataset.v; CV.touch(v); editorScreen(); }
    if (a === 'print') printCV(v);
    if (a === 'more') moreMenu(b);
    if (a === 'mview') { st.mobileView = b.dataset.v; $('.cv-layout', box).dataset.mview = st.mobileView; $$('[data-a="mview"]', box).forEach(x => x.setAttribute('aria-selected', String(x.dataset.v === st.mobileView))); fit(); }
    if (a === 'add') {
      e.preventDefault();
      const list = b.dataset.list, blank = { experience: { role: '', company: '', location: '', start: '', end: '', bullets: [] }, projects: { name: '', link: '', desc: '' }, education: { degree: '', school: '', start: '', end: '', notes: '' }, languages: { name: '', level: '' } }[list];
      v.data[list].push(blank); CV.touch(v); editorScreen();
      const items = $$(`[data-sec="${list}"] .cv-item-edit`, box); const last = items[items.length - 1]; const f = last && $('input, textarea', last); if (f) f.focus();
    }
    if (a === 'move') { const list = v.data[b.dataset.list], i = +b.dataset.i, j = i + +b.dataset.d; if (j < 0 || j >= list.length) return; [list[i], list[j]] = [list[j], list[i]]; CV.touch(v); editorScreen(); }
    if (a === 'del') {
      const list = b.dataset.list, i = +b.dataset.i, [item] = v.data[list].splice(i, 1); CV.touch(v); editorScreen();
      toast(T('Removed', 'اتشال'), { undo: () => { v.data[list].splice(i, 0, item); CV.touch(v); editorScreen(); } });
    }
    if (a === 'addskill') { const k = b.dataset.v; if (!v.data.skills.some(s => canon(s).toLowerCase() === k.toLowerCase())) v.data.skills.push(k); CV.touch(v); editorScreen(); toast(T(`${k} added to the CV skills`, `${k} اتضافت لمهارات السيرة`), { kind: 'ok' }); }
    if (a === 'skillsFromProfile') {
      const mine = String(store.pref('mySkills', '') || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean);
      if (!mine.length) { toast(T('No skills in Settings yet.', 'مفيش مهارات في الإعدادات لسه.')); return; }
      const have = new Set(v.data.skills.map(s => s.toLowerCase())); mine.forEach(s => { if (!have.has(s.toLowerCase())) v.data.skills.push(s); });
      CV.touch(v); editorScreen();
    }
  });

  function prefill() {
    const d = CV.blankData(), p = store.prefs();
    d.contact.name = p.myName || ''; d.contact.title = p.targetRole || ''; d.contact.location = p.searchLocation || '';
    d.skills = String(p.mySkills || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean);
    try {   // من «ملفك»: الإيميل والتليفون واللينكات والنبذة
      const pr = JSON.parse(localStorage.getItem('job-hunter:profile') || '{}') || {}, l = pr.links || {};
      d.contact.email = pr.email || ''; d.contact.phone = pr.phone || '';
      d.contact.links = [l.linkedin, l.github, l.portfolio, l.other].filter(Boolean);
      if (pr.bio) d.summary = pr.bio;
    } catch (_) {}
    return d;
  }
  function pasteDialog() {
    const m = modal({ title: T('Paste your current CV', 'الصق سيرتك الحالية'), wide: true, body: html`<div class="form">
      <p class="small muted">${T('Paste the text of your CV. I will split it into sections — review everything after.', 'الصق نص سيرتك وأنا هقسّمه لأقسام — راجع كل حاجة بعدها.')}</p>
      <textarea class="textarea" rows="12" data-x="t" autofocus aria-label="${T('CV text', 'نص السيرة')}"></textarea>
      <div class="form-actions"><button type="button" class="btn" data-x="no">${T('Cancel', 'إلغاء')}</button><button type="button" class="btn btn-primary" data-x="ok">${T('Create CV', 'اعمل السيرة')}</button></div></div>` });
    $('[data-x="no"]', m.el).onclick = () => m.close();
    $('[data-x="ok"]', m.el).onclick = () => {
      const t = $('[data-x="t"]', m.el).value; if (t.trim().length < 30) { toast(T('That text is too short.', 'النص قصير قوي.'), { kind: 'err' }); return; }
      const lang = /[؀-ۿ]/.test(t) && (t.match(/[؀-ۿ]/g) || []).length > t.length / 5 ? 'ar' : 'en';
      v = CV.add(CV.newVersion(T('Imported CV', 'سيرة مستوردة'), lang, CV.fromText(t))); m.close(); editorScreen(); toast(T('CV created — review each section.', 'السيرة اتعملت — راجع كل قسم.'), { kind: 'ok' });
    };
  }
  function versionDialog() {
    const m = modal({ title: T('New CV version', 'نسخة جديدة من السيرة'), body: html`<div class="form">
      <div class="field"><label for="nvName">${T('Name', 'الاسم')}</label><input id="nvName" class="input" autofocus value="${(v ? v.name : '') + (isAr() ? ' (نسخة)' : ' (copy)')}" placeholder="${T('e.g. Frontend CV', 'مثلًا: سيرة فرونت إند')}"></div>
      <div class="seg" role="radiogroup" data-x="from"><button type="button" role="radio" data-v="copy" aria-checked="true">${T('Copy this version', 'انسخ النسخة دي')}</button><button type="button" role="radio" data-v="blank" aria-checked="false">${T('Blank', 'فاضية')}</button></div>
      <div class="form-actions"><button type="button" class="btn" data-x="no">${T('Cancel', 'إلغاء')}</button><button type="button" class="btn btn-primary" data-x="ok">${T('Create', 'اعملها')}</button></div></div>` });
    let from = 'copy';
    $('[data-x="from"]', m.el).onclick = e => { const x = e.target.closest('[data-v]'); if (!x) return; from = x.dataset.v; $$('[data-x="from"] [data-v]', m.el).forEach(y => y.setAttribute('aria-checked', String(y === x))); };
    $('[data-x="no"]', m.el).onclick = () => m.close();
    $('[data-x="ok"]', m.el).onclick = () => {
      const name = $('#nvName', m.el).value.trim() || T('My CV', 'سيرتي');
      const nv = CV.newVersion(name, v ? v.lang : (isAr() ? 'ar' : 'en'), from === 'copy' && v ? v.data : prefill()); if (v) nv.template = v.template;
      v = CV.add(nv); m.close(); editorScreen(); toast(T('Version created', 'النسخة اتعملت'), { kind: 'ok' });
    };
  }
  function renameDialog() {
    const m = modal({ title: T('Rename version', 'غيّر اسم النسخة'), body: html`<div class="form"><div class="field"><label for="rnName">${T('Name', 'الاسم')}</label><input id="rnName" class="input" autofocus value="${v.name}"></div>
      <div class="form-actions"><button type="button" class="btn" data-x="no">${T('Cancel', 'إلغاء')}</button><button type="button" class="btn btn-primary" data-x="ok">${T('Save', 'احفظ')}</button></div></div>` });
    $('[data-x="no"]', m.el).onclick = () => m.close();
    const ok = () => { const n = $('#rnName', m.el).value.trim(); if (n) { v.name = n; CV.touch(v); } m.close(); editorScreen(); };
    $('[data-x="ok"]', m.el).onclick = ok; $('#rnName', m.el).onkeydown = e => { if (e.key === 'Enter') ok(); };
  }
  function moreMenu() {
    const m = modal({ title: T('More', 'المزيد'), body: html`<nav class="more-list cv-more">
      <button type="button" data-x="exp">${icon('download')}<span>${T('Export this version (JSON)', 'نزّل النسخة دي (JSON)')}</span></button>
      <label>${icon('upload')}<span>${T('Import a version (JSON)', 'استورد نسخة (JSON)')}</span><input type="file" accept=".json,application/json" data-x="imp" hidden></label>
      <button type="button" data-x="paste">${ico('clipboard')}<span>${T('New version from pasted text', 'نسخة جديدة من نص ملصوق')}</span></button>
      <button type="button" data-x="check">${ico('scan')}<span>${T('Check this CV', 'افحص السيرة دي')}</span></button>
      <button type="button" data-x="txt">${ico('doc')}<span>${T('Download as plain text', 'نزّلها نص عادي')}</span></button>
      <button type="button" data-x="del" class="danger">${icon('trash')}<span>${T('Delete this version', 'امسح النسخة دي')}</span></button></nav>` });
    const slug = s => String(s).replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'cv';
    m.el.addEventListener('click', async e => {
      const x = e.target.closest('[data-x]'); if (!x || x.dataset.x === 'imp') return;
      const k = x.dataset.x;
      if (k === 'exp') { download(slug(v.name) + '.json', CV.exportJSON(v), 'application/json'); m.close(); }
      if (k === 'paste') { m.close(); pasteDialog(); }
      if (k === 'check') { m.close(); sessionStorage.setItem('jh:checkCV', v.id); location.hash = '#/career/check'; }
      if (k === 'txt') { download(slug(v.name) + '.txt', CV.plainText(v)); m.close(); }
      if (k === 'del') {
        m.close();
        if (!(await confirmBox(T(`Delete “${v.name}”?`, `تمسح «${v.name}»؟`), { danger: true, ok: T('Delete', 'امسح') }))) return;
        const r = CV.remove(v.id); v = CV.active(); v ? editorScreen() : startScreen();
        toast(T('Version deleted', 'النسخة اتمسحت'), { undo: () => { CV.restore(r.v, r.i); v = CV.active(); editorScreen(); } });
      }
    });
    $('[data-x="imp"]', m.el).onchange = async ev => {
      const f = ev.target.files[0]; if (!f) return;
      try { v = CV.importJSON(await f.text()); m.close(); editorScreen(); toast(T('CV imported', 'السيرة اتستوردت'), { kind: 'ok' }); }
      catch (_) { toast(T('That file is not a Job Hunter CV.', 'الملف ده مش سيرة من Job Hunter.'), { kind: 'err' }); }
    };
  }

  v ? editorScreen() : startScreen();
  return () => { if (ro) ro.disconnect(); };
}

// طباعة / PDF: نحط السيرة لوحدها في عنصر في الـ body ونخفي الباقي وقت الطباعة
export function printCV(v) {
  printHTML(CV.renderCV(v), 'cv');
}
function printHTML(inner, kind) {
  let host = document.getElementById('cr-print');
  if (!host) { host = document.createElement('div'); host.id = 'cr-print'; document.body.appendChild(host); }
  host.className = 'cr-print-' + kind;
  host.innerHTML = inner;
  document.body.classList.add('cr-print');
  const done = () => { document.body.classList.remove('cr-print'); removeEventListener('afterprint', done); };
  addEventListener('afterprint', done);
  try { window.print(); } catch (_) {}
  setTimeout(() => { if (!matchMedia('print').matches) done(); }, 1500);
}

/* =====================================================================
   2) فحص السيرة
   ===================================================================== */
const TIP = {
  email: ['No email found — add one at the top.', 'مفيش إيميل — حطه فوق.'],
  phone: ['No phone number found.', 'مفيش رقم موبايل.'],
  links: ['Add a LinkedIn or GitHub link.', 'ضيف لينك LinkedIn أو GitHub.'],
  'section:experience': ['Missing an Experience section.', 'ناقص قسم الخبرات.'],
  'section:education': ['Missing an Education section.', 'ناقص قسم التعليم.'],
  'section:skills': ['Missing a Skills section.', 'ناقص قسم المهارات.'],
  'section:projects': ['No Projects section — useful early in your career.', 'مفيش قسم مشاريع — مهم في أول الطريق.'],
  'section:summary': ['Add a 2–3 line summary at the top.', 'ضيف نبذة سطرين أو تلاتة فوق.'],
  numbers: ['Few measurable results — add %, time saved, money, users.', 'أرقام قليلة في الإنجازات — حط ٪ ووقت وفلوس وعدد مستخدمين.'],
  verbs: ['Start bullets with strong verbs (Built, Led, Improved…).', 'ابدأ النقاط بأفعال قوية (Built، Led، Improved…).'],
  long: ['Too long — aim for under ~700 words (one page).', 'طويلة — حاول تبقى أقل من ٧٠٠ كلمة (صفحة واحدة).'],
  short: ['Very short — add your roles and results.', 'قصيرة قوي — ضيف وظايفك ونتايجك.'],
};
const SEC_NAME = { experience: ['Experience', 'الخبرات'], education: ['Education', 'التعليم'], skills: ['Skills', 'المهارات'], projects: ['Projects', 'المشاريع'], summary: ['Summary', 'النبذة'] };

function checkPane(box) {
  const versions = CV.all().versions;
  render(box, html`<div class="ck-grid">
    <section class="card card-pad ck-in" aria-labelledby="ck-h">
      <h2 id="ck-h" class="section-title">${ico('scan')}${T('Check a CV', 'افحص سيرة')}</h2>
      <label class="ck-drop" data-drop tabindex="0">
        <input type="file" accept=".pdf,.docx,.txt,.md" data-x="file" class="sr">
        ${icon('upload', 22)}<b>${T('Choose a file or drop it here', 'اختار ملف أو اسحبه هنا')}</b>
        <span class="small muted">PDF · Word (.docx) · TXT</span></label>
      <div class="ck-or small muted"><span>${T('or', 'أو')}</span></div>
      <textarea class="textarea" rows="6" data-x="paste" placeholder="${T('Paste the text of a CV…', 'الصق نص سيرة…')}" aria-label="${T('CV text', 'نص السيرة')}"></textarea>
      <div class="form-actions">
        ${versions.length ? html`<select class="select ck-ver" data-x="ver" aria-label="${T('My CV', 'سيرتي')}">${versions.map(x => html`<option value="${x.id}">${x.name}</option>`)}</select>
          <button type="button" class="btn" data-x="mine">${ico('doc')}${T('Check my built CV', 'افحص سيرتي هنا')}</button>` : ''}
        <span class="grow"></span><button type="button" class="btn btn-primary" data-x="go">${T('Check text', 'افحص النص')}</button></div>
      <p class="hint">${icon('check', 12)} ${T('Analysed on your device — nothing is uploaded.', 'التحليل بيتم على جهازك — مفيش حاجة بتترفع.')}</p>
    </section>
    <section class="ck-out" aria-live="polite"></section></div>`);
  const out = $('.ck-out', box);
  try { const id = sessionStorage.getItem('jh:checkCV'); if (id) { sessionStorage.removeItem('jh:checkCV'); const v = versions.find(x => x.id === id); if (v) { const s = $('[data-x="ver"]', box); if (s) s.value = id; show(analyze(CV.plainText(v)), v.name); } } } catch (_) {}

  function show(r, name) {
    const mine = new Set(String(store.pref('mySkills', '') || '').split(/[,\n]/).map(s => s.trim().toLowerCase()).filter(Boolean));
    const add = r.skills.filter(s => !mine.has(s.toLowerCase()));
    const good = r.score >= 80 ? 'good' : r.score >= 60 ? 'ok' : 'low';
    render(out, html`<div class="card card-pad ck-res">
      <div class="ck-top"><div class="ck-ring ${good}" style="--p:${r.score}" role="img" aria-label="${T(`Score ${r.score} of 100`, `الدرجة ${r.score} من ١٠٠`)}"><b class="num">${num(r.score)}</b><small>/${num(100)}</small></div>
        <div><h2 class="ck-name">${name}</h2><p class="small muted">${num(r.words)} ${T('words', 'كلمة')} · ${num(r.numbers)} ${T('measurable results', 'نتيجة بأرقام')} · ${num(r.verbs)} ${T('action verbs', 'فعل قوي')}</p></div></div>
      <h3 class="ck-sub">${T('Sections', 'الأقسام')}</h3>
      <div class="cr-tags">${Object.keys(SEC_NAME).map(k => html`<span class="cr-tag ${r.sections.includes(k) ? 'ok' : 'miss'}">${r.sections.includes(k) ? icon('check', 12) : icon('close', 12)}${T(...SEC_NAME[k])}</span>`)}</div>
      <h3 class="ck-sub">${T('What to fix', 'تصلّح إيه')}</h3>
      ${r.tips.length ? html`<ol class="ck-tips">${r.tips.map(t => html`<li>${T(...(TIP[t] || [t, t]))}</li>`)}</ol>` : html`<p class="cr-ok small">${icon('check', 14)}${T('Looks solid — no major issues.', 'كويسة — مفيش مشاكل كبيرة.')}</p>`}
      <h3 class="ck-sub">${T('Skills found', 'مهارات لقيتها')} <span class="num muted">${num(r.skills.length)}</span></h3>
      ${r.skills.length ? html`<div class="cr-tags">${r.skills.map(s => html`<span class="cr-tag">${s}</span>`)}</div>` : html`<p class="small muted">${T('No known skills detected.', 'مالقيتش مهارات معروفة.')}</p>`}
      ${add.length ? html`<button type="button" class="btn btn-sm" data-x="addskills">${icon('plus', 14)}${T(`Add ${add.length} to my skills`, `ضيف ${num(add.length)} لمهاراتي`)}</button>` : ''}
    </div>`);
    const b = $('[data-x="addskills"]', out);
    if (b) b.onclick = () => {
      const cur = String(store.pref('mySkills', '') || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean);
      store.setPref('mySkills', cur.concat(add).join(', ')); b.remove();
      toast(T('Added to your skills — job match will use them.', 'اتضافت لمهاراتك — مطابقة الوظايف هتستخدمها.'), { kind: 'ok' });
    };
  }
  function fail(code) {
    const msg = code === 'doc' ? T('Old .doc files are not supported — save as .docx or PDF, or paste the text.', 'ملفات .doc القديمة مش مدعومة — احفظها docx أو PDF، أو الصق النص.')
      : code === 'too-big' ? T('The file is larger than 8 MB.', 'الملف أكبر من ٨ ميجا.')
      : code === 'type' ? T('Use a PDF, Word (.docx) or text file.', 'استخدم PDF أو Word (.docx) أو ملف نص.')
      : T('Couldn’t read text from this file (it may be a scanned PDF). Paste the text instead.', 'مقدرتش أقرا نص من الملف ده (ممكن يكون PDF صورة). الصق النص بدل كده.');
    render(out, html`<div class="card card-pad ck-err" role="alert">${icon('close', 16)}<p>${msg}</p></div>`);
  }
  async function readFile(f) {
    render(out, html`<div class="card card-pad"><p class="muted">${T('Reading…', 'بقرا الملف…')}</p></div>`);
    try { const t = await fileText(f); if (!t || t.replace(/\s/g, '').length < 60) throw Object.assign(new Error('empty'), { code: 'empty' }); show(analyze(t), f.name); }
    catch (e) { fail(e.code); }
  }
  box.addEventListener('change', e => { if (e.target.dataset.x === 'file' && e.target.files[0]) { readFile(e.target.files[0]); e.target.value = ''; } });
  box.addEventListener('click', e => {
    const x = e.target.closest('[data-x]'); if (!x) return;
    if (x.dataset.x === 'go') { const t = $('[data-x="paste"]', box).value; if (t.trim().length < 30) { toast(T('Paste a bit more text.', 'الصق نص أكتر شوية.'), { kind: 'err' }); return; } show(analyze(t), T('Pasted text', 'نص ملصوق')); }
    if (x.dataset.x === 'mine') { const v = versions.find(y => y.id === $('[data-x="ver"]', box).value) || versions[0]; show(analyze(CV.plainText(v)), v.name); }
  });
  const drop = $('[data-drop]', box);
  ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.remove('over'); }));
  drop.addEventListener('drop', e => { const f = e.dataTransfer && e.dataTransfer.files[0]; if (f) readFile(f); });
  drop.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('[data-x="file"]', box).click(); } });
}

/* =====================================================================
   3) خطاب التقديم
   ===================================================================== */
function letterPane(box) {
  const jobs = store.db.jobs.filter(j => !j.archived);
  const st = { job: null, tone: 'formal', lang: isAr() ? 'ar' : 'en', cv: (CV.active() || {}).id || '' };
  try { const h = sessionStorage.getItem(LETTER_KEY); if (h) { sessionStorage.removeItem(LETTER_KEY); st.job = h; } } catch (_) {}
  if (!st.job) { const j = jobs.find(x => x.status === 'saved' || x.status === 'applied') || jobs[0]; st.job = j ? String(j.id) : ''; }

  function draw(regen) {
    const job = st.job ? store.job(st.job) : null, versions = CV.all().versions;
    const saved = job && job.coverLetter;
    const text = !regen && saved ? saved : C.letter({ job, cv: versions.find(x => x.id === st.cv) || null, tone: st.tone, lang: st.lang });
    render(box, html`<div class="lt-grid">
      <section class="card card-pad lt-opts" aria-label="${T('Options', 'الاختيارات')}">
        <div class="field"><label for="ltJob">${T('Job', 'الوظيفة')}</label><select id="ltJob" class="select" data-x="job">
          <option value="">${T('No specific job', 'من غير وظيفة معيّنة')}</option>${jobs.map(j => html`<option value="${j.id}" ${String(j.id) === String(st.job) ? raw('selected') : ''}>${j.title} — ${j.company}</option>`)}</select></div>
        <div class="field"><span class="label">${T('Tone', 'الأسلوب')}</span><div class="seg" role="radiogroup" data-x="tone">
          ${[['formal', T('Formal', 'رسمي')], ['friendly', T('Friendly', 'ودود')], ['short', T('Short', 'مختصر')]].map(([k, l]) => html`<button type="button" role="radio" data-v="${k}" aria-checked="${st.tone === k}">${l}</button>`)}</div></div>
        <div class="field"><span class="label">${T('Language', 'اللغة')}</span><div class="seg" role="radiogroup" data-x="lang">
          <button type="button" role="radio" data-v="en" aria-checked="${st.lang === 'en'}" lang="en">English</button><button type="button" role="radio" data-v="ar" aria-checked="${st.lang === 'ar'}" lang="ar">العربية</button></div></div>
        ${versions.length ? html`<div class="field"><label for="ltCv">${T('Use highlights from', 'خد الإنجازات من')}</label><select id="ltCv" class="select" data-x="cv">
          <option value="">${T('No CV', 'من غير سيرة')}</option>${versions.map(x => html`<option value="${x.id}" ${x.id === st.cv ? raw('selected') : ''}>${x.name}</option>`)}</select></div>`
          : html`<p class="hint">${T('Tip: build a CV first and the letter will quote your best result.', 'نصيحة: اعمل سيرتك الأول والخطاب هياخد أحسن نتيجة ليك منها.')}</p>`}
        <button type="button" class="btn" data-x="regen">${ico('letter')}${T('Write a new draft', 'اكتب نسخة جديدة')}</button>
      </section>
      <section class="card lt-doc" aria-labelledby="lt-h">
        <header class="lt-head"><h2 id="lt-h" class="section-title">${saved && !regen ? T('Saved letter', 'الخطاب المحفوظ') : T('Draft', 'المسودة')}${job ? html`<span class="muted small"> · ${job.company}</span>` : ''}</h2>
          <div class="lt-actions">
            <button type="button" class="btn btn-sm" data-x="copy">${ico('copy', 14)}${T('Copy', 'انسخ')}</button>
            <button type="button" class="btn btn-sm" data-x="dl">${icon('download', 14)}.txt</button>
            <button type="button" class="btn btn-sm" data-x="print">${ico('print', 14)}${T('Print', 'اطبع')}</button>
            ${job ? html`<button type="button" class="btn btn-sm btn-primary" data-x="save">${icon('check', 14)}${T('Save to job', 'احفظه على الوظيفة')}</button>` : ''}</div></header>
        <textarea class="textarea lt-text" data-x="text" dir="${st.lang === 'ar' ? 'rtl' : 'ltr'}" lang="${st.lang}" aria-label="${T('Letter text', 'نص الخطاب')}">${text}</textarea>
        <p class="hint lt-hint">${T('Edit freely — read it once out loud before sending.', 'عدّل براحتك — واقراه بصوت عالي مرة قبل ما تبعته.')}</p>
      </section></div>`);
  }
  box.addEventListener('change', e => {
    const x = e.target.dataset.x;
    if (x === 'job') { st.job = e.target.value; draw(); }
    if (x === 'cv') { st.cv = e.target.value; draw(true); }
  });
  box.addEventListener('click', async e => {
    const seg = e.target.closest('[data-x="tone"] [data-v], [data-x="lang"] [data-v]');
    if (seg) { const k = seg.closest('[data-x]').dataset.x; st[k] = seg.dataset.v; draw(true); return; }
    const b = e.target.closest('button[data-x]'); if (!b) return;
    const txt = () => $('[data-x="text"]', box).value;
    const job = st.job ? store.job(st.job) : null;
    if (b.dataset.x === 'regen') draw(true);
    if (b.dataset.x === 'copy') { await copy(txt()); toast(T('Copied', 'اتنسخ'), { kind: 'ok' }); }
    if (b.dataset.x === 'dl') download(`cover-letter${job ? '-' + String(job.company).replace(/[^\p{L}\p{N}]+/gu, '-') : ''}.txt`, txt());
    if (b.dataset.x === 'print') printHTML(`<article class="letter-print" dir="${st.lang === 'ar' ? 'rtl' : 'ltr'}" lang="${st.lang}">${esc(txt()).replace(/\n/g, '<br>')}</article>`, 'letter');
    if (b.dataset.x === 'save' && job) { store.updateJob(job.id, { coverLetter: txt() }); toast(T('Saved to the job', 'اتحفظ على الوظيفة'), { kind: 'ok' }); draw(); }
  });
  draw();
}

/* =====================================================================
   4) المقابلات
   ===================================================================== */
function interviewPane(box) {
  const car = C.career();
  const titles = store.db.jobs.filter(j => j.status !== 'rejected').map(j => j.title).join(' ');
  const st = { role: car.role || C.roleFor(store.pref('targetRole', '') + ' ' + titles), open: null };
  const soon = store.db.jobs.filter(j => j.interviewAt && j.status !== 'rejected').map(j => ({ j, d: store.parse(j.interviewAt) }))
    .filter(x => x.d && x.d >= new Date(Date.now() - 864e5) && (x.d - Date.now()) < 14 * 864e5).sort((a, b) => a.d - b.d);

  function stats() {
    const p = car.practice; if (!p.length) return null;
    const rated = p.filter(x => x.rating); const avg = rated.length ? rated.reduce((s, x) => s + x.rating, 0) / rated.length : 0;
    return { n: p.length, avg: Math.round(avg * 10) / 10 };
  }
  function draw() {
    const qs = C.questionsFor(st.role), s = stats();
    const ready = qs.filter(q => car.star[q.id] && Object.values(car.star[q.id]).some(x => String(x || '').trim())).length;
    render(box, html`<div class="iv-grid">
      <div class="iv-main">
        <div class="iv-bar"><label class="sr" for="ivRole">${T('Role', 'نوع الوظيفة')}</label>
          <select id="ivRole" class="select iv-role" data-x="role">${C.ROLES.map(r => html`<option value="${r.id}" ${r.id === st.role ? raw('selected') : ''}>${isAr() ? r.ar : r.en}</option>`)}</select>
          <span class="small muted num">${T(`${ready} of ${qs.length} answers prepared`, `${num(ready)} من ${num(qs.length)} إجابة متحضّرة`)}</span><span class="grow"></span>
          <button type="button" class="btn btn-primary" data-x="practice">${ico('mic', 16)}${T('Practise', 'اتمرّن')}</button></div>
        <ol class="iv-list">${qs.map((q, i) => { const a = car.star[q.id] || {}; const has = Object.values(a).some(x => String(x || '').trim()); return html`<li class="card iv-q ${st.open === q.id ? 'open' : ''}">
            <button type="button" class="iv-q-head" data-x="toggle" data-id="${q.id}" aria-expanded="${st.open === q.id}"><span class="iv-n num">${num(i + 1)}</span><span class="iv-q-t">${C.qText(q)}</span>${has ? html`<span class="cr-tag ok">${icon('check', 12)}${T('Prepared', 'متحضّرة')}</span>` : ''}${icon('chevron', 16)}</button>
            ${st.open === q.id ? html`<div class="iv-star">
              <p class="hint">${T('Answer with STAR: the situation, your task, what you did, and the result — with a number if you can.', 'جاوب بطريقة STAR: الموقف، المطلوب منك، عملت إيه، والنتيجة — ويا ريت برقم.')}</p>
              ${[['s', T('Situation', 'الموقف')], ['t', T('Task', 'المطلوب')], ['a', T('Action', 'عملت إيه')], ['r', T('Result', 'النتيجة')]].map(([k, l]) => html`<div class="field"><label for="st-${q.id}-${k}">${l}</label><textarea id="st-${q.id}-${k}" class="textarea" rows="2" data-star="${q.id}" data-k="${k}">${a[k] || ''}</textarea></div>`)}
            </div>` : ''}</li>`; })}</ol>
      </div>
      <aside class="iv-side">
        <section class="card card-pad"><h2 class="section-title">${icon('calendar', 16)}${T('Interviews soon', 'مقابلات قريبة')}</h2>
          ${soon.length ? html`<ul class="iv-soon">${soon.map(({ j, d }) => html`<li><div><b>${j.title}</b><span class="small muted">${j.company} · ${fmtDate(d, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</span></div>
              <div class="iv-soon-a"><button type="button" class="btn btn-sm" data-x="for" data-id="${j.id}">${T('Practise for this', 'اتمرّن عليها')}</button><button type="button" class="btn btn-sm btn-ghost" data-x="open" data-id="${j.id}">${T('Open', 'افتح')}</button></div></li>`)}</ul>`
            : html`<p class="small muted">${T('No interviews in the next 2 weeks. Add the date in a job’s Next step.', 'مفيش مقابلات في الأسبوعين الجايين. حط الميعاد في «الخطوة الجاية» جوه الوظيفة.')}</p>`}</section>
        <section class="card card-pad"><h2 class="section-title">${ico('mic', 16)}${T('Practice log', 'سجل التمرين')}</h2>
          ${s ? html`<p class="iv-stat"><b class="num">${num(s.n)}</b> ${T('answers practised', 'إجابة اتمرّنت عليها')}${s.avg ? html` · <b class="num">${num(s.avg)}</b>/${num(5)} ${T('avg. self-rating', 'متوسط تقييمك')}` : ''}</p>
            <ul class="iv-log">${car.practice.slice(-5).reverse().map(p => { const q = C.ROLES.flatMap(r => r.q).find(x => x.id === p.id); return html`<li><span>${q ? C.qText(q) : p.id}</span><span class="small muted num">${p.rating ? '★'.repeat(p.rating) : ''} · ${fmtSecs(p.secs)}</span></li>`; })}</ul>`
            : html`<p class="small muted">${T('Practise out loud: a random question, a timer, then rate yourself.', 'اتمرّن بصوت عالي: سؤال عشوائي وتايمر وبعدين قيّم نفسك.')}</p>`}</section>
      </aside></div>`);
  }
  const saveStar = debounce(() => C.saveCareer(), 300);
  box.addEventListener('input', e => { const t = e.target; if (!t.dataset.star) return; const a = car.star[t.dataset.star] = car.star[t.dataset.star] || {}; a[t.dataset.k] = t.value; saveStar(); });
  box.addEventListener('change', e => { if (e.target.dataset.x === 'role') { st.role = car.role = e.target.value; C.saveCareer(); st.open = null; draw(); } });
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-x]'); if (!b || b.tagName === 'SELECT') return;
    if (b.dataset.x === 'toggle') { st.open = st.open === b.dataset.id ? null : b.dataset.id; C.saveCareer(); draw(); const f = $(`[data-star="${st.open}"]`, box); if (f) f.focus(); }
    if (b.dataset.x === 'practice') practice(st.role, () => draw());
    if (b.dataset.x === 'for') { const j = store.job(b.dataset.id); st.role = car.role = C.roleFor(j && j.title); C.saveCareer(); draw(); practice(st.role, () => draw()); }
    if (b.dataset.x === 'open') window.JHApp && window.JHApp.openJob(b.dataset.id);
  });
  draw();
}
const fmtSecs = s => { s = Math.max(0, Math.round(s || 0)); const m = Math.floor(s / 60), r = s % 60; return num(m) + ':' + (r < 10 ? num(0) : '') + num(r); };

function practice(roleId, onDone) {
  const car = C.career(), qs = C.questionsFor(roleId);
  const recent = new Set(car.practice.slice(-qs.length + 1).map(p => p.id));
  let q, t0, elapsed = 0, timer = 0, paused = false, rating = 0;
  const pickQ = () => { const pool = qs.filter(x => !recent.has(x.id) && (!q || x.id !== q.id)); const list = pool.length ? pool : qs.filter(x => !q || x.id !== q.id); return list[Math.floor(Math.random() * list.length)] || qs[0]; };
  const m = modal({ title: T('Practice', 'تمرين'), label: T('Practice', 'تمرين'), onClose: () => { clearInterval(timer); onDone && onDone(); }, body: html`<div class="pr">
      <p class="pr-q" aria-live="polite"></p>
      <div class="pr-timer"><span class="pr-time num" role="timer">0:00</span><span class="pr-bar"><i></i></span><span class="small muted">${T('aim for ~2 minutes', 'خليها حوالي دقيقتين')}</span></div>
      <div class="pr-star small muted"></div>
      <div class="pr-rate" role="radiogroup" aria-label="${T('How did it go?', 'كانت عاملة إزاي؟')}"><span class="small">${T('How did it go?', 'كانت عاملة إزاي؟')}</span>
        ${[1, 2, 3, 4, 5].map(n => html`<button type="button" role="radio" aria-checked="false" data-r="${n}" aria-label="${n}">★</button>`)}</div>
      <div class="form-actions"><button type="button" class="btn" data-p="pause">${T('Pause', 'وقّف')}</button><span class="grow"></span>
        <button type="button" class="btn" data-p="voice">${T('Answer out loud', 'جاوب بصوتك')}</button>
        <button type="button" class="btn" data-p="skip">${T('Skip', 'تخطّى')}</button><button type="button" class="btn btn-primary" data-p="next" autofocus>${T('Done — next question', 'خلصت — السؤال الجاي')}</button></div></div>` });
  const $q = $('.pr-q', m.el), $t = $('.pr-time', m.el), $bar = $('.pr-bar i', m.el), $star = $('.pr-star', m.el);
  function tick() { const s = elapsed + (paused ? 0 : (Date.now() - t0) / 1000); $t.textContent = fmtSecs(s); $bar.style.width = Math.min(100, s / 120 * 100) + '%'; $bar.classList.toggle('over', s > 150); return s; }
  function start() {
    q = pickQ(); rating = 0; elapsed = 0; paused = false; t0 = Date.now();
    $q.textContent = C.qText(q);
    const a = car.star[q.id]; $star.textContent = a && a.r ? T('Your noted result: ', 'النتيجة اللي كاتبها: ') + a.r : '';
    $$('[data-r]', m.el).forEach(b => b.setAttribute('aria-checked', 'false'));
    $('[data-p="pause"]', m.el).textContent = T('Pause', 'وقّف');
    clearInterval(timer); timer = setInterval(tick, 250); tick();
  }
  m.el.addEventListener('click', e => {
    const r = e.target.closest('[data-r]'); if (r) { rating = +r.dataset.r; $$('[data-r]', m.el).forEach(b => b.setAttribute('aria-checked', String(+b.dataset.r <= rating))); return; }
    const p = e.target.closest('[data-p]'); if (!p) return;
    if (p.dataset.p === 'pause') { if (paused) { t0 = Date.now(); paused = false; p.textContent = T('Pause', 'وقّف'); } else { elapsed += (Date.now() - t0) / 1000; paused = true; p.textContent = T('Resume', 'كمّل'); } tick(); }
    if (p.dataset.p === 'voice') {   // تمرين بالصوت على نفس السؤال: تحليل السرعة والحشو وSTAR
      let box = $('.pr-voice', m.el); if (!box) { box = document.createElement('div'); box.className = 'pr-voice'; $('.pr-q', m.el).after(box); }
      if (box._clean) box._clean();
      import('../grow/voice.js').then(v => { box._clean = v.mountVoicePractice(box, { question: q, lang: isAr() ? 'ar' : 'en', reqs: [] }); });
      return;
    }
    if (p.dataset.p === 'skip') start();
    if (p.dataset.p === 'next') { const secs = tick(); car.practice.push({ id: q.id, secs: Math.round(secs), rating: rating || null, at: Date.now() }); car.practice = car.practice.slice(-200); C.saveCareer(); recent.add(q.id); start(); }
  });
  start();
  return m;
}

/* =====================================================================
   5) التفاوض
   ===================================================================== */
function negotiatePane(box) {
  const car = C.career();
  const offers = C.offerJobs();
  const st = { job: offers[0] ? String(offers[0].id) : '', lang: isAr() ? 'ar' : 'en' };
  function draw() {
    const job = st.job ? store.job(st.job) : null, o = (job && job.offer) || {};
    const list = C.scripts({ job, target: car.target, lang: st.lang });
    render(box, html`<div class="ng">
      <section class="card card-pad ng-head">
        <div class="ng-fields">
          <div class="field"><label for="ngJob">${T('Offer', 'العرض')}</label><select id="ngJob" class="select" data-x="job">
            <option value="">${offers.length ? T('Without a specific offer', 'من غير عرض معيّن') : T('No offers yet', 'مفيش عروض لسه')}</option>
            ${offers.map(j => html`<option value="${j.id}" ${String(j.id) === st.job ? raw('selected') : ''}>${j.title} — ${j.company}</option>`)}</select></div>
          <div class="field"><label for="ngTarget">${T('Your target', 'الرقم اللي بتستهدفه')}</label><input id="ngTarget" class="input" data-x="target" value="${car.target || ''}" placeholder="${T('e.g. 95,000 EGP', 'مثلًا ٩٥٬٠٠٠ جنيه')}"></div>
          <div class="field"><span class="label">${T('Language', 'اللغة')}</span><div class="seg" role="radiogroup" data-x="lang"><button type="button" role="radio" data-v="en" aria-checked="${st.lang === 'en'}" lang="en">English</button><button type="button" role="radio" data-v="ar" aria-checked="${st.lang === 'ar'}" lang="ar">العربية</button></div></div>
        </div>
        ${job ? html`<p class="small muted ng-sum">${o.base ? html`${T('Offered', 'المعروض')}: <b class="num">${Number(o.base).toLocaleString(isAr() ? 'ar-EG' : 'en-US')} ${o.cur || ''}</b>` : T('Add the offered salary in the job’s offer details to fill the scripts.', 'حط المرتب المعروض في تفاصيل العرض جوه الوظيفة علشان يتملى في السكريبتات.')}${o.decide ? html` · ${T('Decide by', 'آخر ميعاد للرد')} ${fmtDate(o.decide)}` : ''}</p>` : ''}
        <ul class="ng-rules small"><li>${T('Let them name the first number when you can.', 'لو تقدر، خليهم هما اللي يقولوا الرقم الأول.')}</li><li>${T('Give a range whose bottom is your real target.', 'لو قلت رينج، خلّي أقله هو هدفك الحقيقي.')}</li><li>${T('Negotiate the package, not only the base.', 'اتفاوض على الباكدج كلها مش المرتب بس.')}</li></ul>
      </section>
      <div class="ng-list">${list.map(s => html`<section class="card ng-card" dir="${st.lang === 'ar' ? 'rtl' : 'ltr'}" lang="${st.lang}"><header><h3>${s.t}</h3><button type="button" class="btn btn-sm" data-x="copy" data-id="${s.id}">${ico('copy', 14)}${T('Copy', 'انسخ')}</button></header><pre>${s.b}</pre></section>`)}</div>
    </div>`);
  }
  const saveT = debounce(() => { C.saveCareer(); draw(); const i = $('#ngTarget', box); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 500);
  box.addEventListener('input', e => { if (e.target.dataset.x === 'target') { car.target = e.target.value; saveT(); } });
  box.addEventListener('change', e => { if (e.target.dataset.x === 'job') { st.job = e.target.value; draw(); } });
  box.addEventListener('click', async e => {
    const seg = e.target.closest('[data-x="lang"] [data-v]'); if (seg) { st.lang = seg.dataset.v; draw(); return; }
    const b = e.target.closest('[data-x="copy"]'); if (!b) return;
    const job = st.job ? store.job(st.job) : null; const s = C.scripts({ job, target: car.target, lang: st.lang }).find(x => x.id === b.dataset.id);
    await copy(s.b); toast(T('Copied', 'اتنسخ'), { kind: 'ok' });
  });
  draw();
}

/* =====================================================================
   6) المدرّب
   ===================================================================== */
function coachPane(box) {
  const car = C.career();
  if (car.coachData == null) car.coachData = true;
  const SUG = [[T('How am I doing?', 'أنا ماشي إزاي؟')], [T('What should I learn next?', 'أتعلم إيه بعد كده؟')], [T('Prepare for my interview', 'حضّرني للمقابلة')], [T('Who should I follow up with?', 'أتابع مع مين؟')], [T('Salary negotiation tips', 'نصايح التفاوض على المرتب')]];
  render(box, html`<section class="card co">
    <header class="co-head"><div><h2 class="section-title">${ico('chat', 16)}${T('Career coach', 'مدرّب الشغل')}</h2><p class="small muted">${T('Runs on your device, offline — answers from your own jobs and numbers. Not an online AI.', 'شغّال على جهازك من غير نت — بيرد من وظايفك وأرقامك. مش ذكاء اصطناعي أونلاين.')}</p></div>
      <div class="co-tools"><label class="cr-check small"><input type="checkbox" data-x="data" ${car.coachData ? raw('checked') : ''}> ${T('Use my numbers', 'استخدم أرقامي')}</label>
        <button type="button" class="btn btn-sm btn-ghost" data-x="clear">${icon('trash', 14)}${T('Clear', 'امسح')}</button></div></header>
    <div class="co-log" role="log" aria-live="polite"></div>
    <div class="co-sug">${SUG.map(([s]) => html`<button type="button" class="btn btn-sm" data-sug="${s}">${s}</button>`)}</div>
    <form class="co-form" data-x="form"><label class="sr" for="coIn">${T('Ask the coach', 'اسأل المدرّب')}</label>
      <input id="coIn" class="input" autocomplete="off" placeholder="${T('Ask about your progress, interviews, CV…', 'اسأل عن تقدّمك، المقابلات، السيرة…')}">
      <button type="submit" class="btn btn-primary">${T('Ask', 'اسأل')}</button></form></section>`);
  const log = $('.co-log', box);
  function paint() {
    render(log, html`<div class="co-msg ai"><p>${T('Hi! Ask me about your progress, follow-ups, interviews, skills, your CV or salary.', 'أهلًا! اسألني عن تقدّمك، المتابعات، المقابلات، المهارات، السيرة، أو المرتب.')}</p></div>
      ${car.coach.map(m => html`<div class="co-msg ${m.w === 'me' ? 'me' : 'ai'}"><p>${raw(esc(m.t).replace(/\n/g, '<br>'))}</p></div>`)}`);
    log.scrollTop = log.scrollHeight;
  }
  function ask(q) {
    q = String(q || '').trim(); if (!q) return;
    const a = C.coachAnswer(q, car.coachData !== false);
    car.coach.push({ w: 'me', t: q, at: Date.now() }, { w: 'ai', t: a.text, at: Date.now() }); car.coach = car.coach.slice(-60); C.saveCareer(); paint();
  }
  box.addEventListener('submit', e => { e.preventDefault(); const i = $('#coIn', box); ask(i.value); i.value = ''; i.focus(); });
  box.addEventListener('click', e => {
    const s = e.target.closest('[data-sug]'); if (s) { ask(s.dataset.sug); return; }
    if (e.target.closest('[data-x="clear"]')) { const old = car.coach.slice(); car.coach = []; C.saveCareer(); paint(); toast(T('Chat cleared', 'المحادثة اتمسحت'), { undo: () => { car.coach = old; C.saveCareer(); paint(); } }); }
  });
  box.addEventListener('change', e => { if (e.target.dataset.x === 'data') { car.coachData = e.target.checked; C.saveCareer(); } });
  paint();
}
