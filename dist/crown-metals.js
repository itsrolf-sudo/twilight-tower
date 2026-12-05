import * as T from './vendor/three.module.js';

const finishes=new Map();
function textures(name){
 if(finishes.has(name))return finishes.get(name);
 const maps={};
 if(typeof document!=='undefined'){
  const loader=new T.TextureLoader();
  for(const [suffix,key] of [['surface','map'],['normal','normalMap'],['response','roughnessMap']]){
   const map=loader.load('./assets/crown/'+name+'-'+suffix+'.webp');
   map.wrapS=T.RepeatWrapping;map.wrapT=name==='stairwell'?T.ClampToEdgeWrapping:T.RepeatWrapping;map.anisotropy=4;
   if(key==='map')map.colorSpace=T.SRGBColorSpace;
   maps[key]=map;
  }
  maps.metalnessMap=maps.roughnessMap;
 }
 finishes.set(name,maps);return maps;
}
export function crownMetal(name,width,tint=0xffffff,roughness=1,metalness=1){
 const mat=new T.MeshStandardMaterial({color:tint,roughness,metalness,side:T.DoubleSide,...textures(name)});
 if(name==='copper'||name==='stairwell'||name==='tread'){
  const copper=name!=='tread';
  mat.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 crownPosition;\n'+shader.vertexShader.replace('#include <begin_vertex>',
    '#include <begin_vertex>\n crownPosition=position;');
   shader.fragmentShader='varying vec3 crownPosition;\n'+shader.fragmentShader.replace('#include <color_fragment>',copper?`#include <color_fragment>
    float damp=1.-smoothstep(.95,2.55,crownPosition.y);
    diffuseColor.rgb*=mix(vec3(1.),vec3(.61,.70,.68),damp);`:`#include <color_fragment>
    float radius=length(crownPosition.xz);
    float worn=smoothstep(1.02,1.53,radius)*(1.-smoothstep(1.99,2.44,radius));
    worn*=1.-smoothstep(19.0,19.2,crownPosition.y);
    diffuseColor.rgb*=mix(.94,1.13,worn);`)
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n'+
     (copper?'roughnessFactor=mix(roughnessFactor,roughnessFactor*.61,damp);':'roughnessFactor=max(.25,roughnessFactor-.12*worn);'));
  };
  mat.customProgramCacheKey=()=> 'crown-finish-'+name;
 }
 mat.userData.tileWidth=width;
 return mat;
}
// Metre-scale UVs in room coordinates. Wall seams follow the curvature of
// the skin; the plate relief follows the flat observation deck and treads.
export function crownUV(g,width,cylindrical){
 const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i+=3){
  const nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));
  const angle=Math.atan2(p.getX(i),p.getZ(i));
  for(let j=i;j<i+3;j++){
   const x=p.getX(j),y=p.getY(j),z=p.getZ(j);
   if(cylindrical&&ny<.72){
    const a=Math.atan2(x,z)-angle,continuous=angle+Math.atan2(Math.sin(a),Math.cos(a));
    uv[j*2]=continuous*12/(2*Math.PI);uv[j*2+1]=y/width;
   }else{
    const horizontal=ny>=nx&&ny>=nz;
    uv[j*2]=(horizontal||nz>=nx?x:z)/width;
    uv[j*2+1]=(horizontal?z:y)/width;
   }
  }
 }
 g.setAttribute('uv',new T.BufferAttribute(uv,2));
}
