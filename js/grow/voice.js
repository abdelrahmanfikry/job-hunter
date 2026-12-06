// grow/voice.js — تمرين مقابلة بالصوت: الموقع بيقرا السؤال، وإنت بتجاوب بصوتك والكلام بيتكتب قدامك،
// وبعدها تحليل على الجهاز (السرعة، كلمات الحشو، STAR، الطول، كلمات الوظيفة) + 3 نصايح.
// لو المتصفح مابيدعمش التعرّف على الصوت → تكتب إجابتك بنفس التحليل.
import { T, isAr, num } from '../i18n.js';
import { html, render, icon, $, toast } from '../ui.js';
import { analyze } from './analyze.js';
import { gi } from './icons.js';

export const KEY = 'job-hunter:voice';
const MAX_ATTEMPTS = 20;

export function loadAttempts() { try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && o.q ? o : { v: 1, q: {} }; } catch (_) { return { v: 1, q: {} }; } }
export function saveAttempt(qid, rec) {
  const o = loadAttempts(); const list = o.q[qid] = (o.q[qid] || []).concat(rec).slice(-MAX_ATTEMPTS);
  try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (_) {}
  return list;
}
export const attemptsFor = qid => loadAttempts().q[qid] || [];

export const Recognition = () => window.SpeechRecognition || window.webkitSpeechRecognition || null;
export const canListen = () => !!Recognition();
export const canSpeak = () => 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function';

const mmss = s => { s = Math.max(0, Math.round(s)); return String(Math.floor(s / 60)) + ':' + String(s % 60).padStart(2, '0'); };

export function tipText(t, lang) {
  const A = lang === 'ar';
  switch (t.k) {
    case 'tooFew': return A ? 'الإجابة قصيرة جدًا. احكي موقف حقيقي من أوله لآخره.' : 'Your answer is very short. Tell one real story from start to finish.';
    case 'star': {
      const names = { s: A ? 'الموقف' : 'the situation', t: A ? 'المهمة' : 'your task', a: A ? 'اللي عملته إنت' : 'what you did', r: A ? 'النتيجة' : 'the result' };
      const m = t.missing.map(x => names[x]).join(A ? ' و' : ', ');
      return A ? `ناقص في القصة: ${m}. رتّبها: موقف ← مهمة ← تصرّف ← نتيجة.` : `Missing from your story: ${m}. Order it: situation → task → action → result.`;
    }
    case 'fillers': return A ? `قلت كلمات حشو ${num(t.n)} مرة${t.top ? ` (أكتر واحدة «${t.top[0]}»)` : ''}. استبدلها بوقفة قصيرة.` : `You used filler words ${t.n} times${t.top ? ` (most: “${t.top[0]}”)` : ''}. Replace them with a short pause.`;
    case 'short': return A ? `اتكلمت ${num(Math.round(t.secs))} ثانية بس. الهدف من دقيقة لدقيقتين.` : `You spoke for ${Math.round(t.secs)} seconds. Aim for 1–2 minutes.`;
    case 'long': return A ? `الإجابة طولت (${mmss(t.secs)}). خليها تحت دقيقتين وركّز على النتيجة.` : `That ran long (${mmss(t.secs)}). Keep it under two minutes and get to the result.`;
    case 'keywords': return A ? `اذكر حاجات مطلوبة في الوظيفة: ${t.miss.join('، ')}.` : `Mention what the job asks for: ${t.miss.join(', ')}.`;
    case 'numbers': return A ? 'ضيف رقم للنتيجة (نسبة، وقت، عدد عملاء) — بيخلي الإجابة مقنعة.' : 'Add a number to the result (a percentage, time saved, users) — it makes the answer convincing.';
    case 'fast': return A ? `بتتكلم بسرعة (${num(t.wpm)} كلمة/دقيقة). هدّي شوية.` : `You’re speaking fast (${t.wpm} words/min). Slow down a little.`;
    case 'slow': return A ? `الكلام بطيء (${num(t.wpm)} كلمة/دقيقة). جهّز النقط قبل ما تبدأ.` : `You’re speaking slowly (${t.wpm} words/min). Outline your points before you start.`;
  }
  return '';
}

