// add.js — إضافة وظيفة: الصق الإعلان (بنقرا منه العنوان والشركة والمكان والمرتب واللينك والمتطلبات) أو املاها بإيدك.
import { html, render, icon, $, $$, modal, toast, raw } from '../ui.js';
import { T, stageLabel } from '../i18n.js';
import * as S from '../store.js';

// ---------- قراءة الإعلان الملصوق ----------
const SKILLS = ['JavaScript', 'TypeScript', 'React', 'React Native', 'Next.js', 'Vue', 'Nuxt', 'Angular', 'Svelte', 'Node.js', 'Express', 'NestJS', 'Python', 'Django', 'Flask', 'FastAPI',
  'Java', 'Spring', 'Kotlin', 'Swift', 'Flutter', 'Dart', 'C#', '.NET', 'C++', 'Go', 'Rust', 'PHP', 'Laravel', 'Ruby', 'Rails', 'SQL', 'MySQL', 'PostgreSQL', 'MongoDB', 'Redis', 'GraphQL',
  'REST', 'HTML', 'CSS', 'Sass', 'Tailwind', 'Redux', 'RxJS', 'Jest', 'Cypress', 'Playwright', 'Selenium', 'Git', 'Docker', 'Kubernetes', 'AWS', 'Azure', 'GCP', 'Linux', 'CI/CD',
  'Terraform', 'Figma', 'UX', 'UI', 'Odoo', 'SAP', 'Excel', 'Power BI', 'Tableau', 'Pandas', 'NumPy', 'Machine Learning', 'Data Analysis', 'Agile', 'Scrum', 'Jira', 'Testing', 'Microservices', 'English'];
const NOISE = /^(about the job|about us|job description|description|apply|easy apply|save|share|show more|show less|see more|report this job|promoted|actively recruiting|be an early applicant|\d+\+? applicants?|reposted.*|posted.*|over \d+ applicants|full[- ]?time|part[- ]?time|contract|internship|remote|hybrid|on[- ]?site|job type|عن الوظيفة|تفاصيل الوظيفة)$/i;
const LOC = /(cairo|giza|alexandria|egypt|smart village|new cairo|6th of october|riyadh|jeddah|dubai|abu dhabi|saudi|uae|qatar|doha|kuwait|amman|remote|hybrid|on-?site|london|berlin|new york|san francisco|\b[A-Z][a-z]+,\s?[A-Z]{2}\b|القاهرة|الجيزة|الإسكندرية|مصر|الرياض|جدة|دبي|عن بعد)/i;
const SAL = /((?:EGP|SAR|AED|USD|EUR|GBP|QAR|KWD|£|\$|€|جنيه|ريال|درهم)\s?[\d.,]+\s?[kK]?(?:\s?(?:-|–|to|إلى)\s?(?:EGP|SAR|AED|USD|EUR|£|\$|€)?\s?[\d.,]+\s?[kK]?)?(?:\s?(?:EGP|SAR|AED|جنيه|ريال))?(?:\s?(?:\/|per|a|an|في)\s?(?:year|yr|month|mo|hour|hr|الشهر|شهر|سنة))?|[\d.,]+\s?[kK]?\s?(?:-|–|to)\s?[\d.,]+\s?[kK]?\s?(?:EGP|SAR|AED|USD|جنيه|ريال)(?:\s?(?:\/|per|a)\s?(?:year|month|hour))?)/i;

