import * as T from './vendor/three.module.js';
import {WEAPON} from './survival-rules.js';

// Search only the arrival ramp's actual destination roof, keeping the access lane clear.
export function arrivalWeaponPosition(arrival,inside,occupied,surfaces){
 const end=arrival.links.at(-1).end,b=arrival.building,roof={...b,p:b.tiers?.at(-1)?.p??b.p};
 const direction=end.clone().sub(arrival.links.at(-1).start);direction.y=0;direction.normalize();
 for(const ahead of[2,3.5,5,0])for(const side of[1.8,-1.8,0]){
  const p=end.clone().addScaledVector(direction,ahead);p.x+=direction.z*side;p.z-=direction.x*side;
  if(![-.8,.8].every(dx=>[-.8,.8].every(dz=>inside(roof,p.x+dx,p.z+dz)))||occupied(p.x,p.z,.8,p.y,1.8))continue;
  const y=surfaces.floor(p.x,p.z,end.y+.25);if(y==null||Math.abs(y-end.y)>.3)continue;p.y=y;
  let previous=end.clone(),clear=true;const n=Math.ceil(end.distanceTo(p)*4);
  for(let i=1;i<=n;i++){const q=end.clone().lerp(p,i/n);if(surfaces.blocked(previous,q,.36,1.75)){clear=false;break;}previous=q;}
  if(clear)return p;
 }
 // The landing was already checked for full player clearance by arrivalScaffold.
 return end.clone();
}
export function createArrivalWeapon(scene,template,position){
 const root=new T.Group();root.name='arrival-rooftop-rifle';root.position.copy(position);
 // Clone the equipped asset, retaining its exact shared geometry, materials and scale.
 const rifle=template.clone(true);rifle.name='loot-rifle';rifle.visible=true;
 rifle.position.set(0,0,0);rifle.rotation.set(0,0,Math.PI/2);rifle.updateMatrixWorld(true);
 // Derive contact from the actual weapon mesh instead of floating it above a crate.
 const bounds=new T.Box3();rifle.traverseVisible(o=>{if(!o.isMesh)return;o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));o.castShadow=true;o.receiveShadow=true;});
 rifle.position.y=bounds.isEmpty()?0:.008-bounds.min.y;
 root.add(rifle);scene.add(root);
 let owned=false;
 return {root,get owned(){return owned;},near(p){return !owned&&Math.hypot(p.x-position.x,p.z-position.z)<2.6&&Math.abs(p.y-position.y)<.65;},
  collect(p){if(!this.near(p))return 0;owned=true;root.visible=false;return WEAPON.initial;},
  reset(){owned=false;root.visible=true;}
 };
}
