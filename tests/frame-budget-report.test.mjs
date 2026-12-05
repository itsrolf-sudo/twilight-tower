import assert from 'node:assert/strict';
import {createFrameMonitor} from '../dist/frame-monitor.js';

let now=0,resets=0,ratio=1;
globalThis.performance={now:()=>now};
globalThis.location={search:''};globalThis.document={hidden:false};globalThis.devicePixelRatio=1;
const renderer={userData:{qualityName:'Default',maxPixelRatio:1,gpuTiming:{results:{},reset(){resets++;}}},
 info:{reset(){},render:{calls:12,triangles:1000},memory:{textures:8,geometries:6}},getPixelRatio:()=>ratio,setPixelRatio:v=>ratio=v};
const monitor=createFrameMonitor(renderer);
function frame(active,ms=1000/60){now+=ms;monitor.begin(active);monitor.end(active,true);}
for(let i=0;i<300;i++)frame(true);
const before=monitor.report();assert(Math.abs(before.fps-60)<.01);
for(let i=0;i<120;i++)frame(false,100);
assert.deepEqual(monitor.report(),before,'pause frames must not replace the last gameplay report');
renderer.userData.qualityName='Performance';frame(false);
assert.deepEqual(monitor.report(),{},'changing preset must not label old measurements as the new preset');
for(let i=0;i<300;i++)frame(true,20);
assert.equal(monitor.report().quality,'Performance');assert(Math.abs(monitor.report().fps-50)<.01);assert.equal(resets,2);
console.log('PASS active-gameplay frame statistics, pause exclusion and per-preset CPU/GPU sample reset');
