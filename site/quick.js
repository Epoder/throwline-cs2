// SPDX-License-Identifier: GPL-3.0-or-later
'use strict';
const {sheets,meta}=book;
const $=sel=>document.querySelector(sel);
const teamTint=t=>t==='T'?'#ffcd79':'#8fc7ff';
const board=$('#board'),view=$('#view');
let boxes=[],token=0,mode='auto',focus=-1,mag=1,selected,quiet=false,photoOff=[0,0],drag=null;
const memory=key=>{try{return localStorage.getItem('quick.'+key)}catch{return null}};
function keep(key,val){try{localStorage.setItem('quick.'+key,val)}catch{}}
const getImage=src=>new Promise((resolve,reject)=>{
 const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Missing image '+src));img.src=mapShelf.asset(src);
});
function frame(c,x,y,w,h,r=0){c.beginPath();c.roundRect(x,y,w,h,r)}
function box(c,x,y,w,h,fill,r=0){frame(c,x,y,w,h,r);c.fillStyle=fill;c.fill()}
function txt(c,s,x,y,size,color='#fff',weight=750,align='left',max=Infinity){
 c.font=weight+' '+size+'px "Ubuntu Sans", "Segoe UI", Arial, sans-serif';
 c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
 const width=c.measureText(s).width;
 if(width>max)c.font=weight+' '+(size*Math.max(.64,max/width))+'px "Ubuntu Sans", "Segoe UI", Arial, sans-serif';
 if(isFinite(max))c.fillText(s,x,y,max);else c.fillText(s,x,y)
}
function line(c,x,y,a,b,color,width){
 c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()
}
function place(c,img,x,y,w,h,zoom=1,source=null,fp=[.5,.5]){
 let [ax,ay,aw,ah]=source||[0,0,img.width,img.height];
 const ratio=Math.max(w/aw,h/ah)*zoom;
 const vw=w/ratio,vh=h/ratio;
 const u=Math.max(0,Math.min(aw-vw,aw*fp[0]-vw/2)),v=Math.max(0,Math.min(ah-vh,ah*fp[1]-vh/2));
 c.drawImage(img,ax+u,ay+v,vw,vh,x,y,w,h);
}
function crosshair(c,x,y,r){
 c.save();c.lineCap='butt';
 for(const [color,t] of [['#0c1619',.33],['#8aff48',.155]]){
  for(const a of [-1,1]){
   line(c,x+a*r*.28,y,x+a*r,y,color,t*r);
   line(c,x,y+a*r*.28,x,y+a*r,color,t*r);
  }
  c.fillStyle=color;c.beginPath();c.arc(x,y,r*t*.54,0,Math.PI*2);c.fill()
 }
 c.restore()
}
const picOf=s=>meta[s.map].pictures[s.team];
const numberColor=(s,n)=>picOf(s).palette[n-1]||'#e4e9ef';
function spawnImage(c,s,img,rows,x,y,w,h,hits,expanded=false) {
 const p=picOf(s),[sx,sy,sw,sh]=p.rect;
 const k=Math.min(w/sw,h/sh),dw=k*sw,dh=k*sh;
 const dx=x+(w-dw)/2,dy=y+(h-dh)/2;
 const ids=new Set(rows.map(r=>r.s).filter(Boolean));
 const chosen=ids.size===1?[...ids][0]:0;
 const r=dw*p.r;
 c.save();
 frame(c,dx,dy,dw,dh,Math.min(14,dh*.03));c.clip();
 c.drawImage(img,sx,sy,sw,sh,dx,dy,dw,dh);
 hits.spawn=[dx/c.canvas.width,dy/c.canvas.height,dw/c.canvas.width,dh/c.canvas.height];
 hits.players=[];
 const drawNum=(n,px,py,bright)=>{
  const size=r*(n>=10?1.15:1.38);
  c.save();
  c.font='900 '+size+'px Arial, sans-serif';c.textBaseline='middle';c.textAlign='center';c.lineJoin='round';
  c.strokeStyle='#091019';c.lineWidth=size*.23;c.strokeText(n,px,py+size*.05);
  c.fillStyle=bright?'#ffffff':'#bcc1c8';c.fillText(n,px,py+size*.05);c.restore();
 };
 for(const [id,[fx,fy]] of Object.entries(p.pos)){
  const px=dx+dw*fx,py=dy+dh*fy,n=+id,available=p.eligible.includes(n);
  if(!s.setup&&!p.photo)drawNum(n,px,py,available);
  if(available)hits.players.push([n,px/c.canvas.width,(py-r*.49)/c.canvas.height,r/c.canvas.width,r/c.canvas.height])
 }
 if(!expanded&&ids.size>1&&ids.size<Object.keys(p.pos).length){
  for(const [id,[fx,fy]] of Object.entries(p.pos)){
   if(ids.has(+id))continue;
   const px=dx+dw*fx,py=dy+dh*fy-r*.56;
   const g=c.createRadialGradient(px,py,r*.73,px,py,r*1.76);
   g.addColorStop(0,'#060d1394');g.addColorStop(1,'#060d1300');
   box(c,px-2*r,py-2*r,4*r,4*r,g)
  }
 }
 if(chosen&&!expanded){
  const [fx,fy]=p.pos[chosen],px=dx+dw*fx,py=dy+dh*fy-r*.55;
  const g=c.createRadialGradient(px,py,r*1.1,px,py,r*2.35);
  g.addColorStop(0,'#060d1300');g.addColorStop(1,'#060d1399');
  box(c,dx,dy,dw,dh,g);
  c.beginPath();c.arc(px,py,r*1.4,0,Math.PI*2);
  c.lineWidth=r*.19;c.strokeStyle='#12191d';c.stroke();c.lineWidth=r*.104;c.strokeStyle=numberColor(s,chosen);c.stroke()
 }
 c.restore()
}
function drawSpot(c,img,r,x,y,w,h){
 const [cx,cy,rx,ry]=r.ring;
 const scale=Math.max(w/img.width,h/img.height);
 const iw=img.width*scale,ih=img.height*scale;
 const ox=x+(w-iw)/2,oy=y+(h-ih)/2;
 c.save();frame(c,x,y,w,h);c.clip();c.drawImage(img,ox,oy,iw,ih);
 c.beginPath();c.ellipse(ox+cx*iw,oy+cy*ih,rx*iw,ry*iw,0,0,Math.PI*2);
 c.fillStyle='#ff3bb339';c.fill();
 c.strokeStyle='#18141a';c.lineWidth=w*.015;c.stroke();c.strokeStyle='#ff50c3';c.lineWidth=w*.008;c.stroke();
 c.restore()
}
function guideCrop(c,img,rect,x,y,w,h,close){
 const k=Math.min(w/rect[2],h/rect[3]),dw=rect[2]*k,dh=rect[3]*k;
 box(c,x,y,w,h,'#101922');
 place(c,img,x+(w-dw)/2,y+(h-dh)/2,dw,dh,close,rect)
}
function paintedPath(c,pts,th,tick){
 if(pts.length<2)return;
 c.save();c.lineCap='round';c.lineJoin='round';
 const [x,y]=pts.at(-1),[a,b]=pts.at(-2);
 const k=3.1*th/Math.max(1,Math.hypot(y-b,x-a)),u=k*(y-b),v=k*(a-x);
 for(const [color,f] of [['#180d1c',1.95],['#ff59be',1]]){
  c.strokeStyle=color;c.lineWidth=f*th;c.beginPath();c.moveTo(...pts[0]);
  for(const p of pts.slice(1))c.lineTo(...p);
  if(tick){c.moveTo(x-u,y-v);c.lineTo(x+u,y+v)}
  c.stroke();
 }
 c.restore()
}
function markedAim(c,s,r,img,imgs,x,y,w,h,close,u){
 const cx=x+w/2,cy=y+h/2;
 c.save();frame(c,x,y,w,h);c.clip();box(c,x,y,w,h,'#101922');
 const zoom=img.width/(s.setup?2560:3840);
 const srcW=Math.floor((s.setup?2560:3840)/2.5/64)*64;
 const full=(s.setup?2560:3840)/srcW;
 const actual=Math.max(w,h*img.width/img.height);
 let aimScale=actual;
 if(r.trace){
  const maxX=Math.max(...r.trace.map(([x])=>Math.abs(x))),maxY=Math.max(...r.trace.map(([,y])=>Math.abs(y)));
  aimScale=Math.min(actual,w*.44/Math.max(.0001,maxX*full),h*.43/Math.max(.0001,maxY*full))
 }
 const width=aimScale*close;
 c.drawImage(img,cx-width/2,cy-width*img.height/img.width/2,width,width*img.height/img.width);
 let crossR=Math.max(12,u*.55);
 if(r.trace){
  const pts=r.trace.map(([dx,dy])=>[cx+dx*width*full,cy+dy*width*full]);
  const span=Math.hypot(pts.at(-1)[0]-cx,pts.at(-1)[1]-cy);
  const t=Math.max(2,Math.min(span/6,u*.12));
  paintedPath(c,pts,t,r.tick);
  crossR=Math.max(6,Math.min(crossR,span*.38))
 }
 crosshair(c,cx,cy,crossR);
 if(r.inset){
  const [file,...rect]=r.inset,sw=Math.min(w*.57,h*1.7),sh=sw*rect[3]/rect[2];
  const sx=x+w-sw-6,sy=y+h-sh-6;
  box(c,sx-4,sy-4,sw+8,sh+8,'#17101c');c.drawImage(imgs[file],...rect.slice(0,4),sx,sy,sw,sh);
 }
 if(r.radar){
  const {pos_x, pos_y, scale}=meta[s.map].radar;
  const p=coords=>[(coords[0]-pos_x)/(scale*1024),(pos_y-coords[1])/(scale*1024)];
  const pts=r.route.map(p),start=p(r.pos),a=pts.concat([start]);
  const xs=a.map(v=>v[0]),ys=a.map(v=>v[1]);
  const sx=Math.min(w*.28,h*.48),px=x+w-sx-6,py=y+6;
  const range=Math.max(.086,Math.max(...xs)-Math.min(...xs),Math.max(...ys)-Math.min(...ys))*1.36;
  const ax=(Math.max(...xs)+Math.min(...xs)-range)/2,ay=(Math.max(...ys)+Math.min(...ys)-range)/2;
  const xy=([u,v])=>[px+(u-ax)/range*sx,py+(v-ay)/range*sx];
  c.save();box(c,px-3,py-3,sx+6,sx+6,'#0a1119',6);frame(c,px,py,sx,sx,4);c.clip();
  const im=imgs[r.radar];c.drawImage(im,ax*im.width,ay*im.height,range*im.width,range*im.height,px,py,sx,sx);
  paintedPath(c,pts.map(xy),sx*.026,false);
  c.fillStyle='#beff60';c.strokeStyle='#0a1119';c.lineWidth=sx*.012;c.beginPath();c.arc(...xy(start),sx*.043,0,Math.PI*2);c.fill();c.stroke();c.restore()
 }
 c.restore()
}

