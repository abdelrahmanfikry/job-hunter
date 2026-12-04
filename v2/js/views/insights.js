// insights.js — التحليلات: أرقام حقيقية من بياناتك بس، ولو البيانات قليلة بنقول كده بصراحة.
import * as store from '../store.js';
import { T, isAr, num, fmtDate, rel, stageLabel, plural } from '../i18n.js';
import { html, render, raw, toast, logo } from '../ui.js';

const STAGES = ['saved', 'applied', 'interview', 'offer', 'rejected'];
const PERIODS = () => [['30', T('30 days', '٣٠ يوم')], ['90', T('90 days', '٩٠ يوم')], ['all', T('All time', 'من الأول')]];

// تاريخ الإرسال: dateApplied أو أول مرة اتنقلت لـ applied في السجل
export function sentDate(j) {
  if (j.dateApplied) return store.parse(j.dateApplied);
  const h = (j.history || []).find(x => x.status === 'applied');
  return h ? new Date(h.at) : null;
}
export function inPeriod(list, period, now = new Date()) {
  if (period === 'all') return list;
  const from = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (+period - 1));
  return list.filter(j => { const d = sentDate(j); return d && d >= from; });
}
// أول رد = أول انتقال من applied لأي مرحلة بعدها (غير لو «محدش رد» اتعلّمت يدوي)
export function daysToReply(j) {
  const sd = sentDate(j); if (!sd) return null;
  const h = (j.history || []).filter(x => x.at && ['interview', 'offer', 'rejected'].includes(x.status) && !(x.status === 'rejected' && j.ghosted))
    .sort((a, b) => a.at - b.at)[0];
  if (!h) return null;
  const d = store.daysBetween(sd, new Date(h.at));
  return d != null && d >= 0 ? d : null;
}
export function compute(period = '30', now = new Date()) {
  const all = store.db.jobs.filter(j => !j.archived);
  const sentAll = all.filter(j => j.status !== 'saved');
  const sent = inPeriod(sentAll, period, now);
  const s = store.stats(sent);
  const replyDays = sent.map(daysToReply).filter(d => d != null);
  const avgReply = replyDays.length >= 2 ? Math.round(replyDays.reduce((a, b) => a + b, 0) / replyDays.length * 10) / 10 : null;
  // كل أسبوع من آخر 12 (بيبدأ بيوم بداية الأسبوع)
  const ws = +store.pref('weekStart', 6), back = (now.getDay() - (isNaN(ws) ? 6 : ws) + 7) % 7;
  const thisStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back);
  const weeks = [...Array(12)].map((_, i) => {
    const st = new Date(thisStart.getFullYear(), thisStart.getMonth(), thisStart.getDate() - (11 - i) * 7);
    const en = new Date(st.getFullYear(), st.getMonth(), st.getDate() + 7);
    return { start: st, n: sentAll.filter(j => { const d = sentDate(j); return d && d >= st && d < en; }).length };
  });
  // المصادر
  const src = {};
  sent.forEach(j => {
    let k = String(j.source || '').trim();
    if (!k && j.url) { try { k = new URL(j.url).hostname.replace(/^www\./, ''); } catch (_) {} }
    k = k || T('Unknown', 'مش معروف');
    const o = src[k] = src[k] || { name: k, sent: 0, replied: 0, interview: 0 };
    o.sent++; if (j.status !== 'applied' && !(j.status === 'rejected' && j.ghosted)) o.replied++; if (store.reached(j, 'interview')) o.interview++;
  });
  const sources = Object.values(src).sort((a, b) => b.sent - a.sent || b.interview - a.interview);
  // «محدش رد»: applied ومفيش تغيير من N يوم
  const N = +store.pref('ghostDays', 21) || 21;
  const ghosts = all.filter(j => j.status === 'applied').map(j => {
    const last = Math.max(...[(sentDate(j) || new Date(0)).getTime(), ...(j.history || []).map(h => h.at || 0), store.parse(j.lastFollowUp)?.getTime() || 0, store.parse(j.ghostCheck)?.getTime() || 0]);
    return { job: j, days: store.daysBetween(new Date(last), now) };
  }).filter(x => x.days >= N).sort((a, b) => b.days - a.days);
  return { period, sent: sent.length, s, avgReply, replySamples: replyDays.length, weeks, sources, ghosts, ghostDays: N, counts: store.counts(all), total: all.length };
}

