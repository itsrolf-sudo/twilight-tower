import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
// Actual leaf silhouettes avoid transparent billboard overdraw and alpha sorting.
export function createLesIvy(sites,origin){
 const leaves=[],vines=[];let seed=9017;const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
 const outline=new T.Shape();[[-.02,-.15],[-.11,-.05],[-.14,.04],[-.055,.02],[-.04,.12],[0,.18],[.05,.10],[.055,.02],[.14,.04],[.10,-.07],[.02,-.15]].forEach(([x,y],i)=>i?outline.lineTo(x,y):outline.moveTo(x,y));outline.closePath();
 const template=new T.ShapeGeometry(outline);
 const lp=template.attributes.position;for(let i=0;i<lp.count;i++){const x=lp.getX(i),y=lp.getY(i);lp.setZ(i,.018*(1-Math.min(1,Math.abs(x)/.14))*Math.sin((y+.15)*9));}template.computeVertexNormals();
 const dummy=new T.Object3D(),colors=[0x617236,0x718347,0x485e2e,0x899447,0x465c34];
 for(const {b,e} of sites){
  const ux=e.dx/e.length,uz=e.dz/e.length,top=b.h-4,span=Math.min(e.length-1,b.referenceLes?32:18);
  const strands=b.referenceLes?12:8;
  for(let strand=0;strand<strands;strand++){
   const u=(strand/(strands-1)-.5)*span,drop=2+random()*Math.min(11,top-6),phase=random()*6.28;
   const points=[];
   for(let k=0;k<=16;k++){
    const t=k/16,s=u+Math.sin(t*9+phase)*(.15+t*.28),out=.34+Math.sin(t*6+phase)*.10;
    points.push(new T.Vector3((e.a[0]+e.c[0])/2-origin.x+ux*s+e.nx*out,top+.12-t*drop,(e.a[1]+e.c[1])/2-origin.z+uz*s+e.nz*out));
   }
   vines.push(new T.TubeGeometry(new T.CatmullRomCurve3(points),16,.018,4,false));
   for(let k=0;k<(b.referenceLes?74:44);k++){
    const t=random(),p=points[Math.min(15,Math.floor(t*16))].clone().lerp(points[Math.min(16,Math.floor(t*16)+1)],t*16%1);
    const spread=(1-t)*(b.referenceLes?1.35:.55)+.22;p.x+=ux*(random()-.5)*spread;p.z+=uz*(random()-.5)*spread;p.y+=(random()-.5)*.16;
    dummy.position.copy(p);dummy.rotation.set((random()-.5)*.65,Math.atan2(e.nx,e.nz)+(random()-.5)*1.2,(random()-.5)*1.8);dummy.scale.setScalar(.4+random()*.45);dummy.updateMatrix();
    const g=template.clone().applyMatrix4(dummy.matrix),color=new T.Color(colors[Math.floor(random()*colors.length)]),a=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<g.attributes.position.count;i++){const c=color.clone().multiplyScalar(.78+.25*(template.attributes.position.getY(i)+.15)/.33);c.toArray(a,i*3);}g.setAttribute('color',new T.BufferAttribute(a,3));leaves.push(g);
   }
  }
 }
 template.dispose();const group=new T.Group();group.name='les-trailing-ivy';
 const leafMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.88,side:T.DoubleSide});
 leafMaterial.onBeforeCompile=s=>{
  s.vertexShader='varying vec2 ivyUV;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nivyUV=uv;');
  s.fragmentShader='varying vec2 ivyUV;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float width=max(fwidth(ivyUV.x),.0008);
   float stem=1.-smoothstep(.001,.002+width,abs(ivyUV.x));
   float branches=1.-smoothstep(.001,.002+width,abs(mod(ivyUV.y-abs(ivyUV.x)*.65+.018,.045)-.0225));
   diffuseColor.rgb*=.91+.14*stem+.06*branches;
  `);
 };
 for(const [list,material] of [[leaves,leafMaterial],[vines,new T.MeshStandardMaterial({color:0x4c4930,roughness:1})]]){
  if(!list.length)continue;const mesh=new T.Mesh(mergeGeometries(list,false),material);mesh.receiveShadow=true;mesh.castShadow=false;group.add(mesh);list.forEach(g=>g.dispose());
 }
 return group;
}
