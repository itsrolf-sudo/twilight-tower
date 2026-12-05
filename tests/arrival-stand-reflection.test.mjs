import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createArrivalFoodStand} from '../dist/arrival-food-stand.js';
import {createStandReflection} from '../dist/arrival-stand-reflection.js';
const plan={x:0,z:0,w:18,d:12.8,height:1.35},scene=new T.Scene(),stand=createArrivalFoodStand(plan).root;scene.add(stand);
const system=createStandReflection(scene,stand,plan),camera=new T.PerspectiveCamera(60,1,.1,100);camera.position.set(0,3,5);camera.lookAt(stand.position);
let target=null,alpha=.8,clear=new T.Color(.2,.3,.4),draws=0;
const renderer={xr:{enabled:true},shadowMap:{enabled:true},autoClear:false,getRenderTarget:()=>target,setRenderTarget:t=>target=t,getClearAlpha:()=>alpha,getClearColor:c=>c.copy(clear),setClearColor(c,a){clear.set(c);alpha=a;},render(s){draws++;s.updateMatrixWorld(true);}};
system.update(renderer,camera,0);assert.equal(draws,1);assert.equal(target,null);assert.equal(alpha,.8);assert(renderer.xr.enabled&&renderer.shadowMap.enabled&&!renderer.autoClear);
const sources=stand.children.filter(o=>o.isMesh),copies=system.reflected.children.filter(o=>o.isMesh);assert.equal(sources.length,copies.length);
assert(copies.some(o=>o.material.emissiveIntensity>1),'emissive lantern silk captured');
for(let i=0;i<sources.length;i++){const point=new T.Vector3(.2,1,.3),original=point.clone().applyMatrix4(sources[i].matrixWorld),reflected=point.applyMatrix4(copies[i].matrixWorld);assert(Math.abs(original.y+reflected.y-2*plan.height)<1e-8);assert.equal(original.x,reflected.x);}
system.update(renderer,camera,.01);assert.equal(draws,1,'stationary camera reuses capture');
camera.position.x+=.2;system.update(renderer,camera,.02);assert.equal(draws,2,'moving camera refreshes projection');
camera.position.set(100,3,100);system.update(renderer,camera,1);assert(!system.surface.visible);assert.equal(draws,2);
camera.position.set(0,3,5);system.update(renderer,camera,2,'low');assert.equal(system.target.width,256);
assert.equal(system.surface.geometry.parameters.width,plan.w-.08);assert.equal(system.surface.geometry.parameters.height,plan.d-.08);
console.log('PASS mirrored stand/lantern geometry, dock bounds, camera updates, distance culling and renderer-state restoration');
