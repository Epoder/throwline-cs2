// SPDX-License-Identifier: GPL-3.0-or-later
const a=require('node:assert/strict'),start=require('./context.cjs');
(async()=>{
 const {p,errors,base,close}=await start();
 try{
  await p.goto(base+'radar#e16fda27f2');
  await p.waitForSelector('#detail img.scene');
  const stats=await p.evaluate(()=>{
   const tmpl=document.createElement('template'),report={aim:0,feet:0,stand:0,checked:0,paths:0,traces:0,ticks:0,release:0,steps:0,maps:0,problems:[]};
   for(const [key,d] of Object.entries(maps)){
    map=key;report.maps++;mark=0;
    for(const e of d.items){
     active=e;report.checked++;
     const fail=reason=>report.problems.push([e.id,view,mag,reason]);
     for(const [kind,factors] of [['aim',[1,2,4,8]],['spot',[1,1.5,2]],['feet',[1,2,4]]]){
      view=kind;
      for(const f of factors){
       mag=f;tmpl.innerHTML=viewer();
       const root=tmpl.content;
       const s=root.querySelector('img.scene'),halo=root.querySelector('.halo');
       const expected=key+'/'+e.id+(kind==='aim'?(f<4?'':'-zoom'):'-'+kind)+'.webp';
       if(!s||s.getAttribute('src').split('?')[0]!==expected)fail('wrong camera');
       const transform=Number(s.style.transform.match(/scale\(([.0-9]+)\)/)?.[1]);
       if(transform!==(kind==='aim'&&f>=4?f/4:f))fail('zoom');
       if(!halo||/NaN|Infinity|undefined%/.test(tmpl.innerHTML))fail('invalid geometry');
       const x=parseFloat(halo?.style.left),y=parseFloat(halo?.style.top);
       if(f===1&&(!(x>=0&&x<=100)||!(y>=0&&y<=100)))fail('offscreen marker');
       if(kind==='aim'){
        report.aim++;
        if(!root.querySelector('.cross')||x!==50||y!==50)fail('crosshair');
        if(e.trace){
         report.traces++;
         const path=root.querySelector('.motionLayer path')?.getAttribute('d');
         if(!path)fail('missing movement');
         else {
          const digits=path.match(/-?\d+(?:\.\d+)?/g).map(Number);
          for(let j=0;j<e.trace.length;j++){
           const [a,b]=e.trace[j];
           if(Math.abs(digits[2*j]-(800+1600*f*a))>.02||Math.abs(digits[2*j+1]-(450+1600*f*b))>.02)fail('line moved');
          }
          if(e.tick){report.ticks++;if(digits.length<e.trace.length*2+4)fail('release tick')}
         }
        }
       }else{
        if(kind==='spot')report.stand++;else report.feet++;
        if(!root.querySelector('polygon'))fail('position ring');
        if(kind==='spot'&&e.atRelease){
         report.release++;
         if(!root.querySelector('[data-do=spot]').textContent.includes('Release'))fail('release label');
        }
       }
      }
     }
     view='aim';mag=1;const cues=movementStrip(e);
     if(e.route){
      report.paths++;if(!cues.includes('data-path-view'))fail('missing route detail');
      view='spot';const ground=moveLayer(e,view,mag);
      view='feet';if(!(ground||moveLayer(e,view,mag)))fail('missing floor line');
     }
     if(e.nexts){
      report.steps+=e.nexts.length;
      if(!cues.includes('Window first'))fail('throw order');
      for(const step of e.nexts)if(!step.firstMethod||!step.method||!step.first||!step.second)fail('pair details');
     }
    }
   }
   return report;
  });
  console.log(JSON.stringify({...stats,problems:stats.problems.slice(0,8),n:stats.problems.length}));
  a.deepEqual(stats.problems,[]);a.equal(stats.checked,1407);a.equal(stats.maps,22);a.equal(stats.steps,17);a.deepEqual(errors,[]);
  a.equal(stats.traces,55*4);a.equal(stats.ticks,38*4);a.equal(stats.paths,30);a.equal(stats.release,9*3);
  await p.reload();await p.waitForSelector('#detail [data-detail=hd]');await p.screenshot({path:__dirname+'/anubis.png'});
  await p.goto(base+'spawns#b0ffe1b902');await p.reload();await p.locator('#detail [data-do=spot]').click();await p.waitForSelector('#detail [data-detail=hd]');
  await p.screenshot({path:__dirname+'/dust.png'});
  await p.goto(base+'spawns#4e1c97295d');await p.reload();
  await p.waitForSelector('#detail [data-detail=hd]');
  a.ok(await p.locator('#detail .motionLayer path').first().isVisible());
  a.match(await p.locator('#detail').innerText(),/shared line/i);
  await p.screenshot({path:__dirname+'/nuke.png'});
 }finally{await close()}
})().catch(err=>{console.error(String(err).slice(0,300));process.exitCode=1});
