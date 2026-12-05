// النسخة اتنقلت لعنوان الموقع الرئيسي — الـ service worker ده بيشيل نفسه وكاشه.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    const PREFIX = 'pwa:' + self.location.pathname.replace(/[^/]*$/, '') + ':';
    for (const k of await caches.keys()) if (k.startsWith(PREFIX)) await caches.delete(k);
    await self.registration.unregister();
    for (const c of await self.clients.matchAll({ type: 'window' })) c.navigate(c.url.replace(/\/v2\/.*$/, '/'));
  })());
});
