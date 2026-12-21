// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
// Imported throws use the same controls as the static catalogue. Only the visible
// views decode local physics, in a worker on the web or locally in the file edition.
function localCanvas(e,view,zoom,mark,slice=0){
  const key=[e.id,view,zoom,mark,slice].join(':');
  return '<canvas class="localScene" data-frame="'+key+'" aria-label="'+esc(view+' · '+e.title)+'"></canvas>';
}
function localCredit(e){
  const g=e.local,link=/^[1-9]\d{0,19}$/.test(g.workshop)?'<a class="workshopLink" href="https://steamcommunity.com/sharedfiles/filedetails/?id='+g.workshop+'" target="_blank" rel="noopener noreferrer">Workshop #'+g.workshop+' ↗</a>':'Local file';
  return '<div class="source localCredit">'+esc(g.label)+' · '+link+'</div>';
}
function localInstructions(e){
  const r=e.row;
  return '<div class="localNote">'+(r.customRelease?'Edited release · '+esc(e.how):esc(r.note||e.how))+
    '<small>Simulation · '+(r.move==='still'?'5/5':'7/7')+' on target'+(r.move==='still'?'':' · estimated '+r.distance+' units at '+r.speed+' u/s')+
    '. Verify in practice. '+(e.capture?'Matching CS2 camera available. Stand shows the simulated route.':'Collision views omit surface details.')+'</small></div>';
}
(()=>{
  // World-physics revisions for the built-in CS2 reference cameras.
  const referenceMeshes={
  "cs_italy": "cec70a21f377ba3d4601a70933e0fe8261cede983ad297d511a85a1fb5adb44d",
  "cs_office": "7843aecf1d40af415112cd8ae48548e2dd9805dca9220bb18a14390a466fb53e",
  "de_ancient": "be7e7e0656ceda604b2cedca12923c076e6a6691a3726edcc83e05e9c87cb5c1",
  "de_anubis": "2f4c21c62b2d727ebfad8e6e644fc16db271b6ad59376d0b64da72cc0d277fc5",
  "de_cache": "a9a19f0c4250fc7e4312da49fda4e6ef421895f27e44b20314cd38c0e6991237",
  "de_dust2": "4118356676620d2e68c7b47970e3f9fbce8b974110db4174630a533309d8a696",
  "de_inferno": "4cee476f5907b20dcfc710241a97db9b3268252938277f65e350c4f54cc8b9bd",
  "de_mirage": "8e69ac910a1c8f7e65c43b1c74a710768b0971b30bd65a182a88711ea5f4525a",
  "de_nuke": "f71389a78f962e974c0c705af744d346e68a83064baf14f623c24e2d39cafb97",
  "de_overpass": "5ef7e587776b5a9ade3495915502b536e57a9b27a51b51913df8a1401f0f318f",
  "de_train": "22490fd6f63dcd51306140bf9839f8e987cf1fd3f41caa2620be61c3d14e01fc",
  "de_vertigo": "7676099cfe07898886ddf0ec14589f0eb49aef7f80b215504f824261f879536b",
  "de_warden": "46aa8a26dd29c42bcf031b875255032a1b7d907aab7626632a8ac1f588255452"
};
  const control=$('#sourceManager');
  const initialId=initialHash||(!entry||entry==='radar'?last.id:'');
  let revision=0,loaded=false;
  function convert(g,r,key){
    const matches=g.label.match(/(?:^|[\s._-])(ct|t)(?=[\s._-]|$)/i);
    const team=matches?.[1].toUpperCase()||(r.type==='molotov'?'T':r.type==='incendiary'?'CT':'Any');
    const keyName=({0:'W',90:'A','-90':'D',180:'S'})[r.direction]||r.direction+'°';
    const move=r.move==='still'?'':r.move+' '+keyName+' · ';
    // Never use a nearby camera. The imported throw keeps its own release and source.
    const capture=referenceMeshes[g.map]===g.mesh&&maps[g.base]?.native?maps[g.base].items.find(e=>
      !e.chapter&&!e.atRelease&&!!r.crouch===!!e.crouch&&Math.hypot(e.aim[0]-r.pitch,e.aim[1]-r.yaw)<.00001&&
      Math.hypot(...e.pos.map((v,k)=>v-r.pos[k]))<.001):null;
    const how=move+(r.strength===.5?'M1 + M2':r.strength===0?'M2':'M1')+(r.jump?' · Jumpthrow':' · Throw');
    return {map:key,id:LocalSources.idFor(g,r),local:g,row:r,capture,title:r.title,type:r.type,side:team,instant:false,
      pos:r.pos,aim:[r.pitch,r.yaw],crouch:r.crouch,src:[g.label],how,cue:r.customRelease?how:r.note,dest:r.goal,guide:{target:r.goal}};
  }
  function bounds(rows){
    let x=Infinity,y=Infinity,X=-Infinity,Y=-Infinity;
    for(const r of rows)for(const p of [r.pos,r.goal]){
      x=Math.min(x,p[0]);y=Math.min(y,p[1]);X=Math.max(X,p[0]);Y=Math.max(Y,p[1]);
    }
    const size=Math.max(1024,X-x,Y-y)*1.25;
    return {scale:size/1024,pos_x:(x+X-size)/2,pos_y:(y+Y+size)/2};
  }
  function visit(e){
    if(!e)return;
    map=e.map;active=e;subset=null;side='both';kind='all';query.value='';
    mode='all';view='aim';mag=1;
    refresh({scroll:true,reset:true});
    $('#maps .on')?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  async function rebuild(jump){
    const version=++revision;
    const groups=await LocalSources.list();
    if(version!==revision)return;
    const first=!loaded;loaded=true;
    control.hidden=!groups.length;
    const valid=new Set(groups.flatMap(g=>g.rows.map(r=>LocalSources.idFor(g,r))));
    let removed=false;
    for(const id of fav)if(id.startsWith('local-')&&!valid.has(id)){fav.delete(id);removed=true}
    if(removed)store('saved',[...fav]);
    control.textContent='Sources · '+groups.filter(g=>g.enabled).length;
    if(!groups.length&&first&&!openingLocal)return;
    if(popup)closePopup();
    const old=active,oldMap=M();
    catalog={...maps};
    for(const [id,e] of byID)if(e.local)byID.delete(id);
    for(const g of groups.sort((a,b)=>a.map.localeCompare(b.map)||a.label.localeCompare(b.label))){
      if(!g.enabled)continue;
      g.base=LocalSources.base(g.map);
      const built=maps[g.base],combined=g.mode==='merge'&&built;
      const key=combined?g.base:LocalSources.localKey(g);
      const items=g.rows.map(row=>convert(g,row,key));
      if(combined){
        catalog[key]={...built,items:catalog[key].items.concat(items)};
      }else{
        catalog[key]={custom:true,base:g.base,items,meta:built?.meta||bounds(g.rows),
          name:LocalSources.display(g.map)+' · '+LocalSources.caption(g),spawns:{},sheets:[],pictures:{},freeLines:[]};
      }
      for(const e of items)byID.set(e.id,e);
    }
    const target=jump||(first&&initialId?.startsWith('local-')?initialId:null);
    if(target&&byID.has(target))return visit(byID.get(target));
    if(old?.local&&byID.has(old.id))return visit(byID.get(old.id));
    if(!catalog[map]||old?.local)return switchMap(oldMap?.base||maps[map]&&map||'mirage');
    subset=null;
    refresh({scroll:true});
  }
  control.onclick=()=>LocalSources.manage(g=>{
    const id=LocalSources.idFor(g),e=byID.get(id);
    if(e)visit(e);else rebuild(id);
  });
  window.addEventListener('sourceschange',()=>rebuild());
  window.addEventListener('storage',e=>{if(e.key===LocalSources.eventKey)rebuild()});
  window.addEventListener('pageshow',e=>{if(e.persisted)rebuild()});
  rebuild().catch(()=>{control.hidden=true;if(openingLocal)refresh({scroll:true})});

  let worker,engine,loadedMesh,processing=false;
  const frames=new Map();
  function release(){
    frames.clear();
    if(!processing){
      worker?.terminate();worker=null;loadedMesh=null;
      if(engine)engine=LabEngine.create();
    }
  }
  window.addEventListener('sourceschange',release);
  window.addEventListener('storage',e=>{if(e.key===LocalSources.eventKey)release()});
  async function call(data){
    if(location.protocol==='file:'||!window.Worker){
      if(!engine){
        for(const file of ['fzstd','lab-map','lab-sim','lab-render','lab-engine']){
          await new Promise((ok,fail)=>{
            const s=document.createElement('script');s.onload=ok;s.onerror=fail;
            s.src=file+'.js';document.head.append(s);
          });
        }
        engine=LabEngine.create();
      }
      return engine.run(data);
    }
    worker??=new Worker('lab-engine.js');
    return new Promise((ok,fail)=>{
      worker.onerror=()=>{worker.terminate();worker=null;loadedMesh=null;fail(Error('Render worker stopped'))};
      worker.onmessage=({data})=>data.error?fail(Error(data.error)):ok(data.reply);
      worker.postMessage(data,data.physics?[data.physics.buffer]:[]);
    });
  }
  async function frame(e,view,zoom,mark,slice){
    if(e.local.mesh!==loadedMesh){
      const physics=await LocalSources.geometry(e.local.mesh);
      if(!physics)throw Error('Missing map geometry');
      await call({op:'scene',physics});
      loadedMesh=e.local.mesh;
    }
    const {w,h,first,points}=await call({op:'frame',row:e.row,view,zoom,slice,meta:catalog[e.map].meta});
    const buffer=document.createElement('canvas');buffer.width=w;buffer.height=h;
    const ctx=buffer.getContext('2d');
    ctx.putImageData(new ImageData(first,w,h),0,0);
    if(view==='spot'&&mark!==2){
      const [[x,y],[a,b],...trail]=points;
      ctx.lineWidth=4;ctx.lineJoin='round';ctx.lineCap='round';
      if(mark===0){
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(a,b);ctx.strokeStyle='#ff69bf';ctx.stroke();
        ctx.beginPath();ctx.moveTo(a,b);
        for(const p of trail)ctx.lineTo(...p);
        ctx.strokeStyle='#c3fa63';ctx.setLineDash([8,7]);ctx.stroke();ctx.setLineDash([]);
        if(e.row.distance){ctx.beginPath();ctx.arc(a,b,9,0,Math.PI*2);ctx.strokeStyle='#ff69bf';ctx.stroke()}
      }
      ctx.fillStyle='#13222d';ctx.beginPath();ctx.arc(x,y,10,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#fff';ctx.stroke();
    }else if(view!=='radar'&&mark===0){
      const radius=view==='feet'?55:34;
      ctx.beginPath();ctx.arc(w/2,h/2,radius,0,Math.PI*2);ctx.strokeStyle='#141018';ctx.lineWidth=7;ctx.stroke();
      ctx.strokeStyle='#ff71c8';ctx.lineWidth=3;ctx.stroke();
    }
    return buffer;
  }
  async function paint(){
    if(processing)return;
    processing=true;
    try{
      for(;;){
        const c=document.querySelector('canvas.localScene:not([data-rendered])');
        if(!c)break;
        const [id,v,z,m,s]=c.dataset.frame.split(':'),e=byID.get(id);
        if(!e){c.dataset.rendered='stale';continue}
        const key=c.dataset.frame+':'+e.local.mesh;
        try{
          let buffer=frames.get(key);
          if(!buffer){
            buffer=await frame(e,v,+z,+m,+s);
            if(frames.size>=8)frames.delete(frames.keys().next().value);
            frames.set(key,buffer);
          }
          if(!c.isConnected)continue;
          c.width=buffer.width;c.height=buffer.height;c.getContext('2d').drawImage(buffer,0,0);
          c.dataset.rendered='yes';
        }catch(error){
          c.dataset.rendered='error';
          const tag=c.closest('.viewer')?.querySelector('.renderTag');
          if(tag)tag.textContent='View unavailable · Reimport this guide';
          console.warn('Local view unavailable',error.message);
        }
      }
    }finally{processing=false}
  }
  document.addEventListener('error',ev=>{
    const img=ev.target;
    if(img.matches?.('.shot img,.savedRow img,.dualResults img')&&img.isConnected&&!img.dataset.offline){
      img.dataset.offline='1';img.src='mark.svg';img.alt='Preview unavailable';return;
    }
    if(!img.matches?.('img[data-fallback]')||!img.isConnected)return;
    const [id,view,z,m]=img.dataset.fallback.split(':');
    const e=byID.get(id),pane=img.closest('.viewer');
    if(!e||!pane)return;
    img.insertAdjacentHTML('beforebegin',localCanvas(e,view,+z,+m));
    img.remove();pane.querySelector('.captureRing')?.remove();
    pane.querySelector('[data-do=quality]')?.remove();
    pane.querySelector('.renderTag').textContent='Lab · Capture unavailable';
  },true);
  new MutationObserver(()=>{if(document.querySelector('canvas.localScene:not([data-rendered])'))paint()})
    .observe(document.body,{childList:true,subtree:true});
})();
