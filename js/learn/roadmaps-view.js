// roadmaps-view.js — تبويب «الخرايط» جوه التعلّم: شبكة المسارات بنسبة التقدّم، وصفحة لكل مسار كخطوات رأسية بتتعلّم،
// بحث في كل الخرايط، تحويل المسار لخطة مذاكرة يومية، روابط للأدوات، مشاركة وطباعة.
import * as E from './engine.js';
import * as R from './roadmaps.js';
import { T, isAr, num } from '../i18n.js';
import { html, raw, render, icon, toast, copy, $, $$ } from '../ui.js';

const tt = x => (Array.isArray(x) ? (isAr() ? x[1] || x[0] : x[0]) : String(x || ''));
const ICON = { devops: 'link', ai: 'spark', backend: 'board', frontend: 'jobs', data: 'chart', design: 'star' };
let Q = '';                                   // نص البحث (بيفضل لو الشاشة اترسمت تاني)

function ring(pct, size = 44) {
  const r = (size - 6) / 2, c = 2 * Math.PI * r, off = c * (1 - pct / 100);
  return raw(`<svg class="rm-ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true">
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--sunken)" stroke-width="5"/>
    <circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="var(--primary)" stroke-width="5" stroke-linecap="round"
      stroke-dasharray="${c.toFixed(2)}" stroke-dashoffset="${off.toFixed(2)}" transform="rotate(-90 ${size / 2} ${size / 2})"/></svg>`);
}

// ---------- الشبكة ----------
function overview(st, L) {
  const pinned = st.pin && R.roadmapById(st.pin);
  const list = R.ROADMAPS.slice().sort((a, b) => (b.id === st.pin) - (a.id === st.pin));
  return html`<section class="rm" data-rm-root>
    <div class="rm-head">
      <div><h2>${T('Career roadmaps', 'خرايط المسارات')}</h2>
        <p class="muted small">${T('Six roles step by step. Tick what you learned, turn any roadmap into a daily study plan.',
          'ست مسارات خطوة بخطوة. علّم اللي اتعلمته، وحوّل أي مسار لخطة مذاكرة يومية.')}</p></div>
      <label class="rm-search"><span class="sr">${T('Search roadmaps', 'دوّر في الخرايط')}</span>${icon('search', 16)}
        <input type="search" class="input" data-rm="q" value="${Q}" placeholder="${T('Search steps, skills or tools…', 'دوّر على خطوة أو مهارة أو أداة…')}" autocomplete="off"></label>
    </div>
    ${pinned ? html`<p class="rm-pinline small">${icon('star', 14)}${T('Your roadmap:', 'مسارك:')} <a href="#/learn/roadmaps/${pinned.id}"><b>${tt(pinned.t)}</b></a>
      <span class="muted num">${num(R.stats(st, L, pinned).pct)}%</span></p>` : ''}
    <div data-rm-results>${Q ? results(st, L) : ''}</div>
    <ul class="rm-grid" ${Q ? raw('hidden') : ''}>${list.map(rm => {
      const s = R.stats(st, L, rm), planned = !!(L.tracks && L.tracks[R.planTrackId(rm.id)]);
      return html`<li class="rm-card card">
        <a class="rm-card-link" href="#/learn/roadmaps/${rm.id}" aria-label="${tt(rm.t)} — ${s.pct}%">
          <div class="rm-card-top"><span class="ln-ticon">${icon(ICON[rm.id] || 'flag', 18)}</span>
            <div class="rm-card-t"><h3>${tt(rm.t)}</h3><p class="small muted">${tt(rm.card)}</p></div>
            <span class="rm-pct">${ring(s.pct)}<b class="num">${num(s.pct)}%</b></span></div>
          <div class="ln-skills">${rm.skills.map(k => html`<span class="tag">${k}</span>`)}</div>
          <p class="small muted rm-card-foot"><span class="num">${num(s.done)}/${num(s.total)}</span> ${T('steps learned', 'بند خلّصته')}
            ${rm.id === st.pin ? html` · <span class="rm-mine">${icon('star', 12)}${T('Your roadmap', 'مسارك')}</span>` : ''}
            ${planned ? html` · <span class="rm-planned">${icon('calendar', 12)}${T('In your plan', 'في خطتك')}</span>` : ''}</p>
        </a></li>`;
    })}</ul>
  </section>`;
}

