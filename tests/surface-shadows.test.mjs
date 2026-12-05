import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createSurfaceShadows,patchSurfaceReceiver} from '../dist/surface-shadows.js';
import {followPlayerShadow} from '../dist/player-shadows.js';
const scene=new T.Scene(),sun=new T.DirectionalLight(),pos=new T.Vector3(310,12,-170);scene.add(sun,sun.target);followPlayerShadow(sun,pos);
let target=null,clear=new T.Color(.1,.2,.3),alpha=.4,draws=0;
const renderer={shadowMap:{enabled:true},autoClear:false,getRenderTarget:()=>target,setRenderTarget:t=>target=t,getClearAlpha:()=>alpha,getClearColor:c=>c.copy(clear),setClearColor(c,a){clear.set(c);alpha=a;},clear(){},render(s,c){draws++;s.updateMatrixWorld(true);assert(c.isOrthographicCamera);}};
const system=createSurfaceShadows(renderer,scene),mat=new T.MeshStandardMaterial();
const deck=new T.Mesh(new T.BoxGeometry(40,.3,30),mat);deck.position.copy(pos).add(new T.Vector3(0,-.15,0));deck.castShadow=deck.receiveShadow=true;scene.add(deck);
const actor=new T.Mesh(new T.BoxGeometry(.5,1.8,.3),mat);actor.castShadow=true;actor.position.copy(pos).add(new T.Vector3(0,.9,0));scene.add(actor);
const city=new T.Mesh(new T.BoxGeometry(50,200,50),mat);city.castShadow=true;city.position.copy(pos).add(new T.Vector3(-40,50,0));scene.add(city);
const crates=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat,2);crates.castShadow=true;const transform=new T.Matrix4();crates.setMatrixAt(0,transform.makeTranslation(pos.x+3,pos.y+.5,pos.z));crates.setMatrixAt(1,transform.makeTranslation(10000,0,0));scene.add(crates);
system.update(pos,sun,0);assert.equal(draws,1);assert.equal(system.uniforms.surfaceShadowReady.value,1);
const casters=system.shadowScene.children.filter(o=>o.visible);assert.equal(casters.length,2,'actor and local props only; city/deck cannot fill their depth map');assert.equal(casters.find(o=>o.isInstancedMesh).count,1,'far instances excluded');
assert.equal(target,null);assert(renderer.shadowMap.enabled);assert(!renderer.autoClear);assert.equal(alpha,.4);assert(clear.equals(new T.Color(.1,.2,.3)));
actor.position.x+=2;system.update(pos,sun,.1);const copy=system.shadowScene.children.find(o=>o.geometry===actor.geometry);assert.equal(copy.matrix.elements[12],actor.position.x,'moving caster follows live transform');
actor.visible=false;system.update(pos,sun,.2);assert(!copy.visible,'hidden/dead LODs do not leave stale shadows');
// A real skinned mesh shares the live skeleton but retains the original bind
// matrices in the independent depth scene, including a translated parent rig.
const rig=new T.Group();rig.position.copy(pos);scene.add(rig);
const geo=new T.BoxGeometry(.4,1,.3),skinIndex=new Uint16Array(geo.attributes.position.count*4),weights=new Float32Array(skinIndex.length);for(let i=0;i<weights.length;i+=4)weights[i]=1;
geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(skinIndex,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
const bone=new T.Bone(),skinned=new T.SkinnedMesh(geo,mat);skinned.add(bone);rig.add(skinned);rig.updateMatrixWorld(true);skinned.bind(new T.Skeleton([bone]));bone.position.y=1;system.update(pos,sun,1);
const skinCopy=system.shadowScene.children.find(o=>o.isSkinnedMesh);assert(skinCopy);assert.equal(skinCopy.skeleton,skinned.skeleton);assert.deepEqual(skinCopy.bindMatrixInverse.elements,skinned.bindMatrixInverse.elements);assert.deepEqual(skinCopy.matrixWorld.elements,skinned.matrixWorld.elements);
rig.position.x+=3;system.update(pos,sun,1.1);assert.deepEqual(skinCopy.bindMatrixInverse.elements,skinned.matrixWorld.clone().invert().elements,'moving rig uses the current bind inverse without a one-frame lag');
const before=renderer.render;renderer.render=()=>{throw Error('draw failure');};assert.throws(()=>system.update(pos,sun,2));assert.equal(target,null);assert(renderer.shadowMap.enabled);assert(!renderer.autoClear);renderer.render=before;
system.update(pos,sun,3,'low');assert.equal(system.target.width,768);system.update(pos,sun,4,'max');assert.equal(system.target.width,1536);system.update(pos,sun,5,'max',false);assert.equal(system.uniforms.surfaceShadowReady.value,0);
let hook=false;const receiver=new T.MeshStandardMaterial();receiver.onBeforeCompile=()=>hook=true;patchSurfaceReceiver(receiver,system.uniforms);const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};receiver.onBeforeCompile(shader,renderer);assert(hook);assert(shader.fragmentShader.includes('localSurfaceOcclusion'));assert.equal(shader.uniforms.surfaceShadowMap,system.uniforms.surfaceShadowMap);
console.log('PASS isolated actor/prop depth, moving/skinned/instanced casters, no stale silhouettes, material composition, quality tiers and render-state restoration');

