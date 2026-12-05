import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {fishingPose,advanceFishing,fishingHullContains} from '../dist/fishing-route.js';
import {pointInBuilding} from '../dist/manhattan.js';
const raw=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url)));
const buildings=raw.map(b=>{const x=b.p.map(p=>p[0]),z=b.p.map(p=>p[1]);return {...b,x:(Math.max(...x)+Math.min(...x))/2,z:(Math.max(...z)+Math.min(...z))/2,w:Math.max(...x)-Math.min(...x),d:Math.max(...z)-Math.min(...z)};}).filter(b=>Math.hypot(b.x-735,b.z-4808)<130);
for(let i=0;i<1440;i++){
 const p=fishingPose(i*Math.PI/720);
 assert(!buildings.some(b=>pointInBuilding(b,p.x,p.z,5.9)),`route clips building at ${p.x},${p.z}`);
 assert(Math.hypot(p.x-724.079,p.z-4856.876)>12,'route must clear spawn dock');
 assert(fishingHullContains(p,p.x,p.z));assert(!fishingHullContains(p,p.x+20,p.z));
}
const end=[];
for(const fps of [30,60,120]){
 const p={phase:Math.PI/2,speed:0};fishingPose(p.phase,p);
 for(let i=0;i<fps*180;i++){const before={...p};advanceFishing(p,1/fps);assert(Math.hypot(p.x-before.x,p.z-before.z)<2.2/fps);assert(Object.values(p).every(Number.isFinite));}
 end.push(p);const frozen={...p};advanceFishing(p,0);assert.deepEqual(p,frozen);
 const before={...p};advanceFishing(p,10);assert(Math.hypot(p.x-before.x,p.z-before.z)<.23,'tab stall capped');
 for(let i=0;i<600;i++)advanceFishing(p,1/60,0);assert(p.speed<.00001,'yield to player traffic');
}
for(const p of end)assert(Math.hypot(p.x-end[0].x,p.z-end[0].z)<.01,'frame-rate independent cruising');
for(const level of ['near','far']){
 const dir=new URL(`../dist/assets/fishing-${level}/`,import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',dir)));
 const parts=manifest.chunks.map(f=>fs.readFileSync(new URL(f,dir))),packed=Buffer.concat(parts);assert.equal(packed.length,manifest.bytes);
 const data=gunzipSync(packed);assert.equal(data.length,manifest.decodedBytes);assert.equal(data.readUInt32LE(0),0x46546c67);assert.equal(data.readUInt32LE(8),data.length);
 const n=data.readUInt32LE(12),j=JSON.parse(data.subarray(20,20+n));let tris=0;
 for(const m of j.meshes)for(const p of m.primitives)tris+=j.accessors[p.indices].count/3;
 assert(tris<=(level==='near'?80000:12000));
 for(const v of j.bufferViews)assert(v.byteOffset+v.byteLength<=j.buffers[0].byteLength);
 if(level==='near'){assert.equal(j.images.length,3);assert(j.extensionsRequired.includes('EXT_texture_webp'));for(const t of j.textures)assert(t.extensions.EXT_texture_webp.source<3);}
 console.log(`${level}: ${tris} triangles, ${(packed.length/1048576).toFixed(2)} MiB`);
}
console.log('PASS 1,440 route clearance samples, smooth 30/60/120 FPS motion, pause, tab-stall cap, traffic yielding, GLB maps and budgets');

import * as T from '../dist/vendor/three.module.js';
import {createFishingBoat} from '../dist/fishing-boat.js';
import {wave} from '../dist/ocean-waves.js';
import {createCityReflectionProbe} from '../dist/city-reflection-probe.js';
const realLoad=T.TextureLoader.prototype.load;T.TextureLoader.prototype.load=()=>new T.Texture();
const scene=new T.Scene();
const boat=await createFishingBoat(scene,wave,async()=>{const group=new T.Group();group.add(new T.Mesh(new T.BoxGeometry(.59,.73,1.9),new T.MeshStandardMaterial()));return {scene:group};});
T.TextureLoader.prototype.load=realLoad;
const viewer=new T.Vector3(724,3,4857);
for(let i=0;i<600;i++){boat.update(1/60,i/60,viewer);assert(boat.mesh.position.toArray().every(Number.isFinite));assert(Math.abs(boat.mesh.rotation.x)<.3);assert(Math.abs(boat.mesh.rotation.z)<.3);}
boat.mesh.updateMatrix();const frozen=boat.mesh.matrix.clone();boat.update(0,10,viewer);boat.mesh.updateMatrix();assert(boat.mesh.matrix.equals(frozen),'pause freezes buoyancy and cruising');
boat.update(1/60,10, new T.Vector3(0,0,0));assert(!boat.mesh.visible);boat.update(1/60,10.1,viewer);assert(boat.mesh.visible);
let target=null,captures=0;const renderer={xr:{enabled:true},toneMapping:T.ACESFilmicToneMapping,localClippingEnabled:false,getRenderTarget:()=>target,setRenderTarget:v=>target=v,getClearAlpha:()=>0,setClearAlpha(){},render(s,c){const r=s.getObjectByName('fishing-boat-reflection');assert(r.visible);assert(r.matrix.equals(boat.mesh.matrixWorld));let reflected,source; r.traverse(o=>{if(o.isMesh)reflected=o;});boat.reflectionModel.traverse(o=>{if(o.isMesh)source=o;});assert(reflected.material.map===source.material.map);assert(reflected.material.clippingPlanes.length===1);captures++;}};
const probe=createCityReflectionProbe(renderer,[],{uniforms:{cityReady:{value:0},texMatrix:{value:new T.Matrix4()},reflection:{value:null}}});probe.setFishing(boat);
const camera=new T.PerspectiveCamera(55,1.8,.1,1000);camera.position.copy(viewer);camera.lookAt(boat.mesh.position);
for(const quality of ['high','low']){probe.setQuality(quality);probe.update(viewer,11,true,camera);}
assert.equal(captures,2);assert.equal(target,null);assert.equal(renderer.xr.enabled,true);
console.log('PASS wave-driven hull, pause/resume, distance culling, textured reflection in high/low modes and renderer restoration');
