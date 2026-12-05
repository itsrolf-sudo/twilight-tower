// Apply platform motion before camera damping. Otherwise the camera trails by
// a frame-rate-dependent distance while the rider and deck move immediately.
export function carryRaftCamera(camera,raft,position,enabled=true){
 if(!enabled||!raft||!raft.supported(position))return false;
 camera.position.add(raft.carry);
 return true;
}
