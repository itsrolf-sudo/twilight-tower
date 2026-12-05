import {collapseHashGLSL} from './city-collapse.js';
import {oceanUniforms} from './render-settings.js';
import {createHarborReflections,bakeHarborReflection} from './harbor-reflections.js';
import {createPoliceReflections} from './police-reflections.js';
import {mergeGeometries} from './vendor/utils/BufferGeometryUtils.js';
import {reflectionFootprints} from './reflection-footprints.js';
import {ruinedReflectionSteps} from './ruin-reflections.js';
import {skylineLandmarks} from './skyline-visibility.js';
import {landmarkReflectionGeometry} from './landmark-reflection-geometry.js';
import * as T from './vendor/three.module.js';
import {createSky} from './sky.js';
const mirrorLook=new T.Vector3(),horizonAnchor=new T.Vector3();
export function mirrorWaterCamera(source,target,matrix=new T.Matrix4(),size=0){source.updateMatrixWorld();target.copy(source,false);target.position.copy(source.position);target.position.y=-source.position.y;const direction=source.getWorldDirection(mirrorLook);direction.y=-direction.y;target.up.copy(source.up);target.up.y=-target.up.y;target.lookAt(direction.add(target.position));target.updateMatrixWorld(true);
 if(size){
  // Fix the angular pixel grid to a harbor bearing. The sampling matrix gets
  // the identical subpixel offset, so nearby objects retain exact parallax.
  const look=target.getWorldDirection(horizonAnchor);
  const bearing=Math.round(Math.atan2(look.x,look.z)/(Math.PI/4))*Math.PI/4;
  horizonAnchor.set(Math.sin(bearing),0,Math.cos(bearing)).multiplyScalar(1000).add(target.position).project(target);
  if(Math.abs(horizonAnchor.y)<2){
   const e=target.projectionMatrix.elements;
   for(const [i,v] of [[8,horizonAnchor.x],[9,horizonAnchor.y]]){
    const pixel=(v*.5+.5)*size;e[i]-=(Math.round(pixel)-pixel)*2/size;
   }
   target.projectionMatrixInverse.copy(target.projectionMatrix).invert();
  }
 }
 return matrix.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(target.projectionMatrix).multiply(target.matrixWorldInverse);}
