// roadmaps.js — خرايط المسارات (اتنقلت من موقع Career Roadmaps القديم — road-maps-career-) + حفظ التقدّم.
// المحتوى منقول زي ما هو من الموقع القديم (6 مسارات × 4 خطوات)، مع ترجمة عربي للعناوين والشرح؛
// أسماء الأدوات والتقنيات فضلت زي ما هي. مفاتيح التقدّم «رقم الخطوة-رقم البند» نفس الموقع القديم بالظبط.
import * as E from './engine.js';

const S = (en, ar, den, dar, items, tools) => ({ t: [en, ar], desc: [den, dar], items, tools });
const I = (en, ar) => [en, ar];

export const ROADMAPS = [
  { id: 'devops', t: ['DevOps Engineer', 'مهندس DevOps'], track: 'devops',
    desc: ['Learn to automate software development and deployment processes, manage infrastructure, and implement CI/CD pipelines.',
      'اتعلّم تعمل أوتوميشن لتطوير البرمجيات ونشرها، وتدير البنية التحتية، وتبني CI/CD pipelines.'],
    card: ['Bridge development and operations with automation', 'تربط التطوير بالتشغيل بالأوتوميشن'],
    skills: ['CI/CD Pipelines', 'Containerization', 'Cloud Platforms', 'Infrastructure as Code'],
    steps: [
      S('Version Control', 'إدارة النسخ', 'Master Git for tracking changes and collaborating on code.', 'اتقن Git علشان تتابع التغييرات وتشتغل مع فريق على نفس الكود.', [
        I('Git basics (clone, commit, push, pull)', 'أساسيات Git (clone و commit و push و pull)'),
        I('Branching and merging strategies', 'طرق الـ branching والـ merging'),
        I('Resolving conflicts', 'حل الـ conflicts')], ['Git', 'GitHub', 'GitLab']),
      S('CI/CD Pipelines', 'CI/CD Pipelines', 'Automate testing and deployment for reliable releases.', 'خلّي الاختبار والنشر أوتوماتيك علشان كل إصدار يطلع مضمون.', [
        I('Jenkins, GitHub Actions, CircleCI', 'Jenkins و GitHub Actions و CircleCI'),
        I('Build pipelines and workflows', 'بناء الـ pipelines والـ workflows'),
        I('Rollback strategies', 'طرق الرجوع لنسخة سابقة (Rollback)')], ['Jenkins', 'GitHub Actions', 'ArgoCD']),
      S('Containerization', 'الحاويات (Containers)', 'Package applications with dependencies for consistency.', 'غلّف التطبيق مع كل اللي محتاجه علشان يشتغل بنفس الشكل في أي مكان.', [
        I('Docker fundamentals', 'أساسيات Docker'),
        I('Creating and managing containers', 'إنشاء الـ containers وإدارتها'),
        I('Docker Compose for multi-container apps', 'Docker Compose للتطبيقات اللي فيها أكتر من container')], ['Docker', 'Podman', 'Containerd']),
      S('Cloud Platforms', 'منصات السحابة', 'Deploy and manage applications in the cloud.', 'انشر تطبيقاتك وأدِرها على السحابة.', [
        I('AWS, Azure, or GCP fundamentals', 'أساسيات AWS أو Azure أو GCP'),
        I('Compute, storage, and networking services', 'خدمات التشغيل والتخزين والشبكات'),
        I('Serverless architectures', 'معمارية الـ Serverless')], ['AWS', 'Azure', 'Google Cloud']),
    ] },

  { id: 'ai', t: ['AI Engineer', 'مهندس ذكاء اصطناعي'], track: 'ai-engineer',
    desc: ['Learn to design, build, and deploy artificial intelligence and machine learning systems.',
      'اتعلّم تصمّم وتبني وتنشر أنظمة ذكاء اصطناعي وتعلّم آلي.'],
    card: ['Build intelligent systems with machine learning', 'ابني أنظمة ذكية بالتعلّم الآلي'],
    skills: ['Machine Learning', 'Deep Learning', 'Data Processing', 'Model Deployment'],
    steps: [
      S('Mathematics Fundamentals', 'أساسيات الرياضيات', 'Build the mathematical foundation for AI.', 'ابني الأساس الرياضي اللي الذكاء الاصطناعي قايم عليه.', [
        I('Linear algebra (vectors, matrices)', 'الجبر الخطي (المتجهات والمصفوفات)'),
        I('Calculus (derivatives, gradients)', 'التفاضل (المشتقات والـ gradients)'),
        I('Probability and statistics', 'الاحتمالات والإحصاء')], []),
      S('Programming & Data', 'البرمجة والبيانات', 'Master Python and data manipulation.', 'اتقن Python والتعامل مع البيانات.', [
        I('Python programming', 'البرمجة بـ Python'),
        I('NumPy, Pandas for data processing', 'NumPy و Pandas لمعالجة البيانات'),
        I('Data cleaning and preprocessing', 'تنضيف البيانات وتجهيزها')], ['Python', 'Pandas', 'NumPy']),
      S('Machine Learning', 'التعلّم الآلي', 'Learn core ML algorithms and techniques.', 'اتعلّم الخوارزميات والأساليب الأساسية في التعلّم الآلي.', [
        I('Supervised and unsupervised learning', 'التعلّم الموجَّه وغير الموجَّه'),
        I('Model evaluation and validation', 'تقييم النماذج والتحقق منها'),
        I('Feature engineering', 'هندسة الخصائص (Feature engineering)')], ['Scikit-learn', 'XGBoost', 'AutoML']),
      S('Deep Learning', 'التعلّم العميق', 'Build neural networks for complex tasks.', 'ابني شبكات عصبية للمهام المعقدة.', [
        I('Neural network architectures', 'معماريات الشبكات العصبية'),
        I('TensorFlow and PyTorch frameworks', 'إطارات TensorFlow و PyTorch'),
        I('Computer vision and NLP', 'الرؤية بالكمبيوتر ومعالجة اللغة (NLP)')], ['TensorFlow', 'PyTorch', 'Keras']),
    ] },

  { id: 'backend', t: ['Back-End Developer', 'مطوّر باك إند'], track: 'backend-node',
    desc: ['Learn to build server-side logic, APIs, and manage databases for web applications.',
      'اتعلّم تبني منطق السيرفر والـ APIs وتدير قواعد البيانات لتطبيقات الويب.'],
    card: ['Build server-side logic and APIs', 'ابني منطق السيرفر والـ APIs'],
    skills: ['Server-Side Programming', 'Database Management', 'API Development', 'Authentication'],
    steps: [
      S('Programming Languages', 'لغات البرمجة', 'Master a server-side programming language.', 'اتقن لغة برمجة للسيرفر.', [
        I('JavaScript (Node.js)', 'JavaScript (Node.js)'),
        I('Python (Django, Flask)', 'Python (Django و Flask)'),
        I('Java (Spring Boot)', 'Java (Spring Boot)'),
        I('PHP (Laravel)', 'PHP (Laravel)')], ['Node.js', 'Python', 'Java']),
      S('Databases', 'قواعد البيانات', 'Learn to work with both SQL and NoSQL databases.', 'اتعلّم تشتغل على قواعد بيانات SQL و NoSQL.', [
        I('Relational databases (MySQL, PostgreSQL)', 'قواعد البيانات العلائقية (MySQL و PostgreSQL)'),
        I('NoSQL databases (MongoDB, Redis)', 'قواعد بيانات NoSQL (MongoDB و Redis)'),
        I('ORM frameworks (Sequelize, TypeORM)', 'إطارات ORM (Sequelize و TypeORM)')], ['MySQL', 'MongoDB', 'PostgreSQL']),
      S('API Development', 'بناء الـ APIs', 'Build and consume RESTful and GraphQL APIs.', 'ابني واستخدم APIs بـ REST و GraphQL.', [
        I('REST principles and best practices', 'مبادئ REST وأفضل الممارسات'),
        I('GraphQL schemas and resolvers', 'الـ schemas والـ resolvers في GraphQL'),
        I('Authentication (JWT, OAuth)', 'تسجيل الدخول والتوثيق (JWT و OAuth)')], ['Express', 'GraphQL', 'Postman']),
      S('Deployment & DevOps', 'النشر و DevOps', 'Deploy and maintain back-end services.', 'انشر خدمات الباك إند وحافظ عليها شغالة.', [
        I('Containerization with Docker', 'الحاويات بـ Docker'),
        I('Server management (Nginx, Apache)', 'إدارة السيرفرات (Nginx و Apache)'),
        I('CI/CD pipelines', 'CI/CD pipelines')], ['Docker', 'Nginx', 'GitHub Actions']),
    ] },

  { id: 'frontend', t: ['Front-End Developer', 'مطوّر فرونت إند'], track: 'frontend',
    desc: ['Learn to build interactive, responsive user interfaces with modern web technologies.',
      'اتعلّم تبني واجهات تفاعلية ومتجاوبة بتقنيات الويب الحديثة.'],
    card: ['Create interactive user interfaces', 'اعمل واجهات مستخدم تفاعلية'],
    skills: ['HTML/CSS/JavaScript', 'React/Angular/Vue', 'Responsive Design', 'State Management'],
    steps: [
      S('HTML & CSS', 'HTML و CSS', 'Master the building blocks of web development.', 'اتقن الأساس اللي الويب كله مبني عليه.', [
        I('HTML5 semantic elements', 'عناصر HTML5 اللي ليها معنى (Semantic)'),
        I('CSS Flexbox and Grid', 'CSS Flexbox و Grid'),
        I('Responsive design principles', 'مبادئ التصميم المتجاوب'),
        I('CSS preprocessors (SASS, LESS)', 'معالجات CSS (SASS و LESS)')], ['HTML5', 'CSS3', 'SASS']),
      S('JavaScript', 'JavaScript', 'Add interactivity to your web pages.', 'ضيف التفاعل لصفحاتك.', [
        I('ES6+ features (arrow functions, destructuring)', 'مزايا ES6+ (arrow functions و destructuring)'),
        I('DOM manipulation', 'التعامل مع الـ DOM'),
        I('Asynchronous programming (Promises, async/await)', 'البرمجة غير المتزامنة (Promises و async/await)')], ['JavaScript', 'TypeScript', 'ESLint']),
      S('Front-End Frameworks', 'إطارات الفرونت إند', 'Build scalable applications with modern frameworks.', 'ابني تطبيقات تكبر بسهولة بالإطارات الحديثة.', [
        I('React.js (Hooks, Context API)', 'React.js (Hooks و Context API)'),
        I('Vue.js (Composition API)', 'Vue.js (Composition API)'),
        I('Angular (Components, Services)', 'Angular (Components و Services)')], ['React', 'Vue', 'Angular']),
      S('Advanced Topics', 'مواضيع متقدمة', 'Take your skills to the next level.', 'طلّع مهاراتك للمستوى اللي بعده.', [
        I('State management (Redux, Vuex)', 'إدارة الحالة (Redux و Vuex)'),
        I('Testing (Jest, Cypress)', 'الاختبارات (Jest و Cypress)'),
        I('Performance optimization', 'تحسين الأداء')], ['Redux', 'Jest', 'Webpack']),
    ] },

  { id: 'data', t: ['Data Analyst', 'محلّل بيانات'], track: 'python-data',
    desc: ['Learn to collect, process, and analyze data to extract meaningful insights.',
      'اتعلّم تجمع البيانات وتعالجها وتحلّلها علشان تطلع منها نتايج مفيدة.'],
    card: ['Transform data into actionable insights', 'حوّل البيانات لقرارات'],
    skills: ['SQL & Excel', 'Data Visualization', 'Statistical Analysis', 'Python/R'],
    steps: [
      S('Excel & Spreadsheets', 'Excel والجداول', 'Master data manipulation in spreadsheets.', 'اتقن التعامل مع البيانات في الجداول.', [
        I('Advanced formulas (VLOOKUP, INDEX-MATCH)', 'معادلات متقدمة (VLOOKUP و INDEX-MATCH)'),
        I('Pivot tables and data visualization', 'الـ Pivot tables وعرض البيانات'),
        I('Power Query for ETL', 'Power Query لتجهيز البيانات (ETL)')], ['Excel', 'Google Sheets', 'Power Query']),
      S('SQL', 'SQL', 'Query and analyze data from databases.', 'اسأل قواعد البيانات وحلّل نتايجها.', [
        I('SELECT statements with filtering', 'جمل SELECT مع الفلترة'),
        I('JOINs and subqueries', 'الـ JOINs والاستعلامات الفرعية'),
        I('Window functions', 'الـ Window functions')], ['PostgreSQL', 'MySQL', 'BigQuery']),
      S('Data Visualization', 'عرض البيانات بالرسوم', 'Communicate insights effectively.', 'وصّل النتايج بشكل واضح ومقنع.', [
        I('Dashboard design principles', 'مبادئ تصميم الداشبورد'),
        I('Tableau and Power BI', 'Tableau و Power BI'),
        I('Python libraries (Matplotlib, Seaborn)', 'مكتبات Python (Matplotlib و Seaborn)')], ['Tableau', 'Power BI', 'Matplotlib']),
      S('Python/R for Analysis', 'Python أو R للتحليل', 'Automate analysis with programming.', 'خلّي التحليل أوتوماتيك بالبرمجة.', [
        I('Pandas for data manipulation', 'Pandas للتعامل مع البيانات'),
        I('Statistical analysis', 'التحليل الإحصائي'),
        I('Basic machine learning concepts', 'مفاهيم أساسية في التعلّم الآلي')], ['Python', 'Pandas', 'R']),
    ] },

  { id: 'design', t: ['Graphic Design', 'التصميم الجرافيكي'], track: 'graphic-design',
    desc: ['Learn to create visual concepts that communicate ideas and inspire audiences.',
      'اتعلّم تعمل تصميمات بتوصّل الفكرة وتلفت نظر الجمهور.'],
    card: ['Create compelling visual communications', 'اعمل تصميمات توصّل رسالتك'],
    skills: ['Adobe Creative Suite', 'Typography & Layout', 'Brand Identity', 'UI/UX Principles'],
    steps: [
      S('Design Fundamentals', 'أساسيات التصميم', 'Master the core principles of design.', 'اتقن المبادئ الأساسية للتصميم.', [
        I('Color theory and typography', 'نظرية الألوان والخطوط'),
        I('Layout and composition', 'تنسيق الصفحة والتكوين'),
        I('Design psychology', 'سيكولوجية التصميم')], ['Adobe Color', 'Google Fonts', 'Canva']),
      S('Adobe Creative Suite', 'برامج Adobe', 'Become proficient in industry-standard tools.', 'اتمكّن من الأدوات اللي السوق كله شغال بيها.', [
        I('Photoshop (photo editing)', 'Photoshop (تعديل الصور)'),
        I('Illustrator (vector graphics)', 'Illustrator (رسوم الفيكتور)'),
        I('InDesign (page layout)', 'InDesign (تنسيق الصفحات)')], ['Photoshop', 'Illustrator', 'InDesign']),
      S('Branding & Identity', 'الهوية والبراند', 'Develop cohesive visual identities.', 'اعمل هوية بصرية متكاملة.', [
        I('Logo design', 'تصميم اللوجو'),
        I('Brand guidelines', 'دليل استخدام البراند'),
        I('Marketing collateral', 'المطبوعات والمواد التسويقية')], ['Figma', 'Adobe XD', 'BrandBird']),
      S('UI/UX Principles', 'مبادئ UI/UX', 'Expand into digital product design.', 'ادخل في تصميم المنتجات الرقمية.', [
        I('Wireframing and prototyping', 'الـ Wireframes والنماذج التجريبية'),
        I('User research methods', 'طرق أبحاث المستخدمين'),
        I('Design systems', 'أنظمة التصميم (Design systems)')], ['Figma', 'Sketch', 'Adobe XD']),
    ] },
];

