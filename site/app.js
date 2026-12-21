// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
const $ = (s) => document.querySelector(s),
  $$ = (s) => Array.from(document.querySelectorAll(s));
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const glyphs = {
  search: '<circle cx="10.5" cy="10.5" r="6.8"/><path d="m16 16 5 5"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9a3 3 0 1 1 4.7 2.45Q12 12.5 12 14m0 3v.1"/>',
  star: '<path d="m12 2.2 3 6.3 7 1-5.1 4.9 1.3 7-6.2-3.3-6.2 3.3 1.3-7L2 9.5l7-1z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  bolt: '<path d="M14 2 4 14h7l-1 8 10-12h-7z"/>',
  smoke: '<path d="M6 17a4 4 0 1 1 .25-8 5.6 5.6 0 0 1 10.77-1A4.55 4.55 0 1 1 18 17Zm3 3h7"/>',
  flash:
    '<path d="m12 2 1.9 7.8L22 12l-8.1 2.1L12 22l-2.1-7.9L2 12l7.9-2.2zM5 5l1 1m12 12 1 1m0-14-1 1M6 18l-1 1"/>',
  fire: '<path d="M12 22c-5.4 0-8-3.2-8-7.5 0-3 1.8-5.7 3.8-7.4-.2 3.1 1.5 4 1.5 4s4.5-3.8 2.4-9.2C17 4.3 20 9.6 20 14.5c0 4.3-3.5 7.5-8 7.5Z"/><path d="M10 21c-3-3.9 1.7-5.9 2.1-8 0 0 5 5.3 1.9 8"/>',
  he: '<path d="M8 9V5h7v4m-5-4V3h6l4 4v5M5 13h12M5 17h12M11 9v12"/><rect x="4" y="9" width="14" height="12" rx="5"/>',
  fit: '<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  target:
    '<circle cx="12" cy="12" r="7.5"/><path d="M12 2v5m0 10v5M2 12h5m10 0h5"/><circle cx="12" cy="12" r="1"/>',
  layers: '<path d="m2 8 10-5 10 5-10 5zm0 4 10 5 10-5m-20 4 10 5 10-5"/>',
  pin: '<path d="M19.5 10q0 4-7.5 12Q4.5 14 4.5 10a7.5 7.5 0 1 1 15 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  feet: '<path d="M5 13c-2-2-2-9 1-9 2.5 0 3 6 3 9zM5 16v2q2 2 4 0v-2m6-5c0-5 1-9 3-9 3 0 3 7 1 9zm0 3v2q2 2 4 0v-2"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  link: '<path d="m9 15 6-6m-4-3 2-2a5 5 0 0 1 7 7l-2 2M6 11l-2 2a5 5 0 0 0 7 7l2-2"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M15 5V3H3v12h2"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.1M3 12h.1M3 18h.1"/>',
};
function icon(k, s = 17, fill = false) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" width="' +
    s +
    '" height="' +
    s +
    '" stroke="currentColor" fill="' +
    (fill ? 'currentColor' : 'none') +
    '" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">' +
    glyphs[k] +
    '</svg>'
  );
}
$$('[data-icon]').forEach((x) => (x.innerHTML = icon(x.dataset.icon, x.dataset.icon === 'help' ? 21 : 17)));
const radar = $('#radar'),
  dialog = $('#modal'),
  query = $('#query'),
  res = $('#results');
let catalog={...maps};
const initialHash=location.hash.slice(1);
const entries = Object.values(maps).flatMap((x) => x.items),
  byID = new Map(entries.map((e) => [e.id, e]));
const pref = (key, defaultVal) => {
  try {
    return JSON.parse(localStorage.getItem('throwline.' + key)) ?? defaultVal;
  } catch {
    return defaultVal;
  }
};
function store(key, value) {
  try {
    localStorage.setItem('throwline.' + key, JSON.stringify(value));
  } catch {}
}
let highDetail=pref('hd',true);
function savedIds(fallback=[]){
  const ids=pref('saved',fallback);
  return Array.isArray(ids)?ids.filter(id=>typeof id==='string'&&(byID.has(id)||/^local-[a-f0-9]{24}-[a-f0-9]{24}$/.test(id))):[];
}
const fav=new Set(savedIds());
function syncFavorites(ids=savedIds()){
  fav.clear();
  for(const id of ids)fav.add(id);
  $('#savedCount').textContent=favoriteCount();
  if(popup==='saved')saved();
  directory(false);
  const star=$('#detail [data-do=save]');
  if(star&&active){
    const on=fav.has(active.id);
    star.classList.toggle('on',on);
    star.setAttribute('aria-pressed',String(on));
    star.title=on?'Remove from saved':'Save this lineup';
    star.innerHTML=icon('star',20,on);
  }
}
const favoriteCount=()=>[...fav].filter(k=>byID.has(k)).length+mapShelf.saved.size;
const names = [
  'mirage',
  'ancient',
  'inferno',
  'dust2',
  'anubis',
  'nuke',
  'overpass',
  'train',
  'cache',
  'vertigo',
];
const initial = maps.mirage.items.find((e) => e.title === 'Instant Window Smoke' && e.spawn === 2);
const entry = document.documentElement.dataset.entry;
const link = byID.get(location.hash.slice(1)), last = pref('session', {});
const previous = byID.get(last.id) || initial;
const chosen = link || (entry === 'spawns' && !previous.instant
  ? maps[previous.map].items.find(e => e.instant && e.spawn && e.side === previous.side)
    || maps[previous.map].items.find(e => e.instant && e.spawn)
    || initial
  : previous);
let map = chosen.map,
  active = chosen,
  mode = (!link && last.mode === 'all' && entry !== 'spawns') || !chosen.instant ? 'all' : 'instant',
  side = !link && last.side && [chosen.side, 'both'].includes(last.side) ? last.side : 'both',
  kind = 'all',
  point = !link && last.point==='origin' ? 'origin':'target',
  subset = null,
  rows = [],
  filtered = [],
  clusters = [],
  zoom = 1,
  offset = [0, 0],
  lower = false;
let preferredMode = mode;
let view = active.chapter ? 'photo' : active.card&&active.map==='train'&&[3,4].includes(active.spawn)?'card':'aim',
  mag = 1,
  mark = [0,1,2].includes(pref('marker',0))?pref('marker',0):0,
  terrain = pref('terrain', false),
  popup = '',
  drag = null,
  downPoint = null;
