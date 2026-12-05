import {addSignMaterials,streetSigns} from './nyc-signs.js';
import * as T from './vendor/three.module.js';
import {facadeEdges} from './facade-layout.js';
let materials;
function palette(){
 if(materials)return materials;
 materials={iron:new T.MeshStandardMaterial({color:0x343b37,roughness:.65,metalness:.7}),steel:new T.MeshStandardMaterial({color:0x777e79,roughness:.48,metalness:.75}),shed:new T.MeshStandardMaterial({color:0x1e4239,roughness:.88}),wood:new T.MeshStandardMaterial({color:0x685b42,roughness:.95}),lamp:new T.MeshStandardMaterial({color:0xffe0a2,emissive:0xffbd65,emissiveIntensity:0,roughness:.3})};addSignMaterials(materials);return materials;
}
export function addStreetDetail(...args){const work=buildStreetDetail(...args);let result;do{result=work.next();}while(!result.done);return result.value;}
export function* buildStreetDetail(group,list,nearby,inside){
 const m=palette(),buckets=new Map(),colors=new Map(),dummy=new T.Object3D(),up=new T.Vector3(0,1,0),occupied=[];let seed=1;
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const put=(shape,mat,p,scale,rotation=null,tint=null)=>{dummy.position.copy(p);dummy.scale.set(...scale);dummy.quaternion.identity();if(rotation)dummy.quaternion.copy(rotation);dummy.updateMatrix();const key=shape+':'+mat;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(dummy.matrix.clone());if(!colors.has(key))colors.set(key,[]);colors.get(key).push(tint??0xffffff);};
 const rod=(mat,a,b,r1=.07,r2=r1)=>{const delta=b.clone().sub(a);put('rod',mat,a.clone().add(b).multiplyScalar(.5),[r1,delta.length(),r2],new T.Quaternion().setFromUnitVectors(up,delta.normalize()));};
 const free=(x,z,r=1)=>!nearby(x,z,r+8).some(b=>inside(b,x,z,r));
 let trees=0,lamps=0,sheds=0;
 for(const building of list){yield;seed=(Math.round(building.x*97)^Math.round(building.z*193))>>>0;let faces=0;
  for(const e of facadeEdges(building)){if(e.length<9||e.length>100||faces>=2)continue;const tx=e.dx/e.length,tz=e.dz/e.length,mx=(e.a[0]+e.c[0])/2,mz=(e.a[1]+e.c[1])/2;
   if(!free(mx+e.nx*3.7,mz+e.nz*3.7,1.5)||!free(mx+e.nx*7,mz+e.nz*7,1.5))continue;faces++;
   const local=(t,y,n)=>new T.Vector3(mx+tx*t+e.nx*n,y,mz+tz*t+e.nz*n),rotation=new T.Quaternion().setFromAxisAngle(up,e.rotation);
   // Furniture hugs the sidewalk, leaving the flooded street center open for boats.
   const lampPoint=local(-e.length*.3,0,3.1);
   if(free(lampPoint.x,lampPoint.z,.8)&&!occupied.some(p=>p.distanceTo(lampPoint)<13)){
    occupied.push(lampPoint);lamps++;streetSigns(put,rod,local,rotation,e,Math.abs(Math.round(building.x+building.z)));rod('iron',local(-e.length*.3,-4,3.1),local(-e.length*.3,7.2,3.1),.095,.12);put('rod','iron',local(-e.length*.3,-.3,3.1),[.24,2,.24]);
    // Continuous swept mast arm with a welded support, rather than two sharp elbows.
    const ltArm=-e.length*.3;let previous=local(ltArm,7.2,3.1);
    for(let j=1;j<=5;j++){const t=j/5,next=local(ltArm,7.2+.3*t+.32*Math.sin(t*Math.PI),3.1+2.2*t);rod('iron',previous,next,.064);previous=next;}
    rod('steel',local(ltArm,6.75,3.1),local(ltArm,7.55,4.05),.028);
    put('box','iron',local(-e.length*.3,7.45,5.3),[.5,.2,1.15],rotation);put('box','lamp',local(-e.length*.3,7.33,5.3),[.36,.04,.85],rotation);
    // Cobra-head housing, recessed diffuser and service fittings reuse existing batches.
    const lt=-e.length*.3;
    const modern=Math.abs(Math.round(building.x*3+building.z))%3===0;
    put(modern?'box':'ball','steel',local(lt,7.49,5.3),modern?[.52,.14,1.1]:[.56,.24,1.2],rotation);
    for(const offset of[-.16,0,.16])put('box','steel',local(lt+offset,7.61,5.2),[.025,.055,.65],rotation);
    put('box','iron',local(lt,7.355,5.3),[.44,.065,.96],rotation);
    for(const n of[5.03,5.3,5.57])put('box','lamp',local(lt,7.31,n),[.29,.025,.21],rotation);
    put('box','iron',local(lt,7.66,5.05),[.10,.09,.12],rotation);
    put('box','steel',local(lt,.9,3.22),[.13,.42,.035],rotation);
    for(const y of[.3,6.75])put('rod','steel',local(lt,y,3.1),[.125,.10,.125]);
    for(const side of[-1,1])put('ball','steel',local(lt+side*.09,.73,3.24),[.035,.035,.025],rotation);

   }
   if(rnd()<.28&&building.h>12){const width=Math.min(e.length-1,24),bays=Math.max(2,Math.floor(width/3));if(!free(mx+e.nx*1.8,mz+e.nz*1.8,.7))continue;sheds++;
    put('box','wood',local(0,2.8,1.7),[width,.2,3.2],rotation);put('box','shed',local(0,3.35,3.3),[width,1,.08],rotation);
    for(let j=0;j<=bays;j++){const t=-width/2+j*width/bays;for(const n of[.35,3.1]){rod('steel',local(t,-4,n),local(t,3,n),.055);for(const y of[.5,2.5])put('rod','steel',local(t,y,n),[.085,.13,.085]);}rod('steel',local(t,2.55,.35),local(t,2.55,3.1),.06);
     if(j<bays){const next=t+width/bays;rod('steel',local(t,.05,3.1),local(next,2.6,3.1),.035);rod('steel',local(next,.05,3.1),local(t,2.6,3.1),.035);rod('steel',local(t,1.2,3.1),local(next,1.2,3.1),.04);if(j%2===0)put('box','lamp',local(t+width/bays/2,2.65,1.65),[1.1,.06,.10],rotation);}
    }
   }
  }
 }
 for(const[key,matrices]of buckets){yield;const[shape,mat]=key.split(':'),geometry=shape==='box'?new T.BoxGeometry(1,1,1):(shape==='leaf'||shape==='panel')?new T.PlaneGeometry(1,1):shape==='ball'?new T.SphereGeometry(.5,10,8):new T.CylinderGeometry(.72,1,1,6);const mesh=new T.InstancedMesh(geometry,m[mat],matrices.length);matrices.forEach((matrix,i)=>{mesh.setMatrixAt(i,matrix);if(mat==='leaf')mesh.setColorAt(i,colors.get(key)[i] instanceof T.Color?colors.get(key)[i]:new T.Color(colors.get(key)[i]));});mesh.castShadow=mat!=='lamp';mesh.receiveShadow=true;mesh.computeBoundingSphere();mesh.name='street-'+key;group.add(mesh);}
 group.userData.streetCounts={trees,lamps,sheds};return group.userData.streetCounts;
}
