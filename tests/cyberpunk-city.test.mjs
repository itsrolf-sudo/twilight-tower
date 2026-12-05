import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {planCyberCity} from '../dist/cyberpunk-city.js';
const buildings=[];for(let x=-800;x<801;x+=80)for(let z=-1600;z<801;z+=80)buildings.push({x,z,w:35,d:35,h:60+(x+800)/20,p:[[x-17.5,z-17.5],[x+17.5,z-17.5],[x+17.5,z+17.5],[x-17.5,z+17.5]]});
const before=JSON.stringify(buildings),inside=(b,x,z,r=0)=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r,nearby=(x,z)=>buildings.filter(b=>Math.abs(x-b.x)<100&&Math.abs(z-b.z)<100);
const plan=planCyberCity(buildings,nearby,inside);assert.deepEqual(plan,planCyberCity(buildings,nearby,inside));assert(plan.ads.length>20);assert.equal(JSON.stringify(buildings),before,'world geometry preserved');
for(const ad of plan.ads){assert(!nearby(ad.x,ad.z).some(b=>inside(b,ad.x,ad.z)));assert(ad.h>=14&&ad.w<=14);}
console.log('PASS deterministic ads, facade clearance and unchanged world data');
