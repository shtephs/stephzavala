// Builds trabajo-fuera-de-la-clinica.html (es) and en/jobs-beyond-the-clinic.html (en)
// from tools/empleo/content.js. Run from the repo root: node tools/empleo/pages.js
// The language switch, hreflang and canonical tags are added afterwards by tools/i18n/build.py.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../..');
const C = require('./content.js');
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (t) => esc(t).replace(/"/g, '&quot;');

const link = (l) => l.url
  ? `<a class="text-link" href="${attr(l.url)}" target="_blank" rel="noopener">${esc(l.label)} ↗</a>`
  : `<b>${esc(l.label)}</b>`;
const item = (l) => `<li>${link(l)}${l.note ? `<span class="note">${esc(l.note)}</span>` : ''}</li>`;
const list = (ls) => `<ul class="req-list link-list">${ls.map(item).join('')}</ul>`;
const drawer = (d, body) => `<details class="drawer" id="${d.id}"><summary><span class="t">${esc(d.t)}</span><span class="m">${esc(d.m)}</span><span aria-hidden="true" class="chev"></span></summary><div class="drawer-body">
${body}
</div></details>`;

function page(T) {
  const pre = T.dir === 'en' ? '../' : '';
  const P = T.dir === 'en'
    ? { becas: 'road-to-postgrad.html', kit: 'application-kit.html' }
    : { becas: 'posgradosybecas.html', kit: 'plantillas-posgrado.html' };
  const K = T.kitDrawer;

  const terms = drawer(T.terms, `<p class="drawer-intro">${esc(T.terms.intro)}</p>
<div class="req-grid">
${T.terms.groups.map((g) => `<div class="req-card"><div class="req-title">${esc(g.t)}</div><p class="req-desc">${esc(g.d)}</p>
<ul class="req-list terms" lang="es">${g.es.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
<span class="block-label terms-label">${esc(T.terms.enLabel)}</span>
<ul class="req-list terms" lang="en">${g.en.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`).join('\n')}
</div>`);

  const how = drawer(T.how, `<div class="req-grid">
${T.how.tips.map((t) => `<div class="req-card"><div class="req-title">${esc(t.t)}</div><p class="req-desc">${esc(t.p)}</p></div>`).join('\n')}
</div>
<span class="block-label">${esc(T.how.boolHead)}</span>
<p class="drawer-intro">${esc(T.how.boolNote)}</p>
<ul class="search-strings">${T.how.bool.map((s) => `<li><code>${esc(s)}</code></li>`).join('')}</ul>`);

  const countries = drawer(T.countries, `<p class="drawer-intro">${esc(T.countries.intro)}</p>
${T.countries.list.map((c) => `<details class="sub"><summary>${esc(c.name)}<span></span></summary>
<div class="req-grid three">${c.groups.map((g, i) => `<div class="req-card"><div class="req-title">${esc(T.countries.heads[i])}</div>${list(g)}</div>`).join('')}</div>
</details>`).join('\n')}`);

  const companies = drawer(T.companies, `<p class="drawer-intro">${esc(T.companies.intro)}</p>
${list(T.companies.list)}
<p class="drawer-note">${esc(T.companies.note)}</p>`);

  const orgs = drawer(T.orgs, `<p class="drawer-intro">${esc(T.orgs.intro)}</p>
${list(T.orgs.list)}`);

  const tele = drawer(T.tele, `<p class="drawer-intro">${esc(T.tele.intro)}</p>
<div class="req-grid">
<div class="req-card"><div class="req-title">${T.dir === 'es' ? 'En español' : 'In Spanish'}</div>${list(T.tele.es)}<p class="req-desc after">${esc(T.tele.esNote)}</p></div>
<div class="req-card"><div class="req-title">${esc(T.tele.enHead)}</div>${list(T.tele.en)}
<div class="req-title spaced">${esc(T.tele.freeHead)}</div>${list(T.tele.free)}</div>
</div>`);

  const scams = drawer(T.scams, `<div class="req-grid">
<div class="req-card"><div class="req-title">${esc(T.scams.intro)}</div><ul class="req-list">${T.scams.signs.map((s) => `<li>${esc(s)}</li>`).join('')}</ul></div>
<div class="req-card"><div class="req-title">${esc(T.scams.checkHead)}</div>${list(T.scams.check)}<p class="req-desc after">${esc(T.scams.tip)}</p></div>
</div>`);

  const es = C.es, en = C.en;
  const card = (key, ext) => {
    const a = es[key], b = en[key], x = T[key];
    const own = `${pre}assets/empleo/${T.dir}/${x.file}`;
    return `<div class="pdf-card"><a class="pdf-thumb" href="${own}.${ext}" download><img src="${own}.png" alt="${esc(K.preview)}: ${attr(x.title)}" loading="lazy" width="935" height="1210"></a><div class="pdf-info"><span class="block-label">${esc(x.label)}</span><h3>${esc(x.title)}</h3><p>${esc(x.card)}</p><span class="how-label">${esc(K.how)}</span><ul class="how">${x.howTo.map((h) => `<li>${esc(h)}</li>`).join('')}</ul><p class="actions"><a class="btn" href="${pre}assets/empleo/es/${a.file}.${ext}" download lang="es">${K.dl[0]}</a><a class="btn ghost" href="${pre}assets/empleo/en/${b.file}.${ext}" download lang="en">${K.dl[1]}</a></p></div></div>`;
  };
  const kit = drawer(K, [card('cv', 'docx'), card('linkedin', 'pdf'), card('tracker', 'xlsx')].join('\n'));

  return `<!DOCTYPE html>
<html lang="${T.lang}">
<head>
<meta charset="utf-8"/>
<meta content="width=device-width, initial-scale=1.0" name="viewport"/>
<title>${esc(T.title)} · Stephanie Zavala</title>
<meta name="description" content="${attr(T.lead)}">
<link href="${pre}assets/brand.css" rel="stylesheet"/>
<script type="application/ld+json">{"@context":"https://schema.org","@type":"WebPage","isAccessibleForFree":false,"hasPart":{"@type":"WebPageElement","isAccessibleForFree":false,"cssSelector":"#contenido"}}</script>
<script>try{if(localStorage.getItem("sz-email-ok")!=="1")document.documentElement.classList.add("gated")}catch(e){}setTimeout(function(){if(!window.szGate)document.documentElement.classList.remove("gated")},4000)</script>
</head>
<body data-gate="page">
<a class="skip" href="#contenido">${esc(T.skip)}</a>
<nav aria-label="Principal" class="site-nav">
<a class="mark" href="index.html">Stephanie Zavala</a>
<ul>
<li><a href="index.html">${esc(T.nav.home)}</a></li>
<li><a href="${P.becas}">${esc(T.nav.becas)}</a></li>
<li><a href="${P.kit}">${esc(T.nav.kit)}</a></li>
<li><a aria-current="page" href="${T.file}">${esc(T.nav.jobs)}</a></li>
</ul>
</nav>
<main class="page-body" id="contenido">
<header>
<h1>${esc(T.title)}</h1>
<p class="lead-p">${esc(T.lead)}</p>
</header>
<div class="drawer-tools"><span>${esc(T.tools[0])}</span><span><button data-drawers="open" type="button">${esc(T.tools[1])}</button>   <button data-drawers="close" type="button">${esc(T.tools[2])}</button></span></div>
${[terms, how, countries, companies, orgs, tele, scams, kit].join('\n')}
</main>
<footer class="site-footer">
<span>© 2026 Stephanie Zavala</span>
<span>${esc(T.footer)}</span>
<span><a href="${T.dir === 'en' ? 'privacy.html' : 'privacidad.html'}">${T.dir === 'en' ? 'Privacy notice' : 'Aviso de privacidad'}</a></span>
</footer>
<script src="${pre}assets/folders.js"></script>
<script src="${pre}assets/gate.js"></script>
</body>
</html>
`;
}

for (const lang of Object.keys(C)) {
  const T = C[lang];
  const out = T.dir === 'en' ? path.join('en', T.file) : T.file;
  fs.mkdirSync(path.join(root, path.dirname(out)), { recursive: true });
  fs.writeFileSync(path.join(root, out), page(T));
  console.log('wrote', out);
}