export function parsePost(text) {
  const out = { detected: [] };
  const src = String(text || '').replace(/\r/g, '');
  const url = (src.match(/https?:\/\/[^\s)>\]]+/) || [])[0];
  if (url) { out.url = url.replace(/[.,;]+$/, ''); out.detected.push('url'); }
  const sal = src.match(SAL); if (sal) { out.salary = sal[0].trim().replace(/\s+/g, ' '); out.detected.push('salary'); }
  const low = src.toLowerCase();
  out.type = /\binternship\b|تدريب/.test(low) ? 'internship' : /\bpart[- ]?time\b|دوام جزئي/.test(low) ? 'part-time' : /\bcontract\b|\bcontractor\b|عقد/.test(low) ? 'contract' : /\bfreelance\b/.test(low) ? 'freelance' : /full[- ]?time|دوام كامل/.test(low) ? 'full-time' : '';
  if (out.type) out.detected.push('type');
  if (/linkedin\.com/.test(low)) out.source = 'LinkedIn'; else if (/indeed\./.test(low)) out.source = 'Indeed'; else if (/wuzzuf/.test(low)) out.source = 'Wuzzuf'; else if (/glassdoor/.test(low)) out.source = 'Glassdoor'; else if (/bayt\.com/.test(low)) out.source = 'Bayt';
  // السطور الأولى: العنوان ثم الشركة/المكان
  const lines = src.split('\n').map(l => l.replace(/\s+/g, ' ').trim()).filter(l => l && !/^https?:\/\//.test(l) && !NOISE.test(l) && l.length < 140);
  let i = 0;
  const looksTitle = l => !SAL.test(l) && !/[·•|]/.test(l) && l.split(' ').length <= 10 && !/^(we|our|you|join|the|in this|as a)\b/i.test(l);
  while (i < lines.length && !looksTitle(lines[i])) i++;
  if (i < lines.length) { out.title = lines[i].replace(/\s*\(.*?(m\/f|f\/m|all genders).*?\)\s*/i, '').trim(); out.detected.push('title'); }
  const rest = lines.slice(i + 1, i + 6);
  for (const l of rest) {
    // LinkedIn: «Company · Location (Hybrid) · 2 weeks ago · 40 applicants» — Wuzzuf: «Company - Cairo, Egypt»
    const parts = l.split(/\s+[·•|]\s+|\s+-\s+/).map(x => x.trim()).filter(Boolean);
    if (!out.company && parts.length >= 2 && !SAL.test(parts[0]) && !LOC.test(parts[0])) {
      out.company = parts[0]; out.detected.push('company');
      const loc = parts.slice(1).find(p => LOC.test(p) && !/ago|applicant|منذ/.test(p)); if (loc && !out.location) { out.location = loc; out.detected.push('location'); }
      continue;
    }
    if (!out.company && !LOC.test(l) && !SAL.test(l) && l.split(' ').length <= 6 && !/ago|applicant|rating|reviews|★/.test(l)) { out.company = l.replace(/\s+\d(\.\d)?\s*★?.*$/, '').trim(); out.detected.push('company'); continue; }
    if (!out.location && LOC.test(l) && l.split(' ').length <= 8 && !SAL.test(l)) { out.location = l.replace(/\s*·.*$/, '').trim(); out.detected.push('location'); }
  }
  // المتطلبات: مهارات معروفة موجودة في النص
  const reqs = SKILLS.filter(s => new RegExp('(^|[^a-z0-9+#.])' + s.toLowerCase().replace(/[.+#/]/g, '\\$&') + '($|[^a-z0-9+#])', 'i').test(src))
    .filter((s, _, arr) => !(s === 'React' && arr.includes('React Native') && !/react(?! native)/i.test(src)) && !(s === 'UI' && !/\bui\b/i.test(src)));
  if (reqs.length) { out.requirements = reqs.slice(0, 15); out.detected.push('requirements'); }
  const desc = src.trim(); if (desc.length > 80) out.description = desc.slice(0, 4000);
  return out;
}

// ---------- النافذة ----------
function formTpl(v, detected) {
  const companies = S.db.companies.map(c => c.name);
  const badge = k => detected && detected.includes(k) ? html`<span class="det" title="${T('Read from the post', 'اتقرا من الإعلان')}">${icon('check', 12)}${T('detected', 'اتقرا')}</span>` : '';
  return html`<form class="addf" novalidate>
    ${detected ? html`<p class="addf-note">${icon('spark', 16)}<span>${detected.length ? T('We filled what we could find — check it and save.', 'ملينا اللي لقيناه — راجعه واحفظ.') : T('We could not read details from this text — fill them in.', 'ماقدرناش نقرا تفاصيل من النص ده — املاها بإيدك.')}</span></p>` : ''}
    <div class="grid-2">
      <div class="field"><label for="af-title">${T('Job title', 'اسم الوظيفة')} *${badge('title')}</label><input class="input" dir="auto" id="af-title" name="title" required value="${v.title || ''}" autocomplete="off" placeholder="${T('e.g. Frontend Developer', 'مثلًا Frontend Developer')}"></div>
      <div class="field"><label for="af-company">${T('Company', 'الشركة')} *${badge('company')}</label><input class="input" dir="auto" id="af-company" name="company" required list="af-cos" value="${v.company || ''}" autocomplete="off"><datalist id="af-cos">${companies.map(c => html`<option value="${c}"></option>`)}</datalist></div>
      <div class="field"><label for="af-loc">${T('Location', 'المكان')}${badge('location')}</label><input class="input" dir="auto" id="af-loc" name="location" value="${v.location || ''}" placeholder="${T('City, remote or hybrid', 'المدينة، أو عن بعد')}"></div>
      <div class="field"><label for="af-sal">${T('Salary', 'المرتب')}${badge('salary')}</label><input class="input" dir="auto" id="af-sal" name="salary" value="${v.salary || ''}" placeholder="EGP 40,000"></div>
      <div class="field"><label for="af-url">${T('Link to the post', 'لينك الإعلان')}${badge('url')}</label><input class="input" dir="auto" id="af-url" name="url" type="url" value="${v.url || ''}" placeholder="https://"></div>
      <div class="field"><label for="af-type">${T('Type', 'النوع')}${badge('type')}</label><select class="select" id="af-type" name="type">
        ${[['full-time', T('Full-time', 'دوام كامل')], ['part-time', T('Part-time', 'دوام جزئي')], ['contract', T('Contract', 'عقد')], ['internship', T('Internship', 'تدريب')], ['freelance', T('Freelance', 'فري لانس')]].map(([k, l]) => html`<option value="${k}" ${(v.type || 'full-time') === k ? 'selected' : ''}>${l}</option>`)}</select></div>
      <div class="field"><label for="af-stage">${T('Stage', 'المرحلة')}</label><select class="select" id="af-stage" name="status">
        ${S.STAGES.map(s => html`<option value="${s}" ${(v.status || 'saved') === s ? 'selected' : ''}>${stageLabel(s)}</option>`)}</select></div>
      <div class="field"><label for="af-prio">${T('Priority', 'الأولوية')}</label><select class="select" id="af-prio" name="priority">
        ${[['high', T('High', 'عالية')], ['medium', T('Medium', 'متوسطة')], ['low', T('Low', 'قليلة')]].map(([k, l]) => html`<option value="${k}" ${(v.priority || 'medium') === k ? 'selected' : ''}>${l}</option>`)}</select></div>
    </div>
    ${v.requirements && v.requirements.length ? html`<div class="field"><span class="label">${T('Skills in the post', 'المهارات اللي في الإعلان')}${badge('requirements')}</span><div class="jtags">${v.requirements.map(r => html`<span class="tag">${r}</span>`)}</div></div>` : ''}
    <p class="addf-err small" role="alert" hidden></p>
    <div class="addf-actions"><button type="button" class="btn btn-ghost" data-cancel>${T('Cancel', 'إلغاء')}</button><button type="submit" class="btn btn-primary">${icon('plus', 16)}${T('Save job', 'احفظ الوظيفة')}</button></div>
  </form>`;
}

function pasteTpl(text) {
  return html`<div class="addp">
    <label class="label" for="ap-text">${T('Copy the whole job post from LinkedIn, Wuzzuf, Indeed or any site and paste it here.', 'انسخ إعلان الوظيفة كله من LinkedIn أو Wuzzuf أو Indeed أو أي موقع والصقه هنا.')}</label>
    <textarea class="textarea" dir="auto" id="ap-text" rows="9" placeholder="${T('Paste the job post…', 'الصق الإعلان…')}" autofocus>${text || ''}</textarea>
    <div class="addf-actions"><button type="button" class="btn btn-ghost" data-mode="manual">${T('Fill manually instead', 'هملاها بإيدي')}</button>
      <button type="button" class="btn btn-primary" data-read>${icon('spark', 16)}${T('Read the post', 'اقرا الإعلان')}</button></div></div>`;
}

function askDemo() {
  return new Promise(res => {
    let done = false;
    const m = modal({ title: T('Start with your own jobs?', 'تبدأ بوظايفك إنت؟'), onClose: () => { if (!done) res(null); },
      body: html`<p class="muted">${T('You are looking at sample jobs. Remove them and keep only yours, or keep them for now.', 'إنت شايف وظايف تجريبية. تشيلها وتخلي وظايفك بس، ولا تسيبها دلوقتي؟')}</p>
        <div class="addf-actions"><button type="button" class="btn" data-keep>${T('Keep the sample', 'سيب التجريبي')}</button>
        <button type="button" class="btn btn-primary" data-fresh autofocus>${T('Start fresh', 'ابدأ على نضيف')}</button></div>` });
    m.el.classList.add('confirm');
    $('[data-keep]', m.el).onclick = () => { done = true; res(true); m.close(); };
    $('[data-fresh]', m.el).onclick = () => { done = true; res(false); m.close(); };
  });
}

export function addJob(prefill = {}) {
  const pre = { ...prefill }; const startMode = pre.mode || (pre.title ? 'manual' : 'paste'); delete pre.mode;
  const m = modal({ title: T('Add a job', 'ضيف وظيفة'), wide: true });
  m.el.classList.add('add-job');
  let values = pre, detected = null, mode = startMode, pasted = '';
  m.head.insertAdjacentHTML('afterend', '<div class="jseg add-seg" role="tablist"></div>');
  const jseg = $('.add-seg', m.el);
  function paint() {
    render(jseg, html`<button type="button" role="tab" data-mode="paste" aria-selected="${mode === 'paste'}">${icon('clipboard', 15)}${T('Paste the post', 'الصق الإعلان')}</button>
      <button type="button" role="tab" data-mode="manual" aria-selected="${mode === 'manual'}">${icon('edit', 15)}${T('Fill manually', 'املا بإيدك')}</button>`);
    render(m.body, mode === 'paste' ? pasteTpl(pasted) : formTpl(values, detected));
    const f = mode === 'paste' ? $('#ap-text', m.body) : ($('#af-title', m.body).value ? $('#af-company', m.body).value ? $('#af-loc', m.body) : $('#af-company', m.body) : $('#af-title', m.body));
    f && f.focus();
  }
  function collect() { const f = $('form', m.body); if (!f) return values; const o = { ...values }; new FormData(f).forEach((v, k) => { o[k] = String(v).trim(); }); return o; }
  m.el.addEventListener('click', async e => {
    const md = e.target.closest('[data-mode]');
    if (md) { if (mode === 'manual') values = collect(); else pasted = ($('#ap-text', m.body) || {}).value || pasted; mode = md.dataset.mode; paint(); return; }
    if (e.target.closest('[data-read]')) {
      pasted = $('#ap-text', m.body).value;
      if (pasted.trim().length < 10) { toast(T('Paste the job post first', 'الصق الإعلان الأول')); return; }
      const p = parsePost(pasted); detected = p.detected; delete p.detected;
      values = { ...values, ...Object.fromEntries(Object.entries(p).filter(([, v]) => v)) }; mode = 'manual'; paint(); return;
    }
    if (e.target.closest('[data-cancel]')) m.close();
  });
  m.el.addEventListener('submit', async e => {
    e.preventDefault();
    const v = collect();
    const err = $('.addf-err', m.body);
    if (!v.title || !v.company) { err.hidden = false; err.textContent = T('Add the job title and the company.', 'اكتب اسم الوظيفة والشركة.'); ($(!v.title ? '#af-title' : '#af-company', m.body)).focus(); return; }
    if (S.demo()) { const keep = await askDemo(); if (keep === null) return; S.adoptDemo(keep); }
    const fields = { title: v.title, company: v.company, location: v.location || '', salary: v.salary || '', url: v.url || '', type: v.type || 'full-time', status: v.status || 'saved', priority: v.priority || 'medium' };
    if (values.requirements) fields.requirements = values.requirements;
    if (values.description) fields.description = values.description;
    if (values.source) fields.source = values.source;
    const j = S.addJob(fields);
    m.close();
    toast(T('Added ', 'اتضافت ') + j.title, { undo: () => window.JHApp && window.JHApp.openJob(j.id) });
    const btn = document.querySelector('.toasts .toast:last-child .toast-undo'); if (btn) btn.textContent = T('Open', 'افتح');
  });
  paint();
  return m;
}
