import * as T from './vendor/three.module.js';
// A cached unsigned shore-distance field drives eddies/foam. It is NOT bathymetry:
// optical water depth comes from the actual camera depth texture when available.
export function createUrbanWaterField(buildings,docks,uniforms){
 const size=96,span=192,bytes=new Uint8Array(size*size*4),texture=new T.DataTexture(bytes,size,size,T.RGBAFormat);
 texture.minFilter=texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;texture.needsUpdate=true;
 uniforms.urbanShore={value:texture};uniforms.shoreBounds={value:new T.Vector3(0,0,0)};
 let originX=Infinity,originZ=Infinity,pending=null;
 function* rebuild(x,z){
  const segments=[];
  for(const b of [...buildings,...docks]){
   if(Math.hypot(b.x-x-span/2,b.z-z-span/2)>span+Math.max(b.w??0,b.d??0))continue;
   const p=b.p??[[b.x-b.w/2,b.z-b.d/2],[b.x+b.w/2,b.z-b.d/2],[b.x+b.w/2,b.z+b.d/2],[b.x-b.w/2,b.z+b.d/2]];
   if(!p.every(v=>v.every(Number.isFinite)))continue;
   for(let i=0;i<p.length;i++){const a=p[i],c=p[(i+1)%p.length];segments.push([a[0],a[1],c[0]-a[0],c[1]-a[1]]);}
  }
  const data=new Uint8Array(bytes.length);
  for(let row=0;row<size;row++){
   for(let col=0;col<size;col++){
    const px=x+(col+.5)*span/size,pz=z+(row+.5)*span/size;let best=12,nx=0,nz=0;
    for(const [ax,az,dx,dz]of segments){const t=Math.max(0,Math.min(1,((px-ax)*dx+(pz-az)*dz)/(dx*dx+dz*dz||1))),vx=px-ax-t*dx,vz=pz-az-t*dz,d=Math.hypot(vx,vz);if(d<best){best=d;nx=vx/Math.max(d,.001);nz=vz/Math.max(d,.001);}}
    const i=(row*size+col)*4;data[i]=Math.round(best/12*255);data[i+1]=Math.round((nx*.5+.5)*255);data[i+2]=Math.round((nz*.5+.5)*255);data[i+3]=255;if(col%8===7)yield;
   }
   yield;
  }
  bytes.set(data);texture.needsUpdate=true;uniforms.shoreBounds.value.set(x,z,span);originX=x;originZ=z;
 }
 return {update(pos){
  if(!pending&&Math.hypot(pos.x-originX-span/2,pos.z-originZ-span/2)>48)pending=rebuild(Math.floor(pos.x/32)*32-span/2,Math.floor(pos.z/32)*32-span/2);
  const until=performance.now()+1;
  while(pending&&performance.now()<until)if(pending.next().done)pending=null;
 },dispose(){texture.dispose();pending=null;}};
}
