// SPDX-License-Identifier: GPL-3.0-or-later
// Optional end-to-end test. Supply a guide with passing throws and its matching VPK parts.
const assert=require('node:assert/strict'),start=require('./context.cjs');
(async()=>{
 const [file,...maps]=process.argv.slice(2);
 if(!file||!maps.length)throw Error('Usage: node tests/sources.cjs guide.txt map.vpk [additional parts]');
 const {p,errors,web,base,close}=await start();
 const q=s=>p.locator(s).first(),click=s=>q(s).click(),ready=()=>p.waitForFunction(()=>!working&&!!last);
 const shot=name=>p.screenshot({path:__dirname+'/sources-'+name+'.png'});
 const rendered=async(sel='#detail')=>p.waitForFunction(sel=>Array.from(document.querySelectorAll(sel+' .localScene,'+sel+' img.scene')).some(el=>el.dataset.rendered==='yes'||el.naturalWidth>0),sel);
 const layout=async()=>{
   for(const width of [1480,1024,810,375,320]){
     await p.setViewportSize({width,height:900});
     const diff=await p.evaluate(()=>[document.body.scrollWidth-innerWidth,...Array.from(document.querySelectorAll('dialog[open],.sourceRow,.bar,.titleRow,.tools,.sourceActions')).map(n=>n.scrollWidth-n.clientWidth)]);
     if(Math.max(...diff)>3)console.log('layout overflow',width,diff);
     if(width===375)await shot('phone-'+await p.evaluate(()=>document.querySelector('.sourcePanel')?'import':document.querySelector('#sourceManager')?'viewer':'lab'));
   }
   await p.setViewportSize({width:1480,height:910});
 };
 p.setDefaultTimeout(35000);
 try{
   await p.goto(base+'lab');await ready();await click('#workshop');
   await q('#autoFiles').setInputFiles([file,...maps]);await click('#runAuto');
   await q('#reportDialog[open]').waitFor();console.log(await q('#testTotals').innerText());
   await click('#addBatch');await layout();
   assert.equal(await q('.sourcePanel select').inputValue(),'lab');
   assert.ok(await q('.sourcePrimary').isDisabled());
   await click('.sourceClose');
   assert.equal(await p.evaluate(async()=>(await LocalSources.list()).length),0);
   await click('#addBatch');await q('.sourcePanel select').selectOption('separate');await shot('placement');
   await click('.sourcePanel button.sourcePrimary');
   await q('.sourcePanel a.sourcePrimary').waitFor();
   const [g]=await p.evaluate(()=>LocalSources.list());assert.ok(g.enabled&&g.rows.length);
   await click('.sourcePanel a.sourcePrimary');
   await p.waitForFunction(()=>typeof active!=='undefined'&&!!active?.local);await rendered();await shot('separate');
   const state=()=>p.evaluate(()=>[map,active?.id,M().items.length,M().custom,!!active?.local,active?.local?.base]);
   const [custom,id,count,own,local,built]=await state();
   assert.ok(own&&local&&custom.startsWith('custom-'));assert.equal(count,g.rows.length);
   await layout();
   if(await q('#detail [data-do=lab]').count()){
     await click('#detail [data-do=lab]');await q('#detail canvas[data-rendered=yes]').waitFor();
     await shot('collision-view');
   }
   await click('#detail [data-do=save]');
   for(const view of ['feet','spot','aim']){
     await click('#detail [data-do='+view+']');await rendered();await shot(view);
   }
   await click('#detail [data-factor="4"]');await rendered();
   await click('#detail [data-do=full]');await rendered('#overlay');await p.keyboard.press('Escape');
   await p.reload();await p.waitForFunction(k=>typeof active!=='undefined'&&active?.id===k,id);await rendered();assert.equal((await state())[1],id);
   if(built){
     const n=await p.evaluate(k=>maps[k].items.length,built);
     await click('#sourceManager');await q('.sourcePanel select').selectOption('merge');
     await p.waitForFunction(k=>map===k,built);await click('.sourceClose');
     assert.equal((await state())[2],count+n);
     assert.equal((await state())[1],id);
     await rendered(); await shot('merged');
     await q('#query').fill('imported');await p.waitForFunction(k=>rows.length===k,count);
     await click('#detail .dualOpen');await click('.dualResults [data-lineup]:not([data-lineup^=local-])');
     await rendered('.dualGrid');await shot('dual');await p.keyboard.press('Escape');
     await click('#sourceManager');await q('.sourcePanel select').selectOption('separate');
     await p.waitForFunction(k=>map===k,custom);await click('.sourceClose');
     assert.equal(await p.evaluate(k=>catalog[k].items.length,built),n);
   }else{
     await rendered('#world');
     await click('#sourceManager');assert.equal(await p.locator('.sourcePanel select option').count(),1);await click('.sourceClose');
   }
   await click('#sourceManager');await click('.sourceRow button[aria-pressed=true]');
   await p.waitForFunction(k=>!byID.has(k),id);
   assert.equal(await q('#savedCount').innerText(),'0');
   await click('.sourceRow button[aria-pressed=false]');await p.waitForFunction(k=>byID.has(k),id);
   assert.equal(await q('#savedCount').innerText(),'1');
   await click('.sourceRow button:last-child');await p.waitForFunction(k=>typeof active!=='undefined'&&active?.id===k,id);await rendered();assert.equal((await state())[1],id);
   await click('#sourceManager');await click('.sourceRemove');await click('.sourceRemove');
   await p.waitForFunction(k=>!byID.has(k),id);
   assert.equal(await p.evaluate(async()=>(await LocalSources.list()).length),0);
   assert.equal(await p.evaluate(k=>LocalSources.geometry(k),g.mesh),undefined);
   assert.equal(await p.evaluate(()=>Object.keys(catalog).length),22);
   assert.ok(web.every(([f])=>!f.includes('local-')&&!f.includes('custom-')));
   assert.deepEqual(errors,[]);
   console.log('Passed',count,'imports, default isolation, map list, views, reload, placement, favorites, hide/show, removal and cleanup');
 }catch(e){console.error('State',await p.evaluate(()=>[document.querySelector('.sourcePanel')?.innerText.slice(-280),document.title]));await shot('error');throw e}
 finally{await close()}
})().catch(err=>{console.error(err.message.slice(0,600),err.stack.split('\n').slice(-2).join(' '));process.exitCode=1});