// Several raw grenade fields disagree with the guide title. Keep raw values in the info panel.
let photoPanel = entry ? entry === 'spawns' : pref('players',true), miniPhoto = pref('miniPhoto',false), freeLines = false;
if(entry)store('players',photoPanel);
function playersOn(){return mode==='instant' && photoPanel}
function imagePath(f){return typeof asset==='function'?asset(f):f}
function pictureSide(){if(map==='italy')return 'T';if(map==='theraguide')return 'CT';return active?.side || (side!=='both'?side:filtered[0]?.side||'T')}
function photoMap(parent,team,mini=false){
 const pic=M().pictures[team],ar=pic.rect[2]/pic.rect[3],W=parent.clientWidth,H=parent.clientHeight;
 const z=mini?1:zoom;
 const w=Math.min(W,H*ar)*z,h=w/ar;
 if(w<1||h<1)return;
 let host=mini?parent.querySelector('.spawnSurface'):$('#world');
 if(!host)return;
 const offsetPx=mini?[0,0]:offset.map((v,i)=>Math.max(-Math.abs(([w,h][i]-[W,H][i])*.5),Math.min(Math.abs(([w,h][i]-[W,H][i])*.5),v)));
 const top=(H-h)*.5+(h>H?offsetPx[1]:0),left=(W-w)*.5+(w>W?offsetPx[0]:0);
 host.style.cssText='width:'+w+'px;height:'+h+'px;left:'+left+'px;top:'+top+'px';
 const file=map+'/formation-'+team+'.webp',height=Math.round(2048/ar)+142,dy=120+(height-132-2024/ar)*.5;
 if(host.dataset.layer!==file){
  host.dataset.layer=file;
  host.innerHTML='<img class="playerBackground" draggable="false" alt="'+esc(M().name)+' '+team+' player positions" src="'+imagePath(file)+'" style="width:'+(2048/2024*100)+'%;height:'+(height*ar/2024*100)+'%;left:'+(-12/2024*100)+'%;top:'+(-dy*ar/2024*100)+'%"><div class="playerPins"></div>';
 }
 const opts=filtered.filter(e=>e.instant&&e.side===team&&e.spawn);
 const marks=[];
 for(const [id,[fx,fy]] of Object.entries(pic.pos)){
  const n=+id,group=opts.filter(e=>e.spawn===n);
  const selected=active?.side===team&&active.spawn===n;
  const radius=pic.r*w;
  const y=fy*h-(M().workshop?0:radius*.49);
  const tip=team+' '+n+' · '+(group.length?[...new Set(group.map(title))].join(' / '):'No matching throw');
  const diameter=Math.max(mini?10:17,2.52*radius);
  marks.push('<button class="playerTarget'+(selected?' picked':'')+'" data-player="'+n+'" data-team-pic="'+team+'" data-small="'+Number(mini)+'" style="left:'+(fx*w)+'px;top:'+y+'px;width:'+diameter+'px;height:'+diameter+'px;--glow:'+(pic.palette[n-1]||'#fff')+'" title="'+esc(tip)+'" aria-label="'+esc(tip)+'" aria-pressed="'+selected+'" '+(!group.length?'disabled':'')+'></button>');
 }
 host.lastElementChild.innerHTML=marks.join('');
}
function drawPlayers(){
 const team=pictureSide();
 clusters=[];
 photoMap(radar,team);
 const sides=['T','CT'].filter(t=>filtered.some(e=>e.side===t&&e.spawn));
 const tabs=sides.map(t=>'<button class="pickSide '+(team===t?'lit':'')+'" data-team-photo="'+t+'">'+t+'</button>').join('');
 $('#legend').innerHTML=tabs+'<span class="grow">'+(sides.length?'Click a player · scroll to zoom':'No matching instant throws')+'</span>';
}
function pickPlayer(b){
 const n=Number(b.dataset.player),team=b.dataset.teamPic;
 const group=filtered.filter(e=>e.side===team&&e.spawn===n);
 if(!group.length)return;
 let next=group.find(e=>same(active,e))||group[0];
 if(b.dataset.small==='0'){
  if(subset&&subset.length===group.length&&subset.every(e=>group.includes(e))&&group.includes(active))next=group[(group.indexOf(active)+1)%group.length];
  subset=group;rows=group;
 }else{
  subset=null;
  const siblings=group.filter(e=>same(active,e));
  if(siblings.includes(active))next=siblings[(siblings.indexOf(active)+1)%siblings.length];
 }
 choose(next,true);
}
function togglePlayers(){
 if(M().custom)return;
 if(mode!=='instant')return;
 photoPanel=!photoPanel;store('players',photoPanel);subset=null;
 refresh({reset:true,scroll:true})
}
function moveLayer(e,view,mag){
 const aim=view==='aim',parts=[];
 if(aim&&e.trace){
  const pts=e.trace.map(([x,y])=>[800+1600*mag*x,450+1600*mag*y]);
  parts.push(lineArt(pts,e.tick));
 }
 if(!aim&&e.route){
  const [x,y,z]=e.pos,cam=view==='spot'?e.camera:[x,y,z+64,90,e.aim[1],108];
  const pts=e.route.map(([a,b,c])=>project(cam,[a,b,c+2], mag));
  for(let i=1;i<pts.length;i++){
   const p=pts[i-1],q=pts[i];if(p[2]<=0||q[2]<=0)continue;
   parts.push(lineArt([p,q].map(([a,b])=>[1600*a,900*b]),false));
  }
 }
 if(aim&&/long ch/i.test(e.how))parts.push('<path d="M0 450H765M835 450H1600M800 0V415M800 485V900" stroke="#111a" stroke-width="5"/><path d="M0 450H765M835 450H1600M800 0V415M800 485V900" stroke="#bcff67" stroke-width="2"/>');
 return parts.length?'<svg class="motionLayer" viewBox="0 0 1600 900" aria-hidden="true">'+parts.join('')+'</svg>':'';
}
function lineArt(points,tick){
 const p=points.map(v=>v.map(t=>+t.toFixed(2)).join(',')).join(' ');
 let d='M'+p;
 if(tick){
  const [x,y]=points.at(-1),[a,b]=points.at(-2);
  const k=19/Math.max(1,Math.hypot(y-b,x-a)),u=k*(y-b),v=k*(a-x);
  d+=' M'+(x-u)+','+(y-v)+' L'+(x+u)+','+(y+v)
 }
 return '<path d="'+d+'" stroke="#110c1bec" stroke-width="12"/><path d="'+d+'" stroke="#ff55c0" stroke-width="6"/>';
}
function routeOnRadar(pp,floorVisible){
 const parts=[];
 function trace(path,muted){
  if(!path.some(floorVisible))return;
  const points=path.map(pp);
  const d='M'+points.map(p=>p.join(',')).join(' ');
  const [x,y]=points.at(-1);
  parts.push('<path d="'+d+'" stroke="#090d14" stroke-width="'+(muted?3.5:6)+'"/><path d="'+d+'" stroke="'+(muted?'#68d7f3':'#ff55c0')+'" stroke-width="'+(muted?1.7:3)+'"/>');
  if(!muted)parts.push('<circle cx="'+x+'" cy="'+y+'" r="4.3" stroke="#14181d" stroke-width="1.8" fill="#ff69ce"/>')
 }
 if(freeLines)for(const [team,path] of M().freeLines)if(team==='both'||side==='both'||side===team)trace(path,true);
 if(active?.route)trace(active.route,false);
 return parts.length?'<svg aria-hidden="true" class="route groundLines">'+parts.join('')+'</svg>':''
}
function movement(e){
 
 if(e.local)return e.cue||'';
 if(e.id==='12b14cdadb')return "Hold A to run left without moving your mouse. Jumpthrow when your crosshair reaches the bottom edge of the green sign.";
 if(e.cue)return e.cue;
 if(e.routeNote)return e.routeNote.startsWith('Follow the highlighted')?'Pink marks the floor route. Use Stand or view the path on the radar.':e.routeNote;
 if(e.atRelease)return 'Open Release or Feet. Reach the ring while moving and let go there.';
 if(e.prior)return 'Throw the instant Window smoke first. This guide has no recorded spawn number.';
 if(e.id==='bc7171c02c')return 'The B Main Push Flash uses this same position. The guide labels this flash second.';
 if(e.id==='bfee767fde')return 'Walk to the next big brick, then jumpthrow.';
 if(e.trace&&!e.tick)return 'Pink line from the local guide. No release tick specified.';

 return ''
}
function inputLabel(e){
 const s=e.how.toLowerCase();
 if(e.chapter)return 'Walk → pink dashes';
 if(e.id==='ea74134bb0')return 'S + D → D';
 if(s.includes('back + left'))return 'S + A · Back left';
 if(e.card&&e.map==='train')return e.spawn===4?'A · Run left':'D · Run right';
 if(s.includes('move left'))return 'A · Move left';
 if(s.includes('move right'))return 'D · Move right';
 if(s.includes('run left'))return 'A · Run left';
 if(s.includes('sideways'))return 'Strafe';
 if(s.includes('move back'))return 'S · Back';
 if(s.includes('w+d'))return 'W + D';
 if(s.includes('crouch-walk'))return 'Crouch + walk';
 if(s.includes('walking')&&!s.includes('running'))return 'Walk';
 if(s.includes('running')&&!s.includes('walking'))return 'Run';
 if(/\b[wsd][+-]jumpthrow/.test(s))return s.match(/\b([wsd])[+-]jumpthrow/)[1].toUpperCase()+' + JT';
 return ''
}
function cropGraphic(r,alt){
 const [src,x,y,w,h]=r;
 return '<svg class="cardCrop" style="--ar:'+(w/h)+'" viewBox="'+[x,y,w,h].join(' ')+'" role="img" aria-label="'+esc(alt)+'" preserveAspectRatio="xMidYMid meet"><svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" overflow="hidden"><image x="'+(-x)+'" y="'+(-y)+'" href="'+imagePath(src)+'" width="1920" height="1080"/></svg></svg>'
}
function movementStrip(e){
 const text=movement(e);
 let s='';
 if(e.other){const other=byID.get(e.other);s+='<div class="chainBar"><small>MID COMBO</small><button data-go="'+other.id+'">'+esc(title(other))+' ↗</button></div>'}
 if(e.id==='bc7171c02c'||e.id==='daa19e75cf'){
  const other=byID.get(e.id==='bc7171c02c'?'daa19e75cf':'bc7171c02c');
  s+='<div class="chainBar"><small>SAME POSITION</small><button data-id="'+other.id+'">'+esc(title(other))+' ↗</button></div>'
 }
 if(e.map==='train'&&e.title==='Instant Gate Smoke')s+='<div class="chainBar"><button data-gate="6">Spawn 6 · Sheet only ↗</button></div>';
 if(e.route)s+='<div class="chainBar"><button data-path-view="1">View movement path ↗</button></div>';
 if(e.inset)s+='<button class="insetGuide" data-timing="1">'+cropGraphic(e.inset,e.inset[5])+'<span>Release when the crosshair meets the roof ↗</span></button>';
 if(e.pair||e.nexts){
  const pairs=e.nexts||[e.pair];
  s+='<div class="chainBar"><small>'+(e.pair?'ALTERNATE TWO-SMOKE LINEUP':'TWO SMOKES')+'</small><span>1 · Window first</span>'+pairs.map((p,i)=>'<button data-pair="'+i+'">2 · '+esc(p.target)+' ↗</button>').join('')+'</div>';
 }
 if(e.prior)s+='<div class="chainBar"><small>TWO THROWS</small><button data-window-list="1">Window first · T2 or T3</button><span>→ 2 · Donut</span></div>';
 if(text)s+='<p class="motionNote">'+esc(text)+'</p>';
 return s
}
function combos(){
 if(side==='CT'||(kind!=='all'&&kind!=='smoke'))return [];
 const groups=new Map();
 for(const first of M().items)for(const p of first.nexts||[]){
  if(subset&&!rows.some(e=>e.side==='T'&&(e.spawn===p.n||e.prior)))continue;
  const terms=('window first red room '+p.target+' '+p.n+' T smoke '+M().name).toLowerCase();
  if(!query.value.toLowerCase().trim().split(/\s+/).every(w=>terms.includes(w)))continue;
  if(!groups.has(p.target))groups.set(p.target,[]);
  groups.get(p.target).push(p);
 }
 return [...groups];
}
function comboList(){
 const groups=combos();if(!groups.length)return '';
 return '<div class="comboList"><h3>Window first · T</h3>'+groups.map(([target,pairs])=>
  '<div><b>2 · '+esc(target)+'</b><div class="chips">'+pairs.map(p=>
   '<button data-combo="'+p.key+'" aria-label="Window then '+esc(target)+' spawn '+p.n+'">'+p.n+'</button>'
  ).join('')+'</div></div>').join('')+'</div>'
}
// The follow-up on a numbered sheet is a separate photo. A direct lineup
// with the same target can have a different position and aim.
let dual=null;
const pairedGuides=[
  ['anubis','daa19e75cf','bc7171c02c','B Main flashes','Both flashes use the same spot. The CT guide labels the W jumpthrow as the second flash.'],
  ['anubis','ef20b716e6','ef20b716e6','Anti hole-drop','Use the same running jumpthrow for both grenades. Return to the starting spot for the HE.'],
  ['poseidon','2548d3994a','c44562bfc9','Mid smokes','Have a second smoke ready. Use the same corner for both throws.']
];
function dualFrame(e,heading,method){
  return {active:e,view:defaultView(e),mag:1,mark:0,heading:heading||title(e),method:method||action(e)};
}
function availablePairs(mapKey=map){
  return catalog[mapKey].items.flatMap(e=>e.nexts||[]);
}
function pairPopup(i,override){
  const pair=override||(active.nexts||[active.pair])[i];
  if(!pair)return;
  const first=byID.get(pair.firstId),anc=first.map==='ancient';
  const left=dualFrame({...first,card:pair.first},anc?'Window (Red Room)':'Window',anc?
    'Move '+(pair.n===2?'left':'right')+' to pink, stop, then W + jumpthrow':'W + jumpthrow from spawn');
  const right={photo:pair.second,mag:1,heading:pair.target,method:pair.method==='JT'?'Jumpthrow without W':'W + jumpthrow'};
  showDual([left,right],{pair, note:'Have a second smoke ready. From where you land after Window, line up the second image.'});
}
function presetDual(entry){
  const [,first,second,,note]=entry;
  const same=first===second;
  const frames=[first,second].map((id,i)=>dualFrame(byID.get(id),same?(i?'Anti hole-drop HE':'Anti hole-drop Molotov'):null,same?'Running jumpthrow':null));
  showDual(frames,{note,entry});
}
// The badge and the D shortcut must agree, even when starting on throw two.
function dualPreset(e){
  if(e.prior){
    const count=availablePairs(e.map).length;
    return count ? {count,open:windowsPopup} : null;
  }
  if(e.pair)return {count:1,open:()=>pairPopup(0,e.pair)};
  if(e.nexts?.length)return {count:e.nexts.length,open:()=>pairPopup(0,e.nexts[0])};
  const link=pairedGuides.find(row=>row[0]===e.map&&(row[1]===e.id||row[2]===e.id));
  return link ? {count:1,open:()=>presetDual(link)} : null;
}
function dualButton(e){
  const count=dualPreset(e)?.count||0;
  const label=count ? count+(count===1?' preset':' presets') : '+ Custom';
  const hint=count ? 'Open a preset sequence' : 'Choose a second throw or reopen your custom pair';
  return '<button data-do="dual" class="dualOpen'+(count?' hasPreset':'')+'" title="'+hint+' (D)" aria-keyshortcuts="D">'+
    '<svg viewBox="0 0 20 18" width="17" height="16" stroke="currentColor" fill="none" stroke-width="1.7" aria-hidden="true"><rect x="1" y="2" width="7" height="14" rx="1.5"/><rect x="12" y="2" width="7" height="14" rx="1.5"/></svg>'+
    'Dual <span class="dualBadge">'+label+'</span></button>';
}
function openDual(e){
  if(!e)return;
  const preset=dualPreset(e);
  if(preset)preset.open();
  else openCustom(e);
}
function openCustom(e){
  const saved=pref('dual.'+map,[]);
  const second=saved?.[0]===e.id?byID.get(saved[1]):null;
  showDual([dualFrame(e),second?.map===map?dualFrame(second):null],{custom:true});
}
function showDual(frames,opts){
  dual={frames,...opts,focus:-1,pick:frames[1]?-1:1,hot:0};
  drawDual();
}
function dualMeta(f){
  const e=f.active;
  if(!e)return 'CSAFAP sheet · From landing';
  return e.side+(e.spawn?' · Spawn '+e.spawn:'')+(e.atRelease?' · In motion':e.crouch?' · Crouch':' · Stand');
}
function dualImage(f,i){
  if(!f.photo)return viewer(f);
  return '<div class="viewer dualCrop" data-do="full" title="Enlarge · Scroll to zoom">'+
    '<div class="cardScene" style="position:absolute;inset:0;transform:scale('+f.mag+')">'+cropGraphic(f.photo,f.heading)+'</div>'+
    '<div class="aimTools top"><button data-do="full" aria-label="Toggle full view">'+icon('fit',17)+'</button></div>'+
    '<div class="aimTools bot">'+[1,2,4].map(v=>'<button data-do="magnify" class="'+(f.mag===v?'lit':'')+'" aria-pressed="'+(f.mag===v)+'" data-factor="'+v+'">'+v+'×</button>').join('')+'</div>'+
    '<span class="renderTag">CSAFAP · Sheet</span></div>';
}
function dualPane(f,i){
  const pick=dual.pick===i;
  const label=i?'Second':'First';
  const edit='<button data-edit="'+i+'" class="dualEdit" aria-label="Change '+label.toLowerCase()+' throw">Change</button>';
  const header='<div class="dualHeading"><span class="dualIndex">'+(i+1)+'</span><div class="grow"><small>'+label+' throw'+(f&&!pick?' · '+esc(dualMeta(f)):'')+'</small><h3>'+esc(pick?'Choose a lineup':f.heading)+'</h3></div>'+
    (pick?(f?'<button data-pick-cancel>Cancel</button>':''):dual.focus<0&&dual.pick<0&&!(dual.pair&&i===0)?edit:'')+'</div>';
  if(pick)return header+'<div class="dualPicker"><input type="search" autocomplete="off" placeholder="Search '+esc(M().name)+' lineups" aria-label="Search throws"><div class="dualResults"></div></div>';
  const note=f.active&&movement(f.active);
  return header+'<div class="dualMedia">'+dualImage(f,i)+'</div>'+
    '<div class="dualHow"><strong>'+esc(f.method)+'</strong>'+(note&&note!==f.method&&!dual.pair&&!dual.entry?'<p>'+esc(note)+'</p>':'')+'</div>';
}
function drawDual(){
  const {pair,frames,custom,focus,pick}=dual;
  let choices='',footer='';
  if(pair){
    const peers=availablePairs().filter(p=>p.n===pair.n);
    const grouped=availablePairs().filter(p=>p.target===pair.target);
    choices='<div class="dualChoices"><span>T spawn</span>'+grouped.map(p=>'<button data-combo="'+p.key+'" aria-pressed="'+(p.key===pair.key)+'">'+p.n+'</button>').join('')+
      (peers.length>1?'<span>Window →</span>'+peers.map(p=>'<button data-combo="'+p.key+'" aria-pressed="'+(p.key===pair.key)+'">'+esc(p.target)+'</button>').join(''):'')+'</div>';
    footer='<div class="comboActions"><button data-first="'+pair.firstId+'">Open Window lineup</button><a href="/quick#'+pair.key+'">Quick sheet ↗</a></div>';
  }
  if(custom&&pick<0)footer='<button data-swap>Swap order ⇄</button>';
  const source=custom?'Custom pair':M().workshop?'Workshop · '+M().workshop.creator:'CSAFAP';
  const note=dual.note||'Choose your own order. Check the starting position for each throw.';
  const expanded=focus>=0;
  const body=(expanded?'':choices)+'<div class="dualGrid'+(expanded?' focused':'')+'">'+
    frames.map((f,i)=>'<section class="dualPane" data-panel="'+i+'"'+(expanded&&focus!==i?' hidden':'')+'>'+(!expanded||focus===i?dualPane(f,i):'')+'</section>').join('')+
    '</div>'+(expanded?'':'<div class="dualFoot"><p><b>'+esc(source)+'</b> '+esc(note)+'</p>'+footer+'</div>');
  openPopup('dual',M().name+' · '+(expanded?'Throw '+(focus+1):'Dual view'),body,'dualView',
    expanded?'<button data-both>Show both</button>':custom?'':'<button data-custom>Custom pair</button>');
  if(pick>=0){
    const input=dialog.querySelector('.dualPicker input');
    input.oninput=()=>fillDualChoices(input.value);
    fillDualChoices('');input.focus({preventScroll:true});
  }
}
function fillDualChoices(value){
  const terms=value.trim().toLowerCase().split(/\s+/);
  const items=M().items.filter(e=>terms.every(t=>[e.title,e.alt,e.type,e.how,e.local?.label,e.local?.workshop,e.side,e.spawn?'spawn '+e.spawn:'',e.side+(e.spawn||'')].join(' ').toLowerCase().includes(t)));
  dialog.querySelector('.dualResults').innerHTML=items.map(e=>
    '<button data-lineup="'+e.id+'"><img loading="lazy" src="'+path(e,'-small')+'" alt=""><span><strong>'+esc(title(e))+'</strong><small>'+
    esc((e.local?'Local · ':'')+e.side+(e.spawn?' · Spawn '+e.spawn:'')+' · '+action(e))+'</small></span></button>').join('')||'<p>No matching lineups.</p>';
}
function setCustom(frames){
  // A custom pair uses the two actual lineup records, with no sequence-only labels.
  frames=frames.map(f=>f&&{...f,heading:title(f.active),method:action(f.active)});
  if(frames.every(f=>f?.active))store('dual.'+map,frames.map(f=>f.active.id));
  showDual(frames,{custom:true});
}
function dualUpdate(i,cmd,b){
  const f=dual.frames[i];
  if(!f||dual.pick===i)return;
  dual.hot=i;
  if(cmd==='full'){
    if(dual.pick>=0)return;
    dual.focus=dual.focus===i?-1:i;drawDual();return;
  }
  if(cmd==='magnify'){
    const steps=f.photo?[1,2,4]:magnifications(f.view);
    const next=Number(b?.dataset.factor)||steps[(steps.indexOf(f.mag)+1)%steps.length];
    if(!steps.includes(next)||next===f.mag)return;
    f.mag=next;
  }else if(f.photo)return;
  else if(cmd==='quality'){
    highDetail=!highDetail;store('hd',highDetail);drawDual();return;
  }else if(cmd==='cross')f.mark=(f.mark+1)%3;
  else if(cmd==='restoreGuide')f.mark=0;
  else if(['photo','card','spot','feet','aim','lab'].includes(cmd)){f.view=cmd;f.mag=1}
  else return;
  dialog.querySelector('[data-panel="'+i+'"] .dualMedia').innerHTML=dualImage(f,i);
}
function dualWheel(ev){
  const el=ev.target.closest('[data-panel]');
  if(!el)return;
  const i=+el.dataset.panel,f=dual.frames[i],steps=f.photo?[1,2,4]:magnifications(f.view);
  const next=steps[steps.indexOf(f.mag)+(ev.deltaY<0?1:-1)];
  if(next)dualUpdate(i,'magnify',{dataset:{factor:next}});
}
function dualKey(ev){
  if(dual.pick>=0||ev.repeat)return;
  const key=ev.key.toLowerCase();
  if(key==='d'){closePopup();return}
  const cmd={f:'full',c:'cross',z:'magnify'}[key];
  if(cmd){ev.preventDefault();dualUpdate(dual.focus>=0?dual.focus:dual.hot,cmd)}
}
dialog.addEventListener('pointerover',ev=>{
  if(popup==='dual'&&ev.target.closest('.dualPane'))dual.hot=+ev.target.closest('.dualPane').dataset.panel;
});
dialog.addEventListener('click',ev=>{
  if(popup!=='dual')return;
  const el=ev.target.closest('button,[data-do]');
  if(!el)return;
  const d=el.dataset,panel=el.closest('[data-panel]');
  if(panel&&d.do){ev.stopPropagation();dualUpdate(+panel.dataset.panel,d.do,el);return}
  if(d.custom!==undefined){openCustom(active);return}
  if(d.edit!==undefined){dual.pick=+d.edit;drawDual();return}
  if(d.pickCancel!==undefined){dual.pick=-1;drawDual();return}
  if(d.both!==undefined){dual.focus=-1;drawDual();return}
  if(d.swap!==undefined){setCustom(dual.frames.slice().reverse());return}
  if(d.lineup){
    const e=byID.get(d.lineup);
    if(e?.map!==map)return;
    const frames=dual.frames.slice();
    frames[dual.pick]=dualFrame(e);
    setCustom(frames);
  }
});

