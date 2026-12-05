import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {buildRifle} from '../dist/rifle.js';
import {createDroppedMagazines} from '../dist/dropped-magazines.js';
for(const rate of [24,60,120]){
 const scene=new T.Scene(),deck=new T.Group();scene.add(deck);
 const gun=buildRifle(true);gun.position.set(4,2,3);gun.rotation.z=.4;
 const mag=gun.getObjectByName('reload-magazine');mag.position.y=-.17;
 const floor=(x,z,ceiling)=>.12*x<=ceiling?.12*x:null;
 const pool=createDroppedMagazines(scene,floor,()=>deck);
 pool.drop(mag,new T.Vector3(.8,0,0));
 const body=scene.children.at(-1);
 mag.updateWorldMatrix(true,true);
 const a=new T.Box3().setFromObject(mag,true),b=new T.Box3().setFromObject(body,true);
 assert(a.min.distanceTo(b.min)<1e-5&&a.max.distanceTo(b.max)<1e-5);
 for(let i=0;i<rate*5;i++)pool.update(1/rate);
 assert.equal(body.parent,deck,'settles on moving deck');
 const y=body.getWorldPosition(new T.Vector3()).y;deck.position.y+=1;
 assert(Math.abs(body.getWorldPosition(new T.Vector3()).y-y-1)<1e-5);
 pool.clear();assert.equal(deck.children.length,0);
}
console.log('PASS magazine detaches at rifle transform, settles on an incline and follows its deck at 24/60/120 Hz');
