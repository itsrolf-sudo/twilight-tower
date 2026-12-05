import {createSternWake} from './stern-wake.js';
import * as T from './vendor/three.module.js';
import {loadGLB} from './assets.js';
import {updateBuoyancy} from './buoyancy.js';
import {clearHullSegment,harborPatrolLane,cityPatrolLane} from './police-routes.js';
export {clearHullSegment};

// Measured from the mesh and its base-color atlas in the normalized 10 m boat frame.
// The blue bank follows the angled front face; the red bank wraps the rear of the bar.
const lenses=[
 {center:[-.15,2.095,-.218],extent:[1.6,.16,.25],yaw:0},
 {center:[.312,1.993,-.551],extent:[.86,.15,.22],yaw:-.40}
];
function illuminateFixture(model,flash){
 model.traverse(part=>{
  if(!part.isMesh||!part.material.map)return;
  const material=part.material.clone();
  part.material=material;
  // Evaluate coordinates in boat space, including the GLB's quantization transform.
  model.updateMatrixWorld(true);
  const fixture=new T.Box3(new T.Vector3(-.88,1.94,-.96),new T.Vector3(.88,2.17,.10))
   .applyMatrix4(part.matrixWorld.clone().invert());
  material.onBeforeCompile=shader=>{
   shader.uniforms.fixtureMin={value:fixture.min};shader.uniforms.fixtureMax={value:fixture.max};
   shader.uniforms.fixtureFlash={value:flash};
   shader.vertexShader='varying vec3 fixturePosition;\n'+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n fixturePosition=position;');
   shader.fragmentShader='uniform vec2 fixtureFlash; uniform vec3 fixtureMin,fixtureMax; varying vec3 fixturePosition;\n'+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    if(all(greaterThan(fixturePosition,fixtureMin)) && all(lessThan(fixturePosition,fixtureMax))){
     vec3 tint=diffuseColor.rgb;
     float red=smoothstep(.025,.16,tint.r-max(tint.g,tint.b));
     float blue=smoothstep(.018,.12,tint.b-max(tint.r,tint.g));
     totalEmissiveRadiance+=tint*(red*fixtureFlash.x+blue*fixtureFlash.y);
    }`);
  };
 });
}

export async function createPolicePatrol(scene,streets,blocked,wave,raftRoute,loadModel=loadGLB){
 const lanes=[harborPatrolLane(raftRoute,blocked),
  cityPatrolLane(streets,raftRoute.end,blocked),
  cityPatrolLane(streets,new T.Vector3(500,0,3700),blocked)].filter(Boolean);
 if(!lanes.length)return null;
 const {scene:model}=await loadModel('./assets/police-boat');
 const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),scale=10/size.z;
 model.scale.setScalar(scale);model.rotation.y=Math.PI;
 model.position.set(center.x*scale,-bounds.min.y*scale-.65,center.z*scale);
 model.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});
 const farModel=new T.Group(),paint=new T.MeshStandardMaterial({color:0x546475,roughness:.49});
 const hull=new T.Mesh(new T.SphereGeometry(1,10,4),paint);hull.scale.set(1.55,.78,4.9);farModel.add(hull);
 const cabin=new T.Mesh(new T.BoxGeometry(2.3,1.3,3.9),paint);cabin.position.y=1;farModel.add(cabin);
 const lensGeometry=lenses.map(l=>new T.BoxGeometry(...l.extent));
 const boats=lanes.map((lane,id)=>{
  const mesh=new T.Group();mesh.name='Police patrol '+(id+1);scene.add(mesh);
  const lod=new T.LOD(),near=model.clone(true),far=farModel.clone(true),flash=new T.Vector2();
  illuminateFixture(near,flash);lod.addLevel(near,0);lod.addLevel(far,200,.12);mesh.add(lod);
  const lights=[0xff1025,0x156dff].map((color,i)=>{const material=new T.MeshBasicMaterial({color,toneMapped:false}),lamp=new T.Mesh(lensGeometry[i],material);lamp.position.fromArray(lenses[i].center);lamp.rotation.y=lenses[i].yaw;far.add(lamp);return lamp;});
  const wake=createSternWake(scene,4.8,1.65);
  return {mesh,lane,id,lights,flash,wake};
 });
 const colors=[0xff1025,0x156dff],spill=colors.map(color=>{const light=new T.PointLight(color,0,14,2);scene.add(light);return light;});
 function reset(){for(const boat of boats){boat.wake.clear();const [start,next]=boat.lane;Object.assign(boat,{x:start.x,z:start.z,yaw:Math.atan2(start.x-next.x,start.z-next.z),roll:0,speed:0,index:1,step:1,buoyancy:null});boat.mesh.position.copy(start);boat.mesh.rotation.set(0,boat.yaw,0);}}
 reset();
 return {boats,roots:boats.map(b=>b.mesh),reset,update(dt,time,player){
  if(!dt)return;let nearest=null,nearestDistance=85;
  for(const b of boats){
   const target=b.lane[b.index],dx=target.x-b.x,dz=target.z-b.z,range=Math.hypot(dx,dz);
   if(range<.35){if(b.index===0||b.index===b.lane.length-1)b.step*=-1;b.index+=b.step;}
   else{
    const desired=Math.atan2(-dx,-dz),turn=Math.atan2(Math.sin(desired-b.yaw),Math.cos(desired-b.yaw));
    b.yaw+=T.MathUtils.clamp(turn,-.65*dt,.65*dt);
    const cruise=Math.min(5.4,Math.sqrt(3*range))*Math.max(0,Math.cos(turn));
    b.speed=T.MathUtils.damp(b.speed,cruise,1.8,dt);
    const travel=Math.min(range,b.speed*dt),x=b.x+travel*dx/range,z=b.z+travel*dz/range;
    const close=Math.hypot(player.x-x,player.z-z);
    if(close>=9||close>Math.hypot(player.x-b.x,player.z-b.z)){b.x=x;b.z=z;}else b.speed=0;
    b.roll=-T.MathUtils.clamp(turn,-.25,.25)*b.speed/5.4;
   }
   updateBuoyancy(b,time,dt,wave);
   const distance=Math.hypot(player.x-b.x,player.z-b.z);b.mesh.visible=distance<2500;
   if(distance<nearestDistance){nearest=b;nearestDistance=distance;}
   b.lights.forEach((lamp,i)=>{const phase=(time*2+i*.5+b.id*.19)%1;const on=phase<.13||(phase>.22&&phase<.35);b.flash.setComponent(i,on?4:0);lamp.material.color.setHex(colors[i]).multiplyScalar(on?3:.12);});
   b.wake.update(distance<285?b:null,time);
  }
  spill.forEach((light,i)=>{if(nearest){nearest.lights[i].getWorldPosition(light.position);light.intensity=(i?nearest.lights[i].material.color.b:nearest.lights[i].material.color.r)>1?35:0;}else light.intensity=0;});
 }};
}
