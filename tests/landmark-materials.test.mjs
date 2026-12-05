import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {buildLandmarks} from '../dist/manhattan-landmarks.js';
import {geographicLandmarks} from '../dist/manhattan.js';
const noop=()=>{},gradient={addColorStop:noop};const context=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:t=>({width:t.length*12})},{get:(o,k)=>k in o?o[k]:noop});
globalThis.document={createElement:()=>({getContext:()=>context})};const previousLoad=T.TextureLoader.prototype.load;T.TextureLoader.prototype.load=()=>new T.Texture();
const m={};for(const name of['stone','metal','glass','brick','brown'])m[name]=new T.MeshStandardMaterial();const buildings=[],scene=new T.Scene();
const places=geographicLandmarks.filter(p=>p.h>=80||p.name==='Statue of Liberty').map((p,i)=>({...p,x:i*1000,z:0}));buildLandmarks(scene,m,places,buildings,()=>{});T.TextureLoader.prototype.load=previousLoad;

let materials=0;const seen=new Set();
scene.traverse(o=>{if(!o.isMesh)return;
 const pos=o.geometry?.attributes.position;assert(pos&&Array.from(pos.array).every(Number.isFinite),'finite landmark geometry');
 for(const m of(Array.isArray(o.material)?o.material:[o.material])){
 if(!m||seen.has(m)||!m.isMeshStandardMaterial)continue;seen.add(m);
 const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};
 m.onBeforeCompile(shader,{});materials++;
 if(shader.fragmentShader.includes('landmarkRuinAperture')){
 assert(shader.fragmentShader.includes('float landmarkRuinAperture=0.;\n {'),'weathering isolated in local scope');
 assert(shader.fragmentShader.includes('roughnessFactor,.88,landmarkRuinAperture)'),'roughness uses exported value');
 }
 }
});
console.log('PASS finite geometry and weathering composition across '+materials+' landmark materials');
