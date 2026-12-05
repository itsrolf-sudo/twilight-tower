import * as T from './vendor/three.module.js';
import {LIBERTY_OCEAN_YAW} from './liberty-sculpture.js';
import {LIBERTY_SITE} from './submerged-liberty.js';
export function harborCameraPath(statue,pos){
  const front=LIBERTY_OCEAN_YAW;
  const raftSide=Math.sign((pos.x-statue.x)*Math.cos(front)-(pos.z-statue.z)*Math.sin(front))||1;
  function harborPoint(angle,radius,height){
   const bearing=front+angle*raftSide;
   return new T.Vector3(statue.x+Math.sin(bearing)*radius,height,statue.z+Math.cos(bearing)*radius);
  }
  return new T.CatmullRomCurve3([
   harborPoint(-.66,51,1.25),harborPoint(-.46,46,4.8),
   harborPoint(0,40,12),harborPoint(.49,39,17),harborPoint(.95,43,18)
  ],false,'centripetal');
}
export const ARRIVAL_INTRO_DURATION=7.810563;
export function createArrivalIntro(geo){
 const eye=new T.Vector3(),target=new T.Vector3(),rotation=new T.Quaternion(),view=new T.PerspectiveCamera(),normal=new T.PerspectiveCamera(),raftAim=new T.Vector3(), releaseOffset=new T.Vector3(), releaseRotation=new T.Quaternion();
 let path=null,hasNormal=false,lastFov=52,displayTime=0;
 const ease=t=>{t=T.MathUtils.clamp(t,0,1);return t*t*t*(t*(t*6-15)+10);};
 let locked=false,release=2,captureRelease=false;
 function finish(){if(!locked)return;locked=false;release=0;captureRelease=true;}
 return {get locked(){return locked;},get active(){return locked||release<1.5;},
 start(pos,enabled=true){locked=false;release=2;captureRelease=false;hasNormal=false;displayTime=0;if(!enabled)return;
  const statue=geo(LIBERTY_SITE.lon,LIBERTY_SITE.lat);
  target.set(statue.x,1.1,statue.z);
  path=harborCameraPath(statue,pos);
  path.updateArcLengths();
  eye.copy(path.points[0]);view.position.copy(eye);view.lookAt(target);rotation.copy(view.quaternion);
  locked=true;
 },pause(){},
 update(dt,running){if(locked&&running)displayTime=Math.min(ARRIVAL_INTRO_DURATION,displayTime+Math.max(0,dt));},
 restore(camera){if(hasNormal){camera.position.copy(normal.position);camera.quaternion.copy(normal.quaternion);camera.fov=normal.fov;}},
 camera(camera,dt,playerPosition=null){normal.position.copy(camera.position);normal.quaternion.copy(camera.quaternion);normal.fov=camera.fov;hasNormal=true;
  if(locked){
   const p=T.MathUtils.clamp(displayTime/ARRIVAL_INTRO_DURATION,0,1);
   const returning=ease((p-.50)/.50);
   path.getPointAt(ease(p/.86),eye);
   eye.lerp(normal.position,returning);
   target.y=T.MathUtils.lerp(1.1,19,ease(p/.41));
   raftAim.copy(playerPosition??normal.position);raftAim.y+=1.25;
   raftAim.lerpVectors(target,raftAim,ease((p-.53)/.40));
   view.position.copy(eye);view.lookAt(raftAim);rotation.copy(view.quaternion);
   rotation.slerp(normal.quaternion,ease((p-.69)/.31));
   lastFov=T.MathUtils.lerp(52,normal.fov,returning);
   camera.position.copy(eye);camera.quaternion.copy(rotation);camera.fov=lastFov;camera.updateProjectionMatrix();if(p===1)finish();return;
  }
  if(release<1.5){if(captureRelease){captureRelease=false;releaseOffset.subVectors(eye,normal.position);releaseRotation.copy(normal.quaternion).invert().multiply(rotation);}release=Math.min(1.5,release+dt);const k=ease(release/1.5);camera.position.copy(normal.position).addScaledVector(releaseOffset,1-k);rotation.identity().slerp(releaseRotation,1-k);camera.quaternion.copy(normal.quaternion).multiply(rotation);camera.fov=T.MathUtils.lerp(lastFov,normal.fov,k);camera.updateProjectionMatrix();}
 }
 };
}
