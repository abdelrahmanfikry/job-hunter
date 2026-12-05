// find.js — #/find «دوّر على شغل»: بحث جاهز في مواقع الشغل، عمليات بحث محفوظة بتذكير،
// زرار «احفظ في Job Hunter» لأي صفحة، لصق لينكات كتير مرة واحدة، واستيراد CSV كامل.
import * as S from '../store.js';
import { T, isAr, num, rel, plural } from '../i18n.js';
import { html, raw, render, icon, $, $$, toast, modal, debounce, copy, logo } from '../ui.js';
import { SITES, SITE_NAME, DEFAULT_PARAMS, buildLinks } from '../find/urls.js';
import * as SV from '../find/saved.js';
import { bookmarklet } from '../find/clip.js';
import { parseLinks } from '../find/capture.js';
import { parseRows, guessMapping, guessKind, preview, FIELDS } from '../find/csv.js';

const WORKPLACE = [['any', 'Any', 'أي حاجة'], ['onsite', 'On-site', 'من المكتب'], ['hybrid', 'Hybrid', 'هايبرد'], ['remote', 'Remote', 'من البيت']];
const POSTED = [['any', 'Any time', 'أي وقت'], ['day', '24 hours', '24 ساعة'], ['week', 'Past week', 'آخر أسبوع'], ['month', 'Past month', 'آخر شهر']];
const LEVEL = [['any', 'Any level', 'أي مستوى'], ['internship', 'Internship', 'تدريب'], ['entry', 'Entry level', 'مبتدئ'], ['mid', 'Mid level', 'متوسط'], ['senior', 'Senior', 'سينيور'], ['director', 'Director', 'مدير']];
const EVERY = [[0, 'No reminder', 'من غير تذكير'], [1, 'Every day', 'كل يوم'], [2, 'Every 2 days', 'كل يومين'], [3, 'Every 3 days', 'كل 3 أيام'], [7, 'Every week', 'كل أسبوع'], [14, 'Every 2 weeks', 'كل أسبوعين']];
const FILTER_NAME = { location: ['location', 'المكان'], posted: ['date posted', 'وقت النشر'], workplace: ['work type', 'مكان الشغل'], level: ['level', 'المستوى'] };
const fname = k => T(...FILTER_NAME[k]);
const lbl = (list, v) => { const x = list.find(a => String(a[0]) === String(v)); return x ? T(x[1], x[2]) : ''; };
const FIELD_LABEL = { title: ['Job title', 'اسم الوظيفة'], company: ['Company', 'الشركة'], location: ['Location', 'المكان'], url: ['Link', 'اللينك'], status: ['Stage', 'المرحلة'], dateApplied: ['Date applied', 'تاريخ التقديم'], salary: ['Salary', 'المرتب'], source: ['Source', 'المصدر'], notes: ['Notes', 'ملاحظات'] };