export const roadmapById = id => ROADMAPS.find(r => r.id === id);
export const itemsOf = rm => rm.steps.flatMap((st, si) => st.items.map((it, ii) => ({ key: si + '-' + ii, si, ii, t: it })));

// ---------- الحالة (job-hunter:roadmaps) ----------
export const KEY = 'job-hunter:roadmaps';
export const OLD_NS = 'road-maps-career-:';            // Kit.id بتاع الموقع القديم (نفس الدومين github.io)
export function blank() { return { v: 1, progress: {}, pin: '', last: '', links: 'youtube', migrated: false }; }
export function load(ls = globalThis.localStorage) {
  let s; try { s = { ...blank(), ...(JSON.parse(ls.getItem(KEY) || 'null') || {}) }; } catch (_) { s = blank(); }
  s.progress = s.progress && typeof s.progress === 'object' ? s.progress : {};
  if (!s.migrated) { migrateOld(s, ls); s.migrated = true; save(s, ls); }
  return s;
}
export function save(s, ls = globalThis.localStorage) { try { ls.setItem(KEY, JSON.stringify(s)); return true; } catch (_) { return false; } }

// نقل تقدّمك من موقع Career Roadmaps القديم (مرة واحدة) — بيدمج ومابيمسحش حاجة
export function migrateOld(s, ls = globalThis.localStorage) {
  const rd = k => { try { return JSON.parse(ls.getItem(OLD_NS + k) || 'null'); } catch (_) { return null; } };
  const old = rd('progress'), pin = rd('pin'), last = rd('last');
  let n = 0;
  if (old && typeof old === 'object') {
    Object.keys(old).forEach(id => {
      const rm = roadmapById(id); if (!rm || !old[id] || typeof old[id] !== 'object') return;
      const valid = new Set(itemsOf(rm).map(i => i.key));
      Object.keys(old[id]).forEach(k => { if (old[id][k] && valid.has(k)) { (s.progress[id] = s.progress[id] || {})[k] = true; n++; } });
    });
  }
  if (typeof pin === 'string' && roadmapById(pin) && !s.pin) s.pin = pin;
  if (typeof last === 'string' && roadmapById(last) && !s.last) s.last = last;
  return n;
}

