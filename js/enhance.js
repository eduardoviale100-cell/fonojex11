/* ==========================================================================
   FonoJex Pro · enhance.js — librerías opcionales (mejora progresiva)
   Se cargan desde cdnjs DESPUÉS de que la página terminó de cargar, y solo si la persona
   no pidió "reducir movimiento" ni activó el ahorro de datos. Si no cargan, el sitio
   funciona igual con las animaciones propias.
     · GSAP + ScrollTrigger  -> títulos que suben palabra por palabra, paralaje del video,
                                marquesina que acelera con el scroll
     · canvas-confetti       -> confeti al guardar un favorito y al terminar el video
     · vanilla-tilt          -> inclinación 3D de la foto de cada celular (solo con mouse)
   ========================================================================== */
(function () {
  var d = document, w = window;
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  var cn = navigator.connection; if (cn && cn.saveData) return;
  if (w.FJ && w.FJ.lite) return;   /* Samsung Internet o gama baja: sin librerías de efectos */
  var BASE = 'https://cdnjs.cloudflare.com/ajax/libs/';
  function noop() {}
  function load(path) { return new Promise(function (ok, no) { var s = d.createElement('script'); s.src = BASE + path; s.async = true; s.onload = ok; s.onerror = no; d.head.appendChild(s); }); }
  function all(s) { return Array.prototype.slice.call(d.querySelectorAll(s)); }

  /* ---- confeti ---- */
  function initConfetti() {
    if (!w.confetti) return;
    function fire(el, o) {
      var r = el.getBoundingClientRect();
      w.confetti(Object.assign({ particleCount: 60, spread: 70, startVelocity: 28, gravity: 0.95, ticks: 170, scalar: 0.9, zIndex: 300, disableForReducedMotion: true, origin: { x: (r.left + r.width / 2) / innerWidth, y: (r.top + r.height / 2) / innerHeight } }, o || {}));
    }
    d.addEventListener('click', function (e) {
      var f = e.target.closest && e.target.closest('.fav');
      if (f && f.getAttribute('aria-pressed') === 'false') fire(f, { particleCount: 36, spread: 60, colors: ['#ef4444', '#f472b6', '#fbbf24', '#8b5cf6'] });
    }, true);
    var v = d.getElementById('pvid'); if (v) v.addEventListener('ended', function () { fire(v, { particleCount: 120, spread: 100 }); });
  }

  /* ---- inclinación 3D de las fotos ---- */
  function initTilt() {
    if (!w.VanillaTilt) return;
    var els = all('.card .phone-img-wrapper'); if (!els.length) return;
    w.VanillaTilt.init(els, { max: 9, speed: 600, perspective: 900, scale: 1.03, gyroscope: false });
  }

  /* ---- GSAP + ScrollTrigger ---- */
  function initGsap() {
    var g = w.gsap, ST = w.ScrollTrigger; if (!g || !ST) return;
    g.registerPlugin(ST);
    /* títulos: las palabras suben una a una al entrar en pantalla */
    all('.head h2').forEach(function (h) {
      if (h.childElementCount || !h.textContent.trim()) return;
      var txt = h.textContent.trim(); h.setAttribute('aria-label', txt); h.textContent = '';
      txt.split(/\s+/).forEach(function (word, i, a) {
        var o = d.createElement('span'), s = d.createElement('span');
        o.className = 'gw'; s.className = 'gw-i'; s.textContent = word; s.setAttribute('aria-hidden', 'true'); o.appendChild(s); h.appendChild(o);
        if (i < a.length - 1) h.appendChild(d.createTextNode(' '));
      });
      g.from(h.querySelectorAll('.gw-i'), { yPercent: 115, duration: 0.8, ease: 'power3.out', stagger: 0.06, scrollTrigger: { trigger: h, start: 'top 88%', once: true } });
    });
    /* paralaje suave del video de la promo */
    var fr = d.querySelector('.pv-frame');
    if (fr) g.fromTo(fr, { yPercent: 4 }, { yPercent: -4, ease: 'none', scrollTrigger: { trigger: '#promo-video', start: 'top bottom', end: 'bottom top', scrub: true } });
    /* la marquesina de marcas acelera cuando haces scroll y vuelve a su ritmo */
    var tr = d.querySelector('.mq-track'), rate = 1, last = 1;
    if (tr && tr.getAnimations) {
      ST.create({ onUpdate: function (s) { rate = Math.max(rate, 1 + Math.min(6, Math.abs(s.getVelocity()) / 350)); } });
      g.ticker.add(function () {
        rate += (1 - rate) * 0.06; if (Math.abs(rate - 1) < 0.01) rate = 1;
        if (rate === 1 && last === 1) return; last = rate;
        var a = tr.getAnimations()[0]; if (a) a.playbackRate = rate;
      });
    }
    var rf = function () { ST.refresh(); }; if (d.fonts && d.fonts.ready) d.fonts.ready.then(rf); setTimeout(rf, 1200);
  }

  function go() {
    load('canvas-confetti/1.9.3/confetti.browser.min.js').then(initConfetti).catch(noop);
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) load('vanilla-tilt/1.8.1/vanilla-tilt.min.js').then(initTilt).catch(noop);
    load('gsap/3.12.5/gsap.min.js').then(function () { return load('gsap/3.12.5/ScrollTrigger.min.js'); }).then(initGsap).catch(noop);
  }
  if (d.readyState === 'complete') setTimeout(go, 300); else addEventListener('load', function () { setTimeout(go, 300); });
})();
