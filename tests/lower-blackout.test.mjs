import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {windowCondition,buildingMidpoint,lowerFloorMaterial} from '../dist/city-collapse.js';
import {shell} from '../dist/building-shell.js';
import {buildingSections} from '../dist/neighborhood-architecture.js';
import {shardGeometry,barricade,landmarkPaneDamage,distantFacade} from '../dist/window-damage.js';
for(const h of[20,36,70,160,260,443,541]){
 const b={x:0,z:0,h,w:20,d:20,p:[[-10,-10],[10,-10],[10,10],[-10,10]],tiers:[{p:[[-10,-10],[10,-10],[10,10],[-10,10]],bottom:-4,top:h*.7-4},{p:[[-8,-8],[8,-8],[8,8],[-8,8]],bottom:h*.7-4,top:h-4}]},mid=buildingMidpoint(b);
 for(const section of buildingSections(b)){assert.equal(buildingMidpoint(section),mid);const g=shell(section);for(let i=0;i<g.attributes.facadeStyle.count;i++)assert.equal(g.attributes.facadeStyle.getY(i),mid);}
 let lowerDamage=0,upperDamage=0;
 for(let column=0;column<997;column++){for(const y of[-2,0,mid*.5,mid-.001])assert(!windowCondition(column,0,3,y,mid).powered);lowerDamage+=windowCondition(column,0,3,0,mid).broken;upperDamage+=windowCondition(column,0,3,mid+2,mid).broken;}
 assert(lowerDamage>upperDamage*4);
}
const mat=new T.MeshStandardMaterial({emissive:0xffdd99,emissiveIntensity:2});const half=lowerFloorMaterial(mat,100),shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};half.onBeforeCompile(shader);assert.equal(shader.uniforms.blackoutMidpoint.value,100);assert(shader.vertexShader.includes('instanceMatrix*blackoutPosition'));assert(shader.fragmentShader.includes('outgoingLight -= totalEmissiveRadiance*'));assert.equal(mat.emissiveIntensity,2);assert.equal(half.emissiveIntensity,2);
const shard=shardGeometry();assert.equal(shard.attributes.position.count/3,8);assert([...shard.attributes.normal.array].every(Number.isFinite));
let count=0;for(const value of[.05,.18,.28,.4,.48]){count=0;barricade(()=>count++,{brown:{},metal:{},wood:{}},{x:0,y:3,z:0,nx:0,nz:1,tx:1,tz:0,rotation:0,width:2,height:2.5,value});assert(count<=6);}
const mesh=new T.Mesh(new T.BoxGeometry(2,3,.1),new T.MeshStandardMaterial({roughness:.3,metalness:.1}));mesh.updateMatrixWorld();landmarkPaneDamage(mesh,100);assert(mesh.geometry.attributes.paneRuin);const s={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};mesh.material.onBeforeCompile(s);assert(s.fragmentShader.includes('roughnessFactor=mix(roughnessFactor,.88,landmarkRuinAperture)'));
assert.equal(distantFacade().emissive.getHex(),0);
console.log('PASS lower-half blackout across 7 height ranges, stepped building midpoint continuity, shader composition, 8-triangle shards, bounded barricades and unlit far materials');
