import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {addDockDetail} from '../dist/harbor-platform.js';
import {createCityReflectionProbe} from '../dist/city-reflection-probe.js';
const world=new T.Scene(),dock=addDockDetail(world,724,4857,7,7);
let target=null,count=0;
const renderer={xr:{enabled:true},toneMapping:T.ACESFilmicToneMapping,localClippingEnabled:false,getRenderTarget:()=>target,setRenderTarget:v=>target=v,getClearAlpha:()=>0,setClearAlpha(){},render(scene,camera){
 const proxies=scene.children.filter(o=>o.name==='local-dock-reflection');assert.equal(proxies.length,1);const p=proxies[0];assert(p.layers.test(camera.layers));assert.equal(p.visible,dock.visible);assert(p.matrix.equals(dock.matrixWorld));
 assert([...p.geometry.attributes.position.array].every(Number.isFinite));assert([...p.geometry.attributes.color.array].every(Number.isFinite));assert.equal(p.material.clippingPlanes.length,1);count++;
}};
const probe=createCityReflectionProbe(renderer,[],{uniforms:{cityReady:{value:0},texMatrix:{value:new T.Matrix4()},reflection:{value:null}}});
probe.setDock(dock);probe.setDock(dock);
const camera=new T.PerspectiveCamera(55,1.8,.1,22000);camera.position.set(724,5,4865);camera.lookAt(724,3,4857);
for(const quality of ['high','low']){probe.setQuality(quality);probe.update(camera.position,1,true,camera);}
assert.equal(count,2);assert.equal(target,null);assert.equal(renderer.toneMapping,T.ACESFilmicToneMapping);assert.equal(renderer.localClippingEnabled,false);
console.log('PASS actual dock geometry and lens colors, single registration, high/low capture, world transform, clipping, finite buffers, renderer restoration');
