// sw.js (v2) — يخلي التطبيق يفتح من غير نت بعد أول زيارة. الشبكة أولًا علشان التحديثات توصل على طول،
// ولو مفيش نت بيرجع للنسخة المحفوظة. كل مواقعي على نفس الدومين (github.io) والكاش مشترك بينها،
// فاسم الكاش فيه مسار التطبيق (…/job-hunter/v2/) ومابيمسحش غير كاشاته هو.
const PREFIX = 'pwa:' + self.location.pathname.replace(/[^/]*$/, '') + ':';
const CACHE = PREFIX + 'app-1';
const FILES = ["./", "index.html", "manifest.webmanifest", "icon.svg", "css/app.css", "css/career.css", "css/find.css", "css/home.css", "css/jobs.css", "css/learn.css", "css/more.css", "css/offers.css", "css/views.css", "js/app.js", "js/career/content.js", "js/career/cv.js", "js/career/parse.js", "js/demo.js", "js/find/capture.js", "js/find/clip.js", "js/find/csv.js", "js/find/saved.js", "js/find/urls.js", "js/i18n.js", "js/learn/block.js", "js/learn/engine.js", "js/learn/remind.js", "js/learn/tracks.js", "js/reminders.js", "js/store.js", "js/ui.js", "js/views/add.js", "js/views/calendar.js", "js/views/career.js", "js/views/companies.js", "js/views/find.js", "js/views/home.js", "js/views/inbox.js", "js/views/insights.js", "js/views/job.js", "js/views/jobs.js", "js/views/learn.js", "js/views/offers.js", "js/views/onboard.js", "js/views/palette.js", "js/views/settings.js"];
// كل ملف لوحده: لو ملف واحد ناقص مايوقّفش الباقي
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => Promise.all(FILES.map(f => c.add(f).catch(() => {})))));
  self.skipWaiting();
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const CDN = /(^|\.)(fonts\.googleapis\.com|fonts\.gstatic\.com|cdn\.jsdelivr\.net|cdnjs\.cloudflare\.com|unpkg\.com)$/;
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const u = new URL(e.request.url), same = u.origin === location.origin;
  if (!same && !CDN.test(u.hostname)) return;
  if (same && !u.pathname.startsWith(self.location.pathname.replace(/[^/]*$/, '')) && !u.pathname.endsWith('/icon.svg')) return;   // صفحات النسخة القديمة مش شغلنا
  e.respondWith(fetch(e.request).then(r => {
    if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: same }).then(m => m || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
