// SPDX-License-Identifier: GPL-3.0-or-later
const a=require('node:assert/strict'),start=require('./context.cjs');
(async()=>{
 const {p,errors,base,close}=await start();
 const q=s=>p.locator(s).first(),click=async s=>q(s).click(),key=k=>p.keyboard.press(k);
 const shot=async n=>p.screenshot({path:__dirname+'/'+n+'.png'});
 const go=async id=>{await p.goto(base+'spawns#'+id);await p.waitForFunction(k=>active.id===k,id);await q('#detail .viewer').waitFor()};
 const btn=(i,sel)=>'[data-panel="'+i+'"] '+sel;
 const dual=async()=>{await click('.dualOpen');await q('.dualGrid').waitFor()};
 const badge=async label=>{
   const button=q('#detail .dualOpen');
   a.equal(await button.locator('.dualBadge').textContent(),label);
   a.equal(await button.evaluate(b=>b.classList.contains('hasPreset')),label!=="+ Custom");
   a.equal(await button.getAttribute('aria-keyshortcuts'),'D');
 };
 const exit=async()=>{await key('Escape');await p.locator('#modal').waitFor({state:'hidden'})};
 const hd=i=>q(btn(i,'img[data-detail=hd]')).waitFor();
 async function ready(){
    await p.locator('.dualMedia :is(image,img)').evaluateAll(els=>Promise.all(els.map(el=>{
      const img=new Image();img.src=el.getAttribute('src')||el.getAttribute('href');return img.decode()
    })));
 }
 try{
  await go('ce49ad02ba');
  await badge('3 presets');
  a.equal(await p.locator('a[href^="/archive"],#replayLink,#replayFallback').count(),0);
  await shot('main');
  await dual();await hd(0);await ready();await shot('mirage');
  await click(btn(0,'[data-factor="4"]'));await hd(0);
  a.equal(await p.evaluate(()=>dual.frames[1].mag),1);
  await click(btn(1,'[data-factor="2"]'));await ready();await shot('zoom');
  await click(btn(1,'button[data-do="full"]'));await q('[data-both]').waitFor();await click('[data-both]');
  a.deepEqual(await p.evaluate(()=>dual.frames.map(f=>f.mag)),[4,2]);
  await click('.dualChoices [data-combo*="02-top-connector"]');
  a.equal(await p.evaluate(()=>dual.frames[1].method),'W + jumpthrow');
  await exit();
  const records=await p.evaluate(()=>entries.flatMap(e=>e.nexts||[]));
  a.equal(records.length,17);
  for(const record of records){
    await go(record.firstId);
    await click('.comboList [data-combo="'+record.key+'"]');
    await ready();
    a.deepEqual(await p.evaluate(()=>[dual.frames[0].active.id,dual.frames[1].photo,dual.frames[1].method]),[record.firstId,record.second,record.method==='JT'?'Jumpthrow without W':'W + jumpthrow']);
    await exit()
  }
  console.log('All 17 sheet pairs, exact follow-up images and ordered throws OK');
  await go('74a76980a5');await badge('2 presets');await key('d');await click('.comboActions [data-combo*="03-mid-donut"]');
  await hd(0);await ready();await shot('ancient');
  a.ok(await q('.dualMedia .motionLayer').isVisible());
  await exit();
  for(const [id,pair] of [['bc7171c02c',['daa19e75cf','bc7171c02c']],['c44562bfc9',['2548d3994a','c44562bfc9']],['ef20b716e6',['ef20b716e6','ef20b716e6']]]){
    await go(id);await badge('1 preset');await dual();await hd(0);await hd(1);
    a.deepEqual(await p.evaluate(()=>dual.frames.map(f=>f.active.id)),pair);
    await shot(id);await exit();
  }
  console.log('Three other guided pairs OK');
  await go('12b14cdadb');await badge('+ Custom');await dual();await shot('picker');
  await p.locator('.dualPicker input').fill('Sandwich');await click('.dualResults button');await click(btn(0,'[data-do=aim]'));await hd(0);await hd(1);
  await q('.dualView .gateEnd').waitFor();await shot('train');
  await click(btn(0,'[data-factor="8"]'));await click(btn(1,'[data-do=feet]'));
  await q('.dualView .gateInset').waitFor();await hd(0);await hd(1);
  await click(btn(0,'.gateInset'));await q('.dualView .gateEnd').waitFor();
  await click('[data-swap]');a.equal(await p.evaluate(()=>dual.frames[1].active.id),'12b14cdadb');
  await click('[data-swap]');await exit();
  await p.reload();await badge('+ Custom');await dual();a.equal(await p.locator('.dualMedia').count(),2);await exit();
  await go('astwalk2');await key('d');await p.locator('.dualPicker input').fill('astralis');await click('[data-lineup="astwalk4"]');
  for(const i of [0,1]){await click(btn(i,'[data-do=aim]'));await click(btn(i,'[data-factor="8"]'));await hd(i);a.ok(await q(btn(i,'.walkTick')).isVisible())}
  await shot('walk');
  console.log('Manual pairs, swap, memory, movement guide, native 8x and HD OK');
  await exit();
  await go('f15ffde953');await badge('1 preset');await dual();
  a.equal(await p.evaluate(()=>dual.frames[0].active.id),'0ee7b29cdc');
  await ready();
  for(const [width,height] of [[2646,1648],[1920,1080],[1366,768],[1024,610],[800,600],[375,800]]){
    await p.setViewportSize({width,height});await shot('dual-'+width);
    a.ok(await p.evaluate(()=>document.querySelector('#modal').scrollWidth<=document.querySelector('#modal').clientWidth+1),width+' overflow');
    if(width>620)a.ok(await p.evaluate(()=>{const [a,b]=Array.from(document.querySelectorAll('.dualMedia'),e=>e.getBoundingClientRect());return a.right<b.left&&Math.abs(a.top-b.top)<2}),'alignment '+width);
  }
  await exit();
  a.deepEqual(errors,[]);
  console.log('6 viewports OK');
 }finally{await close()}
})().catch(err=>{console.error(err.stack?.slice(0,725));process.exitCode=1})
