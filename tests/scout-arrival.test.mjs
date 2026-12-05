import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {geo,pointInBuilding,landmarkPositions} from '../dist/manhattan.js';
import {arrivalRoute,createArrivalRaft,arrivalJetSkiPosition} from '../dist/arrival-raft.js';
import {arrivalDockPlan} from '../dist/arrival-dock.js';
import {makeSurfaces} from '../dist/traversal-surfaces.js';
import {createTraversal} from '../dist/traversal.js';
import {planEnvironment,environmentBlocked} from '../dist/flooded-environment.js';
import {cleanBuildingOverlaps} from '../dist/building-cleanup.js';
import {neighborhoodArchitecture,buildingTiers} from '../dist/neighborhood-architecture.js';
const raw=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url)));
const buildings=cleanBuildingOverlaps(raw).accepted.map(b=>{const xs=b.p.map(p=>p[0]),zs=b.p.map(p=>p[1]);return {...b,x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs)};});
const nearby=(x,z,r=0)=>buildings.filter(b=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r),chunks=new Map();
for(const b of buildings){b.architectureProfile=neighborhoodArchitecture(b,'');b.tiers=buildingTiers(b,b.architectureProfile);const key=Math.floor(b.x/320)+','+Math.floor(b.z/320);if(!chunks.has(key))chunks.set(key,[]);chunks.get(key).push(b);}
for(const list of chunks.values())if(list.some(b=>b.z>6500))planEnvironment(new T.Scene(),list,nearby,pointInBuilding,landmarkPositions);
const route=arrivalRoute(geo),dock=arrivalDockPlan(route),docks=[];
const clear=(x,z,r)=>!nearby(x,z,r+80).some(b=>pointInBuilding(b,x,z,r))&&!environmentBlocked(x,z,r)&&!docks.some(d=>Math.abs(x-d.x)<d.w/2+r&&Math.abs(z-d.z)<d.d/2+r);
const raft=createArrivalRaft(new T.Scene(),geo,()=>0,clear);assert(raft.route.end.distanceTo(route.end)<.01,'street props must not shorten arrival');docks.push(dock);
for(let x=dock.x-dock.w/2;x<=dock.x+dock.w/2;x++)for(let z=dock.z-dock.d/2;z<=dock.z+dock.d/2;z++)assert(!nearby(x,z,5).some(b=>pointInBuilding(b,x,z,1))&&!environmentBlocked(x,z,.4),'dock overlaps existing world');
const ski=arrivalJetSkiPosition(geo,clear,raft.route);assert(Math.hypot(ski.x-dock.x,ski.z-dock.z)<30);
const surfaces=makeSurfaces(nearby,pointInBuilding,docks,environmentBlocked),floor=surfaces.floor;surfaces.floor=(x,z,ceiling)=>{const a=floor(x,z,ceiling),b=raft.floor(x,z,ceiling);return a===null?b:b===null?a:Math.max(a,b);};surfaces.velocityAt=p=>raft.supported(p)?raft.velocity:null;
for(const [x,z] of dock.route){assert.equal(floor(x,z,2),dock.height);assert(Math.abs(x-dock.x)<dock.w/2-2&&Math.abs(z-dock.z)<dock.d/2-2);}

const {arrivalScaffold,addWalkways}=await import('../dist/rooftop-walkways.js');
const {environmentRoofOccupied}=await import('../dist/flooded-environment.js');
const {createScoutArrival}=await import('../dist/scout-arrival.js');
const arrival=arrivalScaffold(dock,buildings,pointInBuilding,environmentRoofOccupied);
await addWalkways(new T.Scene(),arrival.links,surfaces.blocked);
const blocked=surfaces.blocked;surfaces.blocked=(a,b,r,h)=>blocked(a,b,r,h)||raft.blocked(a,b,r,h);
for(const fps of[30,60,144]){
 const poses=[],gestures=[];const p=new T.Vector3(),a={p,authoredPassenger:true,controller:{root:new T.Group(),runSpeed:6.5,arrivalGestureDuration:67/30,setArrivalGestureTime:t=>gestures.push(t),setArrivalJumpTime:t=>poses.push(t)},velocity:new T.Vector3(),provoked:false};a.traversal=createTraversal(p,surfaces);
 const escort=createScoutArrival(a,{raft,dock,links:arrival.links,building:arrival.building},surfaces,()=>0);
 const rider=raft.reset();escort.reset();let jumped=false,landed=false,maxStep=0,runFrames=0,old=p.clone();
 for(let i=0;i<fps*240&&a.arrivalActive;i++){
  const previouslyArrived=raft.arrived;raft.update(1/fps,i/fps,rider);escort.update(a,1/fps,i/fps,rider.clone().add(new T.Vector3(100,0,0)));
  if(!raft.arrived){assert.equal(a.state,'RaftRide');const local=raft.mesh.worldToLocal(p.clone());assert(local.distanceTo(new T.Vector3(.65,1.08,-2.35))<1e-6);}
  if(raft.arrived&&!previouslyArrived)assert(a.traversal.airborne,"take off on the arrival frame");
  jumped ||= a.traversal.airborne;
  if(jumped&&!a.traversal.airborne&&Math.abs(p.y-dock.height)<.15)landed=true;
  assert(!a.traversal.swimming,'escort must land on dock, not swim');
  if(a.state==='ArrivalRoute'){if(poses.at(-1)===null&&a.arrivalActive&&runFrames>fps)assert(a.velocity.length()>3.5,'unobstructed route must retain running momentum between waypoints');if(a.velocity.length()>3.5)runFrames++;assert(Math.hypot(a.velocity.x,a.velocity.z)<7.6,'passenger respects the increased bridge run speed');}
  maxStep=Math.max(maxStep,p.distanceTo(old));old.copy(p);
 }
 assert(poses.some(t=>t>.5)&&poses.at(-1)===null,'full landing and release');assert(gestures.some(t=>t>2.1)&&gestures.at(-1)===null,'gesture played through before bridge');assert(runFrames>fps,'sustained running after landing');assert(a.arrivalDockReached,'voice event recorded on dock landing');assert(jumped&&landed,'real jump then dock landing');assert(!a.arrivalActive,JSON.stringify({fps,p:p.toArray(),state:a.state}));
 assert(a.arrivalRoofReached,'top-of-bridge dialogue marker is reached');assert.equal(a.state,'Explore');assert.equal(a.roof,arrival.building);assert(p.distanceTo(arrival.links.at(-1).end)<.5);
 assert(maxStep<Math.max(.5,18/fps+.05),'no teleporting beyond continuous cruise movement');escort.reset();assert(!a.arrivalRoofReached&&!a.greenhouseRoofReached);assert.equal(a.state,'RaftRide');
 console.log('PASS idle raft attachment, jump, dock landing, arrival ramp, rooftop AI handoff at',fps,'FPS');
}

const {scoutSprinting}=await import('../dist/tactical-scouts.js');assert(scoutSprinting({state:'ArrivalRoute'}));assert(!scoutSprinting({state:'RaftRide'}));assert(!scoutSprinting({state:'Disembark'}));
