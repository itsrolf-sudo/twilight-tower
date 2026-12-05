import * as T from './vendor/three.module.js';

// Shared linear data tile: fissures, accumulated dirt, and two signed surface slopes.
let weatherMap;
function roofWeatherMap(){
 if(!weatherMap){
  weatherMap=new T.TextureLoader().load('./assets/roofs/roof-weather.webp');
  weatherMap.wrapS=weatherMap.wrapT=T.RepeatWrapping;
  weatherMap.anisotropy=4;
 }
 return weatherMap;
}
export function rooftopFinish(material){
 if(!material?.isMeshStandardMaterial||material.userData.rooftopFinish)return;
 const weather=roofWeatherMap();
 material.userData.rooftopFinish=true;const previous=material.onBeforeCompile,cache=material.customProgramCacheKey.bind(material),key=cache();
 material.onBeforeCompile=function(s,r){previous.call(this,s,r);
 s.uniforms.roofWeather={value:weather};
 s.vertexShader='varying vec3 roofWorld;varying vec3 roofNormal;\n'+s.vertexShader;
 s.vertexShader=s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
 vec4 roofP=vec4(position,1.);vec3 roofN=normal;
 #ifdef USE_INSTANCING
 roofP=instanceMatrix*roofP;roofN=mat3(instanceMatrix)*roofN;
 #endif
 roofWorld=(modelMatrix*roofP).xyz;roofNormal=normalize(mat3(modelMatrix)*roofN);`);
 s.fragmentShader='uniform sampler2D roofWeather;varying vec3 roofWorld;varying vec3 roofNormal;\n'+s.fragmentShader;
 s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 float roofMask=smoothstep(.96,.995,roofNormal.y)*step(6.,roofWorld.y);
 float roofNear=1.-smoothstep(90.,260.,distance(cameraPosition,roofWorld));
 float roofWet=0.,roofDust=0.;vec2 roofRelief=vec2(0.);
 if(roofMask>.01){
 vec2 rp=roofWorld.xz;vec2 tile=floor(rp/vec2(1.1,5.5));
 float rv=fract(sin(dot(tile,vec2(127.1,311.7)))*43758.5453);
 vec2 seamDistance=min(fract(rp/vec2(1.1,5.5)),1.-fract(rp/vec2(1.1,5.5)))*vec2(1.1,5.5);
 vec2 aa=max(fwidth(rp),vec2(.002));
 float seam=1.-smoothstep(.012,.012+max(aa.x,aa.y),min(seamDistance.x,seamDistance.y));
 float stain=sin(rp.x*.31+sin(rp.y*.19))*sin(rp.y*.23);
 float grain=fract(dot(fract(rp*vec2(41.31,57.17)),vec2(17.73,11.91)))*2.-1.;
 float grainFade=1.-smoothstep(.006,.04,max(aa.x,aa.y));
 // Pooled water smooths the membrane locally. Raised seams break the
 // reflection, while geometric relief stays visible in the drier patches.
 roofWet=smoothstep(.12,.76,stain+(rv-.5)*.16)*(1.-.72*seam*roofNear);
 vec3 roofColor=mix(vec3(.085,.091,.092),vec3(.175,.161,.143),rv*.45+.2);
 roofColor*=1.-roofNear*seam*.35+stain*.12-roofWet*.16+grain*.05*grainFade*roofNear;
 if(roofNear>.001){
  // Offset each elevation so neighboring setbacks do not share the same cracks.
  vec2 uv=rp/7.4+fract(floor(roofWorld.y*2.+.1)*vec2(.317,.573));
  vec4 wear=texture2D(roofWeather,uv);
  float deposit=texture2D(roofWeather,vec2(-uv.y,uv.x)*.257+.37).g;
  float fissure=wear.r*roofNear*(.40+.60*smoothstep(.10,.63,deposit));
  roofDust=roofNear*smoothstep(.23,.82,wear.g*.75+deposit*.25+.15*seam);
  roofColor=mix(roofColor,vec3(.119,.088,.063)*(1.+.3*grain*grainFade),roofDust*.72);
  roofColor*=1.-fissure*.84;
  // Shallow depressions pool water. Raised joints and sediment interrupt the reflection.
  float basin=smoothstep(.53,.67,deposit+.18*stain-.16*wear.g);
  roofWet=max(roofWet*.76,basin*(1.-seam))* (1.-roofDust*.64);
  roofColor=mix(roofColor,vec3(.061,.078,.050),roofDust*basin*.32);
  vec2 drainCell=floor((rp+floor(roofWorld.y))/12.);
  vec2 drain=abs(mod(rp+floor(roofWorld.y),12.)-vec2(5.7,6.3));
  float aperture=max(drain.x-.22,drain.y-.29);
  float filterWidth=max(.003,max(aa.x,aa.y));
  float drainMask=(1.-smoothstep(-filterWidth,filterWidth,aperture))*roofNear*
    step(.40,fract(dot(drainCell,vec2(.37,.59))));
  float slots=smoothstep(.28,.63,abs(fract(rp.x*22.)-.5)*2.)*(1.-smoothstep(.011,.04,filterWidth));
  roofColor=mix(roofColor,mix(vec3(.027),vec3(.109,.091,.072),slots),drainMask);
  roofWet=mix(roofWet,.38,drainMask);
  roofRelief=(wear.ba*2.-1.)*roofNear*(1.-.55*roofWet);
 }
 diffuseColor.rgb=mix(diffuseColor.rgb,roofColor,roofMask);
 }
 `);
 s.fragmentShader=s.fragmentShader.replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,mix(.80+.14*roofDust,.34-.17*roofNear,roofWet),roofMask);');
 s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n normal=normalize(mix(normal,nonPerturbedNormal,roofMask*(.52+.46*roofWet))+mat3(viewMatrix)*vec3(roofRelief.x,0.,-roofRelief.y)*roofMask);');
 s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n metalnessFactor=mix(metalnessFactor,.02,roofMask);');
 };
 material.customProgramCacheKey=()=>key+'-roof-weather-v6';material.needsUpdate=true;
}
export function finishLandmarkRoofs(group){group.traverse(o=>{if(!o.isMesh||!o.geometry)return;o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;if(!b||b.max.x-b.min.x<6||b.max.z-b.min.z<6||b.max.y-b.min.y>3)return;for(const m of Array.isArray(o.material)?o.material:[o.material])if(!m.transparent)rooftopFinish(m);});}
