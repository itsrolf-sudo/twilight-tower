import assert from 'node:assert/strict';
import fs from 'node:fs';import zlib from 'node:zlib';import * as T from '../dist/vendor/three.module.js';
import {createDockRobots} from '../dist/dock-robots.js';
const {GLTFLoader}=await import('../dist/vendor/loaders/GLTFLoader.js');const {MeshoptDecoder}=await import('../dist/vendor/meshopt_decoder.mjs');
async function fixture(name){const base=new URL('../dist/assets/'+name+'/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',base)));let bytes=Buffer.concat(manifest.chunks.map(c=>fs.readFileSync(new URL(c,base))));if(manifest.encoding==='gzip')bytes=zlib.gunzipSync(bytes);const length=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+length));delete doc.images;delete doc.textures;doc.materials=[{}];for(const m of doc.meshes)for(const p of m.primitives)p.material=0;let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const bin=bytes.subarray(20+length),header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(20+json.length+bin.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);const data=Buffer.concat([header,json,bin]);return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');}

const dock={plan:{x:0,z:0,w:18,d:12,height:1.35},blocked:()=>false};
const scene=new T.Scene(),lines=[];
const duo=await createDockRobots(scene,dock,s=>lines.push(s),base=>fixture(base.split('/').at(-1)));
const player=new T.Vector3(0,1.35,5);
assert.equal(duo.actors.length,3);
for(let i=0;i<4000;i++)duo.update(1/60,player,true,false);
assert.equal(lines.length,6);
for(const a of duo.actors)assert(a.idle.isRunning());
const starts=duo.actors.map(a=>a.root.position.clone());
duo.gunfire(player);
for(let i=0;i<600;i++){
 duo.update(1/60,player,true,false);
 for(const a of duo.actors){assert(Math.abs(a.root.position.x)<7.1);assert(Math.abs(a.root.position.z)<4.1);assert.equal(a.root.position.y,1.35);}
}
duo.actors.forEach((a,i)=>assert(a.root.position.distanceTo(starts[i])>1));
for(const a of duo.actors){
 const target=a.root.position.clone().add(new T.Vector3(0,1,0)),ray=new T.Ray(target.clone().add(new T.Vector3(0,0,2)),new T.Vector3(0,0,-1));
 assert(duo.shot(ray,5));assert.equal(duo.shot(ray,.1),null);
 duo.hit({actor:a},'one');duo.hit({actor:a},'one');assert.equal(a.hits,1);
 duo.hit({actor:a},'two');assert(!a.dead);duo.hit({actor:a},'three');assert(a.dead);
 for(let i=0;i<400;i++)duo.update(1/60,player,true,false);
 assert(a.death.paused);assert(Math.abs(a.death.time-a.death.getClip().duration)<.001);
 assert.equal(duo.shot(ray,5),null);
}
duo.reset();assert(duo.actors.every(a=>!a.dead&&a.hits===0));
console.log('PASS actual uploaded rigs, six conversation turns, running on deck, obstruction-limited hit queries, exactly three hits, unique clamped death clips and restart');

let spoken=[],cancelled=0;
globalThis.SpeechSynthesisUtterance=class{constructor(text){this.text=text;}};
globalThis.speechSynthesis={getVoices:()=>[],speak:u=>spoken.push(u),cancel:()=>cancelled++};
duo.update(4,player,true,true);assert.equal(spoken.length,1);
duo.update(20,player,true,true);assert.equal(spoken.length,1);
spoken[0].onend();duo.update(3,player,true,true);assert.equal(spoken.length,2);
duo.gunfire(player);assert.equal(cancelled,1);
spoken[1].onend();duo.update(20,player,true,true);assert.equal(spoken.length,2);
console.log('PASS one voice at a time and gunfire immediately cancels the conversation');
// Uploaded resident uses her own clips and voice, not the robot/scout audio.
let plays=0;const voice={paused:true,currentTime:0,volume:0,load(){},play(){plays++;this.paused=false;return Promise.resolve();},pause(){this.paused=true;}};
const residents=await createDockRobots(new T.Scene(),dock,()=>{},base=>fixture(base.split('/').at(-1)),url=>{assert.equal(url,'./assets/asian-old-lady/voice.mp3');return voice;});
const lady=residents.actors.find(a=>a.faceArrival);
assert(lady.idle.getClip().name==='aa23678a-263b-4e40-952d-1c9002b252e1');
assert(lady.run.getClip().name==='Running');
assert(lady.death.getClip().name==='Dying');
const bump=lady.spawn.clone().add(new T.Vector3(0,0,.65));
residents.update(.016,bump,true,true);assert.equal(lady.root.rotation.y,0,'faces south toward raft berth');
assert(residents.blocked(bump,bump,.36,1.75));residents.update(.016,bump,true,true);assert.equal(plays,1);
for(let i=0;i<120;i++){residents.blocked(bump,bump,.36,1.75);residents.update(.016,bump,true,true);}assert.equal(plays,1,'holding contact cannot overlap/repeat voice');
voice.onended();residents.update(15,bump,true,true);residents.blocked(bump,bump,.36,1.75);residents.update(.016,bump,true,true);assert.equal(plays,1,'must leave and re-enter');
residents.update(.016,bump.clone().add(new T.Vector3(0,0,4)),true,true);residents.blocked(bump,bump,.36,1.75);residents.update(.016,bump,true,true);assert.equal(plays,2);
residents.gunfire(bump);assert(voice.paused);assert(lady.flee);
residents.hit({actor:lady},'lady-1');residents.hit({actor:lady},'lady-2');assert(!lady.dead);residents.hit({actor:lady},'lady-3');assert(lady.dead);
residents.reset();assert.equal(lady.root.rotation.y,0);assert(!lady.dead);
residents.blocked(bump,bump,.36,1.75);residents.update(.016,bump,true,true,false);assert.equal(plays,2,'intro/raft dialogue suppresses bump voice');
console.log('PASS resident authored clips, arrival-facing idle, collision-triggered MP3, cooldown/re-entry, gunfire cancellation, death and reset');
