import * as T from './vendor/three.module.js';
import {findWaterSurfaceEffects} from './water-surface-effects.js';
export const depthCopyShader=`varying vec2 uvScreen;uniform sampler2D sourceColor,sourceDepth;
void main(){gl_FragColor=texture2D(sourceColor,uvScreen);gl_FragDepth=texture2D(sourceDepth,uvScreen).r;}`;
export function createDepthWaterPass(renderer,water,hdr){
 const scene=new T.Scene(),copyScene=new T.Scene(),camera=new T.Camera();
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const uniforms={sourceColor:{value:null},sourceDepth:{value:null}};
 const material=new T.ShaderMaterial({uniforms,vertexShader:'varying vec2 uvScreen;void main(){uvScreen=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:depthCopyShader,depthTest:true,depthWrite:true,depthFunc:T.AlwaysDepth,toneMapped:false});
 const triangle=new T.Mesh(geometry,material);triangle.frustumCulled=false;copyScene.add(triangle);
 const originals=[water,water.far],meshes=originals.map(source=>{const m=new T.Mesh(source.geometry,source.material);m.matrixAutoUpdate=false;m.frustumCulled=false;m.onBeforeRender=(...args)=>source.onBeforeRender?.(...args);m.onAfterRender=(...args)=>source.onAfterRender?.(...args);scene.add(m);return m;});
 let target=null;
 function allocate(w,h){if(!target){target=new T.WebGLRenderTarget(w,h,{type:hdr?T.HalfFloatType:T.UnsignedByteType});target.depthTexture=new T.DepthTexture(w,h,T.UnsignedIntType);}target.setSize(w,h);}
 return {render(world,view,opaque){
  allocate(opaque.width,opaque.height);
  const saved=renderer.getRenderTarget(),clear=renderer.autoClear,shadow=renderer.shadowMap.autoUpdate,visible=originals.map(m=>m.visible),u=water.material.uniforms;
  const effects=findWaterSurfaceEffects(world),parent=effects?.parent,index=parent?.children.indexOf(effects);
  try{
   // Their shaders are unlit and their transforms are preserved. Do not bake
   // foam into the refracted background or redraw the full world for it.
   if(effects)scene.attach(effects);
   u.waterDepthReady.value=0;originals.forEach(m=>m.visible=false);
   renderer.setRenderTarget(opaque);renderer.render(world,view); // The world renders exactly once.
   originals.forEach((m,i)=>m.visible=visible[i]);renderer.shadowMap.autoUpdate=false;
   uniforms.sourceColor.value=opaque.texture;uniforms.sourceDepth.value=opaque.depthTexture;
   renderer.setRenderTarget(target);renderer.render(copyScene,camera);
   u.waterSceneColor.value=opaque.texture;u.waterSceneDepth.value=opaque.depthTexture;u.waterViewport.value.set(opaque.width,opaque.height);u.waterClips.value.set(view.near,view.far);u.waterDepthReady.value=1;
   originals.forEach((source,i)=>{source.updateWorldMatrix(true,false);meshes[i].geometry=source.geometry;meshes[i].material=source.material;meshes[i].matrix.copy(source.matrixWorld);meshes[i].matrixWorldNeedsUpdate=true;meshes[i].visible=visible[i];});
   renderer.autoClear=false;renderer.render(scene,view);
   return target;
  }finally{if(effects&&parent){parent.attach(effects);parent.children.splice(parent.children.indexOf(effects),1);parent.children.splice(index,0,effects);}u.waterDepthReady.value=0;originals.forEach((m,i)=>m.visible=visible[i]);renderer.autoClear=clear;renderer.shadowMap.autoUpdate=shadow;renderer.setRenderTarget(saved);}
 },async prepare(w,h,view){allocate(w,h);const saved=renderer.getRenderTarget();try{renderer.setRenderTarget(target);await renderer.compileAsync(copyScene,camera);await renderer.compileAsync(scene,view);}finally{renderer.setRenderTarget(saved);}},dispose(){target?.dispose();target=null;geometry.dispose();material.dispose();}};
}
