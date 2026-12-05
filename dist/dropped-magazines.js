import * as T from './vendor/three.module.js';

// The rendered piece shares the held magazine's geometry and materials. Its
// physics origin is the center of the magazine, independent of the rifle pivot.
export function createDroppedMagazines(scene,floor,platformAt=()=>null){
 const bodies=[],limit=8,normal=new T.Vector3();
 const basis=new T.Matrix4(),axis=new T.Vector3(),forward=new T.Vector3(),side=new T.Vector3(),turn=new T.Quaternion();
 function remove(body){body.mesh.removeFromParent();}
 function drop(source,motion){
  if(bodies.length===limit)remove(bodies.shift());
  const copy=source.clone(true),mesh=new T.Group();
  copy.visible=true;copy.position.set(0,0,0);copy.quaternion.identity();copy.scale.setScalar(1);
  const bounds=new T.Box3().setFromObject(copy),center=bounds.getCenter(new T.Vector3());
  copy.position.copy(center).negate();mesh.add(copy);scene.add(mesh);
  source.updateWorldMatrix(true,false);
  mesh.position.copy(center).applyMatrix4(source.matrixWorld);
  source.getWorldQuaternion(mesh.quaternion);source.getWorldScale(mesh.scale);
  const v=new T.Vector3(-.32,-.45,.12).applyQuaternion(mesh.quaternion).add(motion);
  bodies.push({mesh,v,half:bounds.getSize(new T.Vector3()).multiply(mesh.scale).multiplyScalar(.5),
   spin:new T.Vector3(2.1,-1.8,4.2),age:0,rest:false});
 }
 function extent(b,n){
  basis.makeRotationFromQuaternion(b.mesh.quaternion);const m=basis.elements,h=b.half;
  if(n){const support=i=>Math.abs(n.x*m[i]+n.y*m[i+1]+n.z*m[i+2]);return (support(0)*h.x+support(4)*h.y+support(8)*h.z)/n.y;}
  return Math.abs(m[1])*h.x+Math.abs(m[5])*h.y+Math.abs(m[9])*h.z;
 }
 function step(b,dt){
  const p=b.mesh.position,oldY=p.y;
  b.v.y-=9.81*dt;p.addScaledVector(b.v,dt);
  axis.copy(b.spin);const speed=axis.length();
  if(speed>.001)b.mesh.quaternion.premultiply(turn.setFromAxisAngle(axis.multiplyScalar(1/speed),speed*dt));
  const y=floor(p.x,p.z,oldY+.08);
  if(y==null||p.y-extent(b)>y)return;
  const r=.05,sample=(x,z)=>{const h=floor(x,z,y+.15);return h!=null&&Math.abs(h-y)<.15?h:y;};
  normal.set(sample(p.x-r,p.z)-sample(p.x+r,p.z),2*r,sample(p.x,p.z-r)-sample(p.x,p.z+r)).normalize();
  const approach=b.v.dot(normal);
  p.y=y+extent(b,normal);
  if(approach<-.65){b.v.addScaledVector(normal,-1.22*approach).multiplyScalar(.65);b.spin.multiplyScalar(.56);return;}
  // Rotate onto a broad side while preserving the direction of the long edge.
  forward.set(0,1,0).applyQuaternion(b.mesh.quaternion).projectOnPlane(normal);
  if(forward.lengthSq()<.0001)forward.set(1,0,0).projectOnPlane(normal);
  forward.normalize();side.crossVectors(normal,forward).normalize();
  axis.set(1,0,0).applyQuaternion(b.mesh.quaternion);
  const face=axis.dot(normal)<0?-1:1;axis.copy(normal).multiplyScalar(face);side.multiplyScalar(face);
  basis.makeBasis(axis,forward,side);turn.setFromRotationMatrix(basis);
  b.mesh.quaternion.slerp(turn,1-Math.exp(-20*dt));p.y=y+extent(b,normal);
  b.v.projectOnPlane(normal);const slide=b.v.length();if(slide>0)b.v.multiplyScalar(Math.max(0,1-6*dt/slide));b.spin.multiplyScalar(Math.exp(-30*dt));
  if(b.v.lengthSq()<.002&&b.mesh.quaternion.angleTo(turn)<.025){
   b.mesh.quaternion.copy(turn);p.y=y+b.half.x/normal.y;b.rest=true;
   const deck=platformAt(p.x,p.z,y);if(deck)deck.attach(b.mesh);
  }
 }
 return {drop,update(dt){
  for(let i=bodies.length-1;i>=0;i--){
   const b=bodies[i];b.age+=dt;
   if(b.age>75||b.mesh.position.y < -5&&!b.rest){remove(b);bodies.splice(i,1);continue;}
   if(!b.rest){const steps=Math.ceil(dt*90);for(let n=0;n<steps&&!b.rest;n++)step(b,dt/steps);}
  }
 },clear(){bodies.forEach(remove);bodies.length=0;}};
}
