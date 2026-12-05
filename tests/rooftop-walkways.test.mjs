import assert from 'node:assert/strict';import fs from 'node:fs';import * as T from '../dist/vendor/three.module.js';import {planWalkways,arrivalScaffold,addWalkways,walkwayFloor,walkwayBlocked} from '../dist/rooftop-walkways.js';import {geo,pointInBuilding} from '../dist/manhattan.js';import {arrivalRoute} from '../dist/arrival-raft.js';import {arrivalDockPlan} from '../dist/arrival-dock.js';
const buildings=JSON.parse(fs.readFileSync('dist/assets/manhattan/footprints.json')).map(b=>{const xs=b.p.map(p=>p[0]),zs=b.p.map(p=>p[1]);return {...b,x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs)};});
const plan=await planWalkways(buildings,pointInBuilding);console.log('Coverage',plan.connected,'/',plan.eligible,'links',plan.links.length);const arrival=arrivalScaffold(arrivalDockPlan(arrivalRoute(geo)),buildings,pointInBuilding);console.log('Arrival rooftop height',arrival.building.h-4,'segments',arrival.links.length);
assert(plan.links.length>500);assert.equal(arrival.links.length,2);assert(arrival.links.every(l=>l.direct));const sample=[...plan.links.slice(0,10),...arrival.links];await addWalkways(new T.Scene(),sample);
for(const c of sample){for(let i=0;i<=100;i++){const p=c.start.clone().lerp(c.end,i/100);const floor=walkwayFloor(p.x,p.z,p.y+.02);assert(floor!==null&&Math.abs(floor-p.y)<.03);assert(!walkwayBlocked(p.x,p.y,p.z,.36,1.75));}if(!c.direct)assert(Math.abs(c.end.y-c.start.y)/Math.hypot(c.end.x-c.start.x,c.end.z-c.start.z)<1);}
console.log('PASS continuous roof/dock surfaces, safe slopes, centerline clearance and finite geometry');
for(let i=0;i<plan.links.length;i+=3){const [a,span,b]=plan.links.slice(i,i+3);assert(a.landing&&b.landing);assert.equal(a.start.y,a.end.y);assert.equal(b.start.y,b.end.y);assert(a.end.distanceTo(span.start)<1e-8&&span.end.distanceTo(b.start)<1e-8);const d=span.end.clone().sub(span.start).setY(0).normalize();for(const [p,e]of[[span.start,a.edgeA],[span.end,b.edgeB]]){const side=new T.Vector3(-d.z,0,d.x);for(const sign of[-1,1]){const corner=p.clone().addScaledVector(side,sign*1.35);assert((corner.x-e.x)*e.nx+(corner.z-e.z)*e.nz>.44,'full bridge width clears roof edge');}}assert(a.start.y-(a.a.h-4)>.35);}
console.log('PASS full-width angled landing clearance, support depth and continuous span joints');

const {arrivalWindowUnits}=await import('../dist/arrival-window-ac.js');
const units=arrivalWindowUnits(arrival);
assert(units.length>=2,'several intact windows flank the first landing');
const dock=arrivalDockPlan(arrivalRoute(geo));
for(const p of units){
 const dx=dock.x-p.x,dz=dock.z-p.z;
 assert(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz>0,'outdoor grille faces the dock');
}
console.log('PASS dock-facing window units at actual first ramp:',units.length);
