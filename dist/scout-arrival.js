import {passengerJump as jump} from './passenger-motion.js';
import * as T from './vendor/three.module.js';
import {RAFT_DECK} from './arrival-raft.js';

// One existing actor rides in raft-local space, then uses normal traversal physics.
export function createScoutArrival(actor,{raft,dock,links,building},surfaces,wave){
 const berth=new T.Vector3(.65,RAFT_DECK,-2.35),bow=new T.Vector3(0,RAFT_DECK,-3.4);
 const landing=new T.Vector3(dock.x,dock.height,dock.z+dock.d/2-1.2);
 const route=[landing,new T.Vector3(dock.x,dock.height,dock.z+1.8),links[0].start.clone(),...links.map(l=>l.end.clone())];
 let phase='ride',index=0,recovery=0,jumpFrame=jump.start,gestureTime=0;
 const pose=frame=>actor.controller.setArrivalJumpTime?.(frame===null?null:(frame-jump.start)/jump.fps);
 const target=new T.Vector3(),old=new T.Vector3();
 function reset(){actor.controller.setArrivalGestureTime?.(null);gestureTime=0;actor.arrivalVoiceManaged=false;actor.arrivalVoiceStarted=false;pose(null);jumpFrame=jump.start;phase='ride';index=0;recovery=0;actor.arrivalActive=true;actor.arrivalDockReached=false;actor.arrivalRoofReached=false;actor.greenhouseRoofReached=false;actor.state='RaftRide';actor.roof=null;actor.path=[];actor.edges=[];actor.navJob=null;actor.traversal.reset();actor.p.copy(raft.mesh.localToWorld(berth.clone()));actor.yaw=raft.yaw;actor.controller.root.position.copy(actor.p);actor.controller.root.rotation.copy(raft.mesh.rotation);actor.gaitTravel=0;}
 function finish(){pose(null);actor.arrivalRoofReached=true;actor.arrivalActive=false;actor.state=actor.provoked?'Combat':'Explore';actor.roof=building;actor.lastSafe=actor.p.clone();actor.path=[];actor.edges=[];actor.think=0;actor.motion=0;}
 return {reset,update(a,dt,time,player){
  if(a!==actor||!a.arrivalActive||a.dead)return false;
  if(a.provoked){a.controller.setArrivalGestureTime?.(null);pose(null);a.arrivalActive=false;a.think=0;return false;}
  old.copy(a.p);
  if(phase==='ride'){
   a.p.copy(raft.mesh.localToWorld(target.copy(berth)));a.yaw=raft.yaw;a.state='RaftRide';a.velocity.copy(raft.velocity);
   if(a.authoredPassenger){
    const remaining=Math.hypot(raft.route.end.x-raft.mesh.position.x,raft.route.end.z-raft.mesh.position.z);
    if(remaining<.092||raft.arrived){
     jumpFrame=Math.min(jump.push,jumpFrame+dt*jump.fps);pose(jumpFrame);
     if(raft.arrived){
      a.traversal.reset();phase='jump';index=0;jumpFrame=jump.push;pose(jumpFrame);
      const drift=target.copy(landing).sub(a.p).setY(0).normalize().multiplyScalar(5.7);
      a.traversal.launch(5.5,drift);
     }
    }
    if(phase==='ride')return true;
   }else{
    if(raft.arrived){phase='bow';a.traversal.reset();}
    return true;
   }
  }
  if(phase==='gesture'){
   a.state='ArrivalGesture';
   if(a.arrivalVoiceManaged&&!a.arrivalVoiceStarted&&!a.arrivalVoiceMuted)return true;
   a.controller.setArrivalGestureTime(gestureTime);
   target.copy(route[1]);
   const distance=Math.hypot(target.x-a.p.x,target.z-a.p.z);
   if(distance>.25)a.yaw=Math.atan2(a.p.x-target.x,a.p.z-target.z);
   a.traversal.update(dt,{w:distance>.25&&player.distanceTo(a.p)>1.2,walkSpeed:1.8},a.yaw,time,wave);
   a.velocity.copy(a.p).sub(old).divideScalar(Math.max(dt,.001));
   gestureTime+=dt;
   if(gestureTime>=a.controller.arrivalGestureDuration){
    a.controller.setArrivalGestureTime(null);phase='route';index=1;
   }
   return true;
  }
  if(phase==='bow'){target.copy(bow);raft.mesh.localToWorld(target);a.state='Disembark';}
  else {target.copy(route[index]);a.state=phase==='jump'?'Disembark':'ArrivalRoute';}
  const horizontal=Math.hypot(target.x-a.p.x,target.z-a.p.z);
  if(horizontal<.22&&!a.traversal.airborne&&Math.abs(target.y-a.p.y)<.4){
   if(phase==='bow'){
    phase='jump';index=0;target.copy(landing);a.yaw=Math.atan2(a.p.x-target.x,a.p.z-target.z);
    const drift=target.clone().sub(a.p).setY(0).normalize().multiplyScalar(4.6);a.traversal.launch(4.8,drift);
   }else if(phase==='jump'){phase='route';recovery=.35;index=1;target.copy(route[index]);}
   else if(++index>=route.length){finish();return false;}else target.copy(route[index]);
  }
  a.yaw=Math.atan2(a.p.x-target.x,a.p.z-target.z);
  // Yield to the player at the gangway instead of pushing them off the dock.
  const ahead=target.clone().sub(a.p).setY(0).normalize(),relative=player.clone().sub(a.p);
  const yielding=!a.traversal.airborne&&Math.abs(relative.y)<1.8&&relative.length()<1.2&&relative.dot(ahead)>0;
  recovery=Math.max(0,recovery-dt);
  a.traversal.update(dt,{w:!yielding&&recovery===0&&!(phase==='route'&&a.authoredPassenger&&jumpFrame<jump.end),shift:phase==='route',sprintSpeed:(a.controller.runSpeed??4.4)*(a.authoredPassenger&&surfaces.stepSurface?.(a.p,a.p.x,a.p.z)?1.16:1),walkSpeed:1.6},a.yaw,time,wave);
  if(phase==='jump'&&a.authoredPassenger&&a.traversal.airborne){
   const v=a.traversal.verticalSpeed;
   pose(v>=0?jump.apex-(jump.apex-jump.push)*Math.min(1,v/5.5):jump.apex+(jump.contact-jump.apex)*Math.min(1,-v/5.5));
  }
  if(phase==='jump'&&!a.traversal.airborne&&!a.traversal.swimming&&Math.abs(a.p.y-dock.height)<.2&&Math.abs(a.p.x-dock.x)<dock.w/2&&Math.abs(a.p.z-dock.z)<dock.d/2){
   a.arrivalDockReached=true;
   if(a.authoredPassenger){
    phase='route';index=1;jumpFrame=jump.contact;
    if(a.controller.arrivalGestureDuration){
     pose(null);jumpFrame=jump.end;phase='gesture';a.state='ArrivalGesture';
     a.velocity.set(0,0,0);
    }
   }
  }
  if(phase==='route'&&a.authoredPassenger&&jumpFrame<jump.end){
   jumpFrame=Math.min(jump.end,jumpFrame+dt*jump.fps);
   pose(jumpFrame===jump.end?null:jumpFrame);
  }
  a.velocity.copy(a.p).sub(old).divideScalar(Math.max(dt,.001));
  return true;
 }};
}

export function markPassengerGreenhouseRoof(actor,arrival,roof){
 if(actor.authoredPassenger&&actor.arrivalRoofReached&&!actor.greenhouseRoofReached&&!actor.traversal.airborne&&!actor.traversal.swimming&&roof&&roof!==arrival?.building&&arrival?.greenhouseRoofs?.has(roof))actor.greenhouseRoofReached=true;
}
