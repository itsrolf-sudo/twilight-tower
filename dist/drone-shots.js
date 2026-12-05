import * as T from './vendor/three.module.js';
// Fixed pool: three shared draw batches, no per-shot geometry or lights.
export function createDroneShots(scene,capacity=16){
 const material=color=>new T.MeshBasicMaterial({color,transparent:true,opacity:.85,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
 const core=new T.InstancedMesh(new T.CylinderGeometry(1,1,1,5),material(0xffe9bd),capacity),glow=new T.InstancedMesh(core.geometry,material(0xe87536),capacity),flash=new T.InstancedMesh(new T.SphereGeometry(1,8,6),material(0xffcd79),capacity);
 for(const mesh of[core,glow,flash]){mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);}
 const slots=Array.from({length:capacity},()=>({life:0,start:new T.Vector3(),end:new T.Vector3(),direction:new T.Vector3(),distance:0}));let cursor=0;
 const object=new T.Object3D(),up=new T.Vector3(0,1,0),color=new T.Color();
 return {fire(start,end){const s=slots[cursor++%capacity];s.start.copy(start);s.end.copy(end);s.direction.subVectors(end,start);s.distance=s.direction.length();s.direction.normalize();s.life=.18;},clear(){for(const s of slots)s.life=0;for(const mesh of[core,glow,flash])mesh.count=0;},update(dt){let n=0,f=0;for(const s of slots){if(s.life<=0)continue;s.life=Math.max(0,s.life-dt);if(!s.life)continue;const age=.18-s.life,fade=s.life/.18;
 // A bright leading segment and fading wake communicate travel direction.
 const head=Math.min(s.distance,age*650),length=Math.min(head,Math.max(2,s.distance*.22)),tail=Math.max(0,head-length);
 object.quaternion.setFromUnitVectors(up,s.direction);object.position.copy(s.start).addScaledVector(s.direction,(head+tail)/2);object.scale.set(.027,Math.max(.01,head-tail),.027);object.updateMatrix();core.setMatrixAt(n,object.matrix);core.setColorAt(n,color.setScalar(fade));object.scale.x=object.scale.z=.075;object.updateMatrix();glow.setMatrixAt(n,object.matrix);glow.setColorAt(n,color.setScalar(fade*.45));n++;
 if(age<.085){const intensity=1-age/.085;object.position.copy(s.start);object.scale.set(.23*intensity,.40*intensity,.23*intensity);object.updateMatrix();flash.setMatrixAt(f,object.matrix);flash.setColorAt(f,color.setScalar(intensity));f++;}
 }core.count=glow.count=n;flash.count=f;for(const mesh of[core,glow,flash]){mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}},get active(){return slots.filter(s=>s.life>0).length;}};
}
