// SPDX-License-Identifier: GPL-3.0-or-later
(()=>{
'use strict';
const maps={"ancient":{"parts":[{"url":"/offline/ancient.6041901a22da8b.bin","size":24070754,"sha":"6041901a22da8ba628bb669714141cdcd52f9b66d294720722b624b774238f56"},{"url":"/offline/ancient.0b751bbee21002.bin","size":9446616,"sha":"0b751bbee21002bf20a5d508ed4e6950a1d4604ec3c53c2a7233b201066c4b2b"}],"size":33517370,"label":"Ancient"},"mirage":{"parts":[{"url":"/offline/mirage.21a285c83665a9.bin","size":19256728,"sha":"21a285c83665a9be7b21970c392ba32c0e577c868532f915bbab469026dbfb48"}],"size":19256728,"label":"Mirage"},"train":{"parts":[{"url":"/offline/train.65bd4ac66d2b67.bin","size":9461216,"sha":"65bd4ac66d2b67b6b00f85853ff45446ea6745168567a724001d08106c348fdc"}],"size":9461216,"label":"Train"},"vertigo":{"parts":[{"url":"/offline/vertigo.2dadab872ff72f.bin","size":11215028,"sha":"2dadab872ff72fbff4dd8007aa0a9258ea6bc4a7a9c28ddeb18279eefdc64efc"}],"size":11215028,"label":"Vertigo"},"cache":{"parts":[{"url":"/offline/cache.e9aa0458c2f1b0.bin","size":14987600,"sha":"e9aa0458c2f1b0770072e2894cada56d77db96d7f54d8798df6452727a1f1221"}],"size":14987600,"label":"Cache"},"nuke":{"parts":[{"url":"/offline/nuke.425c3f2fbe65b7.bin","size":19198318,"sha":"425c3f2fbe65b77fb3e74de4eaa1f805b8c0a62acd7fbbf3e19d4416947ff162"}],"size":19198318,"label":"Nuke"},"dust2":{"parts":[{"url":"/offline/dust2.7a9dd7b8f0d73f.bin","size":14569620,"sha":"7a9dd7b8f0d73f838dc1659b473d826ca5fe41b9b9f340d765f29d55cd6fbb90"}],"size":14569620,"label":"Dust II"},"overpass":{"parts":[{"url":"/offline/overpass.1ece75bd67c6c6.bin","size":15747000,"sha":"1ece75bd67c6c67434cdff55f13a9985baa2440e3fd4f5362dc4951aaf1c1a11"}],"size":15747000,"label":"Overpass"},"anubis":{"parts":[{"url":"/offline/anubis.a802664667f027.bin","size":16157546,"sha":"a802664667f02707d0ba52a6baed14fc1984788732c7f3376e9af6e693a68cbf"}],"size":16157546,"label":"Anubis"},"inferno":{"parts":[{"url":"/offline/inferno.44a70f7684c385.bin","size":20598168,"sha":"44a70f7684c385f8b7c6774aaa5417674f2ea90b1ffd151de7f45dcea07d70bb"}],"size":20598168,"label":"Inferno"},"cbble":{"parts":[{"url":"/offline/cbble.10680b96e13525.bin","size":1890164,"sha":"10680b96e1352522882c7ecce5410a37f5cf8b0cbb18cc5326738d36fa33b88d"}],"size":1890164,"label":"Cobblestone"},"italy":{"parts":[{"url":"/offline/italy.b1cb245183699d.bin","size":4575464,"sha":"b1cb245183699d5f5e0462810a899568588af06e10ba6a2eb454ada5d9fa5008"}],"size":4575464,"label":"Italy"},"office":{"parts":[{"url":"/offline/office.2eb8c0dc08eb0e.bin","size":1852150,"sha":"2eb8c0dc08eb0e26dc0bdba054427d6118d0e60c8d475eea74e48e853179740c"}],"size":1852150,"label":"Office"},"poseidon":{"parts":[{"url":"/offline/poseidon.05c2217d116604.bin","size":973702,"sha":"05c2217d116604213cabcecfe636dd148d8528815225c5bcbd02a577c2ff4f03"}],"size":973702,"label":"Poseidon"},"eldorado":{"parts":[{"url":"/offline/eldorado.49ccbb223edd2f.bin","size":1685722,"sha":"49ccbb223edd2f75f6027fd1ab6149a7e6c6cc8349411fb77f6ff91ca83d2b97"}],"size":1685722,"label":"El Dorado"},"alpine":{"parts":[{"url":"/offline/alpine.840240278570f9.bin","size":1458124,"sha":"840240278570f951e1764a60aaa777e4d65264208e131c941b1b16ef3582cf5f"}],"size":1458124,"label":"Alpine"},"basalt":{"parts":[{"url":"/offline/basalt.a54ab0f7f87b20.bin","size":1852374,"sha":"a54ab0f7f87b205154550324396af3c4d9a6172291b8fb343826e61318942e41"}],"size":1852374,"label":"Basalt"},"fachwerk":{"parts":[{"url":"/offline/fachwerk.3c09fcbbe79499.bin","size":1725946,"sha":"3c09fcbbe79499d589cc8b645d43886100446e3c177080cbb2089a078be1cc24"}],"size":1725946,"label":"Fachwerk"},"grail":{"parts":[{"url":"/offline/grail.4da84aa7aad68a.bin","size":1294622,"sha":"4da84aa7aad68a0a0a3dadd05e7870fea0728ab1d1f2d852c885687ec2d88756"}],"size":1294622,"label":"Grail"},"warden":{"parts":[{"url":"/offline/warden.7bf37d56e510b7.bin","size":4797142,"sha":"7bf37d56e510b75e10c3f448ed1d503809c910396c807f6da7b6f53a7c8e3957"}],"size":4797142,"label":"Warden"},"palais":{"parts":[{"url":"/offline/palais.b81a6964fcae39.bin","size":2700996,"sha":"b81a6964fcae39146c1555af41c1d782b6a9f9c6cec68ae8d38d9cb72d03bd82"}],"size":2700996,"label":"Palais"},"thera":{"parts":[{"url":"/offline/thera.1f2a12549ad287.bin","size":5976068,"sha":"1f2a12549ad287b142989a448a3b455a5d21958d438dca29789ad8bafb462db2"}],"size":5976068,"label":"Thera"}},library='throwline-map-files-1';
const badge=document.querySelector('#localCache'),dialog=document.querySelector('#localDetails'),
 message=dialog.querySelector('p'),bar=dialog.querySelector('progress'),status=dialog.querySelector('output'),
 button=dialog.querySelector('#localToggle'),clear=dialog.querySelector('#localClear');
let paused=false,configured=false,running=false,controller,stored=0,done=new Set(),error='',busy='',unsupported=false;
try{paused=localStorage.getItem('throwline.cachePaused')==='1'}catch{}
const all=Object.keys(maps);
function foreground(){return !document.hidden&&document.hasFocus()}
function draw(){
 const n=done.size,complete=n===all.length;
 const detail=unsupported?'Online only':complete?'Offline ready':error?'Retry save':paused?'Paused':!navigator.onLine?'Offline':!configured?'Preparing':!foreground()?'Waiting':busy?'Saving '+maps[busy].label:'Saving';
 badge.dataset.state=complete?'ok':error?'error':'pending';
 badge.querySelector('span').textContent=complete?'Offline':unsupported?'Online':error?'Retry':paused?'Paused':n+'/'+all.length;
 badge.title='Local storage · '+detail+' · '+n+' of '+all.length+' maps';
 badge.setAttribute('aria-label',badge.title);
 status.textContent=detail+' · '+n+' / '+all.length+' maps';
 bar.value=n;
 message.textContent=unsupported?'This browser does not allow offline storage. The online viewer still works.':error||(
  complete?'The viewer, maps and standard views are saved in this browser. You can reopen this bookmark offline. HD and YouTube demos need a connection.':
  paused?'Automatic downloads are paused. Maps already saved remain available.':
  !navigator.onLine?'Reconnect to finish saving the library. Saved maps are still available.':
  'Throwline saves all '+all.length+' maps while this tab is in focus, including hidden maps. Image packs total about '+Math.round(Object.values(maps).reduce((sum,m)=>sum+m.size,0)/1048576)+' MiB.');
 button.textContent=error?'Retry':paused?'Resume saving':'Pause';
 button.hidden=complete||unsupported;
 clear.hidden=!stored; clear.disabled=running;
 for(const el of dialog.querySelectorAll('[data-pack]')){
  el.dataset.ready=String(done.has(el.dataset.pack));
  el.textContent=(done.has(el.dataset.pack)?'✓ ':busy===el.dataset.pack?'↓ ':'')+maps[el.dataset.pack].label;
 }
}
function preference(value){
 paused=value;
 try{localStorage.setItem('throwline.cachePaused',value?'1':'0')}catch{}
}
badge.onclick=()=>{draw();dialog.showModal()};
dialog.querySelector('#localClose').onclick=()=>dialog.close();
window.addEventListener('keydown',e=>{if(dialog.open)e.stopImmediatePropagation()},true);
dialog.querySelector('section').replaceChildren(...all.map(name=>{
 const el=document.createElement('span');el.dataset.pack=name;return el;
}));
async function sync(cache){
 const keys=new Set((await cache.keys()).map(req=>new URL(req.url).pathname));
 stored=keys.size;
 done=new Set(all.filter(m=>maps[m].parts.every(p=>keys.has(p.url))));
 draw();
}
async function download(){
 const cache=await caches.open(library);
 await sync(cache);
 const current=document.body.dataset.currentMap||document.querySelector('#map')?.value||document.querySelector('[data-map][aria-pressed=true]')?.dataset.map;
 for(const name of new Set([current==='theraguide'?'thera':current,...all])){
  if(!Object.hasOwn(maps,name)||done.has(name))continue;
  if(!foreground()||paused||!navigator.onLine)return;
  busy=name;draw();
  for(const {url,size,sha} of maps[name].parts){
   if(!foreground()||paused||!navigator.onLine)return;
   if(await cache.match(url))continue;
   controller=new AbortController();
   const response=await fetch(url,{signal:controller.signal,cache:'no-store',priority:'low'});
   if(!response.ok)throw Error('Request failed');
   const bytes=await response.arrayBuffer();
   const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
   if(size!==bytes.byteLength||Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')!==sha)throw Error('Incomplete file');
   await cache.put(url,new Response(bytes,{headers:{'Content-Type':'application/octet-stream'}}));
   stored++;draw();
  }
  done.add(name);controller=null;busy='';draw();
  try{localStorage.setItem('throwline.cacheProgress',name+'-'+Date.now())}catch{}
 }
 // Keep completed downloads across UI updates. Retire only obsolete map versions.
 const live=new Set(all.flatMap(name=>maps[name].parts.map(p=>p.url)));
 for(const key of await cache.keys())if(!live.has(new URL(key.url).pathname))await cache.delete(key);
}
async function run(){
 if(!configured||running||paused||unsupported||!foreground()||!navigator.onLine||done.size===all.length)return draw();
 running=true;error='';
 try{
  if(navigator.locks)await navigator.locks.request('throwline-library',download);
  else await download();
 }catch(e){
  if(e.name!=='AbortError')error=e.name==='QuotaExceededError'?'There is not enough browser storage. Free some space and retry.':'Could not save '+(maps[busy]?.label||'the library')+'. Retry when online. Finished maps are kept.';
 }finally{
  running=false;controller=null;busy='';draw();
  if(!error&&foreground()&&navigator.onLine&&!paused&&done.size<all.length)run();
 }
}
function resume(){
 if(!foreground()||!navigator.onLine){controller?.abort();draw();return}
 run();
}
button.onclick=()=>{
 if(!configured){location.reload();return}
 preference(!error&&!paused);error='';
 if(paused){controller?.abort();draw()}else run();
};
clear.onclick=async()=>{
 if(!confirm('Remove downloaded maps from this browser and pause future downloads? Your favorites will stay.'))return;
 preference(true);error='';
 const erase=async()=>{await caches.delete(library);done.clear();stored=0;try{localStorage.setItem('throwline.cacheEmptied',String(Date.now()))}catch{}draw()};
 if(navigator.locks)await navigator.locks.request('throwline-library',erase);else await erase();
};
window.addEventListener('storage',e=>{if(e.key==='throwline.cachePaused'){paused=e.newValue==='1';if(paused)controller?.abort();else run();draw()}});
window.addEventListener('storage',e=>{
 if(e.key==='throwline.cacheEmptied'){done.clear();stored=0;error='';draw()}
 if(configured&&e.key==='throwline.cacheProgress'&&!running)caches.open(library).then(sync).catch(()=>{})
});
for(const event of ['focus','blur','online','offline','pageshow'])window.addEventListener(event,resume);
document.addEventListener('visibilitychange',resume);
window.addEventListener('pagehide',()=>controller?.abort());
draw();
async function start(){
 if(!('serviceWorker' in navigator)||!window.caches||!crypto.subtle){unsupported=true;draw();return}
 try{
  const reg=await navigator.serviceWorker.register('/sw.js',{updateViaCache:'none'});
  if(!reg.active&&reg.installing)await new Promise((resolve,reject)=>{
   const sw=reg.installing;
   const check=()=>{if(sw.state==='activated')resolve();if(sw.state==='redundant')reject(Error('Failed install'))};
   sw.addEventListener('statechange',check);check()
  });
  await navigator.serviceWorker.ready;
  await sync(await caches.open(library));
  configured=true;run();
 }catch(e){if(e.name==='SecurityError')unsupported=true;else error='Offline storage could not start. Reopen this page while online to try again.';draw()}
}
if(document.readyState==='complete')start();else window.addEventListener('load',start,{once:true});
})();
