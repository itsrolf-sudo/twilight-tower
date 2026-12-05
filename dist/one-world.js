import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
export function wtcFacets(){
 const base=[[-30.5,-30.5],[30.5,-30.5],[30.5,30.5],[-30.5,30.5]],roof=[[0,-30.5],[30.5,0],[0,30.5],[-30.5,0]],p=[],uv=[];
 const tri=(a,b,c)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),C=new T.Vector3(...c),normal=B.clone().sub(A).cross(C.clone().sub(A));if(normal.x*(a[0]+b[0]+c[0])+normal.z*(a[2]+b[2]+c[2])<0)[b,c]=[c,b];const tangent=new T.Vector3(-normal.z,0,normal.x).normalize();for(const v of[a,b,c]){p.push(...v);uv.push((v[0]*tangent.x+v[2]*tangent.z)/1.52,v[1]/3.9);}};
 for(let i=0;i<4;i++){const j=(i+1)%4;tri([base[i][0],56,base[i][1]],[base[j][0],56,base[j][1]],[roof[i][0],417,roof[i][1]]);tri([roof[i][0],417,roof[i][1]],[base[j][0],56,base[j][1]],[roof[j][0],417,roof[j][1]]);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
function glassMaterial(){const m=new T.MeshStandardMaterial({color:0x8cabb8,roughness:.27,metalness:.35,envMapIntensity:.85});m.onBeforeCompile=s=>{s.vertexShader='varying vec2 panelUV;varying float towerY;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n panelUV=uv;towerY=position.y;');s.fragmentShader='varying vec2 panelUV;varying float towerY;\n'+s.fragmentShader;s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 cell=fract(panelUV),aa=max(fwidth(panelUV),vec2(.002));vec2 edge=min(cell,1.-cell);float frame=1.-smoothstep(.012,.012+aa.x,edge.x)*smoothstep(.018,.018+aa.y,edge.y);float variation=fract(sin(dot(floor(panelUV),vec2(127.1,311.7)))*43758.5453);float mechanical=step(367.,towerY)*(1.-step(391.,towerY));diffuseColor.rgb*=mix(.91,1.04,variation);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.24,.27),mechanical*.65);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.35,.40,.42),frame*.7);
`);s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=.23+variation*.09+frame*.2;');};m.customProgramCacheKey=()=> 'wtc-faceted-glass-v1';return m;}
export function buildOneWorld(root){root.userData.keepHierarchy=true;const lod=new T.LOD();root.add(lod);const glass=glassMaterial(),steel=new T.MeshStandardMaterial({color:0x56636b,metalness:.8,roughness:.43}),podium=new T.MeshStandardMaterial({color:0x9baab0,metalness:.4,roughness:.36}),beacon=new T.MeshBasicMaterial({color:0xff5c40});
 for(let level=0;level<3;level++){const group=new T.Group();lod.addLevel(group,[0,1200,4000][level],.14);
 const box=(w,h,d,x,y,z,mat=steel)=>{const o=new T.Mesh(new T.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);group.add(o);return o;};
 const rod=(a,b,r,mat=steel)=>{const v=new T.Vector3(...b).sub(new T.Vector3(...a)),o=new T.Mesh(new T.CylinderGeometry(r*.8,r,v.length(),level===2?6:12),mat);o.position.copy(new T.Vector3(...a).addScaledVector(v,.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());group.add(o);};
 group.add(new T.Mesh(wtcFacets(),glass));box(61,60,61,0,26,0,podium);const cap=box(43.13,.8,43.13,0,417,0);cap.rotation.y=Math.PI/4;
 // Facade ribs on the prismatic podium; geometry reserved for the near LOD.
 if(level===0)for(const side of[-1,1])for(let x=-30;x<=30;x+=1.5){box(.09,59,.18,x,26,side*30.6);box(.18,59,.09,side*30.6,26,x);}
 if(level<2){for(const y of[419,423,427]){const ring=new T.Mesh(new T.TorusGeometry(18,.32,6,64),steel);ring.rotation.x=Math.PI/2;ring.position.y=y;group.add(ring);}for(let i=0;i<16;i++){const a=i*Math.PI/8,x=Math.cos(a)*18,z=Math.sin(a)*18;rod([x,418,z],[x,427,z],.18);rod([x,419,z],[0,442,0],.14);}}
 // Close the structural gap between the roof and the segmented mast: this
 // visible support is also captured by the landmark traversal mesh.
 const support=new T.Mesh(new T.CylinderGeometry(1.7,2.1,10,12),steel);support.position.y=422;group.add(support);
 // Segmented mast totals 541.3m, with tapered shaft and antenna collars.
 const levels=[427,449,469,489,509,529,541.3];for(let i=0;i<levels.length-1;i++){const y=levels[i],h=levels[i+1]-y,rad=1.7-i*.23,o=new T.Mesh(new T.CylinderGeometry(Math.max(.12,rad-.25),rad,h,12),steel);o.position.y=y+h/2;group.add(o);if(level<2){const collar=new T.Mesh(new T.CylinderGeometry(rad*1.45,rad*1.45,.85,16),steel);collar.position.y=y;group.add(collar);}}
 if(level===0)for(const side of[-1,1]){rod([side*4,418,0],[side*.8,453,0],.15);rod([0,418,side*4],[0,453,side*.8],.15);}
 box(.35,.5,.35,0,537,0,beacon);
 // Batch each static material; flat normals retain the eight distinct reflection planes.
 const buckets=new Map();for(const mesh of[...group.children]){mesh.updateMatrix();const geo=mesh.geometry.index?mesh.geometry.toNonIndexed():mesh.geometry.clone();geo.applyMatrix4(mesh.matrix);if(!buckets.has(mesh.material))buckets.set(mesh.material,[]);buckets.get(mesh.material).push(geo);group.remove(mesh);mesh.geometry.dispose();}for(const[mat,geos]of buckets){const mesh=new T.Mesh(mergeGeometries(geos,false),mat);mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);geos.forEach(g=>g.dispose());}
 }
}
