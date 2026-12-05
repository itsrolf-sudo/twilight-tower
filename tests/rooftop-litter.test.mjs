import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {planRoofLitter,createRooftopLitter,rooftopLitterGeometry} from '../dist/rooftop-litter.js';
import {pointInBuilding} from '../dist/manhattan.js';
const building={x:0,z:0,w:40,d:40,h:24,p:[[-20,-20],[20,-20],[20,20],[-20,20]]};
const occupied=(x,z)=>x>5&&z>5,floor=()=>20;
const items=planRoofLitter(building,pointInBuilding,occupied,floor);
assert(items.length>0);assert.deepEqual(items,planRoofLitter(building,pointInBuilding,occupied,floor));
for(const p of items){assert(!occupied(p.x,p.z));assert.equal(p.y,20.008);assert(Math.abs(p.x)>1.5&&Math.abs(p.z)>1.5);}
assert.equal(planRoofLitter(building,pointInBuilding,()=>true,floor).length,0);
assert.equal(planRoofLitter(building,pointInBuilding,()=>false,()=>null).length,0);
const geometry=rooftopLitterGeometry();for(const g of geometry){assert(g.attributes.normal);assert([...g.attributes.position.array].every(Number.isFinite));assert(g.attributes.position.count<500);}
const system=createRooftopLitter(new T.Scene(),()=>[building],pointInBuilding,occupied,floor);
const pos=new T.Vector3(0,22,0);system.update(0,pos,'default');
assert(system.meshes.some(m=>m.count>0));
const version=system.meshes[0].instanceMatrix.version;
system.update(.1,pos,'default');assert.equal(system.meshes[0].instanceMatrix.version,version,'no repeated per-frame instance uploads');
system.update(1,new T.Vector3(500,22,500),'default');assert(system.meshes.every(m=>!m.visible));
console.log('PASS deterministic placement, existing prop clearance, supported roofs, geometry limits and distant culling');

const budgets=[432,240,360,240,390];
geometry.forEach((g,k)=>{
 assert(g.attributes.position.count<=budgets[k], 'denser patches must fit the old triangle budget');
 const p=g.attributes.position;
 for(let i=0;i<p.count;i++){assert(Math.hypot(p.getX(i),p.getZ(i))*1.25<.65,'patch remains inside placement clearance');assert(p.getY(i)*1.25<.7,'patch remains inside checked vertical clearance');}
});
assert.equal(system.meshes.length,5,'two shared carton variations alongside stone, paper and vegetation');
console.log('PASS denser patch geometry fits prior rendering and placement budgets');

// Dense dock supplies must never exceed the shared paper buffer or quality cap.
for(const [mode,cap] of [['low',64],['default',128],['max',192]]){
 const pages=Array.from({length:260},(_,i)=>({x:i*.01,y:20,z:0,yaw:i,scale:1,clear:()=>true}));
 const dense=createRooftopLitter(new T.Scene(),()=>[],pointInBuilding,()=>false,floor,pages);
 dense.update(0,pos,mode);
 assert.equal(dense.meshes[1].count,cap);
 dense.update(.016,pos,mode);
 assert([...dense.meshes[1].instanceMatrix.array].every(Number.isFinite));
}
console.log('PASS dense windblown paper stays within every quality budget');
