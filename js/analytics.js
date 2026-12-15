/* ==========================================================================
   FonoJex Pro · analytics.js — medición de clics (opcional)
   No carga nada de terceros hasta que pongas tu ID en config.js:
     ga4: 'G-XXXXXXXXXX'       (Google Analytics 4)
     metaPixel: '1234567890'   (Pixel de Meta / Facebook)
   Con ID, se pide el permiso de cookies antes de medir.
   Eventos que registra: whatsapp_click, view_item, video_play, compare,
   filter_gama, favorite_toggle. Siempre quedan en window.dataLayer (útil para probar).
   ========================================================================== */
(function () {
  var F = window.FJ || {}, d = document, w = window, KEY = 'fj-consent';
  w.dataLayer = w.dataLayer || [];
  function gtag() { w.dataLayer.push(arguments); }
  var enabled = false;
  function load(src) { var s = d.createElement('script'); s.async = true; s.src = src; d.head.appendChild(s); }
  function boot() {
    if (enabled) return; enabled = true;
    if (F.ga4) { load('https://www.googletagmanager.com/gtag/js?id=' + F.ga4); gtag('js', new Date()); gtag('config', F.ga4, { anonymize_ip: true }); }
    if (F.metaPixel) {
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(w, d, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      w.fbq('init', F.metaPixel); w.fbq('track', 'PageView');
    }
  }
  var META = { whatsapp_click: 'Contact', view_item: 'ViewContent', favorite_toggle: 'AddToWishlist' };
  function track(name, p) {
    p = p || {};
    var o = { event: name }; for (var k in p) o[k] = p[k];
    w.dataLayer.push(o);
    if (F.debug && w.console) console.log('[FJ.track]', name, p);
    if (!enabled) return;
    if (F.ga4) gtag('event', name, p);
    if (F.metaPixel && w.fbq) { if (META[name]) w.fbq('track', META[name], p); else w.fbq('trackCustom', name, p); }
  }
  F.track = track; w.FJ = F;
  /* aviso de cookies: solo aparece si hay un ID de medición */
  if (F.ga4 || F.metaPixel) {
    var c = null; try { c = localStorage.getItem(KEY); } catch (e) {}
    if (c === 'yes') boot();
    else if (c !== 'no') {
      var b = d.createElement('div'); b.className = 'consent'; b.setAttribute('role', 'dialog'); b.setAttribute('aria-label', 'Cookies de medición');
      b.innerHTML = '<p>Usamos cookies de medición para mejorar la tienda. ¿Las aceptas?</p><div><button type="button" class="btn btn-p" data-v="yes">Aceptar</button><button type="button" class="btn btn-o" data-v="no">Rechazar</button></div>';
      b.addEventListener('click', function (e) { var v = e.target.getAttribute && e.target.getAttribute('data-v'); if (!v) return; try { localStorage.setItem(KEY, v); } catch (x) {} if (v === 'yes') boot(); b.remove(); });
      (d.readyState === 'loading' ? d.addEventListener.bind(d, 'DOMContentLoaded') : function (f) { f(); })(function () { d.body.appendChild(b); });
    }
  }
  /* eventos */
  d.addEventListener('click', function (e) {
    var t = e.target; if (!t.closest) return;
    var wa = t.closest('.wa'); if (wa) { var sec = wa.closest('section,header,footer,dialog,.cbar'); track('whatsapp_click', { section: sec ? (sec.id || sec.className.split(' ')[0]) : 'pagina', label: (wa.dataset.msg || '').slice(0, 80) }); }
    var ch = t.closest('.chip'); if (ch) track('filter_gama', { gama: ch.dataset.f || ch.textContent.trim() });
    if (t.closest('#cbgo')) track('compare', {});
    var fv = t.closest('.fav'); if (fv) track('favorite_toggle', { item_name: (fv.getAttribute('aria-label') || '').replace('Guardar ', '').replace(' en favoritos', ''), saved: fv.getAttribute('aria-pressed') !== 'true' });
  }, true);
  function ready(f) { if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', f); else f(); }
  ready(function () {
    var n = d.getElementById('pdn');
    if (n && w.MutationObserver) new MutationObserver(function () { if (n.textContent.trim()) track('view_item', { item_name: n.textContent.trim() }); }).observe(n, { childList: true, characterData: true, subtree: true });
    var v = d.getElementById('pvid'); if (v) v.addEventListener('play', function () { track('video_play', { video: 'promo-redmi-a7-pro' }); });
  });
})();
