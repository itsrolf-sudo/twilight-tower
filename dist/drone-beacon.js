import * as T from './vendor/three.module.js';
const beacons=[],world=new T.Vector3();let texture;const litMaterials=new WeakMap();
export function beaconPulse(time,phase=0){const t=(time+phase)%1.35;return t<.20||t>.30&&t<.49;}
export function addDroneBeacon(parent,phase=0){
 // Lift each drone's own surfaces without changing shared city/vehicle materials.
 parent.traverse(o=>{if(!o.isMesh||!o.material?.isMeshStandardMaterial||o.material.transparent)return;const original=o.material;if(!litMaterials.has(original)){const material=original.clone();material.color.lerp(new T.Color(0x8c9ea5),.26);material.emissive.lerp(new T.Color(0x647681),.35);material.emissiveIntensity=Math.max(.30,material.emissiveIntensity);litMaterials.set(original,material);}o.material=litMaterials.get(original);});
 const nav=new T.InstancedMesh(new T.BoxGeometry(.5,.065,.12),new T.MeshBasicMaterial({color:0xbde9ff,toneMapped:false}),4);const navMatrix=new T.Matrix4();let n=0;for(const x of[-.55,.55])for(const z of[-.45,.45]){navMatrix.makeTranslation(x,.22,z);nav.setMatrixAt(n++,navMatrix);}parent.add(nav);
 if(!texture){const canvas=document.createElement('canvas');canvas.width=canvas.height=64;const ctx=canvas.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,255,245,1)');g.addColorStop(.18,'rgba(255,115,80,1)');g.addColorStop(.45,'rgba(255,20,5,.65)');g.addColorStop(1,'rgba(255,0,0,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;}
 const lens=new T.Mesh(new T.SphereGeometry(.22,10,8),new T.MeshBasicMaterial({color:0xff2718,toneMapped:false}));lens.position.set(0,.55,0);parent.add(lens);
 const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,color:0xff8070,transparent:true,depthWrite:false,depthTest:true,blending:T.AdditiveBlending,toneMapped:false}));sprite.position.copy(lens.position);parent.add(sprite);beacons.push({sprite,lens,phase});
}
export function updateDroneBeacons(time,camera){for(const b of beacons){if(b.sprite.parent.userData.destroyed){b.sprite.visible=false;continue;}const lit=beaconPulse(time,b.phase);b.lens.material.color.set(lit?0xffddd0:0x75150c);b.sprite.visible=true;b.sprite.material.opacity=lit?1:.18;{b.sprite.getWorldPosition(world);const size=T.MathUtils.clamp(world.distanceTo(camera.position)*.016,1.15,6.5);b.sprite.scale.setScalar(size);}}}
