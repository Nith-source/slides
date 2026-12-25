/**
 * Offline support: every file is stored on the first visit and served from there.
 * AFTER CHANGING ANY FILE: raise VERSION, otherwise phones keep the old copy.
 */
const VERSION = '1.10.1-13aeee5501d2';

const CACHE = `presentation-builder-${VERSION}`;
const FILES = [
  './', 'index.html', 'tokens.css', 'styles.css', 'manifest.json',
  'app.js', 'editor.js', 'ui.js', 'strings.js', 'sample.js', 'storage.js', 'templates.js', 'slides.js', 'preview.js', 'export.js', 'pdf-export.js', 'ai.js', 'about.js', 'report.js', 'report-ai.js', 'report-editor.js', 'docx.js', 'about-info.js',
  'vendor/pptxgen.bundle.js', 'vendor/pdf.min.js', 'vendor/pdf.worker.min.js',
  'icons/mark.svg', 'icons/ahmed.jpg', 'icons/icon-32.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', (e) => {
  // 'reload' skips the browser's own cache, so a new version never mixes with old files.
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((k) => k.startsWith('presentation-builder-') && k !== CACHE).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', (e) => e.data === 'activate' && self.skipWaiting());

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(e.request, { ignoreSearch: true })) || fetch(e.request);
  })());
});