function drawCard(c,s,r,i,x,y,w,h,imgs,single,close=1){
 const many=s.kind==='steps'||s.kind==='all'||s.kind==='spawn'||s.setup;
 const u=Math.min(w/14,h/8),cap=u*(many?2.06:1.32),bh=h-cap;
 const col=s.setup?teamTint(s.team):numberColor(s,r.s);
 c.save();frame(c,x,y,w,h,u*.22);c.clip();box(c,x,y,w,h,'#19252e');
 const img=imgs[r.image];
 if(s.setup){
  const cut=w*.418;
  drawSpot(c,imgs[r.spot],r,x,y,cut,bh);
  box(c,x+cut,y,5,bh,'#0c131b');
  markedAim(c,s,r,img,imgs,x+cut+5,y,w-cut-5,bh,close,u);
  for(const [lx,msg] of [[x,'STAND'],[x+cut+4,'AIM']]){
   box(c,lx,y,u*2.7,u*.95,'#0e171fe6');txt(c,msg,lx+u*1.35,y+u*.48,u*.51,'#f3f6f7',800,'center')
  }
 }else{
  if(r.sourceRect){
   guideCrop(c,img,r.sourceRect,x,y,w,bh,close)
  }else if(r.crop){
   const [cols,a,b]=r.crop,bw=img.width/cols,ht=img.height/2;
   if(cols===2){
    // Retain the distinct release marks above and below the window, including on panoramic cards.
    const [u0,v0,u1,v1]=r.s===2?[.06,.31,.94,.81]:r.s===4?[.08,.29,.92,.79]:r.id==='astwalk5'?[.415,.022,.845,.32]:[.16,.60,.73,.86];
    const rect=[(a+u0)*bw,(b+v0)*ht,(u1-u0)*bw,(v1-v0)*ht];
    const scale=Math.min(w/rect[2],bh/rect[3]),dw=rect[2]*scale,dh=rect[3]*scale;
    box(c,x,y,w,bh,'#0f1821');
    place(c,img,x+(w-dw)/2,y+(bh-dh)/2,dw,dh,close,rect);
   }else{
    const rect=r.tight||[a*bw+6,b*ht+6,bw-12,ht-12];
    place(c,img,x,y,w,bh,1.32*close,rect,r.focus)
   }
  }else{
   markedAim(c,s,r,img,imgs,x,y,w,bh,close,u);
  }
  const label=r.step?'STEP '+r.step:r.s===null?'2nd':String(r.s)+((r.variant||'').toLowerCase());
  const sw=u*(r.step?3.12:label.length>1?2.02:1.48);
  box(c,x,y,sw+3,1.48*u+3,'#08101bc9',0);
  box(c,x,y,sw,1.48*u,r.step?'#9bffdb':col);
  txt(c,label,x+sw*.5,y+u*.78,u*(r.step?.75:1.11),'#08131d',900,'center',sw-u*.07);
  if(r.pair||r.prior){
   const label='WINDOW FIRST';
   const sw=6.4*u;
   box(c,x+w-sw,y,sw,u*.95,'#092822f5');
   txt(c,label,x+w-sw/2,y+u*.48,u*.53,'#9bffdb',850,'center')
  }else if(r.crop&&!r.step&&w/h<2.8){
   box(c,x+w-2.65*u,y,2.65*u,u*.76,'#0a1119d9');
   txt(c,'PHOTO',x+w-u*1.325,y+u*.40,u*.45,'#f6fafb',800,'center');
  }
 }
 box(c,x,y+bh,u*.13,cap,col);
 const cx=x+u*.44,available=w-u*.85;
 if(many)txt(c,r.step?(r.step===1?"First  ·  ":"Second  ·  ")+r.t:r.t,cx,y+bh+u*.59,u*.85,'#f8f9fa',800,'left',available);
 txt(c,r.a,cx,y+bh+u*(many?1.48:.695),u*(many?.73:.88),r.a==='Release unlisted'?'#ff9976':col,780,'left',available);
 c.restore();
}
function layout(n,tall){
 if(n<=1)return [1,1];
 if(tall){
  if(n<=3)return [1,n];
  if(n===16)return [4,Math.ceil(n/4)];
  const cols=n<=12?2:3;
  return [cols,Math.ceil(n/cols)]
 }
 if(n===2)return [2,1];
 if(n===3)return [2,2];
 if(n===7)return [4,2];
 const cols=n<=4?2:n<=6?3:n<=9?3:n===10?5:n<=12?4:n<=15?5:n===16?4:n<=20?5:n===25?5:6;
 return [cols,Math.ceil(n/cols)]
}
async function compose(s,cv,tall=false,index=-1,close=1,shift=[0,0]){
 const original=s.kind==='photo';
 const rows=index>=0?[s.rows[index]]:s.rows;
 const imgs={};
 let paths=rows.flatMap(r=>r.spot?[r.image,r.spot]:[r.image]);
 for(const r of rows){
  if(r.inset)paths.push(r.inset[0]);
  if(r.radar)paths.push(r.radar);
 }
 if(!original)paths.push(s.map+'/cover-small.webp',picOf(s).file);
 if(index===-2&&!original)paths=[picOf(s).file];
 await Promise.all([...new Set(paths)].map(async path=>imgs[path]=await getImage(path)));
 const hits=[];
 if(original){
  const im=imgs[rows[0].image];cv.width=im.width;cv.height=im.height;
  const c=cv.getContext('2d',{alpha:false});
  place(c,im,0,0,im.width,im.height,close,null,[.5+shift[0],.5+shift[1]]);
  return hits;
 }
 const p=picOf(s),ar=p.rect[2]/p.rect[3];
 if(index===-2){
  cv.width=2048;cv.height=Math.round(cv.width/ar)+142;
  const c=cv.getContext('2d',{alpha:false});c.imageSmoothingQuality='high';
  box(c,0,0,cv.width,cv.height,'#0a1016');
  txt(c,meta[s.map].name.toUpperCase()+'   /   '+s.team,35,62,54,teamTint(s.team),850);
  txt(c,s.setup?'SPAWN AREA   /   MOVE FIRST':'SPAWN POSITIONS',cv.width-35,62,47,'#e1eaf2',810,'right');
  spawnImage(c,s,imgs[p.file],rows,12,120,cv.width-24,cv.height-132,hits,true);
  return hits
 }
 const [cols,lines]=layout(rows.length,tall);
 const count=rows.length,panorama=ar>4;
 const W=tall?1440:2560,H=tall?(count===1?(s.setup?1280:1640):2400):1440;
 cv.width=W;cv.height=H;
 const c=cv.getContext('2d',{alpha:false});c.imageSmoothingQuality='high';
 const pad=26,gap=15,foot=tall?84:66,team=teamTint(s.team);
 const cell=count<cols*lines&&count>=3&&!panorama&&count<=12;
 const header=cell?(tall?202:172):panorama?(tall?480:352):tall?(ar<1.65?432:344):(ar<1.65?383:ar<2?341:301);
 box(c,0,0,W,H,'#0a1016');
 const bg=imgs[s.map+'/cover-small.webp'];
 c.save();c.globalAlpha=.25;place(c,bg,0,0,W,header,1);c.restore();
 const gradient=c.createLinearGradient(0,0,W,0);
 gradient.addColorStop(0,'#0d1620e8');gradient.addColorStop(.46,'#10192250');gradient.addColorStop(1,'#0a131deb');
 box(c,0,0,W,header,gradient);
 const tit=index>=0?rows[0].t:s.kind==='steps'?'Window → '+s.rows[1].t.replace('Mid → ',''):s.setup?'Move to position':s.label;
 const head=meta[s.map].name.toUpperCase();
 const mini=s.kind==='steps'?'TWO THROWS':s.setup?'SETUPS':s.kind==='spawn'?'BY SPAWN':s.kind==='all'?'ALL TARGETS':s.label==='Mid fire'||s.label==='Anti-Elbow fire'?'FIRE':'SMOKES';
 const small=tall?35:36;
 const strip=panorama&&tall;
 const hd=strip?145:header;
 const availW=cell?W*.75:strip?W*.49:W-3*pad-Math.min((hd-21)*ar,tall?W*.59:W*.59);
 const details=!cell&&!strip;
 const ty=details?hd*.20:hd*.27;
 box(c,pad+6,ty-26,99,51,team,6);
 txt(c,s.team,pad+55,ty,37,'#0d141a',900,'center');
 txt(c,head+'   /   '+mini,pad+130,ty,small,'#e1eaf2',810,'left',availW-145);
 txt(c,tit,pad+4,details?hd*.525:hd*.70,details?(tall?88:106):78,'#fff',850,'left',availW-10);
 const ids=[...new Set(rows.map(r=>r.s).filter(Boolean))].sort((a,b)=>a-b);
 const info=s.setup?'Spawn area  ·  Move first':!ids.length?'Follow-up  ·  No spawn listed':ids.length===1?'Spawn '+ids[0]:'Spawns  '+ids.join('  ·  ');
 if(details){
  const descr=ids.length>6?ids.length+' starting positions':ids.length===1&&s.kind==='spawn'&&index<0?count+(count===1?' throw':' throws'):info;
  txt(c,descr,pad+7,hd*.829,tall?36:39,ids.length===1?numberColor(s,ids[0]):'#bdceda',720,'left',availW-9)
 }else{
  txt(c,cell?'THROWLINE':'SPAWN POSITIONS',W-36,hd/2,cell?38:34,cell?'#c3fa63':'#b8c5d3',830,'right')
 }
 const itemW=(W-2*pad-gap*(cols-1))/cols,itemH=(H-header-foot-gap*lines)/lines;
 const loc=i=>[pad+(i%cols)*(itemW+gap),header+gap+Math.floor(i/cols)*(itemH+gap)];
 const slot=cell?(cols===3&&count===5?4:tall?1:Math.floor(cols/2)):-1;
 if(cell){
  const [x,y]=loc(slot);
  box(c,x,y,itemW,itemH,'#15212b',14);
  const titleH=Math.min(67,itemH*.14);
  const ph=Math.min((itemW-8)/ar,itemH-titleH-10);
  const top=y+(itemH-ph-titleH)*.5;
  txt(c,ids.length>5?'SPAWN POSITIONS':info.toUpperCase(),x+itemW/2,top+titleH*.50,titleH*.585,ids.length===1?numberColor(s,ids[0]):'#dbe7f0',800,'center',itemW*.93);
  spawnImage(c,s,imgs[p.file],rows,x+4,top+titleH+1,itemW-8,ph,hits)
 }else if(strip){
  spawnImage(c,s,imgs[p.file],rows,pad,hd,W-2*pad,header-hd,hits)
 }else{
  const w=Math.min((hd-21)*ar,W*.59);
  spawnImage(c,s,imgs[p.file],rows,W-pad-w,12,w,header-21,hits)
 }
 rows.forEach((r,i)=>{
  let [x,y]=loc(cell&&i>=slot?i+1:i);
  let iw=itemW;
  if(!cell&&cols===3&&count>12&&count%cols===1&&i>=count-4){
   iw=(W-2*pad-gap)/2;
   x=pad+((i-count+4)%2)*(iw+gap);
   y=header+gap+(lines-2+Math.floor((i-count+4)/2))*(itemH+gap)
  }else if(!cell&&count%cols&&i>=count-count%cols){
   const last=count%cols;
   iw=(W-2*pad-gap*(last-1))/last;
   x=pad+(i%cols)*(iw+gap)
  }
  drawCard(c,s,r,i,x,y,iw,itemH,imgs,index>=0,close);
  hits.push([x/W,y/H,iw/W,itemH/H]);
  if(r.pair){
   const u=Math.min(iw/14,itemH/8),sw=6.4*u;
   (hits.steps??=[]).push([(x+iw-sw)/W,y/H,sw/W,u*1.1/H,r.pair.key])
  }
 });
 const warning=s.kind==='steps'?'Smoke 1 · Window    /    Smoke 2 · from landing    /    JT = jumpthrow':rows.some(r=>r.pair)?'Select a Window first card for both throws':rows.some(r=>r.trace&&r.tick)?'Pink line = guide   ·   JT = jumpthrow':rows.some(r=>r.route)&&!s.setup?'Pink = shared route   ·   Green = start':s.setup?'Move first · pink ring = stand here':s.map==='mirage'&&s.team==='CT'?'Sheet 2 / 4 / 5 = practice CT 3 / 2 / 5':s.map==='inferno'&&s.team==='CT'?'Guide 4 / 5 = practice CT 5 / 4':'JT = jumpthrow   ·   Match the player number';
 const credit=s.setup?'CSAFAP  /  THROWLINE':'CSAFAP   /   '+(rows.every(r=>r.crop)&&p.photo?'PHOTOS':rows.some(r=>r.crop)||p.photo?'AIM + PHOTOS':'GUIDE VIEWS');
 txt(c,warning,pad+5,H-foot*.47,tall?31:30,'#c9d6df',650,'left',W*.63);
 txt(c,credit,W-pad-6,H-foot*.47,tall?27:28,'#9babb7',720,'right',W*.34);
 return hits;
}

