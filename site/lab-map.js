// SPDX-License-Identifier: GPL-3.0-or-later AND MIT
// GPL covers the original Throwline reader. The upstream MIT notice follows.
/* Based on the binary KV3 and geometry layouts documented by ValveResourceFormat.
The MIT License (MIT)

Copyright (c) 2015 ValveResourceFormat Contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

*/
/* Map input for Throwline Guide Lab. Format references and notices in CREDITS.md.
   Parse only the package directory and static world physics, never load scripts. */
'use strict';
const LabMap=(()=>{
const decoder=new TextDecoder(), MB=1048576;
function check(test,reason='Unexpected or damaged map data.'){if(!test)throw Error(reason)}
const view=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
async function read(blob,start,len){
  check(start>=0&&len>0&&len<=96*MB&&start+len<=blob.size,'Map block is missing or too large.');
  return new Uint8Array(await blob.slice(start,start+len).arrayBuffer());
}
async function fromPackage(files,inspect=false){
  const names=new Map(files.map(f=>[f.name.toLowerCase(),f]));
  const roots=files.filter(f=>!/_\d{3}\.vpk$/i.test(f.name)||!names.has(f.name.toLowerCase().replace(/_\d{3}\.vpk$/,'_dir.vpk')));
  check(roots.length===1,'Select one map VPK. For split packages select its _dir file and numbered parts together.');
  async function walk(file,depth){
    const header=view(await read(file,0,28)),u=i=>header.getUint32(i,true);
    check(u(0)===0x55aa1234&&[1,2].includes(u(4)),'Expected a CS2 map VPK or Workshop _dir package.');
    const start=u(4)===2?28:12,size=u(8),data=await read(file,start,size),d=view(data);
    let at=0,inner,visited=0;
    function str(){
      const end=data.indexOf(0,at);check(end>=at&&end-at<4096);
      const s=decoder.decode(data.subarray(at,end));at=end+1;return s.toLowerCase();
    }
    function resource(index,pos,len,pre){
      let source=file;
      if(index===32767)pos+=start+size;
      else {
        const part=roots[0].name.toLowerCase().replace(/_dir\.vpk$/,'_'+String(index).padStart(3,'0')+'.vpk');
        source=names.get(part);check(!depth&&source&&source!==file,'Also select '+part+' with the directory file.');
      }
      check(pos+len<=source.size);
      return new Blob([data.subarray(at,at+pre),source.slice(pos,pos+len)]);
    }
    for(let ext;ext=str();)for(let dir;dir=str();)for(let name;name=str();){
      check(++visited<=500000);
      const pre=d.getUint16(at+4,true),index=d.getUint16(at+6,true),pos=d.getUint32(at+8,true),len=d.getUint32(at+12,true);
      check(d.getUint16(at+16,true)===65535);at+=18;
      const parts=dir.split('/');
      if(name==='world_physics'&&parts[0]==='maps'&&['vmdl_c','vphys_c'].includes(ext)){
        check(/^[a-z0-9_-]{1,96}$/.test(parts[1]||''),'Unsupported world name.');
        if(inspect)return {name:parts[1]};
        const res=resource(index,pos,len,pre);
        const info=view(await read(res,0,16)),count=info.getUint32(12,true);
        const blocks=view(await read(res,8+info.getUint32(8,true),count*12));
        for(let i=0;i<blocks.byteLength;i+=12){
          const tag=blocks.getUint32(i,false);
          if(tag===0x50485953||(tag===0x44415441&&ext==='vphys_c')){
            const loc=8+info.getUint32(8,true)+i+4+blocks.getUint32(i+4,true);
            return {name:parts[1],physics:await read(res,loc,blocks.getUint32(i+8,true))};
          }
        }
      }
      if(!depth&&ext==='vpk'&&dir==='maps'&&(!inner||len>inner.size))inner=resource(index,pos,len,pre);
      at+=pre;
    }
    if(inner)return walk(inner,1);
    throw Error('Cannot find world physics. Select the playable map VPK, including any Workshop parts.');
  }
  return walk(roots[0],0);
}
// KV3 v4/v5 stores typed values in two sets of aligned lanes and binary data separately.
function decode(bytes){
  const d=view(bytes),h=i=>d.getUint32(i,true);
  const v5=h(0)===0x4b563305;
  check((v5||h(0)===0x4b563304)&&[0,1,2].includes(h(20)),'This map uses an unsupported physics format. Use a current CS2 VPK (KV3 v4/v5, Zstandard, LZ4 or uncompressed).');
  check((v5?h(72)+h(80):h(48))+h(60)<=240*MB&&h(56)<=250000,'Physics data exceeds the local memory limit.');
  let at=v5?120:72;
  function lz(src,out,offset=0){
    let i=0;
    function length(n){
      if(n===15){let more;do{check(i<src.length);more=src[i++];n+=more}while(more===255)}
      return n;
    }
    while(i<src.length){
      const token=src[i++],copy=length(token>>4);
      check(i+copy<=src.length&&offset+copy<=out.length);
      out.set(src.subarray(i,i+copy),offset);i+=copy;offset+=copy;
      if(i===src.length)break;
      check(i+2<=src.length);const dist=src[i]+src[i+1]*256;i+=2;
      const n=length(token&15)+4;check(dist>0&&dist<=offset&&offset+n<=out.length);
      for(let j=0;j<n;j++,offset++)out[offset]=out[offset-dist];
    }
    return offset;
  }
  function unpack(raw,size){
    const len=h(20)?size:raw;
    check(at+len<=bytes.length);
    const src=bytes.subarray(at,at+=len);
    if(!h(20))return src;
    if(h(20)===1){const out=new Uint8Array(raw);check(lz(src,out)===raw);return out}
    check(src.length>=6&&src[0]===40&&src[1]===181&&src[2]===47&&src[3]===253);
    // A block can contain several Zstandard frames. Bound each frame before decoding.
    const out=new Uint8Array(raw),dv=view(src);
    let pos=0,done=0;
    while(pos<src.length){
      const base=pos;
      check(dv.getUint32(pos,true)===0xfd2fb528);
      const flags=src[pos+4],single=!!(flags&32),sz=flags>>6;
      pos+=single?5:6;
      pos+=[0,1,2,4][flags&3];
      const width=[single?1:0,2,4,8][sz];
      let length=0;
      for(let j=0;j<width;j++)length+=src[pos++]*256**j;
      if(width===2)length+=256;
      if(!width)length=raw-done;
      check(length>0&&done+length<=raw);
      let last=false;
      while(!last){
        check(pos+3<=src.length);
        const block=src[pos]+256*src[pos+1]+65536*src[pos+2];
        last=!!(block&1);pos+=3+((block&6)===2?1:block>>3);
      }
      if(flags&4)pos+=4;
      check(pos<=src.length);
      fzstd.decompress(src.subarray(base,pos),out.subarray(done,done+length));done+=length;
    }
    check(done===raw);return out;
  }
  const a=v5?unpack(h(72),h(76)):unpack(h(48)+(h(20)===2?h(60):0),h(52)),b=v5?unpack(h(80),h(84)):a.subarray(0,h(48));

  function lanes(buf,start,counts){
    const dv=view(buf),offsets=[],ends=[];
    for(const [i,n] of counts.entries()){
      const w=1<<i;
      if(n)start=Math.ceil(start/w)*w;
      offsets.push(start);start+=w*n;ends.push(start);check(start<=buf.length);
    }
    function take(i,method){
      const o=offsets[i];offsets[i]+=1<<i;check(offsets[i]<=ends[i]);return dv[method](o,true);
    }
    return {end:start,take,byte:()=>take(0,'getUint8'),word:()=>take(2,'getInt32'),skip:n=>{offsets[0]+=n;check(offsets[0]<=ends[0])}};
  }
  const aux=lanes(a,0,[h(28),h(64),h(32),h(36)]),main=!v5?aux:lanes(b,h(108)*4,[h(88),h(92),h(96),h(100)]);
  const strings=[],num=aux.word();const start=v5?0:Math.ceil(main.end/8)*8;let si=start;
  check(num>=0&&num<=100000);
  for(let i=0;i<num;i++){
    const end=a.indexOf(0,si);check(end>=si&&end<(v5?h(28):b.length));
    strings.push(decoder.decode(a.subarray(si,end)));si=end+1;
  }
  if(v5)aux.skip(si);
  let ti=v5?main.end:si,oi=0,bi=0,blob=0,nodes=0;
  const typeEnd=(v5?ti:start)+h(40),bd=view(b);
  let blobs;
  if(h(20)===1){
    blobs=new Uint8Array(h(60));
    let offset=0;
    for(let i=0;i<h(68);i+=2){
      const count=bd.getUint16(typeEnd+4*h(56)+4+i,true);
      check(at+count<=bytes.length);
      offset=lz(bytes.subarray(at,at+=count),blobs,offset);
    }
    check(offset===blobs.length);
  }else blobs=!v5&&h(20)?a.subarray(h(48)):h(56)?unpack(h(60),bytes.length-at-4):new Uint8Array();
  function type(){check(ti<typeEnd);const t=b[ti++];if(t&128)ti++;return t&63}
  function str(i){check(i>=-1&&i<num);return i===-1?'':strings[i]}
  function parse(t,l,depth){
    check(++nodes<=4000000&&depth<64);
    switch(t){
      case 1:return null;
      case 2:return !!l.byte();
      case 3:case 4:return Number(l.take(3,t===3?'getBigInt64':'getBigUint64'));
      case 5:return l.take(3,'getFloat64');
      case 6:return str(l.word());
      case 7:{
        check(bi<h(56));const n=bd.getUint32(typeEnd+4*bi++,true);
        check(blob+n<=blobs.length);return blobs.subarray(blob,blob+=n);
      }
      case 8:case 10:case 24:case 25:{
        const n=t>=24?l.byte():l.word(),sub=t===8?0:type(),arr=[];
        check(n>=0&&n<=2000000);
        for(let i=0;i<n;i++)arr.push(parse(sub||type(),t===25?aux:l,depth+1));
        return arr;
      }
      case 9:{
        check(!v5||oi<h(108));const n=v5?bd.getUint32(oi++*4,true):main.word(),obj=Object.create(null);check(n<50000);
        for(let i=0;i<n;i++){
          const sub=type(),key=str(main.word());obj[key]=parse(sub,main,depth+1);
        }
        return obj;
      }
      case 11:return l.word();
      case 12:return l.take(2,'getUint32');
      case 13:return true;case 14:return false;
      case 15:case 17:case 26:return 0;
      case 16:case 18:case 27:return 1;
      case 19:return l.take(2,'getFloat32');
      case 20:case 21:return l.take(1,t===20?'getInt16':'getUint16');
      case 22:case 23:return l.take(0,t===22?'getInt8':'getUint8');
      default:throw Error('Unsupported map property '+t);
    }
  }
  const root=parse(type(),main,0);check(ti===typeEnd&&bi===h(56)&&blob===blobs.length);return root;
}
// Expand static meshes and convex hulls once, keeping a material ID for shading.
function tris(root){
  const sources=[],tags=root.m_collisionAttributes;
  let capacity=0;
  for(const part of root.m_parts){
    const shape=part.m_rnShape;
    for(const obj of [...shape.m_meshes,...shape.m_hulls]){
      const attrs=tags[obj.m_nCollisionAttributeIndex]?.m_InteractAsStrings||[];
      if(attrs.some(s=>s.includes('sky')||s.includes('clip')&&!s.includes('grenadeclip')))continue;
      const m=obj.m_Mesh,h=obj.m_Hull;
      const count=m?m.m_Triangles.length/12:h.m_Edges.length/4;
      check(Number.isInteger(count)&&count>=0);
      capacity+=count;
      // Preserve invisible grenade blockers for trajectory checks only.
      const surface=attrs.includes('grenadeclip')?2:attrs.includes('window')?1:0;
      sources.push({m,h,mat:obj.m_nSurfacePropertyIndex||0,surface});
    }
  }
  check(capacity>0&&capacity<3200000,'Static mesh is empty or too large for this viewer.');
  const pos=new Float32Array(9*capacity),materials=new Uint16Array(capacity),surfaces=new Uint8Array(capacity);
  let k=0;
  for(const {m,h,mat,surface} of sources){
    const begin=k/9;
    const pts=m?m.m_Vertices:h.m_VertexPositions??h.m_Vertices;
    check(pts instanceof Uint8Array&&pts.length%12===0);
    const v=view(pts);
    function point(i){
      check(i>=0&&i*12+12<=pts.length&&k<pos.length);
      for(let j=0;j<3;j++){
        const a=v.getFloat32(i*12+4*j,true);check(Math.abs(a)<1e6);pos[k++]=a;
      }
    }
    if(m){
      const ids=view(m.m_Triangles);
      for(let t=0;t<ids.byteLength;t+=12){
        materials[k/9]=m.m_Materials?.[t/12]??mat;
        point(ids.getUint32(t,true));point(ids.getUint32(t+4,true));point(ids.getUint32(t+8,true));
      }
    }else{
      const edges=h.m_Edges;
      for(const first of h.m_Faces){
        let e=edges[4*first],limit=256;
        while(edges[4*e]!==first){
          check(--limit>0);materials[k/9]=mat;
          point(edges[4*first+2]);point(edges[4*e+2]);point(edges[4*edges[4*e]+2]);e=edges[4*e];
        }
      }
    }
    if(surface)surfaces.fill(surface,begin,k/9);
  }
  check(k>0);const result=pos.subarray(0,k);
  result.materials=materials.subarray(0,k/9);result.surfaces=surfaces.subarray(0,k/9);return result;
}
return {fromPackage,decode,tris};
})();
if(typeof module!=='undefined')module.exports=LabMap;
