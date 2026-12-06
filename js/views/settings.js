// settings.js — صفحة الإعدادات كاملة. كل تغيير بيتحفظ فورًا في نفس مفاتيح النسخة القديمة.
import * as store from '../store.js';
import { T, isAr, setLang, num, plural } from '../i18n.js';
import { html, raw, render, icon, $, $$, toast, modal, confirmBox, download } from '../ui.js';

export const VERSION = '2.0';
export const TPL_FOLLOW = 'Subject: Following up on my application — {role}\n\nHi {contact},\n\nI applied for the {role} position at {company} on {date} and wanted to follow up on my application. I am still very interested in the role and would be glad to share any additional information.\n\nThank you for your time.\n\nBest regards,\n{me}';
export const TPL_THANKS = 'Subject: Thank you — {role} interview\n\nHi {contact},\n\nThank you for taking the time to speak with me about the {role} position at {company}. I enjoyed our conversation and I am excited about the opportunity.\n\nPlease let me know if you need anything else from me.\n\nBest regards,\n{me}';
export const SKILL_SUGGEST = ['JavaScript', 'TypeScript', 'React', 'Vue', 'Angular', 'Node.js', 'Python', 'Django', 'SQL', 'PostgreSQL', 'Git', 'Docker', 'AWS', 'Figma', 'Excel', 'Power BI', 'Odoo', 'Communication', 'English'];

export const skillsOf = () => String(store.pref('mySkills', '') || '').split(/[,\n]/).map(s => s.trim()).filter(Boolean);
export function setSkills(list) { const seen = new Set(); store.setPref('mySkills', list.filter(s => { const k = s.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; }).join(', ')); }

// ---------- chips input (المهارات) — بيتستخدم كمان في onboard ----------
export function chipsField(host, { id = 'skills', onChange } = {}) {
  const draw = () => {
    const list = skillsOf(), lower = list.map(s => s.toLowerCase());
    render(host, html`<div class="chips" data-chips>
        ${list.map((s, i) => html`<span class="chip">${s}<button type="button" data-rm="${i}" aria-label="${T('Remove', 'شيل')} ${s}">${icon('close', 12)}</button></span>`)}
        <input class="chips-input" id="${id}" data-chip-in placeholder="${list.length ? T('Add a skill', 'ضيف مهارة') : T('Type a skill and press Enter', 'اكتب مهارة واضغط Enter')}" autocomplete="off" enterkeyhint="done">
      </div>
      <div class="chip-suggest">${SKILL_SUGGEST.filter(s => !lower.includes(s.toLowerCase())).slice(0, 10).map(s => html`<button type="button" class="chip chip-add" data-sug="${s}">${icon('plus', 12)}${s}</button>`)}</div>`);
  };
  const add = v => { v = String(v || '').replace(/[,،]+$/, '').trim(); if (!v) return; setSkills(skillsOf().concat(v)); draw(); $('[data-chip-in]', host).focus(); onChange && onChange(); };
  host.addEventListener('keydown', e => {
    if (!e.target.matches('[data-chip-in]')) return;
    if (e.key === 'Enter' || e.key === ',' || e.key === '،') { e.preventDefault(); add(e.target.value); }
    if (e.key === 'Backspace' && !e.target.value) { const l = skillsOf(); if (l.length) { l.pop(); setSkills(l); draw(); $('[data-chip-in]', host).focus(); onChange && onChange(); } }
  });
  host.addEventListener('focusout', e => { if (e.target.matches('[data-chip-in]') && e.target.value.trim()) add(e.target.value); });
  host.addEventListener('paste', e => {
    if (!e.target.matches('[data-chip-in]')) return; const t = (e.clipboardData || window.clipboardData).getData('text');
    if (/[,\n،]/.test(t)) { e.preventDefault(); setSkills(skillsOf().concat(t.split(/[,\n،]/).map(s => s.trim()).filter(Boolean))); draw(); onChange && onChange(); }
  });
  host.addEventListener('click', e => {
    const r = e.target.closest('[data-rm]'); if (r) { const l = skillsOf(); l.splice(+r.dataset.rm, 1); setSkills(l); draw(); $('[data-chip-in]', host).focus(); onChange && onChange(); }
    const s = e.target.closest('[data-sug]'); if (s) add(s.dataset.sug);
    if (e.target.matches('[data-chips]')) $('[data-chip-in]', host).focus();
  });
  draw();
}

