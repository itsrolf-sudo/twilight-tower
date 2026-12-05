import * as T from './vendor/three.module.js';
import {createWakeMaterial} from './ocean-foam.js';
import {waterSurfaceEffects} from './water-surface-effects.js';

// Deposit foam in world space so old foam follows the route through a turn
// and continues dissipating after the craft stops.
export function createSternWake(scene, stern, beam) {
 scene=waterSurfaceEffects(scene);
 const interval=.28, lifetime=12, rows=Math.ceil(lifetime/interval)+2;
 const geometry=new T.PlaneGeometry(1,1,2,4).rotateX(-Math.PI/2);
 const age=new T.InstancedBufferAttribute(new Float32Array(rows*2),1).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('wakeAge',age);
 const mesh=new T.InstancedMesh(geometry,createWakeMaterial(),rows*2);
 mesh.count=0;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const history=Array.from({length:rows},()=>({born:-Infinity}));
 const dummy=new T.Object3D();let next=0,last=-Infinity,lastX=0,lastZ=0;
 function clear(){for(const row of history)row.born=-Infinity;next=0;last=-Infinity;mesh.count=0;}
 return {clear,update(craft,time,oceanTime=time){
  if(time<last)clear();
  if(craft && craft.mesh.visible && Math.abs(craft.speed)>.35 && time-last>=interval){
   const x=craft.x,z=craft.z,speed=Math.abs(craft.speed);
   const distance=Math.hypot(x-lastX,z-lastZ);
   if(distance>.16 || last===-Infinity){
    if(distance>speed*(time-last)*2+8)clear();
    const yaw=craft.yaw+(craft.speed<0?Math.PI:0);
    Object.assign(history[next],{born:time,x,z,yaw,speed});
    next=(next+1)%rows;last=time;lastX=x;lastZ=z;
   }
  }
  if(time-last>=lifetime){mesh.count=0;mesh.visible=false;return;}
  let count=0;
  for(const row of history){
   const elapsed=time-row.born;
   if(elapsed<0 || elapsed>=lifetime)continue;
   const sx=Math.sin(row.yaw),cz=Math.cos(row.yaw);
   for(let side=-1;side<=1;side+=2){
    const spread=side*(beam*.68+elapsed*Math.min(.68,row.speed*.11));
    dummy.position.set(row.x+sx*stern+cz*spread,0,row.z+cz*stern-sx*spread);
    dummy.rotation.y=row.yaw+side*.12;
    dummy.scale.set(beam+.28*elapsed,1,Math.max(2.5,row.speed*interval*1.9)+elapsed*.39);
    dummy.updateMatrix();mesh.setMatrixAt(count,dummy.matrix);age.setX(count++,elapsed/lifetime);
   }
  }
  mesh.count=count;mesh.visible=count>0;mesh.material.uniforms.clock.value=oceanTime;
  if(count){mesh.instanceMatrix.needsUpdate=true;age.needsUpdate=true;}
 }};
}