function windowsPopup(){
 const list=M().items.flatMap(e=>e.nexts||[]);
 openPopup('steps','Window first · then Donut','<div class="paired"><p>The local guide does not specify a spawn. Choose your actual starting position to see both throws from the CSAFAP sheet.</p><div class="stepGrid">'+list.map(p=>'<section><h3>T '+p.n+' · Window</h3>'+cropGraphic(p.first,'Window')+'<b>'+esc(p.firstMethod)+'</b><div class="comboActions"><button data-combo="'+p.key+'">Both throws · T '+p.n+'</button></div></section>').join('')+'</div></div>','steps')
}
function releasePopup(){
 const r=active.inset;
 openPopup('steps','Release at the roof','<div class="paired">'+cropGraphic(r,'Roof release landmark')+'<p>'+esc(action(active))+'</p></div>','steps')
}
function routePopup(){
 const e=active;if(!e.route)return;
 const from=xy(e.pos),path=e.route.map(xy);
 const all=[from,...path],xs=all.map(p=>p[0]),ys=all.map(p=>p[1]);
 const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
 const extent=Math.max(x1-x0,y1-y0,.075)*1.48;
 const loc=([x,y])=>[500+1000*(x-(x0+x1)/2)/extent,500+1000*(y-(y0+y1)/2)/extent];
 const src=imagePath(map+'/'+(lowerAt(e.pos)?'lower':'radar')+'.webp');
 const [u,v]=loc([0,0]),sz=1000/extent;
 const base='<image href="'+src+'" x="'+u+'" y="'+v+'" width="'+sz+'" height="'+sz+'" opacity=".94"/>';
 const [x,y]=loc(from);
 const pathD='M'+path.map(loc).map(a=>a.map(t=>t.toFixed(2)).join(',')).join(' ');
 const art='<svg class="routeZoom" viewBox="0 0 1000 1000" role="img" aria-label="Recorded route on the radar">'+base+
 '<path d="'+pathD+'" fill="none" stroke="#0a1120" stroke-width="23" stroke-linejoin="round" stroke-linecap="round"/><path d="'+pathD+'" fill="none" stroke="#ff60c5" stroke-width="13" stroke-linejoin="round" stroke-linecap="round"/>'+
 '<circle cx="'+x+'" cy="'+y+'" r="20" fill="#beff60" stroke="#0a1119" stroke-width="7"/></svg>';
 openPopup('steps',M().name+' · '+title(e),' <div class="routePair">'+art+'<section><div class="cap">'+e.side+(e.spawn?' · Spawn '+e.spawn:'')+'</div><h2>'+esc(action(e))+'</h2><p><b>●</b> Recorded position</p><p><i>━</i> Movement path</p><p>'+esc(e.routeNote?.startsWith('Follow the highlighted')?'The line shows the route. Use the throw instructions for timing.':e.routeNote)+'</p></section></div>','steps')
}
function gatePopup(){
 openPopup('steps','Train · Gate · T spawn 6','<div class="paired">'+cropGraphic(['train/ref-Gate.webp',646,546,628,528],'Gate 6')+'<p>CSAFAP sheet · Start on the green crosshair. Run left, then jumpthrow at the pink mark.</p></div>','steps')
}
function thumbLine(e){
 if(!e.trace)return '';
 const pts=e.trace.map(([x,y])=>[800+1600*x,450+1600*y]);
 return '<svg class="motionLayer thumbGuide" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice">'+lineArt(pts,e.tick)+'</svg>'
}

const M = () => catalog[map],
  type = (e) =>
    ({ 'Squeeky Lurk Smoke': 'smoke', 'Mid Molotov': 'fire', 'Upper B flash': 'flash', 'B Flash': 'flash' })[
      e.title
    ] || (['incendiary', 'molotov', 'fire'].includes(e.type) ? 'fire' : e.type);
const title = (e) => e.title.replace(/^Instant /i, '');
const path = (e, extra = '') => e.capture&&navigator.onLine?path(e.capture,extra):e.local ? (e.local.base?e.local.base+'/cover-small.webp':'mark.svg') : e.map + '/' + e.id + extra + '.webp?v=5';
const where = (e) => e.dest || e.area;
const short = (e) => title(e).replace(/ (Smoke|Molotov|Flash|HE|Incendiary)$/i, '');
const action = (e) =>
  e.how
    ? e.how
        .replace(/([WASD])[+-]Jumpthrow/gi, '$1 + Jumpthrow')
        .replace(/jumpthrow/gi, 'Jumpthrow')
        .replace(/^./, (s) => s.toUpperCase())
    : 'Throw not specified';
const same = (a, b) =>
  a && b && a.side === b.side && a.title === b.title && a.type === b.type && a.instant === b.instant;
const badge = (e) => '<span class="sideTag ' + e.side + '">' + e.side + '</span>';
const lowerAt = (p) => M().meta.floors ? Math.max(0,M().meta.floors.findIndex(f=>p[2]>=f.min)) : M().meta.altitudemin !== undefined && p[2] < M().meta.altitudemin;
const coord = (e) => (point === 'target' ? where(e) : e.pos);
function floorFor(e) {
  lower = lowerAt(coord(e) || e.pos);
}
function choice(id, data, val) {
  $('#' + id).innerHTML = data
    .map(
      ([key, label, glyph]) =>
        '<button data-filter="' +
        id +
        '" data-value="' +
        key +
        '" class="' +
        key +
        (key === val ? ' on' : '') +
        '" aria-pressed="' +
        (key === val) +
        '">' +
        (glyph
          ? '<span class="tagIcon glyph-' +
            glyph +
            '">' +
            icon(glyph, id === 'point' ? 14 : 16, glyph === 'bolt') +
            '</span>'
          : '') +
        label +
        '</button>',
    )
    .join('');
}
function toolbar() {
  mapShelf.draw(map,catalog);
  $('#savedCount').textContent = favoriteCount();
  query.placeholder = 'Search ' + M().name + ' lineups';
  choice(
    'mode',
    [
      ['all', 'All utility', 'list'],
      ['instant', 'Instants', 'bolt'],
    ],
    mode,
  );
  choice(
    'side',
    [
      ['both', 'Both'],
      ['T', 'T'],
      ['CT', 'CT'],
    ],
    side,
  );
  choice(
    'types',
    [
      ['all', 'All types'],
      ['smoke', 'Smoke', 'smoke'],
      ['flash', 'Flash', 'flash'],
      ['fire', 'Fire', 'fire'],
      ['he', 'HE', 'he'],
    ],
    kind,
  );
  choice(
    'point',
    [
      ['origin', 'Throw from', 'pin'],
      ['target', 'Lands at', 'target'],
      ...(mode==='instant'?[['players','Spawns']]:[]),
    ],
    playersOn()?'players':point,
  );
  $('#originals').hidden = !M().sheets.length;
  $('#originals .refNum').textContent = M().sheets.length;
  $('#credit').textContent = 'CSAFAP  /  ' + M().name + '  ·  ' + M().items.length + ' lineups';
  updateWorkshop();
  $('#level').hidden = playersOn() || (!M().meta.floors && M().meta.altitudemin === undefined);
}
function filter() {
  const words = query.value.trim().toLowerCase().split(/\s+/);
  filtered = M().items.filter(
    (e) =>
      (side === 'both' || e.side === 'Any' || e.side === side) &&
      (mode === 'all' || e.instant) &&
      (kind === 'all' || kind === type(e)) &&
      words.every((w) =>
        [
          e.title,
          e.alt,
          e.type,
          e.how,e.cue,e.local?.label,e.local?.workshop,e.local?'imported local':'',e.routeNote,e.pair?'Window first':'',e.nexts?.map(p=>p.target).join(' '),
          e.side,
          e.spawn ? 'spawn ' + e.spawn : '',
          e.instant ? 'instant' : '',
          e.photo ? 'astralis mid top mid' : '',
          type(e),
        ]
          .join(' ')
          .toLowerCase()
          .includes(w),
      ),
  );
  if (subset) subset = filtered.filter((e) => subset.includes(e));
  rows = subset || filtered;
}
function primary(list) {
  if (!list.length) return null;
  return (
    list.find((e) => e.title === 'Instant Window Smoke' && e.spawn === 2) ||
    list.find((e) => e.instant && e.spawn === 1 && e.type === 'smoke') ||
    list[0]
  );
}
function resetZoom() {
  zoom = 1;
  offset = [0, 0];
}
function refresh({ keep = true, scroll = false, reset = false } = {}) {
  if (reset) resetZoom();
  filter();
  if (!keep || !rows.includes(active)) {
    active = primary(rows);
    view = defaultView(active);
    mag = 1;
  }
  if (active) {
    floorFor(active);
    store('session', { id: active.id, mode, point, side });
  }
  toolbar();
  directory(scroll);
  showDetail();
  position();
  draw();
  document.title = (active ? title(active) + ' · ' : '') + M().name + ' · Throwline';
  if (location.hash && (!active || location.hash !== '#' + active.id))
    try {
      history.replaceState(null, '', location.pathname + location.search);
    } catch {}
}
function choose(e, scroll = false) {
  if (!e) return;
  if (!rows.includes(e)) {
    subset = null;
    filter();
  }
  if (!filtered.includes(e)) {
    query.value = '';
    kind = 'all';
    side = 'both';
    mode = e.instant ? 'instant' : 'all';
    subset = null;
  }
  active = e;
  view = defaultView(active);
  mag = 1;
  if (zoom > 1 && !playersOn()) {
    let p = coord(e) || e.pos;
    let [x, y] = xy(p);
    const dim = size();
    offset = [(0.5 - x) * dim, (0.5 - y) * dim];
  }
  refresh({ scroll });
  if (popup === 'big') enlarge();
}
function switchMap(m) {
  map = m;
  query.value = '';
  subset = null;
  side = 'both';
  kind = 'all';
  active = null;
  mode = M().items.some((e) => e.instant) ? preferredMode : 'all';
  refresh({ keep: false, scroll: true, reset: true });
  const b = $('#maps .on');
  if(b)b.parentElement.scrollLeft = Math.max(0, b.offsetLeft - b.parentElement.clientWidth / 2);
}
function dirGroup(g) {
  const e = g[0],
    pick = g.includes(active),
    t = type(e);
  const subtitle = e.spawn ? '' : action(e);
  const chips = e.spawn
    ? '<div class="chips">' +
      g
        .map(
          (v) =>
            '<button class="' +
            (v === active ? 'active' : '') +
            '" data-id="' +
            v.id +
            '" title="Spawn ' +
            v.spawn +
            ' · ' +
            esc(action(v)) +
            ' · ' +
            esc(v.src[0]) +
            '" aria-label="' +
            esc(title(v)) +
            ' spawn ' +
            v.spawn +
            '">' +
            v.spawn +
            (g.filter((k) => k.spawn === v.spawn).indexOf(v) > 0 ? 'b' : '') +
            '</button>',
        )
        .join('') +
      '</div>'
    : '';
  let label = title(e);
  if (label === 'Dark Smoke' && map === 'anubis') label = 'Dark / Con Smoke';
  return (
    '<article class="entry ' +
    (pick ? 'active' : '') +
    '"><button class="name" data-id="' +
    e.id +
    '" title="' +
    esc(e.title) +
    '"><span class="tagIcon ' +
    t +
    '">' +
    icon(t, 18) +
    '</span><span class="grow"><strong>' +
    esc(label) + (e.local?' <small class="localBadge">Local</small>':'') +
    '</strong>' +
    (subtitle ? '<span class="tiny">' + esc(subtitle) + '</span>' : '') +
    '</span>' +
    (g.some((v) => fav.has(v.id)) ? '<span class="gold">' + icon('star', 13, true) + '</span>' : '') +
    badge(e) +
    '</button>' +
    chips +
    '</article>'
  );
}
function directory(scroll) {
  let groups = [];
  for (const e of rows) {
    let last = groups[groups.length - 1];
    if (e.spawn && last && same(e, last[0])) last.push(e);
    else groups.push([e]);
  }
  $('#resultHead').innerHTML =
    '<h2>' +
    (subset ? 'At this point' : 'Lineups') +
    '<span class="count">' +
    rows.length +
    '</span></h2>' +
    (subset
      ? '<button class="smallBtn" data-do="unpin">Show all ' + icon('close', 13) + '</button>'
      : '<button class="smallBtn" data-do="reset" title="Clear filters">Reset</button>');
  const noInstant =
    mode === 'instant' && !M().items.some((e) => e.instant && (side === 'both' || e.side === side));
  const message = noInstant
    ? 'No instant throws in this guide for ' + esc(M().name) + (side === 'both' ? '' : ' ' + side + ' side') + '.'
    : 'No lineups match these filters.';
  const extraCombos=mode==='instant'||query.value.trim()?comboList():'';
  res.innerHTML = rows.length||extraCombos
    ? groups.map(dirGroup).join('')+extraCombos
    : '<div class="empty"><p class="hint">' +
      message +
      '</p><button class="action" data-do="reset">Show all utility</button></div>';
  if (scroll) {
    const el = res.querySelector('.entry.active');
    if (el) {
      const b = el.getBoundingClientRect(),
        r = res.getBoundingClientRect();
      if (b.top < r.top || b.bottom > r.bottom) res.scrollTop += b.top - r.top - 6;
    }
  }
}
const cross =
  '<svg class="cross" viewBox="0 0 30 30" aria-hidden="true"><path d="M1 15h9m10 0h9M15 1v9m0 10v9M14 15h2" stroke="#101510" stroke-width="4"/><path d="M1 15h9m10 0h9M15 1v9m0 10v9M14 15h2" stroke="#85ff30" stroke-width="2"/></svg>';
const feet = '<span class="focusPoint"></span>';
const defaultView = (e) => (e?.chapter ? 'photo' : e?.card&&e.map==='train'&&[3,4].includes(e.spawn)?'card':'aim');
function project(cam, point, mag) {
  const [x, y, z, p, yaw, fov] = cam,
    r = Math.PI / 180;
  const dx = point[0] - x,
    dy = point[1] - y,
    dz = point[2] - z;
  const forward = Math.cos(yaw * r) * dx + Math.sin(yaw * r) * dy;
  const depth = forward * Math.cos(p * r) - dz * Math.sin(p * r);
  const scale = (mag * 0.5) / Math.tan(fov * r * 0.5) / Math.max(depth, 0.01);
  return [
    0.5 + scale * (Math.sin(yaw * r) * dx - Math.cos(yaw * r) * dy),
    0.5 - (16 / 9) * scale * (dz * Math.cos(p * r) + forward * Math.sin(p * r)),
    depth,
  ];
}

function walkOffset(e) {
  return ({"astwalk2":147,"astwalk4":99,"astwalk5":107})[e.id] || 0;
}
function walkCue(e,view,mag) {
  const distance = walkOffset(e);
  if (!distance || view !== 'aim') return '';
  const height = 100 * distance * mag / (990 * 4);
  return '<div class="walkCue" role="img" aria-label="Walk straight and jumpthrow at the pink dashes" style="height:' + height + '%">' +
    (mag >= 4 ? '<svg class="walkArrow" viewBox="0 0 24 28"><path d="M8 1h8v11h7L12 27 1 12h7z"/></svg>' : '') +
    '<svg class="walkTick" viewBox="0 0 64 10"><path d="M1 2h25v6H1zM38 2h25v6H38z"/></svg></div>';
}
// Train T4. The small inset in the CSAFAP sheet shows contact with the
// underside of the sign. Its inset coordinates are NOT camera coordinates.
function gateGuide(e,view,mag,mark) {
  if (e.id !== '12b14cdadb' || view !== 'aim' || mark !== 0) return '';
  // The actual release is outside every close-up. Show a labeled crop
  // of the 1× scene instead of moving the end mark onto the zoomed image.
  if (mag > 1) {
    return '<button type="button" class="gateInset" data-do="magnify" data-factor="1" ' +
      'title="Return to the full run at 1×" aria-label="Green edge at release. Show the full run at 1×">' +
      '<svg viewBox="218 540 500 360" aria-hidden="true"><image href="'+path(e)+'" width="2560" height="1440"/>' +
      '<circle cx="468" cy="720" r="32" fill="none" stroke="#180d19" stroke-width="14"/>' +
      '<circle cx="468" cy="720" r="32" fill="none" stroke="#ff55bd" stroke-width="9"/>' +
      '<path d="M 468 720h1" stroke="#fff" stroke-width="8" stroke-linecap="round"/></svg>' +
      '<span>Release · 1×</span></button>';
  }
  return '<div class="gateRun" role="img" aria-label="From the crosshair run left. Jumpthrow at the bottom edge of the green sign.">' +
    '<svg class="gateDash" viewBox="0 0 100 8" preserveAspectRatio="none">' +
    '<path d="M3 4H96" stroke="#1b0c1a" stroke-width="5"/><path d="M3 4H96" stroke="#ff58bc" stroke-width="2.5"/></svg>' +
    '<svg class="gateArrow" viewBox="0 0 28 24"><path d="M27 8H16V1L1 12l15 11v-7h11z"/></svg>' +
    '<span class="gateEnd"></span><b>Jumpthrow</b></div>';
}

