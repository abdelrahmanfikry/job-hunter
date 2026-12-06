// profile.js — «ملفك»: بياناتك الشخصية والصورة واللينكات، نوع الحساب وبيانات الشركة، اللي بتدوّر عليه،
// وتقييم مهاراتك (تقنية وشخصية) مع منحنى تقدّم — زي «Profile Settings» و«Skills Assessment» في القديم.
// الاسم والوظيفة والمدينة والمهارات هي نفسها اللي في الإعدادات (myName / targetRole / searchLocation / mySkills).
import * as store from '../store.js';
import { T, isAr, num, fmtDate } from '../i18n.js';
import { html, render, raw, icon, $, $$, toast, initials, hue } from '../ui.js';
import { profile, saveProfile, me, SOFT, skillList, avgRating, snapshot, completeness } from '../parity/data.js';

const EXP = [['0-1', '0–1 years', 'أقل من سنة'], ['1-3', '1–3 years', '١–٣ سنين'], ['3-5', '3–5 years', '٣–٥ سنين'], ['5-10', '5–10 years', '٥–١٠ سنين'], ['10+', '10+ years', 'أكتر من ١٠ سنين']];
const JOBTYPES = [['full-time', 'Full-time', 'دوام كامل'], ['part-time', 'Part-time', 'دوام جزئي'], ['contract', 'Contract', 'عقد'], ['remote', 'Remote', 'من البيت'], ['hybrid', 'Hybrid', 'هجين'], ['internship', 'Internship', 'تدريب']];
const INDUSTRIES = [['tech', 'Technology', 'تكنولوجيا'], ['health', 'Healthcare', 'صحة'], ['finance', 'Finance', 'مالية'], ['education', 'Education', 'تعليم'], ['retail', 'Retail', 'تجزئة'],
  ['manufacturing', 'Manufacturing', 'صناعة'], ['consulting', 'Consulting', 'استشارات'], ['other', 'Other', 'تاني']];
const SIZES = ['1-10', '11-50', '51-200', '201-1000', '1000+'];
const LEVEL = [['Beginner', 'مبتدئ'], ['Basic', 'أساسي'], ['Good', 'كويس'], ['Strong', 'قوي'], ['Expert', 'خبير']];

export function avatar(p, size = 72) {
  return p.photo ? raw(`<img class="pf-av" src="${String(p.photo).replace(/"/g, '')}" alt="" width="${size}" height="${size}">`)
    : html`<span class="pf-av pf-av-i" style="--h:${hue(p.name || 'me')};width:${size}px;height:${size}px" aria-hidden="true">${initials(p.name || '?')}</span>`;
}
// الصورة بتتصغّر لـ 192px JPEG علشان تفضل صغيرة وتتزامن بسهولة
export function shrink(file, max = 192) {
  return new Promise((res, rej) => {
    if (!/^image\//.test(file.type)) return rej(new Error('type'));
    if (file.size > 15 * 1024 * 1024) return rej(new Error('size'));
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      const s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = max;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, max, max);
      URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', .82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('read')); };
    img.src = url;
  });
}

const opt = (list, v) => list.map(([k, en, ar]) => html`<option value="${k}" ${v === k ? raw('selected') : ''}>${T(en, ar)}</option>`);
const field = (id, label, input, hint) => html`<div class="field"><label for="${id}">${label}</label>${input}${hint ? html`<p class="hint">${hint}</p>` : ''}</div>`;
const inp = (id, key, v, extra = '') => raw(`<input class="input" id="${id}" data-pf="${key}" value="${String(v ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}" ${extra}>`);

