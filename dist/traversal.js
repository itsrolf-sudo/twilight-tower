import {SWIM_SPEED,SWIM_FAST_SPEED,SWIM_ROOT_DEPTH,inSwimmingWater} from './swimming.js';
import {createFlight,stepFlight} from './parachute-flight.js';
import * as T from './vendor/three.module.js';
export function createTraversal(pos,surfaces,{onLand=()=>{},notify=()=>{},simulationStep=()=>1/120}={}){
 let flight=createFlight();
 const wallPosition=(p,hit)=>surfaces.climbPosition?surfaces.climbPosition(p,hit):new T.Vector3(hit.point.x+hit.normal.x*.46,p.y,hit.point.z+hit.normal.z*.46);
 const groundPlatform=new T.Vector3(),platformDrift=new T.Vector3(),velocity=new T.Vector3(),forward=new T.Vector3(),candidate=new T.Vector3();let wallHold=0;let state='ground',vertical=0,climb=null,phase=0,inflation=0,mantle=null,dropCooldown=0,climbSpeed=0,lateralSpeed=0,crouch=false,landing=0;
 const api={get state(){return state;},get swimming(){return state==='swim';},get flight(){return flight;},get verticalSpeed(){return vertical;},get airborne(){return ['fall','glide'].includes(state);},get climbing(){return state==='climb'||state==='mantle';},get inflation(){return inflation;},get phase(){return phase;},get climbSpeed(){return climbSpeed;},get lateralSpeed(){return lateralSpeed;},get mantleProgress(){return mantle?.t??0;},get crouching(){return crouch;},get landing(){return landing;},get facing(){if(state==='glide')return flight.heading;return climb?Math.atan2(climb.normal.x,climb.normal.z):null;},
 reset(){groundPlatform.set(0,0,0);platformDrift.set(0,0,0);wallHold=0;flight=createFlight();state='ground';vertical=0;climb=null;dropCooldown=0;climbSpeed=0;lateralSpeed=0;inflation=0;velocity.set(0,0,0);landing=0;},
 launch(speed=4.8,drift=null){if(api.climbing)return;platformDrift.set(0,0,0);state='fall';vertical=speed;if(drift)velocity.copy(drift);},
 tryGrab(yaw,frontOnly=false){if(api.climbing||state==='glide'||dropCooldown>0)return false;const hit=surfaces.grab?surfaces.grab(pos,yaw,frontOnly):surfaces.wall(pos,new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw)),1.65);if(!hit)return false;const target=wallPosition(pos,hit);if(surfaces.blocked(pos,target))return false;platformDrift.set(0,0,0);groundPlatform.set(0,0,0);climb=hit;state='climb';climbSpeed=0;lateralSpeed=0;vertical=0;inflation=0;velocity.set(0,0,0);pos.copy(target);notify('CLIMB · W/S up/down · A/D traverse · F release');return true;},
 jump(yaw=null,forwardIntent=false){if(state==='ground'){const platform=surfaces.velocityAt?.(pos);api.launch();if(platform){platformDrift.copy(platform).setY(0);velocity.add(platformDrift);}wallHold=0;return true;}return yaw!==null&&forwardIntent?api.tryGrab(yaw,true):false;},
 toggleClimb(yaw){if(api.climbing){if(state==='mantle')return;candidate.copy(pos).addScaledVector(climb.normal,.3);if(!surfaces.blocked(pos,candidate))pos.copy(candidate);climb=null;state='fall';vertical=-.4;dropCooldown=.6;notify('RELEASED · P deploy parachute');return;}if(state==='glide')return;if(!api.tryGrab(yaw))notify('MOVE WITHIN ARM’S REACH OF A WALL · F grab or W + Space');},
 deploy(time,wave){for(let i=0;i<8;i++){const direction=new T.Vector3(Math.cos(i*Math.PI/4),0,Math.sin(i*Math.PI/4));if(surfaces.wall(pos.clone().add(new T.Vector3(0,2,0)),direction,3.6)){notify('PARACHUTE NEEDS CLEARANCE FROM THE BUILDING');return;}}const floor=surfaces.floor(pos.x,pos.z,pos.y+.2)??wave(pos.x,pos.z,time);if(state==='fall'&&vertical<0&&pos.y-floor>8){state='glide';flight=createFlight();flight.airspeed=Math.max(3,Math.hypot(velocity.x,velocity.z));inflation=0;notify('PARACHUTE · A/D bank · W glide faster · S brake / flare');}else notify('DEPLOY WHILE FALLING · At least 8 m clearance');},
 update(dt,keys,yaw,time,wave){
 const toward=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
 const wallIntent=(state==='ground'||state==='swim')&&keys.w&&!keys.s&&!keys.control&&dropCooldown<=0;
 const frontWall=wallIntent?surfaces.wall(pos,toward,1.1):null;
 if(frontWall&&frontWall.normal.dot(toward)<-.65){wallHold+=dt;if(wallHold>1){api.tryGrab(yaw,true);wallHold=0;}}else wallHold=0;
 // Space is handled once on keydown. Holding it must never reattach an airborne player.
 dropCooldown=Math.max(0,dropCooldown-dt);landing=Math.max(0,landing-dt);crouch=state==='ground'&&(!!keys.control||(surfaces.ceiling?.(pos,1.8)??Infinity)<pos.y+1.75);const steps=Math.max(1,Math.ceil(dt/simulationStep())),h=dt/steps;
  for(let step=0;step<steps;step++){
   if(state==='mantle'){mantle.t=Math.min(1,mantle.t+h/(.78+Math.min(.3,(mantle.apex-mantle.target.y)*.12)));const lift=Math.min(1,mantle.t/.45),across=T.MathUtils.smoothstep(mantle.t,.45,.82),settle=T.MathUtils.smoothstep(mantle.t,.82,1);candidate.y=T.MathUtils.lerp(T.MathUtils.lerp(mantle.start.y,mantle.apex,lift*lift*(3-2*lift)),mantle.target.y,settle);candidate.x=T.MathUtils.lerp(mantle.start.x,mantle.target.x,across);candidate.z=T.MathUtils.lerp(mantle.start.z,mantle.target.z,across);if(surfaces.blocked(pos,candidate)){state='climb';mantle=null;climbSpeed=0;continue;}pos.copy(candidate);if(mantle.t===1){if(surfaces.blocked(pos,mantle.target)){state='climb';mantle=null;continue;}pos.copy(mantle.target);state='ground';climb=null;vertical=0;onLand(2,false);}continue;}
   if(state==='climb'){
    const input=(keys.w?1:0)-(keys.s?1:0),side=(keys.d?1:0)-(keys.a?1:0);climbSpeed+=((input*(keys.shift?3.1:2.1))-climbSpeed)*(1-Math.exp(-h*9));lateralSpeed+=(side*1.25-lateralSpeed)*(1-Math.exp(-h*9));phase+=h*(Math.abs(climbSpeed)>=Math.abs(lateralSpeed)?climbSpeed:lateralSpeed)*(Math.PI*2/.95);candidate.copy(pos);candidate.y+=climbSpeed*h;candidate.x+=climb.normal.z*lateralSpeed*h;candidate.z-=climb.normal.x*lateralSpeed*h;
    const probe=candidate.clone().addScaledVector(climb.normal,.6);let hit=null;for(const turn of[0,.45,-.45,.9,-.9,1.5,-1.5]){const direction=climb.normal.clone().negate().applyAxisAngle(new T.Vector3(0,1,0),turn);hit=surfaces.wall(probe,direction,3.3);if(hit)break;}
    // Search a range of landing depths so thin antenna caps and broad terraces
    // both remain reachable. A fixed 1.25 m probe overshot narrow spires.
    let foundMantle=false;
    if(input>0)for(const reach of[1.25,1.,.75,.5]){const inside=candidate.clone().addScaledVector(climb.normal,-reach),top=surfaces.floor(inside.x,inside.z,candidate.y+1.8);
     if(top!==null&&top>candidate.y-.1&&top<candidate.y+1.75&&!surfaces.blocked(new T.Vector3(inside.x,top+.1,inside.z),new T.Vector3(inside.x,top+.1,inside.z))){const target=new T.Vector3(inside.x,top,inside.z),apex=surfaces.mantleRoute?surfaces.mantleRoute(pos,target):top+.08;if(apex===null)continue;mantle={t:0,start:pos.clone(),target,apex};state='mantle';foundMantle=true;break;}
    }if(foundMantle)continue;
    if(hit){const next=surfaces.climbAdvance?surfaces.climbAdvance(pos,candidate,hit,h*3):wallPosition(candidate,hit);if(next&&!surfaces.blocked(pos,next)){climb=hit;pos.copy(next);}else{climbSpeed=0;lateralSpeed=0;}}else{climb=null;state='fall';vertical=Math.min(0,climbSpeed);climbSpeed=0;lateralSpeed=0;dropCooldown=.35;continue;}
    if(pos.y<=wave(pos.x,pos.z,time)-.45&&input<0){state='swim';climb=null;vertical=0;}continue;
   }
   const floor=surfaces.floor(pos.x,pos.z,pos.y+.42),waveY=wave(pos.x,pos.z,time),water=waveY-SWIM_ROOT_DEPTH,dry=floor!==null&&floor>=waveY-.8,surface=dry?floor:water;
   if(state==='ground'&&dry){const platform=surfaces.velocityAt?.(pos);if(platform)groundPlatform.copy(platform).setY(0);else groundPlatform.set(0,0,0);}
   if(state==='ground'&&inSwimmingWater(pos,floor,waveY)){state='swim';vertical=0;crouch=false;}
   if(state==='swim'&&dry){state='ground';vertical=0;}
   if(state==='ground'&&pos.y>surface+.55){state='fall';vertical=0;platformDrift.copy(groundPlatform);velocity.add(platformDrift);}
   forward.set(-Math.sin(yaw),0,-Math.cos(yaw));const input=(keys.w?1:0)-(keys.s?1:0),grounded=state==='ground',speed=state==='swim'?(keys.shift?SWIM_FAST_SPEED:SWIM_SPEED):grounded?(crouch?1.7:keys.shift?(keys.sprintSpeed??8.5):(keys.walkSpeed??4.6)):state==='glide'?8+(keys.w?2:0)-(keys.s?2:0):4.6;
   if(state==='glide'){inflation=Math.min(1,inflation+h/1.6);stepFlight(flight,h,keys,time-dt+step*h,inflation,yaw);forward.set(-Math.sin(flight.heading),0,-Math.cos(flight.heading));}else inflation=Math.max(0,inflation-h*.9);
   const ramp=grounded?surfaces.stepSurface?.(pos,pos.x,pos.z):null;
   const desired=state==='glide'?flight.airspeed:input*speed*(ramp?.speed??1),accel=state==='swim'?2.8:grounded?10:state==='glide'?.95:1.5;
   velocity.x+=(forward.x*desired+(state==='glide'?flight.windX:state==='fall'?platformDrift.x:0)-velocity.x)*(1-Math.exp(-h*accel));velocity.z+=(forward.z*desired+(state==='glide'?flight.windZ:state==='fall'?platformDrift.z:0)-velocity.z)*(1-Math.exp(-h*accel));
   const previous=pos.clone();candidate.copy(pos);candidate.x+=velocity.x*h;if(grounded){const step=surfaces.stepSurface?.(pos,candidate.x,candidate.z);if(step)candidate.y=step.y;}if(!surfaces.blocked(pos,candidate,state==='glide'?2.8:.36,state==='glide'?5.1:crouch?1.2:1.75)){pos.x=candidate.x;pos.y=candidate.y;}else velocity.x=0;candidate.copy(pos);candidate.z+=velocity.z*h;if(grounded){const step=surfaces.stepSurface?.(pos,candidate.x,candidate.z);if(step)candidate.y=step.y;}if(!surfaces.blocked(pos,candidate,state==='glide'?2.8:.36,state==='glide'?5.1:crouch?1.2:1.75)){pos.z=candidate.z;pos.y=candidate.y;}else velocity.z=0;
   const nextFloor=surfaces.floor(pos.x,pos.z,Math.max(previous.y,pos.y)+.42),nextWave=wave(pos.x,pos.z,time),nextDry=nextFloor!==null&&nextFloor>=nextWave-.8,nextSurface=nextDry?nextFloor:nextWave-SWIM_ROOT_DEPTH;
   if(state==='swim'){if(nextDry){state='ground';pos.y=nextFloor;}else pos.y+=(nextSurface-pos.y)*(1-Math.exp(-h*5));}
   if(state==='ground'){if(pos.y-nextSurface>.55){state='fall';vertical=0;platformDrift.copy(groundPlatform);velocity.add(platformDrift);}else pos.y+= (nextSurface-pos.y)*(1-Math.exp(-h*(nextFloor===null?4:18)));}
   if(state==='fall'||state==='glide'){const openness=inflation*inflation*(3-2*inflation),terminal=state==='glide'?T.MathUtils.lerp(55,flight.sink,openness):55;const acceleration=-9.81-9.81/(terminal*terminal)*vertical*Math.abs(vertical);vertical+=T.MathUtils.clamp(acceleration,-12,state==='glide'?18:40)*h;pos.y+=vertical*h;if(vertical>0){const ceiling=surfaces.ceiling?.(previous,2.0);if(ceiling!==null&&ceiling!==undefined&&pos.y+1.75>ceiling){pos.y=Math.min(pos.y,ceiling-1.76);vertical=0;}}
    if(vertical<=0&&(!nextDry||previous.y>=nextSurface-.1)&&pos.y<=nextSurface){const impact=-vertical;velocity.sub(platformDrift);platformDrift.set(0,0,0);pos.y=nextSurface;vertical=0;state=nextDry?'ground':'swim';landing=nextDry?.6:0;inflation=0;onLand(impact,!nextDry);}
   }
  }
  return {state,verticalSpeed:vertical,airborne:api.airborne};
 }
 };return api;
}
