/* أورادي - service worker */
const CACHE = 'awradi-1.1';
const FILES = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).catch(() => {}));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).catch(() => caches.match('./index.html')));
    return;
  }
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
    const copy = res.clone();
    caches.open(CACHE).then(c => c.put(req, copy)).catch(() => {});
    return res;
  }).catch(() => caches.match('./index.html'))));
});

/* ---------- الإشعارات ---------- */
/* ضغط الإشعار: يفتح البرنامج (أو يركّز على تاب مفتوح) ويقفل الإشعار */
async function handleNotificationClick(data) {
  const go = (data && data.go) || '#/home';
  const base = self.registration.scope;
  const g = String(go || '#/home');
  const url = g.indexOf('#') === 0 ? base + g : g;
  const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
  for (const c of list) {
    if (c.url.indexOf(base) === 0) {
      try { if (c.navigate) await c.navigate(url); } catch (err) {}
      try { await c.focus(); } catch (err) {}
      return 'focus';
    }
  }
  try { await self.clients.openWindow(url); return 'open'; } catch (err) { return 'error'; }
}
function onNotificationClick(e) {
  const n = e.notification;
  try { if (n && n.close) n.close(); } catch (err) {}
  const p = handleNotificationClick((n && n.data) || {});
  try { if (e.waitUntil) e.waitUntil(p); } catch (err) {}
  return p;
}
self.addEventListener('notificationclick', onNotificationClick);
self.__awradi = { handleClick: handleNotificationClick, onClick: onNotificationClick };