// Static batches should not rescan or upload thousands of unchanged matrices.
const busyScene=new T.Scene(),batch=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat,10000);batch.castShadow=true;
for(let i=0;i<batch.count;i++)batch.setMatrixAt(i,transform.makeTranslation(i<120?(i%12)-6:10000+i,1,Math.floor(i/12)%10));busyScene.add(batch);
const busy=createSurfaceShadows(renderer,busyScene),origin=new T.Vector3();followPlayerShadow(sun,origin);
busy.update(origin,sun,0);assert.equal(busy.stats.instanceTests,64);assert.equal(busy.stats.instanceUploads,1);
const batchProxy=busy.shadowScene.children[0],version=batchProxy.instanceMatrix.version;
for(let i=1;i<=60;i++)busy.update(origin,sun,i/60);
assert.equal(busy.stats.instanceTests,0);assert.equal(busy.stats.instanceUploads,0);assert.equal(batchProxy.instanceMatrix.version,version);
assert(busy.stats.occupiedCells>0&&busy.stats.occupiedCells<4096,'coverage stays conservative but does not mark unrelated floor');
batch.setMatrixAt(0,transform.makeTranslation(4,1,3));batch.instanceMatrix.needsUpdate=true;busy.update(origin,sun,2);assert.equal(busy.stats.instanceUploads,1,'moving prop invalidates cached transforms immediately');
for(const mode of ['high','max']){
 busy.update(origin,sun,3,mode);const point=new T.Vector3(2,1,3),beforeUV=point.clone().applyMatrix4(busy.uniforms.surfaceShadowMatrix.value);
 const axis=new T.Vector3().crossVectors(new T.Vector3(0,1,0),sun.position.clone().sub(sun.target.position).normalize()).normalize(),step=96/busy.target.width;
 busy.update(axis.clone().multiplyScalar(step*.2),sun,3.1,mode);const afterUV=point.clone().applyMatrix4(busy.uniforms.surfaceShadowMatrix.value);
 assert(Math.abs(beforeUV.x-afterUV.x)<1e-10,'sub-texel movement does not move the local shadow grid');
 busy.update(axis.clone().multiplyScalar(step*1.2),sun,3.2,mode);const nextUV=point.clone().applyMatrix4(busy.uniforms.surfaceShadowMatrix.value);
 assert(Math.abs(Math.abs(nextUV.x-beforeUV.x)*busy.target.width-1)<1e-8,'camera advances exactly one local-map texel');
}
console.log('PASS 10,000-instance cache: zero steady-state rescans/uploads, immediate motion invalidation and stable Default/Max shadow grids');

busyScene.remove(batch);busy.update(origin,sun,10);assert.equal(busy.shadowScene.children.length,0,'streamed-out source releases its proxy instead of growing the shadow scene');
console.log('PASS streamed prop proxy cleanup');

const budgetScene=new T.Scene(),budget=createSurfaceShadows(renderer,budgetScene);const startDraws=draws;
for(let frame=0;frame<=60;frame++)budget.update(origin,sun,frame/60,'high');
assert.equal(draws-startDraws,21,'60 FPS gameplay performs at most 20 scheduled local captures per second plus initialization');
const savedMatrix=budget.uniforms.surfaceShadowMatrix.value.clone(),savedTexture=budget.uniforms.surfaceShadowMap.value,beforeSkip=draws;
budget.update(new T.Vector3(.1,0,0),sun,1.001,'high');assert.equal(draws,beforeSkip);assert(budget.uniforms.surfaceShadowMatrix.value.equals(savedMatrix));assert.equal(budget.uniforms.surfaceShadowMap.value,savedTexture,'reuse image and projection as one coherent capture');
budget.update(new T.Vector3(10,0,0),sun,1.002,'high');assert.equal(draws,beforeSkip+1,'teleport refreshes immediately');
budget.update(origin,sun,0,'high');assert.equal(draws,beforeSkip+2,'clock reset refreshes immediately');
budget.update(origin,sun,0,'high',false);const disabledDraws=draws;assert.equal(budget.uniforms.surfaceShadowReady.value,0);
budget.update(origin,sun,.001,'high');assert.equal(draws,disabledDraws+1,'re-entry refreshes immediately');assert.equal(budget.target.width,1024);
console.log('PASS 20 Hz capture budget, coherent skipped frames, immediate teleport/clock reset/re-entry, and reduced Default target');

const {createCrownPantry}=await import('../dist/crown-pantry.js');
const {addLibertyCargo}=await import('../dist/liberty-cargo.js');
const supplyScene=new T.Scene(),room=new T.Group(),pier=new T.Group();supplyScene.add(room,pier);
const pantry=createCrownPantry(room,0);addLibertyCargo(pier,{z:0,height:0});
const supplies=createSurfaceShadows(renderer,supplyScene);followPlayerShadow(sun,origin);
supplies.update(origin,sun,0,'high',true,true);
const visibleSupplies=()=>supplies.shadowScene.children.filter(p=>p.visible).map(p=>p.userData.surfaceSource);
assert.equal(visibleSupplies().filter(o=>o.userData.surfaceShadowTransparent).length,3,'all three transparent jug shells cast');
assert(visibleSupplies().some(o=>o.isInstancedMesh&&o.count===12),'food tins cast');
assert(visibleSupplies().some(o=>o.geometry.attributes.color),'food carton casts');
assert(visibleSupplies().every(o=>o.userData.interiorSupplyShadow),'interior pass excludes external cargo');
const jug=pantry.nearest(new T.Vector3(-2.48,0,2.95));pantry.use(jug);
supplies.update(origin,sun,.1,'high',true,true);
assert.equal(visibleSupplies().filter(o=>o.userData.surfaceShadowTransparent).length,2,'consumed jug shadow disappears');
supplies.update(origin,sun,.101,'high',true,false);
assert(visibleSupplies().some(o=>o.parent===pier),'futuristic cargo casts immediately on exiting');
console.log('PASS transparent jugs, food carton/tins, consumed supplies and exterior futuristic container shadows');
