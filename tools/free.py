# SPDX-License-Identifier: GPL-3.0-or-later
"""Build a source ZIP with a runnable, content-independent edition of Guide Lab."""
from html import escape
from pathlib import Path
import io
import re
import runpy
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
ZIP = SITE / 'throwline-free.zip'

# Keep the distribution independent of the local guide library, screenshots and game files.
# Only add reviewed source files here. Never package an entire working directory.
BASE = """
.gitattributes .gitignore LICENSE LICENSES/CC-BY-SA-4.0.txt LICENSING.md README.md CREDITS.md
third_party/fzstd/LICENSE third_party/fzstd/package.json third_party/fzstd/tsconfig.json
third_party/fzstd/tsconfig.esm.json third_party/fzstd/src/index.ts
third_party/fzstd/scripts/buildUMD.ts third_party/fzstd/scripts/rewriteBuilds.ts
tools/cache.py tools/desktop.py tools/verify.py tools/free.py tools/licenses.html
tools/autotest.cjs tools/pack.cjs tools/workshop.cjs
tests/free.cjs tests/lab.cjs tests/autotest.cjs tests/context.cjs tests/dual.cjs tests/guides.cjs
tests/navigation.cjs tests/offline.cjs tests/sources.cjs tests/state.cjs
""".split()
SOFTWARE = """
404.html _headers _redirects robots.txt mark.svg
app.js drawing.js index.html maps.css maps.js mini.css mini.html mini.js
offline.css offline.js quick.css quick.html quick.js radar.html spawns.html style.css
sw.js thera.css thera.html thera.js fzstd.js lab-auto.js lab-engine.js lab-map.js lab-pack.js
lab-render.js lab-sim.js lab-sources.css lab-sources.js lab-viewer.js lab-workshop.js
lab.css lab.html lab.js
""".split()
START = """<!doctype html>
<!-- SPDX-License-Identifier: GPL-3.0-or-later -->
<html lang="en"><head><meta charset="utf-8"><title>Throwline · Guide Lab</title>
<meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=site/standalone.html"></head>
<body><a href="site/standalone.html">Open Guide Lab</a></body></html>
"""
ABOUT = """Throwline free software package

Extract the complete folder and open index.html in your browser.
The practice courtyard, renderer, simulation and local file tools run without a game install.
You can also open site/standalone.html directly. No server is required.

The site directory includes editable source for the full viewer. Its catalog pages need
separate guide data and artwork. This package omits those inputs, offline image packs
and the controls that add throws to the full catalog. The README describes both editions.
The standalone edition can save passing guides in browser storage where supported.

Read LICENSING.md for the GPL, Creative Commons and MIT terms.
Read CREDITS.md for the separate rights in the full site's external materials.
"""


def read(name):
    file = ROOT / name
    if file.resolve() != file or not file.is_file():
        raise ValueError(f'Expected regular source file: {name}')
    return file.read_bytes()


def licenses(standalone):
    template = read('tools/licenses.html').decode()
    credits = read('CREDITS.md').decode()
    entries = re.findall(r'^([^|\n]+) \| \[([^\]]+)\]\((https://steamcommunity\.com/sharedfiles/filedetails/\?id=\d+)\) \| (.+)$',
                         credits, re.M)
    if len(entries) != 12:
        raise ValueError('Review the Workshop credit list')
    workshop = '\n'.join(f'<li><a href="{escape(url)}">{escape(name)}</a> · {escape(author)}</li>'
                         for name, title, url, author in entries)
    mit = '\n\n'.join(read('site/'+n).decode().split('*/',1)[0][2:].strip()
                      for n in ('fzstd.js','lab-map.js'))
    if standalone:
        link = '<a class="source" href="../LICENSING.md">Read the license guide in this folder</a>'
    else:
        link = '<a class="source" href="https://throwline-cs2.pages.dev/throwline-free.zip" download>Download the source and Guide Lab ↓</a>'
    return (template.replace('<!-- DOWNLOAD -->', link)
            .replace('{{GPL}}', escape(read('LICENSE').decode()))
            .replace('{{CC}}', escape(read('LICENSES/CC-BY-SA-4.0.txt').decode()))
            .replace('{{MIT}}', escape(mit)).replace('{{WORKSHOP}}', workshop)).encode()


def standalone():
    page = read('site/lab.html').decode()
    page = page.replace('<html lang="en">','<html lang="en" data-standalone>')
    page = page.replace('href="index.html" aria-label="Back to Throwline"',
                        'href="standalone.html" aria-label="Restart Guide Lab"')
    page = page.replace('<a class="back" href="index.html">← Back to lineups</a>',
                        '<a class="back" href="licenses.html" target="_blank" rel="noopener noreferrer">Free software</a>')
    page = page.replace('Licenses and source','Licenses')
    if 'data-standalone' not in page or 'href="index.html"' in page:
        raise ValueError('Review standalone navigation')
    return page.encode()


def build():
    files = {name:read(name) for name in BASE + ['site/'+f for f in SOFTWARE]}
    files.update({'index.html':START.encode(), 'START.txt':ABOUT.encode(),
                  'site/standalone.html':standalone(), 'site/licenses.html':licenses(True)})
    buf = io.BytesIO()
    with zipfile.ZipFile(buf, 'w') as package:
        for name, data in sorted(files.items()):
            info = zipfile.ZipInfo(name)
            info.external_attr = 0o100644 << 16
            package.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)
    with zipfile.ZipFile(buf) as package:
        if package.testzip() is not None or len(package.namelist()) != len(files):
            raise ValueError('Bad source ZIP')
    return buf.getvalue()


if __name__ == '__main__':
    if (SITE/'data.js').exists():
        (SITE/'licenses.html').write_bytes(licenses(False))
        runpy.run_path(str(ROOT/'tools/cache.py'),run_name='__main__')
    ZIP.write_bytes(build())
    print('Free software package',ZIP.stat().st_size,'bytes')