function kpis(d) {
  const k = (label, value, note) => html`<div class="kpi card"><span class="kpi-l small muted">${label}</span><b class="kpi-v num">${value}</b>${note ? html`<span class="kpi-n small faint">${note}</span>` : ''}</div>`;
  const pct = v => isAr() ? num(v) + '٪' : v + '%';
  return html`<div class="kpis">
    ${k(T('Applications sent', 'تقديمات اتبعتت'), num(d.sent), '')}
    ${k(T('Reply rate', 'نسبة الرد'), d.sent ? pct(d.s.replyRate) : '—', d.sent ? T(`${d.s.replied} replied`, `${num(d.s.replied)} اترد عليهم`) : '')}
    ${k(T('Interview rate', 'وصل لمقابلة'), d.sent ? pct(d.s.interviewRate) : '—', d.sent ? T(`${d.s.interviews} interviews`, `${num(d.s.interviews)} مقابلة`) : '')}
    ${k(T('Offers', 'عروض'), num(d.s.offers), d.sent ? pct(d.s.offerRate) : '')}
    ${k(T('Days to first reply', 'أيام لحد أول رد'), d.avgReply != null ? num(d.avgReply) : '—', d.avgReply != null ? T(`average of ${d.replySamples}`, `متوسط ${num(d.replySamples)}`) : T('Not enough data yet', 'لسه البيانات مش كفاية'))}
  </div>`;
}

function funnel(d) {
  const rows = [['sent', T('Sent', 'اتبعتت'), d.sent, 'applied'], ['replied', T('Replied', 'اترد عليها'), d.s.replied, 'saved'], ['interview', T('Interview', 'مقابلة'), d.s.interviews, 'interview'], ['offer', T('Offer', 'عرض'), d.s.offers, 'offer']];
  const max = Math.max(1, d.sent);
  return html`<section class="card card-pad" aria-labelledby="fn-h"><h2 id="fn-h" class="section-title">${T('Funnel', 'مراحل الوصول')}</h2>
    ${d.sent ? html`<ol class="funnel">${rows.map(([k, label, n, st], i) => html`<li class="fn-row" data-k="${k}">
        <span class="fn-l">${label}</span>
        <span class="fn-bar"><i class="st-${st}" style="width:${Math.max(n ? 3 : 0, Math.round(n / max * 100))}%"></i></span>
        <span class="fn-n num">${num(n)}</span>
        <span class="fn-p small muted num">${i ? (isAr() ? num(Math.round(n / max * 100)) + '٪' : Math.round(n / max * 100) + '%') : ''}</span></li>`)}</ol>`
      : html`<p class="muted small">${T('No applications sent in this period.', 'مفيش تقديمات اتبعتت في الفترة دي.')}</p>`}
  </section>`;
}

function weekly(d) {
  const max = Math.max(1, ...d.weeks.map(w => w.n));
  const W = 360, H = 120, gap = 6, bw = (W - gap * 11) / 12;
  const rtl = isAr();
  const bars = d.weeks.map((w, i) => {
    const h = w.n ? Math.max(4, Math.round(w.n / max * (H - 22))) : 2;
    const x = rtl ? W - (i + 1) * bw - i * gap : i * (bw + gap);
    return `<g><rect x="${x.toFixed(1)}" y="${H - 16 - h}" width="${bw.toFixed(1)}" height="${h}" rx="3" class="${i === 11 ? 'wk-now' : w.n ? 'wk' : 'wk-0'}"><title>${fmtDate(w.start)}: ${w.n}</title></rect>${w.n ? `<text x="${(x + bw / 2).toFixed(1)}" y="${H - 20 - h}" text-anchor="middle" class="wk-t">${num(w.n)}</text>` : ''}</g>`;
  }).join('');
  const total = d.weeks.reduce((a, w) => a + w.n, 0);
  return html`<section class="card card-pad" aria-labelledby="wk-h"><div class="ribbon-head"><h2 id="wk-h" class="section-title">${T('Applications per week', 'التقديمات كل أسبوع')}</h2>
      <span class="small muted">${T('Last 12 weeks', 'آخر ١٢ أسبوع')} · ${num(total)}</span></div>
    <svg class="weeks" viewBox="0 0 ${W} ${H}" role="img" aria-label="${T('Applications per week, last 12 weeks', 'التقديمات كل أسبوع في آخر ١٢ أسبوع')}">${raw(bars)}
      <line x1="0" x2="${W}" y1="${H - 15}" y2="${H - 15}" class="wk-axis"/></svg>
    <div class="weeks-axis small faint"><span>${fmtDate(d.weeks[0].start)}</span><span>${T('This week', 'الأسبوع ده')}</span></div>
    <table class="sr"><caption>${T('Applications per week', 'التقديمات كل أسبوع')}</caption><tbody>${d.weeks.map(w => html`<tr><th>${fmtDate(w.start)}</th><td>${w.n}</td></tr>`)}</tbody></table>
  </section>`;
}

