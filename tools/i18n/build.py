#!/usr/bin/env python3
"""Keeps the site bilingual: Spanish at the root (default), English in en/.

For every page this script
  - adds the ES / EN switch to the top menu,
  - writes canonical, hreflang (es, en, x-default), description and Open Graph tags,
and for the pages written by hand in Spanish it also writes the English copy in en/,
translating each piece of text with tools/i18n/en/<page>.json (Spanish text -> English text).

Edit the Spanish page, add any new text to its JSON file, then run from the repo root:
    python3 tools/i18n/build.py
Text without a translation is reported and left in Spanish.
The job guide (both languages) is written by tools/empleo/pages.js; run that first.
Needs Python 3 with beautifulsoup4.
"""
import json, os, re, sys
from bs4 import BeautifulSoup, Comment, Doctype

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
SITE = 'https://shtephs.github.io/stephzavala/'

# Spanish file -> English file. 'translate' = the English page is built from the Spanish one here.
PAGES = [
    dict(es='index.html', en='index.html', translate=True,
         desc_es='Recursos de Stephanie Zavala, MVZ y MSc en Epidemiología: guías, plantillas y búsqueda de trabajo fuera de la clínica.',
         desc_en='Resources by Stephanie Zavala, veterinarian (MVZ) with an MSc in Epidemiology: guides, templates, and finding work beyond the clinic.'),
    dict(es='posgradosybecas.html', en='road-to-postgrad.html', translate=True,
         desc_es='Programas de maestría y doctorado en Latinoamérica y Europa para veterinarias, con las becas que los pagan, los documentos que piden y una línea de tiempo para aplicar.',
         desc_en='Master\'s and PhD programs in Latin America and Europe for veterinarians, with the scholarships that pay for them, the documents they ask for, and a timeline to apply.'),
    dict(es='plantillas-posgrado.html', en='application-kit.html', translate=True,
         desc_es='Plantillas gratuitas para aplicar a un posgrado: CV académico, carta de motivación, correo a un posible asesor, cartas de recomendación y guía de documentos. En español e inglés.',
         desc_en='Free templates to apply to grad school: academic CV, statement of purpose, email to a possible advisor, recommendation letters, and a documents guide. In English and Spanish.'),
    dict(es='privacidad.html', en='privacy.html', translate=True,
         desc_es='Aviso de privacidad: para qué pido tu correo y cómo pedir que lo borre.',
         desc_en='Privacy notice: why I ask for your email and how to ask me to delete it.'),
    dict(es='trabajo-fuera-de-la-clinica.html', en='jobs-beyond-the-clinic.html', translate=False),
]
LINKS = {p['es']: p['en'] for p in PAGES}
# Kit previews: show the English file on the English page
KIT = {'cv-academico': 'academic-cv', 'guia-escribir': 'writing-guide', 'carta-motivacion': 'statement-of-purpose',
       'correo-asesor': 'email-to-advisor', 'hoja-cartas': 'recommendation-letter-sheet',
       'documentos-generales': 'general-documents'}
# The English job guide uses English folder ids
ANCHORS = {'trabajo-fuera-de-la-clinica.html': {'palabras': 'search-terms', 'como': 'how-to-search', 'paises': 'by-country',
           'empresas': 'companies', 'organismos': 'organizations', 'telemedicina': 'telehealth', 'estafas': 'scams',
           'plantillas': 'templates'}}
LOCALE = {'es': ('es-MX', 'es_MX'), 'en': ('en-US', 'en_US')}
TEXT_ATTRS = ('alt', 'title', 'aria-label')
missing = []


def read(path):
    with open(path, encoding='utf-8') as f:
        return BeautifulSoup(f.read(), 'html.parser')


def write(path, soup):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    html = str(soup)
    if not html.lstrip().lower().startswith('<!doctype'):
        html = '<!DOCTYPE html>\n' + html
    with open(path, 'w', encoding='utf-8') as f:
        f.write(re.sub(r'^(<!DOCTYPE html>)\n+', r'\1\n', html))


def translate(soup, table, page):
    def tr(s):
        key = s.strip()
        if not key or not re.search(r'[A-Za-zÁÉÍÓÚáéíóúñÑ]', key):
            return s
        if key in table:
            return s.replace(key, table[key])
        missing.append((page, key))
        return s
    for t in soup.find_all(string=True):
        if isinstance(t, (Comment, Doctype)) or t.parent.name in ('style', 'script') or t.find_parent('li', class_='lang-switch'):
            continue
        new = tr(str(t))
        if new != str(t):
            t.replace_with(new)
    for tag in soup.find_all(True):
        if tag.find_parent('li', class_='lang-switch') or 'lang-switch' in (tag.get('class') or []):
            continue
        for a in TEXT_ATTRS:
            if tag.has_attr(a):
                tag[a] = tr(tag[a])


