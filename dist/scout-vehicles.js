import * as T from './vendor/three.module.js';
import {localPath} from './scout-navigation.js';
export function createScoutVehicles(vehicles,surfaces,wave,playerVehicle){
 const free=v=>v.jetski&&!v.arrivalSupply&&v!==playerVehicle()&&v.scoutOwner==null;
 return {nearest(p){return vehicles.filter(free).filter(v=>Math.hypot(v.x-p.x,v.z-p.z)<120).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];},
 board(a,v,end,time){if(!free(v)||Math.hypot(a.p.x-v.x,a.p.z-v.z)>3||Math.abs(a.p.y-v.mesh.position.y)>3)return false;const start=new T.Vector3(v.x,wave(v.x,v.z,time)-.5,v.z),collision={...surfaces,blocked:(from,to)=>surfaces.blocked(from,to,1.15,1.5)};const path=localPath(start,end,collision,{water:true,wave,time,limit:2400});if(!path)return false;v.scoutOwner=a.id;a.boat=v;a.boatPath=path;a.boatStall=0;a.path=[];a.traversal.reset();return true;},
 release(a){if(!a.boat)return;const v=a.boat;v.speed=0;delete v.scoutOwner;a.boat=null;a.boatPath=[];a.controller.setRiding(false);a.traversal.reset();},
 update(a,dt,time){const v=a.boat;if(!v)return false;const end=a.boatPath[0];if(!end)return true;const dx=end.x-v.x,dz=end.z-v.z,distance=Math.hypot(dx,dz);if(distance<1){a.boatPath.shift();if(!a.boatPath.length)return true;}
 const heading=Math.atan2(-dx,-dz),turn=Math.atan2(Math.sin(heading-v.yaw),Math.cos(heading-v.yaw));v.yaw+=T.MathUtils.clamp(turn,-dt*1.4,dt*1.4);const speed=Math.min(16,Math.max(1,distance*1.5))*Math.max(.1,Math.cos(turn));v.speed=T.MathUtils.damp(v.speed||0,speed,1.5,dt);const from=new T.Vector3(v.x,wave(v.x,v.z,time)-.5,v.z),to=from.clone().add(new T.Vector3(-Math.sin(v.yaw)*v.speed*dt,0,-Math.cos(v.yaw)*v.speed*dt));if(!surfaces.blocked(from,to,1.15,1.5)){v.x=to.x;v.z=to.z;a.boatStall=0;}else{v.speed=0;a.boatStall+=dt;}a.p.set(v.x,wave(v.x,v.z,time)+.7,v.z);a.yaw=v.yaw;a.state='Jet Ski';a.controller.setRiding(true);return a.boatStall>3;}
 };
}
