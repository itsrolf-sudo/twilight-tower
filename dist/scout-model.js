import {passengerTake} from './passenger-motion.js';
import {measureGait} from './scout-gait.js';
import * as T from './vendor/three.module.js';
import {loadGLB} from './assets.js';
import {loadPlayer} from './player.js';
// Clone skinned hierarchy with independent bones; retain shared GPU geometry/textures.
export function cloneRig(source){const clone=source.clone(true),lookup=new Map();const pair=(a,b)=>{lookup.set(a,b);a.children.forEach((c,i)=>pair(c,b.children[i]));};pair(source,clone);source.traverse(o=>{if(o.isSkinnedMesh){const c=lookup.get(o);c.skeleton=o.skeleton.clone();c.skeleton.bones=o.skeleton.bones.map(b=>lookup.get(b));c.bindMatrix.copy(o.bindMatrix);c.bind(c.skeleton,c.bindMatrix);}});return clone;}
export async function scoutFactory(player,loader=loadGLB,passenger=false){const source=await loader(passenger?'./assets/raft-passenger':'./assets/tactical-scout');const rename=new Map();source.scene.traverse(o=>{if(o.isBone){const old=o.name;o.name=o.name.replace(/^mixamorig:?/,'');rename.set(old,o.name);}});
 for(const clip of source.animations)for(const tr of clip.tracks){const binding=T.PropertyBinding.parseTrackName(tr.name);tr.name=(rename.get(binding.nodeName)??binding.nodeName)+'.'+binding.propertyName;}
 const native=passenger?{
  HumanIdle:'22b67589-3621-4359-9a07-e0008b07a94f',
  HumanJogging:'4298798e-094f-4f41-a490-eb18ffc95898',HumanTwoCycleSprint:'4298798e-094f-4f41-a490-eb18ffc95898',
  HumanRunningJump:'b979c4e2-a601-446e-a7ec-ce618810512d',HumanStandingReactDeathLeft:'d8d65da4-2cbe-4d1a-aa19-463cd012f921',
  HumanArrivalGesture:'0d44bc63-08ce-4329-8923-b234d3eb3f73'
 }:{HumanJogging:'walk',HumanTwoCycleSprint:'run'};
 const names=['HumanJogging','HumanTwoCycleSprint','HumanLowCrawl','HumanRunningJump','HumanLegSweep'];
 if(passenger)names.push('HumanIdle','HumanStandingReactDeathLeft','HumanArrivalGesture');
 let localRunPace=0;
 const clips=[];
 for(const name of names){
 const embedded=!!native[name],fallback=name==='HumanIdle'?'human_000091':name;
 let raw=embedded?source.animations.find(c=>c.name===native[name]):(player.getAnimation?.(fallback)??player.source.animations.find(c=>c.name===fallback));
 if(!raw)throw Error('Missing scout animation '+name);
 if(passenger&&embedded&&name!=='HumanStandingReactDeathLeft'){
  const take=passengerTake(raw,name,source.scene.getObjectByName('Hips').position);
  raw=take.clip;if(name==='HumanTwoCycleSprint')localRunPace=take.localPace;
 }
 const tracks=[];for(const tr of raw.tracks){const binding=T.PropertyBinding.parseTrackName(tr.name),target=source.scene.getObjectByName(binding.nodeName);if(!target?.isBone)continue;const copy=tr.clone();
 if(!embedded){if(binding.propertyName==='quaternion'){const rest=player.rest.get(binding.nodeName);if(!rest)continue;const correction=target.quaternion.clone().multiply(rest.quaternion.clone().invert()),q=new T.Quaternion();for(let i=0;i<copy.values.length;i+=4)q.fromArray(copy.values,i).premultiply(correction).normalize().toArray(copy.values,i);}else if(binding.propertyName==='position'){for(let i=0;i<copy.values.length;i+=3)target.position.toArray(copy.values,i);}else continue;}
 tracks.push(copy);}clips.push(new T.AnimationClip(name,raw.duration,tracks));}
 const walkPace=measureGait(cloneRig(source.scene),clips.find(c=>c.name==='HumanJogging'),1.8),runPace=measureGait(cloneRig(source.scene),clips.find(c=>c.name==='HumanTwoCycleSprint'),4.8);
 let rifle=null;return async()=>{const controller=await loadPlayer(()=>{},{scene:cloneRig(source.scene),animations:clips},rifle,!passenger);const pace=passenger?localRunPace*controller.bones.Hips.parent.getWorldScale(new T.Vector3()).x:runPace;
 controller.setGaitPaces(walkPace,pace);if(passenger)controller.setRunPlaybackRate(1);
 controller.runSpeed=passenger?T.MathUtils.clamp(pace*1.46,6.2,6.5):T.MathUtils.clamp(pace*1.35,3.6,5.2);rifle??=controller.weapon;return controller;};}

export async function createRaftPassenger(player,loader=loadGLB){
 const make=await scoutFactory(player,loader,true);
 return make();
}
