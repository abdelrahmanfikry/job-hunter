// onboard.js — ترحيب أول مرة (مرة واحدة بس). كمان بيفعّل اختصارات الكيبورد العامة (palette.js) من أول تحميل.
import * as store from '../store.js';
import { T, isAr, setLang, num } from '../i18n.js';
import { html, raw, render, icon, $, $$, modal } from '../ui.js';
import { chipsField } from './settings.js';
import './palette.js';
import * as sync from '../sync.js';

const STEP = 'v2onbStep';

export function maybeOnboard() {
  if (store.pref('v2onboarded', false)) return null;
  // مستخدم عنده بيانات حقيقية بالفعل (من النسخة القديمة مثلًا): مايشوفش الترحيب
  if (!store.demo() && store.pref(STEP, null) == null) { store.setPref('v2onboarded', true); return null; }
  return openOnboard(+store.pref(STEP, 0) || 0);
}

export function openOnboard(start = 0) {
  let step = start, finished = false;
  const steps = 4;
  const m = modal({ title: T('Welcome to Job Hunter', 'أهلًا بيك في Job Hunter'), label: T('Getting started', 'البداية'),
    onClose: () => { if (!finished) done(); } });
  m.el.classList.add('onb');
  function done() { finished = true; store.setPref('v2onboarded', true); store.setPref(STEP, null); }
  function draw() {
    store.setPref(STEP, step);
    const name = store.pref('myName', ''), goal = store.pref('weeklyGoal', 5);
    const body = [
      html`<p class="onb-lead">${T('One place to track every application, interview and follow-up. It takes a minute to set up, and you can change everything later.', 'مكان واحد تتابع فيه كل تقديم ومقابلة ومتابعة. الإعداد بياخد دقيقة، وتقدر تغيّر أي حاجة بعدين.')}</p>
        <div class="onb-lang" role="radiogroup" aria-label="${T('Language', 'اللغة')}">
          <button type="button" role="radio" aria-checked="${isAr()}" data-lang="ar"><strong>العربية</strong><span>من اليمين للشمال</span></button>
          <button type="button" role="radio" aria-checked="${!isAr()}" data-lang="en"><strong>English</strong><span>Left to right</span></button></div>`,
      html`<div class="field"><label for="onb-name">${T('What should we call you?', 'نناديك بإيه؟')}</label><input class="input" id="onb-name" value="${name}" autocomplete="given-name" autofocus>
          <p class="hint">${T('Used to sign your follow-up emails.', 'بيتحط في آخر رسايل المتابعة.')}</p></div>
        <div class="field"><label for="onb-role">${T('What role are you looking for?', 'بتدوّر على وظيفة إيه؟')}</label><input class="input" id="onb-role" value="${store.pref('targetRole', '')}" placeholder="${T('Frontend developer', 'مطوّر فرونت إند')}"></div>`,
      html`<div class="field"><label for="skills">${T('Your skills', 'مهاراتك')}</label><div data-skills></div>
          <p class="hint">${T('Each job will show which of its requirements you already have.', 'كل وظيفة هتوريك أنهي متطلبات عندك منها.')}</p></div>`,
      html`<div class="field"><label for="onb-goal">${T('How many applications a week?', 'كام تقديم في الأسبوع؟')}</label>
          <div class="onb-goal"><button type="button" class="icon-btn" data-goal="-1" aria-label="${T('Less', 'أقل')}">−</button><output id="onb-goal" class="num">${num(goal)}</output><button type="button" class="icon-btn" data-goal="1" aria-label="${T('More', 'أكتر')}">+</button></div>
          <p class="hint">${T('A steady pace beats a burst. 5 to 10 tailored applications is a good week.', 'الاستمرار أحسن من الدفعة الواحدة. من 5 لـ 10 تقديمات متظبطة أسبوع كويس.')}</p></div>
        ${sync.configured() && !sync.getState().user ? html`<p class="onb-sync small"><button type="button" class="linkish" data-signin>${T('Sign in to sync your phone and computer', 'ادخل علشان تزامن الموبايل والكمبيوتر')}</button> <span class="muted">${T('(optional)', '(اختياري)')}</span></p>` : ''}
        ${store.demo() ? html`<div class="onb-start">
          <button type="button" class="btn btn-primary" data-own>${icon('plus', 16)}${T('Start with my own jobs', 'ابدأ بوظايفي')}</button>
          <button type="button" class="btn" data-sample>${T('Explore the sample first', 'أتفرّج على التجريبي الأول')}</button></div>` : ''}`,
    ][step];
    render(m.body, html`<ol class="onb-dots" aria-label="${T(`Step ${step + 1} of ${steps}`, `خطوة ${num(step + 1)} من ${num(steps)}`)}">${Array.from({ length: steps }, (_, i) => html`<li class="${i <= step ? 'on' : ''}"></li>`)}</ol>
      <div class="onb-step">${body}</div>
      <div class="form-actions onb-nav">
        ${step > 0 ? html`<button type="button" class="btn btn-ghost" data-back>${T('Back', 'رجوع')}</button>` : html`<button type="button" class="btn btn-ghost" data-skip>${T('Skip', 'تخطّى')}</button>`}
        <span class="grow"></span>
        ${step < steps - 1 ? html`<button type="button" class="btn btn-primary" data-next ${step === 0 ? raw('autofocus') : ''}>${T('Next', 'التالي')}</button>`
          : store.demo() ? '' : html`<button type="button" class="btn btn-primary" data-finish>${T('Done', 'تمام')}</button>`}
      </div>`);
    if (step === 2) chipsField($('[data-skills]', m.body));
    const f = $('[autofocus]', m.body) || $('[data-next], [data-finish], [data-own]', m.body); f && f.focus();
  }
  function keep() {
    if (step === 1) { const n = $('#onb-name', m.body).value.trim(), r = $('#onb-role', m.body).value.trim(); if (n) store.setPref('myName', n); if (r) store.setPref('targetRole', r); }
  }
  m.body.addEventListener('click', e => {
    const l = e.target.closest('[data-lang]');
    if (l) { if (l.getAttribute('aria-checked') !== 'true') { store.setPref(STEP, 1); setLang(l.dataset.lang); location.reload(); } return; }
    if (e.target.closest('[data-next]')) { keep(); step++; draw(); }
    if (e.target.closest('[data-back]')) { keep(); step--; draw(); }
    if (e.target.closest('[data-skip]')) { m.close(); }
    if (e.target.closest('[data-signin]')) { if (store.pref('weeklyGoal', null) == null) store.setPref('weeklyGoal', 5); done(); m.close(); import('./account.js').then(a => a.openAuth('up')); }
    const g = e.target.closest('[data-goal]');
    if (g) { const v = Math.max(0, Math.min(50, (+store.pref('weeklyGoal', 5) || 0) + +g.dataset.goal)); store.setPref('weeklyGoal', v); $('#onb-goal', m.body).textContent = num(v); }
    if (e.target.closest('[data-finish]')) { if (store.pref('weeklyGoal', null) == null) store.setPref('weeklyGoal', 5); done(); m.close(); }
    if (e.target.closest('[data-own]')) {
      if (store.pref('weeklyGoal', null) == null) store.setPref('weeklyGoal', 5);
      done(); store.adoptDemo(false); m.close(); location.hash = '#/jobs'; window.JHApp && JHApp.refresh && JHApp.refresh();
      setTimeout(() => window.JHApp && JHApp.addJob && JHApp.addJob(), 120);
    }
    if (e.target.closest('[data-sample]')) { if (store.pref('weeklyGoal', null) == null) store.setPref('weeklyGoal', 5); done(); m.close(); }
  });
  m.body.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('#onb-name, #onb-role')) { e.preventDefault(); keep(); step++; draw(); } });
  draw();
  return m;
}
