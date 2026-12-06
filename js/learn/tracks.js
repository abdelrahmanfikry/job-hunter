// tracks.js — مكتبة التراكات الجاهزة. كل تراك = موديولات بالترتيب، وكل موديول = دروس.
// الدرس: { id, t: [en, ar], min: دقايق تقديرية, skills: [...], url } — اللينكات مصادر مجانية ومعروفة بس.
const L = (id, en, ar, min, skills, url) => ({ id, t: [en, ar], min, skills, url });
const M = (id, en, ar, lessons) => ({ id, t: [en, ar], lessons });

const MDN = 'https://developer.mozilla.org/en-US/docs/';
const FCC = 'https://www.freecodecamp.org/learn/';
const RM = 'https://roadmap.sh/';

export const TRACKS = [
  { id: 'frontend', t: ['Frontend developer', 'مطوّر فرونت إند'], icon: 'jobs', level: ['Beginner → job-ready', 'من الصفر لحد الشغل'],
    skills: ['HTML', 'CSS', 'JavaScript', 'React', 'TypeScript', 'Testing', 'Git'],
    modules: [
      M('fe-html', 'HTML & accessibility', 'HTML وسهولة الاستخدام', [
        L('fe-html-1', 'Semantic HTML structure', 'هيكل HTML بمعنى', 45, ['HTML'], MDN + 'Learn/HTML/Introduction_to_HTML'),
        L('fe-html-2', 'Forms and validation', 'الفورمات والتحقق', 50, ['HTML'], MDN + 'Learn/Forms'),
        L('fe-html-3', 'Accessibility basics (ARIA, labels)', 'أساسيات الإتاحة (ARIA والـ labels)', 40, ['HTML', 'Accessibility'], MDN + 'Learn/Accessibility'),
      ]),
      M('fe-css', 'CSS layout', 'تخطيط CSS', [
        L('fe-css-1', 'Box model & selectors', 'الـ Box model والـ selectors', 40, ['CSS'], MDN + 'Learn/CSS/Building_blocks'),
        L('fe-css-2', 'Flexbox', 'Flexbox', 45, ['CSS'], MDN + 'Learn/CSS/CSS_layout/Flexbox'),
        L('fe-css-3', 'Grid', 'Grid', 50, ['CSS'], MDN + 'Learn/CSS/CSS_layout/Grids'),
        L('fe-css-4', 'Responsive design', 'التصميم المتجاوب', 45, ['CSS'], MDN + 'Learn/CSS/CSS_layout/Responsive_Design'),
      ]),
      M('fe-js', 'JavaScript core', 'أساسيات JavaScript', [
        L('fe-js-1', 'Values, functions, scope', 'القيم والدوال والـ scope', 60, ['JavaScript'], MDN + 'Web/JavaScript/Guide/Functions'),
        L('fe-js-2', 'Arrays & objects', 'الـ Arrays والـ Objects', 60, ['JavaScript'], MDN + 'Web/JavaScript/Guide/Indexed_collections'),
        L('fe-js-3', 'DOM & events', 'الـ DOM والأحداث', 60, ['JavaScript'], MDN + 'Learn/JavaScript/Building_blocks/Events'),
        L('fe-js-4', 'Promises & async/await', 'Promises و async/await', 60, ['JavaScript'], MDN + 'Learn/JavaScript/Asynchronous'),
        L('fe-js-5', 'Fetch & working with APIs', 'Fetch والتعامل مع الـ APIs', 50, ['JavaScript', 'REST'], MDN + 'Web/API/Fetch_API/Using_Fetch'),
      ]),
      M('fe-git', 'Git & tooling', 'Git والأدوات', [
        L('fe-git-1', 'Git basics: commit, branch, merge', 'أساسيات Git: commit و branch و merge', 45, ['Git'], 'https://git-scm.com/book/en/v2'),
        L('fe-git-2', 'Pull requests & code review', 'الـ Pull requests ومراجعة الكود', 30, ['Git'], 'https://docs.github.com/en/pull-requests'),
      ]),
      M('fe-react', 'React', 'React', [
        L('fe-react-1', 'Components & JSX', 'الـ Components و JSX', 60, ['React'], 'https://react.dev/learn'),
        L('fe-react-2', 'State & events', 'الـ State والأحداث', 60, ['React'], 'https://react.dev/learn/adding-interactivity'),
        L('fe-react-3', 'Effects & data fetching', 'الـ Effects وجلب البيانات', 60, ['React'], 'https://react.dev/learn/synchronizing-with-effects'),
        L('fe-react-4', 'Lists, forms, lifting state', 'القوايم والفورمات ورفع الـ state', 60, ['React'], 'https://react.dev/learn/managing-state'),
      ]),
      M('fe-ts', 'TypeScript', 'TypeScript', [
        L('fe-ts-1', 'Types, interfaces, generics', 'الأنواع والـ interfaces والـ generics', 60, ['TypeScript'], 'https://www.typescriptlang.org/docs/handbook/intro.html'),
        L('fe-ts-2', 'TypeScript with React', 'TypeScript مع React', 50, ['TypeScript', 'React'], 'https://react.dev/learn/typescript'),
      ]),
      M('fe-test', 'Testing & performance', 'الاختبارات والأداء', [
        L('fe-test-1', 'Unit tests with Jest / Vitest', 'اختبارات الوحدات بـ Jest / Vitest', 50, ['Testing', 'Jest'], 'https://jestjs.io/docs/getting-started'),
        L('fe-test-2', 'Testing React components', 'اختبار React components', 50, ['Testing', 'React'], 'https://testing-library.com/docs/react-testing-library/intro/'),
        L('fe-test-3', 'Web performance (Core Web Vitals)', 'أداء الويب (Core Web Vitals)', 45, ['Performance'], 'https://web.dev/learn/performance'),
      ]),
    ] },

  { id: 'backend-node', t: ['Backend with Node.js', 'باك إند بـ Node.js'], icon: 'board', level: ['Intermediate', 'متوسط'],
    skills: ['Node.js', 'Express', 'SQL', 'PostgreSQL', 'REST', 'Docker', 'Testing'],
    modules: [
      M('be-node', 'Node.js fundamentals', 'أساسيات Node.js', [
        L('be-node-1', 'Modules, npm, the event loop', 'الموديولات و npm والـ event loop', 60, ['Node.js'], 'https://nodejs.org/en/learn/getting-started/introduction-to-nodejs'),
        L('be-node-2', 'Files, streams, errors', 'الملفات والـ streams والأخطاء', 50, ['Node.js'], 'https://nodejs.org/en/learn'),
      ]),
      M('be-http', 'HTTP APIs', 'الـ APIs', [
        L('be-http-1', 'HTTP & REST design', 'HTTP وتصميم REST', 45, ['REST'], MDN + 'Web/HTTP/Overview'),
        L('be-http-2', 'Express routing & middleware', 'Express: الـ routing والـ middleware', 60, ['Express', 'Node.js'], 'https://expressjs.com/en/guide/routing.html'),
        L('be-http-3', 'Validation, auth (JWT/sessions)', 'التحقق وتسجيل الدخول (JWT/sessions)', 60, ['Express', 'Security'], RM + 'backend'),
      ]),
      M('be-db', 'Databases', 'قواعد البيانات', [
        L('be-db-1', 'SQL: SELECT, JOIN, GROUP BY', 'SQL: SELECT و JOIN و GROUP BY', 60, ['SQL'], 'https://www.postgresql.org/docs/current/tutorial-sql.html'),
        L('be-db-2', 'Indexes & transactions', 'الـ Indexes والـ transactions', 50, ['SQL', 'PostgreSQL'], 'https://www.postgresql.org/docs/current/indexes.html'),
        L('be-db-3', 'Using PostgreSQL from Node', 'استخدام PostgreSQL من Node', 50, ['PostgreSQL', 'Node.js'], 'https://node-postgres.com/'),
      ]),
      M('be-ship', 'Testing & shipping', 'الاختبار والنشر', [
        L('be-ship-1', 'API tests', 'اختبار الـ API', 45, ['Testing'], 'https://jestjs.io/docs/getting-started'),
        L('be-ship-2', 'Docker for a Node app', 'Docker لتطبيق Node', 50, ['Docker'], 'https://docs.docker.com/get-started/'),
      ]),
    ] },

  { id: 'python-data', t: ['Python & data analysis', 'Python وتحليل البيانات'], icon: 'chart', level: ['Beginner → intermediate', 'من الصفر لمتوسط'],
    skills: ['Python', 'Pandas', 'NumPy', 'SQL', 'Excel', 'Data analysis', 'Power BI'],
    modules: [
      M('py-core', 'Python core', 'أساسيات Python', [
        L('py-core-1', 'Syntax, types, control flow', 'الكتابة والأنواع والشروط', 50, ['Python'], 'https://docs.python.org/3/tutorial/'),
        L('py-core-2', 'Functions & modules', 'الدوال والموديولات', 50, ['Python'], 'https://docs.python.org/3/tutorial/modules.html'),
        L('py-core-3', 'Data structures', 'هياكل البيانات', 50, ['Python'], 'https://docs.python.org/3/tutorial/datastructures.html'),
      ]),
      M('py-data', 'Data with Pandas', 'البيانات بـ Pandas', [
        L('py-data-1', 'NumPy arrays', 'NumPy arrays', 45, ['NumPy'], 'https://numpy.org/doc/stable/user/absolute_beginners.html'),
        L('py-data-2', 'Pandas: load, filter, group', 'Pandas: تحميل وفلترة وتجميع', 60, ['Pandas', 'Data analysis'], 'https://pandas.pydata.org/docs/getting_started/intro_tutorials/'),
        L('py-data-3', 'Cleaning messy data', 'تنضيف البيانات', 60, ['Pandas', 'Data analysis'], 'https://pandas.pydata.org/docs/user_guide/missing_data.html'),
        L('py-data-4', 'Charts with Matplotlib', 'رسومات بـ Matplotlib', 45, ['Data analysis'], 'https://matplotlib.org/stable/tutorials/index.html'),
      ]),
      M('py-sql', 'SQL for analysts', 'SQL للمحللين', [
        L('py-sql-1', 'Aggregations & joins', 'التجميع والـ joins', 60, ['SQL'], 'https://www.postgresql.org/docs/current/tutorial-agg.html'),
        L('py-sql-2', 'Window functions', 'Window functions', 50, ['SQL'], 'https://www.postgresql.org/docs/current/tutorial-window.html'),
      ]),
      M('py-bi', 'Reporting', 'التقارير', [
        L('py-bi-1', 'Power BI basics', 'أساسيات Power BI', 60, ['Power BI'], 'https://learn.microsoft.com/en-us/training/powerplatform/power-bi'),
        L('py-bi-2', 'Telling a story with data', 'إزاي تحكي قصة بالأرقام', 40, ['Data analysis'], FCC + 'data-analysis-with-python/'),
      ]),
    ] },

  { id: 'odoo', t: ['Odoo developer', 'مطوّر Odoo'], icon: 'settings', level: ['Intermediate', 'متوسط'],
    skills: ['Python', 'Odoo', 'PostgreSQL', 'XML', 'OWL', 'JavaScript'],
    modules: [
      M('od-base', 'Server framework', 'الأساس', [
        L('od-base-1', 'Architecture & module structure', 'المعمارية وهيكل الموديول', 45, ['Odoo'], 'https://www.odoo.com/documentation/17.0/developer/tutorials/server_framework_101.html'),
        L('od-base-2', 'Models & fields (ORM)', 'الموديلز والحقول (ORM)', 60, ['Odoo', 'Python'], 'https://www.odoo.com/documentation/17.0/developer/reference/backend/orm.html'),
        L('od-base-3', 'Computed fields & onchange', 'الحقول المحسوبة و onchange', 50, ['Odoo', 'Python'], 'https://www.odoo.com/documentation/17.0/developer/tutorials/server_framework_101/08_compute_onchange.html'),
      ]),
      M('od-ui', 'Views & actions', 'الشاشات والأكشنز', [
        L('od-ui-1', 'Form, list and search views', 'شاشات Form و List و Search', 60, ['Odoo', 'XML'], 'https://www.odoo.com/documentation/17.0/developer/reference/user_interface/view_architectures.html'),
        L('od-ui-2', 'Actions, menus, buttons', 'الأكشنز والقوايم والأزرار', 45, ['Odoo', 'XML'], 'https://www.odoo.com/documentation/17.0/developer/reference/backend/actions.html'),
        L('od-ui-3', 'QWeb reports', 'تقارير QWeb', 50, ['Odoo', 'XML'], 'https://www.odoo.com/documentation/17.0/developer/reference/backend/reports.html'),
      ]),
      M('od-sec', 'Security', 'الصلاحيات', [
        L('od-sec-1', 'Access rights & record rules', 'صلاحيات الوصول وقواعد السجلات', 50, ['Odoo', 'Security'], 'https://www.odoo.com/documentation/17.0/developer/reference/backend/security.html'),
        L('od-sec-2', 'Multi-company rules', 'قواعد الشركات المتعددة', 40, ['Odoo'], 'https://www.odoo.com/documentation/17.0/developer/howtos/company.html'),
      ]),
      M('od-owl', 'Web client (OWL)', 'الواجهة (OWL)', [
        L('od-owl-1', 'OWL components', 'OWL components', 60, ['OWL', 'JavaScript'], 'https://www.odoo.com/documentation/17.0/developer/reference/frontend/owl_components.html'),
        L('od-owl-2', 'Patching & assets', 'الـ Patching والـ assets', 45, ['OWL', 'Odoo'], 'https://www.odoo.com/documentation/17.0/developer/reference/frontend/patching_code.html'),
      ]),
      M('od-test', 'Testing & upgrades', 'الاختبار والترقية', [
        L('od-test-1', 'Python tests & tours', 'اختبارات Python والـ tours', 50, ['Odoo', 'Testing'], 'https://www.odoo.com/documentation/17.0/developer/reference/backend/testing.html'),
        L('od-test-2', 'Performance & SQL', 'الأداء و SQL', 45, ['Odoo', 'PostgreSQL'], 'https://www.odoo.com/documentation/17.0/developer/reference/backend/performance.html'),
      ]),
    ] },

  { id: 'qa', t: ['QA & software testing', 'الجودة واختبار البرمجيات'], icon: 'check', level: ['Beginner', 'مبتدئ'],
    skills: ['Manual testing', 'Test cases', 'Selenium', 'Cypress', 'API testing', 'SQL'],
    modules: [
      M('qa-basics', 'Testing fundamentals', 'أساسيات الاختبار', [
        L('qa-1', 'Test levels & types', 'مستويات وأنواع الاختبار', 40, ['Manual testing'], RM + 'qa'),
        L('qa-2', 'Writing test cases & bug reports', 'كتابة الـ test cases وتقارير الأخطاء', 50, ['Test cases', 'Manual testing'], RM + 'qa'),
      ]),
      M('qa-auto', 'Automation', 'الأتمتة', [
        L('qa-3', 'Cypress end-to-end tests', 'اختبارات Cypress', 60, ['Cypress'], 'https://docs.cypress.io/app/get-started/why-cypress'),
        L('qa-4', 'Selenium WebDriver basics', 'أساسيات Selenium WebDriver', 60, ['Selenium'], 'https://www.selenium.dev/documentation/'),
        L('qa-5', 'API testing with Postman', 'اختبار الـ API بـ Postman', 45, ['API testing'], 'https://learning.postman.com/docs/getting-started/overview/'),
      ]),
      M('qa-data', 'Data checks', 'فحص البيانات', [
        L('qa-6', 'SQL for testers', 'SQL للمختبرين', 45, ['SQL'], 'https://www.postgresql.org/docs/current/tutorial-sql.html'),
      ]),
    ] },

  { id: 'devops', t: ['DevOps basics', 'أساسيات DevOps'], icon: 'link', level: ['Intermediate', 'متوسط'],
    skills: ['Linux', 'Git', 'Docker', 'CI/CD', 'Kubernetes', 'AWS'],
    modules: [
      M('do-linux', 'Linux & shell', 'Linux والـ shell', [
        L('do-1', 'Command line essentials', 'أساسيات سطر الأوامر', 50, ['Linux'], 'https://ubuntu.com/tutorials/command-line-for-beginners'),
        L('do-2', 'Processes, permissions, SSH', 'العمليات والصلاحيات و SSH', 50, ['Linux'], RM + 'linux'),
      ]),
      M('do-cont', 'Containers', 'الحاويات', [
        L('do-3', 'Docker images & containers', 'Docker images و containers', 60, ['Docker'], 'https://docs.docker.com/get-started/'),
        L('do-4', 'Docker Compose', 'Docker Compose', 45, ['Docker'], 'https://docs.docker.com/compose/'),
        L('do-5', 'Kubernetes concepts', 'مفاهيم Kubernetes', 60, ['Kubernetes'], 'https://kubernetes.io/docs/tutorials/kubernetes-basics/'),
      ]),
      M('do-ci', 'CI/CD & cloud', 'CI/CD والسحابة', [
        L('do-6', 'GitHub Actions pipelines', 'GitHub Actions', 50, ['CI/CD', 'Git'], 'https://docs.github.com/en/actions'),
        L('do-7', 'AWS core services', 'خدمات AWS الأساسية', 60, ['AWS'], 'https://aws.amazon.com/getting-started/'),
      ]),
    ] },

  { id: 'ai-engineer', t: ['AI / machine learning engineer', 'مهندس ذكاء اصطناعي / تعلّم آلي'], icon: 'spark', level: ['Intermediate', 'متوسط'],
    skills: ['Python', 'Machine learning', 'Deep learning', 'NumPy', 'Pandas', 'PyTorch', 'TensorFlow', 'Statistics'],
    modules: [
      M('ai-math', 'Math for ML', 'رياضيات التعلّم الآلي', [
        L('ai-1', 'Vectors & matrices (linear algebra)', 'المتجهات والمصفوفات (الجبر الخطي)', 60, ['Statistics'], 'https://www.khanacademy.org/math/linear-algebra'),
        L('ai-2', 'Derivatives & gradients', 'المشتقات والـ gradients', 60, ['Statistics'], 'https://www.khanacademy.org/math/multivariable-calculus'),
        L('ai-3', 'Probability & statistics essentials', 'أساسيات الاحتمالات والإحصاء', 60, ['Statistics'], 'https://www.khanacademy.org/math/statistics-probability'),
      ]),
      M('ai-data', 'Python for data', 'Python للبيانات', [
        L('ai-4', 'NumPy arrays', 'NumPy arrays', 45, ['Python', 'NumPy'], 'https://numpy.org/doc/stable/user/absolute_beginners.html'),
        L('ai-5', 'Pandas: cleaning & preparing data', 'Pandas: تنضيف البيانات وتجهيزها', 60, ['Python', 'Pandas'], 'https://pandas.pydata.org/docs/getting_started/intro_tutorials/'),
      ]),
      M('ai-ml', 'Machine learning', 'التعلّم الآلي', [
        L('ai-6', 'ML crash course: supervised learning', 'كورس سريع: التعلّم الموجَّه', 90, ['Machine learning'], 'https://developers.google.com/machine-learning/crash-course'),
        L('ai-7', 'scikit-learn: train & evaluate a model', 'scikit-learn: درّب نموذج وقيّمه', 60, ['Machine learning', 'Python'], 'https://scikit-learn.org/stable/getting_started.html'),
        L('ai-8', 'Feature engineering & validation', 'هندسة الخصائص والتحقق من النموذج', 60, ['Machine learning'], 'https://www.kaggle.com/learn/feature-engineering'),
      ]),
      M('ai-dl', 'Deep learning', 'التعلّم العميق', [
        L('ai-9', 'Neural networks with PyTorch', 'شبكات عصبية بـ PyTorch', 90, ['Deep learning', 'PyTorch'], 'https://pytorch.org/tutorials/beginner/basics/intro.html'),
        L('ai-10', 'Keras / TensorFlow basics', 'أساسيات Keras و TensorFlow', 60, ['Deep learning', 'TensorFlow'], 'https://www.tensorflow.org/tutorials'),
        L('ai-11', 'Practical deep learning (vision & NLP)', 'تعلّم عميق عملي (صور ولغة)', 90, ['Deep learning'], 'https://course.fast.ai/'),
      ]),
    ] },

  { id: 'graphic-design', t: ['Graphic & UI design', 'التصميم الجرافيكي و UI'], icon: 'star', level: ['Beginner', 'مبتدئ'],
    skills: ['Typography', 'Color', 'Layout', 'Photoshop', 'Illustrator', 'Figma', 'Branding', 'UX'],
    modules: [
      M('gd-basics', 'Design fundamentals', 'أساسيات التصميم', [
        L('gd-1', 'Typography basics', 'أساسيات الخطوط', 40, ['Typography'], 'https://fonts.google.com/knowledge'),
        L('gd-2', 'Color theory', 'نظرية الألوان', 40, ['Color'], 'https://color.adobe.com/create/color-wheel'),
        L('gd-3', 'Layout, grids & hierarchy', 'التنسيق والـ grids والتسلسل البصري', 45, ['Layout'], 'https://www.canva.com/designschool/'),
      ]),
      M('gd-tools', 'Tools', 'الأدوات', [
        L('gd-4', 'Photoshop essentials', 'أساسيات Photoshop', 60, ['Photoshop'], 'https://helpx.adobe.com/photoshop/tutorials.html'),
        L('gd-5', 'Illustrator & vector shapes', 'Illustrator ورسوم الفيكتور', 60, ['Illustrator'], 'https://helpx.adobe.com/illustrator/tutorials.html'),
        L('gd-6', 'Figma for UI design', 'Figma لتصميم الواجهات', 60, ['Figma'], 'https://help.figma.com/hc/en-us/categories/360002051613'),
      ]),
      M('gd-brand', 'Branding & UX', 'البراند و UX', [
        L('gd-7', 'Logo & brand identity', 'اللوجو والهوية البصرية', 60, ['Branding'], 'https://www.canva.com/learn/logo-design/'),
        L('gd-8', 'UX research & usability basics', 'أساسيات أبحاث المستخدم وسهولة الاستخدام', 45, ['UX'], 'https://www.nngroup.com/articles/'),
        L('gd-9', 'Build a portfolio case study', 'اعمل case study لمعرض أعمالك', 60, ['UX', 'Branding'], 'https://www.behance.net/'),
      ]),
    ] },

  { id: 'english', t: ['English for interviews', 'إنجليزي للمقابلات'], icon: 'globe', level: ['All levels', 'كل المستويات'],
    skills: ['English', 'Communication'],
    modules: [
      M('en-pitch', 'Introduce yourself', 'عرّف نفسك', [
        L('en-1', 'Your 60-second pitch', 'تعريف نفسك في 60 ثانية', 30, ['English', 'Communication'], 'https://learnenglish.britishcouncil.org/business-english'),
        L('en-2', 'Talking about projects', 'إزاي تتكلم عن مشاريعك', 30, ['English', 'Communication'], 'https://learnenglish.britishcouncil.org/business-english'),
      ]),
      M('en-iv', 'Interview language', 'لغة المقابلة', [
        L('en-3', 'Common interview questions', 'أسئلة المقابلة المشهورة', 40, ['English'], 'https://learnenglish.britishcouncil.org/business-english/job-interviews'),
        L('en-4', 'Asking good questions', 'إزاي تسأل أسئلة كويسة', 25, ['English', 'Communication'], 'https://learnenglish.britishcouncil.org/business-english'),
        L('en-5', 'Writing professional emails', 'كتابة إيميلات شغل', 30, ['English', 'Communication'], 'https://learnenglish.britishcouncil.org/business-english'),
      ]),
    ] },

  { id: 'interview', t: ['Interview prep', 'التحضير للمقابلات'], icon: 'target', level: ['Before interviews', 'قبل المقابلات'],
    skills: ['Algorithms', 'Data structures', 'System design', 'Communication'],
    modules: [
      M('iv-dsa', 'Coding patterns', 'أنماط حل المسائل', [
        L('iv-1', 'Arrays & hashing', 'Arrays و Hashing', 60, ['Algorithms', 'Data structures'], 'https://neetcode.io/roadmap'),
        L('iv-2', 'Two pointers & sliding window', 'Two pointers و Sliding window', 60, ['Algorithms'], 'https://neetcode.io/roadmap'),
        L('iv-3', 'Stacks, queues, linked lists', 'Stacks و Queues و Linked lists', 60, ['Data structures'], 'https://neetcode.io/roadmap'),
        L('iv-4', 'Trees & graphs (BFS/DFS)', 'الشجر والجرافات (BFS/DFS)', 60, ['Algorithms', 'Data structures'], 'https://neetcode.io/roadmap'),
        L('iv-5', 'Big-O and trade-offs', 'Big-O والمقارنة بين الحلول', 30, ['Algorithms'], FCC + 'coding-interview-prep/'),
      ]),
      M('iv-beh', 'Behavioral', 'الأسئلة الشخصية', [
        L('iv-6', 'STAR stories (write 5)', 'قصص STAR (اكتب 5)', 45, ['Communication'], 'https://www.themuse.com/advice/star-interview-method'),
        L('iv-7', 'Mock interview with a friend', 'مقابلة تجريبية مع صاحبك', 45, ['Communication'], 'https://www.pramp.com/'),
      ]),
      M('iv-sd', 'System design basics', 'أساسيات System design', [
        L('iv-8', 'Scaling, caching, queues', 'التوسّع والكاش والـ queues', 60, ['System design'], 'https://github.com/donnemartin/system-design-primer'),
      ]),
    ] },
];

export const trackById = id => TRACKS.find(t => t.id === id);
