import * as T from './vendor/three.module.js';
import {landingMaterial} from './harbor-platform.js';
export function walkwayMaterials(){
 const deck=landingMaterial().clone();
 deck.onBeforeCompile=shader=>{
  // Project the view ray onto the plane of the two real guide strips.
  // Positions are in deck space, so yaw and ramp slope follow the mesh.
  shader.vertexShader='attribute float litSpan; varying vec4 railFootprint;\n'+shader.vertexShader;
  shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    railFootprint=vec4(0.,0.,-1.,0.);
    if(litSpan>0. && normal.y>.35){
      vec3 eye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
      vec3 localEye=vec3(dot(eye,modelMatrix[0].xyz),dot(eye,modelMatrix[1].xyz),dot(eye,modelMatrix[2].xyz));
      vec3 ray=reflect(-localEye,normal);
      float rise=dot(ray,normal);
      if(rise>.001){
        vec3 hit=position+ray*(.55*normal.y/rise);
        float grazing=1.-clamp(rise*inversesqrt(max(dot(localEye,localEye),.0001)),0.,1.);
        float squared=grazing*grazing;
        float fresnel=.035+.965*squared*squared*grazing;
        railFootprint=vec4(hit.z,hit.x,litSpan,fresnel);
      }
    }`);
  shader.fragmentShader='varying vec4 railFootprint;\n'+shader.fragmentShader;
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    float offset=abs(railFootprint.x)-1.2;
    float spread=.024+.48*roughnessFactor*roughnessFactor;
    float width=max(spread,.5*fwidth(railFootprint.x));
    float scaledOffset=offset/width;
    float lobe=1./(1.+scaledOffset*scaledOffset);
    float ends=smoothstep(0.,width,min(railFootprint.y,railFootprint.z-railFootprint.y));
    // A broader reflected strip has a lower peak. Pixel footprint filtering
    // keeps the narrow highlight continuous as panels recede from the camera.
    float reflectedStrip=ends*railFootprint.w*lobe*lobe*(.024/width);
    float bays=max(1.,ceil(railFootprint.z/2.5));
    float joint=abs(fract(railFootprint.y*bays/max(railFootprint.z,.01)+.5)-.5);
    float amber=1.-smoothstep(.025,.095+fwidth(joint),joint);
    totalEmissiveRadiance+=mix(vec3(.12,1.9,2.25),vec3(2.2,.92,.23),amber)*reflectedStrip;`);
 };
 deck.customProgramCacheKey=()=> 'bridge-steel-guide-reflection-v2';
 const steel=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,roughness:.43,metalness:.78});
 const cyan=new T.MeshStandardMaterial({vertexColors:true,color:0xffffff,emissive:0xffffff,emissiveIntensity:1.65,roughness:.38,metalness:.25});
 cyan.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;');};
 const glass=new T.MeshStandardMaterial({color:0x426775,transparent:true,opacity:.23,depthWrite:false,side:T.DoubleSide,roughness:.19,metalness:.23});
 glass.forceSinglePass=true;
 return {deck,steel,cyan,glass};
}