const mapEl=$('#map'),kindEl=$('#kind'),pageEl=$('#page'),layoutEl=$('#layout');
const kinds={target:'By target',spawn:'By spawn',all:'All spawns',steps:'Two throws',photo:'Originals'};
const getList=(map,team,kind)=>sheets.filter(s=>s.map===map&&s.team===team&&(!kind||s.kind===kind));
const fromKey=key=>sheets.find(e=>e.key===key);
const opt=(s,t)=>new Option(t,s);
const tallMode=()=>mode==='tall'||(mode==='auto'&&view.clientWidth<view.clientHeight*1.03);
const selectedPage=()=>getList(selected.map,selected.team,selected.kind);
function tools(){
 mapEl.value=selected.map;
 for(const side of ['CT','T'])$('#'+side).setAttribute('aria-pressed',String(selected.team===side));
 const has=k=>getList(selected.map,selected.team,k).length;
 kindEl.replaceChildren(...Object.keys(kinds).filter(has).map(k=>opt(k,selected.setup?'Setups':kinds[k])));
 kindEl.value=selected.kind;
 const list=selectedPage();
 pageEl.replaceChildren(...list.map(s=>opt(s.key,s.label)));
 pageEl.value=selected.key;
 for(const n of ['#prev','#next'])$(n).disabled=list.length<=1;
 $('#count').textContent=(list.indexOf(selected)+1)+' / '+list.length;
 $('#layout').disabled=selected.kind==='photo';
 const numbers=[...new Set(getList(selected.map,selected.team,'spawn').map(s=>s.rows[0].s).filter(Boolean))].sort((a,b)=>a-b);
 const single=focus>=0?selected.rows[focus].s:['spawn','steps'].includes(selected.kind)?selected.rows[0].s:0;
 $('#spawns').innerHTML=numbers.map(n=>'<button data-spawn="'+n+'" aria-pressed="'+(single===n)+'" style="--num:'+numberColor(selected,n)+'">'+n+'</button>').join('');
 $('#spawns').hidden=!numbers.length;
 $('#spawns').classList.toggle('long',numbers.length>9);
 $('#spawns').setAttribute('aria-label','Open all throws for one spawn');
 const paired=focus>=0?selected.rows[focus]?.pair:null;
 const btn=$('#pair');
 btn.hidden=!paired&&selected.kind!=='steps';
 btn.textContent=paired?'See both throws':'↩  Lineups';
 btn.dataset.key=paired?.key||'';
 $('#mark').textContent=focus!==-1||mag>1?'↩  Reset':'Hide controls';
 $('#hint').textContent=selected.kind==='photo'?'Click to zoom · Drag to pan':focus===-2?(selected.setup?'Click to return':'Click a player for throws · Esc to return'):'Click the spawn picture or a throw to enlarge';
 document.title=meta[selected.map].name+' '+selected.team+' · '+selected.label+' · Throwline';
 board.setAttribute('aria-label',document.title);
}
function fit(){
 const k=Math.min(view.clientWidth/board.width,view.clientHeight/board.height);
 board.style.width=Math.floor(k*board.width)+'px';board.style.height=Math.floor(k*board.height)+'px';
}
async function paint(){
 const task=++token,copy=document.createElement('canvas'),tall=tallMode();
 const hits=await compose(selected,copy,tall,focus,mag,photoOff);
 if(task!==token)return;
 board.width=copy.width;board.height=copy.height;
 board.getContext('2d',{alpha:false}).drawImage(copy,0,0);
 copy.width=copy.height=1;
 boxes=hits;board.dataset.key=selected.key;board.dataset.tall=String(tall);
 board.classList.toggle('zoom',mag>1||focus!==-1);
 fit();
}
// Never keep the last lineup on screen under a new sheet title.
const retrySheet=document.createElement('button');
retrySheet.id='retrySheet';retrySheet.hidden=true;view.append(retrySheet);
retrySheet.onclick=()=>update();
addEventListener('online',()=>{if(!retrySheet.hidden)update()});
function update(){
 tools();
 const changed=board.dataset.key!==selected.key;
 if(changed){
  board.style.visibility='hidden';boxes=[];drag=null;
 }
 $('#download').disabled=true;retrySheet.hidden=true;
 view.setAttribute('aria-busy','true');
 const rendering=paint(),ticket=token;
 window.finished=rendering.then(()=>{
  if(ticket!==token)return;
  board.style.visibility='';$('#download').disabled=false;
 },()=>{
  if(ticket!==token)return;
  board.style.visibility='hidden';board.dataset.key='';boxes=[];drag=null;
  retrySheet.textContent=navigator.onLine?'Sheet unavailable · Retry':'Sheet not saved offline · Retry';
  retrySheet.hidden=false;
 }).finally(()=>{if(ticket===token)view.setAttribute('aria-busy','false')});
}
function show(s){
 if(s.kind!=='steps')stepBack=null;selected=s;focus=-1;mag=1;photoOff=[0,0];
 keep('sheet',s.key);
 try{history.replaceState(null,'','#'+s.key)}catch{}
 update();
}
function go(map,team,kind,label){
 const list=getList(map,team,kind);
 show(list.find(s=>s.label===label)||list[0]||getList(map,team)[0]);
}
function cycle(delta){
 const pages=selectedPage();show(pages[(pages.indexOf(selected)+delta+pages.length)%pages.length]);
}
function showSpawn(n){
 const s=getList(selected.map,selected.team,'spawn').find(s=>s.rows[0].s===+n);
 if(s)show(s)
}
function hit(ev){
 const r=board.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width,y=(ev.clientY-r.top)/r.height;
 if(boxes.spawn){
  const [a,b,w,h]=boxes.spawn;
  if(x>=a&&x<=a+w&&y>=b&&y<=b+h)return -2;
 }
 return boxes.findIndex(([a,b,w,h])=>x>=a&&x<=a+w&&y>=b&&y<=b+h)
}
function clean(val){
 quiet=val;document.body.classList.toggle('clean',quiet);
 if(tallMode()!== (board.dataset.tall==='true'))update();else fit();
}
function reset(){focus=-1;mag=1;photoOff=[0,0];update()}
function download(){
 if($('#download').disabled)return;
 const name=selected.key+(focus===-2?'-players':focus>=0?'-view-'+(focus+1):'')+(tallMode()&&selected.kind!=='photo'?'-tall':'');
 board.toBlob(blob=>{
  if(!blob)return;
  const a=document.createElement('a');a.download=name+'.png';a.href=URL.createObjectURL(blob);a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),1800)
 },'image/png');
}
let stepBack=null;
function openPair(key){
 stepBack={page:selected,focus,mag};
 show(fromKey(key))
}
$('#pair').onclick=()=>{
 if($('#pair').dataset.key)openPair($('#pair').dataset.key);
 else if(stepBack){
  const old=stepBack;stepBack=null;show(old.page);focus=old.focus;mag=old.mag;update()
 }else showSpawn(selected.rows[0].s)
};
function zoom(ev,delta){
 if(!delta&&boxes.steps){
  const b=board.getBoundingClientRect(),x=(ev.clientX-b.left)/b.width,y=(ev.clientY-b.top)/b.height;
  const slot=boxes.steps.find(([a,c,w,h])=>x>=a&&x<=a+w&&y>=c&&y<=c+h);
  if(slot){openPair(slot[4]);return}
 }
 if(focus===-2){
  if(delta>0)return;
  if(!delta){
   const b=board.getBoundingClientRect(),x=(ev.clientX-b.left)/b.width,y=(ev.clientY-b.top)/b.height;
   const picks=boxes.players.map(([n,px,py,rx,ry])=>[n,Math.hypot((px-x)/rx,(py-y)/ry)]).sort((a,b)=>a[1]-b[1]);
   if(picks.length&&picks[0][1]<1.52){showSpawn(picks[0][0]);return}
  }
  reset();return
 }
 if(focus>=0&&delta===0&&hit(ev)===-2){focus=-2;mag=1;update();return}

 if(selected.kind==='photo'){
  const r=board.getBoundingClientRect(),f=[(ev.clientX-r.left)/r.width-.5,(ev.clientY-r.top)/r.height-.5];
  const next=delta===0?(mag>1?1:2.4):Math.min(5,Math.max(1,mag*Math.pow(1.38,delta)));
  const max=.5-.5/next;
  photoOff=photoOff.map((s,i)=>Math.max(-max,Math.min(max,s+f[i]*(1/mag-1/next))));
  mag=next;
 }else if(delta===0){
  if(focus>=0){reset();return;}
  const which=hit(ev),row=selected.rows[which];
  if(row?.pair){openPair(row.pair.key);return}
  if(row?.prior){location.assign('spawns#74a76980a5');return}
  focus=which;if(focus===-1)return;
 }else if(delta>0&&focus<0){
  focus=hit(ev);if(focus===-1)return;
 }else if(delta<0&&mag===1){reset();return}
 else mag=Math.max(1,Math.min(4,mag*Math.pow(1.5,delta)));
 update()
}
mapShelf.group(mapEl);
mapEl.onchange=()=>{if(mapShelf.more.includes(mapEl.value)){const dest=mapEl.value;mapEl.value=selected.map;mapShelf.visit(dest);return}(()=>go(mapEl.value,selected.team,selected.kind))()};
for(const team of ['T','CT'])$('#'+team).onclick=()=>go(selected.map,team,selected.kind,selected.label);
kindEl.onchange=()=>go(selected.map,selected.team,kindEl.value);
pageEl.onchange=()=>show(fromKey(pageEl.value));
$('#spawns').onclick=ev=>{if(ev.target.dataset.spawn)showSpawn(ev.target.dataset.spawn)};
$('#prev').onclick=()=>cycle(-1);$('#next').onclick=()=>cycle(1);
$('#mark').onclick=()=>focus!==-1||mag>1?reset():clean(true);
$('#restore').onclick=()=>clean(false);
$('#download').onclick=download;
layoutEl.onchange=()=>{mode=layoutEl.value;keep('layout',mode);update()};
board.onwheel=e=>{if(!e.ctrlKey){e.preventDefault();zoom(e,e.deltaY<0?1:-1)}};
board.onpointerdown=e=>{
 if(e.button!==0)return;
 drag=[e.clientX,e.clientY,...photoOff];board.setPointerCapture(e.pointerId)
};
board.onpointermove=e=>{
 if(!drag||mag===1||selected.kind!=='photo')return;
 const max=.5-.5/mag;
 photoOff=[drag[2]+(drag[0]-e.clientX)/board.clientWidth/mag,drag[3]+(drag[1]-e.clientY)/board.clientHeight/mag].map(x=>Math.max(-max,Math.min(max,x)));
 if(!drag.pending){
  drag.pending=true;requestAnimationFrame(()=>{if(drag)drag.pending=false;update()});
 }
};
board.onpointercancel=()=>drag=null;
board.onpointerup=e=>{
 if(drag&&Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<5)zoom(e,0);
 drag=null;
};
window.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.altKey||e.metaKey||e.target.tagName==='SELECT')return;
 const k=e.key.toLowerCase();
 if(k==='escape'){if(focus!==-1||mag>1)reset();else if(quiet)clean(false);else if(selected.kind==='steps'&&stepBack)$('#pair').click();return}
 if(k==='s'){
  const r=focus>=0?selected.rows[focus]:selected.rows[0];
  const list=getList(selected.map,selected.team,'steps');
  if(r.pair)openPair(r.pair.key);
  else if(selected.kind==='steps')$('#pair').click();
  else if(r.prior)location.assign('spawns#74a76980a5');
  else if(r.t==='Window'){
   const matching=list.find(s=>s.rows[0].s===r.s);
   if(matching)openPair(matching.key);
  }
 }
 if(k==='h')clean(!quiet);
 if(k==='arrowleft'||k==='arrowright'){e.preventDefault();cycle(k==='arrowleft'?-1:1)}
 if(k==='t'||k==='c')go(selected.map,k==='t'?'T':'CT',selected.kind,selected.label);
 if(['o','a','g'].includes(k))go(selected.map,selected.team,{o:'photo',a:'all',g:'target'}[k]);
 if(/^[1-9]$/.test(k)){e.preventDefault();showSpawn(k)}
});
window.addEventListener('hashchange',()=>{const s=fromKey(location.hash.slice(1));if(s)show(s)});
window.addEventListener('resize',()=>{if(document.hidden)return;if(tallMode()!==(board.dataset.tall==='true'))update();else fit()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){if(tallMode()!==(board.dataset.tall==='true'))update();else fit()}});
mode=memory('layout')||'auto';layoutEl.value=mode;
show(fromKey(location.hash.slice(1))||fromKey(memory('sheet'))||sheets[0]);

