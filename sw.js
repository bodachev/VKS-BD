// Кешира самото приложение, за да се отваря и без интернет, и показва push известията.
const CACHE = 'vks-v4';
const SHELL = ['./', './index.html', './purify.min.js', './manifest.json', './boyan3-180.png', './boyan3-192.png', './boyan3-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return; // заявките към сървъра минават директно
  e.respondWith(
    fetch(e.request).then(r => {
      const copy = r.clone();
      caches.open(CACHE).then(c => c.put(e.request, copy));
      return r;
    }).catch(() => caches.match(e.request).then(r => r || caches.match('./index.html')))
  );
});

self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { body: e.data && e.data.text() }; }
  const jobs = [self.registration.showNotification(d.title || 'ВКС БОЯН 3', {
    body: d.body || 'Има нов акт',
    icon: 'boyan3-192.png',
    badge: 'boyan3-192.png',
    tag: d.tag || 'vks-new',   // отделен tag за всеки акт, за да не се заменят известията
    data: { url: d.url || './' },
  })];
  if (d.count && self.navigator.setAppBadge) jobs.push(self.navigator.setAppBadge(d.count).catch(() => {}));
  e.waitUntil(Promise.all(jobs));
});

self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = new URL(e.notification.data && e.notification.data.url || './', self.registration.scope).href;
  const id = (new URL(url).hash || '').slice(1);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    for (const c of list) if ('focus' in c) { if (id) c.postMessage({ open: id }); return c.focus(); }
    return self.clients.openWindow(url);
  }));
});
