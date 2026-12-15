/* FonoJex Pro · catalogo.js — los productos y ajustes salen de la hoja de cálculo (vía el script).
   Muestra la última copia guardada al instante y busca cambios en segundo plano.
   Si el script no está configurado o no responde, se ve el catálogo que viene escrito en la página. */
(function () {
  var F = window.FJ || {}, d = document, URL_S = F.scriptUrl, KEY = 'fj_catalogo';
  var pagina = d.body.getAttribute('data-page') === 'carrito' ? 'carrito' : 'inicio';
  if (!URL_S || !window.fetch) return;

  function leer(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function escribir(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function soles(n) { return 'S/ ' + (Math.round(n * 100) / 100); }
  function foto(p) {
    var f = String(p.foto || '');
    if (f.indexOf('foto:') === 0) { var g = leer('fj_foto_' + p.id); f = g && /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+\/=]+$/.test(g.d) ? g.d : ''; }
    return /^(img\/[\w.\-]+|https:\/\/[^\s"'<>]+|data:image\/.+)$/.test(f) ? f : 'img/logo.webp';
  }
  var GAMA = { entrada: 'Gama de entrada', media: 'Gama media', alta: 'Gama alta' };
  function ico(n) { return '<svg class="i" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }

  /* datos que usan la ficha, el comparador y el carrito */
  function ficha(p) {
    var campos = [['Pantalla', p.pantalla, 'Pantalla'], ['Almacenamiento', p.almacenamiento, 'Almacenamiento'], ['Memoria RAM', p.ram, 'RAM'],
      ['Procesador', p.procesador, 'Procesador'], ['Cámara principal', p.camara, 'Cámara'], ['Batería', p.bateria, 'Batería'],
      ['Carga', p.carga, 'Carga'], ['Conectividad', p.conectividad, ''], ['Incluye', p.incluye, '']];
    var rows = [], cmp = {};
    campos.forEach(function (c) { if (!c[1]) return; rows.push([c[0], c[1]]); if (c[2]) cmp[c[2]] = c[1]; });
    var o = { name: p.nombre, price: soles(p.precio), num: p.precio, img: foto(p), badge: p.stock === 0 ? 'Agotado' : (p.etiqueta || GAMA[p.gama]), gama: p.gama, desc: p.desc, perks: p.beneficios, rows: rows, cmp: cmp };
    if (p.anterior > p.precio) o.old = soles(p.anterior);
    if (p.stock > 0) o.stock = p.stock;
    return o;
  }

  function tarjeta(p, i) {
    var o = ficha(p), n = esc(p.nombre), a = d.createElement('article');
    var specs = [['chip', p.resumen[0]], ['battery', p.resumen[1]], ['camera', p.resumen[2]]].filter(function (s) { return s[1]; })
      .map(function (s) { return '<li>' + ico(s[0]) + esc(s[1]) + '</li>'; }).join('');
    var etiqueta = p.stock === 0 ? 'Agotado' : p.etiqueta;
    a.className = 'card rv';
    var attr = { 'data-i': i, 'data-id': p.id, 'data-gama': p.gama, 'data-price': p.precio, 'data-name': p.nombre.toLowerCase(), 'data-d': JSON.stringify(o), tabindex: '0', role: 'button', 'aria-label': 'Ver detalles de ' + p.nombre };
    Object.keys(attr).forEach(function (k) { a.setAttribute(k, attr[k]); });
    if (p.stock === 0) a.setAttribute('data-avisame', '');
    a.innerHTML = (etiqueta ? '<span class="badge' + (/vendido|oferta|agotado/i.test(etiqueta) ? ' badge-hot' : '') + '">' + esc(etiqueta) + '</span>' : '') +
      '<label class="cmp" title="Agregar al comparador"><input type="checkbox" class="cmp-i" aria-label="Comparar ' + n + '"><span>' + ico('compare') + 'Comparar</span></label>' +
      '<div class="phone-img-wrapper"><img decoding="async" src="' + esc(o.img) + '" alt="' + n + '" loading="lazy"></div>' +
      '<div class="pbody"><span class="gtag g-' + p.gama + '">' + GAMA[p.gama] + '</span><h3>' + n + '</h3><ul class="specs">' + specs + '</ul>' +
      '<span class="vtag">' + ico('gift') + 'Mica de regalo</span><div class="buy"><div class="price"><small>Precio</small><b>' + o.price + '</b></div><span class="more">Ver detalles ' + ico('right') + '</span><a href="#" class="btn btn-p wa">' + ico('wa') + 'Consultar</a></div></div>';
    a.querySelector('a.wa').setAttribute('data-msg', 'Hola FonoJex Pro, vi el ' + p.nombre + ' a ' + o.price + (p.stock === 0 ? ' (agotado) y quisiera saber cuándo llega.' : ' y quisiera solicitar mi descuento.'));
    return a;
  }

  /* portada: los equipos marcados como "destacado" */
  function portada(lista) {
    var box = d.getElementById('hcar'), base = box && box.querySelector('.hslide'); if (!base) return;
    var sel = lista.filter(function (p) { return p.destacado && p.stock !== 0; });
    if (!sel.length) sel = lista.filter(function (p) { return p.stock !== 0; }).slice(0, 4);
    if (!sel.length) return;
    var viejas = [].slice.call(box.querySelectorAll('.hslide')), molde = base.cloneNode(true), antes = viejas[viejas.length - 1].nextSibling;
    viejas.forEach(function (s) { s.remove(); });
    sel.slice(0, 6).forEach(function (p, k, arr) {
      var s = molde.cloneNode(true), im = s.querySelector('img'), bt = s.querySelector('[data-p]'), nom = s.querySelector('.hc-name'), spec = d.createElement('i');
      s.className = 'hslide' + (k ? '' : ' on'); s.setAttribute('aria-label', (k + 1) + ' de ' + arr.length);
      im.src = foto(p); im.alt = p.nombre; if (k) im.removeAttribute('fetchpriority');
      nom.textContent = p.nombre; spec.className = 'hc-spec'; spec.textContent = p.resumen[0]; nom.appendChild(spec);
      bt.setAttribute('data-p', lista.indexOf(p)); bt.setAttribute('aria-label', 'Ver detalles de ' + p.nombre);
      box.insertBefore(s, antes);
    });
  }

  function aplicar(data) {
    var a = data.ajustes || {}, lista = data.productos || [];
    if (a.delivery !== null && a.delivery !== undefined) F.deliveryMin = a.delivery;
    if (a.whatsapp) F.whatsapp = a.whatsapp;
    F.season = a.temporada || ''; F.horario = a.horario || F.horario;
    if (F.season) d.documentElement.setAttribute('data-season', F.season); else d.documentElement.removeAttribute('data-season');
    [].forEach.call(d.querySelectorAll('.dmin'), function (e) { e.textContent = F.deliveryMin; });
    var cat = {};
    lista.forEach(function (p) { cat[p.nombre] = { name: p.nombre, num: p.precio, img: foto(p), max: p.stock === null || p.stock === undefined ? 10 : p.stock }; });
    escribir('fj_cat_v1', cat);
    window.FJ_CATALOGO = cat;
    if (pagina !== 'inicio') return;
    var grid = d.getElementById('grid'); if (!grid) return;
    grid.textContent = '';
    lista.forEach(function (p, i) { grid.appendChild(tarjeta(p, i)); });
    portada(lista);
    var precios = lista.filter(function (p) { return p.stock !== 0; }).map(function (p) { return p.precio; });
    [].forEach.call(d.querySelectorAll('.hero p'), function (e) {
      if (/Desde\s*S\//.test(e.textContent) && !e.children.length && precios.length) e.textContent = e.textContent.replace(/(Desde\s*S\/\s*)[\d.,]+\d/, '$1' + Math.min.apply(null, precios));
    });
    var an = d.querySelector('#annc .wrap > span');
    if (an && a.aviso) an.textContent = a.aviso;
    /* carrusel de gamas: precio mínimo y modelos reales de cada gama */
    [].forEach.call(d.querySelectorAll('.show-tx'), function (box) {
      var tag = box.querySelector('.brandtag'), h = box.querySelector('h3'), t = box.querySelector('p'), m = tag && /g-(entrada|media|alta)/.exec(tag.className);
      if (!m || !h || !t) return;
      var de = lista.filter(function (p) { return p.gama === m[1] && p.stock !== 0; });
      h.textContent = de.length ? 'Desde ' + soles(Math.min.apply(null, de.map(function (p) { return p.precio; }))) : 'Muy pronto';
      var k = t.textContent.indexOf(':'), nombres = de.map(function (p) { return p.nombre; });
      if (k > -1) t.textContent = (nombres.length ? nombres.join(', ') : 'Consulta disponibilidad') + t.textContent.slice(k);
    });
  }

  function pedir(qs) {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    if (ctrl) setTimeout(function () { ctrl.abort(); }, 20000);
    return fetch(URL_S + qs, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined }).then(function (r) { return r.json(); });
  }

  /* descarga solo las fotos subidas que todavía no tenemos (de 6 en 6) */
  function fotos(lista) {
    var faltan = lista.filter(function (p) {
      var f = String(p.foto || ''), g = leer('fj_foto_' + p.id);
      return f.indexOf('foto:') === 0 && !(g && g.v === f.split(':')[2]);
    });
    function lote() {
      var l = faltan.splice(0, 6); if (!l.length) return Promise.resolve();
      return pedir('?accion=fotos&ids=' + l.map(function (p) { return p.id; }).join(',')).then(function (j) {
        l.forEach(function (p) { if (j.ok && j.fotos[p.id]) escribir('fj_foto_' + p.id, { v: p.foto.split(':')[2], d: j.fotos[p.id] }); });
        return lote();
      });
    }
    return lote();
  }

  function aviso() {
    if (d.getElementById('fjNuevo')) return;
    var b = d.createElement('button'); b.type = 'button'; b.id = 'fjNuevo'; b.className = 'btn btn-p';
    b.textContent = 'Hay precios actualizados · Actualizar';
    b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(86px + env(safe-area-inset-bottom,0px));z-index:90;white-space:nowrap';
    b.onclick = function () { location.reload(); };
    d.body.appendChild(b);
  }

  var guardado = leer(KEY), visto = guardado && guardado.v;
  if (guardado && guardado.productos) try { aplicar(guardado); } catch (e) { console.warn('FonoJex: catálogo guardado dañado', e); }

  window.fjRefrescarCatalogo = function () {
    return pedir('?accion=catalogo').then(function (j) {
      if (!j || !j.ok || !j.productos) return;
      return fotos(j.productos).then(function () {
        if (j.v === visto) return;
        if (!escribir(KEY, j)) return;
        var ya; try { ya = sessionStorage.getItem('fj_recargado') === j.v; } catch (e) { ya = true; }
        var ocupado = scrollY > 200 || d.querySelector('dialog[open], .swal2-container') || (d.activeElement && /INPUT|TEXTAREA|SELECT/.test(d.activeElement.tagName));
        if (ya || ocupado) return aviso();
        try { sessionStorage.setItem('fj_recargado', j.v); } catch (e) {}
        location.reload();
      });
    }).catch(function (e) { console.warn('FonoJex: no se pudo actualizar el catálogo', e); });
  };
  window.fjRefrescarCatalogo();
})();
