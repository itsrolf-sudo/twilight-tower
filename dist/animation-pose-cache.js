// AnimationMixer intentionally skips unchanged properties. Restore its last
// evaluated pose (not the bind pose) before sampling, so procedural IK and
// blending cannot replace held keyframes or accumulate into the next sample.
export function createAnimationPoseCache(objects){
 const entries=[...new Set(objects)].map(object=>({object,position:object.position.clone(),quaternion:object.quaternion.clone(),scale:object.scale.clone()}));
 return {
  restore(){for(const e of entries){e.object.position.copy(e.position);e.object.quaternion.copy(e.quaternion);e.object.scale.copy(e.scale);}},
  capture(){for(const e of entries){e.position.copy(e.object.position);e.quaternion.copy(e.object.quaternion);e.scale.copy(e.object.scale);}}
 };
}
