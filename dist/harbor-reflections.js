import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {hullSections} from './jetski-reflection-hull.js';

function skiHull(){
 const positions=[],colors=[],indices=[],tint=new T.Color(),sides=hullSections[0].length/4;
 hullSections.forEach((row,ring)=>{
  for(let j=0;j<sides;j++){
   const k=j*4,i=ring*sides+j,next=ring*sides+(j+1)%sides;
   positions.push(row[k]/1000,row[k+1]/1000,row[k+2]/1000);
   tint.setHex(row[k+3]).multiplyScalar(.36).toArray(colors,colors.length);
   if(ring<hullSections.length-1)indices.push(i,next,i+sides,next,next+sides,i+sides);
   if((ring===0||ring===hullSections.length-1)&&j>0&&j<sides-1)indices.push(ring*sides,i,i+1);
  }
 });
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);return g;
}

export function bakeHarborReflection(root,meshes,preserveLenses=false){
 root.updateWorldMatrix(true,true);
 const inverse=root.matrixWorld.clone().invert(),matrix=new T.Matrix4(),parts=[];
 for(const m of meshes){
  if(!m.isMesh)continue;
  const g=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();
  g.applyMatrix4(matrix.multiplyMatrices(inverse,m.matrixWorld));
  const tint=m.material.color.clone().multiplyScalar(preserveLenses&&m.material.isMeshBasicMaterial?1.25:.36);
  if(m.material.emissive)tint.add(m.material.emissive.clone().multiplyScalar(.16*Math.min(2,m.material.emissiveIntensity)));
  const authored=m.material.vertexColors?g.attributes.color:null;
  for(const key of Object.keys(g.attributes))if(key!=='position')g.deleteAttribute(key);
  const colors=new Float32Array(g.attributes.position.count*3);
  for(let i=0;i<colors.length;i+=3){
   tint.toArray(colors,i);
   if(authored){colors[i]*=authored.getX(i/3);colors[i+1]*=authored.getY(i/3);colors[i+2]*=authored.getZ(i/3);}
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g);
 }
 const geometry=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());return geometry;
}

export function createHarborReflections(scene,clip,vehicles,tender,pier){
 const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,clippingPlanes:clip});
 const entries=[],shared=skiHull();
 function add(source,geometry,name){
  const mesh=new T.Mesh(geometry,material);mesh.name=name;mesh.layers.enable(1);mesh.matrixAutoUpdate=false;scene.add(mesh);
  entries.push({source,mesh});
 }
 for(const v of vehicles)add(v.mesh,v.jetski?shared:bakeHarborReflection(v.mesh,v.mesh.children),'harbor craft reflection');
 add(tender,bakeHarborReflection(tender,tender.children.filter(o=>o.isMesh)),'Liberty tender reflection');
 add(pier,bakeHarborReflection(pier,pier.children),'Liberty pickup dock reflection');
 const position=new T.Vector3();
 return {update(view){
  for(const {source,mesh} of entries){
   source.updateWorldMatrix(true,false);position.setFromMatrixPosition(source.matrixWorld);
   mesh.visible=source.visible&&view.position.distanceToSquared(position)<1400**2;
   if(mesh.visible){mesh.matrix.copy(source.matrixWorld);mesh.matrixWorldNeedsUpdate=true;}
  }
 }};
}
