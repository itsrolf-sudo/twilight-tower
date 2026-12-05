import {oceanSkyReflectionGain} from './harbor-horizon.js';
// Surface displacement remains in world.js and continues matching buoyancy.
export const cinematicWaterFragment=`

#include <packing>
uniform sampler2D sunDepth;uniform mat4 sunMatrix;uniform float sunDepthReady,skyTransmission;
uniform sampler2D urbanShore,waterSceneColor,waterSceneDepth;uniform vec3 shoreBounds;uniform vec2 waterViewport,waterClips;uniform float waterDepthReady,waterRoughness,absorptionScale,foamIntensity;
uniform sampler2D foamCells;uniform float time;uniform vec2 reflectionTexel;uniform sampler2D reflection;uniform mat4 texMatrix;uniform float cityReady;uniform float reflectOn;uniform float detailQuality;uniform vec3 eye;
uniform vec4 neonSources[4];uniform vec3 neonColors[4];uniform int neonCount;uniform sampler2D neonAtlas;uniform vec3 neonNormals[4];uniform vec3 neonRights[4];uniform vec4 neonExtents[4];
varying float vCompression;varying vec4 vReflection;varying vec3 vP;varying vec3 vN;varying vec4 vHarborHaze;
float viewDepth(float z){return waterClips.x*waterClips.y/(waterClips.y-z*(waterClips.y-waterClips.x));}
void main(){
 float distanceToEye=length(eye-vP),detailFade=1.-smoothstep(35.,220.,distanceToEye);
 vec2 p=vP.xz;
 // Filter each wave band against its projected pixel footprint at grazing angles.
 vec2 pixelSpan=fwidth(p);
 float fineBand=detailFade*(1.-smoothstep(1.,3.14,dot(pixelSpan,vec2(1.31,1.83))));
 float crossBand=fineBand*detailQuality*(1.-smoothstep(1.,3.14,dot(pixelSpan,vec2(3.1,2.9))));
 vec2 slope=vec2(0.);
 if(fineBand>0.){
  float warp=sin(dot(p,vec2(.073,.047))+time*.33)*.65;
  vec2 wind=vec2(1.31,.77),crosswind=vec2(-.63,1.83);
  slope=fineBand*(wind*.018*cos(dot(p,wind)+time*1.7+warp)+crosswind*.012*cos(dot(p,crosswind)-time*1.35-warp));
  if(crossBand>0.)slope+=crossBand*vec2(cos(dot(p,vec2(3.1,-1.7))-time*2.1),cos(dot(p,vec2(2.3,2.9))+time*2.4))*.012;
 }
 // Mid-scale wind waves carry the skyline reflection beyond the fine
 // capillary ripples. Integrate their slope out as the pixel footprint grows.
 vec2 windWave=vec2(.37,.19);
 float waveBand=(1.-smoothstep(.7,2.8,dot(pixelSpan,windWave)))*
                (1.-smoothstep(420.,1050.,distanceToEye));
 if(waveBand>.001){
  float phase=dot(p,windWave)-time*.86;
  float group=sin(dot(p,vec2(-.094,.067))+time*.23);
  slope+=windWave*(.096*waveBand*(.76+.24*group)*cos(phase+.82*group));
 }
 vec2 shoreUV=(p-shoreBounds.xy)/max(shoreBounds.z,1.);
 float shoreValid=step(.5,shoreBounds.z)*step(0.,min(shoreUV.x,shoreUV.y))*step(max(shoreUV.x,shoreUV.y),1.);
 vec3 shore=texture2D(urbanShore,clamp(shoreUV,0.,1.)).rgb;
 float shoreDistance=mix(12.,shore.r*12.,shoreValid),eddy=(1.-smoothstep(1.,10.,shoreDistance))*detailFade;
 vec2 bankNormal=shore.gb*2.-1.,alongBank=vec2(-bankNormal.y,bankNormal.x);
 slope+=alongBank*(sin(dot(p,alongBank)*1.8-time*.7+shoreDistance)*.018*eddy);
 vec3 n=normalize(vN+vec3(slope.x,0.,slope.y));
 // Share the already evaluated ripple normal with sky, neon and skyline reflections.
 vec3 reflectionNormal=normalize(vec3(n.x*.67,1.,n.z*.67));
 vec3 view=normalize(eye-vP),reflected=reflect(-view,reflectionNormal),sun=normalize(vec3(-.4,.04333333,-1.));
 float cosTheta=abs(dot(view,reflectionNormal));
 bool belowSurface=eye.y<vP.y;
 float fres=.0204+.9796*pow(1.-cosTheta,5.);
 if(belowSurface&&1.333*sqrt(max(0.,1.-cosTheta*cosTheta))>1.)fres=1.;
 // Angular deflection grows with viewing distance. Bound the footprint to
 // keep landmark silhouettes legible and the distortion fixed in world space.
 float rippleReach=clamp(distanceToEye*.075,.30,9.);
 // Project the flat plane at vertices; only the ripple offset varies per pixel.
 vec2 offset=reflectionNormal.xz*rippleReach*(1.-smoothstep(80.,360.,distanceToEye));
 vec4 projected=vReflection+texMatrix[0]*offset.x+texMatrix[2]*offset.y;
 vec2 uv=projected.xy/max(projected.w,.0001);
 // Long swell breaks distant reflections predominantly along their vertical
 // axis. Bound deflection in capture texels and fade subpixel water detail.
 float resolvedSwell=1.-smoothstep(1.,12.,max(pixelSpan.x,pixelSpan.y));
 float tilt=dot(n.xz,view.xz);
 vec2 vertical=texMatrix[1].xy-uv*texMatrix[1].w;
 uv+=vertical/max(length(vertical),.0001)*reflectionTexel*
     (clamp(tilt*13.,-2.8,2.8)*resolvedSwell*smoothstep(4.,85.,distanceToEye));

 vec2 margin=min(uv,1.-uv);
 float valid=step(.0001,projected.w)*smoothstep(0.,.025,min(margin.x,margin.y));
 // Choose an actual roughness mip when the capture is magnified. A bias
 // alone is ignored by magnification filtering and exposes the capture's pixels.
 vec2 uvDx=dFdx(uv)/reflectionTexel,uvDy=dFdy(uv)/reflectionTexel;
 float footprintLod=.5*log2(max(max(dot(uvDx,uvDx),dot(uvDy,uvDy)),1.));
 // Sheltered facets keep dark facade boundaries; steeper wave faces
 // broaden reflected highlights within the same filtered texture lookup.
 float facetSpread=clamp(dot(n.xz,n.xz)*24.,0.,1.);
 float roughnessLod=max(0.,mix(.18,.46,detailFade)+facetSpread*.38+(waterRoughness-.075)*12.);
 vec4 citySample=texture2DLodEXT(reflection,clamp(uv,reflectionTexel*.5,1.-reflectionTexel*.5),max(roughnessLod,footprintLod));
 // At the far waterline one filtered texel can straddle sky and masonry.
 // Probe toward the upper facade in mirror-camera space, retaining open sky in gaps.
 if(distanceToEye>180. && cityReady*valid>.0){
  vec2 towardFacade=texMatrix[1].xy-uv*texMatrix[1].w;
  vec2 adjacent=uv+towardFacade/max(length(towardFacade),.00001)*reflectionTexel*.85;
  vec4 wall=texture2DLodEXT(reflection,clamp(adjacent,reflectionTexel*.5,1.-reflectionTexel*.5),footprintLod);
  float cover=smoothstep(.05,.60,wall.a-citySample.a)*smoothstep(180.,420.,distanceToEye);
  citySample=mix(citySample,wall,cover);
 }
 // A narrow, energy-preserving vertical footprint spreads lamp highlights
 // along wave facets without blurring the skyline horizontally or adding a pass.
 if(detailQuality>.5&&distanceToEye<160.){
  vec2 axis=vertical/max(length(vertical),.0001)*reflectionTexel*(.45+.65*facetSpread);
  float lod=max(roughnessLod,footprintLod);
  vec4 upper=texture2DLodEXT(reflection,clamp(uv+axis,reflectionTexel*.5,1.-reflectionTexel*.5),lod);
  vec4 lower=texture2DLodEXT(reflection,clamp(uv-axis,reflectionTexel*.5,1.-reflectionTexel*.5),lod);
  citySample=citySample*.6+(upper+lower)*.2;
 }
 vec3 city=citySample.rgb;
 // Sky writes alpha zero; opaque city/landmark/boat proxies write one.
 // Use the very same filtered texel for light blocking and reflection color.
 float openSky=cityReady*valid*(1.-smoothstep(.02,.93,citySample.a));
 float sunVisibility=openSky*reflectOn;
 // Capture and projection use this frame's camera; no stale-view history.
 // Without a valid capture, use ambient sky rather than an unoccluded solar hotspot.
 vec3 skyFallback=${oceanSkyReflectionGain}*mix(vHarborHaze.rgb,vec3(.052,.057,.085),smoothstep(.01,.8,reflected.y));
 // The Performance capture uses transparent sky around opaque silhouettes.
 vec3 capturedLight=city+skyFallback*((1.-citySample.a)*(1.-reflectOn));
 vec3 reflectedLight=mix(skyFallback,capturedLight,cityReady*valid);
 // Deep blue-green absorption, independent of reflected sky brightness.
 float upwelling=clamp(.48+.7*vP.y+.8*dot(n.xz,sun.xz),0.,1.);
 vec3 water=mix(vec3(.0025,.0065,.008),vec3(.006,.018,.020),upwelling);
 // Refract only pixels behind this water fragment. Never drag foreground
 // character/rail silhouettes into the water or sample outside the capture.
 float opticalDepth=28.,intersection=0.;
 if(waterDepthReady>.5){
  vec2 screen=gl_FragCoord.xy/waterViewport;
  float surfaceZ=viewDepth(gl_FragCoord.z),opaqueZ=viewDepth(texture2D(waterSceneDepth,screen).r);
  if(surfaceZ>opaqueZ+.025)discard;
  vec2 refractedSlope=(mat3(viewMatrix)*vec3(n.x,0.,n.z)).xy;
  vec2 refractedUV=clamp(screen+refractedSlope*.014/max(1.,surfaceZ*.025),vec2(.001),vec2(.999));
  float backZ=viewDepth(texture2D(waterSceneDepth,refractedUV).r);
  if(backZ<surfaceZ+.02){refractedUV=screen;backZ=opaqueZ;}
  opticalDepth=clamp((backZ-surfaceZ)*distanceToEye/max(surfaceZ,.01),0.,45.);
  vec3 transmittance=belowSurface?vec3(1.):exp(-vec3(.34,.12,.085)*absorptionScale*opticalDepth);
  vec3 bottom=texture2D(waterSceneColor,refractedUV).rgb;
  vec3 sediment=vec3(.008,.024,.025)*(1.+upwelling*.3);
  water=bottom*transmittance+sediment*(1.-transmittance);
  intersection=(1.-smoothstep(.04,.9,max(0.,opaqueZ-surfaceZ)))*(1.-smoothstep(60.,140.,distanceToEye));
 }
 if(belowSurface)reflectedLight=vec3(.006,.018,.022);
 vec3 color=mix(water,reflectedLight,fres);
 vec3 halfVector=normalize(sun+view);
 float ndh=clamp(dot(n,halfVector),0.,1.);
 // Finite solar lobe with a broader slope distribution for unresolved ripples.
 float alpha=clamp(waterRoughness*mix(1.4,.78,fineBand)+eddy*.012,.025,.24),a2=alpha*alpha;
 float denom=(1.-ndh*ndh)+ndh*ndh*a2;
 float core=a2/denom;
 // Small facets make bright broken glints inside a softer, elongated path.
 float shoulder=.043/(1.-ndh*ndh*.957);
 float solarLobe=.83*core*core+.17*shoulder*shoulder;
 float direct=skyTransmission;
 if(sunDepthReady>.5&&distanceToEye<80.){
  vec3 sc=(sunMatrix*vec4(vP,1.)).xyz;vec3 edge=min(sc,1.-sc);
  if(min(min(edge.x,edge.y),edge.z)>0.){
   float lit=step(sc.z-.00004,unpackRGBAToDepth(texture2D(sunDepth,sc.xy)));
   float shadow=(1.-lit)*smoothstep(0.,.035,min(edge.x,edge.y))*(1.-smoothstep(60.,80.,distanceToEye));
   direct*=1.-shadow;color-=water*(1.-fres)*shadow*.28;
  }
 }
 color+=vec3(1.,.58,.29)*solarLobe*sunVisibility*direct*mix(.14,.57,fres);
 // Reflect finite, world-aligned emitting surfaces, not point-light lobes.
 // Wave normals warp the reflected ray; the same atlas provides the actual ad image.
 for(int i=0;i<4;i++){
  if(i>=neonCount)break;
  vec3 normal=neonNormals[i],right=neonRights[i];
  float denom=dot(reflected,normal);
  if(abs(denom)<.0001)continue;
  // Vertical ads emit only from their visible front. Dock LEDs are double sided.
  if(neonExtents[i].w>.5&&denom>=0.)continue;
  float t=dot(neonSources[i].xyz-vP,normal)/denom;
  if(t<=0.||t>650.)continue;
  vec3 local=vP+reflected*t-neonSources[i].xyz;
  vec3 up=cross(normal,right);
  vec2 uv=vec2(dot(local,right),dot(local,up))/neonExtents[i].xy+.5;
  vec2 edgeAA=max(fwidth(uv),vec2(.002));
  vec2 border=smoothstep(-edgeAA,edgeAA,uv)*(1.-smoothstep(1.-edgeAA,1.+edgeAA,uv));
  float coverage=border.x*border.y;
  if(coverage<=0.)continue;
  vec3 emission=neonColors[i];float tile=neonExtents[i].z;
  if(tile>=0.){vec2 offset=vec2(mod(tile,2.),1.-floor(tile/2.));emission=texture2D(neonAtlas,(clamp(uv,.005,.995)+offset)*.5).rgb;}
  color+=emission*coverage*neonSources[i].w*(.12+.65*fres)*(1.-smoothstep(400.,650.,t));
 }
 float crest=smoothstep(.080,.096,vCompression)*(.72+.28*clamp(slope.x*18.,-1.,1.));
 if(vCompression>.064 && distanceToEye<400.){
  vec3 cells=texture2D(foamCells,p*vec2(.23,.33)+time*vec2(.052,.023)).rgb;
  float breaker=smoothstep(.073,.103,vCompression);
  float coverage=smoothstep(.65,.92,breaker*.60+cells.r*.56);
  float lace=cells.g*smoothstep(.30,.73,breaker)*(.30+.38*cells.b);
  float foam=clamp(coverage+.17*lace,0.,1.)*(1.-smoothstep(90.,260.,distanceToEye));
  color=mix(color,mix(vec3(.15,.17,.19),vec3(.40,.39,.37),cells.r),foam*.25*foamIntensity);
 }
 // Fine bank froth is restrained and tied to real facade/dock edges.
 float bankFoam=max(intersection,eddy*(1.-smoothstep(.25,1.6,shoreDistance))*.35);
 if(bankFoam>.001){vec3 cells=texture2D(foamCells,p*.65+time*vec2(.019,.012)).rgb;float lace=smoothstep(.48,.82,cells.r);color=mix(color,vec3(.19,.21,.20),bankFoam*lace*.24*foamIntensity);}
 // Preserve cool atmospheric depth beneath silhouettes without painting warm
 // horizon light over the buildings that block it.
 vec3 waterHaze=mix(vec3(.063,.071,.081),vHarborHaze.rgb,sunVisibility);
 color=mix(color,waterHaze,vHarborHaze.a);
 #ifdef OCEAN_VIEW
 #if OCEAN_VIEW == 1
 color=vec3(.5+.8*vP.y);
 #elif OCEAN_VIEW == 2
 color=n*.5+.5;
 #elif OCEAN_VIEW == 3
 color=vec3(alpha);
 #elif OCEAN_VIEW == 4
 color=vec3(cityReady*valid*reflectOn,citySample.a,0.);
 #elif OCEAN_VIEW == 5
 color=city;
 #elif OCEAN_VIEW == 6
 color=vec3(crest);
 #endif
 #endif
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
