"""Check the self-contained site, HD images and offline assets without going online."""
import hashlib
import json
from pathlib import Path

site = Path(__file__).resolve().parents[1] / 'site'
db = json.loads((site / 'data.js').read_text(encoding='utf-8')[11:].strip().rstrip(';'))
worker = (site / 'sw.js').read_text(encoding='utf-8')
packs = json.loads(worker.split('const maps=', 1)[1].split(',assets=')[0])
assets = json.loads(worker.split(',assets=', 1)[1].split(',shortcuts=')[0])
pages = json.loads(worker.split(',pages=', 1)[1].split(',library=')[0])
assert len(packs) == len(db)
for path in pages:
    name = path[1:] if '.' in path else (path[1:] or 'index') + '.html'
    assert (site / name).is_file(), name
count = 0
for key, data in db.items():
    for item in data['items']:
        count += 1
        for tag in ('', '-zoom', '-spot', '-feet'):
            rel = key + '/' + item['id'] + tag + '.webp'
            assert '/' + rel in assets, rel
            with (site / 'hd' / rel).open('rb') as image:
                assert image.read(12)[8:12] == b'WEBP', rel
        for step in item.get('nexts', []):
            for crop in [step['first'], step['second']]:
                assert '/' + crop[0] in assets, crop[0]
for key, data in packs.items():
    parts = []
    for part in data['parts']:
        block = (site / part['url'][1:]).read_bytes()
        assert len(block) == part['size'], part['url']
        assert hashlib.sha256(block).hexdigest() == part['sha'], part['url']
        parts.append(block)
    for url, (offset, size, index) in assets.items():
        group = url.split('/')[1]
        if ('thera' if group == 'theraguide' else group) == key:
            assert parts[index][offset:offset+size] == (site / url[1:]).read_bytes(), url
print(f'{len(db)} maps, {count} lineups, {4*count} HD views and {len(assets)} standard assets verified')
