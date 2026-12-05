import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {campModels} from '../dist/rooftop-camp-models.js';
import {finishGlass} from '../dist/greenhouse-glass.js';
import {createRooftopFire} from '../dist/rooftop-fire.js';
for(const level of [0,1]){
 const model=campModels(level);assert.equal(model.models.can.length,2);
 const p=model.models.can.find(p=>p.material===model.materials.dark).geometry.attributes.position;
 for(let i=0;i<p.count;i++)if(p.getY(i)>.25){assert(Math.hypot(p.getX(i),p.getZ(i))<.28,'logs stay within barrel wall');assert(p.getY(i)<.43,'logs remain below rim');}
}
const glass=new T.MeshStandardMaterial();finishGlass(glass,false);
const data=glass.roughnessMap.image.data;let droplets=0,clear=0;
for(let i=3;i<data.length;i+=4){if(data[i]>80)droplets++;if(data[i]<20)clear++;}
assert(droplets>300,'readable droplets exist in packed atlas');assert(clear>data.length/4*.65,'most glass remains clear');
const shader={fragmentShader:T.ShaderLib.standard.fragmentShader};glass.onBeforeCompile(shader);assert(shader.fragmentShader.includes('texelRoughness.a'));
const scene=new T.Scene(),fire=createRooftopFire(scene),body={kind:'can',seed:.3,position:new T.Vector3(0,10,0),quaternion:new T.Quaternion()};
fire.update(1,new T.Vector3(0,10,3),[body],'high');
const points=scene.children.find(o=>o.isPoints);assert.equal(points.geometry.drawRange.count,12);assert.equal(points.geometry.attributes.position.count,576);assert.equal(scene.children.filter(o=>o.isLight).length,2);
const version=points.geometry.attributes.position.version;fire.update(2,new T.Vector3(0,10,3),[body],'high');assert.equal(points.geometry.attributes.position.version,version,'embers animate on GPU without position uploads');
console.log('PASS contained fuel, unchanged batches, visible dew with clear panes, fixed ember capacity and no stationary reuploads');
const batches=scene.children.filter(o=>o.isInstancedMesh);
assert.equal(batches.length,2,'flames and smoke remain two batches');
assert.equal(batches[1].count,4,'four overlapping plume billows');
const matrixVersion=batches[1].instanceMatrix.version;
fire.update(3,new T.Vector3(0,10,3),[body],'high');
assert.equal(batches[1].instanceMatrix.version,matrixVersion,'smoke motion needs no CPU uploads');
body.quaternion.setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);
fire.update(4,new T.Vector3(0,10,3),[body],'high');
assert.equal(points.geometry.drawRange.count,0);assert(batches.every(o=>o.count===0),'tipped barrel extinguishes entire effect');
body.quaternion.identity();
for(const [mode,cap] of [['low',10],['high',28],['max',48]]){
 fire.update(5,new T.Vector3(0,10,3),Array.from({length:60},(_,i)=>({...body,seed:i/61})),mode);
 assert.equal(batches[0].count,cap);assert.equal(batches[1].count,cap*4);assert.equal(points.geometry.drawRange.count,cap*12);
}
console.log('PASS bounded quality tiers, GPU plume animation and complete tipped-fire removal');
