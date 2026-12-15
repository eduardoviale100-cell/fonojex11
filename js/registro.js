/* ==========================================================================
   FonoJex Pro · registro.js
   Formulario de registro reutilizable (compra, banda de suscripción, registro.html y "Avísame").
   Guarda en tu Google Sheet y envía el correo mediante FJ.scriptUrl (ver envio.js).
   ========================================================================== */
(function () {
  'use strict';
  var d = document, F = window.FJ || {}, PHONE = F.whatsapp || '51913291289', UK = 'fj_user';
  var INTERESES = ['Celulares nuevos', 'Accesorios', 'Soporte técnico', 'Promociones'];

  /* celular peruano: 9 dígitos que empiezan con 9; se guarda como 51XXXXXXXXX */
  function cel(v) {
    var s = String(v || '').replace(/\D/g, '');
    if (s.indexOf('0051') === 0) s = s.slice(2);
    if (s.length === 11 && s.slice(0, 2) === '51') s = s.slice(2);
    return /^9\d{8}$/.test(s) ? '51' + s : '';
  }
  function mailOk(m) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(m); }
  function usuario() { try { return JSON.parse(localStorage.getItem(UK) || 'null'); } catch (e) { return null; } }
  function guardar(u) { try { localStorage.setItem(UK, JSON.stringify(u)); } catch (e) {} }
  function olvidar() { try { localStorage.removeItem(UK); } catch (e) {} }
  function completo(u) { return !!(u && u.nombre && cel(u.tel) && mailOk(u.mail || '')); }
  function bonito(t) { return t && t.length === 11 ? '+51 ' + t.slice(2, 5) + ' ' + t.slice(5, 8) + ' ' + t.slice(8) : (t || ''); }
  function waLink(texto) { return 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(texto); }

  /*
   opciones:
     campos:      'completo' (nombre + celular + correo) | 'contacto' (nombre + celular o correo)
     consent:     'doble' (Términos obligatorio + notificaciones opcional) | 'unico' (una casilla: Términos + ofertas)
     canal:       true = deja elegir si prefiere avisos por WhatsApp, correo o ambos
     interes:     texto fijo (si se omite se muestra la lista de intereses)
     origen:      'web' | 'banda' | 'carrito' | 'avisame: modelo'
     boton:       texto del botón
     valores:     {nombre, tel, mail} para precargar
     gracias:     false = no mostrar la pantalla de gracias (lo maneja alOk)
     alOk(r, datos), alOmitir()
  */
  function crear(o) {
    o = o || {};
    var wrap = d.createElement('div'); wrap.className = 'rgf';
    var full = o.campos !== 'contacto', unico = o.consent === 'unico', v = o.valores || {};
    var sel = '';
    if (!o.interes) {
      sel = '<label class="w2">Me interesa<select name="interes">' + INTERESES.map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select></label>';
    }
    var terms = '<a href="politicas.html#terminos" target="_blank" rel="noopener">Términos y Condiciones</a>';
    wrap.innerHTML =
      '<div class="rgf-g">' +
      '<label>Nombre<input name="nombre" autocomplete="name" maxlength="80"></label>' +
      '<label class="w2">Correo electrónico (obligatorio)<input name="mail" type="email" required autocomplete="email" maxlength="120" placeholder="tucorreo@gmail.com"></label>' +
      '<label class="w2">' + (full ? 'Celular / WhatsApp' : 'Celular / WhatsApp (opcional)') + '<input name="tel" type="tel" inputmode="numeric" autocomplete="tel-national" placeholder="9XX XXX XXX"></label>' +
      sel +
      (o.canal ? '<label class="rgf-canal"' + (unico ? '' : ' hidden') + '>Deseo recibir los avisos por<select name="canal"><option>Ambos</option><option>WhatsApp</option><option>Correo</option></select></label>' : '') +
      '</div>' +
      '<label class="rgf-ck"><input type="checkbox" name="terminos"><span>' + (unico ? 'Acepto los ' + terms + ' y deseo recibir ofertas y novedades de FonoJex Pro.' : 'Acepto los ' + terms + '.') + '</span></label>' +
      (unico ? '' : '<label class="rgf-ck"><input type="checkbox" name="promos"><span>Deseo recibir notificaciones, ofertas y novedades.</span></label>') +
      '<input class="rgf-hp" name="web" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<p class="rgf-err" role="alert" hidden></p>' +
      '<button type="button" class="btn btn-p rgf-go">' + (o.boton || 'Registrarme') + '</button>' +
      (o.alOmitir ? '<button type="button" class="rgf-skip" hidden>Continuar de todos modos por WhatsApp</button>' : '');

    function q(n) { return wrap.querySelector('[name="' + n + '"]'); }
    function val(n) { var e = q(n); return e ? String(e.value || '').trim() : ''; }
    function chk(n) { var e = q(n); return !!(e && e.checked); }
    var er = wrap.querySelector('.rgf-err'), go = wrap.querySelector('.rgf-go'), skip = wrap.querySelector('.rgf-skip');
    if (v.nombre) q('nombre').value = v.nombre;
    if (v.tel) q('tel').value = String(v.tel).replace(/^51(\d{9})$/, '$1');
    if (v.mail) q('mail').value = v.mail;
    if (o.canal && !unico) q('promos').addEventListener('change', function () { wrap.querySelector('.rgf-canal').hidden = !this.checked; });
    function fail(t) { er.textContent = t; er.hidden = false; return false; }

    go.addEventListener('click', function () {
      er.hidden = true; if (skip) skip.hidden = true;
      var nombre = val('nombre'), tel = '', mail = '';
      if (nombre.length < 2) return fail('Escribe tu nombre.');
      mail = val('mail'); if (!mailOk(mail)) return fail('Escribe un correo electrónico válido.');
      if (full || val('tel')) { tel = cel(val('tel')); if (!tel) return fail('El celular debe tener 9 dígitos y empezar con 9.'); }
      if (!chk('terminos')) return fail('Debes aceptar los Términos y Condiciones para continuar.');
      if (!F.scriptUrl || !window.fjEnviar) return fail('El registro en línea aún no está activado. Escríbenos por WhatsApp.');
      var promos = unico ? true : chk('promos'), interes = o.interes || val('interes') || 'Promociones', canal = o.canal ? val('canal') : '';
      var lbl = go.textContent; go.disabled = true; go.textContent = 'Registrando…';
      window.fjEnviar({ form: 'cliente', nombre: nombre, tel: tel, mail: mail, interes: interes, canal: canal, origen: o.origen || 'web', terminos: true, promos: promos, web: val('web') })
        .then(function (r) {
          go.disabled = false; go.textContent = lbl;
          var datos = { nombre: nombre, tel: tel, mail: mail, interes: interes, promos: promos };
          if (r && r.ok) {
            var antes = usuario();
            guardar({ nombre: nombre, tel: tel || (antes && antes.mail === mail ? antes.tel : ''), mail: mail });
            if (o.gracias !== false) gracias(r, datos);
            if (o.alOk) o.alOk(r, datos);
            return;
          }
          var e = r && r.error;
          fail(e === 'celular_invalido' ? 'Revisa tu celular: 9 dígitos que empiecen con 9.' :
            e === 'correo_invalido' ? 'Revisa tu correo electrónico.' :
            e === 'demasiados_envios' ? 'Ya hiciste varios intentos con estos datos. Inténtalo más tarde.' :
            e === 'datos_incompletos' ? 'Faltan datos. Revisa el formulario.' :
            'No pudimos completar tu registro. Inténtalo otra vez. (código: ' + (e || 'sin_respuesta') + ')');
          if (skip && (!e || e === 'red' || e === 'servidor' || e === 'respuesta' || e === 'tiempo')) { skip.hidden = false; skip._datos = datos; }
        });
    });
    if (skip) skip.addEventListener('click', function () { o.alOmitir(skip._datos || {}); });

    function gracias(r, datos) {
      var msg = r.repetido ? 'Ya estabas registrado. Actualizamos tus preferencias.'
        : r.correo ? 'Te enviamos un correo a ' + datos.mail + '. Si no lo ves, revisa la carpeta de spam.'
        : datos.mail ? 'Tu registro quedó guardado.' : 'Tu registro quedó guardado. Te avisaremos por WhatsApp.';
      wrap.innerHTML = '<div class="rgf-ok"><img class="rgf-logo" src="img/logo.webp" alt="FonoJex Pro" width="76" height="76"><b>¡Listo, gracias por registrarte!</b><p></p>' +
        '<p class="rgf-wa-tx">Escríbenos primero por WhatsApp para que guardes nuestro número y te lleguen las ofertas.</p>' +
        '<a class="btn btn-p rgf-wa" target="_blank" rel="noopener">Escribir por WhatsApp</a></div>';
      wrap.querySelector('.rgf-ok p').textContent = msg;
      wrap.querySelector('.rgf-wa').href = waLink('Hola FonoJex Pro, me registré en la web para recibir ofertas de ' + datos.interes + '.');
    }
    return { el: wrap };
  }

  function montar(sel, o) { var c = d.querySelector(sel); if (c) c.appendChild(crear(o).el); }

  /* ---- "Avísame": para equipos por llegar. Marca la tarjeta con data-avisame y aparece el botón ---- */
  function avisame(modelo) {
    var dl = d.getElementById('rgAvisa');
    if (!dl) {
      dl = d.createElement('dialog'); dl.id = 'rgAvisa'; dl.setAttribute('closedby', 'any');
      dl.innerHTML = '<div class="cart-h"><h3>Avísame cuando llegue</h3><button type="button" class="cart-x" aria-label="Cerrar">×</button></div><div class="cart-b"><p class="rgf-p"></p><div class="rgf-m"></div></div>';
      d.body.appendChild(dl);
      dl.querySelector('.cart-x').onclick = function () { dl.close ? dl.close() : dl.removeAttribute('open'); };
    }
    dl.querySelector('.rgf-p').textContent = 'Déjanos tus datos y te avisamos apenas ingrese: ' + modelo + '.';
    var m = dl.querySelector('.rgf-m'); m.innerHTML = '';
    m.appendChild(crear({ campos: 'contacto', consent: 'unico', interes: 'Celulares nuevos', origen: ('avisame: ' + modelo).slice(0, 60), boton: 'Avisarme' }).el);
    if (dl.showModal) dl.showModal(); else dl.setAttribute('open', '');
  }
  [].slice.call(d.querySelectorAll('.card[data-avisame]')).forEach(function (c) {
    var o; try { o = JSON.parse(c.dataset.d); } catch (e) { return; }
    var buy = c.querySelector('.buy'); if (!buy || !o) return;
    var b = d.createElement('button'); b.type = 'button'; b.className = 'btn btn-o'; b.textContent = 'Avísame cuando llegue';
    b.addEventListener('click', function (e) { e.stopPropagation(); avisame(o.name); });
    buy.appendChild(b);
  });

  window.fjRegistro = { crear: crear, montar: montar, avisame: avisame, cel: cel, mailOk: mailOk, usuario: usuario, guardar: guardar, olvidar: olvidar, completo: completo, bonito: bonito };

  /* banda de suscripción antes del pie de página (index.html) */
  montar('#rgBand', { campos: 'contacto', consent: 'unico', origen: 'banda', boton: 'Registrar mi correo' });
})();
