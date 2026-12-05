import {fireShadows} from './fire-shadows.js';
import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {campModels} from './rooftop-camp-models.js';

// One small transparent batch anchors characters to the actual receiving surface.
export function createCharacterContacts(scene,capacity=32){
 const geometry=new T.PlaneGeometry(1,1);geometry.rotateX(-Math.PI/2);
 const strength=new T.InstancedBufferAttribute(new Float32Array(capacity),1);geometry.setAttribute('contactStrength',strength);
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
  vertexShader:'attribute float contactStrength;varying vec2 contactUV;varying float opacity;void main(){contactUV=uv;opacity=contactStrength;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 contactUV;varying float opacity;void main(){float r=length((contactUV-.5)*2.);float a=1.-smoothstep(.05,1.,r);if(a<.01)discard;gl_FragColor=vec4(0.,0.,0.,a*a*opacity);}'
 });
 const mesh=new T.InstancedMesh(geometry,material,capacity);mesh.name='nearby-character-contact-shadows';mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const dummy=new T.Object3D(),normal=new T.Vector3(),up=new T.Vector3(0,1,0);const light=new T.Vector3(-240,26,-600).normalize(),along=new T.Vector3(),across=new T.Vector3(),basis=new T.Matrix4();let count=0;
 let frame=0;const drawnFrame=new WeakMap(),retryFrame=new WeakMap(),feetByRig=new WeakMap(),footPosition=new T.Vector3();
 // A seated rider stays at the vessel origin. Sample its seat once in hull space,
 // then carry the contact patch with the hull through yaw, pitch and roll.
 const seats=new WeakMap(),ray=new T.Raycaster(),down=new T.Vector3(),rayStart=new T.Vector3();
 const inverse=new T.Matrix4(),localNormal=new T.Vector3(),normalMatrix=new T.Matrix3();
 function seatPatch(hull){
  hull.updateWorldMatrix(true,true);
  inverse.copy(hull.matrixWorld).invert();
  rayStart.set(0,2.6,0).applyMatrix4(hull.matrixWorld);
  down.set(0,-1,0).transformDirection(hull.matrixWorld);ray.set(rayStart,down);ray.far=3;
  for(const hit of ray.intersectObject(hull,true)){
   if(!hit.face||hit.object.material?.transparent)continue;
   normalMatrix.getNormalMatrix(hit.object.matrixWorld);
   localNormal.copy(hit.face.normal).applyNormalMatrix(normalMatrix).transformDirection(inverse);
   if(localNormal.y<.65)continue;
   dummy.position.copy(hit.point).applyMatrix4(inverse).addScaledVector(localNormal,.009);
   dummy.quaternion.setFromUnitVectors(up,localNormal);dummy.scale.set(.38,1,.58);dummy.updateMatrix();
   return dummy.matrix.clone();
  }
  return null;
 }
 const fireActors=[];let fireCount=0;
 return {mesh,fireActors,get fireCount(){return fireCount;},fireActor(root,pos,cat=false){const entry=fireActors[fireCount]??(fireActors[fireCount]={});entry.pos=pos;entry.root=root;entry.cat=cat;fireCount++;},begin(sun=null){fireCount=0;count=0;frame++;if(sun)light.copy(sun.position).sub(sun.target.position).normalize();},rider(hull,low){
  if(count===capacity)return;
  let patch=seats.get(hull);
  if(patch===undefined){patch=seatPatch(hull);seats.set(hull,patch);}
  if(!patch)return;
  hull.updateWorldMatrix(true,false);basis.multiplyMatrices(hull.matrixWorld,patch);
  mesh.setMatrixAt(count,basis);strength.setX(count++,low?.39:.23);
 },actor(root,pos,floor,low){
  if(root&&drawnFrame.get(root)===frame)return;
  if(root)drawnFrame.set(root,frame);
  this.fireActor(root,pos);
  if(low||!root||count+2>capacity)return this.add(pos,floor,low);
  let feet=feetByRig.get(root);
  if(!feet){
   if(frame<(retryFrame.get(root)??0))return this.add(pos,floor);
   feet=[];
   root.traverse(node=>{if(node.isBone&&/(?:left|right)(?:foot|ankle)$/i.test(node.name))feet.push(node);});
   if(feet.length===2)feetByRig.set(root,feet);
   else {retryFrame.set(root,frame+120);return this.add(pos,floor);}
  }
  for(const foot of feet){
   foot.getWorldPosition(footPosition);
   this.add(footPosition,floor,false,.38,.38,.3,true);
  }
 },add(pos,floor,low=false,width=1.05,depth=.85,objectHeight=1.8,foot=false){
  if(count===capacity)return;
  const y=floor(pos.x,pos.z,pos.y+.15);if(y===null||pos.y-y>(foot?.55:3)||pos.y-y<-.2)return;
  const radius=Math.max(width,depth)*.4,height=Math.max(0,pos.y-y),left=floor(pos.x-radius,pos.z,y+.6),right=floor(pos.x+radius,pos.z,y+.6),front=floor(pos.x,pos.z+radius,y+.6),back=floor(pos.x,pos.z-radius,y+.6);
  if([left,right,front,back].some(v=>v===null||Math.abs(v-y)>.6))return;
  normal.set((left-right)/(2*radius),1,(back-front)/(2*radius)).normalize();
  dummy.position.set(pos.x,y+.012,pos.z);dummy.quaternion.setFromUnitVectors(up,normal);dummy.scale.set(width+height*.15,1,depth+height*.15);
  if(low){
   // Project an upright caster onto the local receiver plane along the sunlight.
   const incidence=normal.dot(light);
   if(incidence>.015){
    along.copy(up).addScaledVector(light,-normal.y/incidence).multiplyScalar(objectHeight);
    const desired=Math.min(48,along.length());along.normalize();let length=0;
    // Stop before an unsupported edge or another level; never smear onto water.
    for(let i=1;i<=6;i++){const distance=desired*(i*i/36),x=pos.x+along.x*distance,z=pos.z+along.z*distance,expected=y+along.y*distance,actual=floor(x,z,expected+.15);if(actual===null||Math.abs(actual-expected)>.12)break;length=distance;}
    if(length>.1){across.crossVectors(normal,along).normalize();basis.makeBasis(across,normal,along);dummy.quaternion.setFromRotationMatrix(basis);dummy.position.addScaledVector(along,length*.5);dummy.scale.set(width,1,length+depth);}
   }
  }
  dummy.updateMatrix();
  mesh.setMatrixAt(count,dummy.matrix);strength.setX(count,(foot?.38:low?.28:.13)*Math.exp(-height*(foot?5:1.3)));count++;
 },end(){mesh.count=count;mesh.visible=count>0;if(count){mesh.instanceMatrix.needsUpdate=true;strength.needsUpdate=true;mesh.computeBoundingSphere();}}};
}

