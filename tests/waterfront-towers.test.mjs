import {geo} from '../dist/manhattan.js';
import {arrivalRoute} from '../dist/arrival-raft.js';
import {updateSkylineLandmarks} from '../dist/skyline-visibility.js';
import assert from 'node:assert/strict';import fs from 'node:fs';import * as T from '../dist/vendor/three.module.js';
import {cleanBuildingOverlaps} from '../dist/building-cleanup.js';
import {insideRing} from '../dist/neighborhoods.js';
import {isWaterfrontTower,buildWaterfrontTower,fitWaterfrontTower} from '../dist/waterfront-towers.js';
const raw=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url)));
const rows=cleanBuildingOverlaps(raw).accepted.map(b=>{const xs=b.p.map(p=>p[0]),zs=b.p.map(p=>p[1]);return {...b,x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs)};}).filter(b=>isWaterfrontTower(b.x,b.z));
assert.equal(rows.length,2,'exactly two retained waterfront buildings replaced');
const dock=arrivalRoute(geo).end;
const route=arrivalRoute(geo),wtc=geo(-74.01338,40.71274),wall=geo(-74.009,40.7069);
const turn=a=>Math.atan2(Math.sin(a),Math.cos(a));
for(const t of [.5,.85,1]){
 const eye=route.start.clone().lerp(route.end,t),a=Math.atan2(wtc.x-eye.x,wtc.z-eye.z),span=turn(Math.atan2(wall.x-eye.x,wall.z-eye.z)-a);
 for(const b of rows){const fraction=turn(Math.atan2(b.x-eye.x,b.z-eye.z)-a)/span;assert(fraction>0&&fraction<.5,'replacement lies in circled skyline between landmark bearings');}
}
const scene=new T.Scene();
for(const b of rows){const original=b.p,oldHeight=b.h,{w,d}=fitWaterfrontTower(b);assert(w>20&&d>20);const root=buildWaterfrontTower(scene,b);assert.equal(b.h,oldHeight);assert(b.p.every(([x,z])=>insideRing(x,z,original)));assert(b.traversalMesh.geometry.attributes.position.count>0);
 const lod=root.children.find(o=>o.isLOD),counts=[];assert.equal(lod.levels.length,3);
 const camera=new T.PerspectiveCamera(65,1,.1,10000);camera.position.copy(dock).add(new T.Vector3(0,3,0));camera.lookAt(b.x,b.h*.65,b.z);camera.updateMatrixWorld();updateSkylineLandmarks(camera);
 assert(root.visible&&lod.levels[0].object.visible,'detailed tower visible across arrival skyline');
 const crown=new T.Vector3(b.x,b.h-4,b.z).project(camera);assert(Math.abs(crown.x)<1&&Math.abs(crown.y)<1&&crown.z<1,'crown projects into arrival view');
 for(const {object} of lod.levels){let triangles=0;assert(object.children.length<=4);object.traverse(o=>{if(!o.isMesh)return;assert([...o.geometry.attributes.position.array].every(Number.isFinite));triangles+=o.geometry.attributes.position.count/3;});counts.push(triangles);}
 assert(counts[0]>counts[1]&&counts[1]>counts[2]);console.log({x:b.x,z:b.z,w,d,h:b.h,triangles:counts});
}
console.log('PASS circled landmark bearings, exactly two waterfront replacements, fitted footprints, retained heights, structural collision and decreasing LOD geometry');

const glass=scene.children[0].children[0].levels[0].object.children.find(o=>o.material.emissiveIntensity===.18).material;
const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};glass.onBeforeCompile(shader);
assert(shader.uniforms.towerMidpoint.value>0);assert(shader.fragmentShader.includes('step(.975,collapseHash(cell,.43))'));assert(shader.fragmentShader.includes('step(towerMidpoint,towerPoint.y)'));assert.equal(glass.metalness,.12);
console.log('PASS shared city window hash, sparse upper-floor power, dark lower floors and muted glass response');
