#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Node 24+. Build a private, file:// Guide Lab from a Steam library. No network or Steam account needed.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const src=path.resolve(__dirname,'../site');
global.Flight=require(src+'/lab-sim.js');
global.LabMap=require(src+'/lab-map.js');
global.fzstd=require(src+'/fzstd.js');
const auto=require(src+'/lab-auto.js');
const [steamapps,output,...extra]=process.argv.slice(2);
if(!steamapps||!output){
  console.error('Usage: node tools/autotest.cjs <steamapps> <new-private-folder> [other guide folders ...]');
  process.exit(2);
}
const dest=path.resolve(output);
async function files(){
  const found=[];
  async function visit(base,relative,depth=0,direct=false){
    if(depth>5||!fs.existsSync(path.join(base,relative)))return;
    for(const dir of fs.readdirSync(path.join(base,relative),{withFileTypes:true})){
      const rel=path.join(relative,dir.name);
      if(dir.isDirectory()&&!dir.name.startsWith('.')&&path.basename(relative)!=='maps')await visit(base,rel,depth+1,direct);
      if(!dir.isFile()||!auto.allowed(dir.name))continue;
      const file=await fs.openAsBlob(path.join(base,rel));
      found.push({direct,path:rel.split(path.sep).join('/'),file:Object.assign(file,{name:dir.name})});
    }
  }
  for(const name of auto.locations)await visit(steamapps,name);
  for(const folder of extra)await visit(path.dirname(folder),path.basename(folder),0,true);
  return found;
}
function runner(){
  let sweep;
  return {async call(request){
    if(request.op==='load'){
      sweep=Flight.index(LabMap.tris(LabMap.decode(request.physics)));
    }else return request.rows.map(row=>Flight.audit(row,sweep));
  },close(){sweep=null}};
}
(async()=>{
  if(dest===src||dest.startsWith(src+path.sep)||fs.existsSync(dest))throw Error('Choose a new private folder outside site/.');
  const id=process.env.THROWLINE_ITEM||'';
  if(id&&auto.itemId(id)!==id)throw Error('Invalid Workshop item ID.');
  let entries=await files();
  const preferred=process.env.THROWLINE_DOWNLOADS;
  if(preferred&&id){
    // Use the exact copy just downloaded. Retain the installed map packages.
    const extraPaths=entries.filter(e=>e.direct);
    const requestedMaps=extraPaths.filter(e=>/\.vpk$/i.test(e.file.name));
    entries=entries.filter(e=>e.direct||(!requestedMaps.length&&/\.vpk$/i.test(e.file.name)));
  }
  let label='';
  const {records,report,total,added,skipped,bytes}=await auto.run(entries,{runner,id,progress(s,n,max){
    if(label!==s){label=s;console.log(n+'/'+max,s)}
  }});
  if(id&&!total)throw Error('Steam did not provide a usable CS2 text guide for this item. Choose a Workshop grenade guide as the first item.');
  fs.mkdirSync(dest,{mode:0o700});
  const save=(file,data)=>fs.writeFileSync(path.join(dest,file),data,{mode:0o600,flag:'wx'});
  const maps=new Set();
  for(const record of records){
    const {map,physics}=record;
    if(!maps.has(map)){
      maps.add(map);
      save(map+'.physics.js','window.localPhysics="'+Buffer.from(physics).toString('base64')+'";\n');
    }
    delete record.physics;record.privateMap=true;
  }
  save('results.json',JSON.stringify({total,added,skipped,report},null,2));
  save('selection.js','window.localSelection='+JSON.stringify({records,report,total,added,skipped})+';\n');
  for(const file of fs.readdirSync(src).filter(n=>/^(?:lab[\w-]*\.(?:css|js)|mark\.svg|fzstd\.js|licenses\.html)$/.test(n)))
    save(file,fs.readFileSync(path.join(src,file)));
  const main=['../Throwline-CS2/index.html','../../Throwline-CS2/index.html','../desktop/index.html']
    .find(rel=>fs.existsSync(path.resolve(dest,rel)))||'lab.html';
  const page=fs.readFileSync(src+'/lab.html','utf8').replaceAll('href="index.html"','href="'+main+'"')
    .replace('<script defer src="lab.js">','<script defer src="selection.js"></script><script defer src="lab.js">');
  save('lab.html',page);
  require('./pack.cjs')(dest,path.join(dest,'Guides.throwline'));
  console.log({maps:maps.size,sources:records.length,total,added,skipped,bytes});
  console.log('Private copy, keep outside published files:',path.join(dest,'lab.html'));
})().catch(err=>{console.error(err.message);process.exitCode=1});
