import * as T from './vendor/three.module.js';
export function lesBrickMaterial(){
 const m=new T.MeshStandardMaterial({color:0x936a53,roughness:.94,metalness:0,normalScale:new T.Vector2(.8,.8)});
 if(typeof document==='undefined')return m;
 for(const [key,suffix] of [['map','Color'],['normalMap','NormalGL'],['roughnessMap','Roughness'],['aoMap','AmbientOcclusion']]){
  const t=new T.TextureLoader().load('./assets/materials/weathered-brick-'+suffix+'.webp');
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(key==='map')t.colorSpace=T.SRGBColorSpace;m[key]=t;
 }
 return m;
}
export function wetLesDeck(base){
 const m=base.clone();
 m.onBeforeCompile=s=>{
  s.vertexShader='varying vec3 lesDeckPoint;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlesDeckPoint=position;');
  s.fragmentShader='varying vec3 lesDeckPoint;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   float wetPattern=sin(lesDeckPoint.x*1.7+sin(lesDeckPoint.z*1.4))*sin(lesDeckPoint.z*2.1+sin(lesDeckPoint.x*.8));
   float lesWet=smoothstep(.08,.42,wetPattern)*smoothstep(2.97,3.,lesDeckPoint.y);
   roughnessFactor=mix(roughnessFactor,.19,lesWet*.78);
  `);
  s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
   float damp=sin(lesDeckPoint.x*1.7+sin(lesDeckPoint.z*1.4))*sin(lesDeckPoint.z*2.1+sin(lesDeckPoint.x*.8));
   diffuseColor.rgb*=1.-.24*smoothstep(.08,.42,damp)*smoothstep(2.97,3.,lesDeckPoint.y);
  `);
 };
 m.customProgramCacheKey=()=> 'les-wet-deck-v1';return m;
}
