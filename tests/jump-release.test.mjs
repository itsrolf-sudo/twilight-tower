import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createTraversal} from '../dist/traversal.js';
import {makeSurfaces,captureLandmarkCollision} from '../dist/traversal-surfaces.js';
import {createArrivalRaft,RAFT_DECK} from '../dist/arrival-raft.js';
import {geo} from '../dist/manhattan.js';
const group=new T.Group(),mesh=new T.Mesh(new T.BoxGeometry(10,20,10),new T.MeshBasicMaterial());mesh.position.y=10;group.add(mesh);const building={x:0,z:0,w:10,d:10,h:24};captureLandmarkCollision(group,building);const surfaces=makeSurfaces(()=>[building],()=>false,[]);
for(const fps of [30,60,144]){
 // Short drop beside a wall while the jump keys remain down must keep falling.
 const p=new T.Vector3(0,18,5.65),t=createTraversal(p,surfaces);assert(t.jump(0,true));assert.equal(t.state,'fall');for(let i=0;i<fps*3;i++){t.update(1/fps,{w:true,' ':true},0,i/fps,()=>0);assert(!t.climbing);}
 assert(p.y<2,'short jump must fall past the wall rather than attach');
 // A lost ledge cannot strand the character in a motionless climb state.
 let wall=true;const missing={...surfaces,wall:(...args)=>wall?surfaces.wall(...args):null};const q=new T.Vector3(0,10,5.65),c=createTraversal(q,missing);assert(c.tryGrab(0));wall=false;c.update(1/fps,{},0,0,()=>0);assert.equal(c.state,'fall');
 // Both sides, with the raft cruising and bobbing. Normal walking remains blocked by rails.
 for(const sign of [-1,1]){
  const wave=(x,z,time)=>.12*Math.sin(x*.1+time)+.06*Math.cos(z*.13+time),raft=createArrivalRaft(new T.Scene(),geo,wave),rider=raft.reset();for(let i=0;i<fps*5;i++)raft.update(1/fps,i/fps,rider);
  rider.copy(raft.mesh.localToWorld(new T.Vector3(sign*1.0,RAFT_DECK,.5)));
  const s={floor:raft.floor,blocked:raft.blocked,wall:()=>null,ceiling:()=>null,velocityAt:p=>raft.supported(p)?raft.velocity:null},tr=createTraversal(rider,s),yaw=raft.yaw-sign*Math.PI/2;
  for(let i=0;i<fps/5;i++){raft.update(1/fps,5+i/fps,rider,!tr.airborne);tr.update(1/fps,{w:true},yaw,5+i/fps,wave);}
  assert(tr.jump(yaw,true));for(let i=0;i<fps*3;i++){raft.update(1/fps,6+i/fps,rider,!tr.airborne&&!tr.swimming);tr.update(1/fps,{w:true,' ':true},yaw,6+i/fps,wave);}
  assert(tr.swimming,'side jump must reach the ocean');assert(!raft.supported(rider));
  const local=raft.mesh.worldToLocal(rider.clone());assert(Math.abs(local.x)>3,'side exit must clear hull');
  const from=raft.mesh.localToWorld(new T.Vector3(sign*2.30,RAFT_DECK+.2,.5)),away=raft.mesh.localToWorld(new T.Vector3(sign*2.32,RAFT_DECK+.2,.5)),deeper=raft.mesh.localToWorld(new T.Vector3(sign*2.28,RAFT_DECK+.2,.5));assert(!raft.blocked(from,away),'allow separation from an overlapping rail');assert(raft.blocked(from,deeper),'keep solid rail collision');
 }
}
console.log('PASS held-jump wall detachment, lost-ledge fall and both moving-raft side jumps at 30/60/144 FPS');
// Landing beside a roof edge may overlap the capsule margin, but not the actual wall.
for(const s of [surfaces,makeSurfaces(()=>[{x:0,z:0,w:10,d:10,h:24}],(b,x,z,r=0)=>Math.abs(x)<5+r&&Math.abs(z)<5+r,[])]){
 const from=new T.Vector3(0,18,5.2);assert(!s.blocked(from,new T.Vector3(0,18,5.22)),'can move away from wall clearance contact');assert(s.blocked(from,new T.Vector3(0,18,5.18)),'cannot move deeper into wall contact');assert(s.blocked(new T.Vector3(0,18,6),new T.Vector3(0,18,4)),'cannot cross solid wall');
}
console.log('PASS ordinary and landmark wall clearance permits escape but preserves solid collision');