function results(st, L) {
  const hits = R.search(Q);
  if (!hits.length) return html`<p class="muted rm-none">${T('Nothing matches — try a tool name like “Docker” or “Figma”.', 'مفيش نتايج — جرّب اسم أداة زي «Docker» أو «Figma».')}</p>`;
  return html`<ul class="rm-hits" aria-label="${T('Search results', 'نتايج البحث')}">${hits.slice(0, 40).map(h => {
    const href = '#/learn/roadmaps/' + h.rm.id + (h.si != null ? '?s=' + h.si : '');
    const text = h.kind === 'map' ? tt(h.rm.t) : h.kind === 'step' ? tt(h.rm.steps[h.si].t) : tt(h.rm.steps[h.si].items[h.ii]);
    const where = h.kind === 'map' ? T('Roadmap', 'مسار') : tt(h.rm.t) + (h.kind === 'item' ? ' · ' + tt(h.rm.steps[h.si].t) : '');
    const done = h.kind === 'item' && R.isDone(st, L, h.rm.id, h.si + '-' + h.ii);
    return html`<li><a href="${href}" class="rm-hit">${icon(h.kind === 'map' ? 'flag' : h.kind === 'step' ? 'list' : (done ? 'check' : 'book'), 15)}
      <span><b>${text}</b><span class="small muted">${where}</span></span></a></li>`;
  })}</ul>`;
}

// ---------- صفحة المسار ----------
function detail(st, L, rm) {
  const s = R.stats(st, L, rm), planned = !!(L.tracks && L.tracks[R.planTrackId(rm.id)]);
  const twin = rm.track && E.findTrack(L, rm.track);
  return html`<section class="rm rm-detail" data-rm-root data-rm-id="${rm.id}">
    <a class="rm-back small" href="#/learn/roadmaps">${icon(isAr() ? 'chevron' : 'back', 14)}${T('All roadmaps', 'كل الخرايط')}</a>
    <header class="rm-dhead">
      <span class="ln-ticon rm-dicon">${icon(ICON[rm.id] || 'flag', 22)}</span>
      <div class="rm-dtitle"><h2>${tt(rm.t)}</h2><p class="muted">${tt(rm.desc)}</p></div>
      <span class="rm-pct rm-pct-lg">${ring(s.pct, 64)}<b class="num">${num(s.pct)}%</b></span>
    </header>
    <div class="rm-actions">
      ${planned
        ? html`<a class="btn btn-primary" href="#/learn/today">${icon('calendar', 15)}${T('Open today’s plan', 'افتح خطة النهارده')}</a>`
        : html`<button type="button" class="btn btn-primary" data-rm="plan">${icon('calendar', 15)}${T('Turn into a study plan', 'حوّله لخطة مذاكرة')}</button>`}
      <button type="button" class="btn" data-rm="pin" aria-pressed="${st.pin === rm.id}">${icon('star', 15)}${st.pin === rm.id ? T('Your roadmap', 'مسارك') : T('Make it my roadmap', 'خليه مساري')}</button>
      <button type="button" class="btn btn-ghost" data-rm="share">${icon('link', 15)}${T('Share', 'شارك')}</button>
      <button type="button" class="btn btn-ghost" data-rm="print">${icon('download', 15)}${T('Print / PDF', 'اطبع / PDF')}</button>
      <label class="rm-links small"><span>${T('Tools open', 'الأدوات بتفتح')}</span>
        <select class="select" data-rm="links">${Object.entries(R.TOOL_LINKS).map(([k, v]) => html`<option value="${k}" ${st.links === k ? raw('selected') : ''}>${tt(v)}</option>`)}</select></label>
    </div>
    ${planned ? html`<p class="small muted rm-note">${icon('check', 13)}${T('This roadmap is in your daily plan — ticking an item here also marks its lesson done.', 'المسار ده في خطتك اليومية — لما تعلّم بند هنا الدرس بتاعه بيتعلّم في الخطة كمان.')}</p>`
      : twin ? html`<p class="small muted rm-note">${T('Prefer guided lessons with links? The', 'عاوز دروس مرتّبة بلينكات؟ تراك')} <a href="#/learn/tracks">${tt(twin.t)}</a> ${T('track covers this role too.', 'بيغطّي نفس المسار.')}</p>` : ''}
    <ol class="rm-steps">${rm.steps.map((step, si) => {
      const ss = R.stepStats(st, L, rm, si);
      return html`<li class="rm-step ${ss.all ? 'is-done' : ''}" id="rm-step-${si}">
        <div class="rm-node" aria-hidden="true">${ss.all ? icon('check', 14) : num(si + 1)}</div>
        <div class="rm-step-body card">
          <div class="rm-step-head"><h3>${tt(step.t)}</h3><span class="small muted num">${num(ss.done)}/${num(ss.total)}</span></div>
          <p class="small muted">${tt(step.desc)}</p>
          <ul class="rm-items">${step.items.map((it, ii) => {
            const key = si + '-' + ii, on = R.isDone(st, L, rm.id, key), id = 'rmi-' + rm.id + '-' + key;
            return html`<li><label class="rm-item ${on ? 'on' : ''}" for="${id}">
              <input type="checkbox" id="${id}" data-rm="item" data-key="${key}" ${on ? raw('checked') : ''}>
              <span class="rm-box" aria-hidden="true">${icon('check', 12)}</span><span>${tt(it)}</span></label></li>`;
          })}</ul>
          ${step.tools.length ? html`<div class="rm-tools"><span class="small muted">${T('Tools', 'الأدوات')}</span>
            ${step.tools.map(tl => html`<a class="tag rm-tool" href="${R.toolUrl(tl, st.links)}" target="_blank" rel="noopener">${tl}</a>`)}</div>` : ''}
          <div class="rm-step-a">${ss.all
            ? html`<button type="button" class="btn btn-sm btn-ghost" data-rm="stepundo" data-si="${si}">${T('Mark step not done', 'رجّع الخطوة مش متخلّصة')}</button>`
            : html`<button type="button" class="btn btn-sm" data-rm="stepdone" data-si="${si}">${icon('check', 13)}${T('Mark step done', 'الخطوة خلصت')}</button>`}</div>
        </div></li>`;
    })}</ol>
    ${s.pct > 0 ? html`<div class="rm-foot"><button type="button" class="btn btn-sm btn-ghost" data-rm="reset">${T('Reset this roadmap', 'صفّر المسار ده')}</button></div>` : ''}
  </section>`;
}

