import * as T from './vendor/three.module.js';
export const wetUniforms={moistureTime:{value:0},characterMoisture:{value:0}};
export function applyWaterlineMaterial(material,character=false){
 if(!material?.isMeshStandardMaterial||material.transparent||material.userData.waterlineFinish)return;
 material.userData.waterlineFinish=true;const previous=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.onBeforeCompile=function(s,r){previous.call(this,s,r);Object.assign(s.uniforms,wetUniforms);
  s.vertexShader='varying vec3 moistureWorld;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`vec4 wetP=vec4(transformed,1.);
#ifdef USE_BATCHING
 wetP=batchingMatrix*wetP;
#endif
#ifdef USE_INSTANCING
 wetP=instanceMatrix*wetP;
#endif
 moistureWorld=(modelMatrix*wetP).xyz;
#include <project_vertex>`);
  s.fragmentShader='varying vec3 moistureWorld;uniform float moistureTime,characterMoisture;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float moistureNear=1.-smoothstep(90.,240.,distance(cameraPosition,moistureWorld));
 float stain=sin(moistureWorld.x*.71+sin(moistureWorld.z*.37))*sin(moistureWorld.z*.52);
 float tide=1.-smoothstep(-.25,1.15+stain*.22,moistureWorld.y);
 float wetness=max(tide,${character?'characterMoisture':'0.'})*moistureNear;
 diffuseColor.rgb*=1.-wetness*.25;
 ${character?'':`float algae=(1.-smoothstep(.08,.43,abs(moistureWorld.y-.18+stain*.15)))*moistureNear;
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.63,.78,.57),algae*.45);`}`);
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float reflectedWater=(.5+.5*sin(moistureWorld.x*1.3+moistureTime)*sin(moistureWorld.z*.9-moistureTime*.7))*tide*moistureNear;
 outgoingLight+=diffuseColor.rgb*vec3(.009,.012,.013)*reflectedWater;
 #include <opaque_fragment>`);
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
 roughnessFactor=mix(roughnessFactor,min(roughnessFactor,${character?'.46':'.30'}),wetness*.65);`);
 };
 material.customProgramCacheKey=()=>key+'-waterline-'+(character?'cloth':'structure');
 // Title/loading renders may already have compiled this material.
 material.needsUpdate=true;
}
export function installWaterlineMaterials(scene,character){
 const materials=new Set(),characterMaterials=new Set();character?.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])characterMaterials.add(m);});
 scene.traverse(o=>{if(o.isMesh)for(const m of Array.isArray(o.material)?o.material:[o.material])materials.add(m);});
 for(const m of materials)applyWaterlineMaterial(m,characterMaterials.has(m));return materials.size;
}
export function updateMoisture(dt,time,swimming){wetUniforms.moistureTime.value=time;wetUniforms.characterMoisture.value=T.MathUtils.damp(wetUniforms.characterMoisture.value,swimming?1:0,swimming?3:.018,Math.min(dt,.1));}
