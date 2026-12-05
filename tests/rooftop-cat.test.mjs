import assert from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';import * as T from '../dist/vendor/three.module.js';
import {GLTFLoader} from '../dist/vendor/loaders/GLTFLoader.js';import {MeshoptDecoder} from '../dist/vendor/meshopt_decoder.mjs';
import {createRooftopCat,catRoute} from '../dist/rooftop-cat.js';
async function fixture(name){const base=new URL('../dist/assets/'+name+'/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',base)));let bytes=Buffer.concat(manifest.chunks.map(c=>fs.readFileSync(new URL(c,base))));if(manifest.encoding==='gzip')bytes=zlib.gunzipSync(bytes);const length=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+length));delete doc.images;delete doc.textures;doc.materials=[{}];for(const m of doc.meshes)for(const p of m.primitives)p.material=0;let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const bin=bytes.subarray(20+length),header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(20+json.length+bin.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);const data=Buffer.concat([header,json,bin]);return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');}
const a={},b={};
const graph={adjacency:new Map([[a,[{to:b,path:[new T.Vector3(8,5,0),new T.Vector3(14,7,0)],jump:false}]],[b,[]]]),roofAt:p=>Math.abs(p.y-5)<.25&&p.x<=8?a:Math.abs(p.y-7)<.25&&p.x>=14?b:null};
const floor=(x,z,c)=>{let y=x<=8?5:x>=14?7:Math.abs(z)<.9?5+(x-8)/3:null;return y!==null&&y<=c?y:null;};
const surfaces={floor,blocked:()=>false};
let heard=[];const audioFactory=url=>({volume:0,currentTime:0,load(){},pause(){},play(){heard.push(url);return Promise.resolve();}});
const cat=await createRooftopCat({scene:new T.Scene(),weapon:new T.Vector3(0,5,0),arrivalRoof:a,graph,surfaces,loader:()=>fixture('rooftop-cat'),audioFactory,random:()=>.75});
assert(cat.root.position.distanceTo(new T.Vector3(0,5,0))>=1.2);
cat.update(.016,new T.Vector3(0,1,0),true,true);assert(!cat.following);assert.equal(heard.length,0);
cat.update(.016,new T.Vector3(0,5,0),true,true);assert(cat.following);assert(heard[0].endsWith('cat-meowing-1.mp3'));assert(cat.nextMeow>=15&&cat.nextMeow<=30);
cat.speaking.onended();
const target=new T.Vector3(20,7,0);let crossed=false;
for(let i=0;i<2400;i++){cat.update(1/60,target,true,true);const p=cat.root.position;if(p.x>8&&p.x<14){crossed=true;assert(Math.abs(p.z)<.9);assert(Math.abs(p.y-floor(p.x,p.z,p.y+.3))<.001);}assert(p.toArray().every(Number.isFinite));}
assert(crossed,'uses the bridge');assert(cat.root.position.distanceTo(target)<2.3,'reaches next rooftop');assert(heard[1].endsWith('cat-meowing-2.mp3'));
const before=cat.root.position.clone();cat.update(1,new T.Vector3(100,0,0),false,false);assert(cat.root.position.equals(before));
cat.reset();assert(!cat.following);assert(cat.cat.idle.isRunning());
// An unsupported gap never becomes a cat route.
const gap={adjacency:new Map([[a,[{to:b,jump:true,path:[]}]]])};const job=catRoute(gap,a,b);assert.equal(job.next().value,null);
console.log('PASS uploaded walk rig, safe weapon placement, roof-only activation, first/random meows, sloped bridge traversal, pause/reset and gap rejection');
cat.root.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(cat.root,true);
assert(Math.abs(bounds.min.y-cat.root.position.y)<.015,'standing model grounded');assert(Math.abs(bounds.getSize(new T.Vector3()).y-.53)<.01,'cat uses believable scale');
const worldHead=new T.Vector3(),worldBase=new T.Vector3();cat.cat.model.traverse(o=>{if(o.isBone&&/^Head$/.test(o.name))o.getWorldPosition(worldHead);if(o.isBone&&/^Hips$/.test(o.name))o.getWorldPosition(worldBase);});assert(worldHead.z>worldBase.z,'walk model faces its travel direction');
console.log('PASS actual cat scale, foot contact and forward orientation');
// Follow before the player reaches the far roof, then resume after a mid-span wait.
cat.reset();cat.update(.016,new T.Vector3(0,5,0),true,false);
const mid=new T.Vector3(11,6,0);
for(let i=0;i<1200;i++)cat.update(1/60,mid,true,false);
assert(cat.root.position.x>8,'follows player onto bridge before far-roof arrival');
for(let i=0;i<1200;i++)cat.update(1/60,target,true,false);
assert(cat.root.position.distanceTo(target)<2.3,'resumes from middle of bridge');
// Changed rooftop goals should not leave the cat pursuing an obsolete destination.
const back=new T.Vector3(1,5,0);graph.adjacency.set(b,[{to:a,path:[new T.Vector3(14,7,0),new T.Vector3(8,5,0)],jump:false}]);
for(let i=0;i<1600;i++)cat.update(1/60,back,true,false);
assert(cat.root.position.distanceTo(back)<2.3,'returns over bridge when player reverses');
console.log('PASS early bridge following, mid-span pause/resume, and reverse route');
cat.reset();cat.update(.016,new T.Vector3(0,5,0),true,false);
surfaces.blocked=(from,to)=>{const dx=to.x-from.x,dz=to.z-from.z,t=T.MathUtils.clamp(((11-from.x)*dx-from.z*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(from.x+dx*t-11,from.z+dz*t)<.27;};
let detoured=false,maxSpeed=0,previous=cat.root.position.clone();
for(let i=0;i<1800;i++){cat.update(1/60,target,true,false);if(Math.abs(cat.root.position.z)>.25&&cat.root.position.x>9&&cat.root.position.x<13)detoured=true;maxSpeed=Math.max(maxSpeed,cat.root.position.distanceTo(previous)*60);previous.copy(cat.root.position);}
assert(detoured,'uses cat-sized detour around bridge obstacle');assert(cat.root.position.distanceTo(target)<2.3,'continues after bridge obstacle');assert(maxSpeed>8.5&&maxSpeed<12,'faster bounded movement without teleporting');
console.log('PASS sloped-bridge obstacle detour and bounded faster following');
for(const fps of [30,144]){cat.reset();cat.update(1/fps,new T.Vector3(0,5,0),true,false);for(let i=0;i<fps*30;i++)cat.update(1/fps,target,true,false);assert(cat.root.position.distanceTo(target)<2.3,'detour and bridge endpoints work at '+fps+' FPS');}
console.log('PASS 30/60/144 Hz bridge navigation');
// Production walkways have .38 m raised landing pads, unlike the flush test bridge.
// Include an oblique bend and successive rooftop connections in both directions.
{
 const roofs=[0,1,2].map(i=>({i})),v=(x,y,z=0)=>new T.Vector3(x,y,z);
 const paths=[[v(6,5.38),v(9,5.38),v(12,6.38,1),v(15,7.38),v(17,7.38)],
  [v(24,7.38),v(27,7.38),v(30,6.38,-1),v(33,5.38),v(36,5.38)]];
 const onDeck=(x,z)=>{for(const path of paths)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,t=((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz);if(t>=0&&t<=1&&Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<.9)return a.y+(b.y-a.y)*t;}return null;};
 const roofAt=p=>p.x<=8&&Math.abs(p.y-5)<.6?roofs[0]:p.x>=15&&p.x<=26&&Math.abs(p.y-7)<.6?roofs[1]:p.x>=34&&Math.abs(p.y-5)<.6?roofs[2]:null;
 const floor=(x,z,c)=>{const deck=onDeck(x,z),roof=x<=8?5:x>=15&&x<=26?7:x>=34?5:null;return [deck,roof].filter(y=>y!==null&&y<=c).sort((a,b)=>b-a)[0]??null;};
 const g={roofAt,adjacency:new Map(roofs.map(r=>[r,[]]))};
 paths.forEach((path,i)=>{g.adjacency.get(roofs[i]).push({to:roofs[i+1],path});g.adjacency.get(roofs[i+1]).push({to:roofs[i],path:[...path].reverse()});});
 const c=await createRooftopCat({scene:new T.Scene(),weapon:v(0,5),arrivalRoof:roofs[0],graph:g,surfaces:{floor,blocked:()=>false},loader:()=>fixture('rooftop-cat'),audioFactory:()=>null});
 for(const fps of [30,60,144]){
  c.reset();c.update(1/fps,v(0,5),true,false);
  // Player stays on the second roof, then traverses another bridge and returns.
  for(const target of [v(21,7),v(41,5),v(0,5)]){
   for(let i=0;i<fps*45;i++){const before=c.root.position.clone();c.update(1/fps,target,true,false);const p=c.root.position;assert(Math.hypot(p.x-before.x,p.z-before.z)<=10.5/fps+.0001,'no teleport recovery');assert(Math.abs(p.y-floor(p.x,p.z,p.y+.001))<1e-5,'cat stays on supported roof/deck');}
   assert(c.root.position.distanceTo(target)<2.3,'crosses raised landing edges, bends and multiple roofs at '+fps+' FPS');
  }
 }
 console.log('PASS .38m deck steps, bridge bends, sequential rooftops, descent, reverse travel and support at 30/60/144 Hz');
}
// Authored gait loops exactly and brief waypoint pauses retain the current phase.
{
 const rig=cat.cat;rig.reset();for(let i=0;i<60;i++)rig.animate(1/60,1.5);
 const phase=rig.walk.time;rig.animate(1/60,0);rig.animate(1/60,1.5);
 assert(rig.walk.time>phase,'one-frame waypoint handoff must not restart walking');
 assert(rig.walk.getEffectiveWeight()>.99,'brief corrections stay in walking state');
 for(const track of rig.walk.getClip().tracks){const n=track.getValueSize(),last=track.values.length-n;for(let k=0;k<n;k++)assert(Math.abs(track.values[k]-track.values[last+k])<1e-5,'seamless end pose: '+track.name);}
 for(let i=0;i<60;i++)rig.animate(1/60,0);assert(rig.idle.getEffectiveWeight()>.99,'settles into idle when genuinely stopped');
 console.log('PASS seamless authored gait, phase-preserving waypoint transitions, smooth idle blend');
}

{
 const rig=cat.cat;cat.reset();
 for(let i=0;i<900;i++)rig.animate(1/60,0);
 assert.equal(rig.idle.getClip().name,'canine_000019');
 cat.hit();cat.hit();assert(!rig.dead);cat.hit();assert(rig.dead);
 const spot=cat.root.position.clone();
 for(let i=0;i<120;i++)cat.update(1/60,spot,true,true);
 const death=rig.death;
 assert(death.paused);assert.equal(spot.distanceTo(cat.root.position),0);assert(!cat.following);
 cat.reset();assert(!rig.dead);assert.equal(rig.idle.getClip().name,'canine_000009');
}

cat.cat.reset();
for(let i=0;i<120;i++)cat.cat.animate(1/60,3.1);
assert(Math.abs(cat.cat.walk.getEffectiveTimeScale()*(1.9*.53/.48)-3.1)<.01,'run cadence covers actual ground speed');

const roof={};
const chase=await createRooftopCat({scene:new T.Scene(),weapon:new T.Vector3(),arrivalRoof:roof,graph:{roofAt:()=>roof,adjacency:new Map()},surfaces:{floor:()=>0,blocked:()=>false},loader:()=>fixture('rooftop-cat'),audioFactory});
const sprinter=new T.Vector3(20,0,0);
for(let frame=0;frame<60*10;frame++){sprinter.x+=8.5/60;chase.update(1/60,sprinter,true,false);}
assert(chase.root.position.distanceTo(sprinter)<8,'cat closes initial lead on a continuously sprinting player');
console.log('Sprint chase final gap:',chase.root.position.distanceTo(sprinter).toFixed(2),'m');
