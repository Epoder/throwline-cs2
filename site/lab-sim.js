// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
const Flight=(()=>{
const rad=Math.PI/180;
function parse(text){
  if(text.length>4*1024*1024)throw Error('Choose a guide smaller than 4 MB.');
  const map=text.match(/^\s*MapName\s*=\s*"([^"]+)"/m)?.[1]?.toLowerCase();
  if(!map||!/^[a-z0-9_-]{1,96}$/.test(map))throw Error('Choose a CS2 text guide with a MapName field.');
  const nodes=text.split(/^\s*MapAnnotationNode\d+\s*=\s*\{/m).slice(1);
  if(nodes.length>12000)throw Error('Too many annotations for one guide.');
  const mains=new Map(),dests=new Map(),aims=[],ambiguous=new Set();
  let skipped=0;
  for(const node of nodes){
    if(/^\s*Enabled\s*=\s*false/m.test(node))continue;
    const props=Object.create(null),notes=[];
    for(const [,key,value] of node.matchAll(/^\s*(\w+)\s*=\s*"((?:[^"\\]|\\.)*)"/gm)){
      if(key==='Text')notes.push(value.replace(/\\[rn]/g,' ').replace(/\\"/g,'"').trim().slice(0,600));
      else props[key]=value;
    }
    function vec(key){
      const raw=node.match(new RegExp('\\b'+key+'\\s*=\\s*\\[([^\\]]+)\\]'))?.[1];
      if(!raw)return null;
      const v=raw.split(',').map(s=>s.trim()?Number(s):NaN);
      return v.length===3&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<100000)?v:null;
    }
    const p={pos:vec('Position'),ang:vec('Angles'),title:notes[0]||'',note:notes[1]||'',type:props.GrenadeType,
      jump:/\bJumpThrow\s*=\s*true/.test(node),master:props.MasterNodeId};
    if(props.SubType==='main'&&props.Type==='grenade'&&props.Id){
      if(mains.has(props.Id))ambiguous.add(props.Id);
      mains.set(props.Id,p);
    }
    if(props.Type==='grenade'&&props.SubType==='aim_target')aims.push(p);
    if(props.Type==='grenade'&&props.SubType==='destination'){
      const r=Number(node.match(/\bDistanceThreshold\s*=\s*([0-9.]+)/)?.[1]);
      p.radius=r>0&&r<10000?r:null;
      if(!p.pos||dests.has(p.master))dests.set(p.master,null);
      else dests.set(p.master,p);
    }
  }
  const rows=[];
  for(const a of aims){
    const m=mains.get(a.master),goal=dests.get(a.master);
    if(ambiguous.has(a.master)||!m?.pos||!a.ang||Math.abs(a.ang[0])>90||Math.abs(a.ang[1])>360||!['smoke','he','flash','molotov','incendiary','fire'].includes(m.type)){
      skipped++;continue;
    }
    const note=[...new Set([m.note,a.title!==m.title?a.title:'',a.note].filter(Boolean))].join(' · ');
    const how=(a.note||m.note).toLowerCase().replace(/\s+/g,' ');
    const release=how.split(/\bthen\b/).at(-1);
    const jump=m.jump||a.jump||/jump|\bjt\b/.test(release),crouch=/crouch|duck/.test(release);
    const strength=/m1\s*\+\s*m2|m2\s*\+\s*m1|both|left and right/.test(how)?.5:/m2|right[- ]?click|underhand/.test(how)?0:1;
    const move=/\brun/.test(how)?'run':/\bwalk/.test(how)?'walk':/\bstep|\b[wasd]\s*[-+]|strafe/.test(how)?'step':'still';
    const direction=/\bleft\b(?![- ]?(click|and right))|\ba\s*[-+]/.test(how)?90:/\bright\b(?![- ]?click)|\bd\s*[-+]/.test(how)?-90:/\bback|\bs\s*[-+]/.test(how)?180:0;
    const review=/\b(?:break|glass|unbroken|first|after|then|until|sideways|release here|move (?:left|right|back))\b|(?:run\w*|walk\w*)\s*\//i.test(how);
    rows.push({title:m.title||a.title||m.type,type:m.type,note,pos:m.pos,pitch:a.ang[0],yaw:a.ang[1],goal:goal?.pos||null,
      radius:goal?.radius||80,defaultRadius:!goal?.radius,jump,crouch,strength,move,direction,review,
      distance:{still:0,run:60,walk:24,step:5}[move],speed:{still:0,run:245,walk:116,step:24}[move]});
  }
  if(!rows.length)throw Error('No usable grenade aim targets in this guide. Select the local annotation .txt file.');
  if(rows.length>1500)throw Error('Use a smaller guide (up to 1,500 throws).');
  const workshop=text.match(/^\s*WorkshopSubmissionID\s*=\s*"([1-9]\d{0,19})"/m)?.[1]||'';
  return {map,rows,skipped,workshop};
}
// Spatial index for broad-phase queries. Very large faces stay in a separate list.
function index(mesh){
  const cells=new Map(),large=[],key=(x,y,z)=>x+65536*y+4294967296*z;
  const cell=x=>Math.floor(x/80);
  const mark=new Uint32Array(mesh.length/9);let query=0,refs=0;
  for(let i=0;i<mesh.length;i+=9){
    const x0=cell(Math.min(mesh[i],mesh[i+3],mesh[i+6])),x1=cell(Math.max(mesh[i],mesh[i+3],mesh[i+6]));
    const y0=cell(Math.min(mesh[i+1],mesh[i+4],mesh[i+7])),y1=cell(Math.max(mesh[i+1],mesh[i+4],mesh[i+7]));
    const z0=cell(Math.min(mesh[i+2],mesh[i+5],mesh[i+8])),z1=cell(Math.max(mesh[i+2],mesh[i+5],mesh[i+8]));
    const n=(x1-x0+1)*(y1-y0+1)*(z1-z0+1);
    if(n>128){large.push(i);if(large.length>16000)throw Error('Too many oversized faces.');continue}
    if((refs+=n)>16000000)throw Error('Map too complex for this browser.');
    for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)for(let z=z0;z<=z1;z++){
      const id=key(x,y,z);
      let list=cells.get(id);
      if(!list)cells.set(id,list=[]);list.push(i);
    }
  }
  return function sweep(p,delta){
    const [px,py,pz]=p,[dx,dy,dz]=delta;
    const ax=Math.min(px,px+dx)-2,bx=Math.max(px,px+dx)+2;
    const ay=Math.min(py,py+dy)-2,by=Math.max(py,py+dy)+2;
    const az=Math.min(pz,pz+dz)-2,bz=Math.max(pz,pz+dz)+2;
    let t=1,nx=0,ny=0,nz=0;
    query++;
    function consider(i){
      if(mark[i/9]===query)return;
      mark[i/9]=query;
      const x=mesh[i],y=mesh[i+1],z=mesh[i+2],u=mesh[i+3],v=mesh[i+4],w=mesh[i+5],r=mesh[i+6],s=mesh[i+7],q=mesh[i+8];
      if(ax>Math.max(x,u,r)||bx<Math.min(x,u,r)||ay>Math.max(y,v,s)||by<Math.min(y,v,s)||az>Math.max(z,w,q)||bz<Math.min(z,w,q))return;
      // Continuous SAT, using a moving 4-unit box and the 13 triangle/box axes.
      let enter=-Infinity,leave=t,ex,ey,ez;
      function axis(a,b,c){
        if(a*a+b*b+c*c<1e-10)return true;
        const vel=dx*a+dy*b+dz*c,extent=2*(Math.abs(a)+Math.abs(b)+Math.abs(c));
        const l=(x-px)*a+(y-py)*b+(z-pz)*c,m=(u-px)*a+(v-py)*b+(w-pz)*c,h=(r-px)*a+(s-py)*b+(q-pz)*c;
        const lo=Math.min(l,m,h)-extent,hi=Math.max(l,m,h)+extent;
        if(Math.abs(vel)<1e-7)return lo<=0&&hi>=0;
        const start=(vel<0?hi:lo)/vel;
        if(start>enter){
          enter=start;
          const sign=vel>0?-1:1;ex=sign*a;ey=sign*b;ez=sign*c;
        }
        leave=Math.min(leave,(vel<0?lo:hi)/vel);
        return leave>0&&enter<=leave;
      }
      const edge=(a,b,c)=>axis(0,-c,b)&&axis(c,0,-a)&&axis(-b,a,0);
      if(!axis((v-y)*(q-z)-(w-z)*(s-y),(w-z)*(r-x)-(u-x)*(q-z),(u-x)*(s-y)-(v-y)*(r-x)))return;
      if(!axis(1,0,0)||!axis(0,1,0)||!axis(0,0,1)||!edge(u-x,v-y,w-z)||!edge(r-u,s-v,q-w)||!edge(x-r,y-s,z-q))return;
      if(enter>=-.0001&&enter<t){
        t=Math.max(0,enter);const len=Math.hypot(ex,ey,ez);nx=ex/len;ny=ey/len;nz=ez/len;
      }
    }
    for(let x=cell(ax);x<=cell(bx);x++)for(let y=cell(ay);y<=cell(by);y++)for(let z=cell(az);z<=cell(bz);z++){
      const group=cells.get(key(x,y,z));if(group)for(const i of group)consider(i);
    }
    for(const i of large)consider(i);
    return {t,n:[nx,ny,nz]};
  };
}
const plus=(p,d,s=1)=>[p[0]+s*d[0],p[1]+s*d[1],p[2]+s*d[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function simulate(e,sweep){
  const y=e.yaw*rad,a=(e.pitch-10+Math.abs(e.pitch)/9)*rad,f=(e.yaw+e.direction)*rad;
  const dir=[Math.cos(y)*Math.cos(a),Math.sin(y)*Math.cos(a),-Math.sin(a)];
  const walk=[Math.cos(f),Math.sin(f),0],step=plus(e.pos,walk,e.distance);
  const eye=plus(step,[0,0,1],(e.crouch?46:64)+(e.jump?25.887:0)+12*e.strength-12);
  for(const z of [22,44,e.crouch?45:62]){
    if(e.distance&&sweep(plus(e.pos,[0,0,z]),walk.map(x=>x*e.distance)).t<1)return {status:'Blocked',points:[e.pos],hits:[]};
  }
  if(e.jump&&sweep(plus(step,[0,0,e.crouch?46:64]),[0,0,26]).t<1)return {status:'Blocked',points:[e.pos],hits:[]};
  const room=sweep(eye,dir.map(x=>x*22)).t*22;
  if(room<6)return {status:'Blocked',points:[e.pos],hits:[]};
  let pos=plus(eye,dir,room-6);
  let speed=plus(dir.map(x=>x*675*(e.strength*.7+.3)),walk,e.speed*1.25);
  if(e.jump)speed[2]+=218.86838*1.25;
  const smoke=e.type==='smoke',fire=['incendiary','molotov','fire'].includes(e.type);
  const ticks=smoke?640:fire?132:104,dt=1/64,hits=[],points=[pos];
  let settled=false,time=0;
  for(let k=0;k<ticks;k++){
    const d=speed.map(x=>x*dt);d[2]-=160*dt*dt;speed[2]-=320*dt;
    const {t,n}=sweep(pos,d);pos=plus(pos,d,t);time=(k+t)*dt;
    if(t<1){
      points.push(pos);hits.push(pos);
      if(fire&&n[2]>.866){settled=true;break}
      speed=plus(speed,n,-2*dot(speed,n)).map(x=>x*.45);
      if(n[2]>.7){
        const len=Math.hypot(...speed),cos=dot(speed,n)/len;
        if(len*len>96000&&cos>.5)speed=speed.map(x=>x*(1.5-cos));
        if(Math.hypot(...speed)<20){settled=true;break}
      }
      pos=plus(pos,n,.002);
      const rest=speed.map(x=>x*dt*(1-t));pos=plus(pos,rest,sweep(pos,rest).t);
    }
    if(k%2===0)points.push(pos);
  }
  points.push(pos);
  const error=e.goal?Math.hypot(...plus(pos,e.goal,-1)):null;
  const status=smoke&&!settled?'Unsettled':!e.goal?'No target':error<=e.radius?'In range':'Outside';
  return {points,hits,pos,time,error,status};
}
// A hit by itself is insufficient. Repeat the original throw without correcting it toward the goal.
function audit(row,sweep,nominal=simulate(row,sweep)){
  const radius=Math.min(row.radius,80);
  const variants=[[0,0,0],[.1,0,0],[-.1,0,0],[0,.1,0],[0,-.1,0]];
  if(row.move!=='still')variants.push([0,0,1],[0,0,-1]);
  const result={status:nominal.status,error:nominal.error,passed:false,reason:nominal.status,
    hits:0,runs:0,total:variants.length,radius,worst:null,trials:[]};
  if(!row.goal){result.reason='No target';return result}
  if(row.review){result.reason='Manual setup';return result}
  if(!Number.isFinite(radius)||radius<=0){result.reason='Invalid radius';return result}
  for(const [dp,dy,dt] of variants){
    const flight=result.runs===0?nominal:simulate({...row,pitch:row.pitch+dp,yaw:row.yaw+dy,
      distance:Math.max(0,row.distance+dt*row.speed/64)},sweep);
    result.runs++;
    if(Number.isFinite(flight.error))result.worst=Math.max(result.worst||0,flight.error);
    const hit=flight.status==='In range'&&Number.isFinite(flight.error)&&flight.error<=radius;
    const label=dp?'Pitch '+(dp>0?'+':'')+dp+'°':dy?'Yaw '+(dy>0?'+':'')+dy+'°':
      dt>0?'1 tick later':dt<0?'1 tick earlier':'Original';
    result.trials.push({label,hit,pos:flight.pos,error:flight.error,status:hit?'In range':flight.status==='In range'?'Outside':flight.status});
    if(hit){
      result.hits++;
    }else if(result.runs===1){
      if(flight.status==='In range')result.reason='Outside';
      return result;
    }
  }
  result.passed=result.hits===result.total;
  result.reason=result.passed?'Passed':'Sensitive';
  return result;
}
return {parse,index,simulate,audit};
})();
if(typeof module!=='undefined')module.exports=Flight;
