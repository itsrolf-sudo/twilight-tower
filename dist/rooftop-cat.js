import * as T from './vendor/three.module.js';
import {loadGLB} from './assets.js';
import {localPathSearch} from './scout-navigation.js';

const CAT_STEP=.45;
// At the companion's 0.48 m height, the four planted paws sweep backward
// at approximately 1.51, 1.75, 2.17 and 2.14 m/s in the 1x run cycle.
export const CAT_HEIGHT=.53;
const sizeRatio=CAT_HEIGHT/.48;
const CAT_STRIDE_SPEED=1.9*sizeRatio;
const CAT_FOLLOW_SPEED=10.5; // Catch up to the 8.5 m/s player sprint.
// Close the small authored end-pose mismatch without changing the gait duration.
export function closeCatWalkLoop(clip){
 const q=new T.Quaternion(),first=new T.Quaternion();
 for(const track of clip.tracks){const size=track.getValueSize(),end=track.times.at(-1),window=Math.min(.16,end*.1);
  for(let i=0;i<track.times.length;i++){let t=(track.times[i]-(end-window))/window;if(t<=0)continue;t=t*t*(3-2*t);
   if(size===4&&track.name.endsWith('.quaternion')){q.fromArray(track.values,i*size);first.fromArray(track.values,0);q.slerp(first,t).toArray(track.values,i*size);}
   else for(let k=0;k<size;k++)track.values[i*size+k]=T.MathUtils.lerp(track.values[i*size+k],track.values[k],t);
  }
 }return clip;
}
export function prepareCat(gltf){
 const root=new T.Group(),model=gltf.scene;root.name='rooftop-cat';root.add(model);
 const mixer=new T.AnimationMixer(model);
 function action(name,loop){
  const source=gltf.animations.find(c=>c.name===name);
  if(!source)throw Error('Missing cat animation '+name);
  const clip=source.clone();
  // Navigation positions the companion. Keep authored vertical motion and limb articulation.
  for(const track of clip.tracks)if(/^(Hips|Armature)\.position$/.test(track.name)){
   for(let i=0;i<track.values.length;i+=3){
    track.values[i]=track.values[0];track.values[i+2]=track.values[2];
   }
  }
  const result=mixer.clipAction(loop?closeCatWalkLoop(clip):clip);
  if(!loop){result.setLoop(T.LoopOnce,1);result.clampWhenFinished=true;}
  return result;
 }
 const walk=action('canine_000002',true),idles=[action('canine_000009',true),action('canine_000019',true)],death=action('canine_000018',false);
 let active=idles[0],idleIndex=0,idleElapsed=0,gaitSpeed=0,stillTime=0,dead=false;
 active.play();mixer.update(0);root.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(model,true),scale=CAT_HEIGHT/bounds.getSize(new T.Vector3()).y;
 model.scale.multiplyScalar(scale);model.position.y-=bounds.min.y*scale;root.updateMatrixWorld(true);
 const head=model.getObjectByName('Head'),hips=model.getObjectByName('Hips');
 const heading=head.getWorldPosition(new T.Vector3()).sub(hips.getWorldPosition(new T.Vector3()));
 model.rotation.y-=Math.atan2(heading.x,heading.z);
 model.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;}});
 function blend(next){
  if(next===active)return;
  next.reset().setEffectiveWeight(1).play();active.crossFadeTo(next,.2,false);active=next;
 }
 const sphere=new T.Sphere(),point=new T.Vector3();
 const targets=[head,model.getObjectByName('Spine2'),hips];
 return {root,model,mixer,walk,death,get idle(){return idles[idleIndex];},get dead(){return dead;},
  shot(ray,limit){
   if(dead||root.position.distanceTo(ray.origin)>limit+1)return null;
   let nearest=null;
   for(const bone of targets){
    bone.getWorldPosition(sphere.center);sphere.radius=(bone===head?.11:.16)*sizeRatio;
    if(!ray.intersectSphere(sphere,point))continue;
    const d=point.distanceTo(ray.origin);
    if(d<=limit&&(nearest===null||d<nearest))nearest=d;
   }
   return nearest;
  },
  die(){if(dead)return;dead=true;blend(death);},
  animate(dt,speed){
   if(dead){mixer.update(dt);return;}
   stillTime=speed>.035?0:stillTime+dt;
   gaitSpeed=T.MathUtils.damp(gaitSpeed,speed,12,dt);
   if(speed>.035||(active===walk&&stillTime<.18)){
    blend(walk);idleElapsed=0;
    walk.setEffectiveTimeScale(T.MathUtils.clamp(gaitSpeed/CAT_STRIDE_SPEED,.12,CAT_FOLLOW_SPEED/CAT_STRIDE_SPEED));
   }else{
    idleElapsed+=dt;
    if(idleElapsed>=idles[idleIndex].getClip().duration){idleIndex=1-idleIndex;idleElapsed=0;}
    blend(idles[idleIndex]);
   }
   mixer.update(dt);
  },
  reset(){mixer.stopAllAction();dead=false;idleIndex=0;idleElapsed=gaitSpeed=stillTime=0;active=idles[0];active.reset().setEffectiveWeight(1).play();mixer.update(0);}
 };
}

