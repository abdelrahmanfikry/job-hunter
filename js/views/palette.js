// palette.js — البحث السريع (Ctrl/⌘K) + اختصارات الكيبورد العامة.
import * as store from '../store.js';
import { T, isAr, setLang, stageLabel } from '../i18n.js';
import { html, render, icon, $, $$, toast, download, modal, logo, stageDot, topLayer } from '../ui.js';
import { ROADMAPS } from '../learn/roadmaps.js';
import { people } from './companies.js';
import { shortcutList } from './settings.js';

const RECENT = 'v2recent';
const app = () => window.JHApp || {};

// تطابق تقريبي: كل حرف من البحث لازم يظهر بالترتيب. أعلى درجة للبداية والكلمات المتتالية.
function fold(s) { return String(s || '').toLowerCase().normalize('NFKD').replace(/[ً-ٰٟ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه'); }
export function score(q, text) {
  q = fold(q).replace(/\s+/g, ''); const t = fold(text); if (!q) return 1;
  const i0 = t.indexOf(q); if (i0 >= 0) return 1000 - i0 + (i0 === 0 || /\s/.test(t[i0 - 1]) ? 200 : 0);
  let ti = 0, s = 0, run = 0, first = -1;
  for (const c of q) { const k = t.indexOf(c, ti); if (k < 0) return 0; if (first < 0) first = k; run = k === ti ? run + 1 : 0; s += 1 + run * 2 + (k === 0 || /\s/.test(t[k - 1]) ? 5 : 0); ti = k + 1; }
  return s - first * 0.1;
}
function marks(q, text) {
  text = String(text || ''); const nq = fold(q).trim(); if (!nq) return html`${text}`;
  const t = fold(text); const i = t.indexOf(nq.replace(/\s+/g, ' '));
  if (i >= 0 && t.length === text.length) return html`${text.slice(0, i)}<mark>${text.slice(i, i + nq.length)}</mark>${text.slice(i + nq.length)}`;
  return html`${text}`;
}

const PAGES = () => [
  { id: 'p:home', kind: 'page', title: T('Today', 'النهارده'), icon: 'home', go: 'home', keys: 'today home dashboard الرئيسية' },
  { id: 'p:jobs', kind: 'page', title: T('Jobs', 'الوظايف'), icon: 'jobs', go: 'jobs', keys: 'jobs board pipeline' },
  { id: 'p:calendar', kind: 'page', title: T('Calendar', 'التقويم'), icon: 'calendar', go: 'calendar', keys: 'calendar interviews مقابلات' },
  { id: 'p:companies', kind: 'page', title: T('Companies & people', 'الشركات والناس'), icon: 'building', go: 'companies', keys: 'companies people contacts ناس' },
  { id: 'p:review', kind: 'page', title: T('Weekly review', 'مراجعة الأسبوع'), icon: 'review', go: 'review', keys: 'review week weekly مراجعة الأسبوع' },
  { id: 'p:learn', kind: 'page', title: T('Learn', 'التعلّم'), icon: 'book', go: 'learn', keys: 'learn study track مذاكرة تعلم تراك' },
  { id: 'p:insights', kind: 'page', title: T('Insights', 'التحليلات'), icon: 'chart', go: 'insights', keys: 'insights analytics stats احصائيات' },
  { id: 'p:tasks', kind: 'page', title: T('Tasks', 'المهام'), icon: 'check', go: 'tasks', keys: 'tasks todo to-do مهام مهمة' },
  { id: 'p:profile', kind: 'page', title: T('Profile', 'ملفك'), icon: 'people', go: 'profile', keys: 'profile me photo skills assessment ملفي بياناتي صورة تقييم مهارات' },
  { id: 'p:growth', kind: 'page', title: T('Goals & certificates', 'الأهداف والشهادات'), icon: 'target', go: 'growth', keys: 'goals courses certificates tips career development اهداف كورسات شهادات نصايح' },
  { id: 'p:timeline', kind: 'page', title: T('Timeline', 'الخط الزمني'), icon: 'flag', go: 'timeline', keys: 'timeline history milestones خط زمني معالم' },
  { id: 'p:settings', kind: 'page', title: T('Settings', 'الإعدادات'), icon: 'settings', go: 'settings', keys: 'settings preferences' },
];
const COMMANDS = () => [
  { id: 'c:add', kind: 'cmd', title: T('Add job', 'ضيف وظيفة'), icon: 'plus', run: () => app().addJob && app().addJob(), keys: 'new create add اضف', hint: 'N' },
  { id: 'c:task', kind: 'cmd', title: T('New task', 'مهمة جديدة'), icon: 'check', run: () => import('./tasks.js').then(m => m.taskForm(null)), keys: 'task todo add مهمة' },
  { id: 'c:paste', kind: 'cmd', title: T('Paste a job post', 'الصق إعلان وظيفة'), icon: 'clipboard', run: () => app().addJob && app().addJob({ mode: 'paste' }), keys: 'paste import linkedin' },
  { id: 'c:study', kind: 'cmd', title: T('Log study session', 'سجّل مذاكرة'), icon: 'book', run: () => { if (location.hash.startsWith('#/learn')) window.dispatchEvent(new Event('jh:learnlog')); else { try { sessionStorage.setItem('jh:learnLog', '1'); } catch (_) {} location.hash = '#/learn'; } }, keys: 'log study session minutes مذاكرة سجل' },
  { id: 'c:theme', kind: 'cmd', title: T('Switch light / dark', 'بدّل فاتح / غامق'), icon: 'moon', run: toggleTheme, keys: 'theme dark light mode' },
  { id: 'c:lang', kind: 'cmd', title: isAr() ? 'Switch to English' : 'حوّل للعربي', icon: 'globe', run: () => { setLang(isAr() ? 'en' : 'ar'); location.reload(); }, keys: 'language arabic english لغة' },
  { id: 'c:backup', kind: 'cmd', title: T('Download backup', 'نزّل نسخة احتياطية'), icon: 'download', run: () => { download('job-hunter-backup-' + store.today() + '.json', store.exportAll(), 'application/json'); toast(T('Backup downloaded', 'النسخة الاحتياطية اتنزّلت')); }, keys: 'export backup json' },
  { id: 'c:keys', kind: 'cmd', title: T('Keyboard shortcuts', 'اختصارات الكيبورد'), icon: 'more', run: () => showShortcuts(), keys: 'shortcuts keys help', hint: '?' },
];
function toggleTheme() {
  const dark = document.documentElement.dataset.theme === 'dark';
  store.setPref('v2theme', dark ? 'light' : 'dark');
}

function index() {
  const out = [];
  store.db.jobs.forEach(j => out.push({ id: 'j:' + j.id, kind: 'job', title: j.title, sub: [j.company, j.location].filter(Boolean).join(' · '), status: j.status, logo: j.company, keys: [j.company, j.location, j.notes, (j.requirements || []).join(' ')].join(' '), run: () => app().openJob && app().openJob(j.id) }));
  store.db.companies.forEach(c => out.push({ id: 'co:' + c.id, kind: 'company', title: c.name, sub: [c.industry, c.location].filter(Boolean).join(' · '), logo: c.name, keys: c.industry + ' ' + c.location,
    run: () => { location.hash = '#/companies'; import('./companies.js').then(m => setTimeout(() => m.openCompany(c.id), 60)); } }));
  people().forEach(p => out.push({ id: 'pe:' + (p.email || p.name + p.company), kind: 'person', title: p.name, sub: [p.role, p.company].filter(Boolean).join(' · '), icon: 'people', keys: p.email + ' ' + p.company,
    run: () => { location.hash = '#/companies/people'; } }));
  // خرايط المسارات (من موقع Career Roadmaps)
  ROADMAPS.forEach(r => out.push({ id: 'rm:' + r.id, kind: 'page', title: T('Open roadmap: ', 'افتح مسار: ') + T(r.t[0], r.t[1]), icon: 'flag', go: 'learn/roadmaps/' + r.id,
    keys: r.t.join(' ') + ' roadmap مسار خريطة ' + r.skills.join(' ') + ' ' + r.steps.flatMap(st => st.tools).join(' ') }));
  out.push({ id: 'p:roadmaps', kind: 'page', title: T('Career roadmaps', 'خرايط المسارات'), icon: 'flag', go: 'learn/roadmaps', keys: 'roadmaps roadmap career مسارات خرايط' });
  return out.concat(PAGES(), COMMANDS());
}
const GROUP = { cmd: () => T('Actions', 'أوامر'), page: () => T('Go to', 'روح لـ'), job: () => T('Jobs', 'وظايف'), company: () => T('Companies', 'شركات'), person: () => T('People', 'ناس'), recent: () => T('Recent', 'آخر حاجات') };

export function openPalette(initial = '') {
  const cur = topLayer(); if (cur && cur.el.classList.contains('palette')) { $('input', cur.el).focus(); return cur; }
  const m = modal({ title: T('Search', 'بحث'), label: T('Search or run a command', 'دوّر أو نفّذ أمر'), body: html`
    <div class="pal-in"><span aria-hidden="true">${icon('search', 18)}</span>
      <input class="pal-q" type="text" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" autocomplete="off" spellcheck="false" autofocus
        placeholder="${T('Search jobs, companies, people or type a command', 'دوّر على وظيفة أو شركة أو شخص، أو اكتب أمر')}"></div>
    <ul class="pal-list" id="pal-list" role="listbox"></ul>
    <p class="pal-foot faint small"><span><kbd>↑</kbd><kbd>↓</kbd> ${T('move', 'تنقّل')}</span><span><kbd>Enter</kbd> ${T('open', 'افتح')}</span><span><kbd>Esc</kbd> ${T('close', 'اقفل')}</span></p>` });
  m.el.classList.add('palette');
  const inp = $('.pal-q', m.el), list = $('.pal-list', m.el);
  let items = [], sel = 0; const all = index();
  inp.value = initial;
  function draw() {
    const q = inp.value.trim();
    if (!q) {
      const rec = (store.pref(RECENT, []) || []).map(id => all.find(x => x.id === id)).filter(Boolean).slice(0, 5).map(x => ({ ...x, group: 'recent' }));
      items = rec.concat(COMMANDS().slice(0, 3).map(x => ({ ...x, group: 'cmd' })), PAGES().map(x => ({ ...x, group: 'page' })));
    } else {
      const scored = all.map(x => ({ ...x, group: x.kind, s: Math.max(score(q, x.title) * 2, score(q, x.sub) * 1.2, score(q, x.keys) * 0.6) })).filter(x => x.s > 0);
      const order = ['job', 'company', 'person', 'cmd', 'page'];
      items = order.flatMap(g => scored.filter(x => x.group === g).sort((a, b) => b.s - a.s).slice(0, g === 'job' ? 8 : 5));
    }
    sel = Math.min(sel, Math.max(0, items.length - 1));
    let last = '';
    render(list, items.length ? html`${items.map((x, i) => {
      const head = x.group !== last ? (last = x.group, html`<li class="pal-group" role="presentation">${GROUP[x.group]()}</li>`) : '';
      return html`${head}<li id="pal-${i}" role="option" class="pal-item" aria-selected="${i === sel}" data-i="${i}">
        ${x.logo ? logo(x.logo, 28) : html`<span class="pal-ic">${icon(x.icon || 'chevron', 16)}</span>`}
        <span class="pal-t"><span class="pal-title">${marks(q, x.title)}</span>${x.sub ? html`<span class="pal-sub">${x.sub}</span>` : ''}</span>
        ${x.status ? html`<span class="pill st-${x.status}">${stageLabel(x.status)}</span>` : ''}${x.hint ? html`<kbd>${x.hint}</kbd>` : ''}</li>`;
    })}` : html`<li class="pal-empty" role="presentation">${T('No results. Try a company, a job title or a command like “add”.', 'مفيش نتايج. جرّب اسم شركة أو وظيفة أو أمر زي «ضيف».')}</li>`);
    inp.setAttribute('aria-activedescendant', items.length ? 'pal-' + sel : '');
    const s = $('[aria-selected="true"]', list); s && s.scrollIntoView({ block: 'nearest' });
  }
  function run(i) {
    const x = items[i]; if (!x) return;
    if (x.kind !== 'cmd' || x.id === 'c:add' || x.id === 'c:paste') { const r = (store.pref(RECENT, []) || []).filter(id => id !== x.id); r.unshift(x.id); store.setPref(RECENT, r.slice(0, 8)); }
    m.close();
    if (x.go) location.hash = '#/' + x.go; else x.run && x.run();
  }
  inp.addEventListener('input', () => { sel = 0; draw(); });
  inp.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(1, items.length); draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + items.length) % Math.max(1, items.length); draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
    else if (e.key === 'Home' && !inp.value) { sel = 0; draw(); }
  });
  list.addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) run(+li.dataset.i); });
  list.addEventListener('mousemove', e => { const li = e.target.closest('[data-i]'); if (li && +li.dataset.i !== sel) { sel = +li.dataset.i; $$('[data-i]', list).forEach(n => n.setAttribute('aria-selected', String(+n.dataset.i === sel))); inp.setAttribute('aria-activedescendant', 'pal-' + sel); } });
  draw();
  return m;
}