// اللي الشاشة محتاجاه من learn.js
export function roadmapsTab(sub, L) {
  const st = R.load();
  const id = String(sub || '').split('?')[0];
  const rm = id && R.roadmapById(id);
  if (rm && st.last !== rm.id) { st.last = rm.id; R.save(st); }
  return rm ? detail(st, L, rm) : overview(st, L);
}

// الأحداث — بترجع دالة تنضيف. commit(L) بيحفظ حالة التعلّم ويعيد الرسم.
export function bindRoadmaps(el, { getL, commitL, repaint }) {
  const cur = () => { const r = $('[data-rm-root]', el); return r && r.dataset.rmId ? R.roadmapById(r.dataset.rmId) : null; };
  const onInput = e => {
    const t = e.target; if (!t.matches || !t.matches('[data-rm=q]')) return;
    Q = t.value;
    const st = R.load(), L = getL(), box = $('[data-rm-results]', el), grid = $('.rm-grid', el);
    if (box) render(box, Q.trim() ? results(st, L) : '');
    if (grid) grid.hidden = !!Q.trim();
  };
  const onChange = e => {
    const t = e.target, rm = cur();
    if (t.matches('[data-rm=item]') && rm) {
      const st = R.load(), L = getL();
      R.setItem(st, L, rm.id, t.dataset.key, t.checked); R.save(st);
      if (L.tracks[R.planTrackId(rm.id)]) commitL(); else repaint();
      const s = R.stats(st, L, rm);
      if (t.checked && s.pct === 100) toast(T(`You finished the ${rm.t[0]} roadmap!`, `خلّصت مسار ${rm.t[1]} كله!`));
      requestAnimationFrame(() => { const x = el.querySelector('#rmi-' + rm.id + '-' + t.dataset.key); if (x) x.focus(); });
    } else if (t.matches('[data-rm=links]')) { const st = R.load(); st.links = t.value; R.save(st); repaint(); }
  };
  const onClick = async e => {
    const b = e.target.closest('button[data-rm]'); if (!b) return;
    const a = b.dataset.rm, rm = cur(); if (!rm) return;
    const st = R.load(), L = getL();
    if (a === 'pin') { st.pin = st.pin === rm.id ? '' : rm.id; R.save(st); repaint(); toast(st.pin ? T('Set as your roadmap', 'بقى مسارك') : T('Unpinned', 'اتشال من مسارك')); }
    else if (a === 'stepdone' || a === 'stepundo') {
      const si = +b.dataset.si; rm.steps[si].items.forEach((_, ii) => R.setItem(st, L, rm.id, si + '-' + ii, a === 'stepdone'));
      R.save(st); if (L.tracks[R.planTrackId(rm.id)]) commitL(); else repaint();
      if (a === 'stepdone') toast(T('Step marked done', 'الخطوة اتعلّمت'));
    } else if (a === 'plan') {
      const tr = R.planTrack(rm);
      if (!L.custom.some(c => c.id === tr.id)) L.custom.push(tr);
      L.tracks[tr.id] = { started: E.iso(new Date()), primary: !Object.keys(L.tracks).length };
      // اللي علّمته قبل كده يتحسب في الخطة
      R.itemsOf(rm).forEach(i => { if ((st.progress[rm.id] || {})[i.key] && !L.done[R.lessonId(rm.id, i.key)]) E.markDone(L, R.lessonId(rm.id, i.key), 'ok'); });
      commitL();
      toast(T('Added to your daily study plan', 'اتضاف لخطة مذاكرتك اليومية'), { undo: () => { delete L.tracks[tr.id]; commitL(); } });
    } else if (a === 'share') {
      const url = location.href.split('#')[0] + '#/learn/roadmaps/' + rm.id, title = tt(rm.t) + ' — Job Hunter';
      if (navigator.share) { try { await navigator.share({ title, url }); return; } catch (_) { return; } }
      await copy(url); toast(T('Link copied', 'اللينك اتنسخ'));
    } else if (a === 'print') { document.body.classList.add('rm-printing'); setTimeout(() => { window.print(); setTimeout(() => document.body.classList.remove('rm-printing'), 300); }, 30); }
    else if (a === 'reset') {
      const { confirmBox } = await import('../ui.js');
      if (!(await confirmBox(T(`Reset your progress in ${rm.t[0]}?`, `تصفّر تقدّمك في مسار ${rm.t[1]}؟`), { ok: T('Reset', 'صفّر'), danger: true }))) return;
      const keep = st.progress[rm.id]; delete st.progress[rm.id]; R.save(st);
      const lessons = R.itemsOf(rm).map(i => R.lessonId(rm.id, i.key)).filter(id => L.done[id]); const saved = lessons.map(id => [id, L.done[id]]);
      lessons.forEach(id => delete L.done[id]); commitL();
      toast(T('Progress reset', 'التقدّم اتصفّر'), { undo: () => { const s2 = R.load(); s2.progress[rm.id] = keep; R.save(s2); saved.forEach(([id, v]) => { L.done[id] = v; }); commitL(); } });
    }
  };
  el.addEventListener('input', onInput); el.addEventListener('change', onChange); el.addEventListener('click', onClick);
  return () => { el.removeEventListener('input', onInput); el.removeEventListener('change', onChange); el.removeEventListener('click', onClick); };
}

// بعد الرسم: لو اللينك فيه ?s=رقم نروح للخطوة دي
export function afterPaint(el) {
  const m = /[?&]s=(\d+)/.exec(location.hash); if (!m) return;
  const node = el.querySelector('#rm-step-' + m[1]); if (node && node.scrollIntoView) { node.scrollIntoView({ block: 'center' }); node.classList.add('flash'); setTimeout(() => node.classList.remove('flash'), 1400); }
}
