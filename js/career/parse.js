// parse.js — قراءة نص السيرة الذاتية على الجهاز (txt / md / docx / pdf) وتحليلها. مفيش أي رفع لأي مكان.

// ---------- استخراج النص ----------
function inflate(bytes, fmt) {
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream(fmt))).arrayBuffer().then(b => new Uint8Array(b));
}

// docx = zip: نلاقي word/document.xml في الـ central directory ونفكّه (deflate-raw)
export async function docxText(buf) {
  const u = new Uint8Array(buf), dv = new DataView(buf);
  let i = u.length - 22;
  while (i >= 0 && dv.getUint32(i, true) !== 0x06054b50) i--;
  if (i < 0) throw new Error('not-zip');
  const n = dv.getUint16(i + 10, true); let p = dv.getUint32(i + 16, true);
  for (let k = 0; k < n; k++) {
    const meth = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), fl = dv.getUint16(p + 28, true),
      xl = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(u.subarray(p + 46, p + 46 + fl));
    if (name === 'word/document.xml') {
      const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
      const data = u.subarray(start, start + csize);
      const x = meth === 0 ? data : await inflate(data, 'deflate-raw');
      return new TextDecoder().decode(x)
        .replace(/<\/w:p>/g, '\n').replace(/<w:tab\/>/g, ' ').replace(/<w:br\/>/g, '\n').replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");
    }
    p += 46 + fl + xl + cl;
  }
  throw new Error('no-document');
}

// ASCII85 (ReportLab وغيره بيستخدموه قبل الضغط)
export function a85(d) {
  const out = []; let g = [];
  for (let i = 0; i < d.length; i++) {
    const c = d[i]; if (c === 126) break; if (c <= 32) continue;
    if (c === 122 && !g.length) { out.push(0, 0, 0, 0); continue; }
    g.push(c - 33);
    if (g.length === 5) { const n = (((g[0] * 85 + g[1]) * 85 + g[2]) * 85 + g[3]) * 85 + g[4]; out.push(n >>> 24 & 255, n >>> 16 & 255, n >>> 8 & 255, n & 255); g = []; }
  }
  if (g.length) {
    const k = g.length; while (g.length < 5) g.push(84);
    const m = (((g[0] * 85 + g[1]) * 85 + g[2]) * 85 + g[3]) * 85 + g[4];
    [m >>> 24 & 255, m >>> 16 & 255, m >>> 8 & 255, m & 255].slice(0, k - 1).forEach(x => out.push(x));
  }
  return new Uint8Array(out);
}

// PDF نصّي: نفك الـ streams (Flate / ASCII85) ونقرا أوامر النص Tj / TJ
export async function pdfText(buf) {
  const u = new Uint8Array(buf), s = new TextDecoder('latin1').decode(u), jobs = [], re = /stream\r?\n/g;
  let m;
  while ((m = re.exec(s))) {
    const st = m.index + m[0].length, en = s.indexOf('endstream', st); if (en < 0) break;
    const head = s.slice(Math.max(0, m.index - 300), m.index);
    let data = u.subarray(st, en);
    if (/ASCII85Decode|\/A85/.test(head)) data = a85(data);
    jobs.push(/FlateDecode|\/Fl\b/.test(head) ? inflate(data, 'deflate').catch(() => new Uint8Array(0)) : Promise.resolve(data));
    re.lastIndex = en;
  }
  const parts = await Promise.all(jobs), out = [];
  parts.forEach(p => {
    const c = new TextDecoder('latin1').decode(p);
    if (!/T[Jj]/.test(c)) return;
    c.replace(/\[((?:\\.|[^\]])*)\]\s*TJ|\(((?:\\.|[^)])*)\)\s*Tj|(T\*|Td|TD|ET)/g, (all, arr, one, br) => {
      if (br) { out.push(br === 'ET' ? '\n' : ' '); return ''; }
      const src = arr != null ? (arr.match(/\((?:\\.|[^)])*\)/g) || []).map(x => x.slice(1, -1)).join('') : one;
      out.push(src.replace(/\\([nrt()\\])/g, (_, ch) => ({ n: '\n', r: '', t: ' ', '(': '(', ')': ')', '\\': '\\' }[ch])).replace(/\\\d{3}/g, ' '));
      return '';
    });
  });
  return out.join('').replace(/[ \t]+/g, ' ');
}

export async function fileText(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (file.size > 8 * 1024 * 1024) throw Object.assign(new Error('too-big'), { code: 'too-big' });
  if (ext === 'txt' || ext === 'md') return file.text();
  if (ext === 'doc') throw Object.assign(new Error('doc'), { code: 'doc' });
  const buf = await file.arrayBuffer();
  if (ext === 'docx') return docxText(buf);
  if (ext === 'pdf') return pdfText(buf);
  throw Object.assign(new Error('type'), { code: 'type' });
}

