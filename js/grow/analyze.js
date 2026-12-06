// grow/analyze.js — تحليل إجابة المقابلة على الجهاز (من غير نت): سرعة الكلام، كلمات الحشو، هيكل STAR،
// الطول، والكلمات المطلوبة في الوظيفة. دوال صافية علشان تتجرّب.

const FILLERS = {
  en: ['um', 'uh', 'erm', 'like', 'you know', 'basically', 'actually', 'kind of', 'sort of', 'i mean'],
  ar: ['يعني', 'اممم', 'امم', 'ااه', 'بص', 'طب', 'أصل', 'اصل', 'زي ما تقول', 'حاجة كده', 'فاهمني'],
};
// كلمات بتدل على كل جزء من STAR
const STAR = {
  s: { en: ['when i was', 'at my previous', 'in my last', 'situation', 'we had', 'the team was', 'at the time', 'last year', 'context'], ar: ['لما كنت', 'في شغلي', 'في الشركة', 'الموقف', 'كان عندنا', 'وقتها', 'السنة اللي فاتت', 'في مشروع'] },
  t: { en: ['my task', 'i was responsible', 'my role', 'the goal', 'i needed to', 'i had to', 'challenge', 'responsible for'], ar: ['مهمتي', 'كنت مسؤول', 'دوري', 'الهدف', 'كان لازم', 'المطلوب', 'التحدي'] },
  a: { en: ['i built', 'i decided', 'i created', 'i led', 'i wrote', 'i designed', 'i implemented', 'i talked', 'so i', 'i started', 'i organized', 'i fixed'], ar: ['عملت', 'قررت', 'بنيت', 'كتبت', 'صممت', 'نفذت', 'كلمت', 'فبدأت', 'نظمت', 'صلحت', 'قدت'] },
  r: { en: ['as a result', 'result', 'reduced', 'increased', 'improved', 'saved', 'which led', 'in the end', 'we delivered', 'percent', '%'], ar: ['النتيجة', 'وفرنا', 'قللت', 'زودت', 'حسنت', 'في الآخر', 'سلمنا', 'بالمية', '%', 'نتيجة'] },
};

const norm = s => String(s || '').toLowerCase()
  .replace(/[ً-ْـ]/g, '')                       // تشكيل وتطويل
  .replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
  .replace(/[^\p{L}\p{N}%+#. ]+/gu, ' ').replace(/\s+/g, ' ').trim();
const normAr = s => norm(s);

export function words(text) { const t = norm(text); return t ? t.split(' ').filter(Boolean) : []; }

function countPhrase(text, phrase) {
  const t = ' ' + norm(text) + ' ', p = ' ' + normAr(phrase) + ' ';
  if (!p.trim()) return 0;
  let n = 0, i = 0;
  while ((i = t.indexOf(p, i)) >= 0) { n++; i += p.length - 1; }
  return n;
}

export function fillers(text, lang) {
  const list = lang === 'ar' ? FILLERS.ar : lang === 'en' ? FILLERS.en : FILLERS.en.concat(FILLERS.ar);
  const found = {};
  list.forEach(f => { const n = countPhrase(text, f); if (n) found[f] = n; });
  // «like» بعد فعل (I like) مش حشو — نشيل الحالات الواضحة
  if (found.like) { const fp = (String(text).toLowerCase().match(/\b(i|you|we|they|would|really|i'd|don't|didn't)\s+like\b/g) || []).length; found.like -= fp; if (found.like <= 0) delete found.like; }   // من غير فاصلة بينهم = فعل مش حشو
  const total = Object.values(found).reduce((a, b) => a + b, 0);
  return { total, found };
}

export function star(text) {
  const out = {};
  for (const k of Object.keys(STAR)) out[k] = STAR[k].en.concat(STAR[k].ar).some(c => countPhrase(text, c) > 0 || (c === '%' && /%/.test(text)));
  out.count = ['s', 't', 'a', 'r'].filter(k => out[k]).length;
  // أرقام في الإجابة بتدل غالبًا على نتيجة
  out.numbers = (String(text).match(/\d+(\.\d+)?\s?(%|x|k)?/gi) || []).length;
  if (!out.r && out.numbers >= 1 && out.a) { out.r = true; out.count = ['s', 't', 'a', 'r'].filter(k => out[k]).length; }
  return out;
}

export function keywords(text, reqs = []) {
  const t = ' ' + norm(text) + ' ';
  const hit = [], miss = [];
  (reqs || []).map(r => String(r).trim()).filter(Boolean).forEach(r => {
    const n = norm(r); const alt = n.replace(/\.js$/, '').replace(/\s*\(.*\)$/, '');
    if (t.includes(' ' + n + ' ') || (alt && t.includes(' ' + alt + ' '))) hit.push(r); else miss.push(r);
  });
  return { hit, miss };
}

// التقييم الكامل. secs = مدة الكلام بالثواني
export function analyze(text, { secs = 0, lang = 'en', reqs = [], target = [60, 120] } = {}) {
  const w = words(text).length;
  const wpm = secs >= 10 ? Math.round(w / (secs / 60)) : 0;   // أقل من 10 ثواني السرعة مالهاش معنى
  const f = fillers(text, lang), s = star(text), k = keywords(text, reqs);
  const fillerRate = w ? f.total / w : 0;
  let score = 100;
  const tips = [];
  // الطول
  if (secs && secs < target[0]) { score -= Math.min(20, Math.round((target[0] - secs) / 3)); tips.push({ k: 'short', secs }); }
  else if (secs > target[1]) { score -= Math.min(15, Math.round((secs - target[1]) / 6)); tips.push({ k: 'long', secs }); }
  // السرعة (العربي أبطأ شوية في عدد الكلمات)
  const [lo, hi] = lang === 'ar' ? [90, 160] : [110, 170];
  if (wpm && wpm < lo) { score -= 8; tips.push({ k: 'slow', wpm }); } else if (wpm > hi) { score -= 8; tips.push({ k: 'fast', wpm }); }
  // الحشو
  if (fillerRate > 0.03) { score -= Math.min(20, Math.round(fillerRate * 300)); tips.push({ k: 'fillers', n: f.total, top: Object.entries(f.found).sort((a, b) => b[1] - a[1])[0] }); }
  // STAR
  const missing = ['s', 't', 'a', 'r'].filter(x => !s[x]);
  score -= missing.length * 7;
  if (missing.length) tips.push({ k: 'star', missing });
  if (!s.numbers) { score -= 5; tips.push({ k: 'numbers' }); }
  // كلمات الوظيفة
  if (reqs && reqs.length) {
    const cover = k.hit.length / reqs.length;
    if (cover < 0.34) { score -= 10; tips.push({ k: 'keywords', miss: k.miss.slice(0, 3) }); }
  }
  if (w < 25) { score = Math.min(score, 35); tips.unshift({ k: 'tooFew', w }); }
  score = Math.max(0, Math.min(100, Math.round(score)));
  // أهم 3 نصايح بالترتيب ده
  const order = ['tooFew', 'star', 'fillers', 'short', 'long', 'keywords', 'numbers', 'fast', 'slow'];
  tips.sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k));
  return { words: w, secs, wpm, fillers: f, star: s, keywords: k, score, tips: tips.slice(0, 3), fillerRate };
}
