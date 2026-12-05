import * as T from './vendor/three.module.js';

// Only the food stand is rendered into this small reflection target. The dock
// keeps its own lighting/texture; rough filtered radiance is blended over it.
export function createStandReflection(scene,stand,plan){
 const target=new T.WebGLRenderTarget(512,512,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
 const reflected=new T.Scene(),mirror=new T.Matrix4().makeScale(1,-1,1);mirror.elements[13]=2*plan.height;
 const copies=[];
 stand.traverse(source=>{if(!source.isMesh)return;const copy=new T.Mesh(source.geometry,source.material);copy.matrixAutoUpdate=false;copy.frustumCulled=false;reflected.add(copy);copies.push({source,copy});});
 reflected.add(new T.HemisphereLight(0xaab9d1,0x665344,1.1));
 const sun=new T.DirectionalLight(0xffbd91,1.1);sun.position.set(-240,26,-600);reflected.add(sun);
 const projection=new T.Matrix4(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,uniforms:{reflection:{value:target.texture},projection:{value:projection},ready:{value:0}},
 vertexShader:`uniform mat4 projection;varying vec4 reflectedUV;varying vec3 world;varying vec2 deckUV;void main(){deckUV=uv;vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;reflectedUV=projection*p;gl_Position=projectionMatrix*viewMatrix*p;}`,
 fragmentShader:`uniform sampler2D reflection;uniform float ready;varying vec4 reflectedUV;varying vec3 world;varying vec2 deckUV;
 void main(){if(ready<.5||reflectedUV.w<=0.)discard;vec2 uv=reflectedUV.xy/reflectedUV.w;
 if(any(lessThan(uv,vec2(.01)))||any(greaterThan(uv,vec2(.99))))discard;
 vec4 sum=vec4(0.);for(int i=0;i<12;i++){float a=float(i)*2.39996323,r=sqrt((float(i)+.5)/12.);sum+=texture2D(reflection,uv+vec2(cos(a),sin(a))*r*vec2(.006,.010));}sum/=12.;
 float edge=smoothstep(0.,.025,min(min(deckUV.x,1.-deckUV.x),min(deckUV.y,1.-deckUV.y)));
 float facing=clamp(normalize(cameraPosition-world).y,0.,1.);
 float grain=.91+.09*sin(world.x*83.+sin(world.z*61.));
 float strength=(.18+.30*pow(1.-facing,3.))*edge*grain;
 // The transparent capture stores premultiplied radiance at silhouette edges.
 gl_FragColor=vec4(sum.rgb/max(sum.a,.001),sum.a*strength);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});
 const surface=new T.Mesh(new T.PlaneGeometry(plan.w-.08,plan.d-.08),mat);surface.rotation.x=-Math.PI/2;surface.position.set(plan.x,plan.height+.008,plan.z);surface.name='Soft food stand and red lantern reflection';surface.renderOrder=1;scene.add(surface);
 const clear=new T.Color();let last=-Infinity;const capturedPosition=new T.Vector3(Infinity,0,0),capturedRotation=new T.Quaternion();
 return {surface,target,reflected,update(renderer,camera,time,mode='high'){
  const distance=camera.position.distanceTo(stand.getWorldPosition(new T.Vector3()));
  surface.visible=stand.visible&&distance<45&&camera.position.y>plan.height+.03;
  if(!surface.visible)return;
  if(time>=last&&time-last<1/(mode==='low'?10:20)&&capturedPosition.distanceToSquared(camera.position)<.0025&&capturedRotation.angleTo(camera.quaternion)<.004)return;
  const size=mode==='low'?256:512;if(target.width!==size)target.setSize(size,size);
  stand.updateWorldMatrix(true,true);camera.updateWorldMatrix(true,false);
  for(const {source,copy} of copies){copy.matrix.multiplyMatrices(mirror,source.matrixWorld);copy.visible=source.visible;}
  const previous=renderer.getRenderTarget(),face=renderer.getActiveCubeFace?.()??0,mip=renderer.getActiveMipmapLevel?.()??0,alpha=renderer.getClearAlpha(),auto=renderer.autoClear,shadows=renderer.shadowMap.enabled,xr=renderer.xr?.enabled;
  renderer.getClearColor(clear);
  try{if(renderer.xr)renderer.xr.enabled=false;renderer.shadowMap.enabled=false;renderer.autoClear=true;renderer.setRenderTarget(target);renderer.setClearColor(0x000000,0);renderer.render(reflected,camera);
   projection.copy(bias).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);mat.uniforms.ready.value=1;last=time;capturedPosition.copy(camera.position);capturedRotation.copy(camera.quaternion);
  }finally{renderer.setRenderTarget(previous,face,mip);renderer.setClearColor(clear,alpha);renderer.autoClear=auto;renderer.shadowMap.enabled=shadows;if(renderer.xr)renderer.xr.enabled=xr;}
 }};
}
