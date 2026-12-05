import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {planGreenhouses,greenhouseModel,createGreenhouses} from '../dist/rooftop-greenhouses.js';
const buildings=Array.from({length:200},(_,i)=>({x:i*80,z:0,h:44,w:60,d:60,environmentRoof:true,p:[[i*80-30,-30],[i*80+30,-30],[i*80+30,30],[i*80-30,30]]}));
const inside=(b,x,z)=>Math.abs(x-b.x)<30&&Math.abs(z)<30,floor=()=>40,occupied=(x,z,r)=>Math.abs(z)<r+2,props=buildings.map(b=>({x:b.x+15,z:15,roof:40,radius:3})),ammo=[];
const plan=planGreenhouses(buildings,inside,occupied,floor,props,ammo);assert(plan.report.selected/plan.report.eligible>.7&&plan.report.selected/plan.report.eligible<.8);assert.deepEqual(plan,planGreenhouses(buildings,inside,occupied,floor,props,ammo));
for(const p of plan.items){assert(!occupied(p.x,p.z,p.r));for(const q of props)assert(Math.hypot(p.x-q.x,p.z-q.z)>=p.r+q.radius+1);}
for(let v=0;v<3;v++)for(const far of[false,true]){const m=greenhouseModel(v,far);for(const p of m.parts){assert(p.geometry);assert([...p.geometry.attributes.position.array].every(Number.isFinite));}assert(m.boxes.length>=7);}
const scene=new T.Scene(),api=createGreenhouses(scene,buildings,inside,occupied,{floor},props,ammo),site=api.plan.items[0],center=new T.Vector3(site.x,site.y,site.z);api.update(1,center,'high');assert(scene.userData.greenhouses.visible>0);assert(!api.blocked(center,center));const wall=new T.Vector3(site.w/2,0,0).applyMatrix4(site.matrix);assert(api.blocked(wall,wall));const door=new T.Vector3(0,0,site.d/2).applyMatrix4(site.matrix);assert(!api.blocked(door,door));for(const m of scene.children)assert(m.count<=48);console.log('PASS greenhouse coverage, deterministic clearance, finite near/far geometry, open aisle/door, wall collision and pool limits',plan.report);
// Lighting/fan details remain in the original four instanced material batches.
for(let v=0;v<3;v++)for(const far of[false,true]){
 const m=greenhouseModel(v,far);assert.equal(m.parts.length,4);
 const triangles=m.parts.reduce((n,p)=>n+p.geometry.attributes.position.count/3,0);assert(triangles<(far?866:10000),'detailed foliage stays within bounded near budget');
 for(const p of m.parts){
  if(p.key==='frame'){assert.equal(p.geometry.attributes.farmFan.count,p.geometry.attributes.position.count);assert.equal(p.geometry.attributes.farmGlow.count,p.geometry.attributes.position.count);assert([...p.geometry.attributes.farmGlow.array].some(x=>x===1));}
  if(p.material.onBeforeCompile){const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};p.material.onBeforeCompile(shader);if(['frame','leaf'].includes(p.key)){assert(shader.uniforms.farmTime);assert(shader.vertexShader.includes('farmPower'));assert(!shader.vertexShader.includes('undefined'));}}
 }
}
const versions=scene.children.map(m=>m.instanceMatrix.version);for(let t=2;t<12;t++)api.update(t,center,'high');assert.deepEqual(scene.children.map(m=>m.instanceMatrix.version),versions,'stationary greenhouses do not reupload matrices');
assert(!scene.children.some(o=>o.isLight),'grow lights need no dynamic lights');
console.log('PASS batched grow lighting and fan attributes, bounded foliage triangle budgets, stable matrix uploads and zero new lights');
const nearPane=greenhouseModel(0).parts.find(p=>p.key==='glass').material;
const secondPane=greenhouseModel(2).parts.find(p=>p.key==='glass').material;
const distantPane=greenhouseModel(0,true).parts.find(p=>p.key==='glass').material;
assert.equal(nearPane.roughnessMap,secondPane.roughnessMap);assert(!distantPane.roughnessMap);
for(const pane of [nearPane,distantPane]){
 assert(pane.transparent&&pane.forceSinglePass&&!pane.depthWrite);
 const s={fragmentShader:T.ShaderLib.standard.fragmentShader};pane.onBeforeCompile(s);
 assert(s.fragmentShader.includes('geometryViewDir'));assert(!s.fragmentShader.includes('atan('));assert(!s.fragmentShader.includes('undefined'));
}
console.log('PASS shared weather map, grazing-angle response, single-pass transparency and lightweight distant glass');

const foodPoint=new T.Vector3(0,0,0).applyMatrix4(site.matrix);assert.equal(api.foodNear(foodPoint),site);assert.equal(api.foodNear(foodPoint.clone().add(new T.Vector3(0,-3,0))),null);assert.equal(api.foodNear(foodPoint.clone().add(new T.Vector3(30,0,0))),null);console.log('PASS food accessible only inside greenhouse at roof elevation');
