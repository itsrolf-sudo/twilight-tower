import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createDroneShots} from '../dist/drone-shots.js';
for(const fps of[30,60,144]){
 const scene=new T.Scene(),shots=createDroneShots(scene),start=new T.Vector3(12,20,-5),end=new T.Vector3(0,1,0);
 shots.fire(start,end);shots.update(1/fps);assert.equal(scene.children.length,3);assert.equal(scene.children[0].count,1);assert.equal(scene.children[2].count,1);
 for(const m of scene.children){assert(m.isInstancedMesh);assert([...m.instanceMatrix.array].every(Number.isFinite));assert.equal(m.material.depthWrite,false);}
 for(let i=0;i<fps;i++)shots.update(1/fps);assert.equal(shots.active,0);assert(scene.children.every(m=>m.count===0));
 for(let i=0;i<100;i++)shots.fire(start,end);shots.update(1/fps);assert(shots.active<=16);assert(scene.children.every(m=>m.count<=16));shots.clear();assert.equal(shots.active,0);assert(scene.children.every(m=>m.count===0));
}
console.log('PASS visible flash/tracer, finite transforms, fixed pool, expiration and reset at 30/60/144 FPS');
