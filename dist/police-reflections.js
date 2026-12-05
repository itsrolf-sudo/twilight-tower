import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';

// Use the patrol's distant hull and cabin silhouette, not its loaded character-scale mesh.
export function createPoliceReflections(scene, boats, waterClip) {
 const parts=[];
 function part(geometry, color, beacon=0) {
  const g=geometry.toNonIndexed(),count=g.attributes.position.count;
  // Bake water-capture brightness once. Keep the flashing lenses legible.
  color.multiplyScalar(beacon ? .25 : .28);
  const rgb=new Float32Array(count*3);
  const normal=g.attributes.normal;
  for(let i=0;i<count;i++){
   // Sunset shading is baked into the tiny proxy once, avoiding a bright,
   // uniformly unlit hull in the reflected image.
   const shade=beacon?1:.42+.38*Math.max(0,normal.getY(i))+
    .20*Math.max(0,-.371*normal.getX(i)+.051*normal.getY(i)-.927*normal.getZ(i));
   rgb[i*3]=color.r*shade;rgb[i*3+1]=color.g*shade;rgb[i*3+2]=color.b*shade;
  }
  g.setAttribute('color',new T.BufferAttribute(rgb,3));
  g.setAttribute('beacon',new T.BufferAttribute(new Float32Array(count).fill(beacon),1));
  parts.push(g);geometry.dispose();
 }
 const hull=new T.SphereGeometry(1,8,4);hull.scale(1.55,.78,4.9);
 part(hull,new T.Color(0x556773));
 const cabin=new T.BoxGeometry(2.3,1.3,3.9);cabin.translate(0,1,0);
 part(cabin,new T.Color(0x697a85));
 const roof=new T.BoxGeometry(2.45,.12,4.05);roof.translate(0,1.70,0);
 part(roof,new T.Color(0x9babb2));
 for(const [index,lamp] of boats[0].lights.entries()){
  const lens=lamp.geometry.clone();
  lamp.updateMatrix();lens.applyMatrix4(lamp.matrix);
  part(lens,new T.Color(index?0x156dff:0xff1025),index?1:-1);
 }
 const geometry=mergeGeometries(parts);parts.forEach(g=>g.dispose());
 const flashes=new T.InstancedBufferAttribute(new Float32Array(boats.length*2),2);
 geometry.setAttribute('patrolFlash',flashes);
 const material=new T.MeshBasicMaterial({vertexColors:true,clippingPlanes:waterClip});
 material.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float beacon; attribute vec2 patrolFlash;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <color_vertex>',
   '#include <color_vertex>\n if(beacon!=0.) vColor.rgb*=beacon<0.?patrolFlash.x:patrolFlash.y;');
 };
 const mesh=new T.InstancedMesh(geometry,material,boats.length);
 mesh.layers.enable(1);mesh.name='police-water-silhouettes';mesh.frustumCulled=false;mesh.count=0;
 mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(mesh);
 const frustum=new T.Frustum(),projection=new T.Matrix4(),bounds=new T.Sphere(new T.Vector3(),7);
 return {mesh,update(camera){
  frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  let count=0;
  for(const {mesh:boat,lights} of boats){
   if(!boat.visible||boat.position.distanceToSquared(camera.position)>1400**2)continue;
   bounds.center.copy(boat.position);if(!frustum.intersectsSphere(bounds))continue;
   boat.updateWorldMatrix(true,false);mesh.setMatrixAt(count,boat.matrixWorld);
   flashes.setXY(count,lights[0].material.color.r,lights[1].material.color.b);count++;
  }
  mesh.count=count;mesh.visible=count>0;
  if(count){mesh.instanceMatrix.needsUpdate=true;flashes.needsUpdate=true;}
 }};
}
