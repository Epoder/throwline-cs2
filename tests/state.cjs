// SPDX-License-Identifier: GPL-3.0-or-later
// Check tab synchronization, keyboard navigation, camera recovery and release edits.
const assert=require('node:assert/strict'),start=require('./context.cjs');
(async()=>{
 const {p,c,base,close,errors}=await start();
 const failed=[];
 function check(ok,why){console.log(ok?'OK':'FAIL',why);if(!ok)failed.push(why)}
 const ready=async page=>page.waitForFunction(()=>typeof active!=='undefined'&&active?.id);
 try{
  await p.goto(base+'spawns#ce49ad02ba');await ready(p);
  const a=await c.newPage();await a.goto(base+'radar#12b14cdadb');await ready(a);
  await p.click('#detail [data-do=save]');
  const synced=async(page,count)=>page.waitForFunction(n=>document.querySelector('#savedCount').innerText===String(n),count,{timeout:1500}).then(()=>true,()=>false);
  check(await synced(a,1),'star propagates to a second tab');
  await a.click('#detail [data-do=save]');
  check(await synced(p,2),'second star does not overwrite the first');
  check(await p.evaluate(()=>pref('saved',[]).length===2),'both stars stored together');
  await a.close();await p.bringToFront();
  await p.reload();await ready(p);check(await synced(p,2),'both stars survive a reload');
  const label=await p.evaluate(()=>localInstructions({row:{customRelease:true,note:'Old release',move:'still'},how:'M2 · Throw'}));
  check(label.includes('Edited release · M2 · Throw')&&!label.includes('Old release'),'imported edits use the tested release');
  await p.evaluate(()=>localStorage.setItem('throwline.showMoreGuides','false'));
  await p.goto(base+'radar#'+await p.evaluate(()=>maps.italy.items[0].id));
  await p.reload();await ready(p);
  check(await p.locator('#maps [aria-pressed=true][data-map=italy]').count(),'direct link shows current secondary map');
  await p.goto(base+'quick#mirage-T-window');await p.evaluate(()=>window.finished);
  await p.locator('#map').focus();await p.keyboard.press('c');
  check(await p.evaluate(()=>selected.team==='T'),'map menu type-ahead does not switch sides');
  await p.goto(base+'quick#mirage-T-window');await p.evaluate(()=>window.finished);
  await p.evaluate(()=>{document.activeElement?.blur();focus=2;update()});
  const target=await p.evaluate(()=>selected.rows[focus]?.id);
  await p.keyboard.press('b');await p.waitForURL('**/mini#**');
  check(target&&await p.evaluate(()=>current.rows[index].id)===target,'B carries the focused throw into the picker');
  await p.goto(base+'lab');const idle=()=>p.waitForFunction(()=>typeof working!=='undefined'&&!working&&!!last);
  await idle();await p.locator('#pitch').fill('87');await p.click('#all');await idle();
  check(await p.evaluate(()=>current().pitch===87&&$('verdict').textContent!=='Unsaved edits'),'Test all simulates the entered release');
  await p.locator('#reset').click();await idle();
  await p.locator('#passes').click();await idle();await p.locator('#pitch').fill('87');await p.locator('#tune').evaluate(f=>f.requestSubmit());await idle();
  check(await p.locator('#detail').isVisible(),'a newly failed throw stays available to edit');
  await p.goto(base);await ready(p);
  await p.evaluate(()=>localStorage.setItem('throwline.saved','{}'));await p.reload();
  check(!!(await p.locator('#detail .viewer').count()),'unexpected old preference formats do not block startup');
  console.log('Page errors',errors.slice(0,5));assert.deepEqual(failed,[]);assert.deepEqual(errors,[]);
 }finally{await close()}
})().catch(err=>{console.error(err.stack?.slice(0,760));process.exitCode=1});
