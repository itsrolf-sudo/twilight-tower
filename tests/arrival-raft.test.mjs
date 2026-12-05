import assert from 'node:assert/strict';import fs from 'node:fs';import * as T from '../dist/vendor/three.module.js';
import {createArrivalRaft,arrivalRoute,RAFT_DECK,RAFT_CRUISE_SPEED,RAFT_OBSTACLES} from '../dist/arrival-raft.js';
import {geo,pointInBuilding} from '../dist/manhattan.js';import {createTraversal} from '../dist/traversal.js';
const source=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url))).map(b=>{const x=b.p.map(p=>p[0]),z=b.p.map(p=>p[1]);return{...b,x:(Math.min(...x)+Math.max(...x))/2,z:(Math.min(...z)+Math.max(...z))/2,w:Math.max(...x)-Math.min(...x),d:Math.max(...z)-Math.min(...z)};});
const route=arrivalRoute(geo);for(let t=0;t<=1;t+=.005){const p=route.start.clone().lerp(route.end,t);assert(!source.some(b=>pointInBuilding(b,p.x,p.z,5)),'route intersects building');}
const positions=[];for(const fps of[30,60,144]){
 const wave=(x,z,t)=>.17*Math.sin(x*.15+t)+.09*Math.sin(z*.21+t*.8),scene=new T.Scene(),raft=createArrivalRaft(scene,geo,wave),pos=raft.reset(0);const start=pos.clone(),startCenter=raft.mesh.position.clone();assert(raft.supported(pos));
 const surfaces={floor:raft.floor,blocked:raft.blocked,wall:()=>null,ceiling:()=>null,velocityAt:p=>raft.supported(p)?raft.velocity:null};const traversal=createTraversal(pos,surfaces);
 for(let i=0;i<fps*10;i++){const t=(i+1)/fps;raft.update(1/fps,t,pos,!traversal.airborne);traversal.update(1/fps,{},raft.yaw,t,wave);assert(raft.supported(pos),'rider loses grounded support');const local=raft.mesh.worldToLocal(pos.clone());assert(Math.abs(local.x)<.01&&Math.abs(local.z)<.01,'stationary rider slides');}
 assert(Math.hypot(raft.x-startCenter.x,raft.z-startCenter.z)>76&&Math.hypot(raft.x-startCenter.x,raft.z-startCenter.z)<80);assert(Math.abs(Math.hypot(pos.x-start.x,pos.z-start.z)-Math.hypot(raft.x-startCenter.x,raft.z-startCenter.z))<.08);positions.push(pos.clone());
 // Both equipment and rails block movement. The forward center exit remains open.
 for(const p of RAFT_OBSTACLES){const target=raft.mesh.localToWorld(new T.Vector3(p.x,RAFT_DECK,p.z));assert(raft.blocked(pos,target));}
 assert(!raft.blocked(pos,raft.mesh.localToWorld(new T.Vector3(0,RAFT_DECK,-3.4))));
 const jumpStart=pos.clone();assert(traversal.jump());raft.update(1/fps,10+1/fps,pos,false);traversal.update(1/fps,{},raft.yaw,10+1/fps,wave);assert(pos.y>jumpStart.y);assert(Math.hypot(pos.x-jumpStart.x,pos.z-jumpStart.z)>.5/fps,'jump inherits platform velocity');
 for(let i=0;i<fps*2;i++){const t=10+(i+2)/fps;raft.update(1/fps,t,pos,!traversal.airborne);traversal.update(1/fps,{},raft.yaw,t,wave);}assert(!traversal.airborne);assert(raft.supported(pos),'jump lands on moving raft');
 const lod=raft.mesh.children[0];assert.equal(lod.levels.length,3);for(const {object}of lod.levels){assert(object.children.length<=5);for(const mesh of object.children)assert([...mesh.geometry.attributes.position.array].every(Number.isFinite));}
 raft.reset(0);assert(raft.mesh.position.distanceTo(new T.Vector3(route.start.x,raft.mesh.position.y,route.start.z))<.001);
}
assert(positions[0].distanceTo(positions[2])<.02);
const stopped=createArrivalRaft(new T.Scene(),geo,()=>0,()=>false),rider=stopped.reset();for(let i=0;i<600;i++)stopped.update(1/60,i/60,rider);assert(stopped.speed<.001);
console.log('PASS open-water route, stable moving deck, rails/equipment, jump momentum/landing, reset, obstacle braking and LOD budgets at 30/60/144 FPS');
// Walking exits through the open bow, then falls into the existing water state.
{
 const raft=createArrivalRaft(new T.Scene(),geo,()=>0),pos=raft.reset(),surface={floor:raft.floor,blocked:raft.blocked,wall:()=>null,ceiling:()=>null,velocityAt:p=>raft.supported(p)?raft.velocity:null},t=createTraversal(pos,surface);
 for(let i=0;i<180;i++){raft.update(1/60,i/60,pos,!t.airborne);t.update(1/60,{w:true},raft.yaw,i/60,()=>0);}
 assert(!raft.supported(pos));assert(Math.abs(pos.y+.5)<.05);
 const visual=raft.mesh.children[0].levels.map(l=>l.object.children.reduce((n,m)=>n+m.geometry.attributes.position.count/3,0));assert(visual[0]>visual[2]);console.log('PASS bow disembarkation into water; raft triangles by LOD:',visual);
}

