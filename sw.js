// sw.js — يخلي الموقع يفتح من غير نت بعد أول زيارة. الشبكة أولًا (علشان التحديثات توصل)، ولو مفيش نت ← النسخة المحفوظة.
// كل مواقعي على نفس الدومين (github.io) والكاش مشترك بينها — فاسم الكاش بمسار الموقع علشان مفيش موقع يمسح كاش موقع تاني
const PREFIX = 'pwa:' + self.location.pathname.replace(/[^/]*$/, '') + ':';
const CACHE = PREFIX + 'v7';
const FILES = ["./", "index.html", "styles.css", "script.js", "jh-shim.js", "jh-plus.js", "jh-plus.css", "app-kit.js", "icon.svg", "manifest.webmanifest", "jh-core.js", "jh-core.css", "jh-board.js", "jh-board.css", "jh-remind.js", "jh-remind.css", "jh-outreach.js", "jh-outreach.css", "jh-coach.js", "jh-coach.css", "jh-theme.css", "jh-match.js", "jh-match.css", "jh-insights.js", "jh-insights.css", "jh-prep.js", "jh-prep.css", "jh-cmd.js", "jh-cmd.css", "jh-i18n.js", "jh-i18n.css", "jh-tabs.js", "jh-tabs.css", "jh-design.css", "jh-home.js", "jh-home.css", "jh-mobile.js", "jh-mobile.css", "jh-onboard.js", "jh-onboard.css"];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
// ملفات الـ CDN (الخطوط، الأيقونات، المكتبات) بتتحفظ هي كمان علشان الموقع يشتغل كامل من غير نت
const CDN = /(^|\.)(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|fonts\.googleapis\.com|fonts\.gstatic\.com|www\.gstatic\.com|cdn\.sheetjs\.com|code\.jquery\.com)$/;
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const same = u.origin === location.origin;
  if (!same && !CDN.test(u.hostname)) return;
  e.respondWith(fetch(e.request).then(r => { if (r && (r.ok || r.type === 'opaque')) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; }).catch(() => caches.match(e.request, { ignoreSearch: same }).then(m => m || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => { for (const c of cs) if ('focus' in c) return c.focus(); return self.clients.openWindow(url); }));
});
