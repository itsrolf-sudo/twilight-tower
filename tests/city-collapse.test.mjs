import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {windowCondition,blackoutMaterial,POWERED_LANDMARKS} from '../dist/city-collapse.js';
import {roomPalette} from '../dist/room-detail.js';
let powered=0,lowDamage=0,highDamage=0;
for(let column=0;column<997;column++){
 const low=windowCondition(column,0,0,5),high=windowCondition(column,0,0,100);
 powered+=high.powered;lowDamage+=low.broken;highDamage+=high.broken;
 assert.deepEqual(low,windowCondition(column,0,0,5));
 assert.equal(low.powered,false);
 if(low.powered)assert(!low.boarded&&!low.broken);
 assert(!high.boarded);
}
assert(powered/997>=.02&&powered/997<=.05);assert(lowDamage>highDamage*3);
for(const material of Object.values(roomPalette()))assert.equal(material.emissiveIntensity,0);
const original=new T.MeshStandardMaterial({emissive:0xffaa33,emissiveIntensity:2});
original.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(2.);');};
const copy=blackoutMaterial(original);assert.notEqual(copy,original);assert.equal(blackoutMaterial(original),copy);assert.equal(original.emissiveIntensity,2);assert.equal(copy.emissiveIntensity,0);
const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};copy.onBeforeCompile(shader);
assert(shader.fragmentShader.includes('totalEmissiveRadiance += vec3(2.)'));
assert(shader.fragmentShader.indexOf('outgoingLight -= totalEmissiveRadiance')>shader.fragmentShader.indexOf('vec3 outgoingLight ='));
assert.equal(POWERED_LANDMARKS.size,4);
console.log(`PASS ${(powered/997*100).toFixed(2)}% powered windows, deterministic height-based damage, unpowered interiors, cached blackout shader composition and shared-original preservation`);
