import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {localPathSearch} from '../dist/scout-navigation.js';
let checks=0,peak=0,steps=0;
const search=localPathSearch(new T.Vector3(),new T.Vector3(1000,0,0),{floor:()=>0,blocked:()=>{checks++;return false;}});
let result;do{const before=checks;result=search.next();peak=Math.max(peak,checks-before);steps++;}while(!result.done);
assert.equal(result.value.at(-1).x,1000);assert(peak<=16);assert(steps>100);
console.log({totalCollisionChecks:checks,maxChecksPerStep:peak,resumableSteps:steps});
