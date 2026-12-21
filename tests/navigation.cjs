// SPDX-License-Identifier: GPL-3.0-or-later
// Exercise rendered sheets and actual navigation in an isolated browser.
'use strict';
const assert=require('node:assert/strict'),start=require('./context.cjs');
(async()=>{
 const {p,errors,base,close}=await start();
 const fails=[],check=(v,why)=>{if(!v)fails.push(why)};
 p.setDefaultTimeout(20000);
 try{
  await p.goto(base);
  const report=await p.evaluate(async()=>{
    const issues=[];
    const visibleBad=()=>[...document.images].filter(el=>el.offsetWidth&&el.complete&&!el.naturalWidth&&!el.loading).map(i=>i.getAttribute('src'));
    let floors=0;
    for(const [key,g] of Object.entries(maps)){
     try{
      switchMap(key);
      if(!active||active.map!==key||!document.querySelector('#detail .viewer'))issues.push(key+' initial');
      info();closePopup();
      mode='all';photoPanel=false;refresh();
      for(const ground of [true,false]){
       terrain=ground;
       for(let i=0;i<(g.meta.floors?.length??(g.meta.altitudemin===undefined?1:2));i++){
        lower=g.meta.floors?i:!!i;draw();floors++;
        await Promise.all([...document.querySelectorAll('#world img')].map(img=>img.decode().catch(()=>issues.push([key,img.src]))));
       }
      }
      if(g.items.some(e=>e.instant)){
       mode='instant';photoPanel=true;
       for(const team of ['both','T','CT']){
        if(team!=='both'&&!g.pictures[team])continue;
        side=team;refresh({keep:false});
        const pic=document.querySelector('#world img');await pic.decode();
        const b=document.querySelector('#world [data-player]:not(:disabled)');
        if(b&&active)b.click();
        subset=null;
       }
       side='both';refresh();sheet();closePopup();
      }
      if(g.sheets.length){originals(0);closePopup()}
      for(const t of visibleBad())issues.push(key+' '+t);
     }catch(e){issues.push(key+' '+e.message);if(dialog.open)closePopup()}
    }
    return {maps:Object.keys(maps).length,floors,issues};
  });
  console.log('Viewer',report);check(!report.issues.length,report.issues);
  await p.goto(base+'quick');
  const sheetsReport=await p.evaluate(async()=>{
   await window.finished;
   const bad=[];
   for(const s of sheets){
    try{
     show(s);await window.finished;
     if(board.dataset.key!==s.key||board.width<2||pageEl.value!==s.key)bad.push([s.key,$('#hint').textContent]);
    }catch(e){bad.push([s.key,e.message])}
   }
   return [sheets.length,bad];
  });
  console.log('Quick sheets',sheetsReport);check(!sheetsReport[1].length,sheetsReport[1]);
  await p.goto(base+'mini');
  const picker=await p.evaluate(async()=>{
   await window.finished;
   const bad=[];let count=0;
   for(const m of names)for(const t of ['T','CT']){
    map=m;team=t;const list=available();
    if(!list.length)bad.push([m,t,'empty']);
    for(const s of list){
     choose(s,true);await window.finished;
     for(let i=0;i<s.rows.length;i++){
      if(i){pick(i);await window.finished}
      if(!$('#error').hidden||$('#aim').dataset.row!==String(i)||$('#players').dataset.sheet!==s.key)bad.push([s.key,i,$('#error').textContent]);
      count++;
     }
    }
   }
   return [count,bad];
  });
  console.log('Spawn picker',picker);check(!picker[1].length,picker[1]);
  await p.goto(base+'thera');
  const thera=await p.evaluate(()=>{for(const r of rows)select(r);return rows.length});
  console.log('Thera angles',thera);
  check(!errors.length,errors);
  assert.deepEqual(fails,[]);
 }finally{await close()}
})().catch(err=>{console.error(err.stack?.slice(0,1250));process.exitCode=1});
