#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// Bundle a private desktop selection for import in a different browser. Never run its JS.
'use strict';
const fs=require('node:fs'),path=require('node:path');
function literal(src,prop){
  const prefix='window.'+prop+'=';
  if(!src.startsWith(prefix)||!src.trimEnd().endsWith(';'))throw Error('Invalid collection');
  return JSON.parse(src.trimEnd().slice(prefix.length,-1));
}
function pack(dir,file){
  const {records}=literal(fs.readFileSync(path.join(dir,'selection.js'),'utf8'),'localSelection');
  if(!records.length)return;
  const parts=[],sizes={};
  for(const g of records){
    if(!/^[a-z0-9_-]{1,96}$/.test(g.map))throw Error('Invalid map');
    if(Object.hasOwn(sizes,g.map))continue;
    const blob=literal(fs.readFileSync(path.join(dir,g.map+'.physics.js'),'utf8'),'localPhysics');
    const data=Buffer.from(blob,'base64');
    sizes[g.map]=data.length;parts.push(data);
  }
  const header=Buffer.from(JSON.stringify({sizes,records}));
  if(header.length>32*1024*1024)throw Error('Collection metadata too large');
  const bytes=Buffer.alloc(8);bytes.write('TL01');bytes.writeUInt32LE(header.length,4);
  const out=fs.openSync(file,'wx',0o600);
  try{for(const chunk of [bytes,header,...parts])fs.writeFileSync(out,chunk)}
  finally{fs.closeSync(out)}
}
module.exports=pack;
if(require.main===module)pack(process.argv[2],process.argv[3]);
