// offers.js — «العروض»: مقارنة العروض بأوزان إنت بتحددها، تحويل العملة، ميعاد القرار، و«لو غيّرت الأولويات؟».
// + نقل التدريبات القديمة لوظايف (type: internship) — migrateInternships().
import * as store from '../store.js';
import { T, isAr, num, fmtDate, rel, stageLabel } from '../i18n.js';
import { html, render, icon, raw, toast, logo, $, $$ } from '../ui.js';
import { CRITERIA, CURRENCIES, scoreOffers, monthly, guessCur, parseSalary, guessPer, internshipToJob } from '../reminders.js';

const LABEL = {
  salary: () => T('Pay', 'المرتب'), growth: () => T('Growth', 'التطوّر'), team: () => T('Team & manager', 'الفريق والمدير'),
  benefits: () => T('Benefits', 'المزايا'), remote: () => T('Remote', 'الشغل من البيت'), commute: () => T('Commute', 'المواصلات'),
};
const HINT = {
  salary: () => T('Monthly, in your currency', 'شهري، بعملتك'), growth: () => T('Learning & promotion', 'هتتعلم وتترقى قد إيه'),
  team: () => T('People you will work with', 'الناس اللي هتشتغل معاهم'), benefits: () => T('Insurance, leave, perks', 'تأمين، إجازات، مزايا'),
  remote: () => T('Yes / hybrid / no', 'كامل / هجين / لأ'), commute: () => T('Shorter is better', 'كل ما يقل أحسن'),
};

export const baseCur = () => store.pref('offerCurrency', 'EGP');
export function savedWeights() { const o = {}; CRITERIA.forEach(([k, d]) => { const v = store.pref('offerW_' + k, null); o[k] = v == null || isNaN(+v) ? d : +v; }); return o; }
export function offerJobs() {
  const withIv = !!store.pref('offersInterview', false);
  return store.db.jobs.filter(j => !j.archived && (j.status === 'offer' || (withIv && j.status === 'interview')));
}
export function ensureOffer(j) {
  if (j.offer && typeof j.offer === 'object') return j.offer;
  return { base: parseSalary(j.salary), cur: guessCur(j.salary) || baseCur(), per: guessPer(j.salary) };
}

// ---------- التدريبات → الوظايف (مرة واحدة، ومن غير تكرار) ----------
export function migrateInternships() {
  const list = store.db.internships || [];
  if (!list.length) return 0;
  const have = new Set(store.db.jobs.filter(j => j.fromInternship != null).map(j => String(j.fromInternship)));
  let n = 0;
  list.forEach(it => {
    if (!it || it.migrated || have.has(String(it.id))) { if (it) it.migrated = true; return; }
    const j = internshipToJob(it, store.nextId(store.db.jobs));
    store.db.jobs.push(Object.assign(j, { history: [{ status: j.status, at: Date.now() }] }));
    store.ensureCompany(j.company);
    it.migrated = true; n++;
  });
  if (n) { store.save(true); store.emit('change', { kind: 'job', migrated: n }); }
  return n;
}
export const isInternship = j => j && (j.type === 'internship' || j.fromInternship != null);

// ---------- الشاشة ----------
const fmtMoney = (v, cur) => v == null ? '—' : num(Math.round(v)) + ' ' + cur;

function decideChip(j) {
  const d = j.offer && j.offer.decide; if (!d) return '';
  const days = store.daysBetween(new Date(), store.parse(d));
  const cls = days < 0 ? 'late' : days <= 2 ? 'soon' : '';
  const txt = days < 0 ? T('Decision date passed', 'ميعاد القرار فات') : days === 0 ? T('Decide today', 'القرار النهارده')
    : T(`Decide in ${days} ${days === 1 ? 'day' : 'days'}`, `القرار ${rel(days)}`);
  return html`<span class="of-due ${cls}">${icon('clock', 14)}${txt}</span>`;
}

