import * as T from './vendor/three.module.js';

export function clearHullSegment(a,b,blocked){
 const steps=Math.max(1,Math.ceil(a.distanceTo(b)));
 for(let i=0;i<=steps;i++){const t=i/steps;if(blocked(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,6))return false;}
 return true;
}
export function harborPatrolLane(route,blocked){
 const forward=route.end.clone().sub(route.start).normalize();
 const side=new T.Vector3(-forward.z,0,forward.x);
 for(const offset of [34,-34,48,-48,65,-65]){
  const point=t=>route.start.clone().lerp(route.end,t).addScaledVector(side,offset);
  for(const end of [.91,.78,.62]){
   const lane=[point(.25),point(end)];if(clearHullSegment(...lane,blocked))return lane;
  }
 }
 return null;
}
export function cityPatrolLane(streets,anchor,blocked){
 const distance=p=>(p[0]-anchor.x)**2+(p[1]-anchor.z)**2;
 const ordered=streets.filter(s=>s.p.length>=2&&s.p[0][1]>0).sort((a,b)=>distance(a.p[0])-distance(b.p[0]));
 const vector=p=>new T.Vector3(p[0],0,p[1]);
 const clear=points=>points.slice(1).every((p,i)=>clearHullSegment(points[i],p,blocked));
 for(const street of ordered){
  const lane=street.p.map(vector);if(lane[0].distanceTo(lane.at(-1))<55||!clear(lane))continue;
  const visited=new Set([street.id]);
  // Follow connected street segments, always checking the real hull corridor.
  for(let leg=0;leg<4;leg++){
   const end=lane.at(-1);
   const next=ordered.find(s=>!visited.has(s.id)&&[s.p[0],s.p.at(-1)].some(p=>Math.hypot(end.x-p[0],end.z-p[1])<1)&&clear(s.p.map(vector)));
   if(!next)break;
   const points=next.p.map(vector);if(end.distanceTo(points[0])>1)points.reverse();
   if(!clearHullSegment(end,points[1],blocked))break;
   visited.add(next.id);lane.push(...points.slice(1));
  }
  return lane;
 }
 return null;
}
