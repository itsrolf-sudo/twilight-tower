import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {lowerEastSideLanding,createLowerEastSideLanding} from '../dist/fast-travel.js';
import {makeSurfaces} from '../dist/traversal-surfaces.js';
import {pointInBuilding} from '../dist/manhattan.js';
const streets=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/streets.json',import.meta.url)));
const footprints=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url)));
const plan=lowerEastSideLanding(streets.intersections);
assert.equal(plan.x,724.079);assert.equal(plan.z,4856.876);
assert.equal(plan.w,7);assert.equal(plan.d,21);
const nearby=footprints.filter(b=>b.p.some(([x,z])=>Math.hypot(x-plan.x,z-plan.z)<150));
for(let x=-plan.w/2;x<=plan.w/2;x+=.5)for(let z=-plan.d/2;z<=plan.d/2;z+=.5){
 assert(!nearby.some(b=>pointInBuilding(b,plan.x+x,plan.z+z)), 'landing clears mapped buildings');
}
const docks=[],scene=new T.Scene();
createLowerEastSideLanding(scene,docks,streets.intersections);
assert.equal(docks.length,1);assert.equal(scene.children.length,1);
const surfaces=makeSurfaces(()=>[],pointInBuilding,docks);
for(let z=-10;z<=10;z+=.5)assert.equal(surfaces.floor(plan.x,plan.z+z,3.1),3);
assert.equal(surfaces.floor(plan.x,plan.z+11,3.1),null);
assert.equal(surfaces.floor(plan.x,plan.z,2.9),null);
assert.equal(surfaces.floor(plan.x+5,plan.z,3.1),null);
assert.throws(()=>lowerEastSideLanding([]),/junction/);
console.log('PASS exact street junction, full landing footprint clearance, walkable support, missing-location guard');
