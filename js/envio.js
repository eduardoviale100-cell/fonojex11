/* FonoJex Pro · envio.js — envía formularios al Google Apps Script (guarda en Sheets y manda correos).
   Si FJ.scriptUrl está vacío, no hace nada y los formularios funcionan como antes. */
window.fjEnviar = function (payload) {
  var url = (window.FJ || {}).scriptUrl;
  if (!url) return Promise.resolve(null);
  var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  var t = setTimeout(function () { if (ctrl) ctrl.abort(); }, 45000);
  /* text/plain evita el "preflight" CORS, que Apps Script no admite */
  return fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload), signal: ctrl ? ctrl.signal : undefined })
    .then(function (r) {
      return r.text().then(function (x) {
        try { return JSON.parse(x); }
        catch (e) { console.warn('FonoJex: el Script no respondió JSON (HTTP ' + r.status + ')'); return { ok: false, error: 'respuesta' }; }
      });
    })
    .then(function (j) { clearTimeout(t); return j; })
    .catch(function (err) {
      clearTimeout(t);
      console.warn('FonoJex: fallo de envío', err);
      return { ok: false, error: err && err.name === 'AbortError' ? 'tiempo' : 'red' };
    });
};

/* Validaciones mientras se escribe (sirven para todos los formularios, también los que se crean después) */
document.addEventListener('input', function (e) {
  var t = e.target, v, n;
  if (!t || !t.name || t.type === 'checkbox' || t.type === 'radio') return;
  if (t.tagName === 'SELECT' && t.name === 'tdoc') {
    var doc = t.form && t.form.elements.doc;
    if (doc) { doc.inputMode = /DNI|RUC/.test(t.value) ? 'numeric' : 'text'; doc.value = ''; doc.maxLength = t.value === 'DNI' ? 8 : t.value === 'RUC' ? 11 : 12; doc.placeholder = t.value === 'DNI' ? '8 dígitos' : t.value === 'RUC' ? '11 dígitos' : ''; }
    return;
  }
  v = n = t.value;
  if (t.name === 'tel') { /* solo números, máximo 9; si pegan +51 se quita */
    n = v.replace(/\D/g, '').replace(/^(0051|51)/, '').slice(0, 9);
    t.inputMode = 'numeric';
  } else if (t.name === 'nombre') {
    n = v.replace(/[0-9_@#$%^&*()+=\[\]{}|\\<>\/?!¡¿:;",~`]/g, '');
  } else if (t.name === 'mail') {
    if (/\s/.test(v)) n = v.replace(/\s/g, '');
  } else if (t.name === 'doc') {
    var tipo = t.form && t.form.elements.tdoc ? t.form.elements.tdoc.value : 'DNI';
    n = tipo === 'DNI' ? v.replace(/\D/g, '').slice(0, 8) : tipo === 'RUC' ? v.replace(/\D/g, '').slice(0, 11) : v.replace(/[^0-9a-z]/gi, '').slice(0, 12);
  } else if (t.name === 'monto') {
    n = v.replace(',', '.').replace(/[^\d.]/g, '').replace(/(\..*)\./g, '$1').slice(0, 9);
  }
  if (n !== v) t.value = n;
});
