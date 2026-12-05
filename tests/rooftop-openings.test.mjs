import assert from 'node:assert/strict';import {roofEdgeSections} from '../dist/rooftop-openings.js';
const edge={a:[-10,0],c:[10,0],dx:20,dz:0,length:20},bridge={start:{x:0,y:20.38,z:-2},end:{x:0,y:20.38,z:2}};
assert.deepEqual(roofEdgeSections(edge,20,[bridge]),[[0,.425],[.575,1]]);
assert.deepEqual(roofEdgeSections(edge,40,[bridge]),[[0,1]]);
assert.deepEqual(roofEdgeSections(edge,20,[{...bridge,disabled:true}]),[[0,1]]);
assert.deepEqual(roofEdgeSections(edge,20,[bridge,bridge]),[[0,.425],[.575,1]]);
const angled={start:{x:-2,y:20.38,z:-2},end:{x:2,y:20.38,z:2}};const spans=roofEdgeSections(edge,20,[angled]);assert(spans[0][1]<.425&&spans[1][0]>.575);
console.log('PASS centered/angled openings, duplicate overlap, other floors and disabled connections');

const {copingGeometry}=await import('../dist/roof-coping.js');
const cap=copingGeometry();cap.computeBoundingBox();
assert.equal(cap.boundingBox.min.x,-.5);assert.equal(cap.boundingBox.max.x,.5);
assert(cap.boundingBox.max.y<.775&&cap.boundingBox.max.y>.76);
const normals=cap.attributes.normal;
for(const sign of [-1,1])assert(Array.from({length:normals.count},(_,i)=>normals.getX(i)).some(x=>x===sign),'both cut ends are capped');
assert([...normals.array,...cap.attributes.uv.array].every(Number.isFinite));
console.log('PASS coping fits the existing height and span, with closed landing ends');
