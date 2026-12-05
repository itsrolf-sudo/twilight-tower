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
const rider=raft.reset();for(let i=0;i<180*60;i++)raft.update(1/60,i/60,rider);assert(raft.arrived);assert(raft.route.end.distanceTo(new T.Vector3(raft.x,0,raft.z))<.1);
// Walk to the open bow, jump forward and land on the low wooden deck.
rider.copy(raft.mesh.localToWorld(new T.Vector3(0,1.08,-3.5)));const traversal=createTraversal(rider,surfaces);assert(traversal.jump());for(let i=0;i<90;i++)traversal.update(1/60,{w:true},raft.yaw,180+i/60,()=>0);
assert.equal(traversal.state,'ground');assert(Math.abs(rider.y-dock.height)<.01,'jump lands on dock');assert(Math.abs(rider.x-dock.x)<dock.w/2&&Math.abs(rider.z-dock.z)<dock.d/2);
console.log('PASS waterfront route with city street props, clear dock footprint, resident patrol, nearby jet ski, runtime docking and raft-to-dock jump');
