import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createDroneExplosions} from '../dist/drone-explosions.js';
import {impactSamples} from '../dist/impact-buffers.js';
for(const fps of[30,60,144]){
 const scene=new T.Scene(),fx=createDroneExplosions(scene);assert(scene.children.every(o=>!o.visible));
 for(let i=0;i<8;i++)fx.burst(new T.Vector3(i,10,-3));
 for(let i=0;i<fps*6;i++){fx.update(1/fps);for(const o of scene.children){const a=o.isInstancedMesh?o.instanceMatrix.array:o.geometry.attributes.position.array;assert(a.every(Number.isFinite));}}
 assert.equal(scene.children.length,4);assert(scene.children.every(o=>!o.visible),'expired effects are hidden');
 fx.burst(new T.Vector3());fx.update(.1);const geo=scene.children[0].geometry;assert(Math.max(...geo.attributes.size.array)>4,'larger blast');assert.equal(geo.attributes.position.count,320);fx.clear();assert(scene.children.every(o=>!o.visible));
}
const scene=new T.Scene(),fx=createDroneExplosions(scene),streaks=scene.children.find(m=>m.isLineSegments);
for(let hit=1;hit<=6;hit++){
 fx.damage(new T.Vector3(),hit,true,new T.Vector3(1,0,0),new T.Vector3(-1,0,0),new T.Vector3(0,0,30));
 fx.update(1/60);
 assert.equal(streaks.geometry.drawRange.count,18);
 const p=streaks.geometry.attributes.position;
 for(let i=1;i<18;i+=2)assert(p.getX(i)>p.getX(i-1),'streak leaves the struck face');
 for(let i=0;i<20;i++)fx.update(1/60);
 assert(!streaks.visible);
}
for(const sampleRate of[44100,48000]){
 const ctx={sampleRate,createBuffer(channels,length,rate){const data=new Float32Array(length);return{duration:length/rate,getChannelData:()=>data};}};
 const samples=impactSamples(ctx),a=samples.explosion.getChannelData(0);assert.equal(samples.explosion.duration,2.8);assert(a.every(v=>Number.isFinite(v)&&Math.abs(v)<=.8));assert(Math.max(...a.subarray(0,2048).map(Math.abs))>.4);assert(Math.abs(a[a.length-1])<.001);assert.equal(samples.steps.length,4);
}
console.log('PASS bounded multi-explosion pools, cleanup, finite motion at 30/60/144 FPS and 44.1/48 kHz audio envelopes');
