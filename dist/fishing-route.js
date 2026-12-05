// A closed, constant-speed circuit through the open canal in front of Eldridge landing.
export const FISHING_ROUTE=Object.freeze({x:735,z:4808,rx:10,rz:14,speed:2.1});
export function fishingPose(phase,out={}){
 const r=FISHING_ROUTE,c=Math.cos(phase),s=Math.sin(phase);
 out.x=r.x+r.rx*c;out.z=r.z+r.rz*s;
 out.yaw=Math.atan2(r.rx*s,-r.rz*c);return out;
}
export function advanceFishing(state,dt,target=FISHING_ROUTE.speed){
 // Bounded substeps avoid high-speed jumps after a background-tab stall.
 const elapsed=Math.max(0,Math.min(dt,.1)),steps=Math.max(1,Math.ceil(elapsed*120)),h=elapsed/steps;
 for(let i=0;i<steps;i++){
  state.speed+=(target-state.speed)*(1-Math.exp(-h*1.5));
  const r=FISHING_ROUTE,s=Math.sin(state.phase),c=Math.cos(state.phase);
  state.phase=(state.phase+state.speed*h/Math.hypot(r.rx*s,r.rz*c))%(Math.PI*2);
 }
 return fishingPose(state.phase,state);
}
export function fishingHullContains(craft,x,z,r=0){
 const dx=x-craft.x,dz=z-craft.z,c=Math.cos(craft.yaw),s=Math.sin(craft.yaw);
 return Math.abs(c*dx-s*dz)<1.7+r&&Math.abs(s*dx+c*dz)<5.1+r;
}
