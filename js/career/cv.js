// cv.js — السيرة الذاتية: نسخ متعددة، القوالب (ATS-safe)، والتفصيل على وظيفة.
// التخزين: localStorage 'job-hunter:cv' = { v: 1, active, versions: [{ id, name, lang, template, updatedAt, data }] }
import { esc } from '../ui.js';
import { skillsIn, hasSkill, canon } from './parse.js';

export const CV_KEY = 'job-hunter:cv';

export function blankData() {
  return {
    contact: { name: '', title: '', email: '', phone: '', location: '', links: [] },
    summary: '',
    experience: [],      // { role, company, location, start, end, bullets: [] }
    education: [],       // { degree, school, start, end, notes }
    skills: [],
    projects: [],        // { name, link, desc }
    languages: [],       // { name, level }
  };
}
export function newVersion(name, lang = 'en', base) {
  return { id: 'cv' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: name || 'My CV', lang, template: 'clean', updatedAt: Date.now(), data: base ? JSON.parse(JSON.stringify(base)) : blankData() };
}

function read() { try { return JSON.parse(localStorage.getItem(CV_KEY) || 'null'); } catch (_) { return null; } }
function normalize(o) {
  if (!o || !Array.isArray(o.versions)) o = { v: 1, active: null, versions: [] };
  o.versions = o.versions.filter(Boolean).map(x => {
    const d = Object.assign(blankData(), x.data || {});
    d.contact = Object.assign(blankData().contact, d.contact || {});
    ['experience', 'education', 'skills', 'projects', 'languages'].forEach(k => { if (!Array.isArray(d[k])) d[k] = []; });
    d.contact.links = Array.isArray(d.contact.links) ? d.contact.links : [];
    d.experience.forEach(e => { e.bullets = Array.isArray(e.bullets) ? e.bullets : String(e.bullets || '').split('\n').filter(Boolean); });
    return { id: x.id || newVersion().id, name: x.name || 'CV', lang: x.lang === 'ar' ? 'ar' : 'en', template: x.template === 'modern' ? 'modern' : 'clean', updatedAt: x.updatedAt || Date.now(), data: d };
  });
  if (!o.versions.find(x => x.id === o.active)) o.active = o.versions[0] ? o.versions[0].id : null;
  o.v = 1; return o;
}
let cache = null;
export function all() { if (!cache) cache = normalize(read()); return cache; }
export function save() { try { localStorage.setItem(CV_KEY, JSON.stringify(all())); return true; } catch (_) { return false; } }
export function active() { const o = all(); return o.versions.find(x => x.id === o.active) || null; }
export function setActive(id) { const o = all(); if (o.versions.find(x => x.id === id)) { o.active = id; save(); } }
export function add(v) { const o = all(); o.versions.push(v); o.active = v.id; save(); return v; }
export function remove(id) { const o = all(); const i = o.versions.findIndex(x => x.id === id); if (i < 0) return null; const [v] = o.versions.splice(i, 1); if (o.active === id) o.active = o.versions[0] ? o.versions[0].id : null; save(); return { v, i }; }
export function restore(v, i) { const o = all(); o.versions.splice(i, 0, v); o.active = v.id; save(); }
export function touch(v) { v.updatedAt = Date.now(); save(); }
export function reload() { cache = null; return all(); }
export function exportJSON(v) { return JSON.stringify({ app: 'job-hunter', kind: 'cv', v: 1, cv: v }, null, 2); }
export function importJSON(text) {
  const o = JSON.parse(text); const src = o.cv || o;
  if (!src || typeof src !== 'object' || !(src.data || src.contact)) throw new Error('bad-file');
  const v = normalize({ versions: [src.data ? src : { name: 'Imported CV', data: src }] }).versions[0];
  v.id = newVersion().id; return add(v);
}

// ---------- نص السيرة (للتحليل والتفصيل) ----------
export function plainText(v) {
  const d = v.data, c = d.contact, L = [];
  L.push(c.name, c.title, [c.email, c.phone, c.location].filter(Boolean).join(' | '), c.links.join(' '));
  if (d.summary) L.push('', 'Summary', d.summary);
  if (d.experience.length) { L.push('', 'Experience'); d.experience.forEach(e => { L.push(`${e.role} — ${e.company} ${e.start || ''}–${e.end || ''}`); e.bullets.forEach(b => L.push('- ' + b)); }); }
  if (d.education.length) { L.push('', 'Education'); d.education.forEach(e => L.push(`${e.degree} — ${e.school} ${e.start || ''}–${e.end || ''} ${e.notes || ''}`)); }
  if (d.skills.length) L.push('', 'Skills', d.skills.join(', '));
  if (d.projects.length) { L.push('', 'Projects'); d.projects.forEach(p => L.push(`${p.name} ${p.link || ''} — ${p.desc || ''}`)); }
  if (d.languages.length) L.push('', 'Languages', d.languages.map(l => `${l.name} (${l.level || ''})`).join(', '));
  return L.filter(x => x != null).join('\n');
}