function weightsPanel(w, dirty) {
  return html`<section class="card card-pad of-weights" aria-labelledby="ofw-h">
    <div class="of-wh"><h2 id="ofw-h" class="section-title">${T('What matters to you', 'إيه اللي يهمك')}</h2>
      ${dirty ? html`<span class="of-what">${T('Trying new weights — the ranking below shows the change', 'بتجرّب أوزان جديدة — الترتيب تحت بيوريك الفرق')}</span>` : ''}</div>
    <p class="muted small">${T('0 = ignore, 5 = matters most. Move a slider to see how the ranking changes.', '٠ = مش فارق، ٥ = أهم حاجة. حرّك أي مؤشر وشوف الترتيب بيتغيّر إزاي.')}</p>
    <div class="of-sliders">${CRITERIA.map(([k]) => html`<label class="of-sl">
        <span class="of-sl-t"><b>${LABEL[k]()}</b><span class="faint small">${HINT[k]()}</span></span>
        <input type="range" min="0" max="5" step="1" value="${w[k]}" data-w="${k}" aria-label="${LABEL[k]()}">
        <output class="num" data-wo="${k}">${num(w[k])}</output></label>`)}</div>
    <div class="of-wact" ${dirty ? '' : 'hidden'}>
      <button type="button" class="btn btn-primary btn-sm" data-act="wsave">${T('Save these weights', 'احفظ الأوزان دي')}</button>
      <button type="button" class="btn btn-sm" data-act="wreset">${T('Back to my weights', 'رجّع أوزاني')}</button></div>
  </section>`;
}

function editForm(j) {
  const o = ensureOffer(j), cur = baseCur();
  const sel = (k, opts, v) => html`<select class="select" data-of="${k}" id="of-${j.id}-${k}">${opts.map(([a, b]) => html`<option value="${a}" ${String(v ?? '') === String(a) ? 'selected' : ''}>${b}</option>`)}</select>`;
  const rate = o.cur && o.cur !== cur;
  const stars = (k) => sel(k, [['', '—'], ...[1, 2, 3, 4, 5].map(n => [n, num(n) + ' / ' + num(5)])], o[k]);
  return html`<form class="of-form" data-job="${j.id}" onsubmit="return false">
    <div class="of-fgrid">
      <div class="field"><label for="of-${j.id}-base">${T('Salary', 'المرتب')}</label>
        <div class="of-money"><input class="input num" type="number" min="0" step="any" inputmode="decimal" id="of-${j.id}-base" data-of="base" value="${o.base ?? ''}">
          ${sel('cur', CURRENCIES.map(c => [c, c]), o.cur || cur)}${sel('per', [['month', T('/ month', '/ شهر')], ['year', T('/ year', '/ سنة')]], o.per || 'month')}</div></div>
      ${rate ? html`<div class="field"><label for="of-${j.id}-rate">${T(`1 ${o.cur} = ? ${cur}`, `١ ${o.cur} = كام ${cur}؟`)}</label>
        <input class="input num" type="number" min="0" step="any" id="of-${j.id}-rate" data-of="rate" value="${o.rate ?? ''}"></div>` : ''}
      <div class="field"><label for="of-${j.id}-bonus">${T('Yearly bonus', 'البونص في السنة')}</label><input class="input num" type="number" min="0" step="any" id="of-${j.id}-bonus" data-of="bonus" value="${o.bonus ?? ''}"></div>
      <div class="field"><label for="of-${j.id}-remote">${LABEL.remote()}</label>${sel('remote', [['', '—'], ['yes', T('Fully remote', 'من البيت كامل')], ['hybrid', T('Hybrid', 'هجين')], ['no', T('On-site', 'من المكتب')]], o.remote)}</div>
      <div class="field"><label for="of-${j.id}-commute">${T('Commute (minutes, one way)', 'المواصلات (دقيقة، رايح بس)')}</label><input class="input num" type="number" min="0" step="5" id="of-${j.id}-commute" data-of="commute" value="${o.commute ?? ''}"></div>
      <div class="field"><label for="of-${j.id}-growth">${LABEL.growth()}</label>${stars('growth')}</div>
      <div class="field"><label for="of-${j.id}-team">${LABEL.team()}</label>${stars('team')}</div>
      <div class="field"><label for="of-${j.id}-benefits">${LABEL.benefits()}</label>${stars('benefits')}</div>
      <div class="field"><label for="of-${j.id}-start">${T('Start date', 'تاريخ البداية')}</label><input class="input" type="date" id="of-${j.id}-start" data-of="start" value="${o.start || ''}"></div>
      <div class="field"><label for="of-${j.id}-decide">${T('Answer by', 'آخر ميعاد للرد')}</label><input class="input" type="date" id="of-${j.id}-decide" data-of="decide" value="${o.decide || ''}"></div>
    </div></form>`;
}

