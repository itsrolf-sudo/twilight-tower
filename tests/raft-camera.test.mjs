import assert from 'node:assert/strict';import * as T from '../dist/vendor/three.module.js';
import {createArrivalRaft,RAFT_CRUISE_SPEED} from '../dist/arrival-raft.js';
import {geo} from '../dist/manhattan.js';import {carryRaftCamera} from '../dist/raft-camera.js';
const schedules=[[1/30],[1/60],[1/144],[1/144,1/30,1/60,1/45,.05]];
for(const steps of schedules){
 const wave=(x,z,t)=>.17*Math.sin(x*.15+t)+.09*Math.sin(z*.21+t*.8),raft=createArrivalRaft(new T.Scene(),geo,wave),rider=raft.reset();
 const offset=new T.Vector3(.45,1.7,3.1),camera=new T.PerspectiveCamera();camera.position.copy(rider).add(offset);
 let time=0,frame=0,cruiseFrames=0,maxError=0;
 while(time<45){const dt=steps[frame++%steps.length];time+=dt;raft.update(dt,time,rider);assert(raft.supported(rider));
  assert(carryRaftCamera(camera,raft,rider));const desired=rider.clone().add(offset);camera.position.lerp(desired,1-Math.exp(-18*dt));
  if(raft.speed>RAFT_CRUISE_SPEED-.1){cruiseFrames++;maxError=Math.max(maxError,camera.position.distanceTo(desired));}
 }
 assert(cruiseFrames>50);assert(maxError<1e-8,'no variable-frame camera lag during fast cruise');
 const before=camera.position.clone();assert(!carryRaftCamera(camera,raft,rider,false));assert(camera.position.equals(before));
 assert(!carryRaftCamera(camera,raft,rider.clone().add(new T.Vector3(0,2,0))));assert(camera.position.equals(before));
 console.log('PASS stable cruise camera with frame intervals',steps,'max offset error',maxError);
}
