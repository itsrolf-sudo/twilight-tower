import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {mergeGeometries} from '../dist/vendor/utils/BufferGeometryUtils.js';
import {loadNeighborhoods,neighborhoodAt,insideRing} from '../dist/neighborhoods.js';
import {cleanRing,facadeEdges,windowRows} from '../dist/facade-layout.js';
import {cleanBuildingOverlaps} from '../dist/building-cleanup.js';
import {neighborhoodArchitecture,buildingTiers,buildingSections} from '../dist/neighborhood-architecture.js';
import {shell} from '../dist/building-shell.js';
import {addArchitecturalRelief} from '../dist/architecture-detail.js';
import {makeSurfaces} from '../dist/traversal-surfaces.js';
import {buildingIntersection} from '../dist/shot-intersections.js';
globalThis.fetch=async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(new URL('../dist/'+url,import.meta.url)))});
await loadNeighborhoods();
const raw=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url))),clean=cleanBuildingOverlaps(raw.map(b=>({...b,p:cleanRing(b.p)}))).accepted;
const counts={},housing=[],detailCounts=[];let vertices=0,stepped=0,baselineVertices=0,relief=0;
const start=performance.now();
for(const row of clean){
 const p=row.p,xs=p.map(v=>v[0]),zs=p.map(v=>v[1]),b={...row,x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs)};
 const preserved=JSON.stringify([b.p,b.h]),name=neighborhoodAt(b.x,b.z),spec=b.architectureProfile=neighborhoodArchitecture(b,name);b.tiers=buildingTiers(b,spec);
 assert.deepEqual(spec,neighborhoodArchitecture(b,name));
 counts[spec.family]??={};counts[spec.family][spec.archetype]=(counts[spec.family][spec.archetype]||0)+1;
 if(spec.family==='les-housing'){housing.push(b);assert(!spec.fireEscape);assert(!spec.storefront);assert.equal(b.tiers.length,1);}
 if(b.tiers.length>1)stepped++;
 const base=shell({...b,bottom:-4});baselineVertices+=base.attributes.position.count;base.dispose();
 let parts=0;
 for(const section of buildingSections(b)){
  const g=shell(section);vertices+=g.attributes.position.count;
  for(const attr of Object.values(g.attributes)){assert.equal(attr.count,g.attributes.position.count);for(const v of attr.array)assert(Number.isFinite(v));}
  for(const e of facadeEdges(section)){
   assert(e.pitch>0);for(const y of windowRows(section,e)){assert(y-e.floor*.36>=section.bottom);assert(y+e.floor*.36<section.h-4-.5);}
   addArchitecturalRelief(section,e,spec,(_m,x,y,z,w,h,d)=>{for(const v of[x,y,z,w,h,d])assert(Number.isFinite(v));assert(w>0&&h>0&&d>0);parts++;},{});
  }
  g.dispose();
 }
 detailCounts.push(parts);relief+=parts;
 assert.equal(JSON.stringify([b.p,b.h]),preserved);
 assert.equal(b.tiers.at(-1).top,b.h-4);
}
assert(housing.length>30);assert(housing.filter(b=>b.p.length>12).length>20);
for(const family of['chelsea-soho','midtown','lower-east-side','les-housing','financial'])assert(Object.keys(counts[family]).length>=3);
assert(vertices<baselineVertices*1.3,'silhouette geometry budget');
// A three-tier roof must expose real terraces, correct climb normals, and empty
// space where the old extruded box used to block shots/cameras.
const b={p:[[-15,-12],[15,-12],[15,12],[-15,12]],x:0,z:0,w:30,d:24,h:120,year:1930};b.architectureProfile=neighborhoodArchitecture(b,'Midtown-Times Square');b.tiers=buildingTiers(b,b.architectureProfile);assert.equal(b.tiers.length,3);
const geos=buildingSections(b).map(shell),merged=mergeGeometries(geos);b.traversalMesh=new T.Mesh(merged,new T.MeshBasicMaterial({side:T.DoubleSide}));b.traversalMesh.updateMatrixWorld();
const surfaces=makeSurfaces(()=>[b],(o,x,z)=>insideRing(x,z,o.p),[]);
assert.equal(surfaces.floor(14,0,130),b.tiers[0].top);assert.equal(surfaces.floor(0,0,130),116);
assert(surfaces.wall(new T.Vector3(15.5,40,0),new T.Vector3(-1,0,0)));
assert.equal(surfaces.wall(new T.Vector3(15.5,90,0),new T.Vector3(-1,0,0)),null);
assert(Math.abs(buildingIntersection({x:20,y:90,z:0},{x:-1,y:0,z:0},b)-7.55)<.001);
assert.equal(surfaces.blocked(new T.Vector3(14,90,1),new T.Vector3(14,90,0)),false);
b.bridgeAnchor=true;assert.equal(buildingTiers(b,b.architectureProfile).length,1);
console.log(JSON.stringify({retainedSourceBuildings:clean.length,counts,housingCandidates:housing.length,steppedCandidates:stepped,baselineTriangles:baselineVertices/3,updatedTriangles:vertices/3,additionalReliefInstances:relief,medianReliefPerBuilding:detailCounts.sort((a,b)=>a-b)[Math.floor(detailCounts.length/2)],cpuValidationMs:Math.round(performance.now()-start)},null,2));
console.log('PASS: deterministic profiles, preserved footprints/heights, finite geometry, window grids, housing outlines, stepped-roof traversal and shot collision, protected bridge anchors.');
const sample={x:0,z:0,w:18,d:18,p:[[0,0],[18,0],[18,18],[0,18]],h:24,year:1900,k:2};
for(const [name,style]of [['West Village','brownstone'],['Tribeca-Civic Center','loft'],['SoHo-Little Italy-Hudson Square','loft'],['Lower East Side','tenement']]){const profile=neighborhoodArchitecture(sample,name);assert.equal(profile.style,style);assert.equal(profile.windowCode,style==='loft'?2:1);const g=shell({...sample,architectureProfile:profile});assert.equal(g.attributes.facadeStyle.count,g.attributes.position.count);assert(profile.neonShare<.2);if(style==='brownstone')assert(!profile.storefront);}
console.log('PASS neighborhood-specific window grids, townhouse entries and restrained historic-facade neon');
