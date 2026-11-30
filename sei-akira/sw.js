/* SEI — service worker v2: notificaciones push + modo sin conexión.
   Cachea la app (shell), el fondo y las lecturas de datos (REST) para consulta offline.
   Nunca cachea /auth/ ni /storage/ (credenciales y URLs firmadas), ni escrituras. */
const SHELL = 'sei-akira-shell-v1';
const DATA = 'sei-akira-data-v1';
const AUDIO = 'sei-akira-audio-v1';
/* Mantener estas versiones en sincronía con index.html al desplegar. */
const SHELL_URLS = [
  './', 'index.html',
  'app.css?v=115', 'app.js?v=1392', 'config.js?v=k1', 'demo.js?v=k1', 'kana-strokes.js?v=120',
  'jp-content.js?v=3', 'japanese.js?v=11', 'music.js?v=8', 'comida.js?v=6', 'deporte.js?v=26', 'dinero.js?v=8', 'facturas.js?v=15', 'ahorro.js?v=13',
  'fondo-sala.webp?v=3', 'fondo-fuji.svg?v=1', 'logo.svg?v=2',
  'icon-192.png?v=6', 'pjs-latin.woff2?v=1', 'pjs-latin-ext.woff2?v=1',
  'manifest.webmanifest?v=7',
  'supabase.js?v=1'
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(SHELL).then(c => Promise.allSettled(SHELL_URLS.map(u => c.add(u)))));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.indexOf('sei-akira-') === 0 && k !== SHELL && k !== DATA && k !== AUDIO).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return; // blob:, data:, etc.

  /* Credenciales y URLs firmadas: jamás a la caché. */
  const isApiPath = /^\/(rest|auth|storage|functions)\/v1\//.test(url.pathname) && url.origin === location.origin; /* proxy de Netlify */
  const isSb = url.hostname.endsWith('.supabase.co') || isApiPath;
  if (isSb && (url.pathname.startsWith('/auth/') || url.pathname.startsWith('/storage/'))) return;

  /* Datos de lectura (REST): red primero; si no hay red, última copia guardada. */
  if (isSb) {
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const c = res.clone(); caches.open(DATA).then(ca => ca.put(req, c)); }
      return res;
    }).catch(() => caches.match(req).then(m => m || Response.error())));
    return;
  }

  /* Audios del diario (podcast): caché primero (se rellena con el botón de descarga); sin red, lo ya guardado. */
  if (req.destination === 'audio') {
    e.respondWith(caches.open(AUDIO).then(c => c.match(req).then(m => m || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const cl = res.clone(); c.put(req, cl); }
      return res;
    }).catch(() => Response.error()))));
    return;
  }

  /* Navegación: red primero; sin red, la app guardada. */
  if (req.mode === 'navigate') {
    const net = fetch(req).then(res => {
      if (/\/(index\.html)?$/.test(url.pathname)) { const c = res.clone(); caches.open(SHELL).then(ca => ca.put('index.html', c)); }
      return res;
    });
    const slow = new Promise((_, rej) => setTimeout(() => rej(new Error('slow')), 3500));
    e.respondWith(Promise.race([net, slow]).catch(() => caches.match('index.html').then(m => m || caches.match('./')).then(m => m || net)));
    return;
  }

  /* App, fondo, fuentes y CDN: caché primero, rellenando al vuelo. */
  if (url.origin === location.origin || ['fonts.googleapis.com','fonts.gstatic.com','cdn.jsdelivr.net'].includes(url.hostname)) {
    e.respondWith(caches.match(req).then(m => m || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(SHELL).then(ca => ca.put(req, c)); }
      return res;
    })));
  }
});

/* ---- Notificaciones push ---- */
self.addEventListener('push', e => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch (_) {}
  const title = data.title || 'SEI';
  e.waitUntil(self.registration.showNotification(title, {
    body: data.body || '',
    icon: 'icon-192.png',
    badge: 'icon-192.png',
    tag: data.tag || 'sala',
    data: { url: data.url || './' }
  }));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || './';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    for (const c of cs) { if ('focus' in c) return c.focus(); }
    return clients.openWindow(url);
  }));
});
