// sw.js — يخلي التطبيق يفتح من غير نت بعد أول زيارة. الشبكة أولًا علشان التحديثات توصل على طول،
// ولو مفيش نت بيرجع للنسخة المحفوظة. كل مواقعي على نفس الدومين (github.io) والكاش مشترك بينها،
// فاسم الكاش فيه مسار التطبيق (…/job-hunter/) ومابيمسحش غير كاشاته هو.
const PREFIX = 'pwa:' + self.location.pathname.replace(/[^/]*$/, '') + ':';
const CACHE = PREFIX + 'app-8';
const FILES = ["./", "index.html", "manifest.webmanifest", "icon.svg", "css/account.css", "css/admin.css", "css/app.css", "css/career.css", "css/course.css", "css/find.css", "css/grow.css", "css/home.css", "css/jobs.css", "css/learn.css", "css/more.css", "css/offers.css", "css/parity.css", "css/views.css", "js/admin-config.js", "js/app.js", "js/career/content.js", "js/career/cv.js", "js/career/parse.js", "js/demo.js", "js/find/capture.js", "js/find/clip.js", "js/find/csv.js", "js/find/saved.js", "js/find/urls.js", "js/firebase-config.js", "js/grow/analyze.js", "js/grow/icons.js", "js/grow/review.js", "js/grow/voice.js", "js/i18n.js", "js/learn/block.js", "js/learn/course-view.js", "js/learn/course.js", "js/learn/engine.js", "js/learn/remind.js", "js/learn/roadmaps-view.js", "js/learn/roadmaps.js", "js/learn/tracks.js", "js/parity/appearance.js", "js/parity/blocks.js", "js/parity/boot.js", "js/parity/data.js", "js/parity/docs.js", "js/parity/reviews.js", "js/reminders.js", "js/store.js", "js/sync.js", "js/ui.js", "js/views/account.js", "js/views/add.js", "js/views/admin.js", "js/views/calendar.js", "js/views/career.js", "js/views/companies.js", "js/views/find.js", "js/views/growth.js", "js/views/home.js", "js/views/inbox.js", "js/views/insights.js", "js/views/job.js", "js/views/jobs.js", "js/views/learn.js", "js/views/offers.js", "js/views/onboard.js", "js/views/palette.js", "js/views/profile.js", "js/views/review.js", "js/views/settings.js", "js/views/tasks.js", "js/views/timeline.js"];
// كل ملف لوحده: لو ملف واحد ناقص مايوقّفش الباقي
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(new Request(f, { cache: 'reload' })).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const CDN = /(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com)$/;
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url), same = u.origin === location.origin;
  const fbSdk = u.hostname === 'www.gstatic.com' && u.pathname.startsWith('/firebasejs/');   // مكتبة Firebase نفسها بس (مش بيانات Firestore ولا الدخول)
  if (!same && !CDN.test(u.hostname) && !fbSdk) return;
  if (same && !u.pathname.startsWith(self.location.pathname.replace(/[^/]*$/, '')) && !u.pathname.endsWith('/icon.svg')) return;   // مواقع تانية على نفس الدومينة مش شغلنا
  // ملفات الموقع: نتأكد من السيرفر كل مرة (‏no-cache = سؤال سريع بـ ETag) علشان أي تحديث يوصل فورًا مش بعد 10 دقايق
  // (طلب الصفحة نفسها navigate مايتعملش منه Request بإعدادات، فبنبني واحد جديد من الـ URL)
  const req = !same ? e.request : e.request.mode === 'navigate' ? new Request(e.request.url, { cache: 'no-cache', credentials: 'same-origin' }) : new Request(e.request, { cache: 'no-cache' });
  e.respondWith(fetch(req).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: same }).then(m => m || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
