import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {buildLandmarks} from '../dist/manhattan-landmarks.js';
import {geographicLandmarks} from '../dist/manhattan.js';
const noop=()=>{},gradient={addColorStop:noop};const context=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:t=>({width:t.length*12})},{get:(o,k)=>k in o?o[k]:noop});
globalThis.document={createElement:()=>({getContext:()=>context})};const previousLoad=T.TextureLoader.prototype.load;T.TextureLoader.prototype.load=()=>new T.Texture();
const m={};for(const name of['stone','metal','glass','brick','brown'])m[name]=new T.MeshStandardMaterial();const buildings=[],scene=new T.Scene();
const places=geographicLandmarks.filter(p=>p.h>=80||p.name==='Statue of Liberty').map((p,i)=>({...p,x:i*1000,z:0}));buildLandmarks(scene,m,places,buildings,()=>{});T.TextureLoader.prototype.load=previousLoad;
for(const b of buildings){const mesh=b.traversalMesh;assert(mesh?.geometry.attributes.position.count>0,b.landmark+' collision present');const bounds=mesh.geometry.boundingBox;assert(Number.isFinite(bounds.max.y)&&bounds.max.y>(b.landmark==='Statue of Liberty'?28:70),b.landmark+' includes crown');const center=bounds.getCenter(new T.Vector3()),radius=Math.max(bounds.max.x-bounds.min.x,bounds.max.z-bounds.min.z)+10;
 // Compare indexed raycast against the original mesh triangles across elevations.
 for(const fraction of[.1,.5,.9,.99])for(let side=0;side<4;side++){const angle=side*Math.PI/2,origin=new T.Vector3(center.x+Math.sin(angle)*radius,bounds.min.y+(bounds.max.y-bounds.min.y)*fraction,center.z+Math.cos(angle)*radius),direction=new T.Vector3(center.x-origin.x,0,center.z-origin.z).normalize(),ray=new T.Raycaster(origin,direction,0,radius*2),expected=[],actual=[];
 T.Mesh.prototype.raycast.call(mesh,ray,expected);mesh.raycast(ray,actual);expected.sort((a,b)=>a.distance-b.distance);actual.sort((a,b)=>a.distance-b.distance);assert.equal(!!actual.length,!!expected.length,b.landmark+' BVH preserves collision coverage');if(actual.length)assert(Math.abs(actual[0].distance-expected[0].distance)<.001);
 }
}
console.log('PASS all '+buildings.length+' landmark collision shells/crowns; indexed raycasts match original faces at 4 heights × 4 directions');
