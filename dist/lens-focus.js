import {createExposureMeter} from './exposure-meter.js';
import {createDepthWaterPass} from './depth-water-pass.js';
import {createRenderBudget} from './render-budget.js';
import {renderSettings} from './render-settings.js';
import * as T from './vendor/three.module.js';

const vertexShader=`
 varying vec2 lensUV;
 void main(){lensUV=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}
`;
// Store reciprocal meters in two normalized bytes. The 1-pixel autofocus
// history works on WebGL2 devices without renderable floating-point textures.
const lensDepth=`
 float focalPowerAt(sampler2D depthMap,vec2 uv,vec2 clips){
  float z=texture2D(depthMap,uv).r;
  return (1.-z)/clips.x+z/clips.y;
 }
 float decodePower(vec2 rg){return (rg.x*256.+rg.y)*(2./257.);}
 vec2 encodePower(float d){
  float n=floor(clamp(d*.5,0.,1.)*65535.+.5);
  return vec2(floor(n/256.),mod(n,256.))/255.;
 }
`;
const focusShader=`
 uniform sampler2D sceneDepth,previousFocus;
 uniform vec2 cursor,texel;
 uniform vec2 clipPlanes;
 uniform float response;
 ${lensDepth}
 float powerAt(vec2 uv){return min(2.,focalPowerAt(sceneDepth,uv,clipPlanes));}
 void main(){
  // Symmetric sampling stabilizes focus on jittering subpixel silhouettes.
  vec2 dx=vec2(texel.x*2.,0.),dy=vec2(0.,texel.y*2.);
  float center=powerAt(cursor),l=powerAt(cursor-dx),r=powerAt(cursor+dx);
  float b=powerAt(cursor-dy),t=powerAt(cursor+dy);
  float lo=max(min(l,r),min(b,t)),hi=min(max(l,r),max(b,t));
  float target=clamp(center,min(lo,hi),max(lo,hi));
  float power=target;
  if(response<1.){
   float previous=decodePower(texture2D(previousFocus,vec2(.5)).rg);
   power=mix(previous,target,response);
  }
  gl_FragColor=vec4(encodePower(power),0.,1.);
 }
`;
const blurShader=`
 varying vec2 lensUV;
 uniform sampler2D sceneColor,sceneDepth,focus,exposureState;
 uniform vec2 texel,clipPlanes;
 uniform float lensScale,maxRadius,zoomBlend,farRadius,filmPass,underwater;
 ${lensDepth}
 float powerAt(vec2 uv){return focalPowerAt(sceneDepth,uv,clipPlanes);}
 vec3 highlightEnergy(vec3 c){
  float luminance=dot(c,vec3(.2126,.7152,.0722));
  float knee=clamp(luminance-.85,0.,.7);knee=knee*knee/2.8;
  float excess=max(luminance-1.2,knee);
  return c*(min(excess,5.)/max(luminance,.0001));
 }

 void main(){
  float focalPower=1./32.;
  if(zoomBlend>0.)focalPower=decodePower(texture2D(focus,vec2(.5)).rg);
  float center=powerAt(lensUV);
  // Keep the player and nearby traversal surfaces in the wide lens's depth of field.
  float wide=farRadius*(1.-smoothstep(1./320.,1./32.,center));
  float radius=mix(wide,min(maxRadius,abs(center-focalPower)*lensScale),zoomBlend);
  vec3 color=texture2D(sceneColor,lensUV).rgb;
  if(radius>.45){
   vec3 sum=color;float weight=1.;
   int taps=zoomBlend>0.?8:4;
   for(int i=0;i<8;i++){
    if(i>=taps)break;
    float angle=float(i)*2.39996323;
    vec2 sampleUV=lensUV+texel*radius*sqrt((float(i)+.5)/float(taps))*vec2(cos(angle),sin(angle));
    float samplePower=powerAt(sampleUV);
    // Keep sharply focused silhouettes out of a blurred background.
    float depthJump=(samplePower-center)*mix(110.,lensScale,zoomBlend);
    // A defocused foreground edge can reveal the background. A nearer,
    // sharp object must never be dragged into a distant blurred pixel.
    float separation=center>focalPower?max(0.,depthJump):abs(depthJump);
    float w=1.-smoothstep(.65,2.8,separation);
    sum+=texture2D(sceneColor,sampleUV).rgb*w;weight+=w;
   }
   color=mix(color,sum/weight,smoothstep(.45,1.1,radius));
  }
  if(filmPass>.5){
   // Edge-aware spatial AA: no jitter/history to ghost animated rigs or water.
   vec3 l=texture2D(sceneColor,lensUV-vec2(texel.x,0.)).rgb,r=texture2D(sceneColor,lensUV+vec2(texel.x,0.)).rgb;
   vec3 b=texture2D(sceneColor,lensUV-vec2(0.,texel.y)).rgb,t=texture2D(sceneColor,lensUV+vec2(0.,texel.y)).rgb;
   vec3 weights=vec3(.2126,.7152,.0722);float lum=dot(color,weights),lo=min(min(dot(l,weights),dot(r,weights)),min(dot(b,weights),dot(t,weights))),hi=max(max(dot(l,weights),dot(r,weights)),max(dot(b,weights),dot(t,weights)));
   float edge=smoothstep(.09,.30,(hi-lo)/max(.08,hi));color=mix(color,(l+r+b+t)*.25,edge*.28);
   // Conservative depth-pair AO rejects continuous slopes and distant silhouettes.
   float centerDepth=1./max(center,.00001),occ=0.;
   for(int i=0;i<4;i++){
    vec2 direction=i==0?vec2(1.,0.):i==1?vec2(0.,1.):i==2?vec2(.7071,.7071):vec2(.7071,-.7071);
    vec2 axis=direction*texel;axis*=clamp(100./max(centerDepth,1.),2.,7.);
    float a=centerDepth-1./max(powerAt(lensUV-axis),.00001),b=centerDepth-1./max(powerAt(lensUV+axis),.00001);
    occ+=smoothstep(.025,.35,min(a,b))*(1.-smoothstep(.7,2.,max(abs(a),abs(b))));
   }
   color*=1.-occ*.038;
   // Selective HDR highlight bloom, not a veil over dark material detail.
   vec3 bloom=(highlightEnergy(l)+highlightEnergy(r)+highlightEnergy(b)+highlightEnergy(t))*.011;
   // Bounded, two-scale lens diffusion, evaluated only on the budgeted HDR path.
   for(int i=0;i<4;i++){
    vec2 direction=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.);
    bloom+=highlightEnergy(texture2D(sceneColor,lensUV+direction*texel*4.).rgb)*.006;
    bloom+=highlightEnergy(texture2D(sceneColor,lensUV+direction*texel*10.).rgb)*.003;
   }
   color+=bloom;
   if(underwater>.5){vec3 tr=exp(-vec3(.34,.12,.085)*min(centerDepth,60.));color=color*tr+vec3(.008,.025,.028)*(1.-tr);}
  }
  if(filmPass>.5)color*=texture2D(exposureState,vec2(.5)).r*2.;
  gl_FragColor=vec4(color,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`;

