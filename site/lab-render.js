'use strict';
// A depth-tested survey of the collision mesh. Its lights and palette are illustrative.
const Survey=(()=>{
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>{const f=1/Math.hypot(...v);return v.map(x=>x*f)};
const sub=(a,b)=>a.map((n,i)=>n-b[i]);
function cameras(e,flight,zoom,slice){
  const pitch=e.pitch*Math.PI/180,yaw=e.yaw*Math.PI/180;
  const forward=[Math.cos(yaw)*Math.cos(pitch),Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch)];
  const right=[Math.sin(yaw),-Math.cos(yaw),0];
  const eye=[e.pos[0],e.pos[1],e.pos[2]+(e.crouch?46:64)];
  const path=[e.pos,...flight.points];if(e.goal)path.push(e.goal);
  const x=path.map(p=>p[0]),y=path.map(p=>p[1]),lo=[Math.min(...x),Math.min(...y)],hi=[Math.max(...x),Math.max(...y)];
  const span=Math.max(500,hi[0]-lo[0],hi[1]-lo[1])*1.32+100;
  const center=[(hi[0]+lo[0])/2,(hi[1]+lo[1])/2,Math.max(e.pos[2],e.goal?.[2]??e.pos[2],flight.pos?.[2]??e.pos[2])+slice];
  return {
    aim:{w:1280,h:720,o:eye,f:forward,r:right,u:cross(right,forward),s:480*zoom,project:true},
    plan:{w:800,h:800,o:center,f:[0,0,-1],r:[1,0,0],u:[0,1,0],s:800/span}
  };
}
function project(cam,p){
  const q=sub(p,cam.o),depth=dot(q,cam.f);
  const s=cam.s/(cam.project?depth:1);
  return [cam.w*.5+dot(q,cam.r)*s,cam.h*.5-dot(q,cam.u)*s,depth];
}
function raster(mesh,c,shadows){
  const {w,h,o,r,u,f,s,project:perspective}=c,depth=new Float32Array(w*h).fill(Infinity);
  const face=shadows?null:new Int32Array(w*h).fill(-1);
  const near=perspective?1:.01;
  const outline=!perspective&&!shadows?new Uint8Array(w*h):null;
  // Clip faces intersecting the camera plane before projecting, including walls at the player's feet.
  const a=new Float64Array(9),b=new Float64Array(12);
  for(let i=0;i<mesh.length;i+=9){
    let inside=0;
    for(let j=0;j<9;j+=3){
      const x=mesh[i+j]-o[0],y=mesh[i+j+1]-o[1],z=mesh[i+j+2]-o[2];
      const d=x*f[0]+y*f[1]+z*f[2];
      if(d>=near)inside++;
      a[j]=(x*r[0]+y*r[1]+z*r[2])*s;
      a[j+1]=-(x*u[0]+y*u[1]+z*u[2])*s;
      a[j+2]=d;
    }
    if(!inside)continue;
    let n=0;
    if(inside===3){b.set(a);n=9}
    else for(let j=0;j<9;j+=3){
      const k=(j+3)%9,da=a[j+2],db=a[k+2];
      if(da>=near){b[n++]=a[j];b[n++]=a[j+1];b[n++]=da}
      if((da<near)!==(db<near)){
        const t=(near-da)/(db-da);
        b[n++]=a[j]+(a[k]-a[j])*t;b[n++]=a[j+1]+(a[k+1]-a[j+1])*t;b[n++]=near;
      }
    }
    if(outline&&inside<3){
      // Draw the wall cut even when the visible face is exactly vertical.
      let start=-1;
      for(let j=0;j<n;j+=3)if(b[j+2]===near){
        if(start<0){start=j;continue}
        const x=b[start]+w*.5,y=b[start+1]+h*.5,dx=b[j]-b[start],dy=b[j+1]-b[start+1];
        const steps=Math.min(w*3,Math.max(1,Math.ceil(Math.abs(dx)+Math.abs(dy))));
        for(let l=0;l<=steps;l++){
          const xx=Math.floor(x+l*dx/steps),yy=Math.floor(y+l*dy/steps);
          if(xx>=0&&xx<w-1&&yy>=0&&yy<h-1){
            const ix=yy*w+xx;
            outline[ix]=outline[ix+1]=outline[ix+w]=outline[ix+w+1]=1;
          }
        }
      }
    }
    for(let j=0;j<n;j+=3){
      if(perspective){b[j+2]=1/b[j+2];b[j]*=b[j+2];b[j+1]*=b[j+2]}
      b[j]+=w*.5-.5;b[j+1]+=h*.5-.5;
    }
    for(let j=3;j+5<n;j+=3){
      const x=b[0],y=b[1],x1=b[j],y1=b[j+1],x2=b[j+3],y2=b[j+4];
      const l=Math.max(0,Math.ceil(Math.min(x,x1,x2))),right=Math.min(w-1,Math.floor(Math.max(x,x1,x2)));
      const top=Math.max(0,Math.ceil(Math.min(y,y1,y2))),bot=Math.min(h-1,Math.floor(Math.max(y,y1,y2)));
      if(l>right||top>bot)continue;
      const ax=x1-x,bx=x2-x,ay=y1-y,by=y2-y,det=ax*by-bx*ay;
      if(Math.abs(det)<1e-8)continue;
      const da=by/det,db=-ay/det,az=b[j+2]-b[2],bz=b[j+5]-b[2];
      for(let py=top;py<=bot;py++){
        let ca=(l-x)*da-(py-y)*bx/det,cb=(l-x)*db+(py-y)*ax/det;
        for(let px=l,ix=py*w+l;px<=right;px++,ix++,ca+=da,cb+=db){
          if(ca<-.00001||cb<-.00001||ca+cb>1.00001)continue;
          const z=b[2]+ca*az+cb*bz,d=perspective?1/z:z;
          if(d<depth[ix]){depth[ix]=d;if(face)face[ix]=i}
        }
      }
    }
  }
  return {depth,face,outline};
}
const sun=unit([.43,-.62,1]),lightRight=unit([-sun[1],sun[0],0]);
function shade(mesh,cam){
  const {w,h,r,u,f,s,o,project:aim}=cam;
  const pixels=new Uint8ClampedArray(w*h*4);
  const {depth,face,outline}=raster(mesh,cam,false);
  const shadow={w:1536,h:1536,r:lightRight,u:cross(sun,lightRight),f:sun.map(v=>-v),s:.62,
    o:o.map((v,i)=>v+sun[i]*6000+f[i]*550)};
  const light=aim?raster(mesh,shadow,true).depth:null;
  let previous=-2,lit=0,base=0,tone=0,slopeX=0,slopeY=0,normalX=0,normalY=0,normalZ=0;
  const sample=[[1,0],[-1,0],[0,1],[0,-1],[.71,.71],[-.71,.71],[.71,-.71],[-.71,-.71]];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const idx=x+y*w,i=face[idx],k=idx*4,d=depth[idx];
    pixels[k+3]=255;
    if(outline?.[idx]){pixels[k]=143;pixels[k+1]=162;pixels[k+2]=179;continue}
    const dx=(x+.5-w/2)/s,dy=(h/2-y-.5)/s;
    if(i===-1){
      if(aim){
        const sky=Math.max(0,(f[2]+dy*u[2])/Math.hypot(1,dx,dy));
        pixels[k]=197-111*sky;pixels[k+1]=219-61*sky;pixels[k+2]=231-23*sky;
      }else{pixels[k]=17;pixels[k+1]=23;pixels[k+2]=29}
      continue;
    }
    if(previous!==i){
      previous=i;
      const p=[mesh[i],mesh[i+1],mesh[i+2]];
      const n=unit(cross(sub(mesh.subarray(i+3,i+6),p),sub(mesh.subarray(i+6,i+9),p)));
      const sign=dot(n,aim?sub(o,p):[0,0,1])>=0?1:-1;
      lit=Math.max(0,sign*dot(sun,n));
      normalX=sign*dot(n,r);normalY=sign*dot(n,u);normalZ=sign*dot(n,f);
      if(aim&&lit>0){
        slopeX=sign*dot(n,shadow.r)/(lit*shadow.s);
        slopeY=-sign*dot(n,shadow.u)/(lit*shadow.s);
      }
      base=aim?105+27*sign*n[2]+11*sign*n[1]:77+sign*n[2]*40+25*lit;
      tone=(mesh.materials?.[i/9]||0)%7;
    }
    let shadowFactor=1;
    if(aim&&lit>0){
      const X=o[0]+d*(f[0]+r[0]*dx+u[0]*dy)-shadow.o[0],Y=o[1]+d*(f[1]+r[1]*dx+u[1]*dy)-shadow.o[1];
      const Z=o[2]+d*(f[2]+u[2]*dy)-shadow.o[2];
      const tx=768+shadow.s*(X*shadow.r[0]+Y*shadow.r[1]);
      const ty=768-shadow.s*(X*shadow.u[0]+Y*shadow.u[1]+Z*shadow.u[2]);
      // Subpixel tent filtering keeps a moving shadow edge continuous across texel boundaries.
      const sx=Math.floor(tx-.5),sy=Math.floor(ty-.5),fx=tx-.5-sx,fy=ty-.5-sy;
      const sz=X*shadow.f[0]+Y*shadow.f[1]+Z*shadow.f[2]-.65-fx*slopeX-fy*slopeY;
      if(sx>0&&sy>0&&sx<1534&&sy<1534){
        let pass=0;
        for(let j=-1;j<=2;j++){
          const weight=2-Math.abs(j-fy);
          for(let l=-1;l<=2;l++){
            if(light[(sy+j)*1536+sx+l]>=sz+l*slopeX+j*slopeY)pass+=weight*(2-Math.abs(l-fx));
          }
        }
        shadowFactor=pass/16;
      }
    }
    let occ=0;
    const scale=aim?Math.min(24,Math.max(3,18*s/d)):9;
    for(let a=0;a<8;a++){
      const radius=scale*(a<4?.48:1),xx=x+Math.round(sample[a][0]*radius),yy=y+Math.round(sample[a][1]*radius);
      if(xx<0||xx>=w||yy<0||yy>=h)continue;
      const other=depth[yy*w+xx],delta=d-other;
      if(aim){
        // Measure the neighbour above the actual surface plane. Slanted walls do not occlude themselves.
        if(Math.abs(delta)>84)continue;
        const height=other*((xx-x)*normalX+(y-yy)*normalY)/s-delta*(normalX*dx+normalY*dy+normalZ);
        if(height>0.5)occ+=Math.min(1,(height-.5)/8)*(1-Math.abs(delta)/84);
      }else if(delta>1&&delta<84)occ+=Math.min(1,delta/9)*(1-delta/84);
    }
    if(aim){
      const direct=lit*shadowFactor,ao=1-occ*.082;
      const val=(base+direct*114-tone*3)*ao,fog=Math.min(.48,d/6100);
      pixels[k]=(val+15*direct+tone*2-5)*(1-fog)+fog*186;
      pixels[k+1]=(val+3)*(1-fog)+fog*206;
      pixels[k+2]=(val+11-direct*38-tone*2)*(1-fog)+fog*225;
    }else{
      const val=base*.75-Math.min(d*.095,64)-occ*4+tone;
      const edge=(x&&Math.abs(depth[idx-1]-d)>15)||(y&&Math.abs(depth[idx-w]-d)>15);
      const grey=Math.max(17,val)+(edge?42:0);
      pixels[k]=grey;pixels[k+1]=grey+11;pixels[k+2]=grey+19;
    }
  }
  return pixels;
}
return {cameras,project,shade};
})();
if(typeof module!=='undefined')module.exports=Survey;