// ---------- قاموس المهارات (مع مترادفات) ----------
export const SKILLS = [
  ['JavaScript', 'js', 'ecmascript', 'es6'], ['TypeScript', 'ts'], ['React', 'react.js', 'reactjs'], ['React Native'], ['Angular'], ['Vue', 'vue.js', 'vuejs'],
  ['Next.js', 'nextjs'], ['Node.js', 'node', 'nodejs'], ['Express'], ['NestJS'], ['Python'], ['Django'], ['Flask'], ['FastAPI'], ['Java'], ['Spring'],
  ['C#', 'csharp'], ['.NET', 'dotnet', 'asp.net'], ['PHP'], ['Laravel'], ['Go', 'golang'], ['Rust'], ['Kotlin'], ['Swift'], ['Flutter'], ['Dart'],
  ['SQL'], ['MySQL'], ['PostgreSQL', 'postgres'], ['MongoDB', 'mongo'], ['Redis'], ['GraphQL'], ['REST', 'rest api', 'restful'], ['HTML', 'html5'], ['CSS', 'css3'],
  ['Sass', 'scss'], ['Tailwind', 'tailwindcss'], ['Bootstrap'], ['Git', 'github', 'gitlab'], ['Docker'], ['Kubernetes', 'k8s'], ['AWS', 'amazon web services'],
  ['Azure'], ['GCP', 'google cloud'], ['Linux'], ['CI/CD', 'ci cd', 'github actions', 'jenkins'], ['Jest'], ['Cypress'], ['Playwright'], ['Selenium'],
  ['Testing', 'unit testing', 'test automation', 'qa'], ['Figma'], ['Photoshop'], ['Excel'], ['Power BI', 'powerbi'], ['Tableau'], ['Odoo'], ['ERP'], ['SAP'],
  ['OWL'], ['XML'], ['Machine learning', 'ml'], ['Data analysis', 'data analytics'], ['Pandas'], ['NumPy', 'numpy'], ['RxJS'], ['Redux'], ['Webpack'], ['Vite'],
  ['Performance', 'web performance'], ['Accessibility', 'a11y', 'wcag'], ['Agile'], ['Scrum'], ['Jira'], ['System design'], ['Microservices'],
  ['Communication'], ['Leadership'], ['Teamwork'], ['Problem solving'], ['Project management'], ['English'], ['Arabic'],
];
const esc = s => s.replace(/[.*+?^${}()|[\]\\/#]/g, '\\$&');
const RX = new Map(SKILLS.map(([name, ...syn]) => [name, new RegExp('(^|[^a-z0-9+#.])(' + [name, ...syn].map(x => esc(x.toLowerCase())).join('|') + ')($|[^a-z0-9+#])', 'i')]));
export function skillsIn(text) { const t = String(text || ''); return SKILLS.map(s => s[0]).filter(n => RX.get(n).test(t)); }
export function hasSkill(text, name) {
  const rx = RX.get(name); if (rx) return rx.test(String(text || ''));
  return new RegExp('(^|[^\\p{L}\\p{N}+#.])' + esc(String(name).toLowerCase()) + '($|[^\\p{L}\\p{N}+#])', 'iu').test(String(text || '').toLowerCase());
}
// اسم المهارة الموحّد (ts → TypeScript)
export function canon(word) {
  const w = String(word || '').trim().toLowerCase(); if (!w) return '';
  const hit = SKILLS.find(([n, ...syn]) => n.toLowerCase() === w || syn.includes(w));
  return hit ? hit[0] : String(word).trim();
}

// ---------- التحليل ----------
const SECTIONS = [
  ['experience', /experience|employment|work history|الخبر|الخبرات/i],
  ['education', /education|university|degree|التعليم|جامعة|بكالوريوس/i],
  ['skills', /skills|المهارات/i],
  ['projects', /projects|المشاريع|مشاريع/i],
  ['summary', /summary|profile|objective|about me|نبذة|ملخص/i],
];
const VERBS = /\b(built|led|created|designed|developed|improved|reduced|increased|launched|managed|delivered|automated|implemented|migrated|optimized|mentored|owned|shipped|cut|grew|scaled)\b|(طوّرت|طورت|بنيت|قدت|حسّنت|حسنت|قللت|زوّدت|أطلقت|نفّذت|نفذت|صممت)/gi;

export function analyze(text) {
  const t = String(text || '');
  const words = (t.match(/[\p{L}\p{N}][\p{L}\p{N}'+#.-]*/gu) || []).length;
  const found = skillsIn(t);
  const nums = (t.match(/\d+(\.\d+)?\s?(%|٪|k\b|m\b|x\b|\+)|\$\s?\d|\d{2,}\s?(users|clients|customers|orders|عميل|مستخدم|طلب)/gi) || []).length;
  const verbs = (t.match(VERBS) || []).length;
  const sections = SECTIONS.filter(s => s[1].test(t)).map(s => s[0]);
  const tips = [];
  const has = re => re.test(t);
  if (!has(/[\w.+-]+@[\w-]+\.[\w.]+/)) tips.push('email');
  if (!has(/(\+?\d[\d\s-]{7,}\d)/)) tips.push('phone');
  if (!has(/linkedin\.com|github\.com/i)) tips.push('links');
  SECTIONS.forEach(([id]) => { if (!sections.includes(id)) tips.push('section:' + id); });
  if (nums < 3) tips.push('numbers');
  if (verbs < 4) tips.push('verbs');
  if (words > 900) tips.push('long');
  if (words < 150) tips.push('short');
  const score = Math.max(0, Math.min(100, 100 - tips.length * 9 + Math.min(nums, 6) * 2));
  return { words, skills: found, numbers: nums, verbs, sections, tips, score };
}
