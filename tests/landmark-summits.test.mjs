import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../dist/vendor/three.module.js';
import {buildOneWorld} from '../dist/one-world.js';
import {buildEmpireState} from '../dist/empire-state.js';
import {captureLandmarkCollision,makeSurfaces} from '../dist/traversal-surfaces.js';
import {createTraversal} from '../dist/traversal.js';
for(const [name,build,start,expected]of[
 ['One World Trade Center',g=>buildOneWorld(g),new T.Vector3(0,537,1),541.3],
 ['Empire State',g=>buildEmpireState(g,{stone:new T.MeshStandardMaterial()}),new T.Vector3(0,439,1),443.2]
]){
 const root=new T.Group(),building={x:0,z:0,w:125,d:125,h:expected};build(root);captureLandmarkCollision(root,building);const surfaces=makeSurfaces(()=>[building],()=>false,[]),pos=start.clone(),traversal=createTraversal(pos,surfaces);assert(traversal.tryGrab(0),name+' top section is grabbable');
 for(let i=0;i<240&&traversal.state!=='ground';i++)traversal.update(1/30,{w:true},0,i/30,()=>0);
 assert.equal(traversal.state,'ground',name+' summit mantle');assert(Math.abs(pos.y-expected)<.12,name+' reaches modeled antenna summit');
}
const source=fs.readFileSync(new URL('../dist/manhattan.js',import.meta.url),'utf8');assert(!source.includes('discard;'),'ordinary facades cannot cut unbacked interior holes');
console.log('PASS actual WTC/Empire antenna summits and sealed procedural facade shader');
