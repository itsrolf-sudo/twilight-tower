import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createAnimationPoseCache} from '../dist/animation-pose-cache.js';
for(const fps of[30,60,144]){
 const root=new T.Group(),bone=new T.Bone();bone.name='Leg';root.add(bone);
 const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.8);
 const clip=new T.AnimationClip('jump',.8,[new T.QuaternionKeyframeTrack('Leg.quaternion',[0,.3,.8],[0,0,0,1,...q,...q]),new T.VectorKeyframeTrack('Leg.position',[0,.8],[0,.4,0,0,.4,0])]);
 const mixer=new T.AnimationMixer(root),action=mixer.clipAction(clip);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play();mixer.update(0);
 const cache=createAnimationPoseCache([bone]);
 for(let frame=0;frame<fps*2;frame++){
  cache.restore();mixer.update(1/fps);cache.capture();
  assert(Math.abs(bone.position.y-.4)<1e-6,'constant authored translation must survive IK');
  if(frame/fps>.35)assert(bone.quaternion.angleTo(q)<1e-3,'held jump keyframe must not snap back to bind pose');
  // Simulate landing IK/upper-body adjustments after animation evaluation.
  bone.position.y=-2;bone.quaternion.identity();
 }
 cache.restore();assert(bone.quaternion.angleTo(q)<1e-3,'clamped final pose preserved');
}
console.log('PASS held and clamped jump poses survive procedural overrides at 30/60/144 FPS');
