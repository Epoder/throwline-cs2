// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
const inWorker=typeof importScripts==='function';
if(inWorker)importScripts('fzstd.js','lab-map.js','lab-sim.js','lab-render.js');
const LabEngine=(()=>{
// A small original practice space lets people try the controls without downloading game files.
function demo(){
  const corners=[],mats=[];
  function box(x,y,z,X,Y,Z,m=0){
    const vertices=Array.from({length:8},(_,i)=>[i&1?X:x,i&2?Y:y,i&4?Z:z]);
    for(const [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[1,3,7,5],[0,4,6,2],[0,1,5,4],[2,6,7,3]]){
      for(const i of [a,b,c,a,c,d])corners.push(...vertices[i]);mats.push(m,m);
    }
  }
  box(-400,-440,-52,1540,500,0,1);
  box(-400,-440,0,-380,500,265);
  box(1510,-440,0,1540,500,335);
  box(-380,480,0,1510,500,325);box(-380,-440,0,1510,-420,415);
  for(const [x,y,z] of [[250,142,265],[370,-470,302],[730,-172,160],[1080,110,305]]){
    box(x,y,0,x+245,y+260,z,2);box(x-9,y-9,z,x+254,y+269,z+14,4);
    box(x+23,y+42,z+14,x+70,y+80,z+52,6);
    for(let i=0;i<3;i++){
      const v=y+30+i*81;
      box(x-3,v,z-95,x,v+46,z-30,6);box(x-9,v-6,z-99,x,v+52,z-92,5);
      for(let j=0;j<4;j++)box(x-5,v+j*13,z-90,x-2,v+j*13+3,z-30,3);
      box(x+36+i*70,y-4,z-81,x+82+i*70,y+264,z-25,5);
    }
  }
  for(const [x,y] of [[165,85],[245,85],[245,5],[315,-200],[700,102],[1010,-216]]){
    box(x,y,0,x+68,y+66,68,6);for(let z of [1,61])box(x-2,y-2,z,x+70,y+68,z+6,3);
  }
  const mesh=Float32Array.from(corners);mesh.materials=Uint16Array.from(mats);
  const base={pos:[0,0,0],pitch:-18,yaw:0,jump:false,crouch:false,strength:1,move:'still',direction:0,distance:0,speed:0,radius:80};
  const rows=[
    {...base,title:'Courtyard smoke',type:'smoke',note:'Stand still. Aim above the low roof and release with left click.',goal:[1190,0,2]},
    {...base,title:'High flash',type:'flash',pitch:-12,yaw:5,jump:true,note:'Jumpthrow from the same corner. Check the height of the flash.',goal:[1020,93,500]},
    {...base,title:'Crate bank',type:'he',pitch:6,yaw:24,note:'Bounce off the crate. Try half strength to compare the endpoint.',goal:[480,-90,20]}
  ];
  return {mesh,rows,map:'Courtyard',sample:true,skipped:0};
}
function create(){
let world;
function run(request){
  const {op}=request;
  if(op==='scene'){
    world={mesh:LabMap.tris(LabMap.decode(request.physics))};
    return {};
  }
  if(op==='frame'){
    const {view,row,zoom,slice,meta}=request;
    let cam,points;
    if(view==='radar'){
      const half=meta.scale*512;
      cam={w:1024,h:1024,o:[meta.pos_x+half,meta.pos_y-half,slice],f:[0,0,-1],r:[1,0,0],u:[0,1,0],s:1/meta.scale};
    }else if(view==='spot'){
      world.sweep??=Flight.index(world.mesh);
      const flight=Flight.simulate(row,world.sweep);
      cam=Survey.cameras(row,flight,1,96).plan;
      cam.w=1280;cam.h=720;cam.s*=.83*zoom;
      const a=(row.direction+row.yaw)*Math.PI/180;
      const release=[row.pos[0]+row.distance*Math.cos(a),row.pos[1]+row.distance*Math.sin(a),row.pos[2]];
      if(zoom>1)for(let k=0;k<2;k++)cam.o[k]=row.pos[k]+(cam.o[k]-row.pos[k])/zoom;
      points=[row.pos,release,...flight.points].map(p=>Survey.project(cam,p));
    }else{
      const look=view==='feet'?{...row,pitch:90}:row;
      cam=Survey.cameras(look,{points:[]},zoom,96).aim;
    }
    return {first:Survey.shade(world.mesh,cam),w:cam.w,h:cam.h,points};
  }
  if(op==='load'){
    const data=request.sample?demo():request.guide;
    const mesh=data.mesh||LabMap.tris(LabMap.decode(request.physics));
    const sweep=Flight.index(mesh);
    world={mesh,sweep};
    return {map:data.map,rows:data.rows,skipped:data.skipped,triangles:mesh.length/9};
  }
  if(op==='audit')return request.rows.map(e=>Flight.audit(e,world.sweep));
  if(op==='batch'){
    return request.rows.map(e=>{
      const {status,error}=Flight.simulate(e,world.sweep);return {status,error};
    });
  }
  const {row,zoom,slice}=request;
  const flight=Flight.simulate(row,world.sweep);
  const {aim,plan}=Survey.cameras(row,flight,zoom,slice);
  return {flight,plan,aim,audit:op==='test'?Flight.audit(row,world.sweep,flight):null,first:op==='slice'?null:Survey.shade(world.mesh,aim),
    above:op==='zoom'?null:Survey.shade(world.mesh,plan)};
}
return {run};
}
return {create,...create()};
})();
if(inWorker)self.onmessage=({data})=>{
  try{
    const reply=LabEngine.run(data);
    self.postMessage({reply},[reply.first?.buffer,reply.above?.buffer].filter(Boolean));
  }catch(err){self.postMessage({error:err.message})}
};
if(typeof module!=='undefined')module.exports=LabEngine;
