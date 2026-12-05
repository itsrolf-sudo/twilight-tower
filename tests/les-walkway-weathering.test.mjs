import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {addLesWalkwayWeathering} from '../dist/les-neighborhood.js';
const rear={start:new T.Vector3(720,18,4900),end:new T.Vector3(750,18,4910),length:Math.sqrt(1000)};
const disabled={...rear,disabled:true},front={...rear,start:new T.Vector3(720,18,4800),end:new T.Vector3(750,18,4810)};
const group=addLesWalkwayWeathering(new T.Scene(),[rear,disabled,front]);
assert.equal(group.userData.links,1);assert.equal(group.children.length,2);
for(const mesh of group.children){const p=mesh.geometry.attributes.position;for(let i=0;i<p.count;i++){assert(Number.isFinite(p.getX(i)));assert(p.getY(i)<18,'walking surface remains clear');}}
assert.equal(rear.start.y,18);assert.equal(rear.disabled,undefined);
console.log('PASS rear-only bridge dressing, disabled-link filtering and unobstructed walking deck');
