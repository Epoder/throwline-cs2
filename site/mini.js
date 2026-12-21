// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
const mapMenu=$('#map'),names=['mirage','ancient','inferno','dust2','anubis','nuke','overpass','train','cache','vertigo'];
mapShelf.group(mapMenu);
const saved=k=>{try{return localStorage.getItem('mini.'+k)}catch{}};
const remember=(k,v)=>{try{localStorage.setItem('mini.'+k,v)}catch{}};
let map=names.includes(saved('map'))?saved('map'):'mirage',team=saved('team')==='CT'?'CT':'T';
let current,index=0,formation={},paired=false,zoomed=false,serial=0;
const available=()=>sheets.filter(s=>s.map===map&&s.team===team&&(s.kind==='spawn'||s.setup));
const key=()=>map+'-'+team;
function choose(s,reset=false){
 current=s;
 remember('map',map);remember('team',team);remember(key(),s.key);
 mapMenu.value=map;
 for(const t of ['T','CT'])$('#'+t).setAttribute('aria-pressed',String(t===team));
 const nums=$('#numbers');nums.replaceChildren();
 const pic=picOf(s);
 $('#caption').textContent=s.setup?'Move first':'Spawn';
 $('#hint').textContent=s.rows[0].prior?'Throw Window first. Open Window options for T2 or T3.':s.setup?'No instant recorded. Choose a setup below.':'';
 $('#players').style.cursor=s.setup?'default':'pointer';
 if(!s.setup)for(const sh of available()){
  const b=document.createElement('button'),n=sh.rows[0].s;
  b.textContent=n??'Follow-up';b.setAttribute('aria-pressed',String(sh.key===s.key));b.style.setProperty('--color',n?numberColor(sh,n):'#9bffdb');
  if(!n)b.style.width='88px';
  b.title=n?'Spawn '+n:'Unnumbered second throw after Window';b.onclick=()=>choose(sh,true);nums.append(b);
 }
 const t=$('#target');t.replaceChildren();
 s.rows.forEach((r,i)=>t.add(new Option(r.pair?'Window → '+r.t.replace('Mid → ',''):r.prior?'Donut · after Window':r.t+(r.variant?' · '+r.variant:'')+(r.solo?' · direct':''),i)));
 $('#prev').disabled=$('#next').disabled=s.rows.length<2;
 const selection=reset?0:Number(saved(s.key)||0);
 pick(s.rows[selection]?selection:0);
}
function pick(n){
 index=(n+current.rows.length)%current.rows.length;
 remember(current.key,index);
 try{history.replaceState(null,'','#'+[map,team,current.rows[0].s||0,current.rows[index].id].join('/'))}catch{}$('#target').value=String(index);
 zoomed=false;paired=!!current.rows[index].pair;render();
}
function render(){
 const s=current,r=s.rows[index],pair=r.pair&&sheets.find(e=>e.key===r.pair.key);
 if(!pair)paired=false;
 const chart=paired?pair:s,rows=paired?pair.rows:[r],ticket=++serial;
 const btn=$('#pair');
 btn.hidden=!pair;btn.textContent=paired?'Just step 2':'Both throws';btn.setAttribute('aria-pressed',String(paired));
 const panel=$('#preview');panel.className=paired?'duo':zoomed?'zoom':'';
 panel.title=paired?'First throw on the left, second on the right':'Zoom (Z)';
 const fullId=guides[r.id]?r.id:null;
 const heading=chart.key;
 const full=r.pair?'quick#'+r.pair.key:fullId&&!paired?(s.setup?'radar':'spawns')+'#'+fullId:'quick#'+heading;
 $('#open').href=full;$('#open').textContent=r.prior?'Window options':r.pair?'Open sequence':fullId?'Open lineup':'Open sheet';
 $('#sheet').href='quick#'+(paired?current.key:heading);
 $('#sheet').hidden=!fullId&&!paired&&!r.pair;
 $('#sheet').textContent=r.pair?'All targets':'Quick sheet';
 $('#radar').href='radar#'+(r.pair?.firstId||fullId||fallbackGuide[s.map+'-'+s.team]);
 $('#aim').setAttribute('aria-label',rows.map(r=>r.t+' • '+r.a).join(' then '));
 const files=new Set([picOf(s).file]);
 for(const row of rows)for(const file of [row.image,row.spot,row.radar,row.inset?.[0]])if(file)files.add(file);
 const loaded={};$('#error').hidden=true;
 const aim=$('#aim'),ctx=aim.getContext('2d'),players=$('#players'),pc=players.getContext('2d');
 ctx.clearRect(0,0,aim.width,aim.height);
 if(players.dataset.sheet!==s.key){formation={};pc.clearRect(0,0,players.width,players.height)}
 window.finished=Promise.all([...files].map(async f=>loaded[f]=await getImage(f))).then(()=>{
  if(ticket!==serial)return;
  formation={};
  pc.clearRect(0,0,players.width,players.height);
  spawnImage(pc,s,loaded[picOf(s).file],s.rows,0,0,players.width,players.height,formation);
  players.dataset.sheet=s.key;
  rows.forEach((row,i)=>drawCard(ctx,chart,row,i,paired?i*502:0,0,paired?490:992,508,loaded,true,zoomed?1.75:1));
  aim.dataset.key=chart.key;
  aim.dataset.row=String(index);
 }).catch(()=>{
  if(ticket!==serial)return;
  const retry=document.createElement('button');
  retry.textContent=navigator.onLine?'View unavailable · Retry':'View not saved offline · Retry';
  retry.onclick=render;$('#error').replaceChildren(retry);$('#error').hidden=false;
 });
}
addEventListener('online',()=>{if(current&&!$('#error').hidden)render()});
function change(){
 const list=available();
 choose(list.find(e=>e.key===saved(key()))||list[0]);
}
function sidePick(t){team=t;change()}
function stepPair(){if($('#pair').hidden)return;paired=!paired;zoomed=false;render()}
function magnify(){if(paired){$('#open').click();return}zoomed=!zoomed;render()}
$('#players').onclick=ev=>{
 const b=ev.target.getBoundingClientRect(),x=(ev.clientX-b.x)/b.width,y=(ev.clientY-b.y)/b.height;
 const best=(formation.players||[]).map(([n,px,py,rx,ry])=>[n,Math.hypot((px-x)/rx,(py-y)/ry)]).sort((a,b)=>a[1]-b[1])[0];
 if(!best||best[1]>1.8)return;
 const s=available().find(o=>o.rows[0].s===best[0]);
 if(s===current)pick(index+1);else if(s)choose(s,true)
};
mapMenu.onchange=()=>{if(mapShelf.more.includes(mapMenu.value)){const dest=mapMenu.value;mapMenu.value=map;mapShelf.visit(dest);return}(()=>{map=mapMenu.value;change()})()};
$('#T').onclick=()=>sidePick('T');$('#CT').onclick=()=>sidePick('CT');
$('#prev').onclick=()=>pick(index-1);$('#next').onclick=()=>pick(index+1);
$('#target').onchange=e=>pick(+e.target.value);
$('#preview').onclick=magnify;$('#pair').onclick=stepPair;
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='SELECT')return;
 const k=e.key.toLowerCase();
 if(k==='b'){ $('#open').click();return }
 else if(k==='q'){ $('#sheet').hidden?$('#open').click():$('#sheet').click();return }
 else if(k==='arrowleft')pick(index-1);
 else if(k==='arrowright')pick(index+1);
 else if(k==='t'||k==='c')sidePick(k==='c'?'CT':'T');
 else if(k==='s')stepPair();
 else if(k==='z')magnify();
 else if(/^[1-9]$/.test(k)){
  const s=available().find(o=>o.rows[0].s===+k);if(s)choose(s,true);
 }else return;
 e.preventDefault();
});

