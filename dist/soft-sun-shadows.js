import {ShaderChunk} from './vendor/three.module.js';

// Shared with the stabilized orthographic sun camera. Depth is linear in this
// pass, so blocker/receiver separation can be converted back to world metres.
export const SUN_SHADOW_VOLUME={width:96,height:40,near:1,far:1100};
let installed=false;
export function installSoftSunShadows(){
 if(installed)return;
 installed=true;
 const disk=Array.from({length:48},(_,i)=>{
  const r=Math.sqrt((i+.5)/48),a=i*2.399963229728653;
  return `vec2(${(r*Math.cos(a)).toFixed(8)},${(r*Math.sin(a)).toFixed(8)})`;
 }).join(',');
 ShaderChunk.shadowmap_pars_fragment+=`
#ifdef USE_SHADOWMAP
float getSoftSunShadow(sampler2D map,vec2 mapSize,float intensity,float bias,float radius,vec4 coord){
 // Performance retains the inexpensive stock filter.
 if(mapSize.x<1024.0)return getShadow(map,mapSize,intensity,bias,radius,coord);
 vec3 p=coord.xyz/coord.w;
 // Receiver-plane depth correction prevents broad filters from shadowing the
 // receiving deck itself, especially with grazing sunlight and sloped bridges.
 vec3 dx=dFdx(p),dy=dFdy(p);
 float det=dx.x*dy.y-dx.y*dy.x;
 vec2 gradient=vec2(0.0);
 if(abs(det)>1e-12)gradient=vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det;
 p.z+=bias;
 if(any(lessThan(p,vec3(0.0)))||any(greaterThan(p,vec3(1.0))))return 1.0;
 const vec2 disk[48]=vec2[48](${disk});
 vec2 worldToUV=1.0/vec2(${SUN_SHADOW_VOLUME.width}.0,${SUN_SHADOW_VOLUME.height}.0);
 vec2 texel=1.0/mapSize;
 float separation=0.0,blockers=0.0;
 // Search the full penumbra footprint; fixed light-space samples do not crawl
 // or change randomly from frame to frame.
 for(int i=0;i<48;i+=4){
  vec2 offset=disk[i]*worldToUV*.35;
  float depth=unpackRGBAToDepth(texture2D(map,clamp(p.xy+offset,texel,1.0-texel)));
  float delta=p.z+dot(gradient,offset)-depth;
  if(delta>0.000012){separation+=delta;blockers+=1.0;}
 }
 float gap=blockers>0.0?separation/blockers*${SUN_SHADOW_VOLUME.far-SUN_SHADOW_VOLUME.near}.0:0.0;
 // A small area sun: crisp contact, progressively wider distant penumbrae.
 vec2 filterRadius=max(texel*.8,worldToUV*min(.35,gap*.00465));
 float visibility=0.0;
 int samples=mapSize.x>3000.0?48:24;
 for(int i=0;i<48;i++){
  if(i>=samples)break;
  vec2 offset=disk[i]*sqrt(48.0/float(samples))*filterRadius;
  visibility+=texture2DCompare(map,clamp(p.xy+offset,texel,1.0-texel),p.z+dot(gradient,offset));
 }
 float edge=min(min(p.x,1.0-p.x),min(p.y,1.0-p.y));
 return mix(1.0,visibility/float(samples),intensity*smoothstep(0.0,.035,edge));
}
#endif
`;
 // Only directional sunlight uses this orthographic filter. Other lights keep
 // Three's perspective/cube-map implementation and their original cost.
 for(const key of ['lights_fragment_begin','shadowmask_pars_fragment']){
  ShaderChunk[key]=ShaderChunk[key].replaceAll('getShadow( directionalShadowMap','getSoftSunShadow( directionalShadowMap');
 }
}
