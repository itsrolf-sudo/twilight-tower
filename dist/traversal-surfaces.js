import {walkwayFloor,walkwayBlocked,walkwayStep} from './rooftop-walkways.js';
import {indexCollisionMesh} from './collision-index.js';
import {bridgeFloor,bridgeBlocked,bridgeCeiling} from './skybridges.js';
import {environmentRoofBlocked,environmentRoofSurface} from './flooded-environment.js';
import * as T from './vendor/three.module.js';
const ray=new T.Raycaster(),normalMatrix=new T.Matrix3(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),normal=new T.Vector3(),edge=new T.Vector3();
const proxyMaterial=new T.MeshBasicMaterial({side:T.DoubleSide});
// Retain structural faces only. Fine trim, signs, particles and alternate LODs are excluded.
export function captureLandmarkCollision(group,building){group.updateWorldMatrix(true,true);const positions=[];
 function visit(o){if(o.isLOD){visit(o.levels[0].object);return;}if(o.isMesh&&o.material?.blending!==T.AdditiveBlending&&(!o.material?.transparent||o.material.opacity>=.08)&&!o.material?.userData?.animated){const p=o.geometry.attributes.position,index=o.geometry.index;if(p){const instanceMatrix=new T.Matrix4(),worldMatrix=new T.Matrix4();for(let instance=0;instance<(o.isInstancedMesh?o.count:1);instance++){if(o.isInstancedMesh){o.getMatrixAt(instance,instanceMatrix);worldMatrix.multiplyMatrices(o.matrixWorld,instanceMatrix);}else worldMatrix.copy(o.matrixWorld);const count=index?index.count:p.count;for(let i=0;i<count;i+=3){a.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(worldMatrix);b.fromBufferAttribute(p,index?index.getX(i+1):i+1).applyMatrix4(worldMatrix);c.fromBufferAttribute(p,index?index.getX(i+2):i+2).applyMatrix4(worldMatrix);normal.subVectors(b,a).cross(edge.subVectors(c,a));if(normal.lengthSq()<1e-12)continue;positions.push(...a,...b,...c);}}}}for(const child of o.children)visit(child);}
 visit(group);const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));geometry.computeVertexNormals();geometry.computeBoundingSphere();geometry.computeBoundingBox();building.traversalMesh=new T.Mesh(geometry,proxyMaterial);building.traversalMesh.updateMatrixWorld();indexCollisionMesh(building.traversalMesh);}
