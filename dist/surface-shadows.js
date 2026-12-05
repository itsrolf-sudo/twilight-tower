import * as T from './vendor/three.module.js';
import {configureShadowCamera} from './player-shadows.js';

// A local caster-only depth pass reinforces silhouettes in the receiver's final
// lighting. Unlike the city sun map it cannot be filled by a distant building,
// and unshadowed point lights cannot erase its contrast. No projected quads:
// the actual deck/bridge/roof fragment receives it, including ramps and edges.
export const surfaceShadowGLSL=`
float localSurfaceOcclusion(vec3 world,vec3 worldNormal){
 vec4 projected=surfaceShadowMatrix*vec4(world+worldNormal*.012,1.);
 vec3 p=projected.xyz/projected.w;
 vec3 dx=dFdx(p),dy=dFdy(p);float det=dx.x*dy.y-dx.y*dy.x;
 vec2 gradient=vec2(0.);
 if(abs(det)>1e-12)gradient=vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det;
 if(surfaceShadowReady<.5||worldNormal.y<.35||any(lessThan(p,vec3(0.)))||any(greaterThan(p,vec3(1.))))return 0.;
#ifdef USE_SURFACE_OCCUPANCY
 if(texture2D(surfaceShadowOccupancy,p.xy).r<.5)return 0.;
#endif
 float depth=unpackRGBAToDepth(texture2D(surfaceShadowMap,p.xy));
 // Search across the penumbra as well as its centre. Otherwise pixels just
 // outside the silhouette collapse to a sharp one-texel edge.
 float separation=max(0.,p.z-depth),blockers=step(.000025,separation);
 separation*=blockers;
 for(int i=0;i<4;i++){
  float a=float(i)*2.39996323,r=sqrt((float(i)+.5)/4.);
  vec2 offset=vec2(cos(a),sin(a))*r*vec2(.32/96.,.32/40.);
  float z=unpackRGBAToDepth(texture2D(surfaceShadowMap,clamp(p.xy+offset,vec2(0.),vec2(1.))));
  float delta=p.z+dot(gradient,offset)-z;
  if(delta>.000025){separation+=delta;blockers+=1.;}
 }
 float gap=blockers>0.?separation/blockers*1099.:0.;
 vec2 radius=max(vec2(1.3/surfaceShadowSize),vec2(1./96.,1./40.)*min(.32,gap*.007));
 float shade=0.;
 for(int i=0;i<10;i++){
  float a=float(i)*2.39996323,r=sqrt((float(i)+.5)/10.);
  vec2 offset=vec2(cos(a),sin(a))*r*radius;
  float z=unpackRGBAToDepth(texture2D(surfaceShadowMap,clamp(p.xy+offset,vec2(0.),vec2(1.))));
  shade+=step(z+.000025,p.z+dot(gradient,offset));
 }
 float edge=min(min(p.x,1.-p.x),min(p.y,1.-p.y));
 return shade/10.*(1.-smoothstep(3.,11.,gap))*smoothstep(0.,.04,edge)*smoothstep(.35,.65,worldNormal.y);
}`;
export function patchSurfaceReceiver(material,uniforms){
 const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
 material.onBeforeCompile=(s,r)=>{
  compile.call(material,s,r);Object.assign(s.uniforms,uniforms);
  s.vertexShader='varying vec3 surfaceShadowWorld;\n'+s.vertexShader;
  s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`vec4 surfacePosition=vec4(transformed,1.);
#ifdef USE_BATCHING
 surfacePosition=batchingMatrix*surfacePosition;
#endif
#ifdef USE_INSTANCING
 surfacePosition=instanceMatrix*surfacePosition;
#endif
 surfaceShadowWorld=(modelMatrix*surfacePosition).xyz;
#include <project_vertex>`);
  s.fragmentShader='#define USE_SURFACE_OCCUPANCY\nuniform sampler2D surfaceShadowOccupancy;\nvarying vec3 surfaceShadowWorld;uniform sampler2D surfaceShadowMap;uniform mat4 surfaceShadowMatrix;uniform float surfaceShadowReady,surfaceShadowSize;\n'+s.fragmentShader;
  // packing is already included by standard/physical materials.
  s.fragmentShader=s.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,surfaceShadowGLSL+'\nvoid main() {');
  s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float surfaceOcclusion=localSurfaceOcclusion(surfaceShadowWorld,inverseTransformDirection(normal,viewMatrix));
 vec3 surfaceEmission=min(max(outgoingLight,vec3(0.)),totalEmissiveRadiance);
 outgoingLight=surfaceEmission+(outgoingLight-surfaceEmission)*(1.-surfaceOcclusion*.24);
