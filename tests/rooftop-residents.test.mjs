import assert from 'node:assert/strict';
import fs from 'node:fs';import zlib from 'node:zlib';
import {planFireResidents,createBumpVoice} from '../dist/rooftop-residents.js';
const fire={kind:'can',x:0,z:0,roof:20,id:1,radius:.4};
assert.equal(planFireResidents([fire],{floor:()=>20,blocked:()=>false}).length,1);
assert.equal(planFireResidents([fire],{floor:()=>null,blocked:()=>false}).length,0);
assert.equal(planFireResidents([fire],{floor:()=>20,blocked:()=>true}).length,0);
let plays=0;const audio={paused:true,currentTime:0,play(){plays++;this.paused=false;return Promise.resolve();},pause(){this.paused=true;}};
const trigger=createBumpVoice(audio);trigger.update(.1,[1],true);assert.equal(plays,1);audio.paused=true;trigger.update(25,[1],true);assert.equal(plays,1);trigger.update(.1,[],true);trigger.update(.1,[1],true);assert.equal(plays,2);trigger.update(.1,[1],false);assert(audio.paused);
const base=new URL('../dist/assets/rooftop-homeless/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',base))),data=zlib.gunzipSync(Buffer.concat(manifest.chunks.map(n=>fs.readFileSync(new URL(n,base)))));assert.equal(data.length,manifest.decodedBytes);const doc=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)));assert(doc.animations.some(a=>/standing idle while heating/i.test(a.name)));assert(fs.statSync(new URL('voice.mp3',base)).size>1000);
console.log('PASS supplied animation/asset integrity, safe placement, bump trigger, repeat suppression, cooldown and mute');

import * as T from '../dist/vendor/three.module.js';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';
import {createRooftopResidents} from '../dist/rooftop-residents.js';
// Decode the shipped rig and clips without browser image APIs.
globalThis.Audio=class{paused=true;pause(){this.paused=true;}play(){this.paused=false;return Promise.resolve();}};
const bin=data.subarray(28+data.readUInt32LE(12));
doc.buffers[0].uri='data:application/octet-stream;base64,'+bin.toString('base64');
delete doc.images;delete doc.textures;delete doc.materials;
for(const mesh of doc.meshes)for(const part of mesh.primitives)delete part.material;
globalThis.ProgressEvent??=class{constructor(type,init){Object.assign(this,init);}};
const residents=await createRooftopResidents(new T.Scene(),[fire],{floor:()=>20,blocked:()=>false},()=>new GLTFLoader().parseAsync(JSON.stringify(doc),''));
const target=residents.placements[0].p,origin=target.clone().add(new T.Vector3(0,1.34,8)),direction=new T.Vector3(0,0,-1);
const ray=new T.Ray(origin,direction);
residents.update(.4,origin,false);
assert.equal(residents.shot(ray,5),null,'closer cover blocks a shot');
for(let i=1;i<=3;i++){const hit=residents.shot(ray,10);assert(hit);assert(residents.hit(hit,direction,i));assert(!residents.hit(hit,direction,i));}
for(let i=0;i<180;i++)residents.update(1/60,origin,false);
assert.equal(residents.shot(ray,10),null);assert(!residents.blocked(origin,target,.36,1.75));
const head=residents.roots[0].getObjectByName('mixamorigHead');
assert(head.getWorldPosition(new T.Vector3()).y<target.y+.85,'body settles onto roof');
residents.update(.4,new T.Vector3(500,20,500),false);residents.update(.4,origin,false);
assert.equal(residents.shot(ray,10),null,'dead across pool reuse');
residents.reset();residents.update(.4,origin,false);assert(residents.shot(ray,10),'alive on contract restart');
console.log('PASS shipped resident rig, cover, three hits, ragdoll, corpse persistence and contract reset');
