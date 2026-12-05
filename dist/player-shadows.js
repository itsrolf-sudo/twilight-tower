import * as T from './vendor/three.module.js';
import {SUN_SHADOW_VOLUME} from './soft-sun-shadows.js';
const lightOffset=new T.Vector3(-240,26,-600),forward=lightOffset.clone().normalize(),right=new T.Vector3().crossVectors(new T.Vector3(0,1,0),forward).normalize(),up=new T.Vector3().crossVectors(forward,right).normalize();
const center=new T.Vector3();
export function configureShadowCamera(camera){
 const {width,height,near,far}=SUN_SHADOW_VOLUME;
 Object.assign(camera,{left:-width/2,right:width/2,top:height/2,bottom:-height/2,near,far});
 camera.updateProjectionMatrix();
}
export function followPlayerShadow(sun,pos){
 // Snap in the light's coordinate system, not the world grid. Sub-texel
 // camera motion then cannot make fixed geometry crawl across the shadow map.
 const texelX=(sun.shadow.camera.right-sun.shadow.camera.left)/sun.shadow.mapSize.x;
 const texelY=(sun.shadow.camera.top-sun.shadow.camera.bottom)/sun.shadow.mapSize.y;
 const x=Math.round(pos.dot(right)/texelX)*texelX,y=Math.round(pos.dot(up)/texelY)*texelY,z=pos.dot(forward);
 center.copy(right).multiplyScalar(x).addScaledVector(up,y).addScaledVector(forward,z);
 sun.target.position.copy(center);sun.position.copy(center).add(lightOffset);sun.target.updateMatrixWorld();
}
export function createLowContactShadow(scene){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,4,32,32,30);gradient.addColorStop(0,'rgba(0,0,0,.8)');gradient.addColorStop(.4,'rgba(0,0,0,.45)');gradient.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);
 const map=new T.CanvasTexture(canvas),material=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.35,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,toneMapped:false});
 const mesh=new T.Mesh(new T.PlaneGeometry(1,1),material);mesh.rotation.x=-Math.PI/2;mesh.visible=false;mesh.name='low-quality-player-contact-shadow';scene.add(mesh);
 return {update(pos,floor,enabled){const height=floor===null?Infinity:Math.max(0,pos.y-floor);mesh.visible=enabled&&height<6;if(!mesh.visible)return;mesh.position.set(pos.x,floor+.018,pos.z);mesh.scale.set(1.15+height*.22,1.0+height*.2,1);material.opacity=.38*Math.exp(-height*.6);}};
}
