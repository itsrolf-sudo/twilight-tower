import assert from 'node:assert/strict';
import {lesWindowSurround} from '../dist/les-window-surround.js';
for(const w of[1.05,1.27,1.45])for(const v of[0,1,2]){
 const g=lesWindowSurround(w,2.65,v);g.computeBoundingBox();
 assert.equal(g,lesWindowSurround(w,2.65,v),'reuse immutable template geometry');
 assert([...g.attributes.position.array,...g.attributes.normal.array].every(Number.isFinite));
 assert(g.attributes.position.count/3<400,'bounded decorative geometry per opening');
 const b=g.boundingBox;assert(b.min.y>-1.825&&b.max.y<1.825,'trim remains within its floor band');
 assert(b.min.x>-(w/2+.3)&&b.max.x<w/2+.3,'trim stays within masonry bay');
 assert(b.max.z>.3&&b.max.z<.5,'sill has modeled projection');
}
console.log('PASS cached window surrounds, finite relief, floor/bay clearances and bounded geometry');
