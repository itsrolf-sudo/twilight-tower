import {walkwayFloor} from './rooftop-walkways.js';
import {SCOUT_STEP,scoutVisualPosition,scoutGaitSpeed} from './scout-motion.js';
import {createScoutArrival,markPassengerGreenhouseRoof} from './scout-arrival.js';
import {createScoutVehicles} from './scout-vehicles.js';
import * as T from './vendor/three.module.js';
import {inventory,WEAPON,bulletHit,spendRound,reloadRounds,claimSupply,lootBody} from './survival-rules.js';
import {scoutFactory} from './scout-model.js';
import {createTraversal} from './traversal.js';
import {createRagdoll} from './articulated-ragdoll.js';
import {createRoofGraph,chooseScoutSpawns,localPathSearch} from './scout-navigation.js';
 const contactPoint=new T.Vector3();
const soleBones=['LeftFoot','RightFoot','LeftToeBase','RightToeBase'];
export function clearRampSurface(controller,rootY,floor=walkwayFloor,dt=1/60){
  let lift=0;
  for(const name of soleBones){
   const bone=controller.bones[name];
   if(!bone)continue;
   bone.getWorldPosition(contactPoint);
   const height=floor(contactPoint.x,contactPoint.z,rootY+2);
   if(height!==null)lift=Math.max(lift,height+(name.endsWith('Foot')?.08:.035)-contactPoint.y);
  }
  // Retain clearance immediately on ascent, ease the release between footfalls.
  lift=Math.max(lift,(controller.rampLift??0)*Math.exp(-dt*7));
  controller.rampLift=lift;
  controller.model.position.y+=lift;
  if(controller.weapon?.parent===controller.root)controller.weapon.position.y+=lift;
 }
