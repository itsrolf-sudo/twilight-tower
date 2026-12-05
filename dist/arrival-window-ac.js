import * as T from './vendor/three.module.js';
import {buildingSections} from './neighborhood-architecture.js';
import {facadeEdges,windowRows} from './facade-layout.js';
import {facadeCavity,insideCavity} from './structural-decay.js';
import {windowCondition,buildingMidpoint} from './city-collapse.js';
import {windowACGeometry,windowACMaterial} from './window-ac.js';

export function arrivalWindowUnits(arrival){
 const building=arrival.building,ramp=arrival.links[0],landing=ramp.end;
 const facing=arrival.links[1].start.clone().sub(arrival.links[1].end).setY(0).normalize();
 const candidates=[],seed=Math.abs(Math.sin(building.x*12.1+building.z*7.3))*100;
 for(const section of buildingSections(building))for(const edge of facadeEdges(section)){
  if(edge.nx*facing.x+edge.nz*facing.z<.85)continue;
  const cavity=facadeCavity(section,edge);
  for(const y of windowRows(section,edge))for(let j=0;j<edge.bays;j++){
   const width=edge.pitch*edge.opening[0],height=edge.floor*edge.opening[1],u=(j+.5)*edge.pitch;
   if(width<.85||insideCavity(cavity,u,y,height*.5))continue;
   const damage=windowCondition(j,Math.floor((y+4)/edge.floor),seed,y,buildingMidpoint(building));
   if(damage.boarded||damage.broken)continue;
   const t=u/edge.length,x=edge.a[0]+edge.dx*t+edge.nx*.26,z=edge.a[1]+edge.dz*t+edge.nz*.26;
   const ay=y-height*.5+.37;
   const offset=Math.hypot(x-landing.x,z-landing.z);
   if(offset>22||offset<1.9||ay<ramp.start.y+.5)continue;
   candidates.push({x,y:ay,z,yaw:edge.rotation,score:offset+Math.abs(ay-(landing.y-5))*.48});
  }
 }
 candidates.sort((a,b)=>a.score-b.score);
 const selected=[];
 for(const c of candidates){if(selected.every(p=>Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z)>3.8))selected.push(c);if(selected.length===6)break;}
 return selected;
}
export function addArrivalWindowUnits(scene,arrival){
 const units=arrivalWindowUnits(arrival);
 if(!units.length)return;
 arrival.building.arrivalWindowUnits=units;
 const mesh=new T.InstancedMesh(windowACGeometry(),windowACMaterial(),units.length),dummy=new T.Object3D();
 units.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.y=p.yaw;dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
 mesh.name='arrival-ramp-window-air-conditioners';mesh.castShadow=mesh.receiveShadow=true;mesh.computeBoundingSphere();scene.add(mesh);
}