#include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=>key+'-surface-silhouettes-v6';material.needsUpdate=true;
}
export function createSurfaceShadows(renderer,scene){
 const target=new T.WebGLRenderTarget(1024,1024,{minFilter:T.NearestFilter,magFilter:T.NearestFilter,depthBuffer:true});
 target.texture.name='local-character-and-prop-depth';
 const camera=new T.OrthographicCamera();configureShadowCamera(camera);
 const shadowScene=new T.Scene(),matrix=new T.Matrix4(),bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);
 const maskData=new Uint8Array(64*64),previousMask=new Uint8Array(64*64);
 const occupancy=new T.DataTexture(maskData,64,64,T.RedFormat);occupancy.magFilter=occupancy.minFilter=T.NearestFilter;occupancy.generateMipmaps=false;occupancy.needsUpdate=true;
 const uniforms={surfaceShadowOccupancy:{value:occupancy},surfaceShadowMap:{value:target.texture},surfaceShadowMatrix:{value:matrix},surfaceShadowReady:{value:0},surfaceShadowSize:{value:1024}};
 const patched=new WeakSet(),proxies=new WeakMap(),depths=new WeakMap(),instanceCache=new WeakMap(),updatedSkeletons=new Set();
 const stats={instanceTests:0,instanceUploads:0,skeletonUpdates:0,casters:0,occupiedCells:0,cpuMs:0};
 const unit=new T.Matrix4(),world=new T.Matrix4(),bounds=new T.Box3(),size=new T.Vector3(),center=new T.Vector3(),clear=new T.Color();
 const corners=Array.from({length:8},()=>new T.Vector3()),maskBounds=new T.Box3(),lightDirection=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),snapped=new T.Vector3(),offset=new T.Vector3();
 let sources=[],refresh=-Infinity,lastCapture=-Infinity,lastMode='',lastIndoor=false,nextCapture=-Infinity;
 const capturePosition=new T.Vector3();
 function discover(){
  sources=[];
  scene.traverse(o=>{
   if(!o.isMesh)return;
   const materials=Array.isArray(o.material)?o.material:[o.material];
   for(const m of materials)if(m?.isMeshStandardMaterial&&!m.transparent&&!patched.has(m)){patchSurfaceReceiver(m,uniforms);patched.add(m);}
   if((o.castShadow||o.isSkinnedMesh||o.geometry.attributes.campState)&&materials.some(m=>m.visible&&(!m.transparent||((o.isSkinnedMesh||o.userData.surfaceShadowTransparent)&&m.opacity>.2))&&m.colorWrite!==false))sources.push(o);
  });
  const live=new Set(sources);
  for(const p of [...shadowScene.children])if(!live.has(p.userData.surfaceSource)){
   shadowScene.remove(p);if(p.isInstancedMesh)p.dispose();proxies.delete(p.userData.surfaceSource);instanceCache.delete(p.userData.surfaceSource);
  }
 }
 function mark(geometry,transform,skin=false){
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  maskBounds.copy(geometry.boundingBox).applyMatrix4(transform);
  // Conservative envelope includes animated limb reach and the entire filter.
  maskBounds.expandByScalar(skin?3:.4);
  let minX=1,minY=1,maxX=0,maxY=0;
  for(let i=0;i<8;i++){
   const q=corners[i].set(i&1?maskBounds.max.x:maskBounds.min.x,i&2?maskBounds.max.y:maskBounds.min.y,i&4?maskBounds.max.z:maskBounds.min.z).applyMatrix4(matrix);
   minX=Math.min(minX,q.x);minY=Math.min(minY,q.y);maxX=Math.max(maxX,q.x);maxY=Math.max(maxY,q.y);
  }
  const x0=Math.max(0,Math.floor(minX*64)-1),x1=Math.min(63,Math.floor(maxX*64)+1),y0=Math.max(0,Math.floor(minY*64)-1),y1=Math.min(63,Math.floor(maxY*64)+1);
  for(let y=y0;y<=y1;y++)maskData.fill(255,y*64+x0,y*64+x1+1);
 }
 function stabilize(pos,sun,resolution){
  offset.copy(sun.position).sub(sun.target.position);lightDirection.copy(offset).normalize();
  right.crossVectors(new T.Vector3(0,1,0),lightDirection).normalize();up.crossVectors(lightDirection,right).normalize();
  const dx=(camera.right-camera.left)/resolution,dy=(camera.top-camera.bottom)/resolution;
  snapped.copy(right).multiplyScalar(Math.round(pos.dot(right)/dx)*dx).addScaledVector(up,Math.round(pos.dot(up)/dy)*dy).addScaledVector(lightDirection,pos.dot(lightDirection));
  camera.position.copy(snapped).add(offset);camera.lookAt(snapped);camera.updateMatrixWorld(true);
  matrix.copy(bias).multiply(camera.projectionMatrix).multiply(camera.matrixWorldInverse);
 }
 function visible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true;}
 function depthMaterial(material){
  if(Array.isArray(material))return material.map(depthMaterial);
  let d=depths.get(material);if(!d){d=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide,map:material.map,alphaMap:material.alphaMap,alphaTest:Math.max(material.alphaTest,material.transparent?.35:0)});depths.set(material,d);}return d;
 }
 function proxy(source){
  let p=proxies.get(source);if(p&&p.geometry!==source.geometry){shadowScene.remove(p);if(p.isInstancedMesh)p.dispose();p=null;}
  if(!p){
   const material=depthMaterial(source.material);
   p=source.isSkinnedMesh?new T.SkinnedMesh(source.geometry,material):source.isInstancedMesh?new T.InstancedMesh(source.geometry,material,64):new T.Mesh(source.geometry,material);
   p.matrixAutoUpdate=false;p.frustumCulled=!source.isSkinnedMesh;
   if(source.isSkinnedMesh){
    p.skeleton=source.skeleton;
    // The live rig owns its bind transform. Do not recompute it in this separate
    // scene (that would detach skinned shadows from animated passengers/cats).
    p.updateMatrixWorld=T.Mesh.prototype.updateMatrixWorld;
   }
   p.userData.surfaceSource=source;proxies.set(source,p);shadowScene.add(p);
  }
  p.visible=true;p.matrix.copy(source.matrixWorld);
  if(source.isSkinnedMesh){if(!updatedSkeletons.has(source.skeleton)){for(const bone of source.skeleton.bones)if(!bone.parent?.isBone)bone.updateWorldMatrix(true,true);source.skeleton.update();updatedSkeletons.add(source.skeleton);stats.skeletonUpdates++;}p.bindMatrix.copy(source.bindMatrix);p.bindMatrixInverse.copy(source.bindMatrixInverse);}
  if(source.morphTargetInfluences)p.morphTargetInfluences=source.morphTargetInfluences;
  return p;
 }
 function near(geometry,transform,pos,skinned=false){
  if(!geometry.boundingBox)geometry.computeBoundingBox();bounds.copy(geometry.boundingBox).applyMatrix4(transform);bounds.getSize(size);bounds.getCenter(center);
  if(center.distanceToSquared(pos)>30**2)return false;
  if(skinned)return true;
  // Keep large architectural shells out: they otherwise mask every small actor
  // at dusk. Thin wide deck/roof slabs are receivers, not local prop silhouettes.
  return size.y>.08&&size.y<24&&size.x<24&&size.z<24&&!(size.y<.6&&Math.max(size.x,size.z)>size.y*10);
 }
 return {target,camera,shadowScene,uniforms,stats,
  async prepare(pos,sun,time,mode){
   discover();refresh=time+.5;this.update(pos,sun,time,mode);
   // Compile skinned depth variants while the loading screen is still visible.
   for(const source of sources)if(source.isSkinnedMesh){source.updateWorldMatrix(true,true);source.updateMatrixWorld(true);proxy(source);}
   if(renderer.compileAsync)await renderer.compileAsync(shadowScene,camera);
  },
  update(pos,sun,time,mode='high',enabled=true,indoor=false){
   if(!enabled||!sun){uniforms.surfaceShadowReady.value=0;stats.rendered=false;stats.cpuMs=stats.instanceUploads=0;return;}
   const cadence=mode==='low'?1/15:1/20;
   if(uniforms.surfaceShadowReady.value&&mode===lastMode&&indoor===lastIndoor&&time>=lastCapture&&time<nextCapture-1e-6&&capturePosition.distanceToSquared(pos)<16){
    stats.instanceTests=stats.instanceUploads=stats.skeletonUpdates=0;stats.cpuMs=0;stats.rendered=false;return;
   }
   stats.rendered=true;
   const started=performance.now();stats.instanceTests=stats.instanceUploads=stats.skeletonUpdates=stats.casters=0;updatedSkeletons.clear();maskData.fill(0);
   if(time>=refresh||time<refresh-1){refresh=time+.5;discover();}
   const resolution=mode==='low'?768:mode==='max'?1536:1024;
   if(target.width!==resolution){target.setSize(resolution,resolution);uniforms.surfaceShadowSize.value=resolution;}
   stabilize(pos,sun,resolution);
   for(const p of shadowScene.children)p.visible=false;
   for(const source of sources){
    if((indoor&&!source.userData.interiorSupplyShadow)||!visible(source))continue;
    source.updateWorldMatrix(true,false);
    // SkinnedMesh refreshes bindMatrixInverse in updateMatrixWorld, not in
    // Object3D.updateWorldMatrix. Keep moving rigs in the current frame.
    if(source.isSkinnedMesh)source.updateMatrixWorld(true);
    if(source.isInstancedMesh){
     let cache=instanceCache.get(source);
     const changed=!cache||cache.version!==source.instanceMatrix.version||cache.count!==source.count||cache.geometry!==source.geometry||!cache.matrix.equals(source.matrixWorld)||cache.position.distanceToSquared(pos)>4;
     if(changed){
      const selected=[];
      for(let i=0;i<source.count&&selected.length<64;i++){
       stats.instanceTests++;source.getMatrixAt(i,unit);world.multiplyMatrices(source.matrixWorld,unit);
       if(near(source.geometry,world,pos))selected.push(i);
      }
      cache={version:source.instanceMatrix.version,count:source.count,geometry:source.geometry,matrix:source.matrixWorld.clone(),position:pos.clone(),selected};instanceCache.set(source,cache);
     }
     if(!cache.selected.length)continue;
     const p=proxy(source);
     if(changed){
      for(let j=0;j<cache.selected.length;j++){source.getMatrixAt(cache.selected[j],unit);p.setMatrixAt(j,unit);}
      p.count=cache.selected.length;p.instanceMatrix.needsUpdate=true;p.computeBoundingSphere();stats.instanceUploads++;
     }
     for(const i of cache.selected){source.getMatrixAt(i,unit);world.multiplyMatrices(source.matrixWorld,unit);mark(source.geometry,world);}
     stats.casters+=cache.selected.length;
    }else if(near(source.geometry,source.matrixWorld,pos,source.isSkinnedMesh)){
     proxy(source);mark(source.geometry,source.matrixWorld,source.isSkinnedMesh);stats.casters++;
    }
   }
   let maskChanged=false;stats.occupiedCells=0;
   for(let i=0;i<maskData.length;i++){if(maskData[i])stats.occupiedCells++;if(maskData[i]!==previousMask[i])maskChanged=true;}
   if(maskChanged){previousMask.set(maskData);occupancy.needsUpdate=true;}
   const previous=renderer.getRenderTarget(),cubeFace=renderer.getActiveCubeFace?.()??0,mip=renderer.getActiveMipmapLevel?.()??0,shadowEnabled=renderer.shadowMap.enabled,alpha=renderer.getClearAlpha(),auto=renderer.autoClear;
   renderer.getClearColor(clear);
   try{renderer.shadowMap.enabled=false;renderer.autoClear=true;renderer.setRenderTarget(target);renderer.setClearColor(0xffffff,1);renderer.render(shadowScene,camera);uniforms.surfaceShadowReady.value=1;lastCapture=time;nextCapture=time+cadence;lastMode=mode;lastIndoor=indoor;capturePosition.copy(pos);stats.refreshHz=1/cadence;}
   finally{renderer.setRenderTarget(previous,cubeFace,mip);renderer.setClearColor(clear,alpha);renderer.shadowMap.enabled=shadowEnabled;renderer.autoClear=auto;stats.cpuMs=performance.now()-started;}
  }
 };
}
