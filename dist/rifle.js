import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
// Original game prop. Dimensions are in game meters; all fittings are visual only.
export function buildRifle(detachableMagazine=false){
 const group=new T.Group(),magazine=new T.Group(),bodyParts=new Map(),magazineParts=new Map();
 let buckets=bodyParts;
 const metal=new T.MeshStandardMaterial({color:0x41464b,metalness:.78,roughness:.37});
 const edge=new T.MeshStandardMaterial({color:0x74777b,metalness:.8,roughness:.3});
 const polymer=new T.MeshStandardMaterial({color:0x292e2c,metalness:.05,roughness:.86});
 const recess=new T.MeshStandardMaterial({color:0x101416,roughness:.67});
 const lens=new T.MeshStandardMaterial({color:0x315b60,metalness:.4,roughness:.12,emissive:0x092d31,emissiveIntensity:.4});
 for(const material of[metal,edge,polymer]){material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 rifleSurface;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n rifleSurface=position;');
  shader.fragmentShader='varying vec3 rifleSurface;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float grain=fract(sin(dot(floor(rifleSurface*1700.),vec3(12.9898,78.233,37.719)))*43758.5453);
   float brush=.5+.5*sin(rifleSurface.z*2100.+sin(rifleSurface.x*220.)*.3);
   diffuseColor.rgb*=.93+.07*grain;
  `);shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+(grain-.5)*.09+(brush-.5)*.035,.16,.95);');
 };material.customProgramCacheKey=()=> 'rifle-microfinish-v1';}
 function add(geometry,material,x,y,z,rotation){const mesh=new T.Mesh(geometry,material);mesh.position.set(x,y,z);if(rotation)mesh.rotation.set(...rotation);mesh.updateMatrix();geometry.applyMatrix4(mesh.matrix);if(!buckets.has(material))buckets.set(material,[]);buckets.get(material).push(geometry);}
 function bevel(w,h,d,x,y,z,mat=metal){const r=Math.min(w,h)*.12,s=new T.Shape();s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);const g=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.002,bevelThickness:.002,bevelSegments:1,curveSegments:3});g.translate(0,0,-d/2);add(g,mat,x,y,z);}
 const tube=(r,len,x,y,z,mat=metal)=>add(new T.CylinderGeometry(r,r,len,16),mat,x,y,z,[Math.PI/2,0,0]);
 bevel(.087,.11,.29,0,0,-.04);bevel(.077,.075,.28,0,.012,-.32);tube(.014,.2,0,.015,-.51);tube(.023,.055,0,.015,-.61);tube(.015,.002,0,.015,-.639,recess);
 bevel(.073,.08,.11,0,-.065,.025);bevel(.065,.15,.073,0,-.16,.052,polymer);if(detachableMagazine)buckets=magazineParts;bevel(.076,.20,.10,0,-.16,-.105,polymer);
 buckets=bodyParts;
 tube(.021,.14,0,.01,.15);bevel(.067,.105,.16,0,.005,.25,polymer);bevel(.078,.13,.021,0,-.005,.34,polymer);bevel(.071,.027,.15,0,.067,.235,polymer);
 // Rail, ventilation slots, panel seams and fasteners.
 bevel(.044,.015,.47,0,.065,-.14,edge);
 for(let z=-.36;z<.08;z+=.022)bevel(.054,.012,.009,0,.077,z,metal);
 for(const side of[-1,1]){
  for(let z=-.40;z<-.20;z+=.035)bevel(.004,.022,.023,side*.041,.009,z,recess);
  bevel(.004,.032,.075,side*.046,0,-.035,recess);
  for(const z of[-.13,.05])add(new T.CylinderGeometry(.006,.006,.004,8),edge,side*.046,-.025,z,[0,0,Math.PI/2]);
  for(let y=-.22;y<-.1;y+=.018)bevel(.003,.003,.058,side*.034,y,.05,recess);
  if(detachableMagazine)buckets=magazineParts;
  for(let y=-.23;y<-.1;y+=.028)bevel(.003,.004,.08,side*.04,y,-.105,recess);
  buckets=bodyParts;
 }
 buckets=bodyParts;
 // Etched receiver markings and metal edges are geometry, so they survive close views.
 for(const side of[-1,1]){for(let i=0;i<5;i++)bevel(.0015,.006,.003,side*.046,.027,-.065+i*.006,edge);bevel(.0015,.018,.025,side*.046,-.016,.018,polymer);}
 // Trigger guard silhouette and compact enclosed optic.
 add(new T.TorusGeometry(.031,.004,6,16,Math.PI*1.7),metal,0,-.098,.008,[0,Math.PI/2,0]);
 bevel(.052,.021,.065,0,.094,-.05,metal);tube(.028,.065,0,.13,-.05,polymer);tube(.022,.002,0,.13,-.084,lens);tube(.022,.002,0,.13,-.016,lens);
 magazine.name='reload-magazine';if(detachableMagazine)group.add(magazine);
 for(const [partsByMaterial,parent] of [[bodyParts,group],[magazineParts,magazine]])for(const [mat,geometries]of partsByMaterial){const parts=geometries.map(g=>g.index?g.toNonIndexed():g);const merged=mergeGeometries(parts,false);const mesh=new T.Mesh(merged,mat);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);parts.forEach(g=>g.dispose());}
 return group;
}
