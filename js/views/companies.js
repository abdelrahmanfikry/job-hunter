// companies.js — «الشركات والناس»: الشركات اللي بتقدّم فيها + كل الناس اللي بتتواصل معاهم.
import * as store from '../store.js';
import { T, num, fmtDate, rel, plural, stageLabel } from '../i18n.js';
import { html, raw, render, icon, $, $$, toast, drawer, modal, confirmBox, debounce, logo, stageDot } from '../ui.js';
import * as RV from '../parity/reviews.js';

const TYPES = ['recruiter', 'manager', 'peer', 'mentor', 'alumni', 'other'];
const TYPE_LABEL = {
  recruiter: ['Recruiter', 'ريكروتر'], manager: ['Hiring manager', 'مدير التوظيف'], peer: ['Peer', 'زميل'],
  mentor: ['Mentor', 'منتور'], alumni: ['Alumni', 'خرّيج زيّك'], other: ['Other', 'تاني'],
};
const typeLabel = t => T(...(TYPE_LABEL[t] || TYPE_LABEL.other));
const norm = s => String(s || '').trim().toLowerCase();

// ---------- تجميع البيانات ----------
function jobsOf(c) { const n = norm(c.name); return store.db.jobs.filter(j => norm(j.company) === n); }
function lastActivity(c) {
  let best = null;
  const bump = d => { const x = store.parse(d); if (x && (!best || x > best)) best = x; };
  jobsOf(c).forEach(j => { bump(j.dateApplied); bump(j.lastFollowUp); (j.history || []).forEach(h => h.at && bump(new Date(h.at))); });
  (c.contacts || []).forEach(p => bump(p.last));
  return best;
}
// كل الناس: جهات الشركات + اللي متسجلين على الوظايف نفسها (من غير تكرار)
export function people() {
  const out = [], seen = new Set();
  store.db.companies.forEach(c => (c.contacts || []).forEach((p, i) => {
    const key = norm(p.email) || norm(p.name) + '|' + norm(c.name);
    seen.add(key); out.push({ ...p, type: TYPES.includes(p.type) ? p.type : 'other', company: c.name, companyId: c.id, idx: i, src: 'company' });
  }));
  store.db.jobs.forEach(j => {
    if (!j.contactName && !j.contactEmail) return;
    const key = norm(j.contactEmail) || norm(j.contactName) + '|' + norm(j.company);
    if (seen.has(key)) return; seen.add(key);
    out.push({ name: j.contactName || j.contactEmail, email: j.contactEmail || '', link: j.contactLink || '', type: 'recruiter', role: '', company: j.company, jobId: j.id, last: j.lastFollowUp || '', src: 'job' });
  });
  return out.sort((a, b) => String(a.name).localeCompare(String(b.name)));
}
function match(q, ...fields) { q = norm(q); if (!q) return true; return fields.some(f => norm(f).includes(q)); }
function linkHref(l) { l = String(l || '').trim(); if (!l) return ''; return /^https?:\/\//i.test(l) ? l : 'https://' + l; }
function safeUrl(u) { u = linkHref(u); return /^https?:\/\//i.test(u) ? u : ''; }

// ---------- الشاشة ----------
// كل شركة عليها وظيفة لازم يبقى ليها كارت (في الذاكرة؛ بيتحفظ مع أول تعديل)
function syncCompanies() { store.db.jobs.forEach(j => { if (String(j.company || '').trim()) store.ensureCompany(j.company); }); }

export function mount(host) {
  // عنصر جديد في كل مرة: المستمعين على #main كانوا بيتكرروا مع كل رجوع للشاشة
  const el = host.appendChild(document.createElement('div'));
  syncCompanies();
  const st = { tab: location.hash.includes('people') ? 'people' : 'companies', q: '', type: 'all' };
  function draw() {
    const list = st.tab === 'companies' ? companiesList() : peopleList();
    render(el, html`
      <div class="cp-bar">
        <div class="seg" role="tablist" aria-label="${T('Show', 'اعرض')}">
          <button type="button" role="tab" data-tab="companies" aria-selected="${st.tab === 'companies'}">${icon('building', 16)}${T('Companies', 'الشركات')} <span class="num faint">${num(store.db.companies.length)}</span></button>
          <button type="button" role="tab" data-tab="people" aria-selected="${st.tab === 'people'}">${icon('people', 16)}${T('People', 'الناس')} <span class="num faint">${num(people().length)}</span></button>
        </div>
        <label class="search-box">${icon('search', 16)}<span class="sr">${T('Search', 'بحث')}</span>
          <input class="input" type="search" data-q value="${st.q}" placeholder="${st.tab === 'companies' ? T('Search companies', 'دوّر على شركة') : T('Search people', 'دوّر على حد')}"></label>
        ${st.tab === 'people' ? html`<select class="select cp-type" data-type aria-label="${T('Type', 'النوع')}">
          <option value="all">${T('Everyone', 'الكل')}</option>${TYPES.map(t => html`<option value="${t}" ${st.type === t ? raw('selected') : ''}>${typeLabel(t)}</option>`)}</select>` : ''}
        <button type="button" class="btn btn-primary cp-add" data-add>${icon('plus', 16)}<span>${st.tab === 'companies' ? T('Add company', 'ضيف شركة') : T('Add person', 'ضيف شخص')}</span></button>
      </div>
      <div class="cp-list" data-list>${list}</div>`);
  }

  function companiesList() {
    const cs = store.db.companies.filter(c => match(st.q, c.name, c.industry, c.location));
    if (!store.db.companies.length) return html`<div class="empty">${icon('building', 28)}<h2>${T('No companies yet', 'مفيش شركات لسه')}</h2>
      <p>${T('Companies are added automatically when you add a job. You can also add one you are watching.', 'الشركة بتتضاف لوحدها لما تضيف وظيفة فيها، وتقدر تضيف شركة بتراقبها.')}</p>
      <button type="button" class="btn btn-primary" data-add>${icon('plus', 16)}${T('Add company', 'ضيف شركة')}</button></div>`;
    if (!cs.length) return html`<p class="empty muted">${T('No company matches your search.', 'مفيش شركة بالاسم ده.')}</p>`;
    const rows = cs.map(c => ({ c, jobs: jobsOf(c), last: lastActivity(c) })).sort((a, b) => (b.last || 0) - (a.last || 0));
    return html`<ul class="cp-rows" role="list">${rows.map(({ c, jobs, last }) => {
      const cnt = store.counts(jobs);
      return html`<li><button type="button" class="cp-row" data-company="${c.id}">
        ${logo(c.name, 40)}
        <span class="cp-main"><strong class="cp-name">${c.name}</strong><span class="muted small">${[c.industry, c.location].filter(Boolean).join(' · ') || T('No details yet', 'مفيش تفاصيل لسه')}${RV.ratingChip(c)}</span></span>
        <span class="cp-stages" aria-label="${plural(jobs.length, ['job', 'jobs'], ['وظيفة واحدة', 'وظيفتين', 'وظايف', 'وظيفة'])}">${store.STAGES.filter(s => cnt[s]).map(s => html`<span class="cp-st" title="${stageLabel(s)}">${stageDot(s)}<span class="num">${num(cnt[s])}</span></span>`)}${jobs.length ? '' : html`<span class="faint small">${T('No jobs', 'مفيش وظايف')}</span>`}</span>
        <span class="cp-people small muted">${(c.contacts || []).length ? html`${icon('people', 14)}<span class="num">${num(c.contacts.length)}</span>` : ''}</span>
        <span class="cp-last small faint">${last ? rel(-store.daysBetween(store.iso(last))) : ''}</span>
        ${icon('chevron', 16)}</button></li>`;
    })}</ul>`;
  }

  function peopleList() {
    const ps = people().filter(p => (st.type === 'all' || p.type === st.type) && match(st.q, p.name, p.role, p.company, p.email));
    if (!people().length) return html`<div class="empty">${icon('people', 28)}<h2>${T('No people yet', 'مفيش ناس لسه')}</h2>
      <p>${T('Keep track of recruiters, hiring managers and people who can refer you.', 'سجّل الريكروترز ومديرين التوظيف والناس اللي ممكن يرشّحوك.')}</p>
      <button type="button" class="btn btn-primary" data-add>${icon('plus', 16)}${T('Add person', 'ضيف شخص')}</button></div>`;
    if (!ps.length) return html`<p class="empty muted">${T('Nobody matches.', 'مفيش حد بالمواصفات دي.')}</p>`;
    return html`<ul class="pp-rows" role="list">${ps.map(p => {
      const ds = p.last ? store.daysBetween(p.last) : null;
      const href = safeUrl(p.link);
      return html`<li class="pp-row">
        <span class="pp-av" style="--h:${hueOf(p.name)}" aria-hidden="true">${initials(p.name)}</span>
        <span class="pp-main"><strong>${p.name}</strong><span class="muted small">${[p.role || typeLabel(p.type), p.company].filter(Boolean).join(' · ')}</span></span>
        <span class="pill pp-type">${typeLabel(p.type)}</span>
        <span class="small ${ds != null && ds > 30 ? 'pp-stale' : 'muted'}">${ds == null ? T('Never contacted', 'لسه ماتواصلتش') : T('Contacted ', 'آخر تواصل ') + rel(-ds)}</span>
        <span class="pp-acts">
          ${p.email ? html`<a class="icon-btn" href="mailto:${p.email}" aria-label="${T('Email', 'إيميل')} ${p.name}">${icon('mail', 17)}</a>` : ''}
          ${href ? html`<a class="icon-btn" href="${href}" target="_blank" rel="noopener" aria-label="LinkedIn ${p.name}">${icon('link', 17)}</a>` : ''}
          <button type="button" class="btn btn-sm" data-contacted="${pkey(p)}">${icon('check', 14)}${T('Contacted today', 'اتواصلت النهارده')}</button>
          <button type="button" class="icon-btn" data-edit-person="${pkey(p)}" aria-label="${T('Edit', 'عدّل')} ${p.name}">${icon('edit', 16)}</button>
        </span></li>`;
    })}</ul>`;
  }

  el.addEventListener('input', debounce(e => {
    if (e.target.matches('[data-q]')) { st.q = e.target.value; const l = $('[data-list]', el); render(l, st.tab === 'companies' ? companiesList() : peopleList()); }
  }, 120));
  el.addEventListener('change', e => { if (e.target.matches('[data-type]')) { st.type = e.target.value; render($('[data-list]', el), peopleList()); } });
  el.addEventListener('click', e => {
    const t = e.target.closest('[data-tab]'); if (t) { st.tab = t.dataset.tab; st.q = ''; history.replaceState(null, '', st.tab === 'people' ? '#/companies/people' : '#/companies'); draw(); $(`[data-tab="${st.tab}"]`, el).focus(); return; }
    if (e.target.closest('[data-add]')) { st.tab === 'companies' ? editCompany() : editPerson(); return; }
    const c = e.target.closest('[data-company]'); if (c) { openCompany(c.dataset.company); return; }
    const k = e.target.closest('[data-contacted]'); if (k) { markContacted(k.dataset.contacted); return; }
    const ed = e.target.closest('[data-edit-person]'); if (ed) { const p = people().find(x => pkey(x) === ed.dataset.editPerson); if (p) editPerson(p); }
  });
  const onHash = () => { const want = location.hash.includes('people') ? 'people' : 'companies'; if (want !== st.tab && location.hash.startsWith('#/companies')) { st.tab = want; st.q = ''; draw(); } };
  addEventListener('hashchange', onHash);
  const offChange = store.on('change', () => { syncCompanies(); if (!el.contains(document.activeElement) || !document.activeElement.matches('[data-q]')) draw(); else render($('[data-list]', el), st.tab === 'companies' ? companiesList() : peopleList()); });
  draw();
  return () => { offChange(); removeEventListener('hashchange', onHash); };
}

function hueOf(n) { let h = 0; for (const c of String(n || '')) h = (h * 31 + c.charCodeAt(0)) % 360; return h; }
function initials(n) { return String(n || '?').trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase(); }
function pkey(p) { return p.src === 'company' ? 'c:' + p.companyId + ':' + p.idx : 'j:' + p.jobId; }

function markContacted(key) {
  const t = store.today();
  if (key.startsWith('c:')) {
    const [, cid, idx] = key.split(':'); const c = store.db.companies.find(x => String(x.id) === cid); if (!c) return;
    const contacts = c.contacts.slice(); contacts[+idx] = { ...contacts[+idx], last: t }; store.updateCompany(c.id, { contacts });
  } else store.updateJob(key.slice(2), { lastFollowUp: t });
  toast(T('Marked as contacted today', 'اتسجّل إنك اتواصلت النهارده'));
}

// ---------- تفاصيل شركة (لوحة جانبية) ----------
export function openCompany(id) {
  const c = store.db.companies.find(x => String(x.id) === String(id)); if (!c) return;
  const d = drawer({ title: c.name });
  const draw = () => {
    const cc = store.db.companies.find(x => String(x.id) === String(id)); if (!cc) { d.close(); return; }
    d.setTitle(cc.name);
    const jobs = jobsOf(cc); const site = safeUrl(cc.website);
    render(d.body, html`
      <div class="co-head">${logo(cc.name, 52)}<div><p class="muted">${[cc.industry, cc.location, cc.size ? T(cc.size + ' employees', cc.size + ' موظف') : ''].filter(Boolean).join(' · ') || T('Add the industry and city', 'ضيف المجال والمدينة')}${RV.ratingChip(cc)}</p>
        ${site ? html`<a href="${site}" target="_blank" rel="noopener" class="small">${icon('globe', 14)} ${site.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')}</a>` : ''}</div>
        <button type="button" class="btn btn-sm co-edit" data-edit>${icon('edit', 14)}${T('Edit', 'عدّل')}</button></div>
      ${cc.notes ? html`<p class="co-notes">${cc.notes}</p>` : ''}
      <section class="co-sec"><h3 class="section-title">${T('Jobs here', 'الوظايف هنا')} <span class="num faint">${num(jobs.length)}</span></h3>
        ${jobs.length ? html`<ul class="co-jobs" role="list">${jobs.map(j => html`<li><button type="button" class="co-job" data-job="${j.id}">${stageDot(j.status)}<span>${j.title}</span><span class="pill st-${j.status}">${stageLabel(j.status)}</span></button></li>`)}</ul>`
          : html`<p class="muted small">${T('No jobs at this company yet.', 'مفيش وظايف في الشركة دي لسه.')}</p>`}
        <button type="button" class="btn btn-sm" data-addjob>${icon('plus', 14)}${T('Add a job here', 'ضيف وظيفة هنا')}</button></section>
      <section class="co-sec"><h3 class="section-title">${T('People', 'الناس')} <span class="num faint">${num((cc.contacts || []).length)}</span></h3>
        ${(cc.contacts || []).length ? html`<ul class="pp-rows compact" role="list">${cc.contacts.map((p, i) => html`<li class="pp-row">
            <span class="pp-av" style="--h:${hueOf(p.name)}" aria-hidden="true">${initials(p.name)}</span>
            <span class="pp-main"><strong>${p.name}</strong><span class="muted small">${p.role || typeLabel(p.type)}</span></span>
            <span class="pp-acts">${p.email ? html`<a class="icon-btn" href="mailto:${p.email}" aria-label="${T('Email', 'إيميل')}">${icon('mail', 16)}</a>` : ''}
            <button type="button" class="icon-btn" data-pedit="${i}" aria-label="${T('Edit', 'عدّل')} ${p.name}">${icon('edit', 16)}</button></span></li>`)}</ul>`
          : html`<p class="muted small">${T('Who do you know here? A referral is the fastest way in.', 'تعرف حد هنا؟ الترشيح أسرع طريق للوظيفة.')}</p>`}
        <button type="button" class="btn btn-sm" data-padd>${icon('plus', 14)}${T('Add person', 'ضيف شخص')}</button></section>
      ${RV.section(cc)}
      <div class="co-danger"><button type="button" class="btn btn-ghost btn-sm" data-del>${icon('trash', 14)}${T('Delete company', 'امسح الشركة')}</button></div>`);
  };
  d.body.addEventListener('click', async e => {
    if (e.target.closest('[data-edit]')) editCompany(store.db.companies.find(x => String(x.id) === String(id)));
    const j = e.target.closest('[data-job]'); if (j) { d.close(); window.JHApp && JHApp.openJob(j.dataset.job); }
    if (e.target.closest('[data-addjob]')) { d.close(); window.JHApp && JHApp.addJob({ company: c.name }); }
    if (e.target.closest('[data-padd]')) editPerson({ company: c.name, companyId: c.id, src: 'company' }, true);
    const pe = e.target.closest('[data-pedit]'); if (pe) { const cc = store.db.companies.find(x => String(x.id) === String(id)); editPerson({ ...cc.contacts[+pe.dataset.pedit], company: cc.name, companyId: cc.id, idx: +pe.dataset.pedit, src: 'company' }); }
    if (e.target.closest('[data-del]')) {
      const cc = store.db.companies.find(x => String(x.id) === String(id));
      if (await confirmBox(T('Delete ' + cc.name + '? Jobs stay, only the company card and its people go.', 'تمسح ' + cc.name + '؟ الوظايف هتفضل، هيتمسح كارت الشركة والناس اللي فيه بس.'), { danger: true, ok: T('Delete', 'امسح') })) {
        const i = store.db.companies.indexOf(cc); store.removeCompany(cc.id); d.close();
        toast(T('Company deleted', 'اتمسحت الشركة'), { undo: () => { store.db.companies.splice(i, 0, cc); store.updateCompany(cc.id, {}); } });
      }
    }
  });
  RV.bind(d.body, () => store.db.companies.find(x => String(x.id) === String(id)));
  const off = store.on('change', draw);
  const close = d.close; d.close = () => { off(); close(); };
  draw();
  return d;
}

// ---------- فورم الشركة ----------
export function editCompany(c) {
  const isNew = !c;
  const m = modal({ title: isNew ? T('Add company', 'ضيف شركة') : T('Edit company', 'عدّل الشركة'), body: html`
    <form class="form" data-form novalidate>
      <div class="field"><label for="co-name">${T('Name', 'الاسم')}</label><input class="input" id="co-name" name="name" required value="${c ? c.name : ''}" autofocus></div>
      <div class="grid-2">
        <div class="field"><label for="co-ind">${T('Industry', 'المجال')}</label><input class="input" id="co-ind" name="industry" value="${c ? c.industry || '' : ''}" placeholder="${T('Fintech, e-commerce…', 'فينتك، تجارة إلكترونية…')}"></div>
        <div class="field"><label for="co-loc">${T('Location', 'المكان')}</label><input class="input" id="co-loc" name="location" value="${c ? c.location || '' : ''}"></div>
      </div>
      ${RV.formFields(c)}
      <div class="field"><label for="co-web">${T('Website', 'الموقع')}</label><input class="input" id="co-web" name="website" dir="ltr" value="${c ? c.website || '' : ''}" placeholder="example.com"></div>
      <div class="field"><label for="co-notes">${T('Notes', 'ملاحظات')}</label><textarea class="textarea" id="co-notes" name="notes">${c ? c.notes || '' : ''}</textarea></div>
      <p class="form-err" data-err role="alert" hidden></p>
      <div class="form-actions"><button type="button" class="btn" data-cancel>${T('Cancel', 'إلغاء')}</button><button type="submit" class="btn btn-primary">${isNew ? T('Add company', 'ضيف شركة') : T('Save', 'احفظ')}</button></div>
    </form>` });
  const f = $('[data-form]', m.el);
  $('[data-cancel]', m.el).onclick = () => m.close();
  f.onsubmit = e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f)); v.name = v.name.trim(); v.rating = v.rating ? +v.rating : '';
    const err = $('[data-err]', m.el);
    if (!v.name) { err.textContent = T('Write the company name.', 'اكتب اسم الشركة.'); err.hidden = false; $('#co-name', m.el).focus(); return; }
    const dup = store.db.companies.find(x => norm(x.name) === norm(v.name) && x !== c);
    if (dup) { err.textContent = T('This company already exists.', 'الشركة دي موجودة.'); err.hidden = false; return; }
    if (isNew) { const nc = store.ensureCompany(v.name); store.updateCompany(nc.id, v); toast(T('Company added', 'اتضافت الشركة')); }
    else {
      const old = c.name; store.updateCompany(c.id, v);
      // تغيير الاسم: الوظايف اللي باسمها القديم تتنقل معاه
      if (norm(old) !== norm(v.name)) store.db.jobs.filter(j => norm(j.company) === norm(old)).forEach(j => store.updateJob(j.id, { company: v.name }));
      toast(T('Saved', 'اتحفظ'));
    }
    m.close();
  };
  return m;
}

// ---------- فورم الشخص ----------
export function editPerson(p, fresh) {
  const isNew = !p || fresh || p.src === undefined && !p.name;
  p = p || {};
  const cos = store.db.companies.map(c => c.name);
  const m = modal({ title: isNew ? T('Add person', 'ضيف شخص') : T('Edit person', 'عدّل البيانات'), body: html`
    <form class="form" data-form novalidate>
      <div class="grid-2">
        <div class="field"><label for="pp-name">${T('Name', 'الاسم')}</label><input class="input" id="pp-name" name="name" value="${p.name || ''}" autofocus></div>
        <div class="field"><label for="pp-role">${T('Role', 'الوظيفة')}</label><input class="input" id="pp-role" name="role" value="${p.role || ''}" placeholder="${T('Talent partner', 'مسؤول توظيف')}"></div>
      </div>
      <div class="grid-2">
        <div class="field"><label for="pp-co">${T('Company', 'الشركة')}</label><input class="input" id="pp-co" name="company" list="pp-cos" value="${p.company || ''}" ${p.src === 'job' ? raw('readonly') : ''}>
          <datalist id="pp-cos">${cos.map(n => html`<option value="${n}"></option>`)}</datalist></div>
        <div class="field"><label for="pp-type">${T('Type', 'النوع')}</label><select class="select" id="pp-type" name="type">${TYPES.map(t => html`<option value="${t}" ${(p.type || 'recruiter') === t ? raw('selected') : ''}>${typeLabel(t)}</option>`)}</select></div>
      </div>
      <div class="grid-2">
        <div class="field"><label for="pp-mail">${T('Email', 'الإيميل')}</label><input class="input" id="pp-mail" name="email" type="email" dir="ltr" value="${p.email || ''}"></div>
        <div class="field"><label for="pp-link">LinkedIn</label><input class="input" id="pp-link" name="link" dir="ltr" value="${p.link || ''}" placeholder="linkedin.com/in/…"></div>
      </div>
      <div class="field"><label for="pp-last">${T('Last contacted', 'آخر تواصل')}</label><input class="input" id="pp-last" name="last" type="date" value="${p.last || ''}"></div>
      <div class="field"><label for="pp-notes">${T('Notes', 'ملاحظات')}</label><textarea class="textarea" id="pp-notes" name="notes">${p.notes || ''}</textarea></div>
      <p class="form-err" data-err role="alert" hidden></p>
      <div class="form-actions">${!isNew && p.src === 'company' ? html`<button type="button" class="btn btn-ghost" data-del>${icon('trash', 14)}${T('Delete', 'امسح')}</button>` : ''}
        <span class="grow"></span><button type="button" class="btn" data-cancel>${T('Cancel', 'إلغاء')}</button><button type="submit" class="btn btn-primary">${isNew ? T('Add person', 'ضيف') : T('Save', 'احفظ')}</button></div>
    </form>` });
  const f = $('[data-form]', m.el);
  $('[data-cancel]', m.el).onclick = () => m.close();
  const del = $('[data-del]', m.el);
  if (del) del.onclick = async () => {
    if (!(await confirmBox(T('Delete ' + p.name + '?', 'تمسح ' + p.name + '؟'), { danger: true, ok: T('Delete', 'امسح') }))) return;
    const c = store.db.companies.find(x => String(x.id) === String(p.companyId)); if (!c) return;
    const contacts = c.contacts.slice(); const [gone] = contacts.splice(p.idx, 1); store.updateCompany(c.id, { contacts }); m.close();
    toast(T('Deleted', 'اتمسح'), { undo: () => { const cs = c.contacts.slice(); cs.splice(p.idx, 0, gone); store.updateCompany(c.id, { contacts: cs }); } });
  };
  f.onsubmit = e => {
    e.preventDefault();
    const v = Object.fromEntries(new FormData(f)); v.name = String(v.name || '').trim(); v.company = String(v.company || p.company || '').trim();
    const err = $('[data-err]', m.el);
    if (!v.name) { err.textContent = T('Write the name.', 'اكتب الاسم.'); err.hidden = false; $('#pp-name', m.el).focus(); return; }
    if (!v.company) { err.textContent = T('Pick the company this person works at.', 'اختار الشركة اللي بيشتغل فيها.'); err.hidden = false; $('#pp-co', m.el).focus(); return; }
    const rec = { name: v.name, role: v.role || '', type: v.type, email: (v.email || '').trim(), link: (v.link || '').trim(), last: v.last || '', notes: v.notes || '' };
    if (p.src === 'job' && !isNew) {
      // جهة اتصال متسجلة على وظيفة: ننقلها للشركة ونسيب الوظيفة زي ما هي
      store.updateJob(p.jobId, { contactName: rec.name, contactEmail: rec.email, contactLink: rec.link, lastFollowUp: rec.last || undefined });
      const c = store.ensureCompany(v.company); const contacts = (c.contacts || []).concat({ ...rec }); store.updateCompany(c.id, { contacts });
    } else if (!isNew && p.src === 'company') {
      const c = store.db.companies.find(x => String(x.id) === String(p.companyId));
      if (norm(c.name) === norm(v.company)) { const contacts = c.contacts.slice(); contacts[p.idx] = rec; store.updateCompany(c.id, { contacts }); }
      else { const contacts = c.contacts.slice(); contacts.splice(p.idx, 1); store.updateCompany(c.id, { contacts }); const n = store.ensureCompany(v.company); store.updateCompany(n.id, { contacts: (n.contacts || []).concat(rec) }); }
    } else { const c = store.ensureCompany(v.company); store.updateCompany(c.id, { contacts: (c.contacts || []).concat(rec) }); }
    toast(isNew ? T('Person added', 'اتضاف') : T('Saved', 'اتحفظ'));
    m.close();
  };
  return m;
}
