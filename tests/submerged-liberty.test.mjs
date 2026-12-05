import assert from 'node:assert/strict';import fs from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {buildSubmergedLiberty,LIBERTY_SITE,addLibertyWaterline,updateLibertyWater} from '../dist/submerged-liberty.js';
import {geo,geographicLandmarks} from '../dist/manhattan.js';
const root=new T.Group();let captured=0;buildSubmergedLiberty(root,()=>captured++);assert.equal(captured,1);assert(root.userData.keepHierarchy);
const lod=root.userData.libertyLOD;assert.equal(lod.levels.length,3);const triangles=[];
for(const {object}of lod.levels){let count=0;for(const mesh of object.children){assert(mesh.isMesh);for(const v of mesh.geometry.attributes.position.array)assert(Number.isFinite(v));count+=mesh.geometry.attributes.position.count/3;}triangles.push(count);assert(object.children.length<=3);}
assert(triangles[0]>triangles[1]&&triangles[1]>triangles[2]);assert(triangles[0]<150000);
const bounds=new T.Box3().setFromObject(root);assert(bounds.min.y<-17);assert(bounds.max.y>30&&bounds.max.y<34);assert(bounds.max.x-bounds.min.x<26);
const here=geo(LIBERTY_SITE.lon,LIBERTY_SITE.lat),battery=geo(-74.0168,40.7033),old=geo(-74.0445,40.68925);
assert(Math.hypot(here.x-battery.x,here.z-battery.z)<750);assert(Math.hypot(here.x-battery.x,here.z-battery.z)<Math.hypot(old.x-battery.x,old.z-battery.z)*.35);
const source=JSON.parse(fs.readFileSync(new URL('../dist/assets/manhattan/footprints.json',import.meta.url)));for(const b of source)for(const [x,z]of b.p)assert(Math.hypot(x-here.x,z-here.z)>100,'clear waterfront placement');
assert.equal(geographicLandmarks.filter(p=>p.name==='Statue of Liberty').length,1);assert.equal(geographicLandmarks.find(p=>p.name==='Statue of Liberty').lon,LIBERTY_SITE.lon);
root.position.set(here.x,0,here.z);addLibertyWaterline(root);updateLibertyWater(2,()=>.3);for(let i=0;i<root.children.at(-1).geometry.attributes.position.count;i++)assert(Math.abs(root.children.at(-1).geometry.attributes.position.getY(i)-.335)<1e-6);
console.log('PASS single relocated statue, waterfront clearance, full submerged body, three finite LODs, wave-following waterline',triangles);
