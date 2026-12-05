import * as T from './vendor/three.module.js';
export const SWIM_ROOT_DEPTH=.5;
export const SWIM_SPEED=2.2;
export const SWIM_FAST_SPEED=3.1;
let shared;
export function loadSwimming(){return shared??=(async()=>{const response=await fetch('./assets/animations/human-swimming.json.gz');if(!response.ok)throw Error('Swimming animation unavailable');return JSON.parse(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).text());})().catch(e=>{shared=null;throw e;});}
export function swimmingClip(data,model){
 const tracks=[],a=new T.Quaternion(),correction=new T.Quaternion(),first=new T.Quaternion();let duration=0;
 for(const track of data.tracks){const bone=model.getObjectByName(track.name);if(!bone?.isBone)continue;
  // Retain target bone lengths; apply the authored motion relative to its own rest rig.
  correction.copy(bone.quaternion).multiply(new T.Quaternion().fromArray(track.rest).invert());
  const values=new Float32Array(track.values.length),end=track.times.at(-1);duration=Math.max(duration,end);
  for(let i=0;i<track.times.length;i++){a.fromArray(track.values,i*4).premultiply(correction).normalize();if(!i)first.copy(a);const blend=T.MathUtils.smoothstep(track.times[i],end-.18,end);a.slerp(first,blend).toArray(values,i*4);}
  tracks.push(new T.QuaternionKeyframeTrack(bone.name+'.quaternion',track.times,values));
 }
 if(tracks.length<20)throw Error('Character rig incompatible with HumanSwimming');
 return new T.AnimationClip('HumanSwimming',duration,tracks);
}
// Align the torso to the water, without changing the collision root or applying a second prone rotation.
const hipPoint=new T.Vector3();
export function alignSwimmer(model,root,hips,weight=1){if(!hips)return;model.updateWorldMatrix(true,true);root.worldToLocal(hips.getWorldPosition(hipPoint));model.position.x-=hipPoint.x*weight;model.position.y+=(.43-hipPoint.y)*weight;model.position.z-=hipPoint.z*weight;model.updateWorldMatrix(true,true);}
export function inSwimmingWater(pos,floor,water){return (floor===null||floor<water-.8)&&pos.y<=water+.1;}
// The same water-state/clip policy is used by both existing civilian NPC types.
export function createNPCSwimming(model,root,mixer,dryAction,environment,data,preparedClip=null){
 const swim=mixer.clipAction(preparedClip??swimmingClip(data,model));swim.setLoop(T.LoopRepeat,Infinity);
 const base=model.position.clone(),hips=model.getObjectByName('Hips');let wet=false,fallSpeed=0,blend=0;
 return {get swimming(){return wet;},reset(){wet=false;fallSpeed=0;blend=0;swim.stop();dryAction.reset().play();model.position.copy(base);},
 update(dt,speed=0){if(!environment)return false;const water=environment.wave(root.position.x,root.position.z,environment.time()),floor=environment.floor(root.position.x,root.position.z,root.position.y+.3),dry=floor!==null&&floor>=water-.8;
  if(!dry&&!wet){fallSpeed-=9.81*dt;root.position.y+=fallSpeed*dt;}
  const next=!dry&&root.position.y<=water+.1;
  if(next!==wet){const from=wet?swim:dryAction,to=next?swim:dryAction;to.reset().setEffectiveWeight(1).play();from.crossFadeTo(to,.25,false);wet=next;}
  if(wet){fallSpeed=0;root.position.y=T.MathUtils.damp(root.position.y,water-SWIM_ROOT_DEPTH,5,dt);swim.setEffectiveTimeScale(T.MathUtils.clamp(.65+speed*.18,.65,1.25));}
  else if(dry){fallSpeed=0;root.position.y=T.MathUtils.damp(root.position.y,floor,18,dt);}
  return wet;
 },pose(dt){blend=T.MathUtils.damp(blend,wet?1:0,12,dt);model.position.copy(base);if(blend>.001)alignSwimmer(model,root,hips,blend);}};
}
