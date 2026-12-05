import * as T from './vendor/three.module.js';
import {buildingIntersection} from './shot-intersections.js';

// Sweep the cabin corners as well as the center so a banking shuttle can
// catch a parapet or enter the water nose-first between simulation frames.
export function shuttleImpactDetector(nearby,wave){
 const samples=[new T.Vector3()];
 for(const x of [-1.42,1.42])for(const y of [-.32,2.22])for(const z of [-3.56,3.56])samples.push(new T.Vector3(x,y,z));
 const a=new T.Vector3(),b=new T.Vector3(),direction=new T.Vector3(),origin=new T.Vector3();
 return function detect(before,after,time,dt){
  a.setFromMatrixPosition(before);b.setFromMatrixPosition(after);
  const buildings=nearby((a.x+b.x)/2,(a.z+b.z)/2,6.5+a.distanceTo(b)/2);
  let earliest=Infinity,result=null;
  for(const sample of samples){
   a.copy(sample).applyMatrix4(before);b.copy(sample).applyMatrix4(after);
   direction.subVectors(b,a);const length=direction.length();if(length<1e-7)continue;
   direction.divideScalar(length);origin.copy(a).addScaledVector(direction,-.08);
   for(const building of buildings){
    const distance=buildingIntersection(origin,direction,building,length+.08001);
    if(distance===null)continue;
    const fraction=Math.max(0,(distance-.08)/length);
    if(fraction>=earliest)continue;
    earliest=fraction;
    result={kind:'building',point:a.clone().addScaledVector(direction,length*fraction)};
   }
   if(b.y>wave(b.x,b.z,time))continue;
   let lo=0,hi=1;
   for(let i=0;i<10;i++){
    const f=(lo+hi)/2,x=a.x+(b.x-a.x)*f,z=a.z+(b.z-a.z)*f;
    if(a.y+(b.y-a.y)*f>wave(x,z,time-dt+dt*f))lo=f;else hi=f;
   }
   if(hi<earliest){earliest=hi;const point=a.clone().lerp(b,hi);point.y=wave(point.x,point.z,time-dt+dt*hi);result={kind:'water',point};}
  }
  return result;
 };
}