export function makeSurfaces(nearby,inside,docks,propBlocked=()=>false){
 function floor(x,z,ceiling){let y=environmentRoofSurface(x,z,ceiling);const plank=walkwayFloor(x,z,ceiling);if(plank!==null&&(y===null||plank>y))y=plank;const bridge=bridgeFloor(x,z,ceiling);if(bridge!==null&&(y===null||bridge>y))y=bridge;for(const d of docks)if(Math.abs(x-d.x)<d.w/2&&Math.abs(z-d.z)<d.d/2&&(d.height??3)<=ceiling)y=Math.max(y??-Infinity,d.height??3);for(const item of nearby(x,z,100)){if(item.traversalMesh){ray.set(new T.Vector3(x,ceiling,z),new T.Vector3(0,-1,0));ray.far=Math.max(1,ceiling+5);for(const hit of ray.intersectObject(item.traversalMesh,false)){if(hit.face.normal.y>.6&&(y===null||hit.point.y>y)){y=hit.point.y;break;}}}else{const top=item.h-4;if(top<=ceiling&&inside(item,x,z)&& (y===null||top>y))y=top;}}return y;}
 function wall(pos,direction,max=1.4,height=1.1){let best=null;const origin=pos.clone().add(new T.Vector3(0,height,0));for(const item of nearby(pos.x,pos.z,100)){if(item.traversalMesh){ray.set(origin,direction);ray.far=max;for(const hit of ray.intersectObject(item.traversalMesh,false)){if(Math.abs(hit.face.normal.y)>.92)continue;const n=hit.face.normal.clone();if(n.dot(direction)>0)n.negate();if(!best||hit.distance<best.distance)best={point:hit.point.clone(),normal:n,building:item,distance:hit.distance};break;}}else if(origin.y<item.h-3.4&&origin.y>-3){const p=item.p??[[item.x-item.w/2,item.z-item.d/2],[item.x+item.w/2,item.z-item.d/2],[item.x+item.w/2,item.z+item.d/2],[item.x-item.w/2,item.z+item.d/2]];for(let i=0;i<p.length;i++){const v=p[i],w=p[(i+1)%p.length],ex=w[0]-v[0],ez=w[1]-v[1],den=direction.x*ez-direction.z*ex;if(Math.abs(den)<1e-8)continue;const ax=v[0]-origin.x,az=v[1]-origin.z,t=(ax*ez-az*ex)/den,u=(ax*direction.z-az*direction.x)/den;if(t<0||t>max||u<0||u>1||best&&t>=best.distance)continue;const n=new T.Vector3(ez,0,-ex).normalize();if(n.dot(direction)>0)n.negate();best={point:origin.clone().addScaledVector(direction,t),normal:n,building:item,distance:t};}}}return best;}
 // Explicit grab searches around the capsule, not just the camera center ray.
 function grab(pos,yaw,frontOnly=false){let best=null,score=Infinity;const offsets=frontOnly?[0,-.35,.35,-.7,.7]:[0,-.35,.35,-.7,.7,-1.1,1.1,-1.57,1.57,-2.1,2.1,Math.PI];for(const offset of offsets){const direction=new T.Vector3(-Math.sin(yaw+offset),0,-Math.cos(yaw+offset));for(const height of[1.1,.65,1.55]){const hit=wall(pos,direction,1.65,height);if(!hit)continue;const target=climbPosition(pos,hit);if(blocked(pos,target))continue;if(nearby(target.x,target.z,8).some(b=>b!==hit.building&&!b.traversalMesh&&target.y<b.h-4-.1&&inside(b,target.x,target.z,.3)))continue;const cost=hit.distance+Math.abs(offset)*.08;if(cost<score){score=cost;best=hit;}}}return best;}
 // Keep the whole standing body outside tapered walls, not only the chest ray.
 function climbPosition(pos,hit){const n=hit.normal,flat=Math.hypot(n.x,n.z),result=pos.clone();if(flat<.01)return result;
 const offset=.46+Math.max(0,n.y*(hit.point.y-pos.y),n.y*(hit.point.y-pos.y-1.75))/flat;
 result.x=hit.point.x+n.x/flat*offset;result.z=hit.point.z+n.z/flat*offset;return result;}
 // Move around shallow projecting ledges before resuming ascent. Each leg of
 // the route is swept separately; never snap through the underside of a cornice.
 function mantleRoute(from,target){
  for(const clearance of[.08,.6,1.45,2.]){const apex=target.y+clearance,lift=new T.Vector3(from.x,apex,from.z),over=new T.Vector3(target.x,apex,target.z);
   if(!blocked(from,lift)&&!blocked(lift,over)&&!blocked(over,target))return apex;
  }return null;
 }
 function climbAdvance(from,candidate,hit,step=.04){
  const target=climbPosition(candidate,hit);if(!blocked(from,target))return target;
  if(candidate.y<=from.y)return null;
  const n=hit.normal.clone();n.y=0;n.normalize();
  for(let offset=.12;offset<=1.56;offset+=.12){const outside=target.clone().addScaledVector(n,offset),retreat=outside.clone();retreat.y=from.y;
   if(blocked(from,retreat)||blocked(retreat,outside))continue;
   const distance=from.distanceTo(retreat),next=distance>step?from.clone().lerp(retreat,step/distance):outside;
   if(!blocked(from,next))return next;
  }return null;
 }
 function blocked(from,to,r=.36,height=1.75){
  if(walkwayBlocked(to.x,to.y,to.z,r,height)||bridgeBlocked(to.x,to.y,to.z,r,height)||environmentRoofBlocked(to.x,to.z,r,to.y,height)||(to.y<2&&propBlocked(to.x,to.z,r)))return true;
  const delta=new T.Vector3().subVectors(to,from),distance=delta.length(),swept=new T.Box3(new T.Vector3(Math.min(from.x,to.x)-r,Math.min(from.y,to.y),Math.min(from.z,to.z)-r),new T.Vector3(Math.max(from.x,to.x)+r,Math.max(from.y,to.y)+height,Math.max(from.z,to.z)+r));
  if(distance>1e-5)delta.divideScalar(distance);
  for(const item of nearby(to.x,to.z,100)){
   if(!item.traversalMesh){if(to.y<item.h-4-.06&&to.y+height>-4&&inside(item,to.x,to.z,r)){
    const polygon=item.p??[[item.x-item.w/2,item.z-item.d/2],[item.x+item.w/2,item.z-item.d/2],[item.x+item.w/2,item.z+item.d/2],[item.x-item.w/2,item.z+item.d/2]];
    const clearance=q=>Math.min(...polygon.map((a,i)=>{const b=polygon[(i+1)%polygon.length],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((q.x-a[0])*dx+(q.z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(q.x-a[0]-t*dx,q.z-a[1]-t*dz);}));
    if(!inside(item,from.x,from.z)&&!inside(item,to.x,to.z)&&clearance(to)>clearance(from)+1e-7)continue;
    return true;
   }continue;}
   const mesh=item.traversalMesh;if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox();if(!swept.intersectsBox(mesh.geometry.boundingBox))continue;
   // A jump may descend beside an edge with its capsule slightly overlapping
   // the clearance margin. Allow outward separation, never entering the solid.
   const separating=(hit,h)=>{
    const n=hit.face.normal,old=n.x*(from.x-hit.point.x)+n.y*(from.y+h-hit.point.y)+n.z*(from.z-hit.point.z);
    return old>=-1e-5&&n.dot(delta)>1e-6;
   };
   const stairContact=(hit,h)=>{if(!item.explorable||h>=.1)return false;if(hit.face.normal.y>.85)return true;const support=floor(hit.point.x+delta.x*.025,hit.point.z+delta.z*.025,to.y+.35);return support!==null&&support>=hit.point.y-.02&&support<=to.y+.35;};
   // Radial clearance includes diagonal edges and lower/upper body contacts.
   for(const h of[.08,height*.5,height-.05])for(let i=0;i<8;i++){
    const angle=i*Math.PI/4;ray.set(new T.Vector3(to.x,to.y+h,to.z),new T.Vector3(Math.cos(angle),0,Math.sin(angle)));ray.far=r;
    if(ray.intersectObject(mesh,false).some(hit=>Math.abs(hit.face.normal.y)<.85&&!stairContact(hit,h)&&!separating(hit,h)))return true;
   }
   if(distance<=1e-5)continue;
   // Sweep the actual 3D motion, including the capsule perimeter under overhangs.
   for(const h of[.04,height*.5,height])for(let i=-1;i<8;i++){
    const angle=i*Math.PI/4,dx=i<0?0:Math.cos(angle)*r,dz=i<0?0:Math.sin(angle)*r;
    ray.set(new T.Vector3(from.x+dx,from.y+h,from.z+dz),delta);ray.far=distance+.001;
    if(ray.intersectObject(mesh,false).some(hit=>!stairContact(hit,h)&&Math.abs(hit.face.normal.dot(delta))>1e-5&&!separating(hit,h)))return true;
   }
  }return false;
 }
 function ceiling(pos,max=2){let result=bridgeCeiling(pos.x,pos.y,pos.z);if(result!==null&&result>pos.y+max)result=null;for(const item of nearby(pos.x,pos.z,100)){if(!item.traversalMesh)continue;ray.set(new T.Vector3(pos.x,pos.y+.12,pos.z),new T.Vector3(0,1,0));ray.far=max;for(const hit of ray.intersectObject(item.traversalMesh,false)){if(hit.face.normal.y<-.6&&(result===null||hit.point.y<result))result=hit.point.y;}}return result;}
 function cameraDistance(origin,destination){const delta=destination.clone().sub(origin),max=delta.length();if(max<.001)return max;delta.normalize();let distance=max;for(const item of nearby(origin.x,origin.z,100)){if(!item.traversalMesh)continue;ray.set(origin,delta);ray.far=max;const hit=ray.intersectObject(item.traversalMesh,false)[0];if(hit)distance=Math.min(distance,Math.max(.35,hit.distance-.2));}return distance;}
 return {stepSurface:walkwayStep,floor,wall,grab,climbPosition,climbAdvance,mantleRoute,blocked,ceiling,cameraDistance};
}