function guideOverlay(e,view,mag,mark) {
  const g = e.guide,
    spot = view === 'spot',
    aim = view === 'aim';
  const [x, y, z] = e.pos;
  const camera = spot
    ? e.camera
    : [x, y, z + (aim && e.crouch ? 46 : 64), aim ? e.aim[0] : 90, e.aim[1], aim ? 106.260205 : 108];
  const label = aim ? g.label || e.title : e.title;
  const desc = aim ? (e.trace||e.route||e.atRelease?'':g.tip||action(e)) : e.atRelease?'Release here':g.note||'Stand here';
  const [cx, cy] = aim ? [0.5, 0.5] : project(camera, [x, y, z + 1], mag);
  let shape = '';
  if (!aim) {
    const ring = Array.from({ length: 64 }, (_, i) => {
      const a = (i * Math.PI) / 32;
      const [u, v] = project(camera, [x + Math.cos(a) * 15.8, y + Math.sin(a) * 15.8, z + 1], mag);
      return (u * 1600).toFixed(1) + ',' + (v * 900).toFixed(1);
    }).join(' ');
    shape =
      '<svg class="floorRing" viewBox="0 0 1600 900"><polygon points="' +
      ring +
      '" fill="currentColor" fill-opacity=".21" stroke="#18181a" stroke-width="13"/><polygon points="' +
      ring +
      '" fill="none" stroke="currentColor" stroke-width="8"/></svg>';
  }
  // Project the original guide label offset. Clamp text to leave the crosshair clear.
  let sx = 0.5,
    sy = 0.24;
  if (aim && g.target) {
    const target = project(camera, g.target, mag);
    const depth = Math.max(24, target[2]);
    const f = (0.375 * mag) / depth;
    sx = 0.5 - g.offset[1] * f;
    sy = 0.5 - (g.offset[2] * f * 16) / 9;
  } else if (spot) {
    sy = project(camera, [x, y, z + g.height], mag)[1];
  }
  const below = aim && sy > 0.51;
  const tx = Math.max(27, Math.min(73, sx * 100));
  const ty = below ? Math.max(69, Math.min(75, sy * 100)) : Math.max(25, Math.min(30, sy * 100));
  return (
    '<div class="guideLayer" style="color:' +
    g.color +
    ';--line:' +
    g.color +
    '">' +
    shape + moveLayer(e,view,mag) + walkCue(e,view,mag) + (mag===1?gateGuide(e,view,mag,mark):"") +
    '<div class="halo ' +
    (aim ? 'aimHalo' : 'standHalo') +
    '" style="left:' +
    cx * 100 +
    '%;top:' +
    cy * 100 +
    '%"></div>' +
    '<div class="guideText ' +
    (below ? 'under' : '') +
    '" style="left:' +
    tx +
    '%;top:' +
    ty +
    '%"><b>' +
    esc(label) +
    '</b><span>' +
    esc(desc) +
    '</span></div></div>' +
    (aim ? cross : '')
  );
}
function magnifications(viewMode=view) {
  return ['aim','lab'].includes(viewMode) ? [1, 2, 4, 8] : viewMode === 'spot' ? [1, 1.5, 2] : [1, 2, 4];
}
// Only the active view may request an upgrade. Standard images and markers stay usable independently.

function qualityButton(){
 return '<button data-do="quality" aria-pressed="'+highDetail+'" aria-label="High detail" title="High detail when online · click to toggle" class="'+(highDetail?'lit':'')+'">HD</button>';
}
(()=>{
 const ready=()=>highDetail&&navigator.onLine&&!document.hidden&&document.hasFocus();
 const visible=()=>Array.from(document.querySelectorAll(
  popup==='dual'?'.dualView .dualPane:not([hidden]) img.scene':popup==='big'?'.big .viewer img.scene':'#detail .viewer img.scene'
 ));
 let frame=0;
 const pending=new Map();
 function stop(){
  if(frame)cancelAnimationFrame(frame);
  frame=0;
  for(const next of pending.values())next.removeAttribute('src');
  pending.clear();
 }
 function queue(){
  if(!ready()){stop();return}
  if(!frame)frame=requestAnimationFrame(()=>{
    frame=0;
    const shown=visible();
    for(const [prev,next] of pending)if(!shown.includes(prev)){next.removeAttribute('src');pending.delete(prev)}
    shown.forEach(upgrade)
  });
 }
 async function upgrade(img){
  if(!ready()||img.dataset.detail||pending.has(img)||!img.isConnected)return;
  const url=img.getAttribute('src');
  if(!url||url.startsWith('hd/'))return;
  const next=new Image();
  pending.set(img,next);
  next.dataset.detail='hd';
  next.decoding='async';
  next.src='hd/'+url;
  try{
   await next.decode();
   if(pending.get(img)!==next||!ready()||!visible().includes(img))return;
   const current=img;
   if(!current||current.getAttribute('src')!==url)return;
   const pane=current.closest('.viewer'),tag=pane.querySelector('.renderTag');
   next.className=current.className;
   next.alt=current.alt;
   next.style.cssText=current.style.cssText;
   current.replaceWith(next);recover(pane);
   const desc=tag.textContent.replace(/ · \d+ px$/,'')+' · ';
   tag.textContent=desc+'HD '+next.naturalWidth+' px';
  }catch{
   if(next===pending.get(img))img.closest('.viewer')?.querySelector('[data-do="quality"]')?.setAttribute('title','Standard view · HD unavailable');
  }finally{if(next===pending.get(img))pending.delete(img)}
 }
 // A missing camera must never leave a floating crosshair over a blank image.
 function recover(pane){
  pane.querySelector('.cameraRetry')?.remove();
  pane.classList.remove('noCamera');
 }
 function retry(pane){
  const img=pane.querySelector('img.scene,.realShot img,.cardScene image');
  if(!img)return;
  if(img.hasAttribute('href'))img.replaceWith(img.cloneNode(true));
  else img.src=img.getAttribute('src');
 }
 document.addEventListener('error',ev=>{
  const img=ev.target;
  if(!img.matches?.('img.scene:not([data-fallback]),.realShot img,.cardScene image')||!img.isConnected)return;
  const pane=img.closest('.viewer');
  if(!pane||pane.querySelector('.cameraRetry'))return;
  const btn=document.createElement('button');
  btn.className='cameraRetry';
  btn.textContent=navigator.onLine?'Image unavailable · Retry':'Image not saved offline · Retry';
  btn.onclick=ev=>{ev.stopPropagation();retry(pane)};
  pane.classList.add('noCamera');pane.append(btn);
 },true);
 addEventListener('online',()=>document.querySelectorAll('.viewer.noCamera').forEach(retry));
 // No continuous rendering or background polling.
 document.addEventListener('load',ev=>{
  const pane=ev.target.closest?.('.viewer.noCamera');
  if(pane&&ev.target.matches('img.scene,.realShot img,.cardScene image'))recover(pane);
  if(ev.target.matches?.('img.scene:not([data-detail])'))queue();
 },true);
 for(const type of ['focus','online','pageshow'])addEventListener(type,queue);
 for(const type of ['blur','offline','pagehide'])addEventListener(type,stop);
 document.addEventListener('visibilitychange',queue);
 document.addEventListener('click',ev=>{
  queue();
 },true);
})();

