import * as T from './vendor/three.module.js';
import { loadGLB } from './assets.js';
export async function installJetSkis(vehicles,onProgress){
 const gltf=await loadGLB('./assets/jetski',onProgress);
 const template=gltf.scene;
 template.rotation.y=Math.PI;
 template.updateMatrixWorld(true);
 const bounds=new T.Box3().setFromObject(template);
 const scale=3.2/bounds.getSize(new T.Vector3()).z;
 template.scale.setScalar(scale);template.position.y=-.25;
 template.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
 for(const vehicle of vehicles){
  if(vehicle.faction)continue;
  // Preserve the simulation root and all interaction references.
  vehicle.mesh.clear();vehicle.mesh.add(template.clone(true));vehicle.jetski=true;
 }
}
