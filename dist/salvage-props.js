import {buildCargoBin} from './water-cargo.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import * as T from './vendor/three.module.js';
export function buildWaterSalvage(){const root=new T.Group();
 const rubber=new T.MeshStandardMaterial({color:0x202828,roughness:.88}),steel=new T.MeshStandardMaterial({color:0x929a98,metalness:.8,roughness:.4}),orange=new T.MeshStandardMaterial({color:0xc66b27,roughness:.65,metalness:.25}),white=new T.MeshStandardMaterial({color:0xd8d4bb,roughness:.7}),plastic=new T.MeshPhysicalMaterial({color:0x79a7aa,roughness:.25,metalness:0,clearcoat:.65,transparent:true,opacity:.85,depthWrite:false}),cap=new T.MeshStandardMaterial({color:0x3c6571,roughness:.6}),water=new T.MeshStandardMaterial({color:0x416d76,roughness:.2}),beacon=new T.MeshStandardMaterial({color:0xffbb6c,emissive:0xff8c32,emissiveIntensity:1.4});
 const cyl=(rt,rb,h,x,y,z,mat,n=24)=>{const o=new T.Mesh(new T.CylinderGeometry(rt,rb,h,n),mat);o.position.set(x,y,z);root.add(o);return o;};
 const box=(w,h,d,x,y,z,mat)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);root.add(o);};
 const torus=(r,t,x,y,z,mat,horizontal=true)=>{const o=new T.Mesh(new T.TorusGeometry(r,t,8,32),mat);if(horizontal)o.rotation.x=Math.PI/2;o.position.set(x,y,z);root.add(o);};
 root.add(buildCargoBin());
 // Attached marker buoy, with ballast, rub rail, reflective band, cage and mooring eye.
 const bx=2.2;cyl(.38,.25,.7,bx,-.75,0,rubber);cyl(.55,.65,.65,bx,-.25,0,orange);torus(.61,.07,bx,-.25,0,rubber);cyl(.33,.53,.65,bx,.4,0,orange);cyl(.32,.36,.22,bx,.73,0,white);cyl(.09,.12,.8,bx,1.17,0,steel);cyl(.17,.17,.22,bx,1.63,0,beacon);cyl(.24,.24,.08,bx,1.79,0,steel);for(let i=0;i<4;i++){const a=i*Math.PI/2;cyl(.018,.018,.38,bx+Math.cos(a)*.2,1.6,Math.sin(a)*.2,steel,6);}torus(.12,.025,bx,.8,.4,steel,false);
 const rope=new T.Mesh(new T.CylinderGeometry(.025,.025,1,8),rubber);rope.rotation.z=Math.PI/2;rope.position.set(1.65,-.2,0);root.add(rope);
 const buckets=new Map();for(const mesh of [...root.children]){if(!mesh.isMesh||mesh.material===plastic)continue;mesh.updateMatrix();const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();geo.applyMatrix4(mesh.matrix);if(!buckets.has(mesh.material))buckets.set(mesh.material,[]);buckets.get(mesh.material).push(geo);root.remove(mesh);mesh.geometry.dispose();}for(const[mat,geos]of buckets){root.add(new T.Mesh(mergeGeometries(geos,false),mat));geos.forEach(g=>g.dispose());}
 root.traverse(o=>{if(o.isMesh){o.castShadow=!o.material.transparent;o.receiveShadow=true;}});return root;}