function currentFrame(){return {active,view,mag,mark}}
function viewer(state=currentFrame()) {
  const {active,view,mag,mark}=state;
  const e = active,
    isAim = view === 'aim'||view==='lab',
    useCapture = e.capture&&(view==='aim'||view==='feet'),
    photo = view === 'photo'||view==='card',
    lens = isAim && mag >= 4;
  const markerName = ['Guide', 'Cross', 'Off'][mark];
  const modes = [
    ...(e.photo ? [['photo', 'Photo']] : []),
    ['aim', 'Aim'],
    ...(e.capture?[['lab','Lab']]:[]),
    ...(e.card ? [['card','Sheet']] : []),
    ['spot', e.atRelease?'Release':'Stand'],
    ['feet', 'Feet'],
  ];
  let media;
  if(useCapture){
    const src=path(e.capture,lens?'-zoom':isAim?'':'-feet');
    media='<img class="scene" data-fallback="'+[e.id,view,mag,mark].join(':')+'" src="'+src+'" alt="Matching CS2 camera" style="transform:scale('+(lens?mag/4:mag)+')">'+
      (mark===0?'<span class="captureRing"></span>':'')+(mark!==2?cross:'');
  }else if(e.local){
    media=localCanvas(e,view,mag,mark)+(mark!==2&&(isAim||view==='feet')?cross:'');
  }else if(view==='card'){
    media='<div class="cardScene" style="position:absolute;inset:0;transform:scale('+mag+')">'+cropGraphic(e.card,title(e))+'</div>';
  }else if (photo) {
    const [col, row, x, y] = e.photo;
    media =
      '<div class="realShot" style="transform-origin:' +
      x * 100 +
      '% ' +
      y * 100 +
      '%;transform:scale(' +
      mag +
      ')"><img alt="CSAFAP Astralis spawn ' +
      e.spawn +
      '" style="left:' +
      -col * 100 +
      '%;top:' +
      -row * 100 +
      '%" src="mirage/ref-Astralis.webp"></div>';
  } else {
    const suffix = lens ? '-zoom' : isAim ? '' : '-' + view;
    media =
      '<img class="scene" alt="' +
      (isAim ? 'Aim point' : view === 'spot' ? 'Stand here' : 'Foot placement') +
      ' for ' +
      esc(active.title) +
      '" src="' +
      path(e, suffix) +
      '" style="transform:scale(' +
      (lens ? mag / 4 : mag) +
      ')">' +
      (mark === 0
        ? guideOverlay(e,view,mag,mark)
        : mark === 1
          ? view === 'spot'
            ? '<div class="guideLayer">' + spotCross(e,mag) + '</div>'
            : cross
          : '');
  }
  const top = modes
    .map(
      ([cmd, txt]) =>
        '<button class="' + (view === cmd ? 'on' : '') + '" data-do="' + cmd + '">' + txt + '</button>',
    )
    .join('');
  const controls = magnifications(view)
    .map(
      (n) =>
        '<button class="' +
        (n === mag ? 'lit' : '') +
        '" data-do="magnify" data-factor="' +
        n +
        '" aria-pressed="' +
        (mag === n) +
        '">' +
        n +
        '×</button>',
    )
    .join('');
  return (
    '<div class="viewer'+(isAim&&e.id==='12b14cdadb'?' hasLine gateAim':isAim&&walkOffset(e)?' hasLine walkAim'+(mag===8?' walkZoom':''):e.trace&&isAim?' hasLine':'')+'" data-do="full" title="Click to ' +
    (popup === 'big' ? 'close' : 'enlarge') +
    ' · Scroll to zoom">' +
    media + (isAim && mag>1 ? gateGuide(e,view,mag,mark) : '') +
    (!photo&&mark!==0&&(e.trace||e.route||e.atRelease||(isAim&&(walkOffset(e)||e.id==="12b14cdadb")))?'<button class="restoreGuide" data-do="restoreGuide">Show guide</button>':'')+
    (isAim&&mark===0&&inputLabel(e)?'<span class="moveTag">'+esc(inputLabel(e))+'</span>':'')+
    '<div class="aimTools group">' +
    top +
    '</div>' +
    '<div class="aimTools top">' + (photo||(e.local&&!useCapture)?'':qualityButton()) + '<button data-do="full" title="Enlarge or close (F)" aria-label="Toggle full view">' +
    icon(popup === 'big' ? 'close' : 'fit', 17) +
    '</button></div>' +
    '<div class="aimTools bot">' +
    (photo
      ? ''
      : '<button data-do="cross" title="Guide, crosshair or no marker (C)" aria-label="Cycle marker" class="' +
        (mark === 0 ? 'lit' : '') +
        '">' +
        icon('target', 14) +
        markerName +
        '</button>') +
    controls +
    '</div>' +
    '<span class="renderTag">' +
    (useCapture?'CS2 · Matching camera':e.local?(view==='spot'?'Lab · Stand & route':'Lab · Collision view'):photo ? (e.map==='dust2'?'CSAFAP · Original sheet':'CSAFAP')
     : (M().native?'CS2':'Render') + ' · ' + (isAim ?
        (e.chapter?'≈ Aim · ':'')+(lens?'4× lens':(e.instant ? (M().native?'1280':'1152') : (M().native?'896':'800'))+' px')
        : (view==='feet'?'Feet':(e.atRelease?'Release':'Stand')))) +
    '</span></div>'
  );
}
function spotCross(e,mag) {
  const [x, y, z] = e.pos;
  const [cx, cy] = project(e.camera, [x, y, z + 1], mag);
  return '<span style="position:absolute;left:' + cx * 100 + '%;top:' + cy * 100 + '%">' + cross + '</span>';
}
function lensStep(delta, wrap = false) {
  const steps = magnifications();
  const next = steps.indexOf(mag) + delta;
  const val = wrap
    ? steps[(next + steps.length) % steps.length]
    : steps[Math.max(0, Math.min(next, steps.length - 1))];
  if (val !== mag) {
    mag = val;
    toggleView();
  }
}
document.addEventListener(
  'wheel',
  (ev) => {
    if (!ev.target.closest('.viewer') || ev.ctrlKey || !ev.deltaY) return;
    if(popup==='dual'){ev.preventDefault();dualWheel(ev);return}
    ev.preventDefault();
    lensStep(ev.deltaY < 0 ? 1 : -1);
  },
  { passive: false },
);
const related = () => (active ? filtered.filter((e) => same(active, e)) : []);
function showDetail() {
  const d = $('#detail'),
    e = active;
  if (!e) {
    d.innerHTML =
      '<div class="empty"><h2>Choose another throw</h2><p class="hint">Clear the filters to see all ' +
      M().items.length +
      ' lineups on ' +
      esc(M().name) +
      '.</p><button class="action" data-do="reset">Show all utility</button></div>';
    return;
  }
  const list = related(),
    star = fav.has(e.id),
    tag = e.spawn ? 'Spawn ' + e.spawn : e.instant ? 'Instant' : 'Utility';
  const note = e.photo
    ? 'Sheet ' +
      e.spawn +
      ' · Practice CT' +
      e.menu +
      (e.chapter ? ' · Aim at the cross. Walk straight without moving the mouse. Jumpthrow when the crosshair reaches the pink dashes. Aim is approximate. Check Photo for the original.' : ' · Use the green cross for W + Jumpthrow.')
    : e.map === 'inferno' && e.side === 'CT' && [4, 5].includes(e.spawn)
      ? 'Practice menu CT' + (9 - e.spawn) + ' · Guide spawn ' + e.spawn
      : '';
  const extra =
    e.alt &&
    e.alt.toLowerCase() !== title(e).toLowerCase() &&
    !e.alt.includes('Spawn') &&
    !e.title.includes(e.alt)
      ? 'Also listed as ' + esc(e.alt)
      : '';
  const s = action(e),
    throwText = s
      .replace(/^(Standing|Crouched) (?!(line|or|and))/i, '')
      .replace(/^./, (v) => v.toUpperCase());
  const sourceNote = e.pair ? ' / Direct from spawn' : e.prior ? ' / After Window' : e.photo
    ? e.chapter
      ? ' / Walk'
      : ' / W'
    : e.spawn && list.filter((v) => v.spawn === e.spawn).length > 1
      ? ' / ' + (e.src[0].includes('Instant') ? 'Instant guide' : 'Map guide')
      : '';
  const credit=e.local?' · <span class="localBadge">Local · Simulated</span>':M().workshop?' · '+sourceLink(M())+' · Simulated':'';
  const heading =
    '<div class="row titleRow"><div class="grow"><div class="cap">' +
    badge(e) +
    ' ' +
    esc(M().name) +
    ' <span> / </span> ' +
    (M().workshop&&!e.spawn?esc(e.type==='he'?'HE':e.type):tag) +
    sourceNote + credit +
    (e.instant ? ' ' + icon('bolt', 13, true) : '') +
    '</div><h1>' +
    esc(title(e)) +
    '</h1></div>' + dualButton(e) + '<button data-do="info" class="iconBtn" title="Coordinates and guide" aria-label="Coordinates and guide">' +
    icon('pin', 18) +
    '</button><button '+(e.local?'data-do="sources" class="iconBtn" title="Local source" aria-label="Local source"':'data-do="share" class="iconBtn" title="Copy lineup URL" aria-label="Copy lineup URL"')+'>' +
    icon(e.local?'layers':'link', 18) +
    '</button><button data-do="save" class="favorite ' +
    (star ? 'on' : '') +
    '" title="' +
    (star ? 'Remove from saved' : 'Save this lineup') +
    '" aria-label="Toggle saved" aria-pressed="' +
    star +
    '">' +
    icon('star', 20, star) +
    '</button></div>';
  const compare =
    list.length > 1
      ? '<div class="compare"><div class="row"><h3>' +
        (e.spawn ? 'Compare spawns' : 'Other lineups') +
        '</h3><span class="tiny">' +
        list.length +
        ' views</span></div><div class="strip">' +
        list
          .map(
            (v, i) =>
              '<button data-id="' +
              v.id +
              '" class="shot ' +
              (v === e ? 'active' : '') +
              '" title="' +
              esc(
                (v.spawn ? 'Spawn ' + v.spawn : 'Option ' + (i + 1)) + ' · ' + action(v) + ' · ' + v.src[0],
              ) +
              '">' +
              preview(v) +
              '<em>' +
              (v.spawn || i + 1) +
              (v.spawn && list.filter((t) => t.spawn === v.spawn).indexOf(v) > 0 ? 'b' : '') +
              '</em></button>',
          )
          .join('') +
        '</div></div>'
      : '';
  const source = e.chapter
    ? 'Discord photo · Approx. angle from NartOutHere'
    : e.src.map((x) => x.replaceAll('_', ' ')).join(' · ');
  d.innerHTML =
    heading +
    viewer() +
    '<div class="instruction"><div><span class="cap">Line up</span><strong>' +
    (e.atRelease?'In motion':e.crouch ? 'Crouched' : 'Standing') +
    '</strong></div><div><span class="cap">Throw</span><strong>' +
    esc(e.prior?'After Window · W + jumpthrow (guide)':throwText) +
    '</strong></div></div>' +
    (note || extra ? '<p class="extra">' + [note, extra].filter(Boolean).join(' · ') + '</p>' : '') +
    (e.local?localInstructions(e):movementStrip(e)) +
    compare +
    (e.local?localCredit(e):M().workshop?'<div class="source workshopSource">'+sourceLink(M(),true)+' · '+M().workshop.mode+'</div>':
    '<div class="source"><span title="Guide source">CSAFAP · '+esc(source)+'</span></div>');
  d.scrollTop = 0;
  const el = d.querySelector('.shot.active');
  if (el)
    el.parentElement.scrollLeft =
      el.offsetLeft - el.parentElement.offsetLeft - el.parentElement.clientWidth * 0.38;
}
function preview(e) {
  if(e.capture&&navigator.onLine)return '<img src="'+path(e.capture,'-small')+'" alt="Matched CS2 capture">'+cross;
  if(e.local)return '<span class="localPreview">'+icon('target',22)+' Local</span>';
  if (e.card&&e.map==='train'&&[3,4].includes(e.spawn))
    return '<span class="thumbCrop">'+cropGraphic(e.card,title(e))+'</span>';
  if (!e.photo)
    return '<img src="' + path(e, '-small') + '" alt="' + esc(title(e)) + '" loading="lazy">' + thumbLine(e) + cross;
  const [col, row, x, y] = e.photo;
  return (
    '<span class="previewPhoto"><img alt="Astralis · ' +
    esc(action(e)) +
    '" src="mirage/ref-Astralis.webp" style="left:calc(50% - ' +
    (col + Math.max(0.46, Math.min(0.54, x))) * 110 +
    '%);top:calc(50% - ' +
    (row + Math.max(0.31, Math.min(0.69, y))) * 166.57 +
    '%)"></span>'
  );
}
function position() {
  const e = active,
    p = $('#position');
  if (!e) {
    p.hidden = true;
    return;
  }
  p.hidden = false;
  if(e.local){
    p.innerHTML='<div><div class="cap">Start position</div><h3>'+e.pos.map(n=>Math.round(n)).join(' · ')+'</h3><span class="tiny">CS2 coordinates</span></div><button class="action" data-do="feet">Feet</button>';return;
  }
  if (!e.spawn) {
    p.innerHTML =
      '<div><div class="cap">Position</div><h3>'+(e.atRelease?'Release point':'Foot placement')+'</h3><span class="tiny">Look straight down</span></div><button class="feetBtn" title="Show feet view" data-do="feet" style="background-image:url(' +
      path(e, '-feet') +
      ')">' +
      feet +
      '</button>';
    return;
  }
  const pts = Object.entries(M().spawns)
    .filter(([id]) => id.replace(/[0-9]/g, '') === e.side)
    .map(([id, v]) => [parseInt(id.replace(/\D/g, '')), v[0], -v[1]]);
  const opts = filtered.filter((v) => v.spawn && v.side === e.side);
  p.innerHTML =
    '<div><div class="cap">' +
    e.side +
    ' spawn</div><h3>Position ' +
    e.spawn +
    '</h3><div class="plotToggle"><button data-plot="dots" aria-pressed="'+(!miniPhoto)+'" class="'+(!miniPhoto?'lit':'')+'">Radar</button><button data-plot="photo" aria-pressed="'+miniPhoto+'" class="'+(miniPhoto?'lit':'')+'">Photo</button></div></div><div id="plot"></div>';
  if(miniPhoto){
    const box=$('#plot');box.className='picture';box.innerHTML='<div class="spawnSurface"></div>';photoMap(box,e.side,true);return
  }
  const plot = $('#plot'),
    minX = Math.min(...pts.map((v) => v[1])),
    maxX = Math.max(...pts.map((v) => v[1])),
    minY = Math.min(...pts.map((v) => v[2])),
    maxY = Math.max(...pts.map((v) => v[2]));
  const w = plot.clientWidth,
    h = plot.clientHeight;
  let closest = Infinity;
  const points = pts.map(([n, x, y]) => [
    n,
    ((x - minX) / (maxX - minX || 1)) * (w - 36) + 18,
    ((y - minY) / (maxY - minY || 1)) * (h - 32) + 16,
  ]);
  for (const a of points)
    for (const b of points) if (a !== b) closest = Math.min(closest, Math.hypot(a[1] - b[1], a[2] - b[2]));
  const font = Math.max(9, Math.min(15, closest * 0.53));
  plot.innerHTML = points
    .map(([n, x, y]) => {
      const row = opts.find((v) => same(v, e) && v.spawn === n) || opts.find((v) => v.spawn === n);
      return (
        '<button class="number ' +
        (n === e.spawn ? 'active' : row ? 'available' : '') +
        '" style="top:' +
        y +
        'px;left:' +
        x +
        'px;font-size:' +
        font +
        'px" ' +
        (row ? 'data-id="' + row.id + '"' : 'disabled') +
        ' title="Spawn ' +
        n +
        ' · ' +
        (row ? esc(title(row)) : 'No matching lineup') +
        '">' +
        n +
        '</button>'
      );
    })
    .join('');
}
// CS2 overview origin is top left. The in-game y axis points up.
function xy(p) {
  const meta = M().meta;
  return [(p[0] - meta.pos_x) / (meta.scale * 1024), (meta.pos_y - p[1]) / (meta.scale * 1024)];
}
const size = () => Math.min(radar.clientWidth, radar.clientHeight) * zoom;
// Recalculate only in response to a selection, zoom, drag or layout change.
function draw() {
  const w = radar.clientWidth,
    h = radar.clientHeight,
    d = size(),
    world = $('#world'),
    meta = M().meta;
  if (!d) return;
  radar.classList.toggle('players',playersOn());
  if(playersOn()){drawPlayers();return}
  $('#localLines').classList.toggle('on',freeLines);
  $('#localLines').setAttribute('aria-pressed',String(freeLines));
  $('#level').innerHTML = icon('layers', 15) + (meta.floors ? meta.floors[Number(lower)].label : lower ? 'Lower' : 'Upper');
  offset = offset.map((v, i) => Math.min(d * 0.48, Math.max(-d * 0.48, v)));
  const ox = (w - d) / 2 + offset[0],
    oy = (h - d) / 2 + offset[1];
  world.style.cssText = 'width:' + d + 'px;height:' + d + 'px;left:' + ox + 'px;top:' + oy + 'px';
  const pp = (p) => xy(p).map((n) => n * d);
  const pos = (x, y) => 'left:' + x + 'px;top:' + y + 'px';
  const floorVisible = (p) => lowerAt(p) === lower;
  const orig = active && active.pos,
    land = active && where(active);
  $('#terrain').classList.toggle('on', terrain);
  $('#terrain').setAttribute('aria-pressed', String(terrain));
  $('#terrain').textContent = terrain ? 'Radar' : 'Terrain';
  const radarMap=M().base||map;
  const parts = [
    '<img draggable="false" alt="' +
      esc(M().name) +
      ' radar" class="baseMap ' +
      (lower ? 'under' : '') +
      '" src="' +
      radarMap +
      '/radar.webp">',
  ];
  if (lower)
    parts.push('<img draggable="false" alt="Lower level" class="baseMap" src="' + radarMap + '/lower.webp">');
  if (terrain)
    parts.push(
      '<img draggable="false" alt="Textured overhead map" class="baseMap terrain" src="' +
        radarMap +
        '/' +
        (lower ? 'basement' : 'terrain') +
        '.webp?v=3">',
    );
  // Keep the decoded radar in place when only the markers or zoom change.
  if(meta.floors){
    const floor=meta.floors[Number(lower)];
    parts.length=0;
    parts.push('<img draggable="false" alt="'+esc(M().name+' · '+floor.label)+'" class="baseMap" src="'+radarMap+'/'+floor.radar+'.webp">');
    if(terrain)parts.push('<img draggable="false" alt="Textured overhead map" class="baseMap terrain" src="'+radarMap+'/'+floor.terrain+'.webp">');
  }
  if(M().custom&&!M().base){
    parts.length=0;
    const g=M().items[0],slice=Math.round((active||g).pos[2]+96);
    parts.push(localCanvas(g,'radar',1,2,slice));
  }
  const background = parts.join('');
  parts.length = 0;
  if (world.dataset.layer !== background) {
    world.innerHTML = background + '<div class="radarPins"></div>';
    world.dataset.layer = background;
  }
  for (const k of ['a', 'b'])
    if (meta['bomb' + k + '_x'] !== undefined)
      parts.push(
        '<span class="site" style="' +
          pos(meta['bomb' + k + '_x'] * d, meta['bomb' + k + '_y'] * d) +
          '">' +
          k.toUpperCase() +
          '</span>',
      );
  if (orig && land && [orig, land].some(floorVisible)) {
    const [x, y] = pp(orig),
      [tx, ty] = pp(land);
    const a = 'M ' + x + ' ' + y + ' L ' + tx + ' ' + ty;
    parts.push(
      '<svg class="route"><path d="' +
        a +
        '" stroke="#0a1208" stroke-opacity=".84" stroke-width="4"/><path d="' +
        a +
        '" stroke="#c3fa63" stroke-width="2" stroke-dasharray="6 4"/></svg>',
    );
    const other = point === 'origin' ? land : orig,
      [ax, ay] = pp(other);
    parts.push(
      '<span class="anchor ' +
        (active.area && other === land ? 'guess' : '') +
        '" style="' +
        pos(ax, ay) +
        '"></span>',
    );
  }
  parts.push(routeOnRadar(pp,floorVisible));
  clusters = [];
  let unmapped = 0,
    otherFloor = 0;
  const candidates = filtered.filter((e) => {
    const p = coord(e);
    if (!p) {
      unmapped++;
      return false;
    }
    if (!floorVisible(p)) {
      otherFloor++;
      return false;
    }
    return true;
  });
  candidates.sort((a, b) => (b === active) - (a === active));
  for (const e of candidates) {
    const [x, y] = pp(coord(e));
    let g = clusters.find((g) => Math.hypot(x - g.x, y - g.y) < (mode === 'instant' ? 21 : 18));
    if (!g) {
      g = { x, y, items: [] };
      clusters.push(g);
    }
    g.items.push(e);
  }
  clusters.forEach(({ x, y, items }, i) => {
    const selected = items.includes(active),
      several = items.length > 1,
      team = items.every((e) => e.side === items[0].side) ? items[0].side.toLowerCase() : 'mixed';
    const names = [...new Set(items.map((e) => title(e)))];
    const tip = names.join(' / ') + ' · ' + items.length + (items.length === 1 ? ' throw' : ' throws');
    let label =
      selected && mode === 'instant'
        ? point === 'origin'
          ? active.spawn
            ? 'Spawn ' + active.spawn
            : 'Start'
          : short(active)
        : '';
    const half = label.length * 3.65 + 9,
      shift = Math.max(half - x - ox, Math.min(0, w - x - ox - half));
    const badge =
      label && label.length < 23
        ? '<b class="' +
          (y + oy < 47 ? 'below' : '') +
          '" style="transform:translateX(' +
          shift +
          'px)">' +
          esc(label) +
          '</b>'
        : '';
    parts.push(
      '<button data-pin="' +
        i +
        '" title="' +
        esc(tip) +
        '" aria-label="' +
        esc(tip) +
        '" style="' +
        pos(x, y) +
        '" class="pin ' +
        team +
        (several ? ' multi' : ' single') +
        (selected ? ' selected' : '') +
        (items.every((e) => e.area) && point === 'target' ? ' guess' : '') +
        '">' +
        (several ? items.length : '') +
        badge +
        '</button>',
    );
  });
  world.lastElementChild.innerHTML = parts.join('');
  let legend =
    point === 'target' && active?.area
      ? '≈ Target area'
      : otherFloor && !candidates.length
        ? 'Change floor for ' + otherFloor + ' throws'
        : point === 'target' && unmapped
          ? unmapped + ' without landing'
          : 'Click a pin · scroll to zoom';
  if (active && !where(active) && point === 'target') legend = 'No landing · use Throw from';
  if(freeLines&&(!M().workshop||M().freeLines.length))legend='Blue · all local annotations';
  else if(active?.route)legend='Pink · movement path';
  else if(active?.atRelease)legend='Start pin · release here';
  $('#legend').innerHTML =
    '<i class="dot T"></i>T <i class="dot CT"></i>CT <i class="dot" style="color:var(--lime)"></i>Selected<span class="grow">' +
    legend +
    '</span>';
  if(M().workshop)$('#legend').innerHTML='<i class="dot" style="color:#b9c9d6"></i>Any · '+M().workshop.mode+'<span class="grow">'+legend+'</span>';
}
function pin(i) {
  const prev = subset;
  const g = clusters[i];
  if (!g) return;
  const ids = new Set(g.items);
  subset = filtered.filter((v) => ids.has(v));
  rows = subset;
  let next = rows.find((e) => e.spawn && e.spawn === active?.spawn && e.side === active.side) || rows[0];
  if (
    rows.length > 1 &&
    rows.includes(active) &&
    prev &&
    prev.length === rows.length &&
    prev.every((e) => rows.includes(e))
  )
    next = rows[(rows.indexOf(active) + 1) % rows.length];
  choose(next, true);
  res.scrollTop = 0;
}
function zoomMap(k, px = 0, py = 0) {
  const before = zoom;
  zoom = Math.max(1, Math.min(8, zoom * k));
  const ratio = zoom / before;
  offset = zoom === 1 ? [0, 0] : [px + (offset[0] - px) * ratio, py + (offset[1] - py) * ratio];
  draw();
}
radar.addEventListener(
  'wheel',
  (ev) => {
    ev.preventDefault();
    const r = radar.getBoundingClientRect();
    zoomMap(
      ev.deltaY < 0 ? 1.32 : 1 / 1.32,
      ev.clientX - r.left - r.width / 2,
      ev.clientY - r.top - r.height / 2,
    );
  },
  { passive: false },
);
radar.addEventListener('pointerdown', (ev) => {
  if (ev.target.closest('button')) return;
  downPoint = [ev.clientX, ev.clientY];
  drag = offset.slice();
  radar.setPointerCapture(ev.pointerId);
});
radar.addEventListener('pointermove', (ev) => {
  if (!drag || zoom === 1) return;
  offset = [drag[0] + ev.clientX - downPoint[0], drag[1] + ev.clientY - downPoint[1]];
  draw();
});
radar.addEventListener('pointercancel', () => (drag = null));
radar.addEventListener('pointerup', (ev) => {
  if (!drag) return;
  drag = null;
  if (Math.hypot(ev.clientX - downPoint[0], ev.clientY - downPoint[1]) > 5) return;
  if(playersOn()){if(subset){subset=null;refresh({scroll:true})}return}
  const b = $('#world').getBoundingClientRect();
  const distances = clusters
    .map((g, i) => [Math.hypot(ev.clientX - b.left - g.x, ev.clientY - b.top - g.y), i])
    .sort((a, b) => a[0] - b[0]);
  if (distances.length && distances[0][0] < 30) pin(distances[0][1]);
  else if (subset) {
    subset = null;
    refresh({ scroll: true });
  }
});
function openPopup(type, heading, body, style = 'small', other = '') {
  popup = type;
  dialog.className = style;
  $('#overlay').innerHTML =
    '<div class="overlayHead"><h2>' +
    esc(heading) +
    '</h2><span class="grow"></span>' +
    other +
    '<button class="iconBtn" aria-label="Close" data-do="close">' +
    icon('close', 20) +
    '</button></div>' +
    body;
  if (!dialog.open) dialog.showModal();
}
function closePopup() {
  const big = popup === 'big' || popup === 'dual';
  dialog.close();
  popup = '';
  $('#overlay').innerHTML = '';
  if (big) toggleView();
}
dialog.addEventListener('cancel', (e) => {
  e.preventDefault();
  closePopup();
});
dialog.addEventListener('click', (e) => {
  if (e.target === dialog) closePopup();
});
function enlarge() {
  if (!active) return;
  popup = 'big';
  openPopup(
    'big',
    title(active) + (active.spawn ? ' · ' + active.side + ' ' + active.spawn : ''),
    viewer(),
    'big',
    '<span class="method">' +
      esc(active.cue||action(active)) +
      '</span><button class="iconBtn" aria-label="Previous" data-do="prev">' +
      icon('left') +
      '</button><button class="iconBtn" aria-label="Next" data-do="next">' +
      icon('right') +
      '</button>',
  );
}
let sheetSort = 'target',
  sheetSide;
