import assert from 'node:assert/strict';import fs from 'node:fs';import * as T from '../dist/vendor/three.module.js';
import {cleanBuildingOverlaps} from '../dist/building-cleanup.js';
import {cleanRing} from '../dist/facade-layout.js';import {configurePaintShops,paintShopParcels,buildPaintShops} from '../dist/les-paint-shops.js';import {pointInBuilding} from '../dist/manhattan.js';import {makeSurfaces} from '../dist/traversal-surfaces.js';
const rows=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url))).map(b=>{const p=cleanRing(b.p),xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);return {...b,p,x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs)};});const selected=cleanBuildingOverlaps(rows).accepted.filter(configurePaintShops);assert.equal(selected.length,1);const b=selected[0];assert(b.x>724.079&&b.z<4856.876);assert.equal(b.h,20);
const area=p=>Math.abs(p.reduce((s,a,i)=>{const c=p[(i+1)%p.length];return s+a[0]*c[1]-c[0]*a[1]},0)/2);const parcels=paintShopParcels(b);assert.equal(parcels.length,2);assert(Math.abs(parcels.reduce((s,p)=>s+area(p.p),0)-area(b.p))<.001);assert(parcels.every(p=>area(p.p)>50));
const scene=new T.Scene(),root=buildPaintShops(scene,b);let triangles=0,draws=0;root.traverse(m=>{if(m.isMesh){draws++;assert([...m.geometry.attributes.position.array].every(Number.isFinite));triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;}});assert(draws<20);assert(triangles<60000,`Triangle budget exceeded: ${triangles}`);assert.equal(makeSurfaces(()=>[b],pointInBuilding,[]).floor(b.x,b.z,20),16);root.userData.updateLod(300);assert(root.children.filter(m=>m.userData.detail).every(m=>!m.visible));root.userData.updateLod(30);assert(root.children.every(m=>m.visible));console.log('PASS exactly one right-side replacement, two contained parcels, roof collision, finite geometry, LOD;',triangles,'triangles;',draws,'batches');

// Sign faces must fit the reserved bands without intersecting doorways or stone caps.
assert.equal(root.userData.signs.length,3);assert.deepEqual(root.userData.signs.map(s=>s.tile).sort(),[0,1,2]);
for(const sign of root.userData.signs){
 assert(sign.width/sign.height>3&&sign.width/sign.height<5);
 if(sign.tile===0){assert(sign.y-sign.height/2>10.75);assert(sign.y+sign.height/2<12.25);}
 else {assert(sign.y-sign.height/2>2.8);assert(sign.y+sign.height/2<4.45);}
}
assert(fs.statSync(new URL('../dist/assets/les/paint-shop-signs.webp',import.meta.url)).size<1024*1024);
console.log('PASS sign proportions, reserved facade bands and texture download budget');
