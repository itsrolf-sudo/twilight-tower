import assert from 'node:assert/strict';import fs from 'node:fs';import * as T from '../dist/vendor/three.module.js';
import {destructionProfile,facadeCavity} from '../dist/structural-decay.js';import {shell} from '../dist/building-shell.js';import {facadeEdges,cleanRing} from '../dist/facade-layout.js';import {neighborhoodArchitecture,buildingSections,buildingTiers} from '../dist/neighborhood-architecture.js';import {makeSurfaces} from '../dist/traversal-surfaces.js';import {pointInBuilding} from '../dist/manhattan.js';import {ruinedReflectionGeometry} from '../dist/ruin-reflections.js';import {mergeGeometries} from '../dist/vendor/utils/BufferGeometryUtils.js';import {cleanBuildingOverlaps} from '../dist/building-cleanup.js';
const raw=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url)));const counts=[0,0,0,0,0],buildings=[];let cavities=0,triangles=0,baseline=0,bytes=0;const started=performance.now();
for(const row of cleanBuildingOverlaps(raw.map(b=>({...b,p:cleanRing(b.p)}))).accepted){const xs=row.p.map(p=>p[0]),zs=row.p.map(p=>p[1]),b={...row,x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs)};b.architectureProfile=neighborhoodArchitecture(b,'');b.tiers=buildingTiers(b,b.architectureProfile);buildings.push(b);const before=JSON.stringify([b.p,b.h,b.tiers]);const profile=destructionProfile(b);counts[profile.level]++;assert.deepEqual(profile,destructionProfile(b));
 for(const part of buildingSections(b)){const g=shell(part),old=shell({...part,landmark:'protected'});baseline+=old.attributes.position.count/3;old.dispose();triangles+=g.attributes.position.count/3;bytes+=Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0);if(g.userData.hasCavity)cavities++;
  for(const a of Object.values(g.attributes)){assert.equal(a.count,g.attributes.position.count);assert(a.array.every(Number.isFinite));}
  // Roof stays exactly where the existing camps, farms and bridge access expect it.
  const mesh=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide}));mesh.updateMatrixWorld();
  for(const e of facadeEdges(part)){const c=facadeCavity(part,e);if(!c)continue;
   assert(c.y1<part.h-4);assert(c.depth<=2.6);assert(c.u0>1&&c.u1<e.length-1);
   // Probe at a point between slabs and away from the retained central pier.
   const u=c.u0+c.width*.28,y=Math.min(c.y1-.55,Math.ceil(c.y0/c.floor)*c.floor+c.floor*.48),origin=new T.Vector3(e.a[0]+e.dx/e.length*u+e.nx,y,e.a[1]+e.dz/e.length*u+e.nz),direction=new T.Vector3(-e.nx,0,-e.nz);
   if(y>c.y0+.5&&y<c.y1-.5){const hit=new T.Raycaster(origin,direction,0,c.depth+2).intersectObject(mesh)[0];assert(hit);assert(hit.distance>1.1,'no invisible original facade across cavity');}
  }
  g.dispose();mesh.material.dispose();
 }
 assert.equal(JSON.stringify([b.p,b.h,b.tiers]),before);
 assert.equal(destructionProfile({...b,landmark:'One World Trade Center'}).level,0);
}
const total=buildings.length;for(const [level,share]of [[1,.35],[2,.40],[3,.20],[4,.05]])assert(Math.abs(counts[level]/total-share)<.025);
assert(cavities>300);assert(triangles-baseline<200000);console.log({bytes,triangles,baseline,cavities});assert(bytes<65e6);
const ruined=buildings.find(b=>buildingSections(b).some(s=>facadeEdges(s).some(e=>facadeCavity(s,e))));const gs=buildingSections(ruined).map(shell),geometry=mergeGeometries(gs,false);ruined.traversalMesh=new T.Mesh(geometry,new T.MeshBasicMaterial({side:T.DoubleSide}));ruined.traversalMesh.updateMatrixWorld();const surfaces=makeSurfaces(()=>[ruined],pointInBuilding,[]);const top=ruined.tiers.at(-1),cx=top.p.reduce((v,p)=>v+p[0]/top.p.length,0),cz=top.p.reduce((v,p)=>v+p[1]/top.p.length,0);assert(Math.abs(surfaces.floor(cx,cz,ruined.h+1)-(ruined.h-4))<.002);
const refl=ruinedReflectionGeometry(buildings,{x:ruined.x,z:ruined.z});assert(refl.included.has(ruined));assert(refl.triangles<=24000);assert(refl.included.size<=96);assert(![...refl.included].some(b=>b.landmark));refl.geometry?.dispose();
console.log(JSON.stringify({buildings:total,counts,cavities,baselineTriangles:baseline,updatedTriangles:triangles,geometryMiB:Math.round(bytes/1048576*10)/10,cpuValidationMs:Math.round(performance.now()-started),reflectionTriangles:refl.triangles}));
console.log('PASS deterministic damage mix, closed recess geometry, unchanged roofs/footprints, collision rays, landmark exclusion and bounded reflections');