// ---------- استيراد من نص ملصوق (تقريبي، والمستخدم بيراجع) ----------
const HEAD = {
  summary: /^(summary|profile|about( me)?|objective|نبذة|ملخص|عني)\s*:?$/i,
  experience: /^(experience|work experience|employment|work history|الخبرات?|الخبرة العملية)\s*:?$/i,
  education: /^(education|التعليم|المؤهلات)\s*:?$/i,
  skills: /^(skills|technical skills|المهارات)\s*:?$/i,
  projects: /^(projects|المشاريع)\s*:?$/i,
  languages: /^(languages|اللغات)\s*:?$/i,
};
export function fromText(text) {
  const d = blankData(), lines = String(text || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean);
  const email = (text.match(/[\w.+-]+@[\w-]+\.[\w.]+/) || [])[0]; if (email) d.contact.email = email;
  const phone = (text.match(/\+?\d[\d\s-]{7,}\d/) || [])[0]; if (phone) d.contact.phone = phone.trim();
  d.contact.links = [...new Set(text.match(/(?:https?:\/\/)?(?:www\.)?(?:linkedin\.com|github\.com)\/[\w\-/.%]+/gi) || [])];
  let sec = 'head', cur = null;
  const head = [];
  lines.forEach(line => {
    const h = Object.keys(HEAD).find(k => HEAD[k].test(line));
    if (h) { sec = h; cur = null; return; }
    if (sec === 'head') { if (!/@|\d{6,}|linkedin|github/i.test(line)) head.push(line); return; }
    if (sec === 'summary') d.summary = (d.summary ? d.summary + ' ' : '') + line;
    else if (sec === 'skills') d.skills.push(...line.split(/[,،•|·]/).map(s => s.replace(/^[-*]\s*/, '').trim()).filter(Boolean));
    else if (sec === 'languages') line.split(/[,،]/).forEach(s => { const m = /^(.+?)\s*[\(\-–:]\s*([^)]*)\)?$/.exec(s.trim()); d.languages.push(m ? { name: m[1].trim(), level: m[2].trim() } : { name: s.trim(), level: '' }); });
    else if (sec === 'experience') {
      if (/^[-*•]/.test(line) && cur) cur.bullets.push(line.replace(/^[-*•]\s*/, ''));
      else { const m = /^(.+?)\s+(?:—|–|-|at|@|في)\s+(.+?)(?:\s+(\d{4}.*))?$/.exec(line); cur = { role: m ? m[1] : line, company: m ? m[2] : '', location: '', start: m && m[3] ? m[3].split(/[–-]/)[0].trim() : '', end: m && m[3] ? (m[3].split(/[–-]/)[1] || '').trim() : '', bullets: [] }; d.experience.push(cur); }
    } else if (sec === 'education') { const m = /^(.+?)\s+(?:—|–|-|,)\s+(.+)$/.exec(line); d.education.push({ degree: m ? m[1] : line, school: m ? m[2] : '', start: '', end: '', notes: '' }); }
    else if (sec === 'projects') { if (/^[-*•]/.test(line) && d.projects.length) { const p = d.projects[d.projects.length - 1]; p.desc = (p.desc ? p.desc + ' ' : '') + line.replace(/^[-*•]\s*/, ''); } else { const m = /^(.+?)\s+(?:—|–|-|:)\s+(.+)$/.exec(line); d.projects.push({ name: m ? m[1] : line, link: '', desc: m ? m[2] : '' }); } }
  });
  if (head[0]) d.contact.name = head[0];
  if (head[1]) d.contact.title = head[1];
  d.skills = [...new Set(d.skills.map(canon))];
  return d;
}

