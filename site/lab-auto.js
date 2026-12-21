// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
// Local Workshop discovery and screening, shared by the browser and the offline desktop builder.
const AutoLab=(()=>{
const maxGuides=256,maxThrows=16000;
function itemId(input){
  const valid=s=>/^[1-9]\d{0,19}$/.test(s)?s:'';
  const s=input.trim();if(valid(s))return s;
  try{
    const u=new URL(s);
    if(u.protocol==='https:'&&u.hostname==='steamcommunity.com'&&/^\/(?:sharedfiles|workshop)\/filedetails\/?$/.test(u.pathname))
      return valid(u.searchParams.get('id')||'');
  }catch{}
  return '';
}
function allowed(name){
  return /\.(vpk|txt|kv3)$/i.test(name)&&!/^publish_data\.txt$/i.test(name)&&!/_vanity\.vpk$/i.test(name);
}
// When granted a Steam library, descend only into the three CS2 content locations.
const game='common/Counter-Strike Global Offensive/game/csgo/';
const locations=[game+'maps',game+'annotations/local','workshop/content/730'];
function rootsFor(name){
  switch(name.toLowerCase()){
    case 'steamapps':return locations;
    case 'csgo':return ['maps','annotations/local'];
    case 'counter-strike global offensive':return ['game/csgo/maps','game/csgo/annotations/local'];
    case 'workshop':return ['content/730'];
    case 'steam':case 'steamlibrary':return locations.map(x=>'steamapps/'+x);
    default:return [''];
  }
}
function relevant(path){
  const [base,...pathParts]=path.split('/');
  return allowed(pathParts.at(-1)||base)&&rootsFor(base).some(p=>!p||pathParts.join('/').toLowerCase().startsWith(p.toLowerCase()+'/'));
}
async function directory(root,signal){
  const entries=[];
  async function visit(dir,path,depth){
    if(depth>5)return;
    for await(const child of dir.values()){
      signal?.throwIfAborted();
      if(child.kind==='directory'){
        if(!/^(maps|editor|prefabs)$/i.test(dir.name)&&!child.name.startsWith('.'))await visit(child,path+'/'+child.name,depth+1);
      }else if(allowed(child.name)){
        if(entries.length>=5000)throw Error('Choose a smaller folder or just the matching items.');
        entries.push({path:path+'/'+child.name,file:await child.getFile()});
      }
    }
  }
  for(const path of rootsFor(root.name)){
    let dir=root;
    try{
      if(path)for(const part of path.split('/'))dir=await dir.getDirectoryHandle(part);
    }catch(e){if(e.name==='NotFoundError')continue;throw e}
    await visit(dir,root.name+(path?'/'+path:''),0);
  }
  return entries;
}
function packages(entries){
  const map=new Map();
  for(const {file,path} of entries){
    if(!/\.vpk$/i.test(file.name))continue;
    const k=path.toLowerCase().replace(/_(dir|\d{3})\.vpk$/,'.vpk');
    if(!map.has(k))map.set(k,[]);
    map.get(k).push(file);
  }
  return [...map.values()];
}
async function inventory(entries,options={}){
  const {signal,id,progress=()=>{}}=options;
  const guides=[],issues=[],maps=new Map(),partSets=packages(entries),keys=new Map();
  let total=0;
  for(const {file,path} of entries){
    signal?.throwIfAborted();
    if(!/\.(txt|kv3)$/i.test(file.name)||!allowed(file.name))continue;
    const source=path.split('/').slice(-2,-1)[0]||'';
    const workshop=itemId(source);
    if(id&&workshop&&id!==workshop)continue;
    try{
      if(file.size>4194304)throw Error('Over the 4 MB guide limit.');
      const text=await file.text();
      if(!/MapAnnotationNode\d+\s*=|^\s*MapName\s*=/m.test(text))continue;
      const g=Flight.parse(text);
      g.origin=workshop?'Workshop':g.workshop?'Local copy':'Local file';
      g.workshop=workshop||g.workshop;
      if(id&&g.workshop!==id)continue;
      g.label=file.name;
      g.key=['Auto',g.map,g.workshop||source,file.name].filter(Boolean).join(' · ');
      // A local edit and a subscribed guide can have identical Steam IDs and filenames.
      const copy=1+(keys.get(g.key)||0);keys.set(g.key,copy);
      if(copy>1)g.key+=' · Copy '+copy;
      guides.push(g);total+=g.rows.length;
    }catch(e){issues.push({label:file.name,issue:e.message})}
    if(guides.length>maxGuides||total>maxThrows)throw Error('Choose fewer guides per scan (256 guides or 16,000 throws).');
  }
  if(!guides.length)return {guides,issues,maps,total};
  // Prefer the installed, named game map. Numeric Workshop packages require their own directory lookup.
  const needed=new Set(guides.map(g=>g.map));
  const exact=[],other=[];
  for(const files of partSets){
    const base=files.find(f=>!/_\d{3}\.vpk$/i.test(f.name))?.name.toLowerCase().replace(/(_dir)?\.vpk$/,'');
    (needed.has(base)?exact:other).push(files);
  }
  async function probe(groups,missing){
    for(const files of groups){
      signal?.throwIfAborted();
      try{
        const {name}=await LabMap.fromPackage(files,true);
        if(!missing.has(name))continue;
        if(!maps.has(name))maps.set(name,[]);
        maps.get(name).push(files);
      }catch(e){
        if(groups===exact||partSets.length<6)issues.push({label:files[0].name,issue:e.message});
      }
    }
  }
  progress('Matching '+guides.length+' guides to installed maps…',0,total);
  await probe(exact,needed);
  const missing=new Set([...needed].filter(name=>!maps.has(name)));
  if(missing.size)await probe(other,missing);
  guides.sort((a,b)=>a.map.localeCompare(b.map)||Number(!a.workshop)-Number(!b.workshop)||a.key.localeCompare(b.key));
  return {guides,issues,maps,total};
}
function signature(r){
  return JSON.stringify([r.pos,r.pitch,r.yaw,r.type,r.jump,r.crouch,r.strength,r.move,r.direction,r.distance,r.speed,r.goal]);
}
function screen(guide,checks,seen){
  if(checks.length!==guide.rows.length)throw Error('Incomplete simulation results.');
  const accepted=[],excluded=[];
  for(const [i,row] of guide.rows.entries()){
    const check=checks[i],key=signature(row);
    const reason=!check.passed?check.reason:seen.has(key)?'Duplicate':'';
    if(reason)excluded.push({title:row.title,index:i+1,reason,offset:check.error,attempts:check.runs,successes:check.hits});
    else{seen.add(key);accepted.push(row)}
  }
  return {accepted,excluded};
}
async function run(entries,options){
  const {runner,signal,progress=()=>{}}=options;
  const {guides,issues,maps,total}=await inventory(entries,options);
  const records=[],report=[...issues];
  let done=0,added=0,skipped=0,bytes=0;
  for(const map of new Set(guides.map(g=>g.map))){
    signal?.throwIfAborted();
    const group=guides.filter(g=>g.map===map),choices=maps.get(map),seen=new Set();
    let engine,physics,issue;
    try{
      if(!choices?.length)throw Error('Missing '+map+'.vpk. Add the maps folder and retry.');
      if(choices.length!==1)throw Error('Multiple versions of '+map+'. Select one package.');
      progress('Preparing '+map+'…',done,total);
      const src=await LabMap.fromPackage(choices[0]);
      if(src.name!==map)throw Error('Map changed since scanning. Select it again.');
      physics=src.physics;
      if(bytes+physics.byteLength>512*1048576)throw Error('Split this scan into smaller groups of maps.');
      signal?.throwIfAborted();
      engine=runner();
      await engine.call({op:'load',physics,guide:{map,rows:[],skipped:0}});
    }catch(e){issue=e.message}
    let used=false;
    try{
      for(const g of group){
        signal?.throwIfAborted();
        const {key,label,workshop,rows}=g,info={key,label,map,workshop,origin:g.origin,count:rows.length,skipped:g.skipped};
        skipped+=g.skipped;
        try{
          if(issue)throw Error(issue);
          const checks=[];
          for(let i=0;i<rows.length;i+=16){
            signal?.throwIfAborted();
            progress(map+' · '+label,done+i,total);
            checks.push(...await engine.call({op:'audit',rows:rows.slice(i,i+16)}));
          }
          const {accepted,excluded}=screen(g,checks,seen);
          report.push({...info,excluded,added:accepted.length});
          if(accepted.length){
            used=true;added+=accepted.length;
            records.push({...info,physics,accepted});
          }
        }catch(e){report.push({...info,issue:e.message})}
        done+=rows.length;
      }
    }finally{engine?.close()}
    if(used)bytes+=physics.byteLength;
  }
  signal?.throwIfAborted();
  progress('Finished',total,total);
  return {records,report,added,total,skipped,bytes};
}
// Monitor only the selected app's item folder. Steam performs all downloads.
async function installedGuide(handle,id,signal){
  if(!id||itemId(id)!==id)return [];
  let dir=handle;
  const paths={steamapps:'workshop/content/730',steam:'steamapps/workshop/content/730',
    steamlibrary:'steamapps/workshop/content/730',workshop:'content/730','730':''};
  const base=paths[dir.name.toLowerCase()];if(typeof base!=='string')return [];
  try{
    for(const part of [...base.split('/').filter(Boolean),id])dir=await dir.getDirectoryHandle(part);
    const candidates=await directory(dir,signal);
    return candidates.filter(e=>/\.(txt|kv3)$/i.test(e.file.name)&&e.file.size>0);
  }catch(e){if(e.name==='NotFoundError')return [];throw e}
}
return {itemId,directory,relevant,allowed,locations,inventory,run,screen,installedGuide};
})();
if(typeof module!=='undefined')module.exports=AutoLab;
