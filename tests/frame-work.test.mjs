import assert from 'node:assert/strict';
import {advanceFrameWork} from '../dist/frame-work.js';
let processed=0,clock=0;
function* work(){for(let i=0;i<1000;i++){processed++;clock+=.2;yield;}return 'complete';}
const job=work();let result=advanceFrameWork(job,1,64,()=>clock);
assert(!result.done);assert(processed<=6);assert(processed>0);
let frames=1;while(!result.done){result=advanceFrameWork(job,1,64,()=>clock);frames++;}
assert.equal(processed,1000);assert.equal(result.value,'complete');assert(frames>100);
processed=0;function* endless(){while(true){processed++;yield;}}
advanceFrameWork(endless(),1,64,()=>0);assert.equal(processed,64);
console.log('PASS bounded work per frame, continued progress, completed result and hard step cap');
