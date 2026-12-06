// i18n.js — اللغة واتجاه الصفحة. اللغة نفس مفتاح النسخة القديمة (kit:job-hunter → uiLang).
// الاستخدام: T('Add job', 'ضيف وظيفة') — النص الإنجليزي أولًا ثم العربي، جنب بعض في نفس المكان.
import { kit, setKit } from './store.js';

export function lang() {
  const v = kit('uiLang', null);
  if (v === 'ar' || v === 'en') return v;
  // زائر جديد: لغة المتصفح (عربي لو المتصفح عربي، غير كده إنجليزي)
  return /^ar\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '') ? 'ar' : 'en';
}
export const isAr = () => lang() === 'ar';
export function T(en, ar) { return isAr() ? (ar ?? en) : en; }
export function setLang(v) { setKit('uiLang', v === 'en' ? 'en' : 'ar'); applyDir(); }
export function applyDir() {
  const ar = isAr();
  document.documentElement.lang = ar ? 'ar' : 'en';
  document.documentElement.dir = ar ? 'rtl' : 'ltr';
}

export const STAGE_LABEL = {
  saved: ['Saved', 'محفوظة'], applied: ['Applied', 'اتقدّمت'], interview: ['Interview', 'مقابلة'], offer: ['Offer', 'عرض'], rejected: ['Rejected', 'مرفوضة'],
};
export const stageLabel = s => T(...(STAGE_LABEL[s] || [s, s]));

const nf = () => new Intl.NumberFormat(isAr() ? 'ar-EG' : 'en-US');
export const num = n => nf().format(n);   // أرقام عربية في الواجهة العربية

export function fmtDate(d, opts = { day: 'numeric', month: 'short' }) {
  if (!d) return '';
  const x = d instanceof Date ? d : new Date(String(d).length === 10 ? d + 'T00:00' : d);
  if (isNaN(x)) return String(d);
  return new Intl.DateTimeFormat(isAr() ? 'ar-EG' : 'en-GB', opts).format(x);
}
export function fmtTime(d) { return fmtDate(d, { hour: 'numeric', minute: '2-digit' }); }

// «من 3 أيام» / «بعد يومين» / «النهارده»
export function rel(days) {
  if (days == null) return '';
  if (days === 0) return T('today', 'النهارده');
  if (days === -1) return T('yesterday', 'امبارح');
  if (days === 1) return T('tomorrow', 'بكرة');
  const n = Math.abs(days);
  if (isAr()) {
    const w = n === 2 ? 'يومين' : n <= 10 ? num(n) + ' أيام' : num(n) + ' يوم';
    return days < 0 ? 'من ' + w : 'بعد ' + w;
  }
  return days < 0 ? n + ' days ago' : 'in ' + n + ' days';
}
// عدد بصيغة عربية سليمة: plural(3, ['job','jobs'], ['وظيفة','وظيفتين','وظايف','وظيفة'])
export function plural(n, en, ar) {
  if (!isAr()) return num(n) + ' ' + (n === 1 ? en[0] : en[1]);
  const [one, two, few, many] = ar;
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return num(n) + ' ' + few;
  return num(n) + ' ' + many;
}
