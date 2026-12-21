// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
const $=id=>document.getElementById(id);
const set=(id,s)=>{$(id).textContent=s};
const coord=p=>p?p.map(n=>n.toFixed(2)).join('  '):'—';
const numeric=['strength','direction','speed','distance','pitch','yaw'];
let pack,rows=[],checks=[],edits=[],index=0,zoom=1,marked=true,last,worker,working=false;
let filterMode='allRows',releaseDirty=false;
const desktop=location.protocol==='file:';
if(!desktop&&window.Worker)worker=new Worker('lab-engine.js');
function compute(data){
  if(!worker)return new Promise((ok,fail)=>setTimeout(()=>{try{ok(LabEngine.run(data))}catch(e){fail(e)}},32));
  return new Promise((ok,fail)=>{
    worker.onmessage=({data})=>data.error?fail(Error(data.error)):ok(data.reply);
    worker.onerror=()=>fail(Error('The map worker stopped. Refresh this page or try a smaller map.'));
    worker.postMessage(data);
  });
}
async function busy(label,task){
  if(working)return;
  working=true;set('status',label);
  $('workspace').inert=true;
  document.querySelectorAll('.actions button,#savedDialog button,#openDialog button,#sample,#picker,#report,#addCurrent').forEach(b=>b.disabled=true);
  try{
    const msg=await task();set('status',msg||'');
  }catch(err){
    const reason=err.message||'Could not read the file.';
    if($('openDialog').open){set('fileError',reason);set('status','')}
    else set('status',reason);
  }finally{
    $('workspace').inert=false;
    document.querySelectorAll('.actions button,#savedDialog button,#openDialog button,#sample,#picker,#report,#addCurrent').forEach(b=>b.disabled=false);
    $('addCurrent').disabled=releaseDirty;
    working=false;
  }
}
function dbRequest(action){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('throwline-guide-lab',1);
    req.onupgradeneeded=()=>req.result.createObjectStore('pairs',{keyPath:'key'});
    req.onerror=()=>reject(req.error);
    req.onsuccess=()=>{
      const db=req.result;
      const tx=db.transaction('pairs','readwrite');
      let result;
      try{result=action(tx.objectStore('pairs'))}catch(err){tx.abort();db.close();reject(err);return}
      tx.oncomplete=()=>{db.close();resolve(result?.result)};
      tx.onabort=()=>{db.close();reject(tx.error)};
    };
  });
}
async function library(){
  const target=$('savedList');target.replaceChildren();
  const keys=await dbRequest(s=>s.getAllKeys());
  if(!keys.length)target.textContent='No saved guides yet. Select “Save passing throws” during auto-test to keep them offline.';
  for(const key of keys){
    const el=document.createElement('div'),name=document.createElement('div'),open=document.createElement('button'),remove=document.createElement('button');
    el.className='saved';name.className='grow';name.textContent=key;
    open.textContent='Open';remove.textContent='Remove';
    open.onclick=()=>busy('Opening saved guide…',async()=>{
      const data=await dbRequest(s=>s.get(key));$('savedDialog').close();
      if(!data)throw Error('This copy is no longer available.');
      await load(data);
    });
    remove.onclick=()=>busy('Removing local copy…',async()=>{
      if(remove.textContent==='Remove'){remove.textContent='Confirm removal';return}
      await dbRequest(s=>s.delete(key));await library();
    });
    el.append(name,open,remove);target.append(el);
  }
  if(!$('savedDialog').open)$('savedDialog').showModal();
}
$('manage').onclick=()=>busy('Checking this browser…',library);
function inputMode(){
  const manual=$('inputMode').value==='manual';
  set('keepText',manual?'Keep these manual coordinates and map physics on this device':'Keep only passing throws and map physics on this device');
  $('fromGuide').hidden=manual;$('fromManual').hidden=!manual;
  $('guide').required=!manual;$('origin').required=$('angles').required=manual;
  set('fileError','');
}
$('inputMode').onchange=inputMode;
function manualThrow(){
  function numbers(key,n){
    const values=$(key).value.trim().split(/\s+/).map(Number);
    if(values.length!==n||values.some(v=>!Number.isFinite(v)||Math.abs(v)>65536))
      throw Error('Enter '+n+' space-separated numbers for '+key+'.');
    return values;
  }
  const [pitch,yaw]=numbers('angles',2);
  if(Math.abs(pitch)>90||Math.abs(yaw)>360)throw Error('Use pitch from −90 to 90 and yaw from −360 to 360.');
  const type=$('grenade').value;
  return {title:'Custom '+type,type,pos:numbers('origin',3),pitch,yaw,goal:$('goal').value.trim()?numbers('goal',3):null,
    radius:80,defaultRadius:true,jump:false,crouch:false,strength:1,move:'still',direction:0,distance:0,speed:0};
}
function openFiles(){
  $('files').reset();set('fileError','');
  inputMode();
  $('vpk').required=!pack?.physics;
  set('reuse',pack?.physics?'Leave blank to reuse '+pack.map+'.':'Select one map or its split parts.');
  $('openDialog').showModal();
}
$('import').onclick=openFiles;
for(const btn of document.querySelectorAll('[data-close]'))btn.onclick=()=>btn.closest('dialog').close();
document.ondragover=event=>event.preventDefault();
document.ondrop=event=>{
  event.preventDefault();if(working||$('savedDialog').open||$('reportDialog').open)return;
  if($('autoDialog').open||[...event.dataTransfer.files].filter(f=>/\.(txt|kv3)$/i.test(f.name)).length>1||
    [...event.dataTransfer.items].some(it=>it.webkitGetAsEntry?.()?.isDirectory)){
    if($('openDialog').open)$('openDialog').close();
    return Workshop.drop(event.dataTransfer);
  }
  if(!$('openDialog').open)openFiles();
  const maps=new DataTransfer(),guides=new DataTransfer();
  for(const f of event.dataTransfer.files){
    if(/\.vpk$/i.test(f.name))maps.items.add(f);
    if(/\.(txt|kv3)$/i.test(f.name))guides.items.add(f);
  }
  if(maps.files.length)$('vpk').files=maps.files;
  if(guides.files.length===1){$('inputMode').value='guide';inputMode();$('guide').files=guides.files}
  set('fileError',guides.files.length>1?'Choose one text guide at a time.':'');
};
$('files').onsubmit=event=>{
  event.preventDefault();
  busy('Reading local files…',async()=>{
    set('fileError','Reading local files…');
    const file=$('guide').files[0],files=[...$('vpk').files],keep=$('remember').checked;
    const manual=$('inputMode').value==='manual'?manualThrow():null;
    if(!manual&&file.size>4194304)throw Error('Guide is larger than 4 MB.');
    const text=manual?'':await file.text(),guide=manual?null:Flight.parse(text);
    const src=files.length?await LabMap.fromPackage(files):{physics:pack?.physics,name:pack?.map};
    if(!src.physics)throw Error('Select a map VPK first.');
    if(guide&&src.name!==guide.map)throw Error('Map mismatch. The guide requires '+guide.map+' and the package contains '+src.name+'.');
    const label=manual?manual.title+' · '+coord(manual.pos)+' · '+manual.pitch+' / '+manual.yaw:file.name;
    const data={map:src.name,text,manual,workshop:guide?.workshop||'',physics:src.physics,label,key:src.name+' · '+label};
    set('fileError','Building the collision view…');
    await load(data);
    $('openDialog').close();
    if(keep){
      const accepted=manual?null:AutoLab.screen(guide,checks,new Set()).accepted;
      if(accepted&&!accepted.length)return 'No throws passed. Nothing was saved. You can still inspect the guide here.';
      const saved=manual?data:{map:data.map,physics:data.physics,label,accepted,key:'Auto · '+data.key,workshop:guide.workshop};
      try{await dbRequest(s=>s.put(saved));return manual?'Saved a copy in this browser.':'Saved '+accepted.length+' passing throws. You are inspecting the full guide.'}
      catch{return 'Opened for this session. This browser could not store the map.'}
    }
  });
};
async function load(data){
  const guide=data.sample?null:data.accepted?{map:data.map,rows:data.accepted,skipped:0}:
    data.manual?{map:data.map,rows:[data.manual],skipped:0}:Flight.parse(data.text);
  const loaded=await compute({op:'load',sample:data.sample,physics:data.physics,guide});
  pack=data;rows=loaded.rows;edits=[];$('query').value='';filterMode='allRows';
  checks=await compute({op:'audit',rows});
  set('source',data.sample?'Sample map':data.accepted?'Auto-tested · Local':'Local map');
  set('map',loaded.map);
  set('file',data.label+' · '+loaded.triangles.toLocaleString()+' triangles'+(loaded.skipped?' · '+loaded.skipped+' unusable aims skipped':''));
  $('file').title=$('file').textContent;
  $('picker').value=data.key||'';
  await select(0);
}
function sample(){return busy('Opening the practice courtyard…',()=>load({sample:true,label:'Try the controls or open your own files'}))}
$('sample').onclick=sample;
function filtered(){
  const term=$('query').value.toLowerCase().trim();
  return rows.map((row,i)=>i).filter(i=>(filterMode==='allRows'||(filterMode==='passes')===!!checks[i]?.passed)&&
    [rows[i].title,rows[i].note,rows[i].type].join(' ').toLowerCase().includes(term));
}
function style(status){return status==='In range'?'inrange':status==='Outside'||status==='Blocked'||status==='Unsettled'?'outside':''}
function list(){
  const group=$('list'),shown=filtered();
  for(const id of ['allRows','passes','review'])$(id).setAttribute('aria-pressed',String(filterMode===id));
  $('empty').hidden=shown.length>0;$('detail').hidden=!shown.length;
  group.replaceChildren();set('count',shown.length);
  for(const i of shown){
    const r=rows[i],button=document.createElement('button'),head=document.createElement('small'),state=document.createElement('b'),title=document.createElement('span');
    button.setAttribute('aria-current',String(i===index));button.dataset.index=i;
    const check=checks[i];
    state.className=check?.passed?'inrange':'outside';state.textContent=check?.reason||'';
    head.append(String(i+1).padStart(2,'0')+' / '+r.type,state);
    const spawn=r.note?.match(/\bspawn\s*#?\s*\d+[a-z]?\b/i)?.[0];
    title.textContent=r.title+(spawn?' · '+spawn:'')+(edits[i]?' *':'');button.title=r.note||r.title;
    button.append(head,title);group.append(button);
    button.onclick=()=>busy('Rendering throw…',()=>select(i));
  }
  if(!shown.length)group.textContent='No matching throws.';
  const all=checks.filter(Boolean),yes=all.filter(r=>r.passed).length;
  set('summary',all.length+' of '+rows.length+' tested · '+yes+' passed · '+(all.length-yes)+' for review');
  $('passBar').hidden=!pack||pack.sample||!yes;
  $('addCurrent').textContent=releaseDirty?'Simulate changes first':'Add '+yes+' passed to maps';
  const selected=group.querySelector('[aria-current=true]');
  if(selected&&(selected.offsetTop<group.scrollTop||selected.offsetTop+selected.offsetHeight>group.scrollTop+group.clientHeight))group.scrollTop=selected.offsetTop-group.clientHeight/2;
}
async function applyFilter(){
  const ids=filtered();
  if(ids.length&&!ids.includes(index))await select(ids[0]);else list();
}
for(const id of ['allRows','passes','review'])$(id).onclick=()=>busy('Updating list…',async()=>{
  filterMode=id;await applyFilter();
});
let searchTimer;
$('query').oninput=()=>{
  list();clearTimeout(searchTimer);
  searchTimer=setTimeout(()=>{if(!working&&!filtered().includes(index))busy('Filtering…',applyFilter)},240);
};
function move(inc){
  const ids=filtered();if(!ids.length)return;
  const i=ids.indexOf(index);
  busy('Rendering throw…',()=>select(ids[i<0?0:(i+inc+ids.length)%ids.length]));
}
$('next').onclick=()=>move(1);$('prev').onclick=()=>move(-1);
document.addEventListener('keydown',e=>{
  if(e.target.matches('input,select')||document.querySelector('dialog[open]')||e.ctrlKey||e.altKey||e.metaKey)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight')move(e.key==='ArrowLeft'?-1:1);
});
function current(){return edits[index]||rows[index]}
function movement(){
  const still=$('move').value==='still';
  for(const key of ['direction','speed','distance'])$(key).disabled=still;
}
$('move').onchange=()=>{
  const move=$('move').value;
  $('distance').value={still:0,run:60,walk:24,step:5}[move];
  $('speed').value={still:0,run:245,walk:116,step:24}[move];
  movement();dirty();
};
async function select(i){
  index=i;zoom=1;$('slice').value=96;set('height','+96');
  const row=current();
  for(const k of [...numeric,'move'])$(k).value=row[k];
  for(const k of ['jump','crouch'])$(k).checked=row[k];
  movement();await render('test');
}
function dirty(){
  releaseDirty=true;
  $('addCurrent').disabled=true;
  $('addCurrent').textContent='Simulate changes first';
  set('reason','Settings changed. Choose Simulate or Test all before importing.');
  set('verdict','Unsaved edits');$('verdict').className='outside';set('trials','');set('why','Showing the last simulated path.');
}
$('tune').oninput=dirty;
async function simulateRelease(){
  const row={...rows[index],move:$('move').value,jump:$('jump').checked,crouch:$('crouch').checked};
  for(const k of numeric)row[k]=Number($(k).value);
  if(row.move==='still')row.speed=row.distance=row.direction=0;
  const previous=edits[index];
  edits[index]=row;
  try{await render('test')}catch(err){edits[index]=previous;throw err}
}
$('tune').onsubmit=ev=>{
  ev.preventDefault();busy('Running simulation…',simulateRelease);
};
$('reset').onclick=()=>busy('Restoring guide values…',()=>{delete edits[index];return select(index)});
$('all').onclick=()=>{
  if(releaseDirty&&!$('tune').reportValidity())return;
  return busy('Testing all throws…',async()=>{
    if(releaseDirty)await simulateRelease();
    checks=await compute({op:'audit',rows:rows.map((r,i)=>edits[i]||r)});await applyFilter();
    return 'Tested '+checks.length+' throws. Only those that hit on every check pass. * marks a custom release.';
  });
};
function reticle(){
  const c=$('aim').getContext('2d');
  c.putImageData(new ImageData(last.first,1280,720),0,0);
  if(!marked)return;
  c.save();c.translate(640,360);
  for(const [color,width] of [['#10161a',7],['#c3fa63',3.5]]){
    c.strokeStyle=color;c.lineWidth=width;c.beginPath();
    for(let n=0;n<4;n++){c.moveTo(6,0);c.lineTo(22,0);c.rotate(Math.PI/2)}
    c.stroke();
  }
  c.beginPath();c.arc(0,0,36,0,Math.PI*2);c.strokeStyle='#121519';c.lineWidth=5;c.stroke();
  c.strokeStyle='#ff69bf';c.lineWidth=2.8;c.stroke();c.restore();
}
let sideView=false,spread=false;
$('scatter').onclick=()=>{
  spread=!spread;$('scatter').setAttribute('aria-pressed',String(spread));plan();
};
function switchView(side){
  sideView=side;
  $('overhead').setAttribute('aria-pressed',String(!side));
  $('profile').setAttribute('aria-pressed',String(side));
  $('cut').hidden=side;$('elevation').hidden=!side;
  $('plan').setAttribute('aria-label',side?'Side view of the flight along the aim direction':'Overhead view of the simulated path and guide target');
  plan();
}
$('profile').onclick=()=>switchView(true);
$('overhead').onclick=()=>switchView(false);
function plan(){
  const c=$('plan').getContext('2d'),{flight:f,plan:cam,above}=last,e=current();
  let xy=p=>Survey.project(cam,p).slice(0,2),scale=cam.s;
  if(sideView){
    const yaw=e.yaw*Math.PI/180;
    const along=p=>(p[0]-e.pos[0])*Math.cos(yaw)+(p[1]-e.pos[1])*Math.sin(yaw);
    const pts=[e.pos,...f.points];if(e.goal)pts.push(e.goal);
    if(spread)for(const t of last.audit.trials)if(t.pos)pts.push(t.pos);
    const x=pts.map(along),z=pts.map(p=>p[2]);
    const lo=Math.min(...x),hi=Math.max(...x),bottom=Math.min(...z),top=Math.max(...z);
    scale=Math.min(680/Math.max(300,hi-lo),540/Math.max(200,top-bottom));
    xy=p=>[400+(along(p)-(hi+lo)/2)*scale,435-(p[2]-(top+bottom)/2)*scale];
    c.fillStyle='#10171e';c.fillRect(0,0,800,800);
    const gap=[10,20,50,100,200,500,1000,2000,5000,10000,50000].find(v=>v*scale>=80)||50000;
    c.strokeStyle='#2c3b48';c.lineWidth=2;
    const [ox,oy]=xy(e.pos);
    for(let i=ox%(gap*scale);i<800;i+=gap*scale){c.beginPath();c.moveTo(i,0);c.lineTo(i,800);c.stroke()}
    for(let j=oy%(gap*scale);j<800;j+=gap*scale){c.beginPath();c.moveTo(0,j);c.lineTo(800,j);c.stroke()}
    c.fillStyle='#bacbd8';c.font='500 24px sans-serif';c.fillText('Grid '+gap+' u',616,60);
    const peak=Math.max(...f.points.map(p=>p[2]))-e.pos[2];
    c.fillText('Peak above start   +'+peak.toFixed(1)+' u',32,765);
  }else c.putImageData(new ImageData(above,800,800),0,0);
  const draw=(color,size)=>{c.strokeStyle='#091019';c.lineWidth=size+4;c.stroke();c.strokeStyle=color;c.lineWidth=size;c.stroke()};
  const circle=(p,r)=>{c.beginPath();c.arc(...xy(p),r,0,2*Math.PI)};
  c.lineCap=c.lineJoin='round';
  if(e.goal){
    circle(e.goal,e.radius*scale);c.fillStyle='#28ccff31';c.fill();draw('#6be0fe',3);
    circle(e.goal,6);draw('#6be0fe',3);
  }
  c.beginPath();c.moveTo(...xy(e.pos));for(const p of f.points)c.lineTo(...xy(p));
  draw('#c3fa63',5);
  for(const p of f.hits){
    const [x,y]=xy(p);c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle='#ffca76';c.strokeStyle='#121820';c.lineWidth=3;
    c.fillRect(-7,-7,14,14);c.strokeRect(-7,-7,14,14);c.restore();
  }
  $('variations').hidden=!spread;
  $('variations').replaceChildren();
  if(spread){
    if(!last.audit.trials.length)set('variations','No spread test for this throw. Check the setup and target.');
    for(const [i,t] of last.audit.trials.entries()){
      const pill=document.createElement('span');pill.className=t.hit?'inrange':'outside';
      pill.textContent=t.label+' · '+(Number.isFinite(t.error)?t.error.toFixed(1)+' u':t.status);
      $('variations').append(pill);
      if(!i||!t.pos)continue;
      c.beginPath();c.arc(...xy(t.pos),8,0,Math.PI*2);c.fillStyle=t.hit?'#bafd63':'#ffaf50';c.fill();
      c.strokeStyle='#11191e';c.lineWidth=3;c.stroke();
    }
  }
  circle(e.pos,13);c.fillStyle='#c3fa63';c.fill();draw('#c3fa63',3);
  if(f.pos){
    const [x,y]=xy(f.pos);c.beginPath();c.moveTo(x-15,y);c.lineTo(x+15,y);c.moveTo(x,y-15);c.lineTo(x,y+15);draw('#ff85cb',6);
  }
}
async function render(op){
  const row=current(),data=await compute({op,row,zoom,slice:Number($('slice').value)});
  const f=data.flight;
  last={...data,audit:data.audit||last.audit,first:data.first||last.first,above:data.above||last.above};
  reticle();plan();
  for(const b of document.querySelectorAll('[data-zoom]'))b.setAttribute('aria-pressed',String(Number(b.dataset.zoom)===zoom));
  if(op!=='test')return;
  releaseDirty=false;
  const audit=checks[index]=data.audit;
  $('verdict').className=audit.passed?'inrange':'outside';set('verdict',audit.reason);
  set('trials',audit.runs?audit.hits+' / '+audit.runs+' on target':'Unscored');
  const message=audit.reason==='Sensitive'?audit.trials.find(t=>!t.hit).label+' missed. Select Spread for details.':audit.reason==='Manual setup'?'The instructions include a step the simulator cannot verify.':
    audit.reason==='No target'?'A unique landing point is required.':audit.passed?'Worst offset '+audit.worst.toFixed(1)+' u · ±0.1°'+(row.move==='still'?'':' · ±1 tick'):
    audit.status==='In range'?'Outside the 80 u auto-test limit.':'The original throw must land in range.';
  set('why',message);
  set('title',row.title);set('type',row.type+' / '+(index+1)+' of '+rows.length+(edits[index]?' · Custom release':''));
  set('instructions',row.note?(edits[index]?'Original guide · ':'')+row.note:'Use the crosshair for aim. Review release settings before throwing.');
  set('result',f.status);$('result').className=style(f.status);
  set('error',f.error==null?'—':f.error.toFixed(1)+' u');set('hits',f.hits.length);set('time',f.time==null?'—':f.time.toFixed(2)+' s');
  const reason=f.status==='Unsettled'?'Smoke did not settle within 10 seconds.':f.status==='Blocked'?'The approach or jump hits geometry.':row.goal?
    'Target radius '+row.radius+' u'+(row.defaultRadius?' (default).':'.'):'No unique destination in this guide. Path only.';
  set('reason',reason+(row.move!=='still'?' Movement timing is estimated. Adjust travel and speed below.':'')+' Check in CS2 practice.');
  set('positions',['Stand     '+coord(row.pos),'Endpoint  '+coord(f.pos),'Target    '+coord(row.goal)].join('\n'));
  if(filterMode!=='allRows'&&(filterMode==='passes')!==!!audit.passed)filterMode='allRows';
  list();
}
$('mark').onclick=()=>{marked=!marked;$('mark').setAttribute('aria-pressed',String(marked));reticle()};
for(const b of document.querySelectorAll('[data-zoom]'))b.onclick=()=>busy('Rendering aim…',()=>{
  zoom=Number(b.dataset.zoom);return render('zoom');
});
$('slice').oninput=()=>set('height',(+ $('slice').value>0?'+':'')+$('slice').value);
$('slice').onchange=()=>busy('Updating cut height…',()=>render('slice'));
if(!desktop&&!document.documentElement.hasAttribute('data-standalone')&&'serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
