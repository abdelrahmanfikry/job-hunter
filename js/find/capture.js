// find/capture.js — «لصق سريع»: لينكات وظايف كتير مرة واحدة (سطر لكل لينك) → وظايف محفوظة،
// العنوان والشركة بيتخمّنوا من شكل اللينك، والمستخدم يعدّلهم بعدين.
import { sourceOf, normUrl, findDuplicate } from './clip.js';

const cap = w => w ? w.charAt(0).toUpperCase() + w.slice(1) : w;
const SMALL = new Set(['and', 'of', 'for', 'in', 'at', 'the', 'to', 'with', 'or']);
function words(slug) {
  return slug.split(/[-_+]+/).filter(Boolean).filter(w => !/^\d{4,}$/.test(w) && !/^[a-z0-9]{10,}$/i.test(w) || /^[a-z]+$/i.test(w) && w.length < 16)
    .map((w, i) => SMALL.has(w.toLowerCase()) && i ? w.toLowerCase() : /^(ui|ux|qa|hr|it|ai|ml|seo|sql|php|ios|aws|erp|crm)$/i.test(w) ? w.toUpperCase() : cap(w.toLowerCase()));
}

export function guessFromUrl(u) {
  let x; try { x = new URL(u); } catch (_) { return null; }
  const host = x.hostname.replace(/^www\./, ''), path = decodeURIComponent(x.pathname);
  const out = { url: x.href, source: sourceOf(host), title: '', company: '' };
  // LinkedIn: /jobs/view/senior-frontend-engineer-at-instabug-3812345678
  let m = /\/jobs\/view\/([^/]+?)-at-([^/]+?)-(\d{6,})\/?$/.exec(path);
  if (m) { out.title = words(m[1]).join(' '); out.company = words(m[2]).join(' '); return out; }
  // Wuzzuf: /jobs/p/abc123-Frontend-Developer-Instabug-Cairo-Egypt
  m = /\/jobs\/p\/[^-]+-(.+)$/.exec(path);
  if (m) { out.title = words(m[1]).join(' '); return out; }
  // Bayt: /en/egypt/jobs/frontend-developer-1234567/
  m = /\/jobs\/([a-z0-9-]+?)-\d{5,}\/?$/i.exec(path);
  if (m) { out.title = words(m[1]).join(' '); return out; }
  // باقي المواقع: آخر جزء في المسار لو شكله كلام
  const seg = path.split('/').filter(Boolean).reverse().find(s => /[a-z]{3,}.*-[a-z]{2,}/i.test(s));
  if (seg) out.title = words(seg.replace(/\.\w+$/, '')).join(' ');
  return out;
}

// بيرجّع [{url, source, title, company, dup, dupId}] من غير تكرار جوه نفس اللصقة
export function parseLinks(text, jobs = []) {
  const urls = String(text || '').match(/https?:\/\/[^\s<>"'،,]+/g) || [];
  const seen = new Set(), out = [];
  urls.forEach(raw => {
    const u = raw.replace(/[).,;]+$/, ''), key = normUrl(u);
    if (seen.has(key)) return; seen.add(key);
    const g = guessFromUrl(u); if (!g) return;
    const dup = findDuplicate({ url: g.url }, jobs);
    out.push({ ...g, dup: !!dup, dupId: dup ? dup.id : null });
  });
  return out;
}
