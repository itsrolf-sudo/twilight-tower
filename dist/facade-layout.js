import {neighborhoodArchitecture} from './neighborhood-architecture.js';
// One architectural grid drives shading and physical trim on each exposed wall.
export function cleanRing(points){
 let p=points.filter((v,i)=>!i||Math.hypot(v[0]-points[i-1][0],v[1]-points[i-1][1])>.08);
 if(p.length>3&&Math.hypot(p[0][0]-p.at(-1)[0],p[0][1]-p.at(-1)[1])<.08)p.pop();
 let changed=true;while(changed&&p.length>3){changed=false;p=p.filter((b,i)=>{const a=p[(i+p.length-1)%p.length],c=p[(i+1)%p.length],ab=Math.hypot(b[0]-a[0],b[1]-a[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]);const cross=Math.abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]));if(ab<.1||bc<.1||cross/(ab+bc)<.09){changed=true;return false}return true});}
 const area=p.reduce((v,a,i)=>{const b=p[(i+1)%p.length];return v+a[0]*b[1]-b[0]*a[1]},0);if(area<0)p.reverse();return p;
}
export function architecture(b){
 return b.architectureProfile||neighborhoodArchitecture(b,b.neighborhood||'');
}
export function facadeEdges(b){const spec=architecture(b);return b.p.map((a,i)=>{const c=b.p[(i+1)%b.p.length],dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz),bays=Math.max(1,Math.floor(length/spec.bay));return {a,c,dx,dz,length,nx:dz/length,nz:-dx/length,rotation:-Math.atan2(dz,dx),bays,pitch:length/bays,...spec}})}
export function windowRows(b,e){const rows=[];for(let y=-4+e.floor*.5;y+e.floor*.36<b.h-4-.5;y+=e.floor)if(y>.5&&y-e.floor*.36>=(b.bottom??-4))rows.push(y);return rows;}