def relink_en(soup):
    """Point the English copy at ../assets and at the other English pages."""
    for tag in soup.find_all(['a', 'link', 'img', 'script']):
        for a in ('href', 'src'):
            v = tag.get(a)
            if not v or re.match(r'^(https?:|mailto:|#|\.\./|//)', v):
                continue
            page, _, frag = v.partition('#')
            if page in LINKS:
                frag = ANCHORS.get(page, {}).get(frag, frag)
                tag[a] = LINKS[page] + ('#' + frag if frag else '')
            elif page.startswith('assets/'):
                tag[a] = '../' + v
    # Kit: the preview image and its link show the English template
    for tag in soup.select('a.pdf-thumb, a.pdf-thumb img'):
        a = 'src' if tag.name == 'img' else 'href'
        m = re.match(r'^\.\./assets/kit/es/([a-z-]+)\.(\w+)$', tag.get(a, ''))
        if m and m.group(1) in KIT:
            tag[a] = '../assets/kit/en/%s.%s' % (KIT[m.group(1)], m.group(2))
    # Language of the Spanish download buttons
    for tag in soup.find_all('a', class_='btn'):
        if '/es/' in tag.get('href', '') and not tag.get('lang'):
            tag['lang'] = 'es'


def set_head(soup, lang, p):
    head = soup.head
    for sel in ['link[rel=canonical]', 'link[rel=alternate]', 'meta[property^="og:"]']:
        for t in head.select(sel):
            t.decompose()
    es_url = SITE + ('' if p['es'] == 'index.html' else p['es'])
    en_url = SITE + 'en/' + ('' if p['en'] == 'index.html' else p['en'])
    url = es_url if lang == 'es' else en_url
    desc = p.get('desc_' + lang)
    d = head.find('meta', attrs={'name': 'description'})
    if desc:
        if not d:
            d = soup.new_tag('meta', attrs={'name': 'description'})
            head.title.insert_after(d)
        d['content'] = desc
    desc = d['content'] if d else ''

    def add(tag):
        head.append(tag); head.append('\n')
    head.append('\n')
    add(soup.new_tag('link', rel='canonical', href=url))
    add(soup.new_tag('link', rel='alternate', hreflang='es', href=es_url))
    add(soup.new_tag('link', rel='alternate', hreflang='en', href=en_url))
    add(soup.new_tag('link', rel='alternate', hreflang='x-default', href=es_url))
    for prop, val in [('og:type', 'website'), ('og:site_name', 'Stephanie Zavala'), ('og:title', soup.title.string),
                      ('og:description', desc), ('og:url', url), ('og:locale', LOCALE[lang][1]),
                      ('og:locale:alternate', LOCALE['en' if lang == 'es' else 'es'][1]),
                      ('og:image', SITE + 'assets/img/portada-ventana.jpg')]:
        add(soup.new_tag('meta', attrs={'property': prop, 'content': val}))
    # drop blank lines left behind
    for t in list(head.children):
        if isinstance(t, str) and not t.strip() and isinstance(t.previous_sibling, str):
            t.extract()
    soup.html['lang'] = LOCALE[lang][0]


def tidy(soup):
    # links that open a new tab must not get access to this page
    for a in soup.select('a[target=_blank]'):
        rel = set(a.get('rel') or []) | {'noopener'}
        a['rel'] = sorted(rel)


def set_switch(soup, lang, p):
    ul = soup.select_one('nav.site-nav ul')
    for li in ul.select('li.lang-switch'):
        li.decompose()
    here = 'ES' if lang == 'es' else 'EN'
    li = soup.new_tag('li', attrs={'class': 'lang-switch'})
    for code, label, href, hl in [('ES', 'Español', ('../' if lang == 'en' else '') + p['es'], 'es-MX'),
                                  ('EN', 'English', ('en/' if lang == 'es' else '') + p['en'], 'en-US')]:
        if code == here:
            t = soup.new_tag('span', attrs={'aria-current': 'true', 'title': label})
        else:
            t = soup.new_tag('a', href=href, hreflang=hl[:2], lang=hl, title=label)
            t['aria-label'] = label
        t.string = code
        li.append(t)
    ul.append(li)
    ul.append('\n')


def main():
    for p in PAGES:
        es_path = os.path.join(ROOT, p['es'])
        en_path = os.path.join(ROOT, 'en', p['en'])
        es = read(es_path)
        set_head(es, 'es', p)
        set_switch(es, 'es', p)
        tidy(es)
        write(es_path, es)

        if p['translate']:
            en = read(es_path)
            with open(os.path.join(ROOT, 'tools', 'i18n', 'en', p['es'].replace('.html', '.json')), encoding='utf-8') as f:
                table = json.load(f)
            translate(en, table, p['es'])
            relink_en(en)
        else:
            en = read(en_path)
        set_head(en, 'en', p)
        set_switch(en, 'en', p)
        tidy(en)
        write(en_path, en)
        print('ok', p['es'], '->', 'en/' + p['en'])
    if missing:
        if '--keep-missing' in sys.argv:  # record the leftovers as text that is the same in both languages
            for page in {m[0] for m in missing}:
                f = os.path.join(ROOT, 'tools', 'i18n', 'en', page.replace('.html', '.json'))
                table = json.load(open(f, encoding='utf-8'))
                table.update({k: k for pg, k in missing if pg == page})
                json.dump(table, open(f, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
            print('recorded %d as the same in English' % len(missing)); return
        print('\nNo English yet for %d piece(s) of text (left in Spanish):' % len(missing), file=sys.stderr)
        for page, key in missing:
            print('  %s: %s' % (page, key[:90]), file=sys.stderr)


if __name__ == '__main__':
    main()