let refIndex = 0,
  refScale = 1,
  refShift = [0, 0],
  refDrag = null;
function referenceMatch(e) {
  if (!e) return 0;
  const sub = short(e)
    .toLowerCase()
    .replace(/[^a-z]/g, '');
  const aliases = {
    topcon: 'topconnector',
    mid: 'middoors',
    ventrush: 'ventlurk',
    donut: 'middonut',
    fastestdonutsmokearush: 'adonut',
    window: map === 'ancient' ? 'redroom' : 'window',
  };
  if (sub === 'mid' && map === 'dust2' && e.spawn >= 12) return 1;
  const slug = aliases[sub] || sub;
  return Math.max(
    0,
    M().sheets.findIndex((s) => s.side === e.side && s.label.toLowerCase().replace(/[^a-z]/g, '') === slug),
  );
}
function originals(i = referenceMatch(active)) {
  if (!M().sheets.length) return;
  const list = M().sheets;
  refIndex = (i + list.length) % list.length;
  refScale = 1;
  refShift = [0, 0];
  refDrag = null;
  const chosen = list[refIndex];
  const links = list
    .map(
      (s, k) =>
        '<button data-ref="' +
        k +
        '" class="' +
        (k === refIndex ? 'on' : '') +
        '">' +
        badge(s) +
        esc(s.label) +
        '</button>',
    )
    .join('');
  openPopup(
    'originals',
    M().name + ' · CSAFAP originals',
    '<div class="refNav">' +
      links +
      '</div><div id="refArea"><img alt="' +
      esc(chosen.label) +
      '" draggable="false" src="' +
      map +
      '/' +
      chosen.file +
      '"></div><div class="refFoot"><span>Click to zoom · Drag to pan · ← → Change sheet</span><button data-rzoom="out">−</button><button data-rzoom="reset" id="refZoom">1×</button><button data-rzoom="in">+</button></div>',
    'originals',
    '<button class="iconBtn" aria-label="Previous sheet" data-ref="' +
      (refIndex - 1) +
      '">' +
      icon('left') +
      '</button><button class="iconBtn" aria-label="Next sheet" data-ref="' +
      (refIndex + 1) +
      '">' +
      icon('right') +
      '</button>',
  );
  const box = $('#refArea');
  box.addEventListener(
    'wheel',
    (ev) => {
      if (ev.ctrlKey) return;
      ev.preventDefault();
      zoomRef(ev.deltaY < 0 ? 1.35 : 1 / 1.35, ev);
    },
    { passive: false },
  );
  box.addEventListener('pointerdown', (ev) => {
    refDrag = [ev.clientX, ev.clientY, ...refShift];
    box.setPointerCapture(ev.pointerId);
  });
  box.addEventListener('pointermove', (ev) => {
    if (!refDrag || refScale === 1) return;
    refShift = [refDrag[2] + ev.clientX - refDrag[0], refDrag[3] + ev.clientY - refDrag[1]];
    renderRef();
  });
  box.addEventListener('pointerup', (ev) => {
    if (refDrag && Math.hypot(ev.clientX - refDrag[0], ev.clientY - refDrag[1]) < 4)
      zoomRef(refScale > 1 ? 0 : 2, ev);
    refDrag = null;
  });
  box.addEventListener('pointercancel', () => (refDrag = null));
}
function zoomRef(k, ev) {
  const r = $('#refArea').getBoundingClientRect();
  const prior = refScale;
  refScale = Math.max(1, Math.min(6, k * prior));
  const x = ev ? ev.clientX - r.left - r.width / 2 : 0,
    y = ev ? ev.clientY - r.top - r.height / 2 : 0;
  const ratio = refScale / prior;
  refShift = [x + (refShift[0] - x) * ratio, y + (refShift[1] - y) * ratio];
  renderRef();
}
function renderRef() {
  const target = $('#refArea img');
  const dim = [target.clientWidth, target.clientHeight];
  refShift = refShift.map((s, i) => Math.sign(s) * Math.min(Math.abs(s), ((refScale - 1) * dim[i]) / 2));
  target.style.transform = 'translate(' + refShift[0] + 'px,' + refShift[1] + 'px) scale(' + refScale + ')';
  $('#refZoom').textContent = +refScale.toFixed(1) + '×';
  $('#refArea').classList.toggle('zoomed', refScale > 1);
}

