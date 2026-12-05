import assert from 'node:assert/strict';import fs from 'node:fs';import * as T from '../dist/vendor/three.module.js';import {pointInBuilding,landmarkPositions} from '../dist/manhattan.js';import {cleanBuildingOverlaps} from '../dist/building-cleanup.js';import {neighborhoodArchitecture,buildingTiers} from '../dist/neighborhood-architecture.js';import {planEnvironment,environmentRoofOccupied} from '../dist/flooded-environment.js';import {planRooftopCamps} from '../dist/rooftop-camp-plan.js';import {planAmmoLoot,fallbackRoofOccupied} from '../dist/ammo-loot.js';
const raw=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url))),buildings=cleanBuildingOverlaps(raw).accepted.map(b=>{const xs=b.p.map(p=>p[0]),zs=b.p.map(p=>p[1]);return {...b,x:(Math.min(...xs)+Math.max(...xs))/2,z:(Math.min(...zs)+Math.max(...zs))/2,w:Math.max(...xs)-Math.min(...xs),d:Math.max(...zs)-Math.min(...zs)}}),cells=new Map(),chunks=new Map();
for(const b of buildings){b.architectureProfile=neighborhoodArchitecture(b,'');b.tiers=buildingTiers(b,b.architectureProfile);for(let x=Math.floor((b.x-b.w/2)/80);x<=Math.floor((b.x+b.w/2)/80);x++)for(let z=Math.floor((b.z-b.d/2)/80);z<=Math.floor((b.z+b.d/2)/80);z++){const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(b);}const key=Math.floor(b.x/320)+','+Math.floor(b.z/320);if(!chunks.has(key))chunks.set(key,[]);chunks.get(key).push(b);}
const nearby=(x,z,r=0)=>{const set=new Set();for(let a=Math.floor((x-r)/80);a<=Math.floor((x+r)/80);a++)for(let c=Math.floor((z-r)/80);c<=Math.floor((z+r)/80);c++)for(const b of cells.get(a+','+c)||[])set.add(b);return [...set];};const inside=pointInBuilding,floor=(x,z,ceiling)=>{let y=null;for(const b of nearby(x,z))if(b.h-4<=ceiling&&inside({...b,p:b.tiers.at(-1).p},x,z))y=Math.max(y??-Infinity,b.h-4);return y;};
for(const list of chunks.values())planEnvironment(new T.Scene(),list,nearby,inside,landmarkPositions);
const ammo=planAmmoLoot(buildings,inside,()=>false,floor,environmentRoofOccupied),plan=planRooftopCamps(buildings,inside,environmentRoofOccupied,floor,ammo);
import {planGreenhouses} from '../dist/rooftop-greenhouses.js';import {planSettlements} from '../dist/survivor-settlements.js';import {planWalkways,arrivalScaffold,addWalkways,walkwayFloor,walkways} from '../dist/rooftop-walkways.js';import {geo} from '../dist/manhattan.js';import {arrivalDockPlan} from '../dist/arrival-dock.js';import {arrivalRoute} from '../dist/arrival-raft.js';import {makeSurfaces} from '../dist/traversal-surfaces.js';
const farms=planGreenhouses(buildings,inside,environmentRoofOccupied,floor,plan.items,ammo),camps=planSettlements(farms.items,inside,environmentRoofOccupied,floor,ammo),obstacles=[...farms.items.map(p=>({...p,radius:p.r,roof:p.y})),...camps.items,...ammo.map(p=>({...p,radius:1.5,roof:p.y}))],propCells=new Map();
for(const p of obstacles){const k=Math.floor(p.x/80)+','+Math.floor(p.z/80);if(!propCells.has(k))propCells.set(k,[]);propCells.get(k).push(p);}
const occupied=(x,z,r,y,h)=>{if(environmentRoofOccupied(x,z,r,y,h))return true;for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)for(const p of propCells.get((Math.floor(x/80)+a)+','+(Math.floor(z/80)+b))||[])if(Math.abs((p.roof??p.y)-y)<5&&Math.hypot(p.x-x,p.z-z)<r+p.radius)return true;return false;};
const links=await planWalkways(buildings,inside,occupied),dock=arrivalDockPlan(arrivalRoute(geo)),arrival=arrivalScaffold(dock,buildings,inside,occupied);console.log('Occupied roof coverage',links.connected,'/',links.eligible,'segments',links.links.length,'arrival roof',arrival.building.h-4);assert(links.connected/links.eligible>.5);
const surfaces=makeSurfaces(nearby,inside,[dock]);const group=await addWalkways(new T.Scene(),[...links.links,...arrival.links],surfaces.blocked);console.log("Validated",group.userData.coverage);assert(group.userData.coverage.connected/links.eligible>.5);for(let i=0;i<50;i++)group.userData.update(arrival.links[0].start,'max');assert(group.children.length>0);group.traverse(o=>{if(o.geometry)assert([...o.geometry.attributes.position.array].every(Number.isFinite));});
for(const c of walkways.filter(c=>!c.disabled)){const length=c.start.distanceTo(c.end);let previous=c.start.clone();for(let i=1;i<=Math.ceil(length*4);i++){const q=c.start.clone().lerp(c.end,i/Math.ceil(length*4));if(surfaces.blocked(previous,q,.36,1.75)){console.log('BLOCK',previous.toArray(),q.toArray(),c.start.toArray(),c.end.toArray(),!!c.scaffold);throw Error('blocked');}previous=q;}}
console.log('PASS existing roof props retained, majority connected, scaffold geometry and full walking-volume sweeps');
const {createTraversal}=await import('../dist/traversal.js');
assert.equal(arrival.links.length,2);assert(arrival.links.every(l=>l.direct));
for(const fps of [30,60,144])for(const shift of [false,true])for(const reverse of [false,true]){
 const route=reverse?[...arrival.links].reverse().map(l=>({start:l.end,end:l.start})):arrival.links;
 const player=route[0].start.clone(),traversal=createTraversal(player,surfaces);let target=0;
 for(let i=0;i<fps*180&&target<route.length;i++){const end=route[target].end,dx=end.x-player.x,dz=end.z-player.z;if(player.distanceTo(end)<.18){target++;continue;}traversal.update(1/fps,{w:true,shift},Math.atan2(-dx,-dz),i/fps,()=>0);assert(!traversal.swimming&&!traversal.climbing,'arrival ramp must remain walkable');}
 assert.equal(target,route.length,JSON.stringify({fps,shift,reverse,player:player.toArray(),target}));
}
console.log('PASS direct ramp walking/running uphill/downhill at 30/60/144 FPS');

