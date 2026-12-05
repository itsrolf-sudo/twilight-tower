import assert from 'node:assert/strict';
import {ruinedReflectionSteps,ruinedReflectionGeometry} from '../dist/ruin-reflections.js';
const buildings=Array.from({length:160},(_,i)=>({x:i*4,z:0,w:12,d:12,h:70,p:[[i*4-6,-6],[i*4+6,-6],[i*4+6,6],[i*4-6,6]]}));
const job=ruinedReflectionSteps(buildings,{x:0,z:0});let step,yields=0;do{step=job.next();if(!step.done)yields++;}while(!step.done);
const sync=ruinedReflectionGeometry(buildings,{x:0,z:0});assert.equal(step.value.triangles,sync.triangles);assert.deepEqual([...step.value.included],[...sync.included]);assert(yields>0);console.log('PASS incremental reflection generation preserves geometry selection, yields',yields);
