'use strict';
const $=s=>document.querySelector(s), rows=mapShelf.thera;
// Chapter start times from .FNScence's Thera guide. Demos are independent
// references and never supply a release method for a different cfg entry.
const guide={
  CT:{
    A:[[365,'Fire · Wine cellar'],[374,'Flash · Cellar solo'],[384,'Flash · Doors'],[399,'Fire · Dropper'],[408,'HE + smoke · Dropper'],[417,'Flash · Solo doors'],[423,'Smoke · Dropper'],[432,'Flash · Top drop'],[445,'Smoke · Instant Dropper']],
    Mid:[[456,'Smoke · Top Mid']],
    B:[[470,'Flash · Stairs'],[482,'Flash · Main'],[494,'Smoke · CT spawn to Main'],[519,'Smoke · Site to Main']]
  },
  T:{
    A:[[62,'Smoke · T spawn to Piano'],[71,'Smoke · CT'],[81,'Smoke · CT alternate'],[86,'Flash · Site support'],[90,'Fire · Bell'],[93,'Flash · Bells'],[104,'Smoke · Dropper to Piano'],[116,'Fire · Ramp'],[124,'Flash · Solo doors'],[134,'Flash · Doors'],[139,'Smoke · Dropper to Doors lurk'],[144,'Flash · Pop at Doors'],[164,'Smoke · T spawn to Doors lurk'],[178,'Smoke · Doors']],
    Mid:[[189,'Smoke · T spawn to Window'],[211,'Smoke · T spawn to Camera'],[222,'Smoke · B doors'],[227,'Smoke · T mid to Window'],[231,'Smoke · T mid to Camera'],[241,'Smoke · Top Mid']],
    B:[[252,'Smoke · Upper'],[270,'Flash · Solo main'],[291,'Smoke · Ramp'],[301,'Fire · Balcony'],[320,'Smoke · Site coverage'],[342,'Fire · Upper'],[352,'Movement · Runboost to Balcony']]
  }
};
const clip=t=>'https://www.youtube.com/watch?v=y7unetZVd04&t='+t+'s';
const time=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
const label=r=>r.target+(r.spawn?' · CT '+r.spawn:'');
const setButton=(btn,on)=>{
  btn.setAttribute('aria-pressed',String(on));
  btn.classList.toggle('on',on);
};
let current=rows[0], video=false, team='CT', area='A';
function update(){
  const r=current;
  document.title=(video?team+' · '+area:label(r))+' · Thera · Throwline';
  $('#video').hidden=!video;
  $('#smoke').hidden=video;
  setButton($('#angles'),!video);
  setButton($('#demos'),video);
  $('#summary').textContent=video?'YouTube · '+team+' / '+area:'7 angles · CSAFAP config';
  for(const btn of document.querySelectorAll('[data-area]'))setButton(btn,btn.dataset.area===area);
  for(const btn of document.querySelectorAll('[data-key]')){
    setButton(btn,!video&&btn.dataset.key===r.key);
    btn.querySelector('i').textContent=mapShelf.saved.has(btn.dataset.key)?'★':'';
  }
  if(video){
    for (const t of ['CT','T'])setButton($('#'+t),team===t);
    const body=$('#chapters');body.replaceChildren();
    const tabs=document.createElement('div');tabs.className='areaTabs';
    for(const zone of ['A','Mid','B']){
      const b=document.createElement('button');b.textContent=(zone==='Mid'?zone:zone+' site')+' · '+guide[team][zone].length;
      b.onclick=()=>videos(team,zone);setButton(b,area===zone);tabs.append(b);
    }
    body.append(tabs);
    for(const [stamp,name] of guide[team][area]){
      const a=document.createElement('a');a.target='_blank';a.rel='noopener noreferrer';
      a.href=clip(stamp);
      a.innerHTML='<b>'+time(stamp)+'</b><span>'+name+'</span> ↗';
      body.append(a);
    }
    body.scrollTop=0;
  }else{
    $('#from').textContent=r.spawn?'CT  /  Spawn '+r.spawn:'CT  /  Spawn unspecified';
    $('#target').textContent=r.target+' smoke';
    for (const axis of ['pitch','yaw'])$('#'+axis).textContent=r[axis]+'°';
    $('#command').value='setang '+r.pitch+' '+r.yaw+' 0';
    $('#note').textContent=(r.spawn?'Start at CT spawn '+r.spawn+'. ':'Check the starting spot in practice. ')+
      'On a practice server, setang adjusts only your view. You throw the smoke.';
    $('#clip').href=clip(r.clip);
    $('#clip').textContent='▶  '+time(r.clip)+'  ·  '+r.target+' demo on YouTube ↗';
    $('#warning').textContent=(r.spawn?'The video shows one Dropper example with a different angle. ':'The video is a separate example. ')+
      'CSAFAP’s config gives no release timing or movement steps.';
    const saved=mapShelf.saved.has(r.key);
    $('#star').textContent=saved?'★':'☆';setButton($('#star'),saved);
    $('#star').setAttribute('aria-label',saved?'Remove saved smoke':'Save smoke');
    $('#url').hidden=true;
    $('#copy').textContent='Copy';$('#link').textContent='Copy lineup link';
  }
}
function select(r){
  current=r;area=r.area;video=false;
  history.replaceState(null,'','#'+r.key);
  update();
}
function videos(t,zone){
  video=true;team=t;area=zone;
  history.replaceState(null,'','#guide-'+team+'-'+zone);
  update();
}
function restore(){
  const key=location.hash.slice(1);
  const match=key.match(/^guide-(T|CT)-(A|Mid|B)$/);
  if(match)return videos(match[1],match[2]);
  select(rows.find(r=>r.key===key)||rows[0]);
}
for(const r of rows){
  const b=document.createElement('button');b.dataset.key=r.key;
  b.innerHTML='<b>'+(r.spawn||'—')+'</b><strong>'+r.target+'</strong><i></i><span>'+Number(r.pitch).toFixed(2)+'°</span>';
  b.title=mapShelf.title(r)+' · Pitch';b.setAttribute('aria-label',mapShelf.title(r));
  b.onclick=()=>select(r);$('#choices').append(b);
}
for(const btn of document.querySelectorAll('[data-area]')){
  const zone=btn.dataset.area;
  btn.onclick=()=>video?videos(team,zone):select(current.area===zone?current:rows.find(r=>r.area===zone));
}
$('#angles').onclick=()=>select(current);
$('#demos').onclick=()=>videos(team,area);
for(const t of ['CT','T'])$('#'+t).onclick=()=>videos(t,area);
$('#star').onclick=()=>{mapShelf.star(current.key);update()};
async function copy(btn,field){
  const value=field.value;
  try{
    await navigator.clipboard.writeText(value);
    if(field.value===value)btn.textContent='Copied ✓';
  }catch{
    field.hidden=false;field.focus();field.select();
    btn.textContent='Ctrl+C';
  }
}
$('#copy').onclick=()=>copy($('#copy'),$('#command'));
$('#link').onclick=()=>{$('#url').value=location.href;copy($('#link'),$('#url'))};
$('#command').onclick=e=>e.target.select();
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='INPUT'||$('dialog[open]'))return;
  const k=e.key.toLowerCase();
  if(/^[1-5]$/.test(k))select(rows[+k-1]);
  else if(k==='arrowleft'||k==='arrowright')select(rows[(rows.indexOf(current)+(k==='arrowleft'?-1:1)+rows.length)%rows.length]);
  else if(k==='s'&&!video&&!e.repeat)$('#star').click();
  else if(k==='t'||k==='c')videos(k==='c'?'CT':'T',area);
  else if(k==='escape'&&video)select(current);
  else if(k==='escape')$('#previous').click();
  else return;
  e.preventDefault();
});
function refreshShelf(){mapShelf.sync();mapShelf.draw('thera');update()}
addEventListener('pageshow',refreshShelf);
addEventListener('storage',e=>{if(['throwline.theraStars','throwline.showMoreGuides'].includes(e.key))refreshShelf()});
addEventListener('hashchange',restore);
const back=mapShelf.read('returnToViewer','');
if(/^\/(radar|spawns|quick|mini)?(#[\w/-]+)?$/.test(back))$('#previous').href=back;
mapShelf.draw('thera');restore();
$('#export').onclick=()=>{
  const canvas=document.createElement('canvas');canvas.width=1440;canvas.height=1220;
  const c=canvas.getContext('2d');
  const text=(s,x,y,size,color='#eff5fa',bold=600)=>{
    c.fillStyle=color;c.font=bold+' '+size+'px Arial, sans-serif';c.fillText(s,x,y);
  };
  c.fillStyle='#0d1013';c.fillRect(0,0,1440,1220);
  text('THROWLINE   /   THERA',55,72,31,'#c3fa63',800);
  text('CT smoke angles',55,155,68);
  const xs=[80,360,760,1100];
  ['SPAWN','TARGET','PITCH','YAW'].forEach((s,i)=>text(s,xs[i],240,28,'#b2c2d2'));
  rows.forEach((r,i)=>{
    c.fillStyle=i%2?'#151c24':'#1d2732';c.fillRect(48,270+i*104,1344,99);
    [r.spawn?'CT '+r.spawn:'Unknown',r.target,r.pitch+'°',r.yaw+'°'].forEach((s,j)=>text(s,xs[j],335+i*104,40,j?'#f4f7f9':'#88c6ff'));
  });
  text('Use the CSAFAP spawn numbers. The config leaves movement and release timing unspecified.',55,1070,29,'#c2ccda',400);
  text('Demos     /     Dropper 7:25     ·     Top Mid 7:36     ·     B Main 8:14',55,1130,30,'#c3fa63');
  text('Adapted from .FNScence · CSAFAP 3.24 · CC BY-NC 4.0       /       throwline-cs2.pages.dev/thera',55,1183,25,'#adc0cf',400);
  const a=document.createElement('a');a.download='Thera-CT.png';a.href=canvas.toDataURL();a.click();
};
