// Calibrate the supplied textures without changing the player's design or rig.
export function calibrateCharacterMaterials(model){const seen=new Set();model.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m.isMeshStandardMaterial||seen.has(m))continue;seen.add(m);m.envMapIntensity=.75;m.roughness=Math.max(.58,Math.min(.92,m.roughness));if(m.normalScale)m.normalScale.multiplyScalar(.8);}});}
export function weatherDockMetal(material){material.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 dockSurface;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vec4 dp=vec4(position,1.);
 #ifdef USE_INSTANCING
 dp=instanceMatrix*dp;
 #endif
 dockSurface=(modelMatrix*dp).xyz;`);
 s.fragmentShader='varying vec3 dockSurface;\n'+s.fragmentShader;
 s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float corrosion=smoothstep(.42,.82,sin(dockSurface.x*7.1+sin(dockSurface.z*3.2))*.25+sin(dockSurface.y*8.3-dockSurface.z*5.7)*.25+.5);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.065,.033),corrosion*.32);`);
 s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(.31,.78,corrosion);');
 };material.customProgramCacheKey=()=> 'dock-metal-wet-corrosion-v1';}
