import * as T from './vendor/three.module.js';
import {GLTFLoader} from './vendor/loaders/GLTFLoader.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.mjs';
import {LIBERTY_OCEAN_YAW} from './liberty-sculpture.js';
let mid,far,nearPromise=null,instance=null;
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
export async function preloadLibertyAsset(){if(mid)return;[mid,far]=await Promise.all(['mid','far'].map(n=>loader.loadAsync('./assets/liberty/'+n+'.gltf').then(g=>g.scene)));}
function normalized(source){const group=new T.Group(),model=source.clone(true),bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),scale=49.5/size.y;model.scale.multiplyScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale-18,-center.z*scale);group.add(model);group.rotation.y=LIBERTY_OCEAN_YAW;model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox();o.material.envMapIntensity=.42;}});return group;}
export function installLibertyAsset(root,capture){if(!mid)return false;root.userData.keepHierarchy=true;root.name='submerged-statue-of-liberty';const proxy=normalized(far);root.add(proxy);capture();root.remove(proxy);const lod=new T.LOD();lod.addLevel(normalized(mid),0,.18);lod.addLevel(normalized(far),650,.18);root.add(lod);root.userData.libertyLOD=lod;instance={root,lod};return true;}
export function streamLibertyDetail(viewer){if(nearPromise)return nearPromise;if(!instance||Math.hypot(viewer.x-instance.root.position.x,viewer.z-instance.root.position.z)>200)return;return nearPromise=loader.loadAsync('./assets/liberty/near.gltf').then(g=>{const close=normalized(g.scene),lod=instance.lod,medium=lod.levels[0].object;lod.remove(medium);lod.levels.splice(0,1);lod.addLevel(close,0,.18);lod.addLevel(medium,180,.18);}).catch(error=>{console.warn('Liberty close detail unavailable; retaining medium LOD',error);});}
