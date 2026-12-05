import assert from 'node:assert/strict';
import {wave,waves,sampleOcean,oceanWaveGLSL} from '../dist/ocean-waves.js';
import {createGpuTiming} from '../dist/gpu-timing.js';
const out={};let maxError=0;
for(let i=0;i<10000;i++){
 const x=Math.sin(i*1.72)*12000,z=Math.cos(i*.47)*12000,t=i*.071;
 assert.equal(sampleOcean(x,z,t,out),out);
 maxError=Math.max(maxError,Math.abs(out.height-wave(x,z,t)));
 assert(Math.abs(out.height-wave(x,z,t))<1e-12);
 const e=.001,dx=(wave(x+e,z,t)-wave(x-e,z,t))/(2*e),dz=(wave(x,z+e,t)-wave(x,z-e,t))/(2*e);
 assert(Math.abs(out.normalX/out.normalY+dx)<.00001);assert(Math.abs(out.normalZ/out.normalY+dz)<.00001);
}
assert(maxError<1e-10);assert(oceanWaveGLSL.includes('normal=normalize'));
console.log('PASS 10,000 shared Gerstner wave samples, derivative normals and no-allocation outputs; max error',maxError);
let calls=0;const disabled=createGpuTiming({getExtension(){calls++;}},false);disabled.nextFrame();disabled.begin('scene');disabled.end('scene');disabled.dispose();assert.equal(calls,0);
let ready=false,disjoint=false,reads=0,deletes=0,live=0;const ext={TIME_ELAPSED_EXT:1,GPU_DISJOINT_EXT:2};
const gl={QUERY_RESULT_AVAILABLE:3,QUERY_RESULT:4,getExtension:()=>ext,getParameter:()=>disjoint,createQuery:()=>({}),beginQuery(){live++;assert.equal(live,1);},endQuery(){live--;},deleteQuery(){deletes++;},getQueryParameter(q,p){if(p===3)return ready;assert(ready,'no blocking GPU read');reads++;return 2000000;}};
const gpu=createGpuTiming(gl,true);for(let i=0;i<15;i++)gpu.nextFrame();assert(gpu.begin('oceanNear'));assert(!gpu.begin('reflection'),'no nested queries');gpu.end('oceanNear');gpu.nextFrame();assert.equal(reads,0);ready=true;gpu.nextFrame();assert.equal(gpu.results.oceanNear.meanMs,2);assert.equal(deletes,1);
for(let i=0;i<13;i++)gpu.nextFrame();assert(gpu.begin('scene'));gpu.end('scene');disjoint=true;gpu.nextFrame();assert(!gpu.results.scene);assert(!gpu.results.oceanNear);assert.equal(deletes,2);
disjoint=false;ready=false;for(let i=0;i<500;i++){gpu.nextFrame();gpu.begin('oceanNear');gpu.end('oceanNear');}const before=deletes;gpu.dispose();assert.equal(deletes-before,12,'pending query queue stays bounded');gpu.dispose();assert.equal(deletes-before,12);
console.log('PASS disabled zero-query path, asynchronous GPU results, no nested queries, disjoint rejection, bounded queue and disposal');
