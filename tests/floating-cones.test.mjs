import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {coneLocations,coneTransform} from '../dist/floating-cones.js';
const buildings=[];for(let x=-600;x<=600;x+=80)for(let z=-2400;z<=1200;z+=80)buildings.push({x,z,w:28,d:32,p:[[x-14,z-16],[x+14,z-16],[x+14,z+16],[x-14,z+16]]});
const docks=[{x:0,z:0,w:66,d:23}],nearby=(x,z)=>buildings.filter(b=>Math.abs(b.x-x)<100&&Math.abs(b.z-z)<100),inside=(b,x,z,r=0)=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r;
const sites=coneLocations(buildings,nearby,inside,docks);assert(sites.length>80);assert.deepEqual(sites,coneLocations(buildings,nearby,inside,docks));
for(const s of sites){assert(!nearby(s.x,s.z).some(b=>inside(b,s.x,s.z,3)));assert(!docks.some(d=>Math.abs(s.x-d.x)<d.w/2+3&&Math.abs(s.z-d.z)<d.d/2+3));}
assert(sites.some(s=>s.z<-2000)&&sites.some(s=>s.z>800),'city-wide coverage');
const object=new T.Object3D(),wave=(x,z,t)=>Math.sin(x*.1+t)*.12+Math.cos(z*.15-t)*.09;
for(const s of sites.slice(0,20))for(let t=0;t<5;t+=1/60){coneTransform(s,t,wave,object);assert(object.matrix.elements.every(Number.isFinite));assert(Math.abs(object.position.y-wave(object.position.x,object.position.z,t))<.08);}
console.log('PASS deterministic city-wide cone placement, building/dock clearance, wave-following motion');