function sources(d) {
  if (!d.sources.length) return '';
  const pct = (a, b) => b ? (isAr() ? num(Math.round(a / b * 100)) + '٪' : Math.round(a / b * 100) + '%') : '—';
  return html`<section class="card card-pad" aria-labelledby="sr-h"><h2 id="sr-h" class="section-title">${T('Where it works', 'منين بيجيلك رد')}</h2>
    <table class="tbl"><thead><tr><th>${T('Source', 'المصدر')}</th><th class="num">${T('Sent', 'اتبعت')}</th><th class="num">${T('Reply', 'رد')}</th><th class="num">${T('Interview', 'مقابلة')}</th></tr></thead>
    <tbody>${d.sources.map(s => html`<tr><td>${s.name}</td><td class="num">${num(s.sent)}</td><td class="num">${pct(s.replied, s.sent)}</td><td class="num">${pct(s.interview, s.sent)}</td></tr>`)}</tbody></table>
  </section>`;
}

function ghosts(d) {
  return html`<section class="card card-pad" aria-labelledby="gh-h"><div class="ribbon-head"><h2 id="gh-h" class="section-title">${T('No reply yet', 'محدش رد لسه')}</h2>
      <span class="small muted">${T(`Quiet for ${d.ghostDays}+ days`, `ساكتين من ${num(d.ghostDays)} يوم أو أكتر`)}</span></div>
    ${d.ghosts.length ? html`<ul class="gh-list">${d.ghosts.map(({ job, days }) => html`<li class="gh-row" data-id="${job.id}">
        ${logo(job.company, 32)}<button type="button" class="gh-t linkish" data-a="open" data-id="${job.id}"><b>${job.company}</b><span class="small muted">${job.title} · ${T(`${days} days quiet`, `ساكتة من ${num(days)} يوم`)}</span></button>
        <span class="gh-a"><button type="button" class="btn btn-sm" data-a="ghost" data-id="${job.id}">${T('Mark rejected', 'اعتبرها مرفوضة')}</button>
        <button type="button" class="btn btn-sm btn-ghost" data-a="wait" data-id="${job.id}">${T('Still waiting', 'لسه مستني')}</button></span></li>`)}</ul>`
      : html`<p class="small muted">${T('Nothing has gone quiet for that long.', 'مفيش تقديم ساكت للمدة دي.')}</p>`}
  </section>`;
}

function stagesBreak(d) {
  const max = Math.max(1, ...STAGES.map(s => d.counts[s]));
  return html`<section class="card card-pad" aria-labelledby="st-h"><h2 id="st-h" class="section-title">${T('Jobs by stage', 'الوظايف حسب المرحلة')}</h2>
    <ul class="stg">${STAGES.map(s => html`<li><span class="dot st-${s}"></span><span class="stg-l">${stageLabel(s)}</span>
      <span class="stg-b"><i class="st-${s}" style="width:${Math.round(d.counts[s] / max * 100)}%"></i></span><b class="num">${num(d.counts[s])}</b></li>`)}</ul></section>`;
}

export function mount(el) {
  el.classList.add('insights');
  let period = String(store.pref('insPeriod', '30'));
  if (!['30', '90', 'all'].includes(period)) period = '30';
  const paint = () => {
    const d = compute(period);
    render(el, html`
      <div class="seg" role="radiogroup" aria-label="${T('Period', 'الفترة')}">${PERIODS().map(([v, l]) => html`<button type="button" role="radio" aria-checked="${v === period}" data-p="${v}">${l}</button>`)}</div>
      ${d.total ? html`${kpis(d)}
      <div class="ins-grid"><div class="ins-col">${funnel(d)}${ghosts(d)}${stagesBreak(d)}</div><div class="ins-col">${weekly(d)}${sources(d)}</div></div>`
      : html`<div class="empty"><h2>${T('Nothing to measure yet', 'لسه مفيش حاجة نقيسها')}</h2><p>${T('Add the jobs you apply to and this page fills in by itself.', 'ضيف الوظايف اللي بتقدّم عليها والصفحة دي هتتملي لوحدها.')}</p>
        <button type="button" class="btn btn-primary" data-a="add">${T('Add job', 'ضيف وظيفة')}</button></div>`}`);
  };
  paint();
  const off = store.on('change', paint);
  const onClick = e => {
    const p = e.target.closest('[data-p]'); if (p) { period = p.dataset.p; store.setPref('insPeriod', period); paint(); return; }
    const b = e.target.closest('[data-a]'); if (!b) return;
    const id = b.dataset.id, a = b.dataset.a;
    if (a === 'open' && window.JHApp) window.JHApp.openJob(id);
    if (a === 'add' && window.JHApp) window.JHApp.addJob();
    if (a === 'ghost') {
      const j = store.job(id), prev = { status: j.status, history: (j.history || []).slice(), ghosted: j.ghosted };
      store.updateJob(id, { ghosted: true }); store.setStatus(id, 'rejected');
      toast(T(`${j.company} marked as rejected`, `${j.company} اتعلّمت مرفوضة`), { undo: () => store.updateJob(id, prev) });
    }
    if (a === 'wait') { store.updateJob(id, { ghostCheck: store.today() }); toast(T('We’ll check again later', 'هنسألك تاني بعدين')); }
  };
  el.addEventListener('click', onClick);
  return () => { off(); el.removeEventListener('click', onClick); };
}