export function showShortcuts() {
  return modal({ title: T('Keyboard shortcuts', 'اختصارات الكيبورد'), body: html`<dl class="kbd-list">${shortcutList().map(([k, d]) => html`<div><dt>${k.split(' ').map(x => html`<kbd>${x}</kbd>`)}</dt><dd>${d}</dd></div>`)}</dl>` });
}

// ---------- اختصارات حرف واحد (بتتفعّل أول ما الملف يتحمّل) ----------
let gAt = 0;
function typing(t) { return t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)); }
export function onKey(e) {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || topLayer()) return;
  const k = e.key.toLowerCase();
  if (gAt && Date.now() - gAt < 1200) {
    gAt = 0; const to = { h: 'home', j: 'jobs', c: 'calendar', p: 'companies', i: 'insights', s: 'settings', l: 'learn', r: 'review', t: 'tasks', m: 'profile', o: 'growth' }[k];
    if (to) { e.preventDefault(); location.hash = '#/' + to; } return;
  }
  if (k === 'g') { gAt = Date.now(); return; }
  if (e.key === '/') { e.preventDefault(); openPalette(); }
  else if (k === 'n') { e.preventDefault(); app().addJob && app().addJob(); }
  else if (e.key === '?') { e.preventDefault(); showShortcuts(); }
}
if (!window.__jhKeys) { window.__jhKeys = true; document.addEventListener('keydown', onKey); }
