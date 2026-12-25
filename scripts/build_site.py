"""Build the Pages directory from an explicit project registry. Standard library only."""
from pathlib import Path
from shared_experience import embed_experience
from html import escape
import json
import re
import shutil

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / 'site'
OUT = ROOT / '_site'
projects = json.loads((SITE / 'projects.json').read_text(encoding='utf-8'))
slugs = set()
topics = []
cards = []
models = []
exhibits = [
    '<button type="button" data-exhibit="knot" data-name="环面结" data-en="TORUS KNOT" '
    'aria-label="展示环面结" aria-current="true" title="环面结"><span></span></button>'
]
OUT.mkdir(exist_ok=True)
for i, p in enumerate(projects, 1):
    slug = p['slug']
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', slug) or slug in slugs or slug == 'knot':
        raise ValueError(f'Invalid, reserved or duplicate project slug: {slug}')
    slugs.add(slug)
    source = ROOT / 'Projects' / slug / 'index.html'
    if not source.is_file():
        raise FileNotFoundError(source)
    (OUT / slug).mkdir(exist_ok=True)
    shutil.copyfile(source, OUT / slug / 'index.html')
    topic = p['topic']
    if topic not in topics:
        topics.append(topic)
    key = p['highlight']
    if not re.fullmatch(r'[a-zA-Z0-9-]+', key['anchor']):
        raise ValueError(f'Invalid deep link in {slug}')
    title, english = map(escape, p['title'].split(' · '))
    label = escape(key['label'])
    category = escape(p['category'].split(' / ')[0])
    search = escape(' '.join([p['title'], p['category'], topic, p['description'], p['english'],
                              p.get('keywords', ''), key['label'], p['metrics'], *p['tags']]))
    route = f'{slug}/index.html'
    # Each project supplies a miniature under its own slug. Keep the order
    # and links tied to the same registry as the project cards.
    exhibit = p['showcase']
    anchor = exhibit.get('anchor', key['anchor'])
    if not re.fullmatch(r'[a-zA-Z0-9-]+', anchor):
        raise ValueError(f'Invalid exhibit anchor in {slug}')
    name, en = escape(exhibit['name']), escape(exhibit['english'])
    if not name.strip() or not en.strip():
        raise ValueError(f'Missing exhibit title in {slug}')
    model = (SITE / 'exhibits' / (slug + '.js')).read_text(encoding='utf-8').strip()
    models.append(f'    "{slug}": {model}')
    exhibits.append(
        f'<button type="button" data-exhibit="{slug}" data-name="{name}" data-en="{en}" '
        f'data-lab-title="{title}" data-href="{route}#{anchor}" aria-label="展示{name}" '
        f'title="{name}"><span></span></button>'
    )
    cards.append(f'''<article class="project-card" data-topic="{escape(topic)}" data-search="{search}">
  <a class="project-art" href="{route}" tabindex="-1" aria-label="打开{title}">
    <img src="{escape(p['preview'])}" alt="{escape(p['previewAlt'])}" width="620" height="380" loading="lazy">
  </a>
  <div class="project-copy">
    <div class="project-index"><span>{i:02d} / {category}</span><span>{escape(p['tags'][0].split(' / ')[0])}</span></div>
    <h3><a href="{route}">{title}<span lang="en">{english}</span></a></h3>
    <p>{escape(p['description'])}</p>
    <p lang="en">{escape(p['english'])}</p>
    <div class="project-metrics">{escape(p['metrics'])}</div>
    <div class="project-links">
      <a href="{route}" class="catalog-button primary" aria-label="打开{title}">进入实验室 <span aria-hidden="true">→</span></a>
      <a href="{route}#{key['anchor']}" class="highlight">{label}</a>
      <a href="https://github.com/CZL-Homelab/Visualization-of-Science-and-Engineering/tree/main/Projects/{slug}" class="source-link" aria-label="{title}源码">源码 ↗</a>
    </div>
  </div>
</article>''')
filters = '\n'.join(
    f'<button type="button" data-topic="{escape(t)}" aria-pressed="false">{escape(t)}</button>'
    for t in topics
)
template = (SITE / 'index.template.html').read_text(encoding='utf-8')
parts = {
    'PROJECT_CARDS': '\n'.join(cards),
    'COUNT': str(len(projects)),
    'FILTERS': filters,
    'CATALOG_CSS': (SITE / 'catalog.css').read_text(encoding='utf-8'),
    'CATALOG_JS': (SITE / 'catalog.js').read_text(encoding='utf-8'),
    'EXHIBITS': '\n'.join(exhibits),
    'EXHIBIT_COUNT': f'{len(exhibits):02d}',
    'MODELS_JS': ',\n'.join(models),
    'MESH_JS': (SITE / 'exhibit-mesh.js').read_text(encoding='utf-8'),
    'SHOWCASE_JS': (SITE / 'showcase.js').read_text(encoding='utf-8'),
    'KNOT_JS': (SITE / 'knot.js').read_text(encoding='utf-8'),
}
page = re.sub(r'{{([A-Z_]+)}}', lambda m: parts[m[1]], template)
page = embed_experience(page, 'catalog')
with (OUT / 'index.html').open('w', encoding='utf-8', newline='\n') as f:
    f.write(page)
shutil.copytree(ROOT / 'assets', OUT / 'assets', dirs_exist_ok=True)
(OUT / '.nojekyll').touch()
print(f'Built project directory: {len(projects)} project(s), routes: /, ' + ', '.join(f'/{s}/' for s in sorted(slugs)))
