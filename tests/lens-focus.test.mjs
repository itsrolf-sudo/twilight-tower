import assert from 'node:assert/strict';
import * as T from '../dist/vendor/three.module.js';
import {createLensFocus} from '../dist/lens-focus.js';

const world=new T.Scene(),view=new T.PerspectiveCamera(65,1,.1,10000);
let target=null;
const passes=[];
const renderer={
 extensions:{has:()=>false},shadowMap:{autoUpdate:true},getContext:()=>({getInternalformatParameter:()=>[4]}),
 getDrawingBufferSize:size=>size.set(1920,1080),getRenderTarget:()=>target,setRenderTarget:t=>{target=t;},
 render(scene){passes.push(scene===world?'world':scene.children[0].material.toneMapped?'blur':'meter');}
};
const render=createLensFocus(renderer);
function frame(aim,playing=true){
 passes.length=0;render(world,view,1/60,aim,null,'high',playing);
 assert.equal(target,null);assert(renderer.shadowMap.autoUpdate);
 return passes.slice();
}
assert.deepEqual(frame(false),['world']);
assert.deepEqual(frame(true),['world','meter','blur']);
for(let i=0;i<60;i++)frame(false);
assert.deepEqual(frame(false),['world']);
assert.deepEqual(frame(false,false),['world']);
console.log('PASS direct normal gameplay rendering, zoom autofocus, smooth return and paused bypass');
