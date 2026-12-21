// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
// A .throwline file is a length-prefixed JSON manifest, then compressed physics
// blocks in manifest order. Treat every input as data and retest before placement.
async function openLocalPack(file){
  function check(ok){if(!ok)throw Error('Invalid or incomplete Throwline collection.')}
  const valid=s=>typeof s==='string'&&s.length<=4096;
  function vec(v){return Array.isArray(v)&&v.length===3&&v.every(x=>Number.isFinite(x)&&Math.abs(x)<100000)}
  function number(n,max){return Number.isFinite(n)&&Math.abs(n)<=max}
  function row(r){
    check(r&&valid(r.title)&&valid(r.note)&&vec(r.pos)&&vec(r.goal));
    check(number(r.pitch,90)&&number(r.yaw,360)&&number(r.strength,1)&&r.strength>=0&&number(r.direction,360));
    check(['smoke','he','flash','molotov','incendiary','fire'].includes(r.type)&&['still','walk','step','run'].includes(r.move));
    check(number(r.radius,10000)&&r.radius>0&&number(r.distance,500)&&r.distance>=0&&number(r.speed,400)&&r.speed>=0);
    check(typeof r.jump==='boolean'&&typeof r.crouch==='boolean'&&typeof r.review==='boolean');
    const {title,note,pos,goal,pitch,yaw,strength,direction,type,move,radius,distance,speed,jump,crouch,review}=r;
    return {title,note,pos,goal,pitch,yaw,strength,direction,type,move,radius,distance,speed,jump,crouch,review};
  }
  check(file.size>8&&file.size<545*1048576);
  const bytes=new DataView(await file.slice(0,8).arrayBuffer());
  check(bytes.getUint32(0)===0x544c3031);
  let offset=8+bytes.getUint32(4,true);
  check(offset<=32*1048576+8&&offset<file.size);
  const {sizes,records}=JSON.parse(await file.slice(8,offset).text());
  const blocks=new Map(),keys=new Set();
  for(const [map,length] of Object.entries(sizes)){
    check(/^[a-z0-9_-]{1,96}$/.test(map)&&Number.isSafeInteger(length)&&length>0&&length<=160*1048576);
    blocks.set(map,file.slice(offset,offset+length));offset+=length;
  }
  check(offset===file.size&&Array.isArray(records)&&records.length>0&&records.length<=256);
  let total=0;
  const data=records.map(g=>{
    const {map,label,key,workshop,accepted}=g;
    check(blocks.has(map)&&valid(label)&&valid(key)&&key.startsWith('Auto · '+map+' · ')&&!keys.has(key));
    check(!workshop||typeof workshop==='string'&&/^[1-9]\d{0,19}$/.test(workshop));
    check(Array.isArray(accepted)&&accepted.length>0&&accepted.length<=1500);
    keys.add(key);total+=accepted.length;check(total<=16000);
    return {map,label,key,workshop:workshop||'',origin:'Private collection',accepted:accepted.map(row)};
  });
  let current,physics;
  return {data,resolve:async g=>{
    if(current!==g.map){
      physics=new Uint8Array(await blocks.get(g.map).arrayBuffer());current=g.map;
    }
    return {...g,physics};
  }};
}
