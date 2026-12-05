import assert from 'node:assert/strict';
import {stepRecoil,kickRecoil} from '../dist/weapon-motion.js';
const results=[];
for(const fps of[30,60,144]){
 const state={offset:0,velocity:0};kickRecoil(state);assert.equal(state.offset,0,'shot must add momentum rather than teleport the gun');let max=0;
 for(let i=0;i<fps;i++){stepRecoil(state,1/fps);assert(Number.isFinite(state.offset));assert(state.offset>=0);max=Math.max(max,state.offset);}
 assert(max>.015&&max<.04);assert(state.offset<1e-8);results.push(state.offset);
 const rapid={offset:0,velocity:0};for(let i=0;i<fps*4;i++){if(i%Math.round(fps*.14)===0)kickRecoil(rapid);stepRecoil(rapid,1/fps);assert(rapid.offset<.05,'automatic fire must remain controlled');}
}
assert(Math.max(...results)-Math.min(...results)<1e-12);
console.log('PASS continuous, bounded recoil and matching recovery at 30/60/144 FPS');
