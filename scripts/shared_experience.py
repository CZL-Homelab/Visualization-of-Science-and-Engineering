"""Build the common navigation and inline the offline interface before first paint."""
import base64
from html import escape
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent.parent
EVENTS = {
    'catalog': '', 'motor-lab': '', 'stock-market-lab': 'sm:theme',
    'desalination-lab': 'dl:theme', 'fusion-lab': 'fl:theme', 'distillation-lab': 'distl:theme',
}
MODELS = {'motor-lab', 'desalination-lab', 'distillation-lab'}
WORKBENCH = {'stock-market-lab', 'desalination-lab', 'distillation-lab'}
LIGHT, DARK = '#f4f7f8', '#10151b'


def asset(name):
    return (ROOT / 'assets' / name).read_text(encoding='utf-8')


def three_for_browser(code: str) -> str:
    # The pinned r160.1 UUID helper obtains four 32-bit words from Math.random.
    # Preserve its UUID formatting and the vendor source, but draw those words
    # from browser Web Crypto in every standalone build, including file://.
    original = 'const ' + ','.join(f'{name}=4294967295*Math.random()|0' for name in 'teni') + ';'
    if code.count(original) != 1:
        raise ValueError('Three.js UUID implementation changed. Review the browser build adapter.')
    return code.replace(original, 'const [t,e,n,i]=globalThis.crypto.getRandomValues(new Int32Array(4));')


def inline_script(path: Path, attrs=''):
    """Keep the full license beside the library in standalone HTML downloads."""
    code = path.read_text(encoding='utf-8')
    if path.name == 'three.min.js':
        notice = path.with_name('THREE-LICENSE.txt').read_text(encoding='utf-8')
        code = '/*!\n' + notice.rstrip() + '\n*/\n' + three_for_browser(code)
    return f'<script{attrs}>\n' + code.replace('</script', '<\\/script') + '\n</script>'


def script(name, attrs=''):
    return inline_script(ROOT / 'assets' / name, attrs)


def header_markup(cn, en, links, icon, catalog=False):
    header = (ROOT / 'site/lab-header.html').read_text(encoding='utf-8')
    header = re.sub(r'^ *<!-- LAB_ONLY -->\n(.*?)^ *<!-- /LAB_ONLY -->\n',
                    '' if catalog else r'\1', header, flags=re.DOTALL | re.MULTILINE)
    return (header.replace('{{NAME}}', cn).replace('{{ENGLISH}}', en)
            .replace('{{NAV}}', links.strip()).replace('{{ICON}}', icon)
            .replace('{{SKIP_TARGET}}', '#projects' if catalog else '#lab')
            .replace('{{SKIP_TEXT}}', '跳到项目目录' if catalog else '跳到实验台'))


def lab_navigation(slug, links, icon):
    projects = json.loads((ROOT / 'site/projects.json').read_text(encoding='utf-8'))
    cards = []
    header = None
    for i, project in enumerate(projects, 1):
        key = project['slug']
        cn, en = map(escape, project['title'].split(' · '))
        current = key == slug
        if current:
            header = header_markup(cn, en, links, icon)
        href = './index.html' if current else f'../{escape(key)}/index.html'
        class_name = 'dir-card current' if current else 'dir-card'
        mark = ' aria-current="page"' if current else ''
        tag = '当前 / Current' if current else en
        cards.append(f'''<a class="{class_name}"{mark} href="{href}">
  <span class="dir-num">{i:02d}</span><span class="dir-tag">{tag}</span>
  <h3>{cn}</h3><p>{escape(project['summary'])}</p>
</a>''')
    if not header:
        raise ValueError(f'Unregistered lab: {slug}')
    directory = '''<section class="lab-directory" aria-labelledby="labDirectoryTitle">
  <div class="dir-head">
    <h2 id="labDirectoryTitle">换一个实验室</h2>
    <a class="dir-all" href="../index.html#projects">全部项目 / Lab Projects ↗</a>
  </div>
  <div class="dir-grid">''' + '\n'.join(cards) + '''</div>
</section>'''
    return header, directory


def embed_experience(html: str, slug: str) -> str:
    boot = script('theme.js', f' data-light="{LIGHT}" data-dark="{DARK}" data-event="{EVENTS[slug]}"')
    styles = asset('lab-shell.css')
    if slug in MODELS:
        styles += '\n' + asset('model-labels.css')
    if slug in WORKBENCH:
        styles += '\n' + asset('workbench.css')
    if slug in {'desalination-lab', 'distillation-lab'}:
        styles += '\n' + asset('model-view.css')
    if slug in {'stock-market-lab', 'desalination-lab'}:
        styles += '\n' + asset('quiz.css')
    replacements = {
        '<!-- THEME_BOOT -->': boot + '\n<style>\n' + styles + '\n</style>',
        '<!-- SHARED_EXPERIENCE -->': '<style>\n' + asset('entry.css') + '\n</style>\n'
                                     + script('entry.js', f' data-lab="{slug}"'),
    }
    if slug == 'catalog':
        links = '<a href="#projects">项目目录</a>\n    <a href="#contribute">参与贡献</a>'
        replacements['<!-- CATALOG_HEADER -->'] = header_markup(
            '科学与工程可视化', 'CZL-Homelab / Open Visual Lab', links, 'assets/icon.svg', catalog=True)
        replacements['<!-- LAB_CONTROLS -->'] = script('lab-shell.js', ' data-project="catalog"')
    else:
        icon = 'data:image/svg+xml;base64,' + base64.b64encode((ROOT / 'assets/icon.svg').read_bytes()).decode('ascii')
        nav = re.findall(r'<!-- LAB_NAV -->(.*?)<!-- /LAB_NAV -->', html, re.DOTALL)
        if len(nav) != 1:
            raise ValueError(f'{slug}: expected one LAB_NAV block')
        header, directory = lab_navigation(slug, nav[0], icon)
        controls = script('lab-shell.js', f' data-project="{slug}"')
        if slug in MODELS:
            controls += '\n' + script('model-labels.js')
        replacements.update({
            '<!-- SITE_ICON -->': f'<link rel="icon" type="image/svg+xml" href="{icon}">',
            '<!-- LAB_NAV -->' + nav[0] + '<!-- /LAB_NAV -->': header.rstrip(),
            '<!-- LAB_DIRECTORY -->': directory,
            '<!-- LAB_CONTROLS -->': controls,
        })
    for token, value in replacements.items():
        if html.count(token) != 1:
            raise ValueError(f'{slug}: expected exactly one {token}')
        html = html.replace(token, value)
    return html