export function appUrl() { return location.href.replace(/[?#].*$/, ''); }

export function summary(p) {
  const bits = [];
  if (p.location) bits.push(p.location);
  if (p.workplace && p.workplace !== 'any') bits.push(lbl(WORKPLACE, p.workplace));
  if (p.level && p.level !== 'any') bits.push(lbl(LEVEL, p.level));
  if (p.posted && p.posted !== 'any') bits.push(lbl(POSTED, p.posted));
  return bits.join('، ');
}

export function mount(host) {
  host.classList.add('fd');
  const startTool = (location.hash.split('/')[2] || '').replace(/\?.*$/, '');
  const st = {
    p: { ...DEFAULT_PARAMS, role: S.pref('targetRole', '') || '', location: S.pref('searchLocation', '') || '', ...(SV.lastParams() || {}) },
    tool: ['clip', 'capture', 'import'].includes(startTool) ? startTool : 'clip',
    capture: { text: '', items: null },
    csv: null,
  };
  if (!Array.isArray(st.p.sites) || !st.p.sites.length) st.p.sites = SITES.slice();
  const remember = debounce(() => SV.setLast(st.p), 300);

  function seg(name, list, val) {
    return html`<div class="fd-seg" role="radiogroup" aria-label="${name}">${list.map(([v, en, ar]) => html`<button type="button" role="radio" data-set="${name}" data-v="${v}" aria-checked="${String(val) === String(v)}">${T(en, ar)}</button>`)}</div>`;
  }

  function builderTpl() {
    const p = st.p;
    return html`<section class="card fd-builder" aria-labelledby="fd-b-h">
      <div class="fd-head"><h2 id="fd-b-h" class="section-title">${icon('search', 17)}${T('Search the job sites', 'دوّر في مواقع الشغل')}</h2>
        <p class="muted small">${T('Set it once — open the same search on every site in one click.', 'حدّد البحث مرة واحدة، وافتحه في كل المواقع بضغطة.')}</p></div>
      <div class="fd-form">
        <div class="field fd-role"><label for="fd-role">${T('Job title or skill', 'الوظيفة أو المهارة')}</label>
          <input class="input" id="fd-role" data-in="role" value="${p.role}" placeholder="${T('e.g. Frontend developer', 'مثلًا Frontend developer')}" autocomplete="off"></div>
        <div class="field fd-loc"><label for="fd-loc">${T('City or country', 'المدينة أو البلد')}</label>
          <input class="input" id="fd-loc" data-in="location" value="${p.location}" placeholder="${T('e.g. Cairo, Egypt', 'مثلًا Cairo, Egypt')}" autocomplete="off"></div>
        <div class="field fd-lvl"><label for="fd-level">${T('Experience', 'الخبرة')}</label>
          <select class="select" id="fd-level" data-in="level">${LEVEL.map(([v, en, ar]) => html`<option value="${v}" ${p.level === v ? raw('selected') : ''}>${T(en, ar)}</option>`)}</select></div>
        <div class="fd-row2"><div class="field fd-wp"><span class="label">${T('Work type', 'مكان الشغل')}</span>${seg('workplace', WORKPLACE, p.workplace)}</div>
        <div class="field fd-posted"><span class="label">${T('Posted', 'اتنشرت من')}</span>${seg('posted', POSTED, p.posted)}</div></div>
      </div>
      <div class="fd-sites" role="group" aria-label="${T('Sites', 'المواقع')}"><span class="label">${T('Sites', 'المواقع')}</span>
        ${SITES.map(s => html`<button type="button" class="fd-site-t" data-site="${s}" aria-pressed="${p.sites.includes(s)}">${SITE_NAME[s]}</button>`)}</div>
      <div class="fd-results" aria-live="polite">${resultsTpl()}</div>
    </section>`;
  }

  function resultsTpl() {
    const p = st.p;
    if (!String(p.role || '').trim()) return html`<p class="fd-hint muted">${icon('spark', 16)}${T('Type a job title to get the links.', 'اكتب اسم الوظيفة علشان تطلع اللينكات.')}</p>`;
    const links = buildLinks(p);
    if (!links.length) return html`<p class="fd-hint muted">${T('Pick at least one site.', 'اختار موقع واحد على الأقل.')}</p>`;
    return html`<ul class="fd-links">${links.map(l => html`<li class="fd-link">
        <span class="fd-site-name">${logo(l.name, 30)}<b>${l.name}</b>${l.viaGoogle ? html`<em class="faint small">${T('via Google', 'عن طريق جوجل')}</em>` : ''}</span>
        <span class="fd-applied small">${l.skipped.length ? html`<span class="fd-skip">${T('ignores ', 'مابيدعمش ')}${l.skipped.map(fname).join(isAr() ? '، ' : ', ')}</span>` : l.applied.length ? html`<span class="fd-all">${icon('check', 14)}${T('all your filters', 'كل الفلاتر')}</span>` : ''}</span>
        <a class="btn btn-sm fd-open" href="${l.url}" target="_blank" rel="noopener noreferrer" data-open-site="${l.site}">${T('Open', 'افتح')}${icon(isAr() ? 'back' : 'chevron', 14)}</a></li>`)}</ul>
      <div class="fd-actions"><button type="button" class="btn btn-primary" data-act="save-search">${icon('star', 16)}${T('Save this search', 'احفظ البحث ده')}</button>
        <button type="button" class="btn" data-act="copy-links">${icon('link', 16)}${T('Copy all links', 'انسخ كل اللينكات')}</button></div>`;
  }

  function savedTpl() {
    const list = SV.list();
    return html`<section class="card fd-saved" aria-labelledby="fd-s-h">
      <div class="fd-head"><h2 id="fd-s-h" class="section-title">${icon('star', 17)}${T('Saved searches', 'عمليات البحث المحفوظة')}</h2>
        ${list.some(s => s.remind) ? html`<span class="fd-due-n">${plural(list.filter(s => s.remind).length, ['due', 'due'], ['مستحق', 'اتنين مستحقين', 'مستحقين', 'مستحق'])}</span>` : ''}</div>
      ${list.length ? html`<ul class="fd-slist">${list.map(s => html`<li class="fd-s ${s.remind ? 'due' : ''}" data-id="${s.id}">
          <div class="fd-s-main"><b class="fd-s-name">${s.name}</b>
            <span class="muted small">${[s.params.role, summary(s.params)].filter(Boolean).join(' — ')}</span>
            <span class="faint small">${s.lastOpened ? T('Opened ', 'اتفتح ') + rel(-Math.round((Date.now() - s.lastOpened) / 864e5)) : T('Not opened yet', 'لسه ما اتفتحش')}
              ${s.remind ? html`<em class="fd-due">${T('Check again now', 'وقت تدوّر تاني')}</em>` : ''}</span></div>
          <div class="fd-s-act">
            <select class="select fd-every" data-every="${s.id}" aria-label="${T('Reminder', 'التذكير')}">${EVERY.map(([v, en, ar]) => html`<option value="${v}" ${+s.everyDays === v ? raw('selected') : ''}>${T(en, ar)}</option>`)}</select>
            <button type="button" class="btn btn-sm" data-load="${s.id}">${T('Use', 'استخدمه')}</button>
            <button type="button" class="icon-btn" data-del="${s.id}" aria-label="${T('Delete', 'امسح')} ${s.name}">${icon('trash', 16)}</button></div></li>`)}</ul>`
        : html`<p class="muted small fd-empty">${T('Save a search to come back to it — and get a reminder to check it again.', 'احفظ أي بحث علشان ترجعله بسرعة، وكمان يفكّرك تدوّر تاني.')}</p>`}
    </section>`;
  }

  function toolsTpl() {
    const tabs = [['clip', 'link', 'Save from any page', 'احفظ من أي صفحة'], ['capture', 'clipboard', 'Paste many links', 'الصق لينكات كتير'], ['import', 'upload', 'Import a file', 'استورد ملف']];
    return html`<section class="card fd-tools" aria-label="${T('Add jobs faster', 'ضيف وظايف أسرع')}">
      <div class="fd-tabs" role="tablist">${tabs.map(([id, ic, en, ar]) => html`<button type="button" role="tab" id="fd-tab-${id}" aria-controls="fd-pane" data-tool="${id}" aria-selected="${st.tool === id}" tabindex="${st.tool === id ? 0 : -1}">${icon(ic, 16)}${T(en, ar)}</button>`)}</div>
      <div class="fd-pane" id="fd-pane" role="tabpanel" aria-labelledby="fd-tab-${st.tool}">${st.tool === 'clip' ? clipTpl() : st.tool === 'capture' ? captureTpl() : importTpl()}</div>
    </section>`;
  }

  function clipTpl() {
    const href = bookmarklet(appUrl());
    return html`<div class="fd-clip">
      <div class="fd-clip-main">
        <h3>${T('“Save to Job Hunter” button for your browser', 'زرار «احفظ في Job Hunter» في المتصفح')}</h3>
        <p class="muted">${T('On any job page (LinkedIn, Wuzzuf, Indeed…) press it — the job opens here ready to save, with the title, company, link and the text you selected.', 'في أي صفحة وظيفة (LinkedIn، Wuzzuf، Indeed…) دوس عليه — الوظيفة تفتح هنا جاهزة تتحفظ، بالاسم والشركة واللينك والكلام اللي محدّده.')}</p>
        <div class="fd-bm-row"><a class="fd-bm" href="${raw(href.replace(/"/g, '&quot;'))}" data-bm draggable="true" title="${T('Drag me to your bookmarks bar', 'اسحبني لشريط المفضلة')}">${icon('target', 16)}${T('Save to Job Hunter', 'احفظ في Job Hunter')}</a>
          <button type="button" class="btn btn-sm" data-act="copy-bm">${icon('clipboard', 14)}${T('Copy the code', 'انسخ الكود')}</button></div>
      </div>
      <ol class="fd-steps">
        <li><b>${T('Computer', 'على الكمبيوتر')}</b> ${T('Show the bookmarks bar (Ctrl+Shift+B), then drag the purple button onto it.', 'اظهر شريط المفضلة (Ctrl+Shift+B)، واسحب الزرار البنفسجي عليه.')}</li>
        <li><b>${T('Phone', 'على الموبايل')}</b> ${T('Install Job Hunter (Add to Home screen), then from any job page tap Share → Job Hunter.', 'نزّل Job Hunter على الشاشة الرئيسية (Add to Home screen)، وبعدها من أي صفحة وظيفة: مشاركة ← Job Hunter.')}</li>
        <li><b>${T('Phone, without installing', 'على الموبايل من غير تنزيل')}</b> ${T('Bookmark any page, edit the bookmark and paste the copied code as its address. Open the bookmark from the address bar.', 'احفظ أي صفحة في المفضلة، عدّلها والصق الكود المنسوخ مكان العنوان، وافتحها من شريط العنوان.')}</li>
      </ol>
      <p class="faint small">${T('Saving the same job twice? You get “Open the saved one” instead of a duplicate.', 'لو الوظيفة محفوظة قبل كده، هيقولك «افتح المحفوظة» بدل ما تتكرر.')}</p>
    </div>`;
  }

  function captureTpl() {
    const c = st.capture;
    if (c.items) {
      const fresh = c.items.filter(i => !i.dup);
      return html`<div class="fd-cap">
        <p class="muted">${plural(c.items.length, ['link found', 'links found'], ['لينك واحد', 'لينكين', 'لينكات', 'لينك'])}${c.items.length - fresh.length ? html` · <span>${T('already saved: ', 'محفوظ قبل كده: ')}${num(c.items.length - fresh.length)}</span>` : ''}</p>
        <ul class="fd-cap-list">${c.items.map((it, i) => html`<li class="${it.dup ? 'is-dup' : ''}">
          <label class="fd-check"><input type="checkbox" data-cap-on="${i}" ${!it.dup && it.on !== false ? raw('checked') : ''} ${it.dup ? raw('disabled') : ''}><span class="sr">${T('Include', 'ضمّن')}</span></label>
          <span class="fd-cap-src tag">${it.source || '—'}</span>
          <input class="input fd-cap-title" data-cap-title="${i}" value="${it.title}" placeholder="${T('Job title', 'اسم الوظيفة')}" aria-label="${T('Job title', 'اسم الوظيفة')}">
          <input class="input fd-cap-co" data-cap-co="${i}" value="${it.company}" placeholder="${T('Company', 'الشركة')}" aria-label="${T('Company', 'الشركة')}">
          ${it.dup ? html`<button type="button" class="btn btn-sm" data-open-job="${it.dupId}">${T('Open saved', 'افتح المحفوظة')}</button>` : html`<a class="faint small fd-cap-url" href="${it.url}" target="_blank" rel="noopener noreferrer">${shortUrl(it.url)}</a>`}</li>`)}</ul>
        <div class="fd-actions"><button type="button" class="btn btn-primary" data-act="cap-save" ${fresh.length ? '' : raw('disabled')}>${icon('plus', 16)}${T('Save as saved jobs', 'احفظهم كوظايف محفوظة')}</button>
          <button type="button" class="btn btn-ghost" data-act="cap-back">${T('Back', 'رجوع')}</button></div></div>`;
    }
    return html`<div class="fd-cap">
      <label class="label" for="fd-cap-text">${T('Paste job links — one per line', 'الصق لينكات الوظايف — لينك في كل سطر')}</label>
      <textarea class="textarea" id="fd-cap-text" rows="6" placeholder="https://www.linkedin.com/jobs/view/…&#10;https://wuzzuf.net/jobs/p/…">${c.text}</textarea>
      <p class="faint small">${T('Titles are guessed from the links — you can edit them before saving.', 'أسماء الوظايف بتتخمّن من اللينكات، وتقدر تعدّلها قبل الحفظ.')}</p>
      <div class="fd-actions"><button type="button" class="btn btn-primary" data-act="cap-read">${T('Read the links', 'اقرا اللينكات')}</button></div></div>`;
  }

  function importTpl() {
    const c = st.csv;
    if (!c) return html`<div class="fd-imp">
      <h3>${T('Import from a CSV file', 'استورد من ملف CSV')}</h3>
      <p class="muted">${T('Works with LinkedIn’s data export (Saved Jobs / Job Applications), Excel or Google Sheets saved as CSV, or any tracker. You choose which column is which before anything is added.', 'بيشتغل مع ملفات LinkedIn (Saved Jobs / Job Applications)، أو Excel وGoogle Sheets محفوظة CSV، أو أي tracker. بتختار كل عمود إيه قبل ما أي حاجة تتضاف.')}</p>
      <label class="btn fd-file">${icon('upload', 16)}${T('Choose a CSV file', 'اختار ملف CSV')}<input type="file" accept=".csv,text/csv,.tsv,.txt" data-csv-file class="sr"></label>
      <details class="fd-paste"><summary>${T('…or paste the CSV text', '…أو الصق نص الملف')}</summary>
        <textarea class="textarea" data-csv-text rows="5" placeholder="Job Title,Company Name,Job Url"></textarea>
        <button type="button" class="btn btn-sm" data-act="csv-read">${T('Read', 'اقرا')}</button></details></div>`;
    const pv = preview(c.rows, c.map, { kind: c.kind, jobs: S.db.jobs });
    const header = c.rows[0];
    return html`<div class="fd-imp">
      <div class="fd-imp-top"><b>${c.name}</b><span class="muted small">${plural(c.rows.length - 1, ['row', 'rows'], ['صف واحد', 'صفين', 'صفوف', 'صف'])}${c.kind !== 'generic' ? ' · LinkedIn ' + (c.kind === 'applications' ? 'Job Applications' : 'Saved Jobs') : ''}</span>
        <button type="button" class="btn btn-ghost btn-sm" data-act="csv-reset">${T('Choose another file', 'اختار ملف تاني')}</button></div>
      <div class="fd-map">${FIELDS.map(f => html`<div class="field"><label for="fd-map-${f}">${T(...FIELD_LABEL[f])}${f === 'title' ? ' *' : ''}</label>
        <select class="select" id="fd-map-${f}" data-map="${f}"><option value="">${T('— not in the file —', '— مش في الملف —')}</option>
          ${header.map((h, i) => html`<option value="${i}" ${c.map[f] === i ? raw('selected') : ''}>${h || T('Column ', 'عمود ') + (i + 1)}</option>`)}</select></div>`)}</div>
      <div class="fd-pv-sum"><span class="fd-pv-n"><b class="num">${num(pv.fresh)}</b> ${T('new', 'جديدة')}</span>
        <span class="fd-pv-n muted"><b class="num">${num(pv.dups)}</b> ${T('already saved (skipped)', 'محفوظة قبل كده (هتتشال)')}</span>
        ${pv.invalid ? html`<span class="fd-pv-n muted"><b class="num">${num(pv.invalid)}</b> ${T('without a title (skipped)', 'من غير اسم (هتتشال)')}</span>` : ''}</div>
      <div class="fd-pv-wrap"><table class="fd-pv"><thead><tr><th>${T('Job', 'الوظيفة')}</th><th>${T('Company', 'الشركة')}</th><th>${T('Stage', 'المرحلة')}</th><th>${T('Date', 'التاريخ')}</th><th></th></tr></thead>
        <tbody>${pv.items.slice(0, 8).map(it => html`<tr class="${it.dup || it.invalid ? 'skip' : ''}"><td>${it.fields.title || '—'}</td><td>${it.fields.company || '—'}</td>
          <td><span class="pill st-${it.fields.status}">${T(it.fields.status, { saved: 'محفوظة', applied: 'اتقدّمت', interview: 'مقابلة', offer: 'عرض', rejected: 'مرفوضة' }[it.fields.status])}</span></td>
          <td class="num">${it.fields.dateApplied || ''}</td><td class="small muted">${it.dup ? T('duplicate', 'مكررة') : it.invalid ? T('no title', 'من غير اسم') : ''}</td></tr>`)}</tbody></table>
        ${pv.items.length > 8 ? html`<p class="faint small">${T('…and ', '…و') + num(pv.items.length - 8) + T(' more', ' كمان')}</p>` : ''}</div>
      <div class="fd-actions"><button type="button" class="btn btn-primary" data-act="csv-import" ${pv.fresh ? '' : raw('disabled')}>${icon('download', 16)}${T('Import ', 'استورد ') + num(pv.fresh)}</button></div></div>`;
  }

  const shortUrl = u => { try { const x = new URL(u); return x.hostname.replace(/^www\./, '') + x.pathname.slice(0, 28) + (x.pathname.length > 28 ? '…' : ''); } catch (_) { return u; } };

  function paint() {
    const focus = document.activeElement && host.contains(document.activeElement) ? document.activeElement : null;
    const fid = focus && (focus.id || (focus.dataset && Object.keys(focus.dataset).map(k => k + '=' + focus.dataset[k]).join('&')));
    const caret = focus && 'selectionStart' in focus ? [focus.selectionStart, focus.selectionEnd] : null;
    render(host, html`<div class="fd-grid"><div class="fd-col-main">${builderTpl()}</div><div class="fd-col-side">${savedTpl()}</div></div>${toolsTpl()}`);
    if (fid) {
      const el = focus.id ? host.querySelector('#' + CSS.escape(focus.id)) : null;
      if (el) { el.focus(); if (caret && 'setSelectionRange' in el) try { el.setSelectionRange(caret[0], caret[1]); } catch (_) {} }
    }
  }
  function paintResults() { const r = $('.fd-results', host); if (r) render(r, resultsTpl()); }
  function paintTools() { const t = $('.fd-tools', host); if (!t) return; const tmp = document.createElement('div'); render(tmp, toolsTpl()); t.replaceWith(tmp.firstElementChild); }
  function repaintSaved() { const old = $('.fd-saved', host); if (!old) return; const tmp = document.createElement('div'); render(tmp, savedTpl()); old.replaceWith(tmp.firstElementChild); }

  // ---------- أحداث ----------
  host.addEventListener('input', e => {
    const k = e.target.dataset.in;
    if (k === 'role' || k === 'location') { st.p[k] = e.target.value; remember(); paintResults(); }
    if (e.target.id === 'fd-cap-text') st.capture.text = e.target.value;
    if (e.target.dataset.capTitle != null) st.capture.items[+e.target.dataset.capTitle].title = e.target.value;
    if (e.target.dataset.capCo != null) st.capture.items[+e.target.dataset.capCo].company = e.target.value;
  });
  host.addEventListener('change', async e => {
    const t = e.target;
    if (t.dataset.in === 'level') { st.p.level = t.value; remember(); paintResults(); }
    if (t.dataset.every) { SV.update(t.dataset.every, { everyDays: +t.value }); repaintSaved(); toast(+t.value ? T('Reminder set', 'التذكير اتظبط') : T('Reminder off', 'التذكير اتقفل')); }
    if (t.dataset.capOn != null) st.capture.items[+t.dataset.capOn].on = t.checked;
    if (t.dataset.map) { st.csv.map[t.dataset.map] = t.value === '' ? undefined : +t.value; if (t.value === '') delete st.csv.map[t.dataset.map]; paintTools(); }
    if (t.matches('[data-csv-file]') && t.files && t.files[0]) {
      const f = t.files[0];
      if (f.size > 5 * 1024 * 1024) { toast(T('The file is larger than 5 MB', 'الملف أكبر من 5 ميجا'), { kind: 'err' }); return; }
      loadCsv(await f.text(), f.name);
    }
  });
  host.addEventListener('keydown', e => {
    const tab = e.target.closest('[role=tab][data-tool]');
    if (tab && ['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      const tabs = $$('[role=tab][data-tool]', host); let i = tabs.indexOf(tab);
      const fwd = (e.key === 'ArrowRight') !== isAr();
      i = e.key === 'Home' ? 0 : e.key === 'End' ? tabs.length - 1 : (i + (fwd ? 1 : -1) + tabs.length) % tabs.length;
      st.tool = tabs[i].dataset.tool; paintTools(); $('#fd-tab-' + st.tool, host).focus(); e.preventDefault();
    }
    if (e.key === 'Enter' && e.target.dataset.in) { const a = $('.fd-open', host); if (a) { e.preventDefault(); a.click(); } }
  });
  host.addEventListener('click', async e => {
    const t = e.target;
    const set = t.closest('[data-set]');
    if (set) { st.p[set.dataset.set] = set.dataset.v; remember(); $$(`[data-set="${set.dataset.set}"]`, host).forEach(b => b.setAttribute('aria-checked', String(b === set))); paintResults(); return; }
    const site = t.closest('[data-site]');
    if (site) { const s = site.dataset.site, on = st.p.sites.includes(s); st.p.sites = on ? st.p.sites.filter(x => x !== s) : SITES.filter(x => x === s || st.p.sites.includes(x)); site.setAttribute('aria-pressed', String(!on)); remember(); paintResults(); return; }
    if (t.closest('[data-open-site]')) { const cur = SV.list().find(s => JSON.stringify(s.params) === JSON.stringify(cleanP(st.p))); if (cur) { SV.opened(cur.id); repaintSaved(); } return; }
    const tool = t.closest('[data-tool]'); if (tool) { st.tool = tool.dataset.tool; paintTools(); return; }
    const ld = t.closest('[data-load]');
    if (ld) { const s = SV.list().find(x => x.id === ld.dataset.load); if (s) { st.p = { ...DEFAULT_PARAMS, ...s.params }; SV.setLast(st.p); SV.opened(s.id); paint(); $('.fd-builder', host).scrollIntoView({ block: 'start', behavior: 'smooth' }); toast(T('Search loaded — open it on any site', 'البحث اتحمّل — افتحه في أي موقع')); } return; }
    const del = t.closest('[data-del]');
    if (del) { const r = SV.remove(del.dataset.del); if (r) { repaintSaved(); toast(T('Search deleted', 'البحث اتمسح'), { undo: () => { SV.restore(r); repaintSaved(); } }); } return; }
    const oj = t.closest('[data-open-job]'); if (oj) { window.JHApp && window.JHApp.openJob(oj.dataset.openJob); return; }
    if (t.closest('[data-bm]')) { e.preventDefault(); toast(T('Drag this button to your bookmarks bar — clicking it here does nothing.', 'اسحب الزرار ده لشريط المفضلة — الضغط عليه هنا مش بيعمل حاجة.')); return; }
    const a = t.closest('[data-act]'); if (!a) return;
    const act = a.dataset.act;
    if (act === 'save-search') saveSearch();
    if (act === 'copy-links') { await copy(buildLinks(st.p).map(l => l.name + ': ' + l.url).join('\n')); toast(T('Links copied', 'اللينكات اتنسخت')); }
    if (act === 'copy-bm') { await copy(decodeURIComponent(bookmarklet(appUrl()))); toast(T('Code copied', 'الكود اتنسخ')); }
    if (act === 'cap-read') {
      st.capture.text = ($('#fd-cap-text', host) || {}).value || st.capture.text;
      const items = parseLinks(st.capture.text, S.db.jobs);
      if (!items.length) { toast(T('No links found — paste full links starting with https://', 'مفيش لينكات — الصق اللينك كامل يبدأ بـ https://'), { kind: 'err' }); return; }
      st.capture.items = items; paintTools(); return;
    }
    if (act === 'cap-back') { st.capture.items = null; paintTools(); return; }
    if (act === 'cap-save') {
      const pick = st.capture.items.filter(i => !i.dup && i.on !== false);
      if (!pick.length) return;
      if (S.demo()) { const keep = await askDemo(); if (keep === null) return; S.adoptDemo(keep); }
      pick.forEach(i => S.addJob({ title: i.title.trim() || T('Job at ', 'وظيفة في ') + (i.source || 'site'), company: i.company.trim(), url: i.url, source: i.source, status: 'saved' }));
      st.capture = { text: '', items: null }; paintTools();
      toast(plural(pick.length, ['job saved', 'jobs saved'], ['وظيفة اتحفظت', 'وظيفتين اتحفظوا', 'وظايف اتحفظت', 'وظيفة اتحفظت']), { undo: () => { window.JHApp && window.JHApp.go('jobs'); }, actionLabel: T('View', 'شوفهم') });
      return;
    }
    if (act === 'csv-read') { const v = ($('[data-csv-text]', host) || {}).value || ''; if (v.trim()) loadCsv(v, T('Pasted text', 'نص ملصوق')); return; }
    if (act === 'csv-reset') { st.csv = null; paintTools(); return; }
    if (act === 'csv-import') {
      const c = st.csv; const pv = preview(c.rows, c.map, { kind: c.kind, jobs: S.db.jobs });
      if (c.map.title == null) { toast(T('Choose which column has the job title', 'اختار العمود اللي فيه اسم الوظيفة'), { kind: 'err' }); return; }
      const fresh = pv.items.filter(i => !i.dup && !i.invalid); if (!fresh.length) return;
      if (S.demo()) { const keep = await askDemo(); if (keep === null) return; S.adoptDemo(keep); }
      fresh.slice().reverse().forEach(i => { const f = { ...i.fields }; Object.keys(f).forEach(k => { if (f[k] === '') delete f[k]; }); S.addJob(f); });
      st.csv = null; paintTools();
      toast(plural(fresh.length, ['job imported', 'jobs imported'], ['وظيفة اتضافت', 'وظيفتين اتضافوا', 'وظايف اتضافت', 'وظيفة اتضافت']), { undo: () => { window.JHApp && window.JHApp.go('jobs'); }, actionLabel: T('View', 'شوفهم') });
    }
  });

  function loadCsv(text, name) {
    const rows = parseRows(text);
    if (rows.length < 2) { toast(T('The file has no rows to import', 'الملف مفيهوش صفوف تتضاف'), { kind: 'err' }); return; }
    st.csv = { name, rows, map: guessMapping(rows[0]), kind: guessKind(rows[0]) }; paintTools();
  }

  const cleanP = p => ({ role: String(p.role || '').trim(), location: String(p.location || '').trim(), workplace: p.workplace, level: p.level, posted: p.posted, sites: (p.sites || []).slice() });

  function saveSearch() {
    const p = cleanP(st.p);
    const m = modal({ title: T('Save this search', 'احفظ البحث ده'),
      body: html`<form class="fd-save-form">
        <div class="field"><label for="fd-sname">${T('Name', 'الاسم')}</label><input class="input" id="fd-sname" name="name" value="${SV.autoName(p)}" autofocus></div>
        <div class="field"><label for="fd-severy">${T('Remind me to check it again', 'فكّرني أدوّر تاني')}</label>
          <select class="select" id="fd-severy" name="every">${EVERY.map(([v, en, ar]) => html`<option value="${v}" ${v === 3 ? raw('selected') : ''}>${T(en, ar)}</option>`)}</select></div>
        <p class="faint small">${T('The reminder shows up in the app when it’s time.', 'التذكير بيظهر في التطبيق لما ييجي ميعاده.')}</p>
        <div class="confirm-actions"><button type="button" class="btn" data-x>${T('Cancel', 'إلغاء')}</button><button class="btn btn-primary" type="submit">${T('Save', 'احفظ')}</button></div></form>` });
    $('[data-x]', m.el).onclick = () => m.close();
    $('form', m.el).onsubmit = e => {
      e.preventDefault(); const f = new FormData(e.target);
      SV.save(p, { name: f.get('name'), everyDays: +f.get('every') }); m.close(); repaintSaved(); toast(T('Search saved', 'البحث اتحفظ'));
    };
  }

  function askDemo() {
    return new Promise(res => {
      let done = false;
      const m = modal({ title: T('Start with your own jobs?', 'تبدأ بوظايفك إنت؟'), onClose: () => { if (!done) res(null); },
        body: html`<p class="muted">${T('You are looking at sample jobs. Remove them and keep only yours, or keep them for now.', 'إنت شايف وظايف تجريبية. تشيلها وتخلي وظايفك بس، ولا تسيبها دلوقتي؟')}</p>
          <div class="confirm-actions"><button type="button" class="btn" data-keep>${T('Keep the sample', 'سيب التجريبي')}</button>
          <button type="button" class="btn btn-primary" data-fresh autofocus>${T('Start fresh', 'ابدأ على نضيف')}</button></div>` });
      m.el.classList.add('confirm');
      $('[data-keep]', m.el).onclick = () => { done = true; res(true); m.close(); };
      $('[data-fresh]', m.el).onclick = () => { done = true; res(false); m.close(); };
    });
  }

  paint();
  // لو وظيفة اتضافت من مكان تاني وإحنا في معاينة اللينكات: نحدّث علامة «محفوظة قبل كده» من غير ما نضيّع التعديلات
  const offChange = S.on('change', () => {
    if (st.tool !== 'capture' || !st.capture.items) return;
    const fresh = parseLinks(st.capture.text, S.db.jobs);
    st.capture.items.forEach((it, i) => { const f = fresh[i]; if (f) { it.dup = f.dup; it.dupId = f.dupId; } });
    paintTools();
  });
  return () => { offChange(); };
}
