// find/csv.js — استيراد CSV كامل: قراءة، تخمين الأعمدة (LinkedIn «Saved Jobs» / «Job Applications» أو أي ملف)،
// معاينة، شيل المكرر، واستيراد.
import { findDuplicate, sourceOf } from './clip.js';

export function parseRows(text) {
  text = String(text || '').replace(/^﻿/, '');
  const first = text.split(/\r?\n/, 1)[0] || '';
  const delim = [',', ';', '\t'].map(d => [d, first.split(d).length]).sort((a, b) => b[1] - a[1])[0][0];
  const rows = []; let row = [], cur = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; continue; }
    if (c === '"' && cur === '') q = true;
    else if (c === delim) { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
  return rows.filter(r => r.some(x => String(x).trim()));
}

export const FIELDS = ['title', 'company', 'location', 'url', 'status', 'dateApplied', 'salary', 'source', 'notes'];
const ALIAS = {
  title: ['job title', 'title', 'position', 'role', 'job', 'job name', 'الوظيفة', 'المسمى', 'المسمى الوظيفي', 'اسم الوظيفة'],
  company: ['company name', 'company', 'employer', 'organization', 'الشركة', 'اسم الشركة', 'جهة العمل'],
  location: ['location', 'city', 'job location', 'المكان', 'المدينة', 'الموقع'],
  url: ['job url', 'url', 'link', 'job link', 'posting url', 'اللينك', 'الرابط'],
  status: ['status', 'stage', 'application status', 'الحالة', 'المرحلة'],
  dateApplied: ['application date', 'date applied', 'applied on', 'applied', 'saved date', 'date', 'تاريخ التقديم', 'التاريخ'],
  salary: ['salary', 'pay', 'compensation', 'الراتب', 'المرتب'],
  source: ['source', 'site', 'board', 'المصدر'],
  notes: ['notes', 'note', 'comments', 'ملاحظات', 'الملاحظات'],
};
const strip = s => String(s || '').trim().toLowerCase().replace(/^﻿/, '').replace(/^["']|["']$/g, '');

export function guessMapping(header) {
  const h = header.map(strip), map = {}, used = new Set();
  FIELDS.forEach(f => {
    let i = h.findIndex((x, k) => !used.has(k) && ALIAS[f].includes(x));
    if (i < 0) i = h.findIndex((x, k) => !used.has(k) && ALIAS[f].some(a => a.length > 3 && x.includes(a)));
    if (i >= 0) { map[f] = i; used.add(i); }
  });
  return map;
}
// ملف LinkedIn «Job Applications» فيه Application Date → الحالة «اتقدّمت». «Saved Jobs» → «محفوظة».
export function guessKind(header) {
  const h = header.map(strip);
  if (h.includes('application date')) return 'applications';
  if (h.includes('saved date')) return 'saved';
  return 'generic';
}

const STAGE = { saved: 'saved', wishlist: 'saved', bookmarked: 'saved', 'محفوظة': 'saved', applied: 'applied', 'اتقدّمت': 'applied', 'تم التقديم': 'applied', submitted: 'applied',
  interview: 'interview', interviewing: 'interview', 'مقابلة': 'interview', offer: 'offer', 'عرض': 'offer', rejected: 'rejected', declined: 'rejected', 'مرفوضة': 'rejected', 'رفض': 'rejected' };
export function toStage(v, fallback) { const k = strip(v); return STAGE[k] || fallback; }

// «12/1/24, 10:03 AM» (LinkedIn) / «2024-12-01» / «01/12/2024» → YYYY-MM-DD
export function toIsoDate(v) {
  const s = String(v || '').trim(); if (!s) return '';
  let m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return m[1] + '-' + m[2].padStart(2, '0') + '-' + m[3].padStart(2, '0');
  m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(s);
  if (m) {
    let a = +m[1], b = +m[2], y = +m[3]; if (y < 100) y += 2000;
    let mo = a, d = b; if (a > 12 && b <= 12) { mo = b; d = a; }   // لو اليوم الأول (01/12) — الشكل الأمريكي هو الافتراضي
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return '';
    return y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  const d = new Date(s); if (!isNaN(d)) return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  return '';
}

const clean = v => String(v ?? '').trim().replace(/^'(?=[=+\-@])/, '');
// بيرجّع { items:[{fields, dup, row}], fresh, dups, invalid }
export function preview(rows, map, { kind = 'generic', jobs } = {}) {
  const body = rows.slice(1), seen = [];
  const fallbackStage = kind === 'applications' ? 'applied' : 'saved';
  const items = body.map((r, i) => {
    const g = f => map[f] != null ? clean(r[map[f]]) : '';
    const f = { title: g('title'), company: g('company'), location: g('location'), url: /^https?:\/\//.test(g('url')) ? g('url') : '', salary: g('salary'), notes: g('notes'), source: g('source') };
    f.status = toStage(g('status'), fallbackStage);
    const d = toIsoDate(g('dateApplied')); if (d && f.status !== 'saved') f.dateApplied = d;
    if (!f.source && f.url) f.source = sourceOf(f.url);
    if (!f.title) return { row: i + 2, fields: f, invalid: true };
    const dup = findDuplicate(f, jobs) || findDuplicate(f, seen);
    if (!dup) seen.push(f);
    return { row: i + 2, fields: f, dup: !!dup, dupOf: dup && dup.id != null ? dup.id : null };
  });
  return { items, fresh: items.filter(x => !x.invalid && !x.dup).length, dups: items.filter(x => x.dup).length, invalid: items.filter(x => x.invalid).length };
}
