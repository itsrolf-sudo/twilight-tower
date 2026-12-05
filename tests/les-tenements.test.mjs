import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {cleanRing,facadeEdges} from '../dist/facade-layout.js';
import {lesTenementProfile,tenementWindows} from '../dist/les-tenements.js';
import {shell} from '../dist/building-shell.js';
const raw=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url)));
let count=0,triangles=0;
for(const row of raw){
 const p=cleanRing(row.p),xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);
 const b={...row,p,x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs)};
 const profile=lesTenementProfile(b);if(!profile)continue;
 b.architectureProfile=profile;const g=shell(b);g.computeBoundingBox();count++;triangles+=g.attributes.position.count/3;
 assert(Math.abs(g.boundingBox.max.y-(b.h-4))<.001,'surveyed roof height retained');
 assert([...g.attributes.position.array,...g.attributes.normal.array].every(Number.isFinite));
 assert(g.attributes.position.count<100000,'per-building geometry bounded');
 for(const e of facadeEdges(b))for(const w of tenementWindows(e,b)){assert(w.u-w.w/2>=0&&w.u+w.w/2<=e.length+.001);assert(w.y+w.h/2<b.h-4);}
 g.dispose();
}
assert(count>10&&count<200);assert(triangles<400000);
// A ray at an actual window must reach inset glazing, not the old flat wall.
const b={x:724,z:4857,w:12,d:12,h:24,year:1900,bridgeAnchor:true,p:[[718,4851],[730,4851],[730,4863],[718,4863]]};
b.architectureProfile=lesTenementProfile(b);const e=facadeEdges(b)[0],w=tenementWindows(e,b)[0];
const mesh=new T.Mesh(shell(b),new T.MeshBasicMaterial({side:T.DoubleSide}));mesh.updateMatrixWorld();
const x=e.a[0]+w.u*e.dx/e.length,z=e.a[1]+w.u*e.dz/e.length;
const ray=new T.Raycaster(new T.Vector3(x+e.nx,w.y,z+e.nz),new T.Vector3(-e.nx,0,-e.nz));
assert(Math.abs(ray.intersectObject(mesh)[0].distance-1.23)<.002);
assert.equal(lesTenementProfile({...b,landmark:'protected'}),null);
assert.equal(lesTenementProfile({...b,x:0,z:0}),null);
console.log(`PASS ${count} surveyed tenements, ${triangles} triangles; real recessed glass, roof heights, finite geometry and geographic bounds`);
