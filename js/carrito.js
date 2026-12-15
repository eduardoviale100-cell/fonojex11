/* ==========================================================================
   FonoJex Pro · carrito.js
   Carrito de compras: añade varios celulares con cantidades, calcula el total y,
   al "Comprar", pide registrarse UNA vez (con aceptación de Términos y casilla de
   notificaciones). Tras el registro el carrito sigue intacto y el pedido se envía a WhatsApp.
   Con FJ.scriptUrl el pedido y el cliente quedan en tu Google Sheet.
   ========================================================================== */
(function () {
  'use strict';
  var d = document, F = window.FJ || {}, PHONE = F.whatsapp || '51913291289', KEY = 'fj_cart_v1', MAXQ = 10, cart = [], P = {};
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || d).querySelectorAll(s)); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(cart)); } catch (e) {} }
  function count() { return cart.reduce(function (a, x) { return a + x.q; }, 0); }
  function total() { return Math.round(cart.reduce(function (a, x) { return a + x.q * x.num; }, 0) * 100) / 100; }
  function qtyOf(name) { var it = cart.filter(function (x) { return x.name === name; })[0]; return it ? it.q : 0; }
  function openDlg(dl) { if (dl.showModal) dl.showModal(); else dl.setAttribute('open', ''); d.body.classList.add('lock'); }
  function closeDlg(dl) { if (dl.close) dl.close(); else dl.removeAttribute('open'); d.body.classList.remove('lock'); }
  function R() { return window.fjRegistro || null; }
  function soles(n) { return 'S/ ' + Number(n).toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (x) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]; }); }
  /* ventanas de SweetAlert2 con los colores de la marca (claro y oscuro) */
  function alerta(o) {
    var base = { customClass: { popup: 'fj-swal', confirmButton: 'btn btn-p', cancelButton: 'btn btn-o', actions: 'fj-acts' }, buttonsStyling: false, reverseButtons: true, heightAuto: false };
    for (var k in o) base[k] = o[k];
    return window.Swal.fire(base);
  }
  function confirmar(titulo, texto, si, fn) {
    alerta({ icon: 'question', title: titulo, text: texto, showCancelButton: true, confirmButtonText: si, cancelButtonText: 'Cancelar' })
      .then(function (r) { if (r.isConfirmed) fn(); });
  }
  var UK = 'fj_ultima';
  function ultima() {
    try { var u = JSON.parse(localStorage.getItem(UK) || 'null'); return u && Date.now() - u.t < 864e5 ? u : null; } catch (e) { return null; }
  }
  function vaciar() {
    cart = []; save();
    var n = $('#cNota'); if (n) n.value = '';
    $('#cartMsg').hidden = true;
    vista('a'); render(); scrollTo(0, 0);
  }

  /* ---- catálogo: lee los datos de cada tarjeta ---- */
  var PAGINA = d.body.getAttribute('data-page') === 'carrito', CK = 'fj_cat_v1';
  if (PAGINA) { /* carrito.html no tiene catálogo: usa el que guardó la portada */
    try { var cat = JSON.parse(localStorage.getItem(CK) || '{}'); if (cat) P = cat; } catch (e) {}
    if (!window.FJ_CATALOGO) try { (JSON.parse(localStorage.getItem(KEY) || '[]') || []).forEach(function (x) { if (x && x.name && +x.num > 0 && !P[x.name]) P[x.name] = { name: x.name, num: +x.num, img: x.img || '' }; }); } catch (e) {}
  }
  var cards = $$('.card[data-d]');
  cards.forEach(function (c) {
    var o; try { o = JSON.parse(c.dataset.d); } catch (e) { return; }
    if (o && o.name && +o.num > 0) P[o.name] = { name: o.name, num: +o.num, img: o.img || '', max: c.hasAttribute('data-avisame') ? 0 : (o.stock > 0 ? o.stock : 10) };
  });
  if (!PAGINA) { try { localStorage.setItem(CK, JSON.stringify(P)); } catch (e) {} }
  function tope(n) { var m = P[n] && P[n].max; return m === undefined ? MAXQ : Math.min(MAXQ, m); } /* no se puede pedir más que el stock */
  function cargar() {
  try {
    var raw = JSON.parse(localStorage.getItem(KEY) || '[]');
    if (Array.isArray(raw)) cart = raw.filter(function (x) { return x && P[x.name] && tope(x.name) > 0 && x.q > 0; }).map(function (x) {
      return { name: x.name, num: P[x.name].num, img: P[x.name].img, q: Math.min(tope(x.name), Math.floor(x.q)) }; /* precios y stock siempre al día */
    });
  } catch (e) { cart = []; }
  }
  cargar();
  if (!PAGINA && !Object.keys(P).length) return;

  /* ---- interfaz ---- */
  var btn = d.createElement('button');
  btn.type = 'button'; btn.className = 'cart-btn'; btn.id = 'cartBtn';
  btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4"/><circle cx="18" cy="20" r="1.4"/><path d="M2 3h3l2.6 12.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/></svg><span class="cart-n" hidden>0</span>';
  var th = $('#theme');
  if (!PAGINA) {
    if (th && th.parentNode) th.parentNode.insertBefore(btn, th.nextSibling); else ($('.hdr-in') || d.body).appendChild(btn);
  }
  var badge = $('.cart-n', btn);
  var dlg = PAGINA ? $('#cart') : null; /* la vista del carrito solo existe en carrito.html */

  var toastEl = d.createElement('div');
  toastEl.className = 'cart-toast'; toastEl.hidden = true; toastEl.setAttribute('role', 'status');
  toastEl.innerHTML = '<span></span><button type="button">Ver carrito</button>';
  d.body.appendChild(toastEl);

  /* ---- botones "Añadir al carrito" ---- */
  cards.forEach(function (c) {
    if (c.hasAttribute('data-avisame')) return; /* equipos por llegar usan "Avísame" */
    var o; try { o = JSON.parse(c.dataset.d); } catch (e) { return; }
    var p = P[o.name], buy = $('.buy', c); if (!p || !buy) return;
    var b = d.createElement('button'); b.type = 'button'; b.className = 'btn btn-o add'; b.dataset.n = p.name;
    b.addEventListener('click', function (e) { e.stopPropagation(); add(p, 1); toast(p.name); });
    buy.appendChild(b);
  });
  var pdAdd = null, pdcta = $('#pd .pd-cta');
  if (pdcta) {
    pdAdd = d.createElement('button'); pdAdd.type = 'button'; pdAdd.className = 'btn btn-o pd-add'; pdAdd.textContent = 'Añadir al carrito';
    pdcta.insertBefore(pdAdd, pdcta.firstChild);
    pdAdd.addEventListener('click', function () {
      var p = P[($('#pdn').textContent || '').trim()]; if (!p) return;
      add(p, 1); pdAdd.textContent = '✔ Añadido (' + qtyOf(p.name) + ')';
      setTimeout(function () { pdAdd.textContent = 'Añadir al carrito'; }, 1700);
    });
  }

  /* la ficha no ofrece "Añadir" si el equipo está agotado */
  var pdn = $('#pdn');
  if (pdAdd && pdn && window.MutationObserver) new MutationObserver(function () { pdAdd.hidden = !tope((pdn.textContent || '').trim()); }).observe(pdn, { childList: true, characterData: true, subtree: true });

  /* ---- operaciones ---- */
  function add(p, q) {
    var it = cart.filter(function (x) { return x.name === p.name; })[0];
    if (!tope(p.name)) return;
    if (it) it.q = Math.min(tope(p.name), it.q + q); else cart.push({ name: p.name, num: p.num, img: p.img, q: Math.min(tope(p.name), q) });
    save(); render();
  }
  var tt;
  function toast(name) {
    $('span', toastEl).textContent = 'Añadido: ' + name; toastEl.hidden = false;
    clearTimeout(tt); tt = setTimeout(function () { toastEl.hidden = true; }, 4000);
  }
  function vista(v) {
    dlg.dataset.v = v;
    ['a', 'b', 'c'].forEach(function (k) { $('.cv-' + k, dlg).hidden = k !== v; });
    $('.cart-b', dlg).scrollTop = 0;
  }
  function openCart() { location.href = 'carrito.html'; }
  $('button', toastEl).addEventListener('click', function () { toastEl.hidden = true; openCart(); });
  btn.addEventListener('click', openCart);
  /* al volver atrás o cambiar el carrito en otra pestaña, se vuelve a leer */
  addEventListener('pageshow', function (e) { if (e.persisted) { cargar(); render(); } });
  addEventListener('storage', function (e) { if (e.key === KEY) { cargar(); render(); } });
  if (PAGINA) {
  $('#cartClear').onclick = function () { confirmar('¿Vaciar el carrito?', 'Se quitarán todos los equipos.', 'Sí, vaciar', vaciar); };
  $('#cartBack').onclick = $('#cartBack2').onclick = function () { vista('a'); };
  $('#cartWho').addEventListener('click', function (e) { if (e.target.closest('a')) { e.preventDefault(); if (R()) R().olvidar(); render(); } });

  $('#cartList').addEventListener('click', function (e) {
    var t = e.target.closest('[data-a]'); if (!t) return;
    var i = +t.dataset.i, a = t.dataset.a, it = cart[i]; if (!it) return;
    if (a === 'p') it.q = Math.min(tope(it.name), it.q + 1);
    else if (a === 'm') it.q = Math.max(1, it.q - 1);
    else if (a === 'd') { confirmar('¿Quitar este equipo?', it.name, 'Sí, quitar', function () { var k = cart.indexOf(it); if (k > -1) cart.splice(k, 1); save(); render(); }); return; }
    save(); render();
    var again = $('[data-a="' + a + '"][data-i="' + i + '"]', dlg); if (again && !again.disabled) again.focus();
  });
  }

  /* ---- dibujo ---- */
  function render() {
    var n = count();
    badge.textContent = n; badge.hidden = n === 0;
    btn.setAttribute('aria-label', n ? 'Ver mi carrito (' + n + ' equipos)' : 'Ver mi carrito');
    $$('.add').forEach(function (b) {
      var q = qtyOf(b.dataset.n);
      b.textContent = q ? '✔ En tu carrito (' + q + ')' : '+ Añadir al carrito';
      b.classList.toggle('in', q > 0);
    });
    if (!PAGINA) return;
    var ul = $('#cartList'); ul.innerHTML = '';
    $('#cart').classList.toggle('vacio', !cart.length);
    if (!cart.length) {
      var e0 = d.createElement('li'); e0.className = 'cart-empty'; var ult = ultima();
      e0.innerHTML = ult
        ? '<span class="ck-ok" aria-hidden="true">✓</span><b>Tu proforma ' + esc(ult.num || '') + ' ya fue enviada</b>' +
          '<span>Tu carrito quedó vacío. La tienda confirmará disponibilidad y entrega. Puedes seguir viendo y comprando cuando quieras.</span>' +
          '<a class="btn btn-p" href="index.html#equipos">Seguir comprando</a>' +
          (/^https:\/\/wa\.me\//.test(ult.url) ? '<a class="ck-link" target="_blank" rel="noopener" href="' + esc(ult.url) + '">Abrir el mensaje de WhatsApp otra vez</a>' : '')
        : '<b>Tu carrito está vacío</b><span>Añade uno o varios celulares del catálogo y cómpralos juntos.</span><a class="btn btn-p" href="index.html#equipos">Ver celulares</a>';
      ul.appendChild(e0);
    }
    cart.forEach(function (it, i) {
      var li = d.createElement('li'); li.className = 'ci';
      var im = d.createElement('img'); im.src = it.img; im.alt = ''; im.width = 56; im.height = 56;
      var inf = d.createElement('div'); inf.className = 'ci-i';
      var nm = d.createElement('b'); nm.textContent = it.name;
      var pr = d.createElement('small'); pr.textContent = soles(it.num) + ' c/u';
      inf.appendChild(nm); inf.appendChild(pr);
      var sub = d.createElement('strong'); sub.className = 'ci-s'; sub.textContent = soles(it.q * it.num);
      var q = d.createElement('div'); q.className = 'ci-q';
      q.innerHTML = '<button type="button" data-a="m" data-i="' + i + '" aria-label="Quitar uno"' + (it.q <= 1 ? ' disabled' : '') + '>−</button><span>' + it.q + '</span><button type="button" data-a="p" data-i="' + i + '" aria-label="Añadir uno"' + (it.q >= MAXQ ? ' disabled' : '') + '>+</button>';
      var x = d.createElement('button'); x.type = 'button'; x.className = 'ci-x'; x.dataset.a = 'd'; x.dataset.i = i; x.textContent = 'Quitar';
      x.setAttribute('aria-label', 'Quitar ' + it.name + ' del carrito');
      [im, inf, sub, q, x].forEach(function (el) { li.appendChild(el); });
      ul.appendChild(li);
    });
    var t = total();
    $('#cartTot').textContent = soles(t);
    $('#resN').textContent = 'Subtotal (' + n + (n === 1 ? ' equipo' : ' equipos') + ')';
    $('#resSub').textContent = soles(t);
    $('#resDel').textContent = F.deliveryMin && t >= +F.deliveryMin ? 'Gratis' : 'Por coordinar';
    $('#resMica').textContent = 'Gratis × ' + n;
    $('#resPago').textContent = pago || 'Sin elegir';
    var min = +F.deliveryMin || 0, sh = $('#cartShip');
    sh.hidden = !n || !min;
    sh.textContent = t >= min ? '¡Tu pedido califica para delivery gratis!' : 'Te faltan ' + soles(min - t) + ' para delivery gratis. El total no incluye el envío.';
    sh.classList.toggle('ok', t >= min);
    $('#cartNotaW').hidden = !n;
    var le = d.getElementById('cartLugar'); if (le) le.hidden = !n;
    var cp = d.getElementById('cartPago'); if (cp) cp.hidden = !n;
    $('#cartSend').disabled = !n;
    $('#cartClear').hidden = !n;
    var u = getUser(), who = $('#cartWho');
    who.hidden = !(n && u && F.scriptUrl);
    if (!who.hidden) { who.textContent = ''; who.appendChild(d.createTextNode('Comprando como ' + u.nombre + ' · ')); var a = d.createElement('a'); a.href = '#'; a.textContent = 'No soy yo'; who.appendChild(a); }
  }

  /* ---- forma de pago: botones en el carrito y en la sección "Pagos" ---- */
  var PAGOS = ['Yape', 'Plin', 'Mercado Pago', 'BCP', 'BBVA', 'Interbank', 'Scotiabank', 'Banco de la Nación', 'Efectivo', 'Tarjeta de crédito o débito'];
  var PK = 'fj_pago', pago = '';
  try { pago = localStorage.getItem(PK) || ''; } catch (e) {}
  if (PAGOS.indexOf(pago) < 0) pago = '';
  /* icono de cada medio: logos reales de Yape, Plin, Visa y Mastercard; el resto, un icono lineal del mismo tamaño */
  var LOGOS = { 'Yape': ['yape'], 'Plin': ['plin'], 'Mercado Pago': ['mercadopago'], 'BBVA': ['bbva'], 'Interbank': ['interbank'], 'Scotiabank': ['scotiabank'], 'Banco de la Nación': ['nacion'], 'Efectivo': ['efectivo'], 'BCP': ['bcp'], 'Tarjeta de crédito o débito': ['visa', 'mastercard'] };
  var BLANCO = { bcp: 1, scotiabank: 1, nacion: 1, visa: 1, mastercard: 1 }; /* logos sin fondo propio: van sobre un recuadro blanco */
  var LINEAL = {
    banco: '<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18"/>',
    efectivo: '<rect x="3" y="6.5" width="18" height="11" rx="2"/><circle cx="12" cy="12" r="2.4"/>',
    wallet: '<path d="M4 7.5A2.5 2.5 0 016.5 5H18v3M4 7.5V17a2 2 0 002 2h13a1 1 0 001-1v-8a1 1 0 00-1-1H6.5A2.5 2.5 0 014 7.5z"/><circle cx="16" cy="13.5" r="1.1"/>'
  };
  function iconoPago(p) {
    var w = d.createElement('i'); w.className = 'pm-ic'; w.setAttribute('aria-hidden', 'true');
    if (LOGOS[p]) {
      w.className += (LOGOS[p].length > 1 || BLANCO[LOGOS[p][0]]) ? ' pm-cards' : ' pm-logo';
      LOGOS[p].forEach(function (n) { var im = d.createElement('img'); im.src = 'img/pagos/' + n + '.webp'; im.alt = ''; im.decoding = 'async'; w.appendChild(im); });
    } else {
      var k = 'banco';
      w.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + LINEAL[k] + '</svg>';
    }
    return w;
  }
  function botonPago(p) {
    var b = d.createElement('button'); b.type = 'button'; b.className = 'pm'; b.dataset.pago = p;
    b.appendChild(iconoPago(p)); var tx = d.createElement('span'); tx.textContent = p === 'Tarjeta de crédito o débito' ? 'Tarjeta' : p; b.appendChild(tx);
    b.setAttribute('aria-pressed', String(p === pago));
    b.addEventListener('click', function () { elegirPago(p); });
    return b;
  }
  function elegirPago(p) {
    pago = p;
    try { localStorage.setItem(PK, p); } catch (e) {}
    $$('.pm').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.pago === p)); });
    $('#cartMsg').hidden = true;
    var rp = d.getElementById('resPago'); if (rp) rp.textContent = p;
    var av = d.getElementById('payOk');
    if (av) { av.textContent = 'Elegiste ' + p + '. Se incluirá en tu pedido.'; av.hidden = false; }
  }
  (function () {
    var caja = d.createElement('fieldset'); caja.id = 'cartPago'; caja.className = 'pm-box';
    var lg = d.createElement('legend'); lg.textContent = 'Seleccione su medio de pago'; caja.appendChild(lg);
    PAGOS.forEach(function (p) { caja.appendChild(botonPago(p)); });
    var nw = $('#cartNotaW'); if (nw) nw.parentNode.insertBefore(caja, nw);
    var sec = $('.pay');
    if (!sec) return;
    var s = d.createElement('div'); s.className = 'pm-box pm-sec'; s.setAttribute('role', 'group'); s.setAttribute('aria-label', 'Elige tu forma de pago');
    var t = d.createElement('b'); t.textContent = 'Elige aquí tu forma de pago:'; s.appendChild(t);
    PAGOS.forEach(function (p) { s.appendChild(botonPago(p)); });
    var ok = d.createElement('p'); ok.id = 'payOk'; ok.className = 'pm-ok'; ok.hidden = true; ok.setAttribute('role', 'status'); s.appendChild(ok);
    sec.insertBefore(s, $('.fine', sec));
  })();

  /* ---- lugar de entrega (obligatorio) y clave contra pedidos duplicados ---- */
  var LK = 'fj_lugar', IK = 'fj_intento';
  (function () {
    var nw = $('#cartNotaW'); if (!nw) return;
    var l = d.createElement('label'); l.id = 'cartLugar'; l.className = nw.className;
    l.style.cssText = 'display:grid;gap:.35rem;margin:.9rem 0;font-weight:600';
    l.innerHTML = 'Lugar de entrega (obligatorio)<input id="cLugar" maxlength="150" autocomplete="street-address" placeholder="Distrito, calle y referencia, o Recojo en tienda" style="font:inherit;font-weight:400;padding:.8rem 1rem;border-radius:12px;border:1.5px solid var(--line);background:transparent;color:inherit;width:100%">';
    nw.parentNode.insertBefore(l, nw);
    var i = $('#cLugar');
    try { i.value = localStorage.getItem(LK) || ''; } catch (e) {}
    i.addEventListener('input', function () { $('#cartMsg').hidden = true; try { localStorage.setItem(LK, i.value); } catch (e) {} });
    l.hidden = !cart.length;
  })();
  function lugar() { var i = d.getElementById('cLugar'); return i ? i.value.trim() : ''; }
  function sinLugar() {
    if (lugar().length >= 4) return false;
    vista('a');
    alerta({ icon: 'info', title: 'Indica el lugar de entrega', text: 'Escribe el distrito, la calle y una referencia, o "Recojo en tienda".', confirmButtonText: 'Entendido', returnFocus: false })
      .then(function () { var i = $('#cLugar'); i.scrollIntoView({ block: 'center' }); i.focus(); });
    return true;
  }
  /* la misma compra reintentada lleva la misma clave: la tienda no la registra dos veces */
  function clave(u) {
    var firma = JSON.stringify([cart.map(function (it) { return [it.name, it.q]; }), u.tel, u.mail || '', pago, lugar(), nota()]), g = null;
    try { g = JSON.parse(localStorage.getItem(IK)); } catch (e) {}
    if (!g || g.f !== firma || Date.now() - g.t > 7200000) {
      g = { f: firma, t: Date.now(), k: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 10) };
      try { localStorage.setItem(IK, JSON.stringify(g)); } catch (e) {}
    }
    return g.k;
  }

  /* ---- compra: registro (si hace falta) → WhatsApp ---- */
  function getUser() { var u = R() && R().usuario(); return u && R().completo(u) ? u : null; }
  function nota() { return ($('#cNota').value || '').trim(); }
  function aviso(t, ok) { var m = $('#cartMsg'); m.textContent = t; m.className = 'cart-msg' + (ok ? ' ok' : ' err'); m.hidden = false; }

  if (PAGINA) $('#cartSend').onclick = function () {
    if (!cart.length) return;
    $('#cartMsg').hidden = true;
    if (!pago) {
      alerta({ icon: 'info', title: 'Elige tu forma de pago', text: 'Toca Yape, Plin, tu banco u otra opción para continuar.', confirmButtonText: 'Entendido', returnFocus: false })
        .then(function () { $('#cartPago').scrollIntoView({ block: 'center' }); });
      return;
    }
    if (sinLugar()) return;
    if (!F.scriptUrl || !R()) { enviarWA({}); return; }   /* sin backend no se puede exigir registro */
    var u = getUser();
    if (u) { enviarWA(u); return; }                       /* ya registrado: directo a WhatsApp */
    scrollTo(0, 0);
    var box = $('#cartReg'); box.innerHTML = '';
    box.appendChild(R().crear({
      campos: 'completo', consent: 'doble', canal: true, origen: 'carrito', boton: 'Registrarme y continuar', gracias: false,
      valores: R().usuario() || {},
      alOk: function (r) {
        var m = getUser() ? getUser().mail : '';
        $('#cartOkTx').textContent = r.repetido ? 'Ya estabas registrado, así que puedes continuar.' : r.correo ? 'Te enviamos un correo a ' + m + '. Si no lo ves, revisa spam.' : 'Tu registro quedó guardado.';
        $('#cartSum').textContent = count() + (count() === 1 ? ' equipo' : ' equipos') + ' · Total ' + soles(total());
        render(); vista('c');
      },
      alOmitir: function () { enviarWA({}); }
    }).el);
    vista('b');
  };
  if (PAGINA) $('#cartGo').onclick = function () { enviarWA(getUser() || {}); };

  function mensaje(num, u) {
    var L = ['*PROFORMA FONOJEX PRO*' + (num ? ' · ' + num : ''), ''];
    if (u.nombre) L.push('Cliente: ' + u.nombre);
    if (u.tel) L.push('Celular: ' + (R() ? R().bonito(u.tel) : u.tel));
    if (u.mail) L.push('Correo: ' + u.mail);
    if (u.nombre || u.tel || u.mail) L.push('');
    cart.forEach(function (it, i) { L.push((i + 1) + '. ' + it.q + ' x ' + it.name + ' — S/ ' + it.num + ' c/u = S/ ' + it.q * it.num); });
    L.push('', '*TOTAL: ' + soles(total()) + '*' + (total() >= +F.deliveryMin ? ' (delivery gratis)' : ' (delivery por coordinar)'));
    if (pago) L.push('Forma de pago: ' + pago);
    L.push('Lugar de entrega: ' + lugar());
    if (nota()) L.push('Nota: ' + nota());
    L.push('', 'Quisiera confirmar mi compra y recibir los datos de pago. ¡Gracias!');
    return L.join('\n');
  }
  function detalle() {
    return '<ul class="fj-res">' + cart.map(function (it) { return '<li><span>' + it.q + ' × ' + esc(it.name) + '</span><b>' + soles(it.q * it.num) + '</b></li>'; }).join('') +
      '<li><span>Forma de pago</span><b>' + esc(pago) + '</b></li><li><span>Entrega</span><b>' + esc(lugar()) + '</b></li><li class="t"><span>Total</span><b>' + soles(total()) + '</b></li></ul>';
  }
  function enlaceWA(url) { return '<a class="btn cart-send fj-wa" target="_blank" rel="noopener" href="' + esc(url) + '">Enviar por WhatsApp</a>'; }

  function enviarWA(u) {
    if (!cart.length) return;
    if (!pago) { vista('a'); $('#cartSend').click(); return; }
    if (sinLugar()) return;
    alerta({ title: 'Confirma tu proforma', html: detalle(), showCancelButton: true, confirmButtonText: 'Confirmar compra', cancelButtonText: 'Revisar' })
      .then(function (ok) { if (ok.isConfirmed) registrarPedido(u); });
  }

  function registrarPedido(u) {
    var registrar = !!(F.scriptUrl && u.nombre && u.tel && window.fjEnviar);
    alerta({ title: 'Preparando tu proforma…', allowOutsideClick: false, allowEscapeKey: false, showConfirmButton: false, didOpen: function () { window.Swal.showLoading(); } });
    var reg = registrar ? Promise.race([
      window.fjEnviar({
        form: 'pedido', items: cart.map(function (it) { return { name: it.name, q: it.q }; }), nombre: u.nombre, tel: u.tel, mail: u.mail || '', nota: nota(), pago: pago, lugar: lugar(), clave: clave(u), total: String(total()),
        equipos: cart.map(function (it) { return it.q + ' x ' + it.name + ' (S/ ' + it.num + ' c/u) = S/ ' + it.q * it.num; }).join('\n'), web: ''
      }),
      new Promise(function (r) { setTimeout(function () { r(null); }, 40000); })
    ]) : Promise.resolve(null);
    reg.then(function (r) {
      if (r && (r.error === 'sin_stock' || r.error === 'producto_no_disponible')) return noDisponible(r);
      if (r && r.ok && r.total !== undefined && +r.total !== total()) return noDisponibleTotal(r, u);
      var num = r && r.ok && r.num ? r.num : '';
      var url = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(mensaje(num, u));
      if (num) return enviada(num, url, u, r);
      sinRegistro(url, r && r.error === 'demasiados_envios');
    });
  }

  function noDisponible(r) {
    alerta({ icon: 'warning', title: 'Revisa tu carrito', text: r.error === 'sin_stock' ? (r.quedan > 0 ? 'De ' + r.equipo + ' solo quedan ' + r.quedan + '.' : r.equipo + ' se agotó.') : r.equipo + ' ya no está disponible.' })
      .then(function () { if (window.fjRefrescarCatalogo) window.fjRefrescarCatalogo().then(function () { location.reload(); }); });
  }
  /* el precio cambió mientras compraba: la tienda registra el precio de la hoja y el mensaje lo dice */
  function noDisponibleTotal(r, u) {
    var url = 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent('Hola FonoJex Pro, registré la proforma ' + r.num + ' por S/ ' + r.total + '. Quisiera confirmar mi compra.');
    try { localStorage.setItem(UK, JSON.stringify({ num: r.num, url: url, t: Date.now() })); } catch (e) {}
    vaciar();
    alerta({ icon: 'info', title: 'El precio se actualizó', showConfirmButton: false, showCloseButton: true,
      html: '<p>Registramos la proforma <b>' + esc(r.num) + '</b> con el precio vigente: <b>S/ ' + esc(r.total) + '</b>. Si estás de acuerdo, envíanos el mensaje.</p>' + enlaceWA(url) });
    if (window.fjRefrescarCatalogo) window.fjRefrescarCatalogo();
  }

  /* la tienda ya recibió la proforma (quedó en su hoja): se vacía el carrito */
  function enviada(num, url, u, r) {
    try { localStorage.removeItem(IK); } catch (e) {}
    try { localStorage.setItem(UK, JSON.stringify({ num: num, url: url, t: Date.now() })); } catch (e) {}
    vaciar();
    alerta({
      icon: 'success', title: '¡Proforma enviada!', showConfirmButton: false, showCloseButton: true,
      html: '<p>La proforma <b>' + esc(num) + '</b> ya fue registrada para la tienda' + (u.mail && r.correo ? ' y te enviamos ' + (r.pdf ? 'la proforma en PDF' : 'una copia') + ' a tu correo' : '') + '.</p>' +
        '<p>Para coordinar el pago y la entrega, envíanos el mensaje:</p>' + enlaceWA(url),
      didOpen: function (p) { $('.fj-wa', p).addEventListener('click', function () { setTimeout(function () { window.Swal.close(); }, 100); }); }
    });
  }

  /* no se pudo registrar: el carrito se conserva hasta que el cliente confirme que envió el mensaje */
  function sinRegistro(url, muchos) {
    var abrio = false;
    alerta({
      icon: 'warning', title: 'Envía tu proforma por WhatsApp', showConfirmButton: false, showCloseButton: true,
      html: '<p>' + (muchos ? 'Hiciste varios pedidos seguidos, así que este no se registró en línea.' : 'No pudimos registrarla en línea.') + ' Envíala directamente a la tienda.</p>' + enlaceWA(url),
      didOpen: function (p) { $('.fj-wa', p).addEventListener('click', function () { abrio = true; setTimeout(function () { window.Swal.close(); }, 100); }); }
    }).then(function () {
      if (!abrio) return;
      alerta({ icon: 'question', title: '¿Ya enviaste el mensaje?', text: 'Si lo enviaste, vaciaremos tu carrito.', showCancelButton: true, confirmButtonText: 'Sí, ya lo envié', cancelButtonText: 'Todavía no' })
        .then(function (x) {
          if (!x.isConfirmed) return;
          try { localStorage.setItem(UK, JSON.stringify({ num: '', url: url, t: Date.now() })); } catch (e) {}
          vaciar();
        });
    });
  }

  render();
})();
