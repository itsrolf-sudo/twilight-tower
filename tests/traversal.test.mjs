import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {makeSurfaces,captureLandmarkCollision} from '../dist/traversal-surfaces.js';
import {createTraversal} from '../dist/traversal.js';
const building={x:0,z:0,w:10,d:10,h:24,p:[[-5,-5],[5,-5],[5,5],[-5,5]]};const inside=(b,x,z,r=0)=>Math.abs(x)<5+r&&Math.abs(z)<5+r;
const surfaces=makeSurfaces(()=>[building],inside,[]);assert.equal(surfaces.floor(0,0,19),null);assert.equal(surfaces.floor(0,0,21),20);
assert(surfaces.blocked(new T.Vector3(0,0,6),new T.Vector3(0,0,4.8)));assert(!surfaces.blocked(new T.Vector3(0,20,4),new T.Vector3(0,20,3)));
for(const fps of[30,60,144]){const pos=new T.Vector3(0,0,6.1),t=createTraversal(pos,surfaces);t.toggleClimb(0);assert.equal(t.state,'climb');let time=0;for(let i=0;i<fps*30&&t.state!=='ground';i++){time+=1/fps;t.update(1/fps,{w:true},0,time,()=>0);}assert.equal(t.state,'ground');assert(Math.abs(pos.y-20)<.15);assert(pos.z<5);assert(t.jump());assert.equal(t.state,'fall');for(let i=0;i<fps*3;i++)t.update(1/fps,{},0,time+i/fps,()=>0);assert.equal(t.state,'ground');assert(Math.abs(pos.y-20)<.1);}
for(const fps of[30,60,144]){const pos=new T.Vector3(50,100,50),t=createTraversal(pos,surfaces);t.launch(-20);t.deploy(0,()=>0);assert.equal(t.state,'glide');const before=t.verticalSpeed;t.update(1/fps,{},0,1/fps,()=>0);assert(Math.abs(t.verticalSpeed-before)<1);let time=0;for(let i=0;i<fps*30&&t.airborne;i++){time+=1/fps;t.update(1/fps,{},0,time,()=>0);assert(Number.isFinite(pos.y));assert(t.verticalSpeed>-56);}assert.equal(t.state,'swim');assert(Math.abs(pos.y+.5)<.01);}
const group=new T.Group();const mesh=new T.Mesh(new T.BoxGeometry(8,12,8),new T.MeshBasicMaterial());mesh.position.y=6;group.add(mesh);const landmark={x:0,z:0,w:8,d:8,h:12};captureLandmarkCollision(group,landmark);const actual=makeSurfaces(()=>[landmark],inside,[]);assert.equal(actual.floor(0,0,20),12);assert.equal(actual.floor(5,0,20),null);assert(actual.wall(new T.Vector3(0,2,5),new T.Vector3(0,0,-1),2));
console.log('PASS climbing, mantling, rooftop grounding, jumping, gradual parachute deployment, water landing at 30/60/144 FPS; structural landmark collision');
// Reachable walls must be grabbable even while the camera is turned sideways/away.
for(const yaw of[0,.9,Math.PI/2,Math.PI]){const pos=new T.Vector3(0,-.4,5.65),t=createTraversal(pos,surfaces);t.toggleClimb(yaw);assert.equal(t.state,'climb');const start=pos.y;for(let i=0;i<60;i++)t.update(1/60,{w:true},yaw,i/60,()=>0);assert(pos.y>start+.8);t.toggleClimb(yaw);assert.equal(t.state,'fall');assert(!t.tryGrab(yaw));}
{const pos=new T.Vector3(0,-.4,5.65),t=createTraversal(pos,surfaces);t.update(1/60,{},0,0,()=>0);assert(t.jump(0,true));assert.equal(t.state,'climb');}
{const pos=new T.Vector3(0,-.4,8),t=createTraversal(pos,surfaces);t.jump(0,true);assert.equal(t.state,'fall');pos.z=5.65;t.update(1/60,{w:true,' ':true},0,0,()=>0);assert.equal(t.state,'fall');assert(t.jump(0,true));assert.equal(t.state,'climb');}
console.log('PASS angled/sideways/back-facing grabs, jump-grab, airborne approach and release cooldown');
{const normalPos=new T.Vector3(0,-.4,5.65),fastPos=normalPos.clone(),normal=createTraversal(normalPos,surfaces),fast=createTraversal(fastPos,surfaces);normal.toggleClimb(0);fast.toggleClimb(0);for(let i=0;i<180;i++){normal.update(1/60,{w:true},0,i/60,()=>0);fast.update(1/60,{w:true,shift:true},0,i/60,()=>0);}assert(normalPos.y>5.5);assert(fastPos.y>normalPos.y+2.5);console.log('PASS accelerated climb and faster Shift climb');}
// Landmark regression: tall, stepped and tapered geometry must use the same
// collision path during grabs, ascent and mantle as ordinary movement.
function meshSurfaces(parts){const group=new T.Group();for(const part of parts)group.add(part);const b={x:0,z:0,w:20,d:20,h:160};captureLandmarkCollision(group,b);return makeSurfaces(()=>[b],()=>false,[]);}
function box(w,h,d,y,z=0){const m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial());m.position.set(0,y,z);return m;}
for(const fps of[30,60,144]){
 const s=meshSurfaces([box(10,100,10,50),box(6,30,6,115)]),pos=new T.Vector3(0,92,5.65),t=createTraversal(pos,s);assert(t.tryGrab(0));
 for(let i=0;i<fps*9&&t.state!=='ground';i++){const before=pos.clone();t.update(1/fps,{w:true},0,i/fps,()=>0);assert(!s.blocked(before,pos),'ascent/mantle crossed the landmark shell');}
 assert.equal(t.state,'ground');assert(Math.abs(pos.y-100)<.1,'first setback is walkable');
 pos.set(0,121,3.65);t.reset();assert(t.tryGrab(0));for(let i=0;i<fps*9&&t.state!=='ground';i++)t.update(1/fps,{w:true},0,i/fps,()=>0);
 assert.equal(t.state,'ground');assert(Math.abs(pos.y-130)<.1,'upper wall reaches the final rooftop');
}
{
 const s=meshSurfaces([box(10,100,10,50),box(12,.3,12,70)]),pos=new T.Vector3(0,66,5.65),t=createTraversal(pos,s);assert(t.tryGrab(0));
 assert(s.blocked(new T.Vector3(0,67,5.46),new T.Vector3(0,71,5.46)),'vertical sweep detects thin projecting slab');
 for(let i=0;i<240;i++){const before=pos.clone();t.update(1/60,{w:true},0,i/60,()=>0);assert(!s.blocked(before,pos),'cornice traversal must sweep outside the slab');if(pos.y<70.15&&pos.y+1.75>69.85)assert(pos.z>6.35,'body must clear the projecting slab');}
 assert(pos.y>69,'shallow overhang no longer blocks ascent');
}
{
 const wall=box(10,100,10,50);wall.rotation.x=.12;const s=meshSurfaces([wall]),pos=new T.Vector3(0,45,5.1),t=createTraversal(pos,s);assert(t.tryGrab(0));
 for(let i=0;i<300;i++){t.update(1/60,{w:true},0,i/60,()=>0);assert(!s.blocked(pos,pos),'tapered wall intersects body');}
 assert(pos.y>54,'tapered wall remains climbable');
}
console.log('PASS tall landmark setbacks, upper rooftops, thin overhangs and tapered facade body clearance');
{
 const group=new T.Group(),wall=new T.InstancedMesh(new T.BoxGeometry(10,120,.12),new T.MeshBasicMaterial({transparent:true,opacity:.12}),1);wall.setMatrixAt(0,new T.Matrix4().makeTranslation(0,60,0));group.add(wall);const b={x:0,z:0,w:10,d:1,h:120};captureLandmarkCollision(group,b);const s=makeSurfaces(()=>[b],()=>false,[]);
 assert(s.blocked(new T.Vector3(0,110,1),new T.Vector3(0,110,-1)),'upper instanced glass wall blocks crossing');
 const pos=new T.Vector3(0,110,1),t=createTraversal(pos,s);assert(t.tryGrab(0));for(let i=0;i<120;i++)t.update(1/60,{w:true},0,i/60,()=>0);assert(pos.y>113&&pos.z>.4);
}
console.log('PASS instanced transparent landmark walls at upper floors');
{
 const s=meshSurfaces([box(10,20,10,10),box(10,1.3,.12,20.65,5)]),pos=new T.Vector3(0,16,5.65),t=createTraversal(pos,s);assert(t.tryGrab(0));
 for(let i=0;i<360&&t.state!=='ground';i++){const before=pos.clone();t.update(1/60,{w:true},0,i/60,()=>0);assert(!s.blocked(before,pos),'rooftop rail cannot be crossed by mantle');}
 assert.equal(t.state,'ground');assert(Math.abs(pos.y-20)<.1);
}
console.log('PASS prevalidated lift/across/settle mantle clears rooftop railings');
