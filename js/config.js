/* ==========================================================================
   FonoJex Pro · config.js  —  DATOS EDITABLES DEL NEGOCIO
   Cambia los valores de aquí y se actualizan en todo el sitio.
   Los campos vacíos ('') no se muestran.
   ========================================================================== */
window.FJ = {
  season: 'navidad',  // temporada: '' (ninguna), 'navidad', 'cyber' o 'patrias'
  deliveryMin: 500,   // monto mínimo (S/) para delivery gratis
  razonSocial: '',    // ej.: 'FonoJex Pro E.I.R.L.'
  ruc: '',            // ej.: '20123456789'
  horario: '',        // ej.: 'Lunes a sábado · 9:00 am – 7:00 pm'
  ga4: '',            // ID de Google Analytics 4, ej.: 'G-ABC123XYZ' (vacío = no mide)
  metaPixel: '',      // ID del Pixel de Meta, ej.: '1234567890' (vacío = no mide)
  debug: false,       // true = muestra los eventos en la consola del navegador
  scriptUrl: 'https://script.google.com/macros/s/AKfycbzYw7tejjfqrKnLTn4dG-aedqypevvT9jgtdeCcVWVNzQkzn7AZBdck0jjvq__Q_YkYuA/exec', 
  whatsapp: '51913291289',
  direccion: 'Urb. Santa Rosa Mz. A Lote 16, Imperial - Cañete'
};
(function () {
  var F = window.FJ, d = document;
  /* Modo ligero: en Samsung Internet y en celulares de gama baja se quitan los efectos pesados
     (desenfoques, animaciones continuas, nieve/confeti). "sam" corrige además las fotos en Samsung. */
  var sam = /SamsungBrowser/i.test(navigator.userAgent);
  F.lite = sam || (matchMedia('(pointer:coarse)').matches && (navigator.deviceMemory || 8) <= 4);
  if (F.lite) d.documentElement.classList.add('lite');
  if (sam) d.documentElement.classList.add('sam');
  if (F.season) d.documentElement.setAttribute('data-season', F.season);
  function all(s) { return Array.prototype.slice.call(d.querySelectorAll(s)); }
  /* partículas de temporada: nieve (navidad) o confeti (patrias); se omiten con "reducir movimiento" */
  function fx() {
    if (F.lite || !F.season || F.season === 'cyber' || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
    var w = d.createElement('div'), n = innerWidth < 640 ? 22 : 36, cols = ['#dc2626', '#ffffff', '#dc2626', '#fecaca'];
    w.className = 'fx ' + (F.season === 'navidad' ? 'snow' : 'conf'); w.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < n; i++) {
      var e = d.createElement('i'), s = F.season === 'navidad' ? 4 + Math.random() * 7 : 6 + Math.random() * 6;
      e.style.cssText = '--x:' + (Math.random() * 100).toFixed(1) + '%;--s:' + s.toFixed(1) + 'px;--o:' + (0.55 + Math.random() * 0.4).toFixed(2) + ';--t:' + (9 + Math.random() * 9).toFixed(1) + 's;--dl:-' + (Math.random() * 14).toFixed(1) + 's;--dx:' + ((Math.random() * 80 - 40) | 0) + 'px;--r:' + ((Math.random() * 540) | 0) + 'deg;--c:' + cols[i % 4];
      w.appendChild(e);
    }
    d.body.appendChild(w);
  }
  function run() {
    fx();
    all('.dmin').forEach(function (e) { e.textContent = F.deliveryMin; });
    var legal = [F.razonSocial, F.ruc ? 'RUC: ' + F.ruc : ''].filter(Boolean).join(' · ');
    all('[data-legal]').forEach(function (e) { if (legal) { e.textContent = legal; e.hidden = false; } });
    all('[data-hours]').forEach(function (e) { if (F.horario) { e.textContent = F.horario; e.hidden = false; } });
    /* aviso superior de delivery: se puede cerrar y no vuelve a salir en esa visita */
    var a = d.getElementById('annc');
    if (a) {
      try { if (sessionStorage.getItem('fj-annc') === '1') a.hidden = true; } catch (e) {}
      var x = a.querySelector('.annc-x');
      if (x) x.addEventListener('click', function () { a.hidden = true; try { sessionStorage.setItem('fj-annc', '1'); } catch (e) {} });
    }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', run); else run();
})();
