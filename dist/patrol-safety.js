import {arrivalRoute} from './arrival-raft.js';
export const DRONE_COUNT=30;
export const APPROACH_CLEARANCE=140;
export function createApproachGuard(geo){
 const route=arrivalRoute(geo),a=route.start,b=route.end,dx=b.x-a.x,dz=b.z-a.z,length2=dx*dx+dz*dz;
 return {route,distance(x,z){const t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/length2));return Math.hypot(x-a.x-dx*t,z-a.z-dz*t);},allows(x,z,margin=0){return this.distance(x,z)>APPROACH_CLEARANCE+margin;}};
}
export function patrolProfile(index){const seed=(Math.sin(index*91.7+3.1)+1)*.5;return {rx:17+seed*5,rz:13+(index*7%10),speed:3.2+seed*2.2,rate:.11+seed*.12,phase:index*2.399963,altitude:17+(index*11%22),bob:1.2+seed*1.4};}
export function patrolTarget(drone,time,target){const p=drone.patrol||patrolProfile(drone.angle||0),t=time*p.rate+p.phase;return target.set(drone.home.x+Math.sin(t)*p.rx+Math.sin(t*1.71)*2,drone.home.y+Math.sin(t*.73)*p.bob,drone.home.z+Math.cos(t*.83)*p.rz);}
