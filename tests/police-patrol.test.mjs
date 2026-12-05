import assert from 'node:assert/strict';import * as T from '../dist/vendor/three.module.js';import {clearHullSegment} from '../dist/police-patrol.js';import fs from 'node:fs';import zlib from 'node:zlib';
const a=new T.Vector3(0,0,0),b=new T.Vector3(30,0,0);assert(clearHullSegment(a,b,()=>false));assert(!clearHullSegment(a,b,(x,z,r)=>Math.abs(x-15)<r));assert(!clearHullSegment(a,a,()=>true));
const base=new URL('../dist/assets/police-boat/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',base))),bytes=Buffer.concat(manifest.chunks.map(c=>fs.readFileSync(new URL(c,base))));assert.equal(bytes.length,manifest.bytes);const raw=zlib.gunzipSync(bytes);assert.equal(raw.length,manifest.decodedBytes);assert.equal(raw.readUInt32LE(0),0x46546c67);assert(manifest.bytes<5e6);const doc=JSON.parse(raw.subarray(20,20+raw.readUInt32LE(12)));assert(doc.extensionsUsed.includes('EXT_meshopt_compression'));assert.equal(doc.images.length,3);console.log('PASS hull swept clearance, compressed GLB integrity, Meshopt extension and three retained textures');
const {createPolicePatrol}=await import('../dist/police-patrol.js');
const route={start:new T.Vector3(0,0,0),end:new T.Vector3(0,0,850)},streets=[
 {id:1,p:[[30,850],[30,1060]]},{id:2,p:[[500,3650],[500,3900]]}
];
const mock=new T.Mesh(new T.BoxGeometry(3,3,10),new T.MeshStandardMaterial());
const patrol=await createPolicePatrol(new T.Scene(),streets,()=>false,()=>0,route,async()=>({scene:mock}));
const starts=patrol.roots.map(root=>root.position.clone());assert.equal(starts.length,3);
const player=new T.Vector3(0,1,0);
for(let i=0;i<3600;i++){player.z=i/3600*850;patrol.update(1/60,i/60,player);assert(Math.abs(patrol.roots[0].position.x)>30);}
assert(patrol.roots.every((r,i)=>r.position.distanceTo(starts[i])>5));patrol.reset();assert(patrol.roots.every((r,i)=>r.position.equals(starts[i])));
console.log('PASS three moving patrols, harbor clearance, live marker transforms and contract restart');