function stars(group, key, v, label) {
  return html`<div class="pf-stars" role="radiogroup" aria-label="${label}">${[1, 2, 3, 4, 5].map(n => html`<button type="button" role="radio" aria-checked="${v === n}" class="${v >= n ? 'on' : ''}" data-rate="${group}" data-k="${key}" data-n="${n}" aria-label="${num(n)} · ${T(...LEVEL[n - 1])}">${icon('star', 16)}</button>`)}
    <span class="pf-lvl small muted">${v ? T(...LEVEL[v - 1]) : T('Not rated', 'من غير تقييم')}</span></div>`;
}
function chart(hist) {
  if (!hist || hist.length < 2) return html`<p class="small muted">${T('Rate your skills now and again — your progress shows here.', 'قيّم مهاراتك كل فترة — تقدّمك هيظهر هنا.')}</p>`;
  const W = 320, H = 90, P = 8, pts = hist.slice(-20), n = pts.length;
  const x = i => P + i * (W - 2 * P) / (n - 1), y = v => H - P - (v - 1) / 4 * (H - 2 * P);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.avg).toFixed(1)).join(' ');
  return html`<figure class="pf-chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${T(`Average skill level from ${pts[0].avg} to ${pts[n - 1].avg} out of 5`, `متوسط مهاراتك من ${num(pts[0].avg)} لـ ${num(pts[n - 1].avg)} من ٥`)}">
      ${[1, 3, 5].map(v => raw(`<line x1="${P}" x2="${W - P}" y1="${y(v)}" y2="${y(v)}" class="pf-gl"/>`))}
      ${raw(`<path d="${d}" class="pf-line" fill="none"/>`)}${pts.map((p, i) => raw(`<circle cx="${x(i)}" cy="${y(p.avg)}" r="3" class="pf-pt"><title>${fmtDate(p.d)} · ${p.avg}</title></circle>`))}</svg>
    <figcaption class="small muted">${fmtDate(pts[0].d)} → ${fmtDate(pts[n - 1].d)}</figcaption></figure>`;
}

