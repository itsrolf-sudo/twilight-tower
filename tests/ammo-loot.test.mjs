import assert from 'node:assert/strict';import fs from 'node:fs';import * as T from '../dist/vendor/three.module.js';import {planAmmoLoot,collectAmmo,reloadMagazine,createAmmoLoot,MAX_RESERVE} from '../dist/ammo-loot.js';import {pointInBuilding} from '../dist/manhattan.js';
const buildings=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url))).map(b=>{const xs=b.p.map(p=>p[0]),zs=b.p.map(p=>p[1]);return {...b,x:(Math.max(...xs)+Math.min(...xs))/2,z:(Math.max(...zs)+Math.min(...zs))/2,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs)}}),clear=(x,z,r)=>!buildings.some(b=>pointInBuilding(b,x,z,r)),floor=(x,z,ceiling)=>{const heights=buildings.filter(b=>pointInBuilding(b,x,z)&&b.h-4<=ceiling).map(b=>b.h-4);return heights.length?Math.max(...heights):null;},noProps=()=>false;
const plan=planAmmoLoot(buildings,pointInBuilding,clear,floor,noProps);assert.deepEqual(plan,planAmmoLoot(buildings,pointInBuilding,clear,floor,noProps));assert.equal(plan.filter(p=>p.kind==='water').length,48);assert.equal(plan.filter(p=>p.kind==='roof').length,48);for(const p of plan){if(p.kind==='water')assert(clear(p.x,p.z,3));else assert(Math.abs(floor(p.x,p.z,p.y)-p.y+.32)<1e-7);}
let item={collected:false};assert.deepEqual(collectAmmo(item,96),{reserve:144,added:48});assert.equal(collectAmmo(item,144).added,0);item={collected:false};assert.equal(collectAmmo(item,MAX_RESERVE).added,0);assert(!item.collected);assert.deepEqual(reloadMagazine(7,10),{ammo:17,reserve:0});assert.deepEqual(reloadMagazine(7,96),{ammo:24,reserve:79});
const ctx=new Proxy({}, {get:()=>()=>{},set:()=>true});globalThis.document={createElement:()=>({getContext:()=>ctx})};const scene=new T.Scene(),loot=createAmmoLoot(scene,buildings,pointInBuilding,clear,{floor},noProps,()=>.4);const water=loot.items.find(i=>i.kind==='water'),roof=loot.items.find(i=>i.kind==='roof');loot.update(1,new T.Vector3(water.x,0,water.z));assert.equal(water.y,.52);const roofY=roof.y;loot.update(9,new T.Vector3(roof.x,roof.y,roof.z));assert.equal(roof.y,roofY);assert.equal(loot.nearest(new T.Vector3(roof.x,roof.y,roof.z)),roof);assert.notEqual(loot.nearest(new T.Vector3(roof.x,0,roof.z)),roof);collectAmmo(roof,0);assert.notEqual(loot.nearest(new T.Vector3(roof.x,roof.y,roof.z)),roof);loot.reset();assert(!roof.collected);assert.equal(scene.children.length,4);console.log('PASS 48 water / 48 rooftop ammo sites, reserve/reload accounting, single collection, water buoyancy, floor separation and reset');

// Fallback detail props are not in the environment collision index and may stream in later.
const {fallbackRoofOccupied}=await import('../dist/ammo-loot.js');
for(const p of plan.filter(p=>p.kind==='roof')){
 const host=buildings.find(b=>Math.abs(b.h-4-(p.y-.32))<.01&&pointInBuilding(b,p.x,p.z));
 assert(!fallbackRoofOccupied(host,pointInBuilding,p.x,p.z),'ammo overlaps late-streamed roof equipment');
}
const {planEnvironment,environmentRoofOccupied}=await import('../dist/flooded-environment.js');
const fixture=[];for(let i=0;i<120;i++){const x=1000+i*100,z=2000;fixture.push({x,z,w:30,d:30,h:50,p:[[x-15,z-15],[x+15,z-15],[x+15,z+15],[x-15,z+15]]});}
const chunk=planEnvironment(new T.Scene(),fixture,()=>[],pointInBuilding,[]);
const props=chunk.objects.filter(p=>['tank','hvac','shelter','relay'].includes(p.kind));assert(props.length>0);
const roofPlan=planAmmoLoot(fixture,pointInBuilding,()=>false,(x,z)=>46,environmentRoofOccupied);
assert(roofPlan.length>0);
for(const item of roofPlan)for(const prop of props){
 const radius={tank:1.85,hvac:3.2,shelter:3.5,relay:2}[prop.kind];
 assert(Math.hypot(item.x-prop.x,item.z-prop.z)>=radius+1.3,'ammo overlaps rooftop prop or attachment');
}
for(const prop of props)assert(environmentRoofOccupied(prop.x,prop.z,1.3,prop.y,1.8));
assert.deepEqual(roofPlan,planAmmoLoot(fixture,pointInBuilding,()=>false,()=>46,environmentRoofOccupied));
console.log('PASS streamed fallback props and full rooftop prop footprints keep ammo clear');
