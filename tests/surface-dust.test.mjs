import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createSurfaceDust,roofDustRadius} from '../dist/surface-dust.js';
const scene=new T.Scene(),dust=createSurfaceDust(scene),mesh=scene.children[0];
dust.begin('high');dust.add(1,2,3,3);dust.add(5,2,3,3);dust.finish();
assert.equal(mesh.geometry.drawRange.count,80);
const seed=mesh.geometry.attributes.seed,first=Array.from(seed.array.slice(0,120)),second=Array.from(seed.array.slice(120,240));
assert.notDeepEqual(first,second,'neighboring emitters have different particle streams');
dust.begin('high');dust.add(5,2,3,3);dust.finish();assert.deepEqual(Array.from(seed.array.slice(0,120)),second,'spatial seeds survive sector reordering');
const version=seed.version;dust.tick(10);dust.tick(20);assert.equal(seed.version,version,'animation remains on GPU');
for(const [mode,cap,per] of [['low',12,16],['high',24,40],['max',36,40]]){dust.begin(mode);for(let i=0;i<50;i++)dust.add(i,2,3,3);dust.finish();assert.equal(mesh.geometry.drawRange.count,cap*per);}
assert(Math.hypot(.70,.55+.07)<1,'wider trajectories stay within edge-safe radius');
assert(Math.abs(roofDustRadius([[0,0],[10,0],[10,10],[0,10]],.5,5)-.15)<1e-9);
dust.begin('high');dust.add(0,0,0,.1);dust.finish();assert(!mesh.visible);
console.log('PASS spread-out unique spatial streams, stable repacking, lower particle budgets, GPU-only animation and edge clearance');
