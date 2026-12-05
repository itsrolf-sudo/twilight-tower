import * as T from './vendor/three.module.js';
import {loadGLB} from './assets.js';
import {RAFT_DECK} from './arrival-raft.js';

// Static raft-local prop: no mixer, rigid body, or per-frame transform writes.
export function attachRaftDoctor(raft,models){
 if(raft.mesh.getObjectByName('raft-dead-doctor'))return raft.mesh.getObjectByName('raft-dead-doctor');
 const lod=new T.LOD();lod.name='raft-dead-doctor';
 const reference=new T.Box3().setFromObject(models[0],true),size=reference.getSize(new T.Vector3()),center=reference.getCenter(new T.Vector3());
 const deckHeight=raft.deckHeight??RAFT_DECK,offsetZ=raft.doctorZ??1.2;
 const scale=1.9/Math.max(size.x,size.z);
 for(let i=0;i<models.length;i++){
  const model=models[i];const bottom=new T.Box3().setFromObject(model,true).min.y;model.scale.multiplyScalar(scale);model.position.set(-center.x*scale,deckHeight-bottom*scale,offsetZ-center.z*scale);
  model.traverse(o=>{if(o.isMesh){o.castShadow=i===0;o.receiveShadow=true;}});lod.addLevel(model,[0,35,110][i],.15);
 }
 const turn=raft.deckHeight!==undefined&&size.x>size.z;
 if(turn){lod.rotation.y=Math.PI/2;lod.position.set(-offsetZ,0,offsetZ);}
 raft.mesh.add(lod);
 const obstacle={x:0,z:offsetZ,w:(turn?size.z:size.x)*scale,d:(turn?size.x:size.z)*scale,h:size.y*scale};
 raft.mesh.userData.deckObstacles.push(obstacle);
 return lod;
}
export async function loadRaftDoctor(raft){
 const loaded=await Promise.all(['near','mid','far'].map(level=>loadGLB('./assets/dead-doctor/'+level)));
 // Reuse identical materials and texture uploads across all detail levels.
 const shared=[];loaded[0].scene.traverse(o=>{if(o.isMesh)shared.push(o.material);});
 for(const gltf of loaded.slice(1)){let i=0;gltf.scene.traverse(o=>{if(o.isMesh){const old=o.material;o.material=shared[i++]??shared[0];for(const material of Array.isArray(old)?old:[old]){for(const value of Object.values(material))if(value?.isTexture)value.dispose();material.dispose();}}});}
 return attachRaftDoctor(raft,loaded.map(g=>g.scene));
}
