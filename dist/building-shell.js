import {tenementWindows} from './les-tenements.js';
import * as T from './vendor/three.module.js';
import {destructionProfile,facadeCavity} from './structural-decay.js';
import {buildingMidpoint} from './city-collapse.js';
import {facadeEdges,architecture} from './facade-layout.js';
export function shell(b){
 const positions=[],normals=[],uvs=[],grid=[],colors=[],roomFloors=[],openings=[],styles=[],damage=[],profile=destructionProfile(b),edges=facadeEdges(b),bottom=b.bottom??-4,top=b.h-4,spec=architecture(b);
 const seed=Math.abs(Math.sin(b.x*12.1+b.z*7.3))*100;
 const tint=new T.Color(spec.color).lerp(new T.Color(0xffffff),spec.material===2?.38:.18).multiplyScalar(.96+.06*spec.seed);
 const vertex=(x,y,z,nx,ny,nz,u,v,fu,fv,wall,floorHeight=0)=>{damage.push(profile.level);styles.push(spec.windowCode,buildingMidpoint(b),spec.floor);roomFloors.push(floorHeight);openings.push(...spec.opening);positions.push(x,y,z);normals.push(nx,ny,nz);uvs.push(u,v);grid.push(fu,fv,wall,seed);colors.push(...(wall<0?[.42,.44,.41]:[tint.r,tint.g,tint.b]))};
 let hasCavity=false;
 for(const e of edges){const wall=e.length>=3?1:0,c=facadeCavity(b,e);
  const point=(u,y,d=0)=>new T.Vector3(e.a[0]+e.dx*u/e.length-e.nx*d,y,e.a[1]+e.dz*u/e.length-e.nz*d);
  const tri=(a,b,c,n,window=-1)=>{if(new T.Vector3().subVectors(b,a).cross(new T.Vector3().subVectors(c,a)).dot(n)<0)[b,c]=[c,b];for(const p of[a,b,c]){const u=(p.x-e.a[0])*e.dx/e.length+(p.z-e.a[1])*e.dz/e.length;vertex(p.x,p.y,p.z,n.x,n.y,n.z,u/(spec.material===2?1:3),(p.y+4)/(spec.material===2?.6:3),u/e.pitch,(p.y+4)/e.floor,window,window?e.floor:0);}};
  const quad=(a,b,c,d,n,window=-1)=>{tri(a,b,c,n,window);tri(a,c,d,n,window);};
  const outward=new T.Vector3(e.nx,0,e.nz);
  if(!c){
   const windows=spec.physicalTenement?tenementWindows(e,b):[];
   if(!windows.length){quad(point(0,bottom),point(e.length,bottom),point(e.length,top),point(0,top),outward,wall);continue;}
   const rect=(u0,y0,u1,y1,d=0)=>{if(u1-u0>.001&&y1-y0>.001)quad(point(u0,y0,d),point(u1,y0,d),point(u1,y1,d),point(u0,y1,d),outward,1);};
   // Fill complete cell bands around real inset glazing. No alpha holes and
   // no extra meshes/materials; these faces remain in the city chunk batches.
   const low=Math.min(...windows.map(w=>w.y0)),high=Math.max(...windows.map(w=>w.y1));
   rect(0,bottom,e.length,low);rect(0,high,e.length,top);
   for(const w of windows){
    const l=w.u-w.w/2,r=w.u+w.w/2,lo=w.y-w.h/2,hi=w.y+w.h/2,depth=.23;
    rect(w.u0,w.y0,l,w.y1);rect(r,w.y0,w.u1,w.y1);rect(l,w.y0,r,lo);rect(l,hi,r,w.y1);
    rect(l,lo,r,hi,depth);
    const corners=[[l,lo],[r,lo],[r,hi],[l,hi]];
    for(let j=0;j<4;j++){
     const a=point(...corners[j]),q=point(...corners[(j+1)%4]),v=point(...corners[j],depth),z=point(...corners[(j+1)%4],depth);
     const n=new T.Vector3().subVectors(q,a).cross(new T.Vector3().subVectors(v,a)).normalize();
     quad(a,q,z,v,n,-1);
    }
   }
   continue;
  }
  hasCavity=true;
  const outer=[[0,bottom],[e.length,bottom],[e.length,top],[0,top]],all=[...outer,...c.outline];
  for(const ids of T.ShapeUtils.triangulateShape(outer.map(p=>new T.Vector2(...p)),[c.outline.map(p=>new T.Vector2(...p))]))tri(...ids.map(i=>point(...all[i])),outward,wall);
  for(const ids of T.ShapeUtils.triangulateShape(c.outline.map(p=>new T.Vector2(...p)),[]))tri(...ids.map(i=>point(...c.outline[i],c.depth)),outward,-1);
  for(let i=0;i<c.outline.length;i++){const a=c.outline[i],d=c.outline[(i+1)%c.outline.length],p=point(...a),q=point(...d),r=point(...d,c.depth),v=point(...a,c.depth),n=new T.Vector3().subVectors(q,p).cross(new T.Vector3().subVectors(v,p)).normalize();quad(p,q,r,v,n);}
  // Exposed floor slabs and a retained concrete pier carry the preserved roof above.
  const box=(u,y,d,w,h,thick)=>{const g=new T.BoxGeometry(w,h,thick);g.rotateY(e.rotation);g.translate(...point(u,y,d).toArray());const a=g.index?g.toNonIndexed():g;for(let i=0;i<a.attributes.position.count;i++){const p=new T.Vector3().fromBufferAttribute(a.attributes.position,i),n=new T.Vector3().fromBufferAttribute(a.attributes.normal,i);vertex(p.x,p.y,p.z,n.x,n.y,n.z,p.x/3,p.y/3,0,0,-1);}if(a!==g)a.dispose();g.dispose();};
  for(let y=Math.ceil(c.y0/c.floor)*c.floor;y<c.y1-.5;y+=c.floor)box((c.u0+c.u1)/2,y,c.depth*.53,c.width-.55,.24,c.depth*.94);
  if(c.level>=3)box(c.u0+c.width*.52,(c.y0+c.y1)/2,c.depth*.48,.32,c.height,.38);
 }

 const ring=b.p.map(p=>new T.Vector2(...p)),tris=T.ShapeUtils.triangulateShape(ring,[]);
 for(const tri of tris)for(const i of [tri[0],tri[2],tri[1]]){const p=b.p[i];vertex(p[0],top,p[1],0,1,0,p[0]/3,p[1]/3,0,0,0)}
 const g=new T.BufferGeometry();g.setAttribute('buildingDamage',new T.Uint8BufferAttribute(damage,1));g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.setAttribute('facadeGrid',new T.Float32BufferAttribute(grid,4));g.setAttribute('facadeStyle',new T.Float32BufferAttribute(styles,3));g.setAttribute('facadeOpening',new T.Float32BufferAttribute(openings,2));g.setAttribute('roomFloor',new T.Float32BufferAttribute(roomFloors,1));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.userData.hasCavity=hasCavity;g.computeBoundingSphere();return g;
}