// ---------- CSV ----------
const CSV_COLS = ['title', 'company', 'location', 'status', 'url', 'salary', 'dateApplied', 'notes'];
export function toCsv(jobs) {
  const cell = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v)) v = "'" + v; return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  return '﻿' + [CSV_COLS.concat('priority', 'source', 'interviewAt', 'deadline').join(',')].concat(jobs.map(j => CSV_COLS.concat('priority', 'source', 'interviewAt', 'deadline').map(k => cell(j[k])).join(','))).join('\r\n');
}
export function parseCsv(text) {
  text = String(text).replace(/^﻿/, '');
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; continue; }
    if (c === '"') q = true; else if (c === ',' || c === ';' || c === '\t') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  const clean = rows.filter(r => r.some(x => String(x).trim()));
  if (clean.length < 2) return { jobs: [], skipped: 0, cols: [] };
  const alias = { title: ['title', 'job', 'position', 'role', 'job title', 'الوظيفة', 'المسمى'], company: ['company', 'employer', 'الشركة'], location: ['location', 'city', 'المكان', 'المدينة'],
    status: ['status', 'stage', 'الحالة', 'المرحلة'], url: ['url', 'link', 'job url', 'اللينك', 'الرابط'], salary: ['salary', 'pay', 'الراتب', 'المرتب'], dateApplied: ['dateapplied', 'date applied', 'applied', 'date', 'تاريخ التقديم'], notes: ['notes', 'note', 'ملاحظات'] };
  const head = clean[0].map(h => String(h).trim().toLowerCase().replace(/^'/, ''));
  const idx = {}; Object.entries(alias).forEach(([k, names]) => { const i = head.findIndex(h => names.includes(h)); if (i >= 0) idx[k] = i; });
  const stageMap = { saved: 'saved', wishlist: 'saved', applied: 'applied', interview: 'interview', interviewing: 'interview', offer: 'offer', rejected: 'rejected', 'محفوظة': 'saved', 'اتقدمت': 'applied', 'اتقدّمت': 'applied', 'مقابلة': 'interview', 'عرض': 'offer', 'مرفوضة': 'rejected' };
  let skipped = 0; const jobs = [];
  clean.slice(1).forEach(r => {
    const g = k => idx[k] != null ? String(r[idx[k]] ?? '').trim().replace(/^'(?=[=+\-@])/, '') : '';
    const j = { title: g('title'), company: g('company'), location: g('location'), url: g('url'), salary: g('salary'), notes: g('notes') };
    if (!j.title && !j.company) { skipped++; return; }
    j.title = j.title || T('Untitled job', 'وظيفة من غير اسم');
    j.status = stageMap[g('status').toLowerCase()] || 'saved';
    const d = g('dateApplied'); const p = store.parse(d); if (p) j.dateApplied = store.iso(p);
    if (j.url && !/^https?:\/\//i.test(j.url)) j.url = /\./.test(j.url) ? 'https://' + j.url : '';
    jobs.push(j);
  });
  return { jobs, skipped, cols: Object.keys(idx) };
}

// ---------- الصفحة ----------
const SECTIONS = () => [
  ['account', T('Account & sync', 'الحساب والمزامنة'), 'globe'], ['profile', T('Profile', 'بياناتك'), 'people'], ['habits', T('Job search habits', 'طريقة البحث'), 'target'], ['messages', T('Messages', 'الرسايل'), 'mail'],
  ['appearance', T('Appearance', 'الشكل واللغة'), 'sun'], ['data', T('Your data', 'بياناتك والنسخ الاحتياطي'), 'download'], ['about', T('About', 'عن التطبيق'), 'flag'],
];

export function mount(host) {
  // عنصر جديد في كل مرة: المستمعين على #main كانوا بيتكرروا مع كل رجوع للشاشة
  const el = host.appendChild(document.createElement('div'));
  const p = k => store.pref(k, '');
  const goal = +store.pref('weeklyGoal', 0) || 0, fd = store.kit('followDays', 7), ws = store.pref('weekStart', 'sat'), gd = +store.pref('ghostDays', 21) || 21;
  const theme = store.pref('v2theme', 'system');
  render(el, html`<div class="st-wrap">
    <nav class="st-nav" aria-label="${T('Settings sections', 'أقسام الإعدادات')}">${SECTIONS().map(([id, label, ic]) => html`<a href="#st-${id}" data-sec="${id}">${icon(ic, 16)}<span>${label}</span></a>`)}</nav>
    <div class="st-body">
      <section class="st-sec card" id="st-account" aria-labelledby="h-account"><h2 id="h-account">${T('Account & sync', 'الحساب والمزامنة')}</h2>
        <div data-account-settings></div>
      </section>

      <section class="st-sec card" id="st-profile" aria-labelledby="h-profile"><h2 id="h-profile">${T('Profile', 'بياناتك')}</h2>
        <p class="muted small">${T('Used in your emails and to match jobs to your skills.', 'بتتستخدم في الرسايل وفي مطابقة الوظايف لمهاراتك.')} <a href="#/profile">${T('Full profile, photo & skill ratings', 'ملفك كامل والصورة وتقييم المهارات')}</a></p>
        <div class="grid-2">
          <div class="field"><label for="s-name">${T('Your name', 'اسمك')}</label><input class="input" id="s-name" data-pref="myName" value="${p('myName')}" autocomplete="name"></div>
          <div class="field"><label for="s-role">${T('Role you are looking for', 'الوظيفة اللي بتدوّر عليها')}</label><input class="input" id="s-role" data-pref="targetRole" value="${p('targetRole')}" placeholder="${T('Frontend developer', 'مطوّر فرونت إند')}"></div>
          <div class="field"><label for="s-city">${T('City', 'المدينة')}</label><input class="input" id="s-city" data-pref="searchLocation" value="${p('searchLocation')}" placeholder="${T('Cairo', 'القاهرة')}"></div>
        </div>
        <div class="field"><label for="skills">${T('Your skills', 'مهاراتك')}</label><div data-skills></div>
          <p class="hint">${T('Each job shows how many of its requirements you already have.', 'كل وظيفة هتوريك كام متطلب عندك منها.')}</p></div>
      </section>

      <section class="st-sec card" id="st-habits" aria-labelledby="h-habits"><h2 id="h-habits">${T('Job search habits', 'طريقة البحث')}</h2>
        <div class="st-row"><div><label for="s-fd" class="st-l">${T('Remind me to follow up after', 'فكّرني أتابع بعد')}</label><p class="hint">${T('Counted from the day you applied or last followed up.', 'من يوم التقديم أو آخر متابعة.')}</p></div>
          <select class="select st-ctl" id="s-fd" data-kit="followDays">${[[0, T('Off', 'مقفول')], [3], [5], [7], [10], [14]].map(([v, l]) => html`<option value="${v}" ${+fd === v ? raw('selected') : ''}>${l || plural(v, ['day', 'days'], ['يوم', 'يومين', 'أيام', 'يوم'])}</option>`)}</select></div>
        <div class="st-row"><div><label for="s-goal" class="st-l">${T('Weekly goal', 'هدف الأسبوع')}</label><p class="hint">${T('Applications you want to send each week. 0 hides the goal.', 'عدد التقديمات اللي عاوز تبعتها كل أسبوع. صفر يخفي الهدف.')}</p></div>
          <input class="input st-ctl st-num" id="s-goal" type="number" min="0" max="100" inputmode="numeric" data-pref-num="weeklyGoal" value="${goal}"></div>
        <div class="st-row"><div><label for="s-ws" class="st-l">${T('Week starts on', 'الأسبوع بيبدأ يوم')}</label></div>
          <select class="select st-ctl" id="s-ws" data-pref="weekStart">${[['sat', T('Saturday', 'السبت')], ['sun', T('Sunday', 'الحد')], ['mon', T('Monday', 'الاتنين')]].map(([v, l]) => html`<option value="${v}" ${ws === v ? raw('selected') : ''}>${l}</option>`)}</select></div>
        <div class="st-row"><div><label for="s-gd" class="st-l">${T('Call it “no reply” after', 'اعتبر «محدش رد» بعد')}</label><p class="hint">${T('Applications with no change for this long show up in Insights.', 'التقديمات اللي مفيش فيها جديد المدة دي بتظهر في التحليلات.')}</p></div>
          <select class="select st-ctl" id="s-gd" data-pref-num="ghostDays">${[14, 21, 30, 45].map(v => html`<option value="${v}" ${gd === v ? raw('selected') : ''}>${plural(v, ['day', 'days'], ['يوم', 'يومين', 'أيام', 'يوم'])}</option>`)}</select></div>
      </section>

      <section class="st-sec card" id="st-messages" aria-labelledby="h-msg"><h2 id="h-msg">${T('Messages', 'الرسايل')}</h2>
        <p class="muted small">${T('Ready-to-send emails from each job. The first line starting with “Subject:” becomes the subject.', 'رسايل جاهزة من كل وظيفة. أول سطر بيبدأ بـ «Subject:» هو عنوان الإيميل.')}</p>
        <p class="st-vars">${['{company}', '{role}', '{date}', '{contact}', '{me}'].map(v => html`<code>${v}</code>`)}</p>
        <div class="field"><label for="s-tf">${T('Follow-up', 'رسالة المتابعة')}</label><textarea class="textarea st-tpl" id="s-tf" dir="auto" data-pref="tplFollow" rows="8">${p('tplFollow') || TPL_FOLLOW}</textarea></div>
        <div class="field"><label for="s-tt">${T('Thank you after an interview', 'رسالة الشكر بعد المقابلة')}</label><textarea class="textarea st-tpl" id="s-tt" dir="auto" data-pref="tplThanks" rows="8">${p('tplThanks') || TPL_THANKS}</textarea></div>
        <button type="button" class="btn btn-sm" data-reset-tpl>${icon('undo', 14)}${T('Restore the original text', 'رجّع النص الأصلي')}</button>
      </section>

      <section class="st-sec card" id="st-appearance" aria-labelledby="h-app"><h2 id="h-app">${T('Appearance', 'الشكل واللغة')}</h2>
        <div class="st-row"><div><span class="st-l" id="l-lang">${T('Language', 'اللغة')}</span></div>
          <div class="seg" role="radiogroup" aria-labelledby="l-lang">
            <button type="button" role="radio" aria-checked="${isAr()}" data-lang="ar" lang="ar">العربية</button>
            <button type="button" role="radio" aria-checked="${!isAr()}" data-lang="en" lang="en">English</button></div></div>
        <div class="st-row"><div><span class="st-l" id="l-theme">${T('Theme', 'الألوان')}</span></div>
          <div class="seg" role="radiogroup" aria-labelledby="l-theme">${[['system', T('Automatic', 'تلقائي')], ['light', T('Light', 'فاتح')], ['dark', T('Dark', 'غامق')]].map(([v, l]) => html`<button type="button" role="radio" aria-checked="${theme === v}" data-theme-set="${v}">${l}</button>`)}</div></div>
        <div data-parity-appearance></div>
      </section>

      <section class="st-sec card" id="st-data" aria-labelledby="h-data"><h2 id="h-data">${T('Your data', 'بياناتك والنسخ الاحتياطي')}</h2>
        <p class="st-note">${icon('pin', 16)}<span>${T('Everything is saved in this browser on this device only. Download a backup now and then, and use it to move to another device.', 'كل حاجة محفوظة في المتصفح ده على الجهاز ده بس. نزّل نسخة احتياطية كل فترة، وبيها تنقل بياناتك لجهاز تاني.')}</span></p>
        <p class="small muted" data-summary></p>
        <div class="st-actions">
          <button type="button" class="btn" data-export>${icon('download', 16)}${T('Download backup', 'نزّل نسخة احتياطية')}</button>
          <label class="btn" for="s-import">${icon('upload', 16)}${T('Restore a backup', 'رجّع نسخة احتياطية')}</label><input type="file" id="s-import" accept=".json,application/json" hidden data-import>
          <button type="button" class="btn" data-csv>${icon('download', 16)}${T('Export jobs to CSV', 'صدّر الوظايف CSV')}</button>
          <label class="btn" for="s-csv">${icon('upload', 16)}${T('Import jobs from CSV', 'استورد وظايف من CSV')}</label><input type="file" id="s-csv" accept=".csv,text/csv,text/plain" hidden data-csv-in>
        </div>
        <div class="st-danger"><div><strong>${T('Delete everything', 'امسح كل حاجة')}</strong><p class="hint">${T('Jobs, companies, people and settings on this device. This cannot be undone.', 'الوظايف والشركات والناس والإعدادات على الجهاز ده. مفيش رجوع.')}</p></div>
          <button type="button" class="btn btn-danger-ghost" data-wipe>${icon('trash', 16)}${T('Delete all data', 'امسح كل البيانات')}</button></div>
      </section>

      <section class="st-sec card" id="st-about" aria-labelledby="h-about"><h2 id="h-about">${T('About', 'عن التطبيق')}</h2>
        <p class="muted small">Job Hunter <span class="num" data-version>${VERSION}</span> · ${T('Works offline · Account optional', 'بيشتغل من غير نت · الحساب اختياري')}</p>
        <h3 class="st-h3">${T('Keyboard shortcuts', 'اختصارات الكيبورد')}</h3>
        <dl class="kbd-list">${shortcutList().map(([k, d]) => html`<div><dt>${k.split(' ').map(x => html`<kbd>${x}</kbd>`)}</dt><dd>${d}</dd></div>`)}</dl>
      </section>
    </div></div>`);

  let offAcc = null;
  import('./account.js').then(m => { const b = $('[data-account-settings]', el); if (b) offAcc = m.mountSettings(b); }).catch(e => console.error(e));
  chipsField($('[data-skills]', el));
  let offPa = null;
  import('../parity/appearance.js').then(m => { const b = $('[data-parity-appearance]', el); if (b) offPa = m.mountAppearanceSettings(b); }).catch(e => console.error(e));
  const summary = () => { const s = $('[data-summary]', el); if (!s) return; s.textContent = store.demo() ? T('You are looking at sample data — it is not saved.', 'إنت بتتفرج على بيانات تجريبية — مش بتتحفظ.')
    : T(`${store.db.jobs.length} jobs · ${store.db.companies.length} companies saved.`, `${plural(store.db.jobs.length, ['', ''], ['وظيفة واحدة', 'وظيفتين', 'وظايف', 'وظيفة'])} و${plural(store.db.companies.length, ['', ''], ['شركة واحدة', 'شركتين', 'شركات', 'شركة'])} محفوظين.`); };
  summary();

  let savedT;
  const saved = () => { clearTimeout(savedT); savedT = setTimeout(() => toast(T('Saved', 'اتحفظ'), { ms: 1600 }), 400); };
  el.addEventListener('input', e => {
    const t = e.target;
    if (t.dataset.pref) { store.setPref(t.dataset.pref, t.value); saved(); }
    if (t.dataset.prefNum) { const v = Math.max(0, Math.min(+t.max || 999, Math.floor(+t.value || 0))); store.setPref(t.dataset.prefNum, v); saved(); }
  });
  el.addEventListener('change', e => {
    const t = e.target;
    if (t.dataset.kit) { store.setKit(t.dataset.kit, +t.value); saved(); }
    if (t.matches('select[data-pref]')) { store.setPref(t.dataset.pref, t.value); saved(); }
    if (t.matches('select[data-pref-num]')) { store.setPref(t.dataset.prefNum, +t.value); saved(); }
    if (t.matches('[data-import]') && t.files[0]) { importBackup(t.files[0]); t.value = ''; }
    if (t.matches('[data-csv-in]') && t.files[0]) { importCsv(t.files[0]); t.value = ''; }
  });
  el.addEventListener('click', async e => {
    const lg = e.target.closest('[data-lang]');
    if (lg && lg.getAttribute('aria-checked') !== 'true') { setLang(lg.dataset.lang); location.reload(); return; }
    const th = e.target.closest('[data-theme-set]');
    if (th) { store.setPref('v2theme', th.dataset.themeSet); $$('[data-theme-set]', el).forEach(b => b.setAttribute('aria-checked', String(b === th))); return; }
    if (e.target.closest('[data-reset-tpl]')) {
      store.setPref('tplFollow', TPL_FOLLOW); store.setPref('tplThanks', TPL_THANKS);
      $('#s-tf', el).value = TPL_FOLLOW; $('#s-tt', el).value = TPL_THANKS; toast(T('Templates restored', 'رجعت الرسايل الأصلية')); return;
    }
    if (e.target.closest('[data-export]')) { download('job-hunter-backup-' + store.today() + '.json', store.exportAll(), 'application/json'); toast(T('Backup downloaded', 'النسخة الاحتياطية اتنزّلت')); return; }
    if (e.target.closest('[data-csv]')) { download('job-hunter-jobs-' + store.today() + '.csv', toCsv(store.db.jobs), 'text/csv;charset=utf-8'); return; }
    if (e.target.closest('[data-wipe]')) wipeAll();
    const sec = e.target.closest('[data-sec]');
    if (sec) { e.preventDefault(); const s = $('#st-' + sec.dataset.sec, el); s.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); s.setAttribute('tabindex', '-1'); s.focus({ preventScroll: true }); }
  });

  // تمييز القسم الظاهر في القايمة الجانبية
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => {
    es.forEach(x => { if (x.isIntersecting) $$('[data-sec]', el).forEach(a => a.toggleAttribute('aria-current', a.dataset.sec === x.target.id.slice(3))); });
  }, { rootMargin: '-30% 0px -60% 0px' }) : null;
  io && $$('.st-sec', el).forEach(s => io.observe(s));
  const off = store.on('change', summary);
  return () => { off(); io && io.disconnect(); offAcc && offAcc(); offPa && offPa(); };
}

export function shortcutList() {
  return [['Ctrl K', T('Search or run a command', 'دوّر أو نفّذ أمر')], ['/', T('Search', 'بحث')], ['N', T('Add a job', 'ضيف وظيفة')],
    ['G H', T('Go to Today', 'روح للنهارده')], ['G J', T('Go to Jobs', 'روح للوظايف')], ['G C', T('Go to Calendar', 'روح للتقويم')],
    ['G P', T('Go to Companies & people', 'روح للشركات والناس')], ['G I', T('Go to Insights', 'روح للتحليلات')], ['G S', T('Go to Settings', 'روح للإعدادات')], ['?', T('Show shortcuts', 'اعرض الاختصارات')]];
}

async function importBackup(file) {
  let text; try { text = await file.text(); } catch (_) { return; }
  let o; try { o = JSON.parse(text); } catch (_) { toast(T('This file is not a Job Hunter backup.', 'الملف ده مش نسخة احتياطية من Job Hunter.'), { kind: 'err' }); return; }
  const d = o && (o.data || o);
  if (!d || !Array.isArray(d.jobs)) { toast(T('This file is not a Job Hunter backup.', 'الملف ده مش نسخة احتياطية من Job Hunter.'), { kind: 'err' }); return; }
  const when = o.at ? new Date(o.at).toLocaleDateString(isAr() ? 'ar-EG' : 'en-GB') : '';
  const ok = await confirmBox(T(`Replace your current data with this backup (${d.jobs.length} jobs${when ? ', ' + when : ''})?`, `تستبدل بياناتك الحالية بالنسخة دي (${num(d.jobs.length)} وظيفة${when ? '، ' + when : ''})؟`), { ok: T('Restore', 'رجّعها') });
  if (!ok) return;
  try { store.importAll(text); toast(T('Backup restored', 'النسخة اترجعت')); } catch (_) { toast(T('Could not read this backup.', 'مقدرتش أقرا النسخة دي.'), { kind: 'err' }); }
}

async function importCsv(file) {
  const res = parseCsv(await file.text());
  if (!res.jobs.length) { toast(T('No jobs found. The first row must have column names like title, company, status.', 'مالقيتش وظايف. أول صف لازم يكون أسماء الأعمدة زي title وcompany وstatus.'), { kind: 'err', ms: 6000 }); return; }
  const have = new Set(store.db.jobs.map(j => (j.title + '|' + j.company).toLowerCase()));
  const fresh = res.jobs.filter(j => !have.has((j.title + '|' + j.company).toLowerCase())), dups = res.jobs.length - fresh.length;
  const m = modal({ title: T('Import jobs', 'استيراد وظايف'), wide: true, body: html`
    <p class="muted small" data-csv-sum>${T(`${fresh.length} new jobs`, `${plural(fresh.length, ['', ''], ['وظيفة جديدة', 'وظيفتين جداد', 'وظايف جديدة', 'وظيفة جديدة'])}`)}${dups ? T(` · ${dups} already in your list (skipped)`, ` · ${num(dups)} موجودين عندك (هيتشالوا)`) : ''}${res.skipped ? T(` · ${res.skipped} empty rows`, ` · ${num(res.skipped)} صفوف فاضية`) : ''}</p>
    <div class="csv-prev"><table><thead><tr><th>${T('Job', 'الوظيفة')}</th><th>${T('Company', 'الشركة')}</th><th>${T('Stage', 'المرحلة')}</th><th>${T('Applied', 'التقديم')}</th></tr></thead>
      <tbody>${fresh.slice(0, 50).map(j => html`<tr><td>${j.title}</td><td>${j.company}</td><td><span class="pill st-${j.status}">${stageName(j.status)}</span></td><td class="num">${j.dateApplied || ''}</td></tr>`)}</tbody></table></div>
    ${fresh.length > 50 ? html`<p class="small faint">${T('Showing the first 50.', 'معروض أول 50 بس.')}</p>` : ''}
    <div class="form-actions"><button type="button" class="btn" data-cancel>${T('Cancel', 'إلغاء')}</button>
      <button type="button" class="btn btn-primary" data-go ${fresh.length ? '' : raw('disabled')}>${T(`Import ${fresh.length} jobs`, `استورد ${num(fresh.length)}`)}</button></div>` });
  $('[data-cancel]', m.el).onclick = () => m.close();
  $('[data-go]', m.el).onclick = () => { fresh.slice().reverse().forEach(j => store.addJob(j)); m.close(); toast(T(`${fresh.length} jobs imported`, `اتستورد ${num(fresh.length)}`)); };
}
function stageName(s) { return ({ saved: T('Saved', 'محفوظة'), applied: T('Applied', 'اتقدّمت'), interview: T('Interview', 'مقابلة'), offer: T('Offer', 'عرض'), rejected: T('Rejected', 'مرفوضة') })[s] || s; }

async function wipeAll() {
  const word = T('DELETE', 'امسح');
  const m = modal({ title: T('Delete all data?', 'تمسح كل البيانات؟'), body: html`
    <p>${T('This removes every job, company, person and setting saved on this device. Download a backup first if you might need them.', 'ده هيمسح كل الوظايف والشركات والناس والإعدادات اللي على الجهاز ده. نزّل نسخة احتياطية الأول لو ممكن تحتاجها.')}</p>
    <div class="field" style="margin-top:14px"><label for="wipe-in">${T(`Type “${word}” to confirm`, `اكتب «${word}» للتأكيد`)}</label><input class="input" id="wipe-in" autocomplete="off" autofocus></div>
    <div class="form-actions"><button type="button" class="btn" data-cancel>${T('Cancel', 'إلغاء')}</button><button type="button" class="btn btn-danger" data-go disabled>${T('Delete everything', 'امسح كل حاجة')}</button></div>` });
  const inp = $('#wipe-in', m.el), go = $('[data-go]', m.el);
  inp.oninput = () => { go.disabled = inp.value.trim() !== word; };
  $('[data-cancel]', m.el).onclick = () => m.close();
  go.onclick = () => {
    const keep = store.kit('uiLang', null);
    Object.keys(localStorage).filter(k => k.startsWith('job-hunter:') || k === 'kit:job-hunter').forEach(k => localStorage.removeItem(k));
    if (keep) localStorage.setItem('kit:job-hunter', JSON.stringify({ uiLang: keep }));
    // importAll بيصفّر البيانات اللي في الذاكرة كمان — وإلا الحفظ عند إعادة التحميل كان بيرجّعها تاني
    store.importAll(JSON.stringify({ data: { jobs: [], internships: [], companies: [], tasks: [] }, prefs: { v2onboarded: true, onboarded: true, samplesOff: true }, events: [] }));
    m.close(); location.hash = '#/home'; location.reload();
  };
}
