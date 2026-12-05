import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {addSkybridges,bridgeFloor,bridgeBlocked,bridgeCeiling,bridgeSurfaces} from '../dist/skybridges.js';
import {makeSurfaces} from '../dist/traversal-surfaces.js';
const a={x:0,z:0,w:20,d:20,h:44},b={x:60,z:0,w:20,d:20,h:46};
const c={a,b,start:new T.Vector3(8.3,40.12,0),end:new T.Vector3(51.8,42.12,0)};
const scene=new T.Scene();const g=addSkybridges(scene,[a,b],[c]);
const inside=(b,x,z,r=0)=>Math.abs(x-b.x)<b.w/2+r&&Math.abs(z-b.z)<b.d/2+r;
const s=makeSurfaces(()=>[a,b],inside,[]);
for(const direction of[1,-1]){let prev=new T.Vector3(direction===1?6:54,direction===1?40:42,0);for(let i=1;i<=480;i++){const x=direction===1?6+i*.1:54-i*.1,y=s.floor(x,0,prev.y+.4);assert(y!==null);assert(Math.abs(y-prev.y)<.2);const next=new T.Vector3(x,y,0);assert(!s.blocked(prev,next),'continuous rooftop-to-rooftop walking clearance');prev=next;}}
for(let i=0;i<=100;i++){const p=c.start.clone().lerp(c.end,i/100);assert(Math.abs(bridgeFloor(p.x,p.z,p.y+.01)-p.y)<1e-6);assert(!bridgeBlocked(p.x,p.y,p.z,.36,1.75));assert(bridgeBlocked(p.x,p.y,2.2,.36,1.75));assert(Math.abs(bridgeCeiling(p.x,p.y,p.z)-p.y-4.05)<1e-6);}
assert.equal(g.children[0].levels[0].object.children.length,5,'five merged material draws per bridge');g.traverse(o=>{if(o.geometry)for(const n of o.geometry.attributes.position.array)assert(Number.isFinite(n));});addSkybridges(new T.Scene(),[a,b],[c]);assert.equal(bridgeSurfaces.length,1,'no duplicate collision surfaces');console.log('PASS sloped decks, bidirectional roof access, rail collision, ceiling clearance, batching');
const fs=await import('node:fs');const {cleanRing}=await import('../dist/facade-layout.js');const {bridgeConnections}=await import('../dist/skybridges.js');const {cleanBuildingOverlaps}=await import('../dist/building-cleanup.js');
const raw=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url)));const city=cleanBuildingOverlaps(raw.map(b=>({...b,p:cleanRing(b.p)}))).accepted.map(b=>{const xs=b.p.map(p=>p[0]),zs=b.p.map(p=>p[1]);return {...b,x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs)}});
const planned=bridgeConnections(city);assert(planned.length>=170);assert(planned.slice(96).some(c=>c.start.z< -600),'new northern rooftop links');assert.deepEqual(planned.map(c=>[...c.start,...c.end]),bridgeConnections(city).map(c=>[...c.start,...c.end]));
for(const c of planned){assert.equal(c.start.y,c.a.h-4+.12);assert.equal(c.end.y,c.b.h-4+.12);assert(Math.abs(c.start.y-c.end.y)/Math.hypot(c.end.x-c.start.x,c.end.z-c.start.z)<.065);}
console.log('PASS',planned.length,'deterministic connections on cleaned Manhattan dataset, gentle roof-matched slopes');

assert.equal(g.children[0].levels[1].object.children.length,3);assert(g.children[0].levels[1].hysteresis>0);
