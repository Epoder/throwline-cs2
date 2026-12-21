// SPDX-License-Identifier: GPL-3.0-or-later
// Run from the extracted free package, with no server or game files.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,chromiumSandbox:true,headless:true});
 try {
  const c=await b.newContext({offline:true}),p=await c.newPage(),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  c.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
  c.on('requestfailed',r=>errors.push('failed '+r.url()));
  const root=pathToFileURL(path.resolve(__dirname,'..')+'/');
  await p.goto(new URL('index.html',root).href);
  await p.waitForURL('**/site/standalone.html');
  await p.waitForFunction(()=>typeof last!=='undefined'&&!!last&&!working);
  await p.click('#all');
  await p.waitForFunction(()=>!working&&checks.length===3);
  assert.match(await p.locator('#summary').innerText(),/3 of 3 tested/);
  for(const name of ['aim','plan']){
   const colors=await p.locator('#'+name).evaluate(canvas=>{
    const px=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height);
    return new Set(new Uint32Array(px.data.buffer)).size;
   });
   assert.ok(colors>16,name+' canvas is empty');
  }
  await p.click('#workshop');
  assert.equal(await p.locator('#openPack').isVisible(),false);
  assert.ok(await p.locator('#pickFiles').isVisible());
  await p.keyboard.press('Escape');
  await p.goto(new URL('site/licenses.html',root).href);
  assert.equal(await p.locator('details').count(),4);
  assert.ok((await p.locator('body').textContent()).includes('GNU GENERAL PUBLIC LICENSE'));
  for(const width of [375,1280]){
   await p.setViewportSize({width,height:800});
   await p.locator('details').evaluateAll(ds=>ds.forEach(d=>d.open=true));
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  assert.deepEqual(errors,[]);
  console.log('Standalone Lab opened offline, rendered both cameras and tested 3 throws. All notices fit.');
 }finally{await b.close()}
})().catch(err=>{console.error(err.stack?.slice(0,640));process.exitCode=1});
