import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {buildSteppedTower,steppedTowerProfile} from '../dist/stepped-tower.js';
import {captureLandmarkCollision} from '../dist/traversal-surfaces.js';
for(const name of ['40 Wall Street','Woolworth Building']){
 const root=new T.Group(),b={x:0,z:0},profile=steppedTowerProfile(name);
 const lod=buildSteppedTower(root,name,()=>captureLandmarkCollision(root,b));
 assert.equal(lod.levels.length,3);
 const triangles=[];
 for(const {object} of lod.levels){
  assert(object.children.length<=7,'detail stays batched by material');let total=0;
  for(const mesh of object.children){
   assert(mesh.castShadow&&mesh.receiveShadow);
   const p=mesh.geometry.attributes.position;assert([...p.array].every(Number.isFinite));total+=p.count/3;
   const uv=mesh.geometry.attributes.uv;assert.equal(uv.count,p.count);
   assert([...uv.array].every(Number.isFinite));
  }triangles.push(total);
 }
 assert(triangles[1]<triangles[0]/4&&triangles[2]<5000,'distant tower sheds fine relief');
 const windows=lod.levels[0].object.children.find(m=>m.name.endsWith('windows'));
 const normal=windows.geometry.attributes.normal;
 for(const [x,z]of [[1,0],[-1,0],[0,1],[0,-1]])assert(Array.from({length:normal.count},(_,i)=>normal.getX(i)*x+normal.getZ(i)*z).some(v=>v>.99),'windows cover every facade');
 for(let i=0;i<3;i++){
  const [w,d,lo,hi]=profile.tiers[i],next=profile.tiers[i+1];
  const z=(d+next[1])/4,ray=new T.Raycaster(new T.Vector3(0,hi+3,z),new T.Vector3(0,-1,0));
  const hit=ray.intersectObject(b.traversalMesh)[0];assert(hit&&Math.abs(hit.point.y-(hi+.23))<.001,'setback walking surface matches visual deck');
 }
 assert(b.traversalMesh.geometry.attributes.position.count<200,'collision excludes tiny ornaments');
 const bounds=new T.Box3().setFromObject(root);assert(bounds.max.y>=profile.height&&bounds.max.y<profile.height+2);
 console.log('PASS '+name+': four-sided glazing, finite PBR geometry, roof support, crown extent and LOD budgets '+triangles.join('/'));
}
