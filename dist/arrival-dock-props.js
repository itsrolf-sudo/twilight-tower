import {crateLabelTexture} from './crate-label.js';
import {writeInstance} from './instance-updates.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {createCampBody,impulseCamp,stepCampBody,separateCampBodies} from './camp-physics.js';
// Chamfered cargo shells and hardware share instanced batches across the dock.
export function createArrivalDockProps(scene,plan,extraBlocker=null){
 const root=new T.Group();root.name='arrival-dock-survival-props';scene.add(root);
 const iron=new T.MeshStandardMaterial({color:0x4b4841,metalness:.72,roughness:.62});
 const enamel=new T.MeshStandardMaterial({color:0x202c35,metalness:.6,roughness:.38});
 const glow=new T.MeshStandardMaterial({color:0xd5f7ff,emissive:0x76dce9,emissiveIntensity:2.4,roughness:.4});
 function builder(){const parts=new Map();return {add(g,m,x,y,z,rz=0){g.rotateZ(rz);g.translate(x,y,z);if(!parts.has(m))parts.set(m,[]);parts.get(m).push(g);},finish(){const group=new T.Group();for(const [material,geos]of parts){const mesh=new T.Mesh(mergeGeometries(geos),material);mesh.castShadow=mesh.receiveShadow=true;group.add(mesh);geos.forEach(g=>g.dispose());}return group;}};}
 const c=builder(),box=(b,w,h,d,m,x,y,z,rz=0)=>b.add(new T.BoxGeometry(w,h,d),m,x,y,z,rz);
 const shell=new T.MeshStandardMaterial({name:'Graphite cargo shell',color:0x344754,roughness:.45,metalness:.55});
 const alloy=new T.MeshStandardMaterial({name:'Satin alloy cargo fittings',color:0x849ba4,roughness:.37,metalness:.78});
 // Cut the corners of each horizontal section so the lid, gasket and shell nest.
 function caseSection(width,depth,height,y,material){
  const x=width/2,z=depth/2,cut=.085;
  const outline=new T.Shape();
  const corners=[[-x+cut,-z],[x-cut,-z],[x,-z+cut],[x,z-cut],[x-cut,z],[-x+cut,z],[-x,z-cut],[-x,-z+cut]];
  corners.forEach(([u,v],i)=>i?outline.lineTo(u,v):outline.moveTo(u,v));outline.closePath();
  const g=new T.ExtrudeGeometry(outline,{depth:height,bevelEnabled:true,bevelThickness:.008,bevelSize:.008,bevelSegments:1});
  // Keep all component geometries indexed for the material merge.
  g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
  c.add(g.rotateX(-Math.PI/2),material,0,y,0);
 }
 caseSection(1.11,1.08,.88,-.45,shell);
 caseSection(1.16,1.13,.064,-.522,alloy);
 caseSection(1.17,1.14,.071,.451,alloy);
 caseSection(1.11,1.08,.023,.428,shell);
 for(const sign of[-1,1]){
  for(const x of[-.46,.46]){
   box(c,.086,.72,.05,alloy,x,-.04,sign*.55);
   box(c,.12,.19,.072,shell,x,.35,sign*.551);
   box(c,.082,.036,.018,alloy,x,.32,sign*.59);
  }
  for(const z of[-.43,.43])box(c,.048,.70,.075,alloy,sign*.564,-.04,z);
  box(c,.034,.055,.33,alloy,sign*.568,.32,0);
  box(c,.75,.018,.062,shell,0,.519,sign*.34);
 }
 const label=new T.MeshStandardMaterial({color:0xffffff,map:crateLabelTexture(),roughness:.86,metalness:0});label.name='RATS INSIDE cargo placard';
 for(const sign of[-1,1]){
  box(c,.74,.30,.045,alloy,0,.04,sign*.557);
  c.add(new T.PlaneGeometry(.70,.27).rotateY(sign>0?0:Math.PI),label,0,.04,sign*.581);
  box(c,.029,.30,.72,alloy,sign*.569,.04,0);
  c.add(new T.PlaneGeometry(.68,.27).rotateY(sign*Math.PI/2),label,sign*.585,.04,0);
 }
 const template=c.finish(),shape={half:[.6,.53,.58],mass:7,radius:.75};
 const bodies=[[6.8,-3.8,.12],[6.8,3.6,-.18],[-6.8,3.6,.25]].map(([dx,dz,yaw],id)=>{
 const b=createCampBody({id,kind:'crate',x:plan.x+dx,y:plan.height+.53,z:plan.z+dz,yaw,radius:shape.radius},shape);b.mesh=new T.Object3D();b.mesh.position.copy(b.position);b.mesh.quaternion.copy(b.quaternion);b.mesh.updateMatrix();return b;});
 const cratePools=template.children.map(source=>{const mesh=new T.InstancedMesh(source.geometry,source.material,bodies.length);mesh.castShadow=mesh.receiveShadow=true;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh);for(const b of bodies)writeInstance(mesh,b.id,b.mesh.matrix,b);mesh.computeBoundingSphere();return mesh;});
 // Angular service-light mast, recessed LED diffuser and ribbed thermal housing.
 const l=builder();box(l,.48,.09,.48,iron,0,.045,0);
 box(l,.16,2.30,.18,enamel,0,1.23,0);box(l,.20,.36,.24,iron,0,.28,0);
 box(l,.024,1.7,.012,glow,.085,1.35,.04);
 box(l,.13,.52,.18,enamel,.17,2.42,0,-.65);
 box(l,.88,.14,.38,enamel,.52,2.65,0);
 box(l,.72,.035,.28,glow,.52,2.565,0);
 for(const z of[-.195,.195])box(l,.72,.018,.012,glow,.52,2.65,z);
 for(let i=0;i<7;i++)box(l,.025,.045,.31,iron,.23+i*.09,2.74,0);
 box(l,.13,.20,.07,iron,0,1.65,.115);box(l,.06,.025,.012,glow,0,1.68,.155);
 for(const x of[-.17,.17])for(const z of[-.17,.17])l.add(new T.CylinderGeometry(.035,.035,.045,6),iron,x,.11,z);
 const lamp=l.finish();lamp.position.set(plan.x-7,plan.height,plan.z-3.8);root.add(lamp);
 const light=new T.PointLight(0xc4efff,12,6,2);light.position.copy(lamp.position).add(new T.Vector3(.52,2.5,0));light.castShadow=false;scene.add(light);
 // Keep this finite-range light registered even when the prop group is culled.
 // Visibility changes alter NUM_POINT_LIGHTS and invalidate scene-wide programs.
 lamp.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false;});light.updateMatrix();light.matrixAutoUpdate=false;
 let time=0,accumulator=0,warming=false;
 const floor=(x,z)=>Math.abs(x-plan.x)<plan.w/2&&Math.abs(z-plan.z)<plan.d/2?plan.height:null;
 const lampBlocked=(x,z,r,y,h)=>(typeof extraBlocker==='function'&&extraBlocker(x,z,r,y,h))||y<plan.height+2.8&&y+h>plan.height&&Math.hypot(x-lamp.position.x,z-lamp.position.z)<r+.2;
 return {root,bodies,lamp,light,cratePools,
 async prepare(renderer,camera){warming=true;root.visible=true;try{for(const material of [shell,alloy,iron,enamel,glow,label])for(const key of ['map','bumpMap','normalMap','roughnessMap'])if(material[key])renderer.initTexture(material[key]);await renderer.compileAsync(root,camera,scene);}finally{warming=false;}},
 blocked(from,to,r=.36,h=1.75){if(lampBlocked(to.x,to.z,r,to.y,h))return true;for(const b of bodies){if(Math.abs(to.y+.8-b.position.y)>h/2+b.half.length())continue;const d=Math.hypot(to.x-b.position.x,to.z-b.position.z);if(d>b.radius+r)continue;if(to.distanceTo(b.position)>from.distanceTo(b.position))continue;const force=to.clone().sub(from).setY(0);if(force.lengthSq()>1e-8&&(b.bumpAt??-1)<time){const amount=Math.min(12,.8+force.length()*144);b.bumpAt=time+.12;impulseCamp(b,force.normalize().multiplyScalar(amount),new T.Vector3(to.x,b.position.y+.3,to.z));}return true;}return false;},
 kick(pos,yaw){const forward=new T.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));for(const b of bodies){const delta=b.position.clone().sub(pos),horizontal=delta.clone().setY(0);if(Math.abs(delta.y)<1.5&&horizontal.length()<1.9&&horizontal.normalize().dot(forward)>.45){impulseCamp(b,forward.clone().multiplyScalar(24).setY(3),b.position.clone().add(new T.Vector3(0,.28,0)));return true;}}return false;},
 update(dt,now,pos){time=now;const distance2=pos.distanceToSquared(lamp.position);root.visible=warming||distance2<650*650;if(!bodies.some(b=>b.awake)||dt<=0)return;accumulator=Math.min(accumulator+dt,.08);while(accumulator>=1/120){for(const b of bodies)stepCampBody(b,1/120,floor,lampBlocked);for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++)separateCampBodies(bodies[i],bodies[j]);accumulator-=1/120;}for(const b of bodies){b.mesh.position.copy(b.position);b.mesh.quaternion.copy(b.quaternion);b.mesh.updateMatrix();for(const mesh of cratePools)writeInstance(mesh,b.id,b.mesh.matrix,b);}for(const mesh of cratePools)mesh.computeBoundingSphere();}
 };
}
