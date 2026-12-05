import * as T from './vendor/three.module.js';
const v=()=>new T.Vector3();
function aim(bone,child,target){
 const q=bone.getWorldQuaternion(new T.Quaternion());
 const current=child.getWorldPosition(v()).sub(bone.getWorldPosition(v())).normalize();
 const desired=target.clone().sub(bone.getWorldPosition(v())).normalize();
 const delta=new T.Quaternion().setFromUnitVectors(current,desired);
 const parent=bone.parent.getWorldQuaternion(new T.Quaternion()).invert();
 bone.quaternion.copy(parent.multiply(delta.multiply(q)));bone.updateWorldMatrix(false,true);
}
export function solveLimb(upper,lower,end,target,pole){
 if(!upper||!lower||!end)return;
 const a=upper.getWorldPosition(v()),b=lower.getWorldPosition(v()),c=end.getWorldPosition(v());
 const l1=a.distanceTo(b),l2=b.distanceTo(c),direction=target.clone().sub(a);
 const distance=T.MathUtils.clamp(direction.length(),Math.abs(l1-l2)+.0001,l1+l2-.0001);direction.normalize();
 const perpendicular=pole.clone().sub(a);perpendicular.addScaledVector(direction,-perpendicular.dot(direction)).normalize();
 const along=(l1*l1-l2*l2+distance*distance)/(2*distance);
 const height=Math.sqrt(Math.max(0,l1*l1-along*along));
 const elbow=a.clone().addScaledVector(direction,along).addScaledVector(perpendicular,height);
 aim(upper,lower,elbow);aim(lower,end,a.clone().addScaledVector(direction,distance));
}
