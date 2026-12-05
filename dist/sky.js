import {harborHorizonGLSL,oceanSkyReflectionGain} from './harbor-horizon.js';
import * as T from './vendor/three.module.js';
export const cloudFieldGLSL=` float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
 float clouds(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){if(i>=cloudOctaves)break;v+=noise(p)*a;p=mat2(.80,-.60,.60,.80)*p*2.03+17.3;a*=.5;}return v;}
 // Both the visible cloud bank and its shadow in the haze use this drifting field.
 vec2 bankUV(vec3 direction,vec2 drift){
  vec2 uv=direction.xz/(max(direction.y,0.)+.16)*3.1+drift;
  return uv+(vec2(noise(uv*.48+3.7),noise(uv*.48-8.1))-.5)*.85;
 }
`;
// Sample a ring around the solar disc. A cloud opening illuminates the same
// angular sector at every distance through the air and in the sky behind it.
export const solarOpeningGLSL=`
 float solarOpening(vec3 sun,vec3 radial,vec2 drift){
  vec3 aperture=normalize(sun+.12*radial);
  vec2 p=bankUV(aperture,drift);
  // The finite solar disc averages the smallest gaps. Retain the first two
  // cloud bands and use their mean for the unresolved high-frequency detail.
  float bank=.5*noise(p)+.25*noise(mat2(.80,-.60,.60,.80)*p*2.03+17.3);
  bank+=cloudOctaves>3?.09375:cloudOctaves>2?.0625:0.;
  float transmission=1.-smoothstep(.28,.57,bank);
  return transmission*transmission;
 }
`;
export function createSky(bounceTexture=null,reflectionMask=false){
 const material=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{skyTime:{value:0},cloudOctaves:{value:4}},vertexShader:'varying vec3 skyDirection;void main(){skyDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',fragmentShader:`
 precision highp float;
 ${bounceTexture?'uniform sampler2D harborBounce;':''}
 varying vec3 skyDirection;uniform float skyTime;uniform int cloudOctaves;
 ${harborHorizonGLSL}
 ${cloudFieldGLSL}
 ${solarOpeningGLSL}
 void main(){vec3 d=normalize(skyDirection);vec3 sun=normalize(vec3(-.4,.04333333,-1.));float h=max(d.y,0.);float alignment=max(dot(d,sun),0.);
 // Linear-light coral dusk palette: a broad warm belt beneath a mauve upper sky.
 float sunset=pow(alignment,2.6);
 vec3 horizon=harborHorizon(alignment);
 vec3 color=mix(horizon,vec3(.052,.057,.085),smoothstep(0.,.8,h));
 float roseBelt=exp(-pow((h-.19)/.24,2.));
 color+=vec3(.056,.022,.025)*roseBelt*(.45+.55*sunset);
 float angle=acos(clamp(alignment,0.,1.));
 color+=vec3(.72,.39,.22)*exp(-angle*angle/.11)*.86;
 // The compact solar disk and aureole transmit through the cloud layers together.
 // Render the finite disc and its scattering in sky space. Scene depth clips
 // each visible sliver independently as the camera passes a building edge.
 float discAA=max(fwidth(angle),.00035);
 float disc=1.-smoothstep(.00465-discAA,.00465+discAA,angle);
 float aureole=1./(1.+angle*angle*2650.);
 vec3 sunlight=vec3(1.30,.78,.41)*aureole*aureole
              +vec3(4.0,2.77,1.68)*disc;
 if(d.y>.002){
  // Two inexpensive cloud decks: wispy upper veil behind broken lower banks.
  // Project onto elevated planes for natural compression toward the horizon.
  vec2 drift=vec2(skyTime*.0007,skyTime*.00018);
  vec2 upper=d.xz/(h+.24)*2.2+drift*.55;
  float veil=noise(upper*vec2(.88,6.6)+noise(upper*1.7)*1.25);
  float highCover=smoothstep(.46,.76,veil)*smoothstep(.002,.07,h)*.23;
  color=mix(color,vec3(.19,.145,.19)+vec3(.28,.095,.025)*sunset,highCover);
  vec2 uv=bankUV(d,drift);
  float broad=clouds(uv);
  float detail=clouds(uv*3.7+vec2(broad*.9,4.));
  float field=broad*.78+detail*.22+.055*(1.-abs(2.*detail-1.))*(broad-.4);
  // Fine edge erosion retains solid cloud cores with scattered small cloudlets.
  float erosion=(1.-detail)*.065*(1.-smoothstep(.48,.65,broad));
  float opticalDepth=max(0.,field-erosion-.375)*9.;
  float density=1.-exp(-opticalDepth*2.1);
  float coverage=density*smoothstep(.002,.045,h);
  // Offset sample estimates sunlight penetrating the thin edges of the cloud bank.
  float sunward=clouds(uv+vec2(-.085,-.14));
  float rim=smoothstep(-.035,.135,broad-sunward);
  float thin=exp(-opticalDepth*2.4);
  vec3 shadow=mix(vec3(.052,.049,.071),vec3(.086,.057,.068),sunset);
  vec3 lit=mix(vec3(.22,.16,.19),vec3(.66,.27,.145),sunset);
  vec3 cloud=mix(shadow,lit,clamp(rim*.72+thin*.52,0.,1.));
  // Forward scattering warms translucent edges without outlining every cloud.
  float forwardScatter=exp(-angle*angle*6.5);
  float luminousEdge=4.*density*thin;
  cloud+=vec3(.48,.25,.11)*luminousEdge*forwardScatter*(.22+.78*rim);
  cloud+=vec3(.023,.027,.043)*density*(1.-rim);
  // Distant cloud banks soften into the same atmospheric hue as the skyline.
  cloud=mix(horizon*.65,cloud,smoothstep(.005,.18,h));
  color=mix(color,cloud,coverage);
  color+=sunlight*exp(-opticalDepth*3.6)*(1.-highCover);
  color+=vec3(.42,.20,.075)*exp(-angle*angle/.008)*(.18+.82*thin)*(1.-highCover);

  // Project gaps in the near-sun cloud bank outward along apparent solar rays.
  // One coarse density sample in the sun-facing sky, with no screen-space history.
  if(alignment>.81 && h<.65){
   vec3 radial=d-sun*dot(d,sun);
   float opening=solarOpening(sun,radial*inversesqrt(max(dot(radial,radial),.0001)),drift);
   float reach=smoothstep(.003,.043,angle)*exp(-4.5*angle)*(1.-smoothstep(.39,.62,angle));
   float haze=(1.-smoothstep(.18,.65,h))*smoothstep(.002,.035,h);
   float scattered=opening*reach*haze*mix(.12,1.,thin)*(1.-highCover);
   color+=mix(vec3(1.17,.75,.43),vec3(.80,.52,.35),smoothstep(.035,.42,angle))*scattered;
  }
 }
 vec3 lowSky=mix(vec3(.057,.047,.066),horizon,smoothstep(-.12,-.035,d.y));
 color=mix(lowSky,color,smoothstep(.002,.045,d.y));
 ${bounceTexture?`vec2 probeUV=vec2(atan(d.z,d.x)*.15915494+.5,asin(clamp(d.y,-1.,1.))*.31830989+.5);
 vec4 bounce=texture2D(harborBounce,probeUV);
 color=color*(1.-bounce.a)+bounce.rgb;`:''}
 ${reflectionMask?`color*=${oceanSkyReflectionGain};`:''}
 gl_FragColor=vec4(color,${reflectionMask?'0.':'1.'});
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 ${reflectionMask?'':'gl_FragColor.rgb+=(hash(gl_FragCoord.xy)-.5)/255.;'}
 }`});if(bounceTexture)material.uniforms.harborBounce={value:bounceTexture};const mesh=new T.Mesh(new T.SphereGeometry(18000,48,24),material);mesh.name='atmosphere-sky';mesh.frustumCulled=false;mesh.renderOrder=Number.MAX_SAFE_INTEGER;return mesh;
}