function page() {
  const p = me(), pct = completeness(p), skills = skillList(), avg = avgRating(p);
  return html`<div class="pf-wrap">
    <section class="card card-pad pf-hero" aria-labelledby="pf-h">
      <div class="pf-photo">${avatar(p, 84)}
        <div class="pf-photo-a"><label class="btn btn-sm" for="pf-file">${icon('upload', 14)}${p.photo ? T('Change picture', 'غيّر الصورة') : T('Add a picture', 'ضيف صورة')}</label>
          <input type="file" id="pf-file" accept="image/*" hidden data-photo>
          ${p.photo ? html`<button type="button" class="btn btn-sm btn-ghost" data-a="nophoto">${T('Remove', 'شيل')}</button>` : ''}</div></div>
      <div class="pf-id"><h2 id="pf-h" class="pf-name" dir="auto">${p.name || T('Your name', 'اسمك')}</h2>
        <p class="muted" dir="auto">${[p.headline || p.role, p.city].filter(Boolean).join(' · ') || T('Add a headline so recruiters know what you do.', 'ضيف سطر يعرّف إنت بتعمل إيه.')}</p>
        <div class="pf-meter"><span class="small"><b class="num">${num(pct)}%</b> ${T('complete', 'مكتمل')}</span><span class="pf-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}" aria-label="${T('Profile complete', 'اكتمال ملفك')}"><i style="width:${pct}%"></i></span></div>
        <p class="small muted">${T('Used to fill your CV, cover letters and emails.', 'بيتستخدم في السيرة الذاتية وخطابات التقديم والرسايل.')} <a href="#/career">${T('Open Career kit', 'افتح عدّة الشغل')}</a></p></div>
    </section>

    <section class="card card-pad" aria-labelledby="pf-h1"><h2 id="pf-h1" class="section-title">${T('Personal information', 'بياناتك الشخصية')}</h2>
      <div class="pf-grid">
        ${field('pf-name', T('Full name', 'اسمك بالكامل'), raw(`<input class="input" id="pf-name" data-pref="myName" autocomplete="name" dir="auto" value="${esc(p.name)}">`))}
        ${field('pf-head', T('Headline', 'سطر تعريفي'), inp('pf-head', 'headline', p.headline, `dir="auto" maxlength="120" placeholder="${esc(T('Frontend developer who loves fast, accessible apps', 'مطوّر فرونت إند بيحب التطبيقات السريعة'))}"`))}
        ${field('pf-email', T('Email', 'الإيميل'), inp('pf-email', 'email', p.email, 'type="email" autocomplete="email" dir="ltr"'))}
        ${field('pf-phone', T('Phone', 'التليفون'), inp('pf-phone', 'phone', p.phone, 'type="tel" autocomplete="tel" dir="ltr"'))}
        ${field('pf-city', T('City', 'المدينة'), raw(`<input class="input" id="pf-city" data-pref="searchLocation" autocomplete="address-level2" dir="auto" value="${esc(p.city)}">`))}
        ${field('pf-exp', T('Years of experience', 'سنين الخبرة'), html`<select class="select" id="pf-exp" data-pf="experience"><option value="">—</option>${opt(EXP, p.experience)}</select>`)}
      </div>
      ${field('pf-bio', T('About you', 'نبذة عنك'), raw(`<textarea class="textarea" id="pf-bio" data-pf="bio" rows="3" dir="auto" maxlength="800">${esc(p.bio || '')}</textarea>`), T('2–3 lines. It becomes the summary of a new CV.', '٢–٣ سطور. بتبقى الملخص في أي سيرة جديدة.'))}
    </section>

    <section class="card card-pad" aria-labelledby="pf-h2"><h2 id="pf-h2" class="section-title">${T('Links', 'لينكاتك')}</h2>
      <div class="pf-grid">${[['linkedin', 'LinkedIn', 'https://linkedin.com/in/…'], ['github', 'GitHub', 'https://github.com/…'], ['portfolio', T('Portfolio', 'البورتفوليو'), 'https://…'], ['other', T('Other', 'تاني'), 'https://…']]
        .map(([k, l, ph]) => field('pf-l-' + k, l, inp('pf-l-' + k, 'links.' + k, p.links[k], `type="url" dir="ltr" inputmode="url" placeholder="${ph}"`)))}
      </div>
    </section>

    <section class="card card-pad" aria-labelledby="pf-h3"><h2 id="pf-h3" class="section-title">${T('What you are looking for', 'إنت بتدوّر على إيه')}</h2>
      <div class="pf-grid">
        ${field('pf-role', T('Role', 'الوظيفة'), raw(`<input class="input" id="pf-role" data-pref="targetRole" dir="auto" value="${esc(p.role)}">`))}
        ${field('pf-wloc', T('Preferred location', 'المكان اللي تفضّله'), inp('pf-wloc', 'want.location', p.want.location, 'dir="auto"'))}
        ${field('pf-wtype', T('Preferred job type', 'نوع الشغل'), html`<select class="select" id="pf-wtype" data-pf="want.jobType"><option value="">—</option>${opt(JOBTYPES, p.want.jobType)}</select>`)}
        <div class="field"><span class="pf-lbl" id="pf-sal-l">${T('Expected salary (monthly)', 'المرتب المتوقع (شهري)')}</span>
          <div class="pf-sal" role="group" aria-labelledby="pf-sal-l">${inp('pf-smin', 'want.salaryMin', p.want.salaryMin, `type="number" min="0" inputmode="numeric" aria-label="${esc(T('From', 'من'))}" placeholder="${esc(T('From', 'من'))}"`)}<span aria-hidden="true">–</span>${inp('pf-smax', 'want.salaryMax', p.want.salaryMax, `type="number" min="0" inputmode="numeric" aria-label="${esc(T('To', 'لحد'))}" placeholder="${esc(T('To', 'لحد'))}"`)}<span class="small muted">${store.pref('offerCurrency', 'EGP')}</span></div></div>
      </div>
    </section>

    <section class="card card-pad" aria-labelledby="pf-h4"><h2 id="pf-h4" class="section-title">${T('Account type', 'نوع الحساب')}</h2>
      <div class="seg" role="radiogroup" aria-labelledby="pf-h4">${[['personal', T('Personal', 'شخصي')], ['company', T('Company', 'شركة')]].map(([v, l]) => html`<button type="button" role="radio" aria-checked="${p.accountType === v}" data-acct="${v}">${l}</button>`)}</div>
      ${p.accountType === 'company' ? html`<div class="pf-grid pf-co">
        ${field('pf-cn', T('Company name', 'اسم الشركة'), inp('pf-cn', 'company.name', p.company.name, 'dir="auto"'))}
        ${field('pf-ci', T('Industry', 'المجال'), html`<select class="select" id="pf-ci" data-pf="company.industry"><option value="">—</option>${opt(INDUSTRIES, p.company.industry)}</select>`)}
        ${field('pf-cs', T('Company size', 'حجم الشركة'), html`<select class="select" id="pf-cs" data-pf="company.size"><option value="">—</option>${SIZES.map(s => html`<option value="${s}" ${p.company.size === s ? raw('selected') : ''}>${T(s + ' employees', s + ' موظف')}</option>`)}</select>`)}
        ${field('pf-cw', T('Website', 'الموقع'), inp('pf-cw', 'company.website', p.company.website, 'type="url" dir="ltr"'))}
        ${field('pf-cc', T('Contact person', 'المسؤول'), inp('pf-cc', 'company.contact', p.company.contact, 'dir="auto"'))}
        ${field('pf-cp', T('Contact phone', 'تليفون المسؤول'), inp('pf-cp', 'company.contactPhone', p.company.contactPhone, 'type="tel" dir="ltr"'))}
      </div>` : html`<p class="small muted pf-co">${T('Hiring? Switch to Company to keep your company details here.', 'بتوظّف؟ اختار «شركة» واحفظ بيانات شركتك هنا.')}</p>`}
    </section>

    <section class="card card-pad" aria-labelledby="pf-h5" id="skills">
      <div class="pf-sk-head"><h2 id="pf-h5" class="section-title">${T('Skills assessment', 'تقييم مهاراتك')}</h2>
        ${avg ? html`<span class="pf-avg"><b class="num">${num(avg)}</b><span class="small muted"> / ${num(5)}</span></span>` : ''}</div>
      <p class="small muted">${T('Be honest — it shows what to learn next. Ratings stay on your account only.', 'خليك صريح — ده بيوريك تتعلم إيه بعد كده. التقييم ليك إنت بس.')}</p>
      <div class="pf-sk-cols">
        <div><h3 class="pf-h3">${T('Technical skills', 'مهارات تقنية')}</h3>
          ${skills.length ? html`<ul class="pf-sk">${skills.map(s => html`<li><span class="pf-sk-n" dir="auto">${s}</span>${stars('ratings', s.toLowerCase(), p.ratings[s.toLowerCase()] || 0, s)}</li>`)}</ul>`
            : html`<p class="small muted">${T('Add your skills in Settings first.', 'ضيف مهاراتك في الإعدادات الأول.')} <a href="#/settings">${T('Settings', 'الإعدادات')}</a></p>`}</div>
        <div><h3 class="pf-h3">${T('Soft skills', 'مهارات شخصية')}</h3>
          <ul class="pf-sk">${SOFT.map(([k, en, ar]) => html`<li><span class="pf-sk-n">${T(en, ar)}</span>${stars('soft', k, p.soft[k] || 0, T(en, ar))}</li>`)}</ul></div>
      </div>
      <h3 class="pf-h3">${T('Your progress', 'تقدّمك')}</h3>${chart(p.history)}
      ${weakest(p) ? html`<p class="pf-tip small">${icon('book', 14)}<span>${T('Weakest right now: ', 'أضعف حاجة دلوقتي: ')}<b dir="auto">${weakest(p)}</b> — <a href="#/learn">${T('find a track for it', 'دوّر لها على تراك')}</a></span></p>` : ''}
    </section>
  </div>`;
}
function weakest(p) {
  const all = [...skillList().map(s => [s, p.ratings[s.toLowerCase()]]), ...SOFT.map(([k, en, ar]) => [T(en, ar), p.soft[k]])].filter(x => x[1] > 0);
  if (all.length < 2) return '';
  const min = Math.min(...all.map(x => x[1])); return min <= 3 ? all.find(x => x[1] === min)[0] : '';
}
function esc(v) { return String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

export function mount(el) {
  el.classList.add('profile');
  const paint = () => { const y = scrollY, a = document.activeElement, id = a && a.id; render(el, page()); if (id && $('#' + id, el)) $('#' + id, el).focus({ preventScroll: true }); scrollTo(0, y); };
  paint();
  let savedT;
  const saved = () => { clearTimeout(savedT); savedT = setTimeout(() => toast(T('Saved', 'اتحفظ'), { ms: 1400 }), 500); };
  const setPath = (path, val) => {
    const [a, b] = path.split('.'); const p = profile();
    if (b) saveProfile({ [a]: { ...(p[a] || {}), [b]: val } }); else saveProfile({ [a]: val });
  };
  const onInput = e => {
    const t = e.target;
    if (t.dataset.pref) { store.setPref(t.dataset.pref, t.value); upd(); saved(); }
    else if (t.dataset.pf && t.tagName !== 'SELECT') { setPath(t.dataset.pf, t.value.trim()); upd(); saved(); }
  };
  // تحديث الهيدر والنسبة من غير ما نعيد رسم الفورم كله (علشان الكتابة ماتتقطعش)
  const upd = () => { const h = $('.pf-hero', el); if (!h) return; const tmp = document.createElement('div'); render(tmp, page()); h.replaceWith($('.pf-hero', tmp)); };
  const onChange = async e => {
    const t = e.target;
    if (t.matches('select[data-pf]')) { setPath(t.dataset.pf, t.value); upd(); saved(); }
    if (t.matches('[data-photo]') && t.files[0]) {
      try { const url = await shrink(t.files[0]); saveProfile({ photo: url }); paint(); toast(T('Picture updated', 'الصورة اتغيّرت')); }
      catch (err) { toast(err.message === 'size' ? T('The picture is larger than 15 MB.', 'الصورة أكبر من ١٥ ميجا.') : T('Could not read this picture.', 'مقدرتش أقرا الصورة دي.'), { kind: 'err' }); }
      t.value = '';
    }
  };
  const onClick = e => {
    const r = e.target.closest('[data-rate]');
    if (r) {
      const p = profile(), g = r.dataset.rate, k = r.dataset.k, n = +r.dataset.n;
      saveProfile({ [g]: { ...p[g], [k]: p[g][k] === n ? 0 : n } }); snapshot(); paint();
      const b = $(`[data-rate="${g}"][data-k="${CSS.escape(k)}"][data-n="${n}"]`, el); b && b.focus({ preventScroll: true }); return;
    }
    const ac = e.target.closest('[data-acct]'); if (ac) { saveProfile({ accountType: ac.dataset.acct }); paint(); $(`[data-acct="${ac.dataset.acct}"]`, el).focus({ preventScroll: true }); return; }
    if (e.target.closest('[data-a="nophoto"]')) { const old = profile().photo; saveProfile({ photo: '' }); paint(); toast(T('Picture removed', 'الصورة اتشالت'), { undo: () => { saveProfile({ photo: old }); paint(); } }); }
  };
  // أسهم الكيبورد جوّه مجموعة النجوم
  const onKey = e => {
    const r = e.target.closest('[data-rate]'); if (!r || !/^Arrow(Left|Right|Up|Down)$/.test(e.key)) return;
    e.preventDefault(); const fwd = e.key === 'ArrowUp' || (e.key === 'ArrowRight') !== isAr();
    const n = Math.max(1, Math.min(5, +r.dataset.n + (fwd ? 1 : -1)));
    const b = $(`[data-rate="${r.dataset.rate}"][data-k="${CSS.escape(r.dataset.k)}"][data-n="${n}"]`, el); b && b.click();
  };
  el.addEventListener('input', onInput); el.addEventListener('change', onChange); el.addEventListener('click', onClick); el.addEventListener('keydown', onKey);
  const off = store.on('change', e => { if (e && (e.remote || e.all)) paint(); });
  return () => { off(); el.removeEventListener('input', onInput); el.removeEventListener('change', onChange); el.removeEventListener('click', onClick); el.removeEventListener('keydown', onKey); };
}
