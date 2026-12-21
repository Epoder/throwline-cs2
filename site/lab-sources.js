// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
// A separate catalogue so re-scanning, clearing Lab snapshots and hiding a source
// can never replace the built-in library or the physics of an earlier import.
const LocalSources=(()=>{
  const names={de_ancient:'ancient',de_anubis:'anubis',de_cache:'cache',de_dust2:'dust2',
    de_inferno:'inferno',de_mirage:'mirage',de_nuke:'nuke',de_overpass:'overpass',de_train:'train',
    de_vertigo:'vertigo',de_cbble:'cbble',cs_italy:'italy',cs_office:'office',de_eldorado:'eldorado',
    de_poseidon:'poseidon',de_thera:'theraguide',de_alpine:'alpine',de_basalt:'basalt',
    de_fachwerk:'fachwerk',de_grail:'grail',de_warden:'warden',de_palais:'palais'};
  const base=map=>Object.hasOwn(names,map)?names[map]:'';
  const display=map=>({theraguide:'Thera',dust2:'Dust II',cbble:'Cobblestone',eldorado:'El Dorado'}[base(map)]||
    map.replace(/^(cs|de)_/,'').replaceAll('_',' ').replace(/\b\w/g,x=>x.toUpperCase()));
  const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=txt;return n};
  const button=(txt,fn,cls)=>{const n=el('button',txt,cls);n.type='button';n.onclick=fn;return n};
  const clean=s=>s.replace(/\.(txt|kv3)$/i,'').replaceAll('_',' ');
  const caption=g=>{
    const name=display(g.map);
    const label=clean(g.label).trim();
    const prefix=label.toLowerCase().startsWith(name.toLowerCase()+' ')?label.slice(name.length+1):label;
    return prefix==='Guides'?'Local':prefix||'Local';
  };
  const encode=new TextEncoder();
  async function digest(data){
    const buf=await crypto.subtle.digest('SHA-256',typeof data==='string'?encode.encode(data):data);
    return Array.from(new Uint8Array(buf),n=>n.toString(16).padStart(2,'0')).join('');
  }
  async function db(){
    return new Promise((ok,fail)=>{
      const req=indexedDB.open('throwline-map-sources',1);
      req.onupgradeneeded=()=>{
        req.result.createObjectStore('sources',{keyPath:'id'});
        req.result.createObjectStore('geometry');
      };
      req.onsuccess=()=>ok(req.result);
      req.onerror=()=>fail(req.error);
    });
  }
  async function read(table,key){
    const con=await db();
    try{return await new Promise((ok,fail)=>{
      const store=con.transaction(table).objectStore(table);
      const q=key===undefined?store.getAll():store.get(key);
      q.onsuccess=()=>ok(q.result);q.onerror=()=>fail(q.error);
    })}finally{con.close()}
  }
  const list=()=>read('sources');
  const geometry=key=>read('geometry',key);
  const eventKey='throwline.localChange';
  async function write(change){
    const con=await db();
    try{
      await new Promise((ok,fail)=>{
        const tx=con.transaction(['sources','geometry'],'readwrite');
        const sources=tx.objectStore('sources'),meshes=tx.objectStore('geometry');
        let error;
        tx.oncomplete=ok;
        tx.onabort=()=>fail(error||tx.error||Error('Import cancelled.'));
        const q=sources.getAll();
        q.onsuccess=()=>{
          try{
            const before=q.result,items=new Map(before.map(g=>[g.id,g]));
            change(items,meshes);
            const used=new Set([...items.values()].map(g=>g.mesh));
            for(const g of before){
              if(!items.has(g.id))sources.delete(g.id);
              if(!used.has(g.mesh))meshes.delete(g.mesh);
            }
            for(const g of items.values())sources.put(g);
          }catch(e){error=e;tx.abort()}
        };
      });
    }finally{con.close()}
    try{localStorage.setItem(eventKey,crypto.randomUUID())}catch{}
    window.dispatchEvent(new Event('sourceschange'));
  }
  async function prepare(g,cache){
    if(!g.accepted?.length||!g.physics?.byteLength)throw Error('Missing passing throws or map physics.');
    const {map,label,key,workshop,origin}=g;
    if(!cache.has(g.physics))cache.set(g.physics,digest(g.physics));
    const mesh=await cache.get(g.physics);
    const id=(await digest(JSON.stringify([map,key]))).slice(0,24);
    const rows=await Promise.all(g.accepted.map(async r=>{
      const signature=JSON.stringify([r.pos,r.pitch,r.yaw,r.type,r.jump,r.crouch,r.strength,r.move,r.direction,r.distance,r.speed,r.goal]);
      return {...r,uid:(await digest(signature)).slice(0,24)};
    }));
    return {map,label,key,workshop,origin,id,mesh,rows};
  }
  const idFor=(g,row=g.rows[0])=>'local-'+g.id+'-'+row.uid;
  const localKey=g=>'custom-'+g.id;
  function change(id,op){
    return write(items=>{
      const g=items.get(id);
      if(!g)throw Error('This source was removed in another tab. Reopen Sources.');
      if(op==='remove')items.delete(id);
      else if(op==='toggle')g.enabled=!g.enabled;
      else if(op==='separate'||(op==='merge'&&base(g.map))){g.mode=op;g.enabled=true}
      else throw Error('This map can only open separately.');
    });
  }
  function destination(g){
    const name=location.protocol==='file:'?'index.html':'/';
    const main=document.querySelector('a.back')?.getAttribute('href')||name;
    return main+'#'+idFor(g);
  }
  function panel(title,description){
    const dialog=el('dialog','','sourcePanel'),head=el('div','','sourceTop');
    head.append(el('h2',title),button('×',()=>dialog.close(),'sourceClose'));
    head.lastChild.setAttribute('aria-label','Close');
    dialog.append(head,el('p',description,'sourceSub'));
    document.body.append(dialog);dialog.onclose=()=>dialog.remove();
    dialog.showModal();
    return dialog;
  }
  function modeSelect(g,mode){
    const sel=el('select','');
    sel.setAttribute('aria-label','Placement for '+g.label);
    sel.add(new Option('Separate map','separate'));
    const together=new Option('Merge with '+display(g.map),'merge');
    if(base(g.map))sel.add(together);
    sel.value=mode;
    return sel;
  }
  function nameplate(g,count){
    const box=el('div','','sourceName');
    box.append(el('strong',display(g.map)+' · '+clean(g.label)),el('small',count+' passed · '+(g.workshop?'Workshop #'+g.workshop:g.origin||'Local file')));
    return box;
  }
  async function placement(records,resolve,run,fromFile=false){
    if(!records.length)return;
    if(document.querySelector('a.back')?.getAttribute('href')==='lab.html'){
      panel('Open in Throwline','Open Guide Lab from your main Throwline viewer. Choose Workshop & auto-test → Open collection and select Guides.throwline in this folder.');
      return;
    }
    const dialog=panel('Add passing throws',fromFile?'Select guides from your collection. Only throws that pass a fresh simulation will be added to this browser.':'Keep these in Guide Lab or add local copies to your map list. Merging is optional. You can undo it in Sources.');
    const area=el('div','','sourceList'),foot=el('div','','sourceActions'),msg=el('p','','sourceNotice');
    const choices=[];
    if(records.length>1){
      const bulk=el('div','','sourceBulk');
      bulk.append(button('All separate',()=>choices.forEach(c=>c.value='separate')),
        button('Merge matching',()=>choices.forEach(c=>c.value=c.options.length>2?'merge':'lab')),
        button('Reset',()=>choices.forEach(c=>c.value='lab')));
      dialog.append(bulk);
    }
    for(const g of records){
      const line=el('div','','sourceRow'),select=modeSelect(g,'separate');
      select.add(new Option(fromFile?'Skip':'Guide Lab only','lab'),0);select.value='lab';
      line.append(nameplate(g,g.accepted.length),select);
      choices.push(select);area.append(line);
    }
    const save=button('Add to maps',commit,'sourcePrimary');
    function update(){
      const n=choices.filter(s=>s.value!=='lab').length;
      save.disabled=!n;save.textContent=n?'Add '+n+' guide'+(n>1?'s':''):'Add to maps';
    }
    dialog.onchange=update;dialog.onclick=update;update();
    foot.append(button(fromFile?'Cancel':'Keep in Lab',()=>dialog.close()),save);
    dialog.append(area,msg,foot);
    const controller=new AbortController();
    dialog.addEventListener('close',()=>controller.abort());
    let pending=false;
    async function commit(){
      if(pending)return;
      pending=true;
      const selected=records.flatMap((g,i)=>choices[i].value==='lab'?[]:[{g,mode:choices[i].value}]);
      if(!selected.length){pending=false;return}
      const {signal}=controller;
      dialog.onclick=dialog.onchange=null;
      dialog.querySelectorAll('button,select').forEach(n=>n.disabled=true);
      const cancel=button('Cancel',()=>dialog.close());foot.replaceChildren(cancel);
      let engine,previous;
      try{
        const cache=new WeakMap(),batch=[],blobs=new Map();
        let skipped=0;
        for(const [i,{g,mode}] of selected.entries()){
          signal.throwIfAborted();
          msg.textContent='Retesting '+(i+1)+' / '+selected.length+' · '+g.label;
          const material=await resolve(g);
          signal.throwIfAborted();
          if(!previous||material.physics!==previous.physics){
            engine?.close();engine=run(signal);
            await engine.call({op:'load',physics:material.physics,guide:{map:g.map,rows:[],skipped:0}});
          }
          previous=material;
          const checks=[];
          for(let j=0;j<g.accepted.length;j+=16){
            signal.throwIfAborted();
            checks.push(...await engine.call({op:'audit',rows:g.accepted.slice(j,j+16)}));
          }
          const {accepted}=AutoLab.screen({rows:g.accepted},checks,new Set());
          skipped+=g.accepted.length-accepted.length;
          if(!accepted.length)continue;
          const meta=await prepare({...material,accepted},cache);
          if(mode==='merge'&&!base(meta.map))throw Error('No matching map.');
          batch.push({...meta,mode,enabled:true});
          blobs.set(meta.mesh,material.physics);
        }
        signal.throwIfAborted();
        if(!batch.length)throw Error('Nothing passed the retest. Your maps are unchanged.');
        cancel.disabled=true;dialog.oncancel=e=>e.preventDefault();
        msg.textContent='Saving on this device…';
        await write((items,meshes)=>{
          const known=new Set([...items.values()].map(g=>g.mesh));
          for(const [key,data] of blobs)if(!known.has(key))meshes.put(data,key);
          for(const g of batch)items.set(g.id,g);
        });
        const count=batch.reduce((n,g)=>n+g.rows.length,0);
        area.remove();dialog.querySelector('.sourceBulk')?.remove();
        dialog.querySelector('h2').textContent='Ready in your map list';
        dialog.querySelector('.sourceSub').textContent=count+' throws passed the retest across '+batch.length+' guide'+(batch.length>1?'s':'')+'.'+(skipped?' '+skipped+' excluded.':'');
        msg.textContent='Stored in this browser. Use Sources to hide, separate or remove a guide.';
        const open=el('a','Open '+display(batch[0].map)+' →','sourcePrimary');open.href=destination(batch[0]);
        foot.replaceChildren(button('Done',()=>dialog.close()),open);
      }catch(e){
        if(!signal.aborted){
          msg.textContent=(e.name==='QuotaExceededError'?'Insufficient browser storage.':e.message)+' No changes saved.';
          foot.replaceChildren(button('Close',()=>dialog.close()));
        }
      }finally{engine?.close();dialog.oncancel=null;dialog.querySelector('.sourceClose').disabled=false}
    }
  }
  async function manage(onVisit){
    const dialog=panel('Map sources','Local copies in this browser. Hide pauses a guide. Separate map undoes a merge. Removing a source leaves the original guide files and Lab saves intact.');
    const area=el('div','','sourceList'),msg=el('p','','sourceNotice');
    const bulk=el('div','','sourceBulk');
    dialog.append(bulk,area,msg);
    const foot=el('div','','sourceActions');
    const link=el('a','Import from Guide Lab →','sourcePrimary');link.href=location.protocol==='file:'?'lab.html':'/lab';
    foot.append(button('Done',()=>dialog.close()),link);dialog.append(foot);
    let busy=false;
    async function draw(){
      const groups=await list();
      area.replaceChildren();bulk.replaceChildren();
      if(groups.length>1){
        const enabled=groups.some(g=>g.enabled);
        const pause=button(enabled?'Hide all':'Show all',async()=>{
          if(busy)return;
          busy=true;
          try{
            await write(items=>{for(const g of items.values())g.enabled=!enabled});
            await draw();msg.textContent=enabled?'All imports hidden. Your saved sources are unchanged.':'All sources visible.';
          }catch(e){msg.textContent=e.message}
          finally{busy=false}
        });
        bulk.append(pause);
        if(groups.some(g=>g.mode==='merge')){
          bulk.append(button('Undo all merges',async()=>{
            if(busy)return;
            busy=true;
            try{
              await write(items=>{for(const g of items.values())g.mode='separate'});
              await draw();msg.textContent='Every guide now has its own map card when visible.';
            }catch(e){msg.textContent=e.message}
            finally{busy=false}
          }));
        }
      }
      if(!groups.length)area.append(el('p','No local maps yet. Open a test report in Guide Lab and choose Add to maps.','sourceSub'));
      for(const g of groups.sort((a,b)=>a.map.localeCompare(b.map)||a.label.localeCompare(b.label))){
        const row=el('div','','sourceRow');
        const pick=modeSelect(g,g.mode);
        const toggler=button(g.enabled?'Hide':'Show',()=>apply('toggle'));
        toggler.setAttribute('aria-pressed',String(g.enabled));
        const remove=button('Remove',()=>{
          if(remove.dataset.confirm)apply('remove');
          else{remove.dataset.confirm='yes';remove.textContent='Confirm removal'}
        },'sourceRemove');
        row.append(nameplate(g,g.rows.length),pick,toggler,remove);
        row.dataset.enabled=String(g.enabled);
        if(g.enabled){
          const go=button('View →',()=>{dialog.close();onVisit(g)});row.append(go);
        }
        pick.onchange=()=>apply(pick.value);
        async function apply(op){
          if(busy)return;
          busy=true;
          try{
            await change(g.id,op);
            await draw();
            msg.textContent=clean(g.label)+' · '+({toggle:g.enabled?'Hidden':'Visible',merge:'Merged',separate:'Separated',remove:'Removed'})[op];
          }catch(e){msg.textContent=e.message}
          finally{busy=false}
        }
        area.append(row);
      }
    }
    try{await draw()}catch{msg.textContent='Unable to access browser storage.'}
  }
  return {list,geometry,base,display,caption,placement,manage,idFor,localKey,eventKey};
})();