function offerCard(r, i, prevRank, best, open) {
  const j = r.job, cur = baseCur();
  const move = prevRank == null || prevRank === i ? '' : prevRank > i
    ? html`<span class="of-move up" title="${T('Moved up', 'طلع')}">▲ ${num(prevRank - i)}</span>`
    : html`<span class="of-move down" title="${T('Moved down', 'نزل')}">▼ ${num(i - prevRank)}</span>`;
  return html`<li class="of-card card ${best ? 'best' : ''}" data-id="${j.id}">
    <div class="of-top">
      <span class="of-rank num" aria-label="${T('Rank', 'الترتيب')} ${i + 1}">${num(i + 1)}</span>
      ${logo(j.company, 40)}
      <div class="of-name"><button type="button" class="linkish of-title" data-open="${j.id}">${j.title}</button>
        <span class="muted small">${j.company}${j.location ? ' · ' + j.location : ''}</span>
        <span class="of-meta">${j.status !== 'offer' ? html`<span class="pill st-${j.status}">${stageLabel(j.status)}</span>` : ''}${decideChip(j)}${best ? html`<span class="of-best">${T('Best for your priorities', 'الأنسب لأولوياتك')}</span>` : ''}${move}</span></div>
      <div class="of-score"><b class="num">${r.score == null ? '—' : num(r.score)}</b><span class="faint small">/ ${num(100)}</span></div>
    </div>
    <div class="of-bar" role="img" aria-label="${T('Score breakdown', 'تفاصيل النقاط')}">${r.rows.map(x => html`<i class="c-${x.k}${x.guess ? ' guess' : ''}" style="width:${x.pts}%" title="${LABEL[x.k]()}: ${x.pts}${x.guess ? ' (' + T('not filled — counted as average', 'مش متسجّل — اتحسب متوسط') + ')' : ''}"></i>`)}</div>
    <dl class="of-facts">
      <div><dt>${T('Monthly pay', 'المرتب الشهري')}</dt><dd class="num">${fmtMoney(r.monthly, cur)}</dd></div>
      ${r.rows.map(x => html`<div class="${x.guess ? 'guess' : ''}"><dt><span class="sw c-${x.k}"></span>${LABEL[x.k]()}</dt><dd class="num">${x.guess ? '~' : '+'}${num(x.pts)}</dd></div>`)}
    </dl>
    ${r.missingRate ? html`<p class="of-warn">${icon('flag', 14)}${T(`Add the exchange rate to ${cur} so the salary counts.`, `حط سعر التحويل لـ ${cur} علشان المرتب يدخل في المقارنة.`)}</p>` : ''}
    ${r.score == null ? html`<p class="muted small">${T('Fill in the details to score this offer.', 'املا التفاصيل علشان العرض ده ياخد نقاط.')}</p>`
      : r.missing.length ? html`<p class="of-miss muted small">${T('Not filled yet (counted as average): ', 'لسه مش متسجّل (اتحسب متوسط): ')}${r.missing.map(k => LABEL[k]()).join(T(', ', '، '))}</p>` : ''}
    <details class="of-edit" ${open ? 'open' : ''} data-det="${j.id}"><summary>${icon('edit', 14)}${T('Offer details', 'تفاصيل العرض')}</summary>${editForm(j)}</details>
  </li>`;
}

