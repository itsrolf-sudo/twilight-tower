import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {buildRooftopAntenna} from '../dist/rooftop-antenna.js';
const counts=[];
for(const level of [0,1,2]){
 const parts=[],m={white:'white'},bounds=new T.Box3();
 const add=(g,mat,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz)),new T.Vector3(1,1,1)));g.computeBoundingBox();bounds.union(g.boundingBox);parts.push({g,mat});};
 const box=(mat,w,h,d,...args)=>add(new T.BoxGeometry(w,h,d),mat,...args);
 const cyl=(mat,r,h,...args)=>add(new T.CylinderGeometry(r,r,h,level===2?8:20),mat,...args);
 const ring=(mat,r,t,x,y,z,rx=Math.PI/2)=>add(new T.TorusGeometry(r,t,6,24),mat,x,y,z,rx);
 const rod=(mat,a,b,r=.035)=>{const p=new T.Vector3(...a),q=new T.Vector3(...b),delta=q.clone().sub(p),g=new T.CylinderGeometry(r,r,delta.length(),6);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize()));p.add(q).multiplyScalar(.5);add(g,mat,p.x,p.y,p.z);};
 buildRooftopAntenna({add,box,cyl,ring,rod,m,level});
 let triangles=0;for(const {g} of parts){assert([...g.attributes.position.array].every(Number.isFinite));triangles+=(g.index?.count??g.attributes.position.count)/3;g.dispose();}
 counts.push(triangles);assert(bounds.min.y>=-.001&&bounds.max.y<=5.11);assert(bounds.max.x<1.2&&bounds.max.z<1.2&&bounds.min.x>=-.86&&bounds.min.z>=-.81);
 assert(new Set(parts.map(p=>p.mat)).size<=6,'bounded merged material batches');
 assert(parts.some(p=>p.g.type==='LatheGeometry'),'shaped dish at all LODs');
}
assert(counts[0]>counts[1]&&counts[1]>counts[2]);assert(counts[0]<20000);
console.log('PASS finite antenna geometry, bounded footprint/material batches, parabolic dish and decreasing LOD triangles:',counts);