export function catSpawn(weapon,surfaces,roof,graph){
 for(const radius of [1.25,1.8,2.4,3])for(let i=0;i<12;i++){
  const p=weapon.clone().add(new T.Vector3(Math.cos(i*Math.PI/6)*radius,0,Math.sin(i*Math.PI/6)*radius));
  const y=surfaces.floor(p.x,p.z,p.y+.3);if(y===null||Math.abs(y-p.y)>.25)continue;p.y=y;
  if(graph.roofAt(p)===roof&&!surfaces.blocked(p,p,.28*sizeRatio,.6*sizeRatio))return p;
 }
 throw Error('No clear cat placement beside arrival weapon');
}
// Yielded graph search excludes gaps requiring a human jump/climb.
export function* catRoute(graph,start,end,avoid=new Set()){
 if(start===end)return [];
 const queue=[start],seen=new Map([[start,null]]);let visits=0;
 for(let i=0;i<queue.length;i++)for(const edge of graph.adjacency.get(queue[i])??[]){
  if(++visits%16===0)yield;
  if(edge.jump||avoid.has(edge)||seen.has(edge.to))continue;seen.set(edge.to,{from:queue[i],edge});
  if(edge.to===end){const route=[];for(let at=end;at!==start;){const entry=seen.get(at);route.unshift(entry.edge);at=entry.from;}return route;}
  queue.push(edge.to);
 }
 return null;
}
// Follow a player already on a bridge using its actual polyline, including bends.
export function catBridgeGoal(graph,p,roof){
 for(const edge of graph.adjacency.get(roof)??[]){if(edge.jump)continue;
  for(let i=1;i<edge.path.length;i++){const a=edge.path[i-1],b=edge.path[i],v=b.clone().sub(a),t=T.MathUtils.clamp(p.clone().sub(a).dot(v)/v.lengthSq(),0,1),q=a.clone().addScaledVector(v,t);
   if(Math.hypot(q.x-p.x,q.z-p.z)<1.1&&Math.abs(q.y-p.y)<.45)return {roof,edge,points:[...edge.path.slice(0,i).map(p=>p.clone()),q]};
  }
 }return null;
}
export async function createRooftopCat({scene,weapon,arrivalRoof,graph,surfaces,loader=loadGLB,audioFactory=url=>typeof Audio==='undefined'?null:new Audio(url),random=Math.random}){
 const cat=prepareCat(await loader('./assets/rooftop-cat')),root=cat.root;
 const spawn=catSpawn(weapon,surfaces,arrivalRoof,graph);root.position.copy(spawn);scene.add(root);
 const sounds=[1,2].map(i=>audioFactory('./assets/rooftop-cat/cat-meowing-'+i+'.mp3'));for(const a of sounds)if(a){a.preload='auto';a.load?.();}
 let hits=0;
 let following=false,first=true,timer=0,speaking=null,path=[],job=null,retry=0,speed=0,elapsed=0,lastRoof=arrivalRoof,playerRoofHint=arrivalRoof,plannedGoal=null,repathAt=0,blockedTime=0;
 const avoid=new Map(),localOptions={limit:700,gridStep:.65,maxStepHeight:CAT_STEP};
 const next=new T.Vector3(),direction=new T.Vector3();
 const support={floor:surfaces.floor,blocked:(a,b)=>surfaces.blocked(a,b,.23*sizeRatio,.58*sizeRatio)};
 function stopVoice(){if(speaking){speaking.pause();speaking.currentTime=0;}speaking=null;}
 function meow(index){const a=sounds[index];if(!a)return;speaking=a;a.currentTime=0;a.onended=a.onerror=()=>{if(speaking===a)speaking=null;};a.play()?.catch(()=>{if(speaking===a)speaking=null;});}
 function* plan(goal,roof,bridge=null){
  for(const [edge,until]of avoid)if(until<elapsed)avoid.delete(edge);
  const edges=yield* catRoute(graph,lastRoof,roof,new Set(avoid.keys()));if(!edges)return null;
  const result=[];let from=root.position.clone();
  const grounded=p=>{const q=p.clone(),y=surfaces.floor(q.x,q.z,q.y+CAT_STEP);if(y!==null&&Math.abs(y-q.y)<=CAT_STEP)q.y=y;return q;};
  for(const edge of edges){const approach=yield* localPathSearch(from,grounded(edge.path[0]),support,localOptions);if(!approach){avoid.set(edge,elapsed+6);return null;}result.push(...approach,...edge.path.slice(1).map(grounded));from=grounded(edge.path.at(-1));}
  const end=yield* localPathSearch(from,grounded(bridge?bridge.points[0]:goal),support,localOptions);if(!end)return null;result.push(...end);if(bridge)result.push(...bridge.edge.path.slice(1).map(grounded));return result;
 }
 return {root,cat,shot:cat.shot,hit(){
   if(cat.dead||++hits<3)return;
   stopVoice();following=false;path=[];job=null;speed=0;cat.die();
  },get following(){return following;},get path(){return path;},get speaking(){return speaking;},get nextMeow(){return timer;},
  reset(){hits=0;stopVoice();following=false;first=true;timer=0;path=[];job=null;retry=0;speed=0;elapsed=0;lastRoof=playerRoofHint=arrivalRoof;plannedGoal=null;repathAt=0;blockedTime=0;avoid.clear();root.position.copy(spawn);root.rotation.set(0,0,0);cat.reset();},
  update(dt,player,enabled,sound,dialogueAllowed=true){
   if(!enabled){stopVoice();return;}dt=Math.min(dt,.05);elapsed+=dt;retry-=dt;
   if(cat.dead){root.visible=root.position.distanceToSquared(player)<250**2;cat.animate(dt,0);return;}
   const playerRoof=graph.roofAt(player);if(playerRoof)playerRoofHint=playerRoof;const distance=root.position.distanceTo(player);
   root.visible=distance<250;const current=graph.roofAt(root.position);if(current)lastRoof=current;
   if(!following&&playerRoof===arrivalRoof){following=true;timer=0;}
   if(!sound||!dialogueAllowed||distance>32)stopVoice();
   if(following){timer=Math.max(0,timer-dt);if(!timer&&!speaking&&sound&&dialogueAllowed&&distance<24){meow(first?0:random()<.5?0:1);first=false;timer=15+random()*15;}}
   // Refresh stale destinations on roofs, but never cut across a bridge bend.
   if(current&&!job&&path.length&&elapsed>repathAt&&plannedGoal&&plannedGoal.distanceTo(player)>3){path=[];retry=0;}
   if(following&&!job&&!path.length&&retry<=0&&distance>2.2){
    const bridge=playerRoof?null:catBridgeGoal(graph,player,playerRoofHint),goalRoof=playerRoof??bridge?.roof;
    if(goalRoof&&current){plannedGoal=player.clone();job=plan(plannedGoal,goalRoof,bridge);repathAt=elapsed+.45;retry=.8;}
   }
   if(job){const deadline=performance.now()+.35;for(let i=0;i<2;i++){const result=job.next();if(result.done){path=result.value??[];job=null;retry=path.length?.25:1;break;}if(performance.now()>deadline)break;}}
   while(path.length&&Math.hypot(path[0].x-root.position.x,path[0].z-root.position.z)<.00001&&Math.abs(path[0].y-root.position.y)<=CAT_STEP)path.shift();
   const target=path[0];let travel=0;
   if(target&&!job){direction.subVectors(target,root.position);const horizontal=Math.hypot(direction.x,direction.z);
    if(horizontal<.00001&&Math.abs(direction.y)<=CAT_STEP){path.shift();}
    else if(distance<1.6&&playerRoof===current){if(current){path=[];job=null;}speed=0;}
    else{
     const desired=Math.min(CAT_FOLLOW_SPEED,Math.max(.95,(distance-1.6)*2.4)),maxStep=desired*dt;
     speed=T.MathUtils.damp(speed,desired,4,dt);const step=Math.min(horizontal,speed*dt,maxStep);
     next.copy(root.position);next.x+=direction.x/Math.max(horizontal,.001)*step;next.z+=direction.z/Math.max(horizontal,.001)*step;if(step>=horizontal)next.copy(target);
     const expected=root.position.y+direction.y*Math.min(1,step/Math.max(horizontal,.001));
     const floor=surfaces.floor(next.x,next.z,Math.max(root.position.y,expected)+CAT_STEP);
     if(floor!==null&&Math.abs(floor-expected)<=CAT_STEP){next.y=floor;
      if(!support.blocked(root.position,next)){
       blockedTime=0;travel=Math.hypot(next.x-root.position.x,next.z-root.position.z);travel=Math.hypot(travel,Math.min(Math.abs(next.y-root.position.y),travel*.8));root.position.copy(next);
       const yaw=Math.atan2(direction.x,direction.z),turn=Math.atan2(Math.sin(yaw-root.rotation.y),Math.cos(yaw-root.rotation.y));root.rotation.y+=T.MathUtils.clamp(turn,-4*dt,4*dt);
      }else{speed=0;blockedTime+=dt;
       if(current){path=[];job=null;retry=.3;}
       else if(blockedTime>.45&&!job){
        // Cat-sized detours on sloped decks; preserve the remaining route.
        const remainder=path.slice(1),origin=root.position.clone(),goal=target.clone();
        job=(function*(){const detour=yield* localPathSearch(origin,goal,support,{limit:400,gridStep:.35,maxHeightDelta:Infinity,maxStepHeight:.65});return detour?[...detour,...remainder]:[goal,...remainder];})();blockedTime=0;
       }
      }
     }else{speed=0;if(current){path=[];job=null;retry=.5;}}
    }
   }
   if(!travel)speed=T.MathUtils.damp(speed,0,8,dt);
   if(root.visible)cat.animate(dt,travel/Math.max(dt,.001));
   if(speaking)speaking.volume=.8*Math.max(0,1-distance/28);
  }
 };
}
