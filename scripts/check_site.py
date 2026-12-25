"""Check published routes, local assets and repository identity without third-party packages."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import subprocess
import sys
import json
import base64
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
subprocess.run([sys.executable, str(ROOT / 'scripts/build_site.py')], check=True)
OUT = ROOT / '_site'
projects = json.loads((ROOT / 'site/projects.json').read_text(encoding='utf-8'))
slugs = {project['slug'] for project in projects}
three_notices = {p.read_text(encoding='utf-8').strip()
                 for p in (ROOT / 'Projects').glob('*/vendor/THREE-LICENSE.txt')}
embedded_icon = 'data:image/svg+xml;base64,' + base64.b64encode((ROOT / 'assets/icon.svg').read_bytes()).decode('ascii')

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []
        self.directory = []
        self.ids = set()
        self.highlights = []
        self.previews = []
        self.projects = []
        self.exhibits = []
    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        classes = data.get('class', '').split()
        if 'id' in data:
            assert data['id'] not in self.ids, f"Duplicate ID: {data['id']}"
            self.ids.add(data['id'])
        if tag == 'a' and 'dir-card' in classes:
            self.directory.append(data)
        if tag == 'a' and 'highlight' in classes:
            self.highlights.append(data['href'])
        if tag == 'a' and 'project-art' in classes:
            self.projects.append(data['href'])
        if 'data-exhibit' in data:
            self.exhibits.append((data['data-exhibit'], data.get('data-href')))
            if 'data-href' in data:
                self.urls.append(data['data-href'])
        if tag == 'img':
            self.previews.append(data['src'])
        if tag in ('link', 'script', 'img'):
            uri = urlsplit(data.get('src') or data.get('href') or '')
            assert uri.scheme in ('', 'data') and not uri.netloc, data
        for key, value in attrs:
            if key in ('href', 'src') and value:
                self.urls.append(value)

for page in OUT.rglob('*.html'):
    text = page.read_text(encoding='utf-8')
    parser = Links()
    parser.feed(text)
    assert {'themeToggle', 'labNav'} <= parser.ids, page
    assert '<!-- LAB_' not in text and '<!-- CATALOG_' not in text, page
    for value in parser.urls:
        url = urlsplit(value)
        if not url.path and url.fragment:
            # Module shortcuts resolve via the shared hash router.
            assert url.fragment in parser.ids or any(
                p['slug'] == page.parent.name and p['highlight']['anchor'] == url.fragment
                for p in projects), (page, value)
        if url.scheme or url.netloc or not url.path:
            continue
        if url.path.startswith('/'):
            raise AssertionError(f'Root-relative URL breaks project Pages path: {value}')
        dest = (page.parent / unquote(url.path)).resolve()
        assert dest.is_relative_to(OUT.resolve()), value
        if dest.is_dir():
            dest /= 'index.html'
        assert dest.is_file(), (page, value)
    assert 'CZL-Homelab/Visualization-of-Science-and-Engineering' in text
    assert 'rel="icon"' in text
    assert '<!-- THEME_BOOT -->' not in text and '<!-- SHARED_EXPERIENCE -->' not in text, page
    assert 'CZLLabTheme' in text and 'czl-entry-replay' in text, page
    if page == OUT / 'index.html':
        assert {'projects', 'search', 'projectGrid', 'knotView'} <= parser.ids
        assert 'downloadPage' not in parser.ids
        assert parser.projects == [p['slug'] + '/index.html' for p in projects]
        assert parser.highlights == [p['slug'] + '/index.html#' + p['highlight']['anchor'] for p in projects]
        expected_exhibits = [('knot', None)]
        for project in projects:
            anchor = project['showcase'].get('anchor', project['highlight']['anchor'])
            expected_exhibits.append((project['slug'], project['slug'] + '/index.html#' + anchor))
            preview = project['preview']
            assert parser.previews.count(preview) == 1 and project['previewAlt'].strip(), preview
            if preview.endswith('.webp'):
                image = (OUT / preview).read_bytes()
                assert image[:4] == b'RIFF' and image[8:12] == b'WEBP', preview
        assert parser.exhibits == expected_exhibits, parser.exhibits
    if page.parent.name in slugs:
        assert {'downloadPage', 'lab', 'labDirectoryTitle'} <= parser.ids, page
        assert embedded_icon in text, f'{page}: embedded logo is stale'
        assert f'data-lab="{page.parent.name}"' in text, f'{page}: wrong entrance identity'
        if 'WebGLRenderer' in text:
            assert 'crypto.getRandomValues(' in text, f'{page}: missing browser UUID adapter'
            assert any(notice and notice in text for notice in three_notices), f'{page}: missing Three.js license'
        # Every lab must list every registered lab once and mark only itself.
        destinations = [(page.parent / unquote(urlsplit(a['href']).path)).resolve()
                        for a in parser.directory]
        expected = {(OUT / slug / 'index.html').resolve() for slug in slugs}
        assert len(destinations) == len(expected) and set(destinations) == expected, (page, destinations)
        current = [a for a in parser.directory if a.get('aria-current') == 'page']
        assert len(current) == 1, (page, current)
        assert (page.parent / current[0]['href']).resolve() == page.resolve(), page
for svg in (ROOT / 'assets').glob('*.svg'):
    ET.parse(svg)
assert 'http-equiv="refresh"' not in (OUT / 'index.html').read_text(encoding='utf-8')
print('PASS: published routes, relative assets, unique controls, catalog links, previews, favicon and lab directories.')
