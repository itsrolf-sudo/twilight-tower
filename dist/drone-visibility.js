import * as T from './vendor/three.module.js';
const proxyGeometry=new T.BoxGeometry(1.6,.45,1.9),proxyMaterial=new T.MeshStandardMaterial({color:0x63747d,roughness:.5,metalness:.55});
export function createDroneVisibility(scene,drones){
 const lights=Array.from({length:2},()=>{const light=new T.SpotLight(0xd7e9ff,0,40,.22,.78,2);scene.add(light,light.target);return light;});
 for(const d of drones){const rig=d.mesh.userData.droneRig;if(rig)rig.light.removeFromParent();const proxy=new T.Mesh(proxyGeometry,proxyMaterial);proxy.visible=false;d.mesh.add(proxy);d.proxy=proxy;}
 const origin=new T.Vector3(),direction=new T.Vector3();
 return function update(position,mode){
  const sorted=drones.filter(d=>d.alive).sort((a,b)=>a.mesh.position.distanceToSquared(position)-b.mesh.position.distanceToSquared(position));
  const limit=mode==='low'?3:6;let lit=0;
  for(let i=0;i<sorted.length;i++){const d=sorted[i],distance=d.mesh.position.distanceTo(position),rig=d.mesh.userData.droneRig;d.nearDetail=i<limit&&distance<240;d.mesh.visible=distance<3200;if(!rig)continue;rig.body.visible=d.nearDetail;rig.search.visible=d.nearDetail&&distance<180;d.proxy.visible=!d.nearDetail;
   if(lit<2&&d.nearDetail&&distance<100){const light=lights[lit++];rig.search.getWorldPosition(origin);direction.set(0,-1,0).transformDirection(rig.search.matrixWorld);light.position.copy(origin);light.target.position.copy(origin).addScaledVector(direction,rig.beamLength);light.intensity=520*(1-T.MathUtils.smoothstep(distance,70,100));light.distance=rig.beamLength+2;}
  }
  for(;lit<lights.length;lit++)lights[lit].intensity=0;
 };
}