// Complete approach, settle once, and remain moored while waves and rider support continue.
for(const fps of [30,60,144]){
 const raft=createArrivalRaft(new T.Scene(),geo,()=>0),rider=raft.reset();
 let arrivalTime=0;for(let i=0;i<fps*115;i++){raft.update(1/fps,i/fps,rider);if(raft.arrived&&!arrivalTime)arrivalTime=i/fps;}assert(arrivalTime>50&&arrivalTime<75);console.log("Arrival seconds",fps,arrivalTime);
 assert(raft.arrived);assert.equal(raft.speed,0);assert(raft.supported(rider));
 assert(Math.hypot(raft.x-route.end.x,raft.z-route.end.z)<.1);
 const anchor=raft.mesh.position.clone();for(let i=0;i<fps*10;i++)raft.update(1/fps,160+i/fps,rider);
 assert(raft.mesh.position.distanceTo(anchor)<1e-9);raft.reset();assert(!raft.arrived);
}
const junction=geo(-74.014431135197,40.703158884818);
assert(Math.hypot(route.end.x-junction.x,route.end.z-junction.z)<25,'arrival near State/Pearl waterfront');
assert(route.start.distanceTo(route.end)>800,'continues beyond old 676m stop');
console.log('PASS faster full journey, stable arrival, restart and waterfront building endpoint');
// The arrival jet ski stays outside the entire moving raft corridor and in open water.
{
 const {arrivalJetSkiPosition}=await import('../dist/arrival-raft.js');
 const berth=arrivalJetSkiPosition(geo,(x,z,r)=>!source.some(b=>pointInBuilding(b,x,z,r)));
 assert(Math.hypot(berth.x-route.end.x,berth.z-route.end.z)<25);
 for(let t=0;t<=1;t+=.002){const p=route.start.clone().lerp(route.end,t);assert(Math.hypot(p.x-berth.x,p.z-berth.z)>8,'jet ski must not stop the arriving raft');}
 assert(!source.some(b=>pointInBuilding(b,berth.x,berth.z,3)));
 assert.deepEqual(berth,arrivalJetSkiPosition(geo,(x,z,r)=>!source.some(b=>pointInBuilding(b,x,z,r))));
 console.log('PASS deterministic arrival jet ski berth, footprint clearance and raft approach clearance',berth);
}
{
 const {arrivalJetSkiPosition}=await import('../dist/arrival-raft.js');const dir=route.end.clone().sub(route.start).normalize();
 const clear=(x,z)=>new T.Vector3(x,0,z).sub(route.start).dot(dir)<220;
 const raft=createArrivalRaft(new T.Scene(),geo,()=>0,clear),rider=raft.reset();for(let i=0;i<120*60;i++)raft.update(1/60,i/60,rider);
 assert(raft.arrived);const ski=arrivalJetSkiPosition(geo,clear,raft.route);assert(Math.hypot(ski.x-raft.x,ski.z-raft.z)<20);
 console.log('PASS early obstacle stop and jet ski share the actual arrival location');
}
// Cruise boost starts only beyond the statue, retains a smooth speed ramp and brakes at berth.
{
 const {LIBERTY_SITE}=await import('../dist/submerged-liberty.js');
 const statue=geo(LIBERTY_SITE.lon,LIBERTY_SITE.lat),dir=route.end.clone().sub(route.start).normalize();
 const passed=new T.Vector3(statue.x-route.start.x,0,statue.z-route.start.z).dot(dir)+20;
 const raft=createArrivalRaft(new T.Scene(),geo,()=>0),p=raft.reset();let peak=0;
 for(let i=0;i<80*60;i++){
  const travel=new T.Vector3(raft.x-route.start.x,0,raft.z-route.start.z).dot(dir),old=raft.speed;
  raft.update(1/60,i/60,p);peak=Math.max(peak,raft.speed);
  if(travel<passed)assert(raft.speed<=9.00001,'opening speed retained until statue is behind raft');
  assert(Math.abs(raft.speed-old)<.2,'continuous acceleration and docking deceleration');
 }
 assert(peak>17.9&&peak<=RAFT_CRUISE_SPEED);assert(raft.arrived);assert.equal(raft.speed,0);
 console.log('PASS geographic post-statue acceleration, cruise cap and controlled docking');
}
