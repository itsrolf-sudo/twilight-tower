// Integer hash shared by near geometry and the facade shader, without time inputs.
export function windowDecay(column,row,buildingSeed){const k=((column*17+row*31+Math.floor(buildingSeed*97))%997+997)%997;return ((k*k+13*k)%997)/997;}
export const buildingMidpoint=b=>(b.fullHeight??b.h)*.5-4;
export function windowCondition(column,row,seed,height,midpoint=50){
 const value=windowDecay(column,row,seed),lower=height<midpoint,severity=lower?1-Math.max(0,Math.min(1,height/Math.max(midpoint,1))):0;
 return {value,powered:!lower&&value>=.975,boarded:lower&&value<.25+.32*severity,broken:value<(lower?.58+.36*severity:.12),severity};
}
export const collapseHashGLSL=`float collapseHash(vec2 grid,float seed){float k=mod(floor(grid.x)*17.+floor(grid.y)*31.+floor(seed*97.),997.);return mod(k*k+13.*k,997.)/997.;}`;
export const POWERED_LANDMARKS=new Set(['Seagram Building','Tower of Liberty','590 Madison','56 Leonard']);
const blackoutCache=new WeakMap();
export function blackoutMaterial(material){if(blackoutCache.has(material))return blackoutCache.get(material);const copy=material.clone(),compile=material.onBeforeCompile,key=material.customProgramCacheKey();copy.emissive?.set(0);copy.emissiveIntensity=0;copy.onBeforeCompile=(shader,renderer)=>{compile.call(copy,shader,renderer);shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight -= totalEmissiveRadiance;\n#include <opaque_fragment>');};copy.customProgramCacheKey=()=>key+'-blackout-v1';blackoutCache.set(material,copy);return copy;}
const lowerCache=new WeakMap();
export function lowerFloorMaterial(material,midpoint){
 let heights=lowerCache.get(material);if(!heights){heights=new Map();lowerCache.set(material,heights);}if(heights.has(midpoint))return heights.get(midpoint);
 const copy=material.clone(),compile=material.onBeforeCompile,key=material.customProgramCacheKey();
 copy.onBeforeCompile=(shader,renderer)=>{
  compile.call(copy,shader,renderer);shader.uniforms.blackoutMidpoint={value:midpoint};
  shader.vertexShader='varying float blackoutWorldY;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',`vec4 blackoutPosition=vec4(transformed,1.);
#ifdef USE_INSTANCING
blackoutPosition=instanceMatrix*blackoutPosition;
#endif
blackoutWorldY=(modelMatrix*blackoutPosition).y;
#include <project_vertex>`);
  shader.fragmentShader='varying float blackoutWorldY;uniform float blackoutMidpoint;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight -= totalEmissiveRadiance*(1.-step(blackoutMidpoint,blackoutWorldY));\n#include <opaque_fragment>');
 };
 copy.customProgramCacheKey=()=>key+'-lower-half-v1';heights.set(midpoint,copy);return copy;
}