function sheet(team = side, sort = sheetSort) {
  if(M().custom)return;
  if(M().workshop)return M().pictures.CT||M().pictures.T?workshopSheet():undefined;
  sheetSort = sort;
  sheetSide = team;
  const spawnOrder = sort === 'spawn';
  const all = M().items.filter((e) => e.instant && (team === 'both' || team === e.side));
  const grouped = new Map();
  for (const e of all) {
    const k = e.side + (spawnOrder ? e.spawn : e.title);
    if (!grouped.has(k)) grouped.set(k, []);
    grouped.get(k).push(e);
  }
  let body = '<div class="sheetBody">';
  const originalsList = M()
    .sheets.map((s, i) =>
      team !== 'both' && s.side !== team
        ? ''
        : '<button data-ref="' + i + '">' + badge(s) + esc(s.label) + '</button>',
    )
    .join('');
  if (originalsList) body += '<div class="refNav sheetNav"><b>Original sheets</b>' + originalsList + '</div>';
  const shown=all.length?[...new Set(all.map(e=>e.side))]:(team==='both'?['T','CT']:[team]);
  body+='<div class="formations">'+shown.map(side=>{
    const f=map+'/formation-'+side+'.webp';
    const src=typeof asset==='function'?asset(f):f;
    return '<button type="button" aria-expanded="false" title="Enlarge or restore spawn picture" data-picture="'+side+'"><img alt="'+esc(M().name)+' '+side+' spawn positions" src="'+src+'"></button>';
  }).join('')+'</div>';
  if (!all.length)
    body +=
      '<div class="empty"><p>No instant throws are recorded for ' +
      M().name +
      (team === 'both' ? '' : ' ' + team) +
      ' in these guides.</p><button class="action" data-do="reset">Browse all utility</button></div>';
  const chosen = (e) =>
    active && e.side === active.side && (spawnOrder ? active.spawn === e.spawn : same(active, e));
  const groups = [...grouped.values()].sort(
    (a, b) =>
      Number(chosen(b[0])) - Number(chosen(a[0])) ||
      a[0].side.localeCompare(b[0].side) * -1 ||
      (spawnOrder ? (a[0].spawn || 99) - (b[0].spawn || 99) : b.length - a.length),
  );
  for (const g of groups) {
    const label = spawnOrder ? (g[0].spawn ? 'Spawn ' + g[0].spawn : 'Follow-up') : title(g[0]);
    body +=
      '<section class="sheetGroup"><h3>' +
      badge(g[0]) +
      ' &nbsp;' +
      esc(label) +
      '</h3><div class="tiles">' +
      g
        .map((e) => {
          const duplicates = g.filter((v) => v.spawn === e.spawn && same(v, e)).length > 1;
          const marker = spawnOrder ? title(e) : e.spawn ? 'Spawn ' + e.spawn : 'Follow-up';
          return (
            '<button class="tile ' +
            (e === active ? 'active' : '') +
            '" data-go="' +
            e.id +
            '"><div>' +
            preview(e) +
            '<em>' +
            esc(marker) +
            '</em></div><span>' +
            esc(action(e)) +
            (duplicates
              ? '<br><small class="subtle">' + esc(e.src[0].replaceAll('_', ' ')) + '</small>'
              : '') +
            '</span></button>'
          );
        })
        .join('') +
      '</div></section>';
  }
  openPopup(
    'sheet',
    M().name + ' · Spawn sheet',
    body + '</div>',
    'sheet',
    (M().sheets.length
      ? '<button id="viewOriginals" data-ref="' + referenceMatch(active) + '">Originals</button>'
      : '') +
      '<div class="switch">' +
      ['target', 'spawn']
        .map(
          (v) =>
            '<button data-sorting="' +
            v +
            '" class="' +
            (v === sort ? 'on' : '') +
            '">' +
            (v === 'target' ? 'By target' : 'By spawn') +
            '</button>',
        )
        .join('') +
      '</div><div class="switch">' +
      ['both', 'T', 'CT']
        .map(
          (v) =>
            '<button data-team="' +
            v +
            '" class="' +
            (team === v ? 'on' : '') +
            '">' +
            (v === 'both' ? 'Both' : v) +
            '</button>',
        )
        .join('') +
      '</div>',
  );
}
function saved() {
  const list = [...fav].reverse().map((k) => byID.get(k)).filter(Boolean);
  const extras=mapShelf.thera.filter(r=>mapShelf.saved.has(r.key)).map(r=>
    '<button class="savedRow" data-thera="'+r.key+'"><img src="/thera/cover-small.webp" alt=""><span class="grow"><strong>Thera · '+mapShelf.title(r)+'</strong><span class="sideTag CT">CT</span> Smoke angle</span>'+icon('right')+'</button>').join('');
  const contents = extras + list
    .map(
      (e) =>
        '<button class="savedRow" data-go="' +
        e.id +
        '"><img loading="lazy" src="' +
        path(e, '-small') +
        '" alt=""><span class="grow"><strong>' +
        esc(Mname(e) + ' · ' + title(e)) +
        '</strong>' +
        badge(e) +
        ' ' +
        (e.spawn ? 'Spawn ' + e.spawn + ' · ' : '') +
        esc(action(e)) +
        '</span>' +
        icon('right') +
        '</button>',
    )
    .join('');
  openPopup(
    'saved',
    'Saved lineups',
    '<div class="sheetBody">' +
      (contents ||
        '<p class="hint">Use the star beside a lineup to save it here. Saved throws stay in this browser.</p>') +
      '</div>',
  );
}
const Mname = (e) => catalog[e.map].name;
function help() {
  const keys = [
    ['Search this map', '/'],
    ['Previous or next lineup', '←', '→'],
    ['Select a spawn for this throw', '1–9'],
    ['Two throws side by side', 'D'],
    ['Open spawn picker', 'B'],
    ['Open quick image sheets', 'Q'],
    ['Show spawn sheet', 'G'],
    ['Toggle aim and feet', 'V'],
    ['Zoom in on the crosshair', 'Z'],
    ['Cycle guide, crosshair and clean view', 'C'],
    ['Show standing position', 'P'],
    ['Clickable spawn pictures in Instants', 'U'],
    ['Switch terrain and radar', 'M'],
    ['Original CSAFAP sheets on this map', 'R'],
    ['Enlarge the image', 'F'],
    ['Saved lineups', 'S'],
    ['Close or clear selection', 'Esc'],
  ];
  openPopup(
    'help',
    'Using Throwline',
    '<div class="helpBody"><h3>Dual view</h3><p>Press D for two throws in order. The lime badge counts preset sequences for this lineup. Custom lets you pick a second throw or reopen your own pair. Scroll over either image to zoom it. Use the expand button for a closer look. Custom pairs are for reference and may require repositioning.</p><h3>Image detail</h3><p>HD loads higher resolution images for the visible views when this tab has focus. Select 4× for a separately captured close-up. Press C to cycle the guide, crosshair and clean view. CS2 means a capture from local practice with the saved camera angle. Render means an offline reconstruction. Lighting or moving props may differ from your game. Sheet shows the original reference where available. Its throw can differ from the guide.</p><h3>Steam overlay</h3><p>Bookmark this site in the Shift+Tab browser. Press B for the spawn picker, Q for quick sheets, or use the link button to copy one lineup. Saved throws and preferences stay in this browser. More maps includes former Competitive and Wingman maps. On Italy and Thera, B opens the spawn picker and Q opens the smoke sheet. Thera’s CT angles button opens the original config and video references. Select the pin beside a title for the source and simulation details.</p><h3>During freeze time</h3><p>Choose a map, Instants and your side. Pick the target, then your numbered spawn. For two smokes, choose a spawn under Window first. Some Mirage targets also have a direct local guide with a different aim. Press G for a sheet grouped by target or by spawn. Press U for the clickable spawn picture or choose Photo in the smaller spawn panel. Click a player to filter throws, then click again to cycle them. The small radar follows map orientation. Dim numbers have no matching throw. A second version, such as 5b, uses another guide angle.</p><h3>Finding utility</h3><p>Use All utility to browse regular throws, too. Select Throw from or Lands at, then click a pin. Numbers count grouped throws. Scroll to zoom and drag to pan. A dashed route connects the two points. It does not predict the flight path. A target marked ≈ borrows its area from another throw with the same name.</p><h3>Reading the views</h3><p>Aim shows the saved direction. The guide ring uses the original color. Pink shows the selected local line. Use its end tick with the listed movement. Release marks a throw point you reach while moving. On the radar, Local lines shows all stored lines in blue, including jumps and boosts. The two-throw buttons open both original aim pictures. Stand shows where to position yourself. Feet looks down from that spot. Use the wheel or zoom buttons for a closer view. At 4× Aim switches to a separate close-up. 8× enlarges that image. Press R to open the original images from CSAFAP. Mirage CT uses sheet numbers, with the corresponding practice number below each throw. Use Photo for the walking jumpthrow timing. Images are compressed for the overlay. The marker, movement lines and release cues come from the guide. Game updates can move landmarks. Check tight throws in practice.</p><h3>Keys</h3>' +
      keys
        .map(
          ([s, ...k]) =>
            '<div><span>' + s + '</span>' + k.map((x) => '<kbd>' + x + '</kbd>').join('') + '</div>',
        )
        .join('') +
      '<h3>Free software</h3><p>Throwline code · GPLv3 or later · No warranty.<br><a href="licenses.html" target="_blank" rel="noopener noreferrer">Licenses and credits</a> · <a href="throwline-free.zip" download>Download the source and standalone Guide Lab</a></p><p>The main ten maps are adapted from 24 <a href="https://github.com/FNScence/CSAFAP-config-package" rel="noopener noreferrer" target="_blank">CSAFAP guides by .FNScence</a> (<a href="https://creativecommons.org/licenses/by-nc/4.0/" target="_blank" rel="noopener noreferrer">CC BY-NC 4.0</a>). Entries have been grouped, deduplicated and paired with lineup images. 25 original sheets by .FNScence. Extra map guides are credited separately on each lineup. Workshop entries passed offline trajectory checks against the installed or Workshop maps. Moving throws require practice. Map art and game assets © Valve. The hosted reference collection is unofficial and noncommercial. Three extra Mirage views use approximate angles from <a href="https://www.youtube.com/watch?v=ZFCmgBm73BE" target="_blank" rel="noopener noreferrer">NartOutHere</a>. Cache and Train combine both teams, so regular throws use estimated sides. The page has no game connection, timers or live 3D rendering.</p></div>',
  );
}
function info() {
  const e = active;
  const fields = [
    [e.atRelease?'Release point':'Standing point', e.pos.join(', ')],
    ...(e.annotation?[['Local lines',e.annotation.join(' / ')]]:[]),
    [e.chapter ? 'Approx. pitch / yaw' : 'Pitch / yaw', e.aim.join(' / ')],
    ...(e.menu ? [['Sheet / practice', e.spawn + ' / CT' + e.menu]] : []),
    ...(e.guide.target ? [['Guide target', e.guide.target.join(', ')]] : []),
    ['Eye height', e.crouch ? '46 · crouched' : '64 · standing'],
    [e.area ? 'Approximate area' : 'Landing', where(e)?.join(', ') || 'Not recorded'],
    ['Grenade', e.type],
    ['Guide', e.src.join(' · ')],
  ];
  openPopup(
    'info',
    'Guide coordinates',
    '<div class="helpBody"><p>' +
      esc(e.title) +
      ' · ' +
      esc(action(e)) +
      '</p>' +
      workshopInfo(e) + fields
        .map(
          ([name, v]) => '<div><span>' + name + '</span><strong class="copy">' + esc(v) + '</strong></div>',
        )
        .join('') +
      '<p>' +
      (e.chapter
        ? 'Photo uses the supplied CSAFAP sheet. Aim uses an approximate historical camera angle. The pink dashes are aligned to the CSAFAP photo by matching landmarks. Use Photo for the original timing mark. '
        : '') +
      (!e.how ? 'The source has no throw instructions. ' : '') +
      (e.area
        ? 'The radar uses a matching callout. The guide has no landing coordinate for this angle. '
        : '') +
      'Coordinates use CS2 world units. The crosshair uses the saved pitch and yaw.</p><button class="action" data-do="close">Done</button></div>',
  );
}
function cycle(dir) {
  if (rows.length) choose(rows[(rows.indexOf(active) + dir + rows.length) % rows.length], true);
}
function toggleView() {
  if (!active) return;
  if (popup === 'big') {
    enlarge();
    return;
  }
  const here = $('#detail .viewer');
  if (here) here.outerHTML = viewer();
}
function clearAll() {
  closePopup();
  subset = null;
  kind = 'all';
  mode = 'all';
  side = 'both';
  query.value = '';
  refresh({ scroll: true, reset: true });
}
function execute(cmd, b) {
  switch (cmd) {
    case 'close':
      closePopup();
      break;
    case 'prev':
      cycle(-1);
      break;
    case 'next':
      cycle(1);
      break;
    case 'full':
      if (popup === 'big') closePopup();
      else enlarge();
      break;
    case 'restoreGuide':
      mark=0;store('marker',mark);toggleView();break;
    case 'quality':
      highDetail=!highDetail;store('hd',highDetail);toggleView();break;
    case 'cross':
      if (view === 'photo' || view==='card' || !active) break;
      mark = (mark + 1) % 3;
      store('marker', mark);
      toggleView();
      break;
    case 'magnify':
      if (!active) break;
      if (!b) {
        lensStep(1, true);
        break;
      }
      mag = Number(b.dataset.factor);
      toggleView();
      break;
    case 'photo':
    case 'card':
    case 'spot':
    case 'feet':
    case 'aim':
    case 'lab':
      if (!active) break;
      view = cmd;
      mag = 1;
      toggleView();
      break;
    case 'save': {
      if(!active)return;
      // Another tab may have starred a lineup since this one was restored.
      const ids=new Set(savedIds([...fav]));
      if(fav.has(active.id))ids.delete(active.id);
      else ids.add(active.id);
      store('saved',[...ids]);
      syncFavorites(ids);
      break;
    }
    case 'sources': $('#sourceManager').click();break;
    case 'share': {
      if(active?.local)return;
      const url = new URL((playersOn()?'spawns':'radar') + '#' + active.id,document.baseURI).href;
      const fallback = () =>
        openPopup(
          'link',
          'Lineup link',
          '<div class="helpBody"><p>Copy the link to open this throw on any PC.</p><input readonly style="width:100%" value="' +
            esc(url) +
            '"></div>',
        );
      if (!navigator.clipboard) {
        fallback();
        break;
      }
      navigator.clipboard
        .writeText(url)
        .then(() => {
          b.innerHTML = '✓';
          b.title = 'Link copied';
        })
        .catch(fallback);
      break;
    }
    case 'dual':openDual(active);break;
    case 'info':
      info();
      break;
    case 'reset':
      clearAll();
      break;
    case 'unpin':
      subset = null;
      refresh({ scroll: true });
      break;
  }
}
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('button,[data-do]');
  if (!b || b.disabled) return;
  const d = b.dataset;
  if (d.do) {
    execute(d.do, b);
    return;
  }
  if(d.player){pickPlayer(b);return}
  if(d.teamPhoto){const next=primary(filtered.filter(e=>e.side===d.teamPhoto&&e.spawn));if(next){subset=null;resetZoom();choose(next,true)}return}
  if(d.plot){miniPhoto=d.plot==='photo';store('miniPhoto',miniPhoto);position();return}
  if(d.combo){const pair=M().items.flatMap(x=>x.nexts||[]).find(x=>x.key===d.combo);if(pair)pairPopup(0,pair);return}
  if(d.first){closePopup();subset=null;query.value='';choose(byID.get(d.first),true);return}
  if(d.pair!==undefined){pairPopup(+d.pair);return}
  if(d.pathView){routePopup();return}
  if(d.gate){gatePopup();return}
  if(d.timing){releasePopup();return}
  if(d.windowList){windowsPopup();return}
  if(d.picture){
    b.setAttribute('aria-expanded',String(b.getAttribute('aria-expanded')!=='true'));
    return
  }
  if (d.ref !== undefined) {
    originals(+d.ref);
    return;
  }
  if (d.rzoom) {
    zoomRef(d.rzoom === 'in' ? 1.5 : d.rzoom === 'out' ? 1 / 1.5 : 0);
    return;
  }
  if (d.id) {
    const e = byID.get(d.id);
    const preferred =
      b.classList.contains('name') &&
      e.spawn &&
      active?.spawn &&
      rows.find((v) => same(v, e) && v.spawn === active.spawn);
    choose(preferred || e, !b.closest('#results'));
    return;
  }
  if (d.thera) {
    mapShelf.open(d.thera);
    return;
  }
  if (d.go) {
    let e = byID.get(d.go);
    closePopup();
    map = e.map;
    active = e;
    query.value = '';
    subset = null;
    mode = e.instant ? 'instant' : 'all';
    side = 'both';
    kind = 'all';
    view = defaultView(active);
    mag = 1;
    refresh({ scroll: true, reset: true });
    return;
  }
  if (d.team) {
    sheet(d.team);
    return;
  }
  if (d.sorting) {
    sheet(sheetSide, d.sorting);
    return;
  }
  if (d.map) {
    switchMap(d.map);
    return;
  }
  if (d.filter) {
    subset = null;
    const val = d.value;
    if (d.filter === 'point') {
      photoPanel=val==='players';store('players',photoPanel);if(!photoPanel)point=val;
    }
    if (d.filter === 'side') side = val;
    if (d.filter === 'mode') {
      if(M().workshop && val==='instant')side='both';
      mode = preferredMode = val;
      kind = 'all';
      query.value = '';
    }
    if (d.filter === 'types') kind = val;
    refresh({ reset: true, scroll: true });
    return;
  }
  if (d.pin != null) {
    pin(+d.pin);
    return;
  }
  if (d.mapzoom) {
    if (d.mapzoom === 'reset') {
      resetZoom();
      draw();
    } else zoomMap(d.mapzoom === 'plus' ? 1.5 : 1 / 1.5);
    return;
  }
  switch (b.id) {
    case 'originals':
      originals();
      break;
    case 'localLines':
      freeLines=!freeLines;draw();break;
    case 'terrain':
      terrain = !terrain;
      store('terrain', terrain);
      draw();
      break;
    case 'level':
      lower = M().meta.floors ? (Number(lower)+1)%M().meta.floors.length : !lower;
      resetZoom();
      draw();
      break;
    case 'sheet':
      sheet();
      break;
    case 'saved':
      saved();
      break;
    case 'help':
      help();
      break;
  }
});
query.addEventListener('input', () => {
  subset = null;
  refresh({ reset: true, scroll: true });
  if (!active) res.scrollTop = 0;
});
document.addEventListener('keydown', (ev) => {
  if (ev.altKey || ev.ctrlKey || ev.metaKey || document.querySelector('.sourcePanel[open]')) return;
  const k = ev.key.toLowerCase();
  if (ev.target instanceof HTMLInputElement) {
    if (ev.target === query && k === 'escape') {
      query.value = '';
      query.blur();
      refresh({ scroll: true });
      ev.preventDefault();
    } else if (k === 'enter') ev.target.blur();
    return;
  }
  if (popup === 'originals') {
    if (k === 'arrowleft' || k === 'arrowright') {
      ev.preventDefault();
      originals(refIndex + (k === 'arrowleft' ? -1 : 1));
    }
    if (k === 'z') zoomRef(refScale >= 4 ? 0 : 2);
    if (k === 'r') closePopup();
    return;
  }
  if(popup==='dual'){dualKey(ev);return}
  if (dialog.open && popup !== 'big') return;
  if(k==='d'&&!ev.repeat&&active){openDual(active);return}
  if (k === 'r') {
    originals();
    return;
  }
  if (k === 'p' && active) {
    execute('spot');
    return;
  }
  if(k==='u'&&!dialog.open){togglePlayers();return}
  if (k === 'b' && !dialog.open && !ev.repeat) { openPicker();return; }
  if (k === 'q' && !dialog.open) { quickSheets(); return; }
  if (k === 'm' && !dialog.open) {
    if(playersOn()){togglePlayers();return}
    $('#terrain').click();
    return;
  }
  if (k === 'arrowleft' || k === 'arrowright') {
    ev.preventDefault();
    cycle(k === 'arrowleft' ? -1 : 1);
    return;
  }
  if (k === 'f') {
    execute('full');
    return;
  }
  if (k === 'v') {
    execute(view === 'feet' ? 'aim' : 'feet');
    return;
  }
  if (k === 'z') {
    execute('magnify');
    return;
  }
  if (k === 'c') {
    execute('cross');
    return;
  }
  if (/^[1-9]$/.test(k)) {
    const variants = related().filter((e) => e.spawn === Number(k));
    const e = variants[(variants.indexOf(active) + 1) % variants.length];
    if (e) choose(e, true);
    return;
  }
  if (dialog.open) return;
  if (k === '/') {
    ev.preventDefault();
    query.focus();
    query.select();
  } else if (k === 'g') sheet();
  else if (k === 's') saved();
  else if (k === '?') help();
  else if (k === 'escape') {
    if (subset) {
      subset = null;
      refresh({ scroll: true });
    } else if (query.value) {
      query.value = '';
      refresh({ scroll: true });
    } else {
      resetZoom();
      draw();
    }
  }
});
window.addEventListener('hashchange', () => {
  const e = byID.get(location.hash.slice(1));
  if (!e) return;
  closePopup();
  map = e.map;
  mode = e.instant ? 'instant' : 'all';
  side = 'both';
  query.value = '';
  subset = null;
  kind = 'all';
  active = e;
  mag = 1;
  view = defaultView(active);
  refresh({ scroll: true, reset: true });
});
let pendingLayout = false;
window.addEventListener('resize', () => {
  pendingLayout = document.hidden;
  if (!pendingLayout) {
    draw();
    position();
  }
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && pendingLayout) {
    pendingLayout = false;
    draw();
    position();
  }
});
const openingLocal=String(initialHash||(!entry||entry==='radar'?last.id:'')).startsWith('local-');
if(!openingLocal)refresh({ scroll: true });

