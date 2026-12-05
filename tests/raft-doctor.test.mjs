import assert from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';import * as T from '../dist/vendor/three.module.js';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';import {MeshoptDecoder} from '../dist/vendor/meshopt_decoder.mjs';
import {attachRaftDoctor} from '../dist/raft-doctor.js';import {createArrivalRaft,RAFT_DECK} from '../dist/arrival-raft.js';import {geo} from '../dist/manhattan.js';
async function fixture(name){const base=new URL('../dist/assets/'+name+'/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',base)));let bytes=Buffer.concat(manifest.chunks.map(c=>fs.readFileSync(new URL(c,base))));if(manifest.encoding==='gzip')bytes=zlib.gunzipSync(bytes);const length=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+length));delete doc.images;delete doc.textures;doc.materials=[{}];for(const m of doc.meshes)for(const p of m.primitives)p.material=0;let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const bin=bytes.subarray(20+length),header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(20+json.length+bin.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);const data=Buffer.concat([header,json,bin]);return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');}

const models=await Promise.all(['near','mid','far'].map(async level=>(await fixture('dead-doctor/'+level)).scene));
const wave=(x,z,t)=>Math.sin(x*.09+t)*.18+Math.cos(z*.07-t*.8)*.12;
const {createLibertyTender}=await import('../dist/liberty-tender.js');
const harbor=new T.Scene(),transport=createArrivalRaft(harbor,geo,wave);
const tender=createLibertyTender(harbor,geo(-74.0205,40.6978),transport.pickupBerth,wave);
const remains=attachRaftDoctor(tender,models),obstacle=tender.mesh.userData.deckObstacles.at(-1);
assert.equal(attachRaftDoctor(tender,models),remains);
assert.equal(remains.levels.length,3);
const bodyPoint=tender.mesh.localToWorld(new T.Vector3(0,tender.deckHeight,tender.doctorZ));
assert(tender.blocked(bodyPoint,.36,1.75));
models[0].updateMatrix();const restMatrix=models[0].matrix.clone();
assert.equal(remains.parent,tender.mesh);assert(!transport.mesh.getObjectByName('raft-dead-doctor'));
assert(obstacle.w<1.99&&Math.abs(obstacle.z)+obstacle.d/2<1.46);
// Check actual decoded vertices in deck coordinates while the tender is tilted.
tender.mesh.updateMatrixWorld(true);
const inverseDeck=tender.mesh.matrixWorld.clone().invert();
for(const level of remains.levels){
 const bounds=new T.Box3(),point=new T.Vector3();
 let heel=Infinity,coat=Infinity;
 level.object.traverse(part=>{
  if(!part.isMesh)return;
  const deckMatrix=new T.Matrix4().multiplyMatrices(inverseDeck,part.matrixWorld);
  const positions=part.geometry.attributes.position;
  for(let i=0;i<positions.count;i++){
   point.fromBufferAttribute(positions,i).applyMatrix4(deckMatrix);
   bounds.expandByPoint(point);
   if(point.z>.54)heel=Math.min(heel,point.y);
   if(point.z>-.55&&point.z<-.1)coat=Math.min(coat,point.y);
  }
 });
 assert(Math.abs(bounds.min.y-tender.deckHeight)<.001);
 assert(Math.max(heel,coat)<tender.deckHeight+.025,'heels and coat rest on deck');
 assert(bounds.max.y-bounds.min.y<.60&&bounds.max.z-bounds.min.z>1.85);
 assert(bounds.min.x>-.90&&bounds.max.x<.90&&bounds.max.z<.97&&bounds.min.z>-1.46);
}
const home=tender.mesh.position.clone(),passenger=new T.Vector3();transport.beginPickup(0);
for(let t=0;t<140;t+=.05){tender.update(t);transport.update(.05,t,passenger);if(transport.pickupReady)passenger.copy(transport.board());assert.equal(home.x,tender.mesh.position.x);assert.equal(home.z,tender.mesh.position.z);assert(Math.hypot(transport.x-home.x,transport.z-home.z)>6.4);}
assert(transport.arrived);assert(models[0].matrix.equals(restMatrix));
console.log('PASS moored raft, doctor deck clearance and unobstructed passenger pickup and arrival');
