import assert from 'node:assert/strict';import fs from 'node:fs';
import {cleanRing,facadeEdges,architecture,windowRows} from '../dist/facade-layout.js';
import {waterIntersection,buildingIntersection} from '../dist/shot-intersections.js';
const raw=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url)));let edges=0;
for(const source of raw){const b={...source,p:cleanRing(source.p)};if(b.p.length<3)continue;for(const e of facadeEdges(b)){assert(e.length>.08);assert(Number.isFinite(e.nx));assert(e.bays*e.pitch<=e.length+.00001);for(const y of windowRows(b,e)){assert(y-e.floor*.3>-4);assert(y+e.floor*.3<b.h-4);const grid=(y+4)/e.floor;assert(Math.abs(grid%1-.5)<1e-8)}edges++;}}
assert.equal(architecture({k:2,h:20,year:1900}).style,'tenement');assert.equal(architecture({k:3,h:17,year:1880}).style,'brownstone');assert.equal(architecture({k:0,h:150,year:2000}).style,'curtain');
const flat=()=>0;assert(Math.abs(waterIntersection({x:0,y:3,z:0},{x:0,y:-1,z:0},0,flat)-3)<.001);assert.equal(waterIntersection({x:0,y:3,z:0},{x:0,y:1,z:0},0,flat),null);
const wave=(x,z,t)=>.35*Math.sin(x*.085+z*.0255+t);const o={x:10,y:4,z:-20},d={x:.2,y:-.5,z:-.84};const hit=waterIntersection(o,d,1,wave);assert(Math.abs(o.y+d.y*hit-wave(o.x+d.x*hit,o.z+d.z*hit,1))<.001);
const wall=buildingIntersection({x:0,y:1,z:5},{x:0,y:0,z:-1},{x:0,z:0,w:2,d:2,h:20});assert.equal(wall,4);console.log('PASS facade grids, neighborhood profiles, wave impacts, wall occlusion;',edges,'edges');
