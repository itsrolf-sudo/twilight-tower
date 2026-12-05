import {architecture,facadeEdges} from './facade-layout.js';
const hash=(x,z,s=0)=>{const n=Math.sin(x*12.9898+z*78.233+s*37.719)*43758.5453;return n-Math.floor(n);};
export function destructionProfile(b){
 if(b.landmark||!b.p)return {level:0,seed:0};
 const seed=hash(b.x,b.z),v=hash(b.x,b.z,11);
 return {level:v<.35?1:v<.75?2:v<.95?3:4,seed};
}
function convex(p){let sign=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],c=p[(i+2)%p.length],cross=(b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);if(Math.abs(cross)<.01)continue;if(sign&&Math.sign(cross)!==sign)return false;sign=Math.sign(cross);}return !!sign;}
// Bounded facade recesses preserve every roof, roof prop, corner pier and bridge attachment.
// Their backs, reveals and slabs are real geometry, shared by rendering and collision.
export function facadeCavity(b,e){
 const p=destructionProfile(b),bottom=b.bottom??-4,top=b.h-4,spec=architecture(b);
 if(p.level<2||b.bridgeAnchor||!convex(b.p)||e.length<9||Math.min(b.w,b.d)<9||top-bottom<12)return null;
 const candidates=facadeEdges(b).filter(v=>v.length>=9).sort((a,c)=>c.length-a.length);
 const selected=candidates[Math.floor(p.seed*Math.min(2,candidates.length))];
 if(!selected||selected.a!==e.a)return null;
 const lo=Math.max(bottom+spec.floor,8),hi=top-spec.floor;
 if(hi-lo<spec.floor*1.5)return null;
 const height=Math.min(hi-lo,spec.floor*[0,0,2.5,5,10][p.level]),y0=lo+(hi-lo-height)*hash(b.x,b.z,2),y1=y0+height;
 const width=Math.min(e.length-4,e.length*[0,0,.32,.56,.78][p.level]),u0=(e.length-width)*(.35+p.seed*.3),u1=u0+width;
 // Rough masonry perimeter, not an alpha-discard opening. Continuous reveals close every edge.
 const outline=[[u0+.23,y0],[u1-.35,y0],[u1,y0+.32],[u1-.16,y0+height*.35],[u1+.12,y0+height*.7],[u1-.28,y1-.15],[u0+.32,y1],[u0-.10,y1-.4],[u0+.13,y0+height*.55],[u0-.12,y0+.5]];
 const depth=Math.min(2.6,.10*Math.min(b.w,b.d),.8+p.level*.45);
 return {level:p.level,seed:p.seed,u0,u1,y0,y1,width,height,depth,outline,floor:spec.floor};
}
export function insideCavity(c,u,y,pad=0){return !!c&&u>c.u0-.4-pad&&u<c.u1+.4+pad&&y>c.y0-.4-pad&&y<c.y1+.4+pad;}
// Shared near-field instance buckets; fragments remain anchored to slabs inside the building footprint.
export function addCavityDetails(b,e,c,put,m){
 if(!c)return;
 const at=(u,y,depth,w,h,d,mat=m.metal,roll=0)=>put(mat,e.a[0]+e.dx/e.length*u-e.nx*depth,y,e.a[1]+e.dz/e.length*u-e.nz*depth,w,h,d,e.rotation,roll);
 for(let y=Math.ceil(c.y0/c.floor)*c.floor;y<c.y1-.5;y+=c.floor){
  for(let i=0;i<4;i++){const u=c.u0+.5+(c.width-1)*(i+.3)/4;at(u,y+.15,.25+i*.09,.035,.48,.035,m.metal,(i%2?1:-1)*.22);at(u+.15,y+.15,.65,.45,.19,.38,m.stone,(i%2?1:-1)*.16);}
  at(c.u0+.4,y+1,c.depth-.2,.07,1.8,.07,m.metal,.05);
  if(c.width>6){at(c.u0+c.width*.65,y+.65,c.depth-.3,1.3,.09,.55,m.wood);at(c.u0+c.width*.65-.5,y+.32,c.depth-.3,.09,.65,.45,m.wood);}
 }
}
