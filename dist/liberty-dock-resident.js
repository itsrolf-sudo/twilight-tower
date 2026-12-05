import * as T from './vendor/three.module.js';
import {loadGLB} from './assets.js';
import {npcBlocks} from './dock-npc.js';

const idleName='fb32cfb9-1bdb-4538-8fcc-0ba5cc3a141c';
export function createLibertyDockResident(scene,crown){
 const root=new T.Group();root.name='Liberty dock crowman';
 root.position.copy(crown.residentPosition);root.rotation.y=crown.heading;
 scene.add(root);root.visible=false;
 let mixer=null,pending=false,retry=0;
 async function load(){
  pending=true;
  try{
   const {scene:model,animations}=await loadGLB('./assets/liberty-dock-resident');
   const idle=T.AnimationClip.findByName(animations,idleName);
   if(!idle)throw Error('Missing authored crowman idle');
   const controller=new T.AnimationMixer(model);
   controller.clipAction(idle).setLoop(T.LoopRepeat,Infinity).play();controller.update(0);
   model.updateMatrixWorld(true);
   const bounds=new T.Box3().setFromObject(model,true);
   model.position.y-=bounds.min.y;
   model.traverse(object=>{if(object.isMesh){object.castShadow=true;object.receiveShadow=true;}});
   root.add(model);mixer=controller;
  }catch(error){console.warn('Liberty dock resident unavailable',error);retry=15;}
  finally{pending=false;}
 }
 load();
 return {root,reset(){mixer?.setTime(0);},blocked:(from,to,r,h)=>root.visible&&npcBlocks(from,to,root.position,r,h),
  update(dt,pos){retry-=dt;const near=root.position.distanceToSquared(pos)<120**2;
   if(near&&!mixer&&!pending&&retry<=0)load();
   root.visible=near&&!!mixer;if(root.visible)mixer.update(dt);
  }};
}
