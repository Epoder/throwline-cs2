// SPDX-License-Identifier: GPL-3.0-or-later
// Real service worker, fresh profile. Serves only the static site over temporary loopback.
'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../site');
const types={'.html':'text/html','.js':'application/javascript','.css':'text/css','.svg':'image/svg+xml','.webp':'image/webp','.bin':'application/octet-stream'};
const policy=fs.readFileSync(root+'/_headers','utf8').match(/Content-Security-Policy: (.*)/)[1];
let parts=0,failSecond=true,missing=false;
const server=http.createServer((req,res)=>{
 let name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 if(!name.includes('.'))name+='.html';
 const file=path.resolve(root,name),type=types[path.extname(file)];
 if(!type||!file.startsWith(root+path.sep)||!fs.existsSync(file)||req.method!=='GET'){
  res.writeHead(404);res.end();return;
 }
 if((name.endsWith('.bin')&&++parts===2&&failSecond)||(missing&&name.endsWith('.webp'))){
  res.writeHead(503,{'Cache-Control':'no-store'});res.end();return;
 }
 res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store','Content-Security-Policy':policy,'Content-Length':fs.statSync(file).size});
 const stream=fs.createReadStream(file);res.on('close',()=>stream.destroy());stream.pipe(res);
});
(async()=>{
 await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
 const base='http://127.0.0.1:'+server.address().port+'/';
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,chromiumSandbox:true,headless:true,args:['--disable-dev-shm-usage','--disable-background-networking']});
 try{
  const c=await b.newContext(),p=await c.newPage(),errors=[];
  p.setDefaultTimeout(25000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('dialog',d=>d.accept());
  await p.goto(base+'spawns#be214275be');
  await p.waitForSelector('#localCache[data-state=error]');
  await p.click('#localCache');
  await p.waitForSelector('#localClear:enabled');
  assert.match(await p.locator('#localDetails output').innerText(),/0 \/ 22/);
  await p.click('#localClear');await p.waitForSelector('#localClear',{state:'hidden'});
  assert.equal(await p.evaluate(()=>localStorage.getItem('throwline.cachePaused')),'1');
  console.log('Interrupted first map can be cleared and paused');
  await p.goto(base+'quick#mirage-T-window');await p.evaluate(()=>window.finished);
  assert.equal(await p.locator('#board').getAttribute('data-key'),'mirage-T-window');
  missing=true;
  await p.evaluate(()=>{show(fromKey('train-T-gate'));return window.finished});
  assert.equal(await p.locator('#board').isVisible(),false);
  assert.equal(await p.locator('#download').isDisabled(),true);
  missing=false;
  await p.click('#retrySheet');await p.evaluate(()=>window.finished);
  assert.equal(await p.locator('#board').getAttribute('data-key'),'train-T-gate');
  assert.equal(await p.locator('#download').isDisabled(),false);
  missing=true;
  await p.goto(base+'mini#mirage/T/2/ce49ad02ba');
  await p.waitForSelector('#error button');
  missing=false;await p.click('#error button');await p.evaluate(()=>window.finished);
  assert.equal(await p.locator('#error').isVisible(),false);
  missing=true;
  await p.goto(base+'radar#ce49ad02ba');await p.waitForSelector('#detail .cameraRetry');
  missing=false;await p.click('#detail .cameraRetry');
  await p.waitForFunction(()=>document.querySelector('#detail img.scene')?.naturalWidth>0&&!document.querySelector('.noCamera'));
  console.log('Sheet, picker and Aim image failure and recovery passed');
  failSecond=false;
  await p.click('#localCache');await p.click('#localToggle');
  await p.waitForFunction(()=>['ok','error'].includes(document.querySelector('#localCache').dataset.state),null,{timeout:55000}).catch(()=>{});
  console.log('After resume',parts,await p.locator('#localDetails output').textContent(),await p.locator('#localDetails p').textContent());
  assert.equal(await p.locator('#localCache').getAttribute('data-state'),'ok');
  await p.click('#localClose');
  await c.setOffline(true);
  for(const name of ['radar#12b14cdadb','spawns#astwalk2','quick#mirage-T-window','mini#mirage/T/2/ce49ad02ba','lab','thera']){
   console.log('Loading',name);await p.goto(base+name);
   if(name.startsWith('radar')||name.startsWith('spawns')){
    const media=p.locator('#detail .viewer img,#detail .viewer .cardScene image').first();
    await media.waitFor();
    await media.evaluate(el=>{
     const image=new Image();image.src=el.getAttribute('src')||el.getAttribute('href');return image.decode();
    });
    if(name.startsWith('radar')){
     await p.click('#detail [data-do=aim]');
     await p.waitForFunction(()=>document.querySelector('#detail img.scene')?.naturalWidth>0);
    }
    assert.equal(await p.locator('#detail .cameraRetry').count(),0);
   }else if(name==='lab')await p.waitForFunction(()=>!working&&!!last);
   else if(name==='thera')await p.waitForSelector('#star');
   else{
    await p.evaluate(()=>window.finished);
    assert.equal(await p.locator('#error button,#retrySheet:visible').count(),0);
   }
  }
  await p.goto(base+'licenses.html');
  assert.equal(await p.locator('details').count(),4);
  assert.equal(await p.locator('li a[href*="steamcommunity"]').count(),12);
  assert.deepEqual(errors,[]);
  console.log('All 22 map downloads and offline reloads passed',parts,'part requests including interruption');
 }finally{await b.close()}
})().catch(err=>{console.error(err.stack?.slice(0,840));process.exitCode=1}).finally(()=>server.close());
