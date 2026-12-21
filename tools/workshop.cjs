#!/usr/bin/env node
// SPDX-License-Identifier: GPL-3.0-or-later
// SteamCMD is optional. Only downloads requested public CS2 items via Steam's anonymous client.
'use strict';
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawnSync}=require('node:child_process');
const {itemId}=require('../site/lab-auto.js');
function run(){
  const [steamapps,output,guide,map,...extra]=process.argv.slice(2);
  if(!steamapps||!output||!guide||extra.length)throw Error('Usage: node tools/workshop.cjs <steamapps> <new-private-folder> <guide URL or ID> [map URL or ID]');
  const ids=[guide,map].filter(Boolean).map(itemId);
  if(ids.some(id=>!id)||ids.length!==new Set(ids).size)throw Error('Use a valid guide URL or numeric ID and a separate, optional map ID.');
  if(!fs.existsSync(steamapps)||fs.existsSync(output))throw Error('Choose a Steam library and an unused output path.');
  const cache=path.resolve(process.env.THROWLINE_CACHE||path.join(os.homedir(),'.cache','throwline-workshop'));
  const client=process.env.STEAMCMD||'steamcmd';
  const work=path.join(cache,'downloads'),home=path.join(cache,'home');
  for(const dir of [home,work])fs.mkdirSync(dir,{mode:0o700,recursive:true});
  const folders=ids.map(id=>path.join(work,'steamapps','workshop','content','730',id));
  const result=spawnSync(client,['+force_install_dir',work,'+login','anonymous',
    ...ids.flatMap(id=>['+workshop_download_item','730',id]),'+quit'],
    {env:{...process.env,HOME:home,XDG_DATA_HOME:path.join(home,'.local','share')},
      timeout:1200000,encoding:'utf8',maxBuffer:4*1024*1024});
  if(result.error)throw Error('SteamCMD could not run. Set STEAMCMD to the path of a working SteamCMD installation. '+result.error.message);
  if(result.status!==0||ids.some((id,i)=>!fs.existsSync(folders[i])||!result.stdout.includes('Success. Downloaded item '+id+' ')))
    throw Error('Steam did not confirm the requested download. Check the IDs and public access or subscribe in Steam and scan the installed files.');
  if(map&&!fs.readdirSync(folders[1]).some(n=>/\.vpk$/i.test(n)))throw Error('The second Workshop item must be a CS2 map VPK.');
  console.log('Downloaded from Steam. Matching and testing the guide…');
  const build=spawnSync(process.execPath,[path.join(__dirname,'autotest.cjs'),steamapps,output,...folders],
    {stdio:'inherit',env:{...process.env,THROWLINE_ITEM:ids[0],THROWLINE_DOWNLOADS:'1'}});
  if(build.error)throw build.error;
  process.exitCode=build.status||0;
  if(build.signal)throw Error('Simulation stopped.');
}
try{run()}catch(e){console.error(e.message);process.exitCode=1}
