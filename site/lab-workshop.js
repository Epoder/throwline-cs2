// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
const Workshop=(()=>{
  const dialog=$('autoDialog'),reportDialog=$('reportDialog');
  const inputs=new Map(),folders=new Map();
  let active,lastScan,running=false;
  const entry=f=>({path:f.webkitRelativePath||f.name,file:f});
  function stats(){
    let guides=0,maps=0;
    for(const {file} of inputs.values()){
      if(/\.vpk$/i.test(file.name))maps++;else guides++;
    }
    set('fileStats',inputs.size?guides+' guide files · '+maps+' VPK files':'Drop CS2 maps and guides here');
    $('clearFiles').hidden=!inputs.size&&!folders.size;
    $('refresh').hidden=running||!folders.size;
    $('watchLine').hidden=!AutoLab.itemId($('workshopId').value)||![...folders.keys()].some(n=>/^(steamapps|steam|steamlibrary|workshop|730)$/i.test(n));
  }
  function add(entries){
    for(const e of entries){
      if(!AutoLab.relevant(e.path))continue;
      if(inputs.size>=5000)throw Error('Select just the CS2 folders or individual files.');
      inputs.set(e.path,e);
    }
    stats();set('scanError',inputs.size?'':'No CS2 files found. Try the maps folder and a folder containing text guides.');
  }
  function open(){
    set('scanError','');stats();
    if(!window.showDirectoryPicker)set('folderHint','Try maps, annotations/local and workshop/content/730 separately, or add files. Files stay on this device.');
    if(!dialog.open)dialog.showModal();
  }
  function updateLink(){
    stats();
    const value=$('workshopId').value.trim(),id=AutoLab.itemId(value);
    const l=$('steamLink');
    l.href=id?'https://steamcommunity.com/sharedfiles/filedetails/?id='+id:'https://steamcommunity.com/app/730/workshop/';
    l.textContent=id?'Open item ↗':'Browse Workshop ↗';
    set('linkInfo',id?'Only guide '+id+' will be tested. Subscribe in Steam, then select or rescan the installed files.':
      value?'Enter a Steam Workshop item URL or its numeric ID.':'Steam handles subscription and download. Choose the folder again after a new item installs.');
  }
  function progress(label,n,max){
    $('bar').max=max||1;
    if(max)$('bar').value=n;else $('bar').removeAttribute('value');
    set('progressText',label+(max?' · '+n+' / '+max:''));
  }
  function toggle(on){
    running=on;
    $('sources').disabled=on;
    dialog.querySelector('[data-close]').disabled=on;
    $('progress').hidden=$('stop').hidden=!on;
    $('runAuto').hidden=on;stats();
  }
  async function task(label,fn){
    if(running||working)return;
    const controller=active=new AbortController();
    progress(label);set('scanError','');toggle(true);
    try{await fn(controller.signal)}
    catch(e){set('scanError',controller.signal.aborted?'Cancelled. Your collection is unchanged.':e.message||'Cannot read these files.')}
    finally{active=null;toggle(false)}
  }
  dialog.oncancel=e=>{if(running){e.preventDefault();active?.abort()}};
  $('stop').onclick=()=>active?.abort();
  $('workshop').onclick=open;
  $('workshopId').oninput=updateLink;
  $('pickFolder').onclick=async()=>{
    if(!window.showDirectoryPicker){$('autoFolder').click();return}
    try{
      const handle=await showDirectoryPicker({id:'cs2-library',mode:'read'});
      await task('Looking for CS2 files…',async signal=>{
        const entries=await AutoLab.directory(handle,signal);
        folders.set(handle.name,handle);add(entries);
      });
    }catch(e){if(e.name!=='AbortError')$('autoFolder').click()}
  };
  $('openPack').onclick=()=>$('collectionFile').click();
  $('collectionFile').onchange=async()=>{
    const file=$('collectionFile').files[0];
    if(!file)return;
    $('collectionFile').value='';set('scanError','');
    try{
      const pack=await openLocalPack(file);
      if(dialog.open)LocalSources.placement(pack.data,pack.resolve,runner,true);
    }catch{set('scanError','Choose a valid .throwline collection from the desktop importer.')}
  };
  $('pickFiles').onclick=()=>$('autoFiles').click();
  for(const id of ['autoFiles','autoFolder'])$(id).onchange=()=>{
    try{add(Array.from($(id).files,entry))}catch(e){set('scanError',e.message)}
    $(id).value='';
  };
  $('clearFiles').onclick=()=>{inputs.clear();folders.clear();stats();set('scanError','')};
  async function drop(data){
    if(running)return;open();
    const files=[...data.files],items=[...data.items].map(it=>it.webkitGetAsEntry?.()).filter(Boolean);
    if(!items.some(it=>it.isDirectory)){try{add(files.map(entry))}catch(e){set('scanError',e.message)}return}
    await task('Reading dropped folders…',async signal=>{
      const entries=[];
      async function walk(it,depth){
        signal.throwIfAborted();
        const path=it.fullPath.slice(1);
        if(it.isFile){
          if(AutoLab.relevant(path))entries.push({path,file:await new Promise((ok,no)=>it.file(ok,no))});
          if(entries.length>5000)throw Error('Choose a smaller folder.');
        }else if(depth<6){
          if(['steamapps','steam','steamlibrary','common'].includes(it.name.toLowerCase()))
            throw Error('Use Select folder for an entire Steam library, or drop maps and guide folders separately.');
          const reader=it.createReader();
          while(true){
            const batch=await new Promise((ok,no)=>reader.readEntries(ok,no));
            if(!batch.length)break;
            for(const f of batch)await walk(f,depth+1);
          }
        }
      }
      for(const it of items)await walk(it,0);
      add(entries);
    });
  }
  // One short-lived worker per map. Cancelling leaves the open viewer and its collision index intact.
  function runner(signal){
    const w=desktop||!window.Worker?null:new Worker('lab-engine.js');
    const local=w?null:LabEngine.create();
    let reject;
    function close(){w?.terminate();signal.removeEventListener('abort',cancel)}
    function cancel(){close();reject?.(signal.reason)}
    signal.addEventListener('abort',cancel,{once:true});
    function call(data){
      signal.throwIfAborted();
      return new Promise((ok,fail)=>{
        reject=fail;
        if(!w){
          setTimeout(()=>{try{signal.throwIfAborted();ok(local.run(data))}catch(e){fail(e)}},0);
          return;
        }
        w.onmessage=({data})=>data.error?fail(Error(data.error)):ok(data.reply);
        w.onerror=()=>fail(Error('Map processing failed. Try fewer files or a smaller map.'));
        w.postMessage(data);
      });
    }
    return {call,close};
  }
  function element(tag,text,cls){
    const el=document.createElement(tag);el.textContent=text||'';if(cls)el.className=cls;return el;
  }
  // Offline personal builds load a single local physics file on demand. Web imports never execute any package code.
  async function materialize(record){
    if(!record.privateMap)return record;
    if(!desktop||!/^[a-z0-9_-]{1,96}$/.test(record.map))throw Error('Invalid offline map reference.');
    if(pack?.privateMap&&pack.map===record.map)return {...record,physics:pack.physics};
    const script=document.createElement('script');
    script.src=record.map+'.physics.js';
    try{
      await new Promise((ok,fail)=>{
        script.onload=ok;script.onerror=()=>fail(Error('Keep this page in the same folder as its physics files.'));
        document.head.append(script);
      });
      let physics;
      if(Uint8Array.fromBase64)physics=Uint8Array.fromBase64(window.localPhysics);
      else{
        const raw=atob(window.localPhysics);physics=new Uint8Array(raw.length);
        for(let i=0;i<raw.length;i++)physics[i]=raw.charCodeAt(i);
      }
      return {...record,physics};
    }finally{script.remove();delete window.localPhysics}
  }
  function chooser(){
    $('collection').hidden=false;
    const picker=$('picker');picker.replaceChildren(new Option('Choose a tested guide',''));
    picker.options[0].disabled=true;
    for(const g of lastScan.records)picker.add(new Option(g.map+'  /  '+g.label+'  ·  '+g.accepted.length+'  ·  '+(g.origin||'Local'),g.key));
    picker.hidden=!lastScan.records.length;
    picker.value=pack?.key||'';
    set('poolCount',lastScan.added+' passed');$('poolCount').nextElementSibling.textContent='in this scan';
  }
  function choose(key){
    const g=lastScan.records.find(g=>g.key===key);if(!g)return;
    if(reportDialog.open)reportDialog.close();
    return busy('Opening '+g.map+'…',async()=>load(await materialize(g)));
  }
  $('picker').onchange=()=>choose($('picker').value);
  let displayedReport;
  function showReport(scan){
    displayedReport=scan;
    $('addBatch').hidden=!scan.records.length;
    $('addBatch').onclick=()=>LocalSources.placement(scan.records,materialize,runner);
    const {report,total,added,skipped,records}=scan;
    const missed=report.reduce((n,r)=>n+(r.issue?r.count||0:0),0);
    set('testTotals',added+' passing throw'+(added===1?'':'s')+' from '+records.length+' guide'+(records.length===1?'':'s')+' · '+(total-missed)+' tested'+
      (missed?' · '+missed+' unavailable':'')+(skipped?' · '+skipped+' malformed aims skipped':''));
    const counts=new Map();
    for(const g of report)for(const e of g.excluded||[])counts.set(e.reason,1+(counts.get(e.reason)||0));
    $('breakdown').replaceChildren(...Array.from(counts,([reason,n])=>element('span',n+' '+reason.toLowerCase())));
    set('storageResult',scan.savedMessage);
    const list=$('testList');list.replaceChildren();
    for(const g of report){
      const section=element('div','','reportEntry'),row=element('div','','reportLine'),head=element('div','','grow');
      head.append(element('strong',g.label),element('small',[g.map,g.origin||'Local file',g.workshop].filter(Boolean).join(' · ')));
      row.append(head);
      if(g.workshop){
        const link=element('a','Source ↗');link.href='https://steamcommunity.com/sharedfiles/filedetails/?id='+g.workshop;
        link.target='_blank';link.rel='noopener noreferrer';row.append(link);
      }
      if(!g.issue)row.append(element('b',g.added+' / '+g.count,g.added?'inrange':'outside'));
      if(g.added){
        const open=element('button','Open');open.onclick=()=>choose(g.key);row.append(open);
      }
      section.append(row);
      if(g.issue){
        section.append(element('p',g.issue,'issue'));
        if(g.map&&g.issue.startsWith('Missing ')){
          const find=element('a',g.map==='de_warden'?'Open Warden map in Workshop ↗':'Find map in Workshop ↗');
          find.href=g.map==='de_warden'?'https://steamcommunity.com/sharedfiles/filedetails/?id=3256988376':
            'https://steamcommunity.com/workshop/browse/?appid=730&searchtext='+encodeURIComponent(g.map);
          find.target='_blank';find.rel='noopener noreferrer';section.append(find);
        }
      }
      if(g.excluded?.length){
        const details=element('details');
        details.append(element('summary',g.excluded.length+' excluded'));
        details.ontoggle=()=>{
          if(!details.open||details.childElementCount>1)return;
          const ol=element('ul');
          for(const e of g.excluded){
            const label=e.reason==='Sensitive'?e.successes+' / '+e.attempts+' on target':e.reason==='Outside'&&Number.isFinite(e.offset)?Math.round(e.offset)+' u off target':'';
            ol.append(element('li','#'+e.index+' '+e.title+' · '+e.reason+(label?' · '+label:'')));
          }
          details.append(ol);
        };
        section.append(details);
      }
      list.append(section);
    }
    reportDialog.showModal();reportDialog.scrollTop=0;
  }
  $('report').onclick=()=>showReport(lastScan);
  $('addCurrent').onclick=()=>{
    if(working||releaseDirty||!pack||pack.sample)return;
    const updated=rows.map((r,i)=>edits[i]?{...edits[i],customRelease:true}:r);
    const {accepted}=AutoLab.screen({rows:updated},checks,new Set());
    if(!accepted.length)return;
    const key=pack.key.startsWith('Auto · ')?pack.key:'Auto · '+pack.key;
    LocalSources.placement([{...pack,accepted,key}],async r=>r,runner);
  };
  $('export').onclick=()=>{
    const {report,added,total,skipped}=displayedReport;
    const url=URL.createObjectURL(new Blob([JSON.stringify({added,total,skipped,report},null,2)],{type:'application/json'}));
    const a=element('a');a.href=url;a.download='throwline-test-report.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  };
  async function waitForGuide(id,signal){
    const end=Date.now()+300000;
    while(Date.now()<end){
      signal.throwIfAborted();
      progress('Waiting for Steam to install '+id+' · '+Math.ceil((end-Date.now())/1000)+' s remaining');
      for(const folder of folders.values()){
        const files=await AutoLab.installedGuide(folder,id,signal);
        if(!files.length)continue;
        // A rescan may already include the same item, with a different library prefix.
        for(const [key,e] of inputs)if(key.split('/').includes(id)&&/\.(txt|kv3)$/i.test(e.file.name))inputs.delete(key);
        add(files);return;
      }
      await new Promise(ok=>{
        const stop=()=>{clearTimeout(timer);signal.removeEventListener('abort',stop);ok()};
        const timer=setTimeout(stop,3000);signal.addEventListener('abort',stop,{once:true});
      });
    }
    throw Error('Steam has not installed this guide. Check the download and rescan.');
  }
  function scan(refresh){
    task('Collecting guides…',async signal=>{
      const value=$('workshopId').value.trim(),id=AutoLab.itemId(value);
      if(value&&!id)throw Error('Enter a valid Steam Workshop URL or item ID.');
      if(refresh){
        const replacements=[];
        for(const [name,folder] of folders)replacements.push([name,await AutoLab.directory(folder,signal)]);
        for(const [name,files] of replacements){
          for(const key of inputs.keys())if(key.startsWith(name+'/'))inputs.delete(key);
          add(files);
        }
      }
      if(!$('watchLine').hidden&&$('watch').checked)await waitForGuide(id,signal);
      if(!inputs.size)throw Error('Select a folder or add files before testing.');
      const result=await AutoLab.run([...inputs.values()],{signal,id,progress,runner:()=>runner(signal)});
      if(!result.total&&!result.report.length)throw Error(id?'Could not find installed guide '+id+'. Select its Workshop folder and the CS2 maps folder.':'No text guides found. Add your annotations or Workshop folder.');
      signal.throwIfAborted();
      $('stop').hidden=true;
      result.savedMessage='Only passing throws are in this session. The main catalog is unchanged.';
      if(!result.added)result.savedMessage='Nothing was added. Check the exclusions or use Open files for manual inspection.';
      else if($('persist').checked){
        progress('Saving passing throws on this device…');
        try{
          await dbRequest(store=>{for(const r of result.records)store.put(r)});
          result.savedMessage='Saved passing throws on this device. Use Saved locally to reopen or remove them.';
        }catch{result.savedMessage='Browser storage was unavailable. The passing throws are available for this session.'}
      }
      if(result.added||!lastScan?.records.length){lastScan=result;chooser()}
      dialog.close();showReport(result);
    });
  }
  $('runAuto').onclick=()=>scan(false);
  $('refresh').onclick=()=>scan(true);
  if(desktop&&window.localSelection?.records){
    lastScan=window.localSelection;
    lastScan.savedMessage='Private desktop collection. Rebuild after a game or guide update.';
    chooser();$('poolCount').nextElementSibling.textContent='on this PC';
    if(lastScan.records.length)choose(lastScan.records[0].key);
    else sample().then(()=>showReport(lastScan));
  }else sample();
  return {drop};
})();
