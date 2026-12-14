// Email gate. Guide pages (<body data-gate="page">) show the first folders as a preview and ask for an email for the rest,
// and every template download asks for one too. Every email goes to Steph's Brevo list "Descargas".
// The window says that continuing means agreeing to her emails. After one email, this browser remembers the visitor
// and nothing is asked again. If Brevo fails, the visitor still gets in.
(function () {
  // Brevo sign-up form address: Brevo > Marketing > Forms > the form > Share > HTML code, the action="..." of the <form>.
  // While FORM_ALL is empty, the site works with no email step.
  var FORM_ALL = 'https://bc8c9810.sibforms.com/serve/MUIFAI9dtv4figKoxswvzM72kZgWDSWYulGSsRIIGoe9yNwFIb5ixTf_hisPACWP7iA6PWSkD0-p2qT4DoOpLLRsMv4VDcmtc2EPVXBdoU0GmmUmwpwIxwQOKBysa_4cquPxEuFQm3h0-Qtn9tbJqXBcWuYXgFp6tqhUqZxksO1jt7Wgtw72KiHgT3bIKsMiAIvgqjeOtgponzWk-g==';
  var KEY = 'sz-email-ok';
  var root = document.documentElement;
  window.szGate = true;

  var preview = /[?&]descarga=prueba\b/.test(location.search);
  if (!FORM_ALL && !preview) { root.classList.remove('gated'); return; }

  var en = (root.lang || '').slice(0, 2) === 'en';
  var T = en ? {
    title: 'Before you download', lead: 'Type your email to download the template.',
    pageTitle: 'Read the full guide', pageLead: 'Type your email to see the rest of this page. You only do this once.',
    email: 'Your email',
    consent: 'By continuing, you agree to receive emails from Stephanie Zavala with new resources and news. You can unsubscribe at any time.',
    privacy: 'Privacy notice', privacyHref: 'privacy.html',
    go: 'Download', pageGo: 'See the guide', cancel: 'Cancel',
    badEmail: 'Type a valid email.', sending: 'Sending…'
  } : {
    title: 'Antes de descargar', lead: 'Escribe tu correo para descargar la plantilla.',
    pageTitle: 'Lee la guía completa', pageLead: 'Escribe tu correo para ver el resto de esta página. Solo lo haces una vez.',
    email: 'Tu correo',
    consent: 'Al continuar aceptas recibir correos de Stephanie Zavala con recursos nuevos y novedades. Puedes darte de baja cuando quieras.',
    privacy: 'Aviso de privacidad', privacyHref: 'privacidad.html',
    go: 'Descargar', pageGo: 'Ver la guía', cancel: 'Cancelar',
    badEmail: 'Escribe un correo válido.', sending: 'Enviando…'
  };

  function remembered() {
    try { return !preview && localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function remember() {
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
  }

  var FORM_HTML =
    '<form class="gate-form" novalidate>' +
    '<h2></h2><p class="gate-lead"></p>' +
    '<label class="gate-label"></label>' +
    '<input name="EMAIL" type="email" autocomplete="email" required>' +
    '<p class="gate-check"></p>' +
    '<p class="gate-privacy"><a target="_blank" rel="noopener"></a></p>' +
    '<p class="gate-error" role="alert" aria-live="polite"></p>' +
    '<p class="actions"><button class="btn" type="submit"></button><button class="btn ghost" type="button" value="cancel"></button></p>' +
    '</form>';

  // Builds one email box inside el. page = the box under the guide preview; otherwise the download window.
  function box(el, page, id) {
    el.innerHTML = FORM_HTML;
    var f = el.querySelector('form');
    f.querySelector('h2').id = id + '-title';
    f.querySelector('h2').textContent = page ? T.pageTitle : T.title;
    f.querySelector('.gate-lead').textContent = page ? T.pageLead : T.lead;
    f.querySelector('.gate-label').textContent = T.email;
    f.querySelector('.gate-label').setAttribute('for', id + '-email');
    f.querySelector('input').id = id + '-email';
    f.querySelector('.gate-check').textContent = T.consent;
    var a = f.querySelector('.gate-privacy a');
    a.textContent = T.privacy;
    a.href = T.privacyHref;
    f.querySelector('button[type=submit]').textContent = page ? T.pageGo : T.go;
    var c = f.querySelector('button[value=cancel]');
    if (page) c.remove(); else { c.textContent = T.cancel; c.addEventListener('click', function () { dlg.close(); }); }
    el.setAttribute('aria-labelledby', id + '-title');
    f.addEventListener('submit', function (e) { submit(e, f, page); });
    return f;
  }

  var dlg = document.createElement('dialog');
  dlg.className = 'gate';
  var dform = box(dlg, false, 'gate');
  document.body.appendChild(dlg);
  var pending = null;   // the download link that opened the window

  function download(a) {
    var x = document.createElement('a');
    x.href = a.href;
    x.setAttribute('download', a.getAttribute('download') || '');
    x.setAttribute('data-gate-ok', '');
    document.body.appendChild(x);
    x.click();
    x.remove();
  }

  // Guide pages: the first folder stays open as a preview; the rest waits behind the email box.
  var main = document.getElementById('contenido');
  var inline = null;
  if (document.body.getAttribute('data-gate') === 'page' && main && !remembered()) {
    root.classList.add('gated');
    var drawers = main.querySelectorAll(':scope > details.drawer');
    if (drawers[0]) drawers[0].open = true;
    inline = document.createElement('section');
    inline.className = 'gate gate-inline';
    box(inline, true, 'gate-page');
    var after = drawers[1] || drawers[0];
    if (after) after.after(inline); else main.appendChild(inline);
  } else {
    root.classList.remove('gated');
  }

  function unlock() {
    root.classList.remove('gated');
    if (inline) { inline.remove(); inline = null; }
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[download]');
    if (!a || a.hasAttribute('data-gate-ok') || remembered()) return;
    e.preventDefault();
    pending = a;
    dform.querySelector('.gate-error').textContent = '';
    var go = dform.querySelector('button[type=submit]');
    go.disabled = false; go.textContent = T.go;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    dform.querySelector('input').focus();
  });

  function submit(e, f, page) {
    e.preventDefault();
    var email = f.querySelector('input'), err = f.querySelector('.gate-error'), go = f.querySelector('button[type=submit]');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.value.trim())) { err.textContent = T.badEmail; email.focus(); return; }
    err.textContent = '';
    go.disabled = true;
    go.textContent = T.sending;
    var data = new FormData();
    data.append('EMAIL', email.value.trim());
    data.append('email_address_check', '');
    data.append('locale', en ? 'en' : 'es');
    var sent = preview ? Promise.resolve() : fetch(FORM_ALL, { method: 'POST', mode: 'no-cors', body: data });
    sent.then(remember, function () {}).then(function () {
      unlock();
      if (!page) {
        dlg.close();
        if (pending) download(pending);
        pending = null;
      }
    });
  }
})();
