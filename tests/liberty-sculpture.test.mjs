import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {LIBERTY_OCEAN_YAW,sculptedHead,sculptedRobe,drapedSleeve,copperTextures,tabletInscription} from '../dist/liberty-sculpture.js';
import {LIBERTY_SITE,buildSubmergedLiberty} from '../dist/submerged-liberty.js';
import {geo} from '../dist/manhattan.js';
const front=new T.Vector3(0,0,1).applyAxisAngle(new T.Vector3(0,1,0),LIBERTY_OCEAN_YAW),here=geo(LIBERTY_SITE.lon,LIBERTY_SITE.lat),se=geo(LIBERTY_SITE.lon+.001/Math.cos(40.7586*Math.PI/180),LIBERTY_SITE.lat-.001),bearing=new T.Vector3(se.x-here.x,0,se.z-here.z).normalize();
assert(front.dot(bearing)>Math.cos(16*Math.PI/180),'front stays within the southeast harbor sector');
const previousFront=new T.Vector3(0,0,1).applyAxisAngle(new T.Vector3(0,1,0),74*Math.PI/180);
const battery=geo(-74.0168,40.7033);
const towardCity=new T.Vector3(battery.x-here.x,0,battery.z-here.z).normalize();
assert(front.dot(towardCity)<previousFront.dot(towardCity),'adjusted heading turns farther away from Manhattan');assert(front.dot(new T.Vector3(battery.x-here.x,0,battery.z-here.z).normalize())<0,'Manhattan sees rear hemisphere');
for(let level=0;level<3;level++)for(const g of[sculptedHead(level),sculptedRobe(level),drapedSleeve([-5,12,0],[-7,17,0],1.8,level)]){
 for(const name of['position','normal','uv'])assert([...g.attributes[name].array].every(Number.isFinite));
 for(const i of new Set(g.index?g.index.array:Array.from({length:g.attributes.normal.count},(_,i)=>i))){const n=new T.Vector3().fromBufferAttribute(g.attributes.normal,i);assert(n.length()>.99&&n.length()<1.01);}
 g.dispose();
}
const maps=copperTextures();for(const t of Object.values(maps)){assert.equal(t.image.width,256);assert(t.generateMipmaps);assert(t.image.data.some(x=>x!==t.image.data[0]));}
let strokes=0;tabletInscription(points=>{strokes++;assert(points.length>=2);assert(points.flat().every(Number.isFinite));});assert(strokes>20);
const root=new T.Group();buildSubmergedLiberty(root);const levels=root.userData.libertyLOD.levels;
assert.equal(root.userData.libertyLOD.rotation.y,LIBERTY_OCEAN_YAW);
assert(levels[0].object.children.reduce((n,m)=>n+m.geometry.attributes.position.count/3,0)<60000);
for(const level of levels){assert.equal(level.object.children.length,3);for(const mesh of level.object.children)assert.equal(mesh.material.emissiveIntensity,1);}
// MeshStandard's default emissiveIntensity is 1, but all channels remain black: no artificial statue lights.
for(const mesh of levels[0].object.children)assert.equal(mesh.material.emissive.getHex(),0);
console.log('PASS southeast/rear-view orientation, finite normalized sculpture surfaces, mipmapped material detail, inscription strokes and three-batch/60k close-range budget');