const teamMap={"ancient-T":[["bfee767fde",5,true],["ae82b2ee10",1,true],["7f16d6e943",2,true],["72e9537684",3,true],["038c8d73c5",4,true],["3910c5cf21",5,true],["662c9ad3d1",5,true],["74a76980a5",0,true],["3018c910eb",1,true],["4b79867c66",4,true],["80344d4585",5,true],["be214275be",1,true],["2fadde1cff",2,true,true],["6c6ed4ebe7",3,true,true],["a224829585",4,true],["1e9430fafa",5,true],["395a5b6c3b",0,false],["3905040cb9",0,false],["b4efadf094",0,false],["8a80a9cae6",0,false],["09b0f7abf2",0,false],["a822151e84",0,false],["a72ef09bbd",0,false],["4b7d7a307f",0,false],["73fbf882f5",0,false],["def037ef29",0,false],["0f45dea744",0,false],["fd18c88bb7",0,false],["50a7bfb62e",0,false],["68b0fb4cd5",0,false],["ea7111f350",0,false],["f7954fe21e",0,false],["a765380a41",0,false],["9691e0c146",0,false],["ea27a5f6a4",0,false],["9ea517758b",0,false],["81a263432f",0,false],["92a3d816e7",0,false],["2e65c3d8cc",0,false],["9f4ee3d46a",0,false],["43571cae5f",0,false],["7af3ba9e58",0,false],["1a929d8d01",0,false],["6289591437",0,false],["711c922c0a",0,false],["779a6ab518",0,false],["e7663d45fd",0,false],["98fa1b7a8d",0,false],["2ecec4bc57",0,false],["44594059b4",0,false],["fdba4f8a1d",0,false],["971e0aa46f",0,false],["c04e50e2e0",0,false],["b8f4828fa0",0,false],["fe2437cced",0,false],["142ecb4520",0,false],["52a14af480",0,false],["7aa9404d61",0,false],["4ab9bdd7fb",0,false],["66c7faa4bb",0,false],["1f12002fd8",0,false],["aeb18226d8",0,false],["23c2d813f7",0,false],["5b4bc0e264",0,false],["9d8e8f1f65",0,false],["cf969493ef",0,false],["443ec9a998",0,false],["09a1207047",0,false],["5a07a2d7d8",0,false],["85b7f4e2d6",0,false],["10a0f35cde",0,false],["15e52f1e23",0,false],["7f81d44fbc",0,false],["6c81efc216",0,false],["7b9335b9f8",0,false],["3ff32ca9d8",0,false],["741255fd2a",0,false],["f7f2e58584",0,false],["dd5257ec83",0,false],["715b59dacf",0,false],["581c4dad5a",0,false],["e36b37c5ba",0,false],["b5c6a24af6",0,false],["bdcceda097",0,false],["94e8902023",0,false],["9eeb9e9d88",0,false],["a385fdfdd7",0,false],["bcd896cf50",0,false],["cdf240f704",0,false]],"ancient-CT":[["db6ac3a684",4,true],["0478822ddd",5,true],["5b378f7da9",5,true],["314b8f6062",1,true],["133ddf8ca9",2,true],["6600eeecf5",3,true],["6943bc36eb",4,true],["e57fa3cb82",5,true],["9c9e84c2e5",1,true],["9f69e18b2a",2,true],["e5a1405356",3,true],["17c04a6ee1",4,true],["414accec4b",5,true],["7d00a1722d",5,true],["ccc885edba",0,false],["0f5da882bb",0,false],["c2b8261992",0,false],["4513427240",0,false],["e73a6fa9d6",0,false],["6aae20b5bc",0,false],["69945181d6",0,false],["d68d1c1f24",0,false],["1af9981b32",0,false],["8ccb957485",0,false],["18dc149042",0,false],["e32efff721",0,false],["1bb56d037e",0,false],["324cdfb32e",0,false],["694cc1b8c8",0,false],["92ff0058c5",0,false],["c7d981fac0",0,false],["cce6307916",0,false],["c0ab8d8752",0,false],["32b4cda9ad",0,false],["ab629da233",0,false],["3251dc81ee",0,false],["c7b57d4e6f",0,false],["3de54b9c63",0,false],["55ad3b1143",0,false],["c05194f1f8",0,false],["64d30326d2",0,false],["4645fc0478",0,false],["15cae12a8d",0,false],["e1ede89220",0,false],["db815f54c5",0,false],["eff62e8d6a",0,false],["064a0876b4",0,false],["c9ddb18ec1",0,false],["844926562f",0,false],["6a35f9993d",0,false],["8a7fa87038",0,false],["8acaa88ac6",0,false],["e944fd96a2",0,false],["f23e4a8922",0,false],["d46ad6dcfd",0,false],["e1a9080c8f",0,false],["6008db1906",0,false],["4559027895",0,false],["c124f6b7bd",0,false],["fe6135b7de",0,false],["e6cb3414a7",0,false]],"anubis-T":[["caa6f1dcca",1,true],["2f6dd721b5",2,true],["1c81bfe258",3,true],["ccaa5a6b71",4,true],["42373e9f51",5,true],["449dfba0f3",6,true],["b941195c82",7,true],["bd7c3b6d2a",8,true],["7d795b9753",9,true],["4bac57f86a",10,true],["b2770063e1",11,true],["77c1e54287",1,true],["f614676992",2,true],["eae74ea1f3",3,true],["923edfd3e4",4,true],["5e0e21cd2c",5,true],["db23eae89d",6,true],["6367742c9d",7,true],["f7b896015a",8,true],["72f3fcbf88",9,true],["e16fda27f2",10,true],["c805b1e412",11,true],["4cd8de52cd",0,false],["6eb840b7b1",0,false],["e9479cfc48",0,false],["b1eaeb36cd",0,false],["5a17bc6cf8",0,false],["466aaeaec9",0,false],["76f5b2e7bc",0,false],["f188857976",0,false],["37aa6505db",0,false],["38e7711190",0,false],["adfd69f049",0,false],["3ba9ecf0ca",0,false],["14b4b4cfa5",0,false],["ef20b716e6",0,false],["0e71746fe8",0,false],["3213c3da64",0,false],["30efea2520",0,false],["38687165ba",0,false],["441fc70fb2",0,false],["80daad6d58",0,false],["51d1c11d7f",0,false],["3f7b47add1",0,false],["20623f9449",0,false],["c937327743",0,false],["8bf8c459bb",0,false],["a84beae6de",0,false],["e2a2ebc8f3",0,false],["feee08319f",0,false],["52f410a233",0,false],["185720d6c2",0,false],["fc6c47ace3",0,false],["9223df7bb8",0,false],["ddb059cbcc",0,false],["dc4bfbe709",0,false],["44b51b804d",0,false],["61374e4c62",0,false],["87ba96c917",0,false],["cbe2019f06",0,false],["c6bb34655d",0,false],["0dcb46784b",0,false],["ebcafc5c3c",0,false],["7ebd3c3454",0,false],["c7fe8b0c18",0,false],["d490ab118c",0,false],["aacbe18476",0,false],["048214d987",0,false],["ebe5a5553d",0,false],["7e25fbec35",0,false],["5a9b48e685",0,false],["d81c1afe3b",0,false],["23f03c3a02",0,false],["28994e4686",0,false],["1a30a063b9",0,false],["03728af0eb",0,false],["90cc472676",0,false],["1590b5cd4d",0,false],["0084d528b4",0,false],["bf6e478948",0,false],["44058546a7",0,false],["f2309a9f5d",0,false],["fffdf74db7",0,false],["5f30211a59",0,false],["0e275769fe",0,false],["e981feefb6",0,false],["d35851a558",0,false],["6d3163efda",0,false],["f0fd2a97eb",0,false],["577e54ae65",0,false],["a20c9b71b8",0,false]],"anubis-CT":[["6e82c01e66",2,true],["09af6c27b1",3,true],["401df423e5",4,true],["29520e6355",5,true],["e115517530",2,true],["d71170233f",2,true],["33ac2122de",3,true],["d99489150e",3,true],["e349d355a6",4,true],["ba32d14ddf",4,true],["2bbb6809d4",5,true],["bc7171c02c",0,false],["f3b91aacc7",0,false],["304cbff5e6",0,false],["6e32c4d4ae",0,false],["f2a533cc0d",0,false],["de16dd8b25",0,false],["5d095aba60",0,false],["efd91893e8",0,false],["daa19e75cf",0,false],["e58073f540",0,false],["9434dec40f",0,false],["08c0a3d593",0,false],["b3e93aba8f",0,false],["bae2825887",0,false],["d87018cbce",0,false],["5973fbe243",0,false],["c4c5cad8a7",0,false],["358ba435b9",0,false],["ac254682bc",0,false],["03ae93f026",0,false],["544d0a6c0a",0,false],["615162fc2d",0,false],["13ab1ea3ce",0,false],["58ec273b84",0,false],["23a312894f",0,false],["e55b4707f3",0,false],["94197f2395",0,false],["04783346d3",0,false],["229c5eb8ca",0,false],["9cf3db9043",0,false],["5090bc6b21",0,false],["f1e25f81e6",0,false],["9657d543f1",0,false],["5fe1467c1c",0,false],["ee3ff0029d",0,false],["33e357f373",0,false]],"cache-T":[["f0629591d7",6,true],["a2bd30b046",2,true],["8bc7d8e03c",3,true],["178c9c24b7",4,true],["a41a71cf96",6,true],["9b164cadc3",7,true],["16594b5037",8,true],["0df47b01d3",0,false],["5cfb5ad0b7",0,false],["3e27e2ff60",0,false],["894f970bd4",0,false],["8bebe36c6d",0,false],["e6c6424b2e",0,false],["d9f7cba4f7",0,false],["bf36658389",0,false],["12b70bb540",0,false],["7b34ebc80c",0,false],["22d3f46f5c",0,false],["4d1d94d6cb",0,false],["ad2ba8c142",0,false],["e3fc012ad6",0,false],["b0597a3f50",0,false],["13a29e3946",0,false],["8cc2a4968e",0,false],["aa851012f2",0,false],["e507684df7",0,false],["e32fe9b408",0,false],["ab449f05dc",0,false],["8379cad7f0",0,false],["543dcde18f",0,false],["bd282ad89d",0,false],["1797355fc8",0,false],["bac452d18c",0,false],["33d7998a66",0,false],["ee0a6f9c46",0,false],["1275ba17f5",0,false],["2928a3886c",0,false],["1a8d546700",0,false],["3b338ae0e7",0,false],["d888fe32d9",0,false],["cfb537820d",0,false],["540c9b88bf",0,false],["d9bca48fa7",0,false],["fe3472540e",0,false],["76efd8b1dc",0,false],["73f3ab35a2",0,false],["8eae2ff82e",0,false],["4e97856f85",0,false],["6152c5dda4",0,false],["35033079c5",0,false],["fbb9af6596",0,false],["1cb62a9af5",0,false],["edb455e1f4",0,false],["6537ab69e3",0,false],["2b2c780e4d",0,false],["e8bf774ca4",0,false],["52e6f11e54",0,false],["aac33c909a",0,false],["294db408b8",0,false],["740fdc4039",0,false]],"cache-CT":[["fd6f6fa31d",0,false],["03c1308386",0,false],["dcc028feb5",0,false],["0b8655c738",0,false],["08d6b190f2",0,false],["a76c846e39",0,false],["09fbb74519",0,false],["108a952e62",0,false],["335247dae2",0,false],["f5f52cb8d6",0,false],["3a9a3d9134",0,false],["cef0fb6c5b",0,false],["44c9341479",0,false],["29d14ece3e",0,false],["b8bcfd8cfa",0,false],["c8ac9018e6",0,false],["3191ee0449",0,false],["342999526d",0,false],["bfbf47c4f1",0,false]],"dust2-T":[["d83056d18d",4,true],["afa32e90ca",5,true],["b0ffe1b902",1,true],["dea0b10505",2,true],["147acbca96",3,true],["25bc90ee24",12,true],["942b17fd4c",13,true],["513ef9b2f8",14,true],["30a42aea9f",15,true],["8c5aa3f5bf",0,false],["56effaa3eb",0,false],["bbed3583f6",0,false],["61db0e94be",0,false],["54faa42113",0,false],["e4b96f9ae0",0,false],["5a097c2320",0,false],["274cb1c2b2",0,false],["ef311635fa",0,false],["3142ad6677",0,false],["c837a78dd1",0,false],["198a55482a",0,false],["c91e91037a",0,false],["a329ddd31b",0,false],["cff9b49639",0,false],["71eeb6e4e8",0,false],["9a6c93b100",0,false],["e9bdf61d72",0,false],["f183ffe8b6",0,false],["dc665fa3b7",0,false],["9512a638ee",0,false],["477da7e2cb",0,false],["cbee807d8a",0,false],["c08091786c",0,false],["7436a479a5",0,false],["c8462b9377",0,false],["52bc0095bc",0,false],["b771f0fb00",0,false],["1603448423",0,false],["7d90002164",0,false],["84a072fe25",0,false],["d45c2af737",0,false],["5b28beba25",0,false],["89c0c489bf",0,false],["8f517f359c",0,false],["1ae767b896",0,false],["7a0ed1cc32",0,false],["95b0d3014a",0,false],["4433fb3727",0,false],["b467fddc71",0,false],["f2eca0332a",0,false],["b09cabcf14",0,false],["d81eba5967",0,false],["0514454629",0,false],["efc5518a46",0,false],["d3def72719",0,false],["03cf38885b",0,false],["cf54a2a04f",0,false],["907510c428",0,false],["2b922b5b98",0,false],["28aafd2f7b",0,false],["5f8009c24f",0,false],["ae51e0a346",0,false],["8a4db06b14",0,false],["3ab3378fa1",0,false],["f53c60c4eb",0,false],["0e09122eb7",0,false],["30b04259ec",0,false],["ede6ebe899",0,false],["179c3db1d6",0,false],["d87d13cd72",0,false],["1fce0ccf4a",0,false],["80bd1d0133",0,false],["00aa42af85",0,false],["87fe596a5d",0,false],["a1817ce6c0",0,false],["7ae030d147",0,false],["ed497cdaea",0,false],["c340af8557",0,false],["07c8bcf8e7",0,false]],"dust2-CT":[["42e776a41b",0,false],["6232ae19cc",0,false],["1664e58d14",0,false],["bd6ba3bc45",0,false],["2939fbca79",0,false],["36528a5efb",0,false],["406614ea76",0,false],["f31c2589cb",0,false],["f31e3e636a",0,false],["51022abfb7",0,false],["af4e285c0a",0,false],["fd6f6fd961",0,false],["77be48a3b5",0,false],["38d6dbc08b",0,false],["674cc1250c",0,false],["e6b7ed20bc",0,false],["3b4152d1bb",0,false],["13e1285c4a",0,false],["8e32595d6a",0,false],["c0472115df",0,false],["2e40a31c3a",0,false],["9e6281a5b3",0,false],["e5b49842f5",0,false],["7e62f7f97d",0,false],["a144fe2673",0,false],["cd14607f97",0,false],["8e6f58ef74",0,false],["2216385e15",0,false],["e597367551",0,false],["39dc3dbee7",0,false]],"inferno-CT":[["a1e5b5a271",1,true],["dc6f721fef",2,true],["17a67695e7",3,true],["3ae031cabf",4,true],["bdca9f32da",5,true],["e6f1bebdc7",6,true],["662bd79e91",1,true],["f519e5af7e",2,true],["32e12047e1",3,true],["341c922300",4,true],["62e21d2867",5,true],["f2f2400bce",0,false],["ab12179eed",0,false],["2cf6862dc5",0,false],["55a6fbe2a7",0,false],["78b79c446c",0,false],["95926cd2b8",0,false],["497696bb12",0,false],["8663b408f4",0,false],["5d5d66049e",0,false],["8e9e4e3464",0,false],["2fb7674bfc",0,false],["fa6e3f1014",0,false],["e1a48d88de",0,false],["881da416be",0,false],["e183284066",0,false],["f05371a5e5",0,false],["102570d5dd",0,false],["ee3023a796",0,false],["c02132ce5b",0,false],["2c8949033b",0,false],["35d23dad21",0,false],["aeb223562e",0,false],["4cd45aafaf",0,false],["58cdddf511",0,false],["1a40b006ed",0,false],["eea0568490",0,false],["88f3508ac5",0,false],["6783584161",0,false],["0e177b9db6",0,false],["f105f153de",0,false],["896187878a",0,false],["43e2252d89",0,false],["76c2c2a9c8",0,false],["50319d332c",0,false],["c822da639f",0,false],["53c756628d",0,false],["41325a73d6",0,false],["bb5568a69c",0,false],["637a2f3939",0,false],["6fae584847",0,false],["d63aa1c625",0,false],["7651ce4dd6",0,false],["81db56e4d3",0,false],["0fe0b8d73b",0,false],["c711545014",0,false],["ea41e4dda0",0,false],["66a8955975",0,false],["500a5c3a40",0,false],["e75b3104f4",0,false]],"inferno-T":[["c15a774e04",0,false],["60abbe33ef",0,false],["c9c6ac9be1",0,false],["c2d940a56b",0,false],["40a846c8a2",0,false],["4a98fcf1d7",0,false],["3422dd0e2e",0,false],["a8280334c5",0,false],["e8349cfddc",0,false],["fab4c36c54",0,false],["f11bcc5b58",0,false],["da2d259858",0,false],["3067f93186",0,false],["89b121c57a",0,false],["3278b76de5",0,false],["0262a0af3d",0,false],["456083a528",0,false],["679cc5bbc4",0,false],["557e248389",0,false],["7d0302108b",0,false],["7b1aeb1045",0,false],["65426dbc09",0,false],["3a64bb216a",0,false],["b4b6c6d0e2",0,false],["ec444f08ab",0,false],["e9de918543",0,false],["2c58ee7701",0,false],["6918fc9939",0,false],["f06711d221",0,false],["2f7787b06a",0,false],["be2a95e127",0,false],["023b993437",0,false],["6d7ed4c6e3",0,false],["3b0df7140e",0,false],["8a9f816861",0,false],["5444d33468",0,false],["c77765a99d",0,false],["be695a0f4e",0,false],["0681aec1db",0,false],["0ea01a5de8",0,false],["d5e3be1dc7",0,false],["0dbffd9901",0,false],["313518d5cd",0,false],["b41bca4a40",0,false],["eef414ca57",0,false],["65ea9a4874",0,false],["79e134afdf",0,false],["2edd56520b",0,false],["7f7f502379",0,false],["d34e39d1b4",0,false],["02c7452d41",0,false],["6ae490d6b1",0,false],["baab8fb364",0,false],["2f384d129b",0,false],["3eb74223cd",0,false],["7c8815bcd0",0,false],["c63ccd9a7f",0,false],["868c5f9eb1",0,false],["15a1d7f07e",0,false],["0e0609d8a2",0,false],["f21f8dcaa2",0,false],["4f5e669b83",0,false],["664556fff8",0,false],["b2b908713e",0,false],["822b7c5d4e",0,false],["0085031c5a",0,false],["3dfdcb85eb",0,false],["8710451267",0,false],["bbc0e85b83",0,false]],"mirage-T":[["f15ffde953",1,true],["0ef1434d38",3,true],["5398c42511",5,true],["68a30064a2",3,true],["d14f3967f4",4,true],["a3c40d2edb",1,true],["9b3973f449",2,true],["da6579abdb",3,true],["443bb3784f",4,true],["46882be203",5,true],["0ee7b29cdc",1,true,true],["ce49ad02ba",2,true,true],["3910ff4493",3,true,true],["7b38f3c158",4,true,true],["e28db6c979",5,true,true],["767f963430",0,false],["67db076c79",0,false],["8c5f75bc70",0,false],["cbdde65198",0,false],["a6825368d1",0,false],["dfa9451450",0,false],["db72ce746c",0,false],["a7b4a40437",0,false],["155bc5da3c",0,false],["e4d170233c",0,false],["dd227fe348",0,false],["c59ef39342",0,false],["fce56797f8",0,false],["73cc7eff4c",0,false],["f4774d1ff6",0,false],["62495c6155",0,false],["1f42d524b5",0,false],["6269f237fe",0,false],["d65f1bc98c",0,false],["182b063c69",0,false],["80ddde542e",0,false],["6444c0f880",0,false],["5cc251ffdb",0,false],["aad81a9e3b",0,false],["6d4c046094",0,false],["ab4a7bc8ee",0,false],["b2064fc304",0,false],["2d76604bdd",0,false],["2b5d5c57d3",0,false],["b635b55429",0,false],["5ef1968eb8",0,false],["64e437c4d2",0,false],["a36c196a93",0,false],["245aded591",0,false],["5eee672f05",0,false],["8100005e46",0,false],["d46208bdec",0,false],["38a5e54049",0,false],["e19fa25c78",0,false],["c2aeaddd11",0,false],["c2c03022b6",0,false],["e0dc909a0f",0,false],["eaea3fb90d",0,false],["5f82e4258e",0,false],["d011459386",0,false],["05ba373829",0,false],["9d9c109a7a",0,false],["a166c00f39",0,false],["5830cf8356",0,false],["cccd82d03b",0,false],["065da6d634",0,false],["51f6dc5789",0,false],["9e7e9538c2",0,false],["fd19ae03f4",0,false],["7c348e8af5",0,false],["91c0dcb32d",0,false],["48a9949c9c",0,false],["389c90f637",0,false],["880140bb99",0,false],["d2e26e4fb8",0,false],["879e795724",0,false],["5d6689e1be",0,false],["3351c34348",0,false],["75caf59d06",0,false],["01ff4668bc",0,false],["9d05a3ca90",0,false],["1d2a6f1c78",0,false],["fba6877c00",0,false],["aadcdaa62c",0,false],["94285cb809",0,false],["6fc11cd71a",0,false],["f08b7c1dae",0,false],["cf0635a5df",0,false],["3f473421d3",0,false],["01b4f9f3a0",0,false],["d3b85f845d",0,false],["a06f1eea56",0,false],["411bc8dcf2",0,false],["8a41b3cc33",0,false],["a62bdfb4f0",0,false],["b9aa5339e5",0,false],["6eeb42e4b8",0,false],["0f5a63ef29",0,false],["97933d299e",0,false],["5a52cc2e9d",0,false],["5b55b8395d",0,false],["85e6f7da86",0,false],["8ece401732",0,false],["4420df4069",0,false],["718e24f17c",0,false],["907c912e3e",0,false],["d15e6ca650",0,false],["b6f856c587",0,false],["a489c6caad",0,false]],"mirage-CT":[["astwalk2",2,true],["astwalk4",4,true],["9b45e5a292",5,true],["astwalk5",5,true],["a3d194218f",0,false],["65ddb479c2",0,false],["545a2e3c4e",0,false],["bc31ea3ff9",0,false],["b0780914af",0,false],["99d77bc144",0,false],["474cc6fb05",0,false],["464782e369",0,false],["75bc491e78",0,false],["023eb9c8b2",0,false],["6da372beac",0,false],["43e8fe0015",0,false],["18fde4de5c",0,false],["2b6135c403",0,false],["ec7cfc5f43",0,false],["54257aa06d",0,false],["956a174796",0,false],["add7447372",0,false],["3d292f11ed",0,false],["329614da42",0,false],["5d94a79b3b",0,false],["c526772a0a",0,false],["480c97aecc",0,false],["7d5a7eab4a",0,false],["3f0c47706b",0,false],["e611be83a8",0,false],["090c1d8d77",0,false],["065b47e875",0,false],["a04ab7ee4f",0,false],["92a969308f",0,false],["ce1b65c070",0,false],["355aa85322",0,false],["e79720b49c",0,false],["c2b2f8449f",0,false],["54bffda4aa",0,false],["e4a15397f4",0,false],["7b2a6ff235",0,false],["af93540555",0,false],["d5c17c0e53",0,false],["2f48c3f6e6",0,false],["4fbc09df52",0,false],["f6f61d8efd",0,false],["91010a68ae",0,false],["5273c6de09",0,false]],"nuke-T":[["f01415ead9",1,true],["9636eb6624",2,true],["02b14e2446",3,true],["69d5aecf99",4,true],["622975beb1",5,true],["ef97d18100",6,true],["98e8fd939d",7,true],["0c065ce256",8,true],["4e1c97295d",1,true],["717ede2526",2,true],["62ade07a72",3,true],["f642468b16",4,true],["a9f8238b82",5,true],["efa62875cb",6,true],["5e5e66a4ad",7,true],["82c653fd26",8,true],["583b08b72a",0,false],["c2ad67f4fd",0,false],["96e55fb835",0,false],["dec9d5ec09",0,false],["207152fed7",0,false],["a85b9cc330",0,false],["1cea423928",0,false],["b1ee26f7f4",0,false],["b00a2d963a",0,false],["ecf9cc3fc0",0,false],["b26cf9dc55",0,false],["c85e949647",0,false],["cc479d0c62",0,false],["07d3127fe3",0,false],["8c6b99836c",0,false],["db1fcda2cd",0,false],["74c4bc82e9",0,false],["b12f0c9ec5",0,false],["ab9550549f",0,false],["b8477a9c35",0,false],["921b8d47c2",0,false],["dba4cadcb7",0,false],["6ff7d403f5",0,false],["1732c7b452",0,false],["2cddde2a3a",0,false],["44ab285a25",0,false],["7e4cf1e343",0,false],["f0cecfc845",0,false],["67ac5671e4",0,false],["8f0b8a3f22",0,false],["dacab4bf95",0,false],["7fce58821f",0,false],["ff77827569",0,false],["e024999c92",0,false],["f96fcb911e",0,false],["01207d4fc4",0,false],["df9f5f4156",0,false],["56c8e8c8f3",0,false],["1eceda69c2",0,false],["615c810a8c",0,false],["5595cc6a31",0,false],["61a8d4ac0e",0,false],["5522c5073f",0,false],["35c9cd701b",0,false],["be72b3c655",0,false],["ecaf97cf51",0,false],["2693d7aabe",0,false],["473775a7a4",0,false],["6ae70349cc",0,false],["768fcafd7e",0,false],["605dc9ef8a",0,false],["2e847a40cb",0,false],["5b5e08042b",0,false],["4ee2f1003f",0,false],["c63d77f186",0,false],["119c57a549",0,false],["9f7d0d4018",0,false]],"nuke-CT":[["27de3e2ece",3,true],["939ee034e0",4,true],["014c1b8cd6",5,true],["e2cfcce593",0,false],["9f8dd6022c",0,false],["a7e8c80af3",0,false],["b27ef2cdae",0,false],["70bd0ea8c2",0,false],["833103b2d8",0,false],["6db407f730",0,false],["27b5a1ab05",0,false],["05651a46b9",0,false],["4b83db7498",0,false],["21ef898e09",0,false],["6052c326a5",0,false],["0c40b6d6f3",0,false],["1c53191db8",0,false],["ca61ec7947",0,false],["760075f2ed",0,false],["9195e86e4d",0,false],["7d92802a18",0,false],["fdc40bce79",0,false],["fbb0255182",0,false],["278888ffba",0,false],["e6a150d674",0,false],["1a2cdd1f11",0,false],["86f533b385",0,false],["e35f5e0da2",0,false],["95ce5a1a3b",0,false],["98977ba8d7",0,false],["44dd634783",0,false],["529d055b56",0,false],["d00c20b8dc",0,false]],"overpass-CT":[["1da1fe8f67",1,true],["994a76345e",2,true],["fb5fa45edf",3,true],["85a6104553",4,true],["0ddd93ec75",5,true],["4e3a510648",1,true],["1ba14a281f",1,true],["e34931ed58",2,true],["ad0f2eb8c5",2,true],["dafaee5f9d",3,true],["cf9f6c3453",3,true],["4bc02ddf53",4,true],["d695d1d4e7",4,true],["5e34423b2a",5,true],["063dbb641d",5,true],["0981348b7f",0,false],["1c958c3de7",0,false],["a07d0fb299",0,false],["b8a51f85b0",0,false],["86fccba1cb",0,false],["a1abad58ec",0,false],["4491aafdce",0,false],["acdbf748c0",0,false],["4c34125b15",0,false],["2472d492d9",0,false],["d81ffb2210",0,false],["390e75d648",0,false],["689687a4fd",0,false],["475d736124",0,false],["ecb05c9486",0,false],["35eedc91a5",0,false],["c2da8e9203",0,false],["adbbdebdee",0,false],["4ae63b82c6",0,false],["93a6b79c6b",0,false],["861b7175c9",0,false],["f4d4772339",0,false],["a525138774",0,false],["ed2d5b4a8b",0,false],["d2af08f28f",0,false],["e77fb41983",0,false],["c0167b638a",0,false],["2ec05a0a72",0,false],["922a2cb971",0,false],["2ae4d03a9f",0,false],["d5c93918e6",0,false],["448d7524a0",0,false],["35615fd293",0,false],["262fe5fe74",0,false],["a390ab03c3",0,false],["0b487bb14b",0,false],["5c767e6812",0,false]],"overpass-T":[["3cf6f4145e",0,false],["96e9011f83",0,false],["900cb7b97d",0,false],["1695549933",0,false],["5a4ca0c620",0,false],["bdfdb74382",0,false],["b747f54c0d",0,false],["b6034a9951",0,false],["84524e629a",0,false],["eda31e1f2d",0,false],["2861c84062",0,false],["5f10bff607",0,false],["eedf01a92c",0,false],["11d21c9f37",0,false],["7ad6f47b2f",0,false],["44e77144bc",0,false],["6df5f80180",0,false],["c8ca819f35",0,false],["6c2ea112cd",0,false],["669bdb9946",0,false],["610ee689e9",0,false],["af61b7484d",0,false],["6e5e57d949",0,false],["a02278a870",0,false],["dea4fa4bc6",0,false],["8bb80fee7e",0,false],["95eb4a9afc",0,false],["114aeb1c42",0,false],["5fece3e228",0,false],["c493c40db9",0,false],["b6dd9f6366",0,false],["0980e94b66",0,false],["1daebe6295",0,false],["af647ce026",0,false],["23ce3457df",0,false],["0d16bf2d5a",0,false],["c3ee3167c9",0,false],["905d919312",0,false],["0007f0e308",0,false],["1f561888ad",0,false],["58ed568b82",0,false],["0d549b1727",0,false],["60aa4e4e27",0,false],["1bf821d30b",0,false],["461e7a0bf2",0,false],["3535fffcd5",0,false],["6a1a1c8751",0,false],["33e1feb9be",0,false],["168f81cb1f",0,false],["ed0530f165",0,false],["790edc57f7",0,false],["74961d06df",0,false],["9f088bd4ce",0,false],["67fc32eebb",0,false]],"train-T":[["2bf045e8e8",2,true],["114cf22ce0",3,true],["d2ffc5bcb7",2,true],["bd3658afd9",3,true],["13059af5d5",2,true],["0745f69def",3,true],["12b14cdadb",4,true],["f106318a2c",5,true],["020740ca22",2,true],["8206d430ab",3,true],["4e72281c36",5,true],["2e835afd01",6,true],["7878561905",0,false],["15685f4177",0,false],["a64ccacaf9",0,false],["9415c22eb7",0,false],["d6847d2a1b",0,false],["7db1a25801",0,false],["9b9237e208",0,false],["cc448f72d1",0,false],["b71428a8ef",0,false],["d0c98d97d3",0,false],["482f8cf8f3",0,false],["32d672ae14",0,false],["f342152798",0,false],["12c2b2c575",0,false],["533f38ef4b",0,false],["14d5dc3f11",0,false],["4a0d90b6a4",0,false],["37f7e2a2c8",0,false],["f6a02da91b",0,false],["f5a2e05b38",0,false],["c1a70dca96",0,false],["39f7de79c9",0,false],["b31e698a7f",0,false],["ccfe6249cf",0,false],["bd410b4221",0,false],["faedbc9b79",0,false],["70fa4f58c9",0,false],["4ad9aadbf4",0,false],["d41a17ba09",0,false],["fbd82034c6",0,false],["58bfaf48d3",0,false],["89d89fc37d",0,false],["610f2d7500",0,false],["6724320656",0,false],["396455531d",0,false],["b0f5e87bfd",0,false],["b73a091b5b",0,false],["3166207ba2",0,false],["889ac079f3",0,false],["bdc2942f94",0,false],["3370d7524b",0,false],["e03c34c7cd",0,false],["a1d09796c2",0,false],["d81556c7ae",0,false]],"train-CT":[["c0a8d9c57d",3,true],["ea74134bb0",5,true],["3bff583f6c",8,true],["9aa91b228b",0,false],["4a57fc0ec8",0,false],["6210fabf85",0,false],["2c0017e995",0,false],["333fceeb6f",0,false],["c206978406",0,false],["09256c6020",0,false],["d0ee0ff97f",0,false],["fc1d0f4f4a",0,false],["adc460d1fd",0,false],["9c025bdfb8",0,false],["dca1b7ed1b",0,false],["e1d86f0482",0,false],["a337270246",0,false],["90d1675094",0,false],["5c8c8aeae6",0,false],["6c2952cb33",0,false],["4b43f5f382",0,false],["971903b861",0,false],["4c7d7e3b8f",0,false]],"vertigo-T":[["0958c036dc",0,false],["1a8b2ababc",0,false],["147856bcdd",0,false],["0acdbd6214",0,false],["886522e54d",0,false],["9a9a1aa194",0,false],["c1bca3e238",0,false],["c3b492ca3d",0,false],["77f6f3210d",0,false],["1ac78eadbd",0,false],["221f680696",0,false],["17912a8428",0,false],["1eb3481558",0,false],["24addd0f9b",0,false],["f204d09a55",0,false],["54aaa12f11",0,false],["91e41a9035",0,false],["0bbb83e9a9",0,false],["5ea8c363a8",0,false],["517db8ceb7",0,false],["51ef402a4e",0,false],["abcff32551",0,false],["f98d158024",0,false],["363ee3388b",0,false],["bb0046f29b",0,false],["b095a5c970",0,false],["64e6793a88",0,false],["4a762693f1",0,false],["3f8f4be569",0,false],["0cd2c92bab",0,false],["2aa747b0f2",0,false],["5bb30f3760",0,false],["0ff2c93ebf",0,false],["ad16062df6",0,false],["fd21181f96",0,false],["d5b1643c5f",0,false],["37d2a47f4b",0,false],["05c5fdfb14",0,false],["4f6c780c2d",0,false],["f65883fce6",0,false],["ec3c3643ce",0,false],["3324b7c3ea",0,false],["e3f7e15257",0,false],["04f8514d37",0,false],["62f644e599",0,false],["47bfd1a373",0,false],["d967d40e4c",0,false],["61cc5d3299",0,false],["6ea8f9aa11",0,false],["6f3363cb7f",0,false],["bf90639da2",0,false],["0d275d431f",0,false],["c0aade49cf",0,false],["0934361e4a",0,false],["a80fc4c12d",0,false],["c67cbe8117",0,false],["07727c8232",0,false],["a5cc9dec34",0,false]],"vertigo-CT":[["bcf84427ca",0,false],["4b8cccad26",0,false],["c4530b2d2a",0,false],["103a90fc99",0,false],["cef09bc8e2",0,false],["7abf929778",0,false],["2bfc1da43a",0,false],["33ce1a0485",0,false],["25163ef766",0,false],["d0d615d6da",0,false],["b1fbb9de4f",0,false],["9bacfffe08",0,false],["2ec3a162db",0,false],["af2bf0ef33",0,false],["c46a7f0de0",0,false],["8b06b8785c",0,false],["e272e4209f",0,false],["6022d33c8c",0,false],["b1ca071516",0,false],["da2342b89d",0,false],["5dea706fb6",0,false],["9478d8e9c2",0,false],["b66709222b",0,false],["924df2ca34",0,false],["e79acbdd32",0,false],["3a4399655d",0,false],["8bdcbc044e",0,false],["c6712bc70d",0,false],["43e28276c7",0,false],["1890477336",0,false],["533cd26db4",0,false],["b7f7055605",0,false],["2a5fea0d4d",0,false],["c1e084556f",0,false],["60169e599a",0,false],["f629e85a5e",0,false],["08d9c96229",0,false],["fc2b668ac3",0,false],["c73e934225",0,false],["034d79ee7c",0,false],["e967389fda",0,false],["22b9e2e94e",0,false],["097941ffcb",0,false],["28f4084e45",0,false],["5309aee4b6",0,false],["8ddab9129e",0,false],["ff2e65987b",0,false],["b4b5a86f21",0,false],["ae94157f1a",0,false],["77bf504fe3",0,false],["53ddaf315a",0,false],["1b3303ff1d",0,false],["91e8e7c8e2",0,false],["0ae3e8ec68",0,false],["72db047f1a",0,false]]};