// Reuse the camp silhouettes in the existing sun pass. No new shadow map or light.
export function createCampShadows(scene,bodies){
 const assets=campModels(),pools={},capacity=192,dummy=new T.Object3D();
 for(const [kind,parts] of Object.entries(assets.models)){
  const pieces=parts.map(p=>{const g=p.geometry.clone();for(const key of Object.keys(g.attributes))if(key!=='position')g.deleteAttribute(key);return g;});
  const geometry=mergeGeometries(pieces);pieces.forEach(g=>g.dispose());
  const material=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,shadowSide:T.DoubleSide});
  const mesh=new T.InstancedMesh(geometry,material,capacity);mesh.count=0;mesh.castShadow=true;mesh.frustumCulled=false;
  mesh.name='nearby-'+kind+'-shadow';mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  let shadowCount=0;
  mesh.onBeforeShadow=()=>{mesh.count=shadowCount;};mesh.onAfterShadow=()=>{mesh.count=0;};
  pools[kind]={mesh,setCount(n){shadowCount=n;mesh.visible=n>0;}};scene.add(mesh);
 }
 for(const parts of Object.values(assets.models))for(const part of parts)part.geometry.dispose();
 for(const material of Object.values(assets.materials))material.dispose();
 const fire=fireShadows(scene);
 let nearby=[],refresh=-1;
 return {pools,update(time,pos,enabled,contacts=null,floor=null){
  if(time>=refresh||time<refresh-1){refresh=time+.25;nearby=bodies.filter(b=>b.rendered&&b.position.distanceToSquared(pos)<100**2).sort((a,b)=>a.position.distanceToSquared(pos)-b.position.distanceToSquared(pos)).slice(0,capacity);}
  const counts={can:0,chair:0,tent:0};
  fire.begin(nearby);
  if(contacts&&floor)for(let i=0;i<contacts.fireCount;i++){const a=contacts.fireActors[i];fire.add(a.pos,a.root?.rotation.y??0,a.cat?1:0,a.cat?.19:.35,a.cat?.55:1.8,a.cat?.34:.25,floor);}
  if(contacts&&floor)for(const body of nearby)if(body.rendered){
   const width=body.kind==='tent'?2.5:body.kind==='chair'?.9:.8;
   // Body origins are centered; contact belongs at the supported base, not the center.
   const base=dummy.position.copy(body.position);
   const halfHeight=body.half?.y??(body.kind==='tent'?.78:body.kind==='chair'?.48:.45);
   base.y-=halfHeight*(1-.64*(body.collapseAmount||0));
   fire.add(base,Math.atan2(2*(body.quaternion.w*body.quaternion.y+body.quaternion.x*body.quaternion.z),1-2*(body.quaternion.y**2+body.quaternion.x**2)),body.kind==='tent'?3:body.kind==='chair'?2:4,body.half?.x??width*.5,2*halfHeight*(1-.64*(body.collapseAmount||0)),body.half?.z??width*.5,floor);
   contacts.add(base,floor,!enabled,width,body.kind==='tent'?3.3:width,body.kind==='tent'?1.7:body.kind==='chair'?.85:1.05);
  }
  fire.end();
  if(enabled)for(const body of nearby){if(!body.rendered)continue;const pool=pools[body.kind];if(!pool)continue;
   dummy.position.copy(body.position);dummy.quaternion.copy(body.quaternion);dummy.scale.set(1,1-.64*(body.collapseAmount||0),1);dummy.updateMatrix();pool.mesh.setMatrixAt(counts[body.kind]++,dummy.matrix);
  }
  for(const [kind,pool] of Object.entries(pools)){pool.setCount(counts[kind]);if(counts[kind])pool.mesh.instanceMatrix.needsUpdate=true;}
 }};
}