export function scoutSprinting(a){return !a.dead&&['ArrivalRoute','Navigate','Patrol','Explore','Alert','Combat','Take Cover','Retreat'].includes(a.state);}
export async function createTacticalScouts({scene,arrival=null,player,buildings,inside,surfaces,ammoItems,waterItems,playerStart,wave,clearShot,onShot,onPlayerHit,onBlood,onSplash,onDeath=()=>{},modelFactory=scoutFactory,passengerFactory=null,playerCorpse=()=>null,vehicles=[],playerVehicle=()=>null}){
 const bumpContacts=new Set();
 const transport=createScoutVehicles(vehicles,surfaces,wave,playerVehicle);
 const graph=createRoofGraph(buildings,inside,surfaces),spawn=chooseScoutSpawns(ammoItems,graph,surfaces,playerStart),makeModel=await modelFactory(player),actors=[];let elapsed=0,planner=0,shotSerial=0,lastNoise=null;
 const prefixes=['Neon','Ghost','Rust','Void','Echo','Static','Night','Chrome','Rogue','Pixel','Zero','Vapor','Glitch','Nova','Ash'];const suffixes=['Runner','Wolf','Byte','Raven','Drifter','Fox','Reaper','Signal','Vandal','Spectre','Nomad','Pulse','Wraith','Hawk','Cipher'];for(let i=suffixes.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[suffixes[i],suffixes[j]]=[suffixes[j],suffixes[i]];}const scoutTags=prefixes.map((p,i)=>p+suffixes[i]+String(Math.floor(Math.random()*100)).padStart(2,'0'));
 for(let i=0;i<15;i++){const passenger=i===0&&arrival&&passengerFactory;const controller=passenger?await passengerFactory(player):await makeModel(),p=spawn[i].p.clone();controller.root.position.copy(p);controller.root.name='Tactical Scout '+(i+1);scene.add(controller.root);const a={id:i,authoredPassenger:!!passenger,deathPlayback:null,tag:scoutTags[i],...inventory(),...(passenger?{ammo:0,reserve:0}:{}),p,spawn:spawn[i],controller,previousPosition:p.clone(),gaitSpeed:0,yaw:0,roof:spawn[i].roof,state:'Spawn',path:[],edges:[],target:null,think:i*.08,cool:0,reload:0,stagger:0,lootTime:0,velocity:new T.Vector3(),motion:0,anim:0,stuck:0,blockedTargets:new Map(),shotCounter:0,awareness:0,provoked:false};
 a.traversal=createTraversal(p,surfaces,{simulationStep:()=>1/30,onLand:(impact,water)=>{if(water)onSplash(p);else controller.land(impact);}});a.ragdoll=createRagdoll(controller,surfaces,wave,{splash:onSplash});actors.push(a);}
 const escort=arrival?createScoutArrival(actors[0],arrival,surfaces,wave):null;escort?.reset();
 function provoke(a){a.navJob=null;if(a.dead)return;a.provoked=true;a.awareness=1;a.think=0;a.path=[];a.edges=[];a.target=null;a.atEntry=false;a.routeEnd=null;a.state=!a.authoredPassenger&&a.ammo+a.reserve>0?'Combat':'Retreat';a.cool=Math.max(a.cool,.25);}
 function* placePath(a,destination){const path=(yield* localPathSearch(a.p.clone(),destination.clone(),surfaces,{water:a.traversal.swimming,wave,time:elapsed}));if(!path)return false;a.path=path;return true;}
 function available(t){return t&&(t.kind==='vehicle'?t.item!==playerVehicle()&&t.item.scoutOwner==null:t.kind==='body'?t.item.dead&&t.item.ammo+t.item.reserve+t.item.water>0:!t.item.collected);}
 function closeToLoot(a,t){const p=t.position();return Math.hypot(a.p.x-p.x,a.p.z-p.z)<2&&Math.abs(a.p.y-p.y)<1.8;}
 function* approachLoot(a,dest){if(a.p.distanceTo(dest)<1.9){a.path=[];return true;}const offsets=Array.from({length:12},(_,i)=>new T.Vector3(Math.cos(i*Math.PI/6)*1.55,0,Math.sin(i*Math.PI/6)*1.55));offsets.sort((x,y)=>dest.clone().add(x).distanceToSquared(a.p)-dest.clone().add(y).distanceToSquared(a.p));for(const offset of offsets)if((yield* placePath(a,dest.clone().add(offset))))return true;return false;}
 function* reachTarget(a,target){const dest=target.position(),roof=graph.roofAt(dest);a.target=target;a.edges=[];a.path=[];a.atEntry=false;a.routeEnd=null;a.climbRoof=null;a.waterGoal=false;
 if(a.traversal.swimming){if(target.kind!=='vehicle'&&Math.hypot(a.p.x-dest.x,a.p.z-dest.z)>30){const ski=transport.nearest(a.p);if(ski){a.finalTarget=target;return (yield* reachTarget(a,{item:ski,kind:'vehicle',position:()=>new T.Vector3(ski.x,wave(ski.x,ski.z,elapsed)-.5,ski.z)}));}}if(roof){const outline=roof.p;let best=null;for(let i=0;i<outline.length;i++){const u=outline[i],v=outline[(i+1)%outline.length],dx=v[0]-u[0],dz=v[1]-u[1],length=Math.hypot(dx,dz),p=new T.Vector3((u[0]+v[0])/2+dz/length*.8,wave(u[0],u[1],elapsed)-.5,(u[1]+v[1])/2-dx/length*.8);if(!surfaces.blocked(p,p,.36,1.75)&&(!best||p.distanceTo(a.p)<best.distanceTo(a.p)))best=p;}if(!best||!(yield* placePath(a,best)))return false;a.climbRoof=roof;return true;}return (yield* approachLoot(a,dest));}
 const current=graph.roofAt(a.p)??a.roof;if(roof){const route=graph.route(current,roof);if(route!==null){a.edges=route.slice();if(a.edges.length){a.atEntry=true;if((yield* placePath(a,a.edges[0].path[0])))return true;a.edges=[];a.atEntry=false;}else if((yield* approachLoot(a,dest)))return true;}}
 // Reach a taller facade directly from the current rooftop before considering water.
 if(roof&&roof.h-4>a.p.y+1){const candidates=[];for(let i=0;i<roof.p.length;i++){const u=roof.p[i],v=roof.p[(i+1)%roof.p.length],dx=v[0]-u[0],dz=v[1]-u[1],len=Math.hypot(dx,dz);if(len<2)continue;const t=T.MathUtils.clamp(((a.p.x-u[0])*dx+(a.p.z-u[1])*dz)/(len*len),.1,.9),p=new T.Vector3(u[0]+dx*t+dz/len*.8,a.p.y,u[1]+dz*t-dx/len*.8);if(p.distanceTo(a.p)<70)candidates.push(p);}candidates.sort((x,y)=>x.distanceToSquared(a.p)-y.distanceToSquared(a.p));for(const p of candidates){const heading=Math.atan2(p.x-roof.x,p.z-roof.z);if(!surfaces.grab?.(p,heading,true))continue;if((yield* placePath(a,p))){a.climbRoof=roof;a.climbWait=0;return true;}}}
 if(target.kind!=='vehicle'){const ski=transport.nearest(a.p);if(ski){a.finalTarget=target;return (yield* reachTarget(a,{item:ski,kind:'vehicle',position:()=>new T.Vector3(ski.x,wave(ski.x,ski.z,elapsed)-.5,ski.z)}));}}
 // No bridge or boat: a deliberate clear descent enables swim-to-wall climbing.

 // Deliberate water descent: walk to a clear edge, then continue off it under gravity.
 if(current?.p){const p=current.tiers?.at(-1)?.p??current.p;const choices=[];for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length],dx=v[0]-u[0],dz=v[1]-u[1],len=Math.hypot(dx,dz);if(len<3)continue;const out=new T.Vector3(dz/len,0,-dx/len),edge=new T.Vector3((u[0]+v[0])/2,current.h-4,(u[1]+v[1])/2),insidePoint=edge.clone().addScaledVector(out,-1),outside=edge.clone().addScaledVector(out,1.5);const support=surfaces.floor(outside.x,outside.z,current.h-4+.3);if(support!==null&&support>wave(outside.x,outside.z,elapsed)+.5)continue;if(surfaces.blocked(insidePoint,outside,.36,1.75))continue;choices.push({insidePoint,outside,d:outside.distanceTo(dest)});}choices.sort((x,y)=>x.d-y.d);for(const c of choices)if((yield* placePath(a,c.insidePoint))){a.path.push(c.outside);a.waterGoal=true;return true;}}
 return false;
 }
 function supplies(){const corpse=playerCorpse();return [...(corpse?.item.dead&&corpse.item.ammo+corpse.item.reserve+corpse.item.water>0?[{...corpse,kind:'body'}]:[]),...ammoItems.filter(i=>!i.collected).map(i=>({item:i,kind:'ammo',position:()=>new T.Vector3(i.x,i.kind==='roof'?i.y-.32:wave(i.x,i.z,elapsed)-.5,i.z)})),...waterItems.filter(i=>!i.collected).map(i=>({item:i,kind:'water',position:()=>new T.Vector3(i.x,wave(i.x,i.z,elapsed)-.5,i.z)})),...actors.filter(a=>a.dead&&a.ammo+a.reserve+a.water>0).map(a=>({item:a,kind:'body',position:()=>a.ragdoll.position.clone()}))];}
 function* plan(a,playerPosition,playerDead){
 a.think=elapsed+1.2+a.id*.017;if(a.boat)return;if(a.dead||a.stagger>0||a.reload>0||a.state==='Loot'||a.traversal.climbing||a.traversal.airborne)return;
 const distance=a.p.distanceTo(playerPosition),eye=a.p.clone().add(new T.Vector3(0,1.35,0)),target=playerPosition.clone().add(new T.Vector3(0,1.1,0));
 const sees=a.provoked&&!playerDead&&distance<95&&clearShot(eye,target);if(sees){a.awareness+=.55;if(a.awareness>.5){a.enemySeen=elapsed;a.path=[];a.edges=[];a.target=null;a.state=!a.authoredPassenger&&a.ammo+a.reserve>0?'Combat':'Retreat';a.cool=Math.max(a.cool,.35+(a.id%4)*.1);
 if(a.state==='Retreat'||a.hits>0&&(!a.authoredPassenger||a.shotCounter>0&&a.shotCounter%3===0&&a.coverAfterShot!==a.shotCounter)){let best=null;for(let i=0;i<8;i++){const away=a.p.clone().sub(playerPosition).setY(0).normalize().applyAxisAngle(new T.Vector3(0,1,0),(i-4)*.3),p=a.p.clone().addScaledVector(away,6+i*.8),floor=surfaces.floor(p.x,p.z,a.p.y+.3);if(floor===null||Math.abs(floor-a.p.y)>.3)continue;p.y=floor;if(!clearShot(target,p.clone().add(new T.Vector3(0,1.2,0)))){best=p;break;}if(!best)best=p;}if(best&&(yield* placePath(a,best))){a.state=!a.authoredPassenger&&a.ammo+a.reserve>0?'Take Cover':'Retreat';a.coverAfterShot=a.shotCounter;}}
 return;}}
 if(a.state==='Combat'&&elapsed-(a.enemySeen??0)<4)return;a.awareness=Math.max(0,a.awareness-.25);
 if(a.target&&!available(a.target)){a.target=null;a.path=[];a.edges=[];a.atEntry=false;a.routeEnd=null;}if(a.climbRoof||a.path.length||a.edges.length)return;
 if(a.provoked&&lastNoise&&elapsed-lastNoise.time<4&&a.p.distanceTo(lastNoise.p)<160&&!playerDead){if((yield* placePath(a,lastNoise.p))){a.state='Alert';return;}}
 const candidates=supplies().filter(t=>(a.blockedTargets.get(t.item)??0)<elapsed).map(t=>{const p=t.position();return {target:t,cost:a.p.distanceTo(p)*(graph.roofAt(p)?1:8)*(t.kind==='ammo'&&a.ammo+a.reserve<8?.15:t.kind==='water'&&a.hydration<45?.2:1)};}).sort((x,y)=>x.cost-y.cost).map(x=>x.target);
 for(const item of candidates.slice(0,1)){if((yield* reachTarget(a,item))){a.state='Navigate';return;}a.blockedTargets.set(item.item,elapsed+20);a.think=elapsed+.08;}
 const roof=graph.roofAt(a.p)??a.roof,edges=graph.adjacency.get(roof)||[];
 a.patrolVisits??=new Map();
 const ordered=edges.slice().sort((x,y)=>(a.patrolVisits.get(x.to)??0)-(a.patrolVisits.get(y.to)??0));
 for(const e of ordered){yield;a.edges=[e];a.atEntry=true;if((yield* placePath(a,e.path[0]))){a.patrolVisits.set(e.to,elapsed+1);a.state='Patrol';return;}a.edges=[];a.atEntry=false;}
 // Disconnected roofs still get safe local patrols, without walking off the edge.
 if(roof?.p){a.patrolStep=(a.patrolStep??a.id)+1;const outline=roof.tiers?.at(-1)?.p??roof.p;
 for(let i=0;i<outline.length;i++){yield;const v=outline[(i+a.patrolStep)%outline.length],dest=new T.Vector3(v[0]*.65+roof.x*.35,a.p.y,v[1]*.65+roof.z*.35);if(dest.distanceTo(a.p)<2||!inside(roof,dest.x,dest.z))continue;if((yield* placePath(a,dest))){a.state='Patrol';return;}}}
 a.state='Explore';a.think=elapsed+.35;
 }
 function* nextPath(a){
 if(a.atEntry){a.atEntry=false;const edge=a.edges.shift();if(edge){if(edge.jump)a.traversal.jump(a.yaw,true);a.path=edge.path.slice(1).map(p=>p.clone());a.routeEnd=edge.to;return;}}
 if(a.routeEnd){a.roof=a.routeEnd;a.routeEnd=null;}
 if(a.edges.length){if((yield* placePath(a,a.edges[0].path[0]))){a.atEntry=true;return;}a.edges=[];a.target=null;a.think=0;return;}
 if(a.climbRoof)return;
 if(available(a.target)){if(closeToLoot(a,a.target)){a.state='Loot';a.lootTime=.75;a.path=[];}else if(a.traversal.swimming){(yield* approachLoot(a,a.target.position()));}else if(graph.roofAt(a.target.position())===graph.roofAt(a.p)){if(!(yield* approachLoot(a,a.target.position()))){a.target=null;a.think=0;}}else a.think=0;}else{a.target=null;a.think=0;}}
 function motion(a,dt,playerPosition,playerDead){
 if(a.boat){if(transport.update(a,dt,elapsed)){transport.release(a);a.p.y=wave(a.p.x,a.p.z,elapsed)-.5;a.traversal.update(.01,{},a.yaw,elapsed,wave);const target=a.finalTarget;a.finalTarget=null;a.target=null;if(available(target))a.navJob=reachTarget(a,target);a.think=0;}return;}

 if(available(a.target)&&!a.stagger&&!a.reload&&a.state!=='Combat'&&a.state!=='Loot'&&closeToLoot(a,a.target)){a.state='Loot';a.lootTime=.75;a.path=[];a.edges=[];a.atEntry=false;a.climbRoof=null;}
 a.cool=Math.max(0,a.cool-dt);a.hydration=Math.max(0,a.hydration-dt*.06);if(a.hydration<45&&a.water>0){a.water--;a.hydration=Math.min(100,a.hydration+55);}
 if(a.reload>0){a.reload=Math.max(0,a.reload-dt);a.state='Reload';if(!a.reload)reloadRounds(a);}
 if(a.stagger>0){a.stagger=Math.max(0,a.stagger-dt);a.state='Stagger';}
 if(a.state==='Loot'){a.lootTime-=dt;if(a.lootTime<=0){const t=a.target;if(available(t)&&closeToLoot(a,t)){if(t.kind==='vehicle'){const goal=a.finalTarget?.position();if(goal){const roof=graph.roofAt(goal);if(roof){let nearest=null;for(let i=0;i<roof.p.length;i++){const u=roof.p[i],v=roof.p[(i+1)%roof.p.length],dx=v[0]-u[0],dz=v[1]-u[1],length=Math.hypot(dx,dz),p=new T.Vector3((u[0]+v[0])/2+dz/length*3,0,(u[1]+v[1])/2-dx/length*3);p.y=wave(p.x,p.z,elapsed)-.5;if(!surfaces.blocked(p,p,1.2,1.5)&&(!nearest||p.distanceTo(a.p)<nearest.distanceTo(a.p)))nearest=p;}if(nearest)goal.copy(nearest);}goal.y=wave(goal.x,goal.z,elapsed)-.5;transport.board(a,t.item,goal,elapsed);}}else if(t.kind==='body')lootBody(t.item,a);else claimSupply(t.item,a,t.kind);}a.target=null;a.state='Explore';a.think=0;}}
 const old=a.p.clone();let moving=false;const waypoint=a.path[0];if(waypoint){const distance=a.p.distanceTo(waypoint);if(a.watchPoint!==waypoint){a.watchPoint=waypoint;a.bestDistance=distance;a.progressAt=elapsed;}else if(distance<a.bestDistance-.15){a.bestDistance=distance;a.progressAt=elapsed;}else if(elapsed-a.progressAt>5){if(a.target)a.blockedTargets.set(a.target.item,elapsed+8);a.path=[];a.edges=[];a.target=null;a.atEntry=false;a.climbRoof=null;a.routeEnd=null;a.think=0;a.watchPoint=null;}}
 if(!a.stagger&&a.state==='Stagger')a.state=a.provoked?'Combat':'Explore';
 if(!a.stagger&&!a.reload&&a.state!=='Loot'){
 if(!a.authoredPassenger&&a.provoked&&(a.state==='Combat'||a.state==='Take Cover')&&!playerDead){const target=playerPosition.clone().add(new T.Vector3(0,1.1,0)),from=a.controller.getMuzzlePoint(),delta=target.clone().sub(from);a.yaw=Math.atan2(-delta.x,-delta.z);if(!a.ammo){if(a.reserve>0){a.reload=WEAPON.reload;a.state='Reload';}else{a.state='Retreat';a.think=0;}}else if(!a.cool&&delta.length()<95&&clearShot(from,target)&&!a.traversal.swimming){
 const shot=++shotSerial;a.shotCounter++;a.cool=a.shotCounter%3===0?.7:WEAPON.interval;spendRound(a);a.controller.fire();const spread=.006+Math.min(.022,delta.length()*.00015),dir=delta.normalize();dir.x+=Math.sin(shot*31.7)*spread;dir.y+=Math.cos(shot*13.1)*spread;dir.normalize();const end=from.clone().addScaledVector(dir,Math.min(WEAPON.range,from.distanceTo(target)+2));onShot(from,end);const ray=new T.Ray(from,dir);if(ray.distanceToPoint(target)<.36&&clearShot(from,target))onPlayerHit('scout-'+shot,from,target);}}
 if(a.authoredPassenger&&a.state==='Take Cover'&&!a.path.length)a.state='Combat';
 if(!a.navJob&&a.path.length){const end=a.path[0];if(a.traversal.swimming)end.y=wave(end.x,end.z,elapsed)-.5;const dx=end.x-a.p.x,dz=end.z-a.p.z;if(Math.hypot(dx,dz)<.25&&Math.abs(end.y-a.p.y)<.6){a.lastSafe=a.p.clone();a.path.shift();if(!a.path.length){a.navJob=nextPath(a);if(a.authoredPassenger&&a.atEntry&&a.navJob.next().done)a.navJob=null;}if(a.authoredPassenger&&a.path.length){const next=a.path[0];a.yaw=Math.atan2(a.p.x-next.x,a.p.z-next.z);moving=true;}}else{a.yaw=Math.atan2(-dx,-dz);moving=true;}}
 else if(!a.navJob&&a.climbRoof&&!a.traversal.climbing){const center=new T.Vector3(a.climbRoof.x,a.p.y,a.climbRoof.z);a.yaw=Math.atan2(a.p.x-center.x,a.p.z-center.z);a.traversal.tryGrab(a.yaw,true);moving=true;if(a.traversal.climbing){a.state='Navigate';a.climbWait=0;}else{a.climbWait=(a.climbWait??0)+dt;if(a.climbWait>2){if(a.target)a.blockedTargets.set(a.target.item,elapsed+12);a.climbRoof=null;a.target=null;a.think=0;a.climbWait=0;moving=false;}} }
 }
 const climbing=a.traversal.climbing;a.traversal.update(dt,{w:(moving||climbing)&&!a.stagger&&!a.reload,shift:scoutSprinting(a)&&(a.authoredPassenger||!a.path[0]||a.p.distanceTo(a.path[0])>1.5),sprintSpeed:(a.controller.runSpeed??4.4)*(a.authoredPassenger&&surfaces.stepSurface?.(a.p,a.p.x,a.p.z)?1.16:1),walkSpeed:1.6,control:a.state==='Loot'},a.yaw,elapsed,wave);
 if(a.traversal.swimming){if(a.state!=='Loot')a.state='Swim';if(a.waterGoal){a.waterGoal=false;a.path=[];if(a.target){const target=a.target;a.navJob=reachTarget(a,target);}}}
 else if(a.climbRoof&&!a.traversal.climbing&&graph.roofAt(a.p)===a.climbRoof){a.roof=a.climbRoof;a.climbRoof=null;a.path=[];a.think=0;}
 for(const other of actors){if(other===a||other.dead)continue;if(Math.abs(other.p.y-a.p.y)<1.7&&Math.hypot(other.p.x-a.p.x,other.p.z-a.p.z)<.7&&a.p.distanceTo(other.p)<old.distanceTo(other.p)){a.p.copy(old);if(a.id>other.id&&a.lastSafe&&a.lastSafe.distanceTo(a.p)>.8&&!surfaces.blocked(a.p,a.lastSafe,.36,1.75)){a.path=[a.lastSafe.clone()];a.edges=[];a.atEntry=false;a.target=null;a.routeEnd=null;a.think=elapsed+2;}break;}}
 a.velocity.copy(a.p).sub(old).divideScalar(Math.max(dt,.001));if((moving||climbing)&&a.p.distanceTo(old)<.015){a.stuck+=dt;if(a.stuck>2){if(a.traversal.climbing)a.traversal.toggleClimb(a.yaw);if(a.target)a.blockedTargets.set(a.target.item,elapsed+15);const retreat=a.lastSafe?.clone();a.path=[];a.edges=[];a.target=null;a.atEntry=false;a.climbRoof=null;a.routeEnd=null;a.think=0;a.stuck=0;if(retreat&&retreat.distanceTo(a.p)>.5&&!surfaces.blocked(a.p,retreat,.36,1.75))a.path=[retreat];}}else a.stuck=0;

 }
 function animate(a,dt,distance){const c=a.controller,oldX=c.root.position.x,oldY=c.root.position.y,oldZ=c.root.position.z;const raftRide=a.state==='RaftRide';if(raftRide||a.authoredPassenger&&a.arrivalActive)c.root.position.copy(a.p);else if(!a.boat&&!a.arrivalActive)scoutVisualPosition(c.root.position,a.previousPosition,a.p,a.motion);else c.root.position.lerp(a.boat?a.boat.mesh.position:a.p,1-Math.exp(-dt*25));c.root.rotation.x=raftRide?arrival.raft.mesh.rotation.x:a.boat?.mesh.rotation.x??0;c.root.rotation.z=raftRide?arrival.raft.mesh.rotation.z:a.boat?.mesh.rotation.z??0;const vx=c.root.position.x-oldX,vz=c.root.position.z-oldZ;const rise=a.authoredPassenger&&!a.traversal.airborne&&!raftRide&&!a.boat?c.root.position.y-oldY:0;a.gaitSpeed=scoutGaitSpeed(a.gaitSpeed??0,Math.hypot(vx,rise,vz),dt);a.gaitTravel=(a.gaitTravel??0)+a.gaitSpeed*dt;const facing=!raftRide&&!a.boat&&!a.traversal.climbing&&Math.hypot(vx,vz)>.002&&!['Combat','Take Cover'].includes(a.state)?Math.atan2(-vx,-vz):a.yaw;const angle=Math.atan2(Math.sin(facing-c.root.rotation.y),Math.cos(facing-c.root.rotation.y));c.root.rotation.y+=angle*(1-Math.exp(-dt*12));c.root.visible=distance<1500;if(a.shadowEnabled!==(distance<100)){a.shadowEnabled=distance<100;c.root.traverse(o=>{if(o.isMesh)o.castShadow=a.shadowEnabled;});}a.anim+=dt;const rate=distance<100?0:distance<350?1/20:distance<1500?1/8:.5;if(a.anim<rate)return;const step=a.anim;a.anim=0;c.setRiding(!!a.boat);c.setMovement(a.boat||raftRide?0:(a.gaitTravel??0)/Math.max(step,.001),!a.boat&&!a.traversal.airborne,!a.boat&&a.traversal.swimming);a.gaitTravel=0;c.setSprint(scoutSprinting(a));c.setReload(a.reload);c.setTraversal(a.traversal.state,a.traversal.phase,a.state==='Loot',a.traversal.climbSpeed,a.traversal.lateralSpeed,a.traversal.mantleProgress);c.setAirborne(a.traversal.airborne,a.state==='Disembark');c.setVerticalSpeed(a.traversal.verticalSpeed);c.setAim(new T.Vector3(0,0,-1),!a.authoredPassenger&&['Combat','Take Cover','Reload'].includes(a.state));c.update(step);if(a.authoredPassenger&&!raftRide&&!a.boat&&a.traversal.state==='ground')clearRampSurface(c,c.root.position.y,walkwayFloor,step);if(a.stagger>0){const spine=c.bones.Spine2;if(spine){spine.rotation.x+=Math.sin(a.stagger*15)*.16*a.hits;spine.rotation.z+=Math.sin(a.stagger*11)*.1*a.hits;}}if(a.state==='Loot'&&c.bones.Spine)c.bones.Spine.rotation.x+=.35*Math.sin(Math.PI*Math.max(0,a.lootTime)/.75);}
 return {actors,graph,bumpContacts,reset(){bumpContacts.clear();elapsed=0;lastNoise=null;for(const a of actors){a.deathPlayback=null;a.coverAfterShot=-1;a.shotCounter=0;a.navJob=null;a.patrolVisits=new Map();a.patrolStep=a.id;transport.release(a);a.finalTarget=null;Object.assign(a,inventory());if(a.authoredPassenger)a.ammo=a.reserve=0;a.p.copy(a.spawn.p);a.previousPosition.copy(a.p);a.gaitSpeed=0;a.roof=a.spawn.roof;a.path=[];a.edges=[];a.target=null;a.climbRoof=null;a.waterGoal=false;a.routeEnd=null;a.atEntry=false;a.lastSafe=a.spawn.p.clone();a.stuck=0;a.gaitTravel=0;a.state='Spawn';a.provoked=false;a.awareness=0;a.enemySeen=0;a.think=a.id*.08;a.stagger=a.reload=a.cool=a.anim=a.motion=0;a.blockedTargets.clear();a.ragdoll.reset();a.traversal.reset();a.controller.reset();a.controller.root.position.copy(a.p);a.controller.root.visible=true;}escort?.reset();},noise(p){lastNoise={p:p.clone(),time:elapsed};},
 update(dt,playerPosition,playerDead=false){elapsed+=dt;for(let i=0;i<actors.length;i++){const a=actors[(planner+i)%actors.length];if(!a.dead&&!a.arrivalActive&&!a.navJob&&elapsed>=a.think){a.navJob=plan(a,playerPosition.clone(),playerDead);planner=(a.id+1)%actors.length;break;}}
 // Shared frame budget; no scout drains an entire A* search synchronously.
 const deadline=performance.now()+2;let steps=0;
 for(let i=0;i<actors.length&&steps<8&&performance.now()<deadline;i++){
  const a=actors[(planner+i)%actors.length];if(!a.navJob||a.dead)continue;
  do{const result=a.navJob.next();steps++;if(result.done){a.navJob=null;break;}}while(steps<8&&performance.now()<deadline);
 }
 scene.userData.scoutNavigation={steps,pending:actors.filter(a=>a.navJob).length};
 for(const a of actors){const distance=a.p.distanceTo(playerPosition);if(a.dead){
  const playback=a.deathPlayback;
  if(playback){
   if(playback.berth)a.p.copy(arrival.raft.mesh.localToWorld(playback.berth.clone()));
   else a.traversal.update(dt,{},a.yaw,elapsed,wave);
   a.controller.root.position.copy(a.p);
   a.controller.update(dt);playback.remaining-=dt;
   if(playback.remaining<=0){
    a.ragdoll.start(playback.direction,a.velocity,playback.point);
    a.deathPlayback=null;
   }
  }else{a.ragdoll.update(dt,elapsed,distance<120);a.p.copy(a.ragdoll.position);}
  continue;
 }if(escort?.update(a,dt,elapsed,playerPosition)){a.previousPosition.copy(a.p);a.motion=0;animate(a,dt,a.p.distanceTo(playerPosition));continue;}a.motion=Math.min(a.motion+dt,SCOUT_STEP*3);while(a.motion>=SCOUT_STEP){a.previousPosition.copy(a.p);motion(a,SCOUT_STEP,playerPosition,playerDead);a.motion-=SCOUT_STEP;}if(a.authoredPassenger&&a.arrivalRoofReached&&!a.greenhouseRoofReached&&!a.traversal.airborne&&!a.traversal.swimming){markPassengerGreenhouseRoof(a,arrival,graph.roofAt(a.p));}animate(a,dt,distance);}},
 playerShot(ray,maxDistance){
 // Only the scout in the actual, unobstructed bullet corridor reacts. Nearby
 // gunfire aimed elsewhere does not turn the entire population hostile.
 for(const a of actors){if(a.dead)continue;const center=a.p.clone().add(new T.Vector3(0,1,0)),along=center.clone().sub(ray.origin).dot(ray.direction);
 if(along>0&&along<=maxDistance&&ray.distanceToPoint(center)<1.25&&clearShot(ray.origin,center))provoke(a);}
 },
 shot(ray,maxDistance,id){let nearest=null;for(const a of actors){if(a.dead)continue;for(const height of[.35,.9,1.45]){const center=a.p.clone().add(new T.Vector3(0,height,0)),t=center.clone().sub(ray.origin).dot(ray.direction);if(t>0&&t<maxDistance&&ray.distanceToPoint(center)<.35&&(!nearest||t<nearest.distance))nearest={actor:a,distance:t,point:ray.at(t,new T.Vector3())};}}return nearest;},
 hit(hit,direction,id){const a=hit.actor;if(!bulletHit(a,id))return false;onBlood(hit.point,hit.point.clone().addScaledVector(direction,-3));a.controller.hit(direction,a.hits);a.stagger=a.hits===1?.35:.7;provoke(a);lastNoise={p:hit.point.clone().addScaledVector(direction,-5),time:elapsed};if(a.dead){onDeath(a);transport.release(a);
 const duration=a.authoredPassenger?a.controller.die():0;
 if(duration)a.deathPlayback={remaining:duration,direction:direction.clone(),point:hit.point.clone(),berth:a.state==='RaftRide'?arrival.raft.mesh.worldToLocal(a.p.clone()):null};
 a.state='Dead';a.path=[];a.edges=[];a.controller.root.visible=true;if(!a.deathPlayback)a.ragdoll.start(direction,a.velocity,hit.point);}return true;},
 blocked(from,to){const a=actors.find(a=>!a.dead&&Math.abs(a.p.y-to.y)<1.7&&Math.hypot(a.p.x-to.x,a.p.z-to.z)<.7&&to.distanceTo(a.p)<from.distanceTo(a.p));if(a)bumpContacts.add(a.id);return !!a;},
 nearestBody(p){return actors.find(a=>a.dead&&a.ammo+a.reserve+a.water>0&&a.p.distanceTo(p)<2.5);},loot(body,recipient){return lootBody(body,recipient);}};
}
