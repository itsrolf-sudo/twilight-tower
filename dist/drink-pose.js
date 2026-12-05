import * as T from './vendor/three.module.js';
import {solveLimb} from './rig.js';

const ease=T.MathUtils.smoothstep;
// Move the selected pantry jug itself. Its stationary parent continues to
// identify the supply during the reach, even on interrupted interactions.
export function createDrinkPose(root,model,bones){
 let bottle=null,stand=null;
 const start=new T.Vector3(),mouth=new T.Vector3(),waist=new T.Vector3(),neck=new T.Vector3();
 const target=new T.Vector3(),pole=new T.Vector3(),from=new T.Vector3(),axis=new T.Vector3();
 const orientation=new T.Quaternion(),startRotation=new T.Quaternion();
 function release(){
  if(!bottle)return;
  stand.add(bottle);bottle.position.set(0,0,0);bottle.quaternion.identity();
  bottle.getObjectByName('jug-cap').position.set(0,0,0);
  bottle.getObjectByName('jug-cap').rotation.y=0;
  bottle.getObjectByName('jug-water').scale.y=1;bottle=stand=null;
 }
 function set(item){
  if(item===bottle)return;
  release();
  if(item){bottle=item;stand=item.parent;root.attach(item);}
 }
 function apply(p){
  if(!bottle)return false;
  const reach=ease(p,0,.24),lift=ease(p,.25,.51),sip=ease(p,.56,.70)*(1-ease(p,.81,.94));
  const crouch=reach*(1-lift);
  model.updateMatrixWorld(true);
  for(const side of ['Left','Right'])bones[side+'Foot'].getWorldPosition(feet[side]);
  model.position.y-=.60*crouch;bones.Spine.rotation.x+=.42*crouch;bones.Head.rotation.x+=.085*sip;
  model.updateMatrixWorld(true);
  for(const side of ['Left','Right']){
   pole.set(side==='Left'?-.19:.19,.40,-.49);root.localToWorld(pole);
   if(crouch>0)solveLimb(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],feet[side],pole);
  }
  stand.getWorldPosition(start);root.worldToLocal(start);
  root.getWorldQuaternion(orientation).invert();stand.getWorldQuaternion(startRotation).premultiply(orientation);
  mouth.copy(bones.Head.getWorldPosition(target));root.worldToLocal(mouth);
  mouth.y-=.13;mouth.z-=.125;
  waist.set(.10,.92,-.34);
  bottle.rotation.set(1.73*sip,0,-.07*sip);
  orientation.copy(bottle.quaternion);bottle.quaternion.slerpQuaternions(startRotation,orientation,lift);
  axis.set(0,.455,0).applyQuaternion(bottle.quaternion);
  neck.copy(start).add(axis).lerp(waist,lift).lerp(mouth,sip);
  bottle.position.copy(neck).sub(axis);
  const cap=bottle.getObjectByName('jug-cap'),uncap=ease(p,.47,.56)*(1-ease(p,.92,.99));
  cap.rotation.y=4.5*uncap;cap.position.set(-.14*uncap,.06*uncap,-.015*uncap);
  bottle.getObjectByName('jug-water').scale.y=1-.22*ease(p,.66,.85);
  bottle.updateWorldMatrix(true,true);
  for(const side of ['Right','Left']){
   // Right supports the broad body. Left steadies the neck and works the cap.
   if(side==='Right')target.set(.137,.245,0);else target.set(-.035+cap.position.x,.45+cap.position.y,.008+cap.position.z);
   bottle.localToWorld(target);
   const hand=bones[side+'Hand'];hand.getWorldPosition(from);target.lerpVectors(from,target,reach);
   pole.set(side==='Right'?.55:-.52,.92-.42*crouch,-.12);root.localToWorld(pole);
   solveLimb(bones[side+'Arm'],bones[side+'ForeArm'],hand,target,pole);
  }
  return true;
 }
 const feet={Left:new T.Vector3(),Right:new T.Vector3()};
 return {set,apply,release};
}
