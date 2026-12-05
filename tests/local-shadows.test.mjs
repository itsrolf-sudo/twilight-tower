import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createCharacterContacts,createCampShadows} from '../dist/local-shadows.js';
const scene=new T.Scene(),contacts=createCharacterContacts(scene),pos=new T.Vector3(0,2,0);
contacts.begin();contacts.add(pos,(x,z)=>2+x*.4);contacts.end();assert.equal(contacts.mesh.count,1);
const matrix=new T.Matrix4();contacts.mesh.getMatrixAt(0,matrix);
const normal=new T.Vector3(0,1,0).transformDirection(matrix);assert(normal.distanceTo(new T.Vector3(-.4,1,0).normalize())<1e-5);
contacts.begin();contacts.add(pos,()=>null);contacts.end();assert(!contacts.mesh.visible);
contacts.begin();contacts.add(pos,x=>x>.1?null:2);contacts.end();assert(!contacts.mesh.visible,'no contact shadow across unsupported edges');
contacts.begin();for(let i=0;i<80;i++)contacts.add(pos,()=>2,true);contacts.end();assert.equal(contacts.mesh.count,32);
const bodies=Array.from({length:70},(_,i)=>({kind:['can','tent','chair'][i%3],rendered:true,position:new T.Vector3(i*.1,2,0),quaternion:new T.Quaternion(),collapseAmount:0}));
const shadows=createCampShadows(scene,bodies);shadows.update(0,pos,true);
let count=0;
for(const pool of Object.values(shadows.pools)){
 assert.equal(pool.mesh.count,0,'proxy never draws in color pass');pool.mesh.onBeforeShadow();count+=pool.mesh.count;
 pool.mesh.onAfterShadow();assert.equal(pool.mesh.count,0);
}
assert.equal(count,70);shadows.update(.1,pos,false);assert(Object.values(shadows.pools).every(p=>!p.mesh.visible));
console.log('PASS sloped bridge alignment, edge/water rejection, contact limits and all 70 nearby prop casters restricted to the existing shadow pass');
const sun=new T.DirectionalLight();sun.position.set(-10,5,-20);
contacts.begin(sun);contacts.add(pos,()=>2,true);contacts.end();contacts.mesh.getMatrixAt(0,matrix);
const center=new T.Vector3().setFromMatrixPosition(matrix),size=new T.Vector3().setFromMatrixScale(matrix);
assert(center.x>0&&center.z>0,'shadow points away from sun');
assert(Math.abs(center.x/center.z-.5)<1e-5,'projected direction matches sun azimuth');
assert(Math.abs(size.z-(1.8*Math.hypot(10,20)/5+.85))<1e-5,'length follows sun elevation');
const lowLength=size.z;sun.position.y=20;
contacts.begin(sun);contacts.add(pos,()=>2,true);contacts.end();contacts.mesh.getMatrixAt(0,matrix);size.setFromMatrixScale(matrix);assert(size.z<lowLength,'higher sun shortens shadows');
contacts.begin(sun);contacts.add(pos,(x,z)=>z<1?2:null,true);contacts.end();contacts.mesh.getMatrixAt(0,matrix);center.setFromMatrixPosition(matrix);assert(center.z<1,'shadow ends at unsupported receiver edge');
console.log('PASS sun azimuth, elevation-dependent length and edge clipping');
// Detailed sun silhouettes and subtle contact use the same capped contact batch.
const campScene=new T.Scene(),campContacts=createCharacterContacts(campScene);
const barrel={kind:'can',rendered:true,position:new T.Vector3(0,.45,0),half:new T.Vector3(.34,.45,.34),quaternion:new T.Quaternion()};
const camp=createCampShadows(campScene,[barrel]);
campContacts.begin(sun);camp.update(0,new T.Vector3(),true,campContacts,()=>0);campContacts.end();
assert.equal(campContacts.mesh.count,1,'Default/Max props receive contact shadow');
assert(Math.abs(campContacts.mesh.geometry.attributes.contactStrength.getX(0)-.13)<1e-6,'contact sits at base without center-height fading');
assert(Object.values(camp.pools).every(p=>p.mesh.material.shadowSide===T.DoubleSide),'thin fabric casts from either sunlight direction');
const {followPlayerShadow}=await import('../dist/player-shadows.js');
Object.assign(sun.shadow.camera,{left:-32,right:32,top:16,bottom:-16});sun.shadow.mapSize.set(2048,2048);
const direction=new T.Vector3(-240,26,-600).normalize(),axisX=new T.Vector3().crossVectors(new T.Vector3(0,1,0),direction).normalize(),axisY=new T.Vector3().crossVectors(direction,axisX).normalize();
followPlayerShadow(sun,new T.Vector3(2.133,40.271,3.189));
for(const [axis,step]of [[axisX,64/2048],[axisY,32/2048]]){const cell=sun.target.position.dot(axis)/step;assert(Math.abs(cell-Math.round(cell))<1e-8,'snap each shadow axis to its actual texel size');}
console.log('PASS full-quality prop contact, centered physics bodies, thin casters and rectangular shadow-map stabilization');

