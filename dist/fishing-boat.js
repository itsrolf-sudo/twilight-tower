import * as T from './vendor/three.module.js';
import {loadGLB} from './assets.js';
import {createSternWake} from './stern-wake.js';
import {advanceFishing,fishingPose,fishingHullContains,FISHING_ROUTE} from './fishing-route.js';

export async function createFishingBoat(scene,wave,loader=loadGLB){
 const [near,far]=await Promise.all([loader('./assets/fishing-near'),loader('./assets/fishing-far')]);
 let surface;near.scene.traverse(o=>{if(o.isMesh){surface=o.material;for(const map of [surface.map,surface.normalMap,surface.metalnessMap,surface.roughnessMap])if(map)map.anisotropy=4;o.receiveShadow=true;o.castShadow=false;}});
 far.scene.traverse(o=>{if(o.isMesh){o.material=surface;o.receiveShadow=true;}});
 // Source bow points +Z. World craft use -Z; retain the authored mesh and UVs.
 const normalize=model=>{const root=new T.Group();root.rotation.y=Math.PI;root.scale.setScalar(10/1.899794);root.position.y=-.68;root.add(model);return root;};
 const close=normalize(near.scene),distant=normalize(far.scene),lod=new T.LOD();
 lod.addLevel(close,0);lod.addLevel(distant,110,.15);
 const mesh=new T.Group();mesh.name='les-fishing-boat';mesh.add(lod);scene.add(mesh);
 const craft=fishingPose(Math.PI/2,{phase:Math.PI/2,speed:0,mesh});
 mesh.position.set(craft.x,wave(craft.x,craft.z,0),craft.z);mesh.rotation.y=craft.yaw;
 const wake=createSternWake(scene,4.5,1.35);
 const buoy={y:wave(craft.x,craft.z,0),vy:0,pitch:0,vp:0,roll:0,vr:0};
 let wakeTime=0,wasVisible=false;
 function update(dt,time,viewer,traffic=[]){
  const step=Math.max(0,Math.min(dt,.1));
  const aheadX=craft.x-Math.sin(craft.yaw)*8,aheadZ=craft.z-Math.cos(craft.yaw)*8;
  const occupied=traffic.some(v=>v&&Math.hypot(v.x-aheadX,v.z-aheadZ)<7);
  advanceFishing(craft,step,occupied?0:FISHING_ROUTE.speed);
  mesh.visible=Math.hypot(viewer.x-craft.x,viewer.z-craft.z)<420;
  if(!mesh.visible){if(wasVisible)wake.clear();wasVisible=false;return;}
  if(!wasVisible){buoy.y=wave(craft.x,craft.z,time);buoy.vy=buoy.vp=buoy.vr=0;wake.clear();}wasVisible=true;
  const fX=-Math.sin(craft.yaw),fZ=-Math.cos(craft.yaw),rX=Math.cos(craft.yaw),rZ=-Math.sin(craft.yaw);
  const steps=Math.max(1,Math.ceil(step*120)),h=step/steps;
  for(let i=0;i<steps;i++){
   const t=time-step+(i+1)*h;
   const front=wave(craft.x+fX*3.8,craft.z+fZ*3.8,t),back=wave(craft.x-fX*3.8,craft.z-fZ*3.8,t);
   const left=wave(craft.x-rX*1.25,craft.z-rZ*1.25,t),right=wave(craft.x+rX*1.25,craft.z+rZ*1.25,t);
   const y=(front+back+left+right)/4,pitch=Math.atan2(front-back,7.6),roll=-Math.atan2(right-left,2.5);
   buoy.vy+=((y-buoy.y)*16-buoy.vy*7)*h;buoy.y+=buoy.vy*h;
   buoy.vp+=((pitch-buoy.pitch)*13-buoy.vp*6)*h;buoy.pitch+=buoy.vp*h;
   buoy.vr+=((roll-buoy.roll)*11-buoy.vr*5)*h;buoy.roll+=buoy.vr*h;
  }
  mesh.position.set(craft.x,buoy.y,craft.z);mesh.rotation.set(buoy.pitch,craft.yaw,buoy.roll,'YXZ');
  // Freeze wake age with gameplay while sampling the same ocean clock as the hull.
  wakeTime+=step;wake.update(craft,wakeTime,time);
 }
 return {craft,mesh,reflectionModel:distant,update,
  blocked:(x,z,r=0)=>fishingHullContains(craft,x,z,r),
  reset(){craft.phase=Math.PI/2;craft.speed=0;fishingPose(craft.phase,craft);wake.clear();wasVisible=false;}
 };
}