// The current guide opens on the corresponding instant sheet where possible.
const sheetKeys = {"0ee7b29cdc":"mirage-T-window","ce49ad02ba":"mirage-T-window","3910ff4493":"mirage-T-window","7b38f3c158":"mirage-T-window","e28db6c979":"mirage-T-window","mirage-BShortBoost-1-5":"mirage-T-b-short-boost","mirage-BShortBoost-2-3":"mirage-T-b-short-boost","mirage-BShortBoost-3-2":"mirage-T-b-short-boost","mirage-BShortBoost-4-1":"mirage-T-b-short-boost","mirage-BShortBoost-5-0":"mirage-T-b-short-boost","f15ffde953":"mirage-T-connector","mirage-Con-2-3":"mirage-T-connector","0ef1434d38":"mirage-T-connector","mirage-Con-4-1":"mirage-T-connector","5398c42511":"mirage-T-connector","mirage-TopCon-1-5":"mirage-T-top-connector","mirage-TopCon-2-3":"mirage-T-top-connector","68a30064a2":"mirage-T-top-connector","d14f3967f4":"mirage-T-top-connector","mirage-TopCon-5-0":"mirage-T-top-connector","a3c40d2edb":"mirage-T-top-mid","9b3973f449":"mirage-T-top-mid","da6579abdb":"mirage-T-top-mid","443bb3784f":"mirage-T-top-mid","46882be203":"mirage-T-top-mid","astwalk2":"mirage-CT-astralis","astwalk4":"mirage-CT-astralis","9b45e5a292":"mirage-CT-astralis","astwalk5":"mirage-CT-astralis","be214275be":"ancient-T-window","2fadde1cff":"ancient-T-window","6c6ed4ebe7":"ancient-T-window","a224829585":"ancient-T-window","1e9430fafa":"ancient-T-window","ae82b2ee10":"ancient-T-a-rush-donut","7f16d6e943":"ancient-T-a-rush-donut","72e9537684":"ancient-T-a-rush-donut","038c8d73c5":"ancient-T-a-rush-donut","3910c5cf21":"ancient-T-a-rush-donut","bfee767fde":"ancient-T-anti-elbow-fire","ancient-Cave-1-3":"ancient-T-cave","ancient-Cave-2-0":"ancient-T-cave","ancient-Cave-3-4":"ancient-T-cave","ancient-Cave-4-2":"ancient-T-cave","662c9ad3d1":"ancient-T-cave","ancient-Cave-5-5":"ancient-T-cave","3018c910eb":"ancient-T-extinguish","4b79867c66":"ancient-T-extinguish","ancient-Extinguish-4-1":"ancient-T-extinguish","80344d4585":"ancient-T-extinguish","ancient-Extinguish-5-2":"ancient-T-extinguish","ancient-MidDonut-1-3":"ancient-T-mid-donut","ancient-MidDonut-2-0":"ancient-T-mid-donut","ancient-MidDonut-3-4":"ancient-T-mid-donut","ancient-MidDonut-4-2":"ancient-T-mid-donut","ancient-MidDonut-5-5":"ancient-T-mid-donut","74a76980a5":"ancient-T-mid-donut","314b8f6062":"ancient-CT-b-doors","133ddf8ca9":"ancient-CT-b-doors","6600eeecf5":"ancient-CT-b-doors","6943bc36eb":"ancient-CT-b-doors","e57fa3cb82":"ancient-CT-b-doors","db6ac3a684":"ancient-CT-a-main","0478822ddd":"ancient-CT-a-main","5b378f7da9":"ancient-CT-a-main","ancient-Elbow-1-0":"ancient-CT-elbow","ancient-Elbow-2-1":"ancient-CT-elbow","ancient-Elbow-3-2":"ancient-CT-elbow","ancient-Elbow-4-3":"ancient-CT-elbow","ancient-Elbow-5-4":"ancient-CT-elbow","9c9e84c2e5":"ancient-CT-mid","9f69e18b2a":"ancient-CT-mid","e5a1405356":"ancient-CT-mid","17c04a6ee1":"ancient-CT-mid","414accec4b":"ancient-CT-mid","7d00a1722d":"ancient-CT-mid","6ae490d6b1":"inferno-T-setups","456083a528":"inferno-T-setups","7b1aeb1045":"inferno-T-setups","8710451267":"inferno-T-setups","a1e5b5a271":"inferno-CT-faze","dc6f721fef":"inferno-CT-faze","17a67695e7":"inferno-CT-faze","3ae031cabf":"inferno-CT-faze","bdca9f32da":"inferno-CT-faze","e6f1bebdc7":"inferno-CT-faze","662bd79e91":"inferno-CT-half-wall","f519e5af7e":"inferno-CT-half-wall","32e12047e1":"inferno-CT-half-wall","341c922300":"inferno-CT-half-wall","62e21d2867":"inferno-CT-half-wall","b0ffe1b902":"dust2-T-mid","dea0b10505":"dust2-T-mid","147acbca96":"dust2-T-mid","25bc90ee24":"dust2-T-mid","942b17fd4c":"dust2-T-mid","513ef9b2f8":"dust2-T-mid","30a42aea9f":"dust2-T-mid","d83056d18d":"dust2-T-b-doors","afa32e90ca":"dust2-T-b-doors","2216385e15":"dust2-CT-setups","6232ae19cc":"dust2-CT-setups","c0472115df":"dust2-CT-setups","7e62f7f97d":"dust2-CT-setups","77c1e54287":"anubis-T-window","f614676992":"anubis-T-window","eae74ea1f3":"anubis-T-window","923edfd3e4":"anubis-T-window","5e0e21cd2c":"anubis-T-window","db23eae89d":"anubis-T-window","6367742c9d":"anubis-T-window","f7b896015a":"anubis-T-window","72f3fcbf88":"anubis-T-window","e16fda27f2":"anubis-T-window","c805b1e412":"anubis-T-window","caa6f1dcca":"anubis-T-dark","2f6dd721b5":"anubis-T-dark","1c81bfe258":"anubis-T-dark","ccaa5a6b71":"anubis-T-dark","42373e9f51":"anubis-T-dark","449dfba0f3":"anubis-T-dark","b941195c82":"anubis-T-dark","bd7c3b6d2a":"anubis-T-dark","7d795b9753":"anubis-T-dark","4bac57f86a":"anubis-T-dark","b2770063e1":"anubis-T-dark","6e82c01e66":"anubis-CT-rugs","09af6c27b1":"anubis-CT-rugs","401df423e5":"anubis-CT-rugs","29520e6355":"anubis-CT-rugs","e115517530":"anubis-CT-t-stairs","d71170233f":"anubis-CT-t-stairs","33ac2122de":"anubis-CT-t-stairs","d99489150e":"anubis-CT-t-stairs","e349d355a6":"anubis-CT-t-stairs","ba32d14ddf":"anubis-CT-t-stairs","2bbb6809d4":"anubis-CT-t-stairs","f01415ead9":"nuke-T-heaven","9636eb6624":"nuke-T-heaven","02b14e2446":"nuke-T-heaven","69d5aecf99":"nuke-T-heaven","622975beb1":"nuke-T-heaven","ef97d18100":"nuke-T-heaven","98e8fd939d":"nuke-T-heaven","0c065ce256":"nuke-T-heaven","4e1c97295d":"nuke-T-vent-rush","717ede2526":"nuke-T-vent-rush","62ade07a72":"nuke-T-vent-rush","f642468b16":"nuke-T-vent-rush","a9f8238b82":"nuke-T-vent-rush","efa62875cb":"nuke-T-vent-rush","5e5e66a4ad":"nuke-T-vent-rush","82c653fd26":"nuke-T-vent-rush","27de3e2ece":"nuke-CT-lobby","939ee034e0":"nuke-CT-lobby","014c1b8cd6":"nuke-CT-lobby","669bdb9946":"overpass-T-setups","af647ce026":"overpass-T-setups","1daebe6295":"overpass-T-setups","5f10bff607":"overpass-T-setups","1da1fe8f67":"overpass-CT-monster","994a76345e":"overpass-CT-monster","fb5fa45edf":"overpass-CT-monster","85a6104553":"overpass-CT-monster","0ddd93ec75":"overpass-CT-monster","4e3a510648":"overpass-CT-mid-fire","1ba14a281f":"overpass-CT-mid-fire","e34931ed58":"overpass-CT-mid-fire","ad0f2eb8c5":"overpass-CT-mid-fire","dafaee5f9d":"overpass-CT-mid-fire","cf9f6c3453":"overpass-CT-mid-fire","4bc02ddf53":"overpass-CT-mid-fire","d695d1d4e7":"overpass-CT-mid-fire","5e34423b2a":"overpass-CT-mid-fire","063dbb641d":"overpass-CT-mid-fire","13059af5d5":"train-T-gate","0745f69def":"train-T-gate","12b14cdadb":"train-T-gate","f106318a2c":"train-T-gate","train-sheet-Gate-6":"train-T-gate","2bf045e8e8":"train-T-bombtrain-1","114cf22ce0":"train-T-bombtrain-1","d2ffc5bcb7":"train-T-bombtrain-2","bd3658afd9":"train-T-bombtrain-2","020740ca22":"train-T-sandwich","8206d430ab":"train-T-sandwich","4e72281c36":"train-T-sandwich","2e835afd01":"train-T-sandwich","c0a8d9c57d":"train-CT-a-main","ea74134bb0":"train-CT-a-main","3bff583f6c":"train-CT-a-main","a2bd30b046":"cache-T-boost","8bc7d8e03c":"cache-T-boost","178c9c24b7":"cache-T-boost","a41a71cf96":"cache-T-boost","9b164cadc3":"cache-T-boost","16594b5037":"cache-T-boost","f0629591d7":"cache-T-b-cross","c8ac9018e6":"cache-CT-setups","0b8655c738":"cache-CT-setups","08d6b190f2":"cache-CT-setups","f5f52cb8d6":"cache-CT-setups","0cd2c92bab":"vertigo-T-setups","0bbb83e9a9":"vertigo-T-setups","f204d09a55":"vertigo-T-setups","0958c036dc":"vertigo-T-setups","c4530b2d2a":"vertigo-CT-setups","1890477336":"vertigo-CT-setups","33ce1a0485":"vertigo-CT-setups","8b06b8785c":"vertigo-CT-setups","mirage-T":"mirage-T-window","mirage-CT":"mirage-CT-astralis","ancient-T":"ancient-T-window","ancient-CT":"ancient-CT-b-doors","inferno-T":"inferno-T-setups","inferno-CT":"inferno-CT-faze","dust2-T":"dust2-T-mid","dust2-CT":"dust2-CT-setups","anubis-T":"anubis-T-window","anubis-CT":"anubis-CT-rugs","nuke-T":"nuke-T-heaven","nuke-CT":"nuke-CT-lobby","overpass-T":"overpass-T-setups","overpass-CT":"overpass-CT-monster","train-T":"train-T-gate","train-CT":"train-CT-a-main","cache-T":"cache-T-boost","cache-CT":"cache-CT-setups","vertigo-T":"vertigo-T-setups","vertigo-CT":"vertigo-CT-setups"};
function quickSheets(){
 if(M().custom)return;
 if(map==='italy'||map==='theraguide')return workshopSheet();
 if(M().workshop){location.assign('/quick');return}
 const team=active?.side || (side==='both'?'T':side);
 const key=sheetKeys[active?.id]||sheetKeys[map+'-'+team];
 if(typeof embeddedSheets==='function'){embeddedSheets(key);return}
 const addr=new URL('quick',document.baseURI);
 if(key) addr.hash=key;
 location.assign(addr);
}
$('#qbutton').addEventListener('click',quickSheets);

function openPicker(){
 if(M().custom)return;
 if(map==='italy'||map==='theraguide'){
   mode='instant';photoPanel=true;subset=null;side='both';kind='all';query.value='';
   refresh({reset:true,scroll:true});return
 }
 if(M().workshop){location.assign('/mini');return}
 const team=active?.side||(side==='CT'?'CT':'T');
 location.assign('mini#'+[map,team,active?.spawn||0,active?.id||''].join('/'));
}
$('#picker').onclick=openPicker;

function syncMapShelf(){
  mapShelf.sync();
  mapShelf.draw(map,catalog);
  $('#savedCount').textContent = favoriteCount();
}
addEventListener('pageshow',ev=>{
  syncMapShelf();
  if(ev.persisted)syncFavorites();
});
addEventListener('storage',ev=>{
  if(ev.key==='throwline.saved'||ev.key===null)syncFavorites();
});
addEventListener('storage',e=>{if(['throwline.theraStars','throwline.showMoreGuides'].includes(e.key)){syncMapShelf();if(popup==='saved')saved()}});

function sourceLink(m,long=false){
 const w=m.workshop;
 return '<a class="workshopLink" href="https://steamcommunity.com/sharedfiles/filedetails/?id='+w.id+'" target="_blank" rel="noopener noreferrer" title="'+esc(w.title)+'">'+(long?'Steam Workshop · ':'')+(w.title.startsWith('(OUTDATED)')?'Older guide · ':'')+esc(w.creator)+' ↗</a>';
}
function updateWorkshop(){
 const custom=!!M().custom;
 $('#picker').hidden=$('#qbutton').hidden=custom;
 $('#terrain').hidden=custom&&!M().base;
 const m=M(),w=m.workshop,italy=map==='italy',thera=map==='theraguide',general=!!w&&!italy&&!thera;
 let angles=$('#theraAngles');
 if(!angles){
   angles=document.createElement('button');
   angles.id='theraAngles';
   angles.type='button';
   angles.textContent='CT angles';
   angles.title='Thera · CSAFAP angles and video guide';
   angles.onclick=()=>mapShelf.open();
   $('#originals').after(angles);
 }
 angles.hidden=!thera;
 $('#maps').dataset.pool=w?'1':'0';
 $('#mode [data-value=instant]').hidden=general||custom;
 $('#sheet').hidden=general||custom;
 $('#localLines').hidden=custom||!!w&&!m.freeLines.length;
 $('#side [data-value=T]').hidden=thera&&mode==='instant';
 $('#side [data-value=CT]').hidden=italy&&mode==='instant';
 $('#types').querySelectorAll('button').forEach(button=>{
   button.hidden=!!w&&button.dataset.value!=='all'&&!m.items.some(e=>(mode!=='instant'||e.instant)&&type(e)===button.dataset.value);
 });
 const imported=m.items.filter(i=>i.local).length;
 if(custom)$('#credit').textContent='Local  /  '+m.name+' · '+imported+' simulated lineups';
 else if(imported&&!w)$('#credit').textContent='CSAFAP  /  '+m.name+' · '+maps[map].items.length+' built in · '+imported+' local';
 if(!w)return;
 $('#credit').innerHTML=sourceLink(m,true)+'  /  '+esc(m.name)+' · '+maps[map].items.length+' lineups'+(imported?' · '+imported+' local':'');
}
function workshopInfo(e){
 if(e.local)return localCredit(e)+localInstructions(e);
 const w=M().workshop;
 if(!w)return '';
 const details=w.mapId?
   '<a class="workshopLink" href="https://steamcommunity.com/sharedfiles/filedetails/?id='+w.mapId+'" target="_blank" rel="noopener noreferrer">Workshop map ↗</a> · '+(w.title.startsWith('(OUTDATED)')?'The author marked this guide outdated. Only throws that passed the simulation on this map revision are shown. ':''):
   'CS2 1.42.0.2 · ';
 const motion=e.modeledTravel?' The simulation modeled a release after approximately '+e.modeledTravel+' units of forward movement. Practice the timing.':e.moving?' This throw passed with a sampled release timing. Practice the run-up before using it.':'';
 return '<h3>'+sourceLink(M(),true)+'</h3><p>'+esc(w.title)+' · '+w.mode+'</p><p>'+details+'An offline simulation of the map’s collision geometry placed the grenade '+Math.ceil(e.error)+' units from the guide target (80 allowed).'+motion+' Live results can vary. The radar shows the author’s target.</p><p>Any means the guide gives no team restriction. A T or CT tag can also indicate a team-specific grenade.</p>';
}
function workshopSheet(){
 const it=map==='italy',side=it?'T':'CT',target=it?'Arch':'Window',file='/'+map+'/'+target.toLowerCase()+'.webp';
 openPopup('sheet',M().name+' · '+target+' smoke','<div class="archSheet"><img src="'+file+'" alt="Five numbered '+target+' smoke aim points with '+side+' spawn positions"><nav aria-label="'+M().name+' spawn throws">'+M().items.filter(e=>e.spawn).map(e=>'<button data-go="'+e.id+'" class="'+(active===e?'on':'')+'">'+side+e.spawn+'</button>').join('')+'</nav><div>'+sourceLink(M(),true)+' · <a href="'+file+'" download="'+M().name+'-'+side+'-'+target+'.webp">Save image ↓</a></div></div>','sheet');
}
