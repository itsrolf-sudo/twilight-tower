import * as T from './vendor/three.module.js';
export function waterIntersection(origin,direction,time,wave,maxDistance=220){
 const height=t=>origin.y+direction.y*t-wave(origin.x+direction.x*t,origin.z+direction.z*t,time);
 let previous=height(0);if(previous<=0)return null;
 for(let distance=.5;distance<=maxDistance;distance+=.5){const next=height(distance);if(next<=0&&previous>0){let lo=distance-.5,hi=distance;for(let i=0;i<12;i++){const mid=(lo+hi)/2;if(height(mid)>0)lo=mid;else hi=mid;}return (lo+hi)/2;}previous=next;}return null;
}
export function buildingIntersection(origin,direction,b,maxDistance=220){
 if(b.explorable&&b.traversalMesh){const hit=new T.Raycaster(origin,direction,.05,maxDistance).intersectObject(b.traversalMesh,false)[0];return hit?.distance??null;}
 if(b.tiers?.length>1){let nearest=maxDistance;for(const tier of b.tiers){const hit=buildingIntersection(origin,direction,{...b,tiers:null,p:tier.p,bottom:tier.bottom,h:tier.top+4},nearest);if(hit!==null)nearest=hit;}return nearest<maxDistance?nearest:null;}

 const polygon=b.p??[[b.x-b.w/2,b.z-b.d/2],[b.x+b.w/2,b.z-b.d/2],[b.x+b.w/2,b.z+b.d/2],[b.x-b.w/2,b.z+b.d/2]];let nearest=maxDistance;
 for(let i=0;i<polygon.length;i++){const a=polygon[i],c=polygon[(i+1)%polygon.length],ex=c[0]-a[0],ez=c[1]-a[1],den=direction.x*ez-direction.z*ex;if(Math.abs(den)<1e-8)continue;const ax=a[0]-origin.x,az=a[1]-origin.z,t=(ax*ez-az*ex)/den,u=(ax*direction.z-az*direction.x)/den,y=origin.y+direction.y*t;if(t>.05&&t<nearest&&u>=0&&u<=1&&y>=(b.bottom??-4)&&y<=b.h-4)nearest=t;}
 if(Math.abs(direction.y)>1e-8){const t=(b.h-4-origin.y)/direction.y;if(t>.05&&t<nearest){const x=origin.x+direction.x*t,z=origin.z+direction.z*t;let inside=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],c=polygon[j];if(((a[1]>z)!==(c[1]>z))&&x<(c[0]-a[0])*(z-a[1])/(c[1]-a[1])+a[0])inside=!inside;}if(inside)nearest=t;}}
 return nearest<maxDistance?nearest:null;
}
