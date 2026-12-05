import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {addStreetDetail} from '../dist/street-detail.js';
const ctx=new Proxy({}, {get:(_,key)=>key==='measureText'?()=>({width:100}):()=>{},set:()=>true});
globalThis.document={createElement:()=>({getContext:()=>ctx})};
export const fixtures=Array.from({length:24},(_,i)=>{const x=500+i*80,z=500;return{x,z,w:30,d:24,h:36,p:[[x-15,z-12],[x+15,z-12],[x+15,z+12],[x-15,z+12]]};});
export function build(make=addStreetDetail){const group=new T.Group();make(group,fixtures,()=>[],()=>false);return group;}
const group=build(),again=build();assert.equal(group.userData.streetCounts.trees,0);assert(group.userData.streetCounts.lamps>0);
assert.deepEqual(group.userData.streetCounts,again.userData.streetCounts);
for(let i=0;i<group.children.length;i++){const mesh=group.children[i];assert(mesh.isInstancedMesh);assert([...mesh.instanceMatrix.array].every(Number.isFinite));assert.deepEqual(mesh.instanceMatrix.array,again.children[i].instanceMatrix.array);assert(!mesh.isLight);}
assert(!group.children.some(m=>/leaf|bark|parking|standing|oneway/.test(m.name)));
const triangles=group.children.reduce((n,m)=>n+(m.geometry.index?.count??m.geometry.attributes.position.count)/3*m.count,0);
console.log(JSON.stringify({props:group.userData.streetCounts,batches:group.children.length,triangles,leafCards:0}));
console.log('PASS no flooded trees or street signs, deterministic remaining furniture and finite transforms');
const fs=await import('node:fs');
const streets=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/streets.json',import.meta.url)));
const {loadGeographicSigns,updateGeographicSigns,geographicSignReport}=await import('../dist/geographic-signs.js');
const signs=await import('../dist/geographic-signs.js'),originalFetch=globalThis.fetch;
globalThis.fetch=async()=>({ok:true,json:async()=>streets});
try{
 const scene=new T.Scene(),report=await loadGeographicSigns(scene);
 updateGeographicSigns(new T.Vector3(),false);
 assert.equal(report.placed,0);assert.equal(scene.children.length,0);
 assert.equal(geographicSignReport().length,streets.intersections.length);
 assert.equal(signs.streetMapSegments,streets.segments,'street network remains available to map/routes');
}finally{globalThis.fetch=originalFetch;}
console.log('PASS entire street-name dataset creates no geometry and preserves navigation segments');