function emptyState() {
  const iv = store.db.jobs.filter(j => !j.archived && j.status === 'interview');
  return html`<div class="empty of-empty card">
    <span class="of-empty-i">${icon('money', 26)}</span>
    <h2>${T('No offers to compare yet', 'لسه مفيش عروض تقارن بينها')}</h2>
    <p>${T('When a company makes you an offer, move the job to “Offer”. You can then compare pay, growth, team and commute side by side — weighted by what matters to you.', 'لما شركة تبعتلك عرض، انقل الوظيفة لمرحلة «عرض». ساعتها تقارن المرتب والتطوّر والفريق والمواصلات جنب بعض، بالأوزان اللي تهمك.')}</p>
    ${iv.length ? html`<div class="of-iv"><p class="small muted">${T('Jobs at interview stage:', 'وظايف في مرحلة المقابلة:')}</p>
      <ul>${iv.map(j => html`<li><span>${logo(j.company, 28)}<b>${j.title}</b><span class="muted small">${j.company}</span></span>
        <button type="button" class="btn btn-sm" data-mark="${j.id}">${T('Got an offer', 'جالي عرض')}</button></li>`)}</ul></div>`
      : html`<a class="btn btn-primary" href="#/jobs">${T('Go to jobs', 'روح للوظايف')}</a>`}
  </div>`;
}

