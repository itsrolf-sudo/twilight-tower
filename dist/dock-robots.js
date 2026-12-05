import * as T from './vendor/three.module.js';
import {loadGLB} from './assets.js';
import {seamlessIdle} from './enso-monk.js';
import {npcBlocks} from './dock-npc.js';

const specs=[
 {asset:'cyborg-female',name:'Cyborg',height:1.8},
 {asset:'robot-man',name:'Robot',height:1.95},
 {asset:'dock-resident',idleName:'aa23678a-263b-4e40-952d-1c9002b252e1',name:'Dock resident',height:1.58,faceArrival:true}
];
const conversation=[
 [1,'Harbor scan complete. Two functioning units. One questionable dock.'],
 [0,'Your optimism module appears to be damaged.'],
 [1,'Negative. It was removed to conserve power.'],
 [0,'Then conserve some more. Watch the water.'],
 [1,'Movement detected. A raft is approaching.'],
 [0,'Let them land. We have enough problems.']
];

export function prepareDockRobot(gltf,spec){
 const model=gltf.scene,root=new T.Group();root.name=spec.name;root.add(model);
 const idleSource=gltf.animations.find(c=>spec.idleName?c.name===spec.idleName:/idle|talking/i.test(c.name));
 const runSource=gltf.animations.find(c=>/running|sprinting/i.test(c.name));
 const deathSource=gltf.animations.find(c=>/dying/i.test(c.name));
 if(!idleSource||!runSource||!deathSource)throw Error('Missing dock resident animation: '+spec.asset);
 const idleClip=seamlessIdle(idleSource),runClip=seamlessIdle(runSource),deathClip=deathSource.clone();
 const hipTrack=idleClip.tracks.find(t=>/Hips\.position$/.test(t.name));
 for(const clip of [runClip,deathClip])for(const track of clip.tracks){
  if(!/Hips\.position$/.test(track.name)||!hipTrack)continue;
  const x=track.values[0],z=track.values[2];
  for(let i=0;i<track.values.length;i+=3){track.values[i]+=hipTrack.values[0]-x;track.values[i+2]+=hipTrack.values[2]-z;}
 }
 const mixer=new T.AnimationMixer(model),idle=mixer.clipAction(idleClip),run=mixer.clipAction(runClip),death=mixer.clipAction(deathClip);
 idle.play();mixer.update(0);model.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(model,true),scale=spec.height/bounds.getSize(new T.Vector3()).y;
 model.scale.multiplyScalar(scale);model.position.y-=bounds.min.y*scale;root.updateMatrixWorld(true);
 const bones=[];model.traverse(o=>{if(o.isBone)bones.push(o);if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;}});
 const forward=new T.Vector3();
 for(const side of ['Left','Right']){
  const toe=bones.find(b=>b.name.endsWith(side+'ToeBase')),foot=bones.find(b=>b.name.endsWith(side+'Foot'));
  if(toe&&foot)forward.add(toe.getWorldPosition(new T.Vector3()).sub(foot.getWorldPosition(new T.Vector3())));
 }
 model.rotation.y-=Math.atan2(forward.x,forward.z);
 const rootRun=runSource.tracks.find(t=>/Hips\.position$/.test(t.name));
 const v=rootRun?.values;
 const pace=v?Math.hypot(v[v.length-3]-v[0],v[v.length-1]-v[2])*bones.find(b=>/Hips$/.test(b.name)).parent.getWorldScale(new T.Vector3()).x/runSource.duration:3;
 death.setLoop(T.LoopOnce,1);death.clampWhenFinished=true;
 let action=idle;
 const actor={root,model,mixer,idle,run,death,hits:0,dead:false,flee:false,speed:0,target:null,spawn:new T.Vector3(),spawnYaw:0,faceArrival:!!spec.faceArrival,pace:T.MathUtils.clamp(pace,2.5,5),lastBullet:null,
  transition(next){if(action===next)return;next.reset().setEffectiveWeight(1).play();action.crossFadeTo(next,.22,false);action=next;},
  reset(){mixer.stopAllAction();action=idle;idle.reset().play();mixer.update(0);this.hits=0;this.dead=this.flee=false;this.speed=0;this.target=null;this.lastBullet=null;root.position.copy(this.spawn);root.rotation.y=this.spawnYaw;}
 };
 return actor;
}