// ---------- ربطها بالتعلّم: كل مسار يتحوّل لتراك بخطة يومية ----------
export const planTrackId = id => 'rm-' + id;
export const lessonId = (id, key) => 'rm-' + id + '-' + key;
// تراك مطابق للخريطة: كل خطوة موديول، وكل بند درس (45 دقيقة تقديرًا، والمهارات من أدوات الخطوة)
export function planTrack(rm) {
  return { id: planTrackId(rm.id), t: [rm.t[0] + ' roadmap', 'مسار ' + rm.t[1]], icon: 'flag', custom: true, fromRoadmap: rm.id,
    level: ['From your roadmap', 'من خريطة المسار'], skills: [...new Set(rm.steps.flatMap(s => s.tools))],
    modules: rm.steps.map((st, si) => ({ id: 'rm-' + rm.id + '-m' + si, t: st.t,
      lessons: st.items.map((it, ii) => ({ id: lessonId(rm.id, si + '-' + ii), t: it, min: 45, skills: st.tools.length ? st.tools : [rm.t[0]], url: 'https://roadmap.sh/' })) })) };
}

// البند متعلّم لو علّمته هنا أو خلّصت درسه في خطة المذاكرة
export function isDone(s, L, rmId, key) { return !!((s.progress[rmId] || {})[key] || (L && L.done && L.done[lessonId(rmId, key)])); }
export function stats(s, L, rm) {
  const it = itemsOf(rm), d = it.filter(i => isDone(s, L, rm.id, i.key)).length;
  return { done: d, total: it.length, pct: it.length ? Math.round(d / it.length * 100) : 0 };
}
export function stepStats(s, L, rm, si) {
  const it = rm.steps[si].items.map((_, ii) => si + '-' + ii), d = it.filter(k => isDone(s, L, rm.id, k)).length;
  return { done: d, total: it.length, all: d === it.length };
}
// علّم / شيل العلامة — ولو المسار بقى خطة مذاكرة، الدرس بيتعلّم معاه
export function setItem(s, L, rmId, key, on, today = E.iso(new Date())) {
  const p = s.progress[rmId] = s.progress[rmId] || {};
  if (on) p[key] = true; else delete p[key];
  if (L && L.tracks && L.tracks[planTrackId(rmId)]) {
    const lid = lessonId(rmId, key);
    if (on && !L.done[lid]) E.markDone(L, lid, 'ok', today);
    if (!on) delete L.done[lid];
  }
}

