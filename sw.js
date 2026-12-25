// يخلّي التطبيق يعمل بدون نت. غيّر رقم CACHE مع كل نسخة جديدة.
const CACHE = 'amanah-v5';
const FILES = ['./', './index.html', './style.css', './lang.js', './lang-more.js', './core.js', './store.js', './report.js', './app.js', './manifest.webmanifest',
  './fonts/readex-arabic.woff2', './fonts/readex-latin.woff2', './fonts/readex-latin-ext.woff2', './icons/icon-192.png', './icons/icon-512.png', './icons/maskable-512.png', './icons/apple-touch-icon.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('amanah-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request).catch(() => e.request.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});
