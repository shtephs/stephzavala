// Email gate. Guide pages (<body data-gate="page">) ask for an email before showing their content,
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
    pageTitle: 'Read the full guide', pageLead: 'Type your email to see this page. You only do this once.',
    email: 'Your email',
    consent: 'By continuing, you agree to receive emails from Stephanie Zavala with new resources and news. You can unsubscribe at any time.',
    privacy: 'Privacy notice', privacyHref: 'privacy.html',
    go: 'Download', pageGo: 'See the guide', cancel: 'Cancel', home: 'Back to home',
    badEmail: 'Type a valid email.', sending: 'Sending…'
  } : {
    title: 'Antes de descargar', lead: 'Escribe tu correo para descargar la plantilla.',
    pageTitle: 'Lee la guía completa', pageLead: 'Escribe tu correo para ver esta página. Solo lo haces una vez.',
    email: 'Tu correo',
    consent: 'Al continuar aceptas recibir correos de Stephanie Zavala con recursos nuevos y novedades. Puedes darte de baja cuando quieras.',
    privacy: 'Aviso de privacidad', privacyHref: 'privacidad.html',
    go: 'Descargar', pageGo: 'Ver la guía', cancel: 'Cancelar', home: 'Volver al inicio',
    badEmail: 'Escribe un correo válido.', sending: 'Enviando…'
  };

  function remembered() {
    try { return !preview && localStorage.getItem(KEY) === '1'; } catch (e) { return false; }
  }
  function remember() {
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
  }

  var dlg = document.createElement('dialog');
  dlg.className = 'gate';
  dlg.setAttribute('aria-labelledby', 'gate-title');
  dlg.innerHTML =
    '<form class="gate-form" novalidate>' +
    '<h2 id="gate-title"></h2><p class="gate-lead"></p>' +
    '<label class="gate-label" for="gate-email"></label>' +
    '<input id="gate-email" name="EMAIL" type="email" autocomplete="email" required>' +
    '<p class="gate-check"></p>' +
    '<p class="gate-privacy"><a target="_blank" rel="noopener"></a></p>' +
    '<p class="gate-error" role="alert" aria-live="polite"></p>' +
    '<p class="actions"><button class="btn" type="submit"></button><button class="btn ghost" type="button" value="cancel"></button></p>' +
    '</form>';
  dlg.querySelector('.gate-label').textContent = T.email;
  dlg.querySelector('.gate-check').textContent = T.consent;
  var priv = dlg.querySelector('.gate-privacy a');
  priv.textContent = T.privacy;
  priv.href = T.privacyHref;
  document.body.appendChild(dlg);

  var form = dlg.querySelector('form');
  var email = form.querySelector('#gate-email');
  var err = form.querySelector('.gate-error');
  var go = form.querySelector('button[type=submit]');
  var cancel = form.querySelector('button[value=cancel]');
  var mode = null;      // 'page' or 'download'
  var pending = null;   // the download link that opened the window

  function open(m) {
    mode = m;
    var page = m === 'page';
    dlg.querySelector('h2').textContent = page ? T.pageTitle : T.title;
    dlg.querySelector('.gate-lead').textContent = page ? T.pageLead : T.lead;
    go.textContent = page ? T.pageGo : T.go;
    cancel.textContent = page ? T.home : T.cancel;
    go.disabled = false;
    err.textContent = '';
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    email.focus();
  }

  function download(a) {
    var x = document.createElement('a');
    x.href = a.href;
    x.setAttribute('download', a.getAttribute('download') || '');
    x.setAttribute('data-gate-ok', '');
    document.body.appendChild(x);
    x.click();
    x.remove();
  }

  // Guide pages: the window opens right away and cannot be dismissed without an email
  if (document.body.getAttribute('data-gate') === 'page' && !remembered()) {
    root.classList.add('gated');
    open('page');
  } else {
    root.classList.remove('gated');
  }

  dlg.addEventListener('cancel', function (e) { if (mode === 'page') e.preventDefault(); });

  cancel.addEventListener('click', function () {
    if (mode === 'page') { location.href = 'index.html'; return; }
    dlg.close();
  });

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[download]');
    if (!a || a.hasAttribute('data-gate-ok') || remembered()) return;
    e.preventDefault();
    pending = a;
    open('download');
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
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
      dlg.close();
      root.classList.remove('gated');
      if (mode === 'download' && pending) download(pending);
      pending = null;
    });
  });
})();
