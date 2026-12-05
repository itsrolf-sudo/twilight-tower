import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {crownSunlight} from '../dist/crown-sunlight.js';
import {createRooftopSunbeams} from '../dist/rooftop-sunbeams.js';
const sun=new T.DirectionalLight();sun.position.set(-240,26,-600);sun.shadow.map={width:2048,height:2048,texture:new T.Texture()};Object.assign(sun.shadow.camera,{left:-48,right:48,bottom:-20,top:20});
for(const heading of [0,.7,Math.PI]){
 const room=new T.Group(),light=crownSunlight(room,19.2,sun,heading),beam=room.children[0],dust=room.children[1];
 const p=beam.geometry.attributes.position,energy=beam.geometry.attributes.irradiance;
 for(let i=0;i<p.count;i++){assert(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)));assert(Math.hypot(p.getX(i),p.getZ(i))<4.7);assert(p.getY(i)>19.2&&p.getY(i)<21.56);assert(energy.getX(i)>=0&&energy.getX(i)<.022);}
 assert.equal(beam.material.uniforms.time,light.time);assert.equal(dust.material.uniforms.time,light.time);assert(beam.material.depthTest&&!beam.material.depthWrite);
}
const scene=new T.Scene(),update=createRooftopSunbeams(scene,sun),beam=scene.children[0],camera=new T.PerspectiveCamera(60,1,.1,1000);camera.position.set(0,22,0);
update(camera,20,1,'high',12);assert(beam.visible);assert.equal(beam.material.uniforms.time.value,12);assert(beam.material.uniforms.penumbra.value.x>.01);assert(beam.material.depthTest&&!beam.material.depthWrite);
update(camera,20,1,'low',13);assert(!beam.visible);update(camera,null,1,'high',14);assert(!beam.visible);update(camera,20,0,'high',15);assert(!beam.visible);camera.position.y=40;update(camera,20,1,'max',16);assert(!beam.visible);
console.log('PASS crown aperture/chamber bounds, bounded per-slice energy, shared drift clock, rooftop fade and quality/height gating');
// Each longitudinal strip must back-project to planar glass, with its long
// edges parallel to incoming sunlight even when the whole room is rotated.
for(const heading of [0,.7,Math.PI]){
 const room=new T.Group();crownSunlight(room,19.2,sun,heading);
 const p=room.children[0].geometry.attributes.position;
 const toward=sun.position.clone().sub(sun.target.position).normalize().applyAxisAngle(new T.Vector3(0,1,0),-heading);
 const vertex=i=>new T.Vector3().fromBufferAttribute(p,i);
 for(let i=0;i<p.count;i+=4){
  for(const [start,end] of [[i,i+3],[i+1,i+2]]){
   const a=vertex(start),d=vertex(end).sub(a);
   assert(d.length()>.01);assert(d.clone().normalize().dot(toward)<-.99999,'beam follows sunlight inward');
   assert(d.y<0,'beam descends from window');
   assert(a.y>20.2&&a.y<21.56,'source lies below window lintel');
   const angle=(Math.atan2(a.x,a.z)+2*Math.PI)%(2*Math.PI),step=2*Math.PI/48;
   const middle=(Math.floor(angle/step)+.5)*step;
   const radius=4.55-.49*((a.y-20.2)/1.36);
   assert(Math.abs(a.x*Math.sin(middle)+a.z*Math.cos(middle)-radius*Math.cos(step/2))<1e-5,'source on glass plane');
  }
 }
}
console.log('PASS window-plane origins and longitudinal sunlight alignment across room headings');
const {lesSkyRayStrength}=await import('../dist/rooftop-sunbeams.js');
camera.position.set(724.079,5,4856.876);const strength=lesSkyRayStrength(camera.position);assert.equal(strength,1);
update(camera,0,1,'high',20,strength);assert(beam.visible);assert.equal(beam.material.uniforms.hazeHeight.value,18);assert.equal(beam.material.uniforms.power.value,1.4);
update(camera,0,1,'high',20,0);assert(!beam.visible);update(camera,0,1,'low',20,1);assert(!beam.visible);
assert.equal(lesSkyRayStrength(new T.Vector3(0,5,0)),0);assert.equal(lesSkyRayStrength(new T.Vector3(724.079,20,4856.876)),0);
console.log('PASS LES dock sky-ray activation, localized falloff and performance-mode gating');