const fallbackGuide={"ancient-T": "bfee767fde", "ancient-CT": "db6ac3a684", "anubis-T": "caa6f1dcca", "anubis-CT": "6e82c01e66", "cache-T": "f0629591d7", "cache-CT": "fd6f6fa31d", "dust2-T": "d83056d18d", "dust2-CT": "42e776a41b", "inferno-T": "c15a774e04", "inferno-CT": "a1e5b5a271", "mirage-T": "f15ffde953", "mirage-CT": "astwalk2", "nuke-T": "f01415ead9", "nuke-CT": "27de3e2ece", "overpass-T": "3cf6f4145e", "overpass-CT": "1da1fe8f67", "train-T": "2bf045e8e8", "train-CT": "c0a8d9c57d", "vertigo-T": "0958c036dc", "vertigo-CT": "bcf84427ca"};

function restore(){
 const [m,t,n,id]=location.hash.slice(1).split('/');
 if(!names.includes(m)||!['T','CT'].includes(t?.toUpperCase()))return change();
 map=m;team=t.toUpperCase();
 const choices=available(), match=choices.find(e=>e.rows.some(r=>r.id===id))||choices.find(e=>e.rows[0].s===+n);
 if(!match)return change();
 if(id)remember(match.key,Math.max(0,match.rows.findIndex(r=>r.id===id)));
 choose(match);
}
function fit(){
 $('main').style.zoom=Math.min(2.75,innerWidth/526,Math.max(.79,innerHeight/558));
}
addEventListener('hashchange',restore);
addEventListener('resize',fit);
fit();restore();
