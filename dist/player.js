import {createDrinkPose} from './drink-pose.js';
import {reloadMotion} from './reload.js';
import {eatingPose} from './eating.js';
import {loadSwimming,swimmingClip,alignSwimmer} from './swimming.js';
import {calibrateCharacterMaterials} from './material-finish.js';
import {createAnimationPoseCache} from './animation-pose-cache.js';
import {jumpPose,landingCompression} from './jump-pose.js';
import {stepRecoil,kickRecoil} from './weapon-motion.js';
import {buildRifle} from './rifle.js';
import * as T from './vendor/three.module.js';
import { loadGLB } from './assets.js';
import { solveLimb } from './rig.js';
const produceGeometry=new T.SphereGeometry(.052,10,8),produceMaterial=new T.MeshStandardMaterial({color:0x8b9b38,roughness:.7});

// Load the losslessly compressed model with original materials, rig and animation.
export async function loadPlayer(onProgress=()=>{},supplied=null,rifleTemplate=null,hasRifle=true) {
  const root = new T.Group();
  const gltf = supplied??await loadGLB('./assets/player',onProgress);
  const rest=new Map();gltf.scene.traverse(o=>{if(o.isBone)rest.set(o.name,{quaternion:o.quaternion.clone(),position:o.position.clone()});});
  const model = gltf.scene;
  if(!supplied)calibrateCharacterMaterials(model);
  root.add(model);
  // GLTF is Y-up, with the supplied face along +Z. The game's forward axis is -Z.
  model.rotation.y = Math.PI;
  model.updateMatrixWorld(true);
  const bounds = new T.Box3().setFromObject(model,true);
  const scale = 1.86 / bounds.getSize(new T.Vector3()).y;
  model.scale.multiplyScalar(scale);
  model.position.y = -bounds.min.y * scale;
  model.updateMatrixWorld(true);
  model.traverse(object => {
    if (!object.isMesh) return;
    object.castShadow = true;object.receiveShadow = true;
    // Animated bounds change each frame; don't cull against an obsolete bind-pose box.
    if (object.isSkinnedMesh) object.frustumCulled = false;
  });
  const mixer = new T.AnimationMixer(model);
  const swim=mixer.clipAction(swimmingClip(await loadSwimming(),model));swim.setLoop(T.LoopRepeat,Infinity);let swimBlend=0;
  // Numbered clips belong to the replacement player rig; legacy NPC rigs keep their own clips.
  const brianRig=gltf.animations.some(c=>c.name==='b3bad373-1e88-4458-a5e6-1cf1e49c43c1');
  const numberedRig=brianRig||gltf.animations.some(c=>c.name==='human_000028');
  const clipNames=brianRig?{
    "HumanLegSweep": "1faf6762-de44-4261-96c7-444861b0e82f",
    "HumanRunningJump": "211970e9-825f-4ef7-8239-1bde7c580639",
    "HumanInjuredRun": "451f617a-e458-4e14-8d4b-9a7ebab442d6",
    "RelaxedIdle": "b3bad373-1e88-4458-a5e6-1cf1e49c43c1",
    "HumanTwoCycleSprint": "b7f76003-616e-4701-81fd-dada9ac1fc8a",
    "HumanPunch": "b89f3c2c-846c-4772-8033-faa8c1becc28",
    "HumanJogging": "b7f76003-616e-4701-81fd-dada9ac1fc8a",
    "HumanLowCrawl": "human_000036",
    "HumanStandingReactDeathLeft": "human_000014"
}:numberedRig?{HumanJogging:'human_000067',HumanTwoCycleSprint:'human_000067',HumanLowCrawl:'human_000036',HumanRunningJump:'human_000047',HumanLegSweep:'human_000084',HumanInjuredRun:'human_000028',HumanStandingReactDeathLeft:'human_000014'}:{};
  const findClip=name=>gltf.animations.find(c=>c.name===(clipNames[name]??name));
  const sourceWalk = findClip('HumanJogging');
  const sourceDeath = findClip('HumanStandingReactDeathLeft');
  if (!sourceWalk) throw new Error('HumanJogging clip missing');
  const walkClip = sourceWalk.clone();
  // Gameplay moves the actor. Keep authored vertical bob but remove horizontal root motion.
  for (const track of walkClip.tracks) {
    if (!/(Hips|Armature)\.position$/.test(track.name)) continue;
    for (let i=0;i<track.values.length;i+=3) {
      track.values[i]=track.values[0];track.values[i+2]=track.values[2];
    }
  }
  // Use neutral lower-body transforms: the first walking frame has a lifted foot.
  const standingBones=new Map();model.traverse(o=>{if(o.isBone&&/^(Hips|LeftUpLeg|RightUpLeg|LeftLeg|RightLeg|LeftFoot|RightFoot|LeftToeBase|RightToeBase)$/.test(o.name))standingBones.set(o.name,{position:o.position.toArray(),quaternion:o.quaternion.toArray(),scale:o.scale.toArray()});});
  const idleTracks = walkClip.tracks.map(track => {
    const copy = track.clone(), count = track.getValueSize();
    copy.times = new Float32Array([0]);
    const binding=T.PropertyBinding.parseTrackName(track.name),neutral=standingBones.get(binding.nodeName);
    copy.values = neutral?.[binding.propertyName]?new Float32Array(neutral[binding.propertyName]):track.values.slice(0,count);
    return copy;
  });
  const nativeIdle=gltf.animations.find(c=>c.name==='HumanIdle');
  const idle=mixer.clipAction(nativeIdle??(numberedRig?findClip(brianRig?'RelaxedIdle':'human_000091'):null)??new T.AnimationClip('StandingPose',1,idleTracks));
  const walk = mixer.clipAction(walkClip);
  const authored=name=>{const source=findClip(name);if(!source)throw Error(name+' missing');const clip=source.clone();if(nativeIdle&&name==='HumanTwoCycleSprint')return clip;for(const track of clip.tracks)if(/(Hips|Armature)\.position$/.test(track.name))for(let i=0;i<track.values.length;i+=3){track.values[i]=track.values[0];track.values[i+2]=track.values[2];if(name==='HumanRunningJump'&&!nativeIdle)track.values[i+1]=track.values[1];}return clip;};
  const relaxedIdle=numberedRig&&!brianRig?mixer.clipAction(authored('human_000000')):idle;let idleTime=0;
  const run=mixer.clipAction(authored('HumanTwoCycleSprint')),crawl=mixer.clipAction(authored('HumanLowCrawl')),runningJump=mixer.clipAction(authored('HumanRunningJump'));
  const injuredSource=numberedRig?findClip('HumanInjuredRun'):gltf.animations.find(c=>c.name.toLowerCase()==='humaninjuredrun');
  const injuredRun=injuredSource?mixer.clipAction(authored(injuredSource.name)):null;let injured=false;
  runningJump.setLoop(T.LoopOnce,1);runningJump.clampWhenFinished=true;
  const legSweep=mixer.clipAction(authored('HumanLegSweep'));legSweep.setLoop(T.LoopOnce,1);legSweep.clampWhenFinished=true;const punch=brianRig?mixer.clipAction(authored('HumanPunch')):null;
  if(punch){punch.setLoop(T.LoopOnce,1);punch.clampWhenFinished=true;}
  let meleeTime=0,meleeAction=legSweep;
  function startMelee(action){
    if(!action||eatProgress!==null||dying||riding||airborne||inWater||traversalState!=='ground'||meleeTime>0)return false;
    meleeAction=action;meleeTime=action.getClip().duration;shotTime=0;transition(action,.09);return true;
  }
  let hitTime=0,hitStrength=0,hitSide=0,reloadRemaining=0;
  let onFootMovement=true,movementDirection=1,jumpAuthored=false,poseTransition=0;const displayedPose=[];
  const death = sourceDeath ? mixer.clipAction(sourceDeath) : null;
  if (death) {death.setLoop(T.LoopOnce,1);death.clampWhenFinished=true;}
  const gestureClip=findClip('HumanArrivalGesture');
  const arrivalGesture=gestureClip?mixer.clipAction(gestureClip):null;
  if(arrivalGesture){arrivalGesture.setLoop(T.LoopOnce,1);arrivalGesture.clampWhenFinished=true;}
  let arrivalGestureTime=null,arrivalJumpTime=null,eatProgress=null;
  let current = idle, dying = false, riding = false, airborne = false, inWater = false;
  const basePosition=model.position.clone();
  const bones={};model.traverse(o=>{if(o.isBone)bones[o.name]=o;});
  let parachuteMotion=null,fallBlend=0,airTime=0,groundClearance=100;const exitPose=new Map();
  let traversalState='ground',climbPhase=0,climbVertical=0,climbLateral=0,mantleProgress=0,crouching=false,poseWeight=0;
  let fixedRunRate=null,runContinuity=0;
  let seatedBase=null,verticalSpeed=0,landingTime=1,landingStrength=0,movementSpeed=0,walkPace=numberedRig?7.4:4.6,runPace=7.4,gaitMax=1.5,gaitMin=.25,runThreshold=5.2,sprinting=false,gaitPhase=0,shotTime=0,recoil=0,aiming=false;const aimDirection=new T.Vector3(0,0,-1);
  function ridingPose(){
    if(seatedBase)for(const [bone,q,p] of seatedBase){bone.quaternion.copy(q);bone.position.copy(p);}
    for(const name of ['Spine','Spine1','Spine2']){if(bones[name])bones[name].quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.3));}
    model.updateMatrixWorld(true);
    const hips=bones.Hips;if(!hips)return;
    const hipPoint=root.worldToLocal(hips.getWorldPosition(new T.Vector3()));
    model.position.add(new T.Vector3(0,.68,.35).sub(hipPoint));
    model.updateMatrixWorld(true);
    for(const [side,sign] of [['Left',-1],['Right',1]]){
      const target=(x,y,z)=>root.localToWorld(new T.Vector3(x,y,z));
      solveLimb(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],target(sign*.43,.13,.05),target(sign*.50,.55,-.55));
      solveLimb(bones[side+'Arm'],bones[side+'ForeArm'],bones[side+'Hand'],target(sign*.36,.88,-.21),target(sign*.75,1.05,.05));
    }
  }
  idle.play();mixer.update(0);
  seatedBase=Object.values(bones).map(b=>[b,b.quaternion.clone(),b.position.clone()]);
  const animatedObjects=Object.values(bones);for(const clip of gltf.animations)for(const track of clip.tracks){const name=T.PropertyBinding.parseTrackName(track.name).nodeName,node=model.getObjectByName(name);if(node&&node!==model)animatedObjects.push(node);}
  const animationPose=createAnimationPoseCache(animatedObjects);
  for(const b of Object.values(bones))displayedPose.push([b,b.quaternion.clone(),b.position.clone()]);
  function transition(next,duration=.2) {
    if (next===current) return;
    const savedRunTime=fixedRunRate!==null&&next===run?run.time:null;
    next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();
    if(savedRunTime!==null)next.time=savedRunTime;
    current.crossFadeTo(next,duration,false);current=next;
  }
  const weapon=hasRifle?(rifleTemplate?rifleTemplate.clone(true):buildRifle(numberedRig)):null;
  const magazine=weapon?.getObjectByName('reload-magazine');
  if(weapon)root.add(weapon);
  let aimWeight=0,armed=hasRifle;const recoilState={offset:0,velocity:0};
  model.updateMatrixWorld(true);const holsterBone=bones.Spine2||bones.Spine;
  const restSpine=holsterBone.getWorldQuaternion(new T.Quaternion());
  const holsterOrientation=new T.Quaternion().setFromEuler(new T.Euler(-Math.PI/2,0,-.35));

  // Bind the passenger sling in the authored idle pose. Its world transform
  // then includes the final torso animation, incline correction and model scale.
  const sling=weapon&&nativeIdle?new T.Object3D():null;
  if(sling){
   root.add(sling);
   sling.position.copy(root.worldToLocal(holsterBone.getWorldPosition(new T.Vector3()))).add(new T.Vector3(.06,-.13,.32));
   sling.quaternion.copy(holsterOrientation);
   holsterBone.attach(sling);
  }
  const flash=weapon?new T.Mesh(new T.ConeGeometry(.065,.22,7),new T.MeshBasicMaterial({color:0xffcf89,transparent:true,opacity:.9,depthWrite:false})):null;if(flash){flash.rotation.x=-Math.PI/2;flash.position.z=-.67;flash.visible=false;weapon.add(flash); }
  const produce=new T.Mesh(produceGeometry,produceMaterial);produce.name='greenhouse-produce';produce.visible=false;root.add(produce);
  const drink=createDrinkPose(root,model,bones);
  function eatPose(){
   if(eatProgress!==null&&drink.apply(eatProgress)){produce.visible=false;return;}
   produce.visible=eatProgress!==null&&!dying;if(!produce.visible)return;
   const {weight,bite}=eatingPose(eatProgress);model.updateMatrixWorld(true);
   const hand=bones.RightHand,head=bones.Head;if(!hand||!head){produce.visible=false;return;}
   const point=head.getWorldPosition(new T.Vector3());root.worldToLocal(point);point.y-=.12;point.z-=.12;point.x+=.065;point.y+=bite;
   const target=root.localToWorld(point),start=hand.getWorldPosition(new T.Vector3());target.lerpVectors(start,target,weight);
   solveLimb(bones.RightArm,bones.RightForeArm,hand,target,root.localToWorld(new T.Vector3(.42,1.25,-.12)));
   head.rotation.x+=weight*.045+bite*.7;model.updateMatrixWorld(true);
   produce.position.copy(root.worldToLocal(hand.getWorldPosition(new T.Vector3())));produce.position.z-=.025;
   produce.scale.setScalar(.9*(1-eatProgress*.35));
  }
  function upperBody(dt){
   if(!weapon)return;
   shotTime=Math.max(0,shotTime-dt);recoil=stepRecoil(recoilState,dt);gaitPhase+=dt*(sprinting?13:7);
   const allowed=arrivalGestureTime===null&&eatProgress===null&&armed&&meleeTime<=0&&!inWater&&!dying&&!['climb','mantle','glide'].includes(traversalState);
   const reloading=allowed&&reloadRemaining>0;
   const aimingNow=(aiming||shotTime>0||reloading)&&allowed;
   const pose=reloading?reloadMotion(reloadRemaining):null;
   if(magazine){
    magazine.position.set(pose?-.055*pose.withdraw:0,pose?-.17*pose.withdraw:0,pose?.withdraw*.085||0);
    magazine.visible=!pose||!pose.exchanged;
   }
   aimWeight=T.MathUtils.damp(aimWeight,aimingNow?1:0,aimingNow?18:10,dt);
   if(!allowed)aimWeight=0;
   weapon.visible=armed&&!dying;flash.visible=shotTime>.605&&aimWeight>.45;
   model.updateMatrixWorld(true);
   if(sling&&aimWeight<.001&&!aimingNow){
    if(weapon.parent!==sling){sling.add(weapon);weapon.position.set(0,0,0);weapon.quaternion.identity();}
    return;
   }
   if(sling&&weapon.parent!==root)root.add(weapon);
   const worldRoot=root.getWorldQuaternion(new T.Quaternion());
   const delta=worldRoot.clone().invert().multiply(holsterBone.getWorldQuaternion(new T.Quaternion())).multiply(restSpine.clone().invert());
   const anchor=root.worldToLocal(holsterBone.getWorldPosition(new T.Vector3()));
   const stowed=anchor.clone().add(new T.Vector3(.06,-.13,.32).applyQuaternion(delta));
   const stowedQ=delta.clone().multiply(holsterOrientation);
   const direction=aimDirection.clone().normalize();direction.y=T.MathUtils.clamp(direction.y,-.8,.8);direction.normalize();
   const aimQ=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,-1),direction);
   // Stock rests at the animated shoulder instead of a fixed world-height point.
   const shoulder=bones.RightArm?root.worldToLocal(bones.RightArm.getWorldPosition(new T.Vector3())):new T.Vector3(.24,riding?1:1.4,0);
   const motion=Math.min(movementSpeed/7,1),sway=Math.sin(gaitPhase)*.008*motion;
   aimQ.multiply(new T.Quaternion().setFromEuler(new T.Euler(recoil*1.3,sway,Math.sin(gaitPhase*.5)*.004*motion)));
   const held=shoulder.add(new T.Vector3(.015,-.055,-.035)).sub(new T.Vector3(0,0,.34).applyQuaternion(aimQ));
   held.addScaledVector(direction,-recoil);held.y+=Math.sin(gaitPhase*2)*.005*motion;
   weapon.position.lerpVectors(stowed,held,aimWeight);weapon.quaternion.slerpQuaternions(stowedQ,aimQ,aimWeight);if(pose){weapon.rotateZ(-.47*pose.tilt);weapon.rotateX(-.18*pose.tilt);weapon.position.y-=.09*pose.tilt;}weapon.updateMatrixWorld(true);
   if(aimWeight>.001){
    for(const[side,grip]of[['Right',new T.Vector3(0,-.145,.052)],['Left',new T.Vector3(0,-.045,-.24)]]){
     const upper=bones[side+'Arm'],lower=bones[side+'ForeArm'],hand=bones[side+'Hand'];if(!upper||!lower||!hand)continue;
     const before=[upper.quaternion.clone(),lower.quaternion.clone()];
     if(side==='Left'&&pose){
      grip.lerp(new T.Vector3(-.025-.055*pose.withdraw,-.19-.17*pose.withdraw,-.105+.085*pose.withdraw),pose.reach);
      grip.lerp(new T.Vector3(-.055,.015,-.09+.08*pose.rack),pose.bolt);
     }
     const target=weapon.localToWorld(grip),pole=root.localToWorld(new T.Vector3(side==='Left'?-.32:.38,shoulder.y-.32,-.05));
     solveLimb(upper,lower,hand,target,pole);
     // Fade the arm overlay with the draw/holster motion; do not snap from jogging.
     upper.quaternion.slerpQuaternions(before[0],upper.quaternion.clone(),aimWeight);
     lower.quaternion.slerpQuaternions(before[1],lower.quaternion.clone(),aimWeight);upper.updateWorldMatrix(false,true);
    }
   }
  }

  function traversalPose(dt){if(meleeTime>0)return;if(traversalState==='climb'&&current===crawl)return;
   const special=['climb','mantle','glide'].includes(traversalState)||crouching;poseWeight=T.MathUtils.damp(poseWeight,special?1:0,12,dt);if(dying||riding)return;if(!special){if(poseWeight>.001)for(const [bone,q]of exitPose)bone.quaternion.slerp(q,poseWeight);return;}
   const before=Object.values(bones).map(b=>[b,b.quaternion.clone()]);
   if(crouching)model.position.y-=.32*poseWeight;if(traversalState==='climb'){model.position.y-=.035*Math.pow(Math.sin(climbPhase),2)*poseWeight;model.position.x+=Math.sin(climbPhase)*.035*poseWeight;if(bones.Spine){bones.Spine.rotation.x+=.08*poseWeight;bones.Spine.rotation.z+=Math.sin(climbPhase)*.045*poseWeight;}}if(traversalState==='mantle'&&bones.Spine)bones.Spine.rotation.x+=Math.sin(mantleProgress*Math.PI)*.18*poseWeight;
   model.updateMatrixWorld(true);
   for(const[side,sign,offset]of[['Left',-1,0],['Right',1,Math.PI]]){
    const swing=Math.sin(climbPhase+offset),cycle=((climbPhase/(Math.PI*2)+offset/(Math.PI*2))%1+1)%1,stance=cycle<.58,reach=stance?0:(cycle-.58)/.42,travel=stance?cycle*.95:.551*(1-reach*reach*(3-2*reach)),dominant=Math.max(Math.abs(climbVertical),Math.abs(climbLateral),.001),verticalShare=climbVertical/dominant,lateralShare=climbLateral/dominant,climbing=traversalState==='climb'||traversalState==='mantle';
    const point=(x,y,z)=>root.localToWorld(new T.Vector3(x,y,z));
    if(climbing){const mantle=traversalState==='mantle',gripX=sign*.29+(verticalShare===0?.22:0)-travel*lateralShare,gripY=mantle?1.55-mantleProgress*.65:(verticalShare<0?1.25:1.8)-travel*verticalShare,lift=stance?0:Math.sin(reach*Math.PI)*.16;solveLimb(bones[side+'Arm'],bones[side+'ForeArm'],bones[side+'Hand'],point(gripX,gripY,-.45+lift),point(sign*.6,1.2,-.15));const footCycle=((cycle+.5)%1),footReach=footCycle<.58?0:(footCycle-.58)/.42,footTravel=footCycle<.58?footCycle*.95:.551*(1-footReach*footReach*(3-2*footReach));solveLimb(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],point(sign*.23-footTravel*lateralShare,(verticalShare<0?.11:.66)-footTravel*verticalShare,-.43+Math.sin(footReach*Math.PI)*.12),point(sign*.45,.7,-.1));}
    else if(traversalState==='glide'){solveLimb(bones[side+'Arm'],bones[side+'ForeArm'],bones[side+'Hand'],point(sign*.25,1.85-(parachuteMotion?.brake||0)*.40-Math.max(0,-sign*(parachuteMotion?.bank||0))*.65,-.1),point(sign*.7,1.45,0));solveLimb(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],point(sign*.21,.13,.18),point(sign*.22,.7,-.5));}
    else if(crouching)solveLimb(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],point(sign*.17,.08,0),point(sign*.24,.55,-.6));
   }
   for(const[b,q]of before){if(!exitPose.has(b))exitPose.set(b,new T.Quaternion());exitPose.get(b).copy(b.quaternion);b.quaternion.slerpQuaternions(q,b.quaternion.clone(),poseWeight);}
  }
  function freefallPose(dt){
   const falling=airborne&&traversalState==='fall'&&!riding&&!dying;
   airTime=falling?airTime+dt:0;
   // A normal jump belongs to the authored clip. Procedural freefall takes
   // over only on a prolonged fall, not during the clip's landing anticipation.
   const authoredFall=current===runningJump?T.MathUtils.smoothstep(airTime,1.15,1.55):1;
   fallBlend=T.MathUtils.damp(fallBlend,falling?authoredFall:0,10,dt);
   if(!falling||fallBlend<.001)return;
   const before=Object.values(bones).map(b=>[b,b.quaternion.clone()]);
   const jump=jumpPose(airTime,verticalSpeed,groundClearance);
   const fast=T.MathUtils.smoothstep(-verticalSpeed,5,28),rise=T.MathUtils.clamp(verticalSpeed/5,0,1),settle=T.MathUtils.smoothstep(airTime,.15,1.2);
   // Air resistance gradually opens the stance; small asymmetric corrections avoid a rigid pose.
   if(bones.Spine)bones.Spine.rotation.x+=fast*.16*fallBlend;
   model.updateMatrixWorld(true);
   for(const [side,sign]of[['Left',-1],['Right',1]]){
    const point=(x,y,z)=>root.localToWorld(new T.Vector3(x,y,z));
    const balance=Math.sin(airTime*2.1+sign*.8)*.035*fast*settle;
    solveLimb(bones[side+'Arm'],bones[side+'ForeArm'],bones[side+'Hand'],point(sign*(.34+.31*fast),1.15+.15*fast+balance+.22*jump.rise-.12*jump.prepare,-.14-.12*jump.rise),point(sign*.8,1.35,.05));
    solveLimb(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],point(sign*(.17+.10*fast),.08+.25*jump.tuck+fast*(.08+sign*.025)*(1-jump.prepare),.08+.17*fast*(1-jump.prepare)-.12*jump.prepare),point(sign*.35,.65,-.48));
   }
   for(const [b,q]of before)b.quaternion.slerpQuaternions(q,b.quaternion.clone(),fallBlend);
  }
  onProgress(100);
  return {
    root,model,bones,source:gltf,rest,weapon,
    setHealth(value){injured=Number.isFinite(value)&&value>0&&value<=40;},
    get injured(){return injured;},
    setEating(progress,bottle=null){drink.set(progress===null?null:bottle);eatProgress=progress;produce.visible=progress!==null;if(progress!==null){aiming=false;shotTime=0;meleeTime=0;}},
    get eating(){return eatProgress!==null;},
    get movementAnimation(){return current.getClip().name;},
    get releasedMagazine(){return weapon?.visible&&armed&&!dying?magazine:null;},
    get weaponReady(){return armed&&aimWeight>.85;},
    setArmed(value){if(!weapon)return;armed=!!value;weapon.visible=armed&&!dying;if(!armed){aiming=false;aimWeight=0;shotTime=0;reloadRemaining=0;flash.visible=false;}},
    getMuzzlePoint(){if(!weapon)return null;root.updateWorldMatrix(true,true);return weapon.localToWorld(new T.Vector3(0,0,-.67));},
    get kicking(){return meleeTime>0;},
    kick(){return startMelee(legSweep);},
    punch(){return startMelee(punch);},
    getHitPoint(){root.updateWorldMatrix(true,true);return (bones.Spine2||bones.Spine||model).getWorldPosition(new T.Vector3());},
    setMovement(speed,onFoot=true,water=false,direction=1) {
      inWater=water&&onFoot;movementSpeed=speed;
      if (dying) return;
      onFootMovement=onFoot;movementDirection=direction;
    },
    setTraversal(state,phase,crouch,vertical=0,lateral=0,mantle=0){traversalState=state;climbPhase=phase;crouching=crouch;climbVertical=vertical;climbLateral=lateral;mantleProgress=mantle;},
    setParachuteMotion(value){parachuteMotion=value;},
    setSprint(value){sprinting=value;},
    get arrivalGestureDuration(){return gestureClip?.duration??0;},
    setArrivalGestureTime(seconds){arrivalGestureTime=seconds;},
    setArrivalJumpTime(seconds){arrivalJumpTime=seconds;},
    setGaitPaces(walk,run){walkPace=walk;runPace=run;gaitMax=1.5;gaitMin=0;runThreshold=Math.min(5.2,run*.8);},
    setRunPlaybackRate(rate){fixedRunRate=Number.isFinite(rate)?T.MathUtils.clamp(rate,.5,1.5):null;run.setLoop(T.LoopRepeat,Infinity);run.clampWhenFinished=false;},
    setWalkPace(value){walkPace=Math.max(.1,value);},
    setAim(direction,value){aimDirection.copy(direction);aiming=value;},
    fire(){if(!armed)return;shotTime=.65;kickRecoil(recoilState);},
    hit(direction,strength=1){hitTime=.45;hitStrength=Math.min(2,strength);hitSide=direction.x;},
    setReload(value){reloadRemaining=value;},
    setRiding(value){if(riding&&!value)for(const [b,q,p] of seatedBase){b.quaternion.copy(q);b.position.copy(p);}riding=value;},
    setVerticalSpeed(value){verticalSpeed=value;},
    setGroundClearance(value){groundClearance=Math.max(0,value);},
    land(impact){landingTime=0;landingStrength=T.MathUtils.clamp(impact/9,.2,1);},
    setAirborne(value,authoredJump=false){if(value!==airborne)poseTransition=.14;if(value&&!airborne)jumpAuthored=authoredJump||movementSpeed>2;if(!value)jumpAuthored=false;if(airborne&&!value)for(const [b,q,p] of seatedBase){b.quaternion.copy(q);b.position.copy(p);}airborne=value;},
    update(dt) {idleTime=numberedRig&&!dying&&!riding&&!airborne&&!inWater&&traversalState==='ground'&&movementSpeed<=.2&&!aiming&&shotTime<=0&&reloadRemaining<=0&&meleeTime<=0&&eatProgress===null?idleTime+dt:0;landingTime+=dt;meleeTime=Math.max(0,meleeTime-dt);if(dying||riding||airborne||traversalState!=='ground')meleeTime=0;
    if(airborne&&jumpAuthored&&current!==runningJump&&verticalSpeed<=0)jumpAuthored=false;
    if(!dying){runContinuity=onFootMovement&&movementSpeed>.2?.12:Math.max(0,runContinuity-dt);const moving=onFootMovement&&(movementSpeed>.2||fixedRunRate!==null&&current===run&&sprinting&&!aiming&&runContinuity>0),next=arrivalGestureTime!==null&&arrivalGesture?arrivalGesture:eatProgress!==null?idle:arrivalJumpTime!==null?runningJump:meleeTime>0?meleeAction:inWater&&!riding?swim:traversalState==='climb'?crawl:airborne?(jumpAuthored?runningJump:idle):moving?(injured&&injuredRun&&!crouching?injuredRun:sprinting&&(nativeIdle||movementSpeed>runThreshold)&&!crouching?run:walk):(idleTime>2.5?relaxedIdle:idle);
     if(next!==current){const phase=current.time/current.getClip().duration%1,sync=[walk,run,injuredRun].includes(next)&&[walk,run,injuredRun].includes(current);transition(next,nativeIdle&&(next===runningJump||current===runningJump)?.22:next===runningJump?.07:current===runningJump?.14:.2);if(next===runningJump){next.time=.06;next.setEffectiveTimeScale(T.MathUtils.clamp((next.getClip().duration-.06)/Math.max(.55,2*verticalSpeed/9.81),.7,1.6));fallBlend=0;airTime=0;}if(sync)next.time=phase*next.getClip().duration;}
     if(next===arrivalGesture&&arrivalGestureTime!==null){next.time=arrivalGestureTime;next.setEffectiveTimeScale(0);}
     else if(arrivalJumpTime!==null){next.time=arrivalJumpTime;next.setEffectiveTimeScale(0);}
     else if(next===swim)next.setEffectiveTimeScale(T.MathUtils.clamp(.65+movementSpeed*.18,.65,1.25));
     else if(next===crawl)next.setEffectiveTimeScale(Math.hypot(climbVertical,climbLateral)>.05?Math.sign(climbVertical||climbLateral)*T.MathUtils.clamp(Math.hypot(climbVertical,climbLateral)/2.1,.25,1.5):0);
     else if(next===run&&fixedRunRate!==null)next.setEffectiveTimeScale(movementDirection*fixedRunRate);
     else if(next===injuredRun)next.setEffectiveTimeScale(movementDirection*T.MathUtils.clamp(movementSpeed/(sprinting?runPace:walkPace),.25,1.35));
     else if(next===walk||next===run)next.setEffectiveTimeScale(movementDirection*T.MathUtils.clamp(movementSpeed/(next===run?runPace:walkPace),gaitMin,gaitMax));}
model.position.copy(basePosition);model.rotation.y=Math.PI;model.rotation.x=parachuteMotion?parachuteMotion.bodyPitch:0;model.rotation.z=parachuteMotion?-parachuteMotion.bodyRoll:0;if(parachuteMotion)model.position.x-=Math.sin(parachuteMotion.bodyRoll)*.45;animationPose.restore();mixer.update(dt);animationPose.capture();if(dying)return;if(riding)ridingPose();else if(airborne&&!dying&&current!==runningJump){for(const [bone,q,p] of seatedBase){bone.quaternion.copy(q);bone.position.copy(p);}for(const side of ['Left','Right']){if(bones[side+'Arm'])bones[side+'Arm'].rotation.x-=.18;if(bones[side+'ForeArm'])bones[side+'ForeArm'].rotation.x-=.25;const thigh=bones[side+'UpLeg'],knee=bones[side+'Leg'];if(thigh)thigh.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-(.12+.30*T.MathUtils.clamp((verticalSpeed+3)/8,0,1))));if(knee)knee.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),(.20+.45*T.MathUtils.clamp((verticalSpeed+3)/8,0,1))));}}else if(!inWater&&!dying&&!riding&&!airborne&&arrivalJumpTime===null&&meleeTime<=0&&landingTime<.68){const bend=landingCompression(landingTime,landingStrength);model.updateMatrixWorld(true);const feet=['Left','Right'].map(side=>[side,bones[side+'Foot']?.getWorldPosition(new T.Vector3())]);model.position.y-=.28*bend;if(bones.Spine)bones.Spine.rotation.x+=.20*bend;for(const [side,foot] of feet){if(!foot)continue;const sign=side==='Left'?-1:1;const planted=root.localToWorld(new T.Vector3(sign*.18,.08,-.045));foot.lerp(planted,Math.min(1,bend*2));model.updateMatrixWorld(true);const pole=root.localToWorld(new T.Vector3(sign*.30,.45,-.7));solveLimb(bones[side+'UpLeg'],bones[side+'Leg'],bones[side+'Foot'],foot,pole);if(bones[side+'Arm'])bones[side+'Arm'].rotation.z+=sign*.14*bend;if(bones[side+'ForeArm'])bones[side+'ForeArm'].rotation.x-=.25*bend;}}if(current===crawl&&traversalState==='climb'){model.quaternion.setFromEuler(new T.Euler(0,Math.PI,0));model.rotateX(-Math.PI/2);model.updateMatrixWorld(true);if(bones.Hips){const hip=root.worldToLocal(bones.Hips.getWorldPosition(new T.Vector3()));model.position.add(new T.Vector3(0,.95,-.06).sub(hip));}}if(arrivalJumpTime===null)freefallPose(dt);traversalPose(dt);swimBlend=T.MathUtils.damp(swimBlend,inWater&&!riding&&!dying?1:0,12,dt);if(swimBlend>.001)alignSwimmer(model,root,bones.Hips,swimBlend);upperBody(dt);eatPose();hitTime=Math.max(0,hitTime-dt);if(hitTime>0&&bones.Spine2){const response=Math.sin(hitTime/.45*Math.PI)*hitStrength;bones.Spine2.rotation.x-=response*.13;bones.Spine2.rotation.z+=hitSide*response*.09;}
     // Preserve the displayed pose through takeoff/landing instead of exposing
     // an intermediate mixer/IK pose for a frame. No steady-flight filtering.
     const transitionWeight=T.MathUtils.smoothstep(poseTransition,0,.14),poseAlpha=1-transitionWeight*Math.exp(-dt*35);for(const [bone,q,p] of displayedPose){if(poseTransition>0&&!dying&&!riding){bone.quaternion.slerpQuaternions(q,bone.quaternion,poseAlpha);bone.position.lerpVectors(p,bone.position,poseAlpha);}q.copy(bone.quaternion);p.copy(bone.position);}poseTransition=Math.max(0,poseTransition-dt);},
    die() {drink.release();arrivalGestureTime=null;eatProgress=null;produce.visible=false;if(death){dying=true;if(weapon)weapon.visible=false;transition(death,.12);return death.getClip().duration;}return 0;},
    reset() {drink.release();arrivalGestureTime=null;idleTime=0;eatProgress=null;produce.visible=false;runContinuity=0;run.time=0;arrivalJumpTime=null;hitTime=0;reloadRemaining=0;inWater=false;swimBlend=0;poseTransition=0;meleeTime=0;jumpAuthored=false;onFootMovement=true;movementDirection=1;fallBlend=0;airTime=0;exitPose.clear();parachuteMotion=null;model.rotation.x=model.rotation.z=0;traversalState='ground';crouching=false;poseWeight=0;mixer.stopAllAction();dying=false;riding=false;airborne=false;landingTime=1;verticalSpeed=0;shotTime=0;recoil=0;recoilState.offset=0;recoilState.velocity=0;aimWeight=0;aiming=false;sprinting=false;model.position.copy(basePosition);current=idle;animationPose.restore();idle.reset().setEffectiveWeight(1).play();mixer.update(0);animationPose.capture();for(const [b,q,p] of displayedPose){q.copy(b.quaternion);p.copy(b.position);}},
    getAnimation:findClip,
    clips:gltf.animations.map(c=>c.name)
  };
}