export function mount(el, { app }) {
  let temp = null;            // أوزان «لو؟» مؤقتة (مش محفوظة)
  let openIds = new Set();
  migrateInternships();
  function ranking() {
    const saved = savedWeights(), w = temp || saved, cur = baseCur();
    const dirty = !!temp && CRITERIA.some(([k]) => temp[k] !== saved[k]);
    const list = offerJobs();
    const res = scoreOffers(list, w, cur);
    const base = dirty ? scoreOffers(list, saved, cur).map(r => String(r.job.id)) : null;
    const best = res.length > 1 && res[0].score != null && (res[1].score == null || res[0].score > res[1].score) ? String(res[0].job.id) : null;
    return { saved, w, cur, dirty, list, res, base, best };
  }
  const listItems = (res, base, best) => res.map((r, i) => offerCard(r, i, base ? base.indexOf(String(r.job.id)) : null, best === String(r.job.id), openIds.has(String(r.job.id)) || (r.score == null && res.length <= 3)));
  function paintList() {
    const ol = $('.of-list', el); if (!ol) return paint();
    const { res, base, best } = ranking();
    render(ol, html`${listItems(res, base, best)}`);
  }
  function paint() {
    const { w, cur, dirty, list, res, base, best } = ranking();
    const focus = document.activeElement && el.contains(document.activeElement) ? (document.activeElement.dataset.w ? '[data-w="' + document.activeElement.dataset.w + '"]' : document.activeElement.id ? '#' + CSS.escape(document.activeElement.id) : null) : null;
    render(el, html`
      <div class="of-head">
        <p class="muted">${T('Compare offers side by side, weighted by what matters to you. Scores are out of 100.', 'قارن العروض جنب بعض بالأوزان اللي تهمك. النقاط من ١٠٠.')}</p>
        <div class="of-tools">
          <label class="of-inline"><span class="small muted">${T('Your currency', 'عملتك')}</span>
            <select class="select select-sm" id="of-cur">${CURRENCIES.map(c => html`<option ${c === cur ? 'selected' : ''}>${c}</option>`)}</select></label>
          <label class="of-inline of-chk"><input type="checkbox" id="of-iv" ${store.pref('offersInterview', false) ? 'checked' : ''}> ${T('Include interviews', 'ضيف وظايف المقابلات')}</label>
          ${list.length ? html`<button type="button" class="btn btn-sm" data-act="print">${icon('download', 15)}${T('Print / PDF', 'اطبع / PDF')}</button>` : ''}
        </div>
      </div>
      ${!list.length ? emptyState() : html`<div class="of-grid">
        <ol class="of-list" aria-label="${T('Ranked offers', 'العروض مترتبة')}">${listItems(res, base, best)}</ol>
        <aside class="of-side">${weightsPanel(w, dirty)}
          <div class="card card-pad of-legend"><h2 class="section-title">${T('How the score works', 'النقاط بتتحسب إزاي')}</h2>
            <p class="small muted">${T('Each criterion becomes 0–1 (pay is relative to the best offer), then a weighted average × 100. Anything you haven’t filled in counts as average, so missing info neither wins nor loses.', 'كل معيار بيتحوّل من ٠ لـ ١ (المرتب بالنسبة لأعلى عرض)، وبعدين متوسط موزون × ١٠٠. أي حاجة مش متسجّلة بتتحسب متوسط، علشان النقص مايكسّبش العرض ولا يخسّره.')}</p>
            <ul class="of-keys">${CRITERIA.map(([k]) => html`<li><span class="sw c-${k}"></span>${LABEL[k]()}</li>`)}</ul></div>
        </aside></div>`}`);
    if (focus) { const f = $(focus, el); if (f) f.focus(); }
  }

  // المؤشرات: مانعيدش رسم اللوحة كلها (علشان السحب مايتقطعش) — بس القايمة والأرقام
  el.addEventListener('input', e => {
    const s = e.target.closest('[data-w]'); if (!s) return;
    temp = { ...(temp || savedWeights()), [s.dataset.w]: +s.value };
    const saved = savedWeights(), dirty = CRITERIA.some(([k]) => temp[k] !== saved[k]);
    const o = $(`[data-wo="${s.dataset.w}"]`, el); if (o) o.textContent = num(+s.value);
    const act = $('.of-wact', el); if (act) act.hidden = !dirty;
    const wh = $('.of-wh', el); if (wh) { let n = $('.of-what', wh); if (dirty && !n) { n = document.createElement('span'); n.className = 'of-what'; n.textContent = T('Trying new weights — the ranking below shows the change', 'بتجرّب أوزان جديدة — الترتيب تحت بيوريك الفرق'); wh.appendChild(n); } if (!dirty && n) n.remove(); }
    if (!dirty) temp = null;
    paintList();
  });
  el.addEventListener('change', e => {
    const t = e.target;
    if (t.id === 'of-cur') { store.setPref('offerCurrency', t.value); paint(); return; }
    if (t.id === 'of-iv') { store.setPref('offersInterview', t.checked); paint(); return; }
    const f = t.closest('.of-form'); if (!f || !t.dataset.of) return;
    const j = store.job(f.dataset.job); if (!j) return;
    const o = { ...ensureOffer(j) }; let v = t.value;
    if (['base', 'bonus', 'commute', 'rate'].includes(t.dataset.of)) v = v === '' ? null : Math.max(0, +v);
    if (['growth', 'team', 'benefits'].includes(t.dataset.of)) v = v === '' ? null : +v;
    o[t.dataset.of] = v;
    openIds.add(String(j.id));
    store.updateJob(j.id, { offer: o });
  });
  el.addEventListener('toggle', e => { const d = e.target.closest && e.target.closest('details[data-det]'); if (!d) return; d.open ? openIds.add(d.dataset.det) : openIds.delete(d.dataset.det); }, true);
  el.addEventListener('click', e => {
    const t = e.target;
    const op = t.closest('[data-open]'); if (op) { app.openJob(op.dataset.open); return; }
    const mk = t.closest('[data-mark]'); if (mk) { const id = mk.dataset.mark; const prev = store.job(id).status; store.setStatus(id, 'offer'); openIds.add(String(id));
      toast(T('Moved to Offer — add the details', 'اتنقلت لـ«عرض» — ضيف التفاصيل'), { undo: () => store.setStatus(id, prev) }); return; }
    const a = t.closest('[data-act]'); if (!a) return;
    if (a.dataset.act === 'wsave') { CRITERIA.forEach(([k]) => store.setPref('offerW_' + k, temp[k])); temp = null; paint(); toast(T('Weights saved', 'الأوزان اتحفظت')); }
    if (a.dataset.act === 'wreset') { temp = null; paint(); }
    if (a.dataset.act === 'print') { document.body.classList.add('print-offers'); window.print(); setTimeout(() => document.body.classList.remove('print-offers'), 500); }
  });
  const off = store.on('change', paint);
  const offP = store.on('pref', ({ key }) => { if (/^offer/.test(key)) paint(); });
  paint();
  return () => { off(); offP(); };
}
