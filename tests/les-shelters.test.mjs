import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {planEnvironment,updateEnvironment,environmentRoofOccupied,environmentRoofSurface} from '../dist/flooded-environment.js';
import {pointInBuilding} from '../dist/manhattan.js';
import {lesTenementProfile} from '../dist/les-tenements.js';
// Minimal canvas stand-in for material construction; rendering is a separate check.
globalThis.document={createElement:()=>({width:0,height:0,getContext:()=>new Proxy({},{get:()=>()=>{}})})};
const scene=new T.Scene();const buildings=Array.from({length:12},(_,i)=>{
 const x=680+i%4*24,z=4790+Math.floor(i/4)*24;
 const b={x,z,w:18,d:18,h:22,year:1900,p:[[x-9,z-9],[x+9,z-9],[x+9,z+9],[x-9,z+9]]};b.architectureProfile=lesTenementProfile(b);return b;
});
const chunk=planEnvironment(scene,buildings,()=>buildings,pointInBuilding,[]);
const shelters=chunk.objects.filter(o=>o.kind==='les-shelter');assert(shelters.length>0);
for(const s of shelters){assert(environmentRoofOccupied(s.x,s.z,1,s.y,1.75));assert(environmentRoofSurface(s.x,s.z,s.y+3)>s.y+2);}
for(const distance of [0,200,500]){
 updateEnvironment(new T.Vector3(chunk.cx+distance,20,chunk.cz),distance+1,.016,()=>0);
 assert(chunk.group);chunk.group.traverse(o=>{if(o.isMesh){assert([...o.geometry.attributes.position.array].every(Number.isFinite));assert(o.count>0);}});
}
console.log(`PASS ${shelters.length} local shelters: retained roof collision, finite near/mid/far template geometry`);