export function createLensFocus(renderer,water=null){
 renderer.userData??={};
 const hdr=renderer.extensions.has('EXT_color_buffer_float');
 const exposure=createExposureMeter(renderer);
 const budget=createRenderBudget(),depthPass=water?createDepthWaterPass(renderer,water,hdr):null;
 const camera=new T.Camera(),screen=new T.Scene(),geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const uniforms={sceneDepth:{value:null},previousFocus:{value:null},cursor:{value:new T.Vector2(.5,.5)},
  texel:{value:new T.Vector2()},clipPlanes:{value:new T.Vector2()},response:{value:1},
  sceneColor:{value:null},focus:{value:null},lensScale:{value:0},maxRadius:{value:5},zoomBlend:{value:0},farRadius:{value:0},exposureState:{value:null},filmPass:{value:0},underwater:{value:0}};
 const material=(fragmentShader,toneMapped)=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,toneMapped,depthTest:false,depthWrite:false});
 const meter=material(focusShader,false),blur=material(blurShader,true);
 const triangle=new T.Mesh(geometry,blur);triangle.frustumCulled=false;screen.add(triangle);
 const size=new T.Vector2();let color=null,history=null,index=0,initialized=false,blend=0,nativeSamples=0;
 function allocate(){
  if(!color){
   const gl=renderer.getContext();
   const colorSamples=gl.getInternalformatParameter(gl.RENDERBUFFER,hdr?gl.RGBA16F:gl.RGBA8,gl.SAMPLES);
   const depthSamples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES);
   const samples=Math.max(0,...Array.from(colorSamples).filter(n=>n<=4&&depthSamples.includes(n)));
   nativeSamples=samples;
   color=new T.WebGLRenderTarget(size.x,size.y,{type:hdr?T.HalfFloatType:T.UnsignedByteType,samples});
   color.depthTexture=new T.DepthTexture(size.x,size.y,T.UnsignedIntType);
   history=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:T.UnsignedByteType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter}));
  }
 }
 function render(scene,view,dt,aiming,pointer,quality,playing=true){
  const depthEnabled=playing&&!!depthPass&&hdr&&budget.update(dt,renderer.userData?.gpuTiming,quality,renderSettings.depthWater);
  if(playing)renderer.userData.depthWaterActive=depthEnabled;uniforms.filmPass.value=depthEnabled?1:0;uniforms.underwater.value=view.position.y<-.15?1:0;
  blend=T.MathUtils.damp(blend,aiming?1:0,8,dt);
  if(!playing){blend=0;initialized=false;renderer.render(scene,view);return;}
  if(!aiming&&blend<.015)blend=0;
  // Ordinary traversal renders directly to the screen. Avoid the full-size
  // multisample color/depth resolve and fullscreen composite unless aiming.
  if(blend===0&&!depthEnabled){initialized=false;renderer.render(scene,view);return;}
  uniforms.zoomBlend.value=blend;
  renderer.getDrawingBufferSize(size);
  allocate();
  // The film path uses spatial AA instead of a second full-resolution MSAA
  // resolve. Bound paired HDR/depth buffers to 1080p even on high-DPI displays.
  const samples=depthEnabled?0:nativeSamples;
  if(color.samples!==samples){color.samples=samples;color.dispose();}
  if(depthEnabled){const scale=Math.min(1,Math.sqrt(1920*1080/(size.x*size.y)));size.set(Math.max(1,Math.round(size.x*scale)),Math.max(1,Math.round(size.y*scale)));}
  color.setSize(size.x,size.y);
  uniforms.texel.value.set(1/size.x,1/size.y);uniforms.clipPlanes.value.set(view.near,view.far);
  uniforms.cursor.value.set(T.MathUtils.clamp(pointer?pointer.x*.5+.5:.5,0,1),T.MathUtils.clamp(pointer?pointer.y*.5+.5:.5,0,1));
  uniforms.response.value=initialized?1-Math.exp(-dt*9):1;
  const focal=.012/Math.tan(view.fov*Math.PI/360);
  uniforms.farRadius.value=blend>0?(quality==='low'?1.25:quality==='max'?2.35:1.9)*size.y/1080:0;
  uniforms.lensScale.value=size.y*focal*focal/(2*.024*2.8);
  uniforms.maxRadius.value=(quality==='low'?2.5:5.5)*size.y/1080;
  const previous=renderer.getRenderTarget(),shadowUpdate=renderer.shadowMap.autoUpdate;
  try{
   let image;
   if(depthEnabled)image=depthPass.render(scene,view,color);
   else {renderer.setRenderTarget(color);renderer.render(scene,view);image=color;}
   renderer.shadowMap.autoUpdate=false;
   uniforms.sceneDepth.value=image.depthTexture;uniforms.sceneColor.value=image.texture;
   if(depthEnabled)uniforms.exposureState.value=exposure.update(image.texture,dt);else exposure.reset();
   if(blend>0){
   uniforms.previousFocus.value=history[index].texture;index=1-index;
   triangle.material=meter;renderer.setRenderTarget(history[index]);renderer.render(screen,camera);
   initialized=true;uniforms.focus.value=history[index].texture;
   }else initialized=false;
   triangle.material=blur;renderer.setRenderTarget(previous);renderer.render(screen,camera);
  }finally{renderer.shadowMap.autoUpdate=shadowUpdate;renderer.setRenderTarget(previous);}
 }
 render.prepare=async(scene,view)=>{

  renderer.getDrawingBufferSize(size);allocate();
  const saved=renderer.getRenderTarget();let programs;
  try{
   renderer.setRenderTarget(color);
   const world=renderer.compileAsync(scene,view);
   triangle.material=meter;renderer.setRenderTarget(history[0]);
   const autofocus=renderer.compileAsync(screen,camera);
   triangle.material=blur;renderer.setRenderTarget(null);
   programs=[world,autofocus,renderer.compileAsync(screen,camera)];
  }finally{renderer.setRenderTarget(saved);}
  await Promise.all(programs);await exposure.prepare();
  if(depthPass)await depthPass.prepare(1,1,view);
 };
 render.dispose=()=>{color?.dispose();history?.forEach(t=>t.dispose());depthPass?.dispose();exposure.dispose();geometry.dispose();meter.dispose();blur.dispose();};
 return render;
}
