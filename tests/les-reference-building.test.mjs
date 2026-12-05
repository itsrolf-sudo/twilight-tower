import {referenceRoofAnchor} from '../dist/les-tenements.js';
import {planEnvironment} from '../dist/flooded-environment.js';
import assert from 'node:assert/strict';import fs from 'node:fs';import * as T from '../dist/vendor/three.module.js';
import {cleanRing} from '../dist/facade-layout.js';import {referenceTenement,buildReferenceTenement} from '../dist/les-reference-building.js';
import {makeSurfaces} from '../dist/traversal-surfaces.js';import {pointInBuilding} from '../dist/manhattan.js';
const rows=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url))).map(b=>{const p=cleanRing(b.p),xs=p.map(p=>p[0]),zs=p.map(p=>p[1]);return {...b,p,x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs)};}).filter(referenceTenement);
assert.equal(rows.length,2);
for(const b of rows){
 b.h=17.4;b.referenceLes=true;const anchor=referenceRoofAnchor(b,pointInBuilding);assert([-4,0,4].every(dx=>[-4,0,4].every(dz=>pointInBuilding(b,anchor.x+dx,anchor.z+dz))));
 const env=planEnvironment(new T.Scene(),[b],()=>[b],pointInBuilding,[]);assert(env.objects.some(o=>o.kind==='les-shelter'));
 const tank=env.objects.find(o=>o.kind==='tank'),hut=env.objects.find(o=>o.kind==='les-shelter');assert(tank);assert(Math.hypot(tank.x-hut.x,tank.z-hut.z)>=7);assert([-2.3,0,2.3].every(dx=>[-2.3,0,2.3].every(dz=>pointInBuilding(b,tank.x+dx,tank.z+dz))));
 const group=buildReferenceTenement(new T.Scene(),b);let triangles=0;
 assert.equal(group.children.length,12);
 assert(group.children.at(-1).isPoints);assert.equal(group.children.at(-1).material.depthWrite,false);
 const windows=group.children.find(m=>m.material.userData.windowAtlas);assert(windows);assert.equal(new Set(windows.geometry.attributes.windowVariant.array).size,4);
 for(const m of group.children){assert([...m.geometry.attributes.position.array].every(Number.isFinite));triangles+=m.geometry.attributes.position.count/3;}
 assert(triangles<55000);
 const roof=group.children.at(-2),ray=new T.Raycaster(new T.Vector3(b.x,25,b.z),new T.Vector3(0,-1,0));roof.updateMatrixWorld();const hit=ray.intersectObject(roof);assert(hit.length>0);assert(Math.abs(hit[0].point.y-13.4)<.001);
 const floor=makeSurfaces(()=>[b],pointInBuilding,[]).floor(b.x,b.z,14);assert(Math.abs(floor-13.4)<.001);
 console.log('PASS reference building',b.x,b.z,triangles,'triangles, closed roof and matching traversal support');
}
assert(fs.statSync(new URL('../dist/assets/les/reference-atlas.webp',import.meta.url)).size>100000);

assert(fs.statSync(new URL('../dist/assets/les/window-atlas.webp',import.meta.url)).size>100000);
