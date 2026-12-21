# SPDX-License-Identifier: GPL-3.0-or-later
"""Refresh the static offline shell after changes to the site files."""
import hashlib
import json
from pathlib import Path

site = Path(__file__).resolve().parents[1] / 'site'
path = site / 'sw.js'
worker = path.read_text().split('\n',1)[1]
head, rest = worker.split(',pages=',1)
old, tail = rest.split(',library=',1)
pages = json.loads(old)
for js in [*sorted(site.glob('lab*.js')),site/'lab-sources.css',site/'thera-data.js',site/'licenses.html']:
    url = '/' + (js.stem if js.suffix=='.html' else js.name)
    if url not in pages:
        pages.insert(pages.index('/fzstd.js'),url)
# Keep map navigation and radar pins readable offline even without the full screenshots.
for pattern in ('*/cover-small.webp','*/radar*.webp','*/lower.webp'):
    for img in sorted(site.glob(pattern)):
        url='/'+img.relative_to(site).as_posix()
        if url not in pages:
            pages.append(url)
worker = head + ',pages=' + json.dumps(pages,separators=(',',':')) + ',library=' + tail
digest = hashlib.sha256(worker.encode())
for url in pages:
    name = url[1:] if '.' in url else (url[1:] or 'index')+'.html'
    digest.update((site/name).read_bytes())
path.write_text("const shell='throwline-web-ui-"+digest.hexdigest()[:18]+"';\n"+worker)