export function createCityReflectionProbe(renderer,buildings,material){
 const scene=new T.Scene(),sky=createSky(null,true);sky.material.uniforms.cloudOctaves.value=2;scene.add(sky);scene.fog=new T.FogExp2(0x515564,.00022);
 const clip=[new T.Plane(new T.Vector3(0,1,0),0)],facade=new T.MeshBasicMaterial({color:0x26303d,fog:true,clippingPlanes:clip,side:T.DoubleSide}),landmarkMaterial=new T.MeshBasicMaterial({vertexColors:true,fog:true,clippingPlanes:clip});
 // Slightly subdue architecture in the ocean capture, in linear light.
 const cityGain=.88;
 const skylineSurface=facade.clone();skylineSurface.color.setScalar(cityGain);skylineSurface.vertexColors=true;
 landmarkMaterial.color.multiplyScalar(cityGain);
 const ruinSurface=facade.clone();ruinSurface.color.multiplyScalar(cityGain);
 // Fade architectural contrast in the mirror capture, using the distance to
 // the reflected facade. Alpha still records opaque coverage for sun occlusion.
 for(const proxy of [skylineSurface,landmarkMaterial,ruinSurface]){
  proxy.customProgramCacheKey=()=>proxy===skylineSurface?'mirror-powered-windows-v1':'mirror-haze-v1';
  proxy.onBeforeCompile=shader=>{
   if(proxy===skylineSurface){
    shader.vertexShader='attribute vec4 mirrorWindowGrid;attribute vec3 mirrorWindowShape;varying vec4 reflectedWindow;varying vec3 reflectedOpening;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nreflectedWindow=mirrorWindowGrid;reflectedOpening=mirrorWindowShape;');
    shader.fragmentShader=collapseHashGLSL+'\nvarying vec4 reflectedWindow;varying vec3 reflectedOpening;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec2 cell=fract(reflectedWindow.xy),aa=max(fwidth(reflectedWindow.xy),vec2(.001)),lo=(1.-reflectedOpening.xy)*.5,hi=1.-lo;
     vec2 opening=smoothstep(lo-aa,lo+aa,cell)*(1.-smoothstep(hi-aa,hi+aa,cell));
     float powered=step(.975,collapseHash(reflectedWindow.xy,reflectedWindow.w))*step(0.,reflectedOpening.z)*reflectedWindow.z;
     diffuseColor.rgb+=vec3(.35,.18,.065)*opening.x*opening.y*powered;
    `);
   }
   const varying='varying vec4 skylineAir;\n';
   shader.vertexShader=varying+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
    vec2 bearing=(modelMatrix*vec4(transformed,1.)).xz-cameraPosition.xz;
    float range=length(bearing);
    float sunward=max(dot(bearing/max(1.,range),vec2(-.37139,-.92848)),0.);
    vec3 ambient=mix(vec3(.137,.109,.137),vec3(.22,.145,.142),sunward*sunward);
    skylineAir=vec4(ambient,.86*smoothstep(90.,910.,range));`);
   shader.fragmentShader=varying+shader.fragmentShader.replace('#include <fog_fragment>',`#include <fog_fragment>
    gl_FragColor.rgb=mix(gl_FragColor.rgb,skylineAir.rgb,skylineAir.a);`);
  };
 }
 const mesh=new T.Mesh(new T.BufferGeometry(),skylineSurface);mesh.visible=false;scene.add(mesh);
 // Half-size capture at render cadence: same pixel throughput at 60 FPS as
 // the former full-size 15 Hz capture, without stale-view parallax blending.
 const localDocks=[];
 let fishing=null,fishingReflection=null;
 let harbor=null,localOnly=false,police=null,raftSource=null,raftReflection=null;
 let qualitySize=192,resolutionOverride=0,nextResolutionCheck=0;
 let ruins=null,landmarks=null,lastX=Infinity,lastZ=Infinity,nextRefresh=0,nextLandmarkCheck=0,signature='',size=192,hasFrame=false,capturedAt=-Infinity,pending=null;
 const target=new T.WebGLRenderTarget(size,size,{minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,depthBuffer:true});
 const localFrustum=new T.Frustum(),localProjection=new T.Matrix4();
 const camera=new T.PerspectiveCamera(),captureMatrix=new T.Matrix4(),lastView=new T.Matrix4(),lastProjection=new T.Matrix4();
 function refresh(pos,time){const roots=skylineLandmarks(),names=new Set(roots.map(r=>r.name));if(!localOnly&&(time>=nextLandmarkCheck||time<capturedAt)){nextLandmarkCheck=time+1;const current=roots.map(r=>{let n=0;r.traverse(o=>{if(o.geometry)n+=o.geometry.id;});return n;}).join(',');if(current!==signature){signature=current;const geometry=landmarkReflectionGeometry();if(geometry){if(landmarks){scene.remove(landmarks);landmarks.geometry.dispose();}landmarks=new T.Mesh(geometry,landmarkMaterial);scene.add(landmarks);}}
 }
 if(!pending&&Math.hypot(pos.x-lastX,pos.z-lastZ)>=180){lastX=pos.x;lastZ=pos.z;pending=rebuild(pos.clone(),names);}
 }
 function* rebuild(pos,names){
 const data=localOnly?{geometry:null,included:new Set()}:yield* ruinedReflectionSteps(buildings,pos);
 yield;
 const selected=localOnly?[]:buildings.filter(b=>!names.has(b.landmark)&&!data.included.has(b)&&(b.x-pos.x)**2+(b.z-pos.z)**2<=2400**2&&b.h>=8).sort((a,b)=>((a.x-pos.x)**2+(a.z-pos.z)**2)-((b.x-pos.x)**2+(b.z-pos.z)**2)).slice(0,2048);
 // Preserve both waterfront blockers and the tallest silhouette behind each
 // bearing when the detailed neighborhood budget runs out at harbor distances.
 const near=new Set(selected),bins=localOnly?128:512,front=new Array(bins),top=new Array(bins);
 const depths=new Float64Array(bins).fill(Infinity),heights=new Float64Array(bins);
 let scanned=0;
 for(const b of buildings){
  if(++scanned%256===0)yield;
  if(near.has(b)||(!localOnly&&names.has(b.landmark))||data.included.has(b)||b.h<8)continue;
  const dx=b.x-pos.x,dz=b.z-pos.z,d=Math.hypot(dx,dz);
  if(d<1||d>18000)continue;
  const unit=bins/(2*Math.PI),mid=Math.atan2(dx,dz)*unit;
  const radius=Math.atan2(Math.max(b.w||12,b.d||12)*.5,d)*unit;
  for(let j=Math.round(mid-radius);j<=Math.round(mid+radius);j++){
   const bin=(j%bins+bins)%bins;
   if(d<depths[bin]){depths[bin]=d;front[bin]=b;}
   if(b.h/d>heights[bin]){heights[bin]=b.h/d;top[bin]=b;}
  }
 }
 for(const b of new Set([...front,...top]))if(b)selected.push(b);
 const parts=[];
 for(let i=0;i<selected.length;i+=64){parts.push(reflectionFootprints(selected.slice(i,i+64)));yield;}
 const geometry=parts.length?mergeGeometries(parts,false):new T.BufferGeometry();parts.forEach(g=>g.dispose());
 // Atomic replacement: keep the complete previous skyline throughout rebuilding.
 if(ruins){scene.remove(ruins);ruins.geometry.dispose();}
 ruins=data.geometry?new T.Mesh(data.geometry,ruinSurface):null;if(ruins)scene.add(ruins);
 mesh.geometry.dispose();mesh.geometry=geometry;mesh.visible=parts.length>0;mesh.frustumCulled=true;mesh.layers.set(localOnly?1:0);
 }

 return {
  setHarbor(vehicles,tender,pier){if(!harbor)harbor=createHarborReflections(scene,clip,vehicles,tender,pier);},
  setArrival(raft,dock){
   if(raftSource)return;
   // Reuse the authored distant hull silhouette, batched once in raft-local space.
   const level=raft.mesh.children.find(o=>o.isLOD).levels.at(-1).object;
   // The reflection material uses a uniform color. Merge only vertex positions
   // so painted steel can share the same silhouette as unpainted hull parts.
   const parts=level.children.map(({geometry})=>{
    const positions=new T.BufferGeometry().setAttribute('position',geometry.getAttribute('position'));
    return geometry.index?positions.setIndex(geometry.index).toNonIndexed():positions;
   });
   const geometry=mergeGeometries(parts,false);
   raftReflection=new T.Mesh(geometry,new T.MeshBasicMaterial({color:0x344147,clippingPlanes:clip}));
   raftReflection.layers.enable(1);raftReflection.matrixAutoUpdate=false;
   scene.add(raftReflection);
   const {x,z,w,d,height}=dock.plan;
   const deck=new T.Mesh(new T.BoxGeometry(w,.4,d),facade);
   deck.layers.enable(1);deck.position.set(x,height-.2,z);scene.add(deck);
   raftSource=raft.mesh;
  },
  setDock(source){
   if(!source||localDocks.some(d=>d.source===source))return;
   const meshes=[];source.traverse(o=>{if(o.isMesh&&!o.material.transparent)meshes.push(o);});
   const proxy=new T.Mesh(bakeHarborReflection(source,meshes,true),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,clippingPlanes:clip}));
   proxy.name='local-dock-reflection';proxy.layers.enable(1);proxy.matrixAutoUpdate=false;scene.add(proxy);localDocks.push({source,proxy});
  },
  setFishing(boat){
   if(fishingReflection)return;
   fishing=boat.mesh;fishingReflection=new T.Group();fishingReflection.name='fishing-boat-reflection';fishingReflection.frustumCulled=false;
   const model=boat.reflectionModel.clone(true);model.visible=true;
   model.traverse(o=>{o.layers.enable(1);if(o.isMesh)o.material=new T.MeshBasicMaterial({map:o.material.map,color:o.material.color.clone().multiplyScalar(.55),side:T.DoubleSide,clippingPlanes:clip});});
   fishingReflection.add(model);fishingReflection.layers.enable(1);fishingReflection.matrixAutoUpdate=false;scene.add(fishingReflection);
  },
  setPolice(boats){if(!police&&boats?.length)police=createPoliceReflections(scene,boats,clip);},
  async prepare(pos,time,view){
   refresh(pos,time);
   while(pending){const deadline=performance.now()+3;do{if(pending.next().done){pending=null;break;}}while(performance.now()<deadline);if(pending)await new Promise(resolve=>setTimeout(resolve,0));}
   mirrorWaterCamera(view,camera,captureMatrix,size);
   camera.layers.set(localOnly?1:0);
   const clipping=renderer.localClippingEnabled,tone=renderer.toneMapping;
   try{renderer.localClippingEnabled=true;renderer.toneMapping=T.NoToneMapping;await renderer.compileAsync(scene,camera);}finally{renderer.localClippingEnabled=clipping;renderer.toneMapping=tone;}
   this.update(pos,time,true,view);
  },
  setQuality(mode){if(localOnly!==(mode==='low')){pending=null;lastX=Infinity;nextRefresh=0;}localOnly=mode==='low';const n=mode==='max'?384:mode==='low'?128:192;qualitySize=n;if(n!==size){size=n;target.setSize(n,n);material.uniforms.reflectionTexel?.value.set(1/n,1/n);hasFrame=false;material.uniforms.cityReady.value=0;}},
  setResolution(requested){resolutionOverride=requested;const n=requested||qualitySize;if(n!==size){size=n;target.setSize(n,n);material.uniforms.reflectionTexel?.value.set(1/n,1/n);hasFrame=false;material.uniforms.cityReady.value=0;}},
  update(pos,time,enabled,view){
   scene.fog.density=.00022*oceanUniforms.atmosphereScale.value;
   if(!resolutionOverride&&time>=nextResolutionCheck){
    nextResolutionCheck=time+6;const measured=renderer.userData?.gpuTiming?.results.reflection;
    if(measured?.samples>=4){const levels=[128,192,256,384],index=levels.indexOf(size);let n=size;
     if(measured.lastMs>2.5)n=levels[Math.max(0,index-1)];
     else if(measured.lastMs<.65)n=Math.min(qualitySize,levels[Math.min(levels.length-1,index+1)]);
     if(n!==size){size=n;target.setSize(n,n);material.uniforms.reflectionTexel?.value.set(1/n,1/n);hasFrame=false;}
    }
   }
   if(!enabled||!view){material.uniforms.cityReady.value=0;hasFrame=false;return;}
   if(pending){const deadline=performance.now()+2;for(let steps=0;steps<4&&performance.now()<deadline;steps++){if(pending.next().done){pending=null;break;}}}
   view.updateMatrixWorld(true);
   const moved=!lastView.equals(view.matrixWorld)||!lastProjection.equals(view.projectionMatrix);
   // Never reuse an old camera capture while the intro, raft or aim camera moves.
   if(hasFrame&&!moved&&time>=capturedAt&&time-capturedAt<1/15)return;
   if(time>=nextRefresh||time<capturedAt){refresh(pos,time);nextRefresh=time+1/15;}
   const matrix=mirrorWaterCamera(view,camera,captureMatrix,size);camera.layers.set(localOnly?1:0);police?.update(camera);harbor?.update(view);
   for(const {source,proxy}of localDocks){source.updateWorldMatrix(true,false);proxy.matrix.copy(source.matrixWorld);proxy.matrixWorldNeedsUpdate=true;proxy.visible=source.visible&&view.position.distanceToSquared(source.position)<300*300;}
   if(fishingReflection){
    fishing.updateWorldMatrix(true,false);fishingReflection.matrix.copy(fishing.matrixWorld);
    fishingReflection.matrixWorldNeedsUpdate=true;fishingReflection.visible=fishing.visible&&view.position.distanceToSquared(fishing.position)<420*420;
   }
   if(raftReflection){
    raftSource.updateWorldMatrix(true,false);
    raftReflection.matrix.copy(raftSource.matrixWorld);
    raftReflection.matrixWorldNeedsUpdate=true;
    raftReflection.visible=raftSource.visible&&view.position.distanceToSquared(raftSource.position)<350*350;
   }
   if(localOnly){
    localFrustum.setFromProjectionMatrix(localProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    let visible=false;
    for(const object of scene.children){
     if(!object.visible||!object.layers.test(camera.layers))continue;
     object.updateWorldMatrix(true,false);
     if(!object.frustumCulled||localFrustum.intersectsObject(object)){visible=true;break;}
    }
    if(!visible){material.uniforms.cityReady.value=0;hasFrame=false;return;}
   }
   sky.position.copy(camera.position);sky.material.uniforms.skyTime.value=time;
   const oldTarget=renderer.getRenderTarget(),tone=renderer.toneMapping,xr=renderer.xr.enabled,clipping=renderer.localClippingEnabled;
   const clearAlpha=localOnly?renderer.getClearAlpha():0;
   try{
    if(localOnly)renderer.setClearAlpha(0);
    renderer.xr.enabled=false;renderer.toneMapping=T.NoToneMapping;renderer.localClippingEnabled=true;
    renderer.setRenderTarget(target);renderer.userData?.gpuTiming?.begin('reflection');try{renderer.render(scene,camera);}finally{renderer.userData?.gpuTiming?.end('reflection');}
    material.uniforms.reflection.value=target.texture;material.uniforms.texMatrix.value.copy(matrix);material.uniforms.cityReady.value=1;
    capturedAt=time;hasFrame=true;lastView.copy(view.matrixWorld);lastProjection.copy(view.projectionMatrix);
   }finally{if(localOnly)renderer.setClearAlpha(clearAlpha);renderer.setRenderTarget(oldTarget);renderer.toneMapping=tone;renderer.xr.enabled=xr;renderer.localClippingEnabled=clipping;}
  }
 };
}