export async function createDockRobots(scene,dock,notify=()=>{},loader=loadGLB,audioFactory=url=>typeof Audio==='undefined'?null:new Audio(url)){
 const actors=await Promise.all(specs.map(async spec=>prepareDockRobot(await loader('./assets/'+spec.asset),spec)));
 const plan=dock.plan,point=new T.Vector3(),candidate=new T.Vector3(),sphere=new T.Sphere();
 const nodes=[];
 // A small dock-only navigation grid respects the lamp, movable crates and bollards.
 for(let z=-plan.d/2+2;z<=plan.d/2-2;z++)for(let x=-plan.w/2+2;x<=plan.w/2-2;x++){
  const p=new T.Vector3(plan.x+x,plan.height,plan.z+z);
  if(!dock.blocked(p,p,.65,2))nodes.push(p);
 }
 function clear(from,to,actor,player){
  if(dock.blocked(from,to,.45,2))return false;
  if(player&&npcBlocks(from,to,player,.45,2))return false;
  return !actors.some(other=>other!==actor&&!other.dead&&npcBlocks(from,to,other.root.position,.45,2));
 }
 actors.forEach((a,i)=>{
  const preferred=new T.Vector3(plan.x+(a.faceArrival?4:-4),plan.height,plan.z+(a.faceArrival?2:i?1.3:-1.3));
  const p=nodes.filter(p=>actors.slice(0,i).every(other=>p.distanceTo(other.spawn)>2)).sort((a,b)=>a.distanceToSquared(preferred)-b.distanceToSquared(preferred))[0];
  if(!p)throw Error('Arrival dock has no free robot placement');
  a.spawn.copy(p);a.root.position.copy(p);a.spawnYaw=0;a.root.rotation.y=a.spawnYaw;scene.add(a.root);
 });
 const resident=actors.find(a=>a.faceArrival),voice=audioFactory('./assets/asian-old-lady/voice.mp3');
 if(voice){voice.preload='auto';voice.load?.();}
 let bumpPending=false,touching=false,voiceCooldown=0,voiceBusy=false;
 function stopVoice(){if(voice){voice.pause();voice.currentTime=0;}voiceBusy=false;}
 if(voice)voice.onended=voice.onerror=()=>{voiceBusy=false;};
 let line=0,delay=3,utterance=null,generation=0,subtitleTime=0;
 function silence(){generation++;if(utterance)globalThis.speechSynthesis?.cancel();utterance=null;subtitleTime=0;}
 function speak(enabled,player){
  if(line>=conversation.length)return;
  const [speaker,text]=conversation[line++],a=actors[speaker];
  notify(a.root.name+' · '+text);delay=2;
  const speech=globalThis.speechSynthesis;
  if(!enabled||!speech||!globalThis.SpeechSynthesisUtterance){subtitleTime=text.length*.065+1;return;}
  const u=new SpeechSynthesisUtterance(text),token=++generation;
  u.lang='en-US';u.pitch=speaker?.55:1.25;u.rate=.86;u.volume=.8*Math.max(0,1-a.root.position.distanceTo(player)/28);
  const voices=speech.getVoices();u.voice=voices.find(v=>v.lang.startsWith('en')&&v.localService)??voices.find(v=>v.lang.startsWith('en'))??null;
  u.onend=u.onerror=()=>{if(token===generation)utterance=null;};utterance=u;speech.speak(u);
 }
 function alarm(){stopVoice();silence();line=conversation.length;for(const a of actors)if(!a.dead){a.flee=true;a.target=null;}}
 return {actors,
  reset(){stopVoice();bumpPending=touching=false;voiceCooldown=0;silence();line=0;delay=3;for(const a of actors)a.reset();},
  blocked(from,to,r,h){
   let blocked=false;for(const a of actors)if(!a.dead&&npcBlocks(from,to,a.root.position,r,h)){blocked=true;if(a===resident&&!a.flee)bumpPending=true;}return blocked;
  },
  shot(ray,maxDistance){let best=null;
   for(const a of actors){if(a.dead)continue;
    for(const y of [.4,.95,1.5]){sphere.center.copy(a.root.position);sphere.center.y+=y;sphere.radius=.35;
     const hit=ray.intersectSphere(sphere,point);if(!hit)continue;const distance=hit.distanceTo(ray.origin);
     if(distance<=maxDistance&&(!best||distance<best.distance))best={actor:a,distance,point:hit.clone()};
    }
   }return best;
  },
  gunfire(origin){if(actors.some(a=>!a.dead&&a.root.position.distanceTo(origin)<55))alarm();},
  hit(hit,id){const a=hit.actor;if(a.dead||a.lastBullet===id)return;a.lastBullet=id;alarm();a.hits++;
   if(a.hits===3){a.dead=true;a.speed=0;a.transition(a.death);}
  },
  update(dt,player,enabled,sound,dialogueAllowed=true){
   if(!enabled){stopVoice();silence();bumpPending=false;return;}
   voiceCooldown=Math.max(0,voiceCooldown-dt);
   const residentDistance=resident.root.position.distanceTo(player);
   if(residentDistance>1.7)touching=false;
   if(!sound||!dialogueAllowed||resident.dead||resident.flee||residentDistance>24)stopVoice();
   if(bumpPending){
    if(!touching&&voiceCooldown===0&&!voiceBusy&&sound&&dialogueAllowed&&!resident.dead&&!resident.flee&&voice){
     silence();delay=4;voiceCooldown=14;voiceBusy=true;voice.currentTime=0;
     const playback=voice.play();playback?.catch(()=>{voiceBusy=false;});
    }
    touching=true;bumpPending=false;
   }
   if(voice)voice.volume=.85*Math.max(0,1-residentDistance/24);
   if((!sound||!dialogueAllowed)&&utterance)silence();
   const near=actors.some(a=>a.root.position.distanceTo(player)<24);
   if(!near&&utterance)silence();
   if(near&&dialogueAllowed&&!voiceBusy&&!actors.some(a=>a.flee||a.dead)&&!utterance){subtitleTime=Math.max(0,subtitleTime-dt);if(!subtitleTime){delay-=dt;if(delay<=0)speak(sound,player);}}
   for(const a of actors){
    a.root.visible=a.root.position.distanceToSquared(player)<350**2;
    if(a.dead){a.mixer.update(dt);continue;}
    if(!a.flee){if(a.faceArrival)a.root.rotation.y=a.spawnYaw;else{const other=actors.find(o=>o!==a&&!o.faceArrival);a.root.rotation.y=Math.atan2(other.root.position.x-a.root.position.x,other.root.position.z-a.root.position.z);}}
    else{
     if(!a.target||a.root.position.distanceTo(a.target)<.35){
      let best=null,score=-Infinity;
      for(const p of nodes){const distance=p.distanceTo(a.root.position);if(distance<2||!clear(a.root.position,p,a,player))continue;
       const value=p.distanceTo(player)+distance*.25;if(value>score){score=value;best=p;}
      }a.target=best;
     }
     const old=a.root.position.clone();
     if(a.target){
      const delta=candidate.copy(a.target).sub(a.root.position),distance=delta.length(),yaw=Math.atan2(delta.x,delta.z);
      const turn=Math.atan2(Math.sin(yaw-a.root.rotation.y),Math.cos(yaw-a.root.rotation.y));
      a.root.rotation.y+=T.MathUtils.clamp(turn,-5*dt,5*dt);
      a.speed=T.MathUtils.damp(a.speed,a.pace,5,dt);
      candidate.copy(a.root.position).lerp(a.target,Math.min(distance,a.speed*dt)/distance);
      if(clear(a.root.position,candidate,a,player))a.root.position.copy(candidate);else{a.target=null;a.speed=0;}
     }
     const distance=old.distanceTo(a.root.position);a.transition(distance>.0001?a.run:a.idle);
     a.run.setEffectiveTimeScale(distance/Math.max(dt*a.pace,.001));
    }
    a.mixer.update(dt);
   }
  }
 };
}
