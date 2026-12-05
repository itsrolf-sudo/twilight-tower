import assert from 'node:assert/strict';import fs from 'node:fs';import zlib from 'node:zlib';import * as T from '../dist/vendor/three.module.js';
import {inventory,WEAPON,bulletHit,spendRound,reloadRounds,claimSupply,lootBody} from '../dist/survival-rules.js';
for(let n=0;n<16;n++){const a=inventory();assert.equal(a.ammo,12);assert.equal(a.reserve,0);for(let i=0;i<12;i++)assert(spendRound(a));assert(!spendRound(a));assert.equal(reloadRounds(a),0);for(let i=0;i<3;i++){assert(bulletHit(a,'hit'+i));assert(!bulletHit(a,'hit'+i));assert.equal(a.dead,i===2);}assert.equal(a.hp,0);}
const a=inventory(),b=inventory(),cache={collected:false};assert(claimSupply(cache,a,'ammo'));assert(!claimSupply(cache,b,'ammo'));for(let i=0;i<10;i++)spendRound(a);for(let i=0;i<3;i++)bulletHit(a,i);const before=b.ammo+b.reserve;assert.deepEqual(lootBody(a,b),{ammo:50,water:0});assert.equal(b.ammo+b.reserve,before+50);assert.deepEqual(lootBody(a,b),{ammo:0,water:0});
// Decode original bone/animation data with images disabled only in this CPU fixture.
const realFetch=globalThis.fetch;globalThis.fetch=async url=>{const path=new URL('../dist/'+String(url).replace(/^\.\//,''),import.meta.url);if(String(url).endsWith('manifest.json'))return new Response(fs.readFileSync(path));if(String(url).includes('human-swimming'))return new Response(fs.readFileSync(path));const raw=fs.readFileSync(path);return new Response(raw);};
// GLTFLoader requires image APIs; strip material texture references in a fixture-only GLB.
const {GLTFLoader}=await import('../dist/vendor/loaders/GLTFLoader.js');const {MeshoptDecoder}=await import('../dist/vendor/meshopt_decoder.mjs');
async function fixture(name){const base=new URL('../dist/assets/'+name+'/',import.meta.url),manifest=JSON.parse(fs.readFileSync(new URL('manifest.json',base)));let bytes=Buffer.concat(manifest.chunks.map(c=>fs.readFileSync(new URL(c,base))));if(manifest.encoding==='gzip')bytes=zlib.gunzipSync(bytes);const length=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+length));delete doc.images;delete doc.textures;doc.materials=[{}];for(const m of doc.meshes)for(const p of m.primitives)p.material=0;let json=Buffer.from(JSON.stringify(doc));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);const bin=bytes.subarray(20+length),header=Buffer.alloc(20);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(20+json.length+bin.length,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);const data=Buffer.concat([header,json,bin]);return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');}
const {loadPlayer}=await import('../dist/player.js');const pg=await fixture('player');const player=await loadPlayer(()=>{},pg);const scout=await fixture('tactical-scout');assert.deepEqual(scout.animations.map(c=>c.name),['run','walk']);console.log('Scout asset',scout.animations.map(c=>[c.name,c.duration]),new T.Box3().setFromObject(scout.scene).getSize(new T.Vector3()).toArray());
// Supply the textureless decoded asset to the same factory through an injectable loader.
const {scoutFactory}=await import('../dist/scout-model.js');const factory=await scoutFactory(player,async()=>scout);const controllers=[];for(let i=0;i<2;i++)controllers.push(await factory());assert.equal(controllers[0].source.animations.find(c=>c.name==='HumanJogging').duration,scout.animations.find(c=>c.name==='walk').duration);assert.notEqual(controllers[0].bones.Hips,controllers[1].bones.Hips);for(const c of controllers){assert(c.bones.Hips);c.setMovement(8,true);c.setSprint(true);for(let i=0;i<120;i++)c.update(1/60);c.setMovement(2.2,true,true);for(let i=0;i<120;i++)c.update(1/60);for(const b of Object.values(c.bones))assert(Number.isFinite(b.quaternion.w));}
// Exercise the real shared player controller with the scout's authored clips.
{
 const c=controllers[0],rates=[],played=[];
 const scale=T.AnimationAction.prototype.setEffectiveTimeScale,play=T.AnimationAction.prototype.play;
 T.AnimationAction.prototype.setEffectiveTimeScale=function(v){rates.push([this.getClip().name,v]);return scale.call(this,v);};
 T.AnimationAction.prototype.play=function(){played.push(this.getClip().name);return play.call(this);};
 try{c.reset();assert(c.runSpeed>=3.6&&c.runSpeed<=5.2);c.setMovement(c.runSpeed,true);c.setSprint(true);for(let i=0;i<120;i++)c.update(1/60);
 const run=rates.filter(([name])=>name==='HumanTwoCycleSprint');assert(run.length>100);assert(run.every(([,speed])=>speed<=1.5&&speed>0));
 c.setMovement(1.6,true);c.setSprint(false);c.setAirborne(true,true);c.setVerticalSpeed(4.8);c.update(1/60);assert(played.includes('HumanRunningJump'),'slow bow approach must still use authored jump');
 }finally{T.AnimationAction.prototype.setEffectiveTimeScale=scale;T.AnimationAction.prototype.play=play;c.reset();}
 console.log('PASS authored scout running stays under 1.5x and raft jump uses player running-jump animation');
}
const {createRagdoll}=await import('../dist/articulated-ragdoll.js');const c=controllers[0];c.reset();c.update(0);const surfaces={floor:()=>0,blocked:()=>false};const rag=createRagdoll(c,surfaces,()=>-10);rag.start(new T.Vector3(1,0,0));for(let i=0;i<600;i++)rag.update(1/60,i/60);assert(rag.particles.every(p=>Number.isFinite(p.p.y)&&p.p.y>=p.radius-.001));assert(rag.position.y<1);console.log('PASS finite ammunition, exact 3 hits, duplicate-hit rejection, atomic loot, original run clip, independent skeletons, swimming retarget, articulated floor contacts');

const {addWalkways}=await import('../dist/rooftop-walkways.js');const {makeSurfaces}=await import('../dist/traversal-surfaces.js');const {pointInBuilding}=await import('../dist/manhattan.js');const {createTacticalScouts,scoutSprinting}=await import('../dist/tactical-scouts.js');
const buildings=Array.from({length:18},(_,i)=>({x:i*55,z:0,h:24,w:30,d:30,p:[[i*55-15,-15],[i*55+15,-15],[i*55+15,15],[i*55-15,15]]}));
const links=buildings.slice(0,-1).map((a,i)=>({a,b:buildings[i+1],routeGroup:i,start:new T.Vector3(a.x+13,20.15,0),end:new T.Vector3(buildings[i+1].x-13,20.15,0)}));await addWalkways(new T.Scene(),links);
const surface=makeSurfaces(()=>buildings,pointInBuilding,[]),ammoItems=buildings.map(b=>({x:b.x,y:20.32,z:4,kind:'roof',collected:false})),events=[];
const waterCaches=buildings.map(b=>({x:b.x,z:24,collected:false,mesh:new T.Object3D()}));
let deaths=0;const scouts=await createTacticalScouts({scene:new T.Scene(),player,buildings,inside:pointInBuilding,surfaces:surface,ammoItems,waterItems:waterCaches,playerStart:new T.Vector3(-500,0,200),wave:()=>0,clearShot:()=>true,onShot:()=>{},onPlayerHit:(id)=>events.push(id),onBlood:()=>{},onSplash:()=>{},onDeath:()=>deaths++,modelFactory:async()=>factory});
assert.equal(scouts.actors.length,15);assert.equal(new Set(scouts.actors.map(a=>a.roof)).size,15);scouts.reset();const initial=scouts.actors.map(a=>a.p.clone());for(let i=0;i<60*20;i++)scouts.update(1/60,new T.Vector3(-500,0,200),false);assert(ammoItems.some(a=>a.collected),'scouts must actually pick up supplies');assert(scouts.actors.some((a,i)=>a.p.distanceTo(initial[i])>1));
scouts.reset();const enemy=scouts.actors[0],point=enemy.p.clone(),target=point.clone().add(new T.Vector3(0,0,5));enemy.path=[];enemy.think=0;events.length=0;
scouts.noise(target);
for(let i=0;i<60*5;i++)scouts.update(1/60,target,false);
assert.equal(events.length,0,'proximity and unrelated gunfire must not initiate combat');
assert(scouts.actors.every(a=>!a.provoked));
assert(scouts.actors.every(a=>Math.hypot(a.velocity.x,a.velocity.z)<=8.51),'scavenging speed stays within sprint limit');
enemy.p.copy(enemy.spawn.p);enemy.traversal.reset();enemy.path=[];enemy.edges=[];enemy.target=null;enemy.climbRoof=null;enemy.state='Explore';target.copy(enemy.p).add(new T.Vector3(0,0,5));
const firingFrom=enemy.p.clone().add(new T.Vector3(0,1,5)),missPoint=enemy.p.clone().add(new T.Vector3(.7,1,0)),toward=missPoint.clone().sub(firingFrom).normalize();
scouts.playerShot(new T.Ray(firingFrom,new T.Vector3(0,0,1)),100);
assert(!enemy.provoked,'shots directed away are ignored');
scouts.playerShot(new T.Ray(firingFrom,toward),1);
assert(!enemy.provoked,'bullet stopped before scout is ignored');
scouts.playerShot(new T.Ray(firingFrom,toward),10);
assert(enemy.provoked,'directed close miss provokes intended scout');
assert(scouts.actors.slice(1).every(a=>!a.provoked),'no global aggression broadcast');
assert(scoutSprinting({...enemy,state:'Take Cover'}));assert(scoutSprinting({...enemy,state:'Navigate'}));
for(let i=0;i<60*5;i++)scouts.update(1/60,target,false);assert(events.length>0,'attacked scout returns fire');assert(enemy.ammo<12||enemy.reserve<48,'firing consumes inventory');
for(let i=0;i<3;i++)scouts.hit({actor:enemy,point:enemy.p.clone().add(new T.Vector3(0,1,0))},new T.Vector3(1,0,0),'kill'+i);assert(enemy.dead);assert.equal(deaths,1);scouts.hit({actor:enemy,point:enemy.p.clone()},new T.Vector3(1,0,0),'duplicate-death');assert.equal(deaths,1);const rounds=enemy.ammo+enemy.reserve;const recipient=inventory();assert.equal(scouts.loot(enemy,recipient).ammo,rounds);assert.equal(scouts.loot(enemy,recipient).ammo,0);for(let i=0;i<60*5;i++)scouts.update(1/60,target,false);assert(enemy.dead);assert(enemy.ragdoll.active);assert.equal(scouts.actors.length,15);
console.log('PASS 15 distinct persistent rooftop scouts; background physical movement/looting; finite combat; permanent death and corpse inventory');globalThis.fetch=realFetch;

let splashes=0;c.reset();c.root.position.set(0,8,0);c.update(0);const floating=createRagdoll(c,{floor:()=>null,blocked:()=>false},()=>0,{splash:()=>splashes++});floating.start(new T.Vector3(1,0,0),new T.Vector3(2,0,0));for(let i=0;i<900;i++)floating.update(1/60,i/60);assert.equal(splashes,1);assert(floating.particles.every(p=>Number.isFinite(p.p.y)&&p.p.y>-.8&&p.p.y<1));console.log('PASS articulated falling body hits water once and remains buoyant');

// An in-water pickup must retain its state through the entire pickup timer.
scouts.reset();assert(scouts.actors.every(a=>!a.provoked),'reset restores neutrality');for(const item of ammoItems)item.collected=true;for(const item of waterCaches)item.collected=false;
for(let i=0;i<scouts.actors.length;i++){const a=scouts.actors[i],cache=waterCaches[i];a.p.set(cache.x,-.5,cache.z+1);a.traversal.reset();a.traversal.update(.1,{},0,0,()=>0);a.target={item:cache,kind:'water',position:()=>new T.Vector3(cache.x,-.5,cache.z)};a.think=999;a.path=[];}
for(let i=0;i<120;i++)scouts.update(1/60,new T.Vector3(-500,0,200),true);assert(waterCaches.slice(0,15).every(c=>c.collected));assert(scouts.actors.every(a=>a.water===1));
// Reset scheduling; remaining supplies require swimming onward to new targets.
for(const a of scouts.actors)a.think=0;for(let i=0;i<60*200;i++)scouts.update(1/60,new T.Vector3(-500,0,200),true);assert(waterCaches.every(c=>c.collected));console.log('PASS swimming pickup completes and scouts continue until the finite water fixture is exhausted');
scouts.reset();for(const item of ammoItems)item.collected=true;for(const item of waterCaches)item.collected=true;const swimmer=scouts.actors[0],roof=swimmer.spawn.roof,loot=ammoItems.find(i=>i.x===roof.x);loot.collected=false;for(const a of scouts.actors)if(a!==swimmer){a.dead=true;a.ammo=a.reserve=a.water=0;}swimmer.p.set(roof.x,-.5,24);swimmer.traversal.reset();swimmer.traversal.update(.1,{},0,0,()=>0);swimmer.think=0;for(let i=0;i<60*120&&!loot.collected;i++)scouts.update(1/60,new T.Vector3(-500,0,200),true);assert(loot.collected,JSON.stringify({state:swimmer.state,position:swimmer.p.toArray(),climb:!!swimmer.climbRoof,path:swimmer.path.map(p=>p.toArray())}));console.log('PASS physical swim-to-wall climb, mantle, and rooftop pickup');
scouts.reset();for(const item of ammoItems)item.collected=false;for(let i=0;i<60*180&&!ammoItems.every(a=>a.collected);i++)scouts.update(1/60,new T.Vector3(-500,0,200),true);assert(ammoItems.every(a=>a.collected),'connected rooftop supplies exhausted through physical routes');console.log('PASS repeated connected-roof pickups until every ammo cache is collected');
// Empty supplies must not leave living scouts parked on their rooftops.
scouts.reset();for(const item of [...ammoItems,...waterCaches])item.collected=true;
const patrolStart=scouts.actors.map(a=>a.p.clone());
for(let i=0;i<60*30;i++)scouts.update(1/60,new T.Vector3(-500,0,200),false);
assert(scouts.actors.every((a,i)=>a.p.distanceTo(patrolStart[i])>2),'every scout continues patrolling after resources are exhausted');
// One actual bullet cancels navigation and triggers return fire after stagger.
scouts.reset();events.length=0;const defender=scouts.actors[0];const attacker=defender.p.clone().add(new T.Vector3(0,0,5));
scouts.hit({actor:defender,point:defender.p.clone().add(new T.Vector3(0,1,0))},new T.Vector3(0,0,-1),'single-retaliation');
assert(defender.provoked&&!defender.dead);const retaliationRounds=defender.ammo;
for(let i=0;i<120;i++)scouts.update(1/60,attacker,false);
assert(defender.ammo<retaliationRounds,'single-hit survivor must return fire');assert(events.length>0);
console.log('PASS all 15 patrol depleted rooftops; one bullet triggers armed retaliation');

const rideMesh=new T.Group();rideMesh.position.set(-100,1,0);rideMesh.updateMatrixWorld(true);
const ride={route:{end:new T.Vector3(-100,0,-150)},mesh:rideMesh,yaw:0,velocity:new T.Vector3(0,0,-9),arrived:false};
const {createRaftPassenger}=await import('../dist/scout-model.js');
const convoy=await createTacticalScouts({scene:new T.Scene(),player,passengerFactory:p=>createRaftPassenger(p,()=>fixture('raft-passenger')),buildings,inside:pointInBuilding,surfaces:surface,ammoItems,waterItems:[],playerStart:rideMesh.position,wave:()=>0,clearShot:()=>true,onShot:()=>{},onPlayerHit:()=>{},onBlood:()=>{},onSplash:()=>{},modelFactory:async()=>factory,arrival:{raft:ride,dock:{x:-100,z:-30,d:12,height:1.35},links:[{start:new T.Vector3(-100,1.35,-25),end:new T.Vector3(0,20,0)}],building:buildings[0]}});
assert.equal(convoy.actors.length,15);assert.equal(convoy.actors.filter(a=>a.arrivalActive).length,1);
const passenger=convoy.actors[0],movement=passenger.controller.setMovement;let idleSpeed=-1;
passenger.controller.setMovement=(speed,...args)=>{idleSpeed=speed;movement(speed,...args);};
for(let i=0;i<120;i++){rideMesh.position.z-=.15;rideMesh.rotation.x=Math.sin(i/20)*.03;rideMesh.updateMatrixWorld(true);convoy.update(1/60,rideMesh.position,false);assert.equal(idleSpeed,0);assert(passenger.controller.root.position.distanceTo(passenger.p)<1e-8);assert.equal(passenger.state,'RaftRide');assert(!passenger.navJob);}
assert(passenger.p.distanceTo(rideMesh.localToWorld(new T.Vector3(.65,1.08,-2.35)))<1e-7);
convoy.reset();assert.equal(convoy.actors.filter(a=>a.arrivalActive).length,1);assert.equal(passenger.state,'RaftRide');
console.log('PASS exactly one of 15 scouts rides, idle animation excludes platform speed, smooth platform alignment and restart');

assert(passenger.authoredPassenger);
assert.equal(convoy.actors.filter(a=>a.authoredPassenger).length,1);
const nativeClips=passenger.controller.source.animations;
for(const name of ['HumanIdle','HumanRunningJump','HumanTwoCycleSprint','HumanStandingReactDeathLeft','HumanArrivalGesture']){
 const clip=nativeClips.find(c=>c.name===name);assert(clip?.tracks.length>30,name);
}
const hips=passenger.controller.bones.Spine2,initialPose=hips.quaternion.clone();
passenger.controller.update(.5);assert(hips.quaternion.angleTo(initialPose)>1e-6,'authored idle animates the rig');
for(let i=0;i<3;i++)convoy.hit({actor:passenger,point:passenger.p.clone()},new T.Vector3(0,0,-1),'passenger-fatal-'+i);
assert(passenger.dead&&passenger.deathPlayback&&!passenger.ragdoll.active);
for(let i=0;i<310;i++)convoy.update(1/60,rideMesh.position,true);
assert.equal(passenger.deathPlayback,null);assert(passenger.ragdoll.active);
convoy.reset();assert(!passenger.dead&&!passenger.ragdoll.active&&passenger.state==='RaftRide');
console.log('PASS uploaded passenger rig, embedded idle, arrival jump, run and death clips, death-to-ragdoll and restart');

const stride=nativeClips.find(c=>c.name==='HumanTwoCycleSprint');
assert(Math.abs(stride.duration-32/30)<.0001);
for(const track of stride.tracks){const size=track.getValueSize();for(let i=0;i<size;i++)assert(Math.abs(track.values[i]-track.values[track.values.length-size+i])<.0001,'matching run seam on '+track.name);}
assert(passenger.controller.runSpeed>=6.2&&passenger.controller.runSpeed<=6.5);
console.log('PASS continuous passenger stride loop; measured forward speed',passenger.controller.runSpeed.toFixed(2),'m/s');

// Sample both boots on the decoded passenger rig through several uphill strides.
const {clearRampSurface}=await import('../dist/tactical-scouts.js');
const runner=passenger.controller;
runner.reset();runner.root.position.set(0,0,0);runner.root.rotation.set(0,0,0);
runner.setMovement(runner.runSpeed,true);runner.setSprint(true);
const incline=(x,z)=>-.8*z;
let priorLift=0;
for(let frame=0;frame<120;frame++){
 runner.update(1/60);
 clearRampSurface(runner,0,incline);
 assert(runner.rampLift>=priorLift*Math.exp(-7/60)-1e-8,"ramp lift releases smoothly instead of dropping between strides");priorLift=runner.rampLift;
 for(const name of ['LeftFoot','RightFoot','LeftToeBase','RightToeBase']){
  const point=runner.bones[name].getWorldPosition(new T.Vector3());
  assert(point.y>=incline(point.x,point.z)-.0001,'boot crosses the incline: '+name);
 }
}
console.log('PASS passenger ankle and toe clearance through multiple running strides');

const hipTrack=name=>nativeClips.find(c=>c.name===name).tracks.find(t=>t.name==='Hips.position');
const idleOrigin=hipTrack('HumanIdle').values,runHip=hipTrack('HumanTwoCycleSprint');
for(let i=0;i<runHip.values.length;i+=3){
 assert(Math.hypot(runHip.values[i]-idleOrigin[0],runHip.values[i+2]-idleOrigin[2])<.15,'run stays centered over the collision capsule');
}
assert.equal(runner.weapon,null);
runner.setArmed(true);runner.setAim(new T.Vector3(0,0,-1),true);runner.fire();runner.update(.25);
assert(!runner.weaponReady);assert.equal(runner.getMuzzlePoint(),null);
runner.reset();assert.equal(runner.weapon,null);
console.log('PASS passenger remains unarmed through aiming, firing and reset');

// Passenger speed changes must never accelerate or restart the run clip.
{
 const c=passenger.controller,oldScale=T.AnimationAction.prototype.setEffectiveTimeScale,oldReset=T.AnimationAction.prototype.reset;
 let resets=0;const rates=[];let action;
 T.AnimationAction.prototype.setEffectiveTimeScale=function(rate){if(this.getClip().name==='HumanTwoCycleSprint'){rates.push(rate);action=this;}return oldScale.call(this,rate);};
 T.AnimationAction.prototype.reset=function(){if(this.getClip().name==='HumanTwoCycleSprint')resets++;return oldReset.call(this);};
 try{
  c.reset();resets=0;c.setAim(new T.Vector3(0,0,-1),false);c.setSprint(true);
  for(let i=0;i<360;i++){c.setMovement(i===100||i===101?0:i<180?5.8:7.1,true);c.update(1/60);}
  assert(rates.length>=360&&rates.every(rate=>rate===1),'run stays at authored 1x cadence');
  assert.equal(resets,1,'brief waypoint pauses cannot restart the run action');
  assert.equal(action.loop,T.LoopRepeat);assert.equal(action.repetitions,Infinity);
 }finally{T.AnimationAction.prototype.setEffectiveTimeScale=oldScale;T.AnimationAction.prototype.reset=oldReset;c.reset();}
}
console.log('PASS passenger constant 1x running across speed changes and brief pauses; unlimited seamless loop');

const swingTracks=stride.tracks.filter(t=>/(UpLeg|Leg|Arm)\.quaternion$/.test(t.name));
for(let frame=0;frame<16;frame++){
 let motion=0;for(const track of swingTracks){const sampler=track.createInterpolant(),a=new T.Quaternion().fromArray(sampler.evaluate(frame/24)),b=new T.Quaternion().fromArray(sampler.evaluate((frame+1)/24));motion+=a.angleTo(b);}
 assert(motion>.2,'run cycle must not contain a held/stopped limb frame, including its tail');
}
console.log('PASS uninterrupted limb motion through all 16 run-cycle intervals');
