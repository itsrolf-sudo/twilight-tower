import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {addWalkways,walkwayFloor} from '../dist/rooftop-walkways.js';
const scene=new T.Scene(),a=new T.Vector3(0,20,0),b=new T.Vector3(80,30,0);
const group=await addWalkways(scene,[{start:a,end:b,width:2.36}]);
assert.equal(walkwayFloor(40,0,40),25);
group.userData.update(a,'max');assert.equal(group.children.length,0,'large bridge must not build completely in first frame');
let frames=1,peak=0;while(!group.children.length&&frames<500){const start=performance.now();group.userData.update(a,'max');peak=Math.max(peak,performance.now()-start);frames++;}
assert.equal(group.children.length,1);assert.equal(group.children[0].levels.length,2);
group.traverse(o=>{if(o.geometry)assert([...o.geometry.attributes.position.array].every(Number.isFinite));});
assert.equal(walkwayFloor(40,0,40),25);
console.log({frames,peakConstructionSliceMs:peak});
console.log('PASS incremental bridge construction, complete LOD geometry and persistent collision');