const {arrivalWeaponPosition}=await import('../dist/arrival-weapon.js');
const weaponPosition=arrivalWeaponPosition(arrival,inside,occupied,surfaces);
assert(inside(arrival.building,weaponPosition.x,weaponPosition.z));
assert(weaponPosition.distanceTo(arrival.links.at(-1).end)<6);
assert(!occupied(weaponPosition.x,weaponPosition.z,.65,weaponPosition.y,1));
assert(Math.abs(surfaces.floor(weaponPosition.x,weaponPosition.z,weaponPosition.y+.1)-weaponPosition.y)<.02);
console.log('PASS rifle on first arrival rooftop, supported and clear of existing props',weaponPosition.toArray());
const {catSpawn}=await import('../dist/rooftop-cat.js');
const {createRoofGraph}=await import('../dist/scout-navigation.js');
const catSurfaces={floor:surfaces.floor,blocked:(a,b,r,h)=>surfaces.blocked(a,b,r,h)||occupied(b.x,b.z,r,b.y,h)};
const catPosition=catSpawn(weaponPosition,catSurfaces,arrival.building,createRoofGraph(buildings,inside));
assert(catPosition.distanceTo(weaponPosition)<3.1);assert(!catSurfaces.blocked(catPosition,catPosition,.28,.6));
console.log('PASS cat stands beside rifle on actual arrival rooftop with existing prop clearance',catPosition.toArray());
