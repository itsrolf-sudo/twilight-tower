import * as T from './vendor/three.module.js';
import {cloneRig} from './scout-model.js';
import {loadGLB} from './assets.js';
import {seamlessIdle} from './enso-monk.js';
import {createRagdoll} from './articulated-ragdoll.js';
import {WEAPON} from './survival-rules.js';
import {wave} from './ocean-waves.js';
import {npcBlocks} from './dock-npc.js';
export function planFireResidents(items,surfaces){
 const result=[];
 for(const fire of items.filter(p=>p.kind==='can'))for(let i=0;i<12;i++){
  const angle=i*Math.PI/6,p=new T.Vector3(fire.x+Math.cos(angle)*1.3,fire.roof,fire.z+Math.sin(angle)*1.3);
  if(Math.abs((surfaces.floor(p.x,p.z,p.y+.2)??-999)-p.y)>.15||surfaces.blocked(p,p,.5,1.9))continue;
  if(items.some(o=>o!==fire&&Math.abs(o.roof-p.y)<2&&Math.hypot(o.x-p.x,o.z-p.z)<o.radius+.55))continue;
  result.push({p,yaw:Math.atan2(fire.x-p.x,fire.z-p.z),id:fire.id});break;
 }return result;
}
export function createBumpVoice(audio){
 let cooldown=0;
 const touching=new Set();
 return {
  update(dt,contacts,enabled){
   cooldown=Math.max(0,cooldown-dt);
   if(!enabled)audio.pause();
   if(enabled&&cooldown===0&&audio.paused&&contacts.some(id=>!touching.has(id))){
    audio.currentTime=0;
    audio.play().catch(()=>{});
    cooldown=20;
   }
   touching.clear();
   for(const id of contacts)touching.add(id);
  },
  reset(){audio.pause();audio.currentTime=0;touching.clear();cooldown=0;}
 };
}
export async function createRooftopResidents(scene,items,surfaces,loader=loadGLB){
 const placements=planFireResidents(items,surfaces),gltf=await loader('./assets/rooftop-homeless');
 const source=gltf.animations.find(a=>/standing idle while heating/i.test(a.name));if(!source)throw Error('Hand warming animation missing');
 const clip=seamlessIdle(source),pool=[],voice=new Audio('./assets/rooftop-homeless/voice.mp3'),trigger=createBumpVoice(voice);voice.preload='auto';let next=0,time=0,speaker=null;
 for(let i=0;i<6;i++){const root=new T.Group(),model=cloneRig(gltf.scene),mixer=new T.AnimationMixer(model);mixer.clipAction(clip).setLoop(T.LoopRepeat,Infinity).play();mixer.update(0);model.updateMatrixWorld(true);const box=new T.Box3().setFromObject(model,true),scale=1.8/box.getSize(new T.Vector3()).y;model.scale.multiplyScalar(scale);model.position.y-=box.min.y*scale;model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;}});root.add(model);root.visible=false;scene.add(root);const bones={};model.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig:?/,'')]=o;});
  const rag=createRagdoll({root,bones},surfaces,wave);
  pool.push({root,mixer,bones,rag,place:null});}
 const sphere=new T.Sphere(),point=new T.Vector3(),motion=new T.Vector3();
 function release(n){
  if(n.rag.active){
   // Save the final local pose before another resident borrows this rig.
   n.place.settling=!n.rag.sleeping;
   n.place.pose=Object.values(n.bones).map(b=>[b.position.clone(),b.quaternion.clone()]);
   n.rag.reset();
   n.mixer.stopAllAction();n.mixer.clipAction(clip).reset().play();
  }
  n.place=null;n.root.visible=false;
 }
 return {placements,roots:pool.map(n=>n.root),
  reset(){
   trigger.reset();speaker=null;next=0;
   for(const n of pool)release(n);
   for(const p of placements){p.hits=0;p.pose=null;p.lastBullet=null;}
  },
  shot(ray,maxDistance){
   let best=null;
   for(const n of pool){
    if(!n.place||n.place.hits>=WEAPON.hitsToKill)continue;
    for(const y of [.35,.87,1.34,1.61]){
     sphere.center.copy(n.place.p);sphere.center.y+=y;sphere.radius=y>1.5?.20:.30;
     if(!ray.intersectSphere(sphere,point))continue;
     const distance=point.distanceTo(ray.origin);
     if(distance<=maxDistance&&(!best||distance<best.distance))best={resident:n.place,node:n,point:point.clone(),distance};
    }
   }
   return best;
  },
  hit(hit,direction,id){
   const p=hit.resident,n=hit.node;
   if(n.place!==p||p.hits>=WEAPON.hitsToKill||p.lastBullet===id)return false;
   p.lastBullet=id;p.hits=(p.hits??0)+1;
   if(p.hits===WEAPON.hitsToKill){
    if(speaker===p){voice.pause();speaker=null;}
    n.rag.start(direction,motion,hit.point);
   }
   return true;
  },
  blocked(from,to,r,h){return pool.some(n=>n.place&&!(n.place.hits>=WEAPON.hitsToKill)&&npcBlocks(from,to,n.root.position,r,h));},
  update(dt,pos,enabled){time+=dt;
   if(time>=next){
    next=time+.3;
    const chosen=placements.filter(p=>p.p.distanceToSquared(pos)<10000).sort((a,b)=>a.p.distanceToSquared(pos)-b.p.distanceToSquared(pos)).slice(0,6);
    for(const n of pool)if(n.place&&!chosen.includes(n.place))release(n);
    for(const p of chosen){
     if(pool.some(n=>n.place===p))continue;
     const n=pool.find(n=>!n.place);n.place=p;n.root.position.copy(p.p);n.root.rotation.y=p.yaw;n.root.visible=true;
     n.mixer.setTime((p.id*.73)%clip.duration);
     if(p.pose)Object.values(n.bones).forEach((bone,i)=>{bone.position.copy(p.pose[i][0]);bone.quaternion.copy(p.pose[i][1]);});
     if(p.pose&&p.settling)n.rag.start(motion);
    }
   }
   const contacts=[];
   for(const n of pool){
    if(!n.place)continue;
    if(n.place.hits>=WEAPON.hitsToKill){if(n.rag.active&&!n.rag.sleeping&&dt>0)n.rag.update(dt,time);continue;}
    n.mixer.update(dt);
    const p=n.place;if(p.p.distanceTo(pos)<1.05){contacts.push(p.id);if(voice.paused)speaker=p;}
   }
   voice.volume=speaker?T.MathUtils.clamp(1-speaker.p.distanceTo(pos)/22,0,1):1;
   trigger.update(dt,contacts,enabled);if(speaker&&voice.volume===0)voice.pause();
  }
 };
}