const rig=new T.Group();
for(const [side,x] of [['Left',-.18],['Right',.18]]){
 const foot=new T.Bone();foot.name=side+'Foot';foot.position.set(x,.08,0);rig.add(foot);
}
const ground=()=>0;
contacts.begin();contacts.actor(rig,rig.position,ground,false);contacts.end();
assert.equal(contacts.mesh.count,2,'both planted feet contribute local occlusion');
rig.children[0].position.y=.8;
contacts.begin();contacts.actor(rig,rig.position,ground,false);contacts.end();
assert.equal(contacts.mesh.count,1,'a lifted foot leaves the receiver');
contacts.mesh.getMatrixAt(0,matrix);assert(Math.abs(matrix.elements[12]-.18)<1e-5);
console.log('PASS animated foot placement and liftoff');

const hull=new T.Group(),seat=new T.Mesh(new T.BoxGeometry(.8,.2,1),new T.MeshStandardMaterial());
seat.position.y=.7;hull.add(seat);scene.add(hull);
for(const [angle,low] of [[0,true],[.24,false]]){
 hull.position.set(310,2,-170);hull.rotation.set(angle,.4,-angle);
 contacts.begin();contacts.rider(hull,low);contacts.end();
 assert.equal(contacts.mesh.count,1);
 contacts.mesh.getMatrixAt(0,matrix);
 const patch=new T.Vector3().setFromMatrixPosition(matrix);
 assert(hull.worldToLocal(patch).distanceTo(new T.Vector3(0,.809,0))<.0001,'rider contact stays on the physical seat');
}

const {configureShadowCamera}=await import('../dist/player-shadows.js');
configureShadowCamera(sun.shadow.camera);
for(const position of [new T.Vector3(310,2,-170),new T.Vector3(-440,180,250)]){
 followPlayerShadow(sun,position);sun.updateMatrixWorld();sun.shadow.updateMatrices(sun);
 for(const height of [0,1.85]){
  const point=position.clone();point.y+=height;
  assert(sun.shadow.getFrustum().containsPoint(point),'feet, head and receiving deck fit inside the rendered shadow volume');
 }
}
console.log('PASS rocking hull receiver and sun camera coverage at dock and rooftop elevations');

const {fireShadows}=await import('../dist/fire-shadows.js');
const fires=fireShadows(scene),caster=new T.Vector3(2,0,0);
fires.begin([barrel]);fires.add(caster,0,0,.35,1.8,.25,ground);fires.end();
assert.equal(fires.mesh.count,1);
fires.mesh.getMatrixAt(0,matrix);assert(matrix.elements[12]>caster.x);
caster.x=-2;fires.begin([barrel]);fires.add(caster,0,0,.35,1.8,.25,ground);fires.end();
fires.mesh.getMatrixAt(0,matrix);assert(matrix.elements[12]<caster.x);
fires.begin([barrel]);caster.x=10;fires.add(caster,0,0,.35,1.8,.25,ground);
caster.set(1,4,0);fires.add(caster,0,1,.19,.53,.34,()=>4);fires.end();
assert.equal(fires.mesh.count,0);
console.log('PASS fire projection changes direction across barrel and excludes distant casters and other roofs');

// Long projected silhouettes must fit on both flat roofs and sloping bridges,
// including NPCs off the player's centreline and elevated moving props.
for(const base of [new T.Vector3(310,2,-170),new T.Vector3(-440,180,250)]){
 followPlayerShadow(sun,base);sun.updateMatrixWorld();sun.shadow.updateMatrices(sun);
 const rayDirection=sun.target.position.clone().sub(sun.position).normalize();
 for(const slope of [0,.025,-.025])for(const lateral of [-25,0,25]){
  const feet=base.clone().addScaledVector(axisX,lateral);
  const head=feet.clone().add(new T.Vector3(0,1.85,0));
  const receiver=new T.Plane(new T.Vector3(0,1,-slope).normalize()).setFromNormalAndCoplanarPoint(new T.Vector3(0,1,-slope).normalize(),feet);
  const end=new T.Ray(head,rayDirection).intersectPlane(receiver,new T.Vector3());
  assert(end&&end.distanceTo(feet)>20,'low-angle sun produces long silhouettes');
  for(const point of [feet,head,end])assert(sun.shadow.getFrustum().containsPoint(point),'off-centre NPC and long shadow remain in coverage');
 }
}
console.log('PASS long-shadow coverage for off-centre NPCs on docks, elevated roofs and sloping bridges');
