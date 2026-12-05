import {installLibertyAsset,streamLibertyDetail} from './liberty-asset.js';
import * as T from './vendor/three.module.js';
import {LIBERTY_OCEAN_YAW,sculptedHead,sculptedRobe,copperTextures,tabletInscription,drapedSleeve} from './liberty-sculpture.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
export const LIBERTY_SITE={lon:-74.0205,lat:40.6978,h:33};
export function buildSubmergedLiberty(root,capture){
 if(installLibertyAsset(root,capture))return root;
 root.userData.keepHierarchy=true;root.name='submerged-statue-of-liberty';
 const copper=new T.MeshStandardMaterial({color:0x8cafa0,roughness:.89,metalness:.08,envMapIntensity:.42});
 copper.onBeforeCompile=s=>{s.vertexShader='varying vec3 patinaPoint;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n patinaPoint=position;');s.fragmentShader='varying vec3 patinaPoint;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float mottling=sin(patinaPoint.x*2.3+sin(patinaPoint.z*3.1))*sin(patinaPoint.y*1.7+patinaPoint.z*.7);
 float streak=pow(.5+.5*sin(patinaPoint.x*17.+patinaPoint.z*13.+sin(patinaPoint.y*.4)),8.);
 float wet=1.-smoothstep(-.3,1.6,patinaPoint.y);
 diffuseColor.rgb=mix(diffuseColor.rgb*vec3(.78,.91,.87),diffuseColor.rgb*vec3(1.06,1.04,.97),mottling*.5+.5)*(1.-streak*.13);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.38,.52,.44),wet*.65);
 `);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+mottling*.035-wet*.22,.48,.96);');};copper.customProgramCacheKey=()=> 'liberty-patina-v2';
 const gold=new T.MeshStandardMaterial({color:0xb99a52,roughness:.48,metalness:.66}),dark=copper.clone();dark.color.set(0x365c4f);
 // Shared baked micro-relief and roughness, mipmapped for oblique/distant views.
 const maps=copperTextures();for(const material of[copper,dark]){material.normalMap=maps.normal;material.roughnessMap=maps.roughness;material.normalScale.set(.26,.26);}
 dark.onBeforeCompile=copper.onBeforeCompile;dark.customProgramCacheKey=copper.customProgramCacheKey;
 const lod=new T.LOD();lod.rotation.y=LIBERTY_OCEAN_YAW;root.add(lod);
 for(let level=0;level<3;level++){
 const group=new T.Group(),buckets=new Map(),segments=[32,20,12][level],detail=level===0;
 const add=(geo,mat=copper,p=[0,0,0],scale=[1,1,1],rotation=[0,0,0])=>{const mesh=new T.Mesh(geo,mat);mesh.position.set(...p);mesh.scale.set(...scale);mesh.rotation.set(...rotation);mesh.updateMatrix();geo.applyMatrix4(mesh.matrix);const non=geo.index?geo.toNonIndexed():geo;if(!buckets.has(mat))buckets.set(mat,[]);buckets.get(mat).push(non);if(non!==geo)geo.dispose();};
 const ball=(p,scale,mat=copper)=>add(new T.SphereGeometry(1,segments,Math.max(8,segments/2)),mat,p,scale);
 const box=(p,scale,mat=copper,rotation=[0,0,0])=>add(new T.BoxGeometry(1,1,1),mat,p,scale,rotation);
 const rod=(a,b,r,mat=copper,tip=r*.72)=>{const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start),geo=new T.CylinderGeometry(tip,r,v.length(),level===2?8:12);geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));geo.translate(...start.add(end).multiplyScalar(.5).toArray());add(geo,mat);};
 const curve=(points,r,mat=copper)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),Math.max(4,Math.min(detail?20:10,points.length*(detail?3:2))),r,level===2?4:6,false),mat);
 const ring=(p,r,t,rotation=[Math.PI/2,0,0],mat=copper)=>add(new T.TorusGeometry(r,t,6,segments),mat,p,[1,1,1],rotation);
 // Full lower body is retained below the sea; no pedestal or island geometry.
 add(sculptedRobe(level));
 // Drapery has a continuous folded surface, avoiding floating rope-like chest folds.
 rod([0,13,0],[0,16,0],1.18);add(new T.CylinderGeometry(1.5,1.5,.10,segments),copper,[0,15.5,0],[1,1,.68]);add(sculptedHead(level));
 for(const side of[-1,1]){
  ball([side*1.67,18.05,.08],[.23,.55,.30]);
  if(level<2){
   curve([[side*.32,18.57,1.72],[side*.65,18.66,1.79],[side*.99,18.55,1.65]],.055);
   curve([[side*.32,18.56,1.70],[side*.65,18.49,1.74],[side*.99,18.55,1.65]],.045);
   curve([[side*.47,18.56,1.70],[side*.7,18.56,1.75],[side*.89,18.55,1.69]],.026,dark);
  }
 }
 // Hair sweeps and the seven-rayed crown.
 for(const side of[-1,1])for(let i=0;i<(detail?10:5);i++){
  const t=i/(detail?9:4);curve([[side*(.1+t*1.2),20.45,.55],[side*(.7+t*.8),20.02,1.3],[side*1.73,19.2-t*.8,.76],[side*1.65,17.8-t*.6,-.4]],.10);
 }
 ball([0,18.6,-1.45],[1.55,1.6,.65]);
 for(let i=0;i<(detail?8:4);i++){const t=i/(detail?7:3);curve([[-1.45,19.8-t*.3,-.7],[-.7,20.35-t*.7,-1.4],[.7,19.7-t*1.6,-1.95],[1.4,18.6-t*.9,-1.2]],.11);}
 // Curved diadem and 25 arched crown openings, all merged into three material batches.
 const crownPoint=(angle,y,r=2.03)=>[Math.sin(angle)*r,y+.8*Math.cos(angle),Math.cos(angle)*r*.84];
 for(const y of[20.15,21.05]){const pts=[];for(let i=0;i<=32;i++)pts.push(crownPoint(-Math.PI*.72+i*Math.PI*1.44/32,y));curve(pts,y===20.15?.16:.12);}
 for(let i=0;i<25;i++){
  const angle=-Math.PI*.7+i*Math.PI*1.4/24,pts=[crownPoint(angle-.052,20.2),crownPoint(angle-.052,20.7),crownPoint(angle-.035,20.88),crownPoint(angle,20.94),crownPoint(angle+.035,20.88),crownPoint(angle+.052,20.7),crownPoint(angle+.052,20.2)];
  curve(pts,level===2?.045:.055);
  rod(crownPoint(angle,20.28,2),crownPoint(angle,20.73,2),.065,dark,.065);
 }
 for(let i=0;i<7;i++){
  const angle=-Math.PI*.48+i*Math.PI*.96/6,start=new T.Vector3(Math.sin(angle)*1.9,20.8+Math.cos(angle)*1.05,-.25),end=new T.Vector3(Math.sin(angle)*5.4,20.8+Math.cos(angle)*5.6,-.43),v=end.clone().sub(start);
  const ray=new T.CylinderGeometry(.012,.29,v.length(),4);ray.scale(1,1,.45);ray.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));ray.translate(...start.add(end).multiplyScalar(.5).toArray());add(ray);
 }
 // Raised right arm, bent left elbow, tablet and individually modeled fingers.
 add(drapedSleeve([-5.1,12.8,0],[-7.4,17.0,0],1.85,level));add(drapedSleeve([-7.4,17,0],[-9.3,25.3,.3],1.2,level,false));ball([-9.3,25.5,.3],[1.15,1.5,1.0]);
 for(let i=0;i<5;i++)curve([[-6.8,14+i*.42,1],[-7.9,14.9+i*.40,.6],[-7.6,15.4+i*.4,-.9]],.15);
 add(drapedSleeve([5.2,12.7,0],[7.0,4.8,.8],2.0,level));add(drapedSleeve([7,4.8,.8],[6.0,6.8,3.5],1.35,level));
 const tabletShape=new T.Shape();tabletShape.moveTo(-2.07,-3.595);tabletShape.lineTo(2.07,-3.595);tabletShape.lineTo(2.07,3.35);tabletShape.lineTo(1.8,3.595);tabletShape.lineTo(-1.8,3.595);tabletShape.lineTo(-2.07,3.35);tabletShape.closePath();
 const tablet=new T.ExtrudeGeometry(tabletShape,{depth:.61,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.045,bevelThickness:.04});tablet.translate(0,0,-.305);add(tablet,copper,[5.9,6.7,3.5],[1,1,1],[0,0,-.23]);
 if(level<2)tabletInscription(points=>curve(points.map(([x,y,z])=>[5.9+x*Math.cos(-.23)-y*Math.sin(-.23),6.7+x*Math.sin(-.23)+y*Math.cos(-.23),3.5+z]),.018,dark));
 for(let i=0;i<4;i++){curve([[7.8,5.2+i*.42,3.5],[7.6,5.4+i*.42,4.0],[7.0,5.6+i*.42,4.0]],.19);curve([[-10.1,25.0+i*.35,1],[-9.3,25.2+i*.35,1.3],[-8.6,25.1+i*.35,.9]],.18);}
 rod([-9.3,24,.3],[-9.3,28,.3],.55);add(new T.CylinderGeometry(1.8,.65,1.5,segments),copper,[-9.3,28,.3]);ring([-9.3,28.8,.3],1.85,.16);ring([-9.3,29.45,.3],1.85,.10);
 for(let i=0;i<(detail?20:10);i++){const angle=i*Math.PI*2/(detail?20:10);rod([-9.3+Math.cos(angle)*1.8,28.8,.3+Math.sin(angle)*1.8],[-9.3+Math.cos(angle)*1.8,29.45,.3+Math.sin(angle)*1.8],.05);}
 // Sculpted gold flame: broad overlapping lobes taper to asymmetric tips.
 for(let i=0;i<3;i++){
  const points=[new T.Vector2(.35,0),new T.Vector2(.65,.35),new T.Vector2(.68,.8),new T.Vector2(.45,1.25),new T.Vector2(.24,1.7),new T.Vector2(.015,2.25)];
  const flame=new T.LatheGeometry(points,segments),p=flame.attributes.position;
  for(let j=0;j<p.count;j++){const y=p.getY(j);p.setXYZ(j,p.getX(j)+.16*Math.sin(y*2+i)+y*y*.07,y,p.getZ(j)*.72);}
  flame.computeVertexNormals();add(flame,gold,[-9.85+i*.52,29.15,.3],[1,i===1?1:.8,1]);
 }
 if(level<2){
  // Fluted torch handle, radial bowl supports and ornamental railing scrollwork.
  for(let i=0;i<16;i++){const a=i*Math.PI*2/16;rod([-9.3+Math.cos(a)*.57,24.1,.3+Math.sin(a)*.57],[-9.3+Math.cos(a)*.57,27.3,.3+Math.sin(a)*.57],.035);}
  for(const y of[24.1,24.4,26.7,27.1])ring([-9.3,y,.3],.60,.07);
  for(let i=0;i<12;i++){const a=i*Math.PI*2/12;curve([[-9.3+Math.cos(a)*.7,27.4,.3+Math.sin(a)*.7],[-9.3+Math.cos(a)*1.3,27.9,.3+Math.sin(a)*1.3],[-9.3+Math.cos(a)*1.75,28.3,.3+Math.sin(a)*1.75]],.055);const pts=[];for(let j=0;j<=12;j++){const t=j/12*Math.PI*2;pts.push([-9.3+Math.cos(a)*1.84+Math.sin(a)*Math.cos(t)*.14,29.1+Math.sin(t)*.18,.3+Math.sin(a)*1.84-Math.cos(a)*Math.cos(t)*.14]);}curve(pts,.035);}
 }
 for(const[mat,geos]of buckets){const geo=mergeGeometries(geos,false);const mesh=new T.Mesh(geo,mat);mesh.castShadow=level===0;mesh.receiveShadow=true;group.add(mesh);geos.forEach(g=>g.dispose());}
 lod.addLevel(group,[0,450,1400][level],.16);
 if(level===0&&capture){root.updateWorldMatrix(true,true);capture();}
 }
 root.userData.libertyLOD=lod;return root;
}

let shoreline=null;
export function addLibertyWaterline(root){
 const geometry=new T.RingGeometry(5.65,6.4,64);geometry.rotateX(-Math.PI/2);geometry.scale(1,1,.68);geometry.rotateY(LIBERTY_OCEAN_YAW);
 const mat=new T.MeshBasicMaterial({color:0x9fbcb6,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide});
 mat.onBeforeCompile=s=>{s.uniforms.foamTime={value:0};mat.userData.shader=s;s.vertexShader='varying vec3 foamPoint;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n foamPoint=position;');s.fragmentShader='uniform float foamTime;varying vec3 foamPoint;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float patches=sin(foamPoint.x*3.+foamTime*.7)*sin(foamPoint.z*4.-foamTime*.5);diffuseColor.a*=smoothstep(-.1,.7,patches);');};
 const foam=new T.Mesh(geometry,mat);foam.name='liberty-waterline';root.add(foam);shoreline={root,foam,base:geometry.attributes.position.array.slice()};
}
export function updateLibertyWater(time,wave,viewer=null){if(!shoreline)return;if(viewer){streamLibertyDetail(viewer);shoreline.foam.visible=Math.hypot(viewer.x-shoreline.root.position.x,viewer.z-shoreline.root.position.z)<600;if(!shoreline.foam.visible)return;}const{root,foam,base}=shoreline,a=foam.geometry.attributes.position;for(let i=0;i<a.count;i++)a.setY(i,wave(root.position.x+base[i*3],root.position.z+base[i*3+2],time)+.035);a.needsUpdate=true;if(foam.material.userData.shader)foam.material.userData.shader.uniforms.foamTime.value=time;}
