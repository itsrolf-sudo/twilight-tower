import * as T from './vendor/three.module.js';
let sharedLeafMap,sharedSoilMap,controllerMap;
import {finishGlass} from './greenhouse-glass.js';
export function finishGreenhouse(mats,far){
 mats.frame.color.set(0x424b43);mats.frame.roughness=.57;mats.frame.metalness=.7;
 mats.frame.vertexColors=!far;
 finishGlass(mats.glass,far);
 if(!far&&typeof document!=='undefined'){
  if(!controllerMap){controllerMap=new T.TextureLoader().load('./assets/greenhouse/fixture-panels.webp');controllerMap.colorSpace=T.SRGBColorSpace;}
  if(!sharedSoilMap){
   sharedSoilMap=new T.TextureLoader().load('./assets/greenhouse/potting-mix.webp');
   sharedSoilMap.wrapS=sharedSoilMap.wrapT=T.RepeatWrapping;sharedSoilMap.repeat.set(1,6);
   sharedSoilMap.colorSpace=T.SRGBColorSpace;sharedSoilMap.anisotropy=4;
  }
  mats.soil.color.set(0xf5eee4);mats.soil.map=sharedSoilMap;
  sharedLeafMap??=new T.TextureLoader().load('./assets/greenhouse/crop-blades.webp');
  sharedLeafMap.colorSpace=T.SRGBColorSpace;mats.leaf.map=sharedLeafMap;mats.leaf.alphaTest=.44;mats.leaf.bumpMap=sharedLeafMap;mats.leaf.bumpScale=.0025;sharedLeafMap.anisotropy=4;
 }
 for(const key of ['frame','leaf']){const mat=mats[key];mat.onBeforeCompile=s=>{
 s.uniforms.farmTime={value:0};mat.userData.shader=s;
 s.vertexShader='varying vec3 farmPoint;varying vec2 farmUV;varying float farmPower;uniform float farmTime;'+(key==='frame'?'attribute vec4 farmFan;attribute float farmGlow;varying float farmEmission;':'')+'\n'+s.vertexShader;
 s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 farmPoint=position;farmUV=uv;float seed=.5;vec4 farmWorld=vec4(position,1.);
 #ifdef USE_INSTANCING
 farmWorld=instanceMatrix*farmWorld;seed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);
 #endif
 float nearby=1.-smoothstep(65.,100.,distance(cameraPosition,(modelMatrix*farmWorld).xyz));
 farmPower=seed<.13?0.:seed<.29?.38:1.;
 ${far?'':`if(seed>.87)farmPower*=.84+.16*sin(farmTime*7.+seed*41.);`}
 ${key==='leaf'&&!far?'transformed.x+=sin(farmTime*1.3+position.z*4.+position.y*3.)*.012*max(0.,position.y-.65)*nearby*(.3+.7*uv.y);':''}
 ${key==='frame'?`farmEmission=farmGlow;
 ${far?'':`if(farmFan.w>.5){transformed.xy=farmFan.xy+rotorTurn*(position.xy-farmFan.xy);}`}`:''}`);
 if(key==='frame'&&!far)s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
 mat2 rotorTurn=mat2(1.);
 if(farmFan.w>.5){
  float phase=.5;
  #ifdef USE_INSTANCING
  phase=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*43758.5453);
  #endif
  float angle=farmFan.z*(farmTime*(8.+3.*phase+.65*farmFan.z)+6.28*phase);
  rotorTurn=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));
  objectNormal.xy=rotorTurn*objectNormal.xy;
 }
 `);
 s.fragmentShader='varying vec3 farmPoint;varying vec2 farmUV;varying float farmPower;'+(key==='frame'?'varying float farmEmission;':'')+'\n'+s.fragmentShader;
 s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float streak=.5+.5*sin(farmPoint.x*93.+farmPoint.z*71.+sin(farmPoint.y*5.));float grime=1.-smoothstep(0.,.45,farmPoint.y);
 diffuseColor.rgb*=1.-grime*.2-streak*.04;
 ${key==='frame'?'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.074,.032),grime*.28);':''}
 ${key==='leaf'?`if(!gl_FrontFacing && farmUV.x<.83)diffuseColor.rgb*=vec3(1.06,1.09,.99);`:''}`);
 if(key==='frame'&&!far){
  s.uniforms.controllerMap={value:controllerMap??null};
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(farmEmission< -3.5){diffuseColor.rgb=vec3(.48,.51,.49);}
   else if(farmEmission<-.5){
    vec2 tile=farmEmission< -2.5?vec2(.75,.25):farmEmission< -1.5?vec2(.25,.25):vec2(.75,.75);
    diffuseColor.rgb=texture2D(controllerMap,tile+(farmUV-.5)*vec2(.492,.482)).rgb;
   }`);
  s.fragmentShader='uniform sampler2D controllerMap;\n'+s.fragmentShader;
  // Warm colored planter walls are matte fired clay, with a dusty mineral lip.
  s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
   float clay=smoothstep(.19,.33,vColor.r-vColor.g)*step(1.50,farmPoint.y)*step(farmPoint.y,1.75);
   if(farmEmission< -3.5){metalnessFactor=.88;roughnessFactor=.32+.055*sin(farmPoint.y*140.);}
   else if(farmEmission<-.5){metalnessFactor=farmEmission< -1.5&&farmEmission> -2.5?.48:.02;roughnessFactor=.74;}
   metalnessFactor*=1.-clay;roughnessFactor=mix(roughnessFactor,.87,clay);
   diffuseColor.rgb=mix(diffuseColor.rgb,vColor.rgb*.24,clay);
  `);
 }
 if(key==='leaf'&&!far){
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   if(farmUV.x<.78){
    float blade=clamp((mod(farmUV.x*512.-4.,129.))/123.,0.,1.);
    float midrib=1.-smoothstep(.009,.025,abs(blade-.5));
    float branch=abs(fract(farmUV.y*9.-abs(blade-.5)*3.1)-.5);
    float veins=max(midrib,(1.-smoothstep(.025,.065,branch))*.43);
    float mottling=.5+.5*sin(blade*71.+sin(farmUV.y*43.))*sin(farmUV.y*83.);
    float margin=smoothstep(.36,.50,abs(blade-.5));
    diffuseColor.rgb*=mix(vec3(.88,.94,.85),vec3(1.10,1.13,.94),veins);
    diffuseColor.rgb*=.94+.09*mottling;
    diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(1.12,.96,.72),margin*.14);
   }`);
  s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
   if(farmUV.x<.78)roughnessFactor=clamp(.57+.12*sin(farmUV.y*31.+farmUV.x*17.)+(gl_FrontFacing?0.:.12),.43,.82);`);
  s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   #if NUM_DIR_LIGHTS > 0
   if(farmUV.x<.78){float through=pow(max(0.,dot(-geometryNormal,directionalLights[0].direction)),2.);
    reflectedLight.indirectDiffuse+=diffuseColor.rgb*directionalLights[0].color*through*.16;}
   #endif`);
 }
 if(key==='frame'||key==='leaf')s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 ${key==='frame'?'totalEmissiveRadiance+=mix(vec3(1.,.57,.24),vec3(.92,.39,.64),step(0.,farmPoint.x)) * max(farmEmission,0.)*farmPower*2.2;':'totalEmissiveRadiance+=diffuseColor.rgb*vec3(.16,.12,.07)*farmPower;'}`);
 if(key==='frame'&&!far)s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_begin>',`
  if(farmEmission>.35&&farmEmission<.41){
   vec3 display=texture2D(controllerMap,vec2(.25,.75)+(farmUV-.5)*vec2(.492,.482)).rgb;
   totalEmissiveRadiance=display*(.18+.72*farmPower);
   material.diffuseColor*=.28;
  }
  if(farmPoint.y>.055&&farmPoint.y<.08){
   float spill=smoothstep(.3,1.35,abs(farmPoint.x))*(1.-smoothstep(.5,2.2,abs(farmPoint.z)));
   totalEmissiveRadiance+=mix(vec3(.026,.013,.004),vec3(.025,.009,.022),step(0.,farmPoint.x))*farmPower*spill;
  }
  #include <lights_fragment_begin>`);
 };mat.customProgramCacheKey=()=>`farm-reference-v10-${key}-${far}`;}
}
