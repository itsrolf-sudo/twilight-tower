import {buildCampTent,tentCanvas} from './camp-tent.js';
import * as T from './vendor/three.module.js';import {barrelPaint} from './barrel-paint.js';import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
export function campModels(level=0){
 const metal=new T.MeshStandardMaterial({color:0xa4aaa6,roughness:.48,metalness:.65,side:T.DoubleSide}),dark=new T.MeshStandardMaterial({color:0x272822,roughness:.97}),fabric=new T.MeshStandardMaterial({color:0xc2b898,roughness:.94,side:T.DoubleSide});
 for(const [material,cloth]of[[metal,false],[fabric,true]]){material.onBeforeCompile=s=>{s.uniforms.campTime={value:0};material.userData.shader=s;s.vertexShader='attribute vec3 campState;varying vec3 campPoint;varying vec3 campWear;uniform float campTime;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 campPoint=position;campWear=campState;
 ${cloth?'float flex=pow(clamp(position.y+.8,0.,1.),2.);transformed.x+=sin(campTime*1.7+position.z*3.+campState.x*12.)*(.014+campState.y*.09)*flex;transformed.z+=sin(campTime*2.1+position.x*4.)*.009*flex;':''}`);
 s.fragmentShader='varying vec3 campPoint;varying vec3 campWear;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float scratch=sin(campPoint.x*167.+sin(campPoint.z*83.)*3.)*sin(campPoint.y*241.);float campPatina=.5+.5*sin(campPoint.x*13.+campWear.x*31.)*sin(campPoint.z*19.+campPoint.y*9.);
 ${cloth?'diffuseColor.rgb*=mix(vec3(.62,.69,.49),vec3(.88,.64,.40),campWear.x);float weaveFade=1.-smoothstep(.004,.025,length(fwidth(campPoint)));float folds=sin(campPoint.x*24.+campPoint.z*8.)*sin(campPoint.y*16.+campPoint.z*11.);diffuseColor.rgb*=.94+.025*scratch*weaveFade+.045*folds;':'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.20,.105,.045),smoothstep(.78,.97,campPatina)*.5);diffuseColor.rgb*=.92+.06*scratch;'}
 diffuseColor.rgb*=.90+.10*smoothstep(-.5,.6,campPoint.y);
 `);};material.customProgramCacheKey=()=>cloth?'camp-fabric-v3':'camp-galvanized-v3';}
 const barrel=new T.MeshStandardMaterial({map:barrelPaint(),color:0xffffff,roughness:.74,metalness:.32,side:T.DoubleSide});
 const fly=tentCanvas();
 const output={};
 for(const kind of['can','tent','chair']){const parts=new Map(),add=(geometry,mat,p=[0,0,0],rot=[0,0,0],scale=[1,1,1])=>{const mesh=new T.Mesh(geometry);mesh.position.set(...p);mesh.rotation.set(...rot);mesh.scale.set(...scale);mesh.updateMatrix();geometry.applyMatrix4(mesh.matrix);const g=geometry.index?geometry.toNonIndexed():geometry;if(!parts.has(mat))parts.set(mat,[]);parts.get(mat).push(g);};
 const box=(w,h,d,p,mat=metal,rot=[0,0,0])=>add(new T.BoxGeometry(w,h,d),mat,p,rot),rod=(a,b,r=.018,mat=metal)=>{const start=new T.Vector3(...a),end=new T.Vector3(...b),v=end.clone().sub(start),g=new T.CylinderGeometry(r,r,v.length(),6);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));g.translate(...start.add(end).multiplyScalar(.5).toArray());add(g,mat);},curve=(points,r=.017,mat=metal)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p))),level?8:16,r,level?4:6,false),mat);
 if(kind==='can'){
  // One continuous open drum: rolled beads replace the old fluted basket/handles.
  // Keep the original contact height and footprint for existing physics and fire.
  const profile=[[-.45,.308],[-.435,.326],[-.415,.319],[-.39,.313],[-.23,.316],[-.205,.332],[-.18,.317],[.09,.317],[.115,.335],[.14,.318],[.40,.320],[.435,.329],[.46,.332],[.46,.313],[.425,.307],[.34,.306]];
  const g=new T.LatheGeometry(profile.map(([y,r])=>new T.Vector2(r,y)),level?20:40),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),y=p.getY(i),a=Math.atan2(z,x),dent=1-.009*Math.sin(a*7+y*3)-.006*Math.cos(a*11-y*4);p.setXYZ(i,x*dent,y,z*dent);}
  // Cylindrical UVs keep weathering continuous across the rolled reinforcing beads.
  for(let i=0;i<p.count;i++)g.attributes.uv.setY(i,(p.getY(i)+.45)/.91);
  g.computeVertexNormals();add(g,barrel);
  add(new T.CylinderGeometry(.308,.308,.025,level?16:24),dark,[0,-.435,0]);
  add(new T.CylinderGeometry(.275,.275,.04,20),dark,[0,.22,0]);
  // Short charred logs stay completely inside the .306m inner wall.
  for(let i=0;i<3;i++)add(new T.CylinderGeometry(.035,.045,.34,5),dark,[Math.sin(i*2)*.035,.27+i*.035,Math.cos(i*3)*.035],[Math.PI/2,0,i*1.9]);
 }else if(kind==='chair'){
  for(const x of[-.36,.36]){rod([x,-.46,-.36],[x,.03,.32],.022);rod([x,-.46,.36],[x,.05,-.33],.022);rod([x,-.1,-.29],[x,.47,-.34],.021);rod([x,.10,-.3],[x,.10,.3],.025);add(new T.SphereGeometry(.04,8,5),metal,[x,-.08,0]);box(.10,.018,.60,[x,.12,0],fabric);}
  rod([-.36,-.34,-.3],[.36,-.34,-.3]);rod([-.36,-.34,.3],[.36,-.34,.3]);
  if(!level)for(const x of[-.36,.36]){add(new T.CylinderGeometry(.045,.045,.025,8),metal,[x,-.08,0],[0,0,Math.PI/2]);box(.08,.02,.15,[x,.14,-.16],dark);}
  const seat=new T.PlaneGeometry(.69,.65,level?2:8,level?2:8),p=seat.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getY(i);p.setXYZ(i,x,-.02-.07*(1-(x/.35)**2)*(1-(z/.33)**2),z);}seat.computeVertexNormals();add(seat,fabric);
  add(new T.PlaneGeometry(.67,.49,level?2:8,level?2:6),fabric,[0,.23,-.32],[-.09,0,0]);rod([-.34,.47,-.34],[.34,.47,-.34],.012,dark);
  if(!level){for(const x of[-.36,.36])for(const z of[-.36,.36])box(.065,.035,.08,[x,-.455,z],dark);for(const x of[-.32,.32])rod([x,-.03,.29],[x,-.03,-.29],.009,dark);
  add(new T.TorusGeometry(.05,.009,5,12),dark,[.36,.13,.14],[Math.PI/2,0,0]);}
 }else{
  buildCampTent(level,{add,box,rod,curve,fly,dark,metal});
 }

 output[kind]=[...parts].map(([material,geometries])=>{const geometry=mergeGeometries(geometries,false);geometries.forEach(g=>g.dispose());return {material,geometry};});
 }
 return {models:output,materials:{metal,dark,fabric,barrel,fly}};
}
