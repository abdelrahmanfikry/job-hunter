// find/urls.js — بناء لينكات البحث في مواقع الشغل.
// كل باراميتر هنا متأكدين منه من مصدر عام (اتذكر جنب كل موقع). اللي مش متأكدين منه مش بنحطه،
// وبنقول للمستخدم إيه اللي اتطبّق وإيه لأ.
//  LinkedIn: keywords, location, f_TPR=r86400|r604800|r2592000, f_WT=1 onsite|2 remote|3 hybrid, f_E=1..6 (trykondo.com LinkedIn URL guide)
//  Indeed:   q, l, fromage=1|7|14, sc=0kf:attr(DSQF7); remote / attr(PAXZC); hybrid, explvl=entry_level|mid_level|senior_level (browse.sh Indeed search skill)
//  Wuzzuf:   /search/jobs/?q=  (الفلاتر بتتبعت جوه طلب API مش في اللينك — مش بنحطها)
//  Bayt / Glassdoor / Forasna: بحث جوجل جوه الموقع (site:) + tbs=qdr:d|w|m لوقت النشر — شكل لينكات بحثهم نفسه مش موثّق.
//  Google: q="<role> jobs <location>" — جوجل بيعرض صندوق الوظايف للنوع ده من البحث.

export const SITES = ['linkedin', 'indeed', 'wuzzuf', 'bayt', 'glassdoor', 'forasna', 'google'];
export const SITE_NAME = { linkedin: 'LinkedIn', indeed: 'Indeed', wuzzuf: 'Wuzzuf', bayt: 'Bayt', glassdoor: 'Glassdoor', forasna: 'Forasna', google: 'Google' };

export const DEFAULT_PARAMS = { role: '', location: '', workplace: 'any', level: 'any', posted: 'any', sites: SITES.slice() };

const enc = encodeURIComponent;
function qs(obj) { return Object.entries(obj).filter(([, v]) => v != null && v !== '').map(([k, v]) => enc(k) + '=' + enc(v)).join('&'); }

// دومين Indeed حسب البلد المكتوب في المكان
export function indeedHost(location) {
  const l = String(location || '').toLowerCase();
  if (/egypt|cairo|giza|alex|مصر|القاهرة|الجيزة|الإسكندرية|اسكندرية|smart village|october/.test(l)) return 'eg.indeed.com';
  if (/saudi|riyadh|jeddah|dammam|khobar|السعودية|الرياض|جدة|الدمام/.test(l)) return 'sa.indeed.com';
  if (/emirates|uae|dubai|abu dhabi|sharjah|الإمارات|دبي|أبوظبي|ابوظبي|الشارقة/.test(l)) return 'ae.indeed.com';
  if (/qatar|doha|قطر|الدوحة/.test(l)) return 'qa.indeed.com';
  if (/kuwait|الكويت/.test(l)) return 'kw.indeed.com';
  if (/united kingdom|\buk\b|london|england/.test(l)) return 'uk.indeed.com';
  if (/canada|toronto|vancouver/.test(l)) return 'ca.indeed.com';
  if (/germany|berlin|munich|deutschland/.test(l)) return 'de.indeed.com';
  return 'www.indeed.com';
}

const LI_TPR = { day: 'r86400', week: 'r604800', month: 'r2592000' };
const LI_WT = { onsite: '1', remote: '2', hybrid: '3' };
const LI_E = { internship: '1', entry: '2', mid: '4', senior: '4', director: '5' };
const IN_AGE = { day: '1', week: '7', month: '14' };            // Indeed أقصى حاجة 14 يوم
const IN_SC = { remote: '0kf:attr(DSQF7);', hybrid: '0kf:attr(PAXZC);' };
const IN_LVL = { entry: 'entry_level', internship: 'entry_level', mid: 'mid_level', senior: 'senior_level' };
const G_TBS = { day: 'qdr:d', week: 'qdr:w', month: 'qdr:m' };
const WP_WORD = { remote: 'remote', hybrid: 'hybrid', onsite: '' };

