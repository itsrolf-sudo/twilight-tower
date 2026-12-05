import * as T from './vendor/three.module.js';
import {loadGLB} from './assets.js';
import {cloneRig} from './scout-model.js';
import {solveLimb} from './rig.js';

// An offshore circuit parallel to the raft route, on the side away from the pier.
export function libertySkiCircuit(raft,site){
 const forward=raft.route.end.clone().sub(raft.route.start).normalize();
 const side=new T.Vector3(-forward.z,0,forward.x),berth=raft.pickupBerth;
 if((site.x-berth.x)*side.x+(site.z-berth.z)*side.z>0)side.negate();
 const center=berth.clone().addScaledVector(side,29);
 return (time,out)=>{
  const a=time*.29,along=24*Math.sin(a),across=-12*Math.cos(a);
  const dx=24*Math.cos(a)*forward.x+12*Math.sin(a)*side.x;
  const dz=24*Math.cos(a)*forward.z+12*Math.sin(a)*side.z;
  out.x=center.x+forward.x*along+side.x*across;out.z=center.z+forward.z*along+side.z*across;
  out.yaw=Math.atan2(-dx,-dz);out.speed=.29*Math.hypot(dx,dz);
  out.bank=-.14*(forward.x*side.z-forward.z*side.x)*12/Math.hypot(dx,dz);
 };
}

export function libertySkiEscort(raft,site){
 const patrol=libertySkiCircuit(raft,site);
 const forward=raft.route.end.clone().sub(raft.route.start).normalize();
 const side=new T.Vector3(-forward.z,0,forward.x);
 if((site.x-raft.pickupBerth.x)*side.x+(site.z-raft.pickupBerth.z)*side.z>0)side.negate();
 let following=false,vx=0,vz=0;
 return (dt,time,craft)=>{
  if(raft.awaitingPickup||!following){
   patrol(time,craft);vx=-Math.sin(craft.yaw)*craft.speed;vz=-Math.cos(craft.yaw)*craft.speed;
   following=!raft.awaitingPickup;
   return;
  }
  const remaining=Math.hypot(raft.x-raft.route.end.x,raft.z-raft.route.end.z);
  const openWater=T.MathUtils.smoothstep(remaining,20,90);
  const lateral=3+5*openWater,astern=10+4*openWater;
  const tx=raft.x-forward.x*astern+side.x*lateral,tz=raft.z-forward.z*astern+side.z*lateral;
  // Critically damped tracking in the raft's moving frame keeps cruise speed
  // matched while letting the ski ease into formation and settle at the dock.
  const rx=raft.velocity.x,rz=raft.velocity.z,k=1.15,decay=Math.exp(-k*dt);
  const ex=craft.x-(tx-rx*dt),ez=craft.z-(tz-rz*dt);
  const bx=vx-rx+k*ex,bz=vz-rz+k*ez;
  craft.x=tx+(ex+bx*dt)*decay;craft.z=tz+(ez+bz*dt)*decay;
  vx=rx+(vx-rx-k*bx*dt)*decay;vz=rz+(vz-rz-k*bz*dt)*decay;
  craft.speed=Math.hypot(vx,vz);
  const heading=craft.speed>.2?Math.atan2(-vx,-vz):raft.yaw;
  const turn=Math.atan2(Math.sin(heading-craft.yaw),Math.cos(heading-craft.yaw));
  craft.yaw+=turn*(1-Math.exp(-5*dt));
  craft.bank=T.MathUtils.damp(craft.bank,T.MathUtils.clamp(-turn*craft.speed*.035,-.24,.24),4,dt);
 };
}

export function seatRatRider(model,rear){
 const seat=new T.Group(),bones={};
 seat.add(model);model.traverse(o=>{if(o.isBone)bones[o.name]=o;if(o.isMesh){o.castShadow=o.receiveShadow=true;}});
 model.rotation.set(rear?-.29:-.25,Math.PI,0);
 seat.updateMatrixWorld(true);
 const hips=bones.Hips.getWorldPosition(new T.Vector3()),z=rear?.72:.12;
 model.position.add(new T.Vector3(0,rear?.87:.76,z).sub(hips));seat.updateMatrixWorld(true);
 for(const [side,sign] of [['Left',-1],['Right',1]]){
  const limb=(upper,lower,end,target,pole)=>solveLimb(bones[side+upper],bones[side+lower],bones[side+end],target,pole);
  limb('UpLeg','Leg','Foot',new T.Vector3(sign*.41,.26,z-.03),new T.Vector3(sign*.48,.61,z-.72));
  limb('Arm','ForeArm','Hand',new T.Vector3(sign*(rear?.20:.285),rear?1.13:.90,rear?.215:-.26),
     new T.Vector3(sign*.56,1.15,z-.04));
  // Close the driver's fingers around the grips and the passenger's around the waist.
  for(const finger of ['Index','Middle','Ring','Pinky'])for(let i=1;i<=3;i++){
   const joint=bones[side+'Hand'+finger+i];if(joint)joint.rotateX(.42);
  }
 }
 seat.updateMatrixWorld(true);model.traverse(o=>{if(o.isSkinnedMesh)o.computeBoundingSphere();});
 seat.name=rear?'Rat-man passenger':'Rat-man driver';return seat;
}

export function createLibertyRatSki(scene,template,raft,site,wave){
 const mesh=new T.Group();mesh.name='Liberty rat-men jet ski';mesh.rotation.order='YXZ';mesh.visible=false;
 mesh.add(template.clone(true));scene.add(mesh);
 const craft={mesh,jetski:true,x:0,z:0,yaw:0,speed:0,bank:0};
 const sample=libertySkiEscort(raft,site);
 let ready=false,loading=false,retry=0;
 async function load(){
  loading=true;
  try{
   const {scene:source}=await loadGLB('./assets/liberty-rat-riders');
   const passenger=cloneRig(source);
   mesh.add(seatRatRider(source,false),seatRatRider(passenger,true));ready=true;
  }catch(error){console.warn('Liberty rat riders failed to load',error);retry=15;}
  finally{loading=false;}
 }
 load();
 return {craft,update(dt,time,viewer){
  sample(dt,time,craft);const {x,z,yaw,bank}=craft;
  mesh.visible=ready&&Math.hypot(x-viewer.x,z-viewer.z)<170;
  retry-=dt;if(!ready&&!loading&&retry<=0&&Math.hypot(x-viewer.x,z-viewer.z)<170)load();
  if(!mesh.visible)return;
  const sx=Math.sin(yaw),cz=Math.cos(yaw);
  const bow=wave(x-sx,z-cz,time),stern=wave(x+sx,z+cz,time);
  mesh.position.set(x,(bow+stern)*.5+.035,z);
  mesh.rotation.set(Math.atan2(bow-stern,2),yaw,bank+.23*(wave(x+cz,z-sx,time)-wave(x-cz,z+sx,time)),'YXZ');
 }};
}
