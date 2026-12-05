import * as T from './vendor/three.module.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
// Object-space illumination is baked analytically into the limestone response.
// No additional lights, shadow maps, render targets or per-frame work.
export function finishEmpireStone(material){
 material.color.set(0xb9b3a7);material.roughness=.84;material.metalness=0;
 material.normalScale.set(.16,.16);material.emissive.set(0);material.emissiveIntensity=0;
 material.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 esbPosition;\nvarying vec3 esbSurfaceNormal;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n esbPosition=position; esbSurfaceNormal=normal;');
  s.fragmentShader=`varying vec3 esbPosition;
varying vec3 esbSurfaceNormal;
float esbHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float esbWash(float y,float base,float strength){return step(base,y)*exp(-max(0.,y-base)/13.)*strength;}
`+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 ep=esbPosition;float axis=abs(esbSurfaceNormal.x)>abs(esbSurfaceNormal.z)?ep.z:ep.x;
 vec2 stoneGrid=vec2(axis/1.7,ep.y/.85);vec2 joint=abs(fract(stoneGrid)-.5);vec2 fw=max(fwidth(stoneGrid),vec2(.001));
 float seam=max(smoothstep(.485-fw.x,.5,joint.x),smoothstep(.485-fw.y,.5,joint.y));
 float grain=esbHash(floor(stoneGrid));float weather=.95+.055*grain;
 diffuseColor.rgb*=weather*(1.-.09*seam);
`);
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=clamp(roughnessFactor+(grain-.5)*.08,.68,.95);');
  s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 float wash=esbWash(ep.y,14.,.055)+esbWash(ep.y,51.,.07)+esbWash(ep.y,76.,.08)+esbWash(ep.y,98.,.1)+esbWash(ep.y,286.,.68)+esbWash(ep.y,319.,1.05)+esbWash(ep.y,337.,.5)+esbWash(ep.y,351.,1.0);
 float beam=.42+.58*pow(.5+.5*cos(axis*2.4166),6.);
 float mast=step(350.,ep.y)*step(ep.y,379.);
 totalEmissiveRadiance+=vec3(1.,.72,.39)*wash*mix(beam,1.,mast)*weather*(1.-.18*seam);
`);
 };material.customProgramCacheKey=()=> 'esb-limestone-uplighting-v2';
}
export function finishEmpireWindows(windows){
 windows.color.set(0x52616a);windows.roughness=.33;windows.metalness=.28;windows.envMapIntensity=.55;
 windows.onBeforeCompile=s=>{
 s.vertexShader='varying vec2 esbUV;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n esbUV=uv;');
 s.fragmentShader='varying vec2 esbUV;\n'+s.fragmentShader;
 s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 cell=fract(esbUV);vec2 aa=max(fwidth(esbUV),vec2(.002));
 float pane=smoothstep(.085,.085+aa.x,cell.x)*(1.-smoothstep(.915-aa.x,.915,cell.x))*smoothstep(.18,.18+aa.y,cell.y)*(1.-smoothstep(.86-aa.y,.86,cell.y));
 float seed=fract(sin(dot(floor(esbUV),vec2(93.7,217.3)))*43758.5);
 float lit=step(.72,seed);float shade=mix(.55,1.,smoothstep(.2,.6,cell.y));
 float blind=mix(1.,.66,step(.6,seed)*step(.66,cell.y));
 diffuseColor.rgb=mix(vec3(.095,.10,.105),diffuseColor.rgb*(.55+.45*seed)*shade,pane);
`);
 s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(.55,.26+.16*seed,pane);');
 s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=mix(vec3(.7,.40,.17),vec3(.9,.66,.36),seed)*pane*lit*shade*blind;');
 };windows.customProgramCacheKey=()=> 'esb-occupied-recessed-glass-v2';
}
export function addEmpireDetail(group,level,tiers,stone,metal,dark,light){
 const buckets=new Map();
 const box=(w,h,d,x,y,z,mat,angle=0)=>{const geo=new T.BoxGeometry(w,h,d).toNonIndexed();geo.rotateY(angle);geo.translate(x,y,z);if(!buckets.has(mat))buckets.set(mat,[]);buckets.get(mat).push(geo);};
 for(const[w,d,low,high]of tiers){
  // Terrace parapets are continuous physical lips; roof surfaces remain walkable.
  if(level<2){for(const sign of[-1,1]){box(w,.5,.22,0,high+.48,sign*(d/2-.25),stone);box(.22,.5,d,sign*(w/2-.25),high+.48,0,stone);}}
  for(let side=0;side<4;side++){
   const span=side%2?d:w,face=(side%2?w:d)/2,angle=side*Math.PI/2,bays=Math.floor(span/2.6),pitch=span/bays;
   const place=(u,offset)=>side===0?[u,face+offset]:side===1?[face+offset,-u]:side===2?[-u,-face-offset]:[-face-offset,u];
   if(level===0){
    // Window sills and floor spandrels are behind the projecting continuous piers.
    for(let y=Math.ceil((low+1)/3.8)*3.8;y<high-.8;y+=3.8){const[x,z]=place(0,-.12);box(span-.3,.18,.18,x,y,z,metal,angle);}
    for(let j=0;j<bays;j++){const u=-span/2+(j+.5)*pitch,[x,z]=place(u+pitch/2,0);
     box(pitch*.30,.8,.4,x,high-1.1,z,stone,angle);
     if(high>280){box(.16,Math.min(9,high-low-2),.18,x,high-6,z,metal,angle);}
    }
   }
   if(level<2&&high>280){const[x,z]=place(0,-.5);box(span-1,.22,.35,x,high+.6,z,dark,angle);}
  }
 }
 if(level===0){
  // Entrance reveals, inset bronze doors and Art Deco entrance lintels.
  for(const sign of[-1,1])for(const x of[-6,0,6]){
   box(3.8,5,.13,x,-.5,sign*30.65,dark);box(.18,5,.16,x,-.5,sign*30.8,metal);box(4.4,.55,.5,x,2.3,sign*30.85,stone);
  }
  for(const y of[383,392,402,412,422])for(const x of[-1,1])box(.15,2,.5,x*1.2,y,0,metal);
 }
 // Small mast fixtures retain the segmented antenna silhouette at distance.
 for(const y of[382,392,412])for(const sign of[-1,1]){
  const r=y>400?.65:1.1;box(r*1.6,.12,.08,0,y,sign*r,light);box(.08,.12,r*1.6,sign*r,y,0,light);
 }
 // Merged material batches: bounded draw calls regardless of floor/window count.
 for(const[material,geos]of buckets){const geometry=mergeGeometries(geos,false),mesh=new T.Mesh(geometry,material);mesh.castShadow=level===0;mesh.receiveShadow=true;group.add(mesh);geos.forEach(g=>g.dispose());}
}