// question: { id, en, ar } أو نص؛ reqs: متطلبات الوظيفة (اختياري)
export function mountVoicePractice(el, { question, lang, reqs = [], onSaved } = {}) {
  const L = lang || (isAr() ? 'ar' : 'en');
  const qid = (question && question.id) || ('q:' + String(qtext()).slice(0, 60));
  function qtext() { return typeof question === 'string' ? question : (question ? (L === 'ar' ? (question.ar || question.en) : (question.en || question.ar)) : ''); }
  const st = { mode: canListen() ? 'voice' : 'type', phase: 'idle', text: '', interim: '', t0: 0, secs: 0, rec: null, timer: 0, result: null };

  function draw() {
    const past = attemptsFor(qid);
    const best = past.reduce((m, a) => Math.max(m, a.score || 0), 0);
    render(el, html`<div class="vp" data-phase="${st.phase}" data-mode="${st.mode}">
      <div class="vp-q"><p class="vp-qtext">${qtext()}</p>
        ${canSpeak() ? html`<button type="button" class="btn btn-sm" data-v="speak">${gi('speaker', 14)}${T('Read it to me', 'اقرالي السؤال')}</button>` : ''}</div>
      ${st.mode === 'voice' ? html`
        <div class="vp-rec">
          <span class="vp-time num" aria-live="off">${mmss(st.secs)}</span>
          ${st.phase === 'recording'
            ? html`<button type="button" class="btn btn-primary vp-main" data-v="stop"><span class="vp-dot" aria-hidden="true"></span>${T('Stop and get feedback', 'وقّف وشوف التقييم')}</button>`
            : html`<button type="button" class="btn btn-primary vp-main" data-v="start">${gi('mic', 16)}${st.phase === 'done' ? T('Try again', 'جرّب تاني') : T('Start answering', 'ابدأ الإجابة')}</button>`}
          <button type="button" class="btn btn-ghost btn-sm" data-v="type">${T('Type instead', 'اكتب بدل ما تتكلم')}</button>
        </div>
        <div class="vp-transcript" aria-live="polite">${st.text || st.interim ? html`${st.text}<span class="vp-interim">${st.interim ? ' ' + st.interim : ''}</span>` : html`<span class="faint">${T('Your words will appear here as you speak.', 'كلامك هيظهر هنا وإنت بتتكلم.')}</span>`}</div>`
      : html`
        ${!canListen() ? html`<p class="vp-note small muted">${T('Voice typing isn’t available in this browser — type your answer and you’ll get the same feedback.', 'المتصفح ده مابيدعمش الكتابة بالصوت — اكتب إجابتك وهتاخد نفس التقييم.')}</p>` : ''}
        <label class="field"><span class="label">${T('Your answer', 'إجابتك')}</span>
          <textarea class="textarea vp-text" rows="6" dir="auto" placeholder="${T('Situation, task, what you did, and the result…', 'الموقف، المهمة، عملت إيه، والنتيجة…')}">${st.text}</textarea></label>
        <div class="vp-rec"><label class="vp-secs small muted">${T('Seconds it would take to say', 'هتاخد كام ثانية وإنت بتقولها')} <input class="input vp-secs-in num" type="number" min="0" max="600" value="${st.secs || ''}" placeholder="${T('auto', 'تلقائي')}"></label>
          <button type="button" class="btn btn-primary" data-v="check">${T('Get feedback', 'شوف التقييم')}</button>
          ${canListen() ? html`<button type="button" class="btn btn-ghost btn-sm" data-v="voice">${gi('mic', 14)}${T('Use my voice', 'استخدم صوتي')}</button>` : ''}</div>`}
      ${st.result ? feedback(st.result) : ''}
      ${past.length ? html`<p class="vp-hist small muted">${T(`Attempts: ${past.length} · best score ${best}`, `محاولاتك: ${num(past.length)} · أحسن نتيجة ${num(best)}`)}</p>` : ''}
    </div>`);
  }

  function feedback(r) {
    const band = r.score >= 75 ? 'good' : r.score >= 50 ? 'ok' : 'low';
    const starCell = (k, en, ar) => html`<li class="${r.star[k] ? 'on' : ''}">${r.star[k] ? icon('check', 13) : icon('close', 13)}<span>${T(en, ar)}</span></li>`;
    return html`<section class="vp-fb" aria-label="${T('Feedback', 'التقييم')}">
      <div class="vp-score vp-${band}"><b class="num">${num(r.score)}</b><small>/100</small></div>
      <dl class="vp-metrics">
        <div><dt>${T('Length', 'المدة')}</dt><dd class="num">${mmss(r.secs)}</dd></div>
        <div><dt>${T('Words / min', 'كلمة/دقيقة')}</dt><dd class="num">${r.wpm ? num(r.wpm) : '—'}</dd></div>
        <div><dt>${T('Filler words', 'كلمات حشو')}</dt><dd class="num">${num(r.fillers.total)}</dd></div>
        <div><dt>${T('Job keywords', 'كلمات الوظيفة')}</dt><dd class="num">${reqs.length ? num(r.keywords.hit.length) + '/' + num(reqs.length) : '—'}</dd></div>
      </dl>
      <ul class="vp-star" aria-label="STAR">${starCell('s', 'Situation', 'الموقف')}${starCell('t', 'Task', 'المهمة')}${starCell('a', 'Action', 'التصرّف')}${starCell('r', 'Result', 'النتيجة')}</ul>
      ${r.tips.length ? html`<ol class="vp-tips">${r.tips.map(t => html`<li>${tipText(t, isAr() ? 'ar' : 'en')}</li>`)}</ol>` : html`<p class="vp-great">${T('Strong answer — clear story, concrete result.', 'إجابة قوية — قصة واضحة ونتيجة محددة.')}</p>`}
    </section>`;
  }

  function finish() {
    const text = (st.text + ' ' + (st.interim || '')).trim();
    st.text = text; st.interim = '';
    let secs = st.secs;
    if (!secs) secs = Math.max(1, Math.round(text.split(/\s+/).filter(Boolean).length / (L === 'ar' ? 2 : 2.3)));   // تقدير لو بالكتابة
    st.secs = secs;
    st.result = analyze(text, { secs, lang: L, reqs });
    st.phase = 'done';
    if (text) { saveAttempt(qid, { at: Date.now(), mode: st.mode, secs, text: text.slice(0, 4000), score: st.result.score, wpm: st.result.wpm, fillers: st.result.fillers.total, star: st.result.star.count }); onSaved && onSaved(); }
    draw();
  }

  function start() {
    const R = Recognition(); if (!R) { st.mode = 'type'; draw(); return; }
    if (canSpeak()) try { speechSynthesis.cancel(); } catch (_) {}
    const rec = new R(); st.rec = rec;
    rec.lang = L === 'ar' ? 'ar-EG' : 'en-US'; rec.continuous = true; rec.interimResults = true;
    st.text = ''; st.interim = ''; st.result = null; st.secs = 0; st.phase = 'recording'; st.t0 = Date.now();
    rec.onresult = e => {
      let fin = '', inter = '';
      for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) fin += r[0].transcript + ' '; else inter += r[0].transcript; }
      if (fin) st.text = (st.text + ' ' + fin).replace(/\s+/g, ' ').trim();
      st.interim = inter.trim();
      const tEl = $('.vp-transcript', el); if (tEl) render(tEl, html`${st.text}<span class="vp-interim">${st.interim ? ' ' + st.interim : ''}</span>`);
    };
    rec.onerror = e => {
      if (e && (e.error === 'not-allowed' || e.error === 'service-not-allowed')) { toast(T('Microphone access was blocked — you can type your answer instead.', 'الميكروفون اتمنع — تقدر تكتب إجابتك بدل كده.'), { kind: 'err' }); stopTimer(); st.mode = 'type'; st.phase = 'idle'; draw(); }
    };
    rec.onend = () => { if (st.phase === 'recording' || st.phase === 'stopping') { st.phase = 'stopping'; stopTimer(); finish(); } };   // المتصفح وقّف (سكوت طويل) أو إحنا وقّفنا
    try { rec.start(); } catch (_) { st.mode = 'type'; st.phase = 'idle'; draw(); return; }
    st.timer = setInterval(() => { st.secs = (Date.now() - st.t0) / 1000; const t = $('.vp-time', el); if (t) t.textContent = mmss(st.secs); }, 250);
    draw();
  }
  function stopTimer() { clearInterval(st.timer); st.timer = 0; if (st.t0) st.secs = (Date.now() - st.t0) / 1000; }
  function stop() {
    if (st.phase !== 'recording') return;
    st.phase = 'stopping'; stopTimer();
    try { st.rec && st.rec.stop(); } catch (_) {}
    // بعض المتصفحات بتبعت آخر نتيجة بعد stop — بنستنى onend، ومعاه حد أقصى
    setTimeout(() => { if (st.phase === 'stopping') finish(); }, 1200);
  }

  el.addEventListener('click', e => {
    const b = e.target.closest('[data-v]'); if (!b || !el.contains(b)) return;
    const v = b.dataset.v;
    if (v === 'speak') {
      try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(qtext()); u.lang = L === 'ar' ? 'ar-EG' : 'en-US'; u.rate = 0.95; speechSynthesis.speak(u); } catch (_) {}
    }
    if (v === 'start') start();
    if (v === 'stop') stop();
    if (v === 'type') { if (st.phase === 'recording') stop(); st.mode = 'type'; st.phase = 'idle'; draw(); }
    if (v === 'voice') { st.mode = 'voice'; st.phase = 'idle'; draw(); }
    if (v === 'check') {
      st.text = ($('.vp-text', el) || {}).value || ''; const s = +(($('.vp-secs-in', el) || {}).value || 0); st.secs = s > 0 ? s : 0;
      if (st.text.trim().length < 3) { toast(T('Write your answer first.', 'اكتب إجابتك الأول.'), { kind: 'err' }); return; }
      finish();
    }
  });
  draw();
  return () => { stopTimer(); try { st.rec && st.rec.abort && st.rec.abort(); } catch (_) {} try { canSpeak() && speechSynthesis.cancel(); } catch (_) {} };
}
