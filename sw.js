// Aumente VERSION a cada publicação.
const VERSION = 'conecta-v7';
// Só arquivos públicos do app. Pedidos, dados de clientes e APIs nunca entram no cache.
const SHELL = ['./', 'index.html', 'manifest.webmanifest', 'styles.css', 'icon-192.png', 'icon-512.png',
  ...['config', 'data', 'store', 'views', 'admin', 'app', 'conta', 'catalogo', 'promo', 'pedidos', 'push', 'pwa'].map(n => `${n}.js`)].map(p => new URL(p, self.location).href);
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))))));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('conecta-') && k !== VERSION).map(k => caches.delete(k)))).then(() => clients.claim())));
self.addEventListener('message', e => { if (e.data === 'atualizar') skipWaiting(); });
// Rede primeiro; o cache é só reserva para quando não há conexão.
self.addEventListener('fetch', e => {
  const url = e.request.url.split('#')[0];
  if (e.request.method !== 'GET' || !SHELL.includes(url)) return;
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(url, copy)); }
    return r;
  }).catch(() => caches.match(url, { cacheName: VERSION }).then(r => r || Response.error())));
});

// Notificações push.
self.addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch (_) {}
  e.waitUntil(self.registration.showNotification(d.title || 'Conecta Mantena', { body: d.body || '', tag: d.tag, icon: new URL('icon-192.png', self.location).href, data: { url: d.url || './' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data.url, self.location).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const w = list.find(c => c.url.startsWith(self.registration.scope));
    return w ? w.focus().then(() => w.navigate(url)).catch(() => clients.openWindow(url)) : clients.openWindow(url);
  }));
});
