import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createLibertyInterior,crownFloor} from '../dist/liberty-interior.js';
import {createArrivalRaft} from '../dist/arrival-raft.js';
import {geo} from '../dist/manhattan.js';
const scene=new T.Scene(),site=geo(-74.0205,40.6978);
const raft=createArrivalRaft(scene,geo,()=>0),crown=createLibertyInterior(scene,site,raft.pickupBerth);
const p=crown.reset();
assert.equal(crown.floor(p.x,p.z,p.y+.1),19.2);
let y=p.y;
for(let i=0;i<84;i++){
 const a=(i+.5)*Math.PI/21;
 const next=crownFloor(1.8*Math.sin(a),1.8*Math.cos(a),y+.42);
 assert(Math.abs(y-next-18/84)<.001);y=next;
}
assert(Math.abs(y-1.2)<.001);
raft.beginPickup(0);
for(let i=0;i<2399;i++)raft.update(1/60,i/60,p);
assert.equal(raft.board(),null);
raft.update(1/60,40,p);assert(raft.pickupReady);
const x=raft.x;for(let i=0;i<3600;i++)raft.update(1/60,40+i/60,p);
assert.equal(x,raft.x);
const exit=crown.exit();assert.equal(crown.floor(exit.x,exit.z,1.3),1.2);
assert(crown.atBerth(raft.pickupBerth));
const board=raft.board();assert(raft.supported(board));
for(let i=0;i<120*60;i++)raft.update(1/60,100+i/60,board);
assert(raft.arrived&&raft.supported(board));
console.log('PASS crown spawn, 84 stair contacts over two turns, landing, 40-second approach, optional boarding and journey to Manhattan');
for(const lateral of [-.45,0,.45]){
 crown.reset();
 const approach=(x,z,height=0)=>new T.Vector3(x,1.2+height,z).applyAxisAngle(new T.Vector3(0,1,0),crown.heading).add(new T.Vector3(site.x,0,site.z));
 let previous=approach(lateral,2.55);
 for(let z=2.6;z<3.6;z+=.05){
  const next=approach(lateral,z);
  assert.equal(crown.floor(next.x,next.z,1.62),1.2);
  assert.equal(crown.blocked(next,previous,.36,1.75),false);
  previous=next;
 }
 assert(crown.crossedHatch(previous));
 assert(crown.blocked(approach(.72,3.4),previous,.36,1.75));
 assert(crown.blocked(approach(0,3.4,1.15),previous,.36,1.75));
 const outside=crown.exit();assert.equal(crown.floor(outside.x,outside.z,1.62),1.2);
}
console.log('PASS standing hatch passage at center and both sides, lintel and jamb collision, exterior landing');

const hatch=crown.pier.getObjectByName('Liberty exterior waterline hatch');
for(let i=0;i<3;i++){
 const exterior=crown.exit();assert(hatch.visible&&crown.outsideHatch(exterior));
 assert.equal(crown.enter(raft.pickupBerth),null,'boarding end cannot re-enter the crown');
 const landing=crown.enter(exterior);assert(landing&&crown.inside&&!hatch.visible);
 assert.equal(crown.floor(landing.x,landing.z,landing.y+.12),landing.y);
 assert(!crown.crossedHatch(landing),'re-entry stops safely inside the threshold');
 assert(raft.arrived,'re-entering after departure must not restart the trip');
}
console.log('PASS repeated dock-to-stairwell re-entry after raft departure');

crown.reset();
function radial(r,a,y){
 return new T.Vector3(r*Math.sin(a),y,r*Math.cos(a)).applyAxisAngle(new T.Vector3(0,1,0),crown.heading).add(new T.Vector3(site.x,0,site.z));
}
for(let i=0;i<96;i++){
 const a=i*Math.PI/48,from=radial(3.35,a,19.2),nearGlass=radial(3.92,a,19.2);
 assert(!crown.blocked(from,from,.36,1.75));
 assert(crown.blocked(nearGlass,from,.36,1.75),'shoulders intersecting sloped windows');
 const pivot=radial(3.55,a,20.55),end=radial(4.9,a,21.7);
 assert(crown.cameraDistance(pivot,end)<pivot.distanceTo(end)-.35);
 assert(crown.ceiling(from)>20.95&&crown.ceiling(from)<22.75);
}
for(let i=0;i<84;i++){
 const a=(i+.5)*Math.PI/21,pos=radial(1.8,a,19.2-(i+1)*18/84);
 assert(!crown.blocked(pos,pos,.36,1.75),'spiral centerline obstructed');
}
console.log('PASS shoulder and camera clearance around all crown panels and continuous spiral passage');
