import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createHarborReflections} from '../dist/harbor-reflections.js';
import {createLibertyTender} from '../dist/liberty-tender.js';
import {createLibertyInterior} from '../dist/liberty-interior.js';
const scene=new T.Scene(),capture=new T.Scene(),site=new T.Vector3(180,0,210),berth=new T.Vector3(200,0,230);
const tender=createLibertyTender(scene,site,berth,(x,z,t)=>Math.sin(t+x*.2)*.4);
const {pier}=createLibertyInterior(scene,site,berth);
const carrier=new T.Group();carrier.rotation.y=.75;scene.add(carrier);
const vehicles=Array.from({length:6},(_,i)=>{
 const mesh=new T.Group();carrier.add(mesh);mesh.position.copy(site);
 if(i>=2)mesh.add(new T.Mesh(new T.BoxGeometry(3,1,6),new T.MeshStandardMaterial({color:0x473340})));
 return {mesh,jetski:i<2};
});
const proxy=createHarborReflections(capture,[],vehicles,tender.mesh,pier),camera=new T.PerspectiveCamera();camera.position.copy(site);
assert.equal(capture.children.length,8);assert.equal(capture.children[0].geometry,capture.children[1].geometry);
for(let i=0;i<40;i++){
 tender.update(i*.1);vehicles[0].mesh.position.z+=.3;vehicles[0].mesh.rotation.set(.12*Math.sin(i),i*.05,.1*Math.cos(i));
 proxy.update(camera);
 [...vehicles.map(v=>v.mesh),tender.mesh,pier].forEach((o,j)=>{
  const reflected=capture.children[j];assert(reflected.matrix.equals(o.matrixWorld));assert(reflected.layers.isEnabled(1));assert(reflected.visible);
  assert(reflected.geometry.attributes.position.count>0);
 });
}
vehicles[0].mesh.visible=false;proxy.update(camera);assert(!capture.children[0].visible);camera.position.set(5000,0,5000);proxy.update(camera);assert(capture.children.every(o=>!o.visible));
console.log('PASS shared ski hull, faction craft, wave-driven tender, rotated Liberty pier, hidden and distant craft');
const {createCityReflectionProbe}=await import('../dist/city-reflection-probe.js');
let captures=0,alpha=1,target=null;
const renderer={xr:{enabled:false},getClearAlpha:()=>alpha,setClearAlpha:a=>alpha=a,getRenderTarget:()=>target,setRenderTarget:t=>target=t,
 render(s,c){assert.equal(alpha,0);assert.equal(target.width,128);assert(!s.getObjectByName('atmosphere-sky').layers.test(c.layers));captures++;}};
const uniforms={reflection:{},texMatrix:{value:new T.Matrix4()},cityReady:{}};
const probe=createCityReflectionProbe(renderer,[],{uniforms});probe.setQuality('low');probe.setHarbor(vehicles,tender.mesh,pier);
camera.position.copy(site).add(new T.Vector3(0,4,18));camera.lookAt(site);probe.update(site,0,true,camera);
assert.equal(captures,1);assert.equal(alpha,1);assert.equal(uniforms.cityReady.value,1);
camera.position.set(5000,4,5000);camera.lookAt(5010,4,5000);probe.update(camera.position,1,true,camera);
assert.equal(captures,1);assert.equal(uniforms.cityReady.value,0);
console.log('PASS Performance preset reflects local objects, skips empty views and restores clear alpha');

// Boot uses the actual raft LOD, whose painted steel carries vertex colors.
const {buildArrivalRaft}=await import('../dist/arrival-raft.js');
const raft=buildArrivalRaft(),dock={plan:{x:0,z:0,w:12,d:8,height:1.3}};
probe.setArrival({mesh:raft},dock);
probe.setArrival({mesh:raft},dock);
const hull=raft.children[0].levels.at(-1).object;
assert(hull.children.some(m=>m.geometry.hasAttribute('color')));
assert(hull.children.some(m=>!m.geometry.hasAttribute('color')));
console.log('PASS arrival reflection initialization with mixed painted and unpainted raft parts');