function returnToMap(){
 const dest=new URL('./',document.baseURI);
 const team=teamMap[selected.map+'-'+selected.team]||[];
 const slot=selected.rows[focus<0?0:focus];
 if(selected.kind==='steps'||slot?.pair){
  const first=(slot?.pair?.firstId||sheets.flatMap(s=>s.rows).find(r=>r.pair?.key===selected.key)?.pair.firstId);
  if(first){location.assign('spawns#'+first);return}
 }
 let last;
 try{last=JSON.parse(localStorage.getItem('throwline.session')).id}catch{}
 const candidates=team.filter(([id])=>selected.rows.some(r=>r.id===id));
 const prev=candidates.find(([id])=>id===last);
 const item=(selected.kind==='steps' && team.find(([,s,,first])=>first&&s===slot.s))
   || (focus>=0&&team.find(([id])=>id===slot.id)) || prev || candidates[0]
   || (slot?.s&&team.find(([,s,instant])=>instant&&s===slot.s))
   || team.find(([id])=>id===last) || team.find(([,s,instant])=>instant&&s) || team[0];
 if(item)dest.hash=item[0];
 location.assign(dest);
}
$('#backViewer').addEventListener('click',returnToMap);
addEventListener('keydown',e=>{if(e.target.tagName!=='SELECT'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&e.key.toLowerCase()==='q'&&!e.repeat){e.preventDefault();returnToMap()}});

function jumpToPicker(){
 const row=selected.rows[focus>=0?focus:0];
 location.assign('mini#'+[selected.map,selected.team,row.s||0,selected.kind==='steps'?selected.rows[1].id:row.id||''].join('/'));
}
$('#swap').onclick=jumpToPicker;
addEventListener('keydown',e=>{if(e.target.tagName!=='SELECT'&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&!e.repeat&&e.key.toLowerCase()==='b'){e.preventDefault();jumpToPicker()}});