const enc = encodeURIComponent;
export const TOOL_LINKS = { youtube: ['YouTube', 'يوتيوب'], google: ['Google', 'جوجل'], roadmap: ['roadmap.sh', 'roadmap.sh'] };
export function toolUrl(tool, mode = 'youtube') {
  if (mode === 'google') return 'https://www.google.com/search?q=' + enc(tool + ' tutorial');
  if (mode === 'roadmap') return 'https://roadmap.sh/search?q=' + enc(tool);
  return 'https://www.youtube.com/results?search_query=' + enc(tool + ' tutorial');
}

// بحث في كل الخرايط (العناوين والخطوات والبنود والأدوات، عربي وإنجليزي)
const fold = x => String(x || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[ً-ْ]/g, '');
export function search(q) {
  const n = fold(q).trim(); if (!n) return [];
  const out = [];
  ROADMAPS.forEach(rm => {
    if ([...rm.t, ...rm.desc, ...rm.skills].some(x => fold(x).includes(n))) out.push({ rm, kind: 'map' });
    rm.steps.forEach((st, si) => {
      if ([...st.t, ...st.desc].some(x => fold(x).includes(n)) || st.tools.some(x => fold(x).includes(n))) out.push({ rm, si, kind: 'step' });
      st.items.forEach((it, ii) => { if (it.some(x => fold(x).includes(n))) out.push({ rm, si, ii, kind: 'item' }); });
    });
  });
  return out;
}
