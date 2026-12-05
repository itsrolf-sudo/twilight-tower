import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {buildEmpireState} from '../dist/empire-state.js';
import {captureLandmarkCollision,makeSurfaces} from '../dist/traversal-surfaces.js';
const city={stone:new T.MeshStandardMaterial({normalScale:new T.Vector2(.2,.2)})};
const root=new T.Group();root.position.set(127,0,-241);const building={x:127,z:-241,w:121,d:63,h:443};let originalBounds,originalTriangles;
buildEmpireState(root,city,()=>{captureLandmarkCollision(root,building);originalBounds=new T.Box3().setFromObject(root);originalTriangles=building.traversalMesh.geometry.attributes.position.count/3;});
const lod=root.children[0];assert.equal(lod.levels.length,3);assert.deepEqual(lod.levels.map(l=>l.distance),[0,1100,3500]);
const bounds=new T.Box3().setFromObject(root);assert(bounds.min.distanceTo(originalBounds.min)<.001);assert(bounds.max.distanceTo(originalBounds.max)<.001,'preserve envelope and spire height');
let materials=new Set(),counts=[];for(const {object}of lod.levels){let triangles=0;object.traverse(o=>{assert(!o.isLight,'no extra dynamic lights');if(!o.isMesh)return;materials.add(o.material);const p=o.geometry.attributes.position;triangles+=p.count/3;for(const n of p.array)assert(Number.isFinite(n));});counts.push({draws:object.children.length,triangles});assert(object.children.length<=10);}
assert(counts[0].triangles>counts[1].triangles&&counts[1].triangles>counts[2].triangles);
for(const material of materials){if(!material.customProgramCacheKey().startsWith('esb-'))continue;const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};material.onBeforeCompile(shader);assert(shader.fragmentShader.includes('totalEmissiveRadiance+='));assert(!shader.fragmentShader.includes('undefined'));}
const surfaces=makeSurfaces(()=>[building],()=>false,[]);assert(surfaces.wall(new T.Vector3(127,200,-220),new T.Vector3(0,0,-1),3));assert(surfaces.blocked(new T.Vector3(127,200,-220),new T.Vector3(127,200,-225)));
assert.equal(building.traversalMesh.geometry.attributes.position.count/3,originalTriangles);
console.log('PASS unchanged Empire State envelope/collision, 3 LODs, finite geometry, bounded draws, shader injection, upper wall collision',counts);
