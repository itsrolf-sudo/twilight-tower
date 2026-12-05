import * as T from './vendor/three.module.js';
const CAPTURE_LAYER=28;
export function createCrownWindowReflections(scene,room,glass,top){
 const make=size=>new T.WebGLCubeRenderTarget(size,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter});
 let targets=[make(256),make(256)],read=0,face=0,next=-Infinity,lastMode='high',active=false;
 const camera=new T.CubeCamera(.035,28,targets[1]);camera.coordinateSystem=T.WebGLCoordinateSystem;camera.updateCoordinateSystem();camera.layers.set(CAPTURE_LAYER);
 const probe=new T.Vector3(0,top+1.55,0),localMatrix=new T.Matrix4(),worldMatrix=new T.Matrix4();
 const uniforms={crownRoomMap:{value:targets[0].texture},crownRoomReady:{value:0},crownRoomInverse:{value:localMatrix},crownRoomWorld:{value:worldMatrix},crownProbe:{value:probe},crownBoxMin:{value:new T.Vector3(-4.7,1.1,-4.7)},crownBoxMax:{value:new T.Vector3(4.7,top+3.55,4.7)}};
 const compile=glass.onBeforeCompile,key=glass.customProgramCacheKey();
 glass.onBeforeCompile=(s,r)=>{
  compile.call(glass,s,r);Object.assign(s.uniforms,uniforms);
  s.vertexShader='varying vec3 crownGlassWorld;\n'+s.vertexShader.replace('#include <project_vertex>','crownGlassWorld=(modelMatrix*vec4(transformed,1.)).xyz;\n#include <project_vertex>');
  s.fragmentShader='varying vec3 crownGlassWorld;uniform samplerCube crownRoomMap;uniform float crownRoomReady;uniform mat4 crownRoomInverse,crownRoomWorld;uniform vec3 crownProbe,crownBoxMin,crownBoxMax;\n'+s.fragmentShader;
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`if(crownRoomReady>.5){
   vec3 N=inverseTransformDirection(normal,viewMatrix);
   vec3 V=normalize(cameraPosition-crownGlassWorld);
   vec3 R=reflect(-V,N);
   vec3 P=(crownRoomInverse*vec4(crownGlassWorld,1.)).xyz;
   vec3 D=mat3(crownRoomInverse)*R;
   vec3 safeD=mix(vec3(-1.),vec3(1.),step(vec3(0.),D))*max(abs(D),vec3(.0001));
   vec3 farHit=max((crownBoxMin-P)/safeD,(crownBoxMax-P)/safeD);
   float distanceToWall=max(0.,min(min(farHit.x,farHit.y),farHit.z));
   vec3 corrected=mat3(crownRoomWorld)*(P+D*distanceToWall-crownProbe);
   // Mild mip bias softens the room image without turning the glass into a mirror.
   vec3 roomReflection=textureCube(crownRoomMap,normalize(corrected),.65).rgb;
   float fresnel=.0425+.9575*pow(1.-clamp(dot(N,V),0.,1.),5.);
   float absorption=.045;
   float coverage=absorption+(1.-absorption)*fresnel;
   outgoingLight=(outgoingLight*absorption*(1.-fresnel)+roomReflection*fresnel)/coverage;
   diffuseColor.a=coverage;
  }
#include <opaque_fragment>`);
 };
 glass.customProgramCacheKey=()=>key+'-crown-local-reflection-v1';glass.needsUpdate=true;
 return {uniforms,camera,get targets(){return targets;},
  update(renderer,view,player,time,mode,inside){
   if(!inside){active=false;uniforms.crownRoomReady.value=0;return;}
   if(mode!==lastMode){lastMode=mode;const size=mode==='low'?128:mode==='max'?512:256;targets.forEach(t=>t.dispose());targets=[make(size),make(size)];read=face=0;uniforms.crownRoomMap.value=targets[0].texture;uniforms.crownRoomReady.value=0;}
   if(!active){active=true;face=0;next=-Infinity;uniforms.crownRoomReady.value=0;}
   if(time<next-1){face=0;next=-Infinity;uniforms.crownRoomReady.value=0;}
   if(time<next&&uniforms.crownRoomReady.value)return;
   next=time+(mode==='low'?1/15:1/30);
   room.updateWorldMatrix(true,true);worldMatrix.copy(room.matrixWorld);localMatrix.copy(room.matrixWorld).invert();
   camera.position.copy(probe).applyMatrix4(room.matrixWorld);camera.updateMatrixWorld(true);
   const masks=new Map(),hidden=[];
   const include=o=>{if(o.isMesh||o.isLight){if(!masks.has(o))masks.set(o,o.layers.mask);o.layers.enable(CAPTURE_LAYER);if(o.material===glass){hidden.push([o,o.visible]);o.visible=false;}}};
   room.traverse(include);player?.traverse(include);
   scene.traverse(o=>{if(o.isHemisphereLight||o.isAmbientLight||o.isDirectionalLight)include(o);});
   const previous=renderer.getRenderTarget(),cubeFace=renderer.getActiveCubeFace(),mip=renderer.getActiveMipmapLevel(),tone=renderer.toneMapping,shadow=renderer.shadowMap.autoUpdate,xr=renderer.xr.enabled,auto=renderer.autoClear;
   const background=scene.background;scene.background=background??new T.Color(0x141c24);
   try{
    renderer.toneMapping=T.NoToneMapping;renderer.shadowMap.autoUpdate=false;renderer.xr.enabled=false;renderer.autoClear=true;
    // First entry initializes all six faces. Later frames refresh one face of
    // an unpublished buffer; swap only when the whole cube is complete.
    const count=uniforms.crownRoomReady.value?1:6;
    for(let i=0;i<count;i++){
     const write=1-read;renderer.setRenderTarget(targets[write],face,0);renderer.render(scene,camera.children[face]);face++;
     if(face===6){read=write;face=0;uniforms.crownRoomMap.value=targets[read].texture;uniforms.crownRoomReady.value=1;}
    }
   }finally{
    for(const[o,mask]of masks)o.layers.mask=mask;for(const[o,visible]of hidden)o.visible=visible;
    scene.background=background;renderer.toneMapping=tone;renderer.shadowMap.autoUpdate=shadow;renderer.xr.enabled=xr;renderer.autoClear=auto;renderer.setRenderTarget(previous,cubeFace,mip);
   }
  }
 };
}
