import * as T from './vendor/three.module.js';
const landmarks=[];
const lodNodes=[];
export function registerSkylineLandmark(root,name){
 root.name=name;root.userData.skylineLandmark=true;root.updateWorldMatrix(true,true);
 root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingBox();o.geometry.computeBoundingSphere();}if(o.isLOD){o.autoUpdate=false;lodNodes.push(o);}});
 landmarks.push(root);
}
export function updateSkylineLandmarks(camera){
 for(const root of landmarks){root.visible=true;root.updateWorldMatrix(true,false);}
 for(const lod of lodNodes)lod.update(camera);
}
export function skylineBounds(root){return new T.Box3().setFromObject(root);}

export function skylineLandmarks(){return landmarks;}
