import * as T from './vendor/three.module.js';
import {loadGLB} from './assets.js';
import {seamlessIdle} from './enso-monk.js';
import {npcBlocks} from './dock-npc.js';
export function domiPlacement(docks,tower){const dock=docks.find(d=>d.faction==='gram');if(!dock)throw Error('Gram dock is required for Domi');const outward=new T.Vector3(dock.x-tower.x,0,dock.z-tower.z).normalize();return {position:new T.Vector3(dock.x+outward.x*3,3,dock.z+outward.z*3),yaw:Math.atan2(outward.x,outward.z),dock};}
export function prepareDomi(gltf,root,outwardYaw){
 const model=gltf.scene,source=gltf.animations.find(a=>/idle/i.test(a.name));if(!source)throw Error('Domi idle animation missing');
 const mixer=new T.AnimationMixer(model),clip=seamlessIdle(source),action=mixer.clipAction(clip);action.setLoop(T.LoopRepeat,Infinity).play();mixer.update(0);
 model.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(model,true),scale=1.75/bounds.getSize(new T.Vector3()).y;model.scale.multiplyScalar(scale);model.position.y-=bounds.min.y*scale;root.add(model);root.updateMatrixWorld(true);
 // The supplied rig faces sideways in its export. Infer its forward axis from both feet.
 const bones=[];model.traverse(o=>{if(o.isBone)bones.push(o);});const forward=new T.Vector3();
 for(const side of['Left','Right']){const toe=bones.find(b=>b.name.endsWith(side+'ToeBase')),foot=bones.find(b=>b.name.endsWith(side+'Foot'));if(toe&&foot)forward.add(root.worldToLocal(toe.getWorldPosition(new T.Vector3())).sub(root.worldToLocal(foot.getWorldPosition(new T.Vector3()))));}
 forward.y=0;if(forward.lengthSq()<.000001)throw Error('Domi forward axis unavailable');
 root.rotation.y=outwardYaw-Math.atan2(forward.x,forward.z);root.userData.animation=source.name;
 model.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;}});
 return {mixer,model,clip};
}
export function createGramDomi(scene,docks,tower){const placement=domiPlacement(docks,tower),root=new T.Group();root.name='gram-dock-domi';root.position.copy(placement.position);root.visible=false;scene.add(root);let rig=null,pending=null,elapsed=0,retryAt=0;
 async function load(){if(rig||pending)return pending;pending=(async()=>{const gltf=await loadGLB('./assets/domi');rig=prepareDomi(gltf,root,placement.yaw);})().catch(e=>{console.warn('Domi loading failed; retrying on approach',e);retryAt=elapsed+15;}).finally(()=>pending=null);return pending;}
 return {root,load,blocked:(from,to,r,height)=>!!rig&&npcBlocks(from,to,root.position,r,height),update(dt,player){elapsed+=dt;const distance=root.position.distanceToSquared(player);if(!rig&&!pending&&distance<450**2&&elapsed>=retryAt)load();root.visible=!!rig&&distance<150**2;if(root.visible)rig.mixer.update(dt);},reset(){if(rig)rig.mixer.setTime(0);}};
}