// ---------- القوالب (HTML حقيقي، عمود واحد، من غير جداول للتخطيط → يتقري في الـ ATS) ----------
const L = {
  en: { summary: 'Summary', experience: 'Experience', education: 'Education', skills: 'Skills', projects: 'Projects', languages: 'Languages', present: 'Present' },
  ar: { summary: 'نبذة', experience: 'الخبرات', education: 'التعليم', skills: 'المهارات', projects: 'المشاريع', languages: 'اللغات', present: 'حتى الآن' },
};
function safeHref(u) { u = String(u || '').trim(); if (!u) return ''; if (!/^https?:\/\//i.test(u)) u = 'https://' + u; return /^https:\/\/[\w.-]+/i.test(u) ? u : ''; }
function linkLabel(u) { return String(u).replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''); }
function dates(a, b, lang) { if (!a && !b) return ''; return esc(a || '') + ' – ' + esc(b || L[lang].present); }

export function renderCV(v, { highlight } = {}) {
  const d = v.data, c = d.contact, lang = v.lang, t = L[lang];
  const hl = s => {
    let out = esc(s);
    if (highlight && highlight.length) highlight.forEach(k => { const rx = new RegExp('(^|[^\\p{L}\\p{N}+#])(' + k.replace(/[.*+?^${}()|[\]\\/#]/g, '\\$&') + ')(?=$|[^\\p{L}\\p{N}+#])', 'giu'); out = out.replace(rx, '$1<mark>$2</mark>'); });
    return out;
  };
  const contact = [c.email && `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>`, c.phone && `<span dir="ltr">${esc(c.phone)}</span>`, c.location && esc(c.location),
    ...c.links.map(l => { const h = safeHref(l); return h ? `<a href="${esc(h)}">${esc(linkLabel(l))}</a>` : ''; })].filter(Boolean);
  const sec = (key, inner) => inner ? `<section class="cvs cvs-${key}"><h2>${t[key]}</h2>${inner}</section>` : '';
  return `<article class="cv cv-${v.template}" lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">
    <header class="cv-head"><h1>${esc(c.name || (lang === 'ar' ? 'اسمك' : 'Your name'))}</h1>${c.title ? `<p class="cv-title">${hl(c.title)}</p>` : ''}
      ${contact.length ? `<p class="cv-contact">${contact.join('<span class="sep" aria-hidden="true"> · </span>')}</p>` : ''}</header>
    ${sec('summary', d.summary ? `<p>${hl(d.summary)}</p>` : '')}
    ${sec('experience', d.experience.map(e => `<div class="cv-item"><div class="cv-row"><h3>${hl(e.role)}${e.company ? `<span class="at">${lang === 'ar' ? ' — ' : ' — '}${esc(e.company)}</span>` : ''}</h3><span class="cv-dates">${dates(e.start, e.end, lang)}</span></div>
        ${e.location ? `<p class="cv-loc">${esc(e.location)}</p>` : ''}${e.bullets.length ? `<ul>${e.bullets.map(b => `<li>${hl(b)}</li>`).join('')}</ul>` : ''}</div>`).join(''))}
    ${sec('projects', d.projects.map(p => { const h = safeHref(p.link); return `<div class="cv-item"><h3>${esc(p.name)}${h ? ` <a class="cv-plink" href="${esc(h)}">${esc(linkLabel(p.link))}</a>` : ''}</h3>${p.desc ? `<p>${hl(p.desc)}</p>` : ''}</div>`; }).join(''))}
    ${sec('education', d.education.map(e => `<div class="cv-item"><div class="cv-row"><h3>${esc(e.degree)}${e.school ? `<span class="at"> — ${esc(e.school)}</span>` : ''}</h3><span class="cv-dates">${dates(e.start, e.end, lang)}</span></div>${e.notes ? `<p>${hl(e.notes)}</p>` : ''}</div>`).join(''))}
    ${sec('skills', d.skills.length ? `<p class="cv-skills">${d.skills.map(s => hl(s)).join(', ')}</p>` : '')}
    ${sec('languages', d.languages.length ? `<p>${d.languages.map(l => esc(l.name) + (l.level ? ` (${esc(l.level)})` : '')).join(', ')}</p>` : '')}
  </article>`;
}

// ---------- التفصيل على وظيفة ----------
const STOP = new Set('and or the a an to of in on for with as at by be is are we you our your will from this that have has years year experience strong good knowledge ability skills work team plus nice using use etc'.split(' '));
export function jobKeywords(job) {
  const out = new Map();
  (job.requirements || []).forEach(r => { const k = canon(r); if (k && !STOP.has(k.toLowerCase())) out.set(k.toLowerCase(), k); });
  skillsIn([job.title, job.description].join(' ')).forEach(k => out.set(k.toLowerCase(), k));
  return [...out.values()];
}
export function tailor(v, job) {
  const text = plainText(v), keys = jobKeywords(job);
  const present = keys.filter(k => hasSkill(text, k));
  const missing = keys.filter(k => !present.includes(k));
  const inSkills = k => v.data.skills.some(s => canon(s).toLowerCase() === k.toLowerCase());
  // أنسب خبرة لكل كلمة ناقصة: اللي فيها أكتر كلمات مشتركة مع الوظيفة
  const exp = v.data.experience.map((e, i) => ({ i, e, score: keys.filter(k => hasSkill([e.role, e.company, ...e.bullets].join(' '), k)).length })).sort((a, b) => b.score - a.score);
  const where = missing.map(k => ({ keyword: k, place: exp.length ? 'experience' : 'skills', exp: exp[0] ? exp[0].e : null }));
  const score = keys.length ? Math.round(present.length / keys.length * 100) : 0;
  return { keys, present, missing, where, score, notInSkills: present.filter(k => !inSkills(k)) };
}
