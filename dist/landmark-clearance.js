// Polygon / expanded landmark-envelope intersection, including edge crossings
// and a landmark wholly contained by a large ordinary building footprint.
export function overlapsLandmark(p,b,padding=2){
 const r=[[b.minX-padding,b.minZ-padding],[b.maxX+padding,b.minZ-padding],[b.maxX+padding,b.maxZ+padding],[b.minX-padding,b.maxZ+padding]];
 // A conservative SAT test also safely excludes concave footprint candidates.
 for(const shape of [p,r])for(let i=0;i<shape.length;i++){const a=shape[i],c=shape[(i+1)%shape.length],nx=-(c[1]-a[1]),nz=c[0]-a[0];if(nx===0&&nz===0)continue;let amin=Infinity,amax=-Infinity,bmin=Infinity,bmax=-Infinity;for(const q of p){const d=q[0]*nx+q[1]*nz;amin=Math.min(amin,d);amax=Math.max(amax,d);}for(const q of r){const d=q[0]*nx+q[1]*nz;bmin=Math.min(bmin,d);bmax=Math.max(bmax,d);}if(amax<bmin||bmax<amin)return false;}
 return true;
}
