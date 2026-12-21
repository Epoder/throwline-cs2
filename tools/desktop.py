# SPDX-License-Identifier: GPL-3.0-or-later
"""Generate an additional file:// edition for ordinary desktop browsers."""
from pathlib import Path
import json,re,shutil
base=Path(__file__).resolve().parents[1]
src=base/'site'
dest=base/'desktop'
dest.mkdir(exist_ok=True)
data=json.loads((src/'data.js').read_text()[11:].strip().rstrip(';'))
for f in src.rglob('*'):
 if not f.is_file():continue
 rel=f.relative_to(src)
 if f.suffix=='.zip' and rel.as_posix()!='throwline-free.zip':continue
 if rel.parts[0]=='offline' or rel.suffix not in ('.html','.webp','.svg','.js','.css','.zip') or f.name in ['offline.js','offline.css','sw.js','404.html']:continue
 new=dest/rel
 new.parent.mkdir(exist_ok=True,parents=True)
 if f.suffix not in ('.js','.css','.html') or f.name=='licenses.html':
  shutil.copyfile(f,new)
  continue
 if f.name in ('quick-data.js','data.js'):
  shutil.copyfile(f,new)
  continue
 s=f.read_text()
 if f.suffix=='.html':
  s=re.sub('<button type="button" id="localCache".*?</button>','',s,flags=re.S)
  s=re.sub('<dialog id="localDetails".*?</dialog>','',s,flags=re.S)
  s=s.replace('<link rel="stylesheet" href="/offline.css"><script defer src="/offline.js"></script>','')
  s=s.replace('href="/thera/utility"','href="radar.html#'+data['theraguide']['items'][0]['id']+'"')
  s=s.replace('href="/"','href="index.html"')
  s=s.replace('href="/lab"','href="lab.html"')
  s=s.replace('href="/','href="').replace('src="/','src="')
 if f.name=='maps.js':
  s=s.replace("location.pathname+location.hash","location.pathname.split('/').pop()+location.hash")
  s=s.replace("'/thera'","'thera.html'").replace("'/radar#'","'radar.html#'").replace("'/#'","'index.html#'").replace("url(/'","url('")
 if f.name=='app.js':
  s=s.replace("highDetail&&navigator.onLine&&","highDetail&&")
  s=s.replace("High detail when online","Local high detail")
  s=s.replace('src="/thera/','src="thera/')
  s=s.replace('href="/quick#','href="quick.html#').replace("location.assign('/quick')","location.assign('quick.html')").replace("location.assign('/mini')","location.assign('mini.html')")
  s=s.replace("new URL('quick',","new URL('quick.html',").replace("?'spawns':'radar'","?'spawns.html':'radar.html'")
  s=s.replace("location.pathname + location.search","location.href.split('#')[0]")
 if f.name=='quick.js':s=s.replace("new URL('./',","new URL('index.html',")
 if f.name=='mini.js':s=s.replace("?'radar':'spawns'","?'radar.html':'spawns.html'")
 if f.name in ('app.js','quick.js','mini.js'):
  for route in ['mini','quick','spawns','radar']:s=s.replace("'"+route+"#","'"+route+".html#")
 if f.name=='thera.js':
  s=s.replace(r"/^\/(radar|spawns|quick|mini)?",r"/^(index|radar|spawns|quick|mini)\.html")
 if f.name=='thera.css':s=s.replace('url(/thera/','url(thera/')
 new.write_text(s)
assert all(d['native'] for d in data.values())
print('Local viewer',len(list(dest.rglob('*.webp'))),'images',sum(f.stat().st_size for f in dest.rglob('*') if f.is_file()),'bytes')
