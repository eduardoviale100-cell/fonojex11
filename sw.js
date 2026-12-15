/* FonoJex Pro · service worker
   - Páginas, CSS y JS: primero la red (siempre la versión nueva); si no hay internet, la copia guardada.
   - Imágenes: copia guardada primero y se actualiza en segundo plano.
   - El video no se guarda (pesa varios MB).
   Al publicar cambios grandes, sube el número de VERSION para limpiar copias viejas. */
var VERSION = 'fjx-espejo-15';
var CORE = ['index.html', 'carrito.html', 'css/carrito.css', 'js/vendor/sweetalert2.all.min.js', 'css/styles.css', 'js/config.js', 'js/envio.js', 'js/registro.js', 'js/carrito.js', 'js/main.js', 'js/catalogo.js', 'img/logo.webp', 'img/favicon.png', 'img/tiktok.png'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(CORE); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range') || /\.(mp4|webm)$/i.test(u.pathname)) return;
  if (/\.(webp|png|jpe?g|svg|gif|ico)$/i.test(u.pathname)) {
    e.respondWith(caches.open(VERSION).then(function (c) {
      return c.match(r).then(function (hit) {
        var net = fetch(r).then(function (res) { if (res.ok) c.put(r, res.clone()); return res; }).catch(function () { return hit; });
        return hit || net;
      });
    }));
    return;
  }
  e.respondWith(fetch(r).then(function (res) {
    if (res.ok) { var cp = res.clone(); caches.open(VERSION).then(function (c) { c.put(r, cp); }); }
    return res;
  }).catch(function () { return caches.match(r).then(function (hit) { return hit || (r.mode === 'navigate' ? caches.match('index.html') : undefined); }); }));
});
