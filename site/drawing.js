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

const guides={"bfee767fde":1,"ae82b2ee10":1,"7f16d6e943":1,"72e9537684":1,"038c8d73c5":1,"3910c5cf21":1,"662c9ad3d1":1,"74a76980a5":1,"3018c910eb":1,"4b79867c66":1,"80344d4585":1,"be214275be":1,"2fadde1cff":1,"6c6ed4ebe7":1,"a224829585":1,"1e9430fafa":1,"db6ac3a684":1,"0478822ddd":1,"5b378f7da9":1,"314b8f6062":1,"133ddf8ca9":1,"6600eeecf5":1,"6943bc36eb":1,"e57fa3cb82":1,"9c9e84c2e5":1,"9f69e18b2a":1,"e5a1405356":1,"17c04a6ee1":1,"414accec4b":1,"7d00a1722d":1,"395a5b6c3b":1,"3905040cb9":1,"b4efadf094":1,"8a80a9cae6":1,"09b0f7abf2":1,"a822151e84":1,"a72ef09bbd":1,"4b7d7a307f":1,"73fbf882f5":1,"def037ef29":1,"0f45dea744":1,"fd18c88bb7":1,"50a7bfb62e":1,"68b0fb4cd5":1,"ea7111f350":1,"f7954fe21e":1,"a765380a41":1,"9691e0c146":1,"ea27a5f6a4":1,"9ea517758b":1,"81a263432f":1,"92a3d816e7":1,"2e65c3d8cc":1,"9f4ee3d46a":1,"43571cae5f":1,"7af3ba9e58":1,"1a929d8d01":1,"6289591437":1,"711c922c0a":1,"779a6ab518":1,"e7663d45fd":1,"98fa1b7a8d":1,"2ecec4bc57":1,"44594059b4":1,"fdba4f8a1d":1,"971e0aa46f":1,"c04e50e2e0":1,"b8f4828fa0":1,"fe2437cced":1,"142ecb4520":1,"52a14af480":1,"7aa9404d61":1,"4ab9bdd7fb":1,"66c7faa4bb":1,"1f12002fd8":1,"aeb18226d8":1,"23c2d813f7":1,"5b4bc0e264":1,"9d8e8f1f65":1,"cf969493ef":1,"443ec9a998":1,"09a1207047":1,"5a07a2d7d8":1,"85b7f4e2d6":1,"10a0f35cde":1,"15e52f1e23":1,"7f81d44fbc":1,"6c81efc216":1,"7b9335b9f8":1,"3ff32ca9d8":1,"741255fd2a":1,"f7f2e58584":1,"dd5257ec83":1,"715b59dacf":1,"581c4dad5a":1,"e36b37c5ba":1,"b5c6a24af6":1,"bdcceda097":1,"94e8902023":1,"9eeb9e9d88":1,"a385fdfdd7":1,"bcd896cf50":1,"cdf240f704":1,"ccc885edba":1,"0f5da882bb":1,"c2b8261992":1,"4513427240":1,"e73a6fa9d6":1,"6aae20b5bc":1,"69945181d6":1,"d68d1c1f24":1,"1af9981b32":1,"8ccb957485":1,"18dc149042":1,"e32efff721":1,"1bb56d037e":1,"324cdfb32e":1,"694cc1b8c8":1,"92ff0058c5":1,"c7d981fac0":1,"cce6307916":1,"c0ab8d8752":1,"32b4cda9ad":1,"ab629da233":1,"3251dc81ee":1,"c7b57d4e6f":1,"3de54b9c63":1,"55ad3b1143":1,"c05194f1f8":1,"64d30326d2":1,"4645fc0478":1,"15cae12a8d":1,"e1ede89220":1,"db815f54c5":1,"eff62e8d6a":1,"064a0876b4":1,"c9ddb18ec1":1,"844926562f":1,"6a35f9993d":1,"8a7fa87038":1,"8acaa88ac6":1,"e944fd96a2":1,"f23e4a8922":1,"d46ad6dcfd":1,"e1a9080c8f":1,"6008db1906":1,"4559027895":1,"c124f6b7bd":1,"fe6135b7de":1,"e6cb3414a7":1,"caa6f1dcca":1,"2f6dd721b5":1,"1c81bfe258":1,"ccaa5a6b71":1,"42373e9f51":1,"449dfba0f3":1,"b941195c82":1,"bd7c3b6d2a":1,"7d795b9753":1,"4bac57f86a":1,"b2770063e1":1,"77c1e54287":1,"f614676992":1,"eae74ea1f3":1,"923edfd3e4":1,"5e0e21cd2c":1,"db23eae89d":1,"6367742c9d":1,"f7b896015a":1,"72f3fcbf88":1,"e16fda27f2":1,"c805b1e412":1,"6e82c01e66":1,"09af6c27b1":1,"401df423e5":1,"29520e6355":1,"e115517530":1,"d71170233f":1,"33ac2122de":1,"d99489150e":1,"e349d355a6":1,"ba32d14ddf":1,"2bbb6809d4":1,"4cd8de52cd":1,"6eb840b7b1":1,"e9479cfc48":1,"b1eaeb36cd":1,"5a17bc6cf8":1,"466aaeaec9":1,"76f5b2e7bc":1,"f188857976":1,"37aa6505db":1,"38e7711190":1,"adfd69f049":1,"3ba9ecf0ca":1,"14b4b4cfa5":1,"ef20b716e6":1,"0e71746fe8":1,"3213c3da64":1,"30efea2520":1,"38687165ba":1,"441fc70fb2":1,"80daad6d58":1,"51d1c11d7f":1,"3f7b47add1":1,"20623f9449":1,"c937327743":1,"8bf8c459bb":1,"a84beae6de":1,"e2a2ebc8f3":1,"feee08319f":1,"52f410a233":1,"185720d6c2":1,"fc6c47ace3":1,"9223df7bb8":1,"ddb059cbcc":1,"dc4bfbe709":1,"44b51b804d":1,"61374e4c62":1,"87ba96c917":1,"cbe2019f06":1,"c6bb34655d":1,"0dcb46784b":1,"ebcafc5c3c":1,"7ebd3c3454":1,"c7fe8b0c18":1,"d490ab118c":1,"aacbe18476":1,"048214d987":1,"ebe5a5553d":1,"7e25fbec35":1,"5a9b48e685":1,"d81c1afe3b":1,"23f03c3a02":1,"28994e4686":1,"1a30a063b9":1,"03728af0eb":1,"90cc472676":1,"1590b5cd4d":1,"0084d528b4":1,"bf6e478948":1,"44058546a7":1,"f2309a9f5d":1,"fffdf74db7":1,"5f30211a59":1,"0e275769fe":1,"e981feefb6":1,"d35851a558":1,"6d3163efda":1,"f0fd2a97eb":1,"577e54ae65":1,"a20c9b71b8":1,"bc7171c02c":1,"f3b91aacc7":1,"304cbff5e6":1,"6e32c4d4ae":1,"f2a533cc0d":1,"de16dd8b25":1,"5d095aba60":1,"efd91893e8":1,"daa19e75cf":1,"e58073f540":1,"9434dec40f":1,"08c0a3d593":1,"b3e93aba8f":1,"bae2825887":1,"d87018cbce":1,"5973fbe243":1,"c4c5cad8a7":1,"358ba435b9":1,"ac254682bc":1,"03ae93f026":1,"544d0a6c0a":1,"615162fc2d":1,"13ab1ea3ce":1,"58ec273b84":1,"23a312894f":1,"e55b4707f3":1,"94197f2395":1,"04783346d3":1,"229c5eb8ca":1,"9cf3db9043":1,"5090bc6b21":1,"f1e25f81e6":1,"9657d543f1":1,"5fe1467c1c":1,"ee3ff0029d":1,"33e357f373":1,"f0629591d7":1,"a2bd30b046":1,"8bc7d8e03c":1,"178c9c24b7":1,"a41a71cf96":1,"9b164cadc3":1,"16594b5037":1,"0df47b01d3":1,"5cfb5ad0b7":1,"3e27e2ff60":1,"894f970bd4":1,"8bebe36c6d":1,"e6c6424b2e":1,"d9f7cba4f7":1,"bf36658389":1,"12b70bb540":1,"7b34ebc80c":1,"22d3f46f5c":1,"4d1d94d6cb":1,"ad2ba8c142":1,"e3fc012ad6":1,"b0597a3f50":1,"13a29e3946":1,"8cc2a4968e":1,"aa851012f2":1,"e507684df7":1,"e32fe9b408":1,"ab449f05dc":1,"8379cad7f0":1,"543dcde18f":1,"bd282ad89d":1,"1797355fc8":1,"bac452d18c":1,"33d7998a66":1,"ee0a6f9c46":1,"1275ba17f5":1,"2928a3886c":1,"1a8d546700":1,"3b338ae0e7":1,"d888fe32d9":1,"cfb537820d":1,"540c9b88bf":1,"d9bca48fa7":1,"fe3472540e":1,"76efd8b1dc":1,"73f3ab35a2":1,"8eae2ff82e":1,"4e97856f85":1,"6152c5dda4":1,"35033079c5":1,"fbb9af6596":1,"1cb62a9af5":1,"edb455e1f4":1,"6537ab69e3":1,"2b2c780e4d":1,"e8bf774ca4":1,"52e6f11e54":1,"aac33c909a":1,"294db408b8":1,"740fdc4039":1,"fd6f6fa31d":1,"03c1308386":1,"dcc028feb5":1,"0b8655c738":1,"08d6b190f2":1,"a76c846e39":1,"09fbb74519":1,"108a952e62":1,"335247dae2":1,"f5f52cb8d6":1,"3a9a3d9134":1,"cef0fb6c5b":1,"44c9341479":1,"29d14ece3e":1,"b8bcfd8cfa":1,"c8ac9018e6":1,"3191ee0449":1,"342999526d":1,"bfbf47c4f1":1,"d83056d18d":1,"afa32e90ca":1,"b0ffe1b902":1,"dea0b10505":1,"147acbca96":1,"25bc90ee24":1,"942b17fd4c":1,"513ef9b2f8":1,"30a42aea9f":1,"8c5aa3f5bf":1,"56effaa3eb":1,"bbed3583f6":1,"61db0e94be":1,"54faa42113":1,"e4b96f9ae0":1,"5a097c2320":1,"274cb1c2b2":1,"ef311635fa":1,"3142ad6677":1,"c837a78dd1":1,"198a55482a":1,"c91e91037a":1,"a329ddd31b":1,"cff9b49639":1,"71eeb6e4e8":1,"9a6c93b100":1,"e9bdf61d72":1,"f183ffe8b6":1,"dc665fa3b7":1,"9512a638ee":1,"477da7e2cb":1,"cbee807d8a":1,"c08091786c":1,"7436a479a5":1,"c8462b9377":1,"52bc0095bc":1,"b771f0fb00":1,"1603448423":1,"7d90002164":1,"84a072fe25":1,"d45c2af737":1,"5b28beba25":1,"89c0c489bf":1,"8f517f359c":1,"1ae767b896":1,"7a0ed1cc32":1,"95b0d3014a":1,"4433fb3727":1,"b467fddc71":1,"f2eca0332a":1,"b09cabcf14":1,"d81eba5967":1,"0514454629":1,"efc5518a46":1,"d3def72719":1,"03cf38885b":1,"cf54a2a04f":1,"907510c428":1,"2b922b5b98":1,"28aafd2f7b":1,"5f8009c24f":1,"ae51e0a346":1,"8a4db06b14":1,"3ab3378fa1":1,"f53c60c4eb":1,"0e09122eb7":1,"30b04259ec":1,"ede6ebe899":1,"179c3db1d6":1,"d87d13cd72":1,"1fce0ccf4a":1,"80bd1d0133":1,"00aa42af85":1,"87fe596a5d":1,"a1817ce6c0":1,"7ae030d147":1,"ed497cdaea":1,"c340af8557":1,"07c8bcf8e7":1,"42e776a41b":1,"6232ae19cc":1,"1664e58d14":1,"bd6ba3bc45":1,"2939fbca79":1,"36528a5efb":1,"406614ea76":1,"f31c2589cb":1,"f31e3e636a":1,"51022abfb7":1,"af4e285c0a":1,"fd6f6fd961":1,"77be48a3b5":1,"38d6dbc08b":1,"674cc1250c":1,"e6b7ed20bc":1,"3b4152d1bb":1,"13e1285c4a":1,"8e32595d6a":1,"c0472115df":1,"2e40a31c3a":1,"9e6281a5b3":1,"e5b49842f5":1,"7e62f7f97d":1,"a144fe2673":1,"cd14607f97":1,"8e6f58ef74":1,"2216385e15":1,"e597367551":1,"39dc3dbee7":1,"a1e5b5a271":1,"dc6f721fef":1,"17a67695e7":1,"3ae031cabf":1,"bdca9f32da":1,"e6f1bebdc7":1,"662bd79e91":1,"f519e5af7e":1,"32e12047e1":1,"341c922300":1,"62e21d2867":1,"c15a774e04":1,"60abbe33ef":1,"c9c6ac9be1":1,"c2d940a56b":1,"40a846c8a2":1,"4a98fcf1d7":1,"3422dd0e2e":1,"a8280334c5":1,"e8349cfddc":1,"fab4c36c54":1,"f11bcc5b58":1,"da2d259858":1,"3067f93186":1,"89b121c57a":1,"3278b76de5":1,"0262a0af3d":1,"456083a528":1,"679cc5bbc4":1,"557e248389":1,"7d0302108b":1,"7b1aeb1045":1,"65426dbc09":1,"3a64bb216a":1,"b4b6c6d0e2":1,"ec444f08ab":1,"e9de918543":1,"2c58ee7701":1,"6918fc9939":1,"f06711d221":1,"2f7787b06a":1,"be2a95e127":1,"023b993437":1,"6d7ed4c6e3":1,"3b0df7140e":1,"8a9f816861":1,"5444d33468":1,"c77765a99d":1,"be695a0f4e":1,"0681aec1db":1,"0ea01a5de8":1,"d5e3be1dc7":1,"0dbffd9901":1,"313518d5cd":1,"b41bca4a40":1,"eef414ca57":1,"65ea9a4874":1,"79e134afdf":1,"2edd56520b":1,"7f7f502379":1,"d34e39d1b4":1,"02c7452d41":1,"6ae490d6b1":1,"baab8fb364":1,"2f384d129b":1,"3eb74223cd":1,"7c8815bcd0":1,"c63ccd9a7f":1,"868c5f9eb1":1,"15a1d7f07e":1,"0e0609d8a2":1,"f21f8dcaa2":1,"4f5e669b83":1,"664556fff8":1,"b2b908713e":1,"822b7c5d4e":1,"0085031c5a":1,"3dfdcb85eb":1,"8710451267":1,"bbc0e85b83":1,"f2f2400bce":1,"ab12179eed":1,"2cf6862dc5":1,"55a6fbe2a7":1,"78b79c446c":1,"95926cd2b8":1,"497696bb12":1,"8663b408f4":1,"5d5d66049e":1,"8e9e4e3464":1,"2fb7674bfc":1,"fa6e3f1014":1,"e1a48d88de":1,"881da416be":1,"e183284066":1,"f05371a5e5":1,"102570d5dd":1,"ee3023a796":1,"c02132ce5b":1,"2c8949033b":1,"35d23dad21":1,"aeb223562e":1,"4cd45aafaf":1,"58cdddf511":1,"1a40b006ed":1,"eea0568490":1,"88f3508ac5":1,"6783584161":1,"0e177b9db6":1,"f105f153de":1,"896187878a":1,"43e2252d89":1,"76c2c2a9c8":1,"50319d332c":1,"c822da639f":1,"53c756628d":1,"41325a73d6":1,"bb5568a69c":1,"637a2f3939":1,"6fae584847":1,"d63aa1c625":1,"7651ce4dd6":1,"81db56e4d3":1,"0fe0b8d73b":1,"c711545014":1,"ea41e4dda0":1,"66a8955975":1,"500a5c3a40":1,"e75b3104f4":1,"f15ffde953":1,"0ef1434d38":1,"5398c42511":1,"68a30064a2":1,"d14f3967f4":1,"a3c40d2edb":1,"9b3973f449":1,"da6579abdb":1,"443bb3784f":1,"46882be203":1,"0ee7b29cdc":1,"ce49ad02ba":1,"3910ff4493":1,"7b38f3c158":1,"e28db6c979":1,"astwalk2":1,"astwalk4":1,"9b45e5a292":1,"astwalk5":1,"767f963430":1,"67db076c79":1,"8c5f75bc70":1,"cbdde65198":1,"a6825368d1":1,"dfa9451450":1,"db72ce746c":1,"a7b4a40437":1,"155bc5da3c":1,"e4d170233c":1,"dd227fe348":1,"c59ef39342":1,"fce56797f8":1,"73cc7eff4c":1,"f4774d1ff6":1,"62495c6155":1,"1f42d524b5":1,"6269f237fe":1,"d65f1bc98c":1,"182b063c69":1,"80ddde542e":1,"6444c0f880":1,"5cc251ffdb":1,"aad81a9e3b":1,"6d4c046094":1,"ab4a7bc8ee":1,"b2064fc304":1,"2d76604bdd":1,"2b5d5c57d3":1,"b635b55429":1,"5ef1968eb8":1,"64e437c4d2":1,"a36c196a93":1,"245aded591":1,"5eee672f05":1,"8100005e46":1,"d46208bdec":1,"38a5e54049":1,"e19fa25c78":1,"c2aeaddd11":1,"c2c03022b6":1,"e0dc909a0f":1,"eaea3fb90d":1,"5f82e4258e":1,"d011459386":1,"05ba373829":1,"9d9c109a7a":1,"a166c00f39":1,"5830cf8356":1,"cccd82d03b":1,"065da6d634":1,"51f6dc5789":1,"9e7e9538c2":1,"fd19ae03f4":1,"7c348e8af5":1,"91c0dcb32d":1,"48a9949c9c":1,"389c90f637":1,"880140bb99":1,"d2e26e4fb8":1,"879e795724":1,"5d6689e1be":1,"3351c34348":1,"75caf59d06":1,"01ff4668bc":1,"9d05a3ca90":1,"1d2a6f1c78":1,"fba6877c00":1,"aadcdaa62c":1,"94285cb809":1,"6fc11cd71a":1,"f08b7c1dae":1,"cf0635a5df":1,"3f473421d3":1,"01b4f9f3a0":1,"d3b85f845d":1,"a06f1eea56":1,"411bc8dcf2":1,"8a41b3cc33":1,"a62bdfb4f0":1,"b9aa5339e5":1,"6eeb42e4b8":1,"0f5a63ef29":1,"97933d299e":1,"5a52cc2e9d":1,"5b55b8395d":1,"85e6f7da86":1,"8ece401732":1,"4420df4069":1,"718e24f17c":1,"907c912e3e":1,"d15e6ca650":1,"b6f856c587":1,"a489c6caad":1,"a3d194218f":1,"65ddb479c2":1,"545a2e3c4e":1,"bc31ea3ff9":1,"b0780914af":1,"99d77bc144":1,"474cc6fb05":1,"464782e369":1,"75bc491e78":1,"023eb9c8b2":1,"6da372beac":1,"43e8fe0015":1,"18fde4de5c":1,"2b6135c403":1,"ec7cfc5f43":1,"54257aa06d":1,"956a174796":1,"add7447372":1,"3d292f11ed":1,"329614da42":1,"5d94a79b3b":1,"c526772a0a":1,"480c97aecc":1,"7d5a7eab4a":1,"3f0c47706b":1,"e611be83a8":1,"090c1d8d77":1,"065b47e875":1,"a04ab7ee4f":1,"92a969308f":1,"ce1b65c070":1,"355aa85322":1,"e79720b49c":1,"c2b2f8449f":1,"54bffda4aa":1,"e4a15397f4":1,"7b2a6ff235":1,"af93540555":1,"d5c17c0e53":1,"2f48c3f6e6":1,"4fbc09df52":1,"f6f61d8efd":1,"91010a68ae":1,"5273c6de09":1,"f01415ead9":1,"9636eb6624":1,"02b14e2446":1,"69d5aecf99":1,"622975beb1":1,"ef97d18100":1,"98e8fd939d":1,"0c065ce256":1,"4e1c97295d":1,"717ede2526":1,"62ade07a72":1,"f642468b16":1,"a9f8238b82":1,"efa62875cb":1,"5e5e66a4ad":1,"82c653fd26":1,"27de3e2ece":1,"939ee034e0":1,"014c1b8cd6":1,"583b08b72a":1,"c2ad67f4fd":1,"96e55fb835":1,"dec9d5ec09":1,"207152fed7":1,"a85b9cc330":1,"1cea423928":1,"b1ee26f7f4":1,"b00a2d963a":1,"ecf9cc3fc0":1,"b26cf9dc55":1,"c85e949647":1,"cc479d0c62":1,"07d3127fe3":1,"8c6b99836c":1,"db1fcda2cd":1,"74c4bc82e9":1,"b12f0c9ec5":1,"ab9550549f":1,"b8477a9c35":1,"921b8d47c2":1,"dba4cadcb7":1,"6ff7d403f5":1,"1732c7b452":1,"2cddde2a3a":1,"44ab285a25":1,"7e4cf1e343":1,"f0cecfc845":1,"67ac5671e4":1,"8f0b8a3f22":1,"dacab4bf95":1,"7fce58821f":1,"ff77827569":1,"e024999c92":1,"f96fcb911e":1,"01207d4fc4":1,"df9f5f4156":1,"56c8e8c8f3":1,"1eceda69c2":1,"615c810a8c":1,"5595cc6a31":1,"61a8d4ac0e":1,"5522c5073f":1,"35c9cd701b":1,"be72b3c655":1,"ecaf97cf51":1,"2693d7aabe":1,"473775a7a4":1,"6ae70349cc":1,"768fcafd7e":1,"605dc9ef8a":1,"2e847a40cb":1,"5b5e08042b":1,"4ee2f1003f":1,"c63d77f186":1,"119c57a549":1,"9f7d0d4018":1,"e2cfcce593":1,"9f8dd6022c":1,"a7e8c80af3":1,"b27ef2cdae":1,"70bd0ea8c2":1,"833103b2d8":1,"6db407f730":1,"27b5a1ab05":1,"05651a46b9":1,"4b83db7498":1,"21ef898e09":1,"6052c326a5":1,"0c40b6d6f3":1,"1c53191db8":1,"ca61ec7947":1,"760075f2ed":1,"9195e86e4d":1,"7d92802a18":1,"fdc40bce79":1,"fbb0255182":1,"278888ffba":1,"e6a150d674":1,"1a2cdd1f11":1,"86f533b385":1,"e35f5e0da2":1,"95ce5a1a3b":1,"98977ba8d7":1,"44dd634783":1,"529d055b56":1,"d00c20b8dc":1,"1da1fe8f67":1,"994a76345e":1,"fb5fa45edf":1,"85a6104553":1,"0ddd93ec75":1,"4e3a510648":1,"1ba14a281f":1,"e34931ed58":1,"ad0f2eb8c5":1,"dafaee5f9d":1,"cf9f6c3453":1,"4bc02ddf53":1,"d695d1d4e7":1,"5e34423b2a":1,"063dbb641d":1,"3cf6f4145e":1,"96e9011f83":1,"900cb7b97d":1,"1695549933":1,"5a4ca0c620":1,"bdfdb74382":1,"b747f54c0d":1,"b6034a9951":1,"84524e629a":1,"eda31e1f2d":1,"2861c84062":1,"5f10bff607":1,"eedf01a92c":1,"11d21c9f37":1,"7ad6f47b2f":1,"44e77144bc":1,"6df5f80180":1,"c8ca819f35":1,"6c2ea112cd":1,"669bdb9946":1,"610ee689e9":1,"af61b7484d":1,"6e5e57d949":1,"a02278a870":1,"dea4fa4bc6":1,"8bb80fee7e":1,"95eb4a9afc":1,"114aeb1c42":1,"5fece3e228":1,"c493c40db9":1,"b6dd9f6366":1,"0980e94b66":1,"1daebe6295":1,"af647ce026":1,"23ce3457df":1,"0d16bf2d5a":1,"c3ee3167c9":1,"905d919312":1,"0007f0e308":1,"1f561888ad":1,"58ed568b82":1,"0d549b1727":1,"60aa4e4e27":1,"1bf821d30b":1,"461e7a0bf2":1,"3535fffcd5":1,"6a1a1c8751":1,"33e1feb9be":1,"168f81cb1f":1,"ed0530f165":1,"790edc57f7":1,"74961d06df":1,"9f088bd4ce":1,"67fc32eebb":1,"0981348b7f":1,"1c958c3de7":1,"a07d0fb299":1,"b8a51f85b0":1,"86fccba1cb":1,"a1abad58ec":1,"4491aafdce":1,"acdbf748c0":1,"4c34125b15":1,"2472d492d9":1,"d81ffb2210":1,"390e75d648":1,"689687a4fd":1,"475d736124":1,"ecb05c9486":1,"35eedc91a5":1,"c2da8e9203":1,"adbbdebdee":1,"4ae63b82c6":1,"93a6b79c6b":1,"861b7175c9":1,"f4d4772339":1,"a525138774":1,"ed2d5b4a8b":1,"d2af08f28f":1,"e77fb41983":1,"c0167b638a":1,"2ec05a0a72":1,"922a2cb971":1,"2ae4d03a9f":1,"d5c93918e6":1,"448d7524a0":1,"35615fd293":1,"262fe5fe74":1,"a390ab03c3":1,"0b487bb14b":1,"5c767e6812":1,"2bf045e8e8":1,"114cf22ce0":1,"d2ffc5bcb7":1,"bd3658afd9":1,"13059af5d5":1,"0745f69def":1,"12b14cdadb":1,"f106318a2c":1,"020740ca22":1,"8206d430ab":1,"4e72281c36":1,"2e835afd01":1,"c0a8d9c57d":1,"ea74134bb0":1,"3bff583f6c":1,"7878561905":1,"15685f4177":1,"a64ccacaf9":1,"9415c22eb7":1,"d6847d2a1b":1,"7db1a25801":1,"9b9237e208":1,"cc448f72d1":1,"b71428a8ef":1,"d0c98d97d3":1,"482f8cf8f3":1,"32d672ae14":1,"f342152798":1,"12c2b2c575":1,"533f38ef4b":1,"14d5dc3f11":1,"4a0d90b6a4":1,"37f7e2a2c8":1,"f6a02da91b":1,"f5a2e05b38":1,"c1a70dca96":1,"39f7de79c9":1,"b31e698a7f":1,"ccfe6249cf":1,"bd410b4221":1,"faedbc9b79":1,"70fa4f58c9":1,"4ad9aadbf4":1,"d41a17ba09":1,"fbd82034c6":1,"58bfaf48d3":1,"89d89fc37d":1,"610f2d7500":1,"6724320656":1,"396455531d":1,"b0f5e87bfd":1,"b73a091b5b":1,"3166207ba2":1,"889ac079f3":1,"bdc2942f94":1,"3370d7524b":1,"e03c34c7cd":1,"a1d09796c2":1,"d81556c7ae":1,"9aa91b228b":1,"4a57fc0ec8":1,"6210fabf85":1,"2c0017e995":1,"333fceeb6f":1,"c206978406":1,"09256c6020":1,"d0ee0ff97f":1,"fc1d0f4f4a":1,"adc460d1fd":1,"9c025bdfb8":1,"dca1b7ed1b":1,"e1d86f0482":1,"a337270246":1,"90d1675094":1,"5c8c8aeae6":1,"6c2952cb33":1,"4b43f5f382":1,"971903b861":1,"4c7d7e3b8f":1,"0958c036dc":1,"1a8b2ababc":1,"147856bcdd":1,"0acdbd6214":1,"886522e54d":1,"9a9a1aa194":1,"c1bca3e238":1,"c3b492ca3d":1,"77f6f3210d":1,"1ac78eadbd":1,"221f680696":1,"17912a8428":1,"1eb3481558":1,"24addd0f9b":1,"f204d09a55":1,"54aaa12f11":1,"91e41a9035":1,"0bbb83e9a9":1,"5ea8c363a8":1,"517db8ceb7":1,"51ef402a4e":1,"abcff32551":1,"f98d158024":1,"363ee3388b":1,"bb0046f29b":1,"b095a5c970":1,"64e6793a88":1,"4a762693f1":1,"3f8f4be569":1,"0cd2c92bab":1,"2aa747b0f2":1,"5bb30f3760":1,"0ff2c93ebf":1,"ad16062df6":1,"fd21181f96":1,"d5b1643c5f":1,"37d2a47f4b":1,"05c5fdfb14":1,"4f6c780c2d":1,"f65883fce6":1,"ec3c3643ce":1,"3324b7c3ea":1,"e3f7e15257":1,"04f8514d37":1,"62f644e599":1,"47bfd1a373":1,"d967d40e4c":1,"61cc5d3299":1,"6ea8f9aa11":1,"6f3363cb7f":1,"bf90639da2":1,"0d275d431f":1,"c0aade49cf":1,"0934361e4a":1,"a80fc4c12d":1,"c67cbe8117":1,"07727c8232":1,"a5cc9dec34":1,"bcf84427ca":1,"4b8cccad26":1,"c4530b2d2a":1,"103a90fc99":1,"cef09bc8e2":1,"7abf929778":1,"2bfc1da43a":1,"33ce1a0485":1,"25163ef766":1,"d0d615d6da":1,"b1fbb9de4f":1,"9bacfffe08":1,"2ec3a162db":1,"af2bf0ef33":1,"c46a7f0de0":1,"8b06b8785c":1,"e272e4209f":1,"6022d33c8c":1,"b1ca071516":1,"da2342b89d":1,"5dea706fb6":1,"9478d8e9c2":1,"b66709222b":1,"924df2ca34":1,"e79acbdd32":1,"3a4399655d":1,"8bdcbc044e":1,"c6712bc70d":1,"43e28276c7":1,"1890477336":1,"533cd26db4":1,"b7f7055605":1,"2a5fea0d4d":1,"c1e084556f":1,"60169e599a":1,"f629e85a5e":1,"08d9c96229":1,"fc2b668ac3":1,"c73e934225":1,"034d79ee7c":1,"e967389fda":1,"22b9e2e94e":1,"097941ffcb":1,"28f4084e45":1,"5309aee4b6":1,"8ddab9129e":1,"ff2e65987b":1,"b4b5a86f21":1,"ae94157f1a":1,"77bf504fe3":1,"53ddaf315a":1,"1b3303ff1d":1,"91e8e7c8e2":1,"0ae3e8ec68":1,"72db047f1a":1};
