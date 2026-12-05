import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {buildLandmarks} from '../dist/manhattan-landmarks.js';
import {geographicLandmarks} from '../dist/manhattan.js';
const noop=()=>{},gradient={addColorStop:noop};const context=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:t=>({width:t.length*12})},{get:(o,k)=>k in o?o[k]:noop});
globalThis.document={createElement:()=>({getContext:()=>context})};const previousLoad=T.TextureLoader.prototype.load;T.TextureLoader.prototype.load=()=>new T.Texture();
const m={};for(const name of['stone','metal','glass','brick','brown'])m[name]=new T.MeshStandardMaterial();const buildings=[],scene=new T.Scene();
const places=geographicLandmarks.filter(p=>p.h>=80||p.name==='Statue of Liberty').map((p,i)=>({...p,x:i*1000,z:0}));buildLandmarks(scene,m,places,buildings,()=>{});T.TextureLoader.prototype.load=previousLoad;

const {registerSkylineLandmark}=await import('../dist/skyline-visibility.js');
const quantized=new T.BufferGeometry();quantized.setAttribute('position',new T.Int16BufferAttribute([-32767,0,0,32767,0,0,0,32767,0],3,true));const compressedRoot=new T.Group();compressedRoot.position.set(10,0,20);compressedRoot.add(new T.Mesh(quantized,new T.MeshStandardMaterial()));registerSkylineLandmark(compressedRoot,'Quantized regression');
const {landmarkReflectionGeometry}=await import('../dist/landmark-reflection-geometry.js');const geometry=landmarkReflectionGeometry();assert(geometry);assert(geometry.attributes.position.count/3<=80000);assert([...geometry.attributes.position.array].every(Number.isFinite));assert.equal(geometry.attributes.color.count,geometry.attributes.position.count);console.log('PASS landmark reflection geometry finite, vertex colors complete, triangle budget:',geometry.attributes.position.count/3);

assert(geometry.attributes.position.array instanceof Float32Array);assert.equal(geometry.attributes.position.normalized,false);console.log('PASS mixed normalized integer and float landmark merge');
