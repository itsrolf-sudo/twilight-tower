import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createCityReflectionProbe} from '../dist/city-reflection-probe.js';
import {graphicsPresets} from '../dist/graphics-presets.js';
import {cinematicWaterFragment} from '../dist/cinematic-water.js';
import {calibrateCharacterMaterials,weatherDockMetal} from '../dist/material-finish.js';
let calls=0,target=null;const renderer={coordinateSystem:T.WebGLCoordinateSystem,toneMapping:T.ACESFilmicToneMapping,xr:{enabled:false},getRenderTarget:()=>target,setRenderTarget(t){target=t;},render(scene,camera){calls++;assert(camera.isPerspectiveCamera);assert.equal(scene.children.filter(c=>c.isInstancedMesh).length,1);}};
const material={uniforms:{cityReady:{value:0},cityReflection:{value:null}}},buildings=[{x:10,z:10,w:30,d:40,h:120}],probe=createCityReflectionProbe(renderer,buildings,material),pos=new T.Vector3();
for(let i=0;i<5;i++){probe.update(pos,i,true);assert.equal(material.uniforms.cityReady.value,0,'partial cube must stay hidden');}
probe.update(pos,5,true);assert.equal(calls,6);assert.equal(material.uniforms.cityReady.value,1);assert.equal(renderer.toneMapping,T.ACESFilmicToneMapping);assert.equal(target,null);
for(let i=0;i<120;i++)probe.update(pos,i,true);assert.equal(calls,6,'no recurring reflection draws while stationary');
probe.update(new T.Vector3(350,0,0),130,true);assert.equal(calls,7,'only one small proxy face per frame');
probe.setQuality('max');assert.equal(material.uniforms.cityReady.value,0);for(let i=0;i<6;i++)probe.update(pos,i,true);assert.equal(material.uniforms.cityReflection.value.image[0].width,256);
probe.update(pos,8,false);assert.equal(material.uniforms.cityReady.value,0);
assert(!cinematicWaterFragment.includes('sampler2D reflection'));assert(cinematicWaterFragment.includes('tonemapping_fragment'));
assert.deepEqual(Object.keys(graphicsPresets),['low','high','max']);assert(!graphicsPresets.low.reflections);assert(graphicsPresets.max.pixelRatio>graphicsPresets.high.pixelRatio);
const root=new T.Group(),mat=new T.MeshStandardMaterial({roughness:1}),mesh=new T.Mesh(new T.BoxGeometry(),mat);root.add(mesh);const original=mesh.geometry;calibrateCharacterMaterials(root);assert.equal(mesh.geometry,original);assert.equal(mat.roughness,.92);
weatherDockMetal(mat);const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};mat.onBeforeCompile(shader);assert(shader.fragmentShader.includes('corrosion'));
console.log('PASS cached double-buffered reflection schedule, proxy-only draws, tier scaling, tone-map restoration and material-only character changes');