// بيرجّع لكل موقع: اللينك + الفلاتر اللي اتطبّقت فعلًا + اللي اتجاهلت
export function buildLink(site, p) {
  p = { ...DEFAULT_PARAMS, ...p };
  const role = String(p.role || '').trim(), loc = String(p.location || '').trim();
  const applied = [], skipped = [];
  const mark = (cond, key) => { if (!cond) return; applied.push(key); };
  const skip = (cond, key) => { if (cond) skipped.push(key); };
  const has = { posted: p.posted && p.posted !== 'any', workplace: p.workplace && p.workplace !== 'any', level: p.level && p.level !== 'any' };
  let url = '';
  if (site === 'linkedin') {
    const q = { keywords: role, location: loc, f_TPR: has.posted ? LI_TPR[p.posted] : '', f_WT: has.workplace ? LI_WT[p.workplace] : '', f_E: has.level ? LI_E[p.level] : '' };
    url = 'https://www.linkedin.com/jobs/search/?' + qs(q);
    mark(loc, 'location'); mark(has.posted, 'posted'); mark(has.workplace, 'workplace'); mark(has.level && LI_E[p.level], 'level');
  } else if (site === 'indeed') {
    const q = { q: role, l: p.workplace === 'remote' && !loc ? 'Remote' : loc, fromage: has.posted ? IN_AGE[p.posted] : '', sc: has.workplace ? IN_SC[p.workplace] || '' : '', explvl: has.level ? IN_LVL[p.level] || '' : '' };
    url = 'https://' + indeedHost(loc) + '/jobs?' + qs(q);
    mark(loc, 'location'); mark(has.posted, 'posted'); mark(has.workplace && IN_SC[p.workplace], 'workplace'); skip(has.workplace && !IN_SC[p.workplace], 'workplace');
    mark(has.level && IN_LVL[p.level], 'level'); skip(has.level && !IN_LVL[p.level], 'level');
  } else if (site === 'wuzzuf') {
    url = 'https://wuzzuf.net/search/jobs/?' + qs({ q: role });
    skip(loc, 'location'); skip(has.posted, 'posted'); skip(has.workplace, 'workplace'); skip(has.level, 'level');
  } else if (site === 'google') {
    const words = [role, 'jobs', WP_WORD[p.workplace] || '', loc].filter(Boolean).join(' ');
    url = 'https://www.google.com/search?' + qs({ q: words, tbs: has.posted ? G_TBS[p.posted] : '' });
    mark(loc, 'location'); mark(has.posted, 'posted'); mark(has.workplace && WP_WORD[p.workplace], 'workplace'); skip(has.level, 'level');
  } else {
    const domain = { bayt: 'bayt.com', glassdoor: 'glassdoor.com', forasna: 'forasna.com' }[site];
    if (!domain) return null;
    const words = ['site:' + domain, role, WP_WORD[p.workplace] || '', loc].filter(Boolean).join(' ');
    url = 'https://www.google.com/search?' + qs({ q: words, tbs: has.posted ? G_TBS[p.posted] : '' });
    mark(loc, 'location'); mark(has.posted, 'posted'); mark(has.workplace && WP_WORD[p.workplace], 'workplace'); skip(has.level, 'level');
  }
  skip(has.workplace && p.workplace === 'onsite' && site !== 'linkedin', 'workplace');
  return { site, name: SITE_NAME[site], url, applied: [...new Set(applied)], skipped: [...new Set(skipped.filter(k => !applied.includes(k)))], viaGoogle: ['bayt', 'glassdoor', 'forasna'].includes(site) };
}

export function buildLinks(p) {
  const chosen = p && Array.isArray(p.sites) && p.sites.length ? p.sites : SITES;
  const sites = SITES.filter(s => chosen.includes(s));   // نفس الترتيب دايمًا
  return sites.map(s => buildLink(s, p)).filter(Boolean);
}
