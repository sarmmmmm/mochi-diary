// ใช้ของใหม่จากเน็ตก่อนเสมอ ถ้าไม่มีเน็ตจึงใช้ของที่เก็บไว้ (ไม่เก็บข้อมูลจาก Google Apps Script)
const NAME = 'mochi-1';
const FILES = ['./', 'css/style.css', 'js/app.js', 'js/core.js', 'js/store.js', 'js/art.js', 'manifest.webmanifest', 'icons/180.png', 'icons/192.png',
  'fonts/ibm-plex-sans-thai-looped-latin-400-normal.woff2', 'fonts/ibm-plex-sans-thai-looped-latin-600-normal.woff2', 'fonts/ibm-plex-sans-thai-looped-thai-400-normal.woff2', 'fonts/ibm-plex-sans-thai-looped-thai-600-normal.woff2', 'fonts/mali-latin-500-normal.woff2', 'fonts/mali-latin-600-normal.woff2', 'fonts/mali-latin-700-normal.woff2', 'fonts/mali-thai-500-normal.woff2', 'fonts/mali-thai-600-normal.woff2', 'fonts/mali-thai-700-normal.woff2'];
self.addEventListener('install', e => e.waitUntil(caches.open(NAME).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('mochi-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const c = r.clone(); e.waitUntil(caches.open(NAME).then(x => x.put(e.request, c))); } return r; })
    .catch(async () => (await caches.match(e.request)) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});
